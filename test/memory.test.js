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

test("a base that was yours and is now out of sight is no longer shown as yours", () => {
  const mine = { ...seen, side: "mine", name: "ME" };
  for (const side of ["mine", "ally"]) {
    const storage = store();
    memory.create(storage)(1, 1081, [{ ...mine, side }], 0);
    // while the map is still arriving the saved base stays, as before
    assert.strictEqual(memory.create(storage)(1, 1081, [fog], 1000)[0].side, side);
    // once the map's data is in, it was taken: shown as unknown, and forgotten
    assert.strictEqual(memory.create(storage)(1, 1081, [fog], 2000, true)[0].side, "unseen");
    assert.strictEqual(memory.create(storage)(1, 1081, [fog], 3000)[0].side, "unseen");
  }
});

test("an enemy base seen again is updated, and one in fog is still remembered when settled", () => {
  const storage = store();
  const remember = memory.create(storage);
  remember(1, 1081, [{ ...seen, side: "mine" }], 0, true);
  assert.strictEqual(remember(1, 1081, [seen], 1000, true)[0].side, "enemy");
  assert.strictEqual(remember(1, 1081, [fog], 2000, true)[0].side, "enemy");
});

test("a yellow or grey base that has gone out of sight was taken, so it is not remembered as yellow", () => {
  for (const side of ["yellow", "grey"]) {
    const remember = memory.create(store());
    remember(1, 1330, [{ ...seen, side }], 0, true);
    assert.strictEqual(remember(1, 1330, [fog], 1000, true)[0].side, "unseen");
  }
});
