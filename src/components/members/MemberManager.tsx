import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  Phone,
  Mail,
  X,
  Share2,
  Copy,
  KeyRound,
  Trash2,
  Check,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { IMember, UserRole, IMemberInvite } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { MandairyLogoLoader } from '../common/MandairyLogoLoader.tsx';
import { NavTab } from '../layout/Sidebar.tsx';
import { getPlanEntitlements } from '../../utils/planFeatures.ts';

interface MemberManagerProps {
  onNavigateToTab?: (tab: NavTab) => void;
}

export const MemberManager: React.FC<MemberManagerProps> = ({ onNavigateToTab }) => {
  const { hasRole, mandal } = useAuth();
  const [members, setMembers] = useState<IMember[]>([]);
  const [invites, setInvites] = useState<IMemberInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'members' | 'invites'>('members');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('Executive Committee Member');
  const [role, setRole] = useState<UserRole>(UserRole.MEMBER);
  const [password, setPassword] = useState('Pass@123');
  const [isSaving, setIsSaving] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteRole, setInviteRole] = useState<UserRole>(UserRole.COLLECTOR);
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteDays, setInviteDays] = useState(7);
  const [inviteMaxUses, setInviteMaxUses] = useState(1);
  const [isCreatingInvite, setIsCreatingInvite] = useState(false);
  const [newlyCreatedInvite, setNewlyCreatedInvite] = useState<IMemberInvite | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [membersRes, invitesRes] = await Promise.allSettled([
        api.getMembers(),
        api.getInvites(),
      ]);

      if (membersRes.status === 'fulfilled') {
        setMembers(membersRes.value.members || []);
      }
      if (invitesRes.status === 'fulfilled') {
        setInvites(invitesRes.value.invites || []);
      }
    } catch (err) {
      console.error('Failed to fetch members or invites:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    setIsSaving(true);
    setFeedback(null);
    try {
      await api.createMember({
        name: name.trim(),
        email: email.trim() || `${phone.trim()}@mandairy.local`,
        mobile: phone.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
        role,
        password,
      });

      setShowAddModal(false);
      setName('');
      setEmail('');
      setPhone('');
      setFeedback({ type: 'success', text: 'Committee member added successfully.' });
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to add member' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingInvite(true);
    setFeedback(null);
    try {
      const res = await api.createInvite({
        role: inviteRole,
        phone: invitePhone.trim() || undefined,
        expiresInDays: Number(inviteDays),
        maxUses: Number(inviteMaxUses),
      });

      setNewlyCreatedInvite(res.invite);
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to generate invitation code' });
    } finally {
      setIsCreatingInvite(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    setFeedback(null);
    try {
      await api.revokeInvite(inviteId);
      setConfirmRevokeId(null);
      setFeedback({ type: 'success', text: 'Invitation code revoked.' });
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to revoke invite' });
    }
  };

  const handleRoleChange = async (memberId: string, newRole: UserRole) => {
    setFeedback(null);
    try {
      await api.updateMember(memberId, { role: newRole });
      setFeedback({ type: 'success', text: 'Member role updated.' });
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update member role' });
    }
  };

  const handleToggleStatus = async (member: IMember) => {
    setFeedback(null);
    const currentlyActive = member.status ? member.status === 'ACTIVE' : Boolean((member as any).isActive);
    try {
      await api.updateMember(member.id, { isActive: !currentlyActive });
      await fetchData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update status' });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const ROLE_COLORS: Record<string, string> = {
    OWNER: 'bg-[#0D0E10] text-[#D2F801]',
    ADMIN: 'bg-slate-100 text-[#0D0E10]',
    MANDAL_ADMIN: 'bg-slate-100 text-[#0D0E10]',
    TREASURER: 'bg-emerald-50 text-emerald-700',
    SECRETARY: 'bg-sky-50 text-sky-700',
    COLLECTOR: 'bg-indigo-50 text-indigo-700',
    EVENT_MANAGER: 'bg-orange-50 text-orange-700',
    MEMBER: 'bg-slate-100 text-slate-600',
    VIEWER: 'bg-slate-50 text-slate-500',
    SUPER_ADMIN: 'bg-red-50 text-red-700',
  };

  const canManageMembers = hasRole(
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.SUPER_ADMIN
  );

  const entitlements = getPlanEntitlements(mandal);
  const activeSeatCount = members.filter((m) => m.status !== 'INACTIVE').length;
  const seatLimitReached =
    entitlements.maxMembers !== null && activeSeatCount >= entitlements.maxMembers;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-[#0D0E10] font-heading tracking-tight">
            Executive Committee &amp; Invites
          </h2>
          <p className="text-xs text-slate-500">
            Multi-tier role delegation, digital invitation codes, and access permissions for {mandal?.name}.
          </p>
        </div>

        {canManageMembers && (
          <div className="flex flex-wrap items-center gap-2">
            {seatLimitReached && onNavigateToTab ? (
              <button
                type="button"
                onClick={() => onNavigateToTab('billing')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0D0E10] px-4 py-2 text-xs font-bold text-[#D2F801] hover:bg-black transition-colors cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Seat Limit ({activeSeatCount}/{entitlements.maxMembers}) · Upgrade Plan</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setNewlyCreatedInvite(null);
                    setShowInviteModal(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-[#10B981]" />
                  <span>Invite via Code / WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Add Direct Member</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Plan Seat Allocation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#0D0E10]">
            {entitlements.planId} PLAN
          </span>
          <span className="text-slate-600">
            Active Committee Seats:{' '}
            <strong className="font-mono text-[#0D0E10] tabular-nums">
              {activeSeatCount} / {entitlements.maxMembers ?? 'Unlimited'}
            </strong>
          </span>
        </div>
        {entitlements.maxMembers !== null && onNavigateToTab && (
          <button
            type="button"
            onClick={() => onNavigateToTab('billing')}
            className="inline-flex items-center gap-1 font-bold text-[#10B981] hover:underline cursor-pointer"
          >
            <span>Expand Seat Capacity</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl px-4 py-3 text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('members')}
          className={`pb-3 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'members'
              ? 'border-b-2 border-[#0D0E10] text-[#0D0E10]'
              : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          Active Committee Members ({members.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('invites')}
          className={`pb-3 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'invites'
              ? 'border-b-2 border-[#0D0E10] text-[#0D0E10]'
              : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          Invitation Codes ({invites.length})
        </button>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10">
          <MandairyLogoLoader size="sm" label="Loading committee directory..." />
        </div>
      ) : (
        <>
          {/* MEMBERS TAB */}
          {activeTab === 'members' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 max-h-[60vh] overflow-y-auto pr-1">
              {members.map((member) => {
                const isActive = member.status ? member.status === 'ACTIVE' : Boolean((member as any).isActive);
                const mobileDisplay = member.mobile || (member as any).phone || 'N/A';
                return (
                  <div
                    key={member.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0D0E10] font-bold text-[#D2F801] text-sm shrink-0">
                            {member.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#0D0E10] leading-tight truncate">{member.name}</h3>
                            <p className="text-xs text-slate-500 font-medium truncate">{member.designation || 'Member'}</p>
                          </div>
                        </div>

                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                            ROLE_COLORS[member.role] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {member.role.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-mono">{mobileDisplay}</span>
                        </div>
                        {member.email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            <span className="truncate">{member.email}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {canManageMembers && (
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.id, e.target.value as UserRole)}
                          className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold text-[#0D0E10] focus:outline-none cursor-pointer"
                        >
                          <option value={UserRole.ADMIN}>Admin (प्रशासक)</option>
                          <option value={UserRole.TREASURER}>Treasurer (खजिनदार)</option>
                          <option value={UserRole.SECRETARY}>Secretary (सचिव)</option>
                          <option value={UserRole.COLLECTOR}>Donation Collector (पावती कारक)</option>
                          <option value={UserRole.EVENT_MANAGER}>Event Manager (उत्सव प्रमुख)</option>
                          <option value={UserRole.MEMBER}>Member (सभासद)</option>
                          <option value={UserRole.VIEWER}>Viewer (दर्शक)</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(member)}
                          className={`rounded-md px-2 py-1 text-[10px] font-bold cursor-pointer ${
                            isActive
                              ? 'text-[#10B981] hover:bg-emerald-50'
                              : 'text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* INVITES TAB */}
          {activeTab === 'invites' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#0D0E10]">Generated Invitation Codes</h3>
                  <p className="text-xs text-slate-500">
                    Share these secure codes with committee members to onboard into {mandal?.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewlyCreatedInvite(null);
                    setShowInviteModal(true);
                  }}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-3.5 py-1.5 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] cursor-pointer"
                >
                  + Generate New Code
                </button>
              </div>

              {invites.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No active invitation codes. Click above to generate an invitation code.
                </div>
              ) : (
                <>
                  {/* Mobile Invite Cards */}
                  <div className="md:hidden mt-4 space-y-3 max-h-[54vh] overflow-y-auto">
                    {invites.map((invite) => {
                      const isRevoked = invite.isRevoked;
                      const isExpired = new Date(invite.expiresAt) < new Date();
                      const isMaxed = invite.usedCount >= invite.maxUses;
                      const isActiveInvite = !isRevoked && !isExpired && !isMaxed;
                      const statusLabel = isRevoked
                        ? 'REVOKED'
                        : isExpired
                        ? 'EXPIRED'
                        : isMaxed
                        ? 'USED UP'
                        : 'ACTIVE';
                      const whatsappMessage = encodeURIComponent(
                        `🙏 जय गणेश! You have been invited to join *${mandal?.name}* on Mandairy as *${invite.role}*.\n\n🔑 Your Invitation Code: *${invite.code}*\n\n👉 Join now: ${window.location.origin}`
                      );

                      return (
                        <div
                          key={invite.id}
                          className="rounded-2xl border border-slate-200 bg-[#FAFAFA] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-mono text-sm font-extrabold text-[#0D0E10]">{invite.code}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-lg px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                    ROLE_COLORS[invite.role] || 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {invite.role}
                                </span>
                                <span
                                  className={`rounded-lg px-2.5 py-0.5 text-[10px] font-bold ${
                                    isActiveInvite
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </div>
                            </div>
                            <div className="text-right font-mono text-[11px] text-slate-500 tabular-nums">
                              <p className="font-bold text-[#0D0E10]">
                                {invite.usedCount}/{invite.maxUses} used
                              </p>
                              <p>Exp {new Date(invite.expiresAt).toLocaleDateString('en-IN')}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 border-t border-slate-200/80 pt-2.5">
                            <button
                              type="button"
                              onClick={() => copyToClipboard(invite.code)}
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0D0E10] cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </button>
                            <a
                              href={`https://wa.me/?text=${whatsappMessage}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                              <span>WhatsApp</span>
                            </a>
                            {isActiveInvite && (
                              <button
                                type="button"
                                onClick={() =>
                                  confirmRevokeId === invite.id
                                    ? handleRevokeInvite(invite.id)
                                    : setConfirmRevokeId(invite.id)
                                }
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 cursor-pointer"
                              >
                                {confirmRevokeId === invite.id ? 'Confirm' : <Trash2 className="h-3.5 w-3.5" />}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block mt-4 max-h-[52vh] min-h-[220px] overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FAFC] shadow-[0_1px_0_0_#E2E8F0] font-semibold text-slate-500 text-[11px] uppercase">
                        <tr>
                          <th className="py-2.5 px-3 whitespace-nowrap">Invite Code</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">Assigned Role</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">Usage</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">Expires On</th>
                          <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                          <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {invites.map((invite) => {
                          const isRevoked = invite.isRevoked;
                          const isExpired = new Date(invite.expiresAt) < new Date();
                          const isMaxed = invite.usedCount >= invite.maxUses;
                          const isActiveInvite = !isRevoked && !isExpired && !isMaxed;
                          const statusLabel = isRevoked
                            ? 'REVOKED'
                            : isExpired
                            ? 'EXPIRED'
                            : isMaxed
                            ? 'USED UP'
                            : 'ACTIVE';
                          const whatsappMessage = encodeURIComponent(
                            `🙏 जय गणेश! You have been invited to join *${mandal?.name}* on Mandairy as *${invite.role}*.\n\n🔑 Your Invitation Code: *${invite.code}*\n\n👉 Join now: ${window.location.origin}`
                          );

                          return (
                            <tr key={invite.id} className="hover:bg-slate-50/70">
                              <td className="py-2.5 px-3 font-mono font-bold text-[#0D0E10] text-sm whitespace-nowrap">
                                {invite.code}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    ROLE_COLORS[invite.role] || 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {invite.role}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                                {invite.usedCount} / {invite.maxUses}
                              </td>
                              <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px] tabular-nums whitespace-nowrap">
                                {new Date(invite.expiresAt).toLocaleDateString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                    isActiveInvite
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard(invite.code)}
                                    title="Copy Code"
                                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                                  >
                                    <Copy className="h-3.5 w-3.5" />
                                  </button>

                                  <a
                                    href={`https://wa.me/?text=${whatsappMessage}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Share on WhatsApp"
                                    className="rounded-lg p-1 text-[#10B981] hover:bg-emerald-50"
                                  >
                                    <Share2 className="h-3.5 w-3.5" />
                                  </a>

                                  {isActiveInvite &&
                                    (confirmRevokeId === invite.id ? (
                                      <span className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleRevokeInvite(invite.id)}
                                          className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-red-700 cursor-pointer"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmRevokeId(null)}
                                          className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setConfirmRevokeId(invite.id)}
                                        title="Revoke Invite"
                                        className="rounded-lg p-1 text-red-500 hover:bg-red-50 cursor-pointer"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    ))}
                                </div>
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
          )}
        </>
      )}

      {/* GENERATE INVITE MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0D0E10]">Create Member Invitation</h3>
                <p className="text-xs text-slate-500">Generate secure joining code for {mandal?.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setNewlyCreatedInvite(null);
                }}
                className="text-slate-400 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {newlyCreatedInvite ? (
              <div className="mt-4 space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#10B981]">
                  <Check className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-[#0D0E10]">Invitation Code Ready</h4>
                  <p className="text-xs text-slate-500">
                    Share this code to onboard with role{' '}
                    <span className="font-bold text-[#0D0E10]">{newlyCreatedInvite.role}</span>.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Unique Code</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold text-[#0D0E10]">
                    {newlyCreatedInvite.code}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                    Valid until {new Date(newlyCreatedInvite.expiresAt).toLocaleDateString('en-IN')}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(newlyCreatedInvite.code)}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2.5 text-xs font-bold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `🙏 जय गणेश! You have been invited to join *${mandal?.name}* on Mandairy as *${newlyCreatedInvite.role}*.\n\n🔑 Invitation Code: *${newlyCreatedInvite.code}*\n\n👉 Join: ${window.location.origin}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#10B981] py-2.5 text-xs font-bold text-white hover:bg-emerald-600"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowInviteModal(false);
                    setNewlyCreatedInvite(null);
                  }}
                  className="w-full text-xs font-bold text-slate-500 hover:text-[#0D0E10] pt-2 cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateInvite} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assign Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  >
                    <option value={UserRole.ADMIN}>Administrator (पूर्ण नियंत्रण)</option>
                    <option value={UserRole.TREASURER}>Treasurer (खजिनदार)</option>
                    <option value={UserRole.SECRETARY}>Secretary (सचिव)</option>
                    <option value={UserRole.COLLECTOR}>Donation Collector (पावती कारक)</option>
                    <option value={UserRole.EVENT_MANAGER}>Event Manager (उत्सव प्रमुख)</option>
                    <option value={UserRole.MEMBER}>Member (सभासद)</option>
                    <option value={UserRole.VIEWER}>Viewer (फक्त पाहू शकतात)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Validity (Days)</label>
                    <select
                      value={inviteDays}
                      onChange={(e) => setInviteDays(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                    >
                      <option value={1}>1 Day (24 hrs)</option>
                      <option value={3}>3 Days</option>
                      <option value={7}>7 Days (Recommended)</option>
                      <option value={30}>30 Days</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Max Uses</label>
                    <select
                      value={inviteMaxUses}
                      onChange={(e) => setInviteMaxUses(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                    >
                      <option value={1}>1 Person (Single Use)</option>
                      <option value={5}>5 Persons</option>
                      <option value={20}>20 Persons (Batch)</option>
                      <option value={100}>100 Persons (Public Group)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Phone or Email (Optional)</label>
                  <input
                    type="text"
                    value={invitePhone}
                    onChange={(e) => setInvitePhone(e.target.value)}
                    placeholder="e.g. 98200XXXXX or member@gmail.com"
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingInvite}
                    className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                  >
                    {isCreatingInvite ? 'Generating...' : 'Generate Code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* DIRECT ADD MEMBER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0E10]/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-[#0D0E10]">Add Committee Member</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddMember} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name / नाव <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Patil"
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone / Mobile <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="patil@mandal.org"
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Designation (पद)</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Secretary / सचिव"
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">System Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10]"
                  >
                    <option value={UserRole.ADMIN}>Admin (प्रशासक)</option>
                    <option value={UserRole.COLLECTOR}>Collector (पावती कारक)</option>
                    <option value={UserRole.TREASURER}>Treasurer (खजिनदार)</option>
                    <option value={UserRole.SECRETARY}>Secretary (सचिव)</option>
                    <option value={UserRole.EVENT_MANAGER}>Event Manager (उत्सव प्रमुख)</option>
                    <option value={UserRole.MEMBER}>Member (सभासद)</option>
                    <option value={UserRole.VIEWER}>Viewer (दर्शक)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Default Login Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-[#0D0E10] font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-[#D2F801] border border-[#BFE200] px-5 py-2 text-xs font-bold text-[#0D0E10] hover:bg-[#C3E800] disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
