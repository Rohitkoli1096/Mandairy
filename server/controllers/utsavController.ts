import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { IUtsav, UtsavStatus, UserRole, TransactionType, TransactionStatus } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements } from '../utils/planEntitlements.ts';

export const utsavController = {
  // Get all utsavs for current mandal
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

      const [utsavs, allTransactions] = await Promise.all([
        db.utsavs.findByMandal(mandalId),
        db.transactions.findByMandal(mandalId),
      ]);

      const enhanced = utsavs.map((u) => {
        const uTxs = allTransactions.filter((t) => t.utsavId === u.id && t.status === TransactionStatus.COMPLETED);
        const collected = uTxs
          .filter((t) => t.type === TransactionType.INCOME)
          .reduce((sum, t) => sum + t.amount, 0);
        const spent = uTxs
          .filter((t) => t.type === TransactionType.EXPENSE)
          .reduce((sum, t) => sum + t.amount, 0);
        const balance = collected - spent;
        const donorCount = new Set(uTxs.filter((t) => t.type === TransactionType.INCOME && t.donorName).map((t) => t.donorName)).size;

        return {
          ...u,
          collected,
          spent,
          balance,
          donorCount,
          receiptCount: uTxs.filter((t) => t.type === TransactionType.INCOME && t.receiptNumber).length,
        };
      });

      res.json({ success: true, utsavs: enhanced });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get single utsav by id
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const utsav = await db.utsavs.findById(id);
      if (!utsav) {
        res.status(404).json({ success: false, message: 'Utsav not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && utsav.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this Utsav.' });
        return;
      }

      const allUtsavTxs = await db.transactions.findByMandal(utsav.mandalId, utsav.id);
      const txs = allUtsavTxs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const collected = txs.filter((t) => t.type === TransactionType.INCOME).reduce((sum, t) => sum + t.amount, 0);
      const spent = txs.filter((t) => t.type === TransactionType.EXPENSE).reduce((sum, t) => sum + t.amount, 0);

      res.json({
        success: true,
        utsav: {
          ...utsav,
          collected,
          spent,
          balance: collected - spent,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Create new utsav
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { name, description, startDate, endDate, status, budget, banner } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (!name || !startDate || !endDate) {
        res.status(400).json({ success: false, message: 'Utsav name, start date and end date are required.' });
        return;
      }

      const [mandal, existingUtsavs] = await Promise.all([
        db.mandals.findById(mandalId),
        db.utsavs.findByMandal(mandalId),
      ]);
      const entitlements = getPlanEntitlements(mandal?.billing?.currentPlanId);
      if (entitlements.maxUtsavs !== null && existingUtsavs.length >= entitlements.maxUtsavs) {
        res.status(403).json({
          success: false,
          code: 'PLAN_LIMIT_REACHED',
          message: `Utsav campaign limit reached (${existingUtsavs.length}/${entitlements.maxUtsavs} campaigns on ${entitlements.planId} plan). Upgrade to STARTER or GROWTH to create additional festival ledgers.`,
        });
        return;
      }

      const newUtsav: IUtsav = {
        id: `utsav-${Date.now()}`,
        mandalId,
        name: name.trim(),
        description: description || '',
        startDate,
        endDate,
        status: status || UtsavStatus.RUNNING,
        budget: Number(budget) || 0,
        banner: banner || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await db.utsavs.create(newUtsav);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'CREATE_UTSAV',
          entity: 'Utsav',
          entityId: newUtsav.id,
          details: `Created new festival event: ${newUtsav.name} (Budget: ₹${newUtsav.budget.toLocaleString('en-IN')}).`,
        });
      }

      res.status(201).json({
        success: true,
        message: `Utsav '${newUtsav.name}' created successfully.`,
        utsav: newUtsav,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update utsav
  update: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.utsavs.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Utsav not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to update Utsav outside your Mandal.' });
        return;
      }

      const updates = { ...(req.body || {}) };
      if (updates.budget !== undefined) updates.budget = Number(updates.budget);

      const updated = await db.utsavs.update(id, updates);

      if (req.user) {
        await logAudit({
          mandalId: existing.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'UPDATE_UTSAV',
          entity: 'Utsav',
          entityId: id,
          details: `Updated details for utsav ${existing.name}.`,
        });
      }

      res.json({
        success: true,
        message: 'Utsav updated successfully.',
        utsav: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Delete utsav
  delete: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.utsavs.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Utsav not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to delete Utsav outside your Mandal.' });
        return;
      }

      const txs = await db.transactions.findByMandal(existing.mandalId, id);
      if (txs.length > 0) {
        res.status(400).json({
          success: false,
          message: 'Cannot delete utsav because it contains financial records. Change its status to ARCHIVED instead.',
        });
        return;
      }

      await db.utsavs.delete(id);

      if (req.user) {
        await logAudit({
          mandalId: existing.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'DELETE_UTSAV',
          entity: 'Utsav',
          entityId: id,
          details: `Deleted empty utsav event: ${existing.name}.`,
        });
      }

      res.json({ success: true, message: 'Utsav deleted successfully.' });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
