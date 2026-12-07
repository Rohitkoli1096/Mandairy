import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { IMember, UserRole, MemberStatus } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements } from '../utils/planEntitlements.ts';

export const memberController = {
  // Get all members of mandal
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const members = await db.members.findByMandal(mandalId);
      res.json({ success: true, members });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Add new member
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { name, mobile, phone, email, role, designation } = req.body;
      const resolvedMobile = (mobile || phone || '').trim();

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (!name || !resolvedMobile) {
        res.status(400).json({ success: false, message: 'Member name and mobile number are required.' });
        return;
      }

      const [mandal, existingMembers] = await Promise.all([
        db.mandals.findById(mandalId),
        db.members.findByMandal(mandalId),
      ]);
      const entitlements = getPlanEntitlements(mandal?.billing?.currentPlanId);
      const activeCount = existingMembers.filter((m) => m.status !== MemberStatus.INACTIVE).length;

      if (entitlements.maxMembers !== null && activeCount >= entitlements.maxMembers) {
        res.status(403).json({
          success: false,
          code: 'PLAN_LIMIT_REACHED',
          message: `Committee seat limit reached (${activeCount}/${entitlements.maxMembers} seats on ${entitlements.planId} plan). Upgrade in Credits & Billing to add more members.`,
        });
        return;
      }

      const newMember: IMember = {
        id: `mem-${Date.now()}`,
        mandalId,
        name: name.trim(),
        mobile: resolvedMobile,
        email: email ? email.toLowerCase().trim() : undefined,
        role: role || UserRole.MEMBER,
        designation: designation || 'Committee Member',
        status: MemberStatus.ACTIVE,
        joinedDate: new Date().toISOString().split('T')[0],
        lastActivity: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await db.members.create(newMember);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'ADD_MEMBER',
          entity: 'Member',
          entityId: newMember.id,
          details: `Added new committee member ${newMember.name} with role ${newMember.role}.`,
        });
      }

      res.status(201).json({
        success: true,
        message: 'Member added successfully.',
        member: newMember,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update member details or role
  update: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.members.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Member not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to update member outside your Mandal.' });
        return;
      }

      const updates = { ...(req.body || {}) };
      const updated = await db.members.update(id, updates);

      // If user account is linked, sync role as well
      if (existing.userId && updates.role) {
        await db.users.update(existing.userId, { role: updates.role });
      }

      if (req.user) {
        await logAudit({
          mandalId: existing.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'UPDATE_MEMBER',
          entity: 'Member',
          entityId: id,
          details: `Updated member profile/role for ${existing.name} to ${updates.role || existing.role}.`,
        });
      }

      res.json({
        success: true,
        message: 'Member updated successfully.',
        member: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Remove/deactivate member
  delete: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.members.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Member not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to deactivate member outside your Mandal.' });
        return;
      }

      await db.members.update(id, { status: MemberStatus.INACTIVE });

      if (req.user) {
        await logAudit({
          mandalId: existing.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'DEACTIVATE_MEMBER',
          entity: 'Member',
          entityId: id,
          details: `Deactivated member account for ${existing.name}.`,
        });
      }

      res.json({ success: true, message: 'Member deactivated successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
