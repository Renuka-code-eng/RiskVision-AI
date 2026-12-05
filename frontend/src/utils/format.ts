import type { CurrencyCode } from '@/types';

/**
 * Format numeric values as currency based on active user currency preference.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  compact = false
): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 2 : 2,
  }).format(amount);
}

/**
 * Format percentage changes with explicit + / - sign.
 */
export function formatSignedPercent(value: number, decimals = 2): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Format plain numbers with locale grouping.
 */
export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
