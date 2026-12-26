// What this device remembers. A guest and each student have separate progress:
//   mq.progress.<lesson>            guest
//   mq.u1001.progress.<lesson>      student 1001
// A page keeps the student it was opened with, even if another tab switches to someone else.
import { clean, merge } from './merge.js';

const get = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const put = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const USER = 'mq.user';
const KNOWN = 'mq.students';

export const user = get(USER);
export const setUser = (student) => put(USER, student);
// Only if this device has not moved on to somebody else meanwhile.
export function dropUser(number) {
  if (get(USER)?.number === number) put(USER, null);
}

export const knownStudents = () => get(KNOWN) ?? [];
export const remember = (s) => put(KNOWN, [s, ...knownStudents().filter((k) => k.number !== s.number)].slice(0, 6));
export const forget = (number) => put(KNOWN, knownStudents().filter((k) => k.number !== number));

const base = (who) => (who ? `mq.u${who.number}.` : 'mq.');
const progressKey = (who, lesson) => `${base(who)}progress.${lesson}`;

export const readProgress = (lesson, who = user) => clean(get(progressKey(who, lesson)));

// Always merges, so nothing another tab or device saved is lost. Returns what is stored now.
export function saveProgress(lesson, state, who = user) {
  const next = merge(get(progressKey(who, lesson)), state);
  put(progressKey(who, lesson), next);
  return next;
}

// Every lesson with something in it.
export function allProgress(who = user) {
  const start = progressKey(who, '');
  const found = {};
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(start)) found[key.slice(start.length)] = readProgress(key.slice(start.length), who);
    }
  } catch {}
  return found;
}

export const guestLessons = () => Object.values(allProgress(null)).filter((p) => p.solved.length || p.done).length;

// Hands the guest's progress to a student. It leaves the guest, so it cannot go to a second child too.
export function giveGuestProgress(student) {
  for (const [lesson, state] of Object.entries(allProgress(null))) {
    saveProgress(lesson, state, student);
    put(progressKey(null, lesson), null);
  }
}

export const savedCourse = () => get(`${base(user)}course`);
export const saveCourse = (id) => put(`${base(user)}course`, id);
