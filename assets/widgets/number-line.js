// <mq-number-line min="0" max="10" step="1"> — a number line with three optional behaviours.
//   start="6" dir="forward|back"   a frog that jumps one tick at a time (value = where it is)
//   mark                           tap a tick, or use ◀ ▶, to place a marker (value = marked number)
//   zoom                           with mark: zoom into the gap after the marker, ten times finer
//   point="2.47"                   a fixed dot drawn at that number
// All tick values are computed with exact decimal arithmetic.
import { add, sub, mul, div, cmp, norm } from '../core/decimal.js';
import { T } from '../core/i18n.js';

const SVG = 'http://www.w3.org/2000/svg';
const W = 360;
const X0 = 22;
const X1 = W - 22;
const Y = 62;
const MAX_ZOOM = 2;

function el(name, attrs, text) {
  const e = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(zh, en, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'w-btn';
  b.innerHTML = T(zh, en);
  b.addEventListener('click', onClick);
  return b;
}

// Tick values from min to max. Kept in one place so every mode agrees.
export function ticks(min, max, step) {
  const n = Number(div(sub(max, min), step));
  return Array.from({ length: n + 1 }, (_, i) => add(min, mul(step, String(i))));
}

class NumberLine extends HTMLElement {
  connectedCallback() {
    if (this.svg) return;
    this.base = {
      min: norm(this.getAttribute('min') || '0'),
      max: norm(this.getAttribute('max') || '10'),
      step: norm(this.getAttribute('step') || '1'),
    };
    this.view = { ...this.base };
    this.stack = [];
    this.jumping = this.hasAttribute('start');
    this.marking = this.hasAttribute('mark');
    this.back = this.getAttribute('dir') === 'back';
    this.marked = null;

    this.svg = el('svg', { viewBox: `0 0 ${W} 96`, role: 'img' });
    this.append(this.svg);
    this.caption = document.createElement('div');
    this.caption.className = 'w-caption';
    this.row = document.createElement('div');
    this.row.className = 'w-row';

    if (this.jumping) {
      this.startIndex = this.indexOf(norm(this.getAttribute('start')));
      this.pos = this.startIndex;
      this.jumpBtn = button(this.back ? '🐸 往回跳一步' : '🐸 往前跳一步', this.back ? '🐸 Jump back' : '🐸 Jump on', () => this.jump());
      this.row.append(this.jumpBtn, button('↺ 重来', '↺ Reset', () => this.reset()));
      this.append(this.caption);
    }
    if (this.marking) {
      this.prevBtn = button('◀', '◀', () => this.moveMark(-1));
      this.nextBtn = button('▶', '▶', () => this.moveMark(1));
      this.prevBtn.setAttribute('aria-label', 'move left / 向左');
      this.nextBtn.setAttribute('aria-label', 'move right / 向右');
      this.row.append(this.prevBtn, this.nextBtn);
      if (this.hasAttribute('zoom')) {
        this.zoomIn = button('🔍 放大这一格', '🔍 Zoom in here', () => this.zoom());
        this.zoomOut = button('↩ 缩小', '↩ Zoom out', () => this.unzoom());
        this.row.append(this.zoomIn, this.zoomOut);
        this.append(this.caption);
      }
    }
    if (this.row.children.length) this.append(this.row);
    this.render();
  }

  get values() {
    return ticks(this.view.min, this.view.max, this.view.step);
  }

  indexOf(v) {
    return this.values.findIndex((t) => cmp(t, v) === 0);
  }

  x(i, n) {
    return X0 + (i * (X1 - X0)) / n;
  }

  get value() {
    if (this.jumping) return this.values[this.pos];
    if (this.marking) return this.marked ?? '';
    return '';
  }

  get jumps() {
    return this.jumping ? Math.abs(this.pos - this.startIndex) : 0;
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  jump() {
    const next = this.pos + (this.back ? -1 : 1);
    if (next < 0 || next >= this.values.length) return;
    this.pos = next;
    this.changed();
  }

  reset() {
    this.pos = this.startIndex;
    this.changed();
  }

  moveMark(d) {
    const vals = this.values;
    const cur = this.marked === null ? (d > 0 ? -1 : vals.length) : this.indexOf(this.marked);
    const next = Math.max(0, Math.min(vals.length - 1, cur + d));
    this.marked = vals[next];
    this.changed();
  }

  zoom() {
    if (this.marked === null || this.stack.length >= MAX_ZOOM) return;
    const vals = this.values;
    const i = Math.min(this.indexOf(this.marked), vals.length - 2);
    this.stack.push({ view: this.view, marked: this.marked });
    this.view = { min: vals[i], max: vals[i + 1], step: div(this.view.step, '10') };
    this.marked = null;
    this.changed();
  }

  unzoom() {
    const prev = this.stack.pop();
    if (!prev) return;
    this.view = prev.view;
    this.marked = prev.marked;
    this.changed();
  }

  render() {
    const vals = this.values;
    const n = vals.length - 1;
    const gap = (X1 - X0) / n;
    const longest = Math.max(...vals.map((v) => v.length));
    const every = Math.max(1, Math.ceil((longest * 7.2 + 6) / gap));
    const kids = [el('line', { class: 'nl-axis', x1: X0 - 12, y1: Y, x2: X1 + 12, y2: Y })];

    vals.forEach((v, i) => {
      const x = this.x(i, n);
      const labelled = (i % every === 0 && n - i >= every) || i === n || (i % every === 0 && every === 1);
      kids.push(el('line', { class: 'nl-tick', x1: x, y1: Y - (labelled ? 8 : 5), x2: x, y2: Y + (labelled ? 8 : 5) }));
      if (labelled) kids.push(el('text', { class: 'nl-label', x, y: Y + 24 }, v));
    });

    if (this.jumping) {
      const lo = Math.min(this.startIndex, this.pos);
      const hi = Math.max(this.startIndex, this.pos);
      for (let i = lo; i < hi; i++) {
        const a = this.x(i, n);
        const b = this.x(i + 1, n);
        kids.push(el('path', { class: 'nl-arc', d: `M${a} ${Y - 10} Q${(a + b) / 2} ${Y - 10 - Math.min(34, gap)} ${b} ${Y - 10}` }));
      }
      kids.push(el('text', { class: 'nl-frog', x: this.x(this.pos, n), y: Y - 12 }, '🐸'));
      const k = this.jumps;
      this.caption.innerHTML = T(`跳了 ${k} 步`, k === 1 ? '1 jump' : `${k} jumps`);
      this.jumpBtn.disabled = this.back ? this.pos === 0 : this.pos === n;
    }

    const point = this.getAttribute('point');
    if (point && cmp(point, this.view.min) >= 0 && cmp(point, this.view.max) <= 0) {
      const frac = Number(sub(point, this.view.min)) / Number(sub(this.view.max, this.view.min));
      const x = X0 + frac * (X1 - X0);
      kids.push(el('circle', { class: 'nl-point', cx: x, cy: Y, r: 6 }));
      kids.push(el('text', { class: 'nl-point-label', x, y: Y - 14 }, norm(point)));
    }

    if (this.marking) {
      if (this.marked !== null) {
        const x = this.x(this.indexOf(this.marked), n);
        kids.push(el('path', { class: 'nl-mark', d: `M${x} ${Y - 8} l-8 -14 h16 z` }));
        kids.push(el('text', { class: 'nl-mark-label', x, y: Y - 28 }, this.marked));
      }
      vals.forEach((v, i) => {
        const hit = el('rect', { class: 'nl-hit', x: this.x(i, n) - gap / 2, y: 6, width: gap, height: 84 });
        hit.addEventListener('click', () => {
          this.marked = v;
          this.changed();
        });
        kids.push(hit);
      });
      if (this.zoomIn) {
        this.zoomIn.disabled = this.marked === null || this.stack.length >= MAX_ZOOM;
        this.zoomOut.disabled = this.stack.length === 0;
        this.caption.innerHTML = T(`现在每一小格是 ${this.view.step}`, `Each small step is now ${this.view.step}`);
      }
    }

    this.svg.replaceChildren(...kids);
  }
}

customElements.define('mq-number-line', NumberLine);
