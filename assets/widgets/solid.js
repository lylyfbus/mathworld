// <mq-solid shapes="cuboid,cylinder"> — solid shapes to turn by dragging. Hidden edges are dashed.
//   count   buttons that count the faces, edges and vertices one at a time
import { T } from '../core/i18n.js';
import { SOLIDS, edgesOf, facing, turn } from '../core/solid.js';
import { buttonRow } from './buttons.js';

const PARTS = {
  faces: ['面', '个面', 'Faces', 'faces'],
  edges: ['棱', '条棱', 'Edges', 'edges'],
  points: ['顶点', '个顶点', 'Vertices', 'vertices'],
};

class Solid extends HTMLElement {
  connectedCallback() {
    if (this.svg) return;
    this.names = (this.getAttribute('shapes') || 'cuboid').split(',');
    this.yaw = 0.8;
    this.pitch = -0.42;
    this.innerHTML = '<svg viewBox="-125 -115 250 230" role="img"></svg><div class="w-caption" role="status"></div>';
    this.svg = this.firstElementChild;
    this.caption = this.lastElementChild;
    if (this.names.length > 1) {
      this.tabs = buttonRow(this, this.names.map((n) => [T(SOLIDS[n].zh, SOLIDS[n].en), () => this.show(n)]));
    }
    buttonRow(this, [
      [T('⟲ 转', '⟲ Turn'), () => this.spin(-0.35, 0), 'turn left / 向左转'],
      [T('转 ⟳', 'Turn ⟳'), () => this.spin(0.35, 0), 'turn right / 向右转'],
      ...(this.hasAttribute('count') ? Object.entries(PARTS).map(([k, p]) => [T(`数${p[0]}`, `Count ${p[3]}`), () => this.count(k)]) : []),
    ]);
    this.svg.addEventListener('pointerdown', (e) => {
      this.from = [e.clientX, e.clientY];
      this.svg.setPointerCapture(e.pointerId);
    });
    this.svg.addEventListener('pointermove', (e) => {
      if (!this.from) return;
      const [x, y] = this.from;
      this.from = [e.clientX, e.clientY];
      this.spin((e.clientX - x) / 90, (y - e.clientY) / 90);
    });
    for (const type of ['pointerup', 'pointercancel']) this.svg.addEventListener(type, () => (this.from = null));
    this.show(this.names[0]);
  }

  show(name) {
    this.name = name;
    this.solid = SOLIDS[name];
    this.edges = edgesOf(this.solid);
    this.counting = null;
    this.svg.setAttribute('aria-label', this.solid.en);
    this.tabs?.forEach((b, i) => b.setAttribute('aria-pressed', String(this.names[i] === name)));
    this.render();
  }

  spin(yaw, pitch) {
    this.yaw += yaw;
    this.pitch = Math.max(-1.3, Math.min(1.3, this.pitch + pitch));
    this.render();
  }

  count(part) {
    const all = { faces: this.solid.faces, edges: this.edges, points: this.solid.points }[part].length;
    this.n = this.counting === part && this.n < all ? this.n + 1 : 1;
    this.counting = part;
    this.all = all;
    this.render();
  }

  render() {
    const pts = this.solid.points.map((p) => turn(p, this.yaw, this.pitch));
    const xy = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
    const poly = (f, cls) => `<polygon class="${cls}" points="${f.map((i) => xy(pts[i])).join(' ')}"/>`;
    const line = (e, cls) => `<line class="${cls}" x1="${pts[e.ends[0]][0]}" y1="${pts[e.ends[0]][1]}" x2="${pts[e.ends[1]][0]}" y2="${pts[e.ends[1]][1]}"/>`;
    const light = this.solid.faces.map((f) => facing(f.map((i) => pts[i])));
    const seen = light.map((v) => v > 0.001);
    let back = '';
    let front = '';
    this.solid.faces.forEach((f, k) => {
      if (seen[k]) front += `<g style="opacity:${(0.45 + 0.4 * light[k]).toFixed(2)}">${poly(f, `so-face${this.solid.round && f.length < 5 ? ' curved' : ''}`)}</g>`;
    });
    for (const e of this.edges) {
      const shown = e.faces.filter((k) => seen[k]).length;
      // On a round side only the outline is drawn, not the joins between the narrow strips.
      const join = this.solid.round && e.faces.every((k) => this.solid.faces[k].length < 5);
      if (join && shown !== 1) continue;
      if (shown) front += line(e, 'so-edge');
      else back += line(e, 'so-edge hidden');
    }
    let mark = '';
    for (let i = 0; this.counting && i < this.n; i++) {
      const cls = i === this.n - 1 ? 'so-mark now' : 'so-mark';
      if (this.counting === 'faces' && i === this.n - 1) mark += poly(this.solid.faces[i], cls);
      if (this.counting === 'edges') mark += line(this.edges[i], cls);
      if (this.counting === 'points') mark += `<circle class="${cls}" cx="${pts[i][0]}" cy="${pts[i][1]}" r="6"/>`;
    }
    this.svg.innerHTML = front + back + mark;
    if (!this.counting) this.caption.innerHTML = T(this.solid.zh, this.solid.en);
    else {
      const [, zh, , en] = PARTS[this.counting];
      this.caption.innerHTML = this.n === this.all ? T(`一共 ${this.n} ${zh}`, `${this.n} ${en} in all`) : T(`第 ${this.n} ${zh}`, `Counting ${en}: ${this.n}`);
    }
  }
}

customElements.define('mq-solid', Solid);
