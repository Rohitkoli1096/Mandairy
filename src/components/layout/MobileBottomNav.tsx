import React from 'react';
import { LayoutDashboard, ListOrdered, Plus, QrCode, Menu } from 'lucide-react';
import { NavTab } from './Sidebar.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { UserRole } from '../../types.ts';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenIncomeModal: () => void;
  onOpenUpiModal: () => void;
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenIncomeModal,
  onOpenUpiModal,
  onOpenMenu,
}) => {
  const { hasRole } = useAuth();
  const canIssueIncome = hasRole(
    UserRole.SUPER_ADMIN,
    UserRole.OWNER,
    UserRole.ADMIN,
    UserRole.MANDAL_ADMIN,
    UserRole.TREASURER,
    UserRole.COLLECTOR
  );

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 rounded-t-3xl border-t border-slate-200/90 bg-white/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_-8px_rgba(13,14,16,0.12)]"
    >
      <div className="grid grid-cols-5 h-16 items-center px-2">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-1 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'dashboard' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <span
            className={`flex h-7 w-11 items-center justify-center rounded-xl transition-colors ${
              activeTab === 'dashboard' ? 'bg-emerald-50 text-[#10B981]' : 'text-slate-400'
            }`}
          >
            <LayoutDashboard className="h-4.5 w-4.5" />
          </span>
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('entries')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-1 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'entries' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <span
            className={`flex h-7 w-11 items-center justify-center rounded-xl transition-colors ${
              activeTab === 'entries' ? 'bg-emerald-50 text-[#10B981]' : 'text-slate-400'
            }`}
          >
            <ListOrdered className="h-4.5 w-4.5" />
          </span>
          <span>Entries</span>
        </button>

        <div className="flex flex-col items-center justify-center h-full">
          {canIssueIncome ? (
            <button
              type="button"
              onClick={onOpenIncomeModal}
              aria-label="Issue Receipt / Add Vargani"
              className="flex h-12 w-12 -mt-5 items-center justify-center rounded-2xl bg-[#D2F801] border-2 border-white text-[#0D0E10] shadow-lg ring-1 ring-[#BFE200]/70 active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="h-5.5 w-5.5 stroke-[2.5]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab('reports')}
              className="flex flex-col items-center justify-center h-full min-h-[44px] gap-1 text-[10px] font-bold text-slate-500 hover:text-[#0D0E10] cursor-pointer"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-xl text-slate-400">
                <LayoutDashboard className="h-4.5 w-4.5" />
              </span>
              <span>Reports</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenUpiModal}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-1 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'qr' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <span
            className={`flex h-7 w-11 items-center justify-center rounded-xl transition-colors ${
              activeTab === 'qr' ? 'bg-emerald-50 text-[#10B981]' : 'text-slate-400'
            }`}
          >
            <QrCode className="h-4.5 w-4.5" />
          </span>
          <span>UPI QR</span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open Full Menu"
          className="flex flex-col items-center justify-center h-full min-h-[44px] gap-1 text-[10px] font-bold text-slate-500 hover:text-[#0D0E10] cursor-pointer"
        >
          <span className="flex h-7 w-11 items-center justify-center rounded-xl text-slate-500">
            <Menu className="h-4.5 w-4.5" />
          </span>
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
};
