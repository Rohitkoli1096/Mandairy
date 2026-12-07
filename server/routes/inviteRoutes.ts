import { Router } from 'express';
import { inviteController } from '../controllers/inviteController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

// Public validation of an invite code (when user clicks WhatsApp / link)
router.get('/validate', inviteController.validateInvite);

// Authenticated endpoints
router.post(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.SECRETARY),
  inviteController.createInvite
);

router.get(
  '/',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.SECRETARY, UserRole.TREASURER),
  inviteController.getInvites
);

router.post('/join', authenticateToken, inviteController.joinWithCode);

router.delete(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN),
  inviteController.revokeInvite
);

export default router;
