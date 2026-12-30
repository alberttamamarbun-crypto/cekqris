export const IMAGE_ERROR = 'Gambar tidak valid atau QR tidak dapat dibaca.';

function describeError(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const e = err as { name?: string; message?: string };
    return `${e.name ?? ''} ${e.message ?? ''}`.trim();
  }
  return '';
}

export function cameraErrorMessage(err: unknown): string {
  const lower = describeError(err).toLowerCase();
  if (
    lower.includes('notallowed') ||
    lower.includes('permission') ||
    lower.includes('denied') ||
    lower.includes('not allowed')
  ) {
    return 'Izin kamera ditolak. Izinkan akses kamera di pengaturan browser, lalu coba lagi.';
  }
  if (
    lower.includes('notfound') ||
    lower.includes('devicesnotfound') ||
    lower.includes('no camera') ||
    lower.includes('requested device not found') ||
    lower.includes('camera not found')
  ) {
    return 'Tidak ada kamera yang terdeteksi di perangkat ini.';
  }
  if (
    lower.includes('notreadable') ||
    lower.includes('could not start video source') ||
    lower.includes('trackstarterror')
  ) {
    return 'Kamera tidak dapat digunakan karena sedang dipakai aplikasi lain.';
  }
  if (lower.includes('overconstrained')) {
    return 'Kamera tidak mendukung pengaturan yang diminta.';
  }
  if (
    lower.includes('mediadevices') ||
    lower.includes('insecure') ||
    lower.includes('secure context') ||
    lower.includes('https')
  ) {
    return 'Kamera tidak tersedia. Pastikan halaman dibuka melalui HTTPS atau localhost.';
  }
  return 'Kamera tidak dapat dimulai. Coba unggah gambar QR sebagai gantinya.';
}
