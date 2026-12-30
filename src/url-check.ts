export type UrlFlagCode = 'http' | 'userinfo' | 'ip' | 'punycode' | 'shortener' | 'apk' | 'lookalike';

export interface UrlFlag {
  code: UrlFlagCode;
  label: string;
  reason: string;
}

export type UrlCheckOutcome =
  | { ok: true; hostname: string; flags: UrlFlag[] }
  | { ok: false; error: string };

export const NO_FINDINGS_TEXT =
  'Tidak ditemukan tanda-tanda mencurigakan pada tautan ini. Itu belum berarti tautan tersebut bebas risiko; tetap periksa tujuan sebelum membuka atau membayar.';

const SHORTENERS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'rebrand.ly',
  'shorturl.at',
  'tiny.cc',
  'lnkd.in',
  's.id',
  'surl.li',
  'bl.ink',
  'clck.ru',
  'adf.ly',
  'shope.ee',
];

interface Brand {
  name: string;
  tokens: string[];
  official: string;
}

const BRANDS: Brand[] = [
  { name: 'BCA', tokens: ['bca', 'klikbca'], official: 'bca.co.id' },
  { name: 'Mandiri', tokens: ['mandiri'], official: 'bankmandiri.co.id' },
  { name: 'BRI', tokens: ['bri', 'brimo'], official: 'bri.co.id' },
  { name: 'BNI', tokens: ['bni'], official: 'bni.co.id' },
  { name: 'BSI', tokens: ['bsi'], official: 'bankbsi.co.id' },
  { name: 'CIMB Niaga', tokens: ['cimb'], official: 'cimbniaga.co.id' },
  { name: 'OCBC', tokens: ['ocbc'], official: 'ocbcnisp.com' },
  { name: 'Permata', tokens: ['permata'], official: 'permatabank.com' },
  { name: 'Danamon', tokens: ['danamon'], official: 'danamon.co.id' },
  { name: 'BTPN', tokens: ['btpn'], official: 'btpn.com' },
  { name: 'Bank Jago', tokens: ['jago'], official: 'bankjago.com' },
  { name: 'SeaBank', tokens: ['seabank'], official: 'seabank.co.id' },
  { name: 'GoPay', tokens: ['gopay'], official: 'gopay.co.id' },
  { name: 'Gojek', tokens: ['gojek'], official: 'gojek.com' },
  { name: 'OVO', tokens: ['ovo'], official: 'ovo.id' },
  { name: 'DANA', tokens: ['dana'], official: 'dana.id' },
  { name: 'LinkAja', tokens: ['linkaja'], official: 'linkaja.id' },
  { name: 'ShopeePay', tokens: ['shopeepay'], official: 'shopeepay.co.id' },
  { name: 'Shopee', tokens: ['shopee'], official: 'shopee.co.id' },
  { name: 'Jenius', tokens: ['jenius'], official: 'jenius.com' },
  { name: 'Tokopedia', tokens: ['tokopedia'], official: 'tokopedia.com' },
  { name: 'DOKU', tokens: ['doku'], official: 'doku.com' },
  { name: 'QRIS', tokens: ['qris'], official: 'qris.id' },
];

const EXTRA_OFFICIAL = ['klikbca.com', 'mandiri.co.id', 'ir-bri.com'];
const OFFICIAL_DOMAINS = [...new Set([...BRANDS.map((brand) => brand.official), ...EXTRA_OFFICIAL])];

function normalizeHost(hostname: string): string {
  return hostname.replace(/\.+$/, '').toLowerCase();
}

function isOfficial(host: string): boolean {
  return OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function normalizeDigits(text: string): string {
  return text
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't');
}

function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[] = new Array(cols);
  for (let j = 0; j < cols; j++) dp[j] = j;

  for (let i = 1; i < rows; i++) {
    let previous = dp[0];
    dp[0] = i;
    for (let j = 1; j < cols; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, previous + cost);
      previous = temp;
    }
  }
  return dp[cols - 1];
}

function matchBrand(label: string): Brand | null {
  const candidates = [label, normalizeDigits(label)];
  for (const brand of BRANDS) {
    for (const token of brand.tokens) {
      for (const candidate of candidates) {
        if (candidate === token) return brand;
        if (candidate.startsWith(token) || candidate.endsWith(token)) return brand;
        if (
          token.length >= 4 &&
          Math.abs(candidate.length - token.length) <= 1 &&
          levenshtein(candidate, token) <= 1
        ) {
          return brand;
        }
      }
    }
  }
  return null;
}

function rawAuthority(candidate: string): string {
  const withoutScheme = candidate.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  return withoutScheme.split(/[/?#]/, 1)[0];
}

export function isLikelyUrl(text: string): boolean {
  const trimmed = text.trim();
  return /^https?:\/\//i.test(trimmed) || /^www\./i.test(trimmed);
}

export function analyzeUrl(text: string): UrlCheckOutcome {
  const trimmed = text.trim();
  if (!isLikelyUrl(trimmed)) {
    return { ok: false, error: 'Teks ini bukan tautan web yang dapat diperiksa.' };
  }

  const candidate = /^www\./i.test(trimmed) ? `https://${trimmed}` : trimmed;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: 'Tautan tidak dapat dibaca.' };
  }

  const host = normalizeHost(parsed.hostname);
  const flags: UrlFlag[] = [];

  if (parsed.protocol === 'http:') {
    flags.push({
      code: 'http',
      label: 'Bukan HTTPS',
      reason: 'Tautan memakai HTTP biasa, sehingga isi dan alamat yang dibuka tidak terlindungi enkripsi.',
    });
  }

  if (rawAuthority(candidate).includes('@')) {
    flags.push({
      code: 'userinfo',
      label: 'Tanda @ sebelum domain',
      reason:
        'Alamat memuat tanda @ sebelum domain. Teks sebelum @ bukan bagian dari domain tujuan dan dapat menyesatkan.',
    });
  }

  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  const isIpv6 = host.includes(':');
  if (isIpv4 || isIpv6) {
    flags.push({
      code: 'ip',
      label: 'Alamat IP',
      reason: 'Tujuan berupa alamat IP langsung, bukan nama domain yang dapat dikenali.',
    });
  }

  if (host.split('.').some((label) => label.startsWith('xn--'))) {
    flags.push({
      code: 'punycode',
      label: 'Punycode',
      reason:
        'Domain memakai punycode (xn--), yang dapat dipakai untuk meniru huruf pada nama domain lain.',
    });
  }

  if (SHORTENERS.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
    flags.push({
      code: 'shortener',
      label: 'Pemendek tautan',
      reason:
        'Domain ini adalah layanan pemendek tautan, sehingga tujuan akhir tautan tidak terlihat dari alamat yang tertulis.',
    });
  }

  const path = parsed.pathname.toLowerCase().replace(/\/+$/, '');
  if (path.endsWith('.apk')) {
    flags.push({
      code: 'apk',
      label: 'Berkas .apk',
      reason:
        'Tautan mengarah ke berkas .apk (aplikasi Android). Memasang aplikasi dari tautan seperti ini berisiko tinggi.',
    });
  }

  if (!isIpv4 && !isIpv6 && !isOfficial(host)) {
    const labels = host.split('.').slice(0, -1);
    for (const label of labels) {
      const brand = matchBrand(label);
      if (brand) {
        flags.push({
          code: 'lookalike',
          label: 'Domain mirip layanan populer',
          reason: `Domain ini mirip dengan ${brand.name} (domain resmi: ${brand.official}), tetapi domain ini bukan domain resmi tersebut.`,
        });
        break;
      }
    }
  }

  return { ok: true, hostname: host, flags };
}
