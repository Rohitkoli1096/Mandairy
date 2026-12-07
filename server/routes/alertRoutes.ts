import { Router } from 'express';
import { alertController } from '../controllers/alertController.ts';
import { authenticateToken } from '../middleware/auth.ts';

const router = Router();

router.get('/', authenticateToken, alertController.getAll);

export default router;
