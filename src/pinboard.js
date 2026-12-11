// The maps the player pinned to the top of the Maps list, kept in localStorage per player.
// No DOM, no game globals.
(function (root) {
  function create(storage) {
    let key = null;
    let pinned = [];
    let version = 0;

    function open(me) {
      const wanted = `scintel.pinnedmaps.${me}`;
      if (wanted === key) return;
      key = wanted;
      try {
        const saved = JSON.parse(storage.getItem(key));
        pinned = Array.isArray(saved) ? saved.filter(Number.isInteger) : [];
      } catch (error) {
        pinned = [];
      }
      version += 1;
    }

    function toggle(map) {
      pinned = pinned.includes(map) ? pinned.filter((entry) => entry !== map) : [...pinned, map];
      version += 1;
      try {
        storage.setItem(key, JSON.stringify(pinned));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    }

    return { open, toggle, all: () => pinned.slice(), has: (map) => pinned.includes(map), version: () => version };
  }

  const api = { create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { pinboard: api });
})(globalThis);
