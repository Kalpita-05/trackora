import type { ShopkeeperCategory } from '../lib/shopkeeperCategory';
import { useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Bell, Check, CheckCheck, ExternalLink } from 'lucide-react';
import { markAllNotificationsAsRead, markNotificationAsRead } from '../lib/api';
import type { AppNotification, ElectronicProduct, RegistryStateResponse } from '../types/domain';

interface NotificationCenterProps {
  role: 'shopkeeper' | 'customer';
  shopkeeperCategory?: ShopkeeperCategory;
  notifications: AppNotification[];
  state: RegistryStateResponse;
  onStateChange: (next: RegistryStateResponse) => void;
  onInspectElectronic?: (product: ElectronicProduct) => void;
  onInspectBatch?: (batchId: string) => void;
}

export function NotificationCenter({
  role,
  shopkeeperCategory,
  notifications,
  state,
  onStateChange,
  onInspectElectronic,
  onInspectBatch,
}: NotificationCenterProps) {
  const [filter, setFilter] = useState<'all' | 'batch_expiry' | 'low_stock'>('all');
  const [busy, setBusy] = useState(false);

  const filtered = notifications.filter((n) => {
    if (filter === 'batch_expiry') return n.type === 'batch_expiring' || n.type === 'batch_expired';
    if (filter === 'low_stock') return n.type === 'low_stock' || n.type === 'out_of_stock';
    return true;
  });

  const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);

  const handleMarkRead = async (id: string) => {
    setBusy(true);
    try {
      const res = await markNotificationAsRead(id);
      onStateChange(res.state);
    } finally {
      setBusy(false);
    }
  };

  const handleMarkAll = async () => {
    if (unreadIds.length === 0) return;
    setBusy(true);
    try {
      const res = await markAllNotificationsAsRead(unreadIds);
      onStateChange(res.state);
    } finally {
      setBusy(false);
    }
  };

  const handleInspect = (n: AppNotification) => {
    if (n.category === 'electronic' && onInspectElectronic) {
      const prod = state.electronics.find((e) => e.id === n.targetId);
      if (prod) onInspectElectronic(prod);
    } else if (n.category === 'durable' && onInspectBatch) {
      onInspectBatch(n.targetId);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-sm border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {role === 'shopkeeper' ? (shopkeeperCategory === 'durable' ? 'Durable Products Alerts & Reminders' : 'Electronics Alerts & Reminders') : 'Customer Warranty Expiry Alerts'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === 'shopkeeper'
              ? shopkeeperCategory === 'durable'
                ? 'Batch expiry and stock alerts for your shop'
                : 'Customer warranty expiry alerts for your shop'
              : 'Upcoming warranty expiry notifications for your registered electronic gadgets'}
          </p>
        </div>
        {unreadIds.length > 0 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={busy}
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark All Read ({unreadIds.length})
          </motion.button>
        )}
      </div>

      {role === 'shopkeeper' && (
        <div className="px-6 pt-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                filter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Alerts ({notifications.length})
            </button>
            {shopkeeperCategory === 'durable' && (
              <>
                <button
                  type="button"
                  onClick={() => setFilter('batch_expiry')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === 'batch_expiry'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Batch Expiry
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('low_stock')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === 'low_stock' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Low-Stock Alerts
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="divide-y divide-slate-200 mt-3">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">No active alerts in this category</p>
            <p className="text-xs text-slate-500">
              {shopkeeperCategory === 'durable'
                ? 'Alerts appear when batches approach expiry, expire, or reach the low-stock threshold.'
                : 'Alerts appear when warranties approach expiry.'}
            </p>
          </div>
        ) : (
          filtered.map((n, index) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.2) }}
              className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/80 ${
                n.read ? 'bg-white' : 'bg-blue-50/35'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      n.severity === 'critical' ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {n.severity === 'critical' ? 'Critical' : 'Warning'}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">
                    ·
                  </span>
                  <span className="text-slate-600">
                    {n.category === 'electronic' ? 'Electronic Gadgets' : 'Durable Products'}
                  </span>
                  {!n.read && (
                    <>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="font-semibold text-blue-700">Unread</span>
                    </>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleInspect(n)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Inspect
                </motion.button>
                {!n.read && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={busy}
                    onClick={() => handleMarkRead(n.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Mark Read
                  </motion.button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
