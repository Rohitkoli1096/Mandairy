import { IMandal } from '../types.ts';

export type PlanTierId = 'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE';

export interface PlanTierSpec {
  id: PlanTierId;
  name: string;
  tagline: string;
  priceInRupees: number;
  creditsIncluded: number;
  maxCollectorsLabel: string;
  maxUtsavsLabel: string;
  includedTemplates: string;
  automationsIncluded: string;
  exportScope: string;
  supportLevel: string;
  highlight?: boolean;
}

export const PLAN_TIER_SPECS: PlanTierSpec[] = [
  {
    id: 'FREE',
    name: 'Free Welcome',
    tagline: 'New Mandal Onboarding',
    priceInRupees: 0,
    creditsIncluded: 30,
    maxCollectorsLabel: 'Up to 3 Karyakartas',
    maxUtsavsLabel: '1 Active Utsav',
    includedTemplates: 'Classic Edition (₹0) + App Seal',
    automationsIncluded: 'WhatsApp Link + Low-Credit Alert',
    exportScope: 'Donor-Named PNG / PDF & CSV',
    supportLevel: 'Standard Email Support',
  },
  {
    id: 'STARTER',
    name: 'Starter Pack',
    tagline: 'Neighborhood Mandals',
    priceInRupees: 79,
    creditsIncluded: 100,
    maxCollectorsLabel: 'Up to 8 Karyakartas',
    maxUtsavsLabel: '3 Utsav Campaigns',
    includedTemplates: 'Classic + Add-on Templates',
    automationsIncluded: '+ Overdue Pledge Reminder Queue',
    exportScope: 'Styled Excel (.xls) + All-Data Backup',
    supportLevel: 'Priority Email & Docs',
  },
  {
    id: 'GROWTH',
    name: 'Growth Pack',
    tagline: 'Most Popular Choice',
    priceInRupees: 199,
    creditsIncluded: 300,
    maxCollectorsLabel: 'Up to 20 Collectors',
    maxUtsavsLabel: 'Unlimited Utsavs',
    includedTemplates: 'Celebration Unlocked + QR Standee',
    automationsIncluded: '+ Budget Guardrail & Daily Digest',
    exportScope: 'Multi-Sheet Excel + Category Pivot',
    supportLevel: 'Fast WhatsApp & Email Desk',
    highlight: true,
  },
  {
    id: 'PRO',
    name: 'Pro Pack',
    tagline: 'Sarvajanik High-Volume',
    priceInRupees: 399,
    creditsIncluded: 1000,
    maxCollectorsLabel: 'Unlimited Collectors & Roles',
    maxUtsavsLabel: 'Unlimited Multi-Year Utsavs',
    includedTemplates: 'Celebration + Pro Signature Unlocked',
    automationsIncluded: '+ Collector EOD Settlement & CA Pack',
    exportScope: '11-Sheet CA Excel (.xls) + Audit PDF',
    supportLevel: 'Dedicated Accountant Assistance',
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise Trust',
    tagline: 'Federations & Multi-Branch',
    priceInRupees: 1499,
    creditsIncluded: 5000,
    maxCollectorsLabel: 'Multi-Branch Sub-Committees',
    maxUtsavsLabel: 'Multi-Branch Unified Archive',
    includedTemplates: 'All Templates + Custom Trust Header',
    automationsIncluded: 'All 7 Automations + Branch Sync',
    exportScope: 'Executive Federation Excel Vault',
    supportLevel: '24/7 Priority Direct Hotline',
  },
];

export interface FeatureDistributionRow {
  category: string;
  feature: string;
  FREE: string | boolean;
  STARTER: string | boolean;
  GROWTH: string | boolean;
  PRO: string | boolean;
  ENTERPRISE: string | boolean;
}

export const FEATURE_DISTRIBUTION_MATRIX: FeatureDistributionRow[] = [
  {
    category: 'Receipts & Quotas',
    feature: 'Verified Digital Receipt Quota (Zero Expiry)',
    FREE: '30',
    STARTER: '100',
    GROWTH: '300',
    PRO: '1,000',
    ENTERPRISE: '5,000+',
  },
  {
    category: 'Receipts & Quotas',
    feature: 'Bilingual Receipts (English / मराठी / हिन्दी) + App Logo Seal',
    FREE: true,
    STARTER: true,
    GROWTH: true,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'Receipts & Quotas',
    feature: 'Donor-Named PNG & A5/A4 Print PDF Download Center',
    FREE: true,
    STARTER: true,
    GROWTH: true,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'System Automations',
    feature: 'Low-Credit Safety Alert & Auto WhatsApp Receipt Link',
    FREE: true,
    STARTER: true,
    GROWTH: true,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'System Automations',
    feature: 'Overdue Pending Pledge WhatsApp Reminder Sweep',
    FREE: false,
    STARTER: true,
    GROWTH: true,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'System Automations',
    feature: 'Utsav Budget Utilization Guardrail & Daily Surplus Digest',
    FREE: false,
    STARTER: false,
    GROWTH: true,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'System Automations',
    feature: 'Automated Collector EOD Cash vs UPI Settlement Sweep',
    FREE: false,
    STARTER: false,
    GROWTH: false,
    PRO: true,
    ENTERPRISE: true,
  },
  {
    category: 'Templates & Branding',
    feature: 'Classic Clean Receipt Format + Mandairy Verification QR',
    FREE: 'Included',
    STARTER: 'Included',
    GROWTH: 'Included',
    PRO: 'Included',
    ENTERPRISE: 'Included',
  },
  {
    category: 'Templates & Branding',
    feature: 'Celebration Saffron & Pro Signature Gold Themes',
    FREE: '₹99 / ₹149 Add-on',
    STARTER: '₹99 / ₹149 Add-on',
    GROWTH: 'Celebration Unlocked',
    PRO: 'Both Unlocked',
    ENTERPRISE: 'All Unlocked + Custom',
  },
  {
    category: 'Templates & Branding',
    feature: 'Print-Ready UPI QR Counter Standee (3 Themes)',
    FREE: 'Standard Counter',
    STARTER: 'All 3 Standee Themes',
    GROWTH: 'All 3 Standee Themes',
    PRO: 'All 3 Standee Themes',
    ENTERPRISE: 'Multi-Counter Standees',
  },
  {
    category: 'Team & Governance',
    feature: 'Committee Member Seats & RBAC Invite Links',
    FREE: 'Up to 3',
    STARTER: 'Up to 8',
    GROWTH: 'Up to 20',
    PRO: 'Unlimited',
    ENTERPRISE: 'Multi-Branch Unlimited',
  },
  {
    category: 'Team & Governance',
    feature: 'Active Utsav Campaigns & Document Vault Storage',
    FREE: '1 Utsav · 5 Files',
    STARTER: '3 Utsavs · 25 Files',
    GROWTH: 'Unlimited Utsavs & Vault',
    PRO: 'Unlimited Archive',
    ENTERPRISE: 'Multi-Branch Vault',
  },
  {
    category: 'Team & Governance',
    feature: 'Tamper-Proof Audit Trail & Void Protection',
    FREE: 'Basic Log',
    STARTER: 'Full Log',
    GROWTH: 'Full Log',
    PRO: 'Compliance Ready',
    ENTERPRISE: 'Federation Audit Archive',
  },
  {
    category: 'Excel & Analytics',
    feature: 'Vargani Inflow vs Cumulative Spend Dual-Axis Graph',
    FREE: 'Standard',
    STARTER: 'Standard',
    GROWTH: 'Dual-Axis + Category',
    PRO: 'Full Collector Breakdown',
    ENTERPRISE: 'Executive Multi-Branch BI',
  },
  {
    category: 'Excel & Analytics',
    feature: 'Styled Pro Excel (.xls) Workbooks & 11-Sheet Backup',
    FREE: 'Core CSV / Sheet',
    STARTER: 'Styled Ledger (.xls)',
    GROWTH: 'Multi-Sheet Analytics',
    PRO: '11-Sheet CA Audit Pack',
    ENTERPRISE: 'Federation Excel Vault',
  },
];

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

export function isPlanAtLeast(mandalOrPlan: IMandal | string | null | undefined, requiredPlan: PlanTierId): boolean {
  const raw =
    typeof mandalOrPlan === 'string'
      ? mandalOrPlan
      : mandalOrPlan?.billing?.currentPlanId || 'FREE';
  return PLAN_ORDER[normalizePlanId(raw)] >= PLAN_ORDER[requiredPlan];
}

export function getPlanEntitlements(mandalOrPlan: IMandal | string | null | undefined): PlanEntitlements {
  const raw =
    typeof mandalOrPlan === 'string'
      ? mandalOrPlan
      : mandalOrPlan?.billing?.currentPlanId || 'FREE';
  return ENTITLEMENTS_BY_PLAN[normalizePlanId(raw)];
}

export function getMandalPlanSummary(mandal: IMandal | null | undefined) {
  const rawId = normalizePlanId(mandal?.billing?.currentPlanId);
  const spec = PLAN_TIER_SPECS.find((p) => p.id === rawId) || PLAN_TIER_SPECS[0];
  return {
    planId: spec.id,
    spec,
    entitlements: ENTITLEMENTS_BY_PLAN[spec.id],
    remainingCredits: mandal?.billing?.receiptCredits ?? 0,
    totalPurchased: mandal?.billing?.totalCreditsPurchased ?? 0,
    creditsUsed: mandal?.billing?.creditsUsed ?? 0,
    unlockedTemplates: mandal?.billing?.unlockedTemplates || ['classic'],
    activeTemplate: mandal?.billing?.activeTemplate || 'classic',
  };
}
