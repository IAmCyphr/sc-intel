const test = require("node:test");
const assert = require("node:assert");
const troops = require("../src/troops.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const group = (id, x, side, name) => ({ id, x, y: 0, type: 5, unit: "Tank", count: 3, side, name, alliance: "" });
const home = [{ x: 0, y: 0 }];

test("moving groups are counted per side and listed enemy, yours, team", () => {
  const book = troops.create(store());
  const at = (dx) => [
    group(500, 40 + dx, "mine", "ME"), group(501, 60 + dx, "ally", "PAL"),
    group(502, 90 + dx, "enemy", "FOE"), group(503, 80 + dx, "enemy", "FOE"), group(504, 10, "enemy", "STILL"),
  ];
  book.update(1, 11, at(0), home, [], 0);
  book.update(1, 11, at(0), home, [], 5000);
  const { moving, groups } = book.update(1, 11, at(-2), home, [], 9000);
  assert.deepStrictEqual(moving, { enemy: 2, mine: 1, ally: 1 });
  assert.deepStrictEqual(groups.map((g) => g.id), [503, 502, 500, 501, 504]);
  assert.deepStrictEqual(book.update(1, 11, at(-2), home, [], 30000).moving, { enemy: 0, mine: 0, ally: 0 });
});

test("others stay listed after leaving sight; your own do not", () => {
  const book = troops.create(store());
  book.update(1, 11, [], home, [], 0);
  book.update(1, 11, [group(500, 40, "enemy", "FOE"), group(501, 50, "mine", "ME")], home, [], 6000);
  const { groups } = book.update(1, 11, [], home, [], 66000);
  assert.deepStrictEqual(groups.map((g) => [g.name, g.visible, g.age]), [["FOE", false, 60]]);
  assert.strictEqual(book.update(1, 11, [], home, [], 3 * 3600 * 1000).groups.length, 0);
});

test("a group gone from a spot you can see was destroyed; out of sight it is remembered", () => {
  const book = troops.create(store());
  const eyes = [{ x: 30, y: 0, radius: 20 }];
  book.update(1, 11, [], home, eyes, 0);
  book.update(1, 11, [group(500, 40, "enemy", "NEAR"), group(501, 200, "enemy", "FAR")], home, eyes, 6000);
  assert.strictEqual(book.update(1, 11, [], home, eyes, 9000).groups.length, 2);
  assert.deepStrictEqual(book.update(1, 11, [], home, eyes, 15000).groups.map((g) => g.name), ["FAR"]);
});

test("a map just opened shows the saved groups until its own data arrives", () => {
  const storage = store();
  const first = troops.create(storage);
  first.update(1, 11, [], home, [], 0);
  first.update(1, 11, [group(500, 40, "mine", "ME")], home, [], 6000);
  const book = troops.create(storage);
  const early = book.update(1, 11, [], home, [], 10000);
  assert.deepStrictEqual([early.loading, early.groups.map((g) => [g.id, g.cached])], [true, [[500, true]]]);
  assert.strictEqual(book.update(1, 11, [], home, [], 19000).loading, true);
  const live = book.update(1, 11, [group(501, 50, "mine", "ME")], home, [], 20000);
  assert.deepStrictEqual([live.loading, live.groups.map((g) => g.id)], [false, [501]]);
  assert.strictEqual(book.update(1, 12, [], home, [], 21000).loading, true);
  assert.strictEqual(book.update(1, 12, [], home, [], 37000).loading, false);
});

test("a group that has just stopped counts as still before it stops counting as moving", () => {
  const book = troops.create(store());
  book.update(1, 11, [group(500, 40, "mine", "ME")], home, [], 0);
  book.update(1, 11, [group(500, 40, "mine", "ME")], home, [], 6000);
  assert.strictEqual(book.update(1, 11, [group(500, 42, "mine", "ME")], home, [], 7000).groups[0].still, false);
  const [stopped] = book.update(1, 11, [group(500, 42, "mine", "ME")], home, [], 11500).groups;
  assert.deepStrictEqual([stopped.moving, stopped.still], [true, true]);
});

test("a repair tick (the game's own 13, 65 or 130) marks a team group as being repaired for a while", () => {
  const find = require("../src/troops.js");
  const store = { getItem: () => null, setItem: () => {} };
  const follow = find.create(store);
  const unit = (strength) => ({ id: 9, side: "mine", name: "ME", type: 1, x: 5, y: 5, count: 3, strength, health: 90 });
  const status = (now, strength) => follow.update(1, 11, [unit(strength)], [], [], now).groups[0]?.healing;
  status(0, 50000);
  status(6000, 50000);
  assert.strictEqual(status(12000, 50000), false);
  assert.strictEqual(status(18000, 50130), true);
  assert.strictEqual(status(30000, 50130), true);
  assert.strictEqual(status(40000, 50130), false);
  assert.strictEqual(status(46000, 49000), false);
  assert.strictEqual(status(52000, 64000), false);
  assert.strictEqual(status(58000, 64065), true);
  assert.strictEqual(status(64000, 64066), true);
});
