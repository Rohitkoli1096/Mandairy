import { Router } from 'express';
import { reportController } from '../controllers/reportController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/dashboard', authenticateToken, reportController.getDashboardStats);
router.get('/analytics', authenticateToken, reportController.getAnalytics);
router.get(
  '/export-all',
  authenticateToken,
  requireRoles(
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.VIEWER
  ),
  reportController.exportAllMandalData
);

export default router;
