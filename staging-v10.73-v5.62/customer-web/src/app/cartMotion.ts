function bumpCart(target: HTMLElement) {
  target.animate([
    { transform: 'none' },
    { transform: 'scale(1.18) rotate(-8deg)', offset: .3 },
    { transform: 'scale(.95) rotate(5deg)', offset: .6 },
    { transform: 'none' },
  ], { duration: 500, easing: 'ease' });
  target.querySelector('[data-cc-element="shared.span.018"]')?.animate([
    { transform: 'scale(1)' },
    { transform: 'scale(1.4)', offset: .35 },
    { transform: 'scale(.9)', offset: .7 },
    { transform: 'scale(1)' },
  ], { duration: 450, easing: 'ease' });
}

export function animateCartAddition(source: HTMLElement, delay = 0) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !source.animate) return;
  const image = source.closest('[data-screen-label="Item"]')?.querySelector('img')
    ?? source.closest('article')?.querySelector('img') ?? source.parentElement?.querySelector('img');
  const start = (image ?? source).getBoundingClientRect();
  const src = image?.currentSrc;
  window.setTimeout(() => {
    const target = document.querySelector<HTMLElement>('[data-cc-element="shared.button.014"] > span');
    if (!target) return;
    const end = target.getBoundingClientRect();
    if (!start.width || !end.width || !src) { bumpCart(target); return; }
    const size = 56;
    const icon = document.createElement('img');
    icon.src = src;
    icon.alt = '';
    icon.className = 'cc-cart-flight';
    icon.setAttribute('aria-hidden', 'true');
    document.body.append(icon);
    const points = [start, end].map((rect) => ({
      x: rect.left + rect.width / 2 - size / 2, y: rect.top + rect.height / 2 - size / 2,
    }));
    const [a, b] = points;
    const animation = icon.animate([
      { transform: `translate(${a.x}px,${a.y}px)`, opacity: 1 },
      { transform: `translate(${(a.x + b.x) / 2}px,${Math.min(a.y, b.y) - 90}px) scale(.8)`, offset: .45 },
      { transform: `translate(${b.x}px,${b.y}px) scale(.25)`, opacity: .6 },
    ], { duration: 620, easing: 'cubic-bezier(.45,0,.3,1)' });
    animation.onfinish = () => { icon.remove(); bumpCart(target); };
    animation.oncancel = () => icon.remove();
  }, delay);
}
