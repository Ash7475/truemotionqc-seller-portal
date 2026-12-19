import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginView } from './components/auth/LoginView';

const Navbar = lazy(() =>
  import('./components/layout/Navbar').then((m) => ({ default: m.Navbar }))
);
const Sidebar = lazy(() =>
  import('./components/layout/Sidebar').then((m) => ({ default: m.Sidebar }))
);
const ApplicationStatusView = lazy(() =>
  import('./components/auth/ApplicationStatusView').then((m) => ({ default: m.ApplicationStatusView }))
);
const SellerOnboardingWizard = lazy(() =>
  import('./components/onboarding/SellerOnboardingWizard').then((m) => ({ default: m.SellerOnboardingWizard }))
);
const LoginSplashTransition = lazy(() =>
  import('./components/auth/LoginSplashTransition').then((m) => ({ default: m.LoginSplashTransition }))
);
const DashboardOverview = lazy(() =>
  import('./components/dashboard/DashboardOverview').then((m) => ({ default: m.DashboardOverview }))
);
const ProductsView = lazy(() =>
  import('./components/products/ProductsView').then((m) => ({ default: m.ProductsView }))
);
const AddProductWizard = lazy(() =>
  import('./components/products/AddProductWizard').then((m) => ({ default: m.AddProductWizard }))
);
const InventoryView = lazy(() =>
  import('./components/inventory/InventoryView').then((m) => ({ default: m.InventoryView }))
);
const VerificationView = lazy(() =>
  import('./components/verification/VerificationView').then((m) => ({ default: m.VerificationView }))
);
const OrdersView = lazy(() =>
  import('./components/orders/OrdersView').then((m) => ({ default: m.OrdersView }))
);
const EarningsView = lazy(() =>
  import('./components/earnings/EarningsView').then((m) => ({ default: m.EarningsView }))
);
const AnalyticsView = lazy(() =>
  import('./components/analytics/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const ReportsView = lazy(() =>
  import('./components/reports/ReportsView').then((m) => ({ default: m.ReportsView }))
);
const ProfileAndSecurityView = lazy(() =>
  import('./components/profile/ProfileAndSecurityView').then((m) => ({ default: m.ProfileAndSecurityView }))
);

const SectionLoader: React.FC = () => (
  <div className="min-h-[240px] w-full flex items-center justify-center p-8">
    <div className="w-6 h-6 border-2 border-[#0A22B8]/20 border-t-[#0A22B8] rounded-full animate-spin" />
  </div>
);

const MainAppContent: React.FC = () => {
  const { 
    isLoggedIn, 
    isVerifyingSession,
    currentSeller,
    awaitingOtp,
    activeSection, 
    setActiveSection,
    openAddProductWizard, 
    setOpenAddProductWizard,
    toastMessage,
    toastVariant
  } = useApp();

  const [showLoginSplash, setShowLoginSplash] = useState<boolean>(false);
  const [isResubmittingKyc, setIsResubmittingKyc] = useState<boolean>(false);
  const wasLoggedInRef = useRef<boolean>(isLoggedIn);

  // Redirect to dashboard if activeSection is somehow 'support'
  useEffect(() => {
    if ((activeSection as string) === 'support') {
      setActiveSection('dashboard');
    }
  }, [activeSection, setActiveSection]);

  // Trigger cinematic splash overlay when user signs in
  useEffect(() => {
    if (!wasLoggedInRef.current && isLoggedIn) {
      setShowLoginSplash(true);
    }
    wasLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn]);

  // If verifying saved session from Supabase on app load, show clean loading state
  if (isVerifyingSession) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-[#060D1A] via-[#0A1529] to-[#050B16] flex flex-col items-center justify-center p-6 text-[#F8FAFC] font-sans">
        <img
          src="/tm-logo.webp"
          alt="TrueMotion QC"
          width={64}
          height={64}
          fetchPriority="high"
          className="w-16 h-16 rounded-2xl object-cover border border-slate-300/20 shadow-2xl mb-4"
        />
        <div className="w-7 h-7 border-2 border-slate-300/20 border-t-[#93C5FD] rounded-full animate-spin mb-3" />
        <p className="text-sm font-medium text-[#CBD5E1] tracking-wide">Authenticating Atelier Credentials...</p>
      </main>
    );
  }

  // Hard-Gated 4-Way Render Lock (Zero Bypass):
  // 1. If !isLoggedIn || !currentSeller || awaitingOtp: Render ONLY Auth screen (LoginView)
  // 2. If seller.kyc_status === 'NOT_SUBMITTED': Render ONLY 3-Step KYC Onboarding Wizard (SellerOnboardingWizard)
  // 3. If seller.kyc_status === 'UNDER_REVIEW' or 'REJECTED': Render ONLY Admin Approval Waiting / Rejection Screen (ApplicationStatusView)
  //    (if isResubmittingKyc === true when REJECTED, render Onboarding Wizard)
  // 4. ONLY IF seller.kyc_status === 'VERIFIED': Render main Seller Dashboard (workstation)
  const rawKyc = (currentSeller as any)?.kyc_status || currentSeller?.kycStatus || (currentSeller as any)?.verification_status || currentSeller?.verificationStatus;
  const normKyc = String(rawKyc || 'NOT_SUBMITTED').trim().toUpperCase();

  let currentStage: 'login' | 'onboarding' | 'pending_approval' | 'workstation' = 'login';

  if (!isLoggedIn || !currentSeller || awaitingOtp) {
    currentStage = 'login';
  } else if (normKyc === 'VERIFIED') {
    currentStage = 'workstation';
  } else if (normKyc === 'UNDER_REVIEW' || normKyc === 'PENDING_APPROVAL' || normKyc === 'PENDING_VERIFICATION') {
    currentStage = 'pending_approval';
  } else if (normKyc === 'REJECTED') {
    currentStage = isResubmittingKyc ? 'onboarding' : 'pending_approval';
  } else {
    // Strictly 'NOT_SUBMITTED' (or any unrecognized status) -> forced into 3-Step KYC Onboarding
    currentStage = 'onboarding';
  }

  return (
    <div className="min-h-screen bg-[#F5F8FE] text-[#0F172A] overflow-x-hidden selection:bg-[#0A22B8]/15 selection:text-[#0A22B8] relative">
      {/* Cinematic Post-Login Splash Transition */}
      {showLoginSplash && (
        <Suspense fallback={null}>
          <LoginSplashTransition onComplete={() => setShowLoginSplash(false)} />
        </Suspense>
      )}

      {currentStage === 'login' && (
        <div className="w-full min-h-screen">
          <LoginView />
        </div>
      )}

      {currentStage === 'onboarding' && (
        <Suspense fallback={<SectionLoader />}>
          <div className="w-full min-h-screen">
            <SellerOnboardingWizard
              onSubmitted={() => setIsResubmittingKyc(false)}
            />
          </div>
        </Suspense>
      )}

      {currentStage === 'pending_approval' && (
        <Suspense fallback={<SectionLoader />}>
          <div className="w-full min-h-screen">
            <ApplicationStatusView
              onEditAndResubmit={() => setIsResubmittingKyc(true)}
            />
          </div>
        </Suspense>
      )}

      {currentStage === 'workstation' && (
        <Suspense fallback={<SectionLoader />}>
          <div className="h-screen w-full overflow-hidden flex bg-[#F5F8FE] bg-canvas-grid relative">
            {/* Collapsible Sidebar */}
            <Sidebar />

            {/* Main Content Area */}
            <div className="flex-1 h-full flex flex-col min-w-0 overflow-y-auto bg-[#F5F8FE] bg-canvas-grid">
              <Navbar />

              <main className="flex-1 p-5 sm:p-6 lg:p-7 max-w-[1380px] w-full mx-auto">
                <Suspense fallback={<SectionLoader />}>
                  <div key={activeSection} className="w-full">
                    {activeSection === 'dashboard' && <DashboardOverview isReady={!showLoginSplash} />}
                    {activeSection === 'products' && <ProductsView />}
                    {activeSection === 'add-product' && (
                      <AddProductWizard onClose={() => setActiveSection('products')} />
                    )}
                    {activeSection === 'inventory' && <InventoryView />}
                    {activeSection === 'verification' && <VerificationView />}
                    {activeSection === 'orders' && <OrdersView />}
                    {activeSection === 'earnings' && <EarningsView />}
                    {activeSection === 'analytics' && <AnalyticsView />}
                    {activeSection === 'reports' && <ReportsView />}
                    {(activeSection === 'profile' || activeSection === 'security' || activeSection === 'activity' || activeSection === 'settings') && (
                      <ProfileAndSecurityView />
                    )}
                    {/* Fallback to Overview for unknown or unhandled section */}
                    {!['products', 'add-product', 'inventory', 'verification', 'orders', 'earnings', 'analytics', 'reports', 'profile', 'security', 'activity', 'settings'].includes(activeSection as string) && activeSection !== 'dashboard' && (
                      <DashboardOverview isReady={!showLoginSplash} />
                    )}
                  </div>
                </Suspense>
              </main>
            </div>
          </div>
        </Suspense>
      )}

      {/* Dedicated Full-Screen Add Product Wizard */}
      {openAddProductWizard && activeSection !== 'add-product' && (
        <Suspense fallback={null}>
          <AddProductWizard onClose={() => setOpenAddProductWizard(false)} />
        </Suspense>
      )}

      {/* Global Confirmation Toast */}
      {toastMessage && (
        <div
          className={`fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-xl text-xs font-semibold font-sans max-w-md transition-all duration-200 ${
            toastVariant === 'warning'
              ? 'bg-amber-950 text-amber-50 border-amber-500/40'
              : 'bg-[#0B1A4B] text-white border-white/15'
          }`}
        >
          {toastVariant === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="leading-snug">{toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
