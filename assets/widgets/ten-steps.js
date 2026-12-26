// <mq-ten-steps op="+" a="8" b="5"> — adding or subtracting through ten with two ten frames, step by step.
import { T } from '../core/i18n.js';
import { tenSteps } from '../core/ten.js';
import { buttonRow } from './buttons.js';

class TenSteps extends HTMLElement {
  connectedCallback() {
    if (this.steps) return;
    this.op = this.getAttribute('op') || '+';
    this.a = Number(this.getAttribute('a'));
    this.b = Number(this.getAttribute('b'));
    this.steps = tenSteps(this.op, this.a, this.b);
    this.at = 0;
    this.innerHTML = '<div class="tw-pair"><div class="tf-grid"></div><div class="tf-grid"></div></div><div class="w-caption" role="status"></div>';
    this.cells = Array.from({ length: 20 }, (_, i) => {
      const c = document.createElement('div');
      this.querySelectorAll('.tf-grid')[i < 10 ? 0 : 1].append(c);
      return c;
    });
    this.caption = this.querySelector('.w-caption');
    const go = (n) => () => {
      this.at = n();
      this.render();
    };
    [this.back, this.next] = buttonRow(this, [
      [T('◀ 上一步', '◀ Back'), go(() => this.at - 1)],
      [T('下一步 ▶', 'Next ▶'), go(() => this.at + 1)],
      [T('↺ 重来', '↺ Reset'), go(() => 0)],
    ]);
    this.render();
  }

  words(s) {
    const { a, b } = this;
    if (this.op === '+') {
      if (s.kind === 'start') return T(`${a} + ${b} = ?`, `${a} + ${b} = ?`);
      if (s.kind === 'split') return T(`第一盒空 ${s.give} 格，把 ${b} 分成 ${s.give} 和 ${s.rest}`, `The first box has ${s.give} empty: split ${b} into ${s.give} and ${s.rest}`);
      if (s.kind === 'ten') return `${a} + ${s.give} = 10`;
      return `10 + ${s.rest} = ${s.total}`;
    }
    if (s.kind === 'start') return T(`${a} 是 10 和 ${s.ones}`, `${a} is 10 and ${s.ones}`);
    if (s.kind === 'take') return T(`从 10 里拿走 ${b}：10 − ${b} = ${s.left}`, `Take ${b} from the 10: 10 − ${b} = ${s.left}`);
    return `${s.left} + ${s.ones} = ${s.total}`;
  }

  render() {
    const s = this.steps[this.at];
    const look = { a: ' a', b: ' b', m: ' b going', x: ' a gone' };
    this.cells.forEach((c, i) => (c.className = 'tf-cell' + (look[s.cells[i]] ?? '')));
    this.caption.innerHTML = this.words(s);
    this.back.disabled = this.at === 0;
    this.next.disabled = this.at === this.steps.length - 1;
  }
}

customElements.define('mq-ten-steps', TenSteps);
