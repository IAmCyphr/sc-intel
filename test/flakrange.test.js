const test = require("node:test");
const assert = require("node:assert");
const flakrange = require("../src/flakrange.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const base = (target = 0, level = 3) => ({ id: 10, base: true, side: "enemy", flakLevel: level, x: 100, y: 100, target });
const tank = (x, y, target = 0) => ({ id: 600, base: false, side: "mine", x, y, target });

test("the reach is bracketed by where the unit was and where the base began firing", () => {
  const learner = flakrange.create(store());
  learner.observe(1, [base(), tank(90, 100)], 0); // 10 away
  learner.observe(1, [base(600), tank(93, 100)], 1); // 7 away, now being fired at
  assert.deepStrictEqual(learner.table()[3].quiet, { support: 1, from: 7, to: 10, total: 1 });
});

test("the offset is the larger of the two, as the reach is a square", () => {
  const learner = flakrange.create(store());
  learner.observe(1, [base(), tank(94, 108)], 0); // offsets 6 and 8: 8
  learner.observe(1, [base(600), tank(96, 105)], 1); // offsets 4 and 5: 5
  assert.deepStrictEqual([learner.table()[3].quiet.from, learner.table()[3].quiet.to], [5, 8]);
});

test("a base already firing, a unit seen for the first time, or a big jump teaches nothing", () => {
  const learner = flakrange.create(store());
  learner.observe(1, [base(600), tank(93, 100)], 0); // firing from the first look
  learner.observe(1, [base(600), tank(92, 100)], 1); // still the same shooting
  learner.observe(1, [base(), tank(60, 100)], 2);
  learner.observe(1, [base(600), tank(95, 100)], 3); // came from 40 away: too vague
  assert.deepStrictEqual(learner.table(), {});
});

test("a unit that is firing itself is kept apart, and so is each flak level", () => {
  const learner = flakrange.create(store());
  learner.observe(1, [base(0, 2), tank(88, 100, 10)], 0);
  learner.observe(1, [base(600, 2), tank(91, 100, 10)], 1);
  const table = learner.table();
  assert.deepStrictEqual([Object.keys(table), Object.keys(table[2])], [["2"], ["firing"]]);
});

test("many sightings agree on a narrower stretch, and one odd one is outvoted", () => {
  const stretch = flakrange.agreement([[7, 10], [8, 11], [6, 9], [8, 10], [1, 3]]);
  assert.deepStrictEqual(stretch, { support: 4, from: 8, to: 9, total: 5 });
  assert.strictEqual(flakrange.agreement([]), null);
});

test("it forgets nothing between visits: what was learned is saved and read back", () => {
  const storage = store();
  const first = flakrange.create(storage);
  first.observe(1, [base(), tank(90, 100)], 0);
  first.observe(1, [base(600), tank(93, 100)], 10000);
  assert.strictEqual(flakrange.create(storage).table()[3].quiet.total, 1);
});
