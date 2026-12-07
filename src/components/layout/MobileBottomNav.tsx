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
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-6px_rgba(13,14,16,0.08)]"
    >
      <div className="grid grid-cols-5 h-14 items-center px-1">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'dashboard' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <LayoutDashboard
            className={`h-4 w-4 ${activeTab === 'dashboard' ? 'text-[#10B981]' : 'text-slate-400'}`}
          />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('entries')}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'entries' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <ListOrdered
            className={`h-4 w-4 ${activeTab === 'entries' ? 'text-[#10B981]' : 'text-slate-400'}`}
          />
          <span>Entries</span>
        </button>

        <div className="flex items-center justify-center h-full">
          {canIssueIncome ? (
            <button
              type="button"
              onClick={onOpenIncomeModal}
              aria-label="Issue Receipt / Add Vargani"
              className="flex h-10 w-12 items-center justify-center rounded-[2px] bg-[#D2F801] border border-[#BFE200] text-[#0D0E10] shadow-xs active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="h-5 w-5 stroke-[2.5]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab('reports')}
              className="flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[10px] font-bold text-slate-500 hover:text-[#0D0E10] cursor-pointer"
            >
              <LayoutDashboard className="h-4 w-4 text-slate-400" />
              <span>Reports</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenUpiModal}
          className={`flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            activeTab === 'qr' ? 'text-[#0D0E10]' : 'text-slate-500 hover:text-[#0D0E10]'
          }`}
        >
          <QrCode
            className={`h-4 w-4 ${activeTab === 'qr' ? 'text-[#10B981]' : 'text-slate-400'}`}
          />
          <span>UPI QR</span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open Full Menu"
          className="flex flex-col items-center justify-center h-full min-h-[44px] gap-0.5 text-[10px] font-bold text-slate-500 hover:text-[#0D0E10] cursor-pointer"
        >
          <Menu className="h-4 w-4 text-slate-500" />
          <span>Menu</span>
        </button>
      </div>
    </nav>
  );
};
