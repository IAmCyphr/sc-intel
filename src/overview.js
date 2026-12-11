// Draws the Map section. Game text is only ever set with textContent.
(function (root) {
  const { t } = root.SCIntel.i18n;
  // first bar: who holds the map. Second: how much of the enemy has been seen.
  const SIDES = [["mine", "Yours"], ["ally", "Allies"], ["enemy", "Enemy"], ["yellow", "Yellow"], ["grey", "Grey"]];
  const SCOUTING = [["enemy", "Scouted"], ["unseen", "Unscouted"]];
  const MATERIALS = ["Concrete", "Steel", "Alu", "Fuel"];

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function compact(value) {
    if (!Number.isFinite(value)) return "—";
    if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 1e7 ? 0 : 1)}M`;
    return value >= 1000 ? `${Math.round(value / 1000)}k` : String(value);
  }

  const wait = (minutes) => root.SCIntel.i18n.span(minutes);

  function block(title, ...children) {
    const node = element("div", "block");
    node.append(element("h2", "", title), ...children);
    return node;
  }

  // a bar split by share, with its counts under it
  function split(parts, counts) {
    const bar = element("span", "share");
    const legend = element("span", "legend");
    for (const [side, label] of parts) {
      const part = element("i", side);
      part.style.flexGrow = counts[side];
      if (counts[side]) bar.append(part);
      const key = element("span", side);
      key.append(element("i"), element("small", "", t(label)), element("b", "", counts[side]));
      legend.append(key);
    }
    return [bar, legend];
  }

  function holdings({ total, sides }) {
    const enemy = sides.enemy + sides.unseen;
    return [
      block(t("{n} base|{n} bases", { n: total }), ...split(SIDES, { ...sides, enemy })),
      block(t("{n} enemy base|{n} enemy bases", { n: enemy }), ...split(SCOUTING, sides)),
    ];
  }

  function orders({ idle, sides }, openMine) {
    const tiles = element("span", "tiles");
    for (const [count, label] of [[idle.troops, "making nothing"], [idle.building, "without resource boost"]]) {
      const tile = element("button", count ? "waiting" : "");
      tile.append(element("b", "", count), element("small", "", t(label)));
      tile.addEventListener("click", openMine);
      tiles.append(tile);
    }
    return block(sides.mine ? t("Your bases waiting for orders") : t("You have no bases here"), tiles);
  }

  function stock(amounts, rates) {
    const cells = element("span", "cells");
    amounts.forEach((amount, i) => {
      const cell = element("span");
      const rate = rates[i];
      const note = rate === null || rate === undefined ? t("measuring") : rate ? `+${compact(Math.round(rate * 60))}/m` : t("idle");
      cell.append(element("small", "", t(MATERIALS[i])), element("b", "", compact(amount)), element("small", "rate", note));
      cells.append(cell);
    });
    return block(t("Stock"), cells);
  }

  function enemies(list, onPick) {
    const node = element("span", "list");
    for (const player of list.slice(0, 5)) {
      const line = element("button");
      line.title = t("Go to their nearest base");
      const who = element("span", "name");
      who.append(element("strong", "", player.name), element("em", "", player.alliance));
      line.append(who, element("small", "", t("{n} base|{n} bases", { n: player.count })));
      line.addEventListener("click", () => onPick(player.nearest));
      node.append(line);
    }
    if (!list.length) node.append(element("small", "", t("None scouted yet.")));
    return block(t("Enemies here"), node);
  }

  function coming(list) {
    const node = element("span", "list");
    for (const troop of list) {
      const line = element("span", "line");
      line.append(element("strong", "", troop.name), element("small", "", t("in ~{time}", { time: wait(troop.minutes) })));
      node.append(line);
    }
    return block(t("Next unlocks"), node);
  }

  // only while something moves; the list arrives ordered enemy, yours, team
  function moving(players, onPick) {
    const node = element("span", "list");
    for (const player of players) {
      const line = element("button", `move ${player.side}`);
      line.title = t("Go there");
      const who = element("span", "name");
      who.append(element("strong", "", player.side === "mine" ? t("Your troops") : player.name));
      if (player.side !== "mine") who.append(element("em", "", player.side === "ally" ? t("Team") : t("Enemy")));
      const what = player.units.length === 1 ? player.units[0] : t("mixed troops");
      const detail = `${player.groups > 1 ? `${t("{n} groups", { n: player.groups })} · ` : ""}${player.vehicles}× ${what}`;
      const where = element("span", "at");
      where.append(element("b", "", `${player.lead.x}:${player.lead.y}`));
      if (player.side !== "mine" && player.lead.near) where.append(element("small", "", t("{n} from you", { n: player.lead.near.distance })));
      const text = element("span", "what");
      text.append(who, element("small", "", detail));
      line.append(text, where);
      line.addEventListener("click", () => onPick(player.lead));
      node.append(line);
    }
    return block(t("Troop movement"), node);
  }

  // one line per topic: its name, then a coloured count per side, pale while nothing happens
  function line(title, counts) {
    const node = element("span", "tally");
    node.append(element("h2", "", title));
    for (const [tone, count, label, open] of counts) {
      const pill = element("button", `${tone}${count ? " some" : ""}`);
      pill.title = `${count} ${t(label)}`;
      pill.append(element("b", "", count), element("small", "", t(label)));
      pill.addEventListener("click", open);
      node.append(pill);
    }
    return node;
  }

  function render({ map, year, facts, amounts, rates, next, movers, battles }, { openMine, onPick, openTroops, openFights }) {
    const page = element("div", "overview");
    const head = element("div", "head");
    const title = element("span");
    title.append(element("strong", "", t("Map {map}", { map })));
    const era = element("span", "year");
    if (year) era.append(element("strong", "", Math.floor(year)), element("small", "", t("game year")));
    head.append(title, era);
    page.append(head);
    const losing = battles.filter((battle) => battle.tone === "losing").length;
    const activity = element("div", "block activity");
    activity.append(
      line(t("Movement"), [["enemy", movers.enemy, "enemy"], ["mine", movers.mine, "yours"], ["ally", movers.ally, "team"]]
        .map(([side, count, label]) => [side, count, label, () => openTroops(side)])),
      line(t("Attacks"), [["enemy", losing, "hit", openFights], ["mine", battles.length - losing, "attacking", openFights]]),
    );
    page.append(...holdings(facts), activity);
    page.append(orders(facts, openMine), stock(amounts, rates), enemies(facts.enemies, onPick));
    if (next.length) page.append(coming(next));
    return page;
  }

  root.SCIntel.overview = { render };
})(globalThis);
