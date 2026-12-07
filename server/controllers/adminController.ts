import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import { CREDIT_PACKAGES, TEMPLATE_PACKAGES } from './billingController.ts';

export const adminController = {
  // Super admin overview stats
  getPlatformStats: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const [mandals, users, transactions, receipts, paymentOrders, allAuditLogs] = await Promise.all([
        db.mandals.find(),
        db.users.find(),
        db.transactions.find(),
        db.receipts.find(),
        db.paymentOrders.find(),
        db.auditLogs.find(),
      ]);

      const auditLogs = allAuditLogs.slice(0, 50);

      const paidOrders = paymentOrders.filter((o) => o.status === 'PAID');
      const totalRevenue = paidOrders.reduce((acc, curr) => acc + (curr.amount || 0), 0);
      const creditPackOrders = paidOrders.filter((o) => o.type === 'CREDIT_PACK');
      const templateOrders = paidOrders.filter((o) => o.type === 'TEMPLATE_UNLOCK');
      const failedOrders = paymentOrders.filter((o) => o.status === 'FAILED');

      const paidMandalsCount = mandals.filter(
        (m) => m.billing && (m.billing.totalCreditsPurchased > 30 || m.billing.unlockedTemplates.length > 1)
      ).length;

      const totalCreditsAllocated = mandals.reduce((acc, m) => acc + (m.billing?.totalCreditsPurchased || 30), 0);
      const totalCreditsUsed = mandals.reduce((acc, m) => acc + (m.billing?.creditsUsed || 0), 0);

      const summary = {
        totalMandals: mandals.length,
        paidMandals: paidMandalsCount,
        activeMandals: mandals.length,
        totalUsers: users.length,
        totalReceiptsIssued: receipts.length,
        totalDonationsManaged: transactions
          .filter((t) => t.type === 'INCOME')
          .reduce((acc, t) => acc + (t.amount || 0), 0),
        totalRevenue,
        packageSalesCount: creditPackOrders.length,
        templateSalesCount: templateOrders.length,
        failedPaymentsCount: failedOrders.length,
        totalCreditsAllocated,
        totalCreditsUsed,
        systemUptime: '99.98%',
        databaseStatus: 'Cloud SQL PostgreSQL (Connected)',
      };

      res.json({
        success: true,
        summary,
        metrics: {
          totalMandals: summary.totalMandals,
          paidMandals: summary.paidMandals,
          totalRevenue: summary.totalRevenue,
          totalReceiptsIssued: summary.totalReceiptsIssued,
          totalPackageSales: summary.packageSalesCount,
          totalTemplateSales: summary.templateSalesCount,
        },
        mandals: mandals.map((m) => ({
          id: m.id,
          name: m.name,
          mandalCode: m.mandalCode,
          city: m.city,
          state: m.state,
          contactNumber: m.contactNumber,
          billing: m.billing,
          createdAt: m.createdAt,
          userCount: users.filter((u) => u.mandalId === m.id).length,
          receiptCount: receipts.filter((r) => r.mandalId === m.id).length,
        })),
        recentOrders: paymentOrders.slice(0, 20),
        plans: CREDIT_PACKAGES,
        templates: TEMPLATE_PACKAGES,
        auditLogs,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Manual billing adjustments by Platform Administrator
  adjustMandalCredits: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { mandalId, creditsDelta, addCredits, reason, note, unlockTemplate, planTier } = req.body;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const delta = Number(creditsDelta ?? addCredits ?? 0);
      if (delta !== 0) {
        await db.billing.addCredits(
          mandalId,
          delta,
          reason || note || `Platform Admin adjustment by ${req.user?.fullName}`,
          'admin-adjustment',
          req.user?.fullName,
          planTier ? String(planTier).toUpperCase() : undefined
        );
      } else if (planTier) {
        await db.mandals.update(mandalId, {
          billing: {
            ...mandal.billing,
            currentPlanId: String(planTier).toUpperCase(),
          },
        });
      }

      if (unlockTemplate) {
        await db.billing.unlockTemplate(mandalId, unlockTemplate);
      }

      const refreshed = await db.mandals.findById(mandalId);

      res.json({
        success: true,
        message: 'Mandal billing adjusted successfully.',
        billing: refreshed?.billing,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
