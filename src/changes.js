// Draws the Changes section: what happened to this map's bases, newest first.
(function (root) {
  const { t, ago: since } = root.SCIntel.i18n;
  const WHAT = {
    gone: ["Gone", "Base removed"],
    spawned: ["Spawned", "New yellow base"],
    new: ["New", "New base"],
    yellow: ["Yellow", "Turned yellow"],
    taken: ["Taken", "Yellow base taken"],
  };
  const NEWEST_MAPS = 5; // taken on one of the latest maps: more likely a real enemy than an alt

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const ago = (ms) => since(Math.floor(ms / 1000));

  function line(event, map, newest, now, onPick) {
    const [tag, title] = WHAT[event.what];
    const row = element("button", `change ${event.what}`);
    row.title = t("Go there");
    const words = element("span", "words");
    const detail = [event.kind ? t(`${event.kind} base`) : t("type unknown")];
    if (event.what === "new" && !event.name) detail.push(t("owner hidden"));
    if (event.what === "gone" && event.name) detail.push(t("was {name}'s", { name: event.name }));
    if (event.what === "taken") {
      if (event.name) detail.push(t("by {name}", { name: event.name }));
      if (newest) detail.push(newest - map <= NEWEST_MAPS ? t("likely a real enemy") : t("likely an alt"));
    }
    words.append(element("strong", "", t(title)), element("small", "", detail.join(" · ")),
      element("span", "pos", `${map}:${event.x}:${event.y}`));
    const when = element("span", "when");
    when.append(element("b", "", ago(now - event.at)));
    // seen on returning to the map: it happened some time since the last look
    if (event.at - event.after > 5 * 60000) when.append(element("small", "", t("after {time}", { time: ago(now - event.after) })));
    row.append(element("span", "mark", t(tag)), words, when);
    row.addEventListener("click", () => onPick(event));
    return row;
  }

  function render(record, { map, newest, onPick }, now = Date.now()) {
    const page = element("div", "overview changes");
    if (!record) {
      page.append(root.SCIntel.roster.waiting(t("Reading map {map}", { map })));
      return page;
    }
    const head = element("div", "tracking");
    const yellow = Object.values(record.bases).filter((base) => base.side === "yellow").length;
    head.append(
      element("small", "", t("Tracking {count} bases, first seen {time}", { count: Object.keys(record.bases).length, time: ago(now - record.since) })),
      element("small", "", t("{count} yellow now", { count: yellow })),
    );
    page.append(head);
    if (!record.events.length) page.append(element("p", "empty", t("No changes seen yet. Resets, new bases and taken yellows will be listed here.")));
    page.append(...record.events.map((event) => line(event, map, newest, now, onPick)));
    return page;
  }

  root.SCIntel.changes = { render };
})(globalThis);
