// Register, log in and change the PIN. The part after # picks the view.
import { initLang, T } from './i18n.js';
import { ApiError, call, sync } from './account.js';
import { forget, giveGuestProgress, guestLessons, knownStudents, remember, saveProgress, setUser, user } from './store.js';

const panel = document.querySelector('.panel');
const $ = (selector) => panel.querySelector(selector);
let pad = null;

const ERRORS = {
  nickname: () => T('昵称要写 1 到 12 个字。', 'The nickname needs 1 to 12 characters.'),
  pin: () => T('密码要 4 个数字。', 'The PIN needs 4 digits.'),
  easy_pin: () => T('这个密码太容易猜到，换一个吧。', 'That PIN is too easy to guess. Pick another.'),
  wrong: () => T('学号或密码不对，再试一次。', 'The number or PIN is not right. Try again.'),
  locked: (e) => T(`输错太多次了，请等 ${e.data.minutes} 分钟再试。`, `Too many wrong tries. Please wait ${e.data.minutes} min.`),
  busy: () => T('试的次数太多了，请过一会儿再来。', 'Too many tries. Please come back later.'),
  number: () => T('请先填学号。', 'Enter your student number first.'),
  offline: () => T('网络不通，请稍后再试。', 'No connection. Please try again.'),
};
const showError = (e) => {
  $('.form-error').innerHTML = (ERRORS[e.code] ?? (() => T('出了点问题，请稍后再试。', 'Something went wrong. Please try again.')))(e);
};
const clearError = () => ($('.form-error').innerHTML = '');

// Four boxes and a big number pad. A real keyboard works too.
function makePad(box, { visible = false, onFull }) {
  let pin = '';
  let busy = false;
  box.classList.add('pad');
  box.innerHTML = `
    <div class="pin" role="status">${'<span></span>'.repeat(4)}</div>
    <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}
      <span></span><button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="删除 / Delete">⌫</button></div>`;
  const cells = [...box.querySelectorAll('.pin span')];
  const draw = () => {
    cells.forEach((c, i) => {
      c.textContent = i < pin.length ? (visible ? pin[i] : '●') : '';
      c.classList.toggle('on', i < pin.length);
    });
    box.querySelector('.pin').setAttribute('aria-label', `${pin.length} / 4`);
  };
  const press = async (k) => {
    if (busy) return;
    if (k === 'del') pin = pin.slice(0, -1);
    else if (pin.length < 4) pin += k;
    else return;
    clearError();
    draw();
    if (k !== 'del' && pin.length === 4 && onFull) {
      busy = true;
      await onFull(pin);
      busy = false;
    }
  };
  box.querySelector('.keys').addEventListener('click', (e) => e.target.dataset.k && press(e.target.dataset.k));
  draw();
  return { press, get pin() { return pin; }, clear() { pin = ''; draw(); } };
}
document.addEventListener('keydown', (e) => {
  if (!pad || e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^\d$/.test(e.key)) pad.press(e.key);
  else if (e.key === 'Backspace') pad.press('del');
});

const tabs = (current) => `
  <nav class="tabs">
    <a href="#login"${current === 'login' ? ' aria-current="page"' : ''}>${T('我有学号', 'I have a number')}</a>
    <a href="#register"${current === 'register' ? ' aria-current="page"' : ''}>${T('我是新同学', 'I am new')}</a>
  </nav>`;
const errorLine = '<p class="form-error" role="alert"></p>';

function showLogin() {
  const known = knownStudents();
  // Coming from "switch student", the one to pick is somebody else.
  let chosen = (known.find((k) => k.number !== user?.number) ?? known[0])?.number ?? null;
  panel.innerHTML = `${tabs('login')}
    <div class="faces"></div>
    <label class="field number-field"><span>${T('学号', 'Student number')}</span><input inputmode="numeric" autocomplete="off" maxlength="9"></label>
    <p class="pad-title">${T('4 位数字密码', '4-digit PIN')}</p>
    <div class="pad-box"></div>${errorLine}
    <p class="note">${T('忘记密码了？请找给你网址的大人重置。', 'Forgot the PIN? Ask the grown-up who runs this site to reset it.')}</p>`;
  const input = $('input');

  function drawFaces() {
    const faces = $('.faces');
    faces.innerHTML = '';
    for (const s of knownStudents()) {
      const face = document.createElement('div');
      face.className = 'face';
      face.innerHTML = `<button type="button" class="face-pick" aria-pressed="${s.number === chosen}"><span class="avatar"></span><b></b><small>${s.number}</small></button>
        <button type="button" class="face-forget" aria-label="从这台设备移除 / Remove from this device">×</button>`;
      face.querySelector('.avatar').textContent = [...s.nickname][0];
      face.querySelector('b').textContent = s.nickname;
      face.querySelector('.face-pick').addEventListener('click', () => pick(s.number));
      face.querySelector('.face-forget').addEventListener('click', () => {
        forget(s.number);
        pick(knownStudents()[0]?.number ?? null);
      });
      faces.append(face);
    }
    if (knownStudents().length) {
      const other = document.createElement('div');
      other.className = 'face';
      other.innerHTML = `<button type="button" class="face-pick" aria-pressed="${chosen === null}"><span class="avatar">+</span><b>${T('其他学号', 'Another')}</b></button>`;
      other.firstChild.addEventListener('click', () => { pick(null); input.focus(); });
      faces.append(other);
    }
    $('.number-field').hidden = chosen !== null;
  }
  function pick(number) {
    chosen = number;
    pad.clear();
    clearError();
    drawFaces();
  }

  pad = makePad($('.pad-box'), {
    onFull: async (pin) => {
      const number = chosen ?? Number(input.value.trim());
      try {
        if (!number) throw new ApiError('number');
        await enter(await call('login', { number, pin }));
      } catch (e) {
        pad.clear();
        showError(e);
      }
    },
  });
  drawFaces();
  input.addEventListener('keydown', (e) => e.key === 'Enter' && input.blur());
}

function showRegister() {
  panel.innerHTML = `${tabs('register')}
    <form>
      <label class="field"><span>${T('昵称', 'Nickname')}</span><input autocomplete="off" maxlength="12"></label>
      <p class="note">${T('不要填真实全名，比如可以叫"小星星"。', 'Please do not use your full real name. "Little Star" is fine.')}</p>
      <p class="pad-title">${T('选 4 个数字当密码，要记住哦', 'Choose a 4-digit PIN you will remember')}</p>
      <div class="pad-box"></div>${errorLine}
      <button class="btn wide" type="submit">${T('领取我的学号', 'Get my student number')}</button>
    </form>
    <p class="note center"><a href="index.html">${T('先不注册，直接学', 'Skip this and start learning')}</a></p>`;
  pad = makePad($('.pad-box'), { visible: true });
  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = $('.btn.wide');
    button.disabled = true;
    try {
      const nickname = $('input').value.trim();
      if (!nickname) throw new ApiError('nickname');
      if (pad.pin.length < 4) throw new ApiError('pin');
      await enter(await call('register', { nickname, pin: pad.pin }), true);
    } catch (err) {
      button.disabled = false;
      showError(err);
    }
  });
}

// Signed in: show a new number, and offer the progress made on this device without an account.
async function enter({ student, progress }, isNew = false) {
  setUser(student);
  remember(student);
  for (const [lesson, state] of Object.entries(progress)) saveProgress(lesson, state, student);
  const lessons = guestLessons();
  if (!isNew && !lessons) return location.replace('index.html');
  pad = null;
  // The address bar no longer names a form that is already done.
  history.replaceState(null, '', 'account.html#welcome');
  panel.innerHTML = `
    <div class="welcome">
      <p class="hello"></p>
      ${isNew ? `<p>${T('你的学号是', 'Your student number is')}</p><p class="big-number">${student.number}</p>
        <p class="note">${T('请爸爸妈妈截图，或者把学号和密码抄在本子上。', 'Ask a parent to take a screenshot, or write down the number and PIN.')}</p>` : ''}
      ${lessons ? `<label class="give"><input type="checkbox"> <span>${T(`这台设备上有 ${lessons} 节课的进度，是我做的，放进我的账号`, `The progress on this device (${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}) is mine. Add it to my account`)}</span></label>` : ''}
      <button class="btn wide" type="button">${T('开始闯关', 'Start')}</button>
    </div>`;
  $('.hello').innerHTML = isNew ? T('🎉 <b></b>，欢迎你！', '🎉 Welcome, <b></b>!') : T('<b></b>，欢迎回来！', 'Welcome back, <b></b>!');
  for (const b of panel.querySelectorAll('.hello b')) b.textContent = student.nickname;
  $('.btn').addEventListener('click', async () => {
    $('.btn').disabled = true;
    if ($('.give input')?.checked) {
      giveGuestProgress(student);
      // If this fails, the home page sends it again.
      await sync(student).catch(() => {});
    }
    location.replace('index.html');
  });
}

function showPin() {
  if (!user) return (location.hash = '#login');
  panel.innerHTML = `
    <h1>${T('改密码', 'Change PIN')}</h1>
    <p class="pad-title"></p>
    <div class="pad-box"></div>${errorLine}`;
  let old = null;
  const ask = () => {
    $('.pad-title').innerHTML = old === null ? T('先输入现在的密码', 'First, your PIN now') : T('再输入新密码', 'Now, your new PIN');
    const box = document.createElement('div');
    box.className = 'pad-box';
    $('.pad-box').replaceWith(box);
    pad = makePad(box, { visible: old !== null, onFull });
  };
  async function onFull(pin) {
    if (old === null) {
      old = pin;
      return ask();
    }
    try {
      await call('pin', { pin: old, newPin: pin });
      pad = null;
      panel.innerHTML = `<div class="welcome"><p class="hello">${T('✅ 密码改好了', '✅ PIN changed')}</p>
        <p class="note">${T('其他设备要用新密码重新登录。', 'Other devices need to log in again with the new PIN.')}</p>
        <a class="btn wide" href="index.html">${T('回到主页', 'Back to home')}</a></div>`;
    } catch (e) {
      if (e.code !== 'easy_pin') old = null;
      ask();
      showError(e);
    }
  }
  ask();
}

function route() {
  if (location.hash === '#register') showRegister();
  else if (location.hash === '#pin') showPin();
  else showLogin();
}

initLang();
addEventListener('hashchange', route);
addEventListener('pageshow', (e) => e.persisted && location.reload());
route();
