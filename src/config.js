// Draws the Config section: settings of the extension itself.
(function (root) {
  const { t, LOCALES } = root.SCIntel.i18n;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function localeCard(locale, onLocale) {
    const card = element("section", "layer");
    const head = element("div", "layerhead stacked");
    const title = element("span", "words");
    title.append(element("strong", "", t("Locale")),
      element("small", "", t("The language of this panel. Troop, player and alliance names stay as the game shows them.")));
    head.append(title);
    card.append(head);
    const choices = element("div", "locales");
    for (const [code, name] of LOCALES) {
      const choice = element("button", code === locale ? "on" : "");
      choice.setAttribute("aria-pressed", code === locale);
      choice.append(element("strong", "", name), element("small", "", code.toUpperCase()));
      choice.addEventListener("click", () => onLocale(code));
      choices.append(choice);
    }
    card.append(choices);
    return card;
  }

  function render({ locale }, { onLocale }) {
    const page = element("div", "overview config");
    page.append(localeCard(locale, onLocale));
    return page;
  }

  root.SCIntel.config = { render };
})(globalThis);
