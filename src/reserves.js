// What each visited map holds, how fast it grows, and what it should hold by now.
// Recorded only for the map being viewed; kept in this browser (localStorage) per player.
(function (root) {
  const SETTLE_MS = 8000; // after a map switch the old map's amounts linger briefly
  const QUIET_MS = 30000; // no growth for this long means the resource is not producing
  const WINDOW_MS = 120000;
  const SAVE_MS = 10000;
  const WORTH = 1000000; // less than this cannot be transported

  // Growth per second from timed samples; null while there is not enough to tell.
  // Spending is ignored, and sudden big arrivals (transfers, rewards) are left out.
  function rateOf(samples) {
    const rises = [];
    for (let i = 1; i < samples.length; i += 1) {
      const gain = samples[i].value - samples[i - 1].value;
      if (gain > 0) rises.push({ at: samples[i].at, gain });
    }
    const span = samples.length ? samples[samples.length - 1].at - samples[0].at : 0;
    if (rises.length < 3) return !rises.length && span >= QUIET_MS ? 0 : null;
    const usual = rises.map((rise) => rise.gain).sort((a, b) => a - b)[Math.floor(rises.length / 2)];
    const counted = rises.slice(1).filter((rise) => rise.gain <= usual * 3);
    const seconds = (rises[rises.length - 1].at - rises[0].at) / 1000;
    return counted.reduce((sum, rise) => sum + rise.gain, 0) / seconds;
  }

  // Production stops at the storage limit. Stock already past it is being pushed past, so no cap.
  function estimate(value, rate, limit, seconds) {
    if (!rate) return value;
    const grown = value + rate * seconds;
    return limit && value < limit ? Math.min(grown, limit) : grown;
  }

  function create(storage) {
    let key = null;
    let record = {};
    let watching = { map: null, since: 0, samples: [] };
    let saved = 0;

    function load(me) {
      const wanted = `scintel.reserves.${me}`;
      if (wanted === key) return;
      key = wanted;
      try {
        record = JSON.parse(storage.getItem(key)) || {};
      } catch (error) {
        record = {};
      }
    }

    function observe(me, map, stock, limits, now = Date.now()) {
      load(me);
      if (map !== watching.map) watching = { map, since: now, samples: [] };
      if (now - watching.since < SETTLE_MS || !stock.every(Number.isFinite)) return;
      watching.samples.push({ at: now, stock });
      while (now - watching.samples[0].at > WINDOW_MS) watching.samples.shift();
      const old = record[map];
      record[map] = {
        at: now,
        stock,
        limits,
        rates: stock.map((_, i) => {
          const rate = rateOf(watching.samples.map((sample) => ({ at: sample.at, value: sample.stock[i] })));
          return rate ?? old?.rates[i] ?? null; // too short a visit keeps the last known rate
        }),
      };
      if (now - saved < SAVE_MS && old) return;
      saved = now;
      try {
        storage.setItem(key, JSON.stringify(record));
      } catch (error) {
        // storage full or blocked: kept only until the page closes
      }
    }

    // Maps worth transporting from: the current one first, then the richest.
    function list(me, current, now = Date.now()) {
      load(me);
      return Object.entries(record)
        .map(([number, entry]) => {
          const map = Number(number);
          const age = map === current ? 0 : (now - entry.at) / 1000;
          const amounts = entry.stock.map((value, i) => ({
            recorded: value,
            now: Math.round(estimate(value, entry.rates[i], entry.limits[i], age)),
            rate: entry.rates[i],
          }));
          return { map, current: map === current, age, amounts };
        })
        .filter((row) => row.amounts.some((amount) => amount.now >= WORTH))
        .sort((a, b) => b.current - a.current
          || b.amounts.reduce((sum, x) => sum + x.now, 0) - a.amounts.reduce((sum, x) => sum + x.now, 0));
    }

    function rates(me, map) {
      load(me);
      return record[map]?.rates || [null, null, null, null];
    }

    return { observe, list, rates };
  }

  const api = { rateOf, estimate, create, WORTH };
  if (typeof module !== "undefined") module.exports = api;
  else root.SCIntel = Object.assign(root.SCIntel || {}, { reserves: api });
})(globalThis);
