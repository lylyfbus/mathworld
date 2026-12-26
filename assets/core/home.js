// Home page: carry on, pick a grade, and that grade's lessons as a path.
import { initLang, T } from './i18n.js';
import { dropUser, readProgress, savedCourse, saveCourse, user } from './store.js';
import { call, refresh, sync } from './account.js';
import { COURSES, courseView, pickCourse } from './catalog.js';

const nextBox = document.querySelector('.next-up');
const picker = document.querySelector('.grades');
const map = document.querySelector('.map');
const account = document.querySelector('.account');
const invite = document.querySelector('.invite');
const href = (lesson) => `lessons/${lesson.id}.html`;

let course = pickCourse(savedCourse(), readProgress);

function status(l) {
  if (l.state === 'done') return T('已通过', 'Cleared');
  if (l.state === 'doing') return T(`已做 ${l.solved} / ${l.total} 题`, `${l.solved} of ${l.total} problems`);
  return T(`约 ${l.mins} 分钟`, `About ${l.mins} minutes`);
}

function renderNext(view) {
  const l = view.next;
  if (!l) {
    nextBox.innerHTML = `<p class="next-title">${T(`🏆 ${course.zh}的课全部通过了！`, `🏆 You cleared every ${course.en} lesson!`)}</p>`;
    return;
  }
  const lead = l.state === 'doing' ? T('接着学', 'Carry on') : view.cleared ? T('下一关', 'Next level') : T('从这里开始', 'Start here');
  const go = l.state === 'doing' ? T('继续', 'Continue') : T('开始', 'Start');
  nextBox.innerHTML = `
    <div><p class="next-lead">${lead}</p><p class="next-title">${T(l.zh, l.en)}</p><p class="next-status">${status(l)}</p></div>
    <a class="btn next-go" href="${href(l)}">${go}</a>`;
}

function renderPicker() {
  picker.innerHTML = COURSES.map((c) => {
    const v = courseView(c, readProgress);
    return `<button type="button" data-course="${c.id}" aria-pressed="${c === course}">${T(c.zh, c.en)} <span class="tally">⭐ ${v.cleared} / ${v.total}</span></button>`;
  }).join('');
}

function renderMap(view) {
  const stop = (l) => `
    <li class="stop ${l.state}${l === view.next ? ' next' : ''}">
      <a href="${href(l)}">
        <span class="disc" data-done="${l.state === 'done'}">${l.state === 'done' ? '⭐' : l.n}</span>
        <span class="stop-text"><span class="stop-title">${T(l.zh, l.en)}</span><span class="stop-status">${status(l)}</span></span>
      </a>
    </li>`;
  map.innerHTML = '<svg class="trail" aria-hidden="true"></svg>' + view.units.map((u, i) => `
    <details class="unit"${u.folded ? '' : ' open'}>
      <summary data-done="${u.complete}"><span class="unit-name">${T(`单元 ${i + 1} · ${u.zh}`, `Unit ${i + 1} · ${u.en}`)}</span><span class="tally">⭐ ${u.cleared} / ${u.lessons.length}</span></summary>
      <ol>${u.lessons.map(stop).join('')}</ol>
    </details>`).join('');
  for (const d of map.querySelectorAll('details')) d.addEventListener('toggle', drawTrail);
  drawTrail();
}

// A dotted line through every visible stop. Folded units are joined at their heading.
function drawTrail() {
  const box = map.getBoundingClientRect();
  const points = [];
  for (const unit of map.querySelectorAll('.unit')) {
    const marks = unit.open ? unit.querySelectorAll('.disc') : [unit.querySelector('summary')];
    for (const el of marks) {
      const r = el.getBoundingClientRect();
      points.push({ x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, done: el.dataset.done === 'true' });
    }
  }
  const svg = map.querySelector('.trail');
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  svg.innerHTML = points.slice(1).map((b, i) => {
    const a = points[i];
    const mid = (a.y + b.y) / 2;
    return `<path class="${a.done ? 'walked' : ''}" d="M${a.x} ${a.y} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}"/>`;
  }).join('');
}

function render() {
  document.body.style.setProperty('--accent', course.color);
  const view = courseView(course, readProgress);
  renderNext(view);
  renderPicker();
  renderMap(view);
}

picker.addEventListener('click', (e) => {
  const id = e.target.closest('button')?.dataset.course;
  if (!id) return;
  course = COURSES.find((c) => c.id === id);
  saveCourse(id);
  render();
  picker.querySelector(`[data-course="${id}"]`).focus();
});

function renderAccount() {
  invite.hidden = Boolean(user);
  if (!user) {
    account.innerHTML = `<a class="btn ghost" href="account.html#login">${T('登录', 'Log in')}</a>`;
    return;
  }
  account.innerHTML = `
    <details class="me">
      <summary><span class="me-name"></span><span class="me-number">${user.number}</span></summary>
      <div class="me-menu">
        <a href="account.html#login">${T('换一个同学', 'Switch student')}</a>
        <a href="account.html#pin">${T('改密码', 'Change PIN')}</a>
        <button type="button">${T('退出', 'Log out')}</button>
        <p class="me-error" role="alert"></p>
      </div>
    </details>`;
  account.querySelector('.me-name').textContent = user.nickname;
  const menu = account.querySelector('.me');
  document.addEventListener('click', (e) => menu.contains(e.target) || (menu.open = false));
  account.querySelector('button').addEventListener('click', async () => {
    try {
      // Send anything still waiting first.
      await sync().catch((e) => { if (e.status !== 401) throw e; });
      await call('logout', {});
    } catch {
      account.querySelector('.me-error').innerHTML = T('网络不通，请稍后再试。', 'No connection. Please try again.');
      return;
    }
    dropUser(user.number);
    location.reload();
  });
}

async function update() {
  if (!user) return;
  if (!(await refresh())) return location.reload();
  course = pickCourse(savedCourse() ?? course.id, readProgress);
  render();
}

initLang();
renderAccount();
render();
update();
new ResizeObserver(drawTrail).observe(map);
// Coming back with the browser's Back button can restore an old copy of the page.
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
