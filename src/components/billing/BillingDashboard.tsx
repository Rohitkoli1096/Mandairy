import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  History,
  Printer,
  ChevronRight,
  Lock,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import {
  IMandalBilling,
  ICreditLedgerEntry,
  IPaymentOrder,
  ICreditPackage,
} from '../../types.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import {
  PLAN_TIER_SPECS,
  PLAN_ORDER,
  FEATURE_DISTRIBUTION_MATRIX,
  getMandalPlanSummary,
  normalizePlanId,
} from '../../utils/planFeatures.ts';
import { RazorpayCheckoutModal, CheckoutSessionOrder } from './RazorpayCheckoutModal.tsx';

interface BillingDashboardProps {
  onNavigateToTemplates?: () => void;
}

type BillingSectionTab = 'plans' | 'features' | 'history';

export const BillingDashboard: React.FC<BillingDashboardProps> = ({ onNavigateToTemplates }) => {
  const { user, mandal, refreshMandal } = useAuth();
  const [billing, setBilling] = useState<IMandalBilling | null>(null);
  const [ledger, setLedger] = useState<ICreditLedgerEntry[]>([]);
  const [orders, setOrders] = useState<IPaymentOrder[]>([]);
  const [packages, setPackages] = useState<ICreditPackage[]>([]);
  const [razorpayLiveMode, setRazorpayLiveMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingOrder, setIsCreatingOrder] = useState<string | null>(null);
  const [checkoutOrder, setCheckoutOrder] = useState<CheckoutSessionOrder | null>(null);
  const [activatedSummary, setActivatedSummary] = useState<{
    planName: string;
    creditsAdded: number;
    features: string[];
  } | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<BillingSectionTab>('plans');
  const [activeLedgerFilter, setActiveLedgerFilter] = useState<string>('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState<IPaymentOrder | null>(null);
  const [mobileMatrixTier, setMobileMatrixTier] = useState<'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE'>('GROWTH');

  const loadBillingData = async () => {
    setIsLoading(true);
    try {
      const res = await api.getBilling();
      setBilling(res.billing);
      setLedger(res.ledger || []);
      setOrders(res.orders || []);
      setPackages(res.creditPackages || []);
      setRazorpayLiveMode(Boolean(res.razorpayLiveMode));
    } catch (err: any) {
      console.error('Failed to load billing:', err);
      setMessage({ type: 'error', text: err.message || 'Could not load billing information.' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBillingData();
  }, []);

  const handleInitiateCheckout = async (pkg: ICreditPackage) => {
    const price = pkg.priceInRupees ?? (pkg as any).price ?? 0;
    if (price === 0) {
      setMessage({ type: 'success', text: 'Free Welcome 30 credits are automatically allocated on registration.' });
      return;
    }

    setIsCreatingOrder(pkg.id);
    setMessage(null);
    setActivatedSummary(null);

    try {
      const orderRes = await api.createBillingOrder('CREDIT_PACK', pkg.id);

      if (orderRes.freeUnlocked) {
        setMessage({ type: 'success', text: orderRes.message || 'Package unlocked!' });
        await refreshMandal();
        await loadBillingData();
        return;
      }

      setCheckoutOrder({
        orderId: orderRes.orderId,
        amount: orderRes.amount,
        priceInRupees: price,
        currency: orderRes.currency || 'INR',
        key: orderRes.key,
        liveMode: Boolean(orderRes.liveMode),
        type: 'CREDIT_PACK',
        packageId: pkg.id,
        title: `${pkg.name} Subscription`,
        subtitle: `${pkg.credits.toLocaleString('en-IN')} Receipt Credits + Tier Entitlements`,
        creditsAdded: pkg.credits,
        benefits: pkg.features,
        sandboxVerification: orderRes.sandboxVerification,
      });
    } catch (err: any) {
      console.error('Order creation failed:', err);
      setMessage({ type: 'error', text: err.message || 'Could not initialize Razorpay checkout.' });
    } finally {
      setIsCreatingOrder(null);
    }
  };

  const handleCheckoutVerified = async (verifyRes: any) => {
    const purchasedPkg = checkoutOrder;
    setCheckoutOrder(null);

    await refreshMandal();
    await loadBillingData();

    const assignedFeatures: string[] = Array.isArray(verifyRes?.unlockedFeatures)
      ? verifyRes.unlockedFeatures
      : purchasedPkg?.benefits || [];

    setActivatedSummary({
      planName: verifyRes?.billing?.currentPlanId || purchasedPkg?.packageId || 'ACTIVE',
      creditsAdded: purchasedPkg?.creditsAdded || 0,
      features: assignedFeatures,
    });
    setMessage({
      type: 'success',
      text: `Payment verified via Razorpay! Added ${purchasedPkg?.creditsAdded || 0} receipt credits and assigned your ${
        verifyRes?.billing?.currentPlanId || purchasedPkg?.packageId
      } plan features.`,
    });
  };

  const remaining = billing?.receiptCredits ?? 0;
  const total = billing?.totalCreditsPurchased || 30;
  const used = billing?.creditsUsed ?? (billing as any)?.receiptsIssuedCount ?? 0;
  const usagePercentage = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;

  const planSummary = getMandalPlanSummary(
    mandal
      ? {
          ...mandal,
          billing: billing || mandal.billing,
        }
      : mandal
  );
  const currentPlan = planSummary.planId;
  const activeTemplateName = billing?.activeTemplate || (billing as any)?.activeTemplateStyle || 'classic';

  const corePackages = packages.filter((p) => p.id.toUpperCase() !== 'ENTERPRISE');
  const enterprisePkg = packages.find((p) => p.id.toUpperCase() === 'ENTERPRISE');

  const isLowCredits = remaining <= 6 && remaining > 0;
  const isZeroCredits = remaining <= 0;

  const filteredLedger = ledger.filter((entry) => {
    if (activeLedgerFilter === 'ALL') return true;
    return entry.type === activeLedgerFilter;
  });

  const unlockedFeatureChecklist = [
    {
      label: 'Committee Karyakarta Seats',
      currentValue:
        planSummary.entitlements.maxMembers === null
          ? 'Unlimited Seats'
          : `Up to ${planSummary.entitlements.maxMembers} Seats`,
      unlocked: true,
      requiredPlan: 'FREE',
    },
    {
      label: 'Active Utsav Campaigns',
      currentValue:
        planSummary.entitlements.maxUtsavs === null
          ? 'Unlimited Campaigns'
          : `Up to ${planSummary.entitlements.maxUtsavs} Campaign(s)`,
      unlocked: true,
      requiredPlan: 'FREE',
    },
    {
      label: 'Document Vault Storage',
      currentValue:
        planSummary.entitlements.maxDocuments === null
          ? 'Unlimited Vault Files'
          : `Up to ${planSummary.entitlements.maxDocuments} Files`,
      unlocked: true,
      requiredPlan: 'FREE',
    },
    {
      label: 'Styled Excel (.xls) & All-Data Backup',
      currentValue: planSummary.entitlements.styledExcel ? 'Active' : 'Upgrade to STARTER (₹79)',
      unlocked: planSummary.entitlements.styledExcel,
      requiredPlan: 'STARTER',
    },
    {
      label: 'Overdue Pledge WhatsApp Automation',
      currentValue: PLAN_ORDER[currentPlan] >= PLAN_ORDER.STARTER ? 'Active & Enabled' : 'Upgrade to STARTER (₹79)',
      unlocked: PLAN_ORDER[currentPlan] >= PLAN_ORDER.STARTER,
      requiredPlan: 'STARTER',
    },
    {
      label: 'All 3 UPI QR Counter Standee Themes',
      currentValue:
        planSummary.entitlements.allowedStandeeThemes.length === 3
          ? 'All 3 Themes Unlocked'
          : '1 Theme (Obsidian)',
      unlocked: planSummary.entitlements.allowedStandeeThemes.length === 3,
      requiredPlan: 'STARTER',
    },
    {
      label: 'Category Analytics & Budget Guardrails',
      currentValue: planSummary.entitlements.categoryAnalytics
        ? 'Active & Enabled'
        : 'Upgrade to GROWTH (₹199)',
      unlocked: planSummary.entitlements.categoryAnalytics,
      requiredPlan: 'GROWTH',
    },
    {
      label: 'Celebration Saffron Receipt Template',
      currentValue: planSummary.unlockedTemplates.includes('celebration')
        ? 'Unlocked Lifetime'
        : 'Included in GROWTH (₹199)',
      unlocked: planSummary.unlockedTemplates.includes('celebration'),
      requiredPlan: 'GROWTH',
    },
    {
      label: 'Pro Signature Template & 11-Sheet CA Audit Pack',
      currentValue: planSummary.entitlements.caWorkbookPack
        ? 'Active & Enabled'
        : 'Upgrade to PRO (₹399)',
      unlocked: planSummary.entitlements.caWorkbookPack,
      requiredPlan: 'PRO',
    },
  ];

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 shadow-xs">
        <MandairyLogoLoader
          size="lg"
          label="Loading Billing & Subscriptions..."
          sublabel="Synchronizing Razorpay gateway status, credits, and plan features"
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isCreatingOrder && (
        <MandairyLogoLoader
          overlay
          size="md"
          label="Preparing Razorpay Order..."
          sublabel="Generating secure payment order on server"
        />
      )}

      {/* Clean Header + Section Switcher */}
      <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="h-1 w-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <span className="text-[#10B981]">Subscriptions &amp; Credits</span>
              <span aria-hidden="true">·</span>
              <span>{razorpayLiveMode ? 'Razorpay Live Gateway' : 'Razorpay Verified Checkout'}</span>
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0D0E10] tracking-tight mt-0.5">
              Mandairy Plans &amp; Razorpay Billing
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Upgrade your Mandal tier to unlock seats, Utsav ledgers, templates, and automations immediately for{' '}
              <strong className="text-[#0D0E10]">{mandal?.name}</strong>.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-[#F8FAFC] p-1 self-start lg:self-auto">
            {(
              [
                { id: 'plans', label: 'Plans & Checkout' },
                { id: 'features', label: 'My Features' },
                { id: 'history', label: `Ledger (${orders.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#0D0E10] text-[#D2F801]'
                    : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Consolidated 2-Column Subscription Overview Bar */}
        <div className="border-t border-slate-200 bg-[#FAFAFA] px-5 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-bold text-[#0D0E10] uppercase tracking-wide">
                  {planSummary.spec.name} ({currentPlan})
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{activeTemplateName} receipt</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">
                  {remaining}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  receipt credits left ({used} used of {total})
                </span>
              </div>
              <div className="h-2 w-full sm:w-72 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    remaining > 10 ? 'bg-[#10B981]' : remaining > 0 ? 'bg-amber-600' : 'bg-red-600'
                  }`}
                  style={{ width: `${Math.max(4, Math.min(100, (remaining / total) * 100))}%` }}
                />
              </div>
            </div>

            {onNavigateToTemplates && (
              <button
                type="button"
                onClick={onNavigateToTemplates}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0D0E10] hover:border-[#0D0E10] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5 text-[#10B981]" />
                <span>Templates ({planSummary.unlockedTemplates.length}/3)</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-2 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-5 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seats</p>
              <p className="font-bold text-[#0D0E10] mt-0.5 truncate">
                {planSummary.entitlements.maxMembers ?? 'Unlimited'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Utsavs</p>
              <p className="font-bold text-[#0D0E10] mt-0.5 truncate">
                {planSummary.entitlements.maxUtsavs ?? 'Unlimited'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exports</p>
              <p className="font-bold text-[#10B981] mt-0.5 truncate">
                {planSummary.entitlements.caWorkbookPack
                  ? '11-Sheet CA'
                  : planSummary.entitlements.styledExcel
                  ? 'Excel (.xls)'
                  : 'Core CSV'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {message && (
        <div
          className={`flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-semibold border ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage(null)}
            className="text-[11px] uppercase tracking-wider opacity-70 hover:opacity-100 cursor-pointer shrink-0 ml-3"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Newly Activated Subscription Feature Breakdown */}
      {activatedSummary && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#10B981]" />
              <div>
                <h2 className="font-heading text-sm font-extrabold text-[#0D0E10]">
                  {activatedSummary.planName} Plan Active · +{activatedSummary.creditsAdded} Credits Added
                </h2>
                <p className="text-[11px] text-emerald-800">
                  All plan features and automations below have been assigned to {mandal?.name}.
                </p>
              </div>
            </div>
            {onNavigateToTemplates && (
              <button
                type="button"
                onClick={onNavigateToTemplates}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0D0E10] px-3.5 py-1.5 text-[11px] font-bold text-[#D2F801] cursor-pointer"
              >
                <span>Inspect Receipt Templates</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {activatedSummary.features.map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Low / Zero Credit Warning */}
      {isZeroCredits && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-extrabold text-red-900">Receipt Quota Exhausted (0 Credits Remaining)</h3>
              <p className="text-xs text-red-700 mt-0.5">
                Existing receipts remain archived, while issuing new receipts pauses until you recharge via Razorpay below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 shrink-0 cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Recharge From ₹79</span>
          </button>
        </div>
      )}

      {!isZeroCredits && isLowCredits && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-amber-950">
              Low Credit Alert: Only {remaining} receipt{remaining > 1 ? 's' : ''} remaining. Top up before collection hours.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-[#0D0E10] px-4 py-1.5 text-xs font-bold text-[#D2F801] shrink-0 cursor-pointer"
          >
            Top Up Now
          </button>
        </div>
      )}

      {/* TAB 1: PLANS & RAZORPAY CHECKOUT */}
      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div id="credit-packages" className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-slate-100">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  One-Time Plan &amp; Credit Packages · Zero Expiry
                </p>
                <h2 className="font-heading text-lg sm:text-xl font-extrabold text-[#0D0E10] mt-0.5">
                  Choose a Subscription Tier to Unlock Features
                </h2>
              </div>
              <p className="text-[11px] text-slate-500">
                Upgrades never overwrite existing credits and keep your highest unlocked plan permanently.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
              {corePackages.map((pkg) => {
                const price = pkg.priceInRupees ?? (pkg as any).price ?? 0;
                const pkgPlan = normalizePlanId(pkg.id);
                const isFree = price === 0;
                const isPopular = pkgPlan === 'GROWTH';
                const isCurrentTier = pkgPlan === currentPlan;
                const isHigherThanCurrent = PLAN_ORDER[pkgPlan] > PLAN_ORDER[currentPlan];
                const costPerReceipt = pkg.credits > 0 ? (price / pkg.credits).toFixed(2) : '0';

                return (
                  <div
                    key={pkg.id}
                    className={`flex flex-col rounded-2xl border p-5 transition-colors ${
                      isPopular
                        ? 'border-2 border-[#10B981] bg-emerald-50/15 shadow-xs'
                        : isCurrentTier
                        ? 'border-2 border-[#0D0E10] bg-white'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider mb-2">
                      <span className={isPopular ? 'text-[#10B981]' : 'text-slate-400'}>
                        {isPopular ? 'Most Popular' : pkg.badge}
                      </span>
                      {isCurrentTier && (
                        <span className="rounded-lg bg-[#0D0E10] px-2.5 py-0.5 text-[#D2F801]">Active</span>
                      )}
                    </div>

                    <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">{pkg.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 min-h-[32px]">{pkg.description}</p>

                    <div className="my-4 pb-4 border-b border-slate-100">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold text-[#0D0E10] font-heading tabular-nums">
                          {isFree ? '₹0' : `₹${price}`}
                        </span>
                        <span className="text-xs text-slate-500">one-time</span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-[#10B981] tabular-nums">
                        +{pkg.credits} Receipts ({isFree ? 'Starter grant' : `₹${costPerReceipt}/receipt`})
                      </p>
                    </div>

                    <ul className="mb-5 space-y-2 text-xs text-slate-600 flex-1">
                      {pkg.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0 mt-0.5" />
                          <span className="leading-snug">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => handleInitiateCheckout(pkg)}
                      disabled={isCreatingOrder === pkg.id || (isFree && billing?.receiptCredits !== undefined)}
                      className={`w-full min-h-[40px] rounded-lg py-2.5 px-4 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                        isFree
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                          : isPopular
                          ? 'bg-[#D2F801] border border-[#BFE200] text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer'
                          : 'bg-[#0D0E10] text-white hover:bg-black cursor-pointer'
                      }`}
                    >
                      {isFree ? (
                        <span>Included Free</span>
                      ) : (
                        <>
                          <CreditCard className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {isHigherThanCurrent
                              ? `Upgrade · ₹${price}`
                              : `Add ${pkg.credits} Credits · ₹${price}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Enterprise Custom Tier Card */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-lg bg-[#0D0E10] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D2F801]">
                    Enterprise Trust
                  </span>
                  <span className="font-bold text-[#10B981]">5,000 Receipts · ₹1,499 One-Time</span>
                </div>
                <h4 className="text-sm font-extrabold text-[#0D0E10]">
                  Trust Federations &amp; Multi-Branch Mandals (5,000+ Receipts)
                </h4>
                <p className="text-xs text-slate-500">
                  Unlocks all 7 system automations, Pro Signature + Celebration templates, multi-branch seats, and CA audit archive.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {enterprisePkg && (
                  <button
                    type="button"
                    disabled={isCreatingOrder === enterprisePkg.id}
                    onClick={() => handleInitiateCheckout(enterprisePkg)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0D0E10] px-4 py-2.5 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer whitespace-nowrap"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Upgrade Enterprise (₹1,499)</span>
                  </button>
                )}
                <a
                  href="mailto:rohitkoli97p@gmail.com?subject=Enterprise%20Mandal%20Inquiry"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <span>Contact Desk</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Plan Feature Comparison Matrix */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-[#F8FAFC] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Plan Feature Distribution
                </p>
                <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                  Feature Breakdown Across Free, Starter, Growth, Pro &amp; Enterprise
                </h2>
              </div>
              <span className="rounded-lg bg-white border border-slate-200 px-3 py-1 font-mono text-xs font-bold text-[#0D0E10]">
                Active: {currentPlan}
              </span>
            </div>

            {/* Mobile Plan Selector + Stacked Matrix */}
            <div className="md:hidden p-4 space-y-3">
              <div className="grid grid-cols-5 gap-1.5">
                {PLAN_TIER_SPECS.map((tier) => {
                  const selected = tier.id === mobileMatrixTier;
                  const isCurrent = tier.id === currentPlan;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setMobileMatrixTier(tier.id as any)}
                      className={`rounded-xl border px-1 py-2 text-center transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#0D0E10] bg-[#0D0E10] text-white'
                          : isCurrent
                          ? 'border-[#10B981] bg-emerald-50 text-[#0D0E10]'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      <span className="block text-[9px] font-extrabold tracking-tight truncate">{tier.id}</span>
                      <span className={`block text-[10px] font-mono font-bold ${selected ? 'text-[#D2F801]' : 'text-[#10B981]'}`}>
                        {tier.priceInRupees === 0 ? '₹0' : `₹${tier.priceInRupees}`}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {FEATURE_DISTRIBUTION_MATRIX.map((row) => {
                  const val = row[mobileMatrixTier];
                  return (
                    <div key={row.feature} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          {row.category}
                        </span>
                        <span className="block font-semibold text-[#0D0E10] leading-snug">{row.feature}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        {val === true ? (
                          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                        ) : val === false ? (
                          <span className="text-slate-300 font-bold">—</span>
                        ) : (
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0D0E10]">
                            {val}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hidden md:block max-h-[52vh] min-h-[220px] overflow-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0]">
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 whitespace-nowrap">Category</th>
                    <th className="py-3 px-4 whitespace-nowrap">Platform Capability</th>
                    {PLAN_TIER_SPECS.map((tier) => {
                      const active = tier.id === currentPlan;
                      return (
                        <th
                          key={tier.id}
                          className={`py-3 px-3 text-center whitespace-nowrap ${
                            active ? 'bg-[#0D0E10] text-white' : ''
                          }`}
                        >
                          <span className="block">{tier.id}</span>
                          <span className={`text-[10px] font-mono ${active ? 'text-[#D2F801]' : 'text-[#10B981]'}`}>
                            {tier.priceInRupees === 0 ? '₹0' : `₹${tier.priceInRupees}`}
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FEATURE_DISTRIBUTION_MATRIX.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 text-[10px] font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                        {row.category}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#0D0E10]">{row.feature}</td>
                      {(['FREE', 'STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] as const).map((tierId) => {
                        const val = row[tierId];
                        const active = tierId === currentPlan;
                        return (
                          <td
                            key={tierId}
                            className={`py-2.5 px-3 text-center text-[11px] ${
                              active ? 'bg-emerald-50/40 font-bold text-[#0D0E10]' : 'text-slate-600'
                            }`}
                          >
                            {val === true ? (
                              <CheckCircle2 className="h-4 w-4 text-[#10B981] mx-auto" />
                            ) : val === false ? (
                              <span className="text-slate-300">—</span>
                            ) : (
                              <span>{val}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ASSIGNED & LOCKED FEATURES BREAKDOWN */}
      {activeTab === 'features' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                Real-Time Feature Entitlements · {currentPlan} Tier
              </p>
              <h2 className="font-heading text-lg font-extrabold text-[#0D0E10]">
                Assigned Capabilities for {mandal?.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('plans')}
              className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer whitespace-nowrap"
            >
              Upgrade Plan Tiers
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unlockedFeatureChecklist.map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-2.5 ${
                  item.unlocked ? 'border-slate-200 bg-white' : 'border-slate-200 bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#0D0E10] leading-snug">{item.label}</p>
                  {item.unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                  ) : (
                    <Lock className="h-4 w-4 text-amber-600 shrink-0" />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                  <span className={item.unlocked ? 'font-bold text-[#10B981]' : 'font-semibold text-slate-500'}>
                    {item.currentValue}
                  </span>
                  {!item.unlocked && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetPkg = packages.find((p) => p.id.toUpperCase() === item.requiredPlan);
                        if (targetPkg) handleInitiateCheckout(targetPkg);
                        else setActiveTab('plans');
                      }}
                      className="font-bold text-[#0D0E10] hover:underline cursor-pointer shrink-0"
                    >
                      Unlock →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CREDIT AUDIT LEDGER & PAYMENT ORDERS */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {/* Credit Ledger History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#0D0E10]" />
                <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">Credit Audit Ledger</h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">({ledger.length})</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Filter:</span>
                <select
                  value={activeLedgerFilter}
                  onChange={(e) => setActiveLedgerFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D0E10] focus:outline-none focus:border-[#0D0E10]"
                >
                  <option value="ALL">All Entries</option>
                  <option value="CREDIT">Recharges (+)</option>
                  <option value="DEBIT">Receipt Deductions (-)</option>
                  <option value="REFUND">Refunds</option>
                </select>
              </div>
            </div>

            {filteredLedger.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No ledger transactions found.</div>
            ) : (
              <>
                <div className="md:hidden mt-4 space-y-2.5 max-h-[52vh] overflow-y-auto">
                  {filteredLedger.map((entry) => {
                    const isCredit = entry.type === 'CREDIT' || entry.type === 'REFUND';
                    return (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[10px] font-bold ${
                                isCredit
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-white text-slate-700 border border-slate-200'
                              }`}
                            >
                              {entry.type}
                            </span>
                            <p className="mt-1 text-[11px] font-mono text-slate-500 tabular-nums">
                              {new Date(entry.createdAt).toLocaleString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className={`text-sm font-extrabold ${isCredit ? 'text-[#10B981]' : 'text-red-600'}`}>
                              {isCredit ? `+${Math.abs(entry.amount)}` : `-${Math.abs(entry.amount)}`}
                            </p>
                            <p className="text-[11px] font-semibold text-[#0D0E10]">Bal: {entry.balanceAfter}</p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 leading-snug border-t border-slate-200/70 pt-2">
                          {entry.reason || (entry as any).description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block mt-4 max-h-[52vh] min-h-[220px] overflow-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3 whitespace-nowrap">Date &amp; Time</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Transaction Type</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Change</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Balance After</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Description / Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredLedger.map((entry) => {
                        const isCredit = entry.type === 'CREDIT' || entry.type === 'REFUND';
                        return (
                          <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                              {new Date(entry.createdAt).toLocaleString('en-IN', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center rounded-lg px-2.5 py-0.5 text-[10px] font-bold ${
                                  isCredit
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {entry.type}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-bold font-mono tabular-nums whitespace-nowrap">
                              <span className={isCredit ? 'text-[#10B981]' : 'text-red-600'}>
                                {isCredit ? `+${Math.abs(entry.amount)}` : `-${Math.abs(entry.amount)}`}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono font-bold text-[#0D0E10] tabular-nums whitespace-nowrap">
                              {entry.balanceAfter} credits
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{entry.reason || (entry as any).description}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Payment Orders & Invoices History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#0D0E10]" />
                <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                  Razorpay Payment History &amp; Invoices
                </h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">({orders.length})</span>
              </div>
            </div>

            {orders.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No payment records found.</div>
            ) : (
              <>
                <div className="md:hidden mt-4 space-y-2.5 max-h-[52vh] overflow-y-auto">
                  {orders.map((order) => {
                    const itemPkg = order.packageId || (order as any).itemId || '';
                    const label =
                      order.type === 'CREDIT_PACK' || (order as any).itemType === 'CREDIT_PACKAGE'
                        ? `${itemPkg.toUpperCase()} Plan & Credits`
                        : `Template: ${itemPkg.toUpperCase()}`;
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#0D0E10] truncate">{label}</p>
                            <p className="text-[11px] font-mono text-slate-500 truncate">{order.orderId || order.id}</p>
                          </div>
                          <p className="font-mono text-sm font-extrabold text-[#0D0E10] tabular-nums shrink-0">
                            ₹{order.amount}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[10px] font-bold ${
                                order.status === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : order.status === 'CREATED' || (order.status as any) === 'PENDING'
                                  ? 'bg-white text-slate-700 border border-slate-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {order.status === 'PAID' && <CheckCircle2 className="h-3 w-3" />}
                              {order.status}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {new Date(order.createdAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(order)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#0D0E10] hover:border-[#0D0E10] cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Receipt</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block mt-4 max-h-[52vh] min-h-[220px] overflow-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3 whitespace-nowrap">Order ID</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Item / Package</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Amount</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Date</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {orders.map((order) => {
                        const itemPkg = order.packageId || (order as any).itemId || '';
                        return (
                          <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-[#0D0E10] whitespace-nowrap">
                              {order.orderId || order.id}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#0D0E10]">
                              {order.type === 'CREDIT_PACK' || (order as any).itemType === 'CREDIT_PACKAGE'
                                ? `${itemPkg.toUpperCase()} Plan & Credits`
                                : `Template: ${itemPkg.toUpperCase()}`}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-[#0D0E10] tabular-nums whitespace-nowrap">
                              ₹{order.amount}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px] tabular-nums whitespace-nowrap">
                              {new Date(order.createdAt).toLocaleDateString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-[10px] font-bold ${
                                  order.status === 'PAID'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : order.status === 'CREATED' || (order.status as any) === 'PENDING'
                                    ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                    : 'bg-red-50 text-red-700 border border-red-200'
                                }`}
                              >
                                {order.status === 'PAID' && <CheckCircle2 className="h-3 w-3" />}
                                {order.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedInvoice(order)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D0E10] hover:text-[#10B981] cursor-pointer transition-colors"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>Receipt</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Razorpay Checkout Modal */}
      <RazorpayCheckoutModal
        order={checkoutOrder}
        mandalName={mandal?.name}
        userName={user?.fullName}
        userEmail={user?.email}
        userContact={user?.mobile || mandal?.contactNumber}
        onClose={() => setCheckoutOrder(null)}
        onSuccess={handleCheckoutVerified}
      />

      {/* Invoice Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="text-center border-b border-slate-200 pb-4">
              <MandairyLogo className="mx-auto h-14 w-14" />
              <h3 className="font-heading text-lg font-extrabold text-[#0D0E10] mt-2">MANDAIRY SAAS INVOICE</h3>
              <p className="text-[11px] text-slate-500">Official Razorpay Subscription Voucher</p>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice / Order No:</span>
                <span className="font-mono font-bold text-[#0D0E10]">
                  {selectedInvoice.invoiceNumber || selectedInvoice.orderId || selectedInvoice.id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mandal Name:</span>
                <span className="font-bold text-[#0D0E10]">{mandal?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Item / Service:</span>
                <span className="font-bold text-[#0D0E10]">
                  {selectedInvoice.type === 'CREDIT_PACK'
                    ? `${(selectedInvoice.packageId || (selectedInvoice as any).itemId || '').toUpperCase()} Subscription Pack`
                    : `${(selectedInvoice.packageId || (selectedInvoice as any).itemId || '').toUpperCase()} Receipt Template`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment ID:</span>
                <span className="font-mono text-slate-700">{selectedInvoice.razorpayPaymentId || 'N/A'}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5">
                <span className="font-bold text-[#0D0E10]">Amount Paid:</span>
                <span className="text-lg font-extrabold text-[#10B981] font-heading tabular-nums">
                  ₹{selectedInvoice.amount}.00
                </span>
              </div>
            </div>

            <div className="mt-6 flex gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 min-h-[40px] rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" /> Print Invoice
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="flex-1 min-h-[40px] rounded-lg bg-[#0D0E10] py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
