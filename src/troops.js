// Follows the unit groups the game is showing (yours, allies, enemy): which are moving, and where
// each was last seen. Hidden or jammed groups are never read. Kept in localStorage, per player and map.
(function (root) {
  const SETTLE_MS = 5000; // after a map switch the arrays still hold the old map
  const ARRIVE_MS = 15000; // an empty map is only believed after this long
  const MOVING_MS = 12000; // the server sends positions every few seconds
  const STILL_MS = 4000; // unmoved this long counts as parked, well before "moving" wears off
  const KEEP_MS = 2 * 3600 * 1000;
  const SAVE_MS = 5000;
  const GONE_MS = 8000; // a group missing this long from a watched spot has been destroyed
  const HEAL_MS = 15000; // a crane repairs every ~6 s, so a tick this recent means it still is
  // The game draws its own green "+" when a team unit gains exactly one of these in one update:
  // crane level 1, 2 and 3 (0.2%, 1% and 2% a minute, a tick every 6 s).
  const REPAIR_TICKS = [13, 65, 130];
  const SIGHT_MARGIN = 0.8; // stay well inside a sight radius before concluding that
  const ORDER = { enemy: 0, mine: 1, ally: 2 };

  function closest(point, bases) {
    let best = null;
    for (const base of bases) {
      const distance = Math.hypot(point.x - base.x, point.y - base.y);
      if (!best || distance < best.distance) best = { x: base.x, y: base.y, distance };
    }
    return best && { ...best, distance: Math.round(best.distance) };
  }

  const reach = (group) => group.near?.distance ?? Infinity;
  // moving first, then in sight, then remembered; enemy before yours before team; then nearest
  const rank = (group) => (group.moving ? 0 : group.visible ? 1 : 2);
  const byUrgency = (a, b) => rank(a) - rank(b) || ORDER[a.side] - ORDER[b.side] || reach(a) - reach(b);

  const watched = (point, observers) => observers.some(
    (eye) => Math.hypot(point.x - eye.x, point.y - eye.y) <= eye.radius * SIGHT_MARGIN,
  );

  function create(storage) {
    let key = null;
    let record = {};
    let since = 0;
    let saved = 0;

    function keep() {
      try {
        storage.setItem(key, JSON.stringify(record));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    }

    // units: groups visible now, each with a side. myBases are for distances; observers are the
    // places you and your team see from, each { x, y, radius }.
    function update(me, map, units, myBases, observers = [], now = Date.now()) {
      const wanted = `scintel.troops.${me}.${map}`;
      if (wanted !== key) {
        if (key) keep(); // the last few seconds on the map being left
        key = wanted;
        since = now;
        try {
          record = JSON.parse(storage.getItem(key)) || {};
        } catch (error) {
          record = {};
        }
      }
      // until the new map has arrived, show what was saved last time and change nothing
      if (now - since < SETTLE_MS || (!units.length && now - since < ARRIVE_MS)) {
        const groups = Object.values(record)
          .filter((group) => now - group.seenAt <= KEEP_MS)
          .map((group) => ({ ...group, visible: false, cached: true, moving: false, near: null, age: Math.round((now - group.seenAt) / 1000) }))
          .sort(byUrgency);
        return { groups, moving: { enemy: 0, mine: 0, ally: 0 }, loading: true };
      }

      const visible = new Set();
      for (const unit of units) {
        visible.add(String(unit.id));
        const old = record[unit.id];
        // a slot reused by another player or troop type is a different group
        const same = old && old.name === unit.name && old.type === unit.type;
        const group = same ? old : { movedAt: 0, from: null, healedAt: 0 };
        if (same && (group.x !== unit.x || group.y !== unit.y)) {
          group.from = { x: group.x, y: group.y };
          group.movedAt = now;
        }
        if (same && unit.side !== "enemy" && REPAIR_TICKS.includes(unit.strength - old.strength)) group.healedAt = now;
        Object.assign(group, unit, { seenAt: now });
        record[unit.id] = group;
      }

      const groups = [];
      for (const [id, group] of Object.entries(record)) {
        const here = visible.has(id);
        // your own groups are always visible, so one that is gone no longer exists
        const destroyed = !here && now - group.seenAt >= GONE_MS && watched(group, observers);
        if (now - group.seenAt > KEEP_MS || (!here && group.side === "mine") || destroyed) {
          delete record[id];
          continue;
        }
        groups.push({
          ...group,
          visible: here,
          moving: here && group.movedAt > 0 && now - group.movedAt < MOVING_MS,
          still: now - group.movedAt >= STILL_MS,
          healing: here && group.healedAt > 0 && now - group.healedAt < HEAL_MS,
          age: Math.round((now - group.seenAt) / 1000),
          near: closest(group, myBases),
        });
      }
      groups.sort(byUrgency);

      if (now - saved >= SAVE_MS) {
        saved = now;
        keep();
      }
      const moving = { enemy: 0, mine: 0, ally: 0 };
      for (const group of groups) if (group.moving) moving[group.side] += 1;
      return { groups, moving, loading: false };
    }

    return { update };
  }

  const api = { create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { troops: api });
})(globalThis);
