import { Response } from 'express';
import { db } from '../config/db.ts';
import { AuthenticatedRequest } from '../middleware/auth.ts';
import {
  IMandalAutomationConfig,
  PendingStatus,
  TransactionStatus,
  TransactionType,
  UserRole,
  UtsavStatus,
} from '../types/index.ts';
import { logAudit } from '../utils/auditLogger.ts';

export type PlanRankId = 'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';

const PLAN_ORDER: Record<PlanRankId, number> = {
  FREE: 0,
  STARTER: 1,
  GROWTH: 2,
  PRO: 3,
  ENTERPRISE: 4,
};

export interface AutomationRuleMeta {
  key: keyof Pick<
    IMandalAutomationConfig,
    | 'autoLowCreditAlert'
    | 'autoWhatsappDispatch'
    | 'autoPledgeReminder'
    | 'autoBudgetAlert'
    | 'autoDailyDigest'
    | 'autoCollectorSettlement'
    | 'autoCaWorkbookSync'
  >;
  title: string;
  description: string;
  requiredPlan: PlanRankId;
  category: 'CREDITS' | 'COLLECTIONS' | 'BUDGET' | 'FINANCE';
}

export const AUTOMATION_RULES_CATALOG: AutomationRuleMeta[] = [
  {
    key: 'autoLowCreditAlert',
    title: 'Low-Credit Threshold Warning',
    description: 'Automatically trigger high-priority alerts when receipt credits fall below your safety threshold.',
    requiredPlan: 'FREE',
    category: 'CREDITS',
  },
  {
    key: 'autoWhatsappDispatch',
    title: 'Instant WhatsApp Receipt Dispatch',
    description: 'Auto-prepare bilingual donor WhatsApp confirmation links immediately after every receipt issuance.',
    requiredPlan: 'FREE',
    category: 'COLLECTIONS',
  },
  {
    key: 'autoPledgeReminder',
    title: 'Overdue Pledge Follow-Up Queue',
    description: 'Scan pending vargani pledges overdue by N days and generate one-tap WhatsApp reminder messages.',
    requiredPlan: 'STARTER',
    category: 'COLLECTIONS',
  },
  {
    key: 'autoBudgetAlert',
    title: 'Utsav Budget Utilization Guardrail',
    description: 'Flag active festival campaigns automatically when vendor spending reaches your budget threshold %.',
    requiredPlan: 'GROWTH',
    category: 'BUDGET',
  },
  {
    key: 'autoDailyDigest',
    title: 'Automated Daily Surplus Digest',
    description: 'Compile day-end Vargani inflow, expense outflow, net cash surplus, and pending totals in one snapshot.',
    requiredPlan: 'GROWTH',
    category: 'FINANCE',
  },
  {
    key: 'autoCollectorSettlement',
    title: 'Collector EOD Cash Reconciliation',
    description: 'Aggregate Cash vs UPI collections per karyakarta for daily treasurer handover settlement checks.',
    requiredPlan: 'PRO',
    category: 'FINANCE',
  },
  {
    key: 'autoCaWorkbookSync',
    title: 'CA Audit Excel Formatting & Pack',
    description: 'Enable styled multi-sheet SpreadsheetML (.xls) audit workbooks with currency columns and totals.',
    requiredPlan: 'PRO',
    category: 'FINANCE',
  },
];

export const DEFAULT_AUTOMATION_CONFIG: IMandalAutomationConfig = {
  autoWhatsappDispatch: true,
  autoLowCreditAlert: true,
  lowCreditThreshold: 10,
  autoPledgeReminder: false,
  pledgeReminderDays: 3,
  autoBudgetAlert: false,
  budgetAlertPct: 85,
  autoDailyDigest: false,
  autoCollectorSettlement: false,
  autoCaWorkbookSync: false,
};

function getNormalizedPlan(rawPlan?: string): PlanRankId {
  const upper = (rawPlan || 'FREE').toUpperCase();
  if (upper in PLAN_ORDER) return upper as PlanRankId;
  return 'FREE';
}

function isPlanEligible(currentPlan: PlanRankId, requiredPlan: PlanRankId): boolean {
  return PLAN_ORDER[currentPlan] >= PLAN_ORDER[requiredPlan];
}

function mergeConfig(stored?: IMandalAutomationConfig): IMandalAutomationConfig {
  return {
    ...DEFAULT_AUTOMATION_CONFIG,
    ...(stored || {}),
  };
}

function buildOverduePledges(
  pendingList: Awaited<ReturnType<typeof db.pendingVarganis.findByMandal>>,
  mandalName: string,
  reminderDays: number
) {
  const now = Date.now();
  const thresholdMs = reminderDays * 24 * 60 * 60 * 1000;

  return pendingList
    .filter((p) => p.status === PendingStatus.PENDING || p.status === PendingStatus.PARTIAL)
    .map((p) => {
      const refTime = p.dueDate ? new Date(p.dueDate).getTime() : new Date(p.createdAt).getTime() + thresholdMs;
      const isOverdue = Number.isFinite(refTime) ? refTime <= now : false;
      const cleanPhone = (p.mobile || '').replace(/\D/g, '');
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const msg = `Namaskar ${p.personName} ji, a gentle reminder from ${mandalName} regarding your Utsav Vargani pledge of Rs. ${Number(
        p.expectedAmount || 0
      ).toLocaleString('en-IN')}. Ganpati Bappa Morya!`;
      return {
        id: p.id,
        personName: p.personName,
        mobile: p.mobile,
        expectedAmount: Number(p.expectedAmount || 0),
        dueDate: p.dueDate || p.createdAt.split('T')[0],
        status: p.status,
        isOverdue,
        whatsappReminderUrl: waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}` : '',
      };
    })
    .sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue));
}

export const automationController = {
  getAutomations: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId =
        req.user?.role === UserRole.SUPER_ADMIN
          ? (req.query.mandalId as string) || req.user?.mandalId
          : req.user?.mandalId;

      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const [mandal, txs, pendingList, utsavs, logs] = await Promise.all([
        db.mandals.findById(mandalId),
        db.transactions.findByMandal(mandalId),
        db.pendingVarganis.findByMandal(mandalId),
        db.utsavs.findByMandal(mandalId),
        db.auditLogs.findByMandal(mandalId),
      ]);

      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const planId = getNormalizedPlan(mandal.billing?.currentPlanId);
      const config = mergeConfig(mandal.automationConfig);

      const completedTxs = txs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const incomeTxs = completedTxs.filter((t) => t.type === TransactionType.INCOME);
      const expenseTxs = completedTxs.filter((t) => t.type === TransactionType.EXPENSE);

      const totalCollection = incomeTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
      const totalExpense = expenseTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
      const netBalance = totalCollection - totalExpense;

      const pledgeQueue = buildOverduePledges(pendingList, mandal.name, config.pledgeReminderDays);
      const overduePledges = pledgeQueue.filter((p) => p.isOverdue);

      // Per-collector settlement tally
      const collectorMap = new Map<
        string,
        { collectorName: string; cashAmount: number; upiAmount: number; totalAmount: number; receiptCount: number }
      >();
      incomeTxs.forEach((t) => {
        const key = t.collectorName || 'Mandal Office';
        const row = collectorMap.get(key) || {
          collectorName: key,
          cashAmount: 0,
          upiAmount: 0,
          totalAmount: 0,
          receiptCount: 0,
        };
        const amt = Number(t.amount || 0);
        if (t.paymentMode === 'CASH') {
          row.cashAmount += amt;
        } else {
          row.upiAmount += amt;
        }
        row.totalAmount += amt;
        row.receiptCount += 1;
        collectorMap.set(key, row);
      });

      const activeUtsav = utsavs.find((u) => u.status === UtsavStatus.RUNNING) || utsavs[0];
      const activeUtsavSpend = activeUtsav
        ? expenseTxs.filter((t) => t.utsavId === activeUtsav.id).reduce((s, t) => s + Number(t.amount || 0), 0)
        : totalExpense;
      const activeBudget = activeUtsav ? Number(activeUtsav.budget || 0) : 0;
      const budgetUtilizationPct = activeBudget > 0 ? Math.round((activeUtsavSpend / activeBudget) * 100) : 0;

      const remainingCredits = mandal.billing?.receiptCredits ?? 0;

      const catalog = AUTOMATION_RULES_CATALOG.map((rule) => ({
        ...rule,
        enabled: Boolean(config[rule.key]),
        unlocked: isPlanEligible(planId, rule.requiredPlan),
      }));

      const recentRuns = logs
        .filter((l) => l.action === 'AUTOMATION_SWEEP' || l.action === 'AUTOMATION_CONFIG_UPDATED')
        .slice(0, 8);

      res.json({
        success: true,
        planId,
        config,
        catalog,
        telemetry: {
          remainingCredits,
          isLowCredits: remainingCredits <= config.lowCreditThreshold,
          totalCollection,
          totalExpense,
          netBalance,
          pendingCount: pledgeQueue.length,
          overdueCount: overduePledges.length,
          budgetUtilizationPct,
          budgetExceededAlert: budgetUtilizationPct >= config.budgetAlertPct,
          activeUtsavName: activeUtsav?.name || 'All Festivals',
          overduePledges: pledgeQueue.slice(0, 12),
          collectorSettlement: Array.from(collectorMap.values()).sort((a, b) => b.totalAmount - a.totalAmount),
        },
        recentRuns,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  updateAutomations: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const mandal = await db.mandals.findById(mandalId);
      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const planId = getNormalizedPlan(mandal.billing?.currentPlanId);
      const currentConfig = mergeConfig(mandal.automationConfig);
      const body = req.body || {};

      // Validate numeric bounds strictly
      let nextLowCreditThreshold = currentConfig.lowCreditThreshold;
      if (body.lowCreditThreshold !== undefined) {
        const parsed = Number(body.lowCreditThreshold);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
          res.status(400).json({
            success: false,
            message: 'Low-credit threshold must be a whole number between 1 and 200.',
          });
          return;
        }
        nextLowCreditThreshold = parsed;
      }

      let nextPledgeReminderDays = currentConfig.pledgeReminderDays;
      if (body.pledgeReminderDays !== undefined) {
        const parsed = Number(body.pledgeReminderDays);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 30) {
          res.status(400).json({
            success: false,
            message: 'Pledge reminder days must be a whole number between 1 and 30.',
          });
          return;
        }
        nextPledgeReminderDays = parsed;
      }

      let nextBudgetAlertPct = currentConfig.budgetAlertPct;
      if (body.budgetAlertPct !== undefined) {
        const parsed = Number(body.budgetAlertPct);
        if (!Number.isInteger(parsed) || parsed < 50 || parsed > 100) {
          res.status(400).json({
            success: false,
            message: 'Budget alert percentage must be a whole number between 50 and 100.',
          });
          return;
        }
        nextBudgetAlertPct = parsed;
      }

      const nextConfig: IMandalAutomationConfig = {
        ...currentConfig,
        lowCreditThreshold: nextLowCreditThreshold,
        pledgeReminderDays: nextPledgeReminderDays,
        budgetAlertPct: nextBudgetAlertPct,
      };

      // Validate boolean toggles & plan entitlements
      for (const rule of AUTOMATION_RULES_CATALOG) {
        if (body[rule.key] !== undefined) {
          if (typeof body[rule.key] !== 'boolean') {
            res.status(400).json({
              success: false,
              message: `Invalid boolean value for automation rule '${rule.key}'.`,
            });
            return;
          }
          const wantsEnable = Boolean(body[rule.key]);
          if (wantsEnable && !isPlanEligible(planId, rule.requiredPlan)) {
            res.status(403).json({
              success: false,
              message: `${rule.title} requires the ${rule.requiredPlan} plan or higher. Upgrade in Billing to activate.`,
            });
            return;
          }
          nextConfig[rule.key] = wantsEnable;
        }
      }

      await db.mandals.update(mandalId, { automationConfig: nextConfig });

      await logAudit({
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'AUTOMATION_CONFIG_UPDATED',
        entity: 'Automation',
        entityId: mandalId,
        details: `Updated automation rules (lowCredit=${nextConfig.lowCreditThreshold}, pledgeDays=${nextConfig.pledgeReminderDays}, budgetPct=${nextConfig.budgetAlertPct}%).`,
      });

      res.json({
        success: true,
        message: 'Mandal automation rules saved.',
        config: nextConfig,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  runSweep: async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const mandalId = req.user?.mandalId;
      if (!mandalId) {
        res.status(400).json({ success: false, message: 'Mandal ID required.' });
        return;
      }

      const { action } = (req.body || {}) as { action?: string };
      const allowedActions = ['PLEDGE_REMINDERS', 'DAILY_DIGEST', 'COLLECTOR_RECONCILIATION', 'BUDGET_CHECK'] as const;
      if (!action || !allowedActions.includes(action as any)) {
        res.status(400).json({
          success: false,
          message: 'Valid automation sweep action required (PLEDGE_REMINDERS, DAILY_DIGEST, COLLECTOR_RECONCILIATION, BUDGET_CHECK).',
        });
        return;
      }

      const [mandal, txs, pendingList, utsavs] = await Promise.all([
        db.mandals.findById(mandalId),
        db.transactions.findByMandal(mandalId),
        db.pendingVarganis.findByMandal(mandalId),
        db.utsavs.findByMandal(mandalId),
      ]);

      if (!mandal) {
        res.status(404).json({ success: false, message: 'Mandal not found.' });
        return;
      }

      const planId = getNormalizedPlan(mandal.billing?.currentPlanId);
      const config = mergeConfig(mandal.automationConfig);

      if (action === 'PLEDGE_REMINDERS' && !isPlanEligible(planId, 'STARTER')) {
        res.status(403).json({
          success: false,
          message: 'Overdue Pledge Reminder Sweep requires STARTER plan or higher.',
        });
        return;
      }
      if (action === 'DAILY_DIGEST' && !isPlanEligible(planId, 'GROWTH')) {
        res.status(403).json({
          success: false,
          message: 'Automated Daily Surplus Digest requires GROWTH plan or higher.',
        });
        return;
      }
      if (action === 'COLLECTOR_RECONCILIATION' && !isPlanEligible(planId, 'PRO')) {
        res.status(403).json({
          success: false,
          message: 'Collector EOD Settlement Sweep requires PRO plan or higher.',
        });
        return;
      }

      const completedTxs = txs.filter((t) => t.status === TransactionStatus.COMPLETED);
      const incomeTxs = completedTxs.filter((t) => t.type === TransactionType.INCOME);
      const expenseTxs = completedTxs.filter((t) => t.type === TransactionType.EXPENSE);
      const totalCollection = incomeTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
      const totalExpense = expenseTxs.reduce((s, t) => s + Number(t.amount || 0), 0);
      const netBalance = totalCollection - totalExpense;

      const pledgeQueue = buildOverduePledges(pendingList, mandal.name, config.pledgeReminderDays);
      const overduePledges = pledgeQueue.filter((p) => p.isOverdue);
      const nowIso = new Date().toISOString();

      const updatedConfig: IMandalAutomationConfig = {
        ...config,
        lastSweepAt: nowIso,
      };

      let message = 'Automation check completed.';
      if (action === 'PLEDGE_REMINDERS') {
        message = `Scanned ${pledgeQueue.length} pending pledges (${overduePledges.length} overdue ready for WhatsApp follow-up).`;
      } else if (action === 'DAILY_DIGEST') {
        updatedConfig.lastDigestSummary = {
          generatedAt: nowIso,
          totalCollection,
          totalExpense,
          netBalance,
          pendingCount: pledgeQueue.length,
          overdueCount: overduePledges.length,
          receiptCredits: mandal.billing?.receiptCredits ?? 0,
        };
        message = `Daily Surplus Digest generated: ₹${totalCollection.toLocaleString('en-IN')} collected, ₹${netBalance.toLocaleString('en-IN')} net surplus.`;
      } else if (action === 'COLLECTOR_RECONCILIATION') {
        message = `Reconciled Cash & UPI collections across ${new Set(incomeTxs.map((t) => t.collectorName || 'Office')).size} collectors.`;
      } else if (action === 'BUDGET_CHECK') {
        const runningUtsav = utsavs.find((u) => u.status === UtsavStatus.RUNNING) || utsavs[0];
        const spendPct =
          runningUtsav && runningUtsav.budget > 0
            ? Math.round(
                (expenseTxs
                  .filter((t) => t.utsavId === runningUtsav.id)
                  .reduce((s, t) => s + Number(t.amount || 0), 0) /
                  runningUtsav.budget) *
                  100
              )
            : 0;
        message = `${runningUtsav?.name || 'Mandal'} budget utilization stands at ${spendPct}% (guardrail: ${config.budgetAlertPct}%).`;
      }

      await db.mandals.update(mandalId, { automationConfig: updatedConfig });

      await logAudit({
        mandalId,
        userId: req.user!.id,
        userName: req.user!.fullName,
        userRole: req.user!.role,
        action: 'AUTOMATION_SWEEP',
        entity: 'Automation',
        entityId: mandalId,
        details: `[${action}] ${message}`,
      });

      res.json({
        success: true,
        action,
        executedAt: nowIso,
        message,
        config: updatedConfig,
        overduePledges: pledgeQueue.slice(0, 12),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};
