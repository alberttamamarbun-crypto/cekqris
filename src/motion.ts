function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function supportsViewTransitions(): boolean {
  return typeof document.startViewTransition === 'function';
}

export function markTransitionSupport(): void {
  if (!supportsViewTransitions()) {
    document.documentElement.classList.add('no-vt');
  }
}

export function runPageTransition(update: () => void): void {
  if (prefersReducedMotion() || !supportsViewTransitions()) {
    update();
    return;
  }
  document.startViewTransition(update);
}

export function setupReveal(scope: ParentNode): void {
  if (prefersReducedMotion() || typeof IntersectionObserver !== 'function') return;
  const nodes = scope.querySelectorAll<HTMLElement>('[data-reveal]');
  if (nodes.length === 0) return;

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const pending: HTMLElement[] = [];
  for (const node of nodes) {
    if (node.getBoundingClientRect().top >= viewportHeight * 0.92) {
      pending.push(node);
    }
  }
  if (pending.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.05 }
  );

  for (const node of pending) {
    node.classList.add('reveal-pending');
    observer.observe(node);
  }
}
