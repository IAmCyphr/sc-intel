// Repair cranes: where they stand, how far they reach, and which ones the player wants drawn.
// No DOM, no game globals.
(function (root) {
  // the game draws one crane on each side of the entrance, offsets in pixels at zoom 1 (docs/findings.md)
  const SIDEWAYS = [-250, 550, 325, -550, -430, 430, 280, -550];
  const DOWNWARDS = [-275, 50, -250, 50, -10, -10, -275, 100];
  const TILE = { x: 90, y: 50 };
  const REACH = 6; // tiles around each crane; measured as 5.7 to 6.5
  const WHO = { mine: 1, ally: 2 }; // lowest level that repairs your troops

  // the cranes you could use on this map: your own, and allies' from the level that repairs you
  function sites(bases, map) {
    return bases
      .filter((base) => WHO[base.side] && Number(base.levels?.extras?.crane) >= WHO[base.side])
      .map((base) => ({
        key: `${map}:${base.x}:${base.y}`,
        x: base.x, y: base.y, side: base.side, name: base.name || "", alliance: base.alliance || "",
        level: Number(base.levels.extras.crane), facing: (base.facing || 0) % 4,
      }))
      .sort((a, b) => a.y - b.y || a.x - b.x);
  }

  // the two crane positions of a base, in tiles
  function centres(site) {
    return [0, 1].map((side) => {
      const slot = 2 * site.facing + side;
      return { x: site.x + SIDEWAYS[slot] / TILE.x, y: site.y + DOWNWARDS[slot] / TILE.y };
    });
  }

  function create(storage) {
    let key = null;
    let state = { all: false, picked: [] };

    function open(me) {
      const wanted = `scintel.overlays.${me}`;
      if (wanted === key) return;
      key = wanted;
      try {
        state = { all: false, picked: [], ...JSON.parse(storage.getItem(key)) };
      } catch (error) {
        state = { all: false, picked: [] };
      }
    }

    function save() {
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    }

    const cranes = {
      all: () => state.all,
      picked: (site) => state.all || state.picked.includes(site),
      setAll(on) {
        state.all = Boolean(on);
        if (!on) state.picked = [];
        save();
      },
      toggle(site) {
        if (state.all) {
          // from "all", one switched off: keep the rest
          return;
        }
        state.picked = state.picked.includes(site) ? state.picked.filter((entry) => entry !== site) : [...state.picked, site];
        save();
      },
      shown: (list) => list.filter((site) => state.all || state.picked.includes(site.key)),
      stamp: () => JSON.stringify(state),
    };
    return { open, cranes };
  }

  const api = { create, sites, centres, REACH, TILE };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { cranes: api });
})(globalThis);
