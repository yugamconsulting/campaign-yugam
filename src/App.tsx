import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useStore } from './store/useStore';
import { Sidebar } from './components/Sidebar';
import { Login } from './pages/Login';
import { Toast } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';

// Skeleton Loaders
import DashboardSkeleton from './components/skeletons/DashboardSkeleton';
import TableSkeleton from './components/skeletons/TableSkeleton';
import PortfolioSkeleton from './components/skeletons/PortfolioSkeleton';

// Lazy Page Imports
const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Campaigns = lazy(() => import('./pages/CampaignList').then(m => ({ default: m.CampaignList })));
const Alerts = lazy(() => import('./pages/Alerts').then(m => ({ default: m.AlertsPage })));
const History = lazy(() => import('./pages/History').then(m => ({ default: m.HistoryPage })));
const Team = lazy(() => import('./pages/Team').then(m => ({ default: m.TeamPage })));
const Portfolio = lazy(() => import('./pages/Portfolio').then(m => ({ default: m.Portfolio })));

import { TaskModal } from './components/TaskModal';
import { AlertCircle } from 'lucide-react';
import { cn } from './lib/utils';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard — Yugam',
  '/campaigns': 'Campaigns — Yugam',
  '/alerts': 'Alerts — Yugam',
  '/history': 'Spend History — Yugam',
  '/team': 'Team — Yugam',
  '/portfolio': 'Portfolio — Yugam',
};

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { getCampaignsWithStats, currentUser } = useStore();
  const myPendingTasks = getCampaignsWithStats().filter(c => c.isPendingUpdate && (currentUser?.role === 'Admin' || c.assignedTo === currentUser?.id));
  const pendingCount = myPendingTasks.length;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="flex-1 lg:ml-64 relative pb-24 lg:pb-0">
        {/* Global Blinking Alert Header */}
        {pendingCount > 0 && (
          <div className="bg-brand-green py-1.5 px-6 flex items-center justify-center gap-2.5 sticky top-0 z-[150] shadow-md animate-in slide-in-from-top duration-500">
            <div className="bg-white/20 p-1 rounded-full animate-blink-soft">
              <AlertCircle className="w-2.5 h-2.5 text-white" />
            </div>
            <p className="text-[9px] font-black text-white uppercase tracking-[0.3em]">
              Reminder: You have {pendingCount} updates pending for today.
            </p>
          </div>
        )}
        
        <div className={cn("p-4 lg:p-7 overflow-x-hidden", pendingCount > 0 ? "pt-4 lg:pt-5" : "pt-20 lg:pt-7")}>
          {children}
        </div>
      </main>
      <TaskModal />
    </div>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, isInitializing } = useStore();
  
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-brand-green border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-[10px] font-black text-brand-navy uppercase tracking-[0.4em]">Verifying Session...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

const ProtectedPage = ({ 
  component: Component, 
  skeleton: Skeleton 
}: { 
  component: React.LazyExoticComponent<React.ComponentType<any>>; 
  skeleton: React.ComponentType; 
}) => (
  <ProtectedRoute>
    <ErrorBoundary>
      <Suspense fallback={<Skeleton />}>
        <Component />
      </Suspense>
    </ErrorBoundary>
  </ProtectedRoute>
);

const AppRoutes = () => {
  const location = useLocation();
  const currentUser = useStore(state => state.currentUser);

  useEffect(() => {
    document.title = PAGE_TITLES[location.pathname] || 'Yugam';
  }, [location.pathname]);

  return (
    <Routes>
      <Route 
        path="/login" 
        element={currentUser ? <Navigate to="/" replace /> : <Login />} 
      />
      
      <Route path="/" element={
        <ProtectedPage component={Dashboard} skeleton={DashboardSkeleton} />
      } />

      <Route path="/campaigns" element={
        <ProtectedPage component={Campaigns} skeleton={TableSkeleton} />
      } />

      <Route path="/alerts" element={
        <ProtectedPage component={Alerts} skeleton={DashboardSkeleton} />
      } />

      <Route path="/history" element={
        <ProtectedPage component={History} skeleton={TableSkeleton} />
      } />

      <Route path="/team" element={
        <ProtectedPage component={Team} skeleton={TableSkeleton} />
      } />

      <Route path="/portfolio" element={
        <ProtectedPage component={Portfolio} skeleton={PortfolioSkeleton} />
      } />
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  const { initialize } = useStore();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <BrowserRouter>
      <AppRoutes />
      <Toast />
    </BrowserRouter>
  );
}

export default App;
