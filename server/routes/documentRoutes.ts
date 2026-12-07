import { Router } from 'express';
import { documentController } from '../controllers/documentController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, documentController.getAll);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  documentController.create
);
router.delete(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN),
  documentController.delete
);

export default router;
