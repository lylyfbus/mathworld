// <mq-column-calc op="+" a="2.35" b="1.8"> — written arithmetic revealed one step at a time.
// op is "+", "-", "*" or "/". value: the answer once every step has been shown, else "".
import { columnSteps } from '../core/column.js';
import { T } from '../core/i18n.js';

const SIGN = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function button(zh, en, onClick, cls = 'w-btn') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.innerHTML = T(zh, en);
  b.addEventListener('click', onClick);
  return b;
}

function cell(text = '', cls = '') {
  const c = document.createElement('span');
  c.className = 'cc-cell' + (cls ? ' ' + cls : '');
  c.textContent = text;
  return c;
}

class ColumnCalc extends HTMLElement {
  connectedCallback() {
    if (this.board) return;
    this.op = this.getAttribute('op') || '+';
    this.calc = columnSteps(this.op, this.getAttribute('a'), this.getAttribute('b'));
    this.shown = 0;

    this.board = document.createElement('div');
    this.board.className = 'cc-board';
    this.board.setAttribute('role', 'img');
    this.say = document.createElement('div');
    this.say.className = 'cc-say';
    this.say.setAttribute('role', 'status');
    const row = document.createElement('div');
    row.className = 'w-row';
    this.nextBtn = button('下一步 ▶', 'Next step ▶', () => this.step(1));
    this.backBtn = button('◀ 上一步', '◀ Back', () => this.step(-1));
    row.append(this.backBtn, this.nextBtn, button('↺ 重来', '↺ Reset', () => this.step(-this.shown)));
    this.append(this.board, this.say, row);
    this.render();
  }

  get done() {
    return this.shown >= this.calc.steps.length;
  }

  get value() {
    return this.done ? this.calc.result : '';
  }

  step(d) {
    this.shown = Math.max(0, Math.min(this.calc.steps.length, this.shown + d));
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  render() {
    const { steps, rows, raw, result } = this.calc;
    const seen = steps.slice(0, this.shown);
    const current = seen[seen.length - 1];
    this.board.replaceChildren(...(this.op === '/' ? this.division(seen, current) : this.stacked(seen, current)));
    this.board.setAttribute('aria-label', `${rows[0]} ${SIGN[this.op]} ${rows[1]}`);

    const count = `<span class="cc-count">${this.shown} / ${steps.length}</span>`;
    if (!current) {
      this.say.innerHTML = T(`按"下一步"，一步一步算 ${rows[0]} ${SIGN[this.op]} ${rows[1]}。`, `Press "Next step" to work out ${rows[0]} ${SIGN[this.op]} ${rows[1]} one step at a time.`);
    } else {
      this.say.innerHTML = count + T('', '');
      this.say.children[1].textContent = current.zh + (this.done ? ` 所以答案是 ${result}。` : '');
      this.say.children[2].textContent = current.en + (this.done ? ` So the answer is ${result}.` : '');
    }
    this.nextBtn.disabled = this.done;
    this.backBtn.disabled = this.shown === 0;
  }

  // + − × : numbers stacked and right-aligned, answer under the line.
  stacked(seen, current) {
    const { rows, raw, places: p } = this.calc;
    const extra = Math.max(0, ...this.calc.steps.filter((s) => s.col >= 0).map((s) => s.col + 1)) + (p > 0 ? 1 : 0);
    const width = Math.max(rows[0].length, rows[1].length, raw.length, extra);
    // Character position (from the right) of digit column k, skipping the decimal point.
    const pos = (k) => (p > 0 && k >= p ? k + 1 : k);
    const padded = this.shown > 0 || this.op === '*';
    const top = padded ? rows[0] : this.getAttribute('a');
    const bottom = padded ? rows[1] : this.getAttribute('b');

    const line = (text, cls, sign = '') => {
      const el = document.createElement('div');
      el.className = 'cc-row ' + cls;
      el.append(cell(sign, 'sign'));
      const chars = text.padStart(width, ' ').split('');
      chars.forEach((ch) => el.append(cell(ch === ' ' ? '' : ch, ch === '.' ? 'point' : '')));
      return el;
    };

    // Before the first step of + or −, show the numbers as the child would first write them:
    // lined up at the point but not yet padded with zeros.
    const align = (text) => {
      if (this.op === '*' || padded) return text;
      const have = text.includes('.') ? text.length - text.indexOf('.') - 1 : 0;
      return text + ' '.repeat(p - have + (have === 0 && p > 0 ? 1 : 0));
    };

    const marks = Array(width).fill('');
    const answer = Array(width).fill('');
    let pointShown = false;
    for (const s of seen) {
      if (s.point) pointShown = true;
      if (s.col < 0) continue;
      const at = width - 1 - pos(s.col);
      answer[at] = s.write;
      const next = width - 1 - pos(s.col + 1);
      if (s.carry && next >= 0) marks[next] = s.carry;
      if (s.borrow && next >= 0) marks[next] = '•';
    }
    if (pointShown && p > 0) answer[width - 1 - p] = '.';
    // Leading zeros of the whole-number part are not written.
    if (this.done) {
      const rawPadded = raw.padStart(width, ' ');
      for (let i = 0; i < width; i++) answer[i] = rawPadded[i] === ' ' ? '' : rawPadded[i];
    }

    const markRow = document.createElement('div');
    markRow.className = 'cc-row marks';
    markRow.append(cell('', 'sign'));
    marks.forEach((m) => markRow.append(cell(m)));

    const ansRow = document.createElement('div');
    ansRow.className = 'cc-row answer';
    ansRow.append(cell('', 'sign'));
    answer.forEach((ch, i) => {
      const isNew = current && current.col >= 0 && i === width - 1 - pos(current.col);
      ansRow.append(cell(ch, (ch === '.' ? 'point' : '') + (isNew ? ' new' : '')));
    });

    return [markRow, line(align(top), 'top'), line(align(bottom), 'bottom', SIGN[this.op]), ansRow];
  }

  // ÷ : short division. The quotient sits above the dividend; remainders are carried small.
  division(seen, current) {
    const { rows, raw } = this.calc;
    const dividend = rows[0];
    // Characters beyond the number as first written are the point and zeros added along the way.
    const firstAdded = this.getAttribute('a').trim().length;
    const quotient = Array(dividend.length).fill('');
    const rems = Array(dividend.length).fill('');
    let reached = -1;
    let digitIndex = 0;
    const digitPos = [];
    dividend.split('').forEach((ch, i) => {
      if (ch !== '.') digitPos[digitIndex++] = i;
    });
    for (const s of seen) {
      if (s.point) {
        quotient[dividend.indexOf('.')] = '.';
        continue;
      }
      const at = digitPos[s.col];
      quotient[at] = s.write;
      reached = Math.max(reached, at);
      const nextAt = digitPos[s.col + 1];
      if (s.carry && nextAt !== undefined) rems[nextAt] = s.carry;
    }
    // Once finished, a leading 0 in the whole-number part is not written (but 0.3 keeps its 0).
    const point = dividend.includes('.') ? dividend.indexOf('.') : dividend.length;
    if (this.done) for (let i = 0; i < point - 1 && quotient[i] === '0'; i++) quotient[i] = '';

    const qRow = document.createElement('div');
    qRow.className = 'cc-row quotient';
    qRow.append(cell('', 'sign'), cell('', 'bracket'));
    quotient.forEach((ch, i) => {
      const isNew = current && !current.point && digitPos[current.col] === i;
      qRow.append(cell(ch, (ch === '.' ? 'point' : '') + (isNew ? ' new' : '')));
    });

    const dRow = document.createElement('div');
    dRow.className = 'cc-row dividend';
    dRow.append(cell(rows[1], 'sign'), cell(')', 'bracket'));
    dividend.split('').forEach((ch, i) => {
      const added = i >= firstAdded;
      const hidden = added && i > reached && !(ch === '.' && quotient[i] === '.');
      const c = cell(hidden ? '' : ch, (ch === '.' ? 'point' : '') + (added ? ' added' : ''));
      if (rems[i]) {
        const r = document.createElement('sup');
        r.textContent = rems[i];
        c.prepend(r);
      }
      dRow.append(c);
    });
    return [qRow, dRow];
  }
}

customElements.define('mq-column-calc', ColumnCalc);
