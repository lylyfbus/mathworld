// Adding and subtracting through ten, one step at a time. Each step lists the 20 places of two ten frames:
// "a" first colour, "b" second colour, "m" second colour about to move, "x" taken away, "" empty.
export function tenSteps(op, a, b) {
  const frames = (one, two) => [...one, ...Array(10 - one.length).fill(''), ...two, ...Array(10 - two.length).fill('')];
  const some = (n, c) => Array(n).fill(c);
  if (op === '+') {
    const give = 10 - a;
    const rest = b - give;
    if (a > 9 || b > 10 || rest < 0) throw new Error('does not pass ten');
    const full = frames([...some(a, 'a'), ...some(give, 'b')], some(rest, 'b'));
    return [
      { kind: 'start', cells: frames(some(a, 'a'), some(b, 'b')) },
      { kind: 'split', give, rest, cells: frames(some(a, 'a'), [...some(rest, 'b'), ...some(give, 'm')]) },
      { kind: 'ten', give, rest, cells: full },
      { kind: 'total', rest, total: a + b, cells: full },
    ];
  }
  const ones = a - 10;
  const left = 10 - b;
  if (ones < 0 || ones > 9 || left < 0) throw new Error('does not pass ten');
  const taken = frames([...some(left, 'a'), ...some(b, 'x')], some(ones, 'b'));
  return [
    { kind: 'start', ones, cells: frames(some(10, 'a'), some(ones, 'b')) },
    { kind: 'take', ones, left, cells: taken },
    { kind: 'total', ones, left, total: a - b, cells: taken },
  ];
}
