import { Router } from 'express';
import { billingController } from '../controllers/billingController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

// Get status, packages, ledger, orders
router.get('/', authenticateToken, billingController.getBillingStatus);

// Create order
router.post(
  '/orders',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  billingController.createOrder
);

// Verify signature
router.post('/verify', authenticateToken, billingController.verifyPayment);

// Switch template
router.post(
  '/switch-template',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  billingController.switchTemplate
);

export default router;
