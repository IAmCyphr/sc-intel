// Battles, from who is firing at whom. A battle is everything connected by shots, split into
// our side (you and team) and the enemy. Only what the game is showing is ever passed in.
(function (root) {
  const HOLD_MS = 10000; // an attack with no shot for this long is over
  const SETTLE_MS = 3000; // after a map switch the arrays still hold the old map
  const FORGET_MS = 10 * 60 * 1000; // on a map you left there is no way to know it ended
  const SAVE_MS = 5000;

  const ours = (side) => side === "mine" || side === "ally";

  function sideSummary(members) {
    const groups = members.filter((member) => !member.base);
    const vehicles = groups.reduce((sum, group) => sum + group.count, 0);
    const known = groups.filter((group) => group.health !== null);
    const weight = known.reduce((sum, group) => sum + group.count, 0);
    return {
      members: [...members].sort((a, b) => a.base - b.base || b.count - a.count || a.id - b.id),
      groups: groups.length,
      vehicles,
      bases: members.length - groups.length,
      health: weight ? Math.round(known.reduce((sum, g) => sum + g.health * g.count, 0) / weight) : null,
    };
  }

  // shots: [attacker, victim] pairs between our side and the enemy
  function battles(shots) {
    const root_ = new Map();
    const find = (id) => {
      while (root_.get(id) !== id) id = root_.get(id);
      return id;
    };
    const things = new Map();
    for (const [attacker, victim] of shots) {
      for (const thing of [attacker, victim]) {
        things.set(thing.id, thing);
        if (!root_.has(thing.id)) root_.set(thing.id, thing.id);
      }
      root_.set(find(attacker.id), find(victim.id));
    }
    const clusters = new Map();
    for (const thing of things.values()) {
      const key = find(thing.id);
      if (!clusters.has(key)) clusters.set(key, []);
      clusters.get(key).push(thing);
    }
    return [...clusters.values()].map((members) => {
      const ids = new Set(members.map((member) => member.id));
      const inside = shots.filter(([attacker]) => ids.has(attacker.id));
      const hit = inside.some(([attacker]) => !ours(attacker.side));
      const hitting = inside.some(([attacker]) => ours(attacker.side));
      const mine = members.filter((member) => ours(member.side));
      const place = mine[0];
      return {
        id: Math.min(...ids),
        // red whenever the enemy is shooting, since we are losing troops then
        tone: hit ? "losing" : "attacking",
        state: hit && hitting ? "Both sides firing" : hit ? "Enemy firing on us" : "We are attacking",
        involvesMe: members.some((member) => member.side === "mine"),
        x: place.x,
        y: place.y,
        us: sideSummary(mine),
        them: sideSummary(members.filter((member) => !ours(member.side))),
      };
    }).sort((a, b) => (b.tone === "losing") - (a.tone === "losing") || b.involvesMe - a.involvesMe || a.id - b.id);
  }

  // enough of an attack to list it and go back to it later
  const note = ({ tone, state, x, y, us, them }) => ({
    tone, state, x, y, us: us.vehicles, them: them.vehicles,
  });

  // objects: visible bases and groups, each with side, health and the id it is firing at.
  // Returns the attacks happening now, and those remembered from maps you have since left.
  function create(storage, key = "scintel.attacks") {
    let map = null;
    let since = 0;
    let saved = 0;
    let count = -1; // attacks last saved for this map
    let seen = {}; // map -> { at, list }
    const recent = new Map(); // "attacker>victim" -> shot, with a time to forget it
    try {
      seen = JSON.parse(storage.getItem(key)) || {};
    } catch (error) {
      seen = {};
    }

    return function watch(current, objects, now = Date.now()) {
      if (current !== map) {
        map = current;
        since = now;
        count = -1;
        recent.clear();
      }
      const byId = new Map(objects.map((object) => [object.id, object]));
      for (const attacker of now - since < SETTLE_MS ? [] : objects) {
        const victim = attacker.target > 0 ? byId.get(attacker.target) : null;
        if (!victim || ours(attacker.side) === ours(victim.side)) continue;
        recent.set(`${attacker.id}>${victim.id}`, { attacker, victim, until: now + HOLD_MS });
      }
      const shots = [];
      for (const [id, shot] of recent) {
        if (shot.until < now) recent.delete(id);
        // show the latest figures; a destroyed group keeps its last ones until the shot expires
        else shots.push([byId.get(shot.attacker.id) || shot.attacker, byId.get(shot.victim.id) || shot.victim]);
      }
      const live = battles(shots);

      // this map's record is replaced once it has been watched long enough to trust a quiet
      if (live.length) seen[map] = { at: now, list: live.map(note) };
      else if (now - since >= SETTLE_MS + HOLD_MS) delete seen[map];

      const remembered = [];
      for (const [number, entry] of Object.entries(seen)) {
        if (now - entry.at > FORGET_MS) delete seen[number];
        else if (Number(number) !== map || !live.length) {
          const age = Math.round((now - entry.at) / 1000);
          remembered.push(...entry.list.map((attack) => ({ ...attack, map: Number(number), age })));
        }
      }
      remembered.sort((a, b) => a.age - b.age);

      // save at once when an attack starts or ends, so a quick map switch or reload keeps it
      if (live.length !== count || now - saved >= SAVE_MS) {
        count = live.length;
        saved = now;
        try {
          storage.setItem(key, JSON.stringify(seen));
        } catch (error) {
          // storage full or blocked: kept only until the page closes
        }
      }
      return { live, remembered };
    };
  }

  const api = { battles, create };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { battles: api });
})(globalThis);
