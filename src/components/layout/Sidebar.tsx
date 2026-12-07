import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Receipt,
  CalendarDays,
  Users,
  UserCheck,
  BarChart3,
  FolderLock,
  History,
  Settings,
  ShieldAlert,
  LogOut,
  Plus,
  Layers,
  CreditCard,
  Sparkles,
  BookOpen,
  QrCode,
  UserCircle2,
  PanelLeftClose,
  FileDown,
  Zap,
  Search,
  ChevronDown,
  ChevronRight,
  Wallet,
  Building2,
  FileCheck2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserRole } from '../../types.ts';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';

export type NavTab =
  | 'dashboard'
  | 'entries'
  | 'receipt-downloads'
  | 'qr'
  | 'templates'
  | 'billing'
  | 'utsavs'
  | 'donors'
  | 'members'
  | 'automations'
  | 'reports'
  | 'documents'
  | 'audit'
  | 'admin'
  | 'profile'
  | 'settings'
  | 'help';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isOpen: boolean;
  isDesktopOpen: boolean;
  onClose: () => void;
  onToggleDesktop?: () => void;
  onOpenAiDrawer: () => void;
  onOpenIncomeModal?: () => void;
}

interface SidebarNavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

interface SidebarHeadGroup {
  key: 'finance' | 'operations' | 'governance';
  sectionLabel: string;
  headLabel: string;
  headIcon: React.ComponentType<{ className?: string }>;
  items: SidebarNavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  isDesktopOpen,
  onClose,
  onToggleDesktop,
  onOpenAiDrawer,
  onOpenIncomeModal,
}) => {
  const { user, mandal, hasRole, logout } = useAuth();
  const [menuSearch, setMenuSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    finance: true,
    operations: true,
    governance: true,
  });

  const canIssueReceipt = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.COLLECTOR
  );

  const dashboardRoles = [
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.SECRETARY,
    UserRole.COLLECTOR,
    UserRole.EVENT_MANAGER,
    UserRole.MEMBER,
    UserRole.VIEWER,
  ];

  const headGroups: SidebarHeadGroup[] = [
    {
      key: 'finance',
      sectionLabel: 'Finance',
      headLabel: 'Finance & Receipts',
      headIcon: Wallet,
      items: [
        {
          id: 'entries',
          label: 'Entries & Receipts',
          icon: Receipt,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.COLLECTOR,
            UserRole.MEMBER,
          ],
        },
        {
          id: 'receipt-downloads',
          label: 'Receipt Downloads',
          icon: FileDown,
          roles: dashboardRoles,
        },
        {
          id: 'qr',
          label: 'UPI QR Standee',
          icon: QrCode,
          roles: dashboardRoles,
        },
        {
          id: 'templates',
          label: 'Receipt Templates',
          icon: Layers,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
          ],
        },
        {
          id: 'billing',
          label: 'Credits & Billing',
          icon: CreditCard,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
          ],
        },
      ],
    },
    {
      key: 'operations',
      sectionLabel: 'Operations',
      headLabel: 'Mandal Operations',
      headIcon: Building2,
      items: [
        {
          id: 'utsavs',
          label: 'Festivals / Utsavs',
          icon: CalendarDays,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.SECRETARY,
            UserRole.COLLECTOR,
            UserRole.EVENT_MANAGER,
            UserRole.MEMBER,
          ],
        },
        {
          id: 'donors',
          label: 'Donors Directory',
          icon: Users,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.COLLECTOR,
            UserRole.MEMBER,
          ],
        },
        {
          id: 'members',
          label: 'Committee & Invites',
          icon: UserCheck,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.SECRETARY,
          ],
        },
        {
          id: 'automations',
          label: 'Automations',
          icon: Zap,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.SECRETARY,
            UserRole.COLLECTOR,
          ],
        },
      ],
    },
    {
      key: 'governance',
      sectionLabel: 'Governance',
      headLabel: 'Reports & Governance',
      headIcon: FileCheck2,
      items: [
        {
          id: 'reports',
          label: 'Hisab & Reports',
          icon: BarChart3,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
            UserRole.SECRETARY,
          ],
        },
        {
          id: 'documents',
          label: 'Document Vault',
          icon: FolderLock,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
          ],
        },
        {
          id: 'audit',
          label: 'Audit Trail',
          icon: History,
          roles: [
            UserRole.SUPER_ADMIN,
            UserRole.OWNER,
            UserRole.ADMIN,
            UserRole.MANDAL_ADMIN,
            UserRole.TREASURER,
          ],
        },
        {
          id: 'admin',
          label: 'Platform Admin',
          icon: ShieldAlert,
          roles: [UserRole.SUPER_ADMIN],
        },
      ],
    },
  ];

  // Auto-expand the parent Head Node whenever activeTab belongs inside it
  useEffect(() => {
    const parent = headGroups.find((g) => g.items.some((item) => item.id === activeTab));
    if (parent && !expandedGroups[parent.key]) {
      setExpandedGroups((prev) => ({ ...prev, [parent.key]: true }));
    }
  }, [activeTab]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const remainingCredits = mandal?.billing?.receiptCredits ?? 30;
  const activePlanName = (mandal?.billing?.currentPlanId || 'FREE').toUpperCase();
  const canAccessSettings = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER
  );

  const q = menuSearch.trim().toLowerCase();
  const showDashboard = !q || 'dashboard'.includes(q);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-[#0D0E10]/45 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[252px] shrink-0 flex-col justify-between border-r border-slate-200 bg-white text-slate-700 transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          isDesktopOpen ? 'lg:static lg:h-screen lg:translate-x-0 lg:flex' : 'lg:hidden'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
          {/* Brand Header + Hide Toggle */}
          <div className="flex h-15 items-center justify-between px-4 border-b border-slate-200 bg-white shrink-0">
            <button
              type="button"
              onClick={() => {
                onSelectTab('dashboard');
                onClose();
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 group"
            >
              <MandairyLogo className="h-10 w-10 shrink-0" />
              <div className="min-w-0">
                <span className="block font-heading text-[16px] font-extrabold tracking-tight bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent leading-none">
                  Mandairy
                </span>
                <span className="mt-1 block h-[2px] w-10 bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B]" />
                <span className="block text-[10px] font-mono font-semibold text-slate-400 mt-0.5 truncate max-w-[116px]">
                  {mandal?.mandalCode || 'Workspace'}
                </span>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {onToggleDesktop && (
                <button
                  type="button"
                  onClick={onToggleDesktop}
                  title="Hide sidebar"
                  aria-label="Hide sidebar"
                  className="hidden lg:inline-flex items-center justify-center h-7.5 w-7.5 rounded-[2px] border border-slate-200 bg-[#FAFAFA] text-slate-500 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer transition-colors"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="rounded-[2px] p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] lg:hidden cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Live Menu Search */}
          <div className="px-3.5 pt-3 pb-1 shrink-0">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu..."
                aria-label="Search sidebar navigation"
                className="w-full rounded-[2px] border border-slate-200 bg-[#F8FAFC] pl-8 pr-7 py-1.5 text-xs text-[#0D0E10] placeholder:text-slate-400 focus:border-[#0D0E10] focus:bg-white focus:outline-none"
              />
              {menuSearch && (
                <button
                  type="button"
                  onClick={() => setMenuSearch('')}
                  aria-label="Clear menu search"
                  className="absolute right-2 top-2 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Primary Action CTA */}
          <div className="px-3.5 pt-2 pb-1.5 shrink-0">
            {canIssueReceipt && onOpenIncomeModal ? (
              <button
                type="button"
                onClick={() => {
                  onOpenIncomeModal();
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#D2F801] border border-[#BFE200] px-3.5 py-2 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Issue New Receipt</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSelectTab('utsavs');
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#0D0E10] px-3.5 py-2 text-xs font-bold text-white hover:bg-black transition-colors whitespace-nowrap cursor-pointer"
              >
                <CalendarDays className="h-4 w-4 shrink-0" />
                <span>View Utsavs</span>
              </button>
            )}
          </div>

          {/* Hierarchical Tree Navigation (Head Nodes + Connected Sub-Nodes) */}
          <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2">
            {/* Root Overview Node */}
            {showDashboard && (
              <button
                type="button"
                id="nav-item-dashboard"
                onClick={() => {
                  onSelectTab('dashboard');
                  onClose();
                }}
                className={`group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-[#0D0E10] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0D0E10]'
                }`}
              >
                <LayoutDashboard
                  className={`h-4 w-4 shrink-0 ${
                    activeTab === 'dashboard' ? 'text-[#D2F801]' : 'text-slate-500 group-hover:text-[#0D0E10]'
                  }`}
                />
                <span>Dashboard</span>
              </button>
            )}

            {/* Collapsible Head Nodes with Connected Sub-Nodes Tree */}
            {headGroups.map((group) => {
              const roleItems = group.items.filter((item) => hasRole(...item.roles));
              const matchingItems = q
                ? roleItems.filter(
                    (item) =>
                      item.label.toLowerCase().includes(q) ||
                      group.headLabel.toLowerCase().includes(q)
                  )
                : roleItems;

              if (matchingItems.length === 0) return null;

              const HeadIcon = group.headIcon;
              const hasActiveChild = matchingItems.some((item) => item.id === activeTab);
              const isExpanded = q ? true : Boolean(expandedGroups[group.key]);

              return (
                <div key={group.key} className="space-y-1 pt-1">
                  <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {group.sectionLabel}
                  </p>

                  {/* Head Node Container */}
                  <div
                    className={`rounded-xl border transition-colors ${
                      isExpanded
                        ? 'border-slate-200/80 bg-[#F8FAFC]/80 pb-2'
                        : hasActiveChild
                        ? 'border-slate-300 bg-slate-50'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      id={`nav-head-${group.key}`}
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={isExpanded}
                      className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs font-bold text-[#0D0E10] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                            hasActiveChild
                              ? 'border-[#0D0E10] bg-[#0D0E10] text-[#D2F801]'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <HeadIcon className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{group.headLabel}</span>
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {/* Connected Sub-Nodes Branch */}
                    {isExpanded && (
                      <div className="ml-5 mr-2 mt-0.5 border-l border-slate-300 pl-2.5 space-y-0.5">
                        {matchingItems.map((item) => {
                          const SubIcon = item.icon;
                          const isActive = activeTab === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              id={`nav-item-${item.id}`}
                              onClick={() => {
                                onSelectTab(item.id);
                                onClose();
                              }}
                              className={`group relative flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                                isActive
                                  ? 'bg-[#0D0E10] text-white font-semibold shadow-2xs'
                                  : 'text-slate-600 font-medium hover:bg-white hover:text-[#0D0E10]'
                              }`}
                            >
                              {/* Horizontal branch tick */}
                              <span
                                aria-hidden="true"
                                className="absolute -left-2.5 top-1/2 h-px w-2 bg-slate-300"
                              />
                              <SubIcon
                                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                                  isActive ? 'text-[#D2F801]' : 'text-slate-400 group-hover:text-[#0D0E10]'
                                }`}
                              />
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utilities & Plan Status */}
        <div className="border-t border-slate-200 p-3 space-y-0.5 bg-[#FAFAFA] shrink-0">
          <div className="mb-1.5">
            <PWAInstallButton variant="sidebar" onActionComplete={onClose} />
          </div>

          {/* Plan & Credits Strip */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('billing');
              onClose();
            }}
            className="mb-1 flex w-full items-center justify-between rounded-[2px] border border-slate-200 bg-white px-3 py-1.5 text-[11px] hover:border-slate-300 transition-colors cursor-pointer"
          >
            <span className="font-semibold text-slate-600 truncate">
              {activePlanName} Plan
              {(activePlanName === 'FREE' || remainingCredits <= 10) && (
                <span className="ml-1.5 font-bold text-[#059669]">· Upgrade</span>
              )}
            </span>
            <span
              className={`font-mono font-bold tabular-nums shrink-0 ${
                remainingCredits <= 10 ? 'text-amber-600' : 'text-[#10B981]'
              }`}
            >
              {remainingCredits} left
            </span>
          </button>

          <button
            type="button"
            id="nav-item-profile"
            onClick={() => {
              onSelectTab('profile');
              onClose();
            }}
            className={`flex w-full items-center gap-2.5 rounded-[2px] px-3 py-[6px] text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#0D0E10] text-white font-semibold'
                : 'text-slate-600 hover:bg-white hover:text-[#0D0E10]'
            }`}
          >
            <UserCircle2
              className={`h-4 w-4 shrink-0 ${
                activeTab === 'profile' ? 'text-[#D2F801]' : 'text-slate-400'
              }`}
            />
            <span>My Profile</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenAiDrawer();
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-[2px] px-3 py-[6px] text-xs font-medium text-slate-600 hover:bg-white hover:text-[#0D0E10] transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-[#10B981] shrink-0" />
            <span className="truncate">Mandairy AI Assistant</span>
          </button>

          <button
            type="button"
            id="nav-item-help"
            onClick={() => {
              onSelectTab('help');
              onClose();
            }}
            className={`flex w-full items-center gap-2.5 rounded-[2px] px-3 py-[6px] text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'help'
                ? 'bg-[#0D0E10] text-white font-semibold'
                : 'text-slate-600 hover:bg-white hover:text-[#0D0E10]'
            }`}
          >
            <BookOpen
              className={`h-4 w-4 shrink-0 ${
                activeTab === 'help' ? 'text-[#D2F801]' : 'text-slate-400'
              }`}
            />
            <span className="truncate">Docs, FAQ &amp; Legal</span>
          </button>

          {canAccessSettings && (
            <button
              type="button"
              id="nav-item-settings"
              onClick={() => {
                onSelectTab('settings');
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 rounded-[2px] px-3 py-[6px] text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#0D0E10] text-white font-semibold'
                  : 'text-slate-600 hover:bg-white hover:text-[#0D0E10]'
              }`}
            >
              <Settings
                className={`h-4 w-4 shrink-0 ${
                  activeTab === 'settings' ? 'text-[#D2F801]' : 'text-slate-400'
                }`}
              />
              <span>Mandal Settings</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-[2px] px-3 py-[6px] text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Logout</span>
          </button>

          {/* User Identity Row */}
          <div className="pt-1 border-t border-slate-200/80 flex items-center justify-between px-2 py-1 text-[11px]">
            <span className="font-semibold text-[#0D0E10] truncate max-w-[125px]">
              {user?.fullName || 'Member'}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase text-slate-500">
              {user?.role.replace('_', ' ')}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
