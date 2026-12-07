import { ReceiptTemplateType } from '../types/index.ts';

export type PlanTierId = 'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';

export const PLAN_ORDER: Record<PlanTierId, number> = {
  FREE: 0,
  STARTER: 1,
  GROWTH: 2,
  PRO: 3,
  ENTERPRISE: 4,
};

export interface PlanEntitlements {
  planId: PlanTierId;
  maxMembers: number | null;
  maxUtsavs: number | null;
  maxDocuments: number | null;
  allowedStandeeThemes: Array<'obsidian' | 'celebration' | 'classic'>;
  unlockedTemplates: ReceiptTemplateType[];
  autoEnableAutomations: {
    autoPledgeReminder: boolean;
    autoBudgetAlert: boolean;
    autoDailyDigest: boolean;
    autoCollectorSettlement: boolean;
    autoCaWorkbookSync: boolean;
  };
  styledExcel: boolean;
  allDataBackup: boolean;
  categoryAnalytics: boolean;
  caWorkbookPack: boolean;
}

const ENTITLEMENTS_BY_PLAN: Record<PlanTierId, PlanEntitlements> = {
  FREE: {
    planId: 'FREE',
    maxMembers: 3,
    maxUtsavs: 1,
    maxDocuments: 5,
    allowedStandeeThemes: ['obsidian'],
    unlockedTemplates: ['classic'],
    autoEnableAutomations: {
      autoPledgeReminder: false,
      autoBudgetAlert: false,
      autoDailyDigest: false,
      autoCollectorSettlement: false,
      autoCaWorkbookSync: false,
    },
    styledExcel: false,
    allDataBackup: false,
    categoryAnalytics: false,
    caWorkbookPack: false,
  },
  STARTER: {
    planId: 'STARTER',
    maxMembers: 8,
    maxUtsavs: 3,
    maxDocuments: 25,
    allowedStandeeThemes: ['obsidian', 'celebration', 'classic'],
    unlockedTemplates: ['classic'],
    autoEnableAutomations: {
      autoPledgeReminder: true,
      autoBudgetAlert: false,
      autoDailyDigest: false,
      autoCollectorSettlement: false,
      autoCaWorkbookSync: false,
    },
    styledExcel: true,
    allDataBackup: true,
    categoryAnalytics: false,
    caWorkbookPack: false,
  },
  GROWTH: {
    planId: 'GROWTH',
    maxMembers: 20,
    maxUtsavs: null,
    maxDocuments: null,
    allowedStandeeThemes: ['obsidian', 'celebration', 'classic'],
    unlockedTemplates: ['classic', 'celebration'],
    autoEnableAutomations: {
      autoPledgeReminder: true,
      autoBudgetAlert: true,
      autoDailyDigest: true,
      autoCollectorSettlement: false,
      autoCaWorkbookSync: false,
    },
    styledExcel: true,
    allDataBackup: true,
    categoryAnalytics: true,
    caWorkbookPack: false,
  },
  PRO: {
    planId: 'PRO',
    maxMembers: null,
    maxUtsavs: null,
    maxDocuments: null,
    allowedStandeeThemes: ['obsidian', 'celebration', 'classic'],
    unlockedTemplates: ['classic', 'celebration', 'signature'],
    autoEnableAutomations: {
      autoPledgeReminder: true,
      autoBudgetAlert: true,
      autoDailyDigest: true,
      autoCollectorSettlement: true,
      autoCaWorkbookSync: true,
    },
    styledExcel: true,
    allDataBackup: true,
    categoryAnalytics: true,
    caWorkbookPack: true,
  },
  ENTERPRISE: {
    planId: 'ENTERPRISE',
    maxMembers: null,
    maxUtsavs: null,
    maxDocuments: null,
    allowedStandeeThemes: ['obsidian', 'celebration', 'classic'],
    unlockedTemplates: ['classic', 'celebration', 'signature'],
    autoEnableAutomations: {
      autoPledgeReminder: true,
      autoBudgetAlert: true,
      autoDailyDigest: true,
      autoCollectorSettlement: true,
      autoCaWorkbookSync: true,
    },
    styledExcel: true,
    allDataBackup: true,
    categoryAnalytics: true,
    caWorkbookPack: true,
  },
};

export function normalizePlanId(rawPlan?: string): PlanTierId {
  const upper = (rawPlan || 'FREE').toUpperCase();
  if (upper in PLAN_ORDER) return upper as PlanTierId;
  return 'FREE';
}

export function isPlanAtLeast(currentPlan: string | undefined, requiredPlan: PlanTierId): boolean {
  return PLAN_ORDER[normalizePlanId(currentPlan)] >= PLAN_ORDER[requiredPlan];
}

export function getPlanEntitlements(rawPlan?: string): PlanEntitlements {
  return ENTITLEMENTS_BY_PLAN[normalizePlanId(rawPlan)];
}

export function getUnlockedFeatureSummary(rawPlan?: string): string[] {
  const ent = getPlanEntitlements(rawPlan);
  const items: string[] = [
    ent.maxMembers === null ? 'Unlimited Committee Seats' : `Up to ${ent.maxMembers} Committee Seats`,
    ent.maxUtsavs === null ? 'Unlimited Utsav Campaigns' : `Up to ${ent.maxUtsavs} Utsav Campaigns`,
    ent.maxDocuments === null ? 'Unlimited Document Vault' : `Up to ${ent.maxDocuments} Document Vault Files`,
  ];
  if (ent.allowedStandeeThemes.length === 3) {
    items.push('All 3 UPI QR Counter Standee Themes');
  }
  if (ent.unlockedTemplates.includes('signature')) {
    items.push('Classic, Celebration & Pro Signature Receipt Templates');
  } else if (ent.unlockedTemplates.includes('celebration')) {
    items.push('Celebration Saffron Receipt Template Unlocked');
  }
  if (ent.styledExcel) items.push('Styled Excel (.xls) & All-Data Backup');
  if (ent.categoryAnalytics) items.push('Category Breakdown & Budget Guardrail');
  if (ent.autoEnableAutomations.autoPledgeReminder) items.push('Auto Overdue Pledge WhatsApp Queue');
  if (ent.autoEnableAutomations.autoDailyDigest) items.push('Daily Surplus Digest Automation');
  if (ent.caWorkbookPack) items.push('11-Sheet CA Audit Workbook & Collector EOD Settlement');
  return items;
}
