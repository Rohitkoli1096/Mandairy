import { Router } from 'express';
import { upiController } from '../controllers/upiController.ts';
import { authenticateToken } from '../middleware/auth.ts';

const router = Router();

router.get('/qr', authenticateToken, upiController.generateQr);

export default router;
