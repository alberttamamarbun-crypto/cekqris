import { expect, test } from 'vitest';
import { crc16CcittFalse, crcHex } from '../src/crc16';

test('CRC16-CCITT-FALSE "123456789" = 29B1', () => {
  expect(crc16CcittFalse('123456789')).toBe(0x29b1);
  expect(crcHex('123456789')).toBe('29B1');
});
