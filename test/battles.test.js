const test = require("node:test");
const assert = require("node:assert");
const battles = require("../src/battles.js");

const unit = (id, side, target = 0, count = 5, health = 100) => ({ id, side, name: side, what: "Tank", count, health, base: false, x: id, y: 0, target });
const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const shot = [unit(500, "mine"), unit(502, "enemy", 500)];

test("everything connected by shots is one attack, split into us and enemy", () => {
  const watch = battles.create(store());
  const objects = [
    unit(500, "mine", 502, 6, 50), unit(501, "ally", 502, 2, 90), unit(502, "enemy", 500, 4, 10),
    unit(600, "mine", 601), unit(601, "enemy"), unit(700, "mine"), unit(701, "ally", 700),
  ];
  watch(11, objects, 0);
  const list = watch(11, objects, 4000).live;
  assert.deepStrictEqual(list.map((b) => [b.id, b.tone, b.state]),
    [[500, "losing", "Both sides firing"], [600, "attacking", "We are attacking"]]);
  assert.deepStrictEqual([list[0].us.groups, list[0].us.vehicles, list[0].us.health, list[0].them.health], [2, 8, 60, 10]);
});

test("an attack ends after ten quiet seconds", () => {
  const watch = battles.create(store());
  watch(11, [], 0);
  watch(11, shot, 4000);
  assert.strictEqual(watch(11, [], 13000).live.length, 1);
  const after = watch(11, [], 15000);
  assert.deepStrictEqual([after.live.length, after.remembered.length], [0, 0]);
});

test("attacks on a map you left are remembered, across a reload, for ten minutes", () => {
  const storage = store();
  const watch = battles.create(storage);
  watch(11, [], 0);
  watch(11, shot, 4000);
  const [old] = battles.create(storage)(12, [], 64000).remembered;
  assert.deepStrictEqual([old.map, old.age, old.x, old.us, old.them], [11, 60, 500, 5, 5]);
  assert.strictEqual(battles.create(storage)(12, [], 11 * 60 * 1000).remembered.length, 0);
});
