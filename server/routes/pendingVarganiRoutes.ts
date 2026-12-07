import { Router } from 'express';
import { pendingVarganiController } from '../controllers/pendingVarganiController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, pendingVarganiController.getAll);
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER, UserRole.COLLECTOR),
  pendingVarganiController.create
);
router.put(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER, UserRole.COLLECTOR),
  pendingVarganiController.update
);
router.post(
  '/:id/convert',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER, UserRole.COLLECTOR),
  pendingVarganiController.convertToIncome
);
router.post(
  '/:id/cancel',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  pendingVarganiController.cancel
);

export default router;
