// <mq-fold shape="square" lines="0,45,90,135"> — fold a paper shape along a line and see if the halves match.
//   lines   angles to try, in degrees (0 level, 90 upright). Lines that work stay on the picture.
//   nocount hide how many were found (for tasks)
// value: how many lines of symmetry were found ("" before the first fold).
import { T } from '../core/i18n.js';
import { SHAPES, isAxis } from '../core/symmetry.js';

let serial = 0;

class Fold extends HTMLElement {
  connectedCallback() {
    if (this.svg) return;
    this.points = SHAPES[this.getAttribute('shape')];
    this.lines = (this.getAttribute('lines') || '90').split(',').map(Number);
    this.i = 0;
    this.found = new Set();
    this.folds = 0;
    this.open = 1; // 1 flat, −1 folded over
    const id = `fold${++serial}`;
    const d = this.points.map((p) => p.map((v) => v.toFixed(2)).join()).join(' ');
    this.innerHTML = `
      <svg viewBox="-125 -125 250 250" role="img" aria-label="${this.getAttribute('shape')}">
        <clipPath id="${id}a"><rect x="-300" y="-300" width="600" height="300"/></clipPath>
        <clipPath id="${id}b"><rect x="-300" y="0" width="600" height="300"/></clipPath>
        <polygon class="fo-ghost" points="${d}"/>
        <g class="fo-still" clip-path="url(#${id}b)"><polygon points="${d}"/></g>
        <g class="fo-turn"><g class="fo-moving" clip-path="url(#${id}a)"><polygon points="${d}"/></g></g>
        <g class="fo-found"></g>
        <line class="fo-line" x1="-122" x2="122"/>
      </svg>
      <div class="w-caption" role="status"></div>
      <div class="w-row"></div>`;
    this.svg = this.querySelector('svg');
    this.caption = this.querySelector('.w-caption');
    const row = this.querySelector('.w-row');
    const button = (label, go) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w-btn';
      b.innerHTML = label;
      b.addEventListener('click', go);
      row.append(b);
      return b;
    };
    if (this.lines.length > 1) button(T('↻ 换一条折线', '↻ Try another line'), () => this.turn());
    this.foldBtn = button('', () => this.fold());
    this.render();
  }

  get angle() {
    return this.lines[this.i];
  }

  get value() {
    return this.folds ? String(this.found.size) : '';
  }

  turn() {
    this.stop();
    this.open = 1;
    this.i = (this.i + 1) % this.lines.length;
    this.render();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  fold() {
    const to = this.goal === -1 && (this.timer || this.open === -1) ? 1 : -1;
    this.goal = to;
    this.stop();
    if (to === -1) {
      this.folds += 1;
      if (isAxis(this.points, this.angle)) this.found.add(this.angle);
    }
    const from = this.open;
    const start = performance.now();
    const length = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900;
    const tick = () => {
      const t = length ? Math.min(1, (performance.now() - start) / length) : 1;
      this.open = from + (to - from) * (0.5 - Math.cos(t * Math.PI) / 2);
      if (t === 1) {
        this.open = to;
        this.stop();
        this.dispatchEvent(new Event('change', { bubbles: true }));
      }
      this.render();
    };
    this.timer = setInterval(tick, 16);
    tick();
  }

  showAnswer() {
    this.stop();
    this.open = 1;
    this.folds = 1;
    for (const a of this.lines) if (isAxis(this.points, a)) this.found.add(a);
    this.render();
  }

  render() {
    const a = this.angle;
    for (const g of this.svg.querySelectorAll('.fo-still, .fo-moving')) {
      // Clip in the line's own frame, then turn the shape back so it stays upright.
      g.setAttribute('transform', `rotate(${a})`);
      g.firstElementChild.setAttribute('transform', `rotate(${-a})`);
    }
    this.svg.querySelector('.fo-turn').setAttribute('transform', `rotate(${a}) scale(1 ${this.open.toFixed(4)}) rotate(${-a})`);
    this.svg.querySelector('.fo-line').setAttribute('transform', `rotate(${a})`);
    const folded = this.open === -1;
    // While folding over, do not give the result away.
    const shown = [...this.found].filter((f) => f !== a || folded || (!this.timer && this.open === 1));
    this.svg.querySelector('.fo-found').innerHTML = shown.map((f) => `<line x1="-122" x2="122" transform="rotate(${f})"/>`).join('');
    this.svg.classList.toggle('folded', this.open < 0);
    this.foldBtn.innerHTML = this.open === 1 && !this.timer ? T('对折', 'Fold') : T('打开', 'Unfold');
    const count = this.hasAttribute('nocount') || this.lines.length === 1 ? '' : T(`找到 ${shown.length} 条对称轴`, `Lines of symmetry found: ${shown.length}`);
    if (folded) this.caption.innerHTML = isAxis(this.points, a) ? T('✅ 两边完全重合', '✅ The two halves match') : T('❌ 两边没有重合', '❌ The halves do not match');
    else this.caption.innerHTML = count;
  }
}

customElements.define('mq-fold', Fold);
