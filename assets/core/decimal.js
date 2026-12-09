// Exact decimal arithmetic on strings. No floats anywhere.
// A decimal is a string such as "0.37"; internally {n: BigInt, s: number of decimal places}.

const MAX_DIV_PLACES = 6;

function parse(v) {
  const str = String(v).trim().replace(/−/g, '-');
  const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(str);
  if (!m || (m[2] === '' && !m[3])) throw new SyntaxError('Not a decimal: ' + v);
  const frac = m[3] || '';
  let n = BigInt((m[2] || '0') + frac);
  if (m[1]) n = -n;
  return { n, s: frac.length };
}

function pow10(k) {
  return 10n ** BigInt(k);
}

function format({ n, s }, keepZeros = false) {
  const neg = n < 0n;
  let d = (neg ? -n : n).toString();
  if (s > 0) {
    d = d.padStart(s + 1, '0');
    d = d.slice(0, -s) + '.' + d.slice(-s);
    if (!keepZeros) d = d.replace(/0+$/, '').replace(/\.$/, '');
  }
  return (neg && /[1-9]/.test(d) ? '-' : '') + d;
}

function align(a, b) {
  const s = Math.max(a.s, b.s);
  return [a.n * pow10(s - a.s), b.n * pow10(s - b.s), s];
}

export function norm(a) {
  return format(parse(a));
}

export function add(a, b) {
  const [x, y, s] = align(parse(a), parse(b));
  return format({ n: x + y, s });
}

export function sub(a, b) {
  const [x, y, s] = align(parse(a), parse(b));
  return format({ n: x - y, s });
}

export function mul(a, b) {
  const x = parse(a);
  const y = parse(b);
  return format({ n: x.n * y.n, s: x.s + y.s });
}

export function div(a, b) {
  const [x, y] = align(parse(a), parse(b));
  if (y === 0n) throw new RangeError('Division by zero');
  const scaled = x * pow10(MAX_DIV_PLACES);
  if (scaled % y !== 0n) throw new RangeError(`${a} ÷ ${b} does not terminate within ${MAX_DIV_PLACES} places`);
  return format({ n: scaled / y, s: MAX_DIV_PLACES });
}

export function cmp(a, b) {
  const [x, y] = align(parse(a), parse(b));
  return x < y ? -1 : x > y ? 1 : 0;
}

function roundParsed(a, places) {
  if (a.s <= places) return a;
  const d = pow10(a.s - places);
  const neg = a.n < 0n;
  const abs = neg ? -a.n : a.n;
  let q = abs / d;
  if ((abs % d) * 2n >= d) q += 1n;
  return { n: neg ? -q : q, s: places };
}

// Round half up to `places` decimal places.
export function round(a, places) {
  return format(roundParsed(parse(a), places));
}

// Like round, but keeps trailing zeros: fixed("1.8", 2) === "1.80".
export function fixed(a, places) {
  const r = roundParsed(parse(a), places);
  return format({ n: r.n * pow10(places - r.s), s: places }, true);
}

// Number of decimal places as written, after dropping trailing zeros.
export function places(a) {
  const s = norm(a);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

// Evaluate + - * / ( ) with the usual precedence. Accepts × ÷ − too.
export function evalExpr(expr) {
  const src = String(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const tokens = src.match(/\d*\.?\d+|[-+*/()]/g) || [];
  if (tokens.join('') !== src.replace(/\s+/g, '')) throw new SyntaxError('Bad expression: ' + expr);
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];

  function factor() {
    const t = next();
    if (t === '(') {
      const v = sum();
      if (next() !== ')') throw new SyntaxError('Missing ) in: ' + expr);
      return v;
    }
    if (t === '-') return sub('0', factor());
    if (t === undefined || /[+*/)]/.test(t)) throw new SyntaxError('Bad expression: ' + expr);
    return norm(t);
  }
  function product() {
    let v = factor();
    while (peek() === '*' || peek() === '/') v = next() === '*' ? mul(v, factor()) : div(v, factor());
    return v;
  }
  function sum() {
    let v = product();
    while (peek() === '+' || peek() === '-') v = next() === '+' ? add(v, product()) : sub(v, product());
    return v;
  }

  const v = sum();
  if (i !== tokens.length) throw new SyntaxError('Bad expression: ' + expr);
  return v;
}
