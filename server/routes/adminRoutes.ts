import { Router } from 'express';
import { adminController } from '../controllers/adminController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

// Strict Super Admin protection
router.get(
  '/stats',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN),
  adminController.getPlatformStats
);

router.post(
  '/adjust-billing',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN),
  adminController.adjustMandalCredits
);

export default router;
