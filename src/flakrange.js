// Learns how far a base's flaks reach, for each flak level, from what the game shows.
// Nothing about flak range is sent to the browser, but a base's target is. The reach is a square
// centred on the base, so the distance is the larger of the two offsets.
//
// When a base starts firing at a unit that was seen a moment earlier, the edge of its reach lies
// between where the unit was and where it was when the shooting began. Each sighting gives such a
// pair; the real reach is where most pairs overlap. More sightings narrow it down.
(function (root) {
  const KEEP = 150; // sightings kept for each level and kind
  const MAX_STEP = 6; // a unit that moved further than this between two looks is too vague to use
  const SAVE_MS = 5000;

  const ours = (side) => side === "mine" || side === "ally";
  const reach = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

  // The stretch most sightings agree on. A sighting is [from, to): the edge is at least `from`
  // and below `to`.
  function agreement(sightings) {
    if (!sightings.length) return null;
    const edges = [];
    for (const [from, to] of sightings) edges.push([from, 1], [to, -1]);
    // at the same distance an ending sighting stops counting before a starting one begins
    edges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let count = 0;
    let best = { support: 0, from: 0, to: 0 };
    for (let i = 0; i < edges.length - 1; i += 1) {
      count += edges[i][1];
      if (count > best.support && edges[i + 1][0] > edges[i][0]) best = { support: count, from: edges[i][0], to: edges[i + 1][0] };
    }
    return { ...best, total: sightings.length };
  }

  function create(storage, key = "scintel.flakrange") {
    let book = {}; // "level:kind" -> [[from, to], ...]; kind: "quiet" (not firing) or "firing"
    try {
      book = JSON.parse(storage.getItem(key)) || {};
    } catch (error) {
      book = {};
    }
    let map = null;
    let places = new Map(); // unit id -> where it was and whether it was firing, last look
    let aimed = new Map(); // base id -> the unit it was firing at, last look
    let saved = 0;

    function note(level, kind, from, to) {
      const name = `${level}:${kind}`;
      book[name] = [...(book[name] || []), [from, to]].slice(-KEEP);
    }

    // objects: what readFighters returns
    function observe(current, objects, now = Date.now()) {
      const units = new Map(objects.filter((object) => !object.base).map((object) => [object.id, object]));
      if (current !== map) {
        map = current;
        places = new Map();
        aimed = new Map();
      }
      for (const base of objects) {
        if (!base.base || !base.flakLevel) continue;
        const victim = base.target > 0 ? units.get(base.target) : null;
        // only a base starting on a unit of the other side counts, not one that was already firing
        if (!victim || ours(base.side) === ours(victim.side) || aimed.get(base.id) === victim.id) continue;
        const before = places.get(victim.id);
        if (!before || before.firing !== victim.target > 0) continue; // new, or changed what it is doing
        const to = reach(base, before);
        const from = reach(base, victim);
        if (to > from && to - from <= MAX_STEP) note(base.flakLevel, victim.target > 0 ? "firing" : "quiet", from, to);
      }
      places = new Map([...units].map(([id, unit]) => [id, { x: unit.x, y: unit.y, firing: unit.target > 0 }]));
      aimed = new Map(objects.filter((object) => object.base && object.target > 0).map((object) => [object.id, object.target]));
      if (now - saved > SAVE_MS) {
        saved = now;
        try {
          storage.setItem(key, JSON.stringify(book));
        } catch (error) {
          // storage full: the learning just is not kept
        }
      }
    }

    // what is known so far: { level: { quiet: {...}, firing: {...} } }
    function table() {
      const result = {};
      for (const [name, sightings] of Object.entries(book)) {
        const [level, kind] = name.split(":");
        (result[level] ||= {})[kind] = agreement(sightings);
      }
      return result;
    }

    return { observe, table };
  }

  const api = { create, agreement };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { flakrange: api });
})(globalThis);
