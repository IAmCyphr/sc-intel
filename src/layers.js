// Draws the Overlays section: switch drawings over the game map on and off.
(function (root) {
  const { t } = root.SCIntel.i18n;
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const CRANE = '<path d="M4 21h16M7 21V9l8-5M15 4v6M15 10v3"/><circle cx="15" cy="14.5" r="1.5"/>';

  function crane({ sites, map, shown, all, here }, { onAll, onToggle, onAway }) {
    const card = element("section", "layer");
    const head = element("div", "layerhead");
    const title = element("span", "words");
    title.append(element("strong", "", t("Repair cranes")),
      element("small", "", t("Circle where a crane repairs your troops: your cranes, and allies' from level 2.")));
    const chips = element("span", "chips");
    for (const [label, on, set] of [["Off", !all && !shown.length, false], ["All", all, true]]) {
      const chip = element("button", on ? "on" : "", t(label));
      chip.addEventListener("click", () => onAll(set));
      chips.append(chip);
    }
    head.append(title, chips);
    card.append(head);
    if (!sites.length) {
      card.append(element("p", "empty", t("No usable crane seen on map {map}.", { map })));
      return card;
    }
    for (const site of sites) {
      const row = element("div", `site ${site.side}`);
      const toggle = element("button", `eye${shown.includes(site.key) ? " on" : ""}`);
      toggle.title = all ? t("Showing all") : t("Show or hide this crane's circle");
      toggle.disabled = all;
      toggle.setAttribute("aria-pressed", shown.includes(site.key));
      toggle.innerHTML = `<svg viewBox="0 0 24 24">${CRANE}</svg>`;
      toggle.addEventListener("click", () => onToggle(site.key));
      const words = element("button", "words");
      words.title = t("Go to this base");
      const who = site.side === "mine" ? t("Yours") : site.name || t("Ally");
      words.append(element("strong", "", t("{who} · level {level}", { who, level: site.level })), element("small", "", `${map}:${site.x}:${site.y}`));
      words.addEventListener("click", () => onAway({ map, x: site.x, y: site.y }));
      const far = here ? t("{n} tiles", { n: Math.round(Math.hypot(site.x - here.x, site.y - here.y)) }) : "";
      row.append(toggle, words, element("span", "far", far));
      card.append(row);
    }
    return card;
  }

  function render(data, actions) {
    const page = element("div", "overview layers");
    page.append(crane(data, actions));
    return page;
  }

  root.SCIntel.layers = { render };
})(globalThis);
