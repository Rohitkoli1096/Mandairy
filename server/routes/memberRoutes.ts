import { Router } from 'express';
import { memberController } from '../controllers/memberController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, memberController.getAll);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  memberController.create
);
router.put(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN),
  memberController.update
);
router.delete(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN),
  memberController.delete
);

export default router;
