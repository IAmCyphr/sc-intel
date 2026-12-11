// Our own wording in four languages. The English text is the key; the game's own names (troops,
// players, alliances) never pass through here. No DOM.
(function (root) {
  const LOCALES = [["en", "English"], ["es", "Español"], ["de", "Deutsch"], ["it", "Italiano"]];
  const SAVED = "scintel.locale";
  const strings = typeof require !== "undefined" ? require("./strings.js") : root.SCIntel.strings;
  let current = "en";

  try {
    const saved = root.localStorage?.getItem(SAVED);
    if (LOCALES.some(([code]) => code === saved)) current = saved;
  } catch (error) {
    // storage blocked: English
  }

  const fill = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (hole, name) => (name in vars ? String(vars[name]) : hole)) : text);

  // t("{n} group|{n} groups", { n }) picks the form by n; plain text is just filled in
  function t(text, vars) {
    if (typeof text !== "string") return "";
    let line = strings[current]?.[text] ?? text;
    if (line.includes("|")) {
      const forms = line.split("|");
      line = forms[vars && Number(vars.n) === 1 ? 0 : 1] ?? forms[0];
    }
    return fill(line, vars);
  }

  // "5m ago", from seconds
  function ago(seconds) {
    if (seconds < 60) return t("just now");
    if (seconds < 3600) return t("{n}m ago", { n: Math.floor(seconds / 60) });
    return seconds < 86400 ? t("{n}h ago", { n: Math.floor(seconds / 3600) }) : t("{n}d ago", { n: Math.floor(seconds / 86400) });
  }

  // "2h 5m", from minutes
  function span(minutes) {
    if (minutes < 60) return t("{n}m", { n: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${t("{n}h", { n: hours })} ${t("{n}m", { n: minutes % 60 })}`;
    return `${t("{n}d", { n: Math.floor(hours / 24) })} ${t("{n}h", { n: hours % 24 })}`;
  }

  // "1h 4m 9s", from seconds
  function countdown(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return [hours && t("{n}h", { n: hours }), (hours || minutes) && t("{n}m", { n: minutes }), t("{n}s", { n: seconds % 60 })].filter(Boolean).join(" ");
  }

  function setLocale(code) {
    if (!LOCALES.some(([known]) => known === code)) return;
    current = code;
    try {
      root.localStorage?.setItem(SAVED, code);
    } catch (error) {
      // storage full or blocked: kept only until the page closes
    }
  }

  const api = { t, ago, span, countdown, setLocale, locale: () => current, LOCALES };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { i18n: api });
})(globalThis);
