// Step-by-step working for amounts in two units, such as 2 m 35 cm × 3. `per` small units make one big unit.
// Each step is what is on the table (big, small), what each share has so far when dividing, and a kind.
export function unitSteps(op, big, small, k, per) {
  const steps = [{ kind: 'start', big, small }];
  if (op === '*') {
    const b = big * k;
    const s = small * k;
    steps.push({ kind: 'times', big: b, small: s });
    if (s >= per) steps.push({ kind: 'trade-up', big: b + Math.floor(s / per), small: s % per, traded: Math.floor(s / per) });
    return steps;
  }
  const each = Math.floor(big / k);
  const left = big % k;
  const all = left * per + small;
  if (all % k) throw new Error('does not share evenly');
  steps.push({ kind: 'share-big', big: left, small, share: { big: each, small: 0 } });
  if (left) steps.push({ kind: 'trade-down', big: 0, small: all, traded: left, share: { big: each, small: 0 } });
  if (all) steps.push({ kind: 'share-small', big: 0, small: 0, from: all, share: { big: each, small: all / k } });
  return steps;
}
