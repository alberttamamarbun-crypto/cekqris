import type { QrisData } from './qris';

export interface QrisSummary {
  merchant: string;
  city: string;
  amount: string;
  type: string;
}

const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export function qrisTypeLabel(initiation: string): string {
  if (initiation === '11') return 'QRIS Statis';
  if (initiation === '12') return 'QRIS Dinamis';
  return 'QRIS';
}

export function formatAmount(amount: string | null): string {
  if (amount === null) return 'Tidak tercantum';
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  return `Rp ${numberFormat.format(value)}`;
}

export function summarizeQris(data: QrisData): QrisSummary {
  return {
    merchant: data.merchantName,
    city: data.merchantCity,
    amount: formatAmount(data.amount),
    type: qrisTypeLabel(data.initiation),
  };
}
