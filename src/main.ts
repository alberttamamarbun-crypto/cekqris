import './style.css';
import { el, button, link } from './dom';
import { summarizeQris } from './format';
import { parseQris, type QrisData, type QrisResult } from './qris';
import { parseRoute, type Route } from './routes';
import { QrScanner } from './scanner';
import { IMAGE_ERROR } from './scanner-errors';
import { NO_FINDINGS_TEXT, analyzeUrl, isLikelyUrl } from './url-check';

const appRoot = document.getElementById('app');
if (!appRoot) {
  throw new Error('Elemen #app tidak ditemukan');
}
const root: HTMLElement = appRoot;

let lastScan: { raw: string; result: QrisResult } | null = null;
const scanner = new QrScanner('qr-reader');

const NAV_ITEMS: Array<{ route: Route; label: string; href: string }> = [
  { route: 'beranda', label: 'Beranda', href: '#/' },
  { route: 'tertipu', label: 'Sudah Terlanjur Tertipu', href: '#/tertipu' },
  { route: 'privasi', label: 'Privasi', href: '#/privasi' },
];

function navigate(hash: string): void {
  if (location.hash === hash) {
    render();
  } else {
    location.hash = hash;
  }
}

function handleDecodedText(text: string): void {
  lastScan = { raw: text, result: parseQris(text) };
  navigate('#/hasil');
}

function renderHeader(route: Route): HTMLElement {
  const header = el('header', undefined, 'site-header');
  const brand = link('CekQRIS', '#/', 'brand');
  const nav = el('nav', undefined, 'nav');
  nav.setAttribute('aria-label', 'Navigasi utama');

  for (const item of NAV_ITEMS) {
    const anchor = link(item.label, item.href, 'nav-link');
    if (item.route === route) {
      anchor.classList.add('active');
      anchor.setAttribute('aria-current', 'page');
    }
    nav.append(anchor);
  }

  header.append(brand, nav);
  return header;
}

function renderBeranda(main: HTMLElement): void {
  const hero = el('section', undefined, 'hero');
  hero.append(
    el('h1', 'CekQRIS'),
    el('p', 'Periksa isi kode QR sebelum Anda membayar atau membuka tautan.', 'lead')
  );

  const card = el('section', undefined, 'card');
  card.append(el('h2', 'Pindai Kode QR'));

  const reader = el('div', undefined, 'reader');
  reader.id = 'qr-reader';
  reader.hidden = true;

  const status = el('p', undefined, 'status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const actions = el('div', undefined, 'actions');
  const cameraBtn = button('Mulai Kamera', 'btn btn-primary', () => {
    void toggleCamera();
  });

  const fileInput = el('input', undefined, 'visually-hidden');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.tabIndex = -1;

  const uploadBtn = button('Unggah Gambar QR', 'btn', () => fileInput.click());

  actions.append(cameraBtn, uploadBtn);

  let cameraOn = false;
  let busy = false;

  function setStatus(message: string): void {
    status.textContent = message;
  }

  function updateButtons(): void {
    cameraBtn.textContent = cameraOn ? 'Hentikan Kamera' : 'Mulai Kamera';
    cameraBtn.disabled = busy;
    uploadBtn.disabled = busy;
  }

  function hideReader(): void {
    reader.classList.remove('active');
    reader.hidden = true;
  }

  async function stopCamera(message: string | null): Promise<void> {
    await scanner.stop();
    cameraOn = false;
    hideReader();
    if (reader.isConnected && message !== null) {
      setStatus(message);
    }
    updateButtons();
  }

  async function startCamera(): Promise<void> {
    if (busy) return;
    busy = true;
    updateButtons();
    reader.hidden = false;
    reader.classList.add('active');
    setStatus('Menunggu izin kamera...');

    const result = await scanner.start(handleDecodedText);
    busy = false;

    if (!reader.isConnected) return;

    if (!result.ok) {
      cameraOn = false;
      hideReader();
      if (!result.cancelled) {
        setStatus(result.error);
      }
      updateButtons();
      return;
    }

    cameraOn = true;
    setStatus('Arahkan kamera ke kode QR.');
    updateButtons();
  }

  async function toggleCamera(): Promise<void> {
    if (busy) return;
    if (cameraOn || scanner.isActive) {
      await stopCamera('Kamera dimatikan.');
    } else {
      await startCamera();
    }
  }

  async function processFile(file: File): Promise<void> {
    if (busy) return;
    if (!file.type.startsWith('image/')) {
      setStatus(IMAGE_ERROR);
      return;
    }

    busy = true;
    updateButtons();

    if (cameraOn || scanner.isActive) {
      await scanner.stop();
      cameraOn = false;
      hideReader();
    }

    setStatus('Memproses gambar...');
    const result = await scanner.scanFile(file);
    busy = false;

    if (!reader.isConnected) return;
    updateButtons();

    if (!result.ok) {
      setStatus(result.error);
      return;
    }

    setStatus('');
    handleDecodedText(result.text);
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) {
      void processFile(file);
    }
  });

  card.append(reader, actions, fileInput, status);
  main.append(hero, card);
}

function renderQrisResult(data: QrisData): HTMLElement {
  const summary = summarizeQris(data);
  const card = el('section', undefined, 'card');
  card.append(el('h2', 'Terdeteksi QRIS'));

  const list = el('dl', undefined, 'result-list');
  const rows: Array<[string, string]> = [
    ['Merchant', summary.merchant],
    ['Kota', summary.city],
    ['Nominal', summary.amount],
    ['Jenis', summary.type],
  ];

  for (const [label, value] of rows) {
    const row = el('div', undefined, 'result-row');
    row.append(el('dt', label), el('dd', value));
    list.append(row);
  }
  card.append(list);

  const question = el('section', undefined, 'question');
  question.append(el('h3', 'Apakah merchant dan nominal di atas sesuai dengan yang Anda maksud?'));

  const feedback = el('p', undefined, 'status');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const answers = el('div', undefined, 'actions');
  const yesBtn = button('Ya', 'btn btn-primary', () => {
    yesBtn.disabled = true;
    noBtn.disabled = true;
    feedback.textContent =
      'Cocokkan kembali nama merchant dan nominal di layar pembayaran sebelum Anda melanjutkan.';
  });
  const noBtn = button('Tidak', 'btn btn-danger', () => {
    yesBtn.disabled = true;
    noBtn.disabled = true;
    feedback.textContent =
      'Jangan lanjutkan pembayaran. Batalkan transaksi dan pindai ulang kode QR dari sumber yang Anda percaya.';
    question.append(link('Sudah Terlanjur Tertipu?', '#/tertipu', 'text-link'));
  });

  answers.append(yesBtn, noBtn);
  question.append(answers, feedback);
  card.append(question);

  return card;
}

function renderUrlCheck(card: HTMLElement, raw: string): void {
  if (!isLikelyUrl(raw)) return;

  card.append(el('h3', 'Pemeriksaan Tautan', 'section-title'));
  const outcome = analyzeUrl(raw);

  if (!outcome.ok) {
    card.append(el('p', outcome.error, 'status'));
    return;
  }

  if (outcome.flags.length === 0) {
    card.append(el('p', NO_FINDINGS_TEXT, 'none-found'));
    return;
  }

  const list = el('ul', undefined, 'flag-list');
  for (const flag of outcome.flags) {
    const item = el('li', undefined, 'flag-item');
    item.append(el('strong', flag.label), el('span', flag.reason, 'flag-reason'));
    list.append(item);
  }
  card.append(list);
}

function renderNonQris(raw: string, error: string): HTMLElement {
  const card = el('section', undefined, 'card');
  card.append(el('h2', 'Tidak Dikenali sebagai QRIS'), el('p', error, 'status'));

  renderUrlCheck(card, raw);

  card.append(
    el('p', 'Isi kode QR ditampilkan sebagai teks apa adanya:'),
    el('pre', raw, 'raw-text'),
    el('p', 'Tautan tidak dibuka otomatis.', 'hint')
  );
  return card;
}

function renderHasil(main: HTMLElement): void {
  main.append(el('h1', 'Hasil Pindai'));

  if (!lastScan) {
    const empty = el('section', undefined, 'card');
    empty.append(
      el('p', 'Belum ada kode QR yang dipindai.'),
      link('Kembali ke Beranda', '#/', 'btn btn-primary')
    );
    main.append(empty);
    return;
  }

  const { raw, result } = lastScan;
  main.append(result.ok ? renderQrisResult(result.data) : renderNonQris(raw, result.error));

  const actions = el('div', undefined, 'actions');
  actions.append(link('Pindai Lagi', '#/', 'btn btn-primary'));
  main.append(actions);
}

function renderTertipu(main: HTMLElement): void {
  main.append(el('h1', 'Sudah Terlanjur Tertipu'));
  const card = el('section', undefined, 'card');
  card.append(
    el('p', 'Jika Anda sudah terlanjur membayar atau mengirim data setelah memindai kode QR:')
  );

  const steps = el('ol', undefined, 'steps');
  for (const text of [
    'Hubungi bank atau e-wallet Anda melalui kontak resmi: aplikasi resmi, situs resmi, atau nomor layanan pelanggan yang tertera di aplikasi/kartu Anda. Jangan memakai nomor atau tautan yang tertera pada kode QR tersebut.',
    'Simpan bukti: tangkapan layar kode QR, riwayat transaksi, nama merchant, nominal, dan waktu transaksi.',
    'Ganti PIN dan password akun pembayaran Anda, terutama jika Anda sempat memasukkannya di halaman atau aplikasi yang mencurigakan.',
    'Laporkan ke bank atau e-wallet melalui kanal resminya, lalu laporkan juga ke OJK melalui iasc.ojk.go.id.',
    'Jangan memberikan kode OTP, PIN, atau data pribadi kepada siapa pun.',
  ]) {
    steps.append(el('li', text));
  }
  card.append(steps);

  const reportLink = link('Buka iasc.ojk.go.id', 'https://iasc.ojk.go.id', 'btn');
  reportLink.target = '_blank';
  reportLink.rel = 'noopener noreferrer';
  const actions = el('div', undefined, 'actions');
  actions.append(reportLink);
  card.append(actions);

  main.append(card);
}

function renderPrivasi(main: HTMLElement): void {
  main.append(el('h1', 'Privasi'));
  const card = el('section', undefined, 'card');
  const points = [
    'Pemrosesan kode QR dilakukan di browser Anda. Gambar yang diunggah dan hasil pindai kamera tidak dikirim ke server.',
    'Kamera hanya digunakan saat Anda menekan tombol mulai kamera, dan dimatikan setelah kode QR terbaca atau saat Anda berpindah halaman.',
    'CekQRIS tidak menyimpan riwayat pindai. Hasil hanya tersimpan sementara di halaman ini sampai Anda memindai kode QR lain atau menutup halaman.',
  ];
  const list = el('ul', undefined, 'steps');
  for (const text of points) {
    list.append(el('li', text));
  }
  card.append(list);
  main.append(card);
}

function render(): void {
  const route = parseRoute(location.hash);
  if (route !== 'beranda') {
    void scanner.stop();
  }

  const shell = el('div', undefined, 'shell');
  const main = el('main', undefined, 'main');

  switch (route) {
    case 'beranda':
      renderBeranda(main);
      break;
    case 'hasil':
      renderHasil(main);
      break;
    case 'tertipu':
      renderTertipu(main);
      break;
    case 'privasi':
      renderPrivasi(main);
      break;
  }

  const footer = el(
    'footer',
    'Hasil pemeriksaan hanya berdasarkan isi data kode QR yang dipindai.',
    'site-footer'
  );

  shell.append(renderHeader(route), main, footer);
  root.replaceChildren(shell);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
window.addEventListener('pagehide', () => {
  void scanner.stop();
});

render();
