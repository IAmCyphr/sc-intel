// Styles for the panel, kept inside its shadow root so they cannot touch the game page.
globalThis.SCIntel.styles = `
:host{all:initial;
  --display:"SCI Oxanium",sans-serif;--body:"SCI Saira",sans-serif;
  --bg:#15181b;--raised:#1b2733;--text:#e8e6df;--dim:#8d969d;--faint:#59636b;--line:#262b30;--edge:#32383d;
  --accent:#6fb1ff;--glow:rgba(111,177,255,.5);--warn:#f0b04a;--bad:#e5534b;--ally:#8aa8ff;--live:#5ecf96;
  --width:360px;--side:68px;--height:min(540px,calc(100vh - 80px));--top:64px;
}
:host([hidden]){display:none}
*{box-sizing:border-box;margin:0;padding:0;font-style:normal;text-decoration:none}
.wrap{position:fixed;left:0;top:var(--top);z-index:2147483000;display:flex;align-items:flex-start;font:500 13px/1.25 var(--body);color:var(--text);font-variant-numeric:tabular-nums;user-select:none}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
span{display:block}
svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.rail,.panel{background:var(--bg);border:1px solid var(--edge);border-left:0;box-shadow:0 12px 32px rgba(0,0,0,.4)}
.wrap[hidden],.loader[hidden],.arriving[hidden]{display:none}
.arriving{position:absolute;left:0;top:0;width:calc(var(--side) + var(--width));height:3px;overflow:hidden;pointer-events:none}
.arriving::after{content:"";display:block;height:100%;background:var(--accent);box-shadow:0 0 8px var(--glow);animation:arrive 7s cubic-bezier(.2,.7,.3,1) both}
@keyframes arrive{from{width:0}to{width:94%}}
/* loader: a light runs around a hexagon while the game is still loading */
.loader{position:fixed;left:0;top:var(--top);z-index:2147483000;display:flex;align-items:center;gap:12px;padding:10px 18px 10px 12px;
  background:var(--bg);border:1px solid var(--edge);border-left:0;border-radius:0 8px 8px 0;box-shadow:0 12px 32px rgba(0,0,0,.4);
  font:500 13px/1.25 var(--body);color:var(--text);user-select:none;pointer-events:none;animation:slidein .4s cubic-bezier(.22,1,.36,1)}
.loader b{display:block;font:700 13px var(--display)}.loader small{animation:breathe 1.4s ease-in-out infinite}
.waiting{display:grid;justify-items:center;gap:10px;padding:56px 16px}
.hex svg{display:block;width:34px;height:34px;stroke:#2c3237;stroke-width:2.5}
.hex .run{stroke:var(--accent);stroke-dasharray:28 72;animation:orbit 1.1s linear infinite;filter:drop-shadow(0 0 4px var(--glow))}
@keyframes orbit{to{stroke-dashoffset:-100}}
@keyframes breathe{50%{opacity:.45}}
@keyframes slidein{from{transform:translateX(-100%)}}
/* drawer handle on the panel's outer edge */
.rail{display:grid;place-items:center;width:18px;height:52px;margin-top:16px;border-radius:0 8px 8px 0;color:var(--dim);box-shadow:4px 4px 12px rgba(0,0,0,.3)}
.rail:hover{color:#fff;background:#20262b}
.rail svg{transition:transform .2s}.closed .rail svg{transform:rotate(180deg)}
.panel{border-radius:0 6px 6px 0;overflow:hidden}
/* the drawer glides in and out */
.wrap{transition:transform .38s cubic-bezier(.22,1,.36,1)}
/* the wrapper is a tall empty box next to the alert: let clicks fall through it to the game */
.wrap{pointer-events:none}.panel,.rail,.notice{pointer-events:auto}
.panel{transition:visibility 0s}
.wrap.closed{transform:translateX(calc(-1 * (var(--side) + var(--width) + 1px)))}
.closed .panel{visibility:hidden;transition:visibility 0s .38s}
header{padding:12px 16px;border-bottom:1px solid var(--line)}
h1{font:600 14px var(--display)}
small{color:var(--dim);font-size:11px}
/* the base being looked at */
.here{position:relative;overflow:hidden;display:grid;grid-template-columns:1fr auto;gap:12px 16px;width:100%;padding:16px;background:var(--raised);border-bottom:1px solid #2f4a66}
.here .kicker{font-size:11px;color:var(--accent);margin-bottom:4px}
.here .name strong{font:700 20px/1.1 var(--display)}
.here .name em{font:600 11px var(--body);color:#9fb6cd;border:1px solid #3d5873;border-radius:3px;padding:1px 6px;vertical-align:3px}
.here .pos{margin-top:4px;font-size:13px}
.here .flak{text-align:right}.here .flak b{font:700 40px/1 var(--display)}.here .flak .level{display:inline;font-size:18px;margin-left:4px}.here .flak small{display:block;margin-top:2px}.here .flak s{font:700 32px var(--display)}
.facts{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #2f4a66;padding-top:12px}
.facts small{display:block}.facts b{font:600 13px var(--display)}.facts .no b{color:var(--faint)}
/* sections down the left side */
.panel{display:flex;width:calc(var(--side) + var(--width));height:var(--height)}
.menu{display:flex;flex-direction:column;flex:none;gap:4px;width:var(--side);padding:8px 6px;background:#0e1012;border-right:1px solid var(--line)}
.menu button{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 0 8px;border-radius:6px;font:600 10px var(--display);color:var(--dim);text-align:center;transition:color .18s,background-color .18s}
.menu button:last-child{margin-top:auto}
.menu button:hover{color:var(--text);background:#1a1e21}
.menu button.on{color:#fff;background:#22282d}.menu button.on svg{color:var(--warn)}
.menu button.on::before{content:"";position:absolute;left:-6px;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0;background:var(--warn)}
.menu svg{width:20px;height:20px;stroke-width:1.7}
.content{display:flex;flex-direction:column;width:var(--width);min-width:0;min-height:0}
.content>.bar,.content>.levelbar,.content>.here,.content>.columns{flex:none}
.panel>header,.panel>.error{flex:1}
/* filters and map under it */
.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;height:48px;padding:0 16px;border-bottom:1px solid var(--line)}
.chips{display:flex;gap:2px;padding:2px;border-radius:6px;background:#0f1113}
.chips button{padding:4px 12px;border-radius:4px;font-weight:600;color:var(--dim);transition:color .18s,background-color .18s}
.chips button:hover{color:var(--text)}.chips button.on{background:#2b3238;color:#fff}
.levelbar{display:flex;align-items:center;gap:10px;padding:6px 16px;border-bottom:1px solid var(--line)}.levelbar .chips button{padding:3px 10px}.levelbar .export{margin-left:auto;padding:3px 10px}
.where{margin-left:auto;align-self:center;text-align:right;line-height:1.15}.where b{display:block;font:600 12px var(--display)}.where small{font-size:10px}
ol{list-style:none;flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--edge) transparent}
li button.task{grid-template-columns:44px 1fr 88px 70px}
.task .who .pos{margin-top:0}
.job{text-align:right;min-width:0}.job small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.job b{font:600 14px var(--display)}
.job.idle b{color:var(--warn)}
.columns,li button.reserve{display:grid;grid-template-columns:76px repeat(4,1fr);gap:8px;align-items:center;padding:0 16px}
.columns{padding-top:8px;padding-bottom:6px;border-bottom:1px solid var(--line)}.columns small{text-align:right}
li button.reserve.current{background:var(--raised)}
.reserve .pos{margin-top:0}
.amount{text-align:right}.amount b{display:block;font:600 14px var(--display)}.amount small{font-size:10px}.amount.low b{color:var(--faint)}
li button{position:relative;overflow:hidden;display:grid;grid-template-columns:44px 1fr 76px 52px;gap:12px;align-items:center;width:100%;height:56px;padding:0 16px;border-bottom:1px solid var(--line)}
li button{transition:background-color .18s}
li button:hover{background:#20262b}
li button.enemy{background:#211a1b;box-shadow:inset 3px 0 var(--bad)}li button.enemy:hover{background:#2b2021}
.enemy{--c:#ff8d86}.ally{--c:var(--ally)}.mine{--c:var(--live)}.yellow{--c:var(--warn)}.grey{--c:#c3ccd4}
.away{display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--dim)}.away b{font:600 14px var(--display);color:var(--text)}
.who{min-width:0}.name{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.name strong{font:600 14px var(--display)}
.name em{margin-left:8px;font:600 10px var(--body);color:var(--c,var(--dim))}
.pos{margin-top:2px;color:var(--accent);font:600 12px var(--display)}
li .unseen .name strong{font:500 13px var(--body);color:var(--dim)}
.gear{display:flex;gap:10px;justify-content:flex-end}.sym{display:flex;align-items:flex-end;color:var(--text)}.sym sub{margin-left:1px;font:700 9px/1 var(--display);vertical-align:baseline}.sym.off{color:#40474d}
.flak{text-align:right;white-space:nowrap}.flak b{font:700 18px var(--display)}.flak .level{display:inline;color:var(--warn);font:600 13px var(--display)}.flak s{color:var(--faint)}
.empty{padding:16px;color:var(--dim)}
/* movement and fights: two lines of coloured counts, pale at zero and solid when active */
.activity{display:grid;gap:8px}
.tally{display:grid;grid-template-columns:72px repeat(3,1fr);gap:6px;align-items:center}.tally h2{margin:0}
.tally button{display:flex;align-items:center;justify-content:center;gap:5px;height:30px;border-radius:15px;white-space:nowrap;
  color:color-mix(in srgb,var(--c) 55%,var(--dim));background:color-mix(in srgb,var(--c) 11%,transparent);transition:background-color .18s,color .18s}
.tally button:hover{background:color-mix(in srgb,var(--c) 24%,transparent)}
.tally b{font:700 14px var(--display)}.tally small{font-size:10px;color:inherit}
.tally .some{background:var(--c);color:#0d1012}.tally .some:hover{background:color-mix(in srgb,var(--c) 85%,#fff)}
.tally .enemy{--c:var(--bad)}.tally .mine{--c:var(--live)}.tally .ally{--c:var(--ally)}
.menu button.attacked::after{content:"";position:absolute;top:6px;right:10px;width:8px;height:8px;border-radius:50%;background:var(--bad);animation:pulse 1.2s ease-in-out infinite}
@keyframes pulse{50%{opacity:.25}}
/* Attacks section: us left, enemy right; below, attacks remembered from other maps */
.earlier{display:flex;justify-content:space-between;align-items:center;width:100%;padding:9px 12px;border-bottom:1px solid var(--line);box-shadow:inset 3px 0 color-mix(in srgb,var(--c) 45%,transparent)}
.earlier:hover{background:#20262b}.earlier.losing{--c:var(--bad)}.earlier.attacking{--c:var(--live)}
.earlier strong{display:block;font:600 12px var(--display)}
.battle{border-bottom:6px solid #0f1113}
.battle.losing{--c:var(--bad)}.battle.attacking{--c:var(--live)}
.battle .title{display:flex;justify-content:space-between;align-items:center;width:100%;padding:10px 14px;background:color-mix(in srgb,var(--c) 18%,var(--bg))}
.battle .title strong{display:block;font:700 13px var(--display);color:#fff}.battle .title small{color:var(--c)}.battle .title .pos{margin:0}
.versus{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line)}
.versus em{font:600 11px var(--display);color:var(--faint)}
.score>small{display:block;font-size:10px}.score b{display:block;font:700 24px/1.15 var(--display)}
.score.us b{color:var(--live)}.score.them b{color:var(--bad)}.score.them{text-align:right}
.roll{padding:8px 10px 10px}.roll+.roll{padding-top:0}.roll-title{display:block;margin:0 0 5px 4px}
.unit{display:grid;grid-template-columns:44px minmax(0,1fr) 76px;gap:10px;align-items:center;width:100%;margin-top:4px;padding:5px 10px 5px 5px;border-radius:8px;transition:background-color .15s}
.unit.mine{--u:var(--live)}.unit.ally{--u:var(--ally)}.unit.enemy{--u:var(--bad)}
.unit{background:color-mix(in srgb,var(--u) 11%,var(--bg))}.unit:hover{background:color-mix(in srgb,var(--u) 20%,var(--bg))}
.unit .sprite{width:44px;height:36px;color:var(--u)}.unit .sprite img{max-width:42px;max-height:34px}.unit .sprite svg{width:20px;height:20px}
.unit strong,.unit .words small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.unit strong{font:600 12px var(--display)}.unit .words small{font-size:10px}
.figure{text-align:right}.figure>b{display:block;font:700 14px var(--display)}.figure>small{font-size:10px}.figure .hp{margin-top:2px}
.hp{display:flex;align-items:center;gap:6px;margin-top:4px}.hp>i{flex:1;height:4px;border-radius:2px;background:#33393f;overflow:hidden}.hp>i>i{display:block;height:100%}
.hp.high i i{background:var(--live)}.hp.mid i i{background:var(--warn)}.hp.low i i{background:var(--bad)}.hp small{min-width:26px;text-align:right;font-size:10px}
/* Troops tabs, and Progression: year card with a ruler, then the unlock timeline */
.tabs{display:flex;flex:none;border-bottom:1px solid var(--line)}
.tabs button{flex:1;padding:11px 0 9px;text-align:center;font:600 13px var(--display);color:var(--dim);border-bottom:2px solid transparent}
.tabs button:hover{color:var(--text)}.tabs button.on{color:#fff;border-bottom-color:var(--accent)}
.progression{display:flex;flex-direction:column;flex:1;min-height:0}
.progress{flex:none;padding:12px 16px 10px;background:var(--raised);border-bottom:1px solid var(--edge)}
.years{display:flex;justify-content:space-between;align-items:flex-end}.years small{display:block}
.years b{font:700 30px/1.1 var(--display)}.years .today{text-align:right}.years .today b{font-size:14px}
.track{position:relative;height:8px;margin-top:12px;border-radius:4px;background:#0f1113}
.track .fill{position:absolute;inset:0 auto 0 0;border-radius:4px;background:linear-gradient(90deg,#2f6fb4,var(--accent))}
.track .mark{position:absolute;top:2px;width:1px;height:4px;background:var(--warn);opacity:.7}
.track .now{position:absolute;top:-3px;width:3px;height:14px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 8px var(--glow)}
.scale{position:relative;height:14px;margin-top:3px}.scale small{position:absolute;transform:translateX(-50%);font-size:9px}
.scale small:first-child{transform:none}.scale small:last-child{transform:translateX(-100%)}
.facts-line{display:flex;justify-content:space-between;margin-top:4px}.facts-line small{font-size:10px}
.timeline{flex:1;min-height:0;overflow-y:auto;list-style:none}
.timeline li{position:relative;display:grid;grid-template-columns:48px 1fr auto;gap:10px;align-items:center;min-height:56px;padding:6px 14px 6px 12px;border-bottom:1px solid var(--line)}
.timeline .what{min-width:0}.timeline strong{display:block;font:600 12px var(--display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.timeline .when{text-align:right}.timeline .when b{display:block;font:700 13px var(--display)}.timeline .when small{font-size:10px;white-space:nowrap}
.timeline .done{opacity:.55}.timeline .done .when b{color:var(--live)}
.timeline .coming .when b{color:var(--warn)}
.timeline .next{background:#26231a;box-shadow:inset 3px 0 var(--warn)}
/* Troops: one line per troop type, opening into its groups */
.roster .high{--h:var(--live)}.roster .mid{--h:var(--warn)}.roster .low{--h:var(--bad)}.roster .none{--h:var(--faint)}
.type{border-bottom:1px solid var(--line)}
.fold{display:grid;grid-template-columns:48px 1fr 52px 40px;gap:10px;align-items:center;width:100%;min-height:60px;padding:7px 14px 7px 10px;transition:background-color .15s}
.fold:hover,.type.open .fold{background:#1d2226}
.sprite{display:grid;place-items:center;width:48px;height:44px;border-radius:6px;background:#0f1113;overflow:hidden}.sprite img{max-width:46px;max-height:42px}
.fold .what{min-width:0}.unitname{display:flex;white-space:nowrap}
.unitname strong{font:600 13px var(--display);overflow:hidden;text-overflow:ellipsis}.unitname .enemy{color:var(--bad)}.unitname .ally{color:var(--ally)}
.strip{display:flex;gap:1px;height:3px;margin-top:6px}.strip i{flex-basis:0;background:var(--h)}
.doing{display:flex;gap:8px;font-size:10px}.doing em{margin-top:4px}
.roster .move{color:var(--warn)}.roster .fire{color:var(--accent)}.roster .danger{color:var(--bad)}
.total{text-align:right;line-height:1.1}.total b{display:block;font:700 15px var(--display)}.total small{font-size:10px;white-space:nowrap}
.pct{text-align:right;font:600 12px var(--display);color:var(--h)}
.folded{display:none;background:#101214}.type.open .folded{display:block}
.stats{display:flex;padding:8px 14px;border-bottom:1px solid #1d2125}.stats span{flex:1;text-align:center}
.stats b{display:block;font:700 13px var(--display)}.stats small{font-size:9px}
.squad{display:grid;grid-template-columns:30px 1fr 70px 40px;gap:2px 8px;align-items:center;width:100%;padding:7px 14px 7px 18px;transition:background-color .15s}
.squad+.squad{border-top:1px solid #1d2125}.squad:hover{background:#1d2226}.squad.remembered{opacity:.5}
.squad .count{font:600 12px var(--display)}.squad .pos{margin:0}.squad .place{display:flex;align-items:baseline;gap:8px;min-width:0;white-space:nowrap;overflow:hidden}
.squad .place small{font-size:10px}.squad .place .enemy{color:var(--bad)}.squad .place .ally{color:var(--ally)}
.notes{grid-column:2/-1;display:flex;flex-wrap:wrap;gap:0 10px}.notes small{display:flex;align-items:center;gap:3px;font-size:10px}.notes svg{width:10px;height:10px}
.plus{width:10px;height:10px;margin-right:3px;vertical-align:-1px;fill:var(--live)}
small.heal,em.heal{color:var(--live)}
.healing .meter i{background:linear-gradient(90deg,var(--h) 0 55%,var(--live) 100%);background-size:200% 100%;animation:healing 1.6s linear infinite}
@keyframes healing{to{background-position:-200% 0}}
.meter{height:4px;border-radius:2px;background:#2c3237;overflow:hidden}.meter i{display:block;height:100%;background:var(--h)}
/* select in the game */
.squad{cursor:pointer}.squad.mine{grid-template-columns:30px 1fr 56px 38px 52px}.squad.mine .notes{grid-column:2/5}.squad .select{grid-column:5;grid-row:1/span 2}
.select{padding:3px 0;border:1px solid var(--edge);border-radius:5px;text-align:center;font:600 10px var(--display);color:var(--accent)}
.select:hover{border-color:var(--accent);background:#16283b}
.squad.selected .select{background:var(--accent);border-color:var(--accent);color:#0d1012}
.folded>.select{display:block;width:calc(100% - 28px);margin:8px 14px;padding:6px 0;font-size:11px}
/* a base row opens into everything about it */
li.base{position:relative}li.base>button:first-child{padding-right:30px}
li.base>button.more{display:block;padding:0;border:0;box-shadow:none;min-height:0;position:absolute;z-index:1;right:4px;top:12px;width:22px;height:30px;border-radius:5px;text-align:center;font:600 17px var(--display);color:var(--dim);transition:transform .2s}
li.base>button.more:hover{color:#fff;background:#2b3238}li.base.open>button.more{transform:rotate(90deg);color:var(--accent)}
.details{padding:10px 16px 12px;background:#101214;border-bottom:1px solid var(--line)}
.extras{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 10px;margin-bottom:8px;grid-column:1/-1}
.here .extras{margin:0;padding-top:10px;border-top:1px solid #2f4a66}
.extras span{min-width:0}.extras small{display:block;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.extras b{display:block;font:600 12px var(--display)}
.extras .none b{color:var(--faint)}.extras .idle b{color:var(--warn)}.extras .danger b{color:var(--bad)}
.pos .kind{margin-left:8px;color:var(--dim)}
.details .garrison{padding-top:8px}
/* bases tinted by whose they are: yours green, enemy red, team blue. The bar sits on the right. */
li.base.mine,.here.mine{--tint:#5ecf96}li.base.enemy,.here.enemy{--tint:#e5534b}li.base.ally,.here.ally{--tint:#6f8fff}
li.base.mine,li.base.enemy,li.base.ally{background:color-mix(in srgb,var(--tint) 11%,var(--bg));box-shadow:inset -3px 0 var(--tint);border-bottom:1px solid color-mix(in srgb,var(--tint) 24%,var(--bg))}
li.base>button:first-child{background:transparent;box-shadow:none;border-bottom:0}li.base>button:first-child:hover{background:rgba(255,255,255,.04)}
.here.mine,.here.enemy,.here.ally{background:color-mix(in srgb,var(--tint) 14%,var(--bg));border-bottom-color:color-mix(in srgb,var(--tint) 45%,var(--bg))}
.scroller{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--edge) transparent}
.scroller>ol{overflow:visible;flex:none}
.listhead{margin:0;padding:12px 16px 8px;border-bottom:1px solid var(--line)}
li.base .details{background:rgba(0,0,0,.28)}
/* one grid for every base row, and the chips start under the name */
li.base>button:first-child{grid-template-columns:40px minmax(0,1fr) 28px 62px;gap:10px;height:54px;padding:0 34px 0 14px}
li.base>.chiprow{padding:0 14px 10px 64px}
li.base>button.more{top:12px;right:7px}
.watch{display:grid;place-items:center;height:28px}.watch .sym{padding:5px;border-radius:7px;background:var(--warn);color:#1a1204}.watch svg{width:18px;height:18px}
.factories b small{margin-left:1px;display:inline;font:600 9px var(--body)}
/* chips */
.ticking{display:inline;font-variant-numeric:tabular-nums}
.chiprow{display:flex;flex-wrap:wrap;align-items:center;gap:5px}

.tag-chip{padding:2px 8px;border-radius:10px;background:rgba(255,255,255,.08);font:600 10px/1.5 var(--display);color:#d5dbe0;white-space:nowrap}
.tag-chip.kind{background:#e8e6df;color:#15181b}.tag-chip.tower{background:rgba(111,177,255,.18);color:#a9d0ff}
.tag-chip.off{background:transparent;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);color:var(--faint)}
.tag-chip.idle{background:rgba(240,176,74,.18);color:var(--warn)}.tag-chip.busy{background:rgba(94,207,150,.18);color:var(--live)}
.tag-chip.danger{background:var(--bad);color:#16090a}
.tag-chip.troop.mine{color:var(--live)}.tag-chip.troop.enemy{color:#ff8b84}.tag-chip.troop.ally{color:var(--ally)}
.basebody{display:block;grid-column:1/-1;min-width:0}
.part{display:block;margin-top:10px}.part-title{display:block;margin-bottom:5px}
.factories{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:6px}
.factories>span{padding:5px 7px;border-radius:6px;background:rgba(0,0,0,.25)}.factories small{display:block;font-size:9px}.factories b{font:700 15px var(--display)}
.factories i{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden}.factories i i{background:var(--accent)}
.factories .max i i{background:var(--live)}
.garrison{display:flex;flex-wrap:wrap;gap:6px}
.unit-chip{display:flex;align-items:center;gap:6px;max-width:100%;padding:3px 9px 3px 5px;border-radius:8px;background:rgba(0,0,0,.28)}
.unit-chip img{width:30px;height:24px;object-fit:contain}.unit-chip b{display:block;font:600 11px var(--display);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.unit-chip small{display:block;font-size:9px}
.unit-chip.mine b{color:var(--live)}.unit-chip.enemy b{color:#ff8b84}.unit-chip.ally b{color:var(--ally)}.unit-chip.old{opacity:.55}
.roster .parkednote{color:var(--live)}
.baselink{font:500 10px var(--body);color:var(--live);text-decoration:underline;text-underline-offset:2px}.baselink:hover{color:#fff}
/* pop-up when the map's bases have changed */
.notice{display:flex;align-items:flex-start;gap:12px;max-width:340px;margin-left:12px;padding:10px 10px 10px 14px;background:var(--bg);border:1px solid var(--edge);border-radius:8px;box-shadow:inset 3px 0 var(--accent),0 12px 32px rgba(0,0,0,.4)}
.notice[hidden]{display:none}
.notice b{display:block;font:700 11px var(--display);color:var(--accent)}.notice strong{display:block;font:600 12px var(--display)}.notice small{display:block;font-size:10px}
.notice .view{padding:4px 10px;border-radius:6px;background:var(--accent);color:#0d1012;font:600 11px var(--display)}
.notice .close{padding:4px;color:var(--dim)}.notice .close:hover{color:#fff}
/* Changes: what happened to the map's bases */
.tracking{display:flex;justify-content:space-between;padding:9px 16px;border-bottom:1px solid var(--line)}
.change{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;padding:9px 14px;border-bottom:1px solid var(--line)}
.change:hover{background:#1d2226}
.change .mark{justify-self:start;padding:2px 8px;border-radius:10px;font:600 10px/1.5 var(--display);color:#15181b;background:var(--c)}
.change.gone{--c:#8d969d}.change.spawned,.change.yellow{--c:#f2d64b}.change.new{--c:var(--accent)}.change.taken{--c:var(--bad)}
.change strong{display:block;font:600 12px var(--display)}.change .words small{display:block;font-size:10px}.change .pos{margin:0}
.change .when{text-align:right}.change .when b{display:block;font:600 11px var(--display)}.change .when small{font-size:9px}
/* Overlays: switch drawings over the map */
.layer{border-bottom:1px solid var(--line)}
.layerhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:14px 16px 10px}
.layerhead .words{display:block;min-width:0}
.layerhead strong{display:block;font:700 14px var(--display)}.layerhead small{display:block;margin-top:3px;font-size:11px;color:var(--dim)}
.site{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 16px 6px 14px;border-top:1px solid #1d2125}
.site .eye{display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--edge);border-radius:8px;color:var(--dim)}
.site .eye svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.site .eye:hover:not(:disabled){border-color:var(--accent)}.site .eye.on{color:#0d1012;background:var(--live);border-color:var(--live)}
.site.ally .eye.on{background:var(--ally);border-color:var(--ally)}.site .eye:disabled{cursor:default}
.site .words{display:block;text-align:left;padding:4px 0;min-width:0}.site .words:hover strong{color:var(--accent)}
.site strong{display:block;font:600 13px var(--display)}.site small{display:block;font-size:10px;color:var(--accent)}.site .far{font:600 11px var(--display);color:var(--dim)}
/* Maps: the maps you are part of, pinned ones kept on top */
.atlas .pinned{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);box-shadow:0 6px 12px rgba(0,0,0,.25)}
.atlas .bar{padding:8px 16px;border-top:1px solid var(--line)}
.atlasrow{display:grid;grid-template-columns:40px minmax(0,1fr);align-items:center;border-bottom:1px solid #1d2125}
.atlasrow.current{box-shadow:inset 3px 0 var(--accent)}
.atlasrow .pin{display:grid;place-items:center;width:40px;height:44px;color:var(--faint)}
.atlasrow .pin svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.atlasrow .pin:hover{color:var(--text)}.atlasrow .pin.on{color:var(--warn)}.atlasrow .pin.on svg{fill:currentColor}
.atlasrow .go{display:grid;grid-template-columns:minmax(0,1fr) auto 56px 10px;gap:10px;align-items:center;padding:8px 14px 8px 2px;text-align:left}
.atlasrow .go:hover{background:#1d2226}
.atlasrow .words{display:block;min-width:0}.atlasrow strong{display:block;font:600 13px var(--display)}.atlasrow small{display:block;font-size:10px}
.atlasrow .tag{padding:1px 8px;border-radius:10px;font:600 10px/1.6 var(--display);background:rgba(94,207,150,.18);color:var(--live)}
.atlasrow .tag.ally{background:rgba(138,168,255,.18);color:var(--ally)}
.atlasrow .amount{text-align:right;font:600 13px var(--display)}.atlasrow i.go{color:var(--dim)}
/* Config: settings */
.layerhead.stacked{display:block}
.layerhead.stacked small{max-width:none}
.locales{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 16px 16px}
.locales button{display:flex;justify-content:space-between;align-items:center;padding:11px 12px;border:1px solid var(--edge);border-radius:8px;text-align:left}
.locales button:hover{border-color:var(--accent)}.locales button.on{border-color:var(--accent);background:#1b2430}
.locales strong{font:600 13px var(--display)}.locales small{font:600 10px var(--display);color:var(--dim)}.locales .on small{color:var(--accent)}
/* Troops inventory: a type, then the maps holding it */
.fold .what>small{display:block;margin-top:2px;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.holding{display:grid;grid-template-columns:minmax(0,1fr) 78px 40px 10px;gap:8px;align-items:center;width:100%;padding:7px 14px 7px 68px}
.place+.place{border-top:1px solid #1d2125}.holding:hover{background:#1d2226}
.holding b{font:600 12px var(--display)}.holding small{display:block;font-size:10px}.holding .amount{text-align:right}.holding .amount b{font-size:14px}
.holding .chevron{transition:transform .2s}.place.open .holding .chevron{transform:rotate(90deg)}
.members{display:none;background:#111416}.place.open .members{display:block}
.member{display:grid;grid-template-columns:52px minmax(0,1fr) 44px 40px 10px;gap:8px;align-items:center;width:100%;padding:5px 14px 5px 68px;font-size:11px;text-align:left}
.member:hover{background:#1d2226}.member .pos{margin:0}.member b{text-align:right;font:600 11px var(--display)}.member .short{color:var(--warn)}.member .go{color:var(--dim)}
.holding .onway{color:var(--warn)}
.holding.here-map{box-shadow:inset 3px 0 var(--accent)}
.unchecked{display:flex;flex-wrap:wrap;gap:5px;padding:12px 14px}.unchecked small{flex-basis:100%}
.unchecked button{padding:3px 8px;border:1px solid var(--edge);border-radius:6px;font:600 11px var(--display);color:var(--accent)}.unchecked button:hover{border-color:var(--accent)}
/* squads: saved selections */
.squadbar{display:flex;flex:none;flex-wrap:wrap;align-items:center;gap:6px;max-height:96px;overflow-y:auto;padding:8px 12px;border-bottom:1px solid var(--line)}
.squadbar [hidden]{display:none}
.saved{display:flex;align-items:stretch;border:1px solid var(--edge);border-radius:6px;background:#1b1f23;overflow:hidden}
.saved .use{display:flex;align-items:center;gap:6px;padding:4px 8px}.saved strong{font:600 11px var(--display)}.saved small{font-size:10px}
.saved .use:hover{background:#262d32}.saved .drop{padding:0 7px;border-left:1px solid var(--edge);font-size:10px;color:var(--dim)}
.saved .drop:hover{background:#3a2022;color:var(--bad)}
.saved.selected{border-color:var(--accent);background:#16283b}
.saved.editing{border-color:var(--warn);background:#26231a}
.squadbar .editnote{flex-basis:100%;color:var(--warn)}
.squadbar .save,.squadbar .clear{padding:4px 9px;border-radius:6px;font:600 11px var(--display)}
.squadbar .save{border:1px dashed var(--accent);color:var(--accent)}.squadbar .clear{color:var(--dim)}.squadbar .clear:hover{color:#fff}
.squadbar input{flex:1;min-width:150px;padding:4px 8px;border:1px solid var(--accent);border-radius:6px;background:#0f1113;color:var(--text);font:600 11px var(--display);outline:0;user-select:text}
.squadbar .hint{font-size:10px}
/* selected in the game */
.type.selected>.fold{box-shadow:inset 0 0 0 2px var(--accent)}
.squad.selected,.squad.selected+.squad.selected{box-shadow:inset 0 0 0 2px var(--accent);background:#16283b}
.doing .picked{color:var(--accent)}.doing .picked:empty{display:none}
.unfolding .squad{animation:rise .25s cubic-bezier(.22,1,.36,1) both}
.unfolding .meter i{animation:fillup .5s cubic-bezier(.22,1,.36,1) both}
@keyframes rise{from{opacity:0;transform:translateY(5px)}}
@keyframes fillup{from{width:0}}@keyframes charge{from{background:#2c3237;box-shadow:none}}
/* the Map section */
.overview{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--edge) transparent}
.head{display:flex;justify-content:space-between;align-items:flex-end;padding:16px;background:var(--raised);border-bottom:1px solid #2f4a66}
.head strong{display:block;font:700 22px/1.1 var(--display)}.head .year{text-align:right}
.block{padding:14px 16px;border-bottom:1px solid var(--line)}
h2{margin-bottom:10px;font:600 12px var(--display);color:var(--dim)}
.share{display:flex;gap:2px;height:6px;border-radius:3px;overflow:hidden}.share i{flex-basis:0}
.legend{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 12px;margin-top:10px}
/* unscouted enemy: the same red, striped */
.share .unseen,.legend .unseen i{background:repeating-linear-gradient(135deg,#8f3a36 0 3px,#4a2423 3px 6px)}
.legend span{display:flex;align-items:center;gap:6px}.legend b{margin-left:auto;font:600 13px var(--display)}
.legend i{width:8px;height:8px;border-radius:2px;background:var(--c)}.share i{background:var(--c)}
.share .enemy,.legend .enemy{--c:var(--bad)}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tiles button{padding:8px 12px;border-radius:6px;background:#1d2226;transition:background-color .18s}.tiles button:hover{background:#262d32}
.tiles b{display:block;font:700 22px/1.2 var(--display)}.tiles .waiting b{color:var(--warn)}
.cells{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.cells b{display:block;font:600 15px var(--display)}.cells .rate{font-size:10px}
.list{display:block}.list button,.list .line{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;padding:5px 0}
.list button:hover strong{color:var(--accent)}.list strong{font:600 13px var(--display)}
/* from memory: dimmed, so it is never mistaken for what is visible now */
.pos{white-space:nowrap}
.age{margin-left:6px;font:500 11px var(--body);color:var(--warn)}
.remembered .gear,.remembered .flak,.remembered .name,.remembered .facts{opacity:.55}
.error{padding:12px 14px;color:var(--warn)}
/* identified: a light front crosses the row, then the values come into focus one after another */
.reveal::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent 20%,rgba(111,177,255,.14) 65%,rgba(111,177,255,.5) 96%,#d6e9ff 99%,transparent);transform:translateX(-101%);animation:beam .75s cubic-bezier(.45,.05,.25,1) var(--delay) both}
.reveal::before{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 1px var(--accent),inset 0 0 18px var(--glow);opacity:0;animation:flash .6s ease-out calc(var(--delay) + .35s)}
.reveal>span{animation:focus .5s cubic-bezier(.22,1,.36,1) both}
.reveal>.away,.reveal>.who{animation-delay:calc(var(--delay) + .14s)}
.reveal>.flak{animation-delay:calc(var(--delay) + .3s)}
.reveal>.facts{animation-delay:calc(var(--delay) + .24s)}
.reveal .sym{animation:pop .4s cubic-bezier(.3,1.6,.4,1) both;animation-delay:calc(var(--delay) + .32s)}
.reveal .sym:nth-child(2){animation-delay:calc(var(--delay) + .39s)}
.reveal .sym:nth-child(3){animation-delay:calc(var(--delay) + .46s)}
@keyframes beam{from{transform:translateX(-101%)}to{transform:translateX(101%)}}
@keyframes focus{from{opacity:0;transform:translateX(-14px);filter:blur(5px)}}
@keyframes pop{from{opacity:0;transform:scale(.3)}}
@keyframes flash{30%{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
`;
