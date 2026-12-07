import { Router } from 'express';
import { utsavController } from '../controllers/utsavController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, utsavController.getAll);
router.get('/:id', authenticateToken, utsavController.getById);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  utsavController.create
);
router.put(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  utsavController.update
);
router.delete(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN),
  utsavController.delete
);

export default router;
