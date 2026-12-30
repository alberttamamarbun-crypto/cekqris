export type Route = 'beranda' | 'hasil' | 'tertipu' | 'privasi';

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  switch (path) {
    case '':
    case 'beranda':
      return 'beranda';
    case 'hasil':
      return 'hasil';
    case 'tertipu':
    case 'sudah-terlanjur-tertipu':
      return 'tertipu';
    case 'privasi':
      return 'privasi';
    default:
      return 'beranda';
  }
}
