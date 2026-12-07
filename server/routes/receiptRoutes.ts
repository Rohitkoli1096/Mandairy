import { Router } from 'express';
import { receiptController } from '../controllers/receiptController.ts';
import { authenticateToken } from '../middleware/auth.ts';

const router = Router();

router.get('/', authenticateToken, receiptController.getAll);
router.get('/:id', authenticateToken, receiptController.getById);

export default router;
