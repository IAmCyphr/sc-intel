const test = require("node:test");
const assert = require("node:assert");
const marks = require("../src/marks.js");

test("a tile is placed by the camera, and held at the edge when off screen", () => {
  const camera = { x: 1000, y: 500, width: 800, height: 600, tileWidth: 10, tileHeight: 10 };
  const rect = { left: 100, top: 50, width: 800, height: 600 };
  assert.deepStrictEqual(marks.project({ x: 100, y: 50 }, camera, rect), { x: 105, y: 55 });
  const half = { left: 0, top: 0, width: 400, height: 300 };
  assert.strictEqual(marks.project({ x: 100, y: 50 }, { ...camera, width: 400, height: 300 }, half).x, 5);
  assert.deepStrictEqual(marks.clamp({ x: 200, y: 150 }, half), { x: 200, y: 150, off: false, angle: 0 });
  const edge = marks.clamp({ x: 2000, y: 150 }, half);
  assert.deepStrictEqual([edge.off, edge.x, edge.y, edge.angle], [true, 366, 150, 0]);
});
