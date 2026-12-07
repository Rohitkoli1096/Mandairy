import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Mail,
  Menu,
  QrCode,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
  Lock,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { MandairyLogo, MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { PublicInfoPage, PublicPageId } from '../pages/PublicInfoPages.tsx';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { LandingPWASection } from '../pwa/LandingPWASection.tsx';
import { PLAN_TIER_SPECS, FEATURE_DISTRIBUTION_MATRIX } from '../../utils/planFeatures.ts';
import stepRegisterMandalImg from '../../assets/images/step_register_mandal_1796316444527.jpg';
import stepReceiptTemplateImg from '../../assets/images/step_receipt_template_1796316445929.jpg';
import stepUpiQrImg from '../../assets/images/step_upi_qr_1796316445319.jpg';
import autopilotWorkflowImg from '../../assets/images/autopilot_workflow_visual_1796316446308.jpg';

const VALID_PUBLIC_PAGES: PublicPageId[] = [
  'home',
  'features',
  'workflows',
  'templates-gallery',
  'docs',
  'faq',
  'pricing',
  'case-studies',
  'security',
  'contact',
  'privacy',
  'terms',
];

function getInitialPublicPageFromLocation(): PublicPageId | null {
  if (typeof window === 'undefined') return null;
  const pathSegment = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase() as PublicPageId;
  if (VALID_PUBLIC_PAGES.includes(pathSegment)) return pathSegment;
  const hashSegment = window.location.hash.replace(/^#\/?/, '').toLowerCase() as PublicPageId;
  return VALID_PUBLIC_PAGES.includes(hashSegment) ? hashSegment : null;
}

type LangCode = 'en' | 'hi' | 'mr';
type ChartTimeframe = '1W' | '1M' | '1Y' | 'ALL';

const HERO_COPY: Record<
  LangCode,
  {
    headline: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    trust: [string, string, string];
  }
> = {
  en: {
    headline: 'Automate Mandal hisab, not committee effort.',
    subtitle:
      'Issue QR-verified digital receipts in seconds, track UPI & cash vargani across every Utsav, and reconcile committee ledgers with zero paperwork.',
    primaryCta: 'Start Free',
    secondaryCta: 'Sign In / Demo',
    trust: ['30 free receipts included', 'Multi-tenant Cloud SQL', 'Instant UPI QR & PDF'],
  },
  hi: {
    headline: 'मंडल का हिसाब ऑटोमेट करें, मेहनत नहीं।',
    subtitle:
      'कुछ ही सेकंड में QR-सत्यापित डिजिटल पावती जारी करें, हर उत्सव की UPI और नकद वर्गणी ट्रैक करें, और कमिटी खातों का तुरंत मिलान करें।',
    primaryCta: 'मुफ़्त शुरू करें',
    secondaryCta: 'लॉगिन / डेमो',
    trust: ['30 मुफ़्त डिजिटल पावती', 'सुरक्षित क्लाउड डेटाबेस', 'इंस्टेंट UPI QR और PDF'],
  },
  mr: {
    headline: 'मंडळाचा हिशोब ऑटोमेट करा, कार्यकर्त्यांची धावपळ नाही.',
    subtitle:
      'काही सेकंदांत QR-सत्यापित डिजिटल पावती द्या, प्रत्येक उत्सवाची UPI आणि रोख वर्गणी ट्रॅक करा आणि कमिटीचे ताळेबंद अचूक ठेवा.',
    primaryCta: 'मोफत सुरू करा',
    secondaryCta: 'साइन इन / डेमो',
    trust: ['३० मोफत अधिकृत पावती', 'सुरक्षित क्लाउड डेटाबेस', 'इन्स्टंट UPI QR व PDF'],
  },
};

const CHART_SERIES: Record<
  ChartTimeframe,
  {
    dateLabel: string;
    vargani: string;
    expenses: string;
    surplus: string;
    points: { label: string; vargani: number; expenses: number }[];
  }
> = {
  '1W': {
    dateLabel: 'Day 7 · Ganeshotsav',
    vargani: '₹1,18,500',
    expenses: '₹64,200',
    surplus: '₹54,300',
    points: [
      { label: 'Day 1', vargani: 14500, expenses: 8200 },
      { label: 'Day 2', vargani: 19200, expenses: 9800 },
      { label: 'Day 3', vargani: 15800, expenses: 7600 },
      { label: 'Day 4', vargani: 22400, expenses: 11200 },
      { label: 'Day 5', vargani: 20100, expenses: 12900 },
      { label: 'Day 6', vargani: 26500, expenses: 14500 },
    ],
  },
  '1M': {
    dateLabel: 'September 2026',
    vargani: '₹3,42,500',
    expenses: '₹2,18,300',
    surplus: '₹1,24,200',
    points: [
      { label: 'Wk 1', vargani: 58000, expenses: 42000 },
      { label: 'Wk 2', vargani: 74500, expenses: 48500 },
      { label: 'Wk 3', vargani: 68200, expenses: 39800 },
      { label: 'Wk 4', vargani: 82400, expenses: 44600 },
      { label: 'Wk 5', vargani: 59400, expenses: 43400 },
    ],
  },
  '1Y': {
    dateLabel: 'FY 2025 – 2026',
    vargani: '₹9,84,200',
    expenses: '₹6,41,900',
    surplus: '₹3,42,300',
    points: [
      { label: 'Apr', vargani: 72000, expenses: 41000 },
      { label: 'Jun', vargani: 95000, expenses: 58000 },
      { label: 'Aug', vargani: 245000, expenses: 162000 },
      { label: 'Sep', vargani: 312000, expenses: 198000 },
      { label: 'Nov', vargani: 142000, expenses: 96000 },
      { label: 'Feb', vargani: 118200, expenses: 86900 },
    ],
  },
  ALL: {
    dateLabel: '2022 – 2026 Archive',
    vargani: '₹28,60,000',
    expenses: '₹19,12,400',
    surplus: '₹9,47,600',
    points: [
      { label: '2022', vargani: 410000, expenses: 295000 },
      { label: '2023', vargani: 520000, expenses: 348000 },
      { label: '2024', vargani: 615000, expenses: 412000 },
      { label: '2025', vargani: 645000, expenses: 429400 },
      { label: '2026', vargani: 670000, expenses: 428000 },
    ],
  },
};

const TESTIMONIALS = [
  {
    initials: 'SP',
    name: 'Suresh Patil',
    role: 'President · Navdurga Sarvajanik Mandal, Pune',
    quote:
      '“By not having to focus on reconciling paper receipt books every night, our committee can focus on organizing Utsav seva and community programs.”',
  },
  {
    initials: 'AK',
    name: 'Amruta Kulkarni',
    role: 'Treasurer · Balgopal Ganesh Trust, Nashik',
    quote:
      '“Every Pandal, Sound, and Mahaprasad voucher is matched against verified vargani in real time. Our Visarjan audit report took five minutes instead of three weeks.”',
  },
  {
    initials: 'RD',
    name: 'Rajesh Deshmukh',
    role: 'Secretary · Chhatrapati Mitra Mandal, Thane',
    quote:
      '“Role-based WhatsApp invite codes let 18 field collectors issue Pro Signature receipts simultaneously while keeping treasurer approvals completely locked down.”',
  },
];

export const AuthPage: React.FC = () => {
  const { login, register, googleLogin, refreshUserData } = useAuth();

  // Interactive landing & public page navigation
  const [activePublicPage, setActivePublicPage] = useState<PublicPageId | null>(
    getInitialPublicPageFromLocation
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [lang, setLang] = useState<LangCode>('en');
  const [previewMode, setPreviewMode] = useState<'UPI QR' | 'Cash'>('UPI QR');
  const [heroTableTab, setHeroTableTab] = useState<'approved' | 'awaiting'>('approved');
  const [autopilotEnabled, setAutopilotEnabled] = useState(true);
  const [autopilotRulesPreview, setAutopilotRulesPreview] = useState({
    whatsappReceipt: true,
    pledgeReminders: true,
    budgetGuardrail: true,
    collectorSettlement: false,
  });
  const [chartTimeframe, setChartTimeframe] = useState<ChartTimeframe>('1M');
  const [landingChartStyle, setLandingChartStyle] = useState<'combo' | 'category'>('combo');
  const [showcaseTemplate, setShowcaseTemplate] = useState<'classic' | 'celebration' | 'signature'>('celebration');
  const [showcaseDonor, setShowcaseDonor] = useState<string>('Mahesh Thorat');
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [donorEstimate, setDonorEstimate] = useState<50 | 250 | 500 | 1200>(250);
  const [mobileMatrixTier, setMobileMatrixTier] = useState<'FREE' | 'STARTER' | 'GROWTH' | 'PRO' | 'ENTERPRISE'>('GROWTH');

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER' | 'JOIN_CODE' | 'RESET'>('LOGIN');

  // Sign In form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Password Reset Link flow
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetLinkSent, setResetLinkSent] = useState(false);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');

  // Register Mandal form
  const [mandalName, setMandalName] = useState('');
  const [city, setCity] = useState('Pune');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Join with Invite Code form
  const [inviteCode, setInviteCode] = useState('');
  const [validatedInviteInfo, setValidatedInviteInfo] = useState<{
    mandalName: string;
    role: string;
    designation?: string;
  } | null>(null);
  const [joinHasAccount, setJoinHasAccount] = useState(false);
  const [joinName, setJoinName] = useState('');
  const [joinPhone, setJoinPhone] = useState('');
  const [joinEmail, setJoinEmail] = useState('');
  const [joinPassword, setJoinPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const syncPage = () => {
      setActivePublicPage(getInitialPublicPageFromLocation());
    };
    window.addEventListener('popstate', syncPage);
    window.addEventListener('hashchange', syncPage);
    return () => {
      window.removeEventListener('popstate', syncPage);
      window.removeEventListener('hashchange', syncPage);
    };
  }, []);

  const openPublicPage = (page: PublicPageId | null) => {
    setMobileMenuOpen(false);
    setShowMoreMenu(false);
    setActivePublicPage(page);
    if (typeof window !== 'undefined') {
      const nextUrl = page ? `/${page}` : '/';
      if (window.location.pathname !== nextUrl || window.location.hash) {
        window.history.pushState(null, '', nextUrl);
      }
      if (!page) {
        document.title = 'Mandairy — Digital Ganesh Mandal Management System';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const hero = HERO_COPY[lang];
  const activeSeries = CHART_SERIES[chartTimeframe];
  const landingChartData = (() => {
    let cumSpend = 0;
    const totalExp = activeSeries.points.reduce((s, p) => s + p.expenses, 0);
    const totalPts = Math.max(1, activeSeries.points.length);
    return activeSeries.points.map((pt, idx) => {
      cumSpend += pt.expenses;
      const baselineTarget = Math.round(((totalExp * 0.65) / totalPts) * (idx + 1));
      return {
        ...pt,
        cumulativeSpend: cumSpend,
        baselineTarget,
      };
    });
  })();
  const landingCategoryData = [
    { name: 'UPI QR', amount: 184200 },
    { name: 'Cash', amount: 98400 },
    { name: 'Bank / NEFT', amount: 42900 },
    { name: 'Mahaprasad Sponsor', amount: 17000 },
  ];
  const activeTestimonial = TESTIMONIALS[testimonialIdx % TESTIMONIALS.length];

  const estimateDetails = (() => {
    if (donorEstimate === 50) {
      return { pack: 'Starter + Free Tier', credits: '30 Free + 100', price: '₹79', perReceipt: '₹0.79' };
    }
    if (donorEstimate === 250) {
      return { pack: 'Growth Pack', credits: '300 Receipts', price: '₹199', perReceipt: '₹0.66' };
    }
    if (donorEstimate === 500) {
      return { pack: 'Pro Pack', credits: '1,000 Receipts', price: '₹399', perReceipt: '₹0.40' };
    }
    return { pack: 'Pro + Bonus Pack', credits: '1,300 Receipts', price: '₹598', perReceipt: '₹0.46' };
  })();

  const openAuth = (mode: 'LOGIN' | 'REGISTER' | 'JOIN_CODE' | 'RESET') => {
    setMobileMenuOpen(false);
    setAuthMode(mode);
    setResetLinkSent(false);
    setError(null);
    setSuccessMsg(null);
    setIsAuthModalOpen(true);
  };

  const handleSendResetLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = resetIdentifier.trim();
    if (!target) {
      setError('Enter your registered email or mobile number.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const res = await api.forgotPassword(target);
      setResetLinkSent(true);
      setSuccessMsg(
        res.message || `Password reset link and verification sent to ${target}. Set a new password below.`
      );
    } catch (err: any) {
      setError(err.message || 'No account found with this email or mobile.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const res = await api.resetPassword({
        identifier: resetIdentifier.trim(),
        newPassword: resetNewPassword,
      });
      setLoginEmail(resetIdentifier.trim());
      setLoginPassword('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setResetLinkSent(false);
      setAuthMode('LOGIN');
      setSuccessMsg(res.message || 'Password updated. Please sign in with your new password.');
    } catch (err: any) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(loginEmail.trim(), loginPassword);
    } catch (err: any) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await register({
        mandalName: mandalName.trim(),
        city: city.trim() || 'Pune',
        name: adminName.trim(),
        email: adminEmail.trim(),
        phone: adminPhone.trim(),
        password: adminPassword,
      });
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckInviteCode = async () => {
    if (!inviteCode.trim()) {
      setError('Enter an invitation code first.');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const valRes = await api.validateInvite(inviteCode.trim());
      if (!valRes.valid) {
        throw new Error(valRes.message || 'Invalid or expired invite code.');
      }
      setValidatedInviteInfo({
        mandalName: valRes.mandalName || valRes.invite?.mandalName || 'Verified Mandal',
        role: valRes.role,
        designation: valRes.invite?.designation,
      });
      setSuccessMsg(
        `Code valid for ${valRes.mandalName || 'Mandal'} (${valRes.role}). Complete details below to join.`
      );
    } catch (err: any) {
      setValidatedInviteInfo(null);
      setError(err.message || 'Could not validate invitation code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = inviteCode.trim();
    if (!cleanCode) {
      setError('Please enter a valid invitation code.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const valRes = await api.validateInvite(cleanCode);
      if (!valRes.valid) {
        throw new Error(valRes.message || 'Invalid or expired invite code.');
      }

      if (joinHasAccount) {
        if (!joinEmail.trim() || !joinPassword) {
          throw new Error('Please enter your existing email/mobile and password.');
        }
        await login(joinEmail.trim(), joinPassword);
      } else {
        if (!joinName.trim() || !joinEmail.trim() || joinPassword.length < 6) {
          throw new Error('Full name, email, and a password (min 6 characters) are required.');
        }
        await register({
          name: joinName.trim(),
          email: joinEmail.trim(),
          phone: joinPhone.trim(),
          password: joinPassword,
        });
      }

      await api.joinWithCode(cleanCode);
      await refreshUserData();
    } catch (err: any) {
      setError(err.message || 'Failed to join with invitation code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await googleLogin(
        authMode === 'REGISTER' && mandalName.trim()
          ? {
              mandalName: mandalName.trim(),
              mobile: adminPhone.trim() || undefined,
              fullName: adminName.trim() || undefined,
            }
          : undefined
      );
      if (authMode === 'JOIN_CODE' && inviteCode.trim()) {
        await api.joinWithCode(inviteCode.trim());
        await refreshUserData();
      }
    } catch (err: any) {
      setError(err.message || 'Google sign-in could not be completed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoLogin = async (email: string) => {
    setError(null);
    setIsLoading(true);
    try {
      await login(email, 'Pass@123');
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0D0E10] flex flex-col selection:bg-[#D2F801] selection:text-[#0D0E10] font-sans">
      <div className="lg:[zoom:0.9] lg:min-h-[111.12vh] flex flex-col flex-1">
      {activePublicPage ? (
        <PublicInfoPage
          activePage={activePublicPage}
          onSelectPage={openPublicPage}
          onBackHome={() => openPublicPage(null)}
          onOpenAuth={openAuth}
        />
      ) : (
        <>
          {/* TOP BAR: Brand & Links aligned cleanly on one side, Actions on right */}
          <header className="sticky top-0 z-30 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3.5">
              {/* Left Side: Brand + Primary Navigation Links together */}
              <div className="flex items-center gap-8 lg:gap-10 min-w-0">
                <a
                  href="#home"
                  onClick={(e) => {
                    e.preventDefault();
                    openPublicPage(null);
                  }}
                  className="flex items-center gap-2.5 text-base font-extrabold tracking-tight text-[#0D0E10] whitespace-nowrap shrink-0"
                >
                  <MandairyLogo className="h-11 w-11 shrink-0" />
                  <span className="font-heading text-[17px] font-extrabold tracking-tight bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent">
                    Mandairy
                  </span>
                </a>

                <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-xs font-semibold text-slate-600">
                  <a
                    href="#home"
                    className="text-[#0D0E10] font-bold hover:text-black underline decoration-[#0D9488] decoration-2 underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Home
                  </a>
                  <button
                    type="button"
                    onClick={() => openPublicPage('features')}
                    className="hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Features
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('docs')}
                    className="hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Docs
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('faq')}
                    className="hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    FAQ
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('pricing')}
                    className="hover:text-[#0D0E10] hover:underline decoration-slate-300 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Pricing
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowMoreMenu((v) => !v)}
                      className="inline-flex items-center gap-1 hover:text-[#0D0E10] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>More</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    {showMoreMenu && (
                      <div className="absolute left-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50 space-y-0.5">
                        {(
                          [
                            { id: 'workflows', label: 'Counter Workflows', sub: 'Booth & Visarjan SOPs' },
                            { id: 'templates-gallery', label: 'Receipt Templates', sub: 'Classic, Celebration & Pro' },
                            { id: 'case-studies', label: 'Case Studies', sub: 'Maharashtra Mandal stories' },
                            { id: 'security', label: 'Security Architecture', sub: 'Cloud SQL isolation & HMAC' },
                            { id: 'contact', label: 'Contact & Onboarding', sub: 'Request Mandal setup' },
                          ] as const
                        ).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openPublicPage(item.id)}
                            className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-slate-50 text-[#0D0E10] cursor-pointer transition-colors"
                          >
                            <span className="text-xs font-bold">{item.label}</span>
                            <span className="text-[10px] text-slate-500">{item.sub}</span>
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
                  onClick={() => openAuth('LOGIN')}
                  className="hidden sm:inline-flex items-center text-xs font-semibold text-slate-700 hover:text-[#0D0E10] whitespace-nowrap cursor-pointer px-2 py-1.5"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('JOIN_CODE')}
                  className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Join Code
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-3.5 sm:px-4 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Start Free</span>
                </button>
                <button
                  type="button"
                  aria-label="Toggle Menu"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mobileMenuOpen && (
              <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                  <button
                    type="button"
                    onClick={() => openPublicPage('features')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Features
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('docs')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Docs
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('faq')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    FAQ
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('pricing')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Pricing
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('workflows')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Workflows
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('templates-gallery')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Templates
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('case-studies')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Case Studies
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('contact')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Contact
                  </button>
                  <button
                    type="button"
                    onClick={() => openPublicPage('privacy')}
                    className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2.5 text-left hover:text-[#0D0E10] cursor-pointer"
                  >
                    Privacy &amp; Terms
                  </button>
                  <a
                    href="#mobile-pwa"
                    onClick={() => setMobileMenuOpen(false)}
                    className="col-span-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-left text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                  >
                    Mobile PWA &amp; Counter Setup
                  </a>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openAuth('LOGIN')}
                    className="flex-1 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#0D0E10] cursor-pointer"
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('JOIN_CODE')}
                    className="flex-1 rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Join via Code
                  </button>
                </div>
                <div className="pt-1 flex justify-stretch">
                  <PWAInstallButton variant="sidebar" onActionComplete={() => setMobileMenuOpen(false)} />
                </div>
              </div>
            )}
          </header>

          {/* SECTION 1: HERO SPLIT WITH ARCHITECTURAL GRID + EMBEDDED LIVE DASHBOARD PREVIEW */}
          <section
            id="home"
            className="w-full bg-white bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:44px_44px] border-b border-slate-200/80 overflow-hidden"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-14 lg:py-20">
              <div className="grid grid-cols-1 items-center gap-10 lg:gap-12 lg:grid-cols-12">
                {/* Left Copy & CTAs */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">
                      <span className="font-bold text-[#1E3A8A]">Mandairy</span> · Digital Mandal Platform
                    </span>

                    <div
                      role="group"
                      aria-label="Language Switcher"
                      className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold shadow-2xs"
                    >
                      {(
                        [
                          { id: 'en', label: 'EN' },
                          { id: 'hi', label: 'हिं' },
                          { id: 'mr', label: 'म' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLang(item.id)}
                          className={`rounded-md px-2 py-1 transition-colors cursor-pointer ${
                            lang === item.id
                              ? 'bg-[#0D0E10] text-white'
                              : 'text-slate-600 hover:text-[#0D0E10]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <h1
                    style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.55rem)', textWrap: 'balance' }}
                    className="font-heading font-extrabold tracking-tight text-[#0D0E10] leading-[1.06]"
                  >
                    {hero.headline}
                  </h1>

                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                    {hero.subtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => openAuth('REGISTER')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer"
                    >
                      <span>{hero.primaryCta}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAuth('LOGIN')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
                    >
                      <span>{hero.secondaryCta}</span>
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-slate-600">
                    {hero.trust.map((point) => (
                      <div key={point} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>

                  {/* Partner Trust Strip matching reference */}
                  <div className="pt-2">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-bold text-slate-500">
                      <span>Navdurga Pune</span>
                      <span className="text-slate-300">·</span>
                      <span>Balgopal Nashik</span>
                      <span className="text-slate-300">·</span>
                      <span>Chhatrapati Thane</span>
                      <span className="text-slate-300">·</span>
                      <span>Siddhivinayak Trust</span>
                    </div>
                  </div>
                </div>

                {/* Right Framed Embedded Dashboard Preview */}
                <div className="lg:col-span-7">
                  <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_-15px_rgba(13,14,16,0.12)] overflow-hidden">
                    {/* Embedded Top Chrome */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#FAFAFA] px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <MandairyLogo className="h-7 w-7 shrink-0" />
                        <span className="font-bold text-[#0D0E10]">Dashboard</span>
                        <span className="hidden sm:inline text-slate-300">|</span>
                        <span className="hidden sm:inline rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          All Festivals ▾
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="hidden sm:inline text-[10px] font-mono font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
                          30 credits active
                        </span>
                        <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-[10px] font-semibold">
                          {(['UPI QR', 'Cash'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setPreviewMode(mode)}
                              className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                                previewMode === mode
                                  ? 'bg-[#0D0E10] text-white'
                                  : 'text-slate-500 hover:text-[#0D0E10]'
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => openAuth('LOGIN')}
                          className="rounded-md bg-[#D2F801] border border-[#BFE200] px-2.5 py-1 text-[10px] font-bold text-[#0D0E10] cursor-pointer whitespace-nowrap"
                        >
                          Issue Receipt
                        </button>
                      </div>
                    </div>

                    {/* Embedded Workspace Grid */}
                    <div className="grid grid-cols-12">
                      {/* Mini Sidebar */}
                      <div className="hidden sm:flex sm:col-span-3 flex-col justify-between border-r border-slate-200 bg-[#FAFAFA] p-3">
                        <div className="space-y-1">
                          {[
                            { label: 'Dashboard', active: true },
                            { label: 'Entries', active: false },
                            { label: 'Templates', active: false },
                            { label: 'Billing', active: false },
                            { label: 'Committee', active: false },
                            { label: 'Reports', active: false },
                          ].map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => openAuth('LOGIN')}
                              className={`w-full text-left rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                                item.active
                                  ? 'bg-white border border-slate-200 text-[#0D0E10] font-semibold shadow-2xs'
                                  : 'text-slate-500 hover:text-[#0D0E10]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>

                        <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-[10px] font-semibold text-slate-600">
                          <button
                            type="button"
                            onClick={() => openAuth('REGISTER')}
                            className="block w-full text-left hover:text-[#0D0E10] cursor-pointer"
                          >
                            + New Utsav
                          </button>
                          <button
                            type="button"
                            onClick={() => openAuth('JOIN_CODE')}
                            className="block w-full text-left hover:text-[#0D0E10] cursor-pointer"
                          >
                            + Invite Members
                          </button>
                        </div>
                      </div>

                      {/* Mini Dashboard Body */}
                      <div className="col-span-12 sm:col-span-9 p-4 sm:p-5 bg-white space-y-4">
                        {/* 3 Tabular KPI Metrics */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                              {previewMode === 'UPI QR' ? 'UPI Vargani' : 'Cash Vargani'}
                            </p>
                            <p className="mt-1 text-sm sm:text-lg font-extrabold text-[#0D0E10] tabular-nums">
                              {previewMode === 'UPI QR' ? '₹2,18,400' : '₹1,24,100'}
                            </p>
                            <span className="text-[10px] font-semibold text-[#10B981]">+18.4% verified</span>
                          </div>

                          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                              Utsav Spend
                            </p>
                            <p className="mt-1 text-sm sm:text-lg font-extrabold text-[#0D0E10] tabular-nums">
                              ₹2,18,300
                            </p>
                            <span className="text-[10px] font-medium text-slate-500">12 vendor bills</span>
                          </div>

                          <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5 sm:p-3">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                              In-Hand Surplus
                            </p>
                            <p className="mt-1 text-sm sm:text-lg font-extrabold text-[#0D0E10] tabular-nums">
                              ₹1,24,200
                            </p>
                            <span className="text-[10px] font-semibold text-[#10B981]">27 credits left</span>
                          </div>
                        </div>

                        {/* Dual-Axis Vargani Inflow vs. Utsav Spend Preview */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] mb-2">
                            <span className="font-bold text-[#0D0E10]">Vargani Inflow vs. Utsav Spend Breakdown</span>
                            <div className="flex items-center gap-3 text-[10px] text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-[#059669]" />
                                Vargani
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <span className="h-2 w-2 rounded-full bg-[#EA580C]" />
                                Spend
                              </span>
                              <span className="hidden sm:inline font-mono text-slate-400">Ganeshotsav 2026</span>
                            </div>
                          </div>
                          <div className="relative">
                            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 text-[10px] shadow-2xs">
                              <span className="font-bold text-[#0D0E10]">Day 10:</span>
                              <span className="font-mono font-bold text-[#059669]">+₹14,500 collected</span>
                              <span className="text-slate-300">•</span>
                              <span className="font-mono font-bold text-[#EA580C]">₹2,18,300 total spend</span>
                            </div>
                            <svg viewBox="0 0 420 112" className="w-full h-24 overflow-visible" aria-hidden="true">
                              <defs>
                                <linearGradient id="heroBarGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#047857" />
                                  <stop offset="100%" stopColor="#10B981" />
                                </linearGradient>
                                <linearGradient id="heroSpendArea" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#EA580C" stopOpacity="0.28" />
                                  <stop offset="100%" stopColor="#EA580C" stopOpacity="0.02" />
                                </linearGradient>
                              </defs>
                              <line x1="0" y1="22" x2="420" y2="22" stroke="#F1F5F9" strokeDasharray="3 3" />
                              <line x1="0" y1="54" x2="420" y2="54" stroke="#F1F5F9" strokeDasharray="3 3" />
                              <line x1="0" y1="86" x2="420" y2="86" stroke="#F1F5F9" strokeDasharray="3 3" />
                              {[
                                { x: 14, h: 36 },
                                { x: 56, h: 32 },
                                { x: 98, h: 72 },
                                { x: 140, h: 48 },
                                { x: 182, h: 38 },
                                { x: 224, h: 32 },
                                { x: 266, h: 80 },
                                { x: 308, h: 52 },
                                { x: 350, h: 40 },
                                { x: 392, h: 88 },
                              ].map((bar) => (
                                <rect
                                  key={bar.x}
                                  x={bar.x}
                                  y={104 - bar.h}
                                  width="18"
                                  height={bar.h}
                                  rx="1.5"
                                  fill="url(#heroBarGrad)"
                                />
                              ))}
                              <path
                                d="M10,96 C80,90 150,72 220,66 C290,56 340,42 405,22 L405,104 L10,104 Z"
                                fill="url(#heroSpendArea)"
                              />
                              <path
                                d="M10,96 C80,90 150,72 220,66 C290,56 340,42 405,22"
                                fill="none"
                                stroke="#EA580C"
                                strokeWidth="2.2"
                              />
                              <path
                                d="M10,100 C120,96 260,86 405,74"
                                fill="none"
                                stroke="#94A3B8"
                                strokeWidth="1.5"
                                strokeDasharray="4 4"
                              />
                              <circle cx="401" cy="23" r="3.5" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.5" />
                            </svg>
                          </div>
                        </div>

                        {/* Interactive Recent Ledger Entries Table */}
                        <div className="rounded-xl border border-slate-200 overflow-hidden text-[11px]">
                          <div className="flex items-center justify-between bg-[#FAFAFA] px-3 py-2 border-b border-slate-200">
                            <span className="font-bold text-[#0D0E10]">Recent Ledger</span>
                            <div className="flex items-center gap-3 text-[10px] font-semibold">
                              <button
                                type="button"
                                onClick={() => setHeroTableTab('awaiting')}
                                className={`cursor-pointer pb-0.5 ${
                                  heroTableTab === 'awaiting'
                                    ? 'text-[#0D0E10] border-b-2 border-[#0D0E10]'
                                    : 'text-slate-400 hover:text-slate-600'
                                }`}
                              >
                                Pending Pledges (3)
                              </button>
                              <button
                                type="button"
                                onClick={() => setHeroTableTab('approved')}
                                className={`cursor-pointer pb-0.5 ${
                                  heroTableTab === 'approved'
                                    ? 'text-[#0D0E10] border-b-2 border-[#0D0E10]'
                                    : 'text-slate-400 hover:text-slate-600'
                                }`}
                              >
                                Verified Receipts
                              </button>
                            </div>
                          </div>
                          <div className="divide-y divide-slate-100">
                            {(heroTableTab === 'approved'
                              ? [
                                  { id: 'MND-048', donor: 'Rajeshwar Deshmukh', mode: 'UPI QR', amt: '+₹5,001' },
                                  { id: 'MND-047', donor: 'Annapurna Caterers', mode: 'Bank Transfer', amt: '-₹18,500' },
                                ]
                              : [
                                  { id: 'PLG-012', donor: 'Sahyadri Traders', mode: 'Pledge Due', amt: '₹11,000' },
                                  { id: 'PLG-011', donor: 'Vikas Joshi Family', mode: 'Follow Up', amt: '₹2,501' },
                                ]
                            ).map((row) => (
                              <div key={row.id} className="flex items-center justify-between px-3 py-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="font-mono text-[10px] font-semibold text-slate-400">{row.id}</span>
                                  <span className="font-semibold text-[#0D0E10] truncate">{row.donor}</span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="hidden sm:inline text-slate-400">{row.mode}</span>
                                  <span
                                    className={`font-bold tabular-nums ${
                                      row.amt.startsWith('+')
                                        ? 'text-[#10B981]'
                                        : row.amt.startsWith('-')
                                        ? 'text-[#0D0E10]'
                                        : 'text-amber-600'
                                    }`}
                                  >
                                    {row.amt}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

      {/* SECTION 2: BOXY GRID + AUTOPILOT WORKFLOW + DUAL-AXIS GRAPH */}
      <section
        id="features"
        className="w-full bg-[#FAFAFC] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:44px_44px] py-20 border-b border-slate-200/80"
      >
        <div className="mx-auto max-w-6xl px-6 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2
              style={{ textWrap: 'balance' }}
              className="font-heading text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0D0E10] leading-tight"
            >
              Save hours every Utsav, on{' '}
              <span className="text-[#10B981]">Autopilot</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Automate receipt dispatches, pledge reminders, budget guardrails, daily digests, and styled Pro Excel reports.
            </p>
          </div>

          {/* Interactive Autopilot Workflow Showcase Split */}
          <div className="rounded-3xl border border-slate-200 bg-white/95 backdrop-blur-xs p-5 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC]">
                  <img
                    src={autopilotWorkflowImg}
                    alt="Automated Mandal UPI QR to Receipt Sealing and Excel Ledger Pipeline"
                    className="w-full h-52 sm:h-60 object-cover"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="font-bold text-[#0D0E10]">End-to-End Mandal Automation Pipeline</span>
                  <span className="font-mono text-[11px] font-bold text-[#10B981]">
                    UPI Scan → PDF → Styled Excel
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                      Live Autopilot Rules
                    </p>
                    <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">
                      Configure automated checks by Mandal tier
                    </h3>
                  </div>
                  <Zap className="h-5 w-5 text-[#10B981] shrink-0" />
                </div>

                {/* 2x2 Automation Rules Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        key: 'whatsappReceipt' as const,
                        tier: 'FREE+',
                        title: 'Instant WhatsApp Receipt',
                        desc: 'Auto-generate donor WhatsApp message + verification link immediately.',
                      },
                      {
                        key: 'pledgeReminders' as const,
                        tier: 'STARTER+',
                        title: 'Overdue Pledge Queue',
                        desc: 'Flag unpaid pledges overdue beyond threshold days for 1-tap reminder.',
                      },
                      {
                        key: 'budgetGuardrail' as const,
                        tier: 'GROWTH+',
                        title: 'Budget & Daily Digest',
                        desc: 'Monitor Utsav spending % and compile automated day-end balance sheets.',
                      },
                      {
                        key: 'collectorSettlement' as const,
                        tier: 'PRO+',
                        title: 'Collector EOD & CA Excel',
                        desc: 'Reconcile Cash vs UPI per collector and export styled multi-sheet .xls.',
                      },
                    ]
                  ).map((rule) => {
                    const isOn = autopilotRulesPreview[rule.key];
                    return (
                      <div
                        key={rule.key}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FAFAFC] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-lg bg-[#0D0E10] px-2.5 py-0.5 font-mono text-[9px] font-bold text-[#D2F801]">
                            {rule.tier}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isOn}
                            aria-label={`Toggle ${rule.title}`}
                            onClick={() =>
                              setAutopilotRulesPreview((prev) => ({
                                ...prev,
                                [rule.key]: !prev[rule.key],
                              }))
                            }
                            className={`flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors cursor-pointer ${
                              isOn
                                ? 'bg-[#D2F801] border-[#BFE200] justify-end'
                                : 'bg-slate-200 border-slate-300 justify-start'
                            }`}
                          >
                            <span className="h-4 w-4 rounded-full bg-[#0D0E10]" />
                          </button>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#0D0E10] truncate">{rule.title}</p>
                          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{rule.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bento Row 1: 3 Equal Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1: Interactive Instant Receipts Autopilot Switch */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-colors hover:border-slate-300">
              <div className="h-36 flex flex-col items-center justify-center gap-3 rounded-xl bg-[#F8FAFC] border border-slate-100">
                <button
                  type="button"
                  role="switch"
                  aria-checked={autopilotEnabled}
                  aria-label="Toggle instant receipt autopilot"
                  onClick={() => setAutopilotEnabled((prev) => !prev)}
                  className={`flex items-center rounded-full p-1.5 w-32 border transition-all duration-200 cursor-pointer ${
                    autopilotEnabled
                      ? 'bg-[#D2F801] border-[#BFE200] justify-end shadow-xs'
                      : 'bg-slate-200 border-slate-300 justify-start'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#0D0E10] shadow-xs">
                    <Sparkles className="h-5 w-5" />
                  </div>
                </button>
                <span className="text-[11px] font-semibold text-slate-500">
                  {autopilotEnabled ? 'Auto-Dispatch Active · PDF + QR' : 'Manual Approval Mode'}
                </span>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-bold text-[#0D0E10]">Instant Receipts</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  Generate bilingual PDF &amp; WhatsApp receipts with Mandairy logo stamp as soon as cash or UPI vargani arrives.
                </p>
              </div>
            </div>

            {/* Card 2: Audit Traceability */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div className="h-36 flex flex-col justify-center gap-2 rounded-xl bg-[#F8FAFC] border border-slate-100 px-5">
                <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 shadow-2xs">
                  <p className="text-[10px] font-semibold text-slate-400">Verified Entry</p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0D0E10]">Ramesh Kulkarni</span>
                    <span className="text-[10px] text-slate-400">2m ago</span>
                  </div>
                  <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-1.5">
                    <span className="font-mono text-[11px] text-[#10B981]">#MND-2026-0184</span>
                    <span className="font-bold text-[#0D0E10] tabular-nums">₹5,001</span>
                  </div>
                </div>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-bold text-[#0D0E10]">Traceability</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  Stay in the know for every donor entry, collector EOD settlement, and void authorization in real time.
                </p>
              </div>
            </div>

            {/* Card 3: Pro Styled Excel & Smart Alerts */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div className="h-36 flex items-center justify-center rounded-xl bg-[#F8FAFC] border border-slate-100 px-4">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs w-full max-w-[240px]">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0D0E10] text-[#D2F801] shrink-0">
                    <FileSpreadsheet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0D0E10] truncate">Pro Audit Pack (.xls)</p>
                    <p className="text-[10px] text-[#10B981] font-semibold truncate">11 formatted sheets ready</p>
                  </div>
                </div>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-bold text-[#0D0E10]">Pro Excel &amp; Smart Alerts</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  Download dark-header formatted SpreadsheetML (.xls) reports, low-credit alerts, and daily Utsav balance snapshots.
                </p>
              </div>
            </div>
          </div>

          {/* Bento Row 2: 2 Equal Wide Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Wide Card 1: Committee Collaboration */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4 space-y-2">
                {[
                  { name: 'Suresh Patil', role: 'President · Owner', badge: 'Full Access' },
                  { name: 'Ramesh Kulkarni', role: 'Treasurer · Khajindar', badge: 'Approvals & Billing' },
                  { name: 'Rohit Koli', role: 'Field Collector', badge: 'Invite Code' },
                ].map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#0D0E10]">{member.name}</p>
                      <p className="text-[10px] text-slate-400">{member.role}</p>
                    </div>
                    <span className="rounded-lg bg-[#F8FAFC] px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">{member.badge}</span>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <h3 className="text-base font-bold text-[#0D0E10]">Committee Collaboration</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  Invite Presidents, Treasurers, Secretaries, and Field Collectors with expiring WhatsApp invite codes.
                </p>
              </div>
            </div>

            {/* Wide Card 2: Commitment-Free Credits */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
              <div className="h-44 flex items-center justify-center rounded-xl border border-slate-100 bg-[#F8FAFC]">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <p className="font-mono text-lg font-extrabold text-[#0D0E10] tabular-nums">30</p>
                    <p className="text-[10px] text-slate-500">Free Start</p>
                  </div>
                  <div className="rounded-2xl border border-[#BFE200] bg-[#D2F801] px-4 py-3">
                    <p className="font-mono text-lg font-extrabold text-[#0D0E10] tabular-nums">∞</p>
                    <p className="text-[10px] font-semibold text-[#0D0E10]">No Expiry</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <p className="font-mono text-lg font-extrabold text-[#10B981] tabular-nums">1:1</p>
                    <p className="text-[10px] text-slate-500">Atomic Credit</p>
                  </div>
                </div>
              </div>
              <div className="mt-5">
                <h3 className="text-base font-bold text-[#0D0E10]">Commitment-Free Credits</h3>
                <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                  No monthly lock-in subscriptions. Receipt credits belong permanently to your Mandal across every annual Utsav.
                </p>
              </div>
            </div>
          </div>

          {/* Full-Width Dual-Axis Collection vs Cumulative Spend Breakdown Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">
                  Vargani Inflow vs. Utsav Spend Breakdown
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeSeries.dateLabel} · Daily Collections &amp; Cumulative Expenditure
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                    Daily Vargani ({activeSeries.vargani})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
                    Cumulative Spend ({activeSeries.expenses})
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <span className="w-3 border-t-2 border-dashed border-slate-400" />
                    Baseline Target
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setLandingChartStyle('combo')}
                      className={`rounded-lg px-3 py-1 transition-colors cursor-pointer ${
                        landingChartStyle === 'combo'
                          ? 'bg-white text-[#0D0E10] border border-slate-200 shadow-2xs'
                          : 'text-slate-500 hover:text-[#0D0E10]'
                      }`}
                    >
                      Daily / Cumulative
                    </button>
                    <button
                      type="button"
                      onClick={() => setLandingChartStyle('category')}
                      className={`rounded-lg px-3 py-1 transition-colors cursor-pointer ${
                        landingChartStyle === 'category'
                          ? 'bg-white text-[#0D0E10] border border-slate-200 shadow-2xs'
                          : 'text-slate-500 hover:text-[#0D0E10]'
                      }`}
                    >
                      By Category
                    </button>
                  </div>

                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 text-xs">
                    {(['1W', '1M', '1Y', 'ALL'] as const).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setChartTimeframe(tf)}
                        className={`rounded-lg px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                          chartTimeframe === tf
                            ? 'bg-[#0D0E10] text-[#D2F801]'
                            : 'text-slate-500 hover:text-[#0D0E10]'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 h-72 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                {landingChartStyle === 'combo' ? (
                  <ComposedChart data={landingChartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="landingEmeraldBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#047857" />
                        <stop offset="100%" stopColor="#10B981" />
                      </linearGradient>
                      <linearGradient id="landingSaffronArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#EA580C" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#EA580C" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                    />
                    <YAxis
                      yAxisId="left"
                      axisLine={false}
                      tickLine={false}
                      width={52}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      tickFormatter={(v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`)}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      axisLine={false}
                      tickLine={false}
                      width={54}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      tickFormatter={(v) => (v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`)}
                    />
                    <RechartsTooltip
                      cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0]?.payload;
                        if (!pt) return null;
                        return (
                          <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg">
                            <span className="font-bold text-[#0D0E10]">{pt.label}:</span>{' '}
                            <span className="font-mono font-bold text-[#059669]">
                              +₹{Number(pt.vargani || 0).toLocaleString('en-IN')} collected
                            </span>{' '}
                            <span className="text-slate-400">•</span>{' '}
                            <span className="font-mono font-bold text-[#EA580C]">
                              ₹{Number(pt.cumulativeSpend || 0).toLocaleString('en-IN')} total spend
                            </span>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="vargani"
                      fill="url(#landingEmeraldBar)"
                      radius={[2, 2, 0, 0]}
                      barSize={30}
                    />
                    <Area
                      yAxisId="right"
                      type="monotone"
                      dataKey="cumulativeSpend"
                      stroke="#EA580C"
                      strokeWidth={2.5}
                      fill="url(#landingSaffronArea)"
                      activeDot={{ r: 5, fill: '#EA580C', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="baselineTarget"
                      stroke="#94A3B8"
                      strokeWidth={1.75}
                      dot={false}
                      strokeDasharray="4 4"
                    />
                  </ComposedChart>
                ) : (
                  <BarChart data={landingCategoryData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="landingCatBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#047857" />
                        <stop offset="100%" stopColor="#10B981" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={52}
                      tick={{ fill: '#94A3B8', fontSize: 11 }}
                      tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    />
                    <RechartsTooltip
                      cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '5px',
                        color: '#0D0E10',
                        fontSize: '12px',
                      }}
                      formatter={(val: any) => [`₹${Number(val || 0).toLocaleString('en-IN')}`, 'Collection']}
                    />
                    <Bar dataKey="amount" fill="url(#landingCatBar)" radius={[2, 2, 0, 0]} barSize={42} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0D0E10]">Continuous Dual-Axis Ledger Visibility</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Compare daily Cash &amp; UPI collections directly against cumulative festival expenditure and target baselines.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAuth('LOGIN')}
                className="text-xs font-bold text-[#0D0E10] hover:text-[#10B981] whitespace-nowrap cursor-pointer"
              >
                Inspect Live Ledger →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2B: INTERACTIVE BILINGUAL RECEIPT TEMPLATES & NAMED PNG/PDF EXPORT */}
      <section className="w-full bg-[#FAFAFC] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:44px_44px] py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Interactive Controls & Copy */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Bilingual English + मराठी Vouchers
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10] leading-tight"
                >
                  Receipts designed for trust, stamped with Mandairy &amp; exported by donor name.
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Switch seamlessly between Classic Basic, Saffron-Gold Celebration, and Pro Signature Navy-Gold editions—featuring the official Mandairy verification seal and supporter-named PNG or A5/A4 PDF files.
                </p>
              </div>

              {/* Interactive Template Picker */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Preview Receipt Design
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'classic', label: 'Classic', price: '₹0 Free' },
                      { id: 'celebration', label: 'Celebration', price: '₹99 Once' },
                      { id: 'signature', label: 'Pro Signature', price: '₹149 Once' },
                    ] as const
                  ).map((tpl) => {
                    const active = showcaseTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setShowcaseTemplate(tpl.id)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0D0E10] border-[#0D0E10] text-white'
                            : 'bg-white border-slate-200 text-[#0D0E10] hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-extrabold">{tpl.label}</p>
                        <p className={`text-[10px] mt-0.5 ${active ? 'text-[#D2F801]' : 'text-slate-500'}`}>
                          {tpl.price}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Donor Filename Preview */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Supporter Export Name
                  </span>
                  <div className="flex items-center gap-1.5">
                    {['Mahesh Thorat', 'Rajesh Deshmukh', 'Sneha Kulkarni'].map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setShowcaseDonor(name)}
                        className={`rounded-lg px-2.5 py-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
                          showcaseDonor === name
                            ? 'bg-[#D2F801] text-[#0D0E10]'
                            : 'bg-[#F8FAFC] border border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                        }`}
                      >
                        {name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs">
                  <span className="font-mono font-bold text-[#0D0E10] truncate">
                    {showcaseDonor.replace(/\s+/g, '_')}_MD-2026-0005.png / .pdf
                  </span>
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold text-[#10B981]">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <FileText className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer min-h-[40px]"
                >
                  Try Live Receipt Center
                </button>
                <button
                  type="button"
                  onClick={() => openPublicPage('pricing')}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer min-h-[40px]"
                >
                  Compare Templates
                </button>
              </div>
            </div>

            {/* Right Interactive Bilingual Receipt Surface with Mandairy App Logo */}
            <div className="lg:col-span-7">
              <div
                className={`overflow-hidden rounded-3xl p-6 sm:p-8 shadow-[0_18px_50px_-15px_rgba(13,14,16,0.14)] transition-all ${
                  showcaseTemplate === 'celebration'
                    ? 'border-2 border-[#D97706] bg-gradient-to-b from-[#FFF7ED] via-[#FFFDF7] to-white'
                    : showcaseTemplate === 'signature'
                    ? 'border-2 border-[#0F172A] bg-white'
                    : 'border border-slate-300 bg-white'
                }`}
              >
                <div
                  className={`border-b pb-4 ${
                    showcaseTemplate === 'celebration'
                      ? 'border-amber-200'
                      : showcaseTemplate === 'signature'
                      ? 'border-slate-800 bg-[#0F172A] -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 mb-5 px-6 pt-6 pb-5 text-white'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-left">
                      <MandairyLogo className="h-12 w-12 shrink-0 rounded-xl" />
                      <div>
                        <p
                          className={`text-[10px] font-bold uppercase tracking-widest ${
                            showcaseTemplate === 'celebration'
                              ? 'text-[#C2410C]'
                              : showcaseTemplate === 'signature'
                              ? 'text-[#FBBF24]'
                              : 'text-[#10B981]'
                          }`}
                        >
                          {showcaseTemplate === 'celebration'
                            ? 'Celebration Saffron-Gold Edition'
                            : showcaseTemplate === 'signature'
                            ? 'Pro Signature Navy-Gold Edition'
                            : 'Classic Basic Free Edition'}
                        </p>
                        <h3
                          className={`mt-0.5 font-heading text-lg sm:text-xl font-extrabold tracking-tight ${
                            showcaseTemplate === 'signature' ? 'text-white' : 'text-[#0D0E10]'
                          }`}
                        >
                          NAVDURGA GANESH MANDAL
                        </h3>
                      </div>
                    </div>
                    <span
                      className={`hidden sm:inline-block rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 border ${
                        showcaseTemplate === 'signature'
                          ? 'border-amber-400/50 text-[#FBBF24]'
                          : 'border-slate-200 bg-white text-[#0D0E10]'
                      }`}
                    >
                      Official Voucher
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-2 ${
                      showcaseTemplate === 'signature' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Reg. No: MAH/JAL/2026/542 · Ganeshotsav 2026 Official Receipt / देणगी पावती
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Receipt No / पावती क्र.:</span>
                    <span className="font-mono font-bold text-[#0D0E10]">MD-2026-0005</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Received from / श्री./सौ.:</span>
                    <span className="font-bold text-[#0D0E10] text-sm">{showcaseDonor}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-slate-500">Purpose / देणगीचे कारण:</span>
                    <span className="font-semibold text-slate-700">Ganeshotsav Vargani · UPI QR</span>
                  </div>
                </div>

                <div
                  className={`mt-4 rounded-2xl border p-4 flex items-center justify-between gap-4 ${
                    showcaseTemplate === 'celebration'
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-slate-200 bg-[#F8FAFC]'
                  }`}
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Amount Received
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                      अक्षरी: पाचशे एक रुपये फक्त · Five Hundred One Only
                    </p>
                  </div>
                  <p className="font-heading text-2xl font-extrabold text-[#0D0E10] tabular-nums shrink-0">
                    ₹501/-
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#10B981] font-semibold">
                    <MandairyLogo className="h-5 w-5 shrink-0" />
                    <span>Verified by Mandairy · VRF-MD26-0005</span>
                  </span>
                  <span className="font-semibold text-[#0D0E10]">
                    अध्यक्ष / खजिनदार (Signatory)
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: EDITORIAL TESTIMONIAL SPLIT */}
      <section className="w-full bg-white py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-5xl px-6 space-y-8">
          <p
            style={{ textWrap: 'balance' }}
            className="font-heading text-2xl sm:text-3xl font-medium tracking-tight text-[#0D0E10] leading-snug"
          >
            {activeTestimonial.quote}
          </p>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-2">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0D0E10] text-xs font-bold text-[#D2F801] shrink-0">
                {activeTestimonial.initials}
              </div>
              <div>
                <p className="text-sm font-bold text-[#0D0E10]">{activeTestimonial.name}</p>
                <p className="text-xs text-slate-500">{activeTestimonial.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Previous story"
                onClick={() =>
                  setTestimonialIdx((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length)
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next story"
                onClick={() => setTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => openAuth('LOGIN')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-100 cursor-pointer"
              >
                <span>Open Live Demo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: GETTING STARTED TAKES LESS THAN 2 MINUTES WITH ILLUSTRATED CARDS */}
      <section className="w-full bg-[#FAFAFC] bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:44px_44px] py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-4 space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#10B981]">
                Onboarding in Seconds
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10] leading-tight"
              >
                Getting started takes less than 2 minutes
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Set up your Mandal, automate collections, and issue Mandairy-verified digital receipts instantly. No credit card, setup fees, or paperwork required.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D0E10] px-5 py-2.5 text-xs font-bold text-[#D2F801] hover:bg-black cursor-pointer min-h-[40px]"
                >
                  <span>Start Free Now</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('JOIN_CODE')}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer min-h-[40px]"
                >
                  Join via Mandal Code
                </button>
              </div>
              <p className="text-[11px] font-medium text-slate-500 pt-1">
                <span className="text-[#10B981] font-bold">✓</span> 30 free verified receipts · Instant UPI integration
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-5">
              {/* Step 1 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between shadow-2xs">
                <div className="overflow-hidden rounded-xl border border-slate-100 bg-[#EEF2FF]">
                  <img
                    src={stepRegisterMandalImg}
                    alt="Register your Mandal workspace"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <div className="mt-4 space-y-1.5 flex-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    01 / STEP ONE
                  </p>
                  <p className="text-sm font-extrabold text-[#0D0E10] font-heading">Register your Mandal</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Enter your Mandal trust name, committee roles, and Utsav schedule in 30 seconds.
                  </p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>Quick profile setup</span>
                </div>
              </div>

              {/* Step 2 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between shadow-2xs">
                <div className="overflow-hidden rounded-xl border border-slate-100 bg-[#FEF3C7]">
                  <img
                    src={stepReceiptTemplateImg}
                    alt="Pick official receipt template"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <div className="mt-4 space-y-1.5 flex-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700">
                    02 / STEP TWO
                  </p>
                  <p className="text-sm font-extrabold text-[#0D0E10] font-heading">Pick receipt template</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Choose Classic, Celebration Saffron, or Pro Signature formats stamped with Mandairy logo.
                  </p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  <span>3 bilingual styles</span>
                </div>
              </div>

              {/* Step 3 */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col justify-between shadow-2xs">
                <div className="overflow-hidden rounded-xl border border-slate-100 bg-[#DCFCE7]">
                  <img
                    src={stepUpiQrImg}
                    alt="Issue UPI QR verified receipts"
                    className="w-full h-44 object-cover"
                  />
                </div>
                <div className="mt-4 space-y-1.5 flex-1">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#10B981]">
                    03 / STEP THREE
                  </p>
                  <p className="text-sm font-extrabold text-[#0D0E10] font-heading">Issue UPI QR receipts</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Collect zero-fee UPI or cash vargani and broadcast verified receipts directly on WhatsApp.
                  </p>
                </div>
                <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                  <span>Instant reconciliation</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: MANDAIRY MOBILE & COUNTER PWA SHOWCASE */}
      <LandingPWASection />

      {/* SECTION 6: 3-COLUMN PRICING & COMPLETE 5-TIER FEATURE DISTRIBUTION */}
      <section id="pricing" className="w-full bg-white bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:44px_44px] py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-6xl px-6 space-y-12">
          <div className="text-center space-y-2.5 max-w-xl mx-auto">
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]">
              Pricing
            </h2>
            <p className="text-sm text-slate-500">
              Start free with 30 receipts. Purchase credit packs or design upgrades only when your Mandal needs them.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Tier 1: Starter Free */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div>
                <h3 className="text-lg font-bold text-[#0D0E10] text-center">Starter Free</h3>
                <ul className="mt-6 space-y-3 text-xs text-slate-600 border-t border-slate-100 pt-5">
                  {[
                    '30 verified digital receipts included',
                    'Classic Edition receipt template (₹0 Free)',
                    'Dynamic Mandal UPI QR counter',
                    'Unlimited Utsavs & expense entries',
                    'Donor directory & CSV exports',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100 text-center">
                <p className="font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">Free</p>
                <p className="mt-1 text-[11px] text-slate-500">₹0 · No credit card required</p>
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="mt-5 w-full rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                >
                  Start Free
                </button>
              </div>
            </div>

            {/* Tier 2: Active Mandal Credit Packs (Highlighted Popular) */}
            <div className="relative rounded-2xl border-2 border-[#10B981] bg-white p-7 flex flex-col justify-between shadow-sm">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-md bg-[#10B981] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Popular
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0D0E10] text-center">Receipt Credit Packs</h3>
                <ul className="mt-6 space-y-3 text-xs text-slate-600 border-t border-slate-100 pt-5">
                  {[
                    'Starter Pack: ₹79 (100 receipts + Pledge Reminder Sweep + Styled Excel)',
                    'Growth Pack: ₹199 (300 receipts + Budget Guardrail + Daily Digest)',
                    'Pro Pack: ₹399 (1,000 receipts + Collector EOD Settlement + 11-Sheet CA Pack)',
                    'Credits belong permanently to your Mandal across Utsavs',
                    'Multi-collector WhatsApp invites & role permissions',
                    'Razorpay HMAC verified top-ups',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100 text-center">
                <p className="font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">₹79+</p>
                <p className="mt-1 text-[11px] text-slate-500">As low as ₹0.40 per receipt</p>
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="mt-5 w-full rounded-lg bg-[#D2F801] border border-[#BFE200] py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer"
                >
                  Get Started Now
                </button>
              </div>
            </div>

            {/* Tier 3: Templates & Trust */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0D0E10] text-center">Templates & Trust</h3>
                <ul className="mt-6 space-y-3 text-xs text-slate-600 border-t border-slate-100 pt-5">
                  {[
                    'Celebration Saffron-Gold: ₹99 one-time',
                    'Pro Signature Navy-Gold: ₹149 one-time',
                    'QR verification hash & signatory block',
                    'Bilingual English + Marathi vouchers',
                    'Custom 5,000+ Enterprise Mandal packs',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100 text-center">
                <p className="font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">₹99</p>
                <p className="mt-1 text-[11px] text-slate-500">One-time lifetime unlock per Mandal</p>
                <button
                  type="button"
                  onClick={() => openAuth('LOGIN')}
                  className="mt-5 w-full rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                >
                  Preview Templates
                </button>
              </div>
            </div>
          </div>

          {/* Plan Feature Distribution Matrix */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-[#FAFAFA] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                  Plan Feature Distribution
                </p>
                <h3 className="text-base font-extrabold text-[#0D0E10] font-heading">
                  Every Mandairy capability mapped across Free, Starter, Growth, Pro &amp; Enterprise
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openPublicPage('pricing')}
                className="text-xs font-bold text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
              >
                Full Pricing Breakdown →
              </button>
            </div>
            {/* Mobile Plan Matrix Switcher */}
            <div className="md:hidden p-4 space-y-3">
              <div className="grid grid-cols-5 gap-1.5">
                {PLAN_TIER_SPECS.map((tier) => {
                  const active = tier.id === mobileMatrixTier;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setMobileMatrixTier(tier.id as any)}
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
                  const val = row[mobileMatrixTier];
                  return (
                    <div key={row.feature} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#0D0E10] leading-snug">{row.feature}</span>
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
                    <th className="py-3 px-4 whitespace-nowrap">Feature / Quota</th>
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
                            ) : val === false ? (
                              <span className="text-slate-300">—</span>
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
        </div>
      </section>

      {/* SECTION 7: INTERACTIVE RECEIPT CAPACITY ESTIMATOR */}
      <section className="w-full bg-white py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-8">
          <div className="space-y-2">
            <h2
              style={{ textWrap: 'balance' }}
              className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10]"
            >
              Plan your Utsav in two minutes
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Select your expected vargani donor count to preview recommended credits.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1.5 w-full sm:w-auto max-w-md mx-auto">
            {([50, 250, 500, 1200] as const).map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setDonorEstimate(count)}
                className={`rounded-lg px-4 py-2.5 sm:py-2 text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                  donorEstimate === count
                    ? 'bg-[#0D0E10] text-white'
                    : 'text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                {count.toLocaleString('en-IN')} Donors
              </button>
            ))}
          </div>

          <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 sm:p-8 text-left">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Recommended Plan
                </p>
                <p className="text-lg font-extrabold text-[#0D0E10]">{estimateDetails.pack}</p>
              </div>
              <div className="text-right">
                <p className="font-heading text-3xl font-extrabold text-[#0D0E10] tabular-nums">
                  {estimateDetails.price}
                </p>
                <p className="text-[11px] text-[#10B981] font-semibold tabular-nums">
                  {estimateDetails.perReceipt} per verified receipt
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-slate-400">Included Credits</p>
                <p className="font-bold text-[#0D0E10] tabular-nums mt-0.5">{estimateDetails.credits}</p>
              </div>
              <div>
                <p className="text-slate-400">Rollover Across Years</p>
                <p className="font-bold text-[#10B981] mt-0.5">Never Expires</p>
              </div>
              <div>
                <p className="text-slate-400">Team Collectors</p>
                <p className="font-bold text-[#0D0E10] mt-0.5">Unlimited</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: FINAL CTA SPLIT BANNER */}
      <section className="w-full bg-white py-20 border-b border-slate-200/80">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-8">
            <div className="md:col-span-7 space-y-4">
              <h2
                style={{ textWrap: 'balance' }}
                className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D0E10] leading-tight"
              >
                Get started with Mandairy for free
              </h2>
              <p className="text-sm text-slate-500 max-w-md">
                Launch your Mandal ledger in under two minutes with 30 free digital receipts, UPI QR collection, and role-safe committee access.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => openAuth('REGISTER')}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer"
                >
                  Start Free
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('LOGIN')}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                >
                  Open Live Demo
                </button>
              </div>
            </div>

            {/* Isometric Cylinder Node Motif matching reference CTA graphic */}
            <div className="md:col-span-5 flex justify-center md:justify-end">
              <div className="relative h-52 w-64 flex items-center justify-center rounded-2xl border border-slate-200/70 bg-[#FAFAFA]">
                <svg viewBox="0 0 220 170" className="h-44 w-56" aria-hidden="true">
                  <defs>
                    <linearGradient id="cylGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#E2E8F0" />
                      <stop offset="100%" stopColor="#94A3B8" />
                    </linearGradient>
                  </defs>
                  {/* Layered architectural cylindrical pillars forming an arch / Mandap M-peak */}
                  {[
                    { cx: 110, cy: 36, active: true },
                    { cx: 74, cy: 62, active: false },
                    { cx: 146, cy: 62, active: false },
                    { cx: 48, cy: 96, active: false },
                    { cx: 110, cy: 84, active: false },
                    { cx: 172, cy: 96, active: false },
                    { cx: 48, cy: 132, active: false },
                    { cx: 172, cy: 132, active: false },
                  ].map((node, i) => (
                    <g key={i}>
                      <ellipse
                        cx={node.cx}
                        cy={node.cy + 12}
                        rx="16"
                        ry="7"
                        fill={node.active ? '#BFE200' : '#CBD5E1'}
                      />
                      <rect
                        x={node.cx - 16}
                        y={node.cy}
                        width="32"
                        height="12"
                        fill={node.active ? '#D2F801' : 'url(#cylGrad)'}
                      />
                      <ellipse
                        cx={node.cx}
                        cy={node.cy}
                        rx="16"
                        ry="7"
                        fill={node.active ? '#E8FF59' : '#F1F5F9'}
                        stroke={node.active ? '#BFE200' : '#CBD5E1'}
                        strokeWidth="1"
                      />
                    </g>
                  ))}
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: CLEAN FOOTER WITHOUT CAREERS */}
      <footer className="w-full bg-white py-14 mt-auto border-t border-slate-200/80">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200">
            <div className="col-span-2 md:col-span-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <MandairyLogo className="h-11 w-11 shrink-0" />
                <div>
                  <span className="block font-heading text-base font-extrabold bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent leading-none">
                    Mandairy
                  </span>
                  <span className="mt-1 block h-[2px] w-10 bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
                </div>
              </div>
              <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                At Post Bhilali, Tal. Parola, Dist. Jalgaon, Maharashtra
                <br />
                Your Mandal. Your Hisab. One Digital Platform.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-slate-500">
                <span>Cloud SQL</span>
                <span>·</span>
                <span>Razorpay Verified</span>
                <span>·</span>
                <a href="mailto:rohitkoli97p@gmail.com" className="text-[#0D0E10] hover:text-[#10B981]">
                  rohitkoli97p@gmail.com
                </a>
              </div>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Explore</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('home')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Home Hub
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('case-studies')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Case Studies
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Product</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('features')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('workflows')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Workflows
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('templates-gallery')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Templates
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('pricing')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Pricing
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Resources</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('docs')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Docs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('faq')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    FAQ
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('contact')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Contact Desk
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-1 md:col-span-2 space-y-2.5 text-xs">
              <p className="font-bold text-[#0D0E10]">Fine Print</p>
              <ul className="space-y-2 text-slate-500">
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('security')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Security
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('privacy')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openPublicPage('terms')}
                    className="hover:text-[#0D0E10] cursor-pointer text-left"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <a
                    href="#mobile-pwa"
                    className="hover:text-[#0D0E10] cursor-pointer text-left inline-block"
                  >
                    Mobile App (PWA)
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center gap-3">
              <span>© 2026 Mandairy · Jalgaon, Maharashtra</span>
              <span>·</span>
              <span>Your Mandal. Your Hisab.</span>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="mailto:rohitkoli97p@gmail.com"
                className="inline-flex items-center gap-1.5 hover:text-[#0D0E10]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>rohitkoli97p@gmail.com</span>
              </a>
              <button
                type="button"
                onClick={() => openAuth('LOGIN')}
                className="font-semibold text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
              >
                Committee Portal →
              </button>
            </div>
          </div>
        </div>
      </footer>
        </>
      )}
      </div>

      {/* AUTH PORTAL MODAL (Sign In | New Mandal | Join with Code | Firebase Google OAuth) */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl overflow-hidden max-h-[95vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <MandairyLogo className="h-11 w-11 shrink-0" />
                <div>
                  <h3 className="font-heading text-base font-extrabold text-[#0D0E10] leading-tight">
                    Mandairy Committee Portal
                  </h3>
                  <p className="text-[11px] text-slate-500">Multi-tenant Ganesh Mandal Access</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Auth Mode Switcher (2x2 on mobile, 4x1 on desktop) */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 rounded-lg border border-slate-200 bg-[#F8FAFC] p-1 text-[11px] font-semibold text-slate-600 gap-1.5 sm:gap-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('LOGIN');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-md py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'LOGIN' ? 'bg-white text-[#0D0E10] shadow-2xs border border-slate-200 font-bold' : 'hover:text-[#0D0E10]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('REGISTER');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-md py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'REGISTER' ? 'bg-white text-[#0D0E10] shadow-2xs border border-slate-200 font-bold' : 'hover:text-[#0D0E10]'
                }`}
              >
                New Mandal
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('JOIN_CODE');
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-md py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'JOIN_CODE' ? 'bg-white text-[#0D0E10] shadow-2xs border border-slate-200 font-bold' : 'hover:text-[#0D0E10]'
                }`}
              >
                Join Code
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('RESET');
                  setResetIdentifier((prev) => prev || loginEmail);
                  setResetLinkSent(false);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-md py-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  authMode === 'RESET' ? 'bg-[#0D0E10] text-[#D2F801] font-bold' : 'hover:text-[#0D0E10]'
                }`}
              >
                Reset Link
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                {successMsg}
              </div>
            )}

            {/* Google Sign-In via Firebase Auth */}
            {authMode !== 'RESET' && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                <div className="relative my-3.5 flex items-center justify-center">
                  <div className="border-t border-slate-200 w-full" />
                  <span className="bg-white px-2.5 text-[10px] font-semibold uppercase text-slate-400">
                    or with credentials
                  </span>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto pr-1 mt-2">
              {authMode === 'LOGIN' && (
                <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Email or Mobile Number</label>
                    <input
                      type="text"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="president@navdurga.org or 9822012345"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-bold text-slate-700">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetIdentifier(loginEmail.trim());
                          setResetLinkSent(false);
                          setError(null);
                          setSuccessMsg(null);
                          setAuthMode('RESET');
                        }}
                        className="text-[11px] font-bold text-[#10B981] hover:text-[#0D0E10] hover:underline cursor-pointer"
                      >
                        Send Reset Link?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? 'Signing In...' : 'Sign In to Mandal'}
                  </button>

                  {/* 1-Click Demo Accounts */}
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2">
                      Quick 1-Click Demo Accounts
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickDemoLogin('president@navdurga.org')}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2 text-center hover:bg-slate-100 cursor-pointer"
                      >
                        <span className="block text-[10px] font-bold text-[#0D0E10]">अध्यक्ष</span>
                        <span className="block text-[10px] text-slate-500 truncate">Suresh Patil</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickDemoLogin('treasurer@navdurga.org')}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2 text-center hover:bg-slate-100 cursor-pointer"
                      >
                        <span className="block text-[10px] font-bold text-[#10B981]">खजिनदार</span>
                        <span className="block text-[10px] text-slate-500 truncate">Ramesh</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickDemoLogin('rohit.collector@navdurga.org')}
                        className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-2 text-center hover:bg-slate-100 cursor-pointer"
                      >
                        <span className="block text-[10px] font-bold text-slate-700">कार्यकर्ता</span>
                        <span className="block text-[10px] text-slate-500 truncate">Rohit Koli</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {authMode === 'RESET' && (
                <div className="space-y-4 text-xs pt-1">
                  <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                    <p className="font-bold text-[#0D0E10]">Password Recovery &amp; Reset Link</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Trigger a reset verification link for your registered email or mobile, then update your password securely.
                    </p>
                  </div>

                  <form onSubmit={handleSendResetLink} className="space-y-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Registered Email or Mobile</label>
                      <input
                        type="text"
                        required
                        value={resetIdentifier}
                        onChange={(e) => setResetIdentifier(e.target.value)}
                        placeholder="president@navdurga.org or 9822012345"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full rounded-lg bg-[#D2F801] border border-[#BFE200] py-2.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {isLoading ? 'Sending Reset Link...' : 'Send Reset Link'}
                    </button>
                  </form>

                  {resetLinkSent && (
                    <form onSubmit={handleCompleteResetPassword} className="space-y-3 border-t border-slate-200 pt-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">New Password</label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Confirm New Password</label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={resetConfirmPassword}
                          onChange={(e) => setResetConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        Confirm &amp; Update Password
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('LOGIN');
                      setError(null);
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 text-[11px] font-bold text-slate-600 hover:text-[#0D0E10] cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              )}

              {authMode === 'REGISTER' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mandal Name / मंडळाचे नाव <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={mandalName}
                      onChange={(e) => setMandalName(e.target.value)}
                      placeholder="e.g. Balgopal Ganesh Mandal"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">City / शहर</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Pune / Mumbai / Nashik"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Founder Name *</label>
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder="Anand Shinde"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mobile *</label>
                      <input
                        type="tel"
                        required
                        value={adminPhone}
                        onChange={(e) => setAdminPhone(e.target.value)}
                        placeholder="98XXXXXXXX"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Email *</label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@mandal.org"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
                    Includes <strong>30 Free Verified Receipts</strong>, Classic Template, and WhatsApp sharing.
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-lg bg-[#D2F801] border border-[#BFE200] py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? 'Creating Mandal...' : 'Register Mandal & Claim 30 Receipts'}
                  </button>
                </form>
              )}

              {authMode === 'JOIN_CODE' && (
                <form onSubmit={handleJoinWithCode} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Mandal Invitation Code (निमंत्रण कोड) <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={inviteCode}
                          onChange={(e) => {
                            setInviteCode(e.target.value.toUpperCase());
                            setValidatedInviteInfo(null);
                          }}
                          placeholder="JOIN-XXXX1234"
                          className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs font-mono font-bold text-[#0D0E10] uppercase tracking-wider focus:border-[#0D0E10] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleCheckInviteCode}
                        disabled={isLoading}
                        className="rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                      >
                        Check
                      </button>
                    </div>
                    {validatedInviteInfo && (
                      <p className="mt-1.5 text-[11px] font-semibold text-[#10B981]">
                        Joining {validatedInviteInfo.mandalName} as {validatedInviteInfo.role}
                        {validatedInviteInfo.designation ? ` · ${validatedInviteInfo.designation}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {joinHasAccount ? 'Sign in with existing account' : 'Create your member credentials'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setJoinHasAccount((prev) => !prev)}
                      className="text-[11px] font-bold text-[#0D0E10] hover:underline cursor-pointer"
                    >
                      {joinHasAccount ? 'New user? Create account' : 'Already registered? Sign in'}
                    </button>
                  </div>

                  {!joinHasAccount && (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required={!joinHasAccount}
                          value={joinName}
                          onChange={(e) => setJoinName(e.target.value)}
                          placeholder="Rohit Koli"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Mobile *</label>
                        <input
                          type="tel"
                          required={!joinHasAccount}
                          value={joinPhone}
                          onChange={(e) => setJoinPhone(e.target.value)}
                          placeholder="98XXXXXXXX"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">
                        {joinHasAccount ? 'Email / Mobile *' : 'Email *'}
                      </label>
                      <input
                        type={joinHasAccount ? 'text' : 'email'}
                        required
                        value={joinEmail}
                        onChange={(e) => setJoinEmail(e.target.value)}
                        placeholder="member@mandal.org"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Password *</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={joinPassword}
                        onChange={(e) => setJoinPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-lg bg-[#0D0E10] py-2.5 text-xs font-bold text-white hover:bg-black transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? 'Joining Mandal...' : 'Validate Code & Join Mandal'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <MandairyLogoLoader
          overlay
          size="md"
          label="Authenticating Mandairy Portal..."
          sublabel="Verifying your credentials and Mandal workspace"
        />
      )}
    </div>
  );
};
