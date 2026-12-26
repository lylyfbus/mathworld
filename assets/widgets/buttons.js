// Adds a row of widget buttons and returns them. rows: [[label, onClick, ariaLabel?], …]
export function buttonRow(host, items) {
  const row = document.createElement('div');
  row.className = 'w-row';
  const made = items.map(([label, go, aria]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-btn';
    b.innerHTML = label;
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', () => {
      go();
      host.dispatchEvent(new Event('change', { bubbles: true }));
    });
    row.append(b);
    return b;
  });
  host.append(row);
  return made;
}

// Runs draw(0…1) over `length` ms and returns a function that stops it.
export function animate(length, draw) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) length = 0;
  const start = performance.now();
  let timer = null;
  const tick = () => {
    const t = length ? Math.min(1, (performance.now() - start) / length) : 1;
    if (t === 1) clearInterval(timer);
    draw(t === 1 ? 1 : 0.5 - Math.cos(t * Math.PI) / 2);
  };
  timer = setInterval(tick, 16);
  tick();
  return () => clearInterval(timer);
}
