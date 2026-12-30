import { expect, test } from 'vitest';
import { crcHex } from '../src/crc16';
import { parseQris } from '../src/qris';

const QRIS_FIKTIF =
  '00020101021226200016ID.CO.FIKTIF.WWW5204581253033605802ID5914TOKO FIKTIF 016007JAKARTA630443D9';

test('QRIS valid diterima', () => {
  const result = parseQris(QRIS_FIKTIF);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.merchantName).toBe('TOKO FIKTIF 01');
  expect(result.data.merchantCity).toBe('JAKARTA');
  expect(result.data.countryCode).toBe('ID');
  expect(result.data.currency).toBe('360');
  expect(result.data.crc).toBe('43D9');
  expect(result.data.templates['26']).toContainEqual({
    tag: '00',
    value: 'ID.CO.FIKTIF.WWW',
  });
});

test('QRIS dengan nominal valid diterima', () => {
  const base = '0002010102125204581253033605405123455802ID5914TOKO FIKTIF 016007JAKARTA6304';
  const payload = base + crcHex(base);
  const result = parseQris(payload);
  expect(result.ok).toBe(true);
  if (!result.ok) return;
  expect(result.data.amount).toBe('12345');
});

test('CRC salah ditolak', () => {
  const salah = QRIS_FIKTIF.slice(0, -4) + '43DA';
  const result = parseQris(salah);
  expect(result.ok).toBe(false);
  expect(result).not.toHaveProperty('data');
});

test('TLV rusak atau terpotong ditolak', () => {
  const terpotong = QRIS_FIKTIF.slice(0, -10);
  expect(parseQris(terpotong).ok).toBe(false);
  expect(parseQris('0002010102').ok).toBe(false);
});

test('Panjang TLV tidak berupa angka ditolak', () => {
  const rusak = '00AB0101';
  const result = parseQris(rusak);
  expect(result.ok).toBe(false);
  expect(result).not.toHaveProperty('data');
});

test('QR bukan QRIS (URL biasa) ditolak', () => {
  expect(parseQris('https://contoh-fiktif.invalid/bayar').ok).toBe(false);
});

test('TLV valid ber-CRC benar tapi bukan QRIS ditolak', () => {
  const base = '0002020102125204581253033605802ID5914TOKO FIKTIF 016007JAKARTA6304';
  const result = parseQris(base + crcHex(base));
  expect(result.ok).toBe(false);
  if (result.ok) return;
  expect(result.error).toContain('Bukan QRIS');
});

test('Template bersarang rusak ditolak', () => {
  const base = '00020101021226050016X5204581253033605802ID5914TOKO FIKTIF 016007JAKARTA6304';
  const result = parseQris(base + crcHex(base));
  expect(result.ok).toBe(false);
  if (result.ok) return;
  expect(result.error).toContain('Template 26 rusak');
});
