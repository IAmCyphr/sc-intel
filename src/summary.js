// Pure facts about the whole map, for the Map section. No DOM, no game globals.
(function (root) {
  // real minutes for 0.001 game year, by era (measured; later years pass more slowly)
  const PACE = [[1920, 1], [1934, 2], [1940, 4], [1960, 8], [Infinity, 32]];

  function minutesUntil(from, to) {
    let minutes = 0;
    let year = from;
    for (const [end, pace] of PACE) {
      if (year >= to) break;
      if (year >= end) continue;
      minutes += (Math.min(to, end) - year) * 1000 * pace;
      year = Math.min(to, end);
    }
    return Math.round(minutes);
  }

  function unlocks(troops, year, limit) {
    if (!year) return [];
    return troops
      .filter((troop) => troop.year > year)
      .sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))
      .slice(0, limit)
      .map((troop) => ({ name: troop.name, minutes: minutesUntil(year, troop.year) }));
  }

  const LAST_YEAR = 1970; // no troop unlocks later

  // every troop in unlock order, with the real minutes until each coming one
  function timeline(troops, year) {
    return {
      year,
      last: LAST_YEAR,
      minutesLeft: year ? minutesUntil(year, LAST_YEAR) : 0,
      troops: troops
        .filter((troop) => troop.year <= LAST_YEAR)
        .sort((a, b) => a.year - b.year || a.name.localeCompare(b.name))
        .map((troop) => ({ ...troop, unlocked: troop.year <= year, minutes: troop.year > year ? minutesUntil(year, troop.year) : 0 })),
    };
  }

  // bases include remembered ones; view is the middle of the screen. Home bases are not counted.
  // A base still in fog is taken to be enemy, counted apart as "unseen".
  function overview(all, view) {
    const bases = all.filter((base) => !base.home);
    const sides = { mine: 0, ally: 0, enemy: 0, unseen: 0, grey: 0, yellow: 0 };
    const idle = { troops: 0, building: 0 };
    const players = new Map();
    const away = (base) => Math.hypot(base.x - view.x, base.y - view.y);
    for (const base of bases) {
      sides[base.side] += 1;
      if (base.timers) {
        if (!base.timers.production) idle.troops += 1;
        if (!base.timers.building) idle.building += 1;
      }
      if (base.side !== "enemy") continue;
      const player = players.get(base.name) || { name: base.name, alliance: base.alliance, count: 0, nearest: base };
      player.count += 1;
      if (away(base) < away(player.nearest)) player.nearest = base;
      players.set(base.name, player);
    }
    const enemies = [...players.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    return { total: bases.length, sides, idle, enemies };
  }

  const api = { minutesUntil, unlocks, timeline, overview };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { summary: api });
})(globalThis);
