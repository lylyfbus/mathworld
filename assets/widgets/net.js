// <mq-net cells="1-2,2-1,2-2,2-3,3-2,4-2"> — six squares (row-column) that fold up, perhaps into a cube.
//   cells   several nets separated by ";" add a button to go through them
//   labels  numbers the squares in the order given
//   flat    just the flat picture, small, for answer choices
import { T } from '../core/i18n.js';
import { foldNet, netWorks, parseNet, turn } from '../core/solid.js';
import { animate, buttonRow } from './buttons.js';

class Net extends HTMLElement {
  connectedCallback() {
    if (this.svg) return;
    this.nets = this.getAttribute('cells').split(';').map(parseNet);
    this.i = 0;
    this.t = 0;
    this.goal = 0;
    this.innerHTML = '<svg viewBox="-125 -125 250 250" role="img" aria-label="net / 展开图"></svg>';
    this.svg = this.firstElementChild;
    if (!this.hasAttribute('flat')) {
      this.caption = document.createElement('div');
      this.caption.className = 'w-caption';
      this.caption.setAttribute('role', 'status');
      this.append(this.caption);
      const items = [['', () => this.fold()]];
      if (this.nets.length > 1) items.push([T('换一个 →', 'Next one →'), () => this.other()]);
      [this.foldBtn] = buttonRow(this, items);
    }
    this.render();
  }

  other() {
    this.stop?.();
    this.i = (this.i + 1) % this.nets.length;
    this.t = this.goal = 0;
    this.render();
  }

  fold() {
    this.stop?.();
    this.goal = 1 - this.goal;
    const from = this.t;
    this.stop = animate(1600, (k) => {
      this.t = k === 1 ? this.goal : from + (this.goal - from) * k;
      this.render();
    });
  }

  render() {
    const cells = this.nets[this.i];
    const faces = foldNet(cells, this.t).map((sq) => sq.map((p) => turn(p, -0.6 * this.t, -0.45 * this.t)));
    const all = faces.flat();
    const box = [0, 1].map((k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))]);
    const size = Math.min(62, 230 / Math.max(box[0][1] - box[0][0], box[1][1] - box[1][0]));
    const put = (p) => [0, 1].map((k) => (p[k] - (box[k][0] + box[k][1]) / 2) * size);
    const depth = (sq) => sq.reduce((s, p) => s + p[2], 0);
    this.svg.innerHTML = faces
      .map((sq, i) => ({ sq, i, d: depth(sq) }))
      .sort((a, b) => a.d - b.d)
      .map(({ sq, i }) => {
        const p = sq.map(put);
        const mid = [0, 1].map((k) => p.reduce((s, q) => s + q[k], 0) / 4);
        const label = this.hasAttribute('labels') ? `<text x="${mid[0]}" y="${mid[1]}">${i + 1}</text>` : '';
        return `<polygon class="ne-face c${i % 3}" points="${p.map((q) => q.map((v) => v.toFixed(1)).join()).join(' ')}"/>${label}`;
      })
      .join('');
    if (!this.caption) return;
    this.foldBtn.innerHTML = this.goal ? T('展开', 'Unfold') : T('折起来', 'Fold it up');
    this.caption.innerHTML = this.t < 1 ? '' : netWorks(cells)
      ? T('✅ 折成了正方体', '✅ It makes a cube')
      : T('❌ 有两个面叠在一起，盒子缺一面', '❌ Two faces overlap, so one side is open');
  }
}

customElements.define('mq-net', Net);
