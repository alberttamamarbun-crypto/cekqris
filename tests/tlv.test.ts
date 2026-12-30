import { expect, test } from 'vitest';
import { parseTlv } from '../src/tlv';

test('TLV valid terurai dengan benar', () => {
  const result = parseTlv('000201010212');
  expect(result).toEqual({
    ok: true,
    fields: [
      { tag: '00', value: '01' },
      { tag: '01', value: '12' },
    ],
  });
});

test('TLV terpotong ditolak', () => {
  expect(parseTlv('0002').ok).toBe(false);
  expect(parseTlv('0002010102').ok).toBe(false);
});

test('Panjang TLV bukan angka ditolak', () => {
  expect(parseTlv('00AB01').ok).toBe(false);
});

test('Tag TLV bukan angka ditolak', () => {
  expect(parseTlv('XX0201').ok).toBe(false);
});

test('Tag TLV ganda ditolak', () => {
  expect(parseTlv('000201000201').ok).toBe(false);
});

test('Data kosong ditolak', () => {
  expect(parseTlv('').ok).toBe(false);
});
