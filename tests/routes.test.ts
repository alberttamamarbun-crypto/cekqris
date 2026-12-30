import { expect, test } from 'vitest';
import { parseRoute } from '../src/routes';

test('Rute hash dikenali', () => {
  expect(parseRoute('')).toBe('beranda');
  expect(parseRoute('#/')).toBe('beranda');
  expect(parseRoute('#/hasil')).toBe('hasil');
  expect(parseRoute('#/tertipu')).toBe('tertipu');
  expect(parseRoute('#/privasi')).toBe('privasi');
});

test('Rute tidak dikenal kembali ke beranda', () => {
  expect(parseRoute('#/tidak-ada')).toBe('beranda');
  expect(parseRoute('#/hasil?x=1')).toBe('hasil');
});
