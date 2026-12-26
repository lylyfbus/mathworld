// Exercise elements: <mq-fill>, <mq-choice>, <mq-task>.
// Each dispatches a bubbling "mq-result" event once it is solved.
import { isCorrect } from './check.js';
import { T } from './i18n.js';

const MAX_TRIES = 3;
const PRAISE = [
  ['答对了！', 'Correct!'],
  ['真棒！', 'Great job!'],
  ['没错，就是这样！', "Yes, that's it!"],
  ['做得好！', 'Well done!'],
];
let praiseIndex = 0;

class Exercise extends HTMLElement {
  tries = 0;
  solved = false;

  makeFeedback() {
    this.fb = document.createElement('span');
    this.fb.className = 'fb';
    this.fb.setAttribute('role', 'status');
    this.append(this.fb);
  }

  say(kind, zh, en) {
    this.fb.className = 'fb ' + kind;
    this.fb.innerHTML = T('', '');
    this.fb.children[0].textContent = zh;
    this.fb.children[1].textContent = en;
  }

  notANumber() {
    this.say('ask', '请先输入一个数。', 'Type a number first.');
  }

  succeed() {
    const [zh, en] = PRAISE[praiseIndex++ % PRAISE.length];
    this.say('ok', '⭐ ' + zh, '⭐ ' + en);
    this.finish(true);
  }

  // Returns true when the tries are used up and the answer was revealed.
  fail() {
    this.tries += 1;
    this.classList.remove('shake');
    void this.offsetWidth; // restart the animation
    this.classList.add('shake');
    if (this.tries >= MAX_TRIES) {
      this.reveal();
      this.finish(false);
      return true;
    }
    const zh = this.getAttribute('hint-zh') || '再想一想，看看上面的图。';
    const en = this.getAttribute('hint-en') || 'Not yet. Look at the picture above and try again.';
    this.say('no', '💡 ' + zh, '💡 ' + en);
    return false;
  }

  reveal() {}
  lock() {}

  finish(correct) {
    this.solved = true;
    this.classList.add('solved');
    this.classList.toggle('revealed', !correct);
    this.lock();
    this.dispatchEvent(new CustomEvent('mq-result', { bubbles: true, detail: { correct } }));
  }

  // Restore a previously solved exercise without firing events.
  restore() {
    this.solved = true;
    this.classList.add('solved');
    this.reveal(true);
    this.lock();
    this.say('ok', '✓ 已完成', '✓ Done');
  }
}

function checkButton() {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'check';
  b.innerHTML = T('检查', 'Check');
  return b;
}

class Fill extends Exercise {
  connectedCallback() {
    if (this.input) return;
    const answer = this.getAttribute('answer') || '';
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.inputMode = answer.includes('/') ? 'text' : 'decimal';
    this.input.autocomplete = 'off';
    this.input.setAttribute('aria-label', 'answer / 答案');
    this.input.style.width = `${Math.max(2, answer.length) + 1.6}em`;
    this.button = checkButton();
    // The unit written after the box belongs next to the number, before the Check button.
    const unit = [];
    for (let s = this.nextElementSibling; s?.matches('span[lang]'); s = s.nextElementSibling) unit.push(s);
    this.append(this.input, ...unit, this.button);
    this.makeFeedback();
    this.button.addEventListener('click', () => this.check());
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.check();
    });
  }

  check() {
    if (this.solved) return;
    const r = isCorrect(this.input.value, this.getAttribute('answer'));
    if (r === null) this.notANumber();
    else if (r) this.succeed();
    else this.fail();
  }

  reveal(quiet) {
    const a = this.getAttribute('answer');
    this.input.value = a;
    if (!quiet) this.say('shown', `答案是 ${a}。回头再看一遍上面的讲解。`, `The answer is ${a}. Look back at the explanation above.`);
  }

  lock() {
    this.input.readOnly = true;
    this.button.disabled = true;
  }
}

class Choice extends Exercise {
  connectedCallback() {
    if (this.fb) return;
    this.options = [...this.querySelectorAll('button')];
    for (const b of this.options) {
      b.type = 'button';
      b.addEventListener('click', () => this.pick(b));
    }
    this.makeFeedback();
  }

  pick(b) {
    if (this.solved) return;
    if (b.hasAttribute('data-correct')) {
      b.classList.add('right');
      this.succeed();
    } else {
      b.classList.add('wrong');
      b.disabled = true;
      this.fail();
    }
  }

  reveal(quiet) {
    const right = this.options.find((b) => b.hasAttribute('data-correct'));
    right.classList.add('right');
    if (!quiet) this.say('shown', '正确的选项已经标出来了。', 'The right choice is now marked.');
  }

  lock() {
    for (const b of this.options) b.disabled = true;
  }
}

// Checks the `value` of a widget: <mq-task for="widgetId" answer="0.37">
class Task extends Exercise {
  connectedCallback() {
    if (this.button) return;
    this.button = checkButton();
    this.append(this.button);
    this.makeFeedback();
    this.button.addEventListener('click', () => this.check());
  }

  get widget() {
    return document.getElementById(this.getAttribute('for'));
  }

  check() {
    if (this.solved) return;
    const r = isCorrect(this.widget ? this.widget.value : '', this.getAttribute('answer'));
    if (r === null) this.say('ask', '先在上面的图上动手做一做。', 'Use the picture above first.');
    else if (r) this.succeed();
    else this.fail();
  }

  reveal(quiet) {
    const a = this.getAttribute('answer');
    // Widgets that can draw the answer do so; the others get it in words.
    const drawn = typeof this.widget?.showAnswer === 'function';
    if (drawn) this.widget.showAnswer(a);
    if (quiet) return;
    if (drawn) this.say('shown', '正确答案已经在图上标出来了。', 'The right answer is now marked in the picture.');
    else this.say('shown', `图上应该是 ${a}。`, `The picture should show ${a}.`);
  }

  lock() {
    this.button.disabled = true;
  }
}

customElements.define('mq-fill', Fill);
customElements.define('mq-choice', Choice);
customElements.define('mq-task', Task);
