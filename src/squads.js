// Your saved selections ("squads"), per player and map, kept in localStorage. No DOM, no game globals.
(function (root) {
  const { t } = typeof require !== "undefined" ? require("./i18n.js") : root.SCIntel.i18n;
  const DEAD_MS = 15000; // missing this long before a member counts as destroyed
  const NAME_LENGTH = 18;

  function create(storage) {
    let key = null;
    let list = [];
    const missing = new Map(); // "squad:member" -> since when

    const save = () => {
      try {
        storage.setItem(key, JSON.stringify(list));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    };

    function open(me, map) {
      const wanted = `scintel.squads.${me}.${map}`;
      if (wanted === key) return;
      key = wanted;
      missing.clear();
      try {
        list = JSON.parse(storage.getItem(key)) || [];
      } catch (error) {
        list = [];
      }
    }

    // groups: your own live groups, each { id, type }
    function add(name, groups) {
      if (!groups.length) return;
      const number = 1 + list.reduce((most, squad) => Math.max(most, squad.number), 0);
      list.push({
        number,
        name: name.trim().slice(0, NAME_LENGTH) || t("Squad {n}", { n: number }),
        members: groups.map(({ id, type }) => ({ id, type })),
      });
      save();
    }

    // put groups into a squad or take them out; one with none left is disbanded
    function change(number, groups, joining) {
      const squad = list.find((entry) => entry.number === number);
      if (!squad) return;
      const ids = new Set(groups.map((group) => group.id));
      squad.members = squad.members.filter((member) => !ids.has(member.id));
      if (joining) squad.members.push(...groups.map(({ id, type }) => ({ id, type })));
      if (!squad.members.length) list = list.filter((entry) => entry !== squad);
      save();
    }

    function remove(number) {
      list = list.filter((squad) => squad.number !== number);
      save();
    }

    // drop destroyed members, and squads with none left. Not while the map is still loading.
    function update(groups, loading, now = Date.now()) {
      if (loading) missing.clear();
      else {
        const alive = new Set(groups.map((group) => `${group.id}:${group.type}`));
        let changed = false;
        for (const squad of list) {
          squad.members = squad.members.filter(({ id, type }) => {
            const mark = `${squad.number}:${id}`;
            if (alive.has(`${id}:${type}`)) {
              missing.delete(mark);
              return true;
            }
            if (!missing.has(mark)) missing.set(mark, now);
            if (now - missing.get(mark) < DEAD_MS) return true;
            changed = true;
            return false;
          });
        }
        if (changed) {
          list = list.filter((squad) => squad.members.length);
          save();
        }
      }
      return list.map(({ number, name, members }) => ({ number, name, ids: members.map((member) => member.id) }));
    }

    return { open, add, change, remove, update };
  }

  const api = { create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { squads: api });
})(globalThis);
