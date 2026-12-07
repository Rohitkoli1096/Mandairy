import { Router } from 'express';
import { expenseController } from '../controllers/expenseController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, expenseController.getAll);
router.get('/:id', authenticateToken, expenseController.getById);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  expenseController.create
);
router.post(
  '/:id/void',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  expenseController.voidTransaction
);

export default router;
