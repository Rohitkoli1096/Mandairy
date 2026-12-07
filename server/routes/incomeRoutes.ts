import { Router } from 'express';
import { incomeController } from '../controllers/incomeController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, incomeController.getAll);
router.get('/:id', authenticateToken, incomeController.getById);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER, UserRole.COLLECTOR),
  incomeController.create
);
router.post(
  '/:id/void',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  incomeController.voidTransaction
);

export default router;
