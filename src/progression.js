// Draws Troops > Progression: how far this map's year has come, then every troop in the order it
// unlocks, opened at the next one. Scroll up for those already unlocked.
(function (root) {
  const { t, locale } = root.SCIntel.i18n;
  const START = 1910;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const wait = (minutes) => root.SCIntel.i18n.span(minutes);

  const day = (at) => new Date(at).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
  const moment = (at) => new Date(at).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  function picture(src) {
    const node = element("span", "sprite");
    const image = element("img");
    image.alt = "";
    image.loading = "lazy"; // there are many: fetch them as they scroll into view
    image.addEventListener("error", () => image.remove());
    image.src = src;
    node.append(image);
    return node;
  }

  // ruler from the first year to the last, filled up to now, a mark where each coming troop unlocks
  function ruler(line) {
    const place = (year) => `${Math.max(0, Math.min(100, (100 * (year - START)) / (line.last - START)))}%`;
    const track = element("div", "track");
    const fill = element("i", "fill");
    fill.style.width = place(line.year);
    track.append(fill);
    for (const troop of line.troops) {
      if (troop.unlocked) continue;
      const mark = element("i", "mark");
      mark.style.left = place(troop.year);
      track.append(mark);
    }
    const head = element("i", "now");
    head.style.left = place(line.year);
    track.append(head);
    const scale = element("div", "scale");
    for (let year = START; year <= line.last; year += 10) {
      const label = element("small", "", year);
      label.style.left = place(year);
      scale.append(label);
    }
    const node = element("div");
    node.append(track, scale);
    return node;
  }

  function summary(line, now) {
    const node = element("div", "progress");
    const years = element("div", "years");
    const game = element("span");
    game.append(element("small", "", t("Game year")), element("b", "", line.year.toFixed(3)));
    const today = element("span", "today");
    today.append(element("small", "", t("Today")), element("b", "", day(now)));
    years.append(game, today);
    const done = line.troops.filter((troop) => troop.unlocked).length;
    const facts = element("div", "facts-line");
    facts.append(
      element("small", "", t("{done} of {total} unlocked", { done, total: line.troops.length })),
      element("small", "", line.minutesLeft ? t("{year} in about {time} · {date}", { year: line.last, time: wait(line.minutesLeft), date: day(now + line.minutesLeft * 60000) }) : t("{year} reached", { year: line.last })),
    );
    node.append(years, ruler(line), facts);
    return node;
  }

  function entry(troop, now, isNext) {
    const node = element("li", `${troop.unlocked ? "done" : "coming"}${isNext ? " next" : ""}`);
    const what = element("span", "what");
    what.append(element("strong", "", troop.name), element("small", "", troop.year.toFixed(1)));
    const when = element("span", "when");
    if (troop.unlocked) when.append(element("b", "", "✓"));
    else {
      const at = now + troop.minutes * 60000;
      when.append(element("b", "", wait(troop.minutes)), element("small", "", moment(at)));
    }
    node.append(picture(troop.sprite), what, when);
    return node;
  }

  function render(line, now = Date.now()) {
    const page = element("div", "progression");
    if (!line.year) {
      page.append(element("p", "empty", t("This map's year is not available yet.")));
      return page;
    }
    const list = element("ol", "timeline");
    const next = line.troops.findIndex((troop) => !troop.unlocked);
    list.append(...line.troops.map((troop, index) => entry(troop, now, index === next)));
    page.append(summary(line, now), list);
    return page;
  }

  // put the next unlock near the top, leaving the last unlocked one in view above it
  function openAtNext(page) {
    const list = page.querySelector(".timeline");
    if (!list) return;
    const next = list.querySelector("li.next") || list.lastElementChild;
    if (next) list.scrollTop = Math.max(0, next.offsetTop - list.offsetTop - next.offsetHeight * 0.6);
  }

  root.SCIntel.progression = { render, openAtNext };
})(globalThis);
