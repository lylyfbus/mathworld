// Per-lesson progress: which exercises are solved, and whether the learner marked the
// lesson as finished. `at` is when it was last worked on. Stored in localStorage when available.
import { T } from './i18n.js';
import { celebrate } from './celebrate.js';

const key = (lessonId) => 'mq.progress.' + lessonId;

export function readProgress(lessonId) {
  try {
    const v = JSON.parse(localStorage.getItem(key(lessonId)));
    if (v && Array.isArray(v.solved)) return { solved: v.solved, total: Number(v.total) || 0, done: v.done === true, at: Number(v.at) || 0 };
  } catch {}
  return { solved: [], total: 0, done: false, at: 0 };
}

function writeProgress(lessonId, state) {
  try {
    localStorage.setItem(key(lessonId), JSON.stringify(state));
  } catch {}
}

const COURSE_KEY = 'mq.course';

export function savedCourse() {
  try {
    return localStorage.getItem(COURSE_KEY);
  } catch {
    return null;
  }
}

export function saveCourse(id) {
  try {
    localStorage.setItem(COURSE_KEY, id);
  } catch {}
}

export function initProgress(lessonId) {
  const exercises = [...document.querySelectorAll('mq-fill, mq-choice, mq-task')];
  const sections = [...document.querySelectorAll('section.kp')];
  const nav = document.querySelector('nav.progress');
  const saved = readProgress(lessonId);
  const solved = new Set(saved.solved.filter((i) => i < exercises.length));
  let finished = saved.done;
  const save = () =>
    writeProgress(lessonId, { solved: [...solved].sort((a, b) => a - b), total: exercises.length, done: finished, at: Date.now() });

  for (const i of solved) exercises[i].restore?.();

  const dots = sections.map((section, i) => {
    const a = document.createElement('a');
    a.href = '#' + section.id;
    a.className = 'dot';
    a.textContent = section.classList.contains('advanced') ? '★' : section.classList.contains('capstone') ? '🏁' : String(i + 1);
    const title = section.querySelector('h2');
    if (title) a.title = title.textContent.trim().replace(/\s+/g, ' ');
    nav?.append(a);
    return a;
  });

  const done = document.createElement('p');
  done.className = 'all-done';
  done.hidden = true;
  done.innerHTML = T('🎉 所有题目都做完了！', '🎉 You solved every problem!');
  document.querySelector('section.summary')?.prepend(done);

  // The learner (or parent) marks the lesson as finished by hand: a level cleared on the home page.
  const panel = document.createElement('div');
  panel.className = 'finish';
  const finishMsg = document.createElement('p');
  finishMsg.className = 'finish-msg';
  finishMsg.setAttribute('role', 'status');
  const finishBtn = document.createElement('button');
  finishBtn.type = 'button';
  const homeLink = document.createElement('a');
  homeLink.className = 'btn finish-home';
  homeLink.href = '../index.html';
  homeLink.innerHTML = T('回到关卡地图 →', 'Back to the level map →');
  panel.append(finishMsg, finishBtn, homeLink);
  const summary = document.querySelector('section.summary');
  summary?.insertBefore(panel, summary.querySelector('.reset-lesson'));

  function renderFinish() {
    panel.classList.toggle('is-done', finished);
    finishBtn.className = finished ? 'btn ghost finish-btn' : 'btn finish-btn';
    finishBtn.innerHTML = finished ? T('↩ 取消完成', '↩ Mark as not finished') : T('🏁 我完成了这节课', '🏁 I finished this lesson');
    finishMsg.innerHTML = finished
      ? T('🏆 这一关通过了！', '🏆 Level cleared!')
      : T('学完了就点下面的按钮，点亮这一关。', 'When you are done, press the button to light up this level.');
    homeLink.hidden = !finished;
  }
  finishBtn.addEventListener('click', () => {
    finished = !finished;
    save();
    renderFinish();
    update();
    if (finished) celebrate();
  });
  renderFinish();

  function update() {
    sections.forEach((section, i) => {
      const own = exercises.filter((e) => section.contains(e));
      const complete = own.length > 0 && own.every((e) => e.solved);
      dots[i].classList.toggle('done', complete);
      section.classList.toggle('done', complete);
    });
    const all = exercises.length > 0 && exercises.every((e) => e.solved);
    done.hidden = !all;
    finishBtn.classList.toggle('ready', all && !finished);
  }

  document.addEventListener('mq-result', (e) => {
    const i = exercises.indexOf(e.target);
    if (i < 0) return;
    solved.add(i);
    save();
    update();
  });

  const reset = document.querySelector('.reset-lesson');
  reset?.addEventListener('click', () => {
    try {
      localStorage.removeItem(key(lessonId));
    } catch {}
    location.hash = '';
    location.reload();
  });

  update();
}
