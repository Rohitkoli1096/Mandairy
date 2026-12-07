import { Router } from 'express';
import { aiController } from '../controllers/aiController.ts';
import { authenticateToken } from '../middleware/auth.ts';

const router = Router();

router.post('/ask', authenticateToken, aiController.ask);

export default router;
