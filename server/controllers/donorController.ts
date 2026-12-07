import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { IDonor, UserRole } from '../types/index.ts';

export const donorController = {
  // Get all donors with search & sorting
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const search = req.query.search as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      let donors = await db.donors.findByMandal(mandalId);

      if (search) {
        const q = search.toLowerCase();
        donors = donors.filter(
          (d) =>
            d.fullName.toLowerCase().includes(q) ||
            d.mobile.includes(q) ||
            (d.address && d.address.toLowerCase().includes(q))
        );
      }

      donors.sort((a, b) => b.totalDonation - a.totalDonation);

      const totalDonations = donors.reduce((sum, d) => sum + d.totalDonation, 0);

      res.json({
        success: true,
        count: donors.length,
        totalDonations,
        donors,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get donor profile by id with complete donation history
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const donor = await db.donors.findById(id);
      if (!donor) {
        res.status(404).json({ success: false, message: 'Donor not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && donor.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this donor profile.' });
        return;
      }

      const mandalTxs = await db.transactions.findByMandal(donor.mandalId);
      const transactions = mandalTxs
        .filter((t) => t.donorId === donor.id || (t.donorMobile && t.donorMobile === donor.mobile))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      const mandalReceipts = await db.receipts.findByMandal(donor.mandalId);
      const receipts = mandalReceipts.filter(
        (r) => r.donorMobile === donor.mobile || transactions.some((t) => t.receiptId === r.id)
      );

      res.json({
        success: true,
        donor,
        transactions,
        receipts,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Create or add donor record manually
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { fullName, mobile, email, address } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      if (!fullName || !mobile) {
        res.status(400).json({ success: false, message: 'Donor name and mobile number are required.' });
        return;
      }

      const existing = await db.donors.findByMobile(mandalId, mobile.trim());
      if (existing) {
        res.status(400).json({ success: false, message: 'A donor with this mobile number already exists.' });
        return;
      }

      const newDonor: IDonor = {
        id: `donor-${Date.now()}`,
        mandalId,
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email ? email.toLowerCase().trim() : undefined,
        address,
        totalDonation: 0,
        donationCount: 0,
        lastDonationDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await db.donors.create(newDonor);

      res.status(201).json({
        success: true,
        message: 'Donor profile created successfully.',
        donor: newDonor,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
