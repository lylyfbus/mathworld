// <mq-cubes heights="2,1;1,1"> — unit cubes stacked in a corner, back row first.
// <mq-cubes l="4" w="3" h="2"> — a cuboid made of unit cubes.
//   edit        − / + buttons for length, width and height (up to 6)
//   nocaption   hide the number of cubes (for tasks)
//   readonly    no buttons
// value: the number of cubes ("" until an editable box has been changed).
import { T } from '../core/i18n.js';
import { cubeCount, parseHeights } from '../core/solid.js';
import { animate, buttonRow } from './buttons.js';

const DIMS = { l: ['长', 'Length'], w: ['宽', 'Width'], h: ['高', 'Height'] };

class Cubes extends HTMLElement {
  connectedCallback() {
    if (this.svg) return;
    this.edit = this.hasAttribute('edit');
    this.size = Object.fromEntries(Object.keys(DIMS).map((k) => [k, Number(this.getAttribute(k) || 0)]));
    this.apart = 0;
    this.innerHTML = '<svg role="img" aria-label="cubes / 小方块"></svg><div class="w-caption" role="status"></div>';
    this.svg = this.firstElementChild;
    this.caption = this.lastElementChild;
    if (this.edit) {
      this.labels = {};
      for (const k of Object.keys(DIMS)) {
        const [less] = buttonRow(this, [
          ['−', () => this.bump(k, -1), `${DIMS[k][1]} less / ${DIMS[k][0]}少一格`],
          ['+', () => this.bump(k, 1), `${DIMS[k][1]} more / ${DIMS[k][0]}多一格`],
        ]);
        this.labels[k] = document.createElement('span');
        this.labels[k].className = 'cu-label';
        less.before(this.labels[k]);
      }
    }
    if (!this.hasAttribute('readonly')) [this.split] = buttonRow(this, [['', () => this.layers()]]);
    this.render();
  }

  get rows() {
    if (this.hasAttribute('heights')) return parseHeights(this.getAttribute('heights'));
    const { l, w, h } = this.size;
    return Array.from({ length: w }, () => Array(l).fill(h));
  }

  get value() {
    return this.edit && !this.touched ? '' : String(cubeCount(this.rows));
  }

  bump(k, d) {
    this.size[k] = Math.max(1, Math.min(6, this.size[k] + d));
    this.touched = true;
    this.render();
  }

  layers() {
    this.stop?.();
    const from = this.apart;
    this.goal = this.goal ? 0 : 1;
    this.stop = animate(700, (t) => {
      this.apart = from + (this.goal - from) * t;
      this.render();
    });
  }

  render() {
    const rows = this.rows;
    const depth = rows.length;
    const wide = rows[0].length;
    const tall = Math.max(...rows.flat());
    const A = 26; // half a cube across
    const B = 14; // half a cube down
    const H = 30; // one cube up
    const gap = this.apart * 34;
    const at = (x, y, z) => [(x - y) * A, (x + y) * B - z * H];
    const quad = (cls, ps) => `<polygon class="${cls}" points="${ps.map((p) => p.join()).join(' ')}"/>`;
    let html = '';
    for (let z = 0; z < tall; z++) {
      let layer = '';
      for (let y = 0; y < depth; y++) {
        for (let x = 0; x < wide; x++) {
          if (rows[y][x] <= z) continue;
          const p = (i, j, k) => at(x + i, y + j, z + k);
          layer += quad('cu-left', [p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1)]);
          layer += quad('cu-right', [p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)]);
          layer += quad('cu-top', [p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)]);
        }
      }
      html += `<g transform="translate(0 ${-z * gap})">${layer}</g>`;
    }
    const pad = 6;
    const left = -depth * A - pad;
    const width = (wide + depth) * A + 2 * pad;
    const top = -tall * H - (tall - 1) * gap - pad;
    const height = (wide + depth) * B - top + pad;
    this.svg.setAttribute('viewBox', `${left} ${top} ${width} ${height}`);
    this.svg.style.width = `min(100%, ${Math.round(width * 1.15)}px)`;
    this.svg.innerHTML = html;
    if (this.split) this.split.innerHTML = this.goal ? T('合起来', 'Put together') : T('一层一层拆开', 'Pull the layers apart');
    if (this.edit) for (const k of Object.keys(DIMS)) this.labels[k].innerHTML = T(`${DIMS[k][0]} ${this.size[k]}`, `${DIMS[k][1]} ${this.size[k]}`);
    if (this.hasAttribute('nocaption')) return;
    const n = cubeCount(rows);
    const { l, w, h } = this.size;
    this.caption.innerHTML = l
      ? T(`一层 ${l} × ${w} = ${l * w} 块，${h} 层一共 ${n} 块`, `${l} × ${w} = ${l * w} in a layer, ${h} ${h === 1 ? 'layer' : 'layers'}: ${n} cubes`)
      : this.split && !this.goal
        ? T('一共几块？', 'How many cubes?') // let the child count before the answer shows
        : T(`一共 ${n} 块`, `${n} cubes`);
  }
}

customElements.define('mq-cubes', Cubes);
