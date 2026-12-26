// <mq-line-up n="6"> — animals (or people) standing in a line, for ordinal numbers.
//   who="🐶,🐱"      the figures, repeated to fill n
//   ends="front"     label the ends front / back instead of left / right
//   from="right"     count positions from the right (default: from the left / front)
//   count            teaching mode: a flag marks the starting end, a button counts one at a time
//   switch           with count: a button to start from the other end
//   pick="many"      a tap adds or removes a figure (default: a tap picks just one)
//   on="1,2,3"       figures circled at the start
//   readonly         no interaction
// value: the picked positions counted from `from`, smallest first, joined ("3", "123"; "" if none).
import { T } from '../core/i18n.js';

const ANIMALS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🐸', '🐵', '🐷', '🐯', '🐮'];
const EN = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];

class LineUp extends HTMLElement {
  connectedCallback() {
    if (this.line) return;
    this.n = Math.min(10, Number(this.getAttribute('n') || 5));
    const who = (this.getAttribute('who') || ANIMALS.join(',')).split(',');
    this.figures = Array.from({ length: this.n }, (_, i) => who[i % who.length]);
    this.right = this.getAttribute('from') === 'right';
    this.counting = this.hasAttribute('count');
    this.many = this.getAttribute('pick') === 'many';
    this.locked = this.hasAttribute('readonly');
    this.picked = new Set((this.getAttribute('on') || '').split(',').filter(Boolean).map(Number));

    this.line = document.createElement('div');
    this.line.className = 'lu-line';
    this.style.setProperty('--n', this.n);
    this.cells = this.figures.map((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lu-cell';
      b.disabled = this.locked;
      b.innerHTML = `<span class="lu-num"></span><span class="lu-who">${f}</span>`;
      b.addEventListener('click', () => this.tap(this.position(i)));
      this.line.append(b);
      return b;
    });
    this.ends = document.createElement('div');
    this.ends.className = 'lu-ends';
    this.append(this.line, this.ends);

    if (this.counting) {
      this.caption = document.createElement('div');
      this.caption.className = 'w-caption';
      const row = document.createElement('div');
      row.className = 'w-row';
      this.nextBtn = this.button('数下一个', 'Count the next one', () => this.countTo(this.current + 1));
      row.append(this.nextBtn);
      if (this.hasAttribute('switch')) {
        row.append(this.button('⇄ 从另一边数', '⇄ Count from the other end', () => {
          this.right = !this.right;
          this.countTo(0);
        }));
      }
      row.append(this.button('↺ 重来', '↺ Reset', () => this.countTo(0)));
      this.append(this.caption, row);
    }
    this.render();
  }

  button(zh, en, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-btn';
    b.innerHTML = T(zh, en);
    b.addEventListener('click', onClick);
    return b;
  }

  // Position (1, 2, 3 …) of the figure at index i, counted from the starting end.
  position(i) {
    return this.right ? this.n - i : i + 1;
  }

  // In teaching mode only one figure is picked: the one the count has reached.
  get current() {
    return this.picked.size ? Math.max(...this.picked) : 0;
  }

  countTo(p) {
    this.picked = new Set(p >= 1 ? [Math.min(p, this.n)] : []);
    this.changed();
  }

  tap(p) {
    if (this.counting) return this.countTo(p);
    if (this.many) {
      if (!this.picked.delete(p)) this.picked.add(p);
    } else {
      this.picked = new Set(this.picked.has(p) ? [] : [p]);
    }
    this.changed();
  }

  get value() {
    return [...this.picked].sort((a, b) => a - b).join('');
  }

  showAnswer(answer) {
    this.picked = new Set(answer === '10' ? [10] : [...answer].map(Number));
    this.render();
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  render() {
    this.cells.forEach((c, i) => {
      const p = this.position(i);
      const on = this.picked.has(p);
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
      c.setAttribute('aria-label', `${this.figures[i]} ${i + 1}`);
      c.firstChild.textContent = this.counting && p <= this.current ? p : '';
    });
    const front = this.getAttribute('ends') === 'front';
    const [l, r] = front ? [['前', 'Front'], ['后', 'Back']] : [['左', 'Left'], ['右', 'Right']];
    const flag = (isStart, arrow) => (this.counting && isStart ? ` 🚩 ${arrow}` : '');
    const flagR = this.counting && this.right ? '← 🚩 ' : '';
    this.ends.innerHTML =
      `<span>${T(l[0], l[1])}${flag(!this.right, '→')}</span><span>${flagR}${T(r[0], r[1])}</span>`;

    if (!this.counting) return;
    const k = this.current;
    const side = this.right ? r : l;
    const who = k ? this.figures[this.right ? this.n - k : k - 1] : '';
    this.caption.innerHTML = k
      ? T(`从${side[0]}${front ? "面" : "边"}数，第 ${k} 个是 ${who}`, `${who} is ${EN[k - 1]} from the ${side[1].toLowerCase()}`)
      : T('从小旗这边开始数', 'Start counting from the flag');
    this.nextBtn.disabled = k >= this.n;
  }
}

customElements.define('mq-line-up', LineUp);
