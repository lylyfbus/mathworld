// <mq-place-value value="23.45" ints="2" places="2"> — a place-value chart.
//   editable   ▲ ▼ on every digit
//   shiftable  ×10 and ÷10 buttons that slide every digit one place
//   expand     show the number as a sum of its place values
// value: the number shown, as a decimal string. shift(n) multiplies by 10ⁿ (n may be negative).
import { mul, div, norm, fixed, places } from '../core/decimal.js';
import { T } from '../core/i18n.js';

const INT_NAMES = [
  ['个位', 'Ones'],
  ['十位', 'Tens'],
  ['百位', 'Hundreds'],
  ['千位', 'Thousands'],
];
const FRAC_NAMES = [
  ['十分位', 'Tenths'],
  ['百分位', 'Hundredths'],
  ['千分位', 'Thousandths'],
];

function button(label, onClick, aria) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'w-btn';
  b.innerHTML = label;
  if (aria) b.setAttribute('aria-label', aria);
  b.addEventListener('click', onClick);
  return b;
}

class PlaceValue extends HTMLElement {
  connectedCallback() {
    if (this.table) return;
    this.ints = Math.min(4, Number(this.getAttribute('ints') || 2));
    this.places = Math.min(3, Number(this.getAttribute('places') || 2));
    this.editable = this.hasAttribute('editable');
    this.start = norm(this.getAttribute('value') || '0');
    this.current = this.start;

    this.table = document.createElement('div');
    this.table.className = 'pv';
    this.table.style.setProperty('--cols', this.ints + this.places);
    this.append(this.table);
    this.caption = document.createElement('div');
    this.caption.className = 'w-caption';
    if (this.hasAttribute('expand') || this.hasAttribute('shiftable')) this.append(this.caption);

    if (this.hasAttribute('shiftable')) {
      const row = document.createElement('div');
      row.className = 'w-row';
      this.divBtn = button('÷ 10', () => this.shift(-1));
      this.mulBtn = button('× 10', () => this.shift(1));
      row.append(this.divBtn, this.mulBtn, button(T('↺ 还原', '↺ Reset'), () => this.set(this.start)));
      this.append(row);
    }
    this.render();
  }

  fits(v) {
    const [whole] = v.split('.');
    return whole.length <= this.ints && places(v) <= this.places;
  }

  // Digits left to right: `ints` whole-number digits, then `places` decimal digits.
  get digits() {
    return fixed(this.current, this.places).replace('.', '').padStart(this.ints + this.places, '0').split('').map(Number);
  }

  get value() {
    return this.current;
  }

  set(v, dir = '') {
    this.current = norm(v);
    this.render(dir);
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  shift(n) {
    const next = n >= 0 ? mul(this.current, '1' + '0'.repeat(n)) : div(this.current, '1' + '0'.repeat(-n));
    if (!this.fits(next)) return false;
    this.set(next, n > 0 ? 'left' : 'right');
    return true;
  }

  bump(i, d) {
    const ds = this.digits;
    ds[i] = (ds[i] + d + 10) % 10;
    const s = ds.join('');
    this.set(s.slice(0, this.ints) + '.' + s.slice(this.ints));
  }

  render(dir = '') {
    const ds = this.digits;
    const firstShown = Math.min(ds.findIndex((d) => d !== 0) === -1 ? this.ints - 1 : ds.findIndex((d) => d !== 0), this.ints - 1);
    const lastShown = Math.max(this.ints - 1, ds.length - 1 - [...ds].reverse().findIndex((d) => d !== 0));
    const cols = [];
    ds.forEach((d, i) => {
      const name = i < this.ints ? INT_NAMES[this.ints - 1 - i] : FRAC_NAMES[i - this.ints];
      const col = document.createElement('div');
      col.className = 'pv-col' + (i >= this.ints ? ' frac' : '') + (i === this.ints - 1 ? ' ones' : '');
      const head = document.createElement('div');
      head.className = 'pv-head';
      head.innerHTML = T(name[0], name[1]);
      const digit = document.createElement('div');
      const hidden = !this.editable && (i < firstShown || i > lastShown);
      digit.className = 'pv-digit' + (dir ? ' slide-' + dir : '');
      digit.textContent = hidden ? '' : String(d);
      col.append(head);
      if (this.editable) col.append(button('▲', () => this.bump(i, 1), `${name[1]} up`));
      col.append(digit);
      if (this.editable) col.append(button('▼', () => this.bump(i, -1), `${name[1]} down`));
      cols.push(col);
    });
    this.table.replaceChildren(...cols);

    if (this.mulBtn) {
      this.mulBtn.disabled = !this.fits(mul(this.current, '10'));
      this.divBtn.disabled = !this.fits(div(this.current, '10'));
    }
    if (this.hasAttribute('expand')) {
      const parts = [];
      ds.forEach((d, i) => {
        if (d === 0) return;
        parts.push(i < this.ints ? d + '0'.repeat(this.ints - 1 - i) : '0.' + '0'.repeat(i - this.ints) + d);
      });
      this.caption.textContent = parts.length > 1 ? `${this.current} = ${parts.join(' + ')}` : this.current;
    } else if (this.hasAttribute('shiftable')) {
      this.caption.textContent = this.current;
    }
  }
}

customElements.define('mq-place-value', PlaceValue);
