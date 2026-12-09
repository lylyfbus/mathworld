// <mq-ten-frame> — a 2×5 frame of counters.
//   a="3" b="2"      starting counters of the first and second colour
//   colors="2"       let the child choose between two colours
//   mode="remove"    start with `a` counters; a tap crosses one out (value = how many are left)
//   caption          show the matching number sentence under the frame
//   flip             add a "swap places" button: the two groups trade places (turn-around facts)
//   readonly         no interaction
// value: total counters (or counters left, in remove mode). parts: [first colour, second colour].
import { T } from '../core/i18n.js';

class TenFrame extends HTMLElement {
  connectedCallback() {
    if (this.cells) return;
    const a = Math.min(10, Number(this.getAttribute('a') || this.getAttribute('count') || 0));
    const b = Math.min(10 - a, Number(this.getAttribute('b') || 0));
    this.start = Array.from({ length: 10 }, (_, i) => (i < a ? 'a' : i < a + b ? 'b' : null));
    this.cells = [...this.start];
    this.color = 'a';
    this.remove = this.getAttribute('mode') === 'remove';
    this.two = this.getAttribute('colors') === '2';
    this.locked = this.hasAttribute('readonly');
    this.build();
    this.render();
  }

  build() {
    this.grid = document.createElement('div');
    this.grid.className = 'tf-grid';
    this.buttons = this.cells.map((_, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'tf-cell';
      c.disabled = this.locked;
      c.addEventListener('click', () => this.tap(i));
      this.grid.append(c);
      return c;
    });
    this.append(this.grid);

    if (this.hasAttribute('caption')) {
      this.caption = document.createElement('div');
      this.caption.className = 'w-caption';
      this.append(this.caption);
    }

    const row = document.createElement('div');
    row.className = 'w-row';
    if (this.two && !this.remove && !this.locked) {
      this.picks = ['a', 'b'].map((k) => {
        const p = document.createElement('button');
        p.type = 'button';
        p.className = 'tf-pick ' + k;
        p.setAttribute('aria-label', k === 'a' ? 'red counters / 红色' : 'yellow counters / 黄色');
        p.addEventListener('click', () => {
          this.color = k;
          this.render();
        });
        row.append(p);
        return p;
      });
    }
    if (this.hasAttribute('flip')) {
      const f = document.createElement('button');
      f.type = 'button';
      f.className = 'w-btn';
      f.innerHTML = T('⇄ 交换位置', '⇄ Swap places');
      f.addEventListener('click', () => {
        const filled = this.cells.filter((c) => c !== null).reverse();
        this.cells = this.cells.map((_, i) => filled[i] ?? null);
        this.changed();
      });
      row.append(f);
    }
    if (!this.locked) {
      const r = document.createElement('button');
      r.type = 'button';
      r.className = 'w-btn';
      r.innerHTML = T('↺ 重来', '↺ Reset');
      r.addEventListener('click', () => {
        this.cells = [...this.start];
        this.changed();
      });
      row.append(r);
    }
    if (row.children.length) this.append(row);
  }

  tap(i) {
    const c = this.cells[i];
    if (this.remove) {
      if (c === null) return;
      this.cells[i] = c === 'gone' ? 'a' : 'gone';
    } else {
      this.cells[i] = c === null ? this.color : null;
    }
    this.changed();
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  countOf(kind) {
    return this.cells.filter((c) => c === kind).length;
  }

  get parts() {
    return [this.countOf('a'), this.countOf('b')];
  }

  get value() {
    return String(this.remove ? this.countOf('a') : this.countOf('a') + this.countOf('b'));
  }

  render() {
    this.cells.forEach((c, i) => {
      this.buttons[i].className = 'tf-cell' + (c ? ' ' + c : '');
      this.buttons[i].setAttribute('aria-label', c === 'gone' ? 'crossed out' : c ? 'counter' : 'empty');
    });
    this.picks?.forEach((p) => p.setAttribute('aria-pressed', String(p.classList.contains(this.color))));
    if (!this.caption) return;
    const [a, b] = this.parts;
    if (this.remove) {
      const gone = this.countOf('gone');
      this.caption.textContent = gone ? `${a + gone} − ${gone} = ${a}` : String(a);
    } else if (this.two || b > 0) {
      // Show the colours in the order they sit in the frame.
      const first = this.cells.find((c) => c === 'a' || c === 'b');
      const [x, y] = first === 'b' ? [b, a] : [a, b];
      this.caption.textContent = `${x} + ${y} = ${a + b}`;
    } else {
      this.caption.textContent = String(a);
    }
  }
}

customElements.define('mq-ten-frame', TenFrame);
