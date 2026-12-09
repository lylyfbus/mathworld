// <mq-number-bond whole="7" a="3" b="?"> — a whole and its two parts.
// Any of the three may be "?"; that circle gets − / + buttons (0–10).
// value: the number chosen for the first "?" ("" until the child picks one).

const SVG = 'http://www.w3.org/2000/svg';

class NumberBond extends HTMLElement {
  connectedCallback() {
    if (this.box) return;
    this.locked = this.hasAttribute('readonly');
    this.state = {};
    this.box = document.createElement('div');
    this.box.className = 'nb';
    this.svg = document.createElementNS(SVG, 'svg');
    this.box.append(this.svg);
    this.nodes = {};
    for (const key of ['whole', 'a', 'b']) {
      const raw = this.getAttribute(key) ?? '?';
      const ask = raw === '?';
      this.state[key] = ask ? null : Number(raw);
      const node = document.createElement('div');
      node.className = 'nb-node' + (key === 'whole' ? ' nb-whole' : '') + (ask ? ' ask' : '');
      const circle = document.createElement('div');
      circle.className = 'nb-circle';
      node.append(circle);
      if (ask && !this.locked) {
        const step = document.createElement('div');
        step.className = 'nb-step';
        for (const d of [-1, 1]) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'w-btn';
          b.textContent = d < 0 ? '−' : '+';
          b.setAttribute('aria-label', d < 0 ? 'one less / 少一个' : 'one more / 多一个');
          b.addEventListener('click', () => this.bump(key, d));
          step.append(b);
        }
        node.append(step);
      }
      this.nodes[key] = { node, circle, ask };
      this.box.append(node);
    }
    this.append(this.box);
    this.render();
    this.observer = new ResizeObserver(() => this.drawLines());
    this.observer.observe(this.box);
  }

  disconnectedCallback() {
    this.observer?.disconnect();
  }

  bump(key, d) {
    const cur = this.state[key] ?? 0;
    this.state[key] = Math.max(0, Math.min(10, cur + (this.state[key] === null && d < 0 ? 0 : d)));
    this.render();
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  get value() {
    const key = ['whole', 'a', 'b'].find((k) => this.nodes[k].ask);
    return key && this.state[key] !== null ? String(this.state[key]) : '';
  }

  render() {
    for (const key of ['whole', 'a', 'b']) {
      const v = this.state[key];
      this.nodes[key].circle.textContent = v === null ? '?' : String(v);
    }
    this.drawLines();
  }

  drawLines() {
    const box = this.box.getBoundingClientRect();
    if (!box.width) return;
    const centre = (key) => {
      const r = this.nodes[key].circle.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    };
    const [wx, wy] = centre('whole');
    this.svg.replaceChildren(
      ...['a', 'b'].map((key) => {
        const [x, y] = centre(key);
        const line = document.createElementNS(SVG, 'line');
        line.setAttribute('x1', wx);
        line.setAttribute('y1', wy);
        line.setAttribute('x2', x);
        line.setAttribute('y2', y);
        line.setAttribute('stroke', '#1f2a37');
        line.setAttribute('stroke-width', '4');
        return line;
      })
    );
  }
}

customElements.define('mq-number-bond', NumberBond);
