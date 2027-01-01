/* A tiny digit reader for the bias activity in Module 3. It tells a handwritten 1 from a 7.

   How it learns: keep a list of examples, each with its right answer.
   How it reads:  find the most similar example it has and copy that answer.
   Nothing in here treats the two groups differently. Only the examples do. */

const DigitReader = (() => {
  // Made-up handwriting. Each digit is [x, y, bar, answer]:
  // where the top stroke starts, measured from the corner of the digit, and whether a bar crosses the stem.
  const EXAMPLES = {
    a: [
      [-0.1, 0.19, 0, 1], [-0.64, 0.08, 0, 7], [-0.15, 0.06, 0, 1], [-0.62, -0.01, 0, 7], [-0.06, 0.06, 0, 1],
      [-0.68, 0.04, 0, 7], [-0.2, 0.03, 0, 1], [-0.86, -0.02, 0, 7], [-0.11, 0.11, 0, 1], [-0.53, 0.05, 0, 7],
      [-0.05, 0, 0, 1], [-0.76, 0.1, 0, 7], [-0.06, 0, 0, 1], [-0.55, 0.13, 0, 7], [-0.2, 0.12, 0, 1],
      [-0.7, 0.06, 0, 7], [-0.18, 0.16, 0, 1], [-0.67, 0, 0, 7], [-0.09, 0.06, 0, 1], [-0.82, 0.03, 0, 7],
    ],
    b: [
      [-0.37, 0.38, 0, 1], [-0.66, 0.08, 0, 7], [-0.38, 0.18, 0, 1], [-0.57, -0.02, 1, 7], [-0.45, 0.17, 0, 1],
      [-0.62, 0.1, 1, 7], [-0.65, 0.45, 0, 1], [-0.69, -0.02, 1, 7], [-0.53, 0.21, 0, 1], [-0.76, -0.02, 1, 7],
    ],
  };
  // Digits the reader never learns from, so the score is fair
  const TESTS = {
    a: [
      [-0.05, 0.12, 0, 1], [-0.89, 0.1, 0, 7], [-0.09, 0.11, 0, 1], [-0.8, -0.03, 0, 7], [-0.11, 0.02, 0, 1],
      [-0.66, 0.14, 0, 7], [-0.21, 0.05, 0, 1], [-0.75, 0.03, 0, 7], [-0.1, 0.17, 0, 1], [-0.9, -0.03, 0, 7],
    ],
    b: [
      [-0.28, 0.36, 0, 1], [-0.59, -0.02, 1, 7], [-0.5, 0.22, 0, 1], [-0.84, 0.11, 0, 7], [-0.57, 0.28, 0, 1],
      [-0.55, 0.11, 1, 7], [-0.44, 0.18, 0, 1], [-0.72, 0.01, 1, 7], [-0.57, 0.49, 0, 1], [-0.88, 0.04, 1, 7],
    ],
  };

  const SIZE = EXAMPLES.a.length;   // training examples, always the same number
  const MOST_B = EXAMPLES.b.length; // at most half of them come from Group B

  // Swap some Group A examples for Group B ones
  const train = fromB => [...EXAMPLES.a.slice(0, SIZE - fromB), ...EXAMPLES.b.slice(0, fromB)];

  // How different two digits look. A bar counts as much as half the width of a digit.
  const difference = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] - q[2]) / 2);

  function read(examples, digit) {
    let closest = examples[0];
    for (const e of examples) if (difference(e, digit) < difference(closest, digit)) closest = e;
    return closest[3];
  }

  // What the reader says about each test digit in a group
  const test = (examples, group) => TESTS[group].map(digit => {
    const said = read(examples, digit);
    return { digit, said, right: said === digit[3] };
  });

  // The same numbers the reader compares, drawn as pen strokes. Only the slant of the stem is added.
  function draw([x, y, bar, answer]) {
    const foot = answer === 7 ? 17 : 27;
    const middle = (29 + foot) / 2;
    return `<svg viewBox="0 0 38 48" aria-hidden="true"><path d="M${(29 + x * 26).toFixed(1)} ${(7 + y * 30).toFixed(1)} 29 7 ${foot} 42${bar ? `M${middle - 7} 25h14` : ""}"/></svg>`;
  }

  return { SIZE, MOST_B, train, test, draw };
})();
