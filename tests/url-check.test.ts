import { expect, test } from 'vitest';
import { NO_FINDINGS_TEXT, analyzeUrl, isLikelyUrl, type UrlFlagCode } from '../src/url-check';

function flagCodes(text: string): UrlFlagCode[] {
  const outcome = analyzeUrl(text);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.flags.map((flag) => flag.code);
}

test('Menandai tautan HTTP', () => {
  const outcome = analyzeUrl('http://contoh-fiktif.id/bayar');
  expect(outcome.ok).toBe(true);
  if (!outcome.ok) return;
  expect(outcome.flags.map((flag) => flag.code)).toEqual(['http']);
  for (const flag of outcome.flags) {
    expect(flag.label.length).toBeGreaterThan(0);
    expect(flag.reason.length).toBeGreaterThan(0);
  }
});

test('Menandai alamat IP', () => {
  expect(flagCodes('http://192.168.1.10/bayar')).toContain('ip');
  expect(flagCodes('https://[2001:db8::1]/bayar')).toEqual(['ip']);
});

test('Menandai punycode', () => {
  expect(flagCodes('https://xn--bca-fiktif.com/')).toContain('punycode');
});

test('Menandai pemendek tautan', () => {
  expect(flagCodes('https://bit.ly/abc123')).toEqual(['shortener']);
  expect(flagCodes('https://s.id/abc123')).toEqual(['shortener']);
  expect(flagCodes('https://www.tinyurl.com/abc123')).toEqual(['shortener']);
  expect(flagCodes('https://contoh-fiktif.id/bit.ly')).not.toContain('shortener');
});

test('Menandai tanda @ sebelum domain', () => {
  expect(flagCodes('https://bca.co.id@contoh-fiktif.com/login')).toContain('userinfo');
  expect(flagCodes('https://contoh-fiktif.com/login')).not.toContain('userinfo');
});

test('Menandai berkas .apk', () => {
  expect(flagCodes('https://contoh-fiktif.id/unduh/aplikasi.apk')).toEqual(['apk']);
  expect(flagCodes('https://contoh-fiktif.id/unduh/aplikasi.APK')).toEqual(['apk']);
  expect(flagCodes('https://contoh-fiktif.id/cari?berkas=a.apk')).toEqual([]);
});

test('Menandai domain mirip bank atau e-wallet populer', () => {
  for (const url of [
    'https://bca-login.xyz/',
    'https://klikbca-id.com/',
    'https://gopay-promo.net/',
    'https://ov0.id/',
    'https://shopeepay-id.com/',
    'https://mndiri.co.id/',
  ]) {
    const outcome = analyzeUrl(url);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) continue;
    const lookalike = outcome.flags.find((flag) => flag.code === 'lookalike');
    expect(lookalike, url).toBeDefined();
    expect(lookalike?.reason).toContain('domain resmi');
  }
});

test('Domain resmi tidak ditandai', () => {
  for (const url of [
    'https://www.bca.co.id/id',
    'https://klikbca.com/',
    'https://ib.bankmandiri.co.id/',
    'https://bri.co.id/',
    'https://bni.co.id/',
    'https://www.cimbniaga.co.id/',
    'https://gopay.co.id/',
    'https://www.ovo.id/',
    'https://dana.id/',
    'https://www.linkaja.id/',
    'https://shopeepay.co.id/',
    'https://www.seabank.co.id/',
    'https://bankjago.com/',
  ]) {
    const outcome = analyzeUrl(url);
    expect(outcome.ok, url).toBe(true);
    if (!outcome.ok) continue;
    expect(outcome.flags, url).toEqual([]);
  }
});

test('Domain resmi ber-HTTP hanya ditandai HTTP, bukan domain mirip', () => {
  expect(flagCodes('http://bca.co.id/')).toEqual(['http']);
});

test('Gabungan beberapa tanda dilaporkan semua', () => {
  expect(flagCodes('http://bit.ly/aplikasi.apk')).toEqual(['http', 'shortener', 'apk']);
});

test('Tanpa tanda memakai keterangan belum berarti bebas risiko', () => {
  expect(flagCodes('https://contoh-fiktif.id/bayar')).toEqual([]);
  expect(NO_FINDINGS_TEXT).toContain('belum berarti');
  expect(NO_FINDINGS_TEXT).toContain('bebas risiko');
});

test('Teks bukan URL ditolak dan tidak dianggap tautan', () => {
  expect(isLikelyUrl('halo dunia')).toBe(false);
  expect(isLikelyUrl('javascript:alert(1)')).toBe(false);
  expect(analyzeUrl('halo dunia').ok).toBe(false);
  expect(analyzeUrl('javascript:alert(1)').ok).toBe(false);
  expect(isLikelyUrl('www.contoh-fiktif.id')).toBe(true);
});

test('Pemeriksaan tidak melakukan permintaan jaringan', () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() => {
    throw new Error('fetch tidak boleh dipanggil');
  }) as typeof fetch;
  try {
    expect(() => analyzeUrl('https://bca-login.xyz/aplikasi.apk')).not.toThrow();
  } finally {
    globalThis.fetch = original;
  }
});
