import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Bell, FileCheck2, ShieldCheck, Smartphone, UserCheck } from 'lucide-react';
import { formatReadableDate, getExpiryStatusInfo, normalizeMobileDisplay } from '../lib/format';
import type { ElectronicProduct, RegistryStateResponse } from '../types/domain';
import { DigitalWarrantyCardModal } from './DigitalWarrantyCard';
import { NotificationCenter } from './NotificationCenter';
import { RoleHeroBanner } from './RoleHeroBanner';

interface CustomerWorkspaceProps {
  activeTab: 'gadgets' | 'notifications';
  onTabChange: (tab: 'gadgets' | 'notifications') => void;
  state: RegistryStateResponse;
  onStateChange: (next: RegistryStateResponse) => void;
  customerMobile: string;
  customerName: string;
  onChangeCustomer: (mobile: string, name: string) => void;
}

export function CustomerWorkspace({
  activeTab,
  onTabChange,
  state,
  onStateChange,
  customerMobile,
  customerName,
  onChangeCustomer,
}: CustomerWorkspaceProps) {
  const [selectedCard, setSelectedCard] = useState<ElectronicProduct | null>(null);

  const normalizedCustMobile = normalizeMobileDisplay(customerMobile);

  const myGadgets = state.electronics.filter(
    (e) => e.status === 'registered' && normalizeMobileDisplay(e.customerMobile || '') === normalizedCustMobile,
  );

  const myNotifications = state.notifications.filter(
    (n) => n.recipientRole === 'customer' && normalizeMobileDisplay(n.recipientMobile) === normalizedCustMobile,
  );

  return (
    <div className="space-y-6">
      <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="text-xs text-slate-600">
          Customer Portal (Electronic Gadgets Only){' '}
          <span aria-hidden="true">·</span>{' '}
          <span className="font-semibold text-slate-900">{customerName}</span>{' '}
          <span className="font-mono text-slate-800">{normalizedCustMobile}</span>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="customer-profile-select" className="text-xs text-slate-500 whitespace-nowrap">
            Switch Customer:
          </label>
          <select
            id="customer-profile-select"
            value={normalizedCustMobile}
            onChange={(e) => {
              const found = state.knownCustomers.find((c) => c.mobile === e.target.value);
              if (found) {
                onChangeCustomer(found.mobile, found.name);
              }
            }}
            className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
          >
            {state.knownCustomers.map((c) => (
              <option key={c.mobile} value={c.mobile}>
                {c.name} ({c.mobile})
              </option>
            ))}
          </select>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'gadgets' && (
          <motion.div
            key="cust-gadgets"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <RoleHeroBanner
              accent="indigo"
              kicker="Customer Digital Warranty Vault"
              title="Access your verified electronic warranty cards anytime"
              description="Every electronic gadget linked via shopkeeper OTP verification is stored securely in your digital vault with printable certificates and proactive expiry alerts."
              imageSrc="/src/assets/images/hero_customer_warranty_1795364215214.jpg"
              imageAlt="Matte black headphones and titanium smartwatch on frosted glass"
              fallbackIcon={<UserCheck className="w-10 h-10" />}
              primaryAction={{
                label: `View Expiry Alerts (${myNotifications.length})`,
                icon: <Bell className="w-4 h-4" />,
                onClick: () => onTabChange('notifications'),
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0 }}
                whileHover={{ y: -3 }}
                className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Registered Electronic Gadgets</p>
                    <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{myGadgets.length}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Linked to {normalizedCustMobile}</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0.04 }}
                whileHover={{ y: -3 }}
                className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Registration Channel</p>
                    <p className="text-sm font-semibold text-slate-900 mt-2">Shopkeeper-Assisted</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5 text-violet-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Verified via OTP at purchase with your mobile number</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: 0.08 }}
                whileHover={{ y: -3 }}
                className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-amber-200 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Warranty Expiry Alerts</p>
                    <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1.5">
                      {myNotifications.length}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                    <Bell className="w-5 h-5 text-amber-600" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTabChange('notifications')}
                  className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <Bell className="w-3.5 h-3.5" />
                  View Expiry Alerts
                </button>
              </motion.div>
            </div>

            <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">My Registered Gadgets & Warranty Cards</h2>
                  <p className="text-xs text-slate-500">
                    Electronic products linked to your verified mobile number by the shopkeeper
                  </p>
                </div>
              </div>

              {myGadgets.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm font-medium text-slate-700">
                    No electronic gadgets are linked to <span className="font-mono">{normalizedCustMobile}</span> yet.
                  </p>
                  <p className="text-xs text-slate-500">
                    Provide your mobile number to the shopkeeper at purchase and complete OTP verification to receive
                    your digital warranty card here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {myGadgets.map((item, idx) => {
                    const exp = getExpiryStatusInfo(item.warrantyExpiryDate);
                    const totalDays = Math.max(1, item.warrantyMonths * 30);
                    const remainingPct =
                      exp.days === null ? 100 : Math.max(0, Math.min(100, Math.round((exp.days / totalDays) * 100)));

                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.04 }}
                        className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-indigo-50/35 transition-colors"
                      >
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">{item.brand}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">S/N {item.serialNumber}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Registered by {item.shopkeeperName || item.shopkeeperMobile || 'Partner Shopkeeper'}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-slate-900">{item.name}</h3>
                          <div className="flex flex-wrap items-center gap-4 text-xs pt-0.5">
                            <span className="text-slate-600">
                              Purchased:{' '}
                              <span className="font-mono text-slate-900">{formatReadableDate(item.purchaseDate)}</span>
                            </span>
                            <span className="text-slate-600">
                              Expires:{' '}
                              <span className="font-mono text-slate-900">
                                {formatReadableDate(item.warrantyExpiryDate)}
                              </span>
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                exp.tone === 'critical'
                                  ? 'text-red-700'
                                  : exp.tone === 'warning'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {exp.tone === 'nominal' ? (
                                <ShieldCheck className="w-3.5 h-3.5" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5" />
                              )}
                              {exp.label}
                            </span>
                          </div>
                          <div className="w-full max-w-xs h-1.5 bg-slate-200 rounded-full overflow-hidden pt-0">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${remainingPct}%` }}
                              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                              className={`h-full ${
                                exp.tone === 'critical'
                                  ? 'bg-red-600'
                                  : exp.tone === 'warning'
                                    ? 'bg-amber-500'
                                    : 'bg-indigo-600'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="shrink-0">
                          <motion.button
                            type="button"
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setSelectedCard(item)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl hover:from-indigo-700 hover:to-violet-700 transition-all shadow-xs whitespace-nowrap"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            View Digital Warranty Card
                          </motion.button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {activeTab === 'notifications' && (
          <motion.div
            key="cust-notifications"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <NotificationCenter
              role="customer"
              notifications={myNotifications}
              state={state}
              onStateChange={onStateChange}
              onInspectElectronic={(prod) => setSelectedCard(prod)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <DigitalWarrantyCardModal product={selectedCard} onClose={() => setSelectedCard(null)} />
    </div>
  );
}
