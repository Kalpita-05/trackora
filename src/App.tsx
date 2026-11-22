import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Bell,
  Boxes,
  ChevronRight,
  Cpu,
  Factory,
  LayoutDashboard,
  Menu,
  RotateCcw,
  ShieldCheck,
  Store,
  UserCheck,
  X,
} from 'lucide-react';
import { CustomerWorkspace } from './components/CustomerWorkspace';
import { ManufacturerWorkspace } from './components/ManufacturerWorkspace';
import { ShopkeeperWorkspace } from './components/ShopkeeperWorkspace';
import { fetchRegistryState, resetDemoData } from './lib/api';
import { normalizeMobileDisplay } from './lib/format';
import type { RegistryStateResponse, UserRole } from './types/domain';

type ManufacturerTab = 'overview' | 'electronics' | 'batches';
type ShopkeeperTab = 'overview' | 'electronics' | 'batches' | 'notifications';
type CustomerTab = 'gadgets' | 'notifications';

export default function App() {
  const [role, setRole] = useState<UserRole>('manufacturer');
  const [mfgTab, setMfgTab] = useState<ManufacturerTab>('overview');
  const [shopTab, setShopTab] = useState<ShopkeeperTab>('overview');
  const [custTab, setCustTab] = useState<CustomerTab>('gadgets');

  const [shopkeeperMobile, setShopkeeperMobile] = useState('+91 98201 44110');
  const [shopkeeperName, setShopkeeperName] = useState('Metro Digital Appliances');
  const [customerMobile, setCustomerMobile] = useState('+91 98765 43210');
  const [customerName, setCustomerName] = useState('Aarav Kulkarni');

  const [state, setState] = useState<RegistryStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const loadState = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRegistryState();
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load registry data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const next = await resetDemoData();
      setState(next);
    } finally {
      setResetting(false);
    }
  };

  const unreadShopNotifications =
    state?.notifications.filter(
      (n) =>
        !n.read &&
        n.recipientRole === 'shopkeeper' &&
        normalizeMobileDisplay(n.recipientMobile) === normalizeMobileDisplay(shopkeeperMobile),
    ).length ?? 0;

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
        overview: 'Inventory & Overview',
        electronics: 'Electronic Warranty Desk',
        batches: 'Durable Batch Stock',
        notifications: 'Alerts & Reminders',
      };
      return { section: 'Shopkeeper', page: map[shopTab] };
    }
    const map: Record<CustomerTab, string> = {
      gadgets: 'My Registered Gadgets',
      notifications: 'Warranty Expiry Alerts',
    };
    return { section: 'Customer', page: map[custTab] };
  };

  const breadcrumb = getBreadcrumb();

  const roleHighlightClass =
    role === 'manufacturer'
      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-lg shadow-blue-950/50'
      : role === 'shopkeeper'
        ? 'bg-gradient-to-r from-teal-600 to-emerald-600 shadow-lg shadow-teal-950/50'
        : 'bg-gradient-to-r from-indigo-600 to-violet-600 shadow-lg shadow-indigo-950/50';

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full justify-between bg-slate-950 text-slate-100">
      <div className="space-y-6">
        <div className="px-5 pt-5 pb-4 border-b border-slate-800/80 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            VeriChain
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 space-y-2">
          <p className="px-2 text-xs font-medium text-slate-400">Switch User Role</p>
          <div className="space-y-1">
            {[
              { id: 'manufacturer' as const, label: 'Manufacturer', icon: Factory, count: 0 },
              { id: 'shopkeeper' as const, label: 'Shopkeeper', icon: Store, count: unreadShopNotifications },
              { id: 'customer' as const, label: 'Customer', icon: UserCheck, count: unreadCustomerNotifications },
            ].map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setRole(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                    active ? 'text-white' : 'text-slate-300 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="active-role-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className={`absolute inset-0 rounded-xl ${roleHighlightClass}`}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.count > 0 && (
                    <span
                      className={`relative z-10 font-mono text-xs tabular-nums ${
                        active ? 'text-white/95 font-semibold' : 'text-amber-400 font-semibold'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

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
                    <Icon className="relative z-10 w-4 h-4 shrink-0" />
                    <span className="relative z-10">{navItem.label}</span>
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
                { id: 'notifications' as const, label: 'Notifications', icon: Bell, count: unreadShopNotifications },
              ].map((navItem) => {
                const Icon = navItem.icon;
                const active = shopTab === navItem.id;
                return (
                  <button
                    key={navItem.id}
                    type="button"
                    onClick={() => {
                      setShopTab(navItem.id);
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
                      setCustTab(navItem.id);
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

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="text-xs text-slate-400 space-y-1">
          <p className="font-medium text-slate-200">Tracking Model</p>
          <p>Electronics: Unit QR · Customer Warranty</p>
          <p>Durables: Batch QR · Shopkeeper Stock</p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handleResetDemo}
          disabled={resetting}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {resetting ? 'Resetting...' : 'Reset Sample Registry'}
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
                  onClick={() => setShopTab('notifications')}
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
                  onClick={() => setCustTab('notifications')}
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
                  {role === 'shopkeeper' && (
                    <motion.div
                      key="role-shopkeeper"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <ShopkeeperWorkspace
                        activeTab={shopTab}
                        onTabChange={setShopTab}
                        state={state}
                        onStateChange={setState}
                        shopkeeperMobile={shopkeeperMobile}
                        shopkeeperName={shopkeeperName}
                        onChangeShopkeeper={(mobile, name) => {
                          setShopkeeperMobile(mobile);
                          setShopkeeperName(name);
                        }}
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
                        onTabChange={setCustTab}
                        state={state}
                        onStateChange={setState}
                        customerMobile={customerMobile}
                        customerName={customerName}
                        onChangeCustomer={(mobile, name) => {
                          setCustomerMobile(mobile);
                          setCustomerName(name);
                        }}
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
