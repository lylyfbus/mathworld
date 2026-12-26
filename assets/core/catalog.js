// Every course, unit and lesson, in learning order. Add a new lesson here to put it on the home page.
export const COURSES = [
  {
    id: 'g1', zh: '一年级', en: 'Grade 1', color: '#d64a22',
    units: [
      { zh: '10 以内的加减法', en: 'Adding and Subtracting within 10', lessons: [
        { id: 'g1-addition-within-10', zh: '10 以内的加法', en: 'Addition within 10', mins: 30 },
        { id: 'g1-subtraction-within-10', zh: '10 以内的减法', en: 'Subtraction within 10', mins: 30 },
      ] },
      { zh: '认识更多的数', en: 'More about Numbers', lessons: [
        { id: 'g1-ordinal-numbers', zh: '第几', en: 'Ordinal Numbers', mins: 30 },
        { id: 'g1-numbers-to-20', zh: '20 以内的数', en: 'Numbers to 20', mins: 30 },
      ] },
      { zh: '20 以内的加减法', en: 'Adding and Subtracting within 20', lessons: [
        { id: 'g1-addition-within-20', zh: '20 以内的加法', en: 'Addition within 20', mins: 30 },
        { id: 'g1-subtraction-within-20', zh: '20 以内的减法', en: 'Subtraction within 20', mins: 30 },
      ] },
    ],
  },
  {
    id: 'g4', zh: '四年级', en: 'Grade 4', color: '#1d7a8c',
    units: [
      { zh: '小数', en: 'Decimals', lessons: [
        { id: 'g4-decimals', zh: '小数', en: 'Decimals', mins: 30 },
        { id: 'g4-decimal-operations', zh: '小数四则运算', en: 'Operations with Decimals', mins: 30 },
      ] },
      { zh: '测量和图形', en: 'Measurement and Shapes', lessons: [
        { id: 'g4-measures', zh: '计量单位的乘除', en: 'Multiplying and Dividing Measures', mins: 30 },
        { id: 'g4-symmetry', zh: '对称', en: 'Symmetry', mins: 30 },
        { id: 'g4-solids', zh: '立体图形', en: 'Solid Figures', mins: 30 },
        { id: 'g4-volume', zh: '体积', en: 'Volume', mins: 30 },
      ] },
    ],
  },
];

export const lessonsOf = (course) => course.units.flatMap((u) => u.lessons);
export const courseOfLesson = (lessonId, courses = COURSES) =>
  courses.find((c) => lessonsOf(c).some((l) => l.id === lessonId));

// Finished units fold up once a course has more lessons than this.
export const FOLD_ABOVE = 10;

// What the home page shows for one course. read(lessonId) gives { solved, total, done, at }.
export function courseView(course, read) {
  let n = 0;
  const units = course.units.map((u) => {
    const lessons = u.lessons.map((l) => {
      const p = read(l.id);
      n += 1;
      return { ...l, n, solved: p.solved.length, total: p.total, at: p.at, state: p.done ? 'done' : p.solved.length ? 'doing' : 'todo' };
    });
    const cleared = lessons.filter((l) => l.state === 'done').length;
    return { ...u, lessons, cleared, complete: cleared === lessons.length };
  });
  const all = units.flatMap((u) => u.lessons);
  for (const u of units) u.folded = u.complete && all.length > FOLD_ABOVE;
  // Carry on with the lesson worked on most recently, otherwise the first one not cleared yet.
  const doing = all.filter((l) => l.state === 'doing').sort((a, b) => b.at - a.at);
  const next = doing[0] ?? all.find((l) => l.state === 'todo') ?? null;
  return { units, next, cleared: units.reduce((s, u) => s + u.cleared, 0), total: all.length };
}

// The course to open: the one used last, otherwise one with progress, otherwise the first.
export function pickCourse(savedId, read, courses = COURSES) {
  return (
    courses.find((c) => c.id === savedId) ??
    courses.find((c) => lessonsOf(c).some((l) => read(l.id).solved.length || read(l.id).done)) ??
    courses[0]
  );
}
