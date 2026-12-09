// Answer normalisation and comparison. Pure; no DOM.
import { norm, cmp } from './decimal.js';

function clean(raw) {
  return String(raw ?? '')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/／/g, '/')
    .replace(/[－−]/g, '-')
    .replace(/\s+/g, '');
}

// Returns the canonical decimal string, or null when `raw` is not a number.
export function parseAnswer(raw) {
  const s = clean(raw);
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return norm(s);
}

// true / false, or null when `raw` is blank or not a number (the try should not count).
// `expected` is a decimal string, or a fraction "a/b" that must be matched as written.
export function isCorrect(raw, expected) {
  const want = clean(expected);
  if (want.includes('/')) {
    const got = clean(raw);
    if (/^\d+\/\d+$/.test(got)) return got === want;
    return parseAnswer(raw) === null ? null : false;
  }
  const got = parseAnswer(raw);
  if (got === null) return null;
  return cmp(got, want) === 0;
}
