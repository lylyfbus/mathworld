// Entry module for every lesson page.
import { initLang } from './i18n.js';
import { initProgress } from './progress.js';
import { saveCourse, user } from './store.js';
import { refresh } from './account.js';
import { courseOfLesson } from './catalog.js';
import './exercises.js';
import '../widgets/ten-frame.js';
import '../widgets/number-bond.js';
import '../widgets/number-line.js';
import '../widgets/line-up.js';
import '../widgets/two-frames.js';
import '../widgets/number-cards.js';
import '../widgets/hundred-grid.js';
import '../widgets/place-value.js';
import '../widgets/column-calc.js';
import '../widgets/unit-box.js';
import '../widgets/fold.js';
import '../widgets/mirror-grid.js';
import '../widgets/ten-steps.js';
import '../widgets/solid.js';
import '../widgets/net.js';
import '../widgets/cubes.js';

initLang();
if (user) {
  const who = document.createElement('span');
  who.className = 'who';
  who.textContent = `👤 ${user.nickname}`;
  document.querySelector('.crumb').append(who);
  // Fetch what was done on other devices, but never keep a child waiting on a slow network.
  const ok = await Promise.race([refresh(), new Promise((r) => setTimeout(r, 1500, true))]);
  if (!ok) location.reload();
}
initProgress(document.body.dataset.lesson);
// "Back to all lessons" then opens the grade this lesson belongs to.
const course = courseOfLesson(document.body.dataset.lesson);
if (course) saveCourse(course.id);
