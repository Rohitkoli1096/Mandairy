import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/db.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../../src/db/users.ts';
import { UserRole, IUser } from '../types/index.ts';

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'mandairy-dev-jwt-secret-key-2026';
}

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

export function generateToken(user: IUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      mandalId: user.mandalId,
    },
    getJwtSecret(),
    { expiresIn: '30d' }
  );
}

function extractCookieToken(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === 'mandairy_token') {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token && req.cookies && req.cookies.mandairy_token) {
    token = req.cookies.mandairy_token;
  }
  if (!token && req.headers.cookie) {
    token = extractCookieToken(req.headers.cookie);
  }

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access token required. Please sign in.',
    });
    return;
  }

  // 1. Try verifying as a Firebase Auth ID Token (Google OAuth / Firebase sessions)
  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    let user = await db.users.findByUidOrEmail(decodedFirebase.uid, decodedFirebase.email);

    if (!user && decodedFirebase.email) {
      const upserted = await getOrCreateUser({
        uid: decodedFirebase.uid,
        email: decodedFirebase.email,
        fullName: decodedFirebase.name || decodedFirebase.email.split('@')[0],
        avatarUrl: decodedFirebase.picture,
        role: UserRole.MEMBER,
      });
      user = {
        id: upserted.id,
        fullName: upserted.fullName,
        name: upserted.name ?? upserted.fullName,
        email: upserted.email,
        mobile: upserted.mobile,
        phone: upserted.phone ?? upserted.mobile,
        role: upserted.role as UserRole,
        mandalId: upserted.mandalId,
        isActive: upserted.isActive,
        googleId: upserted.googleId ?? undefined,
        avatarUrl: upserted.avatarUrl ?? undefined,
        createdAt: upserted.createdAt,
        updatedAt: upserted.updatedAt,
      };
    }

    if (user) {
      req.user = user;
      next();
      return;
    }
  } catch {
    // Not a valid Firebase ID token; fall through to Mandairy JWT verification
  }

  // 2. Verify as a Mandairy application JWT (Email/Password & Invite onboarding)
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as {
      id: string;
      email: string;
      role: UserRole;
      mandalId: string;
    };

    const user = await db.users.findById(decoded.id);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid session or user not found.',
      });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

// Role-based permission guard
export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }

    if (req.user.role === UserRole.SUPER_ADMIN) {
      next();
      return;
    }

    const userRole = req.user.role;
    if (userRole === UserRole.OWNER || userRole === UserRole.ADMIN || userRole === UserRole.MANDAL_ADMIN) {
      if (
        allowedRoles.includes(UserRole.OWNER) ||
        allowedRoles.includes(UserRole.ADMIN) ||
        allowedRoles.includes(UserRole.MANDAL_ADMIN) ||
        allowedRoles.includes(UserRole.TREASURER) ||
        allowedRoles.includes(UserRole.SECRETARY) ||
        allowedRoles.includes(UserRole.COLLECTOR) ||
        allowedRoles.includes(UserRole.EVENT_MANAGER) ||
        allowedRoles.includes(UserRole.MEMBER) ||
        allowedRoles.includes(UserRole.VIEWER)
      ) {
        next();
        return;
      }
    }

    if (!allowedRoles.includes(userRole)) {
      res.status(403).json({
        success: false,
        message: `Forbidden. Your role (${userRole}) does not have permission for this action.`,
      });
      return;
    }

    next();
  };
}
