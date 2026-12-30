import { expect, test } from 'vitest';
import { formatAmount, qrisTypeLabel, summarizeQris } from '../src/format';
import { parseQris } from '../src/qris';
import { QRIS_FIKTIF, QRIS_STATIS_BERNOMINAL } from './fixtures';

test('Ringkasan QRIS dinamis tanpa nominal', () => {
  const result = parseQris(QRIS_FIKTIF);
  expect(result.ok).toBe(true);
  if (!result.ok) return;

  expect(summarizeQris(result.data)).toEqual({
    merchant: 'TOKO FIKTIF 01',
    city: 'JAKARTA',
    amount: 'Tidak tercantum',
    type: 'QRIS Dinamis',
  });
});

test('Ringkasan QRIS statis dengan nominal', () => {
  const result = parseQris(QRIS_STATIS_BERNOMINAL);
  expect(result.ok).toBe(true);
  if (!result.ok) return;

  expect(summarizeQris(result.data)).toEqual({
    merchant: 'TOKO FIKTIF 01',
    city: 'JAKARTA',
    amount: 'Rp 12.345',
    type: 'QRIS Statis',
  });
});

test('Label jenis dan format nominal', () => {
  expect(qrisTypeLabel('11')).toBe('QRIS Statis');
  expect(qrisTypeLabel('12')).toBe('QRIS Dinamis');
  expect(formatAmount(null)).toBe('Tidak tercantum');
  expect(formatAmount('12500.5')).toBe('Rp 12.500,5');
});
