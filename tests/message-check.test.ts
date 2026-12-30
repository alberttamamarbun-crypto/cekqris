import { expect, test } from 'vitest';
import {
  MESSAGE_EMPTY_ERROR,
  MESSAGE_NO_FINDINGS_TEXT,
  checkMessage,
  type MessageFinding,
} from '../src/message-check';

function findings(text: string): MessageFinding[] {
  const outcome = checkMessage(text);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.flags;
}

function codes(text: string): string[] {
  return findings(text).map((flag) => flag.code);
}

function expectFlagsShape(flags: MessageFinding[]): void {
  for (const flag of flags) {
    expect(flag.label.length).toBeGreaterThan(0);
    expect(flag.reason.length).toBeGreaterThan(0);
    expect(flag.label).not.toMatch(/\baman\b/i);
    expect(flag.reason).not.toMatch(/\baman\b/i);
  }
}

test('Pesan kosong ditolak', () => {
  const outcome = checkMessage('   \n ');
  expect(outcome.ok).toBe(false);
  if (!outcome.ok) {
    expect(outcome.error).toBe(MESSAGE_EMPTY_ERROR);
  }
});

test('Menandai pesan yang mendesak', () => {
  const flags = findings('Akun Anda akan diblokir. Segera transfer sekarang juga ke rekening ini.');
  expect(flags.map((flag) => flag.code)).toContain('urgency');
  expectFlagsShape(flags);
});

test('Menandai janji hadiah atau keuntungan', () => {
  const flags = findings('Selamat! Anda menang hadiah voucher gratis, klaim sekarang.');
  expect(flags.map((flag) => flag.code)).toContain('prize');
  expectFlagsShape(flags);
});

test('Menandai permintaan OTP, PIN, atau kata sandi', () => {
  for (const text of [
    'Kirim kode OTP Anda ke nomor ini.',
    'Tolong sebutkan PIN Anda.',
    'Konfirmasi password akun Anda sekarang.',
    'Kode verifikasi Anda, balas ke pesan ini.',
  ]) {
    const flags = findings(text);
    expect(flags.map((flag) => flag.code), text).toContain('credential');
    expectFlagsShape(flags);
  }
});

test('Peringatan untuk tidak membagikan OTP tidak ditandai', () => {
  for (const text of [
    'Jangan pernah bagikan kode OTP kepada siapa pun.',
    'Bank tidak akan meminta PIN atau kata sandi Anda.',
  ]) {
    expect(codes(text), text).not.toContain('credential');
  }
});

test('Menandai berkas dan permintaan pemasangan APK', () => {
  const apk = findings('Pasang aplikasi dari https://contoh-fiktif.id/unduh/app.apk ya');
  expect(apk.map((flag) => flag.code)).toContain('apk');
  expect(apk.map((flag) => flag.code)).toContain('link');
  expectFlagsShape(apk);

  const install = findings('Instal aplikasi ini dari link berikut: https://contoh-fiktif.id/app');
  expect(install.map((flag) => flag.code)).toContain('apk');
  expectFlagsShape(install);
});

test('Tautan dalam pesan memakai ulang analyzeUrl', () => {
  const flags = findings('Cek https://bit.ly/abc123 dan http://192.168.1.10/bayar');
  const found = flags.map((flag) => flag.code);
  expect(found).toContain('link');
  expect(found).toContain('shortener');
  expect(found).toContain('ip');
  expect(found).toContain('http');
  const shortener = flags.find((flag) => flag.code === 'shortener');
  expect(shortener?.reason).toContain('bit.ly');
  expectFlagsShape(flags);
});

test('Tautan resmi hanya ditandai sebagai tautan dalam pesan', () => {
  expect(codes('Silakan cek https://www.bca.co.id/id')).toEqual(['link']);
});

test('Pesan normal tidak asal ditandai', () => {
  for (const text of [
    'Halo, besok rapat jam 9 di ruang rapat. Jangan lupa bawa laporan bulanan ya.',
    'Terima kasih sudah transfer tepat waktu.',
    'Selamat ulang tahun, semoga sehat selalu.',
  ]) {
    expect(codes(text), text).toEqual([]);
  }
});

test('Tanpa tanda memakai keterangan belum berarti bebas risiko', () => {
  expect(MESSAGE_NO_FINDINGS_TEXT).toContain('belum berarti');
  expect(MESSAGE_NO_FINDINGS_TEXT).toContain('bebas risiko');
  expect(MESSAGE_NO_FINDINGS_TEXT).not.toMatch(/\baman\b/i);
  expect(MESSAGE_EMPTY_ERROR).not.toMatch(/\baman\b/i);
});

test('Pemeriksaan pesan tidak melakukan permintaan jaringan', () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error('fetch tidak boleh dipanggil');
  }) as typeof fetch;
  try {
    expect(() =>
      checkMessage('Kirim OTP ke https://bca-login.xyz/aplikasi.apk sekarang juga')
    ).not.toThrow();
  } finally {
    globalThis.fetch = original;
  }
});
