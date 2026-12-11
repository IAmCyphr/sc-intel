// Tracks every base position on a map and notes what changed: bases that vanished (a reset), new
// ones, yellow spawns, and yellow bases that were taken. No DOM, no game globals.
(function (root) {
  const { t } = typeof require !== "undefined" ? require("./i18n.js") : root.SCIntel.i18n;
  const SETTLE_MS = 8000; // after a map switch the arrays still hold the old map
  const CONFIRM_MS = 2000; // a change must hold across a couple of looks: near instant while on the map
  const KEEP_MS = 14 * 24 * 3600 * 1000;
  const MOST = 150;
  const TAKEN_BY = new Set(["enemy", "unseen", "grey"]);

  const KIND_TEXT = {
    Air: "{n} air base|{n} air bases", Heli: "{n} heli base|{n} heli bases", Tank: "{n} tank base|{n} tank bases",
    Harbor: "{n} harbor base|{n} harbor bases", Train: "{n} train base|{n} train bases",
  };
  const UNKNOWN_KIND = "{n} unknown base|{n} unknown bases";

  // the unread changes in a few words: { lines, since } or null. since is the earliest last look.
  function summarise(record) {
    const fresh = (record?.events || []).filter((event) => event.at > (record.read || 0));
    if (!fresh.length) return null;
    const lines = [];
    const kinds = new Map();
    for (const event of fresh) {
      if (event.what !== "new" && event.what !== "spawned") continue;
      const form = KIND_TEXT[event.kind] || UNKNOWN_KIND;
      kinds.set(form, (kinds.get(form) || 0) + 1);
    }
    if (kinds.size) {
      const list = [...kinds].sort((a, b) => b[1] - a[1]).map(([form, n]) => t(form, { n })).join(", ");
      lines.push(t("{list} appeared", { list }));
    }
    const count = (what) => fresh.filter((event) => event.what === what).length;
    if (count("gone")) lines.push(t("{n} base removed|{n} bases removed", { n: count("gone") }));
    if (count("yellow")) lines.push(t("{n} base turned yellow|{n} bases turned yellow", { n: count("yellow") }));
    if (count("taken")) lines.push(t("{n} yellow base taken|{n} yellow bases taken", { n: count("taken") }));
    return { lines, since: Math.min(...fresh.map((event) => event.after)), at: Math.max(...fresh.map((event) => event.at)) };
  }

  function create(storage) {
    let key = null;
    let record = null; // { since, checked, bases: { "x:y": { side, kind, name } }, events: [] }
    let opened = 0;
    const pending = new Map(); // "x:y:what" -> first noticed

    const save = () => {
      try {
        storage.setItem(key, JSON.stringify(record));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    };

    // the player has seen the changes of the map in view
    function read(now = Date.now()) {
      if (!record) return;
      record.read = now;
      save();
    }

    // bases: every non-home base on the map now, each { x, y, side, kind, name }
    function track(me, map, bases, now = Date.now()) {
      const wanted = `scintel.changes.${me}.${map}`;
      if (wanted !== key) {
        key = wanted;
        opened = now;
        pending.clear();
        try {
          record = JSON.parse(storage.getItem(key));
        } catch (error) {
          record = null;
        }
      }
      if (now - opened < SETTLE_MS || !bases.length) return record;

      const current = new Map(bases.map((base) => [`${base.x}:${base.y}`, base]));
      const note = ({ side, kind, name }) => ({ side, kind: kind || null, name: name || "" });
      if (!record) {
        record = { since: now, checked: now, bases: {}, events: [] };
        for (const [at, base] of current) record.bases[at] = note(base);
        save();
        return record;
      }

      // half the map missing at once is a half-loaded map, not a reset
      const missing = Object.keys(record.bases).filter((at) => !current.has(at));
      if (missing.length > Object.keys(record.bases).length / 2) return record;

      let changed = false;
      const held = new Set();
      // true once the same change has been seen long enough
      const confirmed = (id) => {
        held.add(id);
        if (!pending.has(id)) pending.set(id, now);
        return now - pending.get(id) >= CONFIRM_MS;
      };
      const happened = (what, at, base) => {
        const [x, y] = at.split(":").map(Number);
        record.events.unshift({ what, x, y, kind: base.kind, name: base.name, at: now, after: record.checked });
        changed = true;
      };

      for (const at of missing) {
        if (!confirmed(`${at}:gone`)) continue;
        happened("gone", at, record.bases[at]);
        delete record.bases[at];
      }
      for (const [at, base] of current) {
        const old = record.bases[at];
        if (!old) {
          if (!confirmed(`${at}:new`)) continue;
          happened(base.side === "yellow" ? "spawned" : "new", at, note(base));
          record.bases[at] = note(base);
          continue;
        }
        const kind = base.kind || old.kind;
        if (kind !== old.kind) {
          old.kind = kind;
          // a base that appeared in fog gets its type once scouted
          for (const event of record.events) if (`${event.x}:${event.y}` === at && !event.kind) event.kind = kind;
          changed = true;
        }
        if (base.side === old.side) {
          if (base.name) old.name = base.name;
          continue;
        }
        const turnedYellow = base.side === "yellow";
        const taken = old.side === "yellow" && TAKEN_BY.has(base.side);
        if (!turnedYellow && !taken) {
          old.side = base.side;
          old.name = base.name || old.name;
          changed = true;
          continue;
        }
        if (!confirmed(`${at}:${base.side}`)) continue;
        happened(taken ? "taken" : "yellow", at, { kind, name: taken ? base.name : old.name });
        record.bases[at] = note({ ...base, kind });
      }
      for (const id of [...pending.keys()]) if (!held.has(id)) pending.delete(id);

      // only move the "checked" mark when nothing is waiting, so an event keeps its earliest bound
      if (!pending.size && now - record.checked >= 30000) {
        record.checked = now;
        changed = true;
      }
      if (changed) {
        record.events = record.events.filter((event) => now - event.at < KEEP_MS).slice(0, MOST);
        save();
      }
      return record;
    }

    track.read = read;
    return track;
  }

  const api = { create, summarise };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { resets: api });
})(globalThis);
