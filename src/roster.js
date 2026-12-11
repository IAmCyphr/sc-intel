// Draws the Troops section: one line per troop type, opening into its stats and groups.
(function (root) {
  const { t } = root.SCIntel.i18n;
  const ARROW = '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const level = (health) => (health === null ? "none" : health < 35 ? "low" : health < 70 ? "mid" : "high");

  // average over vehicles, so a big group weighs more than a lone one
  function average(groups) {
    const known = groups.filter((group) => group.health !== null && group.health !== undefined);
    const vehicles = known.reduce((sum, group) => sum + group.count, 0);
    return vehicles ? Math.round(known.reduce((sum, g) => sum + g.health * g.count, 0) / vehicles) : null;
  }

  // a light running round a hexagon: also the loader shown before the panel appears
  const HEX = '<svg viewBox="0 0 40 40"><path d="M20 3l15 8.5v17L20 37 5 28.500v-17z"/><path class="run" pathLength="100" d="M20 3l15 8.5v17L20 37 5 28.500v-17z"/></svg>';

  function waiting(text) {
    const node = element("div", "waiting");
    node.setAttribute("role", "status");
    const spinner = element("span", "hex");
    spinner.innerHTML = HEX;
    node.append(spinner, element("small", "", text));
    return node;
  }

  const percent = (health) => (health === null ? "?" : `${health}%`);

  function bar(health) {
    const node = element("span", `meter ${level(health)}`);
    const fill = element("i");
    fill.style.width = `${health ?? 0}%`;
    node.append(fill);
    return node;
  }

  // one slice per group, as wide as its vehicles and coloured by its health
  function strip(members) {
    const node = element("span", "strip");
    for (const group of members) {
      const slice = element("i", level(group.health ?? null));
      slice.style.flexGrow = group.count || 1;
      node.append(slice);
    }
    return node;
  }

  // what the group is doing right now, as short coloured notes
  const PLUS = '<svg class="plus" viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>';

  function notes(group, ago, onBase) {
    const line = element("span", "notes");
    const add = (tone, text) => {
      const note = element("small", tone, text);
      line.append(note);
      return note;
    };
    if (!group.visible) add("", t("last seen {time}", { time: ago(group.age) }));
    else if (group.moving) {
      const note = add("move", group.heading ? t("heading {side}", { side: t(group.heading.side) }) : t("moving"));
      if (group.heading) {
        note.insertAdjacentHTML("afterbegin", ARROW);
        note.firstChild.style.transform = `rotate(${group.heading.degrees}deg)`;
      }
    } else if (!group.parkedAt) add("", t("holding"));
    if (group.healing) add("heal", t("being repaired")).insertAdjacentHTML("afterbegin", PLUS);
    if (group.firingAt) add("fire", t("firing at {target}", { target: group.firingAt }));
    if (group.shooters) add("danger", t("under fire from {n}", { n: group.shooters }));
    if (group.ammo !== null && group.ammo !== undefined) add(group.ammo < 25 ? "danger" : "", t("ammo {n}%", { n: group.ammo }));
    if (group.parkedAt) {
      const base = group.parkedAt;
      const place = `${base.x}:${base.y}`;
      const link = element("button", "baselink", `${base.side === "mine" ? t("parked at your base {place}", { place }) : base.name ? t("parked at {name}'s base {place}", { name: base.name, place }) : t("parked at a base {place}", { place })} ›`);
      link.title = t("Go to the base and see it");
      link.addEventListener("click", (event) => {
        event.stopPropagation(); // the base, not the group
        onBase(base);
      });
      line.append(link);
    } else if (group.near) add("", t("{n} from your base", { n: group.near.distance }));
    return line;
  }

  function selectButton(label, title, ids, onSelect) {
    const button = element("button", "select", label);
    button.title = title;
    button.addEventListener("click", (event) => {
      event.stopPropagation(); // not also a jump to the group
      onSelect(ids);
    });
    return button;
  }

  function groupRow(group, map, ago, onPick, onSelect, onBase) {
    const health = group.health ?? null;
    // a div, because it holds a button of its own
    const row = element("div", `squad${group.visible ? "" : " remembered"}`);
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    row.dataset.squad = group.id;
    row.title = group.visible ? t("Go there") : t("Go to where it was last seen");
    const place = element("span", "place");
    place.append(element("span", "pos", `${map}:${group.x}:${group.y}`));
    if (group.side !== "mine") place.append(element("small", group.side, group.name));
    const figure = element("b", `pct ${level(health)}`, percent(health));
    if (group.healing) {
      row.classList.add("healing");
      figure.insertAdjacentHTML("afterbegin", PLUS);
    }
    row.append(element("b", "count", `×${group.count}`), place, bar(health), figure, notes(group, ago, onBase));
    if (group.side === "mine" && group.visible) {
      row.classList.add("mine");
      row.append(selectButton(t("Select"), t("Add or remove this group from the selection"), [group.id], onSelect));
    }
    row.addEventListener("click", () => onPick(group));
    row.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target === row) onPick(group); });
    return row;
  }

  function picture(src) {
    const node = element("span", "sprite");
    const image = element("img");
    image.alt = "";
    image.addEventListener("error", () => image.remove()); // leave the space empty
    if (src) {
      image.src = src;
      node.append(image);
    }
    return node;
  }

  function statLine(stats) {
    const node = element("div", "stats");
    for (const [label, value] of stats) {
      const cell = element("span");
      cell.append(element("b", "", value), element("small", "", t(label)));
      node.append(cell);
    }
    return node;
  }

  // saved selections, and saving or clearing the current one
  function squadBar(squads, { onUse, onDrop, onClear, onNaming, onSave }) {
    const bar = element("div", "squadbar");
    for (const squad of squads) {
      const chip = element("span", `saved${squad.editing ? " editing" : ""}`);
      chip.dataset.members = squad.ids.join(",");
      const use = element("button", "use");
      use.title = squad.editing ? t("Unselect this squad") : t("Select this squad");
      use.append(element("strong", "", squad.name), element("small", "", squad.ids.length));
      use.addEventListener("click", () => onUse(squad.number, squad.ids));
      const drop = element("button", "drop", "✕");
      drop.title = t("Disband {name}", { name: squad.name });
      drop.addEventListener("click", () => onDrop(squad.number));
      chip.append(use, drop);
      bar.append(chip);
    }
    const keep = element("button", "save");
    keep.hidden = true;
    keep.addEventListener("click", () => {
      onNaming(true);
      const input = element("input");
      input.placeholder = t("Squad name, then Enter");
      input.maxLength = 18;
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") onSave(input.value);
        else if (event.key === "Escape") onNaming(false);
      });
      keep.replaceWith(input);
      input.focus();
    });
    const clear = element("button", "clear", t("Clear selection"));
    clear.hidden = true;
    clear.addEventListener("click", onClear);
    bar.append(keep, clear);
    const active = squads.find((squad) => squad.editing);
    if (active) bar.append(element("small", "hint editnote", t("Editing {name}: Select adds, Unselect removes", { name: active.name })));
    if (!squads.length) bar.append(element("small", "hint", t("Select groups to save them as a squad")));
    return bar;
  }

  // "9 groups + 21": complete groups, then vehicles that do not make a complete one
  function makeup({ complete, loose }) {
    if (complete === null) return "";
    const groups = t("{n} full", { n: complete });
    return loose ? `${groups} + ${loose}` : groups;
  }

  // every troop type you own, and the maps holding it
  function owned({ types, unchecked }, { map, open, ago, onAway, onMap }) {
    const page = element("div", "overview roster");
    if (!types.length) page.append(element("p", "empty", t("Nothing recorded yet. Open a map for a few seconds and its troops are added.")));
    for (const type of types) {
      const key = `inv ${type.unit}`;
      const head = element("button", "fold");
      head.setAttribute("aria-expanded", open.has(key));
      const title = element("span", "what");
      const name = element("span", "unitname");
      name.append(element("strong", "", type.unit));
      const where = type.maps.slice(0, 4).map((place) => place.map).join(", ");
      title.append(name, element("small", "", t("Map {where}", { where: `${where}${type.maps.length > 4 ? "…" : ""}` })));
      const total = element("span", "total");
      total.append(element("b", "", type.total), element("small", "", makeup(type) || t("{n} map|{n} maps", { n: type.maps.length })));
      head.append(picture(type.sprite), title, total, element("i", "chevron", "›"));
      const body = element("div", "folded");
      for (const place of type.maps) {
        const here = place.map === map;
        const slot = `${key} ${place.map} ${place.from || ""}`;
        const row = element("button", `holding${here ? " here-map" : ""}`);
        row.setAttribute("aria-expanded", open.has(slot));
        const words = element("span");
        words.append(element("b", "", t("Map {map}", { map: place.map })),
          element("small", place.from ? "onway" : "", place.from ? t("sent from {from} · {time}", { from: place.from, time: ago(place.age) })
            : `${t("{n} group|{n} groups", { n: place.groups })} · ${here ? t("you are here") : t("seen {time}", { time: ago(place.age) })}`));
        const amount = element("span", "amount");
        amount.append(element("b", "", `×${place.count}`), element("small", "", makeup(place)));
        row.append(words, amount, element("b", `pct ${level(place.health)}`, percent(place.health)), element("i", "chevron", "›"));
        const inside = element("div", "members");
        place.list.forEach((group, index) => {
          const line = element("button", "member");
          line.title = t("Go to {place}", { place: `${place.map}:${group.x}:${group.y}` });
          const complete = type.full && group.count >= type.full;
          line.append(element("span", "", t("Group {n}", { n: index + 1 })),
            element("span", "pos", place.from ? t("on the way") : `${group.x}:${group.y}`),
            element("b", complete ? "whole" : "short", type.full ? `${group.count}/${type.full}` : `×${group.count}`),
            element("b", `pct ${level(group.health)}`, percent(group.health)), element("i", "go", "›"));
          line.addEventListener("click", () => onAway(place.from ? { map: place.map } : { map: place.map, x: group.x, y: group.y }));
          inside.append(line);
        });
        const holder = element("div", `place${open.has(slot) ? " open" : ""}`);
        holder.append(row, inside);
        row.addEventListener("click", () => {
          const now = holder.classList.toggle("open");
          row.setAttribute("aria-expanded", now);
          if (now) open.add(slot);
          else open.delete(slot);
        });
        body.append(holder);
      }
      const section = element("div", `type${open.has(key) ? " open" : ""}`);
      section.append(head, body);
      head.addEventListener("click", () => {
        const now = section.classList.toggle("open");
        head.setAttribute("aria-expanded", now);
        if (now) open.add(key);
        else open.delete(key);
      });
      page.append(section);
    }
    if (unchecked.length) {
      const rest = element("div", "unchecked");
      rest.append(element("small", "", t("{n} of your maps not counted yet. Open one to add it.", { n: unchecked.length })));
      for (const number of unchecked.slice(0, 40)) {
        const chip = element("button", "", number);
        chip.title = t("Go to map {map}", { map: number });
        chip.addEventListener("click", () => onMap(number));
        rest.append(chip);
      }
      page.append(rest);
    }
    return page;
  }

  // open: Set of troop types the player has unfolded
  function render(groups, { map, open, ago, onPick, onSelect, onBase, loading }) {
    const page = element("div", "overview roster");
    if (!groups.length) page.append(loading ? waiting(t("Reading map {map}", { map })) : element("p", "empty", t("No troops seen on this map.")));
    const types = new Map();
    for (const group of groups) {
      if (!types.has(group.unit)) types.set(group.unit, []);
      types.get(group.unit).push(group);
    }
    const vehiclesIn = (members) => members.reduce((sum, group) => sum + group.count, 0);
    for (const [unit, members] of [...types].sort((a, b) => vehiclesIn(b[1]) - vehiclesIn(a[1]))) {
      // weakest first: those are the ones that need attention
      members.sort((a, b) => (a.health ?? 101) - (b.health ?? 101) || a.id - b.id);
      const health = average(members);
      const moving = members.filter((group) => group.moving).length;
      const head = element("button", "fold");
      head.setAttribute("aria-expanded", open.has(unit));
      const firing = members.filter((group) => group.firingAt).length;
      const hit = members.filter((group) => group.shooters).length;
      const title = element("span", "what");
      const name = element("span", "unitname");
      name.append(element("strong", members[0].side, unit));
      const doing = element("span", "doing");
      doing.append(element("em", "picked"));
      if (moving) doing.append(element("em", "move", t("{n} moving", { n: moving })));
      const healing = members.filter((group) => group.healing).length;
      if (healing) doing.append(element("em", "heal", t("{n} repairing", { n: healing })));
      if (firing) doing.append(element("em", "fire", t("{n} firing", { n: firing })));
      if (hit) doing.append(element("em", "danger", t("{n} under fire", { n: hit })));
      const standing = members.filter((group) => group.parkedAt).length;
      if (standing) doing.append(element("em", "parkednote", t("{n} parked", { n: standing })));
      title.append(name, strip(members), doing);
      const total = element("span", "total");
      total.append(element("b", "", vehiclesIn(members)),
        element("small", "", t("{n} group|{n} groups", { n: members.length })));
      const typeHealth = element("b", `pct ${level(health)}`, percent(health));
      if (healing) typeHealth.insertAdjacentHTML("afterbegin", PLUS);
      head.append(picture(members[0].sprite), title, total, typeHealth);
      const body = element("div", "folded");
      if (members[0].stats?.length) body.append(statLine(members[0].stats));
      const own = members.filter((group) => group.side === "mine" && group.visible).map((group) => group.id);
      if (own.length > 1) body.append(selectButton(t("Select all {n} groups", { n: own.length }), t("Add or remove every {unit} group", { unit }), own, onSelect));
      body.append(...members.map((group) => groupRow(group, map, ago, onPick, onSelect, onBase)));
      const section = element("div", `type${open.has(unit) ? " open" : ""}`);
      section.append(head, body);
      head.addEventListener("click", () => {
        const now = section.classList.toggle("open");
        head.setAttribute("aria-expanded", now);
        if (now) {
          open.add(unit);
          section.classList.add("unfolding"); // animate only when the player opens it
        } else open.delete(unit);
      });
      page.append(section);
    }
    return page;
  }

  root.SCIntel.roster = { render, owned, squadBar, average, waiting, HEX };
})(globalThis);
