// Your troops on every map you have opened, kept in localStorage. No DOM, no game globals.
(function (root) {
  const SETTLE_MS = 8000; // after a map switch the arrays still hold the old map
  const RESTAMP_MS = 30000;
  const ARRIVES_MS = 30000; // after this, opening the destination shows the truth
  const LEAVES_MS = 5 * 60000; // still at the source after this: it never went
  const FORGET_MS = 24 * 3600 * 1000;

  // complete groups, and the vehicles left over in groups that are not complete
  function split(groups, full) {
    if (!full) return { complete: null, loose: null };
    const complete = groups.filter((group) => group.count >= full);
    const rest = groups.filter((group) => group.count < full);
    return { complete: complete.length, loose: rest.reduce((sum, group) => sum + group.count, 0) };
  }

  function create(storage) {
    let key = null;
    let record = {}; // map -> { at, groups: [{ id, unit, sprite, count, health, x, y }] }
    let sent = []; // highway orders not yet seen to have landed: { from, to, at, group }
    let map = null;
    let since = 0;

    function open(me) {
      const wanted = `scintel.inventory.${me}`;
      if (wanted === key) return;
      key = wanted;
      try {
        record = JSON.parse(storage.getItem(key)) || {};
        sent = JSON.parse(storage.getItem(`${key}.sent`)) || [];
      } catch (error) {
        record = {};
        sent = [];
      }
    }

    function keep() {
      try {
        storage.setItem(key, JSON.stringify(record));
        storage.setItem(`${key}.sent`, JSON.stringify(sent));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    }

    // the player ordered a group down the highway
    function send(me, from, to, group, now = Date.now()) {
      open(me);
      const { id, unit, sprite, count, health, x, y, full } = group;
      sent = sent.filter((trip) => !(trip.from === from && trip.group.id === id));
      sent.push({ from, to, at: now, group: { id, unit, sprite, count, health, x, y, full } });
      keep();
    }

    // own: your groups on the map in view. loading: the map has not fully arrived.
    function observe(me, current, own, loading, now = Date.now()) {
      open(me);
      if (current !== map) {
        map = current;
        since = now;
      }
      if (loading || now - since < SETTLE_MS) return;
      const groups = own.map(({ id, unit, sprite, count, health, x, y, full }) => ({ id, unit, sprite, count, health, x, y, full }));
      const trips = sent.length;
      sent = sent.filter((trip) => {
        if (now - trip.at > FORGET_MS) return false;
        if (trip.to === map && now - trip.at > ARRIVES_MS) return false;
        return !(trip.from === map && now - trip.at > LEAVES_MS && groups.some((group) => group.id === trip.group.id));
      });
      if (trips !== sent.length) keep();
      const old = record[map];
      if (old && now - old.at < RESTAMP_MS && JSON.stringify(old.groups) === JSON.stringify(groups)) return;
      record[map] = { at: now, groups }; // an empty list still marks the map as checked
      keep();
    }

    // one entry per troop type, most vehicles first, with the maps holding it
    function list(now = Date.now()) {
      const types = new Map();
      // a group on its way counts at its destination, not where it left from
      const leaving = new Set(sent.map((trip) => `${trip.from}:${trip.group.id}`));
      const places = [
        ...Object.entries(record).map(([number, { at, groups }]) => ({ number, at, groups: groups.filter((g) => !leaving.has(`${number}:${g.id}`)) })),
        ...sent.map((trip) => ({ number: String(trip.to), at: trip.at, groups: [trip.group], from: trip.from })),
      ];
      for (const { number, at, groups, from } of places) {
        for (const group of groups) {
          if (!types.has(group.unit)) types.set(group.unit, { unit: group.unit, sprite: group.sprite, total: 0, maps: new Map() });
          const type = types.get(group.unit);
          if (group.full) type.full = group.full;
          type.total += group.count;
          const slot = from ? `${number} from ${from}` : number;
          const place = type.maps.get(slot) || { map: Number(number), from: from || null, count: 0, groups: 0, health: 0, known: 0, biggest: 0, list: [], age: Math.round((now - at) / 1000) };
          place.list.push({ count: group.count, health: group.health ?? null, x: group.x, y: group.y });
          place.count += group.count;
          place.groups += 1;
          if (group.health !== null && group.health !== undefined) {
            place.health += group.health * group.count;
            place.known += group.count;
          }
          // a click goes to the biggest group there
          if (group.count > place.biggest) Object.assign(place, { biggest: group.count, x: group.x, y: group.y });
          type.maps.set(slot, place);
        }
      }
      return [...types.values()]
        .map((type) => ({
          ...type,
          ...split([...type.maps.values()].flatMap((place) => place.list), type.full),
          maps: [...type.maps.values()]
            .map(({ health, known, biggest, ...place }) => ({
              ...place,
              health: known ? Math.round(health / known) : null,
              list: place.list.sort((a, b) => b.count - a.count),
              ...split(place.list, type.full),
            }))
            .sort((a, b) => b.count - a.count || a.map - b.map),
        }))
        .sort((a, b) => b.total - a.total || a.unit.localeCompare(b.unit));
    }

    // what you have on each map: vehicles and groups, and how long ago it was looked at
    function byMap(now = Date.now()) {
      const found = {};
      for (const [number, { at, groups }] of Object.entries(record)) {
        found[number] = { vehicles: groups.reduce((sum, group) => sum + group.count, 0), groups: groups.length, age: Math.round((now - at) / 1000) };
      }
      return found;
    }

    const checked = () => new Set(Object.keys(record).map(Number));

    return { observe, send, list, byMap, checked };
  }

  const api = { create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { inventory: api });
})(globalThis);
