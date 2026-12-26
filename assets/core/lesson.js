// Entry module for every lesson page.
import { initLang } from './i18n.js';
import { initProgress, saveCourse } from './progress.js';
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

initLang();
initProgress(document.body.dataset.lesson);
// "Back to all lessons" then opens the grade this lesson belongs to.
const course = courseOfLesson(document.body.dataset.lesson);
if (course) saveCourse(course.id);
