// Wires it together: wait for the game, then keep the list current.
(function (root) {
  const { model, memory, reserves, summary, troops, battles, flakrange, squads, resets, inventory, i18n, pinboard, cranes, marks, game, panel, styles } = root.SCIntel;
  const REFRESH_MS = 1000;
  const WATCH_MS = 200; // changes and selections should show at once
  const GIVE_UP_MS = 60000;
  const ROWS = 12;
  const FONTS = [["SCI Oxanium", "oxanium", [600, 700]], ["SCI Saira", "saira", [500, 600]]];

  function loadFonts() {
    const base = document.documentElement.dataset.scintelBase;
    if (!base) return;
    for (const [family, file, weights] of FONTS) {
      for (const weight of weights) {
        const face = new FontFace(family, `url(${base}fonts/${file}-${weight}.woff2)`, { weight: String(weight) });
        face.load().then((loaded) => document.fonts.add(loaded)).catch(() => {});
      }
    }
  }

  function start() {
    loadFonts();
    const started = Date.now();
    let names = null;
    const choices = ["Map", ...Object.keys(model.FILTERS), "Troops", "Fights", "Changes", "Overlays", "Reserves", "Config"];
    // every visit starts on the Map page
    let filter = "Map";
    const levelsOn = new Set(); // flak levels chosen in the list
    let lastKey = "";
    const remember = memory.create(root.localStorage);
    const book = reserves.create(root.localStorage);
    const scouts = troops.create(root.localStorage);
    const combat = battles.create(root.localStorage);
    const reaches = flakrange.create(root.localStorage); // learns how far each flak level shoots
    const saved = squads.create(root.localStorage);
    const tracker = resets.create(root.localStorage);
    const stores = inventory.create(root.localStorage);
    const layers = cranes.create(root.localStorage);
    const pinned = pinboard.create(root.localStorage);
    let craneSites = []; // refreshed with every redraw of the list
    // the layer over the game: only while the map in view is fully loaded
    marks.create(() => {
      if (!names || arriving) return null;
      layers.open(names.me);
      const reach = layers.cranes.shown(craneSites).map((site) => ({
        side: site.side, centres: cranes.centres(site), label: i18n.t("Repair · level {level}", { level: site.level }),
      }));
      return reach.length ? { reach, camera: game.readCamera(root, names) } : null;
    }).start();

    // maps the game marks as yours that have not been opened since the inventory began
    function unchecked() {
      const seen = stores.checked();
      const list = [];
      for (let n = 7; n <= (Number(root.maps) || 0); n += 1) if (Number(root.mapkette?.[n]) >= 3 && !seen.has(n)) list.push(n);
      return list;
    }
    let mySquads = [];
    let editing = null; // the squad in use: the panel's Select and Unselect change its members
    const ownGroups = (ids) => game.readUnits(root, names, model.sideOf)
      .filter((unit) => unit.side === "mine" && ids.has(unit.id));
    const view = panel.create({
      styles,
      filters: choices,
      onFilter: (name) => { filter = name; tick(); },
      onLevel: (level) => {
        if (!levelsOn.delete(level)) levelsOn.add(level);
        lastKey = "";
        tick();
      },
      onExport: () => {
        if (!names) return;
        const map = Number(root.mapnr);
        const file = new Blob([model.teamCsv(game.readBases(root, names, model.sideOf), map)], { type: "text/csv" });
        const link = root.document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = `team-bases-map${map}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      },
      onPick: (base) => game.jumpTo(root, base),
      onMap: (map) => game.goToMap(root, map),
      onAway: (place) => game.goTo(root, place),
      onPinMap: (map) => { pinned.toggle(map); tick(); },
      onLocale: (code) => {
        i18n.setLocale(code);
        lastKey = ""; // every word on the page changes
        tick();
      },
      onLayerAll: (on) => { layers.cranes.setAll(on); tick(); },
      onLayerToggle: (site) => { layers.cranes.toggle(site); tick(); },
      onNotice: (show) => {
        tracker.read();
        if (show) {
          filter = "Changes";
        }
        tick();
      },
      onSaveSquad: (name) => {
        if (!names || arriving) return;
        const chosen = game.readSelection(root, names);
        saved.add(name, ownGroups(chosen));
        tick();
      },
      onDropSquad: (number) => { saved.remove(number); tick(); },
      onUseSquad: (number, ids) => {
        if (!names || arriving) return;
        const next = game.readSelection(root, names);
        // click once to select the squad and work on it, again to let it go
        const leaving = editing === number;
        for (const id of ids) {
          if (leaving) next.delete(id);
          else next.add(id);
        }
        game.selectGroups(root, names, [...next]);
        editing = leaving ? null : number;
        tick();
        outline();
      },
      onClear: () => {
        if (!names) return;
        game.selectGroups(root, names, []);
        editing = null;
        tick();
        outline();
      },
      onSelect: (ids) => {
        if (!names) return;
        // add to what is already selected; if all of these are selected, take just them out
        const next = game.readSelection(root, names);
        const remove = ids.every((id) => next.has(id));
        for (const id of ids) {
          if (remove) next.delete(id);
          else next.add(id);
        }
        game.selectGroups(root, names, [...next]);
        if (editing !== null) {
          saved.change(editing, ownGroups(new Set(ids)), !remove);
          tick();
        }
        outline();
      },
    });

    function snapshot() {
      if (!names) {
        const found = game.resolveNames(root);
        const sources = game.functionSources(root);
        found.buildings = game.resolveBuildings(sources);
        found.homeStart = game.resolveHome(sources);
        found.timers = game.resolveTimers(sources);
        found.limits = game.resolveLimits(sources);
        found.target = game.resolveTarget(sources);
        found.health = game.resolveHealth(sources);
        found.stats = game.resolveStats(sources);
        found.selected = game.resolveSelection(sources);
        found.kinds = game.resolveKinds(sources);
        found.levels = game.resolveLevels(sources);
        found.extras = game.resolveExtras(sources);
        names = found;
      }
      const live = game.readBases(root, names, model.sideOf);
      const map = Number(root.mapnr);
      // data has arrived once the map has stopped loading and some base shows its owner
      const settled = !arriving && live.some((base) => base.side !== "unseen");
      const bases = remember(names.me, map, live, Date.now(), settled);
      // sides as they are now; types also from what was seen before
      const kinds = new Map(bases.map((base) => [base.id, base.kind]));
      const record = tracker(names.me, map, live.filter((base) => !base.home).map((base) => ({ ...base, kind: base.kind || kinds.get(base.id) || base.shape })));
      const { stock, limits } = game.readStock(root, names);
      book.observe(names.me, map, stock, limits);
      const units = game.readUnits(root, names, model.sideOf);
      const watch = scouts.update(names.me, map, units, live.filter((base) => base.side === "mine"),
        game.readObservers(root, live, units));
      saved.open(names.me, map);
      stores.observe(names.me, map, watch.groups.filter((group) => group.side === "mine" && group.visible), watch.loading);
      mySquads = saved.update(watch.groups.filter((group) => group.side === "mine"), watch.loading);
      // the player has moved on in the game (or the squad is gone): stop editing it.
      // Clicks in the game never change a squad, only the panel's buttons do.
      const chosen = game.readSelection(root, names);
      if (!mySquads.some((squad) => squad.number === editing && squad.ids.some((id) => chosen.has(id)))) editing = null;
      mySquads = mySquads.map((squad) => ({ ...squad, editing: squad.number === editing }));
      const fighters = game.readFighters(root, names, model.sideOf);
      const { live: fights, remembered } = combat(map, fighters);
      reaches.observe(map, fighters);
      return { record, live, bases, stock, watch, fighters, fights, remembered, here: game.readView(root, names), map };
    }

    // a loader only where the game is (it draws on a canvas), not on the site's other pages
    function wait() {
      if (typeof root.salbetwas === "function" || document.querySelector("canvas")) view.loading();
      else view.hide();
      lastKey = "";
    }

    // each group with where it is heading and what it is shooting at or being shot by
    function describe(data, at) {
      const byId = new Map(data.fighters.map((object) => [object.id, object]));
      const scale = data.here.scale || { x: 1, y: 1 };
      return data.watch.groups.map((group) => {
        const own = group.visible ? byId.get(group.id) : null;
        const target = own?.target > 0 ? byId.get(own.target) : null;
        return {
          ...group,
          parkedAt: at.byGroup.get(group.id) || null,
          heading: group.moving && group.from ? model.direction(group.from, group, scale) : null,
          firingAt: target ? (target.base ? i18n.t("{name}'s base", { name: target.name }) : `${target.count}× ${target.what}`) : null,
          shooters: group.visible ? data.fighters.filter((object) => object.target === group.id && object.side !== group.side).length : 0,
        };
      });
    }

    // everything else worth saying about a listed base
    function about(data, at, base) {
      const own = data.live.filter((other) => other.side === "mine" && other.id !== base.id);
      const near = own.length ? Math.round(Math.min(...own.map((other) => model.distance(base, other)))) : null;
      return {
        troops: at.byBase.get(base.id) || [],
        near: base.side === "mine" ? null : near,
        ownerHolds: base.name ? data.bases.filter((other) => other.name === base.name).length : null,
        attackers: data.fighters.filter((object) => object.target === base.id && object.side !== base.side).length,
      };
    }

    function tick() {
      const waited = Date.now() - started;
      let data;
      try {
        data = snapshot();
      } catch (error) {
        names = null;
        // before login the game's functions do not exist yet: that is waiting, not a failure
        const loaded = typeof root.salbetwas === "function";
        if (loaded && waited > GIVE_UP_MS) view.failed(error.message);
        else wait();
        lastKey = "";
        return;
      }
      if (!data.bases.length) {
        wait();
        return;
      }
      arriving = data.watch.loading;
      if (filter === "Changes") tracker.read();
      view.notify(data.map, resets.summarise(data.record));
      view.busy(arriving);
      const stocks = filter === "Reserves" ? book.list(names.me, data.map) : null;
      const at = model.parked(data.watch.groups, data.bases);
      const groups = filter === "Troops" ? describe(data, at) : null;
      const battles = filter === "Fights" ? data.fights : null;
      const changes = filter === "Changes" ? data.record : undefined;
      pinned.open(names.me);
      // the maps you are part of, from the game's own map list
      let atlas = null;
      if (filter === "Map") {
        const held = stores.byMap();
        const maps = [];
        for (let n = 1; n <= (Number(root.maps) || 0); n += 1) {
          const kind = Number(root.mapkette?.[n]);
          if (kind < 2 || kind > 4 || n < 7) continue;
          maps.push({ map: n, relation: kind >= 3 ? "mine" : "ally", vehicles: held[n]?.vehicles || 0, groups: held[n]?.groups || 0, age: held[n] ? held[n].age : null, current: n === data.map });
        }
        atlas = { maps, pins: pinned.all() };
      }
      layers.open(names.me);
      craneSites = cranes.sites(data.bases, data.map);
      const layerPage = filter === "Overlays" ? {
        sites: craneSites, map: data.map, here: data.here,
        shown: layers.cranes.shown(craneSites).map((site) => site.key), all: layers.cranes.all(),
      } : undefined;
      const rows = stocks || groups || battles || filter === "Map" || filter === "Changes" || filter === "Overlays" || filter === "Config" ? [] : model.listed(data.bases, data.here, filter, ROWS, levelsOn)
          .map((base) => ({ ...base, ...about(data, at, base) }));
      let overview = null;
      let progress = null;
      if (filter === "Troops") {
        const { year, troops: all } = game.readYears(root);
        progress = summary.timeline(all, year);
      }
      if (filter === "Map") {
        const { year, troops } = game.readYears(root);
        overview = {
          map: data.map,
          year,
          facts: summary.overview(data.bases, data.here),
          amounts: data.stock,
          rates: book.rates(names.me, data.map),
          next: summary.unlocks(troops, year, 4),
          movers: data.watch.moving,
          battles: data.fights,
        };
      }
      const totals = model.counts(data.live);
      // ages and estimates tick constantly: redraw for them only every 15 s
      const shown = stocks && [stocks.map((row) => row.map), Math.floor(Date.now() / 15000)];
      const facts = overview && [overview.year, overview.amounts, overview.rates, overview.facts.sides,
        overview.facts.idle, overview.facts.enemies.map((player) => [player.name, player.count]),
        overview.movers, overview.battles.map((b) => b.tone)];
      // ages tick constantly: they redraw with the same 15 s step
      const seen = groups && [Math.floor(Date.now() / 15000),
        groups.map((g) => [g.id, g.x, g.y, g.count, g.health, g.moving, g.visible, g.ammo, g.heading?.side, g.firingAt, g.shooters, g.near?.distance, g.parkedAt?.id, g.still, g.healing])];
      const attacked = data.fights.some((battle) => battle.tone === "losing" && battle.involvesMe);
      const owned = groups ? { types: stores.list(), unchecked: unchecked() } : null;
      const stock = owned && [Math.floor(Date.now() / 30000), owned.types.map((type) => [type.unit, type.total, type.maps.map(({ age, ...place }) => place)]), owned.unchecked.length];
      const logged = filter === "Changes" && [Math.floor(Date.now() / 30000), data.record && [data.record.events, Object.keys(data.record.bases).length]];
      const key = JSON.stringify([[...levelsOn], Object.values(reaches.table()).map((kinds) => Object.values(kinds).map((r) => [r.support, r.total])), stock, logged, atlas && [pinned.version(), data.map, Math.floor(Date.now() / 15000), atlas.maps.map((entry) => [entry.map, entry.vehicles, entry.groups])], filter === "Overlays" && [layers.cranes.stamp(), data.map, craneSites.map((site) => site.key + site.level)], data.map, filter, totals, rows, shown, facts, seen, attacked, battles, data.watch.loading,
        progress && [data.map, progress.year, Math.floor(Date.now() / 60000), mySquads],
        battles && data.remembered.map((attack) => [attack.map, attack.x, attack.y, Math.floor(attack.age / 15)])], (field, value) => {
        // countdowns tick by themselves: redraw only when a job starts, ends or changes
        if (field !== "timers" || !value) return value;
        const end = (left) => (left ? Math.round((Date.now() / 1000 + left) / 15) : 0);
        return [value.unit, value.boost, end(value.production), end(value.building)];
      });
      // redraw only on change, so hover and clicks are not interrupted
      if (key !== lastKey) {
        view.show({ map: data.map, totals, rows, filter, stocks, overview, groups, attacked, battles, remembered: data.remembered, loading: data.watch.loading, progress, squads: mySquads, changes, owned, atlas, layers: layerPage, locale: i18n.locale(), levels: [...levelsOn], ranges: reaches.table(), newest: Number(root.maps) || 0 });
        outline(); // a redraw starts without outlines
      }
      lastKey = key;
    }

    // Watch (never change) the player's own highway order: the destination button names the group
    // and the map it is going to.
    document.addEventListener("click", (event) => {
      const button = event.target.closest?.("[onclick]");
      const order = button?.getAttribute("onclick").match(/&hw=(\d+)&hwziel=(\d+)/);
      if (!order || !names || arriving) return;
      const group = ownGroups(new Set([Number(order[1])]))[0];
      if (group) stores.send(names.me, Number(root.mapnr), Number(order[2]), group);
    }, true);

    // outline the groups selected in the game
    // while a map loads the game's arrays may still be the last map's, so nothing is selectable
    let arriving = false;
    function outline() {
      if (names) view.select(arriving ? new Set() : game.readSelection(root, names));
    }

    // redraw as soon as the game's data changes; the slower timer covers ages and countdowns
    let lastStamp = 0;
    function watchGame() {
      if (names) {
        const stamp = game.stamp(root, names);
        if (stamp !== lastStamp) {
          lastStamp = stamp;
          tick();
        }
      }
      outline();
    }

    tick();
    setInterval(tick, REFRESH_MS);
    setInterval(watchGame, WATCH_MS);
  }

  start();
})(globalThis);
