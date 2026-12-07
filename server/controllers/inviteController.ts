import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole, MemberStatus, IMemberInvite } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements } from '../utils/planEntitlements.ts';

export const inviteController = {
  createInvite: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const [mandalForLimit, existingMembersForLimit] = await Promise.all([
        db.mandals.findById(mandalId),
        db.members.findByMandal(mandalId),
      ]);
      const entitlements = getPlanEntitlements(mandalForLimit?.billing?.currentPlanId);
      const activeMemberCount = existingMembersForLimit.filter((m) => m.status !== MemberStatus.INACTIVE).length;

      if (entitlements.maxMembers !== null && activeMemberCount >= entitlements.maxMembers) {
        res.status(403).json({
          success: false,
          code: 'PLAN_LIMIT_REACHED',
          message: `Committee seat limit reached (${activeMemberCount}/${entitlements.maxMembers} seats on ${entitlements.planId} plan). Upgrade in Credits & Billing before generating new invites.`,
        });
        return;
      }

      const { role, designation, maxUses = 10, expiresInDays = 7 } = req.body;

      const targetRole = role || UserRole.MEMBER;
      const targetDesignation = designation || 'Committee Volunteer';

      const randStr = Math.random().toString(36).substring(2, 6).toUpperCase();
      const numStr = Math.floor(1000 + Math.random() * 9000);
      const code = `JOIN-${randStr}${numStr}`;

      const expiresAt = new Date(Date.now() + Number(expiresInDays || 7) * 24 * 60 * 60 * 1000).toISOString();

      const invite: IMemberInvite = {
        id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        mandalId,
        code,
        role: targetRole,
        designation: targetDesignation,
        createdBy: req.user!.id,
        createdByName: req.user!.fullName,
        expiresAt,
        maxUses: Number(maxUses) || 10,
        usedCount: 0,
        isRevoked: false,
        createdAt: new Date().toISOString(),
      };

      await db.memberInvites.create(invite);
      const mandal = await db.mandals.findById(mandalId);

      const shareText = encodeURIComponent(
        `🚩 *${mandal?.name || 'Mandal Trust'} - Committee Member Invitation*\n\n` +
          `नमस्कार! You have been invited to join the official digital management portal of *${mandal?.name}* as *${targetRole}* (${targetDesignation}).\n\n` +
          `🔑 *Invitation Code:* ${code}\n` +
          `⏳ *Expires on:* ${new Date(expiresAt).toLocaleDateString('en-IN')}\n\n` +
          `👉 *Join Now:* ${req.protocol}://${req.get('host')}/?join=${code}\n\n` +
          `॥ गणपती बाप्पा मोरया ॥`
      );

      await logAudit({
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'CREATE_INVITE',
        entity: 'MemberInvite',
        entityId: invite.id,
        details: `${req.user!.fullName} generated invite code ${code} for role ${targetRole}.`,
      });

      res.status(201).json({
        success: true,
        message: `Invitation code ${code} generated successfully.`,
        invite,
        whatsappShareUrl: `https://api.whatsapp.com/send?text=${shareText}`,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  getInvites: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const invites = await db.memberInvites.findByMandal(mandalId);
      res.json({ success: true, count: invites.length, invites });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  validateInvite: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { code } = req.query;
      if (!code || typeof code !== 'string') {
        res.status(400).json({ success: false, message: 'Invite code is required.' });
        return;
      }

      const invite = await db.memberInvites.findByCode(code.trim());
      if (!invite) {
        res.status(404).json({ success: false, message: 'Invalid or revoked invitation code.' });
        return;
      }

      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        res.status(400).json({ success: false, message: 'This invitation code has expired.' });
        return;
      }

      if (invite.usedCount >= invite.maxUses) {
        res.status(400).json({ success: false, message: 'This invitation code has reached its maximum uses.' });
        return;
      }

      const mandal = await db.mandals.findById(invite.mandalId);
      res.json({
        success: true,
        valid: true,
        role: invite.role,
        mandalName: mandal?.name,
        invite: {
          code: invite.code,
          role: invite.role,
          designation: invite.designation,
          mandalName: mandal?.name,
          city: mandal?.city,
          expiresAt: invite.expiresAt,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  joinWithCode: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Please sign in or register to accept this invite.' });
        return;
      }

      const { code } = req.body;
      if (!code) {
        res.status(400).json({ success: false, message: 'Invitation code required.' });
        return;
      }

      const invite = await db.memberInvites.findByCode(code.trim());
      if (!invite) {
        res.status(404).json({ success: false, message: 'Invalid or revoked invitation code.' });
        return;
      }

      if (new Date(invite.expiresAt).getTime() < Date.now()) {
        res.status(400).json({ success: false, message: 'This invitation code has expired.' });
        return;
      }

      if (invite.usedCount >= invite.maxUses) {
        res.status(400).json({ success: false, message: 'This invitation code has reached its maximum uses.' });
        return;
      }

      const targetMandal = await db.mandals.findById(invite.mandalId);
      if (!targetMandal) {
        res.status(404).json({ success: false, message: 'Target Mandal not found.' });
        return;
      }

      const mandalMembers = await db.members.findByMandal(invite.mandalId);
      const existingMember = mandalMembers.find(
        (m) => m.userId === req.user!.id || (req.user!.mobile && m.mobile === req.user!.mobile)
      );

      if (!existingMember) {
        const entitlements = getPlanEntitlements(targetMandal.billing?.currentPlanId);
        const activeCount = mandalMembers.filter((m) => m.status !== MemberStatus.INACTIVE).length;
        if (entitlements.maxMembers !== null && activeCount >= entitlements.maxMembers) {
          res.status(403).json({
            success: false,
            code: 'PLAN_LIMIT_REACHED',
            message: `${targetMandal.name} has reached its ${entitlements.planId} plan seat capacity (${entitlements.maxMembers} members). Ask your Mandal Admin to upgrade.`,
          });
          return;
        }
      }

      await db.users.update(req.user.id, {
        mandalId: invite.mandalId,
        role: invite.role,
      });

      await db.memberInvites.update(invite.id, {
        usedCount: invite.usedCount + 1,
      });

      const now = new Date().toISOString();
      if (existingMember) {
        await db.members.update(existingMember.id, {
          role: invite.role,
          designation: invite.designation || existingMember.designation,
          status: MemberStatus.ACTIVE,
          lastActivity: now,
        });
      } else {
        await db.members.create({
          id: `mem-${Date.now()}`,
          mandalId: invite.mandalId,
          userId: req.user.id,
          name: req.user.fullName,
          mobile: req.user.mobile,
          email: req.user.email,
          role: invite.role,
          designation: invite.designation || 'Committee Member',
          status: MemberStatus.ACTIVE,
          joinedDate: now.split('T')[0],
          lastActivity: now,
          invitedBy: invite.createdBy,
          createdAt: now,
          updatedAt: now,
        });
      }

      await logAudit({
        mandalId: invite.mandalId,
        userId: req.user.id,
        userName: req.user.fullName,
        userRole: invite.role,
        action: 'JOIN_MANDAL_INVITE',
        entity: 'Member',
        entityId: req.user.id,
        details: `${req.user.fullName} joined ${targetMandal.name} via invite code ${invite.code} as ${invite.role}.`,
      });

      res.json({
        success: true,
        message: `Successfully joined ${targetMandal.name} as ${invite.role}!`,
        mandal: targetMandal,
        role: invite.role,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  revokeInvite: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }
      const invites = await db.memberInvites.findByMandal(mandalId);
      const invite = invites.find((i) => i.id === id);
      if (!invite) {
        res.status(404).json({ success: false, message: 'Invitation not found.' });
        return;
      }

      await db.memberInvites.revoke(id);
      res.json({ success: true, message: 'Invitation code has been revoked.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
