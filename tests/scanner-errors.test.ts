import { expect, test } from 'vitest';
import { cameraErrorMessage } from '../src/scanner-errors';

test('Izin kamera ditolak', () => {
  const message = cameraErrorMessage({ name: 'NotAllowedError', message: 'Permission denied' });
  expect(message).toContain('Izin kamera ditolak');
  expect(cameraErrorMessage('NotAllowedError: Permission denied')).toContain('Izin kamera ditolak');
});

test('Tidak ada kamera', () => {
  const message = cameraErrorMessage({ name: 'NotFoundError', message: 'Requested device not found' });
  expect(message).toContain('Tidak ada kamera');
});

test('Kamera sedang dipakai', () => {
  const message = cameraErrorMessage({ name: 'NotReadableError', message: 'Could not start video source' });
  expect(message).toContain('dipakai aplikasi lain');
});

test('Error lain tetap ramah pengguna', () => {
  const message = cameraErrorMessage(new Error('unknown failure'));
  expect(message).toContain('Kamera tidak dapat dimulai');
});
