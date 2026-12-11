const test = require("node:test");
const assert = require("node:assert");
const i18n = require("../src/i18n.js");
const strings = require("../src/strings.js");

test("English is the default and unknown text passes through", () => {
  assert.strictEqual(i18n.locale(), "en");
  assert.strictEqual(i18n.t("{n} group|{n} groups", { n: 1 }), "1 group");
  assert.strictEqual(i18n.t("{n} group|{n} groups", { n: 4 }), "4 groups");
  assert.strictEqual(i18n.t("A troop name"), "A troop name");
});

test("each language translates, picks plural forms and times", () => {
  i18n.setLocale("es");
  assert.strictEqual(i18n.t("{n} group|{n} groups", { n: 2 }), "2 grupos");
  assert.strictEqual(i18n.ago(7200), "hace 2h");
  i18n.setLocale("de");
  assert.strictEqual(i18n.t("Go there"), "Dorthin");
  assert.strictEqual(i18n.span(135), "2 Std. 15 Min.");
  i18n.setLocale("it");
  assert.strictEqual(i18n.t("Select"), "Seleziona");
  assert.strictEqual(i18n.countdown(3725), "1h 2min 5s");
  i18n.setLocale("xx"); // not a language: ignored
  assert.strictEqual(i18n.locale(), "it");
  i18n.setLocale("en");
  assert.strictEqual(i18n.t("Select"), "Select");
});

test("every translation keeps the placeholders and plural forms of its English text", () => {
  const holes = (text) => (text.match(/\{\w+\}/g) || []).sort().join();
  for (const [code, table] of Object.entries(strings)) {
    for (const [english, text] of Object.entries(table)) {
      assert.strictEqual(holes(text), holes(english), `${code}: ${english}`);
      assert.strictEqual(text.split("|").length, english.split("|").length, `${code} plural: ${english}`);
    }
  }
});
