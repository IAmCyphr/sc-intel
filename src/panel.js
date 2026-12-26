// Draws the panel. Game text is only ever set with textContent, never as HTML.
(function (root) {
  const { t, ago, countdown: clock } = root.SCIntel.i18n;
  const CHEVRON = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
  // the menu pages, as the filter names they are opened with
  const PAGES = ["Map", "Troops", "Fights", "Changes", "Overlays", "Reserves", "Config"];
  const WHOSE = [["mine", "Yours"], ["enemy", "Enemy"], ["ally", "Team"]];
  const SYMBOLS = {
    // eye on a mast, crossed-out waves, radar dish
    sight: ["Sight tower", '<path d="M2 9s3.5-5 10-5 10 5 10 5-3.5 5-10 5S2 9 2 9z"/><circle cx="12" cy="9" r="2.4"/><path d="M12 14v8M8 22h8"/>'],
    jammer: ["Jammer", '<path d="M5 5a10 10 0 000 14M19 5a10 10 0 010 14M8.5 8.5a5 5 0 000 7M15.500 8.500a5 5 0 010 7"/><path d="M4 20L20 4"/>'],
    detector: ["Detector", '<path d="M4 9a8.5 8.5 0 0011 11z"/><path d="M9.5 14.5L14 10M7 18l-3 4h8l-2-2.500"/><circle cx="14.500" cy="9.500" r="1.200"/><path d="M14 4a6 6 0 016 6M14.500 1a9.500 9.500 0 018.500 9"/>'],
  };
  // every transition must finish before the next refresh (1 s)
  // main menu: label, the filter it opens (null: the last Nearby filter), icon
  const SECTIONS = [
    ["Map", "Map", '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>'],
    ["Bases", null, '<path d="M3 21h18M5 21V10h4V6h2v3h2V6h2v4h4v11M10 21v-4a2 2 0 014 0v4"/>'],
    ["Troops", "Troops", '<path d="M3 15h18l-2 4H5zM7 15v-4h8l2 4M12 11V8h8"/>'],
    ["Attacks", "Fights", '<path d="M5 4l14 14M19 4L5 18M4 15l5 5M20 15l-5 5"/>'],
    ["Changes", "Changes", '<path d="M20 11a8 8 0 00-14-5M4 4v4h4M4 13a8 8 0 0014 5M20 20v-4h-4"/>'],
    ["Overlays", "Overlays", '<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="3.5"/>'],
    ["Reserves", "Reserves", '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'],
    ["Config", "Config", '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'],
  ];
  const MATERIALS = ["Concrete", "Steel", "Alu", "Fuel"];
  const ROW_DELAY_MS = 40;
  const COUNT_MS = 600;
  const MOVE_MS = 420;
  const EASE = "cubic-bezier(.22,1,.36,1)"; // quick start, long soft landing

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const ARROW = '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  const KINDS = { mine: "your base", ally: "ally", enemy: "enemy", grey: "grey base", yellow: "yellow base", unseen: "not scouted" };
  const NAMELESS = { grey: "Grey base", yellow: "Yellow base", unseen: "Not scouted" };

  function stateOf(key, level) {
    if (level === null) return t("Unknown");
    if (!level) return t("None");
    return key === "detector" ? t("Built") : t("Level {n}", { n: level });
  }

  // lit when built, dim when not; the small number is the level
  function symbol(key, level) {
    const [label, paths] = SYMBOLS[key];
    const node = element("i", `sym ${level ? "on" : "off"}`);
    node.innerHTML = `<svg viewBox="0 0 24 24">${paths}</svg>`;
    node.title = `${t(label)}: ${stateOf(key, level)}`;
    if (level && key !== "detector") node.append(element("sub", "", level));
    return node;
  }

  function countUp(node, target, delay, from = 0) {
    const text = node.firstChild;
    const begin = performance.now() + delay;
    text.nodeValue = String(from);
    requestAnimationFrame(function step(now) {
      const share = Math.min(1, Math.max(0, (now - begin) / COUNT_MS));
      const eased = 1 - (1 - share) ** 3;
      text.nodeValue = String(Math.round(from + (target - from) * eased));
      if (share < 1) requestAnimationFrame(step);
    });
  }

  // where each base was drawn, so the next draw can move from there
  function snapshotOf(panel) {
    const places = new Map();
    for (const node of panel.querySelectorAll("[data-id]")) {
      places.set(node.dataset.id, {
        top: node.getBoundingClientRect().top,
        distance: Number(node.dataset.distance),
        angle: Number(node.dataset.angle),
        card: node.classList.contains("here"),
      });
    }
    return places;
  }

  // rows glide to their new place, numbers and arrows turn over, newcomers rise in
  function transition(panel, before) {
    if (root.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    panel.querySelectorAll("[data-id]").forEach((node, index) => {
      if (node.classList.contains("reveal")) return; // has its own, bigger entrance
      const old = before.get(node.dataset.id);
      const card = node.classList.contains("here");
      if (!old || old.card !== card) {
        node.animate(
          [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
          { duration: MOVE_MS, delay: index * ROW_DELAY_MS, easing: EASE, fill: "backwards" },
        );
        return;
      }
      const shift = old.top - node.getBoundingClientRect().top;
      if (shift) {
        node.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: MOVE_MS, easing: EASE });
      }
      if (card) return;
      const distance = Number(node.dataset.distance);
      if (distance !== old.distance) countUp(node.querySelector(".away b"), distance, 0, old.distance);
      const angle = Number(node.dataset.angle);
      const turn = ((angle - old.angle + 540) % 360) - 180; // the short way round
      const arrow = node.querySelector(".away svg");
      if (arrow && turn) {
        arrow.animate([{ transform: `rotate(${angle - turn}deg)` }, { transform: `rotate(${angle}deg)` }], { duration: MOVE_MS, easing: EASE });
      }
    });
  }

  function create({ styles, filters, onFilter, onLevel, onExport, onPick, onMap, onAway, onNotice, onLocale, onPinMap, onLayerAll, onLayerToggle, onSelect, onSaveSquad, onUseSquad, onDropSquad, onClear }) {
    const host = element("div");
    host.id = "sc-intel";
    const shadow = host.attachShadow({ mode: "open" });
    const style = element("style", "", styles);
    const wrap = element("div", "wrap");
    const rail = element("button", "rail");
    rail.title = t("Show or hide");
    rail.innerHTML = CHEVRON;
    rail.setAttribute("aria-label", t("Show or hide base list"));
    rail.addEventListener("click", () => wrap.classList.toggle("closed"));
    const panel = element("section", "panel");
    // thin bar along the top while a map's data is arriving; outside the page so redraws leave it be
    const progress = element("i", "arriving");
    progress.hidden = true;
    // what changed on this map; beside the handle, so it shows with the panel open or closed
    const notice = element("div", "notice");
    notice.hidden = true;
    notice.setAttribute("role", "status");
    wrap.append(panel, rail, progress, notice);
    let noticeText = "";
    // shown while there is nothing to list yet: small, so it covers none of the game
    const loader = element("div", "loader");
    const spinner = element("span", "hex");
    spinner.innerHTML = root.SCIntel.roster.HEX;
    const words = element("span");
    words.append(element("b", "", "SC Intel"), element("small", "", t("Reading the map")));
    loader.append(spinner, words);
    loader.setAttribute("role", "status");
    loader.hidden = true;
    shadow.append(style, wrap, loader);
    // clicks and wheel over the panel must not reach the game underneath
    for (const type of ["mousedown", "mouseup", "click", "wheel", "contextmenu"]) {
      host.addEventListener(type, (event) => event.stopPropagation());
    }
    // typing a name must not trigger the game's keyboard shortcuts
    for (const type of ["keydown", "keyup", "keypress"]) {
      host.addEventListener(type, (event) => {
        if (event.composedPath()[0].tagName === "INPUT") event.stopPropagation();
      });
    }
    host.hidden = true;
    document.body.append(host);

    let nearbyFilter = "Enemy";
    const detailed = new Set(); // "map:base" rows the player has opened
    let whose = "mine";
    // Progression comes first; after that the tab last used
    const TAB = "scintel.troopsTab";
    const TABS = [["progression", "Progression"], ["map", "On map"], ["owned", "Inventory"]];
    let troopsTab = TABS.some(([key]) => key === root.localStorage.getItem(TAB)) ? root.localStorage.getItem(TAB) : "progression";
    const unfolded = new Set(); // troop types the player has opened
    let lastShown = null;
    let mapTab = "now"; // the Map section: this map, or the list of maps

    let shownRows = new Map(); // base id -> side it was last drawn with

    function loading() {
      host.hidden = false;
      wrap.hidden = true;
      loader.hidden = false;
    }

    // the panel is back: used by show and failed
    function unveil() {
      host.hidden = false;
      wrap.hidden = false;
      loader.hidden = true;
    }

    function header(title) {
      const node = element("header");
      node.append(element("h1", "", title));
      return node;
    }

    // nothing at all on screen until there is something to show
    function hide() {
      host.hidden = true;
      shownRows = new Map();
    }

    function failed(message) {
      unveil();
      panel.replaceChildren(header(t("Not available")), element("p", "error", message));
    }

    // name and, when the owner has one, the alliance
    function title(tag, base) {
      const node = element(tag, "name");
      node.append(element("strong", "", base.name || (NAMELESS[base.side] ? t(NAMELESS[base.side]) : "")));
      if (base.alliance) node.append(element("em", "", base.alliance));
      return node;
    }

    // same form as the sign on a base: count x level
    function flakFigure(base) {
      const node = element("span", "flak");
      if (base.flaks === null) node.append(element("s", "", "—"));
      else node.append(element("b", "", base.flaks), element("span", "level", `×${base.flakLevel ?? "?"}`));
      return node;
    }

    // pick flak levels to list; with none picked every base shows
    function levelBar(chosen) {
      const bar = element("div", "levelbar");
      bar.append(element("small", "", t("Flak level")));
      const chips = element("span", "chips");
      for (let level = 1; level <= 6; level += 1) {
        const chip = element("button", chosen.includes(level) ? "on" : "", String(level));
        chip.addEventListener("click", () => onLevel(level));
        chips.append(chip);
      }
      const save = element("button", "export", t("Export team bases"));
      save.title = t("Saves your team's bases on this map as a sheet for Excel");
      save.addEventListener("click", onExport);
      bar.append(chips, save);
      return bar;
    }

    const kindName = (base) => (base.home ? t("Home base") : base.kind ? t(`${base.kind} base`) : t("Type unknown"));
    const FACTORY_MAX = 15;
    const chip = (text, tone = "") => element("span", `tag-chip ${tone}`, text);

    function chips(list) {
      const node = element("span", "chiprow");
      node.append(...list.filter(Boolean));
      return node;
    }

    function jobChips(base) {
      if (!base.timers) return [];
      const { production, building, unit, boost } = base.timers;
      return [
        production ? countdown(t(unit), production, "busy") : chip(t("Nothing in production"), "idle"),
        building ? countdown(t("{what} boost", { what: boost ? t(boost) : t("Resource") }), building, "tower") : null,
      ];
    }

    // the chips every row shows without being opened
    function facts(base) {
      const away = base.near !== null && base.near !== undefined ? chip(t("{n} from yours", { n: base.near })) : null;
      if (base.side === "unseen") return chips([chip(t("Not scouted"), "off"), away]);
      return chips([
        chip(base.home ? t("Home") : base.kind ? t(base.kind) : t("Type ?"), "kind"),
        base.attackers ? chip(t("Under fire {n}", { n: base.attackers }), "danger") : null,
        base.sight ? chip(t("Sight {n}", { n: base.sight }), "tower") : null,
        base.jammer ? chip(t("Jammer {n}", { n: base.jammer }), "tower") : null,
        ...jobChips(base),
        away,
        ...(base.troops || []).slice(0, 2).map((entry) => chip(`${entry.count}× ${entry.unit}`, `troop ${entry.side}`)),
      ]);
    }

    function part(label, node) {
      const wrap = element("span", "part");
      wrap.append(element("small", "part-title", label), node);
      return wrap;
    }

    // factory levels against their maximum, and what the base adds to your limits
    function buildings(levels) {
      const grid = element("span", "factories");
      levels.factories.forEach((level, i) => {
        const cell = element("span", level >= FACTORY_MAX ? "max" : "");
        const meter = element("i");
        const fill = element("i");
        fill.style.width = `${Math.min(100, (100 * level) / FACTORY_MAX)}%`;
        meter.append(fill);
        const figure = element("b", "", level);
        figure.append(element("small", "", `/${FACTORY_MAX}`));
        cell.append(element("small", "", t(MATERIALS[i])), figure, meter);
        grid.append(cell);
      });
      const node = element("span");
      node.append(grid, chips([
        chip(t("Military centre {n}", { n: levels.military }), levels.military ? "" : "off"),
        chip(t("Power plant {n}", { n: levels.power }), levels.power ? "" : "off"),
        chip(t("Base limit +{n}", { n: levels.limit }), levels.limit ? "" : "off"),
        ...[["office", "Military office"], ["groups", "Group extension"], ["optimiser", "Resource optimiser"],
          ["warehouse", "Warehouse"], ["crane", "Repair crane"]]
          .filter(([key]) => levels.extras?.[key] !== null && levels.extras?.[key] !== undefined)
          .map(([key, label]) => chip(`${t(label)} ${levels.extras[key]}`, levels.extras[key] ? "tower" : "off")),
      ]));
      return node;
    }

    function parkedHere(base) {
      const node = element("span", "garrison");
      for (const entry of base.troops || []) {
        const line = element("span", `unit-chip ${entry.side}${entry.remembered ? " old" : ""}`);
        if (entry.sprite) {
          const image = element("img");
          image.alt = "";
          image.addEventListener("error", () => image.remove());
          image.src = entry.sprite;
          line.append(image);
        }
        const words = element("span");
        words.append(element("b", "", `${entry.count}× ${entry.unit}`),
          element("small", "", `${entry.side === "mine" ? t("yours") : entry.name}${entry.remembered ? ` · ${t("last seen")}` : ""}`));
        line.append(words);
        node.append(line);
      }
      if (!base.troops?.length) node.append(element("small", "", t("No troops seen parked here")));
      return node;
    }

    // everything about a base: used by the card of the base in view and by an opened row
    function body(base) {
      const node = element("span", "basebody");
      if (base.side !== "unseen") {
        node.append(chips([
          base.attackers ? chip(t("Under fire from {n}", { n: base.attackers }), "danger") : null,
          ...Object.entries(SYMBOLS).map(([key, [label]]) => chip(`${t(label)}: ${stateOf(key, base[key])}`, base[key] ? "tower" : "off")),
          ...jobChips(base),
          base.near !== null && base.near !== undefined ? chip(t("{n} from your base", { n: base.near })) : null,
          base.ownerHolds && base.side !== "mine" ? chip(t("{name} holds {n} here", { name: base.name, n: base.ownerHolds })) : null,
        ]));
      }
      if (base.levels) node.append(part(t("Buildings"), buildings(base.levels)));
      const reach = base.flakLevel && lastShown?.ranges?.[base.flakLevel];
      if (reach) {
        node.append(chips([
          reach.quiet ? chip(t("Flak reach {from} to {to} tiles ({n} sightings)", { from: reach.quiet.from, to: reach.quiet.to, n: reach.quiet.total })) : null,
          reach.firing ? chip(t("Flak reach on a firing unit {from} to {to} tiles ({n} sightings)", { from: reach.firing.from, to: reach.firing.to, n: reach.firing.total })) : null,
        ]));
      }
      node.append(part(t("Troops parked here"), parkedHere(base)));
      return node;
    }

    function expandable(item, base, map) {
      const key = `${map}:${base.id}`;
      const open = detailed.has(key);
      const more = element("button", "more", "›");
      more.title = open ? t("Less") : t("More about this base");
      more.setAttribute("aria-expanded", open);
      more.addEventListener("click", () => {
        if (open) detailed.delete(key);
        else detailed.add(key);
        show(lastShown);
      });
      item.classList.add("base", base.side);
      if (open) item.classList.add("open");
      item.append(facts(base), more);
      if (open) {
        const details = element("div", "details");
        details.append(body(base));
        item.append(details);
      }
      return item;
    }

    // animate only a base that was listed as unscouted and has just been identified
    function reveal(button, base, index) {
      if (shownRows.get(base.id) !== "unseen" || base.side === "unseen") return;
      const delay = index * ROW_DELAY_MS;
      button.classList.add("reveal");
      button.style.setProperty("--delay", `${delay}ms`);
      if (base.flaks) countUp(button.querySelector(".flak b"), base.flaks, delay);
    }

    // the base in the middle of the screen, spelled out
    function card(base, map) {
      const button = element("button", `here ${base.side}${base.seen ? " remembered" : ""}`);
      button.title = t("The base you are looking at");
      button.dataset.id = base.id;
      const who = element("span", "who");
      const where = element("span", "chiprow");
      where.append(element("span", "pos", `${map}:${base.x}:${base.y}`));
      if (base.side !== "unseen") where.append(chip(kindName(base), "kind"));
      who.append(
        element("span", "kicker", `${t("In view")} · ${t(KINDS[base.side])}${base.seen ? ` · ${t("seen {time}", { time: base.seen === t("now") ? t("just now") : base.seen })}` : ""}`),
        title("span", base),
        where,
      );
      const big = flakFigure(base);
      big.append(element("small", "", "flaks × level"));
      button.append(who, big, body(base));
      reveal(button, base, 0);
      button.addEventListener("click", () => onPick(base));
      return button;
    }

    function row(base, map, index) {
      const button = element("button", `${base.side}${base.seen ? " remembered" : ""}`);
      button.dataset.id = base.id;
      button.dataset.distance = base.distance;
      button.dataset.angle = base.direction?.degrees ?? 0;
      button.title = base.direction ? t("Go there: {n} to the {side}", { n: base.distance, side: t(base.direction.side) }) : t("Go there");
      const away = element("span", "away");
      if (base.direction) {
        away.innerHTML = ARROW;
        away.firstChild.style.transform = `rotate(${base.direction.degrees}deg)`;
      }
      away.append(element("b", "", base.distance));
      const who = element("span", "who");
      const pos = element("span", "pos", `${map}:${base.x}:${base.y}`);
      if (base.seen) pos.append(element("small", "age", base.seen));
      who.append(title("span", base), pos);
      // a detector matters most, so it has its own place on the row
      const watch = element("span", "watch");
      if (base.detector) watch.append(symbol("detector", base.detector));
      button.append(away, who, watch, flakFigure(base));
      reveal(button, base, index);
      button.addEventListener("click", () => onPick(base));
      const item = element("li");
      item.append(button);
      return item;
    }

    const duration = clock;

    // a chip that counts down by itself, so the list is not redrawn every second
    function countdown(label, seconds, tone) {
      const node = chip(`${label} `, tone);
      const time = element("span", "ticking", duration(seconds));
      time.dataset.ends = Date.now() + seconds * 1000;
      node.append(time);
      return node;
    }

    function compact(value) {
      if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 1e7 ? 0 : 1)}M`;
      return value >= 1000 ? `${Math.round(value / 1000)}k` : String(value);
    }


    // one map's stock: recorded figures, or an estimate (~) of what has been produced since
    function reserve(row) {
      const button = element("button", `reserve${row.current ? " current" : ""}`);
      button.title = row.current ? t("You are on this map") : t("Go to map {map}", { map: row.map });
      const where = element("span", "who");
      where.append(element("span", "pos", t("Map {map}", { map: row.map })), element("small", "", row.current ? t("live") : ago(row.age)));
      button.append(where);
      row.amounts.forEach((amount, i) => {
        const worth = amount.now >= 1e6;
        const estimated = amount.now !== amount.recorded;
        const cell = element("span", `amount${worth ? "" : " low"}`);
        cell.append(element("b", "", worth ? `${estimated ? "~" : ""}${compact(amount.now)}` : "—"));
        let note = "";
        if (worth) note = amount.rate === null ? t("rate ?") : amount.rate ? `+${compact(Math.round(amount.rate * 60))}/m` : t("idle");
        cell.append(element("small", "", note));
        cell.title = t("{what}: {n} recorded {time}", { what: t(MATERIALS[i]), n: amount.recorded.toLocaleString(), time: ago(row.age) })
          + (estimated ? t(", about {n} now", { n: amount.now.toLocaleString() }) : "");
        button.append(cell);
      });
      if (!row.current) button.addEventListener("click", () => onMap(row.map));
      const item = element("li");
      item.append(button);
      return item;
    }

    function columns() {
      const node = element("div", "columns");
      node.append(element("small", "", ""), ...MATERIALS.map((name) => element("small", "", name)));
      return node;
    }

    let naming = false; // a squad name is being typed: leave the page alone meanwhile
    let selection = new Set();

    const squadActions = {
      onUse: (number, ids) => onUseSquad(number, ids),
      onDrop: (number) => onDropSquad(number),
      onClear: () => onClear(),
      onNaming: (on) => {
        naming = on;
        if (!on) show(lastShown);
        select(selection);
      },
      onSave: (name) => {
        naming = false;
        onSaveSquad(name);
        show(lastShown);
      },
    };

    function show(data) {
      if (naming) {
        lastShown = data;
        if (data.filter === "Troops") return;
        naming = false; // the player went elsewhere
      }
      const { map, totals, rows, filter, levels = [], ranges = {}, stocks, overview, groups, attacked, battles, remembered, loading, progress, squads, changes, newest, owned, atlas, layers, locale } = data;
      lastShown = data;
      unveil();
      const own = filter === "Mine";
      const current = rows.find((base) => base.current);
      const others = rows.filter((base) => base !== current);
      const section = PAGES.includes(filter) ? filter : null;
      if (!section) nearbyFilter = filter;

      const menu = element("nav", "menu");
      for (const [label, opens, icon] of SECTIONS) {
        const item = element("button", opens === section ? "on" : "");
        item.innerHTML = `<svg viewBox="0 0 24 24">${icon}</svg>`;
        item.append(element("span", "", t(label)));
        item.addEventListener("click", () => onFilter(opens || nearbyFilter));
        if (opens === "Fights" && attacked) {
          item.classList.add("attacked");
          item.title = t("You are being attacked");
        }
        menu.append(item);
      }

      const bar = element("div", "bar");
      if (filter === "Troops" && troopsTab === "map") {
        const chips = element("span", "chips");
        for (const [side, label] of WHOSE) {
          const chip = element("button", side === whose ? "on" : "", t(label));
          chip.addEventListener("click", () => { whose = side; naming = false; show(lastShown); });
          chips.append(chip);
        }
        bar.append(chips);
      } else if (section && filter !== "Troops") {
        const note = { Fights: "Live attacks on this map", Changes: "Resets and new bases", Overlays: "Drawn over the game map", Config: "Settings", Reserves: "Maps with 1M or more" }[section];
        bar.append(element("small", "", t(note)));
      } else if (!section) {
        const chips = element("span", "chips");
        for (const name of filters.filter((name) => !PAGES.includes(name))) {
          const chip = element("button", name === filter ? "on" : "", t(name === "Mine" ? "Yours" : name));
          chip.addEventListener("click", () => onFilter(name));
          chips.append(chip);
        }
        bar.append(chips);
      }
      const where = element("span", "where");
      where.append(element("b", "", t("Map {map}", { map })));
      bar.append(where);

      const list = element("ol");
      if (stocks) list.append(...stocks.map(reserve));
      else list.append(...others.map((base, index) => expandable(row(base, map, index + (current ? 1 : 0)), base, map)));
      if (stocks && !stocks.length) list.append(element("li", "empty", t("No map with 1M or more recorded yet. Open a map for a moment to record it.")));
      if (!stocks && !others.length) list.append(element("li", "empty", own ? t("You have no bases on this map.") : t("None in sight on this map.")));
      const before = snapshotOf(panel);
      const scrolled = panel.querySelector(".scroller")?.scrollTop || 0;
      const content = element("div", "content");
      if (groups) {
        const tabs = element("div", "tabs");
        for (const [key, label] of TABS) {
          const tab = element("button", key === troopsTab ? "on" : "", t(label));
          tab.addEventListener("click", () => {
            troopsTab = key;
            naming = false;
            root.localStorage.setItem(TAB, key);
            show(lastShown);
          });
          tabs.append(tab);
        }
        if (troopsTab === "progression") {
          // keep the player's place; open at the next unlock when coming to it or on another map
          const old = panel.querySelector(".progression");
          const kept = old && old.dataset.map === String(map) ? old.querySelector(".timeline")?.scrollTop : null;
          const page = root.SCIntel.progression.render(progress);
          page.dataset.map = map;
          content.append(tabs, page);
          panel.replaceChildren(menu, content);
          if (kept === null || kept === undefined) root.SCIntel.progression.openAtNext(page);
          else page.querySelector(".timeline").scrollTop = kept;
          return;
        }
        const scrolledTo = panel.querySelector(".roster")?.scrollTop || 0;
        if (troopsTab === "owned") {
          const stock = root.SCIntel.roster.owned(owned, { map, open: unfolded, ago, onAway, onMap });
          content.append(tabs, stock);
          panel.replaceChildren(menu, content);
          stock.scrollTop = scrolledTo;
          return;
        }
        const page = root.SCIntel.roster.render(groups.filter((g) => g.side === whose),
          {
          map, open: unfolded, ago, onPick, onSelect, loading,
          // go to the base, then show Bases, which opens with the base in view on top
          onBase: (base) => { onPick(base); onFilter(nearbyFilter); },
        });

        const mine = whose === "mine" ? [root.SCIntel.roster.squadBar(squads || [], squadActions)] : [];
        content.append(tabs, bar, ...mine, page);
        panel.replaceChildren(menu, content);
        select(selection);
        page.scrollTop = scrolledTo;
        return;
      }
      if (overview || battles || filter === "Changes" || filter === "Overlays" || filter === "Config") {
        const scrolledTo = panel.querySelector(".overview")?.scrollTop || 0;
        const mapTabs = element("div", "tabs");
        for (const [key, label] of [["now", "Current map"], ["maps", "Maps"]]) {
          const tab = element("button", key === mapTab ? "on" : "", t(label));
          tab.addEventListener("click", () => { mapTab = key; show(lastShown); });
          mapTabs.append(tab);
        }
        const page = overview && mapTab === "maps"
          ? root.SCIntel.atlas.render(atlas, { onGo: onMap, onPin: onPinMap }, () => show(lastShown))
          : overview
          ? root.SCIntel.overview.render(overview, {
            openMine: () => onFilter("Mine"),
            openTroops: (side) => {
              // movement is a live view of the map, whichever tab was open last
              whose = side;
              troopsTab = "map";
              root.localStorage.setItem(TAB, "map");
              onFilter("Troops");
            },
            openFights: () => onFilter("Fights"),
            onPick,
          })
          : filter === "Overlays" ? root.SCIntel.layers.render(layers, { onAll: onLayerAll, onToggle: onLayerToggle, onAway })
          : filter === "Config" ? root.SCIntel.config.render({ locale }, { onLocale })
          : battles ? root.SCIntel.fights.render(battles, remembered, { map, onPick, onAway, loading })
            : root.SCIntel.changes.render(changes, { map, newest, onPick });
        content.append(...(overview ? [mapTabs] : [bar]), page);
        panel.replaceChildren(menu, content);
        page.scrollTop = scrolledTo;
        return;
      }
      // the card and its neighbours scroll together
      const scroller = element("div", "scroller");
      if (current) scroller.append(card(current, map));
      if (!stocks) scroller.append(element("h2", "listhead", current ? t("Neighbouring bases") : own ? t("Your bases · idle first") : t("Nearest bases")));
      scroller.append(list);
      const bases = !section && !stocks;
      content.append(bar, ...(bases ? [levelBar(levels)] : []), ...(stocks ? [columns()] : []), scroller);
      panel.replaceChildren(menu, content);
      scroller.scrollTop = scrolled;
      transition(panel, before);
      shownRows = new Map(rows.map((base) => [base.id, base.side]));
    }

    function select(ids) {
      selection = ids;
      for (const chip of panel.querySelectorAll("[data-members]")) {
        const members = chip.dataset.members.split(",").map(Number);
        chip.classList.toggle("selected", members.every((id) => ids.has(id)));
      }
      const keep = panel.querySelector(".squadbar .save");
      if (keep) {
        keep.hidden = !ids.size;
        keep.textContent = t("+ Save {n} as squad", { n: ids.size });
        panel.querySelector(".squadbar .clear").hidden = !ids.size;
      }
      for (const row of panel.querySelectorAll("[data-squad]")) {
        const on = ids.has(Number(row.dataset.squad));
        row.classList.toggle("selected", on);
        const button = row.querySelector(".select");
        if (button) button.textContent = on ? t("Unselect") : t("Select");
      }
      for (const section of panel.querySelectorAll(".type")) {
        const count = section.querySelectorAll(".squad.selected").length;
        section.classList.toggle("selected", count > 0);
        const label = section.querySelector(".doing .picked");
        if (label) label.textContent = count ? t("{n} selected", { n: count }) : "";
        const all = section.querySelector(".folded > .select");
        if (all) {
          const total = section.querySelectorAll(".squad.mine").length;
          all.textContent = count === total ? t("Unselect all {n} groups", { n: total }) : t("Select all {n} groups", { n: total });
        }
      }
    }

    function busy(on) {
      progress.hidden = !on;
    }

    setInterval(() => {
      for (const node of panel.querySelectorAll("[data-ends]")) {
        node.textContent = duration(Math.max(0, Math.ceil((Number(node.dataset.ends) - Date.now()) / 1000)));
      }
    }, 1000);

    function notify(map, summary) {
      notice.hidden = !summary;
      if (!summary) {
        noticeText = "";
        return;
      }
      const away = summary.at - summary.since;
      const text = [t("Map {map}", { map }), ...summary.lines,
        away > 5 * 60000 ? t("since your last visit, {time}", { time: ago(Math.round((Date.now() - summary.since) / 1000)) }) : t("just now")];
      if (text.join() === noticeText) return;
      noticeText = text.join();
      const view = element("button", "view", t("View"));
      view.addEventListener("click", () => { wrap.classList.remove("closed"); onNotice(true); });
      const close = element("button", "close", "✕");
      close.title = t("Dismiss");
      close.addEventListener("click", () => onNotice(false));
      const words = element("span");
      words.append(element("b", "", text[0]), ...summary.lines.map((line) => element("strong", "", line)),
        element("small", "", text[text.length - 1]));
      notice.replaceChildren(words, view, close);
      notice.animate([{ opacity: 0, transform: "translateX(-14px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE });
    }

    return { hide, loading, failed, show, select, busy, notify };
  }

  root.SCIntel.panel = { create };
})(globalThis);
