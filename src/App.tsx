import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AuthPage } from './components/auth/AuthPage.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Sidebar, NavTab } from './components/layout/Sidebar.tsx';
import { CollapsedDesktopNav } from './components/layout/CollapsedDesktopNav.tsx';
import { MobileBottomNav } from './components/layout/MobileBottomNav.tsx';

// Views
import { DashboardOverview } from './components/dashboard/DashboardOverview.tsx';
import { EntriesManager } from './components/entries/EntriesManager.tsx';
import { UtsavManager } from './components/utsavs/UtsavManager.tsx';
import { DonorDirectory } from './components/donors/DonorDirectory.tsx';
import { MemberManager } from './components/members/MemberManager.tsx';
import { ReportCenter } from './components/reports/ReportCenter.tsx';
import { DocumentVault } from './components/documents/DocumentVault.tsx';
import { AuditTrail } from './components/audit/AuditTrail.tsx';
import { MandalSettings } from './components/settings/MandalSettings.tsx';
import { TemplateSelector } from './components/receipts/TemplateSelector.tsx';
import { BillingDashboard } from './components/billing/BillingDashboard.tsx';
import { PlatformAdminDashboard } from './components/admin/PlatformAdminDashboard.tsx';
import { PublicInfoContent, PublicPageId } from './components/pages/PublicInfoPages.tsx';
import { ProfileHub } from './components/profile/ProfileHub.tsx';
import { QrStandeeHub } from './components/modals/QrStandeeHub.tsx';
import { ReceiptDownloadPage } from './components/receipts/ReceiptDownloadPage.tsx';
import { AutomationsCenter } from './components/automations/AutomationsCenter.tsx';

// Modals & Drawers
import { AddIncomeModal } from './components/modals/AddIncomeModal.tsx';
import { AddExpenseModal } from './components/modals/AddExpenseModal.tsx';
import { AddPendingModal } from './components/modals/AddPendingModal.tsx';
import { UpiQrModal } from './components/modals/UpiQrModal.tsx';
import { ReceiptViewer } from './components/receipts/ReceiptViewer.tsx';
import { AiAssistantDrawer } from './components/ai/AiAssistantDrawer.tsx';
import { MandairyLogoLoader } from './components/common/MandairyLogoLoader.tsx';
import { OfflineIndicator } from './components/pwa/PWAInstallButton.tsx';
import { Calendar } from 'lucide-react';

import { IUtsav, IReceipt } from './types.ts';
import { api } from './lib/api.ts';

const MainApp: React.FC = () => {
  const { user, mandal, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mandairy_sidebar_open');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const handleToggleDesktopSidebar = () => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('mandairy_sidebar_open', String(next));
      } catch {}
      return next;
    });
  };

  // Festivals / Utsavs State
  const [utsavs, setUtsavs] = useState<IUtsav[]>([]);
  const [activeUtsav, setActiveUtsav] = useState<IUtsav | null>(null);

  // Modal States
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);
  const [viewingReceiptId, setViewingReceiptId] = useState<string | null>(null);
  const [downloadTargetReceiptId, setDownloadTargetReceiptId] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [helpPage, setHelpPage] = useState<PublicPageId>('home');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  const fetchUtsavs = async (resetSelection = false) => {
    try {
      const res = await api.getUtsavs();
      const list: IUtsav[] = res.utsavs || [];
      setUtsavs(list);
      if (list.length === 0) {
        setActiveUtsav(null);
      } else if (resetSelection || !activeUtsav || !list.some((u) => u.id === activeUtsav.id)) {
        const running = list.find((u) => u.status === 'RUNNING') || list[0];
        setActiveUtsav(running);
      }
    } catch (err) {
      console.error('Failed to load utsavs:', err);
    }
  };

  useEffect(() => {
    if (user) {
      setActiveTab('dashboard');
      setGlobalSearchQuery('');
      setActiveUtsav(null);
      fetchUtsavs(true);
    } else {
      setUtsavs([]);
      setActiveUtsav(null);
      setActiveTab('dashboard');
      setGlobalSearchQuery('');
      setIsIncomeModalOpen(false);
      setIsExpenseModalOpen(false);
      setIsPendingModalOpen(false);
      setIsUpiModalOpen(false);
      setIsAiDrawerOpen(false);
      setViewingReceiptId(null);
    }
  }, [user?.id, user?.mandalId]);

  if (isLoading) {
    return (
      <MandairyLogoLoader
        fullscreen
        size="lg"
        label="Loading Mandairy Cloud..."
        sublabel="Verifying Mandal Ledger & Access Credentials"
      />
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#0D0E10] selection:bg-[#D2F801] selection:text-[#0D0E10]">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={isSidebarOpen}
        isDesktopOpen={isDesktopSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onToggleDesktop={handleToggleDesktopSidebar}
        onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
        onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
      />

      {/* Main Content Viewport */}
      <div className="flex flex-1 flex-col h-full min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          utsavs={utsavs}
          activeUtsav={activeUtsav}
          onSelectUtsav={setActiveUtsav}
          onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
          onOpenExpenseModal={() => setIsExpenseModalOpen(true)}
          onOpenUpiModal={() => setIsUpiModalOpen(true)}
          onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          isDesktopSidebarOpen={isDesktopSidebarOpen}
          onToggleDesktopSidebar={handleToggleDesktopSidebar}
          searchQuery={globalSearchQuery}
          onSearchChange={setGlobalSearchQuery}
          onOpenHelpPage={(page) => {
            setHelpPage(page);
            setActiveTab('help');
          }}
          onReload={() => {
            fetchUtsavs();
            setReloadTrigger((n) => n + 1);
          }}
        />

        {/* Horizontal Navigation Bar when Desktop Sidebar is Hidden */}
        {!isDesktopSidebarOpen && (
          <CollapsedDesktopNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            utsavsCount={utsavs.length}
            onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
          />
        )}

        {/* Dynamic Route/View Container (independently scrollable) */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8 max-w-7xl w-full mx-auto">
          {/* Mobile Festival / Utsav Switcher Strip (non-sticky for clean mobile viewport) */}
          <div className="mb-4 flex md:hidden items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-slate-500 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-[#10B981]" />
              <span className="font-semibold">Festival:</span>
            </div>
            <select
              aria-label="Select Festival on Mobile"
              value={activeUtsav?.id || 'ALL'}
              onChange={(e) => {
                const found = utsavs.find((u) => u.id === e.target.value);
                setActiveUtsav(found || null);
              }}
              className="flex-1 bg-transparent text-right font-bold text-[#0D0E10] focus:outline-none truncate"
            >
              <option value="ALL">All Festivals</option>
              {utsavs.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          {activeTab === 'dashboard' && (
            <DashboardOverview
              utsavs={utsavs}
              activeUtsav={activeUtsav}
              onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
              onOpenExpenseModal={() => setIsExpenseModalOpen(true)}
              onOpenPendingModal={() => setIsPendingModalOpen(true)}
              onOpenUpiModal={() => setIsUpiModalOpen(true)}
              onOpenAiDrawer={() => setIsAiDrawerOpen(true)}
              onViewReceipt={(id) => setViewingReceiptId(id)}
              onNavigateToTab={setActiveTab}
              reloadTrigger={reloadTrigger}
            />
          )}

          {activeTab === 'entries' && (
            <EntriesManager
              utsavs={utsavs}
              activeUtsav={activeUtsav}
              onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
              onOpenExpenseModal={() => setIsExpenseModalOpen(true)}
              onOpenPendingModal={() => setIsPendingModalOpen(true)}
              onViewReceipt={(id) => setViewingReceiptId(id)}
              onOpenDownloadPage={(id) => {
                setDownloadTargetReceiptId(id);
                setActiveTab('receipt-downloads');
              }}
              onNavigateToTab={setActiveTab}
              externalSearchQuery={globalSearchQuery}
            />
          )}

          {activeTab === 'receipt-downloads' && (
            <ReceiptDownloadPage
              activeUtsav={activeUtsav}
              initialReceiptId={downloadTargetReceiptId}
              onClearInitialReceipt={() => setDownloadTargetReceiptId(null)}
            />
          )}

          {activeTab === 'utsavs' && (
            <UtsavManager
              utsavs={utsavs}
              onRefresh={fetchUtsavs}
              onSelectActiveUtsav={(u) => {
                setActiveUtsav(u);
                setActiveTab('dashboard');
              }}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'donors' && (
            <DonorDirectory
              onViewReceipt={(id) => setViewingReceiptId(id)}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'members' && <MemberManager onNavigateToTab={setActiveTab} />}

          {activeTab === 'automations' && (
            <AutomationsCenter onNavigateToTab={setActiveTab} />
          )}

          {activeTab === 'reports' && (
            <ReportCenter
              utsavs={utsavs}
              activeUtsav={activeUtsav}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'documents' && <DocumentVault onNavigateToTab={setActiveTab} />}

          {activeTab === 'audit' && <AuditTrail />}

          {activeTab === 'templates' && (
            <TemplateSelector onOpenBilling={() => setActiveTab('billing')} />
          )}

          {activeTab === 'billing' && (
            <BillingDashboard onNavigateToTemplates={() => setActiveTab('templates')} />
          )}

          {activeTab === 'admin' && <PlatformAdminDashboard />}

          {activeTab === 'qr' && (
            <QrStandeeHub
              onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
              onNavigateToTab={setActiveTab}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileHub onNavigateToTab={setActiveTab} />
          )}

          {activeTab === 'settings' && <MandalSettings />}

          {activeTab === 'help' && (
            <PublicInfoContent
              activePage={helpPage}
              onSelectPage={setHelpPage}
              embedded
            />
          )}
          </div>
        </main>
      </div>

      {/* Ergonomic Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenIncomeModal={() => setIsIncomeModalOpen(true)}
        onOpenUpiModal={() => setIsUpiModalOpen(true)}
        onOpenMenu={() => setIsSidebarOpen(true)}
      />

      {/* Global Modals */}
      <AddIncomeModal
        isOpen={isIncomeModalOpen}
        onClose={() => setIsIncomeModalOpen(false)}
        utsavs={utsavs}
        activeUtsav={activeUtsav}
        onSuccess={(receipt: IReceipt) => {
          setViewingReceiptId(receipt.id);
          fetchUtsavs();
        }}
      />

      <AddExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        utsavs={utsavs}
        activeUtsav={activeUtsav}
        onSuccess={() => {
          fetchUtsavs();
        }}
      />

      <AddPendingModal
        isOpen={isPendingModalOpen}
        onClose={() => setIsPendingModalOpen(false)}
        utsavs={utsavs}
        activeUtsav={activeUtsav}
        onSuccess={() => {
          fetchUtsavs();
        }}
      />

      <UpiQrModal
        isOpen={isUpiModalOpen}
        onClose={() => setIsUpiModalOpen(false)}
        onOpenFullStudio={() => setActiveTab('qr')}
      />

      {viewingReceiptId && (
        <ReceiptViewer
          receiptId={viewingReceiptId}
          onClose={() => setViewingReceiptId(null)}
          onOpenDownloadPage={(id) => {
            setDownloadTargetReceiptId(id);
            setActiveTab('receipt-downloads');
          }}
        />
      )}

      <AiAssistantDrawer
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
        activeUtsav={activeUtsav}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
      <OfflineIndicator />
    </AuthProvider>
  );
}
