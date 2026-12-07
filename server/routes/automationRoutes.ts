import { Router } from 'express';
import { automationController } from '../controllers/automationController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, automationController.getAutomations);

router.put(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  automationController.updateAutomations
);

router.post(
  '/run',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  automationController.runSweep
);

export default router;
