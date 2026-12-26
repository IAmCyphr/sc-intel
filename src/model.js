// Pure rules about bases: no DOM, no game globals. Tested with `node --test`.
(function (root) {
  // owner ids the game uses instead of a player
  const SPECIAL_OWNERS = { 1: "grey", 4: "grey", 11: "yellow", 12: "unseen" };

  function sideOf(base, me, teamOf) {
    if (SPECIAL_OWNERS[base.owner]) return SPECIAL_OWNERS[base.owner];
    if (base.owner === me) return "mine";
    return teamOf(base.owner) === teamOf(me) ? "ally" : "enemy";
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  const FILTERS = {
    // an unseen base may be an enemy, so it is listed too, marked unknown
    Enemy: (base) => base.side === "enemy" || base.side === "unseen",
    // your team's bases, yours included
    Team: (base) => base.side === "ally" || base.side === "mine",
    Mine: (base) => base.side === "mine",
    All: () => true,
  };

  const PARKED_WITHIN = 22; // tiles from a base; each group counts for its closest base only

  // Which standing groups are at which base. Groups are tracked by id, so one that turns up
  // elsewhere leaves its old base by itself.
  function parked(groups, bases) {
    const byBase = new Map(); // base id -> [{ side, name, unit, count, groups, remembered }]
    const byGroup = new Map(); // group id -> base
    for (const group of groups) {
      if (group.moving && !group.still) continue;
      let at = null;
      for (const base of bases) {
        const away = distance(group, base);
        if (away <= PARKED_WITHIN && (!at || away < at.away)) at = { base, away };
      }
      if (!at) continue;
      byGroup.set(group.id, at.base);
      const list = byBase.get(at.base.id) || [];
      const remembered = !group.visible;
      let entry = list.find((e) => e.side === group.side && e.name === group.name && e.unit === group.unit && e.remembered === remembered);
      if (!entry) {
        entry = { side: group.side, name: group.name, unit: group.unit, sprite: group.sprite, count: 0, groups: 0, remembered };
        list.push(entry);
      }
      entry.count += group.count;
      entry.groups += 1;
      byBase.set(at.base.id, list);
    }
    const order = { enemy: 0, mine: 1, ally: 2 };
    for (const list of byBase.values()) list.sort((a, b) => order[a.side] - order[b.side] || b.count - a.count);
    return { byBase, byGroup };
  }

  const SIDES = ["right", "bottom right", "bottom", "bottom left", "left", "top left", "top", "top right"];

  // Which way on screen the base lies. A tile is wider than it is tall, so scale before taking the angle.
  function direction(from, to, scale) {
    const dx = (to.x - from.x) * scale.x;
    const dy = (to.y - from.y) * scale.y;
    if (!dx && !dy) return null;
    const degrees = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
    return { degrees, side: SIDES[(Math.round(degrees / 45) + 8) % 8] };
  }

  function nearest(bases, view, filter, limit) {
    return bases
      .filter(FILTERS[filter])
      .map((base) => ({
        ...base,
        distance: Math.round(distance(base, view)),
        direction: direction(view, base, view.scale || { x: 1, y: 1 }),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, limit);
  }

  // Own bases, those needing orders first: more idle slots, then whatever finishes soonest.
  function mine(bases, view) {
    const rank = ({ timers }) => {
      if (!timers) return [0, Infinity];
      const slots = [timers.production, timers.building];
      const busy = slots.filter(Boolean);
      return [slots.length - busy.length, busy.length ? Math.min(...busy) : 0];
    };
    return nearest(bases, view, "Mine", Infinity).sort((a, b) => {
      const [idleA, nextA] = rank(a);
      const [idleB, nextB] = rank(b);
      return idleB - idleA || nextA - nextB || a.distance - b.distance;
    });
  }

  const HERE_RADIUS = 8; // tiles from the middle of the screen

  // The base being looked at, whatever its side, followed by the nearest others from the filter.
  // `levels`: flak levels to keep (a Set). A base whose level is unknown is left out while any is chosen.
  function listed(all, view, filter, limit, levels) {
    const bases = all.filter((base) => !base.home); // home bases are never listed
    const keep = (base) => !levels?.size || levels.has(base.flakLevel);
    // under the base in view come its neighbours, nearest first
    const rest = (some) => nearest(some, view, filter, filter === "Mine" ? Infinity : limit - 1);
    const [closest] = nearest(bases, view, "All", 1);
    if (!closest || closest.distance > HERE_RADIUS) {
      const wanted = bases.filter(keep);
      return filter === "Mine" ? mine(wanted, view) : nearest(wanted, view, filter, limit);
    }
    const others = rest(bases.filter((base) => base.id !== closest.id && keep(base)));
    return [{ ...closest, current: true, distance: 0, direction: null }, ...others];
  }

  function counts(bases) {
    const away = bases.filter((base) => !base.home); // home bases are not counted
    const total = { all: away.length, enemy: 0, seen: 0 };
    for (const base of away) {
      if (base.side === "enemy") total.enemy += 1;
      if (base.side !== "unseen") total.seen += 1;
    }
    return total;
  }

  // A sheet of your team's bases (yours and allies', home bases left out) that Excel opens.
  function teamCsv(bases, map) {
    const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = bases.filter((base) => !base.home && (base.side === "mine" || base.side === "ally"))
      .sort((a, b) => a.side.localeCompare(b.side) || a.name.localeCompare(b.name) || a.id - b.id);
    const lines = [["Map", "Side", "Player", "Alliance", "X", "Y", "Flaks", "Flak level"], ...rows.map((base) =>
      [map, base.side === "mine" ? "Yours" : "Ally", base.name, base.alliance, base.x, base.y, base.flaks, base.flakLevel])];
    return `\ufeff${lines.map((line) => line.map(cell).join(",")).join("\r\n")}\r\n`;
  }

  const api = { teamCsv, parked, sideOf, distance, direction, nearest, mine, listed, counts, FILTERS };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { model: api });
})(globalThis);
