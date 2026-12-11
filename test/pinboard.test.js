const test = require("node:test");
const assert = require("node:assert");
const pinboard = require("../src/pinboard.js");

const store = () => {
  const data = {};
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

test("pinned maps are kept per player, in the order pinned, and can be unpinned", () => {
  const storage = store();
  const board = pinboard.create(storage);
  board.open(1);
  board.toggle(1230);
  board.toggle(82);
  assert.deepStrictEqual(board.all(), [1230, 82]);
  board.toggle(1230);
  assert.deepStrictEqual(board.all(), [82]);
  const again = pinboard.create(storage);
  again.open(1);
  assert.deepStrictEqual(again.all(), [82]);
  again.open(2);
  assert.deepStrictEqual(again.all(), []);
});
