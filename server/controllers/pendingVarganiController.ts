import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  PendingStatus,
  IPendingVargani,
  TransactionType,
  PaymentMode,
  TransactionStatus,
  IReceipt,
  UserRole,
} from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import {
  numberToWordsEnglish,
  numberToWordsMarathi,
  numberToWordsHindi,
} from '../utils/numToWords.ts';

export const pendingVarganiController = {
  // Get all pending vargani items
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;
      const status = req.query.status as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      let items = await db.pendingVarganis.findByMandal(mandalId, utsavId);
      if (status) {
        items = items.filter((p) => p.status === status);
      }

      const totalPendingAmount = items
        .filter((p) => p.status === PendingStatus.PENDING || p.status === PendingStatus.PARTIAL)
        .reduce((sum, p) => sum + p.expectedAmount, 0);

      res.json({
        success: true,
        count: items.length,
        totalPendingAmount,
        pendingList: items,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Add new pending vargani
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const { utsavId, personName, mobile, expectedAmount, dueDate, notes } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const amount = Number(expectedAmount);
      if (!amount || amount <= 0) {
        res.status(400).json({ success: false, message: 'Expected donation amount must be greater than zero.' });
        return;
      }

      if (!personName || !personName.trim()) {
        res.status(400).json({ success: false, message: 'Person / Sponsor name is required.' });
        return;
      }

      let targetUtsavId = utsavId;
      if (!targetUtsavId) {
        const utsavs = await db.utsavs.findByMandal(mandalId);
        const running = utsavs.find((u) => u.status === 'RUNNING') || utsavs[0];
        targetUtsavId = running ? running.id : 'utsav-default';
      }

      const newPending: IPendingVargani = {
        id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mandalId,
        utsavId: targetUtsavId,
        personName: personName.trim(),
        mobile: mobile ? mobile.trim() : '',
        expectedAmount: amount,
        dueDate,
        collectorId: req.user?.id,
        collectorName: req.user?.fullName,
        notes,
        status: PendingStatus.PENDING,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await db.pendingVarganis.create(newPending);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'ADD_PENDING_VARGANI',
          entity: 'PendingVargani',
          entityId: newPending.id,
          details: `Recorded pending pledge of ₹${amount.toLocaleString('en-IN')} for ${personName}.`,
        });
      }

      res.status(201).json({
        success: true,
        message: 'Pending pledge recorded successfully.',
        pendingVargani: newPending,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Update pending record
  update: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.pendingVarganis.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Pending record not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to update pledge outside your Mandal.' });
        return;
      }

      const updates = { ...(req.body || {}) };
      if (updates.expectedAmount !== undefined) updates.expectedAmount = Number(updates.expectedAmount);

      const updated = await db.pendingVarganis.update(id, updates);

      res.json({
        success: true,
        message: 'Pending pledge updated successfully.',
        pendingVargani: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Convert pending to actual received income
  convertToIncome: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { paymentMode, notes, receivedAmount, head } = req.body;

      const pending = await db.pendingVarganis.findById(id);
      if (!pending) {
        res.status(404).json({ success: false, message: 'Pending record not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && pending.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to convert pledge outside your Mandal.' });
        return;
      }

      if (pending.status === PendingStatus.RECEIVED) {
        res.status(400).json({ success: false, message: 'This pledge has already been received and converted.' });
        return;
      }

      const finalAmount = receivedAmount ? Number(receivedAmount) : pending.expectedAmount;
      if (!finalAmount || finalAmount <= 0) {
        res.status(400).json({ success: false, message: 'Received amount must be greater than zero.' });
        return;
      }

      const mandal = await db.mandals.findById(pending.mandalId);
      const rcptId = `rcpt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const deduction = await db.billing.deductReceiptCredit(pending.mandalId, rcptId, req.user?.fullName);
      if (!deduction.success) {
        res.status(402).json({
          success: false,
          code: 'RECEIPT_CREDITS_EXHAUSTED',
          message:
            deduction.error ||
            'Receipt credits exhausted for this Mandal. Please recharge your receipt pack to issue new receipts.',
        });
        return;
      }

      // 1. Update/Create donor
      let donor = await db.donors.findByMobile(pending.mandalId, pending.mobile);
      if (donor) {
        const updatedDonor = await db.donors.update(donor.id, {
          totalDonation: donor.totalDonation + finalAmount,
          donationCount: donor.donationCount + 1,
          lastDonationDate: new Date().toISOString(),
        });
        if (updatedDonor) donor = updatedDonor;
      } else {
        donor = await db.donors.create({
          id: `donor-${Date.now()}`,
          mandalId: pending.mandalId,
          fullName: pending.personName,
          mobile: pending.mobile || 'N/A',
          totalDonation: finalAmount,
          donationCount: 1,
          lastDonationDate: new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      // 2. Generate sequential Receipt Number
      const receiptNumber = await db.transactions.getNextReceiptNumber(
        pending.mandalId,
        mandal?.receiptPrefix || 'MD-2026'
      );
      const txId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const verificationCode = `VER-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

      // 3. Create receipt
      const receipt: IReceipt = {
        id: rcptId,
        mandalId: pending.mandalId,
        utsavId: pending.utsavId,
        transactionId: txId,
        receiptNumber,
        donorName: pending.personName,
        donorMobile: pending.mobile,
        amount: finalAmount,
        amountInWordsEn: numberToWordsEnglish(finalAmount),
        amountInWordsMr: numberToWordsMarathi(finalAmount),
        amountInWordsHi: numberToWordsHindi(finalAmount),
        purpose: head || 'Vargani / Pledge Received',
        paymentMode: (paymentMode as PaymentMode) || PaymentMode.CASH,
        collectorName: req.user?.fullName || pending.collectorName || 'Office Staff',
        collectorId: req.user?.id,
        date: new Date().toISOString(),
        templateStyle: mandal?.billing?.activeTemplate || 'classic',
        verificationCode,
        qrPayload: `${req.protocol}://${req.get('host')}/verify-receipt/${rcptId}?code=${verificationCode}`,
        createdAt: new Date().toISOString(),
      };
      await db.receipts.create(receipt);

      // 4. Create Income Transaction
      const tx = await db.transactions.create({
        id: txId,
        mandalId: pending.mandalId,
        utsavId: pending.utsavId,
        type: TransactionType.INCOME,
        amount: finalAmount,
        amountInPaise: Math.round(finalAmount * 100),
        head: head || 'Vargani / Pledge',
        paymentMode: (paymentMode as PaymentMode) || PaymentMode.CASH,
        date: new Date().toISOString(),
        donorId: donor.id,
        donorName: pending.personName,
        donorMobile: pending.mobile,
        collectorId: req.user?.id,
        collectorName: req.user?.fullName || pending.collectorName,
        receiptNumber,
        receiptId: rcptId,
        notes: notes || pending.notes || 'Converted from pending pledge.',
        status: TransactionStatus.COMPLETED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // 5. Update pending record to RECEIVED
      await db.pendingVarganis.update(id, {
        status: PendingStatus.RECEIVED,
        convertedTransactionId: txId,
      });

      if (req.user) {
        await logAudit({
          mandalId: pending.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'CONVERT_PENDING_TO_INCOME',
          entity: 'PendingVargani',
          entityId: id,
          details: `Converted pending pledge for ${pending.personName} to completed income of ₹${finalAmount}. Receipt ${receiptNumber} issued.`,
        });
      }

      res.json({
        success: true,
        message: `Pledge converted to income of ₹${finalAmount.toLocaleString('en-IN')}. Receipt ${receiptNumber} generated.`,
        transaction: tx,
        receipt,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Cancel pending pledge
  cancel: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const existing = await db.pendingVarganis.findById(id);
      if (!existing) {
        res.status(404).json({ success: false, message: 'Pending record not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && existing.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to cancel pledge outside your Mandal.' });
        return;
      }

      const updated = await db.pendingVarganis.update(id, { status: PendingStatus.CANCELLED });
      res.json({ success: true, message: 'Pending pledge marked as cancelled.', pendingVargani: updated });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
