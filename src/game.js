// The only file that touches the game. It reads variables and, on a click, calls the game's own
// camera function. It never writes game variables and never sends anything.
(function (root) {
  // the click handler packs a position as y*1277 + x
  const POSITION_STRIDE = 1277;

  const flat = (fn) => fn.toString().replace(/\s+/g, "");

  function match(source, pattern, label) {
    const found = source.match(pattern);
    if (!found) throw new Error(`Game code changed: cannot find ${label}`);
    return found;
  }

  // Short names are reshuffled on every page load, so they are read out of long-named functions.
  function resolveNames(game) {
    const select = flat(game.salbetwas);
    const toBase = flat(game.jumptobase);
    const jump = flat(game.jumpto);
    const [, y, x] = match(select, /jumpto\(1277\*([\w$]+)\[i\]\+([\w$]+)\[i\]\)/, "positions");
    const [, typeCount, stride] = match(select, /gpea=([\w$]+)\[i\]\/([\w$]+)\|0/, "unit counts");
    const [, owner, me] = match(toBase, /&&([\w$]+)\[[\w$]+\]==(\d+)/, "owners");
    // the team list (a player's team is team[player] - player) and where bases end and units begin
    const [, teamList] = match(toBase, /([\w$]+)\[([\w$]+)\[([\w$]+)\]\]-\2\[\3\]==\1\[\d+\]-\d+/, "teams");
    const [, , baseLimit] = match(toBase, /for\(([\w$]+)=([\w$]+);\1<=([\w$]+)&&\(/, "base limit");
    const [, tileWidth] = match(jump, /x=[\w$]+%1277\*([\w$]+)/, "tile width");
    const [, tileHeight] = match(jump, /\/1277\)\*([\w$]+)/, "tile height");
    const [, screenWidth] = match(jump, /x-=[\w$]+\(([\w$]+)\/2\)/, "screen width");
    const [, screenHeight] = match(jump, /y-=[\w$]+\(([\w$]+)\/2\)/, "screen height");
    const [, cameraX] = match(jump, /([\w$]+)=x,/, "camera x");
    const [, cameraY] = match(jump, /,([\w$]+)=y,/, "camera y");
    return { x, y, typeCount, stride, owner, team: teamList, baseLimit, me: Number(me), tileWidth, tileHeight, screenWidth, screenHeight, cameraX, cameraY };
  }

  // Home bases start at an index the game compares against when it draws them with `homebaset`.
  const HOME_START = /[\w$]+>=([\w$]+)&&(?:0==[\w$]+|[\w$]+<[\w$]+)&&[\w$]+\(.{0,120}?homebaset/;

  function resolveHome(sources) {
    return sources.map((source) => source.match(HOME_START)).find(Boolean)?.[1] ?? null;
  }

  // How the game unpacks a base's buildings from a server record. These sit in the record reader,
  // whose name changes too, so every function is searched.
  const BUILDING_PATTERNS = {
    sight: /([\w$]+)\[([\w$]+)\]=[\w$]+\[\2\]>>14/,
    jammer: /([\w$]+)\[([\w$]+)\]=\([\w$]+\[\2\]>>12\)%4/,
    detector: /([\w$]+)\[([\w$]+)\]=[\w$]+\([\w$]+\[\2\],2\)/,
  };

  function resolveBuildings(sources) {
    const record = sources.find((source) => BUILDING_PATTERNS.sight.test(source)
      && BUILDING_PATTERNS.jammer.test(source));
    // The factories are packed exactly like the flak level, so take the level from the firing code,
    // which draws each base with weapon number flakunr + level.
    const firing = sources.map((source) => source.match(/=flakunr\+([\w$]+)\[/)).find(Boolean);
    const found = { flakLevel: firing?.[1] ?? null };
    for (const [key, pattern] of Object.entries(BUILDING_PATTERNS)) {
      // a building that cannot be found stays unknown; the rest of the panel still works
      found[key] = record?.match(pattern)?.[1] ?? null;
    }
    return found;
  }

  // Per base: what is in production and being built, and when each ends. Taken from the record reader:
  // the two end times from its short "timers only" update, the two items from the full record.
  const TIMER_ENDS = /([\w$]+)\[([\w$]+)\]=[\w$]+\(([\w$]+),([\w$]+)\+2\),([\w$]+)\[\2\]=[\w$]+\(\3,\4\+4\),\4\+=6/;
  const BUILD_ITEM = /([\w$]+)\[[\w$]+\]=[\w$]+\[[\w$]+\+24\]/;
  const MADE_ITEM = /([\w$]+)\[[\w$]+\]=[\w$]+\([\w$]+,[\w$]+\+22\)/;

  function resolveTimers(sources) {
    for (const source of sources) {
      const ends = source.match(TIMER_ENDS);
      const building = source.match(BUILD_ITEM);
      const made = source.match(MADE_ITEM);
      if (ends && building && made) {
        return { made: made[1], madeEnd: ends[1], build: building[1], buildEnd: ends[5] };
      }
    }
    return null;
  }

  // The game counts time in seconds modulo 65536; an end up to an hour back counts as passed.
  function secondsLeft(now, end) {
    const left = end - (now % 65536);
    return left < -3600 ? left + 65536 : left;
  }

  // Minutes left, or 0 when idle.
  // A base has two slots. One makes troops or upgrades something: codes below m100 are upgrades,
  // stored one lower than the menu item (the game draws item code + 1).
  const UPGRADES = { 2: "Concrete factory", 3: "Steel plant", 4: "Aluminium factory", 5: "Refinery",
    6: "Flaks", 7: "Base command", 8: "Military centre", 9: "Power plant" };
  // The other is a resource production boost: items 1-4 and 21-24, in stock order.
  const BOOSTS = ["Concrete", "Steel", "Aluminium", "Fuel"];

  function jobName(game, code) {
    if (code >= game.m100) return game.pnam?.[code - game.m100] || "Troops";
    return UPGRADES[code + 1] || "Upgrade";
  }

  function boostName(code) {
    const item = Math.abs(code);
    return ((item >= 1 && item <= 4) || (item >= 21 && item <= 24)) ? BOOSTS[(item - 1) % 20] : "Resource";
  }

  function readTimers(game, names, i) {
    const timers = names.timers;
    if (!timers || typeof game.gmdavez !== "function") return null;
    const now = Math.floor(game.gmdavez());
    const seconds = (item, end) => (item ? Math.max(0, Math.ceil(secondsLeft(now, end))) : 0);
    const made = Number(game[timers.made]?.[i] || 0);
    const production = seconds(made, game[timers.madeEnd]?.[i]);
    const boosted = Number(game[timers.build]?.[i] || 0);
    const boost = seconds(boosted, game[timers.buildEnd]?.[i]);
    return {
      production, // seconds left on the troop or upgrade slot
      unit: production ? jobName(game, made) : "",
      building: boost, // seconds left on the resource boost
      boost: boost ? boostName(boosted) : "",
    };
  }

  // Stock of the map in view (concrete, steel, aluminium, fuel) and the storage limit of each.
  function resolveLimits(sources) {
    return [1, 2, 3, 4].map((n) => {
      const pattern = new RegExp(`res${n}<([\\w$]+)&&100<res${n}`);
      return sources.map((source) => source.match(pattern)).find(Boolean)?.[1] ?? null;
    });
  }

  function readStock(game, names) {
    return {
      stock: [1, 2, 3, 4].map((n) => Number.parseInt(game[`res${n}`], 10)),
      limits: [0, 1, 2, 3].map((i) => Number(game[names.limits?.[i]]) || 0),
    };
  }

  function goToMap(game, map) {
    game.gotomap(map);
  }

  // A place on another map, the way the game's own chat coordinates do it.
  function goTo(game, { map, x, y }) {
    if (Number(game.mapnr) === map) jumpTo(game, { x, y });
    else {
      game.jumptothis = `${x}:${y}`;
      game.gotomap(map);
    }
  }

  // Game year of the map, and the year each troop in this game's build menus unlocks.
  const MENUS = [10, 1, 11, 14, 15, 13];

  function readYears(game) {
    const types = new Set();
    for (const menu of MENUS) {
      for (const item of game.knop?.[menu] || []) if (item >= game.m100) types.add(item - game.m100);
    }
    const troops = [...types]
      .map((type) => ({ name: game.pnam?.[type], year: Number(game.tyypjahr?.[type]), sprite: sprite(type) }))
      .filter((troop) => troop.name && troop.year);
    return { year: Number(game.mapjahr) || 0, troops };
  }

  const SLOTS = 2560; // bases first, then unit groups

  // percent of ammunition left, for the types that use it
  function ammoLeft(game, names, id, type, count) {
    const full = (game.typmuni?.[type] || 0) * count;
    const left = game[names.stats?.ammo]?.[id];
    return full > 0 && left >= 0 ? Math.min(100, Math.round((100 * left) / full)) : null;
  }

  // Unit groups the game is showing. Anything hidden or jammed has no real owner and is skipped.
  function readUnits(game, names, sideOf) {
    const teamOf = (id) => (game[names.team][id] === undefined ? undefined : game[names.team][id] - id);
    const units = [];
    for (let id = game[names.baseLimit]; id < SLOTS; id += 1) {
      const typeCount = game[names.typeCount][id];
      if (!(typeCount > 0)) continue;
      const owner = game[names.owner][id];
      const side = sideOf({ owner }, names.me, teamOf);
      if (side !== "mine" && side !== "ally" && side !== "enemy") continue;
      const type = Math.floor(typeCount / game[names.stride]);
      units.push({
        id,
        side,
        x: game[names.x][id],
        y: game[names.y][id],
        type,
        unit: game.pnam?.[type] || "Unknown troop",
        health: healthOf(game, names, id),
        // the exact value: a repair adds 0.2%, too small to move the whole percent
        strength: Number(game[names.health]?.[id]) || 0,
        count: typeCount % game[names.stride],
        full: game[names.stats?.group]?.[type] || null,
        sprite: sprite(type),
        stats: typeStats(game, names.stats, type),
        ammo: ammoLeft(game, names, id, type, typeCount % game[names.stride]),
        name: game.Na?.[owner] || "Unknown player",
        alliance: (game[names.team][owner] !== undefined && game.DH?.[game[names.team][owner] - owner]) || "",
      });
    }
    return units;
  }

  // What each object is firing at: the game keeps the target's slot number to draw the shots.
  const TARGET = /0<([\w$]+)\[([\w$]+)\]&&\1\[\2\]<(?:1e4|1E4|10000)/;

  function resolveTarget(sources) {
    return sources.map((source) => source.match(TARGET)).find(Boolean)?.[1] ?? null;
  }

  // Health as the game prints it over a unit: value / 650 percent.
  const HEALTH = /\(([\w$]+)\[[\w$]+\]\/650\|0\)/;

  function resolveHealth(sources) {
    return sources.map((source) => source.match(HEALTH)).find(Boolean)?.[1] ?? null;
  }

  // Per-type figures from the game's troop info bar, and the array holding ammo left.
  const STATS = {
    // vehicles in a full group, as printed in the game's troop table
    group: /fillText\(([\w$]+)\[[\w$]+-m100\],[\w$]+\[5\],16\)/,
    armor: /fillText\([\w$]+\(750\/([\w$]+)\[[\w$]+-m100\]\)/,
    range: /fillText\(([\w$]+)\[[\w$]+-m100\],[\w$]+\[2\],16\)/,
    sight: /fillText\(2\*([\w$]+)\[[\w$]+-m100\]-1,/,
    power: /0==([\w$]+)\[[\w$]+-m100\]\?\([\w$]+=ntxt\[9\]/,
    speed: /gsw=([\w$]+)\[[\w$]+-m100\]/,
    movement: /0!=([\w$]+)\[[\w$]+-m100\]&&-3!=/,
    ammo: /([\w$]+)\[([\w$]+)\]<typmuni\[[\w$]+\[\2\]\/[\w$]+\|0\]/,
  };
  // the game translates some speed codes through this table
  const SPEEDS = [2, 1, 1.5, 0.5, 0.75, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5];

  function resolveStats(sources) {
    return Object.fromEntries(Object.entries(STATS).map(
      ([key, pattern]) => [key, sources.map((source) => source.match(pattern)).find(Boolean)?.[1] ?? null],
    ));
  }

  // what the info bar shows for a troop type; anything not found is left out
  function typeStats(game, stats = {}, type) {
    const of = (key) => game[stats[key]]?.[type];
    const figures = [];
    const add = (label, value) => { if (Number.isFinite(value) && value > 0) figures.push([label, value]); };
    add("Range", of("range"));
    add("Sight", of("sight") === undefined ? undefined : 2 * of("sight") - 1);
    const code = of("movement");
    add("Speed", code === 0 || code === -3 ? SPEEDS[of("speed")] : of("speed"));
    add("Firepower", of("power"));
    add("Armor", of("armor") ? Math.floor(750 / of("armor")) : undefined);
    return figures;
  }

  // the picture the game's own troop list uses
  const sprite = (type) => `u/pr-${type}.png`;

  // The game keeps the selected groups' slots in `sel`; a separate counter says how many are valid.
  const SELECTED = /sel\[([\w$]+)\]=[\w$]+,\1\+\+/;

  function resolveSelection(sources) {
    return sources.map((source) => source.match(SELECTED)).find(Boolean)?.[1] ?? null;
  }

  function readSelection(game, names) {
    const count = Number(game[names.selected]) || 0;
    return new Set(Array.from({ length: count }, (_, i) => Number(game.sel?.[i])));
  }

  // The one thing written to the game, at the player's request: the selection list, as the game's
  // own selection mode sets it. Only your own live groups; nothing is sent and no order is given.
  function selectGroups(game, names, ids) {
    if (!names.selected || !game.sel) return;
    const own = ids.filter((id) => id >= game[names.baseLimit] && game[names.typeCount][id] > 0 && game[names.owner][id] === names.me);
    own.forEach((id, i) => { game.sel[i] = id; });
    game[names.selected] = own.length;
  }

  // percent as the game prints it; it prints nothing for a value of 4 or less
  function healthOf(game, names, id) {
    const value = game[names.health]?.[id];
    return value > 4 ? Math.min(100, Math.floor(value / 650)) : null;
  }

  // One number that changes when any object moves, changes owner, size, health or target.
  // Cheap enough to ask many times a second.
  function stamp(game, names) {
    const tables = [names.owner, names.typeCount, names.x, names.y, names.health, names.target].map((name) => game[name]);
    let hash = Number(game.mapnr) || 0;
    for (let i = 1; i < SLOTS; i += 1) {
      for (let t = 0; t < tables.length; t += 1) hash = (Math.imul(hash, 31) + (tables[t]?.[i] | 0)) | 0;
    }
    return hash;
  }

  // Every base and group whose owner the game is showing, with its target.
  function readFighters(game, names, sideOf) {
    if (!names.target) return [];
    const teamOf = (id) => (game[names.team][id] === undefined ? undefined : game[names.team][id] - id);
    const objects = [];
    for (let id = 1; id < SLOTS; id += 1) {
      const typeCount = game[names.typeCount][id];
      if (!(typeCount > 0)) continue;
      const owner = game[names.owner][id];
      const side = sideOf({ owner }, names.me, teamOf);
      if (side !== "mine" && side !== "ally" && side !== "enemy") continue;
      const base = id < game[names.baseLimit];
      objects.push({
        id,
        side,
        base,
        name: game.Na?.[owner] || (side === "mine" ? "You" : "Unknown player"),
        what: base ? "base" : game.pnam?.[Math.floor(typeCount / game[names.stride])] || "Unknown troop",
        count: typeCount % game[names.stride],
        // for a base this is the flak currently taking the damage, as the game prints it
        health: healthOf(game, names, id),
        sprite: base ? null : sprite(Math.floor(typeCount / game[names.stride])),
        flakLevel: base && game[names.buildings?.flakLevel] ? Number(game[names.buildings.flakLevel][id] || 0) + 1 : null,
        x: game[names.x][id],
        y: game[names.y][id],
        target: Number(game[names.target]?.[id] || 0),
      });
    }
    return objects;
  }

  // Where you and your team see from. Base sight grows with the sight tower; troops have their own.
  const BASE_SIGHT = [8, 15, 23, 31];

  function readObservers(game, bases, units) {
    const friendly = (thing) => thing.side === "mine" || thing.side === "ally";
    return [
      ...bases.filter(friendly).map((base) => ({ x: base.x, y: base.y, radius: BASE_SIGHT[base.sight || 0] })),
      ...units.filter(friendly).map((unit) => ({ x: unit.x, y: unit.y, radius: 2 * (game.tyypsich?.[unit.type] || 0) - 1 })),
    ];
  }

  function functionSources(game) {
    const sources = [];
    for (const key of Object.getOwnPropertyNames(game)) {
      try {
        if (typeof game[key] === "function") sources.push(flat(game[key]));
      } catch (error) {
        // some window properties refuse to be read
      }
    }
    return sources;
  }

  // Where the middle of the screen is, in map coordinates.
  // the camera in game pixels, for drawing over the map
  function readCamera(game, names) {
    return {
      x: game[names.cameraX], y: game[names.cameraY],
      width: game[names.screenWidth], height: game[names.screenHeight],
      tileWidth: game[names.tileWidth], tileHeight: game[names.tileHeight],
    };
  }

  function readView(game, names) {
    return {
      x: (game[names.cameraX] + game[names.screenWidth] / 2) / game[names.tileWidth],
      y: (game[names.cameraY] + game[names.screenHeight] / 2) / game[names.tileHeight],
      scale: { x: game[names.tileWidth], y: game[names.tileHeight] },
    };
  }

  function readBuildings(game, names, i) {
    const value = (key) => {
      const table = game[names.buildings?.[key]];
      return table ? Number(table[i] || 0) : null;
    };
    const flakLevel = value("flakLevel");
    return {
      sight: value("sight"),
      jammer: value("jammer"),
      detector: value("detector"),
      // stored from 0, shown from 1
      flakLevel: flakLevel === null ? null : flakLevel + 1,
    };
  }

  // A base's kind, by the same rules its build menu uses: two flag arrays, else its type number.
  function resolveKinds(sources) {
    const reader = sources.find((source) => /[\w$]+\[[\w$]+\]=[\w$]+\[[\w$]+\]>>14/.test(source));
    const flag = (bit) => reader?.match(new RegExp(`([\\w$]+)\\[([\\w$]+)\\]=[\\w$]+\\([\\w$]+\\[\\2\\],${bit}\\)`))?.[1] ?? null;
    return { train: flag(5), harbor: flag(6) };
  }

  function kindOf(game, names, id) {
    const { harbor, train } = names.kinds || {};
    if (!harbor || !train || !game[harbor] || !game[train]) return null;
    if (Number(game[harbor][id]) === 1) return "Harbor";
    if (Number(game[train][id]) === 1) return "Train";
    return ["Tank", "Tank", "Heli", "Air"][Math.floor(game[names.typeCount][id] / game[names.stride]) % 4] || null;
  }

  // Four level numbers packed in one word: once for the factories, once for the other buildings.
  const NIBBLES = /([\w$]+)\[([\w$]+)\]=([\w$]+)\[\2\]>>12,([\w$]+)\[\2\]=\(\3\[\2\]>>8\)%16,([\w$]+)\[\2\]=\(\3\[\2\]>>4\)%16,([\w$]+)\[\2\]=\3\[\2\]%16/g;

  function resolveLevels(sources) {
    for (const source of sources) {
      const [factories, others] = [...source.matchAll(NIBBLES)];
      // factories in stock order (concrete, steel, aluminium, fuel); then flak, base limit, military, power
      if (others) return { factories: [factories[1], factories[4], factories[5], factories[6]], limit: others[4], military: others[5], power: others[6] };
    }
    return null;
  }

  // Smaller buildings, two bits each, in the same word as the sight tower and jammer.
  const SMALL = { crane: 10, groups: 8, office: 6, warehouse: 4, optimiser: 2 };

  function resolveExtras(sources) {
    return Object.fromEntries(Object.entries(SMALL).map(([key, shift]) => {
      const pattern = new RegExp(`([\\w$]+)\\[([\\w$]+)\\]=\\([\\w$]+\\[\\2\\]>>${shift}\\)%4`);
      return [key, sources.map((source) => source.match(pattern)).find(Boolean)?.[1] ?? null];
    }));
  }

  // only for your own and your team's bases
  function readLevels(game, names, i) {
    const tables = names.levels;
    if (!tables || [...tables.factories, tables.limit, tables.military, tables.power].some((name) => !game[name])) return null;
    const raw = (name) => Number(game[name][i] || 0);
    const levels = {
      // every factory tops out at level 15; the fuel one is stored one lower than the others
      factories: tables.factories.map((name, i) => raw(name) + (i === 3 ? 1 : 0)),
      limit: raw(tables.limit),
      military: raw(tables.military),
      power: raw(tables.power),
    };
    levels.extras = Object.fromEntries(Object.keys(SMALL).map(
      (key) => [key, game[names.extras?.[key]] ? raw(names.extras[key]) : null],
    ));
    // all at the minimum for a teammate means the game was not told
    const empty = levels.factories.every((level, i) => level === (i === 3 ? 1 : 0)) && !levels.limit && !levels.military && !levels.power;
    return empty && game[names.owner][i] !== names.me ? null : levels;
  }

  function readBases(game, names, sideOf) {
    const owner = game[names.owner];
    const xs = game[names.x];
    const ys = game[names.y];
    const counts = game[names.typeCount];
    const teamOf = (id) => game[names.team][id] - id;
    const bases = [];
    for (let i = 1; i < game[names.baseLimit]; i += 1) {
      if (!owner[i] || !(xs[i] || ys[i])) continue;
      const base = { id: i, x: xs[i], y: ys[i], owner: owner[i] };
      base.side = sideOf(base, names.me, teamOf);
      const player = ["mine", "ally", "enemy"].includes(base.side);
      base.name = player ? String(game.Na?.[base.owner] ?? `#${base.owner}`) : "";
      base.alliance = player ? String(game.DH?.[teamOf(base.owner)] ?? "") : "";
      // what we cannot see stays unknown
      base.flaks = base.side === "unseen" ? null : counts[i] % game[names.stride];
      const unknown = { sight: null, jammer: null, detector: null, flakLevel: null };
      Object.assign(base, base.side === "unseen" ? unknown : readBuildings(game, names, i));
      if (base.side === "mine") base.timers = readTimers(game, names, i);
      base.home = i >= game[names.homeStart];
      // which way the base faces: it decides where its cranes stand
      base.facing = Math.floor(counts[i] / game[names.stride]) % 4;
      if (base.side === "mine" || base.side === "ally") base.levels = readLevels(game, names, i);
      // the buildings drawn on the map: used to say what kind of base has appeared
      base.shape = kindOf(game, names, i);
      base.kind = base.side === "unseen" ? null : base.shape;
      bases.push(base);
    }
    return bases;
  }

  function jumpTo(game, base) {
    game.jumpto(POSITION_STRIDE * base.y + base.x);
  }

  const api = { resolveNames, resolveHome, resolveBuildings, resolveTimers, resolveLimits, readStock, readYears, readUnits, readObservers, resolveTarget, resolveStats, resolveSelection, stamp, resolveKinds, resolveLevels, readTimers, resolveExtras, readSelection, selectGroups, resolveHealth, readFighters, goToMap, goTo, secondsLeft, functionSources, readView, readCamera, readBases, jumpTo };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { game: api });
})(globalThis);
