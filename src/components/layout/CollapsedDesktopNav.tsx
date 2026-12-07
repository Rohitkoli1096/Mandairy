import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Receipt,
  CalendarDays,
  Users,
  CreditCard,
  BarChart3,
  LayoutGrid,
  ChevronDown,
  Plus,
  FileDown,
  QrCode,
  Layers,
  UserCheck,
  Zap,
  FolderLock,
  History,
  Settings,
  ShieldAlert,
  BookOpen,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserRole } from '../../types.ts';
import { NavTab } from './Sidebar.tsx';

interface CollapsedDesktopNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  utsavsCount: number;
  onOpenIncomeModal: () => void;
}

interface HorizontalItem {
  id: NavTab;
  label: string;
  count?: number;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

export const CollapsedDesktopNav: React.FC<CollapsedDesktopNavProps> = ({
  activeTab,
  onSelectTab,
  utsavsCount,
  onOpenIncomeModal,
}) => {
  const { mandal, hasRole } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    if (moreOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [moreOpen]);

  const allRoles = [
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

  const canIssueReceipt = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.COLLECTOR
  );

  const allPrimaryItems: HorizontalItem[] = [
    {
      id: 'dashboard',
      label: 'Mandal Overview',
      icon: LayoutDashboard,
      roles: allRoles,
    },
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
      id: 'utsavs',
      label: 'Festivals / Utsavs',
      count: utsavsCount,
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
      id: 'billing',
      label: 'Credits & Billing',
      count: mandal?.billing?.receiptCredits ?? 30,
      icon: CreditCard,
      roles: [
        UserRole.SUPER_ADMIN,
        UserRole.OWNER,
        UserRole.ADMIN,
        UserRole.MANDAL_ADMIN,
        UserRole.TREASURER,
      ],
    },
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
  ];
  const primaryItems = allPrimaryItems.filter((item) => hasRole(...item.roles));

  const allMoreItems: HorizontalItem[] = [
    {
      id: 'receipt-downloads',
      label: 'Receipt Downloads',
      icon: FileDown,
      roles: allRoles,
    },
    {
      id: 'qr',
      label: 'UPI QR Standee',
      icon: QrCode,
      roles: allRoles,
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
      id: 'settings',
      label: 'Mandal Settings',
      icon: Settings,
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
    {
      id: 'profile',
      label: 'My Profile',
      icon: UserCircle2,
      roles: allRoles,
    },
    {
      id: 'help',
      label: 'Docs, FAQ & Legal',
      icon: BookOpen,
      roles: allRoles,
    },
  ];
  const moreItems = allMoreItems.filter((item) => hasRole(...item.roles));

  const isMoreActive = moreItems.some((item) => item.id === activeTab);
  const activeMoreItem = moreItems.find((item) => item.id === activeTab);

  return (
    <div className="hidden lg:flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-2 shrink-0 z-20">
      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMoreOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#0D0E10] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0D0E10]'
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  isActive ? 'text-[#D2F801]' : 'text-slate-400'
                }`}
              />
              <span>
                {item.label}
                {item.count !== undefined && (
                  <span className={`ml-1 tabular-nums ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                    ({item.count})
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {/* More Features Dropdown */}
        {moreItems.length > 0 && (
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isMoreActive
                  ? 'bg-[#0D0E10] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0D0E10]'
              }`}
            >
              <LayoutGrid
                className={`h-3.5 w-3.5 shrink-0 ${
                  isMoreActive ? 'text-[#D2F801]' : 'text-slate-400'
                }`}
              />
              <span>{activeMoreItem ? activeMoreItem.label : 'More Features'}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" />
            </button>

            {moreOpen && (
              <div className="absolute left-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-50 grid grid-cols-1 gap-0.5">
                {moreItems.map((item) => {
                  const SubIcon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        setMoreOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#0D0E10] text-white'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[#0D0E10]'
                      }`}
                    >
                      <SubIcon
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? 'text-[#D2F801]' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Action Button matching horizontal bar CTA */}
      <div className="flex items-center gap-2 shrink-0">
        {canIssueReceipt ? (
          <button
            type="button"
            onClick={onOpenIncomeModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D2F801] border border-[#BFE200] px-4 py-1.5 text-xs font-extrabold text-[#0D0E10] hover:bg-[#C3E800] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Receipt</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectTab('utsavs')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D0E10] px-4 py-1.5 text-xs font-bold text-white hover:bg-black transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>View Utsavs</span>
          </button>
        )}
      </div>
    </div>
  );
};
