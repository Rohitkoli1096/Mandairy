import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

export const receiptController = {
  // Get all receipts for mandal
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;
      const search = req.query.search as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      let receipts = await db.receipts.findByMandal(mandalId, utsavId);

      if (search) {
        const q = search.toLowerCase();
        receipts = receipts.filter(
          (r) =>
            r.receiptNumber.toLowerCase().includes(q) ||
            r.donorName.toLowerCase().includes(q) ||
            (r.donorMobile && r.donorMobile.includes(q))
        );
      }

      receipts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({ success: true, count: receipts.length, receipts });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get single receipt with full mandal, utsav, and transaction context
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      let receipt = await db.receipts.findById(id);

      if (!receipt) {
        const mandalId = req.user?.mandalId;
        if (mandalId) {
          receipt = await db.receipts.findByReceiptNumber(mandalId, id);
        }
      }

      if (!receipt) {
        res.status(404).json({ success: false, message: 'Receipt not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && receipt.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this receipt.' });
        return;
      }

      const mandal = await db.mandals.findById(receipt.mandalId);
      const utsav = await db.utsavs.findById(receipt.utsavId);
      const transaction = await db.transactions.findById(receipt.transactionId);

      const encodedMsg = encodeURIComponent(
        `🚩 *${mandal?.name || 'Mandal Trust'}*\n` +
        `🪔 *${utsav?.name || 'Ganeshotsav'}*\n\n` +
        `*DONATION RECEIPT / पावती*\n` +
        `🧾 *Receipt No:* ${receipt.receiptNumber}\n` +
        `👤 *Donor Name:* ${receipt.donorName}\n` +
        `💰 *Amount:* ₹${receipt.amount.toLocaleString('en-IN')}\n` +
        `📝 *Purpose:* ${receipt.purpose}\n` +
        `📅 *Date:* ${new Date(receipt.date).toLocaleDateString('en-IN')}\n` +
        `💳 *Mode:* ${receipt.paymentMode}\n` +
        `✍️ *Collector:* ${receipt.collectorName}\n\n` +
        `_${mandal?.receiptFooter || '॥ गणपती बाप्पा मोरया ॥'}_\n` +
        `✨ Verified by Mandairy Digital Platform`
      );

      const whatsappMobile = receipt.donorMobile ? receipt.donorMobile.replace(/\D/g, '') : '';
      const whatsappUrl = whatsappMobile
        ? `https://api.whatsapp.com/send?phone=91${whatsappMobile.length === 10 ? whatsappMobile : whatsappMobile.slice(-10)}&text=${encodedMsg}`
        : `https://api.whatsapp.com/send?text=${encodedMsg}`;

      res.json({
        success: true,
        receipt,
        mandal,
        utsav,
        transaction,
        whatsappUrl,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
