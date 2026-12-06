import type { AppNotification } from '../types/domain';
import { normalizeMobileDisplay } from './format';

export const shopkeeperCategories = {
  electronics: { label: 'Electronics', productTab: 'electronics', alertCategory: 'electronic' },
  durable: { label: 'Durable Products', productTab: 'batches', alertCategory: 'durable' },
} as const;

export type ShopkeeperCategory = keyof typeof shopkeeperCategories;
export type ShopkeeperTab = 'overview' | 'electronics' | 'batches' | 'notifications';

export function parseShopkeeperCategory(value: string | null | undefined): ShopkeeperCategory | null {
  return value === 'electronics' || value === 'durable' ? value : null;
}

export function shopkeeperAlerts(notifications: AppNotification[], mobile: string, category: ShopkeeperCategory) {
  const normalizedMobile = normalizeMobileDisplay(mobile);
  return notifications.filter((alert) =>
    alert.recipientRole === 'shopkeeper' &&
    alert.category === shopkeeperCategories[category].alertCategory &&
    normalizeMobileDisplay(alert.recipientMobile) === normalizedMobile,
  );
}

export function shopkeeperPath(category: ShopkeeperCategory, page: ShopkeeperTab | 'login') {
  return `/shopkeeper/${category}/${page}`;
}
