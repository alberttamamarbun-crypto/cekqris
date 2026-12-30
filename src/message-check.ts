import { analyzeUrl, isLikelyUrl, type UrlFlagCode } from './url-check';

export type MessageFlagCode = 'urgency' | 'prize' | 'credential' | 'apk' | 'link';

export interface MessageFinding {
  code: MessageFlagCode | UrlFlagCode;
  label: string;
  reason: string;
}

export type MessageCheckOutcome =
  | { ok: true; flags: MessageFinding[] }
  | { ok: false; error: string };

export const MESSAGE_EMPTY_ERROR = 'Tempel pesan terlebih dahulu untuk diperiksa.';

export const MESSAGE_NO_FINDINGS_TEXT =
  'Tidak ditemukan tanda-tanda pada aturan pemeriksaan ini. Itu belum berarti pesan tersebut bebas risiko; tetap periksa pengirim dan tujuan tautannya sebelum bertindak.';

const URGENCY_PATTERNS: RegExp[] = [
  /\b(?:segera|buruan|cepat|cepet|sekarang juga|langsung)\b[^.?!\n]{0,40}\b(?:transfer|bayar|membayar|aktivasi|verifikasi|konfirmasi|klik|buka|klaim|batalkan|blokir|perbarui)\b/i,
  /\b(?:transfer|bayar|membayar|klik|buka|klaim|aktivasi|verifikasi|konfirmasi|blokir)\b[^.?!\n]{0,25}\b(?:segera|buruan|sekarang juga|cepat|cepet)\b/i,
  /\b(?:akun|rekening|kartu|dompet|paket|pesanan|layanan)\b[^.?!\n]{0,40}\b(?:diblokir|dibekukan|ditangguhkan|dibatalkan|hangus|kedaluwarsa)\b/i,
  /\b(?:batas waktu|batas akhir|sebelum pukul|hanya berlaku|kesempatan terakhir)\b[^.?!\n]{0,40}\b(?:transfer|bayar|klaim|aktivasi|verifikasi|konfirmasi|akun|hadiah|bonus)\b/i,
  /\b(?:jangan bilang|jangan beri tahu|jangan katakan)\b/i,
];

const PRIZE_PATTERNS: RegExp[] = [
  /\b(?:selamat|kongrats)\b[^\n]{0,40}\b(?:menang|memenangkan|mendapat|mendapatkan|memperoleh|beruntung|terpilih|hadiah|bonus)\b/i,
  /\b(?:anda|kamu)\b[^.?!\n]{0,20}\b(?:terpilih|beruntung)\b[^.?!\n]{0,30}\b(?:menang|mendapat|mendapatkan|menerima|hadiah|bonus|voucher|saldo)\b/i,
  /\b(?:menang|memenangkan)\b[^.?!\n]{0,30}\b(?:hadiah|undian|giveaway|saldo|voucher|bonus|uang|iphone|ponsel)\b/i,
  /\b(?:klaim|ambil|tukar)\b[^.?!\n]{0,30}\b(?:hadiah|bonus|voucher|reward|saldo gratis|hadiah uang)\b/i,
  /\b(?:hadiah|bonus|voucher|reward)\b[^.?!\n]{0,25}\b(?:gratis|menanti|menunggu|diklaim)\b/i,
];

const SECRET_WORDS = /\b(?:otp|pin|password|kata sandi|kode verifikasi|kode akses|kode rahasia)\b/g;
const REQUEST_VERBS =
  /\b(?:kirim|kirimkan|beri|berikan|bagikan|sebutkan|kasih|minta|meminta|diminta|tulis|tuliskan|balas|forward|teruskan|masukkan|infokan|sebut|butuh|perlu|konfirmasi|konfirmasikan)\b/;
const NEGATION_WORDS = /\b(?:jangan|tidak|gak|nggak|tak)\b/;

const URL_PATTERN = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
const APK_PATTERN = /\.apk\b/i;
const INSTALL_PATTERN =
  /\b(?:instal|install|pasang)\b[^.?!\n]{0,30}\b(?:aplikasi|apk)\b[^.?!\n]{0,30}\b(?:link|tautan|pesan ini|di bawah|berikut|ini)\b/i;

function matchesAny(patterns: RegExp[], text: string): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function extractUrls(text: string): string[] {
  const urls: string[] = [];
  const matches = text.match(URL_PATTERN) ?? [];
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;:!?)\]}]+$/g, '');
    if (cleaned && !urls.includes(cleaned)) {
      urls.push(cleaned);
    }
  }
  return urls;
}

function sentenceStartBefore(text: string, index: number): number {
  const boundaries = ['.', '!', '?', '\n'];
  let start = -1;
  for (const boundary of boundaries) {
    const found = text.lastIndexOf(boundary, index - 1);
    if (found > start) start = found;
  }
  return start + 1;
}

function asksForSecret(text: string): boolean {
  const lower = text.toLowerCase();
  SECRET_WORDS.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = SECRET_WORDS.exec(lower)) !== null) {
    const beforeSentence = lower.slice(sentenceStartBefore(lower, match.index), match.index);
    if (NEGATION_WORDS.test(beforeSentence)) continue;

    const before = lower.slice(Math.max(0, match.index - 48), match.index);
    const afterEnd = match.index + match[0].length;
    const after = lower.slice(afterEnd, afterEnd + 40);

    const beforeRequest = REQUEST_VERBS.test(before);
    const afterRequest = !NEGATION_WORDS.test(after) && REQUEST_VERBS.test(after);
    if (beforeRequest || afterRequest) return true;
  }
  return false;
}

export function checkMessage(text: string): MessageCheckOutcome {
  const trimmed = text.trim();
  if (!trimmed) {
    return { ok: false, error: MESSAGE_EMPTY_ERROR };
  }

  const flags: MessageFinding[] = [];

  if (matchesAny(URGENCY_PATTERNS, trimmed)) {
    flags.push({
      code: 'urgency',
      label: 'Mendesak atau mengancam',
      reason:
        'Pesan memakai kata mendesak, ancaman pemblokiran, atau batas waktu untuk membuat Anda cepat bertindak tanpa memeriksa ulang.',
    });
  }

  if (matchesAny(PRIZE_PATTERNS, trimmed)) {
    flags.push({
      code: 'prize',
      label: 'Janji hadiah atau keuntungan',
      reason:
        'Pesan menawarkan hadiah, bonus, atau keuntungan lain yang perlu diklaim. Tawaran seperti ini sering dipakai untuk memancing korban membuka tautan atau mengirim data.',
    });
  }

  if (asksForSecret(trimmed)) {
    flags.push({
      code: 'credential',
      label: 'Meminta OTP, PIN, atau kata sandi',
      reason:
        'Pesan meminta kode OTP, PIN, atau kata sandi. Kode dan PIN rahasia tidak perlu diberikan kepada siapa pun, termasuk yang mengaku petugas resmi.',
    });
  }

  if (APK_PATTERN.test(trimmed)) {
    flags.push({
      code: 'apk',
      label: 'Berkas .apk',
      reason:
        'Pesan menyebut berkas .apk (aplikasi Android). Memasang aplikasi dari berkas seperti ini berisiko tinggi.',
    });
  } else if (INSTALL_PATTERN.test(trimmed)) {
    flags.push({
      code: 'apk',
      label: 'Permintaan memasang aplikasi',
      reason:
        'Pesan meminta Anda memasang aplikasi dari tautan atau pesan. Memasang aplikasi di luar toko resmi berisiko tinggi.',
    });
  }

  for (const url of extractUrls(trimmed)) {
    flags.push({
      code: 'link',
      label: 'Tautan dalam pesan',
      reason: `Pesan memuat tautan ${url}. Periksa alamat tujuannya sebelum membuka.`,
    });
    if (!isLikelyUrl(url)) continue;
    const outcome = analyzeUrl(url);
    if (!outcome.ok) continue;
    for (const flag of outcome.flags) {
      flags.push({
        code: flag.code,
        label: flag.label,
        reason: `Pada tautan ${url}: ${flag.reason}`,
      });
    }
  }

  return { ok: true, flags };
}
