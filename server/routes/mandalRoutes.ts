import { Router } from 'express';
import { mandalController } from '../controllers/mandalController.ts';
import { authenticateToken, requireRoles } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

const router = Router();

router.get('/', authenticateToken, mandalController.getAll);
router.get('/current', authenticateToken, mandalController.getById);
router.get('/:id', authenticateToken, mandalController.getById);
router.put(
  '/:id',
  authenticateToken,
  requireRoles(UserRole.SUPER_ADMIN, UserRole.MANDAL_ADMIN, UserRole.TREASURER),
  mandalController.update
);
router.post('/join', authenticateToken, mandalController.joinByCode);

export default router;
