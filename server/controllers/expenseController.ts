import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  TransactionType,
  PaymentMode,
  TransactionStatus,
  ITransaction,
  UserRole,
} from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';

export const expenseController = {
  // Get all expenses with filters
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;
      const head = req.query.head as string;
      const paymentMode = req.query.paymentMode as string;
      const search = req.query.search as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const allTxs = await db.transactions.findByMandal(mandalId, utsavId);
      let txs = allTxs.filter((t) => t.type === TransactionType.EXPENSE);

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
            (t.vendorName && t.vendorName.toLowerCase().includes(q)) ||
            (t.head && t.head.toLowerCase().includes(q)) ||
            (t.notes && t.notes.toLowerCase().includes(q))
        );
      }

      txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      res.json({ success: true, count: txs.length, transactions: txs });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Get single expense transaction by id
  getById: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const tx = await db.transactions.findById(id);
      if (!tx || tx.type !== TransactionType.EXPENSE) {
        res.status(404).json({ success: false, message: 'Expense transaction not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && tx.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to this expense.' });
        return;
      }

      res.json({ success: true, transaction: tx });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Add new Expense
  create: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      const {
        utsavId,
        title,
        head,
        amount,
        paymentMode,
        date,
        vendorName,
        notes,
        attachmentUrl,
      } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const numAmount = Number(amount);
      if (!numAmount || numAmount <= 0) {
        res.status(400).json({ success: false, message: 'Expense amount must be greater than zero.' });
        return;
      }

      if (!head) {
        res.status(400).json({ success: false, message: 'Expense category / head is required.' });
        return;
      }

      let targetUtsavId = utsavId;
      if (!targetUtsavId) {
        const utsavs = await db.utsavs.findByMandal(mandalId);
        const running = utsavs.find((u) => u.status === 'RUNNING') || utsavs[0];
        targetUtsavId = running ? running.id : 'utsav-default';
      }

      const txId = `tx-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTx: ITransaction = {
        id: txId,
        mandalId,
        utsavId: targetUtsavId,
        type: TransactionType.EXPENSE,
        amount: numAmount,
        amountInPaise: Math.round(numAmount * 100),
        head: head.trim(),
        paymentMode: (paymentMode as PaymentMode) || PaymentMode.CASH,
        date: date || new Date().toISOString(),
        vendorName: vendorName ? vendorName.trim() : title ? title.trim() : 'Vendor / Expense',
        collectorId: req.user?.id,
        collectorName: req.user?.fullName,
        notes: notes ? notes.trim() : title ? `Paid for: ${title}` : undefined,
        attachmentUrl,
        status: TransactionStatus.COMPLETED,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await db.transactions.create(newTx);

      if (req.user) {
        await logAudit({
          mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'ADD_EXPENSE',
          entity: 'Transaction',
          entityId: txId,
          details: `${req.user.fullName} added expense ₹${numAmount.toLocaleString('en-IN')} for ${head} (${newTx.vendorName}).`,
        });
      }

      res.status(201).json({
        success: true,
        message: `Expense of ₹${numAmount.toLocaleString('en-IN')} recorded successfully.`,
        transaction: newTx,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Void / Cancel an expense transaction
  voidTransaction: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      if (!reason || !reason.trim()) {
        res.status(400).json({ success: false, message: 'A valid reason is required to void an expense transaction.' });
        return;
      }

      const tx = await db.transactions.findById(id);
      if (!tx || tx.type !== TransactionType.EXPENSE) {
        res.status(404).json({ success: false, message: 'Expense transaction not found.' });
        return;
      }

      if (req.user?.role !== UserRole.SUPER_ADMIN && tx.mandalId !== req.user?.mandalId) {
        res.status(403).json({ success: false, message: 'Access denied to void expense outside your Mandal.' });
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

      if (req.user) {
        await logAudit({
          mandalId: tx.mandalId,
          userId: req.user.id,
          userName: req.user.fullName,
          userRole: req.user.role,
          action: 'VOID_EXPENSE',
          entity: 'Transaction',
          entityId: id,
          details: `Voided expense transaction of ₹${tx.amount} (${tx.head}). Reason: ${reason}`,
        });
      }

      res.json({
        success: true,
        message: `Expense transaction marked as VOID. Balance restored.`,
        transaction: updated,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
