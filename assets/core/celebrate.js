// A short burst of confetti. Skipped when the viewer prefers reduced motion.
const COLORS = ['#e4572e', '#f2b01e', '#1d7a8c', '#6b4bb8', '#1e8e5a', '#f06292'];

export function celebrate() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  layer.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    const star = i % 9 === 0;
    p.textContent = star ? '⭐' : '';
    p.style.cssText = [
      `left:${Math.random() * 100}%`,
      `background:${star ? 'none' : COLORS[i % COLORS.length]}`,
      `animation-delay:${Math.random() * 0.5}s`,
      `animation-duration:${1.8 + Math.random() * 1.4}s`,
      `--drift:${(Math.random() * 2 - 1) * 120}px`,
      `--spin:${(Math.random() * 2 - 1) * 900}deg`,
      star ? 'width:auto;height:auto;font-size:22px' : `width:${6 + Math.random() * 6}px;height:${10 + Math.random() * 8}px`,
    ].join(';');
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3800);
}
