export function daysBetweenToday(targetDateStr?: string): number | null {
  if (!targetDateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = targetDateStr.split('-').map(Number);
  if (!y || !m || !d) return null;
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatReadableDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getExpiryStatusInfo(dateStr?: string): {
  label: string;
  tone: 'nominal' | 'warning' | 'critical' | 'neutral';
  days: number | null;
} {
  const days = daysBetweenToday(dateStr);
  if (days === null) {
    return { label: 'Pending Activation', tone: 'neutral', days: null };
  }
  if (days < 0) {
    return {
      label: `Expired ${Math.abs(days)}d ago`,
      tone: 'critical',
      days,
    };
  }
  if (days === 0) {
    return { label: 'Expires today', tone: 'critical', days: 0 };
  }
  if (days <= 30) {
    return {
      label: `Expires in ${days}d`,
      tone: days <= 10 ? 'critical' : 'warning',
      days,
    };
  }
  return {
    label: `Active · ${days}d left`,
    tone: 'nominal',
    days,
  };
}

export function normalizeMobileDisplay(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length > 10 && digits.startsWith('91')) {
    const local = digits.slice(2, 12);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return mobile.trim();
}
