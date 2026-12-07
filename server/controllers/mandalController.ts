import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { MemberStatus, UserRole } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';

export const mandalController = {
  // Get mandals (super admin gets all; others get only their active mandal)
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (req.user?.role === UserRole.SUPER_ADMIN) {
        const mandals = await db.mandals.find();
        res.json({ success: true, mandals });
        return;
      }

      if (!req.user?.mandalId) {
        res.json({ success: true, mandals: [] });
        return;
      }

      const mandal = await db.mandals.findById(req.user.mandalId);
      res.json({ success: true, mandals: mandal ? [mandal] : [] });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get current or specific mandal by id (tenant isolated)
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.params.id || req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this Mandal.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      res.json({ success: true, mandal });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update mandal details / receipt configuration / UPI (billing excluded for safety)
  update: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.params.id || req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to update this Mandal.' });
        return;
      }

      const existing = await db.mandals.findById(mandalId);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const { billing: _ignoredBilling, automationConfig: _ignoredAuto, id: _ignoredId, ...safeUpdates } =
        req.body || {};
      const updated = await db.mandals.update(mandalId, safeUpdates);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'UPDATE_MANDAL_SETTINGS',
          entity: 'Mandal',
          entityId: mandalId,
          details: `Updated mandal profile and settings for ${existing.name}.`,
        });
      }

      res.json({
        success: true,
        message: 'Mandal settings updated successfully.',
        mandal: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Join mandal using secure join code
  joinByCode: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { code } = req.body;
      if (!code) {
        res.status(400).json({ success: false, message: 'Mandal join code is required.' });
        return;
      }

      const mandal = await db.mandals.findByCode(code);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'No mandal found with this join code.' });
        return;
      }

      if (req.user) {
        await db.users.update(req.user.id, { mandalId: mandal.id });

        const existingMembers = await db.members.find(
          (m) => m.mandalId === mandal.id && (m.userId === req.user!.id || m.mobile === req.user!.mobile)
        );

        if (existingMembers.length === 0) {
          await db.members.create({
            id: `mem-${Date.now()}`,
            mandalId: mandal.id,
            userId: req.user.id,
            name: req.user.fullName,
            mobile: req.user.mobile,
            email: req.user.email,
            role: req.user.role,
            status: MemberStatus.ACTIVE,
            joinedDate: new Date().toISOString().split('T')[0],
            lastActivity: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }

        await logAudit({
          mandalId: mandal.id,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'JOIN_MANDAL',
          entity: 'Mandal',
          entityId: mandal.id,
          details: `${req.user.fullName} joined ${mandal.name} using code ${code}.`,
        });
      }

      res.json({
        success: true,
        message: `Successfully joined ${mandal.name}!`,
        mandal,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
