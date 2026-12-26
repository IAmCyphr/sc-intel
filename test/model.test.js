const test = require("node:test");
const assert = require("node:assert");
const model = require("../src/model.js");
const game = require("../src/game.js");

const ME = 4777;
const teamOf = (id) => ({ 4777: 1, 5: 1, 9: 2 })[id];
const base = (owner, x = 0, y = 0) => ({ id: owner, owner, x, y });

test("sides: special owners, mine, ally, enemy", () => {
  const sides = [12, 11, 4, 1, ME, 5, 9].map((owner) => model.sideOf(base(owner), ME, teamOf));
  assert.deepStrictEqual(sides, ["unseen", "yellow", "grey", "grey", "mine", "ally", "enemy"]);
});

test("nearest: filtered, sorted by distance, limited", () => {
  const bases = [
    { id: 1, side: "enemy", x: 30, y: 40 },
    { id: 2, side: "enemy", x: 3, y: 4 },
    { id: 3, side: "mine", x: 0, y: 1 },
  ];
  const rows = model.nearest(bases, { x: 0, y: 0 }, "Enemy", 5);
  assert.deepStrictEqual(rows.map((row) => [row.id, row.distance]), [[2, 5], [1, 50]]);
  assert.strictEqual(model.nearest(bases, { x: 0, y: 0 }, "All", 1)[0].id, 3);
});

test("direction follows the screen, with wide tiles", () => {
  const scale = { x: 90, y: 45 };
  const to = (x, y) => model.direction({ x: 0, y: 0 }, { x, y }, scale).side;
  assert.deepStrictEqual([to(10, 0), to(0, 10), to(-10, 0), to(0, -10)], ["right", "bottom", "left", "top"]);
  assert.strictEqual(to(10, -20), "top right");
  assert.strictEqual(model.direction({ x: 1, y: 1 }, { x: 1, y: 1 }, scale), null);
});

test("the enemy list includes unseen bases", () => {
  const bases = [{ id: 1, side: "unseen", x: 1, y: 0 }, { id: 2, side: "mine", x: 0, y: 0 }];
  assert.deepStrictEqual(model.nearest(bases, { x: 0, y: 0 }, "Enemy", 5).map((b) => b.id), [1]);
});

test("the base in view is listed first, whatever the filter", () => {
  const bases = [{ id: 1, side: "mine", x: 2, y: 0 }, { id: 2, side: "enemy", x: 40, y: 0 }];
  const rows = model.listed(bases, { x: 0, y: 0 }, "Enemy", 6);
  assert.deepStrictEqual(rows.map((b) => [b.id, !!b.current]), [[1, true], [2, false]]);
  assert.deepStrictEqual(model.listed(bases, { x: 20, y: 0 }, "Enemy", 6).map((b) => b.id), [2]);
});

test("unseen bases keep unknown flaks", () => {
  const names = { owner: "o", x: "x", y: "y", typeCount: "t", team: "Lp", baseLimit: "UF", stride: "Dn", homeStart: "HS", me: ME };
  const world = { UF: 3, HS: 99, Dn: 50, o: [0, 12, 9], x: [0, 1, 2], y: [0, 1, 2], t: [0, 63, 113],
    Lp: { 4777: 4778, 9: 11 }, Na: { 9: "FOE" }, DH: { 2: "THEM" } };
  const rows = game.readBases(world, names, model.sideOf);
  assert.strictEqual(rows[0].flaks, null);
  assert.deepStrictEqual([rows[1].name, rows[1].alliance, rows[1].flaks], ["FOE", "THEM", 13]);
});

test("buildings are read from how the game unpacks them", () => {
  const reader = "function q(a){Aa[r]=Nu[r]>>14,Bb[r]=(Nu[r]>>12)%4,Cc[r]=Dm(Fi[r],2),Kq[r]=DS[r]>>12,Dd[r]=SP[r]>>12}";
  const firing = "function f(i){u=flakunr+Dd[i]}";
  const found = game.resolveBuildings(["function z(){}", reader, firing]);
  assert.deepStrictEqual(found, { sight: "Aa", jammer: "Bb", detector: "Cc", flakLevel: "Dd" });
  assert.deepStrictEqual(game.resolveBuildings([]), { sight: null, jammer: null, detector: null, flakLevel: null });
});

test("names are found in the game's own code (copied from the live game, Dec 2026)", () => {
  const src = (text) => ({ toString: () => text });
  const names = game.resolveNames({
    jumptobase: src("function jumptobase(){if(!(1==nojumptobase||frem-lastuserscroll<300)){for(var i,n=100,t=0,t=1;t<=Lt&&!(1<=Da[t]&&HK[t]==10174);t++);if(3==noob)for(t=CO;t<=Lt&&(HK[t]!=10174||351!=Da[t]);t++);if(t==Lt+1&&6<mapnr)for(t=1;t<=Lt&&!(1<=Da[t]&&Ab[HK[t]]-HK[t]==Ab[10174]-10174);t++);1<=t&&t<Lt&&(i=PK[t]*Nu,n=WO[t]*Tn,anker=t,i-=K(YM/2),Ao=i,WN=n)}}"),
    salbetwas: src("function salbetwas(i){if(1==selmodus){}else jumpto(1277*WO[i]+PK[i]),closehint(),gpea=Da[i]/Dn|0}"),
    jumpto: src("function jumpto(n){x=n%1277*Nu,y=K(n/1277)*Tn,anker=i,x-=K(YM/2),y-=K(ZP/2),Ao=x,WN=y,Va=1}"),
  });
  assert.deepStrictEqual(names, { x: "PK", y: "WO", typeCount: "Da", stride: "Dn", owner: "HK", team: "Ab", baseLimit: "CO", me: 10174,
    tileWidth: "Nu", tileHeight: "Tn", screenWidth: "YM", screenHeight: "ZP", cameraX: "Ao", cameraY: "WN" });
});

test("a changed game is reported, not guessed", () => {
  const empty = () => {};
  assert.throws(() => game.resolveNames({ salbetwas: empty, jumptobase: empty, jumpto: empty }), /Game code changed/);
});

test("own bases are ordered by which needs orders first", () => {
  const base = (id, production, building) => ({ id, side: "mine", x: id, y: 0, timers: { production, building } });
  const rows = model.listed([base(1, 30, 40), base(2, 0, 50), base(3, 5, 9), base(4, 0, 0)], { x: 100, y: 0 }, "Mine", 6);
  assert.deepStrictEqual(rows.map((b) => b.id), [4, 2, 3, 1]);
  // the base being looked at is pinned on top, its neighbours follow, nearest first
  const looking = model.listed([base(1, 30, 40), base(2, 0, 50), base(3, 5, 9), base(4, 0, 0)], { x: 1, y: 0 }, "Mine", 6);
  assert.deepStrictEqual(looking.map((b) => [b.id, Boolean(b.current)]), [[1, true], [2, false], [3, false], [4, false]]);
});

test("timers are found in the record reader and wrap like the game's clock", () => {
  const reader = "function q(a,o){Db[r]=qz(a,o+22),Lt[r]=a[o+24];x?(Ao[r]=qz(a,o+2),GL[r]=qz(a,o+4),o+=6,o--):0}";
  assert.deepStrictEqual(game.resolveTimers([reader]), { made: "Db", madeEnd: "Ao", build: "Lt", buildEnd: "GL" });
  assert.strictEqual(game.secondsLeft(65536 * 3 + 100, 700), 600);
  assert.strictEqual(game.secondsLeft(65000, 100), 636);
  assert.strictEqual(game.secondsLeft(700, 100), -600);
});

test("standing groups are parked at the nearest base within reach", () => {
  const bases = [{ id: 1, x: 0, y: 0 }, { id: 2, x: 8, y: 0 }];
  const g = (id, x, extra) => ({ id, x, y: 0, side: "mine", name: "ME", unit: "Tank", count: 5, visible: true, moving: false, ...extra });
  const { byBase, byGroup } = require("../src/model.js").parked(
    [g(500, 1), g(501, 2), g(502, 5), g(503, 90), g(504, 0, { moving: true }), g(505, 1, { side: "enemy", name: "FOE" })], bases);
  assert.deepStrictEqual([...byGroup].map(([id, base]) => [id, base.id]), [[500, 1], [501, 1], [502, 2], [505, 1]]);
  assert.deepStrictEqual(byBase.get(1).map((e) => [e.side, e.count, e.groups]), [["enemy", 5, 1], ["mine", 10, 2]]);
});

test("the two base slots are named: troops or an upgrade, and a resource boost", () => {
  const game = require("../src/game.js");
  const fake = { gmdavez: () => 0, m100: 20, pnam: { 5: "P-38" }, M: [0, 5, 25], ME: [0, 600, 600], B: [0, 1, 0], BE: [0, 3600, 0] };
  const names = { timers: { made: "M", madeEnd: "ME", build: "B", buildEnd: "BE" } };
  assert.deepStrictEqual(game.readTimers(fake, names, 1), { production: 600, unit: "Flaks", building: 3600, boost: "Concrete" });
  assert.deepStrictEqual(game.readTimers(fake, names, 2), { production: 600, unit: "P-38", building: 0, boost: "" });
});

test("names still resolve in the game as of 26 Dec 2026, when the stride and home start were renamed", () => {
  const src = (text) => ({ toString: () => text });
  const names = game.resolveNames({
    salbetwas: src("function salbetwas(i){if(1==selmodus){for(issel=-1,k=0;k<LW;k++)if(sel[k]==i){sel[k]=sel[LW-1],LW--,issel=1;break}-1==issel?(sel[LW]=i,LW++,A[W](Z[1892]+i).setAttribute(Z[674],Z[1893])):A[W](Z[1892]+i).setAttribute(Z[674],Z[1894])}else jumpto(1277*Cp[i]+VB[i]),closehint(),gpea=He[i]/Hc|0}"),
    jumptobase: src("function jumptobase(){if(!(1==nojumptobase||frem-lastuserscroll<300)){for(var i,t=100,e=0,e=1;e<=PL&&!(1<=He[e]&&Nt[e]==12185);e++);if(3==noob)for(e=Hd;e<=PL&&(Nt[e]!=12185||351!=He[e]);e++);if(5==noob)for(e=Hd;e<=PL&&!(1<=He[e]&&Nt[e]==12185);e++);if(e==PL+1&&6<mapnr)for(e=1;e<=PL&&!(1<=He[e]&&PC[Nt[e]]-Nt[e]==PC[12185]-12185);e++);1<=e&&e<PL&&(i=VB[e]*Wf,t=Cp[e]*Of,anker=e,i-=N(Me/2),10<=12&&e<Hd?t-=N(JU/1.5):1==noob?t-=N(JU/3):t-=N(JU/2),Rl=i,Ba=t),\"\"!=jumptothis&&(ktmp=jumptothis.split(Z[967]),Rl=N(ktmp[0]*Wf-Me/2),Ba=N(ktmp[1]*Of-JU/2),LO=1,jumptothis=\"\"),18==12&&mapnr<=6&&Hd<=e&&e<PL&&(Rl=VB[e]*Wf-Me+400,Ba=Cp[e]*Of-200),19==12&&mapnr<=6&&Hd<=e&&e<PL&&(Rl=VB[e]*Wf-Me+400,Ba=Cp[e]*Of-200),Rl<1200*zom&&(Rl=1200*zom),Ba<400*zom&&(Ba=400*zom),200<Fp&&200<Sk&&(Fp*Wf-Me-1400<Rl&&(Rl=Fp*Wf-Me-1400),Sk*Of-JU-400<Ba)&&(Ba=Sk*Of-JU-400),LO=1}}"),
    jumpto: src("function jumpto(t){x=t%1277*Wf,y=N(t/1277)*Of,anker=i,x-=N(Me/2),y-=N(JU/2),Rl=x,Ba=y,Fp*Wf-Me-1400*zom<(Rl=Rl<1200*zom?1200*zom:Rl)&&(Rl=Fp*Wf-Me-1400*zom),Sk*Of-JU-400*zom<(Ba=Ba<400*zom?400*zom:Ba)&&(Ba=Sk*Of-JU-400*zom),LO=1}"),
  });
  assert.strictEqual(names.stride, "Hc");
  assert.strictEqual(names.typeCount, "He");
  assert.strictEqual(names.baseLimit, "Hd");
  assert.strictEqual(names.me, 12185);
});

test("the start of the home bases is read from how the game draws them", () => {
  const draw = "function d(){15==12&&i>=Zq&&0==p&&MH(EA[i]*Jy-Uj-20,GM[i]*Kw-Jc-150,homebaset,0,2)}";
  assert.strictEqual(game.resolveHome(["function z(){}", draw]), "Zq");
  const live = "0==t&&ani(U(Rj+YZ[t][0]),U(XN+Ag[t][0]),starbase1,0,1),i>=hHd&&i<Hd&&ani(U(Rj+YZ[t][0]),U(XN+Ag[t][0]-10),homebaset,0,1),1==t";
  assert.strictEqual(game.resolveHome([live]), "hHd"); // 26 Dec 2026
  assert.strictEqual(game.resolveHome([]), null);
});

test("the list can be limited to chosen flak levels, keeping the base in view", () => {
  const at = (id, x, level) => ({ id, side: "enemy", x, y: 0, flakLevel: level });
  const bases = [at(1, 0, 5), at(2, 10, 2), at(3, 20, 3), at(4, 30, null), at(5, 40, 2)];
  const ids = (rows) => rows.map((base) => base.id);
  assert.deepStrictEqual(ids(model.listed(bases, { x: 0, y: 0 }, "Enemy", 6, new Set([2]))), [1, 2, 5]);
  assert.deepStrictEqual(ids(model.listed(bases, { x: 100, y: 0 }, "Enemy", 6, new Set([2, 3]))), [5, 3, 2]);
  assert.deepStrictEqual(ids(model.listed(bases, { x: 100, y: 0 }, "Enemy", 6, new Set())), [5, 4, 3, 2, 1]);
});

test("the filters are Enemy, Team, Mine and All, in that order", () => {
  assert.deepStrictEqual(Object.keys(model.FILTERS), ["Enemy", "Team", "Mine", "All"]);
  const sides = ["enemy", "unseen", "ally", "mine", "grey", "yellow"];
  const kept = (name) => sides.filter((side) => model.FILTERS[name]({ side }));
  assert.deepStrictEqual(kept("Team"), ["ally", "mine"]);
  assert.deepStrictEqual(kept("Mine"), ["mine"]);
  assert.deepStrictEqual(kept("All"), sides);
});

test("home bases are never listed, even the one in view", () => {
  const bases = [{ id: 1, side: "mine", x: 0, y: 0, home: true }, { id: 2, side: "mine", x: 5, y: 0 }, { id: 3, side: "enemy", x: 9, y: 0, home: true }];
  for (const filter of ["Team", "Mine", "All", "Enemy"]) {
    assert.ok(model.listed(bases, { x: 0, y: 0 }, filter, 6).every((base) => !base.home), filter);
  }
  assert.deepStrictEqual(model.listed(bases, { x: 0, y: 0 }, "All", 6).map((base) => base.id), [2]);
});

test("counts leave out home bases", () => {
  const model = require("../src/model.js");
  const total = model.counts([
    { side: "enemy", home: true }, { side: "enemy" }, { side: "unseen" }, { side: "mine", home: true },
  ]);
  assert.deepEqual(total, { all: 2, enemy: 1, seen: 1 });
});

test("the team sheet lists yours and allies' bases without home bases, quoted for Excel", () => {
  const csv = model.teamCsv([
    { id: 1, side: "mine", name: 'A"B', alliance: "X", x: 5, y: 6, flaks: 3, flakLevel: 2 },
    { id: 2, side: "ally", name: "Zed", alliance: "X", x: 7, y: 8, flaks: 0, flakLevel: null },
    { id: 3, side: "ally", name: "Home", alliance: "X", x: 1, y: 1, home: true },
    { id: 4, side: "enemy", name: "Foe", alliance: "Y", x: 2, y: 2 },
  ], 1330);
  const lines = csv.replace("\ufeff", "").trim().split("\r\n");
  assert.strictEqual(lines.length, 3);
  assert.strictEqual(lines[1], '"1330","Ally","Zed","X","7","8","0",""'.replace('"Ally"', '"Ally"'));
});
