// Draws the Attacks section: each attack as a score of the two sides, then who is in it.
(function (root) {
  const { t, ago } = root.SCIntel.i18n;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function healthBar(health) {
    const node = element("span", `hp ${health === null ? "" : health < 35 ? "low" : health < 70 ? "mid" : "high"}`);
    const track = element("i");
    const fill = element("i");
    fill.style.width = `${health ?? 0}%`;
    track.append(fill);
    node.append(track, element("small", "", health === null ? "—" : `${health}%`));
    return node;
  }

  const owner = (thing) => (thing.side === "mine" ? t("You") : thing.name);

  // the headline: whose base is being hit, if one of ours is in it
  function headline(battle) {
    const base = battle.us.members.find((thing) => thing.base);
    if (base && battle.tone === "losing") return base.side === "mine" ? t("Your base is under attack") : t("{name}'s base is under attack", { name: base.name });
    return t(battle.state);
  }

  // one side of the score: what it has in the fight, and its average health
  function score(title, side, summary) {
    const node = element("span", `score ${side}`);
    const flak = summary.members.find((thing) => thing.base);
    const main = summary.groups ? summary.vehicles : flak ? `${flak.count}×${flak.flakLevel ?? "?"}` : 0;
    const unit = summary.groups ? t("vehicles") : t("base flak");
    const rest = [summary.groups ? t("{n} group|{n} groups", { n: summary.groups }) : "",
      summary.groups && flak ? t("{flaks} flak", { flaks: `${flak.count}×${flak.flakLevel ?? "?"}` }) : ""].filter(Boolean).join(" · ");
    node.append(element("small", "", title), element("b", "", main), element("small", "", rest ? `${unit} · ${rest}` : unit));
    if (summary.groups) node.append(healthBar(summary.health));
    else if (flak) node.append(healthBar(flak.health));
    return node;
  }

  // groups of the same owner and type read as one line; the weakest is where a click goes
  function lines(members) {
    const kinds = new Map();
    for (const thing of members) {
      const key = thing.base ? `base ${thing.id}` : `${thing.name} ${thing.what}`;
      if (!kinds.has(key)) kinds.set(key, []);
      kinds.get(key).push(thing);
    }
    return [...kinds.values()].map((same) => {
      const vehicles = same.reduce((sum, thing) => sum + thing.count, 0);
      const known = same.filter((thing) => thing.health !== null);
      const weight = known.reduce((sum, thing) => sum + thing.count, 0);
      const health = weight ? Math.round(known.reduce((sum, t) => sum + t.health * t.count, 0) / weight) : null;
      const weakest = [...same].sort((a, b) => (a.health ?? 101) - (b.health ?? 101))[0];
      return { ...weakest, vehicles, groups: same.length, average: health };
    }).sort((a, b) => b.base - a.base || b.vehicles - a.vehicles);
  }

  function line(thing, onPick) {
    const node = element("button", `unit ${thing.side}`);
    node.title = t("Go to {place}", { place: `${thing.x}:${thing.y}` });
    const picture = element("span", "sprite");
    if (thing.sprite) {
      const image = element("img");
      image.alt = "";
      image.addEventListener("error", () => image.remove());
      image.src = thing.sprite;
      picture.append(image);
    } else if (thing.base) picture.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5"/></svg>';
    const words = element("span", "words");
    words.append(
      element("strong", "", thing.base ? t("Base flaks") : thing.what),
      element("small", "", thing.base ? `${owner(thing)} · ${thing.x}:${thing.y}`
        : `${owner(thing)}${thing.groups > 1 ? ` · ${t("{n} groups", { n: thing.groups })}` : ""} · ${thing.x}:${thing.y}`),
    );
    const figure = element("span", "figure");
    figure.append(element("b", "", thing.base ? `${thing.count}×${thing.flakLevel ?? "?"}` : `×${thing.vehicles}`));
    figure.append(healthBar(thing.average));
    if (thing.base) node.title += `. ${t("The % is the flak being hit now")}`;
    node.append(picture, words, figure);
    node.addEventListener("click", () => onPick(thing));
    return node;
  }

  function roll(title, side, summary, onPick) {
    const node = element("div", `roll ${side}`);
    node.append(element("small", "roll-title", title), ...lines(summary.members).map((thing) => line(thing, onPick)));
    return node;
  }

  // attacks seen on a map you have since left: one line each, to go back to
  function earlier(attack, onAway) {
    const line = element("button", `earlier ${attack.tone}`);
    line.title = t("Go back there");
    const text = element("span");
    text.append(
      element("strong", "", t("Map {map} · {state}", { map: attack.map, state: t(attack.state) })),
      element("small", "", t("us {us} · enemy {them} · seen {time}", { us: attack.us, them: attack.them, time: ago(attack.age) })),
    );
    line.append(text, element("span", "pos", `${attack.x}:${attack.y}`));
    line.addEventListener("click", () => onAway(attack));
    return line;
  }

  function render(battles, remembered, { map, onPick, onAway, loading }) {
    const page = element("div", "overview battles");
    if (!battles.length && loading) page.append(root.SCIntel.roster.waiting(t("Reading map {map}", { map })));
    else if (!battles.length && !remembered.length) page.append(element("p", "empty", t("No attacks seen.")));
    for (const battle of battles) {
      const node = element("div", `battle ${battle.tone}`);
      const head = element("button", "title");
      head.title = t("Go to the battle");
      const words = element("span");
      words.append(element("strong", "", headline(battle)));
      if (headline(battle) !== t(battle.state)) words.append(element("small", "", t(battle.state)));
      // when a base is the story, point at the base
      const spot = battle.us.members.find((thing) => thing.base) || battle;
      head.append(words, element("span", "pos", `${spot.x}:${spot.y} ›`));
      head.addEventListener("click", () => onPick(spot));
      const sides = element("div", "versus");
      sides.append(score(t("Us"), "us", battle.us), element("em", "", t("vs")), score(t("Enemy"), "them", battle.them));
      node.append(head, sides, roll(t("Enemy"), "them", battle.them, onPick), roll(t("Our side"), "us", battle.us, onPick));
      page.append(node);
    }
    page.append(...remembered.map((attack) => earlier(attack, onAway)));
    return page;
  }

  root.SCIntel.fights = { render };
})(globalThis);
