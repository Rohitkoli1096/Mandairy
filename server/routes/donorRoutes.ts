import { Router } from 'express';
import { donorController } from '../controllers/donorController.ts';
import { authenticateToken } from '../middleware/auth.ts';

const router = Router();

router.get('/', authenticateToken, donorController.getAll);
router.get('/:id', authenticateToken, donorController.getById);
router.post('/', authenticateToken, donorController.create);

export default router;
