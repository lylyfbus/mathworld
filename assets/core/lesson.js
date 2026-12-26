// Entry module for every lesson page.
import { initLang } from './i18n.js';
import { initProgress } from './progress.js';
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
