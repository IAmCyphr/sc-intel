const test = require("node:test");
const assert = require("node:assert");
const memory = require("../src/memory.js");

const seen = { id: 7, x: 10, y: 20, side: "enemy", name: "FOE", alliance: "X", flaks: 12, flakLevel: 3, sight: 1, jammer: 0, detector: 1 };
const fog = { id: 7, x: 10, y: 20, side: "unseen", name: "", alliance: "", flaks: null, flakLevel: null, sight: null, jammer: null, detector: null };
const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

test("a base in fog keeps what was seen, with its age, across reloads", () => {
  const storage = store();
  memory.create(storage)(1, 1081, [seen], 0);
  const [base] = memory.create(storage)(1, 1081, [fog], 2 * 3600 * 1000);
  assert.deepStrictEqual([base.side, base.name, base.flaks, base.seen], ["enemy", "FOE", 12, "2h ago"]);
});

test("nothing is recalled on another map, at another position or after a week", () => {
  const storage = store();
  const remember = memory.create(storage);
  remember(1, 1081, [seen], 0);
  assert.strictEqual(remember(1, 1082, [fog], 1)[0].side, "unseen");
  assert.strictEqual(remember(1, 1081, [{ ...fog, x: 11 }], 1)[0].side, "unseen");
  assert.strictEqual(remember(1, 1081, [fog], 8 * 24 * 3600 * 1000)[0].side, "unseen");
});

test("broken or blocked storage does not stop the list", () => {
  const remember = memory.create({ getItem: () => "{bad", setItem: () => { throw new Error("full"); } });
  assert.strictEqual(remember(1, 1081, [seen], 0)[0].name, "FOE");
});
