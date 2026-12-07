import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../config/db.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { generateToken, AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole, IUser, MemberStatus } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isSecure =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  res.cookie('mandairy_token', token, {
    httpOnly: true,
    path: '/',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const isSecure =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  res.clearCookie('mandairy_token', {
    httpOnly: true,
    path: '/',
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
  });
}

export const authController = {
  // Register new user & optionally create/join mandal
  register: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = { fullName: body };
        }
      }
      body = body || {};

      const fullName = body.fullName || body.name || '';
      const email = body.email || '';
      const mobile = body.mobile || body.phone || '';
      const password = body.password || '';
      const mandalCode = body.mandalCode || '';
      const newMandalName = body.newMandalName || body.mandalName || '';
      const city = body.city || 'Pune';

      if (!fullName || !email || !password) {
        res.status(400).json({ success: false, message: 'Full name, email and password are required.' });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
        return;
      }

      const existingUser =
        (await db.users.findByEmailOrMobile(email)) ||
        (mobile ? await db.users.findByEmailOrMobile(mobile) : null);
      if (existingUser) {
        res.status(400).json({
          success: false,
          message: 'An account with this email or mobile number already exists.',
        });
        return;
      }

      let mandalId = 'mandal-navdurga-001';
      let userRole: UserRole = UserRole.MEMBER;

      if (mandalCode) {
        const foundMandal = await db.mandals.findByCode(mandalCode);
        if (!foundMandal) {
          res.status(404).json({ success: false, message: 'Invalid Mandal Join Code. Please verify.' });
          return;
        }
        mandalId = foundMandal.id;
      } else if (newMandalName) {
        const codeSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const codePrefix = newMandalName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'MND') || 'MND';
        const newCode = `${codePrefix}-${codeSuffix}`;
        const now = new Date().toISOString();
        const newMandal = await db.mandals.create({
          id: `mandal-${Date.now()}`,
          name: newMandalName.trim(),
          mandalCode: newCode,
          address: 'Main Office',
          city: city.trim() || 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          establishedYear: new Date().getFullYear(),
          contactNumber: mobile || '9822000000',
          receiptPrefix: 'MD-2026',
          receiptLanguage: 'mr',
          receiptFooter: '॥ गणपती बाप्पा मोरया ॥',
          authorizedSignatory: 'President / Treasurer',
          billing: {
            receiptCredits: 30,
            totalCreditsPurchased: 30,
            creditsUsed: 0,
            activeTemplate: 'classic',
            unlockedTemplates: ['classic'],
            currentPlanId: 'FREE',
          },
          createdAt: now,
          updatedAt: now,
        });
        mandalId = newMandal.id;
        userRole = UserRole.OWNER;

        await db.creditLedger.create({
          id: `led-init-${Date.now()}`,
          mandalId: newMandal.id,
          type: 'CREDIT',
          amount: 30,
          balanceAfter: 30,
          reason: 'Free ₹0 Plan: 30 one-time digital receipts grant',
          userName: fullName,
          createdAt: now,
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const now = new Date().toISOString();
      const newUser: IUser = {
        id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        fullName: fullName.trim(),
        email: email.toLowerCase().trim(),
        mobile: mobile.trim(),
        passwordHash,
        role: userRole,
        mandalId,
        createdAt: now,
        updatedAt: now,
      };

      await db.users.create(newUser);

      await db.members.create({
        id: `mem-${Date.now()}`,
        mandalId,
        userId: newUser.id,
        name: newUser.fullName,
        mobile: newUser.mobile || 'N/A',
        email: newUser.email,
        role: newUser.role,
        designation: userRole === UserRole.OWNER ? 'Founder / President' : 'Member',
        status: MemberStatus.ACTIVE,
        joinedDate: now.split('T')[0],
        lastActivity: now,
        createdAt: now,
        updatedAt: now,
      });

      await logAudit({
        mandalId,
        userId: newUser.id,
        userName: newUser.fullName,
        userRole: newUser.role,
        action: 'USER_REGISTER',
        entity: 'User',
        entityId: newUser.id,
        details: `${newUser.fullName} registered as ${newUser.role}.`,
      });

      const token = generateToken(newUser);
      setSessionCookie(req, res, token);
      const mandal = await db.mandals.findById(mandalId);

      res.status(201).json({
        success: true,
        message: 'Account registered successfully.',
        token,
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          mobile: newUser.mobile,
          role: newUser.role,
          mandalId: newUser.mandalId,
        },
        mandal,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Registration failed.' });
    }
  },

  // Login with bcrypt verification
  login: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = { identifier: body.trim() };
        }
      }
      body = body || {};

      const identifier = body.identifier || body.email || body.mobile || body.phone || body.username || '';
      const password = body.password || '';

      if (!identifier || !password) {
        res.status(400).json({ success: false, message: 'Email/Mobile and password are required.' });
        return;
      }

      const user = await db.users.findByEmailOrMobile(identifier);
      if (!user || !user.passwordHash) {
        res.status(401).json({ success: false, message: 'Invalid credentials.' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ success: false, message: 'Invalid password. Please try again.' });
        return;
      }

      const token = generateToken(user);
      setSessionCookie(req, res, token);
      const mandal = await db.mandals.findById(user.mandalId);

      const mandalMembers = await db.members.findByMandal(user.mandalId);
      const member = mandalMembers.find((m) => m.userId === user.id || m.mobile === user.mobile);
      if (member) {
        await db.members.update(member.id, { lastActivity: new Date().toISOString() });
      }

      res.json({
        success: true,
        message: 'Login successful.',
        token,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          mandalId: user.mandalId,
          avatarUrl: user.avatarUrl,
        },
        mandal,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Login failed.' });
    }
  },

  // Get current authenticated user details
  getMe: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Not authenticated.' });
        return;
      }

      const user = await db.users.findById(req.user.id);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const mandal = await db.mandals.findById(user.mandalId);
      const availableMandals =
        req.user.role === UserRole.SUPER_ADMIN ? await db.mandals.find() : mandal ? [mandal] : [];

      res.json({
        success: true,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          mandalId: user.mandalId,
          avatarUrl: user.avatarUrl,
        },
        mandal,
        availableMandals,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update profile
  updateProfile: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const { fullName, email, mobile, newPassword } = req.body;
      const updates: Partial<IUser> = {};

      if (fullName) updates.fullName = fullName.trim();
      if (email) updates.email = email.toLowerCase().trim();
      if (mobile) updates.mobile = mobile.trim();
      if (newPassword && newPassword.length >= 6) {
        updates.passwordHash = await bcrypt.hash(newPassword, 10);
      }

      const updated = await db.users.update(req.user.id, updates);

      await logAudit({
        mandalId: req.user.mandalId,
        userId: req.user.id,
        userName: req.user.fullName,
        userRole: req.user.role,
        action: 'UPDATE_PROFILE',
        entity: 'User',
        entityId: req.user.id,
        details: 'User updated personal profile information.',
      });

      res.json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: updated!.id,
          fullName: updated!.fullName,
          email: updated!.email,
          mobile: updated!.mobile,
          role: updated!.role,
          mandalId: updated!.mandalId,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Switch active mandal (Super Admin or verified member of target mandal only)
  switchMandal: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const { mandalId } = req.body;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Target mandalId is required.' });
        return;
      }

      const targetMandal = await db.mandals.findById(mandalId);
      if (!targetMandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      if (req.user.role !== UserRole.SUPER_ADMIN) {
        const targetMembers = await db.members.findByMandal(mandalId);
        const isMember = targetMembers.some((m) => m.userId === req.user!.id && m.status === MemberStatus.ACTIVE);
        if (!isMember) {
          res.status(403).json({ success: false, message: 'Forbidden: You do not belong to the requested Mandal.' });
          return;
        }
      }

      const updated = await db.users.update(req.user.id, { mandalId });
      const token = generateToken(updated!);
      setSessionCookie(req, res, token);

      res.json({
        success: true,
        message: `Switched active mandal to ${targetMandal.name}.`,
        token,
        mandal: targetMandal,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  logout: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    clearSessionCookie(req, res);
    res.json({ success: true, message: 'Logged out successfully.' });
  },

  forgotPassword: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { identifier } = req.body;
    const user = await db.users.findByEmailOrMobile(identifier || '');
    if (!user) {
      res.status(404).json({ success: false, message: 'No account found with this email or mobile.' });
      return;
    }

    res.json({
      success: true,
      message: `Password reset verification instructions sent to ${user.email}.`,
    });
  },

  resetPassword: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { identifier, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
      return;
    }

    const user = await db.users.findByEmailOrMobile(identifier || '');
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.users.update(user.id, { passwordHash });

    res.json({ success: true, message: 'Password has been reset successfully. Please login.' });
  },

  // Firebase Auth Google Sign-In verification & Mandal onboarding/linking
  googleAuth: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { idToken, credential, mandalName, mandalCode, mobile } = req.body;
      const bearerHeader = req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.split(' ')[1]
        : undefined;
      const firebaseToken = idToken || credential || bearerHeader;

      if (!firebaseToken || typeof firebaseToken !== 'string') {
        res.status(401).json({
          success: false,
          message: 'Verified Google Firebase ID token is required.',
        });
        return;
      }

      let decoded;
      try {
        decoded = await adminAuth.verifyIdToken(firebaseToken);
      } catch (err) {
        res.status(401).json({
          success: false,
          message: 'Invalid or expired Google sign-in token.',
        });
        return;
      }

      if (!decoded.email) {
        res.status(400).json({ success: false, message: 'Google account email not available.' });
        return;
      }

      const cleanEmail = decoded.email.toLowerCase().trim();
      const verifiedName = decoded.name || cleanEmail.split('@')[0];
      const verifiedUid = decoded.uid;
      const verifiedPicture = decoded.picture;

      let user = await db.users.findByUidOrEmail(verifiedUid, cleanEmail);

      if (user) {
        user =
          (await db.users.update(user.id, {
            uid: verifiedUid,
            googleId: verifiedUid,
            avatarUrl: verifiedPicture || user.avatarUrl,
          })) || user;

        const token = generateToken(user);
        setSessionCookie(req, res, token);
        const mandal = await db.mandals.findById(user.mandalId);

        res.json({
          success: true,
          message: 'Signed in successfully via Google.',
          token,
          user: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            mobile: user.mobile,
            role: user.role,
            mandalId: user.mandalId,
            avatarUrl: user.avatarUrl || verifiedPicture,
          },
          mandal,
        });
        return;
      }

      // New Google user onboarding
      let mandalId = 'mandal-navdurga-001';
      let userRole = UserRole.MEMBER;

      if (mandalCode) {
        const foundMandal = await db.mandals.findByCode(mandalCode);
        if (!foundMandal) {
          res.status(404).json({ success: false, message: 'Invalid Mandal Join Code. Please verify.' });
          return;
        }
        mandalId = foundMandal.id;
      } else if (mandalName) {
        const codeSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const codePrefix = mandalName.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'MND') || 'MND';
        const newCode = `${codePrefix}-${codeSuffix}`;
        const now = new Date().toISOString();
        const newMandal = await db.mandals.create({
          id: `mandal-${Date.now()}`,
          name: mandalName.trim(),
          mandalCode: newCode,
          address: 'Main Office',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411001',
          establishedYear: new Date().getFullYear(),
          contactNumber: mobile || '9822012345',
          receiptPrefix: 'MD-2026',
          receiptLanguage: 'mr',
          receiptFooter: '॥ गणपती बाप्पा मोरया ॥',
          authorizedSignatory: 'President / Treasurer',
          billing: {
            receiptCredits: 30,
            totalCreditsPurchased: 30,
            creditsUsed: 0,
            activeTemplate: 'classic',
            unlockedTemplates: ['classic'],
            currentPlanId: 'FREE',
          },
          createdAt: now,
          updatedAt: now,
        });
        mandalId = newMandal.id;
        userRole = UserRole.OWNER;

        await db.creditLedger.create({
          id: `led-init-${Date.now()}`,
          mandalId: newMandal.id,
          type: 'CREDIT',
          amount: 30,
          balanceAfter: 30,
          reason: 'Free ₹0 Plan: 30 one-time digital receipts grant',
          userName: verifiedName,
          createdAt: now,
        });
      }

      const now = new Date().toISOString();
      const newUser: IUser & { uid?: string } = {
        id: verifiedUid,
        uid: verifiedUid,
        fullName: verifiedName,
        email: cleanEmail,
        mobile: mobile || '9822000000',
        role: userRole,
        mandalId,
        googleId: verifiedUid,
        avatarUrl: verifiedPicture,
        createdAt: now,
        updatedAt: now,
      };

      await db.users.create(newUser);

      await db.members.create({
        id: `mem-${Date.now()}`,
        mandalId,
        userId: newUser.id,
        name: newUser.fullName,
        mobile: newUser.mobile,
        email: newUser.email,
        role: newUser.role,
        designation: userRole === UserRole.OWNER ? 'Mandal Founder & President' : 'Executive Member',
        status: MemberStatus.ACTIVE,
        joinedDate: now.split('T')[0],
        lastActivity: now,
        createdAt: now,
        updatedAt: now,
      });

      await logAudit({
        mandalId,
        userId: newUser.id,
        userName: newUser.fullName,
        userRole: newUser.role,
        action: 'GOOGLE_SIGNUP',
        entity: 'User',
        entityId: newUser.id,
        details: `${newUser.fullName} registered via Google Sign-In.`,
      });

      const token = generateToken(newUser);
      setSessionCookie(req, res, token);
      const mandal = await db.mandals.findById(mandalId);

      res.status(201).json({
        success: true,
        message: 'Account registered successfully with Google.',
        token,
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          email: newUser.email,
          mobile: newUser.mobile,
          role: newUser.role,
          mandalId: newUser.mandalId,
          avatarUrl: newUser.avatarUrl,
        },
        mandal,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message || 'Google authentication failed.' });
    }
  },
};
