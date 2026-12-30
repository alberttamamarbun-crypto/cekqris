export type Route = 'beranda' | 'hasil' | 'pesan' | 'tertipu' | 'privasi';

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  switch (path) {
    case '':
    case 'beranda':
      return 'beranda';
    case 'hasil':
      return 'hasil';
    case 'pesan':
    case 'cek-pesan':
      return 'pesan';
    case 'tertipu':
    case 'sudah-terlanjur-tertipu':
      return 'tertipu';
    case 'privasi':
      return 'privasi';
    default:
      return 'beranda';
  }
}
