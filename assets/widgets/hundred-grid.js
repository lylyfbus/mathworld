// <mq-hundred-grid mode="tenths|hundredths|area" value="0.3"> — a unit square cut into 100.
//   tenths      a tap fills whole columns (each column is one tenth)
//   hundredths  a tap on a small square fills up to it (each square is one hundredth)
//   area        a="3" b="4": a blue columns and b yellow rows; the overlap shows a/10 × b/10
//   nocaption   hide the "fraction = decimal" line (for tasks that ask the child to shade)
//   readonly    no interaction
// value: the shaded amount as a decimal string (the product, in area mode).
import { div, mul } from '../core/decimal.js';
import { T } from '../core/i18n.js';

function button(label, aria, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'w-btn';
  b.innerHTML = label;
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;

class HundredGrid extends HTMLElement {
  connectedCallback() {
    if (this.grid) return;
    this.mode = this.getAttribute('mode') || 'hundredths';
    this.locked = this.hasAttribute('readonly');
    this.unit = this.mode === 'tenths' ? 10 : 100;
    this.n = Number(mul(this.getAttribute('value') || '0', String(this.unit)));
    this.a = Number(this.getAttribute('a') || 0);
    this.b = Number(this.getAttribute('b') || 0);
    this.initial = { n: this.n, a: this.a, b: this.b };

    this.grid = document.createElement('div');
    this.grid.className = 'hg-grid ' + this.mode;
    // Cells are laid out column by column, so cell k sits in column ⌊k/10⌋.
    this.cells = Array.from({ length: 100 }, (_, k) => {
      const c = document.createElement('div');
      c.className = 'hg-cell';
      c.dataset.k = k;
      this.grid.append(c);
      return c;
    });
    if (!this.locked && this.mode !== 'area') {
      this.grid.addEventListener('click', (e) => {
        const cell = e.target.closest('.hg-cell');
        if (cell) this.tap(Number(cell.dataset.k));
      });
      this.grid.classList.add('live');
    }
    this.append(this.grid);

    if (!this.hasAttribute('nocaption')) {
      this.caption = document.createElement('div');
      this.caption.className = 'w-caption';
      this.append(this.caption);
    }

    if (!this.locked) {
      if (this.mode === 'area') {
        for (const key of ['a', 'b']) {
          const row = document.createElement('div');
          row.className = 'w-row hg-' + key;
          const label = document.createElement('span');
          label.className = 'hg-label';
          label.dataset.key = key;
          row.append(label, button('−', 'less', () => this.bump(key, -1)), button('+', 'more', () => this.bump(key, 1)));
          this.append(row);
        }
      } else {
        const row = document.createElement('div');
        row.className = 'w-row';
        row.append(
          button('−', 'one less / 少一份', () => this.set(this.n - 1)),
          button('+', 'one more / 多一份', () => this.set(this.n + 1)),
          button(T('↺ 清空', '↺ Clear'), null, () => this.set(0))
        );
        this.append(row);
      }
    }
    this.render();
  }

  tap(k) {
    const upTo = this.mode === 'tenths' ? Math.floor(k / 10) + 1 : k + 1;
    this.set(upTo === this.n ? this.n - 1 : upTo);
  }

  set(n) {
    this.n = Math.max(0, Math.min(this.unit, n));
    this.changed();
  }

  bump(key, d) {
    this[key] = Math.max(0, Math.min(10, this[key] + d));
    this.changed();
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get value() {
    if (this.mode === 'area') return div(String(this.a * this.b), '100');
    return div(String(this.n), String(this.unit));
  }

  render() {
    const filled = this.mode === 'tenths' ? this.n * 10 : this.n;
    this.cells.forEach((c, k) => {
      const col = Math.floor(k / 10);
      const row = k % 10;
      let cls = 'hg-cell';
      if (this.mode === 'area') {
        const inA = col < this.a;
        const inB = row < this.b;
        if (inA && inB) cls += ' both';
        else if (inA) cls += ' ca';
        else if (inB) cls += ' cb';
      } else if (k < filled) cls += ' on';
      c.className = cls;
    });
    if (!this.caption) return;
    if (this.mode === 'area') {
      const x = div(String(this.a), '10');
      const y = div(String(this.b), '10');
      this.caption.innerHTML = `${x} × ${y} = ${frac(this.a * this.b, 100)} = ${this.value}`;
      for (const label of this.querySelectorAll('.hg-label')) {
        label.innerHTML = label.dataset.key === 'a' ? T(`宽（蓝色）${x}`, `Width (blue) ${x}`) : T(`高（黄色）${y}`, `Height (yellow) ${y}`);
      }
    } else {
      this.caption.innerHTML = `${frac(this.n, this.unit)} = ${this.value}`;
    }
  }
}

customElements.define('mq-hundred-grid', HundredGrid);
