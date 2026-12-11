const test = require("node:test");
const assert = require("node:assert");
const resets = require("../src/resets.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const base = (x, side, extra) => ({ x, y: 1, side, kind: "Tank", name: side === "enemy" ? "FOE" : "", ...extra });
const map = [base(1, "enemy"), base(2, "enemy"), base(3, "yellow"), base(4, "grey")];

// look twice, far enough apart for a change to be believed
const look = (track, bases, at) => {
  track(1, 11, bases, at);
  return track(1, 11, bases, at + 11000);
};

test("a first visit only records; then removals, spawns and takeovers are noted", () => {
  const track = resets.create(store());
  track(1, 11, map, 0);
  assert.deepStrictEqual(track(1, 11, map, 9000).events, []);
  const after = [base(2, "yellow"), base(3, "unseen", { kind: null }), base(4, "grey"), base(5, "yellow"), base(6, "unseen", { kind: null })];
  assert.deepStrictEqual(track(1, 11, after, 10000).events, []);
  const { events, bases } = track(1, 11, after, 21000);
  assert.deepStrictEqual(events.map((e) => `${e.what} ${e.x} ${e.kind}`).sort(),
    ["gone 1 Tank", "new 6 null", "spawned 5 Tank", "taken 3 Tank", "yellow 2 Tank"]);
  assert.deepStrictEqual(Object.keys(bases).sort(), ["2:1", "3:1", "4:1", "5:1", "6:1"]);
  const scouted = look(track, after.map((b) => (b.x === 6 ? base(6, "enemy", { kind: "Heli" }) : b)), 30000);
  assert.strictEqual(scouted.events.find((e) => e.x === 6).kind, "Heli");
});

test("a half-loaded map or a brief flicker changes nothing, and records survive a reload", () => {
  const storage = store();
  const track = resets.create(storage);
  look(track, map, 0);
  assert.deepStrictEqual(look(track, [base(1, "enemy")], 20000).events, []);
  track(1, 11, map.slice(1), 40000);
  track(1, 11, map, 45000);
  assert.deepStrictEqual(track(1, 11, map.slice(1), 52000).events, []);
  const again = resets.create(storage);
  again(1, 11, map.slice(1), 100000);
  assert.deepStrictEqual(look(again, map.slice(1), 109000).events.map((e) => [e.what, e.x]), [["gone", 1]]);
});

test("unread changes are counted by base type until read", () => {
  const track = resets.create(store());
  look(track, map, 0);
  const more = [...map.slice(1), base(7, "unseen", { kind: "Air" }), base(8, "unseen", { kind: "Air" }), base(9, "unseen", { kind: "Harbor" })];
  const record = look(track, more, 20000);
  assert.deepStrictEqual(resets.summarise(record).lines, ["2 air bases, 1 harbor base appeared", "1 base removed"]);
  track.read(40000);
  assert.strictEqual(resets.summarise(record), null);
});
