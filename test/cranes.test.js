const test = require("node:test");
const assert = require("node:assert");
const cranes = require("../src/cranes.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const base = (side, crane, extra) => ({ side, x: 796, y: 687, facing: 2, name: "ZAK18", levels: { extras: { crane } }, ...extra });

test("cranes you can use: yours from level 1, allies' from level 2", () => {
  const list = cranes.sites([base("mine", 1), base("ally", 1, { x: 1 }), base("ally", 2, { x: 2 }), base("enemy", 3, { x: 3 }), base("mine", 0, { x: 4 })], 7);
  assert.deepStrictEqual(list.map((s) => `${s.side}${s.level}`), ["ally2", "mine1"]);
});

test("the two cranes stand on each side of the entrance (measured at base 796:687 facing 2)", () => {
  const [left, right] = cranes.centres({ x: 796, y: 687, facing: 2 });
  assert.deepStrictEqual([left.x.toFixed(1), left.y.toFixed(1), right.x.toFixed(1), right.y.toFixed(1)], ["791.2", "686.8", "800.8", "686.8"]);
});

test("the shown cranes are remembered per player", () => {
  const storage = store();
  const first = cranes.create(storage);
  first.open(1);
  const list = [{ key: "a" }, { key: "b" }];
  first.cranes.toggle("a");
  assert.deepStrictEqual(first.cranes.shown(list), [{ key: "a" }]);
  const again = cranes.create(storage);
  again.open(1);
  assert.deepStrictEqual(again.cranes.shown(list), [{ key: "a" }]);
  again.cranes.setAll(true);
  assert.strictEqual(again.cranes.shown(list).length, 2);
  again.cranes.setAll(false);
  assert.strictEqual(again.cranes.shown(list).length, 0);
});
