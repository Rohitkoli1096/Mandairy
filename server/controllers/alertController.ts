import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  IAlertItem,
  PendingStatus,
  TransactionType,
  TransactionStatus,
  UtsavStatus,
  UserRole,
} from '../types/index.ts';

export const alertController = {
  // Get active system alerts for mandal
  getAll: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const alerts: IAlertItem[] = [];

      const [pendingAll, utsavs, allMandalTxs, mandal] = await Promise.all([
        db.pendingVarganis.findByMandal(mandalId),
        db.utsavs.findByMandal(mandalId),
        db.transactions.findByMandal(mandalId),
        db.mandals.findById(mandalId),
      ]);

      // 1. Check Pending Vargani pledges
      const pendingItems = pendingAll.filter((p) => p.status === PendingStatus.PENDING);
      if (pendingItems.length > 0) {
        const totalPending = pendingItems.reduce((sum, p) => sum + p.expectedAmount, 0);
        alerts.push({
          id: 'alert-pending-vargani',
          type: 'WARNING',
          title: `${pendingItems.length} Pending Vargani Pledges`,
          description: `Total ₹${totalPending.toLocaleString('en-IN')} is awaiting collection. Follow up with sponsors before festival conclusion.`,
          category: 'PENDING_VARGANI',
          actionLabel: 'View Pending List',
          actionUrl: '/entries?tab=pending',
          createdAt: new Date().toISOString(),
        });
      }

      // 2. Check Running Utsavs
      const runningUtsav = utsavs.find((u) => u.status === UtsavStatus.RUNNING);
      if (runningUtsav) {
        alerts.push({
          id: `alert-utsav-${runningUtsav.id}`,
          type: 'INFO',
          title: `Active Festival: ${runningUtsav.name}`,
          description: `Running until ${new Date(runningUtsav.endDate).toLocaleDateString('en-IN')}. Daily hisab reconciliation recommended.`,
          category: 'UTSAV',
          actionLabel: 'Manage Utsav',
          actionUrl: '/utsavs',
          createdAt: new Date().toISOString(),
        });
      }

      // 3. Balance Check
      const allTxs = allMandalTxs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const income = allTxs.filter((t) => t.type === TransactionType.INCOME).reduce((s, t) => s + t.amount, 0);
      const expense = allTxs.filter((t) => t.type === TransactionType.EXPENSE).reduce((s, t) => s + t.amount, 0);
      const balance = income - expense;

      if (balance < 5000 && income > 0) {
        alerts.push({
          id: 'alert-low-balance',
          type: 'WARNING',
          title: 'Low Cash Balance Warning',
          description: `Current in-hand mandal balance is ₹${balance.toLocaleString('en-IN')}. Verify upcoming vendor commitments.`,
          category: 'BALANCE',
          actionLabel: 'View Hisab Reports',
          actionUrl: '/reports',
          createdAt: new Date().toISOString(),
        });
      }

      // 4. Large Expenses Alert
      const largeExpenses = allTxs.filter((t) => t.type === TransactionType.EXPENSE && t.amount >= 5000);
      if (largeExpenses.length > 0) {
        alerts.push({
          id: 'alert-large-expense',
          type: 'INFO',
          title: `${largeExpenses.length} High-Value Expenses Recorded`,
          description: `Expenses above ₹5,000 require bill attachments and treasurer signoff.`,
          category: 'EXPENSE',
          actionLabel: 'Review Expenses',
          actionUrl: '/entries?tab=expense',
          createdAt: new Date().toISOString(),
        });
      }

      // 5. Receipt Credit Warning Alerts
      const billing = mandal?.billing;
      if (billing) {
        const remaining = billing.receiptCredits;
        const total = billing.totalCreditsPurchased || 30;
        const percent = total > 0 ? (remaining / total) * 100 : 0;

        if (remaining <= 0) {
          alerts.push({
            id: 'alert-credit-exhausted',
            type: 'WARNING',
            title: 'Receipt Credits Exhausted (0 Remaining)',
            description:
              'You have used all available digital receipt credits. Recharge now to continue issuing official digital receipts.',
            category: 'CREDITS',
            actionLabel: 'Recharge Credits',
            actionUrl: '/billing',
            createdAt: new Date().toISOString(),
          });
        } else if (percent <= 10 || remaining <= 5) {
          alerts.push({
            id: 'alert-credit-critical',
            type: 'WARNING',
            title: `Critical Credit Level (${remaining} receipts left)`,
            description: `Only ${remaining} digital receipt credits remain (${Math.round(percent)}%). Recharge to prevent collection disruptions.`,
            category: 'CREDITS',
            actionLabel: 'Recharge Credits',
            actionUrl: '/billing',
            createdAt: new Date().toISOString(),
          });
        } else if (percent <= 20) {
          alerts.push({
            id: 'alert-credit-low',
            type: 'INFO',
            title: `Low Receipt Balance (${remaining} remaining)`,
            description: `You have used ${Math.round(100 - percent)}% of your receipt quota. Check recharge packages for upcoming festival rush.`,
            category: 'CREDITS',
            actionLabel: 'View Packages',
            actionUrl: '/billing',
            createdAt: new Date().toISOString(),
          });
        }
      }

      res.json({
        success: true,
        count: alerts.length,
        alerts,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
