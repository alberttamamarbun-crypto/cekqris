export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) {
    node.textContent = text;
  }
  if (className) {
    node.className = className;
  }
  return node;
}

export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const btn = el('button', label, className);
  btn.type = 'button';
  btn.addEventListener('click', onClick);
  return btn;
}

export function link(label: string, href: string, className?: string): HTMLAnchorElement {
  const a = el('a', label, className);
  a.href = href;
  return a;
}

export type IconName =
  | 'qr'
  | 'upload'
  | 'alert'
  | 'lockOpen'
  | 'at'
  | 'network'
  | 'globe'
  | 'link'
  | 'package'
  | 'searchAlert'
  | 'sun'
  | 'moon'
  | 'check'
  | 'x'
  | 'info';

const ICON_PATHS: Record<IconName, string[]> = {
  qr: [
    'M4 4h6v6H4z',
    'M6.2 6.2h1.6v1.6H6.2z',
    'M14 4h6v6h-6z',
    'M16.2 6.2h1.6v1.6h-1.6z',
    'M4 14h6v6H4z',
    'M6.2 16.2h1.6v1.6H6.2z',
    'M14 14h2.5v2.5H14z',
    'M18 14h2v2h-2z',
    'M14 18h2v2h-2z',
    'M18 18h2v2h-2z'
  ],
  upload: ['M12 16V5', 'm7 10 5-5 5 5', 'M5 19h14'],
  alert: ['M12 4 3.5 19h17L12 4Z', 'M12 9v5', 'M12 17h.01'],
  lockOpen: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 7.6-1.7', 'M12 15v2'],
  at: [
    'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    'M16 12v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1'
  ],
  network: [
    'M9 3h6v6H9z',
    'M2 15h6v6H2z',
    'M16 15h6v6h-6z',
    'M12 9v3',
    'M5 15v-3h14v3'
  ],
  globe: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
    'M3 12h18',
    'M12 3c2.5 2.4 4 5.5 4 9s-1.5 6.6-4 9c-2.5-2.4-4-5.5-4-9s1.5-6.6 4-9Z'
  ],
  link: [
    'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2',
    'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2'
  ],
  package: ['M12 3 4 7v10l8 4 8-4V7l-8-4Z', 'M4 7l8 4 8-4', 'M12 11v10'],
  searchAlert: [
    'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z',
    'm15.5 15.5 4.5 4.5',
    'M10.5 8v3',
    'M10.5 13.5h.01'
  ],
  sun: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
    'M12 2v2',
    'M12 20v2',
    'M4.9 4.9l1.4 1.4',
    'M17.7 17.7l1.4 1.4',
    'M2 12h2',
    'M20 12h2',
    'M4.9 19.1l1.4-1.4',
    'M17.7 6.3l1.4-1.4'
  ],
  moon: ['M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z'],
  check: ['m5 12 4.5 4.5L19 7'],
  x: ['M6 6l12 12', 'M18 6 6 18'],
  info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 11v5', 'M12 8h.01']
};

export function qrIllustration(className = 'qr-art'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  const reserve = (fx: number, fy: number): boolean =>
    fx >= 0 && fx < 8 && fy >= 0 && fy < 8;

  const setFinder = (fx: number, fy: number): void => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const border = x === 0 || x === 6 || y === 0 || y === 6;
        const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (border || core) grid[fy + y][fx + x] = true;
      }
    }
  };

  setFinder(0, 0);
  setFinder(14, 0);
  setFinder(0, 14);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (reserve(x, y) || reserve(x - 14, y) || reserve(x, y - 14)) continue;
      if ((x * 5 + y * 7 + ((x * y) % 6)) % 4 === 0 || (x + y) % 11 === 0) {
        grid[y][x] = true;
      }
    }
  }

  let d = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) d += `M${x} ${y}h1v1h-1z`;
    }
  }

  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

export function icon(name: IconName, className?: string): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  if (className) {
    svg.setAttribute('class', className);
  }
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}
