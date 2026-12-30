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
