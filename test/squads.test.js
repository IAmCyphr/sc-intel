const test = require("node:test");
const assert = require("node:assert");
const squads = require("../src/squads.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const a = { id: 500, type: 2 };
const b = { id: 501, type: 3 };

test("a squad is kept per map and survives a reload", () => {
  const storage = store();
  const book = squads.create(storage);
  book.open(1, 11);
  book.add("  Strike ", [a, b]);
  book.add("", [b]);
  const again = squads.create(storage);
  again.open(1, 11);
  assert.deepStrictEqual(again.update([a, b], false, 0),
    [{ number: 1, name: "Strike", ids: [500, 501] }, { number: 2, name: "Squad 2", ids: [501] }]);
  again.open(1, 12);
  assert.deepStrictEqual(again.update([], false, 0), []);
});

test("destroyed members leave, and an empty squad is disbanded; nothing happens while loading", () => {
  const book = squads.create(store());
  book.open(1, 11);
  book.add("Strike", [a, b]);
  book.update([], true, 0);
  book.update([], true, 60000);
  assert.strictEqual(book.update([a], false, 61000)[0].ids.length, 2);
  assert.deepStrictEqual(book.update([a], false, 77000)[0].ids, [500]);
  book.update([], false, 78000);
  assert.deepStrictEqual(book.update([], false, 94000), []);
});

test("groups can join and leave a squad, and the last one leaving disbands it", () => {
  const book = squads.create(store());
  book.open(1, 11);
  book.add("Strike", [a]);
  book.change(1, [b], true);
  assert.deepStrictEqual(book.update([a, b], false, 0)[0].ids, [500, 501]);
  book.change(1, [a], false);
  assert.deepStrictEqual(book.update([a, b], false, 0)[0].ids, [501]);
  book.change(1, [b], false);
  assert.deepStrictEqual(book.update([a, b], false, 0), []);
});
