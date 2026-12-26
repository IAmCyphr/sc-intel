// Remembers what the player has already seen of each base, so it stays readable in fog.
// Kept in this browser only (localStorage), per player and map.
(function (root) {
  const i18n = typeof require !== "undefined" ? require("./i18n.js") : root.SCIntel.i18n;
  const { t } = i18n;
  const FIELDS = ["side", "name", "alliance", "flaks", "flakLevel", "sight", "jammer", "detector", "kind"];
  const KEEP_MS = 7 * 24 * 3600 * 1000;
  const RESTAMP_MS = 30 * 1000; // do not rewrite storage every second for an unchanged base

  function age(ms) {
    return ms < 60000 ? t("now") : i18n.ago(Math.floor(ms / 1000));
  }

  // Records visible bases, and fills unseen ones from the record. A record only counts for a base
  // at the same position, so data from another map can never be shown.
  // `settled`: the map's data has arrived, so a base out of sight really is out of sight.
  function apply(record, bases, now, settled = false) {
    let changed = false;
    const filled = bases.map((base) => {
      const old = record[base.id];
      const same = old && old.x === base.x && old.y === base.y;
      if (base.side !== "unseen") {
        if (!same || now - old.at >= RESTAMP_MS || FIELDS.some((key) => old[key] !== base[key])) {
          record[base.id] = { x: base.x, y: base.y, at: now };
          for (const key of FIELDS) record[base.id][key] = base[key];
          changed = true;
        }
        return base;
      }
      if (!same || now - old.at > KEEP_MS) return base;
      // Your own and your team's bases are always in sight. One that is out of sight now has been
      // taken, so what was saved about it is no longer true. Yellow and grey bases are sent even
      // without sight, so a hidden one has been taken too.
      if (settled && ["mine", "ally", "yellow", "grey"].includes(old.side)) {
        delete record[base.id];
        changed = true;
        return base;
      }
      const recalled = { ...base, seen: age(now - old.at) };
      for (const key of FIELDS) recalled[key] = old[key];
      return recalled;
    });
    return { bases: filled, changed };
  }

  function create(storage) {
    let key = null;
    let record = {};
    return function remember(me, map, bases, now = Date.now(), settled = false) {
      const wanted = `scintel.memory.${me}.${map}`;
      if (wanted !== key) {
        key = wanted;
        try {
          record = JSON.parse(storage.getItem(key)) || {};
        } catch (error) {
          record = {};
        }
      }
      const result = apply(record, bases, now, settled);
      if (result.changed) {
        try {
          storage.setItem(key, JSON.stringify(record));
        } catch (error) {
          // storage full or blocked: memory then lasts until the page is closed
        }
      }
      return result.bases;
    };
  }

  const api = { age, apply, create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { memory: api });
})(globalThis);
