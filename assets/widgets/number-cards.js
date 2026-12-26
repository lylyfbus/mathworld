// <mq-number-cards ones="3"> — a "10" card and a ones card. Sliding the ones card over the 0
// shows why ten and three is written 13, not 103.
import { T } from '../core/i18n.js';

class NumberCards extends HTMLElement {
  connectedCallback() {
    if (this.box) return;
    this.ones = Number(this.getAttribute('ones') || 3);
    this.joined = false;
    this.box = document.createElement('div');
    this.box.className = 'nc-box';
    this.box.innerHTML = '<span class="nc-card ten"><b>1</b><b>0</b></span><span class="nc-card one"></span>';
    this.caption = document.createElement('div');
    this.caption.className = 'w-caption';
    const row = document.createElement('div');
    row.className = 'w-row';
    const make = (go) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'w-btn';
      b.addEventListener('click', go);
      row.append(b);
      return b;
    };
    this.joinBtn = make(() => {
      this.joined = !this.joined;
      this.render();
    });
    make(() => {
      this.ones = (this.ones % 9) + 1;
      this.joined = false;
      this.render();
    }).innerHTML = T('换一个数', 'Another number');
    this.append(this.box, this.caption, row);
    this.render();
  }

  get value() {
    return String(10 + this.ones);
  }

  render() {
    this.box.classList.toggle('joined', this.joined);
    this.box.lastChild.textContent = this.ones;
    this.joinBtn.innerHTML = this.joined ? T('分开', 'Pull apart') : T('合起来', 'Put together');
    this.caption.textContent = this.joined ? `10 + ${this.ones} = ${this.value}` : `10 + ${this.ones}`;
  }
}

customElements.define('mq-number-cards', NumberCards);
