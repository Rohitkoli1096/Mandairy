import React, { useState } from 'react';
import {
  UserCircle2,
  ShieldCheck,
  KeyRound,
  Building2,
  Mail,
  Phone,
  CheckCircle2,
  AlertCircle,
  Lock,
  Settings,
  Save,
  Send,
  Copy,
  Check,
  Eye,
  EyeOff,
  QrCode,
  FileDown,
  BadgeCheck,
  Stamp,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../lib/api.ts';
import { UserRole } from '../../types.ts';
import { NavTab } from '../layout/Sidebar.tsx';

interface ProfileHubProps {
  onNavigateToTab: (tab: NavTab) => void;
}

type ProfileTab = 'identity' | 'security' | 'workspace';

const CAPABILITY_ROWS: {
  key: string;
  label: string;
  desc: string;
  roles: UserRole[];
}[] = [
  {
    key: 'issue_receipt',
    label: 'Issue Vargani & Official Receipts',
    desc: 'Record cash or UPI donations and deduct atomic receipt credits.',
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANDAL_ADMIN,
      UserRole.TREASURER,
      UserRole.COLLECTOR,
    ],
  },
  {
    key: 'manage_expenses',
    label: 'Record & Void Expenses',
    desc: 'Log Mandap, Aarti, Sound, and Mahaprasad vendor disbursements.',
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANDAL_ADMIN,
      UserRole.TREASURER,
    ],
  },
  {
    key: 'invites',
    label: 'Generate Committee Invite Codes',
    desc: 'Create WhatsApp-shareable role links for collectors & secretaries.',
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANDAL_ADMIN,
      UserRole.SECRETARY,
    ],
  },
  {
    key: 'billing',
    label: 'Purchase Credits & Unlock Templates',
    desc: 'Top up receipt packs and switch Celebration / Pro Signature layouts.',
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANDAL_ADMIN,
      UserRole.TREASURER,
    ],
  },
  {
    key: 'audit_settings',
    label: 'Mandal Profile & Audit Governance',
    desc: 'Update official Trust Reg. No., UPI ID, receipt headers, and review void trails.',
    roles: [
      UserRole.SUPER_ADMIN,
      UserRole.OWNER,
      UserRole.ADMIN,
      UserRole.MANDAL_ADMIN,
    ],
  },
];

export const ProfileHub: React.FC<ProfileHubProps> = ({ onNavigateToTab }) => {
  const { user, mandal, refreshUserData, hasRole } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('identity');

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [email, setEmail] = useState(user?.email || '');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const initials = (fullName || user.fullName || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const roleLabel = user.role.replace(/_/g, ' ');

  const passwordStrength = (() => {
    if (!newPassword) return { score: 0, label: 'Not entered', color: 'bg-slate-200' };
    let score = 1;
    if (newPassword.length >= 8) score += 1;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/[0-9!@#$%^&*]/.test(newPassword)) score += 1;
    if (score <= 1) return { score: 1, label: 'Weak · Use 8+ chars', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, label: 'Fair · Add numbers', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
    return { score: 4, label: 'Excellent', color: 'bg-[#10B981]' };
  })();

  const handleCopyMandalCode = () => {
    if (!mandal?.mandalCode) return;
    navigator.clipboard.writeText(mandal.mandalCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setFeedback({ type: 'error', text: 'Full name cannot be empty.' });
      return;
    }
    setIsSavingProfile(true);
    setFeedback(null);
    try {
      await api.updateProfile({
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
      });
      await refreshUserData();
      setFeedback({ type: 'success', text: 'Officer profile saved and synced to Mandal ledger.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not update profile details.' });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setFeedback({ type: 'error', text: 'New password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    setIsSavingPassword(true);
    setFeedback(null);
    try {
      await api.updateProfile({ newPassword });
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: 'Account password updated securely.' });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update password.' });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleSendResetEmail = async () => {
    setIsSendingReset(true);
    setFeedback(null);
    try {
      const res = await api.forgotPassword(user.email);
      setFeedback({
        type: 'success',
        text: res.message || `Password recovery instructions dispatched to ${user.email}.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not trigger reset notification.' });
    } finally {
      setIsSendingReset(false);
    }
  };

  const canAccessSettings = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER
  );

  return (
    <div className="space-y-6">
      {/* Bright Architectural Identity Header */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#10B981] via-[#D2F801] to-[#0D0E10]" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#0D0E10] text-xl font-black font-heading text-[#D2F801] border border-slate-200">
                {initials}
              </div>
            )}

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span className="text-[#0D0E10]">{roleLabel}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#10B981]">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {user.googleId ? 'Google OAuth Verified' : 'Encrypted Session'}
                </span>
                {mandal?.mandalCode && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleCopyMandalCode}
                      className="inline-flex items-center gap-1 font-mono text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
                      title="Copy Mandal Code"
                    >
                      <span>{mandal.mandalCode}</span>
                      {copiedCode ? (
                        <Check className="h-3 w-3 text-[#10B981]" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400" />
                      )}
                    </button>
                  </>
                )}
              </div>

              <h1 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight text-[#0D0E10] truncate">
                {user.fullName}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  {user.email}
                </span>
                {user.mobile && (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {user.mobile}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSendingReset}
              onClick={() => {
                setActiveTab('security');
                void handleSendResetEmail();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Send className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{isSendingReset ? 'Sending Reset...' : 'Send Reset Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('receipt-downloads')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <FileDown className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Receipt Center</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateToTab('qr')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <QrCode className="h-3.5 w-3.5 text-[#0D0E10]" />
              <span>UPI QR Studio</span>
            </button>
            {canAccessSettings && (
              <button
                type="button"
                onClick={() => onNavigateToTab('settings')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D2F801] border border-[#BFE200] px-3.5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Mandal Settings</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="border-t border-slate-200 bg-[#F8FAFC] px-5 sm:px-7 py-2.5 flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'identity', label: 'Officer Profile & Signatory Preview', Icon: UserCircle2 },
              { id: 'security', label: 'Password & Auth Controls', Icon: Lock },
              { id: 'workspace', label: 'Mandal Workspace & Permissions', Icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const TabIcon = tab.Icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0D0E10] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-[#0D0E10]'
                }`}
              >
                <TabIcon className={`h-3.5 w-3.5 ${active ? 'text-[#D2F801]' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: IDENTITY + LIVE RECEIPT SIGNATORY PREVIEW */}
      {activeTab === 'identity' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F8FAFC] border border-slate-200 text-[#0D0E10]">
                  <UserCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0D0E10]">Officer Identity Details</h2>
                  <p className="text-[11px] text-slate-500">
                    Synced across receipts issued by you and committee audit records
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Full Name / पूर्ण नाव
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-mono font-medium text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Verified Account Checklist */}
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Workspace Scope</p>
                <p className="mt-1 font-bold text-[#0D0E10] truncate">{mandal?.mandalCode || 'Isolated Tenant'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sign-In Method</p>
                <p className="mt-1 font-bold text-[#10B981]">
                  {user.googleId ? 'Google OAuth + Key' : 'Email & Password'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Assigned Role</p>
                <p className="mt-1 font-bold text-[#0D0E10]">{roleLabel}</p>
              </div>
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-white hover:bg-black disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Save className="h-3.5 w-3.5 text-[#D2F801]" />
                <span>{isSavingProfile ? 'Saving Changes...' : 'Save Officer Profile'}</span>
              </button>
            </div>
          </form>

          {/* Right Live Printed Receipt Signatory Preview */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D0E10] text-[#D2F801]">
                <Stamp className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0D0E10]">Live Receipt Signatory Preview</h2>
                <p className="text-[11px] text-slate-500">
                  How your stamp appears on printed PNG &amp; PDF vouchers
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 text-[11px]">
                <span className="font-bold text-[#0D0E10] truncate">{mandal?.name || 'Mandal Trust'}</span>
                <span className="font-mono text-slate-400">VOUCHER FOOTER</span>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 items-end text-xs">
                <div className="space-y-1">
                  <div className="border-b border-slate-300 pb-1 font-semibold text-slate-500 text-[11px]">
                    Mahesh Thorat
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Donor / वर्गणीदार
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <div className="border-b border-slate-400 pb-1 font-mono font-extrabold text-[#0D0E10] truncate">
                    {fullName.trim() || user.fullName}
                  </div>
                  <p className="text-[10px] font-bold text-[#0D0E10]">
                    {mandal?.authorizedSignatory || 'अध्यक्ष / खजिनदार'}
                  </p>
                  <p className="text-[10px] text-slate-500">({roleLabel})</p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 flex items-center justify-between text-[10px] text-slate-500">
                <span>Audit Collector: {fullName.trim() || user.fullName}</span>
                <span className="font-mono text-[#10B981]">HMAC Verified</span>
              </div>
            </div>

            {canAccessSettings && (
              <button
                type="button"
                onClick={() => onNavigateToTab('settings')}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
              >
                Customize Mandal Authorized Signatory in Settings →
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PASSWORD & ACCOUNT SECURITY */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleChangePassword}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F8FAFC] border border-slate-200 text-[#0D0E10]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0D0E10]">Password &amp; Credential Management</h2>
                  <p className="text-[11px] text-slate-500">
                    Update your login password or trigger a verified recovery email
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSendingReset}
                onClick={handleSendResetEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5 text-[#10B981]" />
                <span>{isSendingReset ? 'Sending...' : 'Email Reset Link'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-3.5 pr-9 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pl-3.5 pr-9 py-2.5 text-xs text-[#0D0E10] focus:border-[#0D0E10] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Strength Indicator */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">Password Strength</span>
                <span className="font-bold text-[#0D0E10]">{passwordStrength.label}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 h-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`rounded-none ${
                      passwordStrength.score >= step ? passwordStrength.color : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-3">
              <span className="text-[11px] text-slate-500">
                Credentials hashed with bcrypt before Cloud SQL persistence.
              </span>
              <button
                type="submit"
                disabled={isSavingPassword || !newPassword}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-4 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{isSavingPassword ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#0D0E10] border-b border-slate-100 pb-3">
              Session &amp; Storage Safeguards
            </h2>
            <div className="space-y-3 text-xs">
              {[
                {
                  title: 'Multi-Tenant Query Isolation',
                  detail: `All API calls bind strictly to mandal_id for ${mandal?.name || 'your Mandal'}.`,
                },
                {
                  title: 'Signed Authentication Session',
                  detail: user.googleId
                    ? 'Google OAuth verified identity linked to encrypted session token.'
                    : 'Signed HTTP-only token + salted bcrypt credential verification.',
                },
                {
                  title: 'Cloud SQL PostgreSQL (asia-southeast1)',
                  detail: 'Atomic transaction locking protects receipt numbers and credit counts.',
                },
              ].map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                  <div className="flex items-center gap-2 font-bold text-[#0D0E10]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
                    <span>{item.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WORKSPACE & RBAC MATRIX */}
      {activeTab === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D0E10] text-[#D2F801]">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0D0E10]">Active Mandal Workspace</h2>
                <p className="text-[11px] text-slate-500">Isolated multi-tenant organization</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-500">Organization</span>
                <span className="font-bold text-[#0D0E10] text-right">{mandal?.name}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-slate-100">
                <span className="text-slate-500">Mandal Code</span>
                <button
                  type="button"
                  onClick={handleCopyMandalCode}
                  className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0D0E10] hover:text-[#10B981] cursor-pointer"
                >
                  <span>{mandal?.mandalCode}</span>
                  {copiedCode ? <Check className="h-3 w-3 text-[#10B981]" /> : <Copy className="h-3 w-3 text-slate-400" />}
                </button>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-slate-100">
                <span className="text-slate-500">Registration No.</span>
                <span className="font-mono font-semibold text-slate-700">
                  {mandal?.registrationNumber || 'Not Added'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-slate-100">
                <span className="text-slate-500">City &amp; State</span>
                <span className="font-medium text-slate-800">
                  {mandal?.city}, {mandal?.state}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-slate-100">
                <span className="text-slate-500">Receipt Credits Left</span>
                <span className="font-mono font-bold text-[#10B981] tabular-nums">
                  {mandal?.billing?.receiptCredits ?? 30}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-slate-100">
                <span className="text-slate-500">Active Template</span>
                <span className="font-bold capitalize text-[#0D0E10]">
                  {mandal?.billing?.activeTemplate || 'classic'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0D0E10]">Role Permissions Matrix</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Capabilities assigned to <strong className="text-[#0D0E10]">{roleLabel}</strong>
                </p>
              </div>
              <span className="font-mono text-[11px] font-bold text-slate-400">
                {CAPABILITY_ROWS.filter((c) => hasRole(...c.roles)).length}/{CAPABILITY_ROWS.length} Granted
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CAPABILITY_ROWS.map((cap) => {
                const granted = hasRole(...cap.roles);
                return (
                  <div
                    key={cap.key}
                    className={`rounded-xl border p-3.5 text-xs ${
                      granted
                        ? 'border-emerald-200/80 bg-emerald-50/40'
                        : 'border-slate-200 bg-[#F8FAFC] opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0D0E10]">{cap.label}</span>
                      <span
                        className={`text-[10px] font-bold uppercase shrink-0 ${
                          granted ? 'text-[#10B981]' : 'text-slate-400'
                        }`}
                      >
                        {granted ? 'Granted' : 'Restricted'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{cap.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
