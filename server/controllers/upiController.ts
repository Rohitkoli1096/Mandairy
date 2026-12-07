import { Response } from 'express';
import QRCode from 'qrcode';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { UserRole } from '../types/index.ts';

export const upiController = {
  // Generate UPI QR Code URL
  generateQr: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const amount = req.query.amount ? Number(req.query.amount) : undefined;
      const note = (req.query.note as string) || 'Vargani / Donation';

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const upiId = mandal.upiId || 'mandaldonation@upi';
      const merchantName = mandal.merchantName || mandal.name;

      let upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&cu=INR&tn=${encodeURIComponent(note)}`;
      if (amount && amount > 0) {
        upiString += `&am=${amount.toFixed(2)}`;
      }

      const qrDataUrl = await QRCode.toDataURL(upiString, {
        width: 320,
        margin: 2,
        color: {
          dark: '#1E232A',
          light: '#FFFFFF',
        },
      });

      res.json({
        success: true,
        upiId,
        merchantName,
        amount,
        note,
        upiString,
        qrDataUrl,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
