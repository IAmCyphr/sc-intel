const test = require("node:test");
const assert = require("node:assert");
const summary = require("../src/summary.js");

test("waits follow the pace of each era", () => {
  assert.strictEqual(summary.minutesUntil(1915, 1916), 1000);
  assert.strictEqual(summary.minutesUntil(1959.999, 1960.001), 8 + 32);
  assert.strictEqual(summary.minutesUntil(1950, 1940), 0);
});

test("only troops still locked are listed, soonest first", () => {
  const troops = [{ name: "B", year: 1951 }, { name: "A", year: 1930 }, { name: "C", year: 1950.5 }];
  assert.deepStrictEqual(summary.unlocks(troops, 1950, 5).map((t) => t.name), ["C", "B"]);
  assert.deepStrictEqual(summary.unlocks(troops, 0, 5), []);
});

test("the overview counts sides, idle slots and enemy players", () => {
  const enemy = (name, x) => ({ side: "enemy", name, alliance: "Z", x, y: 0 });
  const facts = summary.overview([
    enemy("FOE", 50), enemy("FOE", 5), enemy("ODD", 1),
    { side: "mine", x: 0, y: 0, timers: { production: 0, building: 9 } },
    { side: "unseen", x: 0, y: 0 },
    { side: "mine", home: true, x: 0, y: 0, timers: { production: 0, building: 0 } },
  ], { x: 0, y: 0 });
  assert.deepStrictEqual([facts.total, facts.sides.enemy, facts.sides.unseen, facts.sides.mine, facts.idle.troops, facts.idle.building], [5, 3, 1, 1, 1, 0]);
  assert.deepStrictEqual(facts.enemies.map((p) => [p.name, p.count, p.nearest.x]), [["FOE", 2, 5], ["ODD", 1, 1]]);
});

test("the timeline lists every troop up to 1970 in unlock order", () => {
  const line = require("../src/summary.js").timeline(
    [{ name: "Late", year: 1975 }, { name: "Soon", year: 1965.5 }, { name: "Old", year: 1940 }], 1965);
  assert.deepStrictEqual(line.troops.map((t) => [t.name, t.unlocked, t.minutes]), [["Old", true, 0], ["Soon", false, 16000]]);
  assert.strictEqual(line.minutesLeft, 160000);
});
