// Per-lesson progress: which exercises are solved. Stored in localStorage when available.
import { T } from './i18n.js';

const key = (lessonId) => 'mq.progress.' + lessonId;

export function readProgress(lessonId) {
  try {
    const v = JSON.parse(localStorage.getItem(key(lessonId)));
    if (v && Array.isArray(v.solved)) return { solved: v.solved, total: Number(v.total) || 0 };
  } catch {}
  return { solved: [], total: 0 };
}

function writeProgress(lessonId, state) {
  try {
    localStorage.setItem(key(lessonId), JSON.stringify(state));
  } catch {}
}

export function initProgress(lessonId) {
  const exercises = [...document.querySelectorAll('mq-fill, mq-choice, mq-task')];
  const sections = [...document.querySelectorAll('section.kp')];
  const nav = document.querySelector('nav.progress');
  const saved = readProgress(lessonId);
  const solved = new Set(saved.solved.filter((i) => i < exercises.length));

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
  done.innerHTML = T('🎉 这节课全部完成了！', '🎉 You finished the whole lesson!');
  document.querySelector('section.summary')?.prepend(done);

  function update() {
    sections.forEach((section, i) => {
      const own = exercises.filter((e) => section.contains(e));
      const complete = own.length > 0 && own.every((e) => e.solved);
      dots[i].classList.toggle('done', complete);
      section.classList.toggle('done', complete);
    });
    done.hidden = !(exercises.length > 0 && exercises.every((e) => e.solved));
  }

  document.addEventListener('mq-result', (e) => {
    const i = exercises.indexOf(e.target);
    if (i < 0) return;
    solved.add(i);
    writeProgress(lessonId, { solved: [...solved].sort((a, b) => a - b), total: exercises.length });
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
