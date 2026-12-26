// <mq-two-frames n="13"> — two ten frames side by side: a full frame is 1 ten, the rest are ones.
//   nocaption   hide the sentence under the frames (for tasks)
//   small       compact size
//   readonly    no interaction
// value: the number of counters, 0–20 ("" until the child touches an empty one).
import { T } from '../core/i18n.js';

class TwoFrames extends HTMLElement {
  connectedCallback() {
    if (this.cells) return;
    this.n = Math.max(0, Math.min(20, Number(this.getAttribute('n') || 0)));
    this.start = this.n;
    this.touched = this.n > 0;
    this.locked = this.hasAttribute('readonly');
    this.cells = [];
    const pair = document.createElement('div');
    pair.className = 'tw-pair';
    for (let f = 0; f < 2; f++) {
      const grid = document.createElement('div');
      grid.className = 'tf-grid';
      for (let i = 0; i < 10; i++) {
        const k = f * 10 + i + 1;
        const c = document.createElement('button');
        c.type = 'button';
        c.disabled = this.locked;
        c.setAttribute('aria-label', String(k));
        c.addEventListener('click', () => this.set(k === this.n ? k - 1 : k));
        this.cells.push(c);
        grid.append(c);
      }
      pair.append(grid);
    }
    this.append(pair);
    if (!this.hasAttribute('nocaption')) {
      this.caption = document.createElement('div');
      this.caption.className = 'w-caption';
      this.append(this.caption);
    }
    if (!this.locked) {
      const row = document.createElement('div');
      row.className = 'w-row';
      for (const [label, aria, go] of [
        ['−', 'one less / 少一个', () => this.set(this.n - 1)],
        ['+', 'one more / 多一个', () => this.set(this.n + 1)],
        [T('↺ 重来', '↺ Reset'), '', () => this.set(this.start)],
      ]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'w-btn';
        b.innerHTML = label;
        if (aria) b.setAttribute('aria-label', aria);
        b.addEventListener('click', go);
        row.append(b);
      }
      this.append(row);
    }
    this.render();
  }

  set(n) {
    this.n = Math.max(0, Math.min(20, n));
    this.touched = true;
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get value() {
    return this.touched ? String(this.n) : '';
  }

  showAnswer(answer) {
    this.n = Number(answer);
    this.touched = true;
    this.render();
  }

  render() {
    this.cells.forEach((c, i) => {
      c.className = 'tf-cell' + (i < this.n ? (i < 10 ? ' a' : ' b') : '');
    });
    if (!this.caption) return;
    const n = this.n;
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    if (this.hasAttribute('small')) this.caption.textContent = String(n);
    else if (tens === 0) this.caption.innerHTML = T(`${n} 个一`, `${n} ${n === 1 ? 'one' : 'ones'}`);
    else if (ones === 0) this.caption.innerHTML = T(`${n} = ${tens} 个十`, `${n} = ${tens} ${tens === 1 ? 'ten' : 'tens'}`);
    else this.caption.innerHTML = T(`${n} = 1 个十和 ${ones} 个一`, `${n} = 1 ten and ${ones} ${ones === 1 ? 'one' : 'ones'}`);
  }
}

customElements.define('mq-two-frames', TwoFrames);
