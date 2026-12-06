import {
  parseShopkeeperCategory,
  shopkeeperAlerts,
  shopkeeperCategories,
  shopkeeperPath,
  type ShopkeeperTab,
} from './lib/shopkeeperCategory';
import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Bell,
  Boxes,
  ChevronRight,
  Cpu,
  Factory,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { CustomerWorkspace } from './components/CustomerWorkspace';
import { ManufacturerWorkspace } from './components/ManufacturerWorkspace';
import { ShopkeeperWorkspace } from './components/ShopkeeperWorkspace';
import { AuthPage } from './components/AuthPage';
import { PublicScanPage } from './pages/PublicScanPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { fetchRegistryState } from './lib/api';
import { normalizeMobileDisplay } from './lib/format';
import type { RegistryStateResponse, UserRole } from './types/domain';

type ManufacturerTab = 'overview' | 'electronics' | 'batches';
type CustomerTab = 'gadgets' | 'notifications';

function AppContent() {
  const { user, isAuthenticated, restoringSession, shopkeeperCategory } = useAuth();

  if (restoringSession) return <p role="status">Restoring your session…</p>;
  if (!isAuthenticated || !user) {
    const [, , category, page] = window.location.pathname.split('/');
    return <AuthPage category={page === 'login' && window.location.pathname.startsWith('/shopkeeper/') ? parseShopkeeperCategory(category) : null} />;
  }
  if (user.role === 'SHOPKEEPER' && !shopkeeperCategory) return <AuthPage />;
  return <AuthenticatedWorkspace user={user} />;
}

function AuthenticatedWorkspace({ user }: { user: NonNullable<ReturnType<typeof useAuth>['user']> }) {
  const { token, logout, shopkeeperCategory } = useAuth();

  // Derive role strictly from authenticated database account (never trust client/mock role switching)
  const role: UserRole = user.role.toLowerCase() as UserRole;

  const [mfgTab, setMfgTab] = useState<ManufacturerTab>('overview');
  const shopCategory = shopkeeperCategory ? shopkeeperCategories[shopkeeperCategory] : null;
  const readShopTab = (): ShopkeeperTab => {
    if (role !== 'shopkeeper' || !shopkeeperCategory || !shopCategory) return 'overview';
    const path = window.location.pathname;
    if (path === shopkeeperPath(shopkeeperCategory, shopCategory.productTab)) return shopCategory.productTab;
    if (path === shopkeeperPath(shopkeeperCategory, 'notifications')) return 'notifications';
    return 'overview';
  };
  const [shopTab, setShopTab] = useState<ShopkeeperTab>(readShopTab);

  useEffect(() => {
    if (role !== 'shopkeeper' || !shopkeeperCategory) return;
    const syncShopRoute = () => {
      const tab = readShopTab();
      const path = shopkeeperPath(shopkeeperCategory, tab);
      if (window.location.pathname !== path) window.history.replaceState(null, '', path);
      setShopTab(tab);
    };
    syncShopRoute();
    window.addEventListener('popstate', syncShopRoute);
    return () => window.removeEventListener('popstate', syncShopRoute);
  }, [role, shopkeeperCategory]);
  const [custTab, setCustTab] = useState<CustomerTab>('gadgets');

  const shopkeeperMobile = user.mobileNumber || '';
  const shopkeeperName = user.shopName || user.name;
  const customerMobile = user.mobileNumber || '';

  const [state, setState] = useState<RegistryStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // resetDemoData removed — the old Express-only endpoint no longer exists.
  // A new backend reset will be added in a later stage.

  const loadState = async () => {
    setLoading(true);
    setError('');
    try {
      if (!token) throw new Error('Not authenticated');
      const data = await fetchRegistryState(token);
      // Keep a newer snapshot returned by a mutation such as marking an alert read.
      setState((current) => current === state ? data : current);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registry data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, [token]);

  const openShopTab = (tab: ShopkeeperTab) => {
    if (!shopkeeperCategory || (tab !== 'overview' && tab !== 'notifications' && tab !== shopCategory?.productTab)) return;
    const path = shopkeeperPath(shopkeeperCategory, tab);
    if (window.location.pathname !== path) window.history.pushState(null, '', path);
    setShopTab(tab);
    if (tab === 'notifications' && !loading) void loadState();
  };

  const openCustomerTab = (tab: CustomerTab) => {
    setCustTab(tab);
    if (tab === 'notifications' && !loading) void loadState();
  };

  const activeShopAlerts = shopkeeperCategory ? shopkeeperAlerts(state?.notifications ?? [], shopkeeperMobile, shopkeeperCategory) : [];
  const unreadShopNotifications = activeShopAlerts.filter((alert) => !alert.read).length;

  const unreadCustomerNotifications =
    state?.notifications.filter(
      (n) =>
        !n.read &&
        n.recipientRole === 'customer' &&
        normalizeMobileDisplay(n.recipientMobile) === normalizeMobileDisplay(customerMobile),
    ).length ?? 0;

  const getBreadcrumb = (): { section: string; page: string } => {
    if (role === 'manufacturer') {
      const map: Record<ManufacturerTab, string> = {
        overview: 'Overview & Registry',
        electronics: 'Electronic Gadgets (Unit QR)',
        batches: 'Durable Batches (Batch QR)',
      };
      return { section: 'Manufacturer', page: map[mfgTab] };
    }
    if (role === 'shopkeeper') {
      const map: Record<ShopkeeperTab, string> = {
        overview: `${shopCategory?.label} Overview`,
        electronics: 'Electronic Warranties',
        batches: 'Durable Batch Stock',
        notifications: 'Alerts & Reminders',
      };
      return { section: shopCategory?.label ?? 'Shopkeeper', page: map[shopTab] };
    }
    const map: Record<CustomerTab, string> = {
      gadgets: 'My Registered Gadgets',
      notifications: 'Warranty Expiry Alerts',
    };
    return { section: 'Customer', page: map[custTab] };
  };

  const breadcrumb = getBreadcrumb();

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full justify-between bg-slate-950 text-slate-100">
      <div className="space-y-6">
        {/* Trackora Application Header */}
        <div className="px-5 pt-5 pb-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-blue-400" />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              Trackora
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Authenticated Account Profile Card (Replaces manual role switching) */}
        <div className="px-3">
          <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2 shadow-inner">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Active Account
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  role === 'manufacturer'
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : role === 'shopkeeper'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                }`}
              >
                {user.role}
              </span>
            </div>

            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white truncate">
                {user.companyName || user.shopName || user.name}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {user.name} {user.email ? `• ${user.email}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Role-Specific Workspace Views */}
        <div className="px-3 space-y-2">
          <p className="px-2 text-xs font-medium text-slate-400">Workspace Views</p>

          {role === 'manufacturer' && (
            <nav className="space-y-1">
              {[
                { id: 'overview' as const, label: 'Overview & Registry', icon: LayoutDashboard },
                { id: 'electronics' as const, label: 'Electronic Gadgets', icon: Cpu },
                { id: 'batches' as const, label: 'Durable Batches', icon: Boxes },
              ].map((navItem) => {
                const Icon = navItem.icon;
                const active = mfgTab === navItem.id;
                return (
                  <button
                    key={navItem.id}
                    type="button"
                    onClick={() => {
                      setMfgTab(navItem.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap ${
                      active ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="active-mfg-nav"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 bg-slate-800/90 border border-slate-700/80 rounded-xl"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      {navItem.label}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          {role === 'shopkeeper' && (
            <nav className="space-y-1">
              {[
                { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard, count: 0 },
                { id: 'electronics' as const, label: 'Electronic Warranties', icon: Cpu, count: 0 },
                { id: 'batches' as const, label: 'Durable Batch Stock', icon: Boxes, count: 0 },
                {
                  id: 'notifications' as const,
                  label: 'Alerts & Reminders',
                  icon: Bell,
                  count: unreadShopNotifications,
                },
              ].filter(({ id }) => id === 'overview' || id === 'notifications' || id === shopCategory?.productTab).map((navItem) => {
                const Icon = navItem.icon;
                const active = shopTab === navItem.id;
                return (
                  <button
                    key={navItem.id}
                    type="button"
                    onClick={() => {
                      openShopTab(navItem.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap ${
                      active ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="active-shop-nav"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 bg-slate-800/90 border border-slate-700/80 rounded-xl"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      {navItem.label}
                    </span>
                    {navItem.count > 0 && (
                      <span className="relative z-10 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                        {navItem.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {role === 'customer' && (
            <nav className="space-y-1">
              {[
                { id: 'gadgets' as const, label: 'My Warranty Cards', icon: ShieldCheck, count: 0 },
                { id: 'notifications' as const, label: 'Notifications', icon: Bell, count: unreadCustomerNotifications },
              ].map((navItem) => {
                const Icon = navItem.icon;
                const active = custTab === navItem.id;
                return (
                  <button
                    key={navItem.id}
                    type="button"
                    onClick={() => {
                      openCustomerTab(navItem.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-xl transition-colors whitespace-nowrap ${
                      active ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="active-cust-nav"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 bg-slate-800/90 border border-slate-700/80 rounded-xl"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      {navItem.label}
                    </span>
                    {navItem.count > 0 && (
                      <span className="relative z-10 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                        {navItem.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      {/* Sidebar Footer: Logout button */}
      <div className="p-4 border-t border-slate-800/80 space-y-3">
        {/* Secure Logout Action */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={logout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl hover:bg-rose-500/20 hover:text-rose-300 transition-colors shadow-xs"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </motion.button>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex app-canvas text-slate-900">
        <aside className="hidden lg:block w-64 shrink-0 bg-slate-950 border-r border-slate-800 no-print">
          <div className="sticky top-0 h-screen overflow-y-auto">{renderSidebarNav()}</div>
        </aside>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 lg:hidden no-print"
            >
              <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
              <motion.aside
                initial={{ x: -260 }}
                animate={{ x: 0 }}
                exit={{ x: -260 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-y-0 left-0 w-64 bg-slate-950 border-r border-slate-800 z-50"
              >
                {renderSidebarNav()}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-medium text-slate-500 whitespace-nowrap shrink-0">{breadcrumb.section}</span>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-900 truncate">{breadcrumb.page}</span>
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {role === 'manufacturer' && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setMfgTab(mfgTab === 'batches' ? 'electronics' : 'batches')}
                  className="px-4 py-2 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-xs whitespace-nowrap shrink-0"
                >
                  {mfgTab === 'batches' ? 'Issue Electronic QR' : 'Create Durable Batch'}
                </motion.button>
              )}
              {role === 'shopkeeper' && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openShopTab('notifications')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Bell className="w-3.5 h-3.5 text-teal-600" />
                  Alerts ({unreadShopNotifications})
                </motion.button>
              )}
              {role === 'customer' && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => openCustomerTab('notifications')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Bell className="w-3.5 h-3.5 text-indigo-600" />
                  Alerts ({unreadCustomerNotifications})
                </motion.button>
              )}
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {loading && !state ? (
              <div className="space-y-4">
                <div className="h-52 bg-white/80 border border-slate-200 rounded-2xl animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-24 bg-white/80 border border-slate-200 rounded-2xl animate-pulse" />
                  ))}
                </div>
              </div>
            ) : error && !state ? (
              <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
                <p className="text-sm font-medium text-red-800">{error}</p>
                <button
                  type="button"
                  onClick={loadState}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
                >
                  Retry Loading Registry
                </button>
              </div>
            ) : (
              state && (
                <AnimatePresence mode="wait">
                  {role === 'manufacturer' && (
                    <motion.div
                      key="role-manufacturer"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <ManufacturerWorkspace
                        activeTab={mfgTab}
                        onTabChange={setMfgTab}
                        state={state}
                        onStateChange={setState}
                      />
                    </motion.div>
                  )}
                  {role === 'shopkeeper' && shopkeeperCategory && (
                    <motion.div
                      key="role-shopkeeper"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <ShopkeeperWorkspace
                        activeTab={shopTab}
                        onTabChange={openShopTab}
                        state={state}
                        onStateChange={setState}
                        shopkeeperMobile={shopkeeperMobile}
                        shopkeeperName={shopkeeperName}
                        category={shopkeeperCategory}
                        shopNotifications={activeShopAlerts}
                      />
                    </motion.div>
                  )}
                  {role === 'customer' && (
                    <motion.div
                      key="role-customer"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <CustomerWorkspace
                        activeTab={custTab}
                        onTabChange={openCustomerTab}
                        state={state}
                        onStateChange={setState}
                        customerMobile={customerMobile}
                        customerName={user.name || 'Customer'}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              )
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}

export default function App() {
  // Requirement 4: Public page, no login, opened by scanning a unit QR ({PUBLIC_BASE_URL}/q/:id, /b/:id, /v/:id)
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const match = pathname.match(/^\/(q|b|v|scan)\/([^/?#]+)/i);
  if (match) {
    return <PublicScanPage pathType={match[1]} scanId={match[2]} />;
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
