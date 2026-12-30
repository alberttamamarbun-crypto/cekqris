import './style.css';
import { el, button, link, icon, qrIllustration } from './dom';
import type { IconName } from './dom';
import { canTilt, isTiltPointer, tiltFromPoint } from './tilt';
import { markTransitionSupport, runPageTransition, setupReveal } from './motion';
import { summarizeQris } from './format';
import { parseQris, type QrisData, type QrisResult } from './qris';
import { parseRoute, type Route } from './routes';
import { QrScanner } from './scanner';
import { IMAGE_ERROR } from './scanner-errors';
import { NO_FINDINGS_TEXT, analyzeUrl, isLikelyUrl } from './url-check';
import type { UrlFlagCode } from './url-check';
import { MESSAGE_NO_FINDINGS_TEXT, checkMessage } from './message-check';
import type { MessageFlagCode } from './message-check';
import { INCIDENTS, buildChronology, getIncident } from './incident';
import type { IncidentKind } from './incident';

const appRoot = document.getElementById('app');
if (!appRoot) {
  throw new Error('Elemen #app tidak ditemukan');
}
const root: HTMLElement = appRoot;

let lastScan: { raw: string; result: QrisResult } | null = null;
const scanner = new QrScanner('qr-reader');

type ThemePreference = 'light' | 'dark' | null;
const THEME_STORAGE_KEY = 'cekqris-theme';

function readThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : null;
  } catch {
    return null;
  }
}

let themePreference: ThemePreference = readThemePreference();

function prefersDark(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

function effectiveTheme(): 'light' | 'dark' {
  return themePreference ?? (prefersDark() ? 'dark' : 'light');
}

function applyThemePreference(): void {
  if (themePreference) {
    document.documentElement.dataset.theme = themePreference;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

applyThemePreference();

function initTilt(scope: HTMLElement): void {
  if (typeof window.matchMedia !== 'function') return;
  const enabled = canTilt(
    window.matchMedia('(hover: hover)').matches,
    window.matchMedia('(pointer: fine)').matches,
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  if (!enabled) return;

  for (const card of scope.querySelectorAll<HTMLElement>('[data-tilt]')) {
    let frame = 0;
    let angles = { x: 0, y: 0 };

    const apply = (): void => {
      frame = 0;
      card.style.setProperty('--tilt-rx', `${angles.x}deg`);
      card.style.setProperty('--tilt-ry', `${angles.y}deg`);
      card.classList.add('is-tilting');
    };

    card.addEventListener('pointermove', (event) => {
      if (!isTiltPointer(event.pointerType)) return;
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      angles = tiltFromPoint(
        (event.clientX - rect.left) / rect.width,
        (event.clientY - rect.top) / rect.height
      );
      if (!frame) {
        frame = requestAnimationFrame(apply);
      }
    });

    const reset = (): void => {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      card.classList.remove('is-tilting');
      card.style.removeProperty('--tilt-rx');
      card.style.removeProperty('--tilt-ry');
    };

    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointercancel', reset);
  }
}

const NAV_ITEMS: Array<{ route: Route; label: string; href: string }> = [
  { route: 'beranda', label: 'Beranda', href: '#/' },
  { route: 'pesan', label: 'Cek Pesan', href: '#/pesan' },
  { route: 'tertipu', label: 'Sudah terlanjur tertipu', href: '#/tertipu' },
  { route: 'privasi', label: 'Privasi', href: '#/privasi' },
];

const FLAG_ICONS: Record<UrlFlagCode | MessageFlagCode, IconName> = {
  http: 'lockOpen',
  userinfo: 'at',
  ip: 'network',
  punycode: 'globe',
  shortener: 'link',
  apk: 'package',
  lookalike: 'searchAlert',
  urgency: 'alert',
  prize: 'info',
  credential: 'lockOpen',
  link: 'link',
};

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

  const brand = link('', '#/', 'brand');
  const mark = el('span', undefined, 'brand-mark');
  mark.append(icon('qr'));
  brand.append(mark, el('span', 'CekQRIS', 'brand-text'));

  const themeBtn = el('button', undefined, 'theme-toggle');
  themeBtn.type = 'button';
  const syncThemeButton = (): void => {
    const dark = effectiveTheme() === 'dark';
    themeBtn.replaceChildren(icon(dark ? 'sun' : 'moon'));
    const label = dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.title = label;
  };
  themeBtn.addEventListener('click', () => {
    themePreference = effectiveTheme() === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
    }
    applyThemePreference();
    syncThemeButton();
  });
  syncThemeButton();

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

  header.append(brand, themeBtn, nav);
  return header;
}

function renderBeranda(main: HTMLElement): void {
  const layout = el('div', undefined, 'home-layout');

  const hero = el('section', undefined, 'hero scan-frame');
  const heroCopy = el('div', undefined, 'hero-copy');
  heroCopy.append(
    el('h1', 'Cek isi kode QR sebelum membayar.'),
    el(
      'p',
      'Pindai kamera atau unggah gambar QR, lalu cocokkan merchant dan nominal sebelum melanjutkan pembayaran.',
      'lead'
    )
  );

  const heroVisual = el('div', undefined, 'hero-visual');
  heroVisual.setAttribute('aria-hidden', 'true');
  const phone = el('div', undefined, 'phone');
  const phoneScreen = el('div', undefined, 'phone-screen');
  phoneScreen.append(qrIllustration(), el('div', undefined, 'scan-line'));
  phone.append(phoneScreen);
  heroVisual.append(phone);
  hero.append(heroCopy, heroVisual);

  const card = el('section', undefined, 'card scan-card');
  card.dataset.tilt = '';
  const cardTitle = el('h2', 'Pindai kode QR');

  const reader = el('div', undefined, 'reader');
  reader.id = 'qr-reader';
  reader.hidden = true;

  const status = el('p', undefined, 'status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const actions = el('div', undefined, 'actions scan-actions');
  const cameraBtn = el('button', undefined, 'btn btn-primary btn-lg btn-block');
  cameraBtn.type = 'button';
  const cameraIcon = el('span', undefined, 'btn-icon');
  cameraIcon.append(icon('qr'));
  const cameraLabel = el('span', 'Pindai kode QR');
  cameraBtn.append(cameraIcon, cameraLabel);
  cameraBtn.addEventListener('click', () => {
    void toggleCamera();
  });

  const fileInput = el('input', undefined, 'visually-hidden');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.tabIndex = -1;

  const uploadBtn = el('button', undefined, 'btn btn-block');
  uploadBtn.type = 'button';
  const uploadIcon = el('span', undefined, 'btn-icon');
  uploadIcon.append(icon('upload'));
  uploadBtn.append(uploadIcon, el('span', 'Unggah gambar QR'));
  uploadBtn.addEventListener('click', () => fileInput.click());

  actions.append(cameraBtn, uploadBtn);

  let cameraOn = false;
  let busy = false;

  function setStatus(message: string): void {
    status.textContent = message;
  }

  function updateButtons(): void {
    cameraLabel.textContent = cameraOn ? 'Hentikan kamera' : 'Pindai kode QR';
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

  card.append(
    cardTitle,
    reader,
    actions,
    fileInput,
    status,
    el('p', 'Pemindaian berjalan di browser Anda.', 'hint')
  );

  const stepsSection = el('section', undefined, 'steps-section');
  stepsSection.dataset.tilt = '';
  stepsSection.append(el('h2', 'Cara pakai'));
  const steps = el('ol', undefined, 'steps');
  steps.dataset.reveal = '';
  const stepItems: Array<[string, string]> = [
    ['Pindai kode QR', 'Arahkan kamera ke kode QR atau unggah gambar QR.'],
    ['Cocokkan isinya', 'Periksa nama merchant, kota, dan nominal yang tampil.'],
    ['Putuskan', 'Batalkan jika merchant atau nominal tidak sesuai dengan yang Anda maksud.'],
  ];
  for (const [lead, text] of stepItems) {
    const item = el('li');
    const body = el('span', undefined, 'step-body');
    body.append(el('strong', lead), el('span', text, 'step-desc'));
    item.append(body);
    steps.append(item);
  }
  stepsSection.append(steps);

  const modusSection = el('section', undefined, 'info-section awareness-section');
  modusSection.dataset.reveal = '';
  modusSection.setAttribute('aria-labelledby', 'modus-title');
  const modusTitle = el('h2', 'Modus yang perlu diwaspadai');
  modusTitle.id = 'modus-title';
  modusSection.append(
    modusTitle,
    el(
      'p',
      'Ciri yang sering muncul pada kode QR atau tautan yang dirancang untuk menipu.',
      'section-lead'
    )
  );
  const modusList = el('ul', undefined, 'modus-list');
  const modusItems: Array<{ icon: IconName; title: string; text: string }> = [
    {
      icon: 'searchAlert',
      title: 'Domain mirip layanan resmi',
      text: 'Nama bank atau e-wallet populer ditiru dengan variasi angka, salah ketik, atau punycode.',
    },
    {
      icon: 'link',
      title: 'Pemendek tautan',
      text: 'Alamat seperti bit.ly menyembunyikan halaman tujuan sampai tautan dibuka.',
    },
    {
      icon: 'package',
      title: 'Berkas .apk',
      text: 'Tautan yang berakhir .apk mengarah ke pemasangan aplikasi Android di luar toko resmi.',
    },
    {
      icon: 'lockOpen',
      title: 'Halaman HTTP',
      text: 'Tautan http:// tidak mengenkripsi isi halaman yang dibuka.',
    },
    {
      icon: 'qr',
      title: 'QR ditempeli stiker',
      text: 'Kode milik merchant bisa ditutup stiker lain. Cocokkan nama merchant dan nominal sebelum membayar.',
    },
    {
      icon: 'at',
      title: 'Tanda @ sebelum domain',
      text: 'Teks sebelum @ bukan bagian dari domain tujuan dan bisa menyesatkan.',
    },
  ];
  for (const item of modusItems) {
    const modusItem = el('li', undefined, 'modus-item');
    const modusIcon = el('span', undefined, 'modus-icon');
    modusIcon.append(icon(item.icon));
    const modusBody = el('div', undefined, 'modus-body');
    modusBody.append(el('strong', item.title), el('span', item.text, 'modus-text'));
    modusItem.append(modusIcon, modusBody);
    modusList.append(modusItem);
  }
  modusSection.append(modusList);

  const faqSection = el('section', undefined, 'info-section faq-section');
  faqSection.dataset.reveal = '';
  faqSection.setAttribute('aria-labelledby', 'faq-title');
  const faqTitle = el('h2', 'Pertanyaan singkat');
  faqTitle.id = 'faq-title';
  faqSection.append(faqTitle);
  const faqList = el('div', undefined, 'faq-list');
  const faqItems: Array<[string, string]> = [
    [
      'Apa yang diperiksa CekQRIS?',
      'CekQRIS membaca isi kode QR di browser, mencocokkan format QRIS, lalu memeriksa pola tautan tanpa membukanya.',
    ],
    [
      'Apakah merchant diverifikasi ke bank atau e-wallet?',
      'Tidak. Hasil hanya berdasarkan data yang tertulis di kode QR; CekQRIS tidak menghubungi penyelenggara QRIS, bank, atau e-wallet.',
    ],
    [
      'Bagaimana jika tautan tidak memiliki tanda mencurigakan?',
      'Itu belum tentu berarti tautan bebas risiko. Tetap periksa tujuan sebelum membuka atau membayar.',
    ],
    [
      'Apakah gambar atau hasil pindai dikirim ke server?',
      'Tidak. Pemindaian berjalan di browser dan riwayat tidak disimpan setelah halaman ditutup.',
    ],
    [
      'Apa syarat memakai kamera?',
      'Halaman harus dibuka melalui HTTPS atau localhost dan Anda perlu memberi izin kamera di browser.',
    ],
  ];
  for (const [question, answer] of faqItems) {
    const details = el('details', undefined, 'faq-item');
    details.append(el('summary', question), el('p', answer));
    faqList.append(details);
  }
  faqSection.append(faqList);

  layout.append(hero, card, stepsSection, modusSection, faqSection);
  main.append(layout);
}

function renderQrisResult(data: QrisData): HTMLElement {
  const summary = summarizeQris(data);
  const card = el('section', undefined, 'card receipt result-reveal');
  card.dataset.tilt = '';

  const title = el('h2', 'Terdeteksi QRIS', 'receipt-title');
  const titleIcon = el('span', undefined, 'receipt-title-icon');
  titleIcon.append(icon('qr'));
  title.prepend(titleIcon);

  const fields = el('dl', undefined, 'receipt-fields');
  const addField = (
    list: HTMLElement,
    label: string,
    value: string,
    modifier?: string
  ): void => {
    const row = el('div', undefined, modifier ? `field ${modifier}` : 'field');
    row.append(el('dt', label), el('dd', value));
    list.append(row);
  };

  addField(fields, 'Merchant', summary.merchant, 'field--merchant');
  addField(fields, 'Kota', summary.city);
  addField(fields, 'Jenis', summary.type);

  const tear = el('div', undefined, 'tear');
  tear.setAttribute('aria-hidden', 'true');

  const amountFields = el('dl', undefined, 'receipt-fields');
  addField(amountFields, 'Nominal', summary.amount, 'field--amount');

  const question = el('section', undefined, 'question');
  question.append(el('h3', 'Apakah merchant dan nominal di atas sesuai dengan yang Anda maksud?'));

  const feedback = el('p', undefined, 'status');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');

  const answers = el('div', undefined, 'actions question-actions');
  const yesBtn = button('Ya', 'btn btn-primary', () => {
    yesBtn.disabled = true;
    noBtn.disabled = true;
    feedback.textContent =
      'Cocokkan kembali nama merchant dan nominal di layar pembayaran sebelum Anda melanjutkan.';
  });
  yesBtn.prepend(icon('check'));
  const noBtn = button('Tidak', 'btn btn-danger', () => {
    yesBtn.disabled = true;
    noBtn.disabled = true;
    feedback.textContent =
      'Jangan lanjutkan pembayaran. Batalkan transaksi dan pindai ulang kode QR dari sumber yang Anda percaya.';
    question.append(link('Sudah terlanjur tertipu?', '#/tertipu', 'text-link'));
  });
  noBtn.prepend(icon('x'));

  answers.append(yesBtn, noBtn);
  question.append(answers, feedback);
  card.append(title, fields, tear, amountFields, question);

  return card;
}

function renderUrlCheck(card: HTMLElement, raw: string): void {
  if (!isLikelyUrl(raw)) return;

  card.append(el('h3', 'Pemeriksaan tautan', 'section-title'));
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
    const iconWrap = el('span', undefined, 'flag-icon');
    iconWrap.append(icon(FLAG_ICONS[flag.code]));
    const body = el('div', undefined, 'flag-body');
    body.append(el('strong', flag.label), el('span', flag.reason, 'flag-reason'));
    item.append(iconWrap, body);
    list.append(item);
  }
  card.append(list);
}

function renderNonQris(raw: string, error: string): HTMLElement {
  const card = el('section', undefined, 'card warning-card result-reveal');
  card.dataset.tilt = '';
  const banner = el('div', undefined, 'alert-banner');
  banner.append(icon('alert', 'alert-icon'), el('h2', 'Tidak dikenali sebagai QRIS', 'alert-title'));
  card.append(banner, el('p', error, 'status'));

  renderUrlCheck(card, raw);

  card.append(
    el('p', 'Isi kode QR ditampilkan sebagai teks apa adanya:', 'field-label'),
    el('pre', raw, 'raw-text'),
    el('p', 'Tautan tidak dibuka otomatis.', 'hint')
  );
  return card;
}

function renderHasil(main: HTMLElement): void {
  main.append(el('h1', 'Hasil pindai'));

  if (!lastScan) {
    const empty = el('section', undefined, 'card empty-card result-reveal');
    empty.dataset.tilt = '';
    const emptyIcon = el('div', undefined, 'empty-icon');
    emptyIcon.append(icon('qr'));
    empty.append(
      emptyIcon,
      el('p', 'Belum ada kode QR yang dipindai.'),
      link('Kembali ke beranda', '#/', 'btn btn-primary')
    );
    main.append(empty);
    return;
  }

  const { raw, result } = lastScan;
  main.append(result.ok ? renderQrisResult(result.data) : renderNonQris(raw, result.error));

  const actions = el('div', undefined, 'actions result-actions');
  actions.append(link('Pindai lagi', '#/', 'btn btn-primary'));
  main.append(actions);
}

function renderPesan(main: HTMLElement): void {
  main.append(el('h1', 'Cek Pesan'));

  const card = el('section', undefined, 'card prose-card');
  card.dataset.tilt = '';

  const label = el('label', 'Tempel pesan WhatsApp atau SMS', 'field-label message-label');
  label.htmlFor = 'message-text';

  const input = el('textarea', undefined, 'message-input');
  input.id = 'message-text';
  input.rows = 6;
  input.spellcheck = false;
  input.placeholder = 'Tempel teks pesan di sini...';

  const results = el('div', undefined, 'message-results');
  results.setAttribute('aria-live', 'polite');

  const actions = el('div', undefined, 'actions');
  const checkBtn = button('Periksa pesan', 'btn btn-primary', () => {
    renderMessageFindings(results, input.value);
  });
  const clearBtn = button('Kosongkan', 'btn', () => {
    input.value = '';
    results.replaceChildren();
    input.focus();
  });
  actions.append(checkBtn, clearBtn);

  const hint = el(
    'p',
    'Pemeriksaan berjalan di browser Anda. Pesan tidak disimpan dan tidak dikirim ke server.',
    'hint'
  );

  card.append(label, input, actions, hint, results);
  main.append(card);
}

function renderMessageFindings(container: HTMLElement, text: string): void {
  const outcome = checkMessage(text);
  container.replaceChildren();

  if (!outcome.ok) {
    container.append(el('p', outcome.error, 'status'));
    return;
  }

  if (outcome.flags.length === 0) {
    container.append(el('p', MESSAGE_NO_FINDINGS_TEXT, 'none-found'));
    return;
  }

  container.append(el('p', 'Tanda yang ditemukan:', 'result-summary'));
  const list = el('ul', undefined, 'flag-list');
  for (const flag of outcome.flags) {
    const item = el('li', undefined, 'flag-item');
    const iconWrap = el('span', undefined, 'flag-icon');
    iconWrap.append(icon(FLAG_ICONS[flag.code]));
    const body = el('div', undefined, 'flag-body');
    body.append(el('strong', flag.label), el('span', flag.reason, 'flag-reason'));
    item.append(iconWrap, body);
    list.append(item);
  }
  container.append(list);
}

function renderTertipu(main: HTMLElement): void {
  main.append(el('h1', 'Sudah terlanjur tertipu'));

  let selected: IncidentKind = 'link';

  const card = el('section', undefined, 'card prose-card');
  card.dataset.tilt = '';
  card.append(
    el(
      'p',
      'Pilih kejadian yang Anda alami. Langkah darurat di bawah disusun untuk kejadian tersebut dan hanya ditampilkan di perangkat ini.'
    )
  );

  const fieldset = el('fieldset', undefined, 'incident-picker');
  fieldset.append(el('legend', 'Kejadian yang dialami'));
  const options = el('div', undefined, 'incident-options');
  const optionLabels = new Map<IncidentKind, HTMLElement>();
  for (const incident of INCIDENTS) {
    const option = el('label', undefined, 'incident-option');
    const radio = el('input');
    radio.type = 'radio';
    radio.name = 'incident';
    radio.value = incident.kind;
    radio.checked = incident.kind === selected;
    option.classList.toggle('is-selected', radio.checked);
    option.append(radio, el('span', incident.label));
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      selected = incident.kind;
      for (const [kind, node] of optionLabels) {
        node.classList.toggle('is-selected', kind === selected);
      }
      updateIncident();
    });
    optionLabels.set(incident.kind, option);
    options.append(option);
  }
  fieldset.append(options);

  const summary = el('p', undefined, 'incident-summary');
  const steps = el('ol', undefined, 'steps');
  const emergency = el('div', undefined, 'incident-emergency');
  emergency.append(el('h2', 'Langkah darurat', 'incident-title'), summary, steps);

  const reportLink = link('Buka iasc.ojk.go.id', 'https://iasc.ojk.go.id', 'btn');
  reportLink.target = '_blank';
  reportLink.rel = 'noopener noreferrer';
  const actions = el('div', undefined, 'actions');
  actions.append(reportLink);

  card.append(fieldset, emergency, actions);

  const draftCard = el('section', undefined, 'card prose-card');
  draftCard.dataset.tilt = '';
  draftCard.append(
    el('h2', 'Draf kronologi'),
    el(
      'p',
      'Isi bagian dalam tanda kurung siku, lalu salin draf untuk laporan ke bank, e-wallet, atau polisi. Draf tidak disimpan dan tidak dikirim ke mana pun.',
      'section-lead'
    )
  );

  const draft = el('textarea', undefined, 'chronology-draft');
  draft.rows = 10;
  draft.spellcheck = false;
  draft.setAttribute('aria-label', 'Draf kronologi kejadian');

  const copyStatus = el('p', undefined, 'status');
  copyStatus.setAttribute('role', 'status');
  copyStatus.setAttribute('aria-live', 'polite');

  const copyBtn = button('Salin draf kronologi', 'btn btn-primary', () => {
    void copyDraft();
  });
  const copyActions = el('div', undefined, 'actions');
  copyActions.append(copyBtn);

  draftCard.append(draft, copyActions, copyStatus);

  function updateIncident(): void {
    const incident = getIncident(selected);
    summary.textContent = incident.summary;
    steps.replaceChildren();
    for (const text of incident.steps) {
      steps.append(el('li', text));
    }
    draft.value = buildChronology(selected);
    copyStatus.textContent = '';
  }

  async function copyDraft(): Promise<void> {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('clipboard');
      }
      await navigator.clipboard.writeText(draft.value);
      copyStatus.textContent = 'Draf kronologi disalin ke papan klip.';
    } catch {
      draft.focus();
      draft.select();
      copyStatus.textContent =
        'Penyalinan otomatis tidak tersedia. Draf sudah dipilih; salin manual dari kotak teks.';
    }
  }

  updateIncident();
  main.append(card, draftCard);
}

function renderPrivasi(main: HTMLElement): void {
  main.append(el('h1', 'Privasi'));
  const card = el('section', undefined, 'card prose-card');
  card.dataset.tilt = '';
  const points = [
    'Pemrosesan kode QR dilakukan di browser Anda. Gambar yang diunggah dan hasil pindai kamera tidak dikirim ke server.',
    'Kamera hanya digunakan saat Anda menekan tombol pindai, dan dimatikan setelah kode QR terbaca atau saat Anda berpindah halaman.',
    'CekQRIS tidak menyimpan riwayat pindai. Hasil hanya tersimpan sementara di halaman ini sampai Anda memindai kode QR lain atau menutup halaman.',
    'Teks pesan yang ditempel di halaman Cek Pesan diperiksa di browser Anda dan tidak dikirim atau disimpan di mana pun.',
    'Pilihan kejadian dan draf kronologi di halaman Sudah Terlanjur Tertipu hanya berada di memori halaman dan tidak disimpan. Draf baru disalin ke papan klip perangkat saat Anda menekan tombol salin.',
    'Preferensi tema terang atau gelap disimpan di localStorage browser Anda agar tidak perlu dipilih ulang. Nilai ini hanya dibaca di perangkat Anda dan tidak dikirim ke mana pun.',
  ];
  const list = el('ul', undefined, 'info-list');
  for (const text of points) {
    list.append(el('li', text));
  }
  card.append(list);
  main.append(card);
}

function renderRoute(): void {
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
    case 'pesan':
      renderPesan(main);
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
    'Hasil pemeriksaan hanya berdasarkan data yang Anda berikan dan tidak menggantikan verifikasi resmi.',
    'site-footer'
  );

  shell.append(renderHeader(route), main, footer);
  root.replaceChildren(shell);
  initTilt(shell);
  setupReveal(shell);
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
}

function render(): void {
  runPageTransition(renderRoute);
}

window.addEventListener('hashchange', render);
window.addEventListener('pagehide', () => {
  void scanner.stop();
});

markTransitionSupport();
render();
