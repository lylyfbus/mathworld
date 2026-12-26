// Talks to the account API and keeps this device and the account in step.
import { same } from './merge.js';
import { allProgress, dropUser, saveProgress, user } from './store.js';

export class ApiError extends Error {
  constructor(code, status, data) {
    super(code);
    Object.assign(this, { code, status, data });
  }
}

export async function call(action, body) {
  let res, data;
  try {
    res = await fetch(new URL(`../../api/${action}`, import.meta.url), body === undefined
      ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
    data = await res.json();
  } catch {
    throw new ApiError('offline', 0);
  }
  if (!res.ok) throw new ApiError(data.error, res.status, data);
  return data;
}

// Both ways: take in what other devices did, send what the account does not have yet.
export async function sync(who = user) {
  const { student, progress } = await call('me');
  if (student.number !== who.number) throw new ApiError('signed_out', 401);
  for (const [lesson, state] of Object.entries(progress)) saveProgress(lesson, state, who);
  const items = Object.fromEntries(Object.entries(allProgress(who)).filter(([lesson, state]) => !same(state, progress[lesson])));
  if (Object.keys(items).length) await call('progress', { number: who.number, items });
}

// For opening a page: true when it is up to date or offline, false when the login has ended.
export async function refresh() {
  try {
    await sync();
  } catch (e) {
    if (e.status === 401) {
      dropUser(user.number);
      return false;
    }
  }
  return true;
}

// After each answer. A failure is fine: the next sync sends it again.
export function send(lesson, state) {
  if (user) return call('progress', { number: user.number, items: { [lesson]: state } }).catch(() => {});
}
