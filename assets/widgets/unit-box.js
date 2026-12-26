// <mq-unit-box unit="m-cm" op="*" big="2" small="35" by="3"> — an amount in two units.
//   op="*" or op="/"   steps through the working; full boxes of small units trade for one big unit
//   no op              add and take away small units; a full box trades by itself. steps="5,15" sets the buttons
// value (no op): the whole amount in small units.
import { T } from '../core/i18n.js';
import { unitSteps } from '../core/units.js';

export const UNITS = {
  'm-cm': [100, '米', 'm', '厘米', 'cm'],
  'h-min': [60, '小时', 'h', '分', 'min'],
  'ft-in': [12, '英尺', 'ft', '英寸', 'in'],
  'lb-oz': [16, '磅', 'lb', '盎司', 'oz'],
  'kg-g': [1000, '千克', 'kg', '克', 'g'],
};

class UnitBox extends HTMLElement {
  connectedCallback() {
    if (this.table) return;
    [this.per, this.bigZh, this.bigEn, this.smallZh, this.smallEn] = UNITS[this.getAttribute('unit')];
    this.big = Number(this.getAttribute('big') || 0);
    this.small = Number(this.getAttribute('small') || 0);
    this.op = this.getAttribute('op');
    this.by = Number(this.getAttribute('by') || 1);
    this.total = this.first = this.big * this.per + this.small;
    this.table = this.add('ub-table');
    this.caption = this.add('w-caption');
    if (this.op) {
      this.note = this.add('ub-note');
      this.note.setAttribute('role', 'status');
      this.steps = unitSteps(this.op, this.big, this.small, this.by, this.per);
      this.at = 0;
    }
    const row = this.add('w-row');
    const button = (label, go) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w-btn';
      b.innerHTML = label;
      b.addEventListener('click', () => {
        go();
        this.render();
        this.dispatchEvent(new Event('change', { bubbles: true }));
      });
      row.append(b);
      return b;
    };
    if (this.op) {
      this.back = button(T('◀ 上一步', '◀ Back'), () => (this.at -= 1));
      this.next = button(T('下一步 ▶', 'Next ▶'), () => (this.at += 1));
      button(T('↺ 重来', '↺ Reset'), () => (this.at = 0));
    } else {
      const sizes = (this.getAttribute('steps') || '1').split(',').map(Number);
      const move = (d) => () => (this.total = Math.max(0, Math.min(this.per * 6, this.total + d)));
      for (const d of [...sizes].reverse()) button(T(`−${d} ${this.smallZh}`, `−${d} ${this.smallEn}`), move(-d));
      for (const d of sizes) button(T(`+${d} ${this.smallZh}`, `+${d} ${this.smallEn}`), move(d));
      button(T('↺ 重来', '↺ Reset'), () => (this.total = this.first));
    }
    this.render();
  }

  add(cls) {
    const d = document.createElement('div');
    d.className = cls;
    this.append(d);
    return d;
  }

  get value() {
    return String(this.total);
  }

  bigs(n) {
    return T(`${n} ${this.bigZh}`, `${n} ${this.bigEn}`);
  }

  smalls(n) {
    return T(`${n} ${this.smallZh}`, `${n} ${this.smallEn}`);
  }

  both(b, s) {
    if (!b) return this.smalls(s);
    return s ? T(`${b} ${this.bigZh} ${s} ${this.smallZh}`, `${b} ${this.bigEn} ${s} ${this.smallEn}`) : this.bigs(b);
  }

  // Big units are solid blocks. Small units sit in boxes that hold exactly one big unit.
  draw(big, small) {
    let html = `<span class="ub-big">${this.bigs(1)}</span>`.repeat(big);
    for (let rest = small; rest > 0; rest -= this.per) {
      const n = Math.min(rest, this.per);
      const marks = this.per <= 16 ? ` style="--marks:${this.per}"` : '';
      html += `<span class="ub-box${n === this.per ? ' full' : ''}${marks && ' marked'}"${marks}><i style="width:${(n / this.per) * 100}%"></i><b>${this.smalls(n)}</b></span>`;
    }
    return html;
  }

  say(s) {
    const { per, by, bigZh, bigEn, smallZh, smallEn } = this;
    const last = s === this.steps.at(-1) ? T(' 算完了。', ' Done.') : '';
    switch (s.kind) {
      case 'start':
        return T(`按"下一步"，算 ${this.big} ${bigZh} ${this.small} ${smallZh} ${this.op === '*' ? '×' : '÷'} ${by}。`, `Press Next to work out ${this.big} ${bigEn} ${this.small} ${smallEn} ${this.op === '*' ? '×' : '÷'} ${by}.`);
      case 'times':
        return T(`两个单位分别乘 ${by}：${this.big} × ${by} = ${s.big}，${this.small} × ${by} = ${s.small}。`, `Multiply each unit by ${by}: ${this.big} × ${by} = ${s.big} and ${this.small} × ${by} = ${s.small}.`) + last;
      case 'trade-up':
        return T(`每 ${per} ${smallZh}装满一盒，换成 1 ${bigZh}。这里换了 ${s.traded} 盒，剩 ${s.small} ${smallZh}。`, `Every ${per} ${smallEn} fills a box and trades for 1 ${bigEn}. We trade ${s.traded}, and ${s.small} ${smallEn} are left.`) + last;
      case 'share-big':
        return T(`先分大单位：${this.big} ÷ ${by}，每份 ${s.share.big} ${bigZh}${s.big ? `，还剩 ${s.big} ${bigZh}不够分` : ''}。`, `Share the big unit first: ${this.big} ÷ ${by} gives ${s.share.big} ${bigEn} each${s.big ? `, with ${s.big} ${bigEn} left over` : ''}.`);
      case 'trade-down':
        return T(`把剩下的 ${s.traded} ${bigZh}换成 ${s.traded * per} ${smallZh}，加上原来的 ${this.small} ${smallZh}，一共 ${s.small} ${smallZh}。`, `Trade the ${s.traded} ${bigEn} left for ${s.traded * per} ${smallEn}. With the ${this.small} ${smallEn} we had, that makes ${s.small} ${smallEn}.`);
      default:
        return T(`再分小单位：${s.from} ÷ ${by} = ${s.share.small}，每份再得 ${s.share.small} ${smallZh}。`, `Now share the small unit: ${s.from} ÷ ${by} = ${s.share.small}, so each share gets ${s.share.small} ${smallEn} more.`) + last;
    }
  }

  render() {
    if (!this.op) {
      const big = Math.floor(this.total / this.per);
      const small = this.total % this.per;
      this.table.innerHTML = this.draw(big, small);
      this.caption.innerHTML = big
        ? `${this.both(big, small)} = ${this.smalls(this.total)}`
        : T(`${small} ${this.smallZh}，不满 1 ${this.bigZh}`, `${small} ${this.smallEn}, less than 1 ${this.bigEn}`);
      return;
    }
    const s = this.steps[this.at];
    this.table.innerHTML = this.draw(s.big, s.small) || `<span class="ub-empty">${T('分完了', 'All shared out')}</span>`;
    this.caption.innerHTML = s.share ? `${T('每份：', 'Each share: ')}${this.both(s.share.big, s.share.small)}` : this.both(s.big, s.small);
    this.note.innerHTML = this.say(s);
    this.back.disabled = this.at === 0;
    this.next.disabled = this.at === this.steps.length - 1;
  }
}

customElements.define('mq-unit-box', UnitBox);
