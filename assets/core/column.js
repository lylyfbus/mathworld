// Step-by-step written arithmetic for decimals, in the order a child works it. Pure; no DOM.
//
// columnSteps(op, a, b) -> { op, rows, raw, result, places, steps }
//   op      "+", "-", "*" (b is a one-digit whole number) or "/" (b is 1–9)
//   rows    the two numbers as written in the layout (padded with zeros where needed)
//   raw     the answer as written in the layout (may keep trailing or leading zeros)
//   result  the answer in canonical form
//   steps   [{ col, write, carry?, borrow?, point?, zh, en }]
//           col counts digits from the right for + − ×, from the left for ÷; -1 for a step
//           that writes no digit. `carry` is the digit carried (the remainder, for ÷).
import { add, sub, mul, cmp, norm, fixed, places } from './decimal.js';

const INT_ZH = ['个位', '十位', '百位', '千位', '万位'];
const INT_EN = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands'];
const FRAC_ZH = ['十分位', '百分位', '千分位', '万分位', '十万分位', '百万分位'];
const FRAC_EN = ['tenths', 'hundredths', 'thousandths', 'ten-thousandths', 'hundred-thousandths', 'millionths'];
const MAX_EXTRA_ZEROS = 4;

// power: 0 = ones, 1 = tens, -1 = tenths …
function placeName(power) {
  return power >= 0 ? [INT_ZH[power], INT_EN[power]] : [FRAC_ZH[-power - 1], FRAC_EN[-power - 1]];
}

function addSub(op, a, b) {
  if (op === '-' && cmp(a, b) < 0) throw new RangeError(`${a} − ${b} is below zero`);
  const p = Math.max(places(a), places(b));
  const rows = [fixed(a, p), fixed(b, p)];
  const len = Math.max(...rows.map((r) => r.replace('.', '').length));
  const [da, db] = rows.map((r) => r.replace('.', '').padStart(len, '0').split('').map(Number));
  const result = op === '+' ? add(a, b) : sub(a, b);
  const steps = [];

  if (p > 0) {
    const padded = places(a) !== places(b);
    steps.push({
      col: -1,
      zh: '把小数点对齐，相同数位就对齐了。' + (padded ? '位数少的，在末尾补 0。' : ''),
      en: 'Line up the decimal points so the same places line up.' + (padded ? ' Fill the empty place with a 0.' : ''),
    });
  }

  let carry = 0;
  for (let i = 0; i < len; i++) {
    const x = da[len - 1 - i];
    const y = db[len - 1 - i];
    const [zhName, enName] = placeName(i - p);
    if (op === '+') {
      const s = x + y + carry;
      const w = s % 10;
      const c = Math.floor(s / 10);
      steps.push({
        col: i,
        write: String(w),
        ...(c ? { carry: String(c) } : {}),
        zh: `${zhName}：${x} + ${y}${carry ? ' + 进上来的 1' : ''} = ${s}。写 ${w}${c ? '，向前一位进 1' : ''}。`,
        en: `${cap(enName)}: ${x} + ${y}${carry ? ' + the carried 1' : ''} = ${s}. Write ${w}${c ? ' and carry 1 to the next place' : ''}.`,
      });
      carry = c;
    } else {
      const top = x - carry;
      const lent = carry ? (x === 0 ? '' : `${x} 借走 1 还剩 ${top}。`) : '';
      const lentEn = carry ? (x === 0 ? '' : `${x} lent 1, so ${top} is left. `) : '';
      if (top < y) {
        const big = top + 10;
        const w = big - y;
        steps.push({
          col: i,
          write: String(w),
          borrow: true,
          zh:
            x === 0 && carry
              ? `${zhName}：0 已经被借走 1，再向前一位借 1 当 10，变成 9。9 − ${y} = ${w}。`
              : `${zhName}：${lent}${top} 不够减 ${y}，向前一位借 1 当 10。${big} − ${y} = ${w}。`,
          en:
            x === 0 && carry
              ? `${cap(enName)}: this 0 already lent 1, so regroup again from the next place to get 9. 9 − ${y} = ${w}.`
              : `${cap(enName)}: ${lentEn}${top} is too small to take away ${y}. Regroup 1 from the next place as 10. ${big} − ${y} = ${w}.`,
        });
        carry = 1;
      } else {
        const w = top - y;
        steps.push({
          col: i,
          write: String(w),
          zh: `${zhName}：${lent}${top} − ${y} = ${w}。写 ${w}。`,
          en: `${cap(enName)}: ${lentEn}${top} − ${y} = ${w}. Write ${w}.`,
        });
        carry = 0;
      }
    }
  }
  if (op === '+' && carry) {
    steps.push({ col: len, write: '1', zh: '把进上来的 1 写在最前面。', en: 'Write the carried 1 at the front.' });
  }
  if (p > 0) {
    steps.push({
      col: -1,
      point: true,
      zh: '在答案里点上小数点，和上面的小数点对齐。',
      en: 'Put the decimal point in the answer, right under the other points.',
    });
  }
  return { op, rows, raw: fixed(result, p), result, places: p, steps };
}

function times(a, b) {
  if (!/^\d$/.test(b)) throw new RangeError('The multiplier must be a one-digit whole number');
  const p = places(a);
  const top = fixed(a, p);
  const digits = top.replace('.', '').replace(/^0+(?=\d)/, '');
  const n = Number(b);
  const result = mul(a, b);
  const raw = fixed(result, p);
  const steps = [];

  if (p > 0) {
    steps.push({
      col: -1,
      zh: `先不看小数点，当成整数来乘：${digits} × ${b}。`,
      en: `Ignore the decimal point for now and multiply whole numbers: ${digits} × ${b}.`,
    });
  }
  let carry = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]);
    const s = d * n + carry;
    const w = s % 10;
    const c = Math.floor(s / 10);
    steps.push({
      col: i,
      write: String(w),
      ...(c ? { carry: String(c) } : {}),
      zh: `${d} × ${n}${carry ? ` + 进上来的 ${carry}` : ''} = ${s}。写 ${w}${c ? `，向前一位进 ${c}` : ''}。`,
      en: `${d} × ${n}${carry ? ` + the carried ${carry}` : ''} = ${s}. Write ${w}${c ? ` and carry ${c}` : ''}.`,
    });
    carry = c;
  }
  if (carry) {
    steps.push({ col: digits.length, write: String(carry), zh: `把进上来的 ${carry} 写在最前面。`, en: `Write the carried ${carry} at the front.` });
  }
  if (p > 0) {
    const short = raw.replace('.', '').length > digits.length + (carry ? 1 : 0);
    steps.push({
      col: -1,
      point: true,
      zh: `${top} 有 ${p} 位小数，所以积也从右边数出 ${p} 位，点上小数点。${short ? '位数不够，前面用 0 补。' : ''}`,
      en: `${top} has ${p} decimal place${p > 1 ? 's' : ''}, so count ${p} place${p > 1 ? 's' : ''} from the right in the product and put the point there.${short ? ' Fill the front with 0.' : ''}`,
    });
  }
  return { op: '*', rows: [top, b], raw, result, places: p, steps };
}

function divide(a, b) {
  if (!/^[1-9]$/.test(b)) throw new RangeError('The divisor must be a whole number from 1 to 9');
  const n = Number(b);
  let dividend = norm(a);
  let hasPoint = dividend.includes('.');
  let quotient = '';
  let rem = 0;
  let extra = 0;
  let col = 0;
  const steps = [];
  const pointStep = () =>
    steps.push({
      col: -1,
      point: true,
      zh: '商的小数点要和被除数的小数点对齐。',
      en: 'Put the decimal point in the quotient right above the point in the dividend.',
    });

  for (let i = 0; ; i++) {
    if (i >= dividend.length) {
      if (rem === 0) break;
      if (extra >= MAX_EXTRA_ZEROS) throw new RangeError(`${a} ÷ ${b} does not end within ${MAX_EXTRA_ZEROS} more places`);
      if (!hasPoint) {
        dividend += '.';
        hasPoint = true;
      } else {
        dividend += '0';
        extra += 1;
      }
    }
    const ch = dividend[i];
    if (ch === '.') {
      quotient += '.';
      pointStep();
      continue;
    }
    const intLen = dividend.split('.')[0].length;
    const power = i < intLen ? intLen - 1 - i : -(i - intLen);
    const [zhName, enName] = placeName(power);
    const added = i >= dividend.length - extra && extra > 0 && i === dividend.length - 1;
    const cur = rem * 10 + Number(ch);
    const q = Math.floor(cur / n);
    const r = cur % n;
    const lead = added ? [`还有余数 ${rem}，在被除数后面添 0 继续除。`, `There is still ${rem} left over, so write a 0 after the dividend and keep going. `] : ['', ''];
    steps.push({
      col,
      write: String(q),
      ...(r ? { carry: String(r) } : {}),
      zh:
        cur < n
          ? `${lead[0]}${zhName}：${cur} 不够除以 ${n}，这一位商 0${r ? `，把 ${r} 留给下一位` : ''}。`
          : `${lead[0]}${zhName}：${cur} ÷ ${n} = ${q}${r ? `，余 ${r}` : ''}。商写 ${q}${r ? `，余下的 ${r} 留给下一位` : ''}。`,
      en:
        cur < n
          ? `${lead[1]}${cap(enName)}: ${cur} is too small to divide by ${n}, so write 0 here${r ? ` and pass the ${r} to the next place` : ''}.`
          : `${lead[1]}${cap(enName)}: ${cur} ÷ ${n} = ${q}${r ? ` remainder ${r}` : ''}. Write ${q}${r ? ` and pass the ${r} to the next place` : ''}.`,
    });
    quotient += String(q);
    rem = r;
    col += 1;
  }
  return { op: '/', rows: [dividend, b], raw: quotient, result: norm(quotient), places: places(dividend), steps };
}

function cap(s) {
  return s[0].toUpperCase() + s.slice(1);
}

export function columnSteps(op, a, b) {
  const x = norm(a);
  const y = norm(b);
  if (op === '+' || op === '-') return addSub(op, x, y);
  if (op === '*') return times(x, y);
  if (op === '/') return divide(x, y);
  throw new RangeError('Unknown operation: ' + op);
}
