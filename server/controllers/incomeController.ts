import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  TransactionType,
  PaymentMode,
  TransactionStatus,
  ITransaction,
  IReceipt,
  IDonor,
  UserRole,
} from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import {
  numberToWordsEnglish,
  numberToWordsMarathi,
  numberToWordsHindi,
} from '../utils/numToWords.ts';

export const incomeController = {
  // Get all income transactions with filters
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;
      const collectorId = req.query.collectorId as string;
      const head = req.query.head as string;
      const paymentMode = req.query.paymentMode as string;
      const search = req.query.search as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const allTxs = await db.transactions.findByMandal(mandalId, utsavId);
      let txs = allTxs.filter((t) => t.type === TransactionType.INCOME);

      if (collectorId) {
        txs = txs.filter((t) => t.collectorId === collectorId);
      }
      if (head) {
        txs = txs.filter((t) => t.head.toLowerCase() === head.toLowerCase());
      }
      if (paymentMode) {
        txs = txs.filter((t) => t.paymentMode === paymentMode);
      }
      if (search) {
        const q = search.toLowerCase();
        txs = txs.filter(
          (t) =>
            (t.donorName && t.donorName.toLowerCase().includes(q)) ||
            (t.donorMobile && t.donorMobile.includes(q)) ||
            (t.receiptNumber && t.receiptNumber.toLowerCase().includes(q)) ||
            (t.head && t.head.toLowerCase().includes(q))
        );
      }

      txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      res.json({ success: true, count: txs.length, transactions: txs });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get single income transaction by id
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const tx = await db.transactions.findById(id);
      if (!tx || tx.type !== TransactionType.INCOME) {
        res.status(404).json({ success: false, message: 'Income transaction not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && tx.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this transaction.' });
        return;
      }

      const receipt = tx.receiptId
        ? await db.receipts.findById(tx.receiptId)
        : await db.receipts.findByTransactionId(tx.id);
      const donor = tx.donorId ? await db.donors.findById(tx.donorId) : undefined;

      res.json({ success: true, transaction: tx, receipt, donor });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Add new Income / Vargani
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const {
        utsavId,
        donorName,
        donorMobile,
        donorEmail,
        donorAddress,
        amount,
        head,
        paymentMode,
        date,
        notes,
      } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const numAmount = Number(amount);
      if (!numAmount || numAmount <= 0) {
        res.status(400).json({ success: false, message: 'Donation amount must be greater than zero.' });
        return;
      }

      if (!donorName || !donorName.trim()) {
        res.status(400).json({ success: false, message: 'Donor name is required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      // Check and atomically deduct 1 receipt credit BEFORE inserting receipt/tx
      const rcptId = `rcpt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const deduction = await db.billing.deductReceiptCredit(mandalId, rcptId, req.user?.fullName);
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

      // Default to active utsav if not provided
      let targetUtsavId = utsavId;
      if (!targetUtsavId) {
        const utsavs = await db.utsavs.findByMandal(mandalId);
        const running = utsavs.find((u) => u.status === 'RUNNING') || utsavs[0];
        targetUtsavId = running ? running.id : 'utsav-default';
      }

      // 1. Create or Update Donor profile
      let donor: IDonor | undefined;
      const cleanMobile = donorMobile ? donorMobile.trim() : '';
      if (cleanMobile) {
        donor = await db.donors.findByMobile(mandalId, cleanMobile);
      }

      if (donor) {
        const updatedDonor = await db.donors.update(donor.id, {
          fullName: donorName.trim(),
          totalDonation: donor.totalDonation + numAmount,
          donationCount: donor.donationCount + 1,
          lastDonationDate: date || new Date().toISOString(),
          email: donorEmail || donor.email,
          address: donorAddress || donor.address,
        });
        if (updatedDonor) donor = updatedDonor;
      } else {
        donor = await db.donors.create({
          id: `donor-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mandalId,
          fullName: donorName.trim(),
          mobile: cleanMobile || 'N/A',
          email: donorEmail,
          address: donorAddress,
          totalDonation: numAmount,
          donationCount: 1,
          lastDonationDate: date || new Date().toISOString(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      // 2. Generate unique sequential Receipt Number
      const receiptNumber = await db.transactions.getNextReceiptNumber(mandalId, mandal.receiptPrefix || 'MD-2026');
      const txId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const verificationCode = `VER-${Math.random().toString(36).substring(2, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

      // 3. Create digital receipt with template and verification
      const receipt: IReceipt = {
        id: rcptId,
        mandalId,
        utsavId: targetUtsavId,
        transactionId: txId,
        receiptNumber,
        donorName: donorName.trim(),
        donorMobile: cleanMobile,
        donorEmail,
        donorAddress,
        donorPan: req.body.panNumber || req.body.donorPan,
        amount: numAmount,
        amountInWordsEn: numberToWordsEnglish(numAmount),
        amountInWordsMr: numberToWordsMarathi(numAmount),
        amountInWordsHi: numberToWordsHindi(numAmount),
        purpose: head || 'Vargani / Bappa Seva',
        paymentMode: (paymentMode as PaymentMode) || PaymentMode.CASH,
        transactionRef: req.body.transactionRef || req.body.upiRef,
        collectorName: req.user?.fullName || 'Office Staff',
        collectorId: req.user?.id,
        date: date || new Date().toISOString(),
        templateStyle: mandal.billing?.activeTemplate || 'classic',
        verificationCode,
        qrPayload: `${req.protocol}://${req.get('host')}/verify-receipt/${rcptId}?code=${verificationCode}`,
        createdAt: new Date().toISOString(),
      };
      await db.receipts.create(receipt);

      // 4. Save transaction (with integer paise)
      const newTx: ITransaction = {
        id: txId,
        mandalId,
        utsavId: targetUtsavId,
        type: TransactionType.INCOME,
        amount: numAmount,
        amountInPaise: Math.round(numAmount * 100),
        head: head || 'Vargani / Donation',
        paymentMode: (paymentMode as PaymentMode) || PaymentMode.CASH,
        date: date || new Date().toISOString(),
        donorId: donor.id,
        donorName: donorName.trim(),
        donorMobile: cleanMobile,
        collectorId: req.user?.id,
        collectorName: req.user?.fullName || 'Office Staff',
        receiptNumber,
        receiptId: rcptId,
        notes,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await db.transactions.create(newTx);

      // 5. Audit log
      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'ADD_INCOME',
          entity: 'Transaction',
          entityId: txId,
          details: `${req.user.fullName} collected ₹${numAmount.toLocaleString('en-IN')} (${head}) from ${donorName}. Receipt ${receiptNumber} generated.`,
        });
      }

      res.status(201).json({
        success: true,
        message: `Income of ₹${numAmount.toLocaleString('en-IN')} recorded successfully. Receipt #${receiptNumber}`,
        transaction: newTx,
        receipt,
        donor,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Void / Cancel an income transaction (financial safety requirement)
  voidTransaction: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        res.status(400).json({ success: false, message: 'A valid reason is required to void a financial transaction.' });
        return;
      }

      const tx = await db.transactions.findById(id);
      if (!tx || tx.type !== TransactionType.INCOME) {
        res.status(404).json({ success: false, message: 'Transaction not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && tx.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to void transaction outside your Mandal.' });
        return;
      }

      if (tx.status === TransactionStatus.VOID) {
        res.status(400).json({ success: false, message: 'This transaction has already been voided.' });
        return;
      }

      const updated = await db.transactions.update(id, {
        status: TransactionStatus.VOID,
        voidReason: reason.trim(),
        voidBy: req.user?.id,
        voidAt: new Date().toISOString(),
      });

      // Adjust donor total
      if (tx.donorId) {
        const donor = await db.donors.findById(tx.donorId);
        if (donor) {
          await db.donors.update(donor.id, {
            totalDonation: Math.max(0, donor.totalDonation - tx.amount),
            donationCount: Math.max(0, donor.donationCount - 1),
          });
        }
      }

      if (req.user) {
        await logAudit({
          mandalId: tx.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'VOID_INCOME',
          entity: 'Transaction',
          entityId: id,
          details: `Voided income transaction of ₹${tx.amount} (Receipt ${tx.receiptNumber}). Reason: ${reason}`,
        });
      }

      res.json({
        success: true,
        message: `Transaction ${tx.receiptNumber || id} marked as VOID. Balance adjusted.`,
        transaction: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
