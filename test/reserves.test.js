const test = require("node:test");
const assert = require("node:assert");
const reserves = require("../src/reserves.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
// one reading a second; stock grows by `gain` every 6 s
const visit = (book, map, from, gain, seconds, start = 0) => {
  for (let s = 0; s <= seconds; s += 1) {
    const stock = [from + Math.floor(s / 6) * gain, 5000000, 0, 0];
    book.observe(1, map, stock, [90000000, 5000000, 0, 0], start + s * 1000);
  }
};

test("growth is measured, a full resource reads as idle, a transfer is not counted as growth", () => {
  const book = reserves.create(store());
  visit(book, 11, 2000000, 600, 60);
  const [row] = book.list(1, 11, 60000);
  assert.ok(Math.abs(row.amounts[0].rate - 100) < 8, String(row.amounts[0].rate));
  assert.strictEqual(row.amounts[1].rate, 0);
  const samples = [0, 600, 1200, 10001200, 10001800].map((value, i) => ({ at: i * 6000, value }));
  assert.ok(reserves.rateOf(samples) < 120);
});

test("after leaving, the estimate grows up to the limit, or past it if already past", () => {
  assert.strictEqual(reserves.estimate(100, 10, 500, 600), 500);
  assert.strictEqual(reserves.estimate(600, 10, 500, 60), 1200);
  assert.strictEqual(reserves.estimate(600, 0, 500, 60), 600);
});

test("records survive a reload, ignore the first seconds after a switch and hide small maps", () => {
  const storage = store();
  const book = reserves.create(storage);
  visit(book, 11, 2000000, 600, 60);
  book.observe(1, 12, [9, 9, 9, 9], [0, 0, 0, 0], 61000);
  const rows = reserves.create(storage).list(1, 12, 660000);
  assert.deepStrictEqual(rows.map((row) => row.map), [11]);
  assert.ok(rows[0].amounts[0].now > rows[0].amounts[0].recorded);
});
