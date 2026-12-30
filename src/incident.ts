export type IncidentKind = 'link' | 'apk' | 'otp' | 'transfer';

export interface Incident {
  kind: IncidentKind;
  label: string;
  summary: string;
  steps: string[];
  chronology: string[];
}

export const INCIDENTS: Incident[] = [
  {
    kind: 'link',
    label: 'Klik tautan',
    summary: 'Anda membuka tautan dari pesan atau kode QR dan mungkin memasukkan data di halaman tersebut.',
    steps: [
      'Tutup halaman tautan tersebut dan jangan masukkan data apa pun lagi.',
      'Jika sempat mengisi kata sandi, PIN, OTP, atau data kartu, segera ganti kata sandi dan PIN dari aplikasi resmi.',
      'Hubungi bank atau e-wallet melalui kontak resmi di aplikasi resmi, situs resmi, atau nomor layanan pelanggan di kartu Anda. Jangan memakai nomor atau tautan dari pesan tersebut.',
      'Periksa riwayat transaksi dan aktifkan notifikasi transaksi.',
      'Simpan tangkapan layar tautan, halaman, waktu, dan bukti transaksi.',
      'Laporkan ke bank atau e-wallet dan ke OJK melalui iasc.ojk.go.id.',
    ],
    chronology: [
      'Saya membuka tautan [isi tautan] yang saya terima dari [isi nama atau nomor pengirim] pada [tanggal dan jam].',
      'Di halaman tersebut saya [mengisi/tidak mengisi] data: [jelaskan data yang dimasukkan].',
    ],
  },
  {
    kind: 'apk',
    label: 'Pasang APK',
    summary: 'Anda memasang berkas .apk atau aplikasi Android dari tautan yang mencurigakan.',
    steps: [
      'Putuskan sambungan internet perangkat agar aplikasi tidak dapat mengirim data.',
      'Hapus aplikasi tersebut melalui Pengaturan > Aplikasi. Jika tidak bisa dihapus, aktifkan mode pesawat dan minta bantuan layanan resmi perangkat.',
      'Jangan buka aplikasi mobile banking atau dompet digital dari perangkat itu sampai yakin aplikasi sudah terhapus; gunakan perangkat lain untuk mengganti kata sandi dan PIN.',
      'Periksa riwayat transaksi dan izin aplikasi yang mungkin terbuka (SMS, kontak, aksesibilitas).',
      'Simpan tangkapan layar pesan, nama berkas .apk, dan bukti transaksi.',
      'Hubungi bank atau e-wallet melalui kontak resmi, lalu laporkan ke OJK melalui iasc.ojk.go.id.',
    ],
    chronology: [
      'Saya memasang berkas [nama berkas .apk] dari tautan [isi tautan] pada [tanggal dan jam].',
      'Aplikasi tersebut meminta izin: [sebutkan izin yang diberikan].',
    ],
  },
  {
    kind: 'otp',
    label: 'Beri OTP',
    summary: 'Anda memberikan kode OTP, PIN, atau kata sandi kepada orang lain.',
    steps: [
      'Hubungi bank atau e-wallet melalui kontak resmi sekarang juga untuk memblokir akun dan menghentikan transaksi.',
      'Ganti PIN dan kata sandi melalui aplikasi resmi. Minta petugas memblokir sesi atau perangkat yang tidak Anda kenali.',
      'Jangan bagikan kode OTP berikutnya kepada siapa pun, termasuk yang mengaku petugas bank atau e-wallet.',
      'Periksa riwayat transaksi dan catat transaksi yang tidak Anda kenali.',
      'Simpan bukti percakapan, nomor pengirim, dan tangkapan layar.',
      'Laporkan ke bank atau e-wallet dan ke OJK melalui iasc.ojk.go.id.',
    ],
    chronology: [
      'Saya memberikan kode OTP/PIN kepada [nomor atau nama pengirim] pada [tanggal dan jam] setelah diminta melalui [WhatsApp/SMS/telepon].',
      'Jenis kode yang saya berikan: [jenis kode, jangan tulis kode lengkapnya].',
    ],
  },
  {
    kind: 'transfer',
    label: 'Transfer dana',
    summary: 'Anda sudah mentransfer dana ke rekening atau merchant yang mencurigakan.',
    steps: [
      'Hubungi bank atau e-wallet melalui kontak resmi sekarang juga. Ajukan pembatalan atau penarikan kembali dana dan minta rekening tujuan diblokir bila memungkinkan.',
      'Jangan mentransfer dana tambahan yang diminta sebagai biaya admin, pajak, atau syarat pengembalian.',
      'Simpan bukti transfer: nomor referensi, nominal, waktu, nama penerima, dan nomor rekening tujuan.',
      'Ganti PIN dan kata sandi akun pembayaran Anda.',
      'Buat laporan ke bank atau e-wallet, lalu laporkan ke OJK melalui iasc.ojk.go.id dan ke polisi setempat.',
      'Jangan menghubungi nomor atau tautan dari kode QR tersebut; selalu pakai kontak resmi.',
    ],
    chronology: [
      'Saya mentransfer dana sebesar Rp[nominal] ke [nama penerima] di [bank/e-wallet] nomor [nomor rekening tujuan] pada [tanggal dan jam].',
      'Alasan transfer: [jelaskan, misalnya diminta biaya, pembelian, atau hadiah].',
      'Nomor referensi transaksi: [isi nomor referensi].',
    ],
  },
];

export function getIncident(kind: IncidentKind): Incident {
  const incident = INCIDENTS.find((item) => item.kind === kind);
  if (!incident) {
    throw new Error('Jenis kejadian tidak dikenal');
  }
  return incident;
}

export function buildChronology(kind: IncidentKind): string {
  const incident = getIncident(kind);
  const lines = [
    'Kronologi kejadian',
    `Jenis kejadian: ${incident.label}`,
    ...incident.chronology,
    'Perkiraan kerugian: [isi nominal bila ada]',
    'Bukti yang saya simpan: [tangkapan layar, riwayat transaksi, nomor referensi]',
    'Kontak yang sudah saya hubungi: [nama bank/e-wallet, waktu, nomor laporan]',
  ];
  return lines.join('\n');
}
