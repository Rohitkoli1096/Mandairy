import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

export const auditLogController = {
  // Get immutable audit log history for mandal
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const entity = req.query.entity as string;
      const search = req.query.search as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      let logs = await db.auditLogs.findByMandal(mandalId);

      if (entity) {
        logs = logs.filter((l) => (l.entity || l.entityType || '').toLowerCase() === entity.toLowerCase());
      }

      if (search) {
        const q = search.toLowerCase();
        logs = logs.filter(
          (l) =>
            String(l.details || '').toLowerCase().includes(q) ||
            String(l.userName || '').toLowerCase().includes(q) ||
            String(l.action || '').toLowerCase().includes(q)
        );
      }

      res.json({
        success: true,
        count: logs.length,
        auditLogs: logs,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
