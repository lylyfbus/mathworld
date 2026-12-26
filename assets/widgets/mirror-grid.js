// <mq-mirror-grid cols="8" rows="6" axis="v" cells="1-2,1-3"> — squared paper with a mirror line in the middle.
//   axis    v (upright line, left half given) or h (level line, top half given)
//   cells   given squares as row-column, counted from 1
//   both    every tap colours the partner square too (for exploring)
// value: "" until a square is tapped, then "1" when the other half matches and "0" when not.
import { T } from '../core/i18n.js';

class MirrorGrid extends HTMLElement {
  connectedCallback() {
    if (this.grid) return;
    this.cols = Number(this.getAttribute('cols'));
    this.rows = Number(this.getAttribute('rows'));
    this.level = this.getAttribute('axis') === 'h';
    this.both = this.hasAttribute('both');
    this.given = new Set((this.getAttribute('cells') || '').split(',').filter(Boolean));
    this.on = new Set();
    this.grid = document.createElement('div');
    this.grid.className = `mg-grid ${this.level ? 'h' : 'v'}`;
    this.grid.style.setProperty('--cols', this.cols);
    this.cells = new Map();
    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        const key = `${r}-${c}`;
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `${r}, ${c}`);
        b.disabled = !this.both && this.isGivenSide(r, c);
        b.addEventListener('click', () => this.tap(key));
        this.cells.set(key, b);
        this.grid.append(b);
      }
    }
    this.append(this.grid);
    const row = document.createElement('div');
    row.className = 'w-row';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'w-btn';
    clear.innerHTML = T('↺ 重来', '↺ Reset');
    clear.addEventListener('click', () => {
      this.on.clear();
      this.start();
      this.changed();
    });
    row.append(clear);
    this.append(row);
    this.start();
    this.render();
  }

  // When exploring, the given squares are only a starting picture.
  start() {
    if (this.both) for (const k of this.given) this.on.add(k).add(this.partner(k));
  }

  isGivenSide(r, c) {
    return this.level ? r <= this.rows / 2 : c <= this.cols / 2;
  }

  partner(key) {
    const [r, c] = key.split('-').map(Number);
    return this.level ? `${this.rows + 1 - r}-${c}` : `${r}-${this.cols + 1 - c}`;
  }

  tap(key) {
    const add = !this.on.has(key);
    for (const k of this.both ? [key, this.partner(key)] : [key]) {
      if (add) this.on.add(k);
      else this.on.delete(k);
    }
    this.changed();
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get value() {
    if (!this.on.size) return '';
    const want = [...this.given].map((k) => this.partner(k));
    return want.length === this.on.size && want.every((k) => this.on.has(k)) ? '1' : '0';
  }

  showAnswer() {
    this.on = new Set([...this.given].map((k) => this.partner(k)));
    this.render();
  }

  render() {
    for (const [key, b] of this.cells) {
      const given = !this.both && this.given.has(key);
      const on = this.on.has(key);
      b.className = given ? 'given' : on ? 'on' : '';
      b.setAttribute('aria-pressed', String(given || on));
    }
  }
}

customElements.define('mq-mirror-grid', MirrorGrid);
