import { Router } from 'express';
import { auditLogController } from '../controllers/auditLogController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  auditLogController.getAll
);

export default router;
