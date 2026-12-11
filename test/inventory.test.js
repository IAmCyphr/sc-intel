const test = require("node:test");
const assert = require("node:assert");
const inventory = require("../src/inventory.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const group = (unit, count, x, health = 100) => ({ unit, count, x, y: 1, health, sprite: "s" });

test("troops of every opened map are totalled by type, and survive a reload", () => {
  const storage = store();
  const book = inventory.create(storage);
  book.observe(1, 11, [group("M47", 5, 10, 50), group("M47", 15, 20)], false, 0);
  assert.deepStrictEqual(book.list(0), []);
  book.observe(1, 11, [group("M47", 5, 10, 50), group("M47", 15, 20)], false, 9000);
  book.observe(1, 12, [group("M47", 30, 7), group("P-38", 2, 8)], false, 10000);
  book.observe(1, 12, [group("M47", 30, 7), group("P-38", 2, 8)], false, 19000);
  const again = inventory.create(storage);
  again.observe(1, 13, [], true, 20000);
  const list = again.list(20000);
  assert.deepStrictEqual(list.map((t) => [t.unit, t.total]), [["M47", 50], ["P-38", 2]]);
  assert.deepStrictEqual(list[0].maps.map((m) => [m.map, m.count, m.groups, m.x, m.health]), [[12, 30, 1, 7, 100], [11, 20, 2, 20, 88]]);
  assert.deepStrictEqual([...again.checked()], [11, 12]);
});

test("a group sent down the highway counts at its destination until that map shows the truth", () => {
  const book = inventory.create(store());
  const tank = { id: 500, ...group("M47", 5, 10) };
  book.observe(1, 11, [tank], false, 0);
  book.observe(1, 11, [tank], false, 9000);
  book.send(1, 11, 12, tank, 10000);
  const where = (now) => book.list(now).flatMap((t) => t.maps.map((m) => [m.map, m.from, m.count]));
  assert.deepStrictEqual(where(11000), [[12, 11, 5]]);
  book.observe(1, 12, [], false, 20000);
  book.observe(1, 12, [{ ...tank, id: 777 }], false, 60000);
  book.observe(1, 11, [], false, 70000);
  book.observe(1, 11, [], false, 80000);
  assert.deepStrictEqual(where(81000), [[12, null, 5]]);
});

test("complete groups are counted apart from the vehicles in part groups", () => {
  const book = inventory.create(store());
  const tank = (count, x) => ({ ...group("M47", count, x), full: 27 });
  book.observe(1, 11, [tank(27, 1), tank(15, 2), tank(27, 3)], false, 0);
  book.observe(1, 11, [tank(27, 1), tank(15, 2), tank(27, 3)], false, 9000);
  const [type] = book.list(9000);
  assert.deepStrictEqual([type.complete, type.loose, type.maps[0].complete, type.maps[0].list.map((g) => g.count)], [2, 15, 2, [27, 27, 15]]);
});

test("what you have on each map is totalled with its age", () => {
  const book = inventory.create(store());
  book.observe(1, 11, [group("M47", 5, 1), group("M47", 7, 2)], false, 0);
  book.observe(1, 11, [group("M47", 5, 1), group("M47", 7, 2)], false, 9000);
  assert.deepStrictEqual(book.byMap(69000), { 11: { vehicles: 12, groups: 2, age: 60 } });
});
