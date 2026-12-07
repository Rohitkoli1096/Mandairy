import React, { useState, useEffect } from 'react';
import {
  Menu,
  PanelLeftOpen,
  PanelLeftClose,
  Bell,
  Search,
  QrCode,
  LogOut,
  ChevronDown,
  Calendar,
  RefreshCw,
  BookOpen,
  Scale,
  UserCircle2,
  Sparkles,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { IUtsav, IAlertItem } from '../../types.ts';
import { api } from '../../lib/api.ts';
import { NavTab } from './Sidebar.tsx';
import { PublicPageId } from '../pages/PublicInfoPages.tsx';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { MandairyLogo } from '../common/MandairyLogoLoader.tsx';

interface NavbarProps {
  activeTab?: NavTab;
  onSelectTab?: (tab: NavTab) => void;
  onToggleSidebar: () => void;
  isDesktopSidebarOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
  onOpenIncomeModal: () => void;
  onOpenExpenseModal: () => void;
  onOpenAiDrawer: () => void;
  onOpenUpiModal: () => void;
  activeUtsav: IUtsav | null;
  onSelectUtsav: (utsav: IUtsav | null) => void;
  utsavs: IUtsav[];
  onReload?: () => void;
  isReloading?: boolean;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onOpenHelpPage?: (page: PublicPageId) => void;
}

const TAB_LABELS: Record<NavTab, string> = {
  dashboard: 'Dashboard Overview',
  entries: 'Entries & Receipts',
  'receipt-downloads': 'Receipts Download Center',
  qr: 'UPI QR Standee',
  templates: 'Receipt Templates',
  billing: 'Credits & Billing',
  utsavs: 'Festivals / Utsavs',
  donors: 'Donors Directory',
  members: 'Committee & Invites',
  automations: 'Mandal Automations',
  reports: 'Hisab & Reports',
  documents: 'Document Vault',
  audit: 'Audit Trail',
  admin: 'Platform Admin',
  profile: 'My Profile & Security',
  settings: 'Mandal Settings',
  help: 'Docs, FAQ & Legal',
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab = 'dashboard',
  onSelectTab,
  onToggleSidebar,
  isDesktopSidebarOpen = true,
  onToggleDesktopSidebar,
  onOpenUpiModal,
  onOpenAiDrawer,
  activeUtsav,
  onSelectUtsav,
  utsavs,
  onReload,
  isReloading = false,
  searchQuery,
  onSearchChange,
  onOpenHelpPage,
}) => {
  const { user, mandal, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [alerts, setAlerts] = useState<IAlertItem[]>([]);
  const [localSearchInput, setLocalSearchInput] = useState('');
  const currentSearch = searchQuery !== undefined ? searchQuery : localSearchInput;

  useEffect(() => {
    if (user) {
      api.getAlerts().then((res) => setAlerts(res.alerts || [])).catch(() => {});
    }
  }, [user]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSelectTab) {
      onSelectTab('entries');
    }
    setMobileSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="flex h-15 sm:h-16 w-full items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-6">
        {/* Left: Mobile Sidebar Toggle + Title / Desktop Breadcrumb & Search */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-1 max-w-xl min-w-0">
          {/* Mobile Sidebar Drawer Trigger (44px touch friendly) */}
          <button
            type="button"
            id="btn-sidebar-toggle"
            onClick={onToggleSidebar}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer shrink-0"
            title="Open Sidebar"
            aria-label="Open Navigation Menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Compact Mobile View Title */}
          <div className="flex flex-col min-w-0 lg:hidden">
            <span className="font-heading text-sm font-extrabold text-[#0D0E10] truncate leading-tight">
              {activeTab === 'dashboard' ? mandal?.name || 'Mandairy' : TAB_LABELS[activeTab]}
            </span>
            <span className="text-[10px] font-mono text-slate-400 truncate">
              {activeUtsav ? activeUtsav.name : 'All Festivals'} · {mandal?.mandalCode || 'MND'}
            </span>
          </div>

          {/* Brand wordmark when Desktop Sidebar is collapsed */}
          {!isDesktopSidebarOpen && (
            <button
              type="button"
              onClick={() => onSelectTab?.('dashboard')}
              className="hidden lg:inline-flex items-center gap-2 pr-1 cursor-pointer shrink-0"
            >
              <MandairyLogo className="h-8 w-8 shrink-0" />
              <span className="font-heading text-sm font-extrabold tracking-tight bg-gradient-to-r from-[#1E3A8A] via-[#0F766E] to-[#B45309] bg-clip-text text-transparent whitespace-nowrap">
                Mandairy
              </span>
            </button>
          )}

          {/* Desktop Sidebar Collapse / Expand Trigger */}
          {onToggleDesktopSidebar && (
            <button
              type="button"
              id="btn-desktop-sidebar-toggle"
              onClick={onToggleDesktopSidebar}
              className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAFAFA] px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              title={isDesktopSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
              aria-label={isDesktopSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}
            >
              {isDesktopSidebarOpen ? (
                <PanelLeftClose className="h-4 w-4 text-slate-500" />
              ) : (
                <>
                  <PanelLeftOpen className="h-4 w-4 text-[#10B981]" />
                  <span>Show Sidebar</span>
                </>
              )}
            </button>
          )}

          <div className="hidden lg:flex flex-col min-w-0 pr-2">
            <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
              <button
                type="button"
                onClick={() => onSelectTab?.('dashboard')}
                className="text-slate-500 hover:text-[#0D0E10] font-medium cursor-pointer"
              >
                Dashboard
              </button>
              {activeTab !== 'dashboard' && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                  <span className="font-bold text-[#0D0E10] truncate">{TAB_LABELS[activeTab]}</span>
                </>
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-mono truncate tabular-nums">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} · {mandal?.mandalCode || 'MND'}
            </p>
          </div>

          {/* Desktop / Tablet Search Pill */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={currentSearch}
              onChange={(e) => {
                const val = e.target.value;
                if (onSearchChange) {
                  onSearchChange(val);
                } else {
                  setLocalSearchInput(val);
                }
              }}
              placeholder="Search receipts, donors, expenses..."
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 py-1.5 text-xs text-[#0D0E10] placeholder:text-slate-400 focus:border-[#0D0E10] focus:bg-white focus:outline-none transition-colors"
            />
            {currentSearch && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  if (onSearchChange) {
                    onSearchChange('');
                  } else {
                    setLocalSearchInput('');
                  }
                }}
                className="absolute right-3 top-2 text-slate-400 hover:text-[#0D0E10] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Right: Mobile Search toggle, Mandairy AI, Festival selector, Reload trigger, UPI QR, Alerts, Profile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Expand Button */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className={`md:hidden flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer ${
              mobileSearchOpen || currentSearch
                ? 'border-[#0D0E10] bg-[#0D0E10] text-[#D2F801]'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
            aria-label="Toggle Search"
            title="Search receipts & donors"
          >
            {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenAiDrawer}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-[#FAFAFA] px-3 text-xs font-bold text-[#0D0E10] hover:border-[#10B981] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
            title="Open Mandairy AI Assistant"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
            <span>Mandairy AI</span>
          </button>

          <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0D0E10]">
            <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
            <select
              id="select-active-utsav"
              value={activeUtsav?.id || 'ALL'}
              onChange={(e) => {
                const found = utsavs.find((u) => u.id === e.target.value);
                onSelectUtsav(found || null);
              }}
              className="bg-transparent pr-1 text-xs font-semibold text-[#0D0E10] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Festivals</option>
              {utsavs.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          {onReload && (
            <button
              type="button"
              onClick={onReload}
              disabled={isReloading}
              title="Reload Mandal Ledger"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#10B981] ${isReloading ? 'animate-spin' : ''}`} />
              <span className="hidden lg:inline">Sync</span>
            </button>
          )}

          <PWAInstallButton variant="navbar" />

          <button
            type="button"
            id="btn-nav-upi-qr"
            onClick={onOpenUpiModal}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            title="Mandal UPI QR Counter"
          >
            <QrCode className="h-4 w-4 text-[#0D0E10]" />
            <span className="hidden xl:inline">UPI QR</span>
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              id="btn-nav-alerts"
              onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
              className="relative flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {alerts.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#0D0E10] text-[10px] font-bold text-[#D2F801] tabular-nums ring-2 ring-white">
                  {alerts.length}
                </span>
              )}
            </button>

            {showAlertsDropdown && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-[#0D0E10]">
                    Notifications ({alerts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAlertsDropdown(false)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0D0E10] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                  {alerts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">
                      All Mandal accounts are balanced.
                    </p>
                  ) : (
                    alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`rounded-xl p-2.5 text-xs ${
                          alert.type === 'WARNING' || alert.type === 'CREDITS'
                            ? 'bg-amber-50 border border-amber-200 text-amber-950'
                            : 'bg-[#F8FAFC] border border-slate-200 text-slate-800'
                        }`}
                      >
                        <p className="font-semibold">{alert.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">{alert.description}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Avatar & Profile Menu */}
          <div className="relative">
            <button
              type="button"
              id="btn-user-profile-menu"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2 rounded-lg border border-transparent p-0.5 sm:p-1 hover:border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 sm:h-8 sm:w-8 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <div className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#0D0E10] text-xs font-bold text-[#D2F801]">
                  {user?.fullName?.charAt(0) || 'U'}
                </div>
              )}
              <div className="hidden text-left xl:block">
                <p className="text-xs font-semibold text-[#0D0E10] leading-none truncate max-w-[130px]">
                  {user?.fullName}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500 truncate max-w-[130px]">
                  {mandal?.name || 'Mandal'}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden xl:block mr-1" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50">
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="text-xs font-bold text-[#0D0E10]">{user?.fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                  <p className="mt-1 text-[10px] font-bold text-[#10B981]">
                    {user?.role.replace('_', ' ')} · {mandal?.name}
                  </p>
                </div>
                <div className="py-1 space-y-0.5">
                  {onSelectTab && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          onSelectTab('profile');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#0D0E10] hover:bg-slate-50 cursor-pointer"
                      >
                        <UserCircle2 className="h-4 w-4 text-[#10B981]" />
                        <span>My Profile &amp; Security</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          onSelectTab('qr');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D0E10] cursor-pointer"
                      >
                        <QrCode className="h-4 w-4 text-slate-400" />
                        <span>UPI QR Counter Standee</span>
                      </button>
                    </>
                  )}

                  {onOpenHelpPage && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          onOpenHelpPage('home');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D0E10] cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4 text-[#10B981]" />
                        <span>Home &amp; Pages</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          onOpenHelpPage('pricing');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D0E10] cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4 text-slate-400" />
                        <span>Features, Docs &amp; Pricing</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          onOpenHelpPage('privacy');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D0E10] cursor-pointer"
                      >
                        <Scale className="h-4 w-4 text-slate-400" />
                        <span>Privacy &amp; Terms</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Mobile Search & Festival Filter Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-slate-100 bg-[#F8FAFC] px-3.5 py-2.5 space-y-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={currentSearch}
              onChange={(e) => {
                const val = e.target.value;
                if (onSearchChange) {
                  onSearchChange(val);
                } else {
                  setLocalSearchInput(val);
                }
              }}
              placeholder="Search receipt no, donor name, mobile..."
              className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white pl-10 pr-10 py-2 text-sm text-[#0D0E10] placeholder:text-slate-400 focus:border-[#0D0E10] focus:outline-none"
            />
            {currentSearch && (
              <button
                type="button"
                onClick={() => {
                  if (onSearchChange) {
                    onSearchChange('');
                  } else {
                    setLocalSearchInput('');
                  }
                }}
                className="absolute right-3 top-2.5 rounded-full p-1 text-slate-400 hover:text-[#0D0E10]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#0D0E10]">
              <Calendar className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
              <select
                value={activeUtsav?.id || 'ALL'}
                onChange={(e) => {
                  const found = utsavs.find((u) => u.id === e.target.value);
                  onSelectUtsav(found || null);
                }}
                className="w-full bg-transparent text-xs font-semibold text-[#0D0E10] focus:outline-none"
              >
                <option value="ALL">All Festivals</option>
                {utsavs.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            {onReload && (
              <button
                type="button"
                onClick={onReload}
                disabled={isReloading}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0D0E10]"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#10B981] ${isReloading ? 'animate-spin' : ''}`} />
                <span>Sync</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                onOpenAiDrawer();
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#0D0E10] px-3 text-xs font-bold text-[#D2F801]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
