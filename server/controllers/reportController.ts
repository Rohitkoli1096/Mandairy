import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { TransactionType, TransactionStatus, PendingStatus, UserRole } from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';
import { getPlanEntitlements } from '../utils/planEntitlements.ts';

export const reportController = {
  // Main Dashboard Statistics
  getDashboardStats: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const [allTxs, allPending, donors, allMembers] = await Promise.all([
        db.transactions.findByMandal(mandalId, utsavId),
        db.pendingVarganis.findByMandal(mandalId, utsavId),
        db.donors.findByMandal(mandalId),
        db.members.findByMandal(mandalId),
      ]);

      const completedTxs = allTxs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const incomeTxs = completedTxs.filter((t) => t.type === TransactionType.INCOME);
      const expenseTxs = completedTxs.filter((t) => t.type === TransactionType.EXPENSE);

      const totalCollection = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = expenseTxs.reduce((sum, t) => sum + t.amount, 0);
      const currentBalance = totalCollection - totalExpense;

      const pendingItems = allPending.filter(
        (p) => p.status === PendingStatus.PENDING || p.status === PendingStatus.PARTIAL
      );
      const pendingVargani = pendingItems.reduce((sum, p) => sum + p.expectedAmount, 0);

      const totalDonors = donors.length;
      const totalMembers = allMembers.filter((m) => m.status === 'ACTIVE').length;

      const recentTransactions = [...completedTxs]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 7);

      const paymentModes: { [key: string]: number } = {};
      incomeTxs.forEach((t) => {
        paymentModes[t.paymentMode] = (paymentModes[t.paymentMode] || 0) + t.amount;
      });

      const expenseCategories: { [key: string]: number } = {};
      expenseTxs.forEach((t) => {
        expenseCategories[t.head] = (expenseCategories[t.head] || 0) + t.amount;
      });

      const dailyMap: { [key: string]: { date: string; income: number; expense: number } } = {};
      completedTxs.forEach((t) => {
        const d = t.date.split('T')[0];
        if (!dailyMap[d]) dailyMap[d] = { date: d, income: 0, expense: 0 };
        if (t.type === TransactionType.INCOME) dailyMap[d].income += t.amount;
        if (t.type === TransactionType.EXPENSE) dailyMap[d].expense += t.amount;
      });

      const dailyTimeline = Object.values(dailyMap)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-10);

      res.json({
        success: true,
        stats: {
          totalCollection,
          totalExpense,
          currentBalance,
          pendingVargani,
          totalDonors,
          totalMembers,
          recentTransactions,
          paymentModes,
          expenseCategories,
          dailyTimeline,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Comprehensive Analytics & Filtered Report
  getAnalytics: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;
      const utsavId = req.query.utsavId as string;
      const timeRange = req.query.timeRange as string;
      const collectorId = req.query.collectorId as string;
      const head = req.query.head as string;
      const paymentMode = req.query.paymentMode as string;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const allTxs = await db.transactions.findByMandal(mandalId, utsavId);
      let txs = allTxs.filter((t) => t.status === TransactionStatus.COMPLETED);

      const now = new Date();
      if (timeRange === 'today') {
        const todayStr = now.toISOString().split('T')[0];
        txs = txs.filter((t) => t.date.startsWith(todayStr));
      } else if (timeRange === '7days') {
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        txs = txs.filter((t) => new Date(t.date) >= sevenDaysAgo);
      } else if (timeRange === '30days') {
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        txs = txs.filter((t) => new Date(t.date) >= thirtyDaysAgo);
      } else if (timeRange === 'this_month') {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        txs = txs.filter((t) => new Date(t.date) >= monthStart);
      }

      if (collectorId) {
        txs = txs.filter((t) => t.collectorId === collectorId);
      }
      if (head) {
        txs = txs.filter((t) => t.head.toLowerCase() === head.toLowerCase());
      }
      if (paymentMode) {
        txs = txs.filter((t) => t.paymentMode === paymentMode);
      }

      const incomeTxs = txs.filter((t) => t.type === TransactionType.INCOME);
      const expenseTxs = txs.filter((t) => t.type === TransactionType.EXPENSE);

      const totalIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
      const totalExpense = expenseTxs.reduce((sum, t) => sum + t.amount, 0);
      const netBalance = totalIncome - totalExpense;

      const incomeByHead: { [key: string]: number } = {};
      incomeTxs.forEach((t) => {
        incomeByHead[t.head] = (incomeByHead[t.head] || 0) + t.amount;
      });

      const expenseByHead: { [key: string]: number } = {};
      expenseTxs.forEach((t) => {
        expenseByHead[t.head] = (expenseByHead[t.head] || 0) + t.amount;
      });

      const collectorStats: { [key: string]: { name: string; amount: number; count: number } } = {};
      incomeTxs.forEach((t) => {
        const name = t.collectorName || 'Unassigned';
        if (!collectorStats[name]) collectorStats[name] = { name, amount: 0, count: 0 };
        collectorStats[name].amount += t.amount;
        collectorStats[name].count += 1;
      });

      const paymentModeStats: { [key: string]: { mode: string; income: number; expense: number } } = {};
      txs.forEach((t) => {
        const m = t.paymentMode;
        if (!paymentModeStats[m]) paymentModeStats[m] = { mode: m, income: 0, expense: 0 };
        if (t.type === TransactionType.INCOME) paymentModeStats[m].income += t.amount;
        if (t.type === TransactionType.EXPENSE) paymentModeStats[m].expense += t.amount;
      });

      const monthlyMap: { [key: string]: { month: string; income: number; expense: number } } = {};
      txs.forEach((t) => {
        const d = new Date(t.date);
        const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyMap[monthKey]) {
          const monthLabel = d.toLocaleString('default', { month: 'short', year: 'numeric' });
          monthlyMap[monthKey] = { month: monthLabel, income: 0, expense: 0 };
        }
        if (t.type === TransactionType.INCOME) monthlyMap[monthKey].income += t.amount;
        if (t.type === TransactionType.EXPENSE) monthlyMap[monthKey].expense += t.amount;
      });

      res.json({
        success: true,
        summary: {
          totalIncome,
          totalExpense,
          netBalance,
          incomeCount: incomeTxs.length,
          expenseCount: expenseTxs.length,
          totalTransactions: txs.length,
        },
        incomeByHead: Object.entries(incomeByHead).map(([name, value]) => ({ name, value })),
        expenseByHead: Object.entries(expenseByHead).map(([name, value]) => ({ name, value })),
        collectorRanking: Object.values(collectorStats).sort((a, b) => b.amount - a.amount),
        paymentModes: Object.values(paymentModeStats),
        monthlyTrends: Object.values(monthlyMap),
        transactions: txs,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Unified All-Data Export for Single-Button Backup
  exportAllMandalData: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const [
        mandal,
        utsavs,
        receipts,
        transactions,
        donors,
        pendingVarganis,
        members,
        documents,
        creditLedger,
        paymentOrders,
        auditLogs,
      ] = await Promise.all([
        db.mandals.findById(mandalId),
        db.utsavs.findByMandal(mandalId),
        db.receipts.findByMandal(mandalId),
        db.transactions.findByMandal(mandalId),
        db.donors.findByMandal(mandalId),
        db.pendingVarganis.findByMandal(mandalId),
        db.members.findByMandal(mandalId),
        db.documents.findByMandal(mandalId),
        db.creditLedger.findByMandal(mandalId),
        db.paymentOrders.findByMandal(mandalId),
        db.auditLogs.findByMandal(mandalId),
      ]);

      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal workspace not found.' });
        return;
      }

      const entitlements = getPlanEntitlements(mandal.billing?.currentPlanId);
      if (!entitlements.allDataBackup) {
        res.status(403).json({
          success: false,
          code: 'PLAN_LIMIT_REACHED',
          message: `One-Click All-Data Excel Archive requires the STARTER plan (₹79) or higher. Your Mandal is currently on ${entitlements.planId}.`,
        });
        return;
      }

      const completedTxs = transactions.filter((t) => t.status === TransactionStatus.COMPLETED);
      const totalIncome = completedTxs
        .filter((t) => t.type === TransactionType.INCOME)
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const totalExpense = completedTxs
        .filter((t) => t.type === TransactionType.EXPENSE)
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const pendingVarganiTotal = pendingVarganis
        .filter((p) => p.status === PendingStatus.PENDING || p.status === PendingStatus.PARTIAL)
        .reduce((sum, p) => sum + Number(p.expectedAmount || 0), 0);

      const sanitizedPaymentOrders = paymentOrders.map(({ razorpaySignature: _sig, ...rest }) => rest);

      await logAudit({
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'EXPORT_ALL_DATA',
        entity: 'MandalArchive',
        entityId: mandalId,
        details: `Full Mandal backup exported (${receipts.length} receipts, ${transactions.length} transactions, ${donors.length} donors).`,
      });

      res.json({
        success: true,
        bundle: {
          exportedAt: new Date().toISOString(),
          mandal,
          summary: {
            totalIncome,
            totalExpense,
            netBalance: totalIncome - totalExpense,
            pendingVarganiTotal,
            receiptsCount: receipts.length,
            transactionsCount: transactions.length,
            donorsCount: donors.length,
            pendingCount: pendingVarganis.length,
            utsavsCount: utsavs.length,
            membersCount: members.length,
            documentsCount: documents.length,
            auditLogsCount: auditLogs.length,
          },
          utsavs,
          receipts,
          transactions,
          donors,
          pendingVarganis,
          members,
          documents,
          creditLedger,
          paymentOrders: sanitizedPaymentOrders,
          auditLogs,
        },
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
