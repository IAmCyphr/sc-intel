// Draws the Maps part of the Map section: the maps you are part of, pinned ones kept on top.
(function (root) {
  const { t, ago } = root.SCIntel.i18n;
  const FILTERS = [["all", "All"], ["mine", "Yours"], ["ally", "Allies"]];
  let relation = "all";

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const PIN = '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7"/></svg>';

  function row(entry, pinned, { onGo, onPin }) {
    const item = element("div", `atlasrow${entry.current ? " current" : ""}`);
    const pin = element("button", `pin${pinned ? " on" : ""}`);
    pin.innerHTML = PIN;
    pin.title = pinned ? t("Unpin") : t("Pin this map");
    pin.setAttribute("aria-pressed", pinned);
    pin.addEventListener("click", () => onPin(entry.map));
    const go = element("button", "go");
    go.title = entry.current ? t("You are on this map") : t("Go to map {map}", { map: entry.map });
    const words = element("span", "words");
    const detail = entry.current ? t("you are here")
      : entry.age === null ? t("not visited yet")
        : `${t("{n} group|{n} groups", { n: entry.groups })} · ${t("seen {time}", { time: ago(entry.age) })}`;
    words.append(element("strong", "", t("Map {map}", { map: entry.map })), element("small", "", detail));
    const tag = element("span", `tag ${entry.relation}`, t(entry.relation === "mine" ? "Yours" : "Ally"));
    go.append(words, tag, element("b", "amount", entry.vehicles ? `×${entry.vehicles}` : ""), element("i", "go", "›"));
    go.addEventListener("click", () => onGo(entry.map));
    item.append(pin, go);
    return item;
  }

  // maps: [{ map, relation, vehicles, groups, age, current }], pins: [map numbers]
  function render({ maps, pins }, actions, redraw) {
    const page = element("div", "overview atlas");
    const byNumber = new Map(maps.map((entry) => [entry.map, entry]));
    const top = pins.map((map) => byNumber.get(map)).filter(Boolean);
    const held = element("section", "pinned");
    held.append(element("h2", "listhead", t("Pinned")));
    if (top.length) held.append(...top.map((entry) => row(entry, true, actions)));
    else held.append(element("p", "empty", t("Pin maps to keep them on top while you scroll.")));
    const chips = element("span", "chips");
    for (const [key, label] of FILTERS) {
      const chip = element("button", key === relation ? "on" : "", t(label));
      chip.addEventListener("click", () => { relation = key; redraw(); });
      chips.append(chip);
    }
    const bar = element("div", "bar");
    bar.append(chips);
    held.append(bar);
    page.append(held);
    const rest = maps.filter((entry) => !pins.includes(entry.map) && (relation === "all" || entry.relation === relation));
    if (!rest.length) page.append(element("p", "empty", t("No maps found.")));
    page.append(...rest.map((entry) => row(entry, false, actions)));
    return page;
  }

  root.SCIntel.atlas = { render };
})(globalThis);
