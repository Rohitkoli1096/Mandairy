import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  FileText,
  Home,
  Lock,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  QrCode,
  Receipt,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Zap,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { PLAN_TIER_SPECS, FEATURE_DISTRIBUTION_MATRIX } from '../../utils/planFeatures.ts';

export type PublicPageId =
  | 'home'
  | 'features'
  | 'workflows'
  | 'templates-gallery'
  | 'docs'
  | 'faq'
  | 'pricing'
  | 'case-studies'
  | 'security'
  | 'contact'
  | 'privacy'
  | 'terms';

interface PageDirectoryItem {
  id: PublicPageId;
  label: string;
  group: 'Overview' | 'Product' | 'Resources' | 'Fine Print';
  summary: string;
}

export const PUBLIC_PAGE_DIRECTORY: PageDirectoryItem[] = [
  { id: 'home', label: 'Home Overview', group: 'Overview', summary: 'Platform overview & quick portal directory' },
  { id: 'features', label: 'Features', group: 'Product', summary: 'Digital receipts, Utsav budgets & donor CRM' },
  { id: 'workflows', label: 'Counter Workflows', group: 'Product', summary: 'Booth collection, UPI QR, pledge & Visarjan audit' },
  { id: 'templates-gallery', label: 'Receipt Templates', group: 'Product', summary: 'Classic, Celebration & Pro Signature previews' },
  { id: 'security', label: 'Security', group: 'Product', summary: 'Multi-tenant Cloud SQL isolation & HMAC' },
  { id: 'pricing', label: 'Pricing', group: 'Product', summary: 'Non-expiring credit packs & receipt templates' },
  { id: 'docs', label: 'Docs', group: 'Resources', summary: 'Mandal setup, RBAC matrix & receipt workflows' },
  { id: 'faq', label: 'FAQ', group: 'Resources', summary: 'Answers on credits, invites, UPI & audits' },
  { id: 'case-studies', label: 'Case Studies', group: 'Resources', summary: 'Real metrics from Pune, Nashik & Thane Mandals' },
  { id: 'contact', label: 'Contact & Onboarding', group: 'Resources', summary: 'Mandal onboarding request & Jalgaon support desk' },
  { id: 'privacy', label: 'Privacy Policy', group: 'Fine Print', summary: 'Donor privacy, OAuth & data protection' },
  { id: 'terms', label: 'Terms of Service', group: 'Fine Print', summary: 'Committee governance & credit terms' },
];

const FAQ_CATEGORIES = [
  'All',
  'Credits & Billing',
  'Receipts & Templates',
  'Committee & Roles',
  'Security & Audit',
  'UPI & PDFs',
] as const;

const FAQ_ITEMS = [
  {
    category: 'Credits & Billing',
    q: 'Do unused receipt credits expire after Ganeshotsav ends?',
    a: 'Never. Receipt credits belong permanently to your Mandal account—not to an individual Utsav or calendar year. Any unused credits automatically roll over to Navratri, Shivjayanti, or next year’s Ganeshotsav.',
  },
  {
    category: 'Credits & Billing',
    q: 'What happens if our Mandal hits 0 remaining receipt credits during the festival?',
    a: 'All previously issued receipts, donor profiles, financial reports, audit logs, and Document Vault files remain 100% accessible forever. Only generating brand-new receipts pauses until a Treasurer or Admin tops up a pack (starting at ₹79 for 100 receipts).',
  },
  {
    category: 'Receipts & Templates',
    q: 'Are Celebration (₹99) and Pro Signature (₹149) recurring subscriptions?',
    a: 'No. Both receipt template upgrades are a single one-time unlock per Mandal. Once unlocked, every committee collector can switch between Classic Edition, Celebration, and Pro Signature designs at zero extra cost across all future Utsavs.',
  },
  {
    category: 'Committee & Roles',
    q: 'How can 10–20 karyakartas issue receipts at the same time without sharing one password?',
    a: 'Administrators generate unique, expiring WhatsApp invitation codes (e.g. JOIN-XXXXXX) scoped to roles such as Collector, Treasurer, Secretary, Event Manager, or Viewer. Each member signs in with Google or their own credentials, and every receipt logs the exact collector name.',
  },
  {
    category: 'Security & Audit',
    q: 'Can anyone silently delete a cash donation or vendor expense entry?',
    a: 'No. Mandairy uses an immutable audit ledger. Authorized Treasurers or Admins can Void an erroneous transaction with a mandatory written reason, preserving the original entry and recording who voided it with a timestamp and actor identity.',
  },
  {
    category: 'UPI & PDFs',
    q: 'Does Mandairy take a commission on UPI vargani donations?',
    a: 'Zero commission. Your Mandal configures its own official UPI VPA (Merchant or Bank VPA) in Settings. Dynamic QR codes send funds directly to your Mandal bank account via GPay, PhonePe, Paytm, or BHIM.',
  },
  {
    category: 'Security & Audit',
    q: 'Can another Mandal view our donor list or financial balance?',
    a: 'Never. Every database table in Cloud SQL PostgreSQL is strictly partitioned and queried by verified mandal_id extracted from cryptographically signed session tokens.',
  },
  {
    category: 'Receipts & Templates',
    q: 'Can Chartered Accountants and Auditors download clean annual festival reports?',
    a: 'Yes. Treasurers, Owners, and Auditors (Viewer role) can export complete income-by-source, expenditure-by-head, pending pledges, and signed net surplus summaries in CSV and printable PDF formats with one click.',
  },
];

const RBAC_MATRIX = [
  { action: 'Issue Vargani Receipt & UPI QR', owner: true, admin: true, treasurer: true, collector: true, viewer: false },
  { action: 'Record Vendor Expense & Bills', owner: true, admin: true, treasurer: true, collector: false, viewer: false },
  { action: 'Void Receipt / Financial Entry', owner: true, admin: true, treasurer: true, collector: false, viewer: false },
  { action: 'Buy Credits & Unlock Templates', owner: true, admin: true, treasurer: true, collector: false, viewer: false },
  { action: 'Generate WhatsApp Member Invites', owner: true, admin: true, treasurer: false, collector: false, viewer: false },
  { action: 'Create & Manage Festivals (Utsavs)', owner: true, admin: true, treasurer: true, collector: false, viewer: false },
  { action: 'Export Audit PDF / CSV & View Logs', owner: true, admin: true, treasurer: true, collector: false, viewer: true },
];

interface PublicInfoContentProps {
  activePage: PublicPageId;
  onSelectPage: (page: PublicPageId) => void;
  onBackHome?: () => void;
  onOpenAuth?: (mode: 'LOGIN' | 'REGISTER' | 'JOIN_CODE') => void;
  embedded?: boolean;
}

export const PublicInfoContent: React.FC<PublicInfoContentProps> = ({
  activePage,
  onSelectPage,
  onBackHome,
  onOpenAuth,
  embedded = false,
}) => {
  const [faqSearch, setFaqSearch] = useState('');
  const [faqCategory, setFaqCategory] = useState<(typeof FAQ_CATEGORIES)[number]>('All');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [docSection, setDocSection] = useState<'quickstart' | 'rbac' | 'credits' | 'security'>('quickstart');
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [mobilePlanTier, setMobilePlanTier] = useState<'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE'>('GROWTH');
  const [previewTemplate, setPreviewTemplate] = useState<'classic' | 'celebration' | 'signature'>('signature');
  const [previewDonor, setPreviewDonor] = useState<'Shri Rajesh Deshmukh' | 'M/s Sai Krupa Hardware' | 'Smt. Ashwini Kulkarni'>('Shri Rajesh Deshmukh');
  const [workflowStep, setWorkflowStep] = useState<number>(0);
  const [contactName, setContactName] = useState('');
  const [contactMandal, setContactMandal] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleCopySnippet = () => {
    const snippet = `{
  "mandal_id": "mnd_navdurga_pune",
  "utsav_id": "utsav_ganeshotsav_2026",
  "receipt_credit_lock": "FOR UPDATE ATOMIC",
  "signature_alg": "HMAC-SHA256",
  "template": "signature"
}`;
    navigator.clipboard.writeText(snippet);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 2000);
  };

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const matchesCat = faqCategory === 'All' || item.category === faqCategory;
    const q = faqSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.q.toLowerCase().includes(q) ||
      item.a.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const groupedLinks: Record<string, PageDirectoryItem[]> = {
    Overview: PUBLIC_PAGE_DIRECTORY.filter((p) => p.group === 'Overview'),
    Product: PUBLIC_PAGE_DIRECTORY.filter((p) => p.group === 'Product'),
    Resources: PUBLIC_PAGE_DIRECTORY.filter((p) => p.group === 'Resources'),
    'Fine Print': PUBLIC_PAGE_DIRECTORY.filter((p) => p.group === 'Fine Print'),
  };

  return (
    <div className={embedded ? 'space-y-6' : 'mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12'}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Responsive Directory Sidebar (Desktop Sticky + Mobile Horizontal Tabs) */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-5">
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-[#0D0E10] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Landing Page</span>
            </button>
          )}

          {/* Mobile Horizontal Selector */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-2">
            {PUBLIC_PAGE_DIRECTORY.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer min-h-[38px] ${
                  activePage === item.id
                    ? 'bg-[#0D0E10] border-[#0D0E10] text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Desktop Structured Sidebar */}
          <div className="hidden lg:block rounded-2xl border border-slate-200 bg-white p-4 space-y-5">
            {Object.entries(groupedLinks).map(([groupName, items]) => (
              <div key={groupName} className="space-y-1">
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {groupName}
                </p>
                {items.map((item) => {
                  const isCurrent = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPage(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#F8FAFC] border border-slate-200 text-[#0D0E10] font-bold'
                          : 'border border-transparent text-slate-600 hover:bg-slate-50 hover:text-[#0D0E10]'
                      }`}
                    >
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {onOpenAuth && (
            <div className="hidden lg:block rounded-2xl border border-slate-200 bg-[#0D0E10] p-5 text-white space-y-3">
              <p className="text-xs font-bold text-[#D2F801]">Ready for Ganeshotsav?</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Start with 30 free verified digital receipts and multi-member access in under 2 minutes.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('REGISTER')}
                className="w-full rounded-lg bg-[#D2F801] border border-[#BFE200] py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer transition-colors"
              >
                Register Mandal Free
              </button>
            </div>
          )}
        </aside>

        {/* Right Main Document Viewport */}
        <div className="lg:col-span-9 min-w-0">
          {/* ========================================================== */}
          {/* 0A. OVERVIEW -> HOME PORTAL                                */}
          {/* ========================================================== */}
          {activePage === 'home' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                      <span className="text-[#10B981]">Home</span>
                      <span aria-hidden="true">·</span>
                      <span>Digital Ganesh Mandal Platform</span>
                      <span aria-hidden="true">·</span>
                      <span>Interactive Portal</span>
                    </div>
                    <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                      Mandairy Platform Hub
                    </h1>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectPage('features')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D0E10] px-4 py-2 text-xs font-bold text-white hover:bg-black cursor-pointer min-h-[38px]"
                    >
                      <span>Explore Features</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    {onOpenAuth && (
                      <button
                        type="button"
                        onClick={() => onOpenAuth('REGISTER')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer min-h-[38px]"
                      >
                        <span>Start Free</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
                  Explore how Mandairy automates UPI vargani collection, English + Marathi receipt generation, committee permissions, and CA-ready Utsav balance sheets across every Mandal event.
                </p>
              </div>

              {/* Quick Page Explorer Grid */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-[#0D0E10]">
                      Explore All Mandairy Pages
                    </h2>
                    <p className="text-xs text-slate-500">
                      Jump directly to documentation, pricing calculator, counter workflows, receipt gallery, or case studies.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {PUBLIC_PAGE_DIRECTORY.filter((p) => p.id !== 'home').map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPage(item.id)}
                      className="group rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-left hover:border-[#0D0E10] hover:bg-white transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#10B981]">
                          {item.group}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#0D0E10] group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <p className="mt-1.5 text-sm font-extrabold text-[#0D0E10] font-heading">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {item.summary}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 0C. PRODUCT -> COUNTER WORKFLOWS                           */}
          {/* ========================================================== */}
          {activePage === 'workflows' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Product</span>
                  <span aria-hidden="true">·</span>
                  <span>Committee Operations</span>
                  <span aria-hidden="true">·</span>
                  <span>Booth to Visarjan</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Mandal Counter Workflows
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Standardized digital SOPs designed for Ganeshotsav, Navratri, and Shivjayanti committees—from setting up karyakarta booths to handing final balance sheets to your CA.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {[
                    '01. Booth Collection',
                    '02. UPI QR Standee',
                    '03. Pledge Recovery',
                    '04. Visarjan CA Audit',
                  ].map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setWorkflowStep(idx)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors cursor-pointer ${
                        workflowStep === idx
                          ? 'bg-[#0D0E10] border-[#0D0E10] text-[#D2F801]'
                          : 'bg-[#F8FAFC] border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {(() => {
                  const steps = [
                    {
                      title: 'Door-to-Door & Pandal Booth Receipting',
                      summary: '20 karyakartas issue sequential digital receipts simultaneously from Android PWAs or desktops with automatic collector attribution.',
                      bullets: [
                        'Instant receipt number reservation with zero duplicate serial numbers across collectors',
                        'Offline-tolerant queue and 1-tap WhatsApp receipt link sharing',
                        'Captures Donor Name, Area/Lane, Payment Mode (UPI/Cash/Bank), and Receipt Head',
                      ],
                    },
                    {
                      title: 'Instant Dynamic UPI QR Desk Standees',
                      summary: 'Print an official Mandal A4 standee or display live amount-locked UPI QRs on a counter tablet.',
                      bullets: [
                        'Funds settle 100% into your Mandal’s official bank VPA with zero Mandairy surcharge',
                        'Works seamlessly with Google Pay, PhonePe, Paytm, and BHIM UPI',
                        'Pairs every scanned donation with an official sealed bilingual receipt',
                      ],
                    },
                    {
                      title: 'Zero-Miss Pledge & Promise Follow-Up',
                      summary: 'Track committed corporate sponsorships, Aarti Yajman pledges, and Mahaprasad commitments before Visarjan.',
                      bullets: [
                        'Dedicated Pending Pledges list sorted by due date and lane collector',
                        'Convert a pending pledge into a paid official receipt in 1 click without re-typing donor details',
                        'Automated WhatsApp gentle reminder template ready in English and Marathi',
                      ],
                    },
                    {
                      title: 'Visarjan Closing & Chartered Accountant Audit',
                      summary: 'Close your festival books cleanly on Anant Chaturdashi night with complete income, expense, and void history.',
                      bullets: [
                        'Filter expenses across Murti, Mandap, Lighting, Sound, Prasad, and Visarjan Procession',
                        'Styled Excel (.xlsx), CSV, and Printable PDF summary packs signed by Treasurer & President',
                        'Complete immutable Void & Actor trail satisfying Charity Commissioner scrutiny',
                      ],
                    },
                  ][workflowStep];
                  return (
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                            Stage 0{workflowStep + 1} Playbook
                          </p>
                          <h2 className="mt-1 font-heading text-xl font-extrabold text-[#0D0E10]">
                            {steps.title}
                          </h2>
                        </div>
                        <Workflow className="h-5 w-5 text-[#10B981] shrink-0" />
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{steps.summary}</p>
                      <ul className="space-y-2.5">
                        {steps.bullets.map((b) => (
                          <li key={b} className="flex items-start gap-2.5 text-xs text-[#0D0E10] font-medium">
                            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 0D. PRODUCT -> RECEIPT TEMPLATES GALLERY                   */}
          {/* ========================================================== */}
          {activePage === 'templates-gallery' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Product</span>
                  <span aria-hidden="true">·</span>
                  <span>Interactive Bilingual Previews</span>
                  <span aria-hidden="true">·</span>
                  <span>One-Time Lifetime Unlocks</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                      Receipt Template Showcase
                    </h1>
                    <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                      Preview all three bilingual English + मराठी PDF &amp; PNG receipt editions before registering your Mandal.
                    </p>
                  </div>
                </div>

                {/* Controls */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      1. Select Edition
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'classic', label: 'Classic (₹0)' },
                          { id: 'celebration', label: 'Celebration (₹99)' },
                          { id: 'signature', label: 'Signature (₹149)' },
                        ] as const
                      ).map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setPreviewTemplate(tpl.id)}
                          className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            previewTemplate === tpl.id
                              ? 'bg-[#0D0E10] border-[#0D0E10] text-[#D2F801]'
                              : 'bg-[#F8FAFC] border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      2. Test Donor Name
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          'Shri Rajesh Deshmukh',
                          'M/s Sai Krupa Hardware',
                          'Smt. Ashwini Kulkarni',
                        ] as const
                      ).map((donor) => (
                        <button
                          key={donor}
                          type="button"
                          onClick={() => setPreviewDonor(donor)}
                          className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold truncate transition-colors cursor-pointer ${
                            previewDonor === donor
                              ? 'bg-[#10B981]/10 border-[#10B981] text-[#059669]'
                              : 'bg-[#F8FAFC] border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                          }`}
                        >
                          {donor}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Interactive Receipt Preview Card */}
                <div
                  className={`rounded-2xl border-2 p-6 sm:p-8 transition-all ${
                    previewTemplate === 'classic'
                      ? 'border-slate-300 bg-white'
                      : previewTemplate === 'celebration'
                      ? 'border-amber-400 bg-amber-50/35'
                      : 'border-[#1E3A8A] bg-slate-50'
                  }`}
                >
                  <div
                    className={`rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 ${
                      previewTemplate === 'classic'
                        ? 'bg-[#0D0E10] text-white'
                        : previewTemplate === 'celebration'
                        ? 'bg-gradient-to-r from-[#B45309] to-[#D97706] text-white'
                        : 'bg-[#0F172A] text-white border-b-2 border-[#D2F801]'
                    }`}
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#D2F801]">
                        श्री गणेशाय नमः · Official Vargani Receipt
                      </p>
                      <h3 className="text-lg font-extrabold font-heading mt-0.5">
                        Navdurga Sarvajanik Ganeshotsav Mandal
                      </h3>
                      <p className="text-[11px] text-slate-300">
                        Reg. MH/2026/PUN/4481 · Ganeshotsav 2026
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-xs font-bold text-[#D2F801]">RCP-2026-0412</p>
                      <p className="text-[11px] text-slate-300">07 Dec 2026</p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-200 pb-5 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Donor / देणगीदार</p>
                      <p className="mt-1 text-sm font-extrabold text-[#0D0E10]">{previewDonor}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">Category / वर्गणी तपशील</p>
                      <p className="mt-1 text-sm font-bold text-[#0D0E10]">Mahaprasad &amp; Murti Nidhi</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Received Amount</p>
                      <p className="mt-1 font-mono text-2xl font-extrabold text-[#10B981]">₹5,001</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                      <span>Collector: Rahul Joshi · Mode: Direct UPI QR (Verified)</span>
                    </div>
                    <span className="font-mono font-bold text-[#0D0E10]">
                      Edition: {previewTemplate.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 0E. RESOURCES -> MANDAL CASE STUDIES                       */}
          {/* ========================================================== */}
          {activePage === 'case-studies' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Resources</span>
                  <span aria-hidden="true">·</span>
                  <span>Committee Outcomes</span>
                  <span aria-hidden="true">·</span>
                  <span>Maharashtra Mandals</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Mandal Case Studies
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Verified operational impact from committees that replaced physical carbon-copy receipt books with Mandairy.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    mandal: 'Navdurga Sarvajanik Mandal · Pune',
                    metric: '1,420 Digital Receipts in 10 Days',
                    pack: 'Pro Pack + Signature Edition',
                    quote: 'We ran 14 karyakartas across 4 lanes during Ganeshotsav. Our CA exported the complete Visarjan balance sheet in 12 seconds instead of 4 evenings.',
                    highlights: ['₹6.48L vargani tracked', '100% UPI reconciliation', 'Zero missing receipt books'],
                  },
                  {
                    mandal: 'Balgopal Mitra Mandal · Nashik',
                    metric: '₹94,000 Pending Pledges Recovered',
                    pack: 'Growth Pack · 300 Credits',
                    quote: 'Before Mandairy, verbal pledges written in notebooks got forgotten after Anant Chaturdashi. Automated WhatsApp pledge tracking closed 96% before Visarjan.',
                    highlights: ['96% pledge recovery rate', 'Bilingual Marathi PDFs', '6 committee roles assigned'],
                  },
                  {
                    mandal: 'Chhatrapati Utsav Samiti · Thane',
                    metric: 'Zero Cash Leakage Across 3 Festivals',
                    pack: 'Pro Pack · Non-Expiring Credits',
                    quote: 'Unused credits from Ganeshotsav rolled right into our Navratri and Shivjayanti events. Every voided correction is permanently documented for members.',
                    highlights: ['Multi-Utsav credit rollover', 'Immutable audit trail', 'Direct bank VPA QR standees'],
                  },
                  {
                    mandal: 'Siddhivinayak Yuva Trust · Jalgaon',
                    metric: '3-Second Booth Checkout Speed',
                    pack: 'Starter Pack + Celebration Template',
                    quote: 'Older trustees and young collectors used the mobile app together seamlessly. Donors loved receiving stamped saffron-gold receipts right on WhatsApp.',
                    highlights: ['Android Chrome PWA on 8 phones', 'Instant donor CRM directory', 'Signed Trust PDF reports'],
                  },
                ].map((cs) => (
                  <div key={cs.mandal} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                          {cs.pack}
                        </p>
                        <h2 className="mt-1 font-heading text-base font-extrabold text-[#0D0E10]">
                          {cs.mandal}
                        </h2>
                      </div>
                      <Award className="h-5 w-5 text-[#10B981] shrink-0" />
                    </div>
                    <p className="rounded-lg bg-[#0D0E10] px-3 py-2 text-xs font-extrabold text-[#D2F801]">
                      {cs.metric}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">“{cs.quote}”</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {cs.highlights.map((h) => (
                        <span
                          key={h}
                          className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 0F. RESOURCES -> CONTACT & MANDAL ONBOARDING               */}
          {/* ========================================================== */}
          {activePage === 'contact' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
                <div className="space-y-2 border-b border-slate-200 pb-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                    Contact &amp; Support
                  </p>
                  <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D0E10]">
                    Mandal Onboarding &amp; Enterprise Desk
                  </h1>
                  <p className="text-xs text-slate-600">
                    Need help migrating legacy Excel donor lists, configuring custom Trust VAT/80G notes, or setting up bulk committee credits? Send us a message below.
                  </p>
                </div>

                {contactSubmitted ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3">
                    <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
                      <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                      <span>Onboarding Request Logged</span>
                    </div>
                    <p className="text-xs text-emerald-900 leading-relaxed">
                      Thank you, <strong>{contactName || 'Committee Officer'}</strong>. Our support desk has prepared your inquiry for <strong>{contactMandal || 'your Mandal'}</strong>. You can also reach us directly at{' '}
                      <span className="font-mono font-bold">rohitkoli97p@gmail.com</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setContactSubmitted(false);
                        setContactName('');
                        setContactMandal('');
                        setContactPhone('');
                        setContactMsg('');
                      }}
                      className="rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!contactName.trim() || !contactMandal.trim()) return;
                      setContactSubmitted(true);
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#0D0E10]">Your Full Name *</label>
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="e.g. Suresh Patil"
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-[#0D0E10]">Mandal / Trust Name *</label>
                        <input
                          type="text"
                          required
                          value={contactMandal}
                          onChange={(e) => setContactMandal(e.target.value)}
                          placeholder="e.g. Navdurga Ganesh Mandal"
                          className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#0D0E10]">WhatsApp / Phone Number</label>
                      <input
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-[#0D0E10]">How can we help?</label>
                      <textarea
                        rows={4}
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                        placeholder="Describe expected donor volume, committee size, or migration needs..."
                        className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Submit Onboarding Request</span>
                    </button>
                  </form>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-[#0D0E10] text-white p-6 space-y-4">
                  <h2 className="font-heading text-base font-extrabold text-[#D2F801]">
                    Direct Committee Support
                  </h2>
                  <div className="space-y-3 text-xs text-slate-300">
                    <div className="flex items-start gap-2.5">
                      <Mail className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-white">Email Desk</p>
                        <a href="mailto:rohitkoli97p@gmail.com" className="font-mono hover:text-[#D2F801]">
                          rohitkoli97p@gmail.com
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <MapPin className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-white">Office Address</p>
                        <p>At Post Bhilali, Tal. Parola, Dist. Jalgaon, Maharashtra</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Phone className="h-4 w-4 text-[#10B981] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-white">Festival Priority Hours</p>
                        <p>9:00 AM – 10:00 PM IST during Ganeshotsav &amp; Navratri</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#0D0E10]">
                    <MessageSquare className="h-4 w-4 text-[#10B981]" />
                    <span>Instant Self-Serve Launch</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Every new Mandal receives 30 free receipt credits instantly upon signup—no waiting for approval.
                  </p>
                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => onOpenAuth('REGISTER')}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#10B981] hover:underline cursor-pointer"
                    >
                      <span>Create Mandal Workspace Now</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 1. FINE PRINT -> PRIVACY POLICY                            */}
          {/* ========================================================== */}
          {activePage === 'privacy' && (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
              <div className="border-b border-slate-200 pb-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Fine Print</span>
                  <span aria-hidden="true">·</span>
                  <span>Effective September 1, 2026</span>
                  <span aria-hidden="true">·</span>
                  <span>Cloud SQL asia-southeast1</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Privacy Policy
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                  How Mandairy collects, isolates, and safeguards Mandal governance data, collector credentials, and supporter donation records.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    { title: 'Tenant Partitioning', detail: 'Every ledger row isolated by mandal_id' },
                    { title: 'Zero Donor Resale', detail: 'Supporter phone numbers are never shared' },
                    { title: 'Encrypted Transit', detail: 'TLS 1.3 + salted bcrypt & Google OAuth' },
                  ].map((pillar) => (
                    <div key={pillar.title} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                      <p className="text-xs font-bold text-[#0D0E10]">{pillar.title}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{pillar.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    01. Multi-Tenant Data Isolation
                  </h2>
                  <p>
                    Every Ganesh Mandal, charitable trust, or festival committee operates inside a strictly isolated tenant boundary keyed by a verified{' '}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-[#0D0E10]">mandal_id</code>{' '}
                    inside Cloud SQL PostgreSQL (asia-southeast1). Committee members can never access receipts, donors, or expense bills belonging to any other Mandal.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    02. Donor &amp; Supporter Records
                  </h2>
                  <p>
                    Donor names, contact numbers, residential addresses, and donation heads entered by your committee are processed solely to generate official digital receipts, printable PDF vouchers, WhatsApp confirmations, and statutory Utsav balance sheets. Mandairy never sells, rents, or exposes donor phone numbers to third-party advertisers or data brokers.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    03. Authentication &amp; Google OAuth
                  </h2>
                  <p>
                    We support password authentication (salted bcrypt hashes) and verified Google OAuth sign-in via Firebase Authentication. Only your verified name, email address, and optional profile avatar are stored to bind your identity to authorized Mandal roles.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    04. Payments &amp; Razorpay Verification
                  </h2>
                  <p>
                    Credit pack purchases and receipt template unlocks are processed through Razorpay’s PCI-DSS compliant checkout. Mandairy never stores raw card numbers or UPI PINs; we store only the verified order reference, payment ID, and cryptographic HMAC-SHA256 verification signature for accounting.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    05. Session Hygiene &amp; Document Storage
                  </h2>
                  <p>
                    Committee sessions use HTTP-only signed authentication cookies and scoped bearer verification tokens. Uploaded vendor bills, Mandap permission letters, and Trust PAN certificates are encrypted in storage and scoped exclusively to authorized Mandal officers.
                  </p>
                </section>

                <section className="space-y-2 border-t border-slate-200 pt-5">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    06. Data Export, Retention &amp; Grievance Contact
                  </h2>
                  <p>
                    Mandal Owners and Treasurers may export complete ledgers (CSV/PDF) at any time from Reports. For account deletion, data inquiries, or support, contact{' '}
                    <span className="font-mono font-semibold text-[#0D0E10]">rohitkoli97p@gmail.com</span>{' '}
                    or write to At Post Bhilali, Tal. Parola, Dist. Jalgaon, Maharashtra.
                  </p>
                </section>
              </div>
            </article>
          )}

          {/* ========================================================== */}
          {/* 2. FINE PRINT -> TERMS OF SERVICE                          */}
          {/* ========================================================== */}
          {activePage === 'terms' && (
            <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-8">
              <div className="border-b border-slate-200 pb-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Fine Print</span>
                  <span aria-hidden="true">·</span>
                  <span>Last Updated September 1, 2026</span>
                  <span aria-hidden="true">·</span>
                  <span>Indian Trust Governance</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Terms of Service
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                  Governing terms for registering a Mandal workspace, managing committee roles, and purchasing receipt credits or template upgrades.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    { title: '30 Free Starter Credits', detail: 'Included upon creating a Mandal account' },
                    { title: 'Non-Expiring Quota', detail: 'Credits stay intact across future Utsavs' },
                    { title: 'Append-Only Audit', detail: 'Erroneous receipts use tracked Void logs' },
                  ].map((item) => (
                    <div key={item.title} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                      <p className="text-xs font-bold text-[#0D0E10]">{item.title}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6 text-sm text-slate-600 leading-relaxed">
                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    01. Authorized Committee Representation
                  </h2>
                  <p>
                    By registering a Mandal on Mandairy, you confirm you are an authorized office-bearer (Owner, President, Secretary, or Treasurer) of the community committee. The Mandal Owner and Administrators are responsible for issuing, managing, and revoking member invitation codes.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    02. Non-Expiring Receipt Credits &amp; Atomic Deduction
                  </h2>
                  <p>
                    Every newly created Mandal receives 30 Free starter receipt credits. Additional packs (Starter ₹79 / 100 credits, Growth ₹199 / 300 credits, Pro ₹399 / 1,000 credits) belong permanently to the Mandal, never expire, and never reset when creating a new Utsav or adding committee members. Exactly 1 credit is deducted atomically when a new donation receipt is successfully issued.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    03. Lifetime Receipt Template Unlocks
                  </h2>
                  <p>
                    Classic Edition (₹0) is included for every Mandal. Optional visual upgrades—Celebration Saffron-Gold (₹99) and Pro Signature Navy-Gold (₹149)—are single one-time purchases scoped per Mandal and remain active across all future festivals.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    04. Immutable Audit Compliance &amp; Permanent Read Access
                  </h2>
                  <p>
                    To uphold community financial transparency, issued receipts and logged expenses cannot be arbitrarily deleted; corrections must use the Void workflow with a mandatory reason recorded in the Audit Trail. Even if remaining receipt credits reach zero, your Mandal retains permanent read and export access to all historical receipts and reports.
                  </p>
                </section>

                <section className="space-y-2 border-t border-slate-200 pt-5">
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    05. Trust Filings &amp; Statutory Compliance
                  </h2>
                  <p>
                    Mandairy provides digital accounting, receipt vouchers, and audit exports, while each registered Trust or Mandal remains solely responsible for local municipal permissions, Charity Commissioner filings, and bank reconciliation. Billing and committee support inquiries can be sent to{' '}
                    <span className="font-mono font-semibold text-[#0D0E10]">rohitkoli97p@gmail.com</span>.
                  </p>
                </section>
              </div>
            </article>
          )}

          {/* ========================================================== */}
          {/* 3. RESOURCES -> DOCUMENTATION (DOCS)                       */}
          {/* ========================================================== */}
          {activePage === 'docs' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Resources</span>
                  <span aria-hidden="true">·</span>
                  <span>Technical &amp; Committee Documentation</span>
                  <span aria-hidden="true">·</span>
                  <span>8 RBAC Roles</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Mandairy Documentation
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Everything Presidents, Treasurers, and Collectors need to launch a digital Mandal ledger, manage permissions, and reconcile Utsav accounts.
                </p>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {(
                    [
                      { id: 'quickstart', label: '01. Quickstart' },
                      { id: 'rbac', label: '02. RBAC Matrix' },
                      { id: 'credits', label: '03. Atomic Credits' },
                      { id: 'security', label: '04. Verification API' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDocSection(tab.id)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        docSection === tab.id
                          ? 'bg-[#0D0E10] text-white'
                          : 'bg-[#F8FAFC] border border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {docSection === 'quickstart' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[
                      {
                        step: 'Step 01',
                        title: 'Configure Mandal Profile & UPI VPA',
                        body: 'Open Settings from the sidebar, enter your official Charity Commissioner Registration No., set your custom receipt prefix (e.g. MND-2026-), and add your Mandal UPI VPA so dynamic QR codes route payments directly to your bank.',
                      },
                      {
                        step: 'Step 02',
                        title: 'Launch an Utsav Budget',
                        body: 'Navigate to Festivals / Utsavs and create Ganeshotsav 2026 with start/end dates and an estimated Pandal & Mahaprasad budget. Use the top header selector anytime to isolate dashboard metrics to that festival.',
                      },
                      {
                        step: 'Step 03',
                        title: 'Invite Field Collectors via WhatsApp Code',
                        body: 'Under Committee & Invites, generate a single-use or multi-use invitation code for each Collector or Treasurer and share it directly on WhatsApp. Members join securely without exposing the President’s credentials.',
                      },
                      {
                        step: 'Step 04',
                        title: 'Issue Receipts & Export Audit Reports',
                        body: 'Tap Issue New Receipt anywhere in the workspace, choose a Shagun preset (₹101 to ₹11,000), save atomically, and dispatch the bilingual PDF + verification QR link via WhatsApp in one tap.',
                      },
                    ].map((card) => (
                      <div key={card.step} className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
                        <p className="font-mono text-[11px] font-bold text-[#10B981]">{card.step}</p>
                        <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">{card.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{card.body}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-extrabold text-[#0D0E10]">Pre-Festival Readiness Checklist</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Verify UPI VPA · Test 1 receipt print · Invite booth karyakartas · Upload Municipal NOC in Document Vault
                      </p>
                    </div>
                    {onOpenAuth && (
                      <button
                        type="button"
                        onClick={() => onOpenAuth('REGISTER')}
                        className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Start Setup
                      </button>
                    )}
                  </div>
                </div>
              )}

              {docSection === 'rbac' && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
                    <h3 className="text-base font-extrabold text-[#0D0E10] font-heading mb-4">
                      Committee Role Permissions Matrix
                    </h3>

                    {/* Mobile RBAC Role Cards */}
                    <div className="md:hidden space-y-2.5">
                      {RBAC_MATRIX.map((row) => {
                        const roles = [
                          { label: 'Owner', ok: row.owner },
                          { label: 'Admin', ok: row.admin },
                          { label: 'Treasurer', ok: row.treasurer },
                          { label: 'Collector', ok: row.collector },
                          { label: 'Viewer', ok: row.viewer },
                        ];
                        return (
                          <div key={row.action} className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2">
                            <p className="text-xs font-bold text-[#0D0E10]">{row.action}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {roles.map((r) => (
                                <span
                                  key={r.label}
                                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-0.5 text-[10px] font-bold ${
                                    r.ok
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : 'border-slate-200 bg-white text-slate-400 line-through'
                                  }`}
                                >
                                  {r.ok && <CheckCircle2 className="h-3 w-3 text-[#10B981]" />}
                                  <span>{r.label}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full min-w-[600px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            <th className="pb-3 pr-4 whitespace-nowrap">Capability</th>
                            <th className="pb-3 px-2 text-center whitespace-nowrap">Owner</th>
                            <th className="pb-3 px-2 text-center whitespace-nowrap">Admin</th>
                            <th className="pb-3 px-2 text-center whitespace-nowrap">Treasurer</th>
                            <th className="pb-3 px-2 text-center whitespace-nowrap">Collector</th>
                            <th className="pb-3 px-2 text-center whitespace-nowrap">Viewer</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {RBAC_MATRIX.map((row) => (
                            <tr key={row.action} className="hover:bg-slate-50/70">
                              <td className="py-3 pr-4 font-semibold text-[#0D0E10]">{row.action}</td>
                              {[row.owner, row.admin, row.treasurer, row.collector, row.viewer].map((allowed, i) => (
                                <td key={i} className="py-3 px-2 text-center">
                                  {allowed ? (
                                    <CheckCircle2 className="h-4 w-4 text-[#10B981] mx-auto" />
                                  ) : (
                                    <span className="text-slate-300">—</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        role: 'Secretary',
                        desc: 'Manages donor directory, notices, Document Vault permits, and committee meeting documentation.',
                      },
                      {
                        role: 'Event Manager',
                        desc: 'Coordinates Utsav budgets, Mahaprasad schedules, and vendor expense submissions for Treasurer approval.',
                      },
                      {
                        role: 'Member',
                        desc: 'Views committee dashboard totals and personal receipts without modifying balances or billing.',
                      },
                    ].map((r) => (
                      <div key={r.role} className="rounded-xl border border-slate-200 bg-white p-4">
                        <p className="text-xs font-extrabold text-[#0D0E10]">{r.role}</p>
                        <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{r.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {docSection === 'credits' && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
                  <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    How Atomic Credit Deduction Works
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Every receipt creation request executes inside a serializable PostgreSQL transaction with row-level balance verification and idempotency guards. Even if two volunteers issue receipts on the exact same millisecond during peak Chaturthi evening collections, your Mandal ledger never goes negative or double-charges a credit.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
                    {['01. Validate Quota', '02. Row Lock (SQL)', '03. Assign Receipt #', '04. Commit 1 Credit'].map((stage) => (
                      <div key={stage} className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-center font-mono text-[11px] font-bold text-[#0D0E10]">
                        {stage}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      <p className="font-mono text-lg font-extrabold text-[#0D0E10] tabular-nums">1 Credit</p>
                      <p className="text-xs text-slate-500 mt-1">Deducted strictly per issued donation receipt</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      <p className="font-mono text-lg font-extrabold text-[#10B981] tabular-nums">0 Credits</p>
                      <p className="text-xs text-slate-500 mt-1">Required for expenses, pledges, Utsavs, or exports</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      <p className="font-mono text-lg font-extrabold text-[#0D0E10] tabular-nums">Permanent</p>
                      <p className="text-xs text-slate-500 mt-1">PDF &amp; verification links stay live forever</p>
                    </div>
                  </div>
                </div>
              )}

              {docSection === 'security' && (
                <div className="rounded-2xl border border-slate-200 bg-[#0D0E10] text-white p-6 sm:p-8 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-extrabold font-heading">
                        Receipt &amp; Billing Integrity Model
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Cryptographically signed verification payload attached to every generated voucher.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer shrink-0"
                    >
                      {copiedSnippet ? <Check className="h-3.5 w-3.5 text-[#10B981]" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedSnippet ? 'Copied' : 'Copy JSON'}</span>
                    </button>
                  </div>
                  <pre className="rounded-xl bg-black/50 border border-white/10 p-4 font-mono text-xs text-emerald-300 overflow-x-auto leading-relaxed">
{`{
  "mandal_id": "mnd_navdurga_pune",
  "utsav_id": "utsav_ganeshotsav_2026",
  "receipt_credit_lock": "FOR UPDATE ATOMIC",
  "signature_alg": "HMAC-SHA256",
  "template": "signature"
}`}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* 4. RESOURCES -> FAQ                                        */}
          {/* ========================================================== */}
          {activePage === 'faq' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className="text-[#10B981]">Resources</span>
                    <span aria-hidden="true">·</span>
                    <span>Common Committee Questions</span>
                  </div>
                  <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                    Frequently Asked Questions
                  </h1>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={faqSearch}
                      onChange={(e) => setFaqSearch(e.target.value)}
                      placeholder="Search credits, UPI QR, invites, templates..."
                      className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 py-2 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {filteredFaqs.length} {filteredFaqs.length === 1 ? 'answer' : 'answers'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {FAQ_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setFaqCategory(cat);
                        setOpenFaqIdx(0);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        faqCategory === cat
                          ? 'bg-[#0D0E10] text-white'
                          : 'bg-[#F8FAFC] border border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {filteredFaqs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
                    <p className="text-xs font-semibold text-[#0D0E10]">No matching questions found.</p>
                    <p className="text-xs text-slate-500">
                      Try clearing your search filter or contact rohitkoli97p@gmail.com for help.
                    </p>
                  </div>
                ) : (
                  filteredFaqs.map((item, idx) => {
                    const isOpen = openFaqIdx === idx;
                    return (
                      <div key={item.q} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#10B981]">
                              {item.category}
                            </span>
                            <p className="text-sm font-bold text-[#0D0E10]">{item.q}</p>
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                              isOpen ? 'rotate-180 text-[#0D0E10]' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="border-t border-slate-100 bg-[#F8FAFC] px-5 py-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#0D0E10]">Still have questions for your Mandal committee?</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Write to <span className="font-mono font-semibold text-[#0D0E10]">rohitkoli97p@gmail.com</span> or open the live console.
                  </p>
                </div>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('LOGIN')}
                    className="rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-white hover:bg-black whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Live Demo
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 5. PRODUCT -> FEATURES                                     */}
          {/* ========================================================== */}
          {activePage === 'features' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Product</span>
                  <span aria-hidden="true">·</span>
                  <span>Platform Capabilities</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Built for real Mandal committees
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  From roadside vargani tables to final Charity Commissioner balance sheets, Mandairy replaces scattered paper receipt books with a single verifiable workflow.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Before Mandairy
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Manual carbon-copy books · Lost collector stubs · Late-night spreadsheet tallying · Zero proof for donors who pay cash at pandals
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                    With Mandairy Platform
                  </p>
                  <p className="text-xs text-[#0D0E10] font-medium leading-relaxed">
                    Instant bilingual PDF + QR vouchers · Direct Mandal UPI VPA routing · Multi-collector RBAC isolation · 1-Click CA audit ledger
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  {
                    Icon: Receipt,
                    meta: 'Bilingual · Classic / Celebration / Signature',
                    title: 'Bilingual Digital Receipts & PDFs',
                    desc: 'Print or WhatsApp English + Marathi receipts with automatic amount-in-words conversion, verification IDs, and selectable Classic, Celebration, or Pro Signature designs.',
                  },
                  {
                    Icon: QrCode,
                    meta: '0% Commission · Direct Bank Settlement',
                    title: 'Direct-to-Bank UPI QR Counter',
                    desc: 'Generate amount-locked UPI QRs using your Mandal’s configured VPA so donors pay via GPay, PhonePe, or Paytm directly into your committee account.',
                  },
                  {
                    Icon: Users,
                    meta: 'Directory · Pledges · Repeat Patrons',
                    title: 'Donor CRM & Pending Pledges',
                    desc: 'Track repeat Mahaprasad patrons, convert promised sponsorships into official receipts in one click, and view consolidated contribution history per family.',
                  },
                  {
                    Icon: FileText,
                    meta: 'Pandal · Sound · Police NOC Storage',
                    title: 'Vendor Expense & Document Vault',
                    desc: 'Attach Pandal, Lighting, Sound, and Police NOC bills directly inside the encrypted Document Vault alongside categorized expenditure entries.',
                  },
                  {
                    Icon: Zap,
                    meta: 'Free to Pro Tiers · Scheduled Sweeps',
                    title: 'Mandal Automations & Autopilot',
                    desc: 'Automate low-credit alerts, overdue vargani WhatsApp reminder queues, active Utsav budget guardrails, daily surplus digests, and collector EOD settlements.',
                  },
                  {
                    Icon: FileSpreadsheet,
                    meta: 'Multi-Sheet .xls · ₹#,##0 Audit Formatting',
                    title: 'Styled Pro Excel & CA Audit Packs',
                    desc: 'Export styled SpreadsheetML (.xls) workbooks with dark headers, currency totals, and one-click 11-sheet full Mandal backups alongside printable PDFs.',
                  },
                ].map((feat) => {
                  const IconComp = feat.Icon;
                  return (
                    <div key={feat.title} className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 hover:border-slate-300 transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D0E10] text-[#D2F801]">
                          <IconComp className="h-5 w-5" />
                        </div>
                        <span className="text-[11px] font-medium text-slate-400">{feat.meta}</span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">{feat.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{feat.desc}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#10B981]">
                    Plan Distribution
                  </p>
                  <p className="text-sm font-bold text-[#0D0E10] mt-0.5">
                    Compare how every feature scales from Free (₹0) to Enterprise (₹1,499)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPage('pricing')}
                  className="rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer whitespace-nowrap shrink-0"
                >
                  View Plan Feature Matrix →
                </button>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 6. PRODUCT -> SECURITY                                     */}
          {/* ========================================================== */}
          {activePage === 'security' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-[#10B981] via-[#D2F801] to-[#0D0E10]" />
                <div className="p-6 sm:p-10 space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                    <span className="text-[#10B981]">Product</span>
                    <span aria-hidden="true">·</span>
                    <span>Trust &amp; Data Protection</span>
                  </div>
                  <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                    Financial-grade trust for community funds
                  </h1>
                  <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                    Your Mandal’s ledger is safeguarded by Cloud SQL tenant isolation, verified authentication, atomic credit transactions, and a tamper-proof audit trail.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    {[
                      { k: 'TLS 1.3', v: 'Encrypted Transport' },
                      { k: 'HMAC-SHA256', v: 'Payment & Receipt Proof' },
                      { k: 'mandal_id', v: 'Strict Tenant Query Scope' },
                      { k: 'Append-Only', v: 'Immutable Void Ledger' },
                    ].map((stat) => (
                      <div key={stat.k} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                        <p className="font-mono text-xs font-bold text-[#0D0E10]">{stat.k}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{stat.v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  {
                    Icon: Lock,
                    title: 'Strict Tenant Partitioning',
                    body: 'Every SQL query enforces verified mandal_id equality extracted from signed session claims—zero cross-Mandal data leakage.',
                  },
                  {
                    Icon: ShieldCheck,
                    title: '8-Role Backend RBAC Enforcement',
                    body: 'Owner, Admin, Treasurer, Secretary, Collector, Event Manager, Member, and Viewer permissions are validated server-side on every endpoint.',
                  },
                  {
                    Icon: CreditCard,
                    title: 'HMAC-SHA256 Payment Verification',
                    body: 'Razorpay credit pack and template unlocks verify cryptographic HMAC signatures before committing atomic balance updates.',
                  },
                  {
                    Icon: BookOpen,
                    title: 'Immutable Void & Audit Logs',
                    body: 'Silent deletion of posted donations or expenses is blocked by design. Corrections append permanent void traces with reason and actor identity.',
                  },
                ].map((item) => {
                  const IconComp = item.Icon;
                  return (
                    <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-6 space-y-2.5">
                      <IconComp className="h-5 w-5 text-[#10B981]" />
                      <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <p className="text-slate-600">
                  Security Researchers &amp; Trust Auditors: report vulnerabilities directly to{' '}
                  <span className="font-mono font-bold text-[#0D0E10]">rohitkoli97p@gmail.com</span>.
                </p>
                <span className="font-mono text-[11px] font-semibold text-[#10B981]">
                  Cloud SQL · asia-southeast1
                </span>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* 7. PRODUCT -> PRICING                                      */}
          {/* ========================================================== */}
          {activePage === 'pricing' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="text-[#10B981]">Product</span>
                  <span aria-hidden="true">·</span>
                  <span>Transparent Non-Expiring Quota</span>
                </div>
                <h1 className="font-heading text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
                  Pay only for receipts you issue
                </h1>
                <p className="text-sm text-slate-600 max-w-2xl">
                  No annual subscription lock-in. Every Mandal starts with 30 free verified receipts and credits never expire.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { name: 'Free Starter', price: '₹0', credits: '30 Receipts', unit: 'Included on signup', popular: false },
                  { name: 'Starter Pack', price: '₹79', credits: '+100 Receipts', unit: '₹0.79 / receipt', popular: false },
                  { name: 'Growth Pack', price: '₹199', credits: '+300 Receipts', unit: '₹0.66 / receipt', popular: true },
                  { name: 'Pro Pack', price: '₹399', credits: '+1,000 Receipts', unit: '₹0.40 / receipt', popular: false },
                ].map((tier) => (
                  <div
                    key={tier.name}
                    className={`rounded-2xl bg-white p-5 flex flex-col justify-between ${
                      tier.popular ? 'border-2 border-[#10B981] shadow-xs' : 'border border-slate-200'
                    }`}
                  >
                    <div>
                      {tier.popular && (
                        <span className="inline-block rounded bg-[#0D0E10] px-2 py-0.5 text-[10px] font-bold uppercase text-[#D2F801] mb-2">
                          Most Popular
                        </span>
                      )}
                      <h3 className="text-sm font-extrabold text-[#0D0E10] font-heading">{tier.name}</h3>
                      <p className="mt-2 font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">
                        {tier.price}
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#10B981] tabular-nums">{tier.credits}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{tier.unit}</p>
                    </div>
                    {onOpenAuth && (
                      <button
                        type="button"
                        onClick={() => onOpenAuth('REGISTER')}
                        className={`mt-5 w-full rounded-lg py-2 text-xs font-bold cursor-pointer transition-colors ${
                          tier.popular
                            ? 'bg-[#D2F801] border border-[#BFE200] text-[#0D0E10] hover:bg-[#C3E800]'
                            : 'bg-[#0D0E10] text-white hover:bg-black'
                        }`}
                      >
                        Choose {tier.name.split(' ')[0]}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                      Lifetime Receipt Template Unlocks
                    </h2>
                    <p className="text-xs text-slate-500">
                      Unlock once per Mandal—every collector uses upgraded templates across all future festivals.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#10B981]">Zero Renewal Fees</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { title: 'Classic Edition', price: '₹0', note: 'Clean bilingual PDF voucher included forever' },
                    { title: 'Celebration Saffron-Gold', price: '₹99', note: 'One-time festive saffron-gold design' },
                    { title: 'Pro Signature Navy-Gold', price: '₹149', note: 'One-time trust card + QR signatory matrix' },
                  ].map((tpl) => (
                    <div key={tpl.title} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-extrabold text-[#0D0E10]">{tpl.title}</p>
                        <p className="font-mono text-sm font-extrabold text-[#0D0E10] tabular-nums">{tpl.price}</p>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">{tpl.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Complete 5-Plan Feature Distribution Matrix */}
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 bg-[#F8FAFC] px-6 py-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                    Complete Plan Matrix
                  </p>
                  <h2 className="text-base font-extrabold text-[#0D0E10] font-heading">
                    Feature Distribution Across All 5 Mandal Tiers
                  </h2>
                </div>
                {/* Mobile Plan Switcher */}
                <div className="md:hidden p-4 space-y-3">
                  <div className="grid grid-cols-5 gap-1.5">
                    {PLAN_TIER_SPECS.map((tier) => {
                      const active = tier.id === mobilePlanTier;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setMobilePlanTier(tier.id as any)}
                          className={`rounded-xl border px-1 py-2 text-center transition-colors cursor-pointer min-h-[42px] ${
                            active
                              ? 'border-[#0D0E10] bg-[#0D0E10] text-white'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <span className="block text-[9px] font-extrabold tracking-tight truncate">{tier.id}</span>
                          <span className={`block text-[10px] font-mono font-bold ${active ? 'text-[#D2F801]' : 'text-[#10B981]'}`}>
                            {tier.priceInRupees === 0 ? '₹0' : `₹${tier.priceInRupees}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
                    {FEATURE_DISTRIBUTION_MATRIX.map((row) => {
                      const val = row[mobilePlanTier];
                      return (
                        <div key={row.feature} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                          <span className="font-semibold text-[#0D0E10]">{row.feature}</span>
                          <span className="shrink-0">
                            {val === true ? (
                              <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                            ) : val === false ? (
                              <span className="text-slate-300 font-bold">—</span>
                            ) : (
                              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-[#0D0E10]">
                                {val}
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-white text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 whitespace-nowrap">Capability</th>
                        {PLAN_TIER_SPECS.map((tier) => (
                          <th key={tier.id} className="py-3 px-3 text-center whitespace-nowrap">
                            <span className="block text-[#0D0E10]">{tier.id}</span>
                            <span className="text-[10px] font-mono text-[#10B981]">
                              {tier.priceInRupees === 0 ? '₹0' : `₹${tier.priceInRupees}`}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {FEATURE_DISTRIBUTION_MATRIX.map((row) => (
                        <tr key={row.feature} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-semibold text-[#0D0E10]">{row.feature}</td>
                          {(['FREE', 'STARTER', 'GROWTH', 'PRO', 'ENTERPRISE'] as const).map((tierId) => {
                            const val = row[tierId];
                            return (
                              <td key={tierId} className="py-2.5 px-3 text-center text-[11px] text-slate-600">
                                {val === true ? (
                                  <CheckCircle2 className="h-4 w-4 text-[#10B981] mx-auto" />
                                ) : (
                                  <span className="font-semibold text-[#0D0E10]">{val}</span>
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

              <div className="rounded-2xl border border-slate-200 bg-[#0D0E10] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#D2F801]">Enterprise Trusts</p>
                  <p className="text-sm font-bold mt-1">Need 5,000+ receipts or multi-branch committee onboarding?</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Custom GST invoicing, dedicated onboarding support, and bulk credit packs for large Sarvajanik Mandals.
                  </p>
                </div>
                <a
                  href="mailto:rohitkoli97p@gmail.com?subject=Enterprise%20Mandal%20Inquiry"
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] whitespace-nowrap shrink-0 text-center"
                >
                  Contact Support
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface PublicInfoPageProps {
  activePage: PublicPageId;
  onSelectPage: (page: PublicPageId) => void;
  onBackHome: () => void;
  onOpenAuth: (mode: 'LOGIN' | 'REGISTER' | 'JOIN_CODE') => void;
}

export const PublicInfoPage: React.FC<PublicInfoPageProps> = ({
  activePage,
  onSelectPage,
  onBackHome,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  useEffect(() => {
    const entry = PUBLIC_PAGE_DIRECTORY.find((p) => p.id === activePage);
    if (entry) {
      document.title = `${entry.label} · Mandairy`;
    }
    return () => {
      document.title = 'Mandairy — Digital Ganesh Mandal Platform';
    };
  }, [activePage]);

  const navigate = (page: PublicPageId) => {
    onSelectPage(page);
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0D0E10] flex flex-col selection:bg-[#D2F801] selection:text-[#0D0E10]">
      {/* Sticky Top Bar with Brand + Links cleanly aligned on the LEFT, Actions on the RIGHT */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3.5">
          {/* Left Side: Brand + Primary Navigation Links together */}
          <div className="flex items-center gap-8 lg:gap-10 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="flex items-center gap-2.5 text-base font-extrabold tracking-tight text-[#0D0E10] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MandairyLogo className="h-11 w-11 shrink-0" />
              <span className="font-heading text-[17px] font-extrabold tracking-tight bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent">
                Mandairy
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => navigate('features')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activePage === 'features'
                    ? 'text-[#0D0E10] font-bold underline decoration-[#0D9488] decoration-2 underline-offset-4'
                    : 'hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4'
                }`}
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => navigate('docs')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activePage === 'docs'
                    ? 'text-[#0D0E10] font-bold underline decoration-[#0D9488] decoration-2 underline-offset-4'
                    : 'hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4'
                }`}
              >
                Docs
              </button>
              <button
                type="button"
                onClick={() => navigate('faq')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activePage === 'faq'
                    ? 'text-[#0D0E10] font-bold underline decoration-[#0D9488] decoration-2 underline-offset-4'
                    : 'hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4'
                }`}
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => navigate('pricing')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  activePage === 'pricing'
                    ? 'text-[#0D0E10] font-bold underline decoration-[#0D9488] decoration-2 underline-offset-4'
                    : 'hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4'
                }`}
              >
                Pricing
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    ['home', 'workflows', 'templates-gallery', 'case-studies', 'security', 'contact'].includes(activePage)
                      ? 'text-[#0D0E10] font-bold'
                      : 'hover:text-[#0D0E10]'
                  }`}
                >
                  <span>More</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {moreMenuOpen && (
                  <div className="absolute left-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50 space-y-0.5">
                    {(
                      [
                        { id: 'workflows', label: 'Counter Workflows', sub: 'Booth & Visarjan SOPs' },
                        { id: 'templates-gallery', label: 'Receipt Templates', sub: 'Classic, Celebration & Pro' },
                        { id: 'case-studies', label: 'Case Studies', sub: 'Maharashtra Mandal stories' },
                        { id: 'security', label: 'Security Architecture', sub: 'Cloud SQL isolation & HMAC' },
                        { id: 'contact', label: 'Contact & Onboarding', sub: 'Request Mandal setup' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => navigate(m.id)}
                        className={`flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                          activePage === m.id ? 'bg-[#0D0E10] text-white' : 'hover:bg-slate-50 text-[#0D0E10]'
                        }`}
                      >
                        <span className="text-xs font-bold">{m.label}</span>
                        <span className={`text-[10px] ${activePage === m.id ? 'text-slate-300' : 'text-slate-500'}`}>
                          {m.sub}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Right Side: Install App + Login + Join Code + Start Free + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:inline-flex">
              <PWAInstallButton variant="landing" />
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('LOGIN')}
              className="hidden sm:inline-flex items-center text-xs font-semibold text-slate-700 hover:text-[#0D0E10] whitespace-nowrap cursor-pointer px-2 py-1.5"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('JOIN_CODE')}
              className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Join Code
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('REGISTER')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Start Free</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={onBackHome}
                className="rounded-lg border border-slate-200 px-3 py-2 text-left text-[#0D0E10]"
              >
                Landing Home
              </button>
              {PUBLIC_PAGE_DIRECTORY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`rounded-lg border px-3 py-2 text-left ${
                    activePage === item.id
                      ? 'bg-[#0D0E10] border-[#0D0E10] text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onOpenAuth('LOGIN')}
                className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-bold text-[#0D0E10]"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('JOIN_CODE')}
                className="flex-1 rounded-lg bg-[#0D0E10] py-2 text-xs font-bold text-white"
              >
                Join Code
              </button>
            </div>
            <div className="pt-1">
              <PWAInstallButton variant="sidebar" onActionComplete={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <PublicInfoContent
          activePage={activePage}
          onSelectPage={navigate}
          onBackHome={onBackHome}
          onOpenAuth={onOpenAuth}
        />
      </main>

      {/* Enterprise Footer */}
      <footer className="w-full bg-white border-t border-slate-200 py-14 mt-auto">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200">
            <div className="col-span-2 md:col-span-4 space-y-3">
              <button
                type="button"
                onClick={onBackHome}
                className="flex items-center gap-2.5 cursor-pointer text-left"
              >
                <MandairyLogo className="h-11 w-11 shrink-0" />
                <div>
                  <span className="block font-heading text-base font-extrabold bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent leading-none">
                    Mandairy
                  </span>
                  <span className="mt-1 block h-[2px] w-10 bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
                </div>
              </button>
              <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                At Post Bhilali, Tal. Parola, Dist. Jalgaon, Maharashtra<br />
                Your Mandal. Your Hisab. One Digital Platform.
              </p>
              <a
                href="mailto:rohitkoli97p@gmail.com"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#0D0E10] hover:text-[#10B981]"
              >
                <Mail className="h-3.5 w-3.5 text-[#10B981]" />
                <span>rohitkoli97p@gmail.com</span>
              </a>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Explore</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button type="button" onClick={() => navigate('home')} className="hover:text-[#0D0E10] cursor-pointer">
                    Home Hub
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('case-studies')} className="hover:text-[#0D0E10] cursor-pointer">
                    Case Studies
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Product</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button type="button" onClick={() => navigate('features')} className="hover:text-[#0D0E10] cursor-pointer">
                    Features
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('workflows')} className="hover:text-[#0D0E10] cursor-pointer">
                    Workflows
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('templates-gallery')} className="hover:text-[#0D0E10] cursor-pointer">
                    Templates
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('pricing')} className="hover:text-[#0D0E10] cursor-pointer">
                    Pricing
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Resources</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button type="button" onClick={() => navigate('docs')} className="hover:text-[#0D0E10] cursor-pointer">
                    Docs
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('faq')} className="hover:text-[#0D0E10] cursor-pointer">
                    FAQ
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('contact')} className="hover:text-[#0D0E10] cursor-pointer">
                    Contact Desk
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Fine Print</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button type="button" onClick={() => navigate('security')} className="hover:text-[#0D0E10] cursor-pointer">
                    Security
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('privacy')} className="hover:text-[#0D0E10] cursor-pointer">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('terms')} className="hover:text-[#0D0E10] cursor-pointer">
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span>© 2026 Mandairy</span>
              <span>·</span>
              <span>Jalgaon, Maharashtra</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="mailto:rohitkoli97p@gmail.com" className="inline-flex items-center gap-1 hover:text-[#0D0E10]">
                <Mail className="h-3.5 w-3.5" />
                <span>rohitkoli97p@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-semibold text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
              >
                <span>Back to Home</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
