import { expect, test } from 'vitest';
import { canTilt, isTiltPointer, tiltFromPoint } from '../src/tilt';

test('Tilt nol di tengah dan dibatasi di tepi', () => {
  expect(tiltFromPoint(0.5, 0.5)).toEqual({ x: 0, y: 0 });
  expect(tiltFromPoint(-1, 2)).toEqual({ x: -2.5, y: -3 });
  expect(tiltFromPoint(2, -1)).toEqual({ x: 2.5, y: 3 });
});

test('Tilt hanya aktif untuk kursor halus tanpa pengurangan gerak', () => {
  expect(canTilt(true, true, false)).toBe(true);
  expect(canTilt(false, true, false)).toBe(false);
  expect(canTilt(true, false, false)).toBe(false);
  expect(canTilt(true, true, true)).toBe(false);
});

test('Pointer sentuh diabaikan', () => {
  expect(isTiltPointer('touch')).toBe(false);
  expect(isTiltPointer('mouse')).toBe(true);
  expect(isTiltPointer('pen')).toBe(true);
});
