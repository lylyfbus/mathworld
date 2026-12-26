// Combines two copies of one lesson's progress, for example from a tablet and a laptop.
// Shared by the browser and the server. Starting a lesson over raises `reset`, and the copy
// with the higher `reset` wins outright, so old answers do not come back.
export const EMPTY = Object.freeze({ solved: [], total: 0, done: false, at: 0, reset: 0 });

const int = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);

export function clean(v) {
  if (!v || !Array.isArray(v.solved)) return { ...EMPTY, solved: [] };
  const solved = [...new Set(v.solved.filter((i) => Number.isInteger(i) && i >= 0 && i < 200))].sort((a, b) => a - b);
  return { solved, total: int(v.total, 200), done: v.done === true, at: int(v.at, Number.MAX_SAFE_INTEGER), reset: int(v.reset, 1e6) };
}

export function merge(x, y) {
  const a = clean(x);
  const b = clean(y);
  if (a.reset !== b.reset) return a.reset > b.reset ? a : b;
  const solved = [...new Set([...a.solved, ...b.solved])].sort((i, j) => i - j);
  // Progress saved before times were recorded has at = 0: on a tie keep whatever was achieved.
  if (a.at === b.at) return { ...a, solved, total: Math.max(a.total, b.total), done: a.done || b.done };
  return { ...(b.at > a.at ? b : a), solved };
}

export const same = (a, b) => {
  const x = clean(a);
  const y = clean(b);
  return x.total === y.total && x.done === y.done && x.at === y.at && x.reset === y.reset && x.solved.join() === y.solved.join();
};
