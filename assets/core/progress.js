// Per-lesson progress: which exercises are solved, and whether the learner marked the
// lesson as finished. Kept on this device, and in the account when signed in.
import { T } from './i18n.js';
import { celebrate } from './celebrate.js';
import { readProgress, saveProgress } from './store.js';
import { send } from './account.js';

export function initProgress(lessonId) {
  const exercises = [...document.querySelectorAll('mq-fill, mq-choice, mq-task')];
  // Progress is saved by exercise number: the place on the page, unless data-n fixes it. When a new
  // exercise goes into a published lesson, data-n keeps the old ones on their old numbers.
  const numbers = exercises.map((e, i) => Number(e.dataset.n ?? i));
  const sections = [...document.querySelectorAll('section.kp')];
  const nav = document.querySelector('nav.progress');
  const saved = readProgress(lessonId);
  const solved = new Set(saved.solved.filter((n) => numbers.includes(n)));
  const { reset } = saved;
  let finished = saved.done;
  const save = () =>
    send(lessonId, saveProgress(lessonId, { solved: [...solved], total: exercises.length, done: finished, at: Date.now(), reset }));

  for (const n of solved) exercises[numbers.indexOf(n)].restore?.();
  // Anything answered while the account was still loading.
  exercises.forEach((e, i) => e.solved && solved.add(numbers[i]));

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
    solved.add(numbers[i]);
    save();
    update();
  });

  document.querySelector('.reset-lesson')?.addEventListener('click', () => {
    send(lessonId, saveProgress(lessonId, { solved: [], total: exercises.length, done: false, at: Date.now(), reset: reset + 1 }));
    location.hash = '';
    location.reload();
  });

  update();
}
