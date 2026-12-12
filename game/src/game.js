"use strict";
/* TIDEBELL — Keeper of the Drowned Clock.
   An original roguelike deckbuilder: ring the tide-bells, draft a deck of
   bell-and-brass cards, and climb a branching chart of drowned rooms to the
   Clockwork Leviathan before the tide takes the lighthouse.
   Everything is deterministic from the run seed (mulberry32): the map, the
   shuffles, the enemy intents and the rewards. No network, no libraries. */

// ------------------------------------------------------------------ utils
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Seeded RNG (mulberry32). One stream per run keeps replays identical.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ icons
// Small hand-drawn SVG glyphs; every icon is a path, never an emoji.
const ICONS = {
  bell: '<path d="M32 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z" fill="#f2cd7e"/>' +
    '<path d="M32 14c10 0 16 8 16 20l4 10H12l4-10c0-12 6-20 16-20Z" fill="#d9a441"/>' +
    '<path d="M32 14c10 0 16 8 16 20l2 5H32Z" fill="#f2cd7e" opacity=".65"/>' +
    '<circle cx="32" cy="52" r="6" fill="#8a5f14"/>',
  sword: '<path d="M46 6 22 34l6 6L52 14l4-8Z" fill="#dfe9ec"/>' +
    '<path d="M18 34l12 12-6 6-12-12Z" fill="#d9a441"/>' +
    '<path d="M12 46l8 8-6 6-8-8Z" fill="#8a5f14"/>',
  shield: '<path d="M32 5l20 7v16c0 14-9 24-20 30C21 52 12 42 12 28V12Z" fill="#1d7a8c"/>' +
    '<path d="M32 11l14 5v12c0 10-6 18-14 22Z" fill="#57b7c9"/>',
  heart: '<path d="M32 56S10 40 10 24c0-8 6-14 12-14 5 0 8 3 10 6 2-3 5-6 10-6 6 0 12 6 12 14 0 16-22 32-22 32Z" fill="#e14b4b"/>',
  coin: '<circle cx="32" cy="32" r="24" fill="#d9a441"/><circle cx="32" cy="32" r="18" fill="#f2cd7e"/>' +
    '<path d="M32 20v24M24 27c2-3 14-3 16 0M24 38c2 3 14 3 16 0" stroke="#8a5f14" stroke-width="4" fill="none" stroke-linecap="round"/>',
  wave: '<path d="M6 40c8-12 16-12 24 0s16 12 28 0v14c-12 10-20 10-28 0s-16-10-24 0Z" fill="#2e9db8"/>' +
    '<path d="M10 26c8-10 15-10 22 0" stroke="#bfe8dd" stroke-width="6" fill="none" stroke-linecap="round"/>',
  gear: '<path d="M32 8l4 8 9-3 1 9 9 2-3 9 7 6-7 6 3 9-9 2-1 9-9-3-4 8-4-8-9 3-1-9-9-2 3-9-7-6 7-6-3-9 9-2 1-9 9 3Z" fill="#c8d6da"/>' +
    '<circle cx="32" cy="36" r="9" fill="#0a3442"/>',
  flame: '<path d="M32 4c4 14 18 20 18 36a18 18 0 1 1-36 0c0-10 6-15 10-22 2 5 5 8 8 9-2-8-2-16 0-23Z" fill="#ff7a59"/>' +
    '<path d="M32 30c3 7 9 10 9 17a9 9 0 1 1-18 0c0-7 6-10 9-17Z" fill="#ffd23c"/>',
  star: '<path d="M32 5l7 18 19 1-15 12 5 19-16-11-16 11 5-19L6 24l19-1Z" fill="#f2cd7e"/>',
  drop: '<path d="M32 5c8 14 16 24 16 34a16 16 0 1 1-32 0c0-10 8-20 16-34Z" fill="#57b7c9"/>',
  anchor: '<circle cx="32" cy="13" r="7" fill="none" stroke="#d9a441" stroke-width="6"/>' +
    '<path d="M32 20v32M14 34c0 12 8 20 18 20s18-8 18-20M14 34l-5 9m5-9 9 3M50 34l5 9m-5-9-9 3" ' +
    'stroke="#d9a441" stroke-width="6" fill="none" stroke-linecap="round"/>',
  key: '<circle cx="22" cy="32" r="14" fill="none" stroke="#f2cd7e" stroke-width="8"/>' +
    '<path d="M34 32h24M50 32v12M58 32v8" stroke="#f2cd7e" stroke-width="8" stroke-linecap="round"/>',
  moon: '<path d="M44 6a26 26 0 1 0 14 40A30 30 0 0 1 44 6Z" fill="#bfe8dd"/>',
  skull: '<path d="M32 6a22 20 0 0 1 22 20c0 9-5 14-10 17v9H20v-9C15 40 10 35 10 26A22 20 0 0 1 32 6Z" fill="#e8e2d2"/>' +
    '<circle cx="23" cy="28" r="6" fill="#10222a"/><circle cx="41" cy="28" r="6" fill="#10222a"/>' +
    '<path d="M28 44v8M36 44v8" stroke="#10222a" stroke-width="4"/>',
  chest: '<path d="M8 28a24 16 0 0 1 48 0Z" fill="#8a5f14"/><rect x="8" y="28" width="48" height="26" rx="4" fill="#b07d24"/>' +
    '<rect x="8" y="34" width="48" height="6" fill="#6e4a0e"/><rect x="27" y="24" width="10" height="16" rx="3" fill="#f2cd7e"/>',
  shop: '<path d="M10 26l4-16h36l4 16a9 9 0 0 1-18 0 9 9 0 0 1-18 0 9 9 0 0 1-8 0Z" fill="#ff7a59"/>' +
    '<path d="M16 40h32v16H16Z" fill="#f6e7c4"/><rect x="27" y="44" width="10" height="12" fill="#8a5f14"/>',
  rest: '<path d="M14 54c4-16 12-26 18-34 6 8 14 18 18 34Z" fill="#14616e"/>' +
    '<path d="M32 8v14M24 14l8 8 8-8" stroke="#f2cd7e" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="32" cy="44" r="6" fill="#ffd23c"/>',
  bolt: '<path d="M38 4 14 38h14l-4 22L50 24H35Z" fill="#ffd23c"/>',
  eye: '<path d="M4 32c8-14 18-20 28-20s20 6 28 20c-8 14-18 20-28 20S12 46 4 32Z" fill="#e8f6f0"/>' +
    '<circle cx="32" cy="32" r="11" fill="#14616e"/><circle cx="32" cy="32" r="5" fill="#10222a"/>',
  deck: '<rect x="14" y="10" width="36" height="48" rx="6" fill="#0e4a5a" stroke="#d9a441" stroke-width="3"/>' +
    '<path d="M32 20c6 0 10 5 10 12l3 6H19l3-6c0-7 4-12 10-12Z" fill="#d9a441"/><circle cx="32" cy="44" r="4" fill="#f2cd7e"/>',
};
const icon = (name) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + (ICONS[name] || ICONS.star) + "</svg>";

// ------------------------------------------------------------------ cards
// kind drives the card-art colour; fn applies the effect in combat.
const CARDS = {
  toll:      { name: "Toll the Bell", cost: 1, type: "ATTACK", icon: "bell", rarity: "starter",
               text: "Deal <b>7</b> damage.", upText: "Deal <b>10</b> damage.", dmg: 7, upDmg: 10 },
  brace:     { name: "Brass Brace", cost: 1, type: "SKILL", icon: "shield", rarity: "starter",
               text: "Gain <b>6</b> Block.", upText: "Gain <b>9</b> Block.", block: 6, upBlock: 9 },
  deepchime: { name: "Deep Chime", cost: 2, type: "ATTACK", icon: "wave", rarity: "starter",
               text: "Deal <b>13</b> damage.", upText: "Deal <b>18</b> damage.", dmg: 13, upDmg: 18 },
  rivet:     { name: "Rivet Shot", cost: 1, type: "ATTACK", icon: "bolt", rarity: "common",
               text: "Deal <b>8</b> damage. Gain <b>2</b> Block.", upText: "Deal <b>11</b> damage. Gain <b>3</b> Block.",
               dmg: 8, upDmg: 11, block: 2, upBlock: 3 },
  undertow:  { name: "Undertow", cost: 1, type: "ATTACK", icon: "wave", rarity: "common",
               text: "Deal <b>6</b> damage. Apply <b>1 Weak</b>.", upText: "Deal <b>8</b> damage. Apply <b>2 Weak</b>.",
               dmg: 6, upDmg: 8, weak: 1, upWeak: 2 },
  lantern:   { name: "Lantern Guard", cost: 1, type: "SKILL", icon: "flame", rarity: "common",
               text: "Gain <b>8</b> Block.", upText: "Gain <b>12</b> Block.", block: 8, upBlock: 12 },
  quickpeal: { name: "Quick Peal", cost: 0, type: "ATTACK", icon: "bell", rarity: "common",
               text: "Deal <b>4</b> damage. Exhaust.", upText: "Deal <b>7</b> damage. Exhaust.",
               dmg: 4, upDmg: 7, exhaust: true },
  spring:    { name: "Return Spring", cost: 1, type: "SKILL", icon: "gear", rarity: "common",
               text: "Gain <b>5</b> Block. Draw <b>1</b> card.", upText: "Gain <b>8</b> Block. Draw <b>1</b> card.",
               block: 5, upBlock: 8, draw: 1 },
  doubletoll:{ name: "Double Toll", cost: 2, type: "ATTACK", icon: "bell", rarity: "common",
               text: "Deal <b>7</b> damage <b>twice</b>.", upText: "Deal <b>10</b> damage <b>twice</b>.",
               dmg: 7, upDmg: 10, hits: 2 },
  saltcut:   { name: "Salt Cut", cost: 1, type: "ATTACK", icon: "sword", rarity: "common",
               text: "Deal <b>6</b> damage. Apply <b>1 Vulnerable</b>.",
               upText: "Deal <b>9</b> damage. Apply <b>1 Vulnerable</b>.",
               dmg: 6, upDmg: 9, vuln: 1 },
  tidepool:  { name: "Tidepool", cost: 1, type: "SKILL", icon: "drop", rarity: "uncommon",
               text: "Draw <b>2</b> cards.", upText: "Draw <b>3</b> cards.", draw: 2, upDraw: 3 },
  borrowed:  { name: "Borrowed Spark", cost: 0, type: "SKILL", icon: "bolt", rarity: "uncommon",
               text: "Lose <b>2 HP</b>. Gain <b>1 Energy</b>. Exhaust.",
               upText: "Gain <b>1 Energy</b>. Exhaust.", energy: 1, selfDmg: 2, upSelfDmg: 0, exhaust: true },
  counter:   { name: "Counterweight", cost: 2, type: "SKILL", icon: "anchor", rarity: "uncommon",
               text: "Gain <b>13</b> Block. Next Attack deals <b>+6</b>.",
               upText: "Gain <b>17</b> Block. Next Attack deals <b>+8</b>.",
               block: 13, upBlock: 17, nextBonus: 6, upNextBonus: 8 },
  barnacle:  { name: "Barnacle Hex", cost: 1, type: "SKILL", icon: "eye", rarity: "uncommon",
               text: "Apply <b>4 Poison</b>.", upText: "Apply <b>7 Poison</b>.", poison: 4, upPoison: 7 },
  stormbell: { name: "Storm Bell", cost: 2, type: "ATTACK", icon: "bolt", rarity: "uncommon",
               text: "Deal <b>9</b> damage to <b>ALL</b> enemies.",
               upText: "Deal <b>13</b> damage to <b>ALL</b> enemies.", dmg: 9, upDmg: 13, all: true },
  anchorfall:{ name: "Anchorfall", cost: 3, type: "ATTACK", icon: "anchor", rarity: "rare",
               text: "Deal <b>24</b> damage.", upText: "Deal <b>32</b> damage.", dmg: 24, upDmg: 32 },
  flywheel:  { name: "Flywheel Heart", cost: 1, type: "POWER", icon: "gear", rarity: "rare",
               text: "Every <b>3rd</b> Attack: draw <b>1</b>, gain <b>1 Energy</b>. Exhaust.",
               upText: "Every <b>3rd</b> Attack: draw <b>1</b>, gain <b>1 Energy</b>. Exhaust.",
               power: "flywheel", exhaust: true },
  secondwind:{ name: "Second Wind", cost: 1, type: "SKILL", icon: "heart", rarity: "rare",
               text: "Heal <b>7 HP</b>. Gain <b>5</b> Block. Exhaust.",
               upText: "Heal <b>11 HP</b>. Gain <b>7</b> Block. Exhaust.",
               heal: 7, upHeal: 11, block: 5, upBlock: 7, exhaust: true },
  finaltoll: { name: "The Final Toll", cost: 2, type: "ATTACK", icon: "bell", rarity: "rare",
               text: "Deal <b>20</b> damage. If it kills, heal <b>6 HP</b>. Exhaust.",
               upText: "Deal <b>27</b> damage. If it kills, heal <b>8 HP</b>. Exhaust.",
               dmg: 20, upDmg: 27, killHeal: 6, upKillHeal: 8, exhaust: true },
  gilded:    { name: "Gilded Roster", cost: 1, type: "SKILL", icon: "key", rarity: "uncommon",
               text: "Gain <b>18</b> brass. Gain <b>4</b> Block. Exhaust.",
               upText: "Gain <b>28</b> brass. Gain <b>6</b> Block. Exhaust.",
               gold: 18, upGold: 28, block: 4, upBlock: 6, exhaust: true },
};
const REWARD_POOL = Object.keys(CARDS).filter((k) => CARDS[k].rarity !== "starter");
const ART_BG = {
  bell: "linear-gradient(160deg,#7a4d10,#d9a441 60%,#f2cd7e)",
  sword: "linear-gradient(160deg,#33454e,#7d97a3 60%,#dfe9ec)",
  shield: "linear-gradient(160deg,#0d3d49,#1d7a8c 60%,#57b7c9)",
  wave: "linear-gradient(160deg,#0a3442,#14616e 55%,#2e9db8)",
  bolt: "linear-gradient(160deg,#6e4a0e,#c47f12 55%,#ffd23c)",
  flame: "linear-gradient(160deg,#5a1f10,#b3541e 55%,#ff7a59)",
  gear: "linear-gradient(160deg,#2c3a40,#5d737c 60%,#c8d6da)",
  anchor: "linear-gradient(160deg,#3a2c10,#8a5f14 60%,#d9a441)",
  drop: "linear-gradient(160deg,#0d3d49,#1d7a8c 60%,#bfe8dd)",
  eye: "linear-gradient(160deg,#33204d,#7a4ba3 60%,#c9a7ff)",
  heart: "linear-gradient(160deg,#5a1420,#b03a5b 60%,#ff8aa5)",
  key: "linear-gradient(160deg,#4d3a08,#a87c1e 60%,#f2cd7e)",
};
const mkCard = (id, up) => ({ id, up: !!up, uid: 0 });
let uidSeq = 1;
const freshCard = (id, up) => ({ id, up: !!up, uid: uidSeq++ });
const cardDef = (c) => CARDS[c.id];
const cardName = (c) => CARDS[c.id].name + (c.up ? "+" : "");

// ------------------------------------------------------------------ relics
const RELICS = {
  bellrope: { name: "Bell Rope", icon: "bell", text: "Start each combat with 8 Block." },
  sparekey: { name: "Spare Winding Key", icon: "key", text: "Draw 2 extra cards on turn 1." },
  ironclap: { name: "Iron Clapper", icon: "gear", text: "Every 3rd Attack deals +4 damage." },
  saltrose: { name: "Salt Rose", icon: "heart", text: "Heal 4 HP after each combat." },
  tidecell: { name: "Tide Cell", icon: "bolt", text: "+1 Energy on turn 1." },
  deeppurse:{ name: "Deep Purse", icon: "coin", text: "Enemies drop +8 brass." },
  gullfeather:{ name: "Gull Feather", icon: "star", text: "Resting heals +10 HP." },
  glassfloat:{ name: "Glass Float", icon: "drop", text: "First time you would die, survive at 1 HP." },
};

// ------------------------------------------------------------------ enemies
const ENEMIES = {
  crab:   { name: "Gearclaw Crab", art: "crab", hp: [30, 36],
            moves: [{ k: "atk", v: 7 }, { k: "block", v: 6 }, { k: "atk", v: 10 }] },
  eel:    { name: "Copper Eel", art: "eel", hp: [26, 32],
            moves: [{ k: "atk", v: 6 }, { k: "atk", v: 6 }, { k: "buff", v: 2 }] },
  angler: { name: "Lantern Angler", art: "angler", hp: [34, 42],
            moves: [{ k: "atk", v: 9 }, { k: "weak" }, { k: "atk", v: 12 }] },
  jelly:  { name: "Chime Jelly", art: "jelly", hp: [24, 30],
            moves: [{ k: "block", v: 8 }, { k: "atk", v: 8 }, { k: "atk", v: 5, hits: 2 }] },
  tortoise:{ name: "Boiler Tortoise", art: "tortoise", hp: [52, 62],
            moves: [{ k: "block", v: 12 }, { k: "atk", v: 13 }, { k: "atk", v: 9 }] },
  siren:  { name: "Siren Automaton", art: "siren", hp: [58, 68],
            moves: [{ k: "weak" }, { k: "atk", v: 14 }, { k: "buff", v: 3 }] },
  boss:   { name: "The Clockwork Leviathan", art: "boss", hp: [168, 168],
            moves: [{ k: "atk", v: 13 }, { k: "block", v: 14 }, { k: "atk", v: 9, hits: 2 },
                    { k: "buff", v: 2 }, { k: "atk", v: 21 }] },
};
const ELITES = ["tortoise", "siren"];
const NORMALS_EARLY = ["crab", "eel", "jelly"];
const NORMALS_LATE = ["angler", "crab", "eel", "jelly", "angler"];

// ------------------------------------------------------------------ art
// Flat vector portraits, drawn in code: the keeper and the drowned beasts.
function keeperArt(w) {
  return '<svg width="' + w + '" height="' + Math.round(w * 1.18) + '" viewBox="0 0 220 260">' +
    '<ellipse cx="110" cy="246" rx="74" ry="12" fill="rgba(0,0,0,.35)"/>' +
    '<path d="M62 246c0-64 8-104 20-132h56c12 28 20 68 20 132Z" fill="#0e4a5a"/>' +
    '<path d="M62 246c0-64 8-104 20-132h28v132Z" fill="#14616e"/>' +
    '<path d="M82 114h56l6 26H76Z" fill="#d9a441"/>' +
    '<circle cx="110" cy="82" r="36" fill="#f0c297"/>' +
    '<path d="M72 66c2-30 20-46 38-46s36 16 38 46l10 6H62Z" fill="#8a5f14"/>' +
    '<rect x="58" y="68" width="104" height="10" rx="5" fill="#6e4a0e"/>' +
    '<circle cx="110" cy="40" r="9" fill="#f2cd7e"/>' +
    '<path d="M88 104c8 13 36 13 44 0l-3 24c-11 7-27 7-38 0Z" fill="#e8e2d2"/>' +
    '<circle cx="96" cy="88" r="4.5" fill="#10222a"/><circle cx="124" cy="88" r="4.5" fill="#10222a"/>' +
    '<path d="M150 128c26 4 40 20 42 44l-16 4c-4-18-14-30-30-36Z" fill="#0e4a5a"/>' +
    '<path d="M176 168h10v26h-10Z" fill="#6e4a0e"/>' +
    '<circle cx="181" cy="208" r="24" fill="#ffd23c" opacity=".28"/>' +
    '<path d="M168 192h26l4 30h-34Z" fill="#2c3a40"/>' +
    '<rect x="173" y="197" width="16" height="20" rx="3" fill="#ffd23c"/>' +
    '<path d="M70 128C48 134 36 152 34 176l16 3c3-17 12-29 26-35Z" fill="#0e4a5a"/>' +
    '<circle cx="42" cy="184" r="11" fill="#f0c297"/>' +
    '<path d="M96 150h28v34H96Z" fill="#f6e7c4" stroke="#8a5f14" stroke-width="3"/>' +
    '<path d="M110 156c6 0 10 5 10 11l3 5h-26l3-5c0-6 4-11 10-11Z" fill="#d9a441"/></svg>';
}
function gearSvg(cx, cy, r, fill) {
  let teeth = "";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    teeth += '<rect x="' + (cx - r * 0.16) + '" y="' + (cy - r * 1.22) + '" width="' + r * 0.32 +
      '" height="' + r * 0.42 + '" rx="' + r * 0.08 + '" fill="' + fill +
      '" transform="rotate(' + (a * 180 / Math.PI) + " " + cx + " " + cy + ')"/>';
  }
  return teeth + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * 0.42 + '" fill="#0a3442"/>';
}
function enemyArt(kind, w) {
  const h = Math.round(w * 0.92);
  const open = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 260 240">';
  const shadow = '<ellipse cx="130" cy="224" rx="92" ry="13" fill="rgba(0,0,0,.35)"/>';
  if (kind === "crab") return open + shadow +
    '<path d="M52 150 18 196M66 168 40 214M208 150l34 46M194 168l26 46" stroke="#b3541e" stroke-width="15" stroke-linecap="round"/>' +
    '<ellipse cx="130" cy="140" rx="86" ry="62" fill="#d95f33"/><ellipse cx="130" cy="122" rx="70" ry="44" fill="#ff7a59"/>' +
    gearSvg(130, 118, 34, "#d9a441") +
    '<path d="M46 96C22 84 8 62 14 40c20-4 38 8 44 30Z" fill="#ff7a59"/><path d="M214 96c24-12 38-34 32-56-20-4-38 8-44 30Z" fill="#ff7a59"/>' +
    '<path d="M104 84V52M156 84V52" stroke="#b3541e" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="104" cy="46" r="15" fill="#fff"/><circle cx="156" cy="46" r="15" fill="#fff"/>' +
    '<circle cx="104" cy="48" r="7" fill="#10222a"/><circle cx="156" cy="48" r="7" fill="#10222a"/>' +
    '<path d="M104 178c14 10 38 10 52 0" stroke="#7a2d08" stroke-width="7" fill="none" stroke-linecap="round"/></svg>';
  if (kind === "eel") return open + shadow +
    '<path d="M30 190c50-70 90 10 130-40 26-32 14-66-14-84" fill="none" stroke="#b87333" stroke-width="42" stroke-linecap="round"/>' +
    '<path d="M30 190c50-70 90 10 130-40 26-32 14-66-14-84" fill="none" stroke="#e09a52" stroke-width="26" stroke-linecap="round"/>' +
    gearSvg(96, 150, 24, "#8a5f14") + gearSvg(168, 92, 19, "#8a5f14") +
    '<circle cx="146" cy="58" r="30" fill="#e09a52"/>' +
    '<path d="M168 44l44 10-40 16Z" fill="#f6e7c4"/><path d="M182 52l4 12M196 56l3 10" stroke="#b3541e" stroke-width="4"/>' +
    '<circle cx="140" cy="50" r="8" fill="#10222a"/><circle cx="143" cy="47" r="3" fill="#fff"/>' +
    '<path d="M118 34l-16-22 30 6ZM96 128l-30-8 22 22Z" fill="#57b7c9"/></svg>';
  if (kind === "angler") return open + shadow +
    '<ellipse cx="126" cy="142" rx="92" ry="70" fill="#2c4a63"/><ellipse cx="110" cy="128" rx="66" ry="48" fill="#3d6584"/>' +
    '<path d="M196 110l52-34-8 58 8 52-52-38Z" fill="#2c4a63"/>' +
    '<path d="M84 78C84 44 108 26 138 22" fill="none" stroke="#8a5f14" stroke-width="8" stroke-linecap="round"/>' +
    '<circle cx="146" cy="24" r="26" fill="#ffd23c" opacity=".3"/><circle cx="146" cy="24" r="13" fill="#ffd23c"/>' +
    '<path d="M40 150c24 22 62 26 96 10l-8 22c-34 10-68 0-92-18Z" fill="#f6e7c4"/>' +
    '<path d="M56 158l6 20M82 166l5 20M108 168l4 18M132 164l3 16" stroke="#10222a" stroke-width="5"/>' +
    '<circle cx="78" cy="112" r="12" fill="#ffd23c"/><circle cx="78" cy="112" r="6" fill="#10222a"/>' +
    gearSvg(168, 150, 22, "#d9a441") + '</svg>';
  if (kind === "jelly") return open + shadow +
    '<path d="M62 128c0-58 30-92 68-92s68 34 68 92c-22-14-34 8-52-4-14-9-20-9-32 0-18 12-30-10-52 4Z" fill="#9a7bff"/>' +
    '<path d="M84 110c2-40 20-62 46-66-30 14-42 38-44 66Z" fill="#c9a7ff"/>' +
    '<path d="M78 132c-8 34 10 48 2 82M112 138c-6 30 8 44 2 74M148 138c6 30-8 44-2 74M182 132c8 34-10 48-2 82" ' +
    'stroke="#c9a7ff" stroke-width="11" fill="none" stroke-linecap="round"/>' +
    gearSvg(130, 92, 26, "#f2cd7e") +
    '<circle cx="104" cy="116" r="7" fill="#2a1650"/><circle cx="156" cy="116" r="7" fill="#2a1650"/>' +
    '<path d="M114 128c10 7 22 7 32 0" stroke="#2a1650" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';
  if (kind === "tortoise") return open + shadow +
    '<path d="M56 196h34v22H56ZM170 196h34v22h-34Z" fill="#5d737c"/>' +
    '<path d="M34 196c0-74 42-118 96-118s96 44 96 118Z" fill="#3f6b4f"/>' +
    '<path d="M58 188c4-54 34-88 72-88s68 34 72 88Z" fill="#57a06e"/>' +
    gearSvg(130, 128, 40, "#8a5f14") + gearSvg(74, 158, 20, "#d9a441") + gearSvg(188, 158, 20, "#d9a441") +
    '<rect x="118" y="34" width="24" height="42" rx="6" fill="#5d737c"/><ellipse cx="130" cy="32" rx="22" ry="9" fill="#8fa5ad"/>' +
    '<circle cx="130" cy="18" r="10" fill="#e8f6f0" opacity=".75"/><circle cx="148" cy="8" r="7" fill="#e8f6f0" opacity=".55"/>' +
    '<circle cx="38" cy="160" r="24" fill="#7ab98a"/><circle cx="32" cy="154" r="6" fill="#10222a"/>' +
    '<path d="M16 172c8 6 18 6 26 0" stroke="#23402c" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';
  if (kind === "siren") return open + shadow +
    '<path d="M96 236c6-52 20-84 34-104 14 20 28 52 34 104Z" fill="#1d7a8c"/>' +
    '<path d="M104 236c8-34 18-58 26-72 8 14 18 38 26 72Z" fill="#57b7c9"/>' +
    '<path d="M130 236l-34 0 20-26ZM130 236l34 0-20-26Z" fill="#14616e"/>' +
    '<path d="M98 140c-30-6-48-26-52-52l16-6c6 20 20 34 40 40ZM162 140c30-6 48-26 52-52l-16-6c-6 20-20 34-40 40Z" fill="#f0c297"/>' +
    '<circle cx="130" cy="92" r="40" fill="#f0c297"/>' +
    '<path d="M88 92c-4-44 18-70 42-70s46 26 42 70c-8-26-14-40-20-52-14 10-30 10-44 0-6 12-12 26-20 52Z" fill="#2e9db8"/>' +
    gearSvg(130, 34, 17, "#d9a441") +
    '<circle cx="114" cy="94" r="5" fill="#10222a"/><circle cx="146" cy="94" r="5" fill="#10222a"/>' +
    '<path d="M116 114c9 7 19 7 28 0" stroke="#b03a5b" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="130" cy="146" r="13" fill="#ffd23c"/><path d="M130 132v-12" stroke="#8a5f14" stroke-width="5"/></svg>';
  // boss: the Clockwork Leviathan
  return open + shadow +
    '<path d="M20 210c44-26 66-64 60-112M240 210c-44-26-66-64-60-112" fill="none" stroke="#47182a" stroke-width="30" stroke-linecap="round"/>' +
    '<ellipse cx="130" cy="138" rx="98" ry="84" fill="#5a2438"/><ellipse cx="130" cy="122" rx="78" ry="64" fill="#7a3550"/>' +
    '<circle cx="130" cy="118" r="52" fill="#f6e7c4"/><circle cx="130" cy="118" r="52" fill="none" stroke="#8a5f14" stroke-width="8"/>' +
    '<path d="M130 78v40l28 18" stroke="#10222a" stroke-width="9" fill="none" stroke-linecap="round"/>' +
    '<circle cx="130" cy="118" r="9" fill="#b03a5b"/>' +
    '<path d="M130 72v12M130 152v12M84 118h12M164 118h12" stroke="#8a5f14" stroke-width="7" stroke-linecap="round"/>' +
    gearSvg(48, 70, 26, "#d9a441") + gearSvg(212, 70, 26, "#d9a441") +
    '<circle cx="76" cy="52" r="11" fill="#ffd23c"/><circle cx="184" cy="52" r="11" fill="#ffd23c"/>' +
    '<circle cx="76" cy="52" r="5" fill="#10222a"/><circle cx="184" cy="52" r="5" fill="#10222a"/>' +
    '<path d="M74 196c34 20 78 20 112 0l-10 24c-30 12-62 12-92 0Z" fill="#f6e7c4"/>' +
    '<path d="M96 204l5 16M122 210l4 16M148 210l4 16M170 204l4 14" stroke="#10222a" stroke-width="5"/></svg>';
}

// ------------------------------------------------------------------ audio
let audioCtx = null, soundOn = true;
function beep(freq, dur, type, gain, slideTo) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* audio is a garnish, never a blocker */ }
}
const sfx = {
  card: () => { beep(660, 0.16, "triangle", 0.1, 990); },
  hit: () => { beep(180, 0.2, "sawtooth", 0.1, 70); beep(1200, 0.12, "sine", 0.06); },
  block: () => { beep(320, 0.18, "square", 0.05, 240); },
  hurt: () => { beep(140, 0.3, "sawtooth", 0.12, 60); },
  coin: () => { beep(1320, 0.12, "sine", 0.09); setTimeout(() => beep(1760, 0.16, "sine", 0.09), 80); },
  bell: () => { beep(880, 0.7, "sine", 0.13); beep(1320, 0.5, "sine", 0.06); beep(440, 0.8, "sine", 0.08); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.4, "triangle", 0.11), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.45, "triangle", 0.11), i * 170)),
};

// ------------------------------------------------------------------ sea backdrop
function drawSea() {
  const cv = $("#sea"), ctx = cv.getContext("2d");
  const rng = mulberry32(777);
  const sky = ctx.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, "#0d4658"); sky.addColorStop(0.5, "#08303f"); sky.addColorStop(1, "#041c26");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1600, 900);
  // moon + god rays through the water
  const moon = ctx.createRadialGradient(1075, 118, 10, 1075, 118, 260);
  moon.addColorStop(0, "rgba(255,243,196,.85)"); moon.addColorStop(0.25, "rgba(242,205,126,.28)");
  moon.addColorStop(1, "rgba(242,205,126,0)");
  ctx.fillStyle = moon; ctx.fillRect(780, 0, 580, 460);
  ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(1075, 118, 42, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(191,232,221,.07)";
  for (let i = 0; i < 6; i++) {
    const x = 180 + i * 240 + rng() * 80;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 260, 900); ctx.lineTo(x + 40, 900); ctx.closePath(); ctx.fill();
  }
  // the drowned lighthouse, far left
  ctx.fillStyle = "rgba(6,34,43,.85)";
  ctx.beginPath(); ctx.moveTo(96, 900); ctx.lineTo(122, 300); ctx.lineTo(196, 300);
  ctx.lineTo(222, 900); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(217,164,65,.5)";
  ctx.fillRect(118, 420, 82, 26); ctx.fillRect(112, 580, 94, 26);
  ctx.fillStyle = "rgba(255,210,60,.9)"; ctx.fillRect(138, 252, 42, 42);
  ctx.beginPath(); ctx.moveTo(126, 252); ctx.lineTo(159, 214); ctx.lineTo(192, 252);
  ctx.closePath(); ctx.fillStyle = "rgba(6,34,43,.9)"; ctx.fill();
  const beam = ctx.createLinearGradient(180, 270, 900, 420);
  beam.addColorStop(0, "rgba(255,220,120,.34)"); beam.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(180, 258); ctx.lineTo(980, 380);
  ctx.lineTo(980, 520); ctx.lineTo(180, 290); ctx.closePath(); ctx.fill();
  // distant clock towers and rocks
  ctx.fillStyle = "rgba(8,44,56,.75)";
  [[1240, 520, 90], [1400, 440, 120], [1130, 620, 70]].forEach(([x, y, w]) => {
    ctx.fillRect(x, y, w, 900 - y);
    ctx.beginPath(); ctx.arc(x + w / 2, y + 60, w * 0.3, 0, 7);
    ctx.fillStyle = "rgba(246,231,196,.16)"; ctx.fill();
    ctx.fillStyle = "rgba(8,44,56,.75)";
  });
  // kelp silhouettes + bubbles + floor
  ctx.strokeStyle = "rgba(20,97,110,.65)"; ctx.lineWidth = 9; ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = rng() * 1600, hgt = 90 + rng() * 190, sway = (rng() - 0.5) * 70;
    ctx.beginPath(); ctx.moveTo(x, 900);
    ctx.quadraticCurveTo(x + sway, 900 - hgt * 0.6, x + sway * 1.6, 900 - hgt); ctx.stroke();
  }
  ctx.fillStyle = "rgba(191,232,221,.5)";
  for (let i = 0; i < 90; i++) {
    ctx.beginPath(); ctx.arc(rng() * 1600, rng() * 860, 1.5 + rng() * 3.5, 0, 7); ctx.fill();
  }
  const floor = ctx.createLinearGradient(0, 760, 0, 900);
  floor.addColorStop(0, "rgba(4,28,38,0)"); floor.addColorStop(1, "rgba(3,18,24,.92)");
  ctx.fillStyle = floor; ctx.fillRect(0, 760, 1600, 140);
}

// ------------------------------------------------------------------ run state
const ROWS = 11;               // chart rows before the boss room
let G = null;                  // the whole run
let combat = null;             // the current fight, when in one
let screen = "title";
let selectedCard = -1;         // hand index awaiting a target
let busy = false;              // animation lock
let shotMode = null;

function newRun(seed) {
  uidSeq = 1;
  const rng = mulberry32(seed);
  G = {
    seed, rng, hp: 72, maxHp: 72, gold: 45,
    deck: ["toll", "toll", "toll", "toll", "brace", "brace", "brace", "brace",
           "deepchime", "lantern"].map((id) => freshCard(id)),
    relics: [], map: genMap(rng), node: null, floor: 0,
    kills: 0, cardsPlayed: 0, turns: 0, glassUsed: false, over: false,
  };
  combat = null; selectedCard = -1; busy = false;
  return G;
}

// A branching chart: ROWS rows of rooms, edges to the row above, one boss.
// Every path is walkable start-to-boss by construction (edges only forward,
// each node keeps at least one parent and one child).
function genMap(rng) {
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const n = r === 0 ? 3 : 3 + Math.floor(rng() * 2);   // 3-4 rooms per row
    const row = [];
    for (let i = 0; i < n; i++) {
      row.push({ row: r, col: i, cols: n, type: "combat", next: [], done: false,
                 x: 0, y: 0 });
    }
    rows.push(row);
  }
  const boss = { row: ROWS, col: 0, cols: 1, type: "boss", next: [], done: false, x: 0, y: 0 };
  for (let r = 0; r < ROWS; r++) {
    const cur = rows[r], nxt = r + 1 < ROWS ? rows[r + 1] : [boss];
    cur.forEach((node, i) => {
      const frac = cur.length === 1 ? 0.5 : i / (cur.length - 1);
      const near = nxt.map((m, j) => [Math.abs((nxt.length === 1 ? 0.5 : j / (nxt.length - 1)) - frac), j])
                      .sort((a, b) => a[0] - b[0]);
      node.next.push(near[0][1]);
      if (nxt.length > 1 && rng() < 0.55 && near[1][0] < 0.55) node.next.push(near[1][1]);
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    });
    // guarantee every room above has a parent
    nxt.forEach((m, j) => {
      if (!cur.some((node) => node.next.includes(j))) {
        cur[Math.floor(rng() * cur.length)].next.push(j);
      }
    });
  }
  // room types: a fair spread, elites late, rest before the boss
  rows.forEach((row, r) => row.forEach((node) => {
    const roll = rng();
    if (r === ROWS - 1) node.type = roll < 0.55 ? "rest" : "shop";
    else if (r >= 4 && roll < 0.11) node.type = "elite";
    else if (r >= 2 && roll < 0.27) node.type = "rest";
    else if (r >= 2 && roll < 0.40) node.type = "shop";
    else if (r >= 3 && roll < 0.49) node.type = "treasure";
    else node.type = "combat";
  }));
  rows[0].forEach((n) => { n.type = "combat"; });
  if (!rows.flat().some((n) => n.type === "elite")) rows[6][0].type = "elite";
  if (!rows.flat().some((n) => n.type === "treasure")) rows[5][rows[5].length - 1].type = "treasure";
  return { rows, boss };
}
function nodeAt(r, c) { return r >= ROWS ? G.map.boss : G.map.rows[r][c]; }
function reachableNodes() {
  if (!G.node) return G.map.rows[0];
  return G.node.next.map((c) => nodeAt(G.node.row + 1, c));
}
const hasRelic = (id) => G.relics.includes(id);
function gainRelic(id) { if (!hasRelic(id)) G.relics.push(id); }
function randomRelic() {
  const left = Object.keys(RELICS).filter((r) => !hasRelic(r));
  if (!left.length) return null;
  const id = left[Math.floor(G.rng() * left.length)];
  gainRelic(id); return id;
}
function rollRewards(n) {
  const out = [], seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < 80) {
    const roll = G.rng();
    const rarity = roll < 0.58 ? "common" : roll < 0.88 ? "uncommon" : "rare";
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = pool[Math.floor(G.rng() * pool.length)];
    seen.add(id); out.push(freshCard(id));
  }
  return out;
}

// ------------------------------------------------------------------ combat
function startCombat(kind) {
  const floor = G.floor;
  let kinds;
  if (kind === "boss") kinds = ["boss"];
  else if (kind === "elite") kinds = [ELITES[Math.floor(G.rng() * ELITES.length)]];
  else if (floor <= 2) kinds = [NORMALS_EARLY[Math.floor(G.rng() * NORMALS_EARLY.length)]];
  else if (floor <= 5) {
    kinds = [NORMALS_LATE[Math.floor(G.rng() * NORMALS_LATE.length)]];
    if (G.rng() < 0.45) kinds.push(NORMALS_EARLY[Math.floor(G.rng() * NORMALS_EARLY.length)]);
  } else {
    kinds = [NORMALS_LATE[Math.floor(G.rng() * NORMALS_LATE.length)],
             NORMALS_LATE[Math.floor(G.rng() * NORMALS_LATE.length)]];
    if (G.rng() < 0.3) kinds.push("jelly");
  }
  const scale = kind === "boss" ? 1 : 1 + Math.max(0, floor - 3) * 0.055;
  const enemies = kinds.map((id, i) => {
    const def = ENEMIES[id];
    const hp = Math.round((def.hp[0] + G.rng() * (def.hp[1] - def.hp[0])) * scale);
    return { id, def, name: def.name, hp, maxHp: hp, block: 0, str: 0,
             weak: 0, vuln: 0, poison: 0, moveIdx: Math.floor(G.rng() * def.moves.length),
             idx: i, dead: false };
  });
  combat = {
    kind, enemies, turn: 0, energy: 3, maxEnergy: 3, block: 0, weak: 0,
    draw: shuffle(G.deck.map((c) => ({ ...c }))), hand: [], discard: [], exhaust: [],
    attacksPlayed: 0, nextBonus: 0, flywheel: false, over: false,
  };
  if (hasRelic("bellrope")) combat.block += 8;
  screen = "combat";
  renderAll();
  banner(kind === "boss" ? "THE CLOCKWORK LEVIATHAN" : kind === "elite" ? "ELITE!" : "RING THE BELL!");
  sfx.bell();
  setTimeout(() => { if (combat && !combat.over) startTurn(); }, shotMode ? 60 : 650);
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(G.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) return;
    if (!combat.draw.length) {
      if (!combat.discard.length) return;
      combat.draw = shuffle(combat.discard); combat.discard = [];
      toast("Discard shuffled back into the deck");
    }
    combat.hand.push(combat.draw.pop());
  }
}
function startTurn() {
  combat.turn++; G.turns++;
  combat.block = combat.turn === 1 ? combat.block : 0;
  combat.maxEnergy = 3;
  combat.energy = combat.maxEnergy + (combat.turn === 1 && hasRelic("tidecell") ? 1 : 0);
  if (combat.weak > 0) combat.weak--;
  drawCards(5 + (combat.turn === 1 && hasRelic("sparekey") ? 2 : 0));
  selectedCard = -1; busy = false;
  renderAll();
}
function intentOf(e) { return e.def.moves[e.moveIdx % e.def.moves.length]; }
function intentText(e) {
  const m = intentOf(e);
  if (m.k === "atk") {
    let v = m.v + e.str;
    if (e.weak > 0) v = Math.floor(v * 0.75);
    return { icon: "sword", label: "ATTACK " + v + (m.hits ? " ×" + m.hits : ""), calm: false };
  }
  if (m.k === "block") return { icon: "shield", label: "BLOCK " + m.v, calm: true };
  if (m.k === "buff") return { icon: "flame", label: "STRENGTH +" + m.v, calm: true };
  return { icon: "eye", label: "WEAKEN YOU", calm: true };
}
function damageEnemy(e, raw, fxEl) {
  let v = raw;
  if (e.vuln > 0) v = Math.floor(v * 1.5);
  const blocked = Math.min(e.block, v);
  e.block -= blocked; v -= blocked;
  e.hp -= v;
  if (fxEl) {
    dmgNumber(fxEl, v > 0 ? "-" + v : "BLOCKED", v > 0 ? "" : "blocked");
    sparks(fxEl, v > 0 ? "#ffd23c" : "#bfe8dd");
    fxEl.classList.remove("hit"); void fxEl.offsetWidth; fxEl.classList.add("hit");
  }
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; G.kills++;
    if (fxEl) fxEl.classList.add("dead");
  }
  return v;
}
function damagePlayer(raw) {
  let v = raw;
  const blocked = Math.min(combat.block, v);
  combat.block -= blocked; v -= blocked;
  G.hp -= v;
  const p = $("#fighterPlayer");
  if (p) {
    dmgNumber(p, v > 0 ? "-" + v : "BLOCKED", v > 0 ? "" : "blocked");
    p.classList.remove("hit"); void p.offsetWidth; p.classList.add("hit");
  }
  if (v > 0) sfx.hurt(); else sfx.block();
  if (G.hp <= 0) {
    if (hasRelic("glassfloat") && !G.glassUsed) {
      G.glassUsed = true; G.hp = 1; toast("The Glass Float shatters — you survive at 1 HP!");
    } else { G.hp = 0; endRun(false); }
  }
  renderTop();
}
function healPlayer(v) {
  const before = G.hp;
  G.hp = clamp(G.hp + v, 0, G.maxHp);
  const p = $("#fighterPlayer");
  if (p && G.hp > before) dmgNumber(p, "+" + (G.hp - before), "heal");
  renderTop();
}
function cardValue(c, key) {
  const def = cardDef(c);
  const upKey = "up" + key[0].toUpperCase() + key.slice(1);
  return c.up && def[upKey] != null ? def[upKey] : def[key];
}
function playCard(handIdx, targetIdx) {
  if (busy || !combat || combat.over) return;
  const c = combat.hand[handIdx];
  if (!c) return;
  const def = cardDef(c);
  if (def.cost > combat.energy) { toast("Not enough Energy — that card costs " + def.cost); return; }
  const alive = combat.enemies.filter((e) => !e.dead);
  const needsTarget = !def.all && (def.dmg || def.weak || def.vuln || def.poison);
  if (needsTarget && targetIdx == null && alive.length > 1) {
    selectedCard = handIdx; renderCombat(); return;
  }
  const target = needsTarget ? (targetIdx != null ? combat.enemies[targetIdx] : alive[0]) : null;
  busy = true; selectedCard = -1;
  combat.energy -= def.cost;
  combat.hand.splice(handIdx, 1);
  G.cardsPlayed++;
  sfx.card();
  const finish = () => {
    (def.exhaust ? combat.exhaust : combat.discard).push(c);
    busy = false;
    if (checkCombatEnd()) return;
    renderAll();
  };
  const apply = () => {
    if (def.power === "flywheel") combat.flywheel = true;
    if (def.block) { combat.block += cardValue(c, "block"); sfx.block(); }
    if (def.draw) drawCards(cardValue(c, "draw"));
    if (def.energy) combat.energy += def.energy;
    if (def.selfDmg && cardValue(c, "selfDmg")) damagePlayer(cardValue(c, "selfDmg"));
    if (def.heal) healPlayer(cardValue(c, "heal"));
    if (def.gold) { G.gold += cardValue(c, "gold"); sfx.coin(); }
    if (def.nextBonus) combat.nextBonus += cardValue(c, "nextBonus");
    if (def.type === "ATTACK") {
      combat.attacksPlayed++;
      let bonus = combat.nextBonus; combat.nextBonus = 0;
      if (hasRelic("ironclap") && combat.attacksPlayed % 3 === 0) bonus += 4;
      const hits = def.hits || 1;
      const targets = def.all ? combat.enemies.filter((e) => !e.dead) : [target];
      targets.forEach((e) => {
        for (let h = 0; h < hits; h++) {
          if (e.dead) break;
          damageEnemy(e, cardValue(c, "dmg") + (h === 0 ? bonus : 0),
                      $("#fighterEnemy" + e.idx));
        }
        if (def.weak) e.weak += cardValue(c, "weak");
        if (def.vuln) e.vuln += def.vuln;
        if (def.poison) e.poison += cardValue(c, "poison");
        if (def.killHeal && e.dead) healPlayer(cardValue(c, "killHeal"));
      });
      sfx.hit();
      if (combat.flywheel && combat.attacksPlayed % 3 === 0) {
        drawCards(1); combat.energy += 1; toast("Flywheel Heart: draw 1, +1 Energy");
      }
    } else if (target) {
      if (def.weak) target.weak += cardValue(c, "weak");
      if (def.vuln) target.vuln += def.vuln;
      if (def.poison) target.poison += cardValue(c, "poison");
    }
    renderAll();
    setTimeout(finish, shotMode ? 30 : 330);
  };
  // fly a copy of the card at its target, then land the effect
  const fromEl = document.querySelectorAll(".hand .card")[handIdx];
  const toEl = target ? $("#fighterEnemy" + target.idx) : $("#fighterPlayer");
  if (fromEl && toEl && !shotMode) flyCard(fromEl, toEl, def.icon, apply);
  else apply();
}
function endTurn() {
  if (busy || !combat || combat.over) return;
  busy = true; selectedCard = -1;
  combat.discard.push(...combat.hand); combat.hand = [];
  renderAll();
  banner("ENEMY TURN", 700);
  const foes = combat.enemies.filter((e) => !e.dead);
  let i = 0;
  const step = () => {
    if (!combat || combat.over || G.over) return;
    if (i >= foes.length) {
      combat.enemies.forEach((e) => {
        if (e.weak > 0) e.weak--;
        if (e.vuln > 0) e.vuln--;
        e.moveIdx++;
      });
      if (checkCombatEnd()) return;
      startTurn(); return;
    }
    const e = foes[i++];
    if (e.dead) { step(); return; }
    if (e.poison > 0) {
      damageEnemy(e, e.poison, $("#fighterEnemy" + e.idx));
      e.poison = Math.max(0, e.poison - 1);
      renderAll();
      if (checkCombatEnd()) return;
      if (e.dead) { setTimeout(step, shotMode ? 30 : 420); return; }
    }
    const m = intentOf(e);
    const fEl = $("#fighterEnemy" + e.idx);
    if (m.k === "atk") {
      if (fEl) { fEl.classList.remove("lunge-l"); void fEl.offsetWidth; fEl.classList.add("lunge-l"); }
      let v = m.v + e.str;
      if (e.weak > 0) v = Math.floor(v * 0.75);
      setTimeout(() => {
        for (let h = 0; h < (m.hits || 1); h++) damagePlayer(v);
        renderAll();
        if (!G.over) setTimeout(step, shotMode ? 30 : 480);
      }, shotMode ? 30 : 300);
    } else {
      if (m.k === "block") e.block += m.v;
      if (m.k === "buff") e.str += m.v;
      if (m.k === "weak") { combat.weak += 1; toast(e.name + " weakens your next attacks"); }
      sfx.block(); renderAll();
      setTimeout(step, shotMode ? 30 : 480);
    }
  };
  setTimeout(step, shotMode ? 40 : 620);
}
function checkCombatEnd() {
  if (!combat || combat.over) return true;
  if (G.over) return true;
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true; busy = false;
    setTimeout(() => combatWon(), shotMode ? 60 : 650);
    return true;
  }
  return false;
}
function combatWon() {
  const kind = combat.kind;
  combat = null; selectedCard = -1;
  if (hasRelic("saltrose")) G.hp = clamp(G.hp + 4, 0, G.maxHp);
  if (kind === "boss") { endRun(true); return; }
  const gold = (kind === "elite" ? 38 + Math.floor(G.rng() * 14)
                                : 16 + Math.floor(G.rng() * 12)) +
               (hasRelic("deeppurse") ? 8 : 0);
  G.gold += gold;
  const relic = kind === "elite" ? randomRelic() : null;
  screen = "reward";
  renderAll();
  showReward(gold, relic);
  sfx.win();
}
function endRun(won) {
  G.over = true; combat = null; screen = "end";
  renderAll(); showEnd(won);
  if (won) sfx.win(); else sfx.lose();
}

// ------------------------------------------------------------------ fx
let bannerTimer = null, toastTimer = null;
function banner(text, ms) {
  const b = $("#banner");
  b.textContent = text; b.classList.remove("hidden");
  b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add("hidden"), ms || 1250);
}
function toast(text) {
  const t = $("#toast");
  t.textContent = text; t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 2400);
}
function stagePos(elm) {
  const stage = $("#stage").getBoundingClientRect();
  const r = elm.getBoundingClientRect();
  const scale = stage.width / 1600;
  return { x: (r.left - stage.left) / scale + r.width / scale / 2,
           y: (r.top - stage.top) / scale + r.height / scale / 3, scale };
}
function dmgNumber(elm, text, cls) {
  const p = stagePos(elm);
  const n = el("div", "dmgnum " + (cls || ""), text);
  n.style.left = (p.x - 40) + "px"; n.style.top = (p.y - 30) + "px";
  $("#fx").appendChild(n);
  setTimeout(() => n.remove(), 1000);
}
function sparks(elm, color) {
  const p = stagePos(elm);
  const rng = mulberry32((p.x | 0) * 31 + (p.y | 0) + G.cardsPlayed * 7);
  for (let i = 0; i < 14; i++) {
    const s = el("div", "spark");
    s.style.background = color;
    s.style.left = p.x + "px"; s.style.top = p.y + "px";
    s.style.setProperty("--dx", ((rng() - 0.5) * 260) + "px");
    s.style.setProperty("--dy", ((rng() - 0.75) * 240) + "px");
    $("#fx").appendChild(s);
    setTimeout(() => s.remove(), 760);
  }
}
function flyCard(fromEl, toEl, iconName, done) {
  const a = stagePos(fromEl), b = stagePos(toEl);
  const f = el("div", "flycard", icon(iconName));
  f.style.left = (a.x - 60) + "px"; f.style.top = (a.y - 60) + "px";
  $("#fx").appendChild(f);
  requestAnimationFrame(() => {
    f.style.left = (b.x - 60) + "px"; f.style.top = (b.y - 84) + "px";
    f.style.transform = "rotate(14deg) scale(.72)"; f.style.opacity = "0.25";
  });
  setTimeout(() => { f.remove(); done(); }, 440);
}

// ------------------------------------------------------------------ render
function cardEl(c, opts) {
  opts = opts || {};
  const def = cardDef(c);
  const n = el("div", "card " + def.rarity + (c.up ? " upgraded" : "") +
    (opts.mini ? " mini" : "") + (opts.cls || ""));
  n.innerHTML =
    '<div class="cost">' + def.cost + "</div>" +
    '<div class="cname">' + cardName(c) + "</div>" +
    '<div class="cart" style="background:' + (ART_BG[def.icon] || ART_BG.bell) + '">' +
      icon(def.icon) + "</div>" +
    '<div class="ctype">' + def.type + (def.exhaust ? " · EXHAUST" : "") + "</div>" +
    '<div class="ctext">' + (c.up && def.upText ? def.upText : def.text) + "</div>" +
    (opts.key ? '<div class="ckey">' + opts.key + "</div>" : "");
  if (opts.onClick) { n.classList.add("playable"); n.addEventListener("click", opts.onClick); }
  n.title = cardName(c) + " — " + (c.up && def.upText ? def.upText : def.text).replace(/<[^>]+>/g, "");
  return n;
}
function renderTop() {
  if (!G) return;
  $("#statHp").innerHTML = icon("heart") + G.hp + " / " + G.maxHp + " <small>HP</small>";
  $("#statGold").innerHTML = icon("coin") + G.gold + " <small>BRASS</small>";
  $("#statFloor").innerHTML = icon("anchor") +
    (G.node ? "ROOM " + (G.node.row + 1) + " / " + (ROWS + 1) : "THE CHART");
  $("#statDeck").innerHTML = icon("deck") + G.deck.length + " <small>DECK</small>";
  $("#statSeed").innerHTML = "<small>SEED</small> " + G.seed;
  const rb = $("#relicBar");
  rb.innerHTML = "";
  if (!G.relics.length) {
    const e = el("div", "relic relic-empty", icon("star"));
    e.title = "Relics you win appear here"; rb.appendChild(e);
  }
  G.relics.forEach((id) => {
    const r = el("div", "relic", icon(RELICS[id].icon));
    r.title = RELICS[id].name + " — " + RELICS[id].text;
    rb.appendChild(r);
  });
  const route = $("#routeBar");
  route.innerHTML = '<span class="route-label">ROUTE</span>';
  for (let r = 0; r <= ROWS; r++) {
    const d = el("div", "route-dot" + (r === ROWS ? " boss" : ""));
    const done = G.node && G.node.row > r;
    const now = G.node && G.node.row === r;
    if (done) d.classList.add("done");
    if (now) d.classList.add("now");
    route.appendChild(d);
  }
}
function badgesHtml(f) {
  let h = "";
  if (f.block > 0) h += '<span class="badge block">' + icon("shield") + f.block + " BLOCK</span>";
  if (f.str > 0) h += '<span class="badge str">' + icon("flame") + "+" + f.str + " STR</span>";
  if (f.weak > 0) h += '<span class="badge weak">' + icon("eye") + f.weak + " WEAK</span>";
  if (f.vuln > 0) h += '<span class="badge vuln">' + icon("sword") + f.vuln + " VULN</span>";
  if (f.poison > 0) h += '<span class="badge poison">' + icon("drop") + f.poison + " POISON</span>";
  return h || '<span class="badge" style="visibility:hidden">.</span>';
}
function renderCombat() {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "combat");
  const arena = el("div", "arena");
  // player, stage left
  const p = el("div", "fighter");
  p.id = "fighterPlayer";
  p.style.left = "150px"; p.style.width = "300px";
  p.innerHTML = '<div class="art">' + keeperArt(252) + "</div>" +
    '<div class="fname">Maren, the Keeper</div>' +
    '<div class="hpbar player"><div class="fill" style="width:' +
      Math.max(0, G.hp / G.maxHp * 100) + '%"></div><div class="hptext">' +
      G.hp + " / " + G.maxHp + " HP</div></div>" +
    '<div class="badges">' + badgesHtml({ block: combat.block, weak: combat.weak }) + "</div>";
  arena.appendChild(p);
  // enemies, stage right, spread by count
  const n = combat.enemies.length;
  const slots = n === 1 ? [1010] : n === 2 ? [820, 1170] : [700, 1010, 1320];
  const size = n === 1 ? (combat.kind === "boss" ? 338 : 298) : n === 2 ? 282 : 240;
  combat.enemies.forEach((e, i) => {
    const f = el("div", "fighter" + (e.dead ? " dead" : ""));
    f.id = "fighterEnemy" + i;
    f.style.left = (slots[i] - size / 2) + "px";
    f.style.width = size + "px";
    const it = intentText(e);
    f.innerHTML =
      (e.dead ? "" : '<div class="intent' + (it.calm ? " calm" : "") + '">' +
        icon(it.icon) + it.label + "</div>") +
      '<div class="art">' + enemyArt(e.def.art, size) + "</div>" +
      '<div class="fname">' + e.name + "</div>" +
      '<div class="hpbar"><div class="fill" style="width:' +
        Math.max(0, e.hp / e.maxHp * 100) + '%"></div><div class="hptext">' +
        e.hp + " / " + e.maxHp + " HP</div></div>" +
      '<div class="badges">' + badgesHtml(e) + "</div>";
    if (selectedCard >= 0 && !e.dead) {
      f.classList.add("targetable");
      f.addEventListener("click", () => playCard(selectedCard, i));
    }
    arena.appendChild(f);
  });
  wrap.appendChild(arena);
  if (selectedCard >= 0) {
    wrap.appendChild(el("div", "target-hint", "Choose a target for " +
      cardName(combat.hand[selectedCard]) + "  ·  Esc to cancel"));
  }
  // HUD: piles, energy orb, hand, end turn
  const hud = el("div", "combat-hud");
  hud.innerHTML =
    '<div class="turn-label">TURN ' + Math.max(1, combat.turn) + " · " +
      (combat.kind === "boss" ? "FINAL ROOM" : combat.kind === "elite" ? "ELITE ROOM" : "COMBAT") + "</div>" +
    '<div class="pile draw"><div class="stack">' + icon("deck") + "</div>" +
      '<div class="plabel">DECK</div><div class="pcount">' + combat.draw.length + " cards</div></div>" +
    '<div class="pile discard"><div class="stack">' + icon("moon") + "</div>" +
      '<div class="plabel">DISCARD</div><div class="pcount">' + combat.discard.length + " cards</div></div>";
  const energy = el("div", "energy");
  let pips = "";
  for (let i = 0; i < Math.max(combat.maxEnergy, combat.energy); i++) {
    pips += '<span class="pip' + (i < combat.energy ? "" : " spent") + '"></span>';
  }
  energy.innerHTML = '<div class="orb"><div class="enum">' + combat.energy + "</div>" +
    '<div class="emax">/ ' + combat.maxEnergy + '</div></div>' +
    '<div class="elabel">ENERGY</div><div class="pips">' + pips + "</div>";
  hud.appendChild(energy);
  const hand = el("div", "hand");
  combat.hand.forEach((c, i) => {
    const def = cardDef(c);
    const mid = (combat.hand.length - 1) / 2;
    const card = cardEl(c, {
      key: String(i + 1),
      cls: (def.cost > combat.energy ? " unaffordable" : "") +
           (selectedCard === i ? " selected" : ""),
      onClick: () => {
        if (selectedCard === i) { selectedCard = -1; renderCombat(); return; }
        playCard(i, null);
      },
    });
    card.style.setProperty("--tilt", ((i - mid) * 2.4) + "deg");
    card.style.setProperty("--lift", (Math.abs(i - mid) * 7) + "px");
    hand.appendChild(card);
  });
  if (!combat.hand.length) {
    hand.appendChild(el("div", "", '<div style="font-size:22px;font-weight:800;color:#bfe8dd;' +
      'padding-bottom:120px">Hand empty — end your turn</div>'));
  }
  hud.appendChild(hand);
  const end = el("div", "endturn");
  const btn = el("button", "big-btn", "END TURN ▸");
  btn.disabled = busy || combat.over;
  btn.addEventListener("click", endTurn);
  end.appendChild(btn);
  end.appendChild(el("div", "hint", "Keys 1–5 play · E ends turn"));
  hud.appendChild(end);
  wrap.appendChild(hud);
  s.appendChild(wrap);
}
const NODE_META = {
  combat:   { icon: "sword", label: "FIGHT" },
  elite:    { icon: "skull", label: "ELITE" },
  rest:     { icon: "rest", label: "REST" },
  shop:     { icon: "shop", label: "SHOP" },
  treasure: { icon: "chest", label: "TREASURE" },
  boss:     { icon: "bell", label: "BOSS" },
};
function renderMap() {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "map-wrap");
  const main = el("div", "map-main");
  main.appendChild(el("div", "map-title",
    "<h2>THE DROWNED CHART</h2><p>Choose a glowing room. Every route ends at the " +
    "Clockwork Leviathan — the run ends there, one way or the other.</p>"));
  // layout: the chart runs left to right, boss room at the far shore;
  // each row of rooms fans vertically so branches read at a glance
  const W = 1180;
  const pos = (node) => ({
    x: 86 + node.row * 91,
    y: 452 + (node.col - (node.cols - 1) / 2) * 142,
  });
  const all = [...G.map.rows.flat(), G.map.boss];
  all.forEach((node) => { const p = pos(node); node.x = p.x; node.y = p.y; });
  let lines = "";
  all.forEach((node) => {
    if (node.type === "boss") return;
    node.next.forEach((c) => {
      const m = nodeAt(node.row + 1, c);
      const lit = G.node === node || (!G.node && node.row === 0);
      lines += '<line x1="' + node.x + '" y1="' + node.y + '" x2="' + m.x + '" y2="' + m.y +
        '" stroke="' + (lit ? "#f2cd7e" : "rgba(191,232,221,.38)") +
        '" stroke-width="' + (lit ? 5 : 3) + '" stroke-dasharray="' +
        (lit ? "0" : "7 8") + '" stroke-linecap="round"/>';
    });
  });
  const svg = el("div", "map-svg",
    '<svg width="100%" height="100%" viewBox="0 0 ' + W + ' 826" preserveAspectRatio="none">' +
    lines + "</svg>");
  main.appendChild(svg);
  const reach = reachableNodes();
  all.forEach((node) => {
    const meta = NODE_META[node.type];
    const isReach = reach.includes(node);
    const isNow = G.node === node;
    const n = el("button", "node " + node.type +
      (node.done ? " done" : "") + (isNow ? " current" : "") +
      (isReach ? " reachable" : node.done || isNow ? "" : " locked"),
      icon(meta.icon) + '<span class="nlabel">' + meta.label + "</span>");
    n.style.left = node.x + "px"; n.style.top = node.y + "px";
    n.title = meta.label + " room, row " + (node.row + 1);
    if (isReach) n.addEventListener("click", () => enterNode(node));
    main.appendChild(n);
  });
  wrap.appendChild(main);
  const side = el("div", "map-side panel");
  let legend = "";
  Object.keys(NODE_META).forEach((k) => {
    legend += "<div>" + icon(NODE_META[k].icon) + NODE_META[k].label + "</div>";
  });
  const counts = {};
  G.deck.forEach((c) => { counts[cardName(c)] = (counts[cardName(c)] || 0) + 1; });
  const chips = Object.keys(counts).sort()
    .map((name) => '<span class="chip">' + name + " ×" + counts[name] + "</span>").join("");
  side.innerHTML = "<h3>ROOMS</h3><div class=\"legend\">" + legend + "</div>" +
    '<div class="side-stats">Health <b>' + G.hp + " / " + G.maxHp + "</b><br>" +
    "Brass <b>" + G.gold + "</b> · Deck <b>" + G.deck.length + " cards</b><br>" +
    "Relics <b>" + (G.relics.length ? G.relics.map((r) => RELICS[r].name).join(", ") : "none yet") +
    "</b></div>" +
    '<div class="deck-chips">' + chips + "</div>";
  wrap.appendChild(side);
  s.appendChild(wrap);
}
function enterNode(node) {
  if (busy) return;
  node.done = true;
  G.node = node;
  G.floor = node.row + 1;
  sfx.card();
  if (node.type === "combat" || node.type === "elite" || node.type === "boss") {
    startCombat(node.type);
  } else if (node.type === "rest") { screen = "rest"; renderAll(); showRest(); }
  else if (node.type === "shop") { screen = "shop"; renderAll(); showShop(); }
  else if (node.type === "treasure") { screen = "treasure"; renderAll(); showTreasure(); }
}

function backToMap() {
  screen = "map"; combat = null; selectedCard = -1; busy = false;
  renderAll();
}
function showReward(gold, relicId) {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "center-wrap");
  wrap.appendChild(el("h2", "", "ROOM CLEARED"));
  const loot = el("div", "loot-line",
    icon("coin").replace("<svg", '<svg width="40" height="40"') +
    "+" + gold + " brass" +
    (relicId ? ' &nbsp;·&nbsp; <span class="relic" title="' + RELICS[relicId].text + '">' +
      icon(RELICS[relicId].icon) + "</span> " + RELICS[relicId].name : ""));
  wrap.appendChild(loot);
  wrap.appendChild(el("div", "sub", "The tide offers a card for your deck. " +
    "Take one — or skip and keep the deck lean."));
  const choices = el("div", "choices");
  rollRewards(3).forEach((c) => {
    const card = cardEl(c, { cls: " choice-card" });
    card.addEventListener("click", () => {
      G.deck.push(c); sfx.bell();
      toast(cardName(c) + " added to your deck (" + G.deck.length + " cards)");
      backToMap();
    });
    choices.appendChild(card);
  });
  wrap.appendChild(choices);
  const skip = el("button", "ghost-btn", "SKIP — keep my deck lean");
  skip.addEventListener("click", backToMap);
  wrap.appendChild(skip);
  s.appendChild(wrap);
}
function showRest() {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "center-wrap");
  wrap.appendChild(el("h2", "", "BELL-LOFT REST"));
  wrap.appendChild(el("div", "sub", "Dry rope, warm tea, and a workbench. " +
    "Choose one before the tide turns."));
  const healAmt = Math.round(G.maxHp * 0.3) + (hasRelic("gullfeather") ? 10 : 0);
  const choices = el("div", "choices");
  const rest = el("div", "option-panel panel");
  rest.innerHTML = '<div class="oicon">' + icon("heart") + "</div><h3>Rest</h3>" +
    "<p>Heal <b>" + healAmt + " HP</b> (30% of max" +
    (hasRelic("gullfeather") ? " + Gull Feather" : "") + ").</p>";
  const restBtn = el("button", "big-btn", "HEAL " + healAmt + " HP");
  restBtn.addEventListener("click", () => {
    G.hp = clamp(G.hp + healAmt, 0, G.maxHp); sfx.bell(); backToMap();
  });
  rest.appendChild(restBtn);
  choices.appendChild(rest);
  const smith = el("div", "option-panel panel");
  smith.innerHTML = '<div class="oicon">' + icon("gear") + "</div><h3>Smith</h3>" +
    "<p>Upgrade one card in your deck — stronger numbers, same cost, forever.</p>";
  const smithBtn = el("button", "big-btn", "UPGRADE A CARD");
  smithBtn.disabled = !G.deck.some((c) => !c.up);
  smithBtn.addEventListener("click", () => pickCardModal("Upgrade which card?", (c) => {
    c.up = true; closeModal(); sfx.bell();
    toast(cardName(c) + " upgraded"); backToMap();
  }, (c) => !c.up));
  smith.appendChild(smithBtn);
  choices.appendChild(smith);
  wrap.appendChild(choices);
  s.appendChild(wrap);
}
function showShop() {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "center-wrap");
  wrap.appendChild(el("h2", "", "THE SUNKEN MARKET"));
  wrap.appendChild(el("div", "sub", "A crab in a waistcoat polishes brass behind the counter. " +
    "You carry <b>" + G.gold + " brass</b>."));
  const row = el("div", "shop-row");
  const stock = rollRewards(4).map((c) => ({
    card: c,
    price: CARDS[c.id].rarity === "rare" ? 95 : CARDS[c.id].rarity === "uncommon" ? 68 : 45,
  }));
  stock.forEach((item) => {
    const box = el("div", "shop-item");
    box.appendChild(cardEl(item.card, { mini: true }));
    box.appendChild(el("div", "price", item.price + " brass"));
    const buy = el("button", "ghost-btn buy", "BUY");
    buy.disabled = G.gold < item.price;
    buy.addEventListener("click", () => {
      G.gold -= item.price; G.deck.push(item.card); sfx.coin();
      box.classList.add("sold"); buy.disabled = true; buy.textContent = "SOLD";
      renderTop();
    });
    box.appendChild(buy);
    row.appendChild(box);
  });
  const services = el("div", "option-panel panel");
  services.style.width = "300px";
  services.innerHTML = '<div class="oicon">' + icon("key") + "</div><h3>Services</h3>" +
    "<p>Remove a card (60) or mend 18 HP (40).</p>";
  const removeBtn = el("button", "ghost-btn", "REMOVE A CARD · 60");
  removeBtn.disabled = G.gold < 60;
  removeBtn.addEventListener("click", () => pickCardModal("Remove which card?", (c) => {
    G.gold -= 60;
    G.deck.splice(G.deck.indexOf(c), 1);
    closeModal(); sfx.coin(); showShop(); renderTop();
  }));
  const mendBtn = el("button", "ghost-btn", "MEND 18 HP · 40");
  mendBtn.style.marginTop = "12px";
  mendBtn.disabled = G.gold < 40 || G.hp >= G.maxHp;
  mendBtn.addEventListener("click", () => {
    G.gold -= 40; G.hp = clamp(G.hp + 18, 0, G.maxHp);
    sfx.bell(); showShop(); renderTop();
  });
  services.appendChild(removeBtn);
  services.appendChild(mendBtn);
  row.appendChild(services);
  wrap.appendChild(row);
  const leave = el("button", "big-btn", "LEAVE THE MARKET ▸");
  leave.addEventListener("click", backToMap);
  wrap.appendChild(leave);
  s.appendChild(wrap);
}
function showTreasure() {
  const s = $("#screen");
  s.innerHTML = "";
  const relicId = randomRelic();
  const gold = 30 + Math.floor(G.rng() * 25);
  G.gold += gold;
  const wrap = el("div", "center-wrap");
  wrap.appendChild(el("h2", "", "DROWNED TREASURE"));
  const chest = el("div", "", icon("chest").replace("<svg", '<svg width="190" height="190"'));
  wrap.appendChild(chest);
  wrap.appendChild(el("div", "sub", relicId
    ? "Inside: <b>" + gold + " brass</b> and the <b>" + RELICS[relicId].name + "</b> — " +
      RELICS[relicId].text
    : "Inside: <b>" + gold + " brass</b> and a very smug crab."));
  if (relicId) {
    const r = el("div", "relic", icon(RELICS[relicId].icon));
    r.style.width = "84px"; r.style.height = "84px";
    r.firstChild.style.width = "56px"; r.firstChild.style.height = "56px";
    wrap.appendChild(r);
  }
  const btn = el("button", "big-btn", "TAKE IT ALL ▸");
  btn.addEventListener("click", () => { sfx.coin(); backToMap(); });
  wrap.appendChild(btn);
  s.appendChild(wrap);
  renderTop();
}
function showTitle() {
  screen = "title";
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "title-wrap");
  wrap.appendChild(el("div", "", icon("bell").replace("<svg", '<svg width="96" height="96"')));
  wrap.appendChild(el("h1", "title", "TIDEBELL"));
  wrap.appendChild(el("div", "subtitle",
    "Ring the drowned bells. Draft a deck of brass and storm.<br>" +
    "Climb the chart of sunken rooms and stop the Clockwork Leviathan."));
  const cards = el("div", "title-cards");
  ["stormbell", "anchorfall", "finaltoll"].forEach((id, i) => {
    const c = cardEl(freshCard(id), { mini: true });
    c.style.setProperty("--tilt", ((i - 1) * 5) + "deg");
    cards.appendChild(c);
  });
  wrap.appendChild(cards);
  const start = el("button", "big-btn", "▶  START THE RUN");
  start.addEventListener("click", () => { sfx.bell(); backToMap(); });
  wrap.appendChild(start);
  const how = el("div", "howto");
  how.innerHTML =
    "<div><b>1 · Chart a route</b><br>Pick glowing rooms on the branching map.</div>" +
    "<div><b>2 · Play your hand</b><br>5 cards, 3 Energy. Read enemy intents first.</div>" +
    "<div><b>3 · Build the deck</b><br>Draft cards, win relics, upgrade at rests.</div>";
  wrap.appendChild(how);
  s.appendChild(wrap);
}
function showEnd(won) {
  const s = $("#screen");
  s.innerHTML = "";
  const wrap = el("div", "center-wrap");
  wrap.appendChild(el("div", "", icon(won ? "bell" : "moon")
    .replace("<svg", '<svg width="110" height="110"')));
  wrap.appendChild(el("h2", "", won ? "THE TIDE TURNS BACK" : "THE TIDE TAKES THE BELL"));
  wrap.appendChild(el("div", "sub", won
    ? "The Leviathan's clock winds down. Maren rings the great bell once, " +
      "and the drowned rooms rise, dripping, into the morning."
    : "The lantern gutters out in room " + (G.floor || 1) +
      ". Somewhere below, a bell tolls for the next keeper."));
  const stats = el("div", "end-stats");
  stats.innerHTML =
    "<div><b>" + G.floor + "</b>rooms reached</div>" +
    "<div><b>" + G.kills + "</b>beasts silenced</div>" +
    "<div><b>" + G.deck.length + "</b>cards in deck</div>" +
    "<div><b>" + G.relics.length + "</b>relics won</div>" +
    "<div><b>" + G.turns + "</b>turns rung</div>";
  wrap.appendChild(stats);
  const again = el("button", "big-btn", "↻  NEW RUN (seed " + (G.seed + 1) + ")");
  again.addEventListener("click", () => {
    newRun(G.seed + 1); renderAll(); showTitle();
  });
  wrap.appendChild(again);
  s.appendChild(wrap);
}

// ------------------------------------------------------------------ modal
function openModal(html) {
  const m = $("#modal");
  m.innerHTML = "";
  const panel = el("div", "modal-panel panel", html);
  const close = el("button", "ghost-btn modal-close", "CLOSE ✕");
  close.addEventListener("click", closeModal);
  panel.prepend(close);
  m.appendChild(panel);
  m.classList.remove("hidden");
  return panel;
}
function closeModal() { $("#modal").classList.add("hidden"); }
function deckModal() {
  const panel = openModal("<h2>YOUR DECK — " + G.deck.length + " CARDS</h2>" +
    "<p>Drawn 5 at a time, shuffled from this deck. Upgrades stay for the whole run.</p>");
  const grid = el("div", "deck-grid");
  [...G.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)))
    .forEach((c) => grid.appendChild(cardEl(c, { mini: true })));
  panel.appendChild(grid);
}
function helpModal() {
  openModal("<h2>HOW TO PLAY</h2><ul>" +
    "<li><b>Chart:</b> click a glowing room. Fights, elites, rests, shops and treasure " +
    "branch upward; every route ends at the boss. If your HP hits 0, the run ends.</li>" +
    "<li><b>Combat:</b> each turn you draw 5 cards and gain 3 Energy. Click a card " +
    "(or press 1–5) to play it; cards that need a target ask you to click an enemy. " +
    "E or END TURN passes.</li>" +
    "<li><b>Intents:</b> the bubble over each enemy is exactly what it will do next — " +
    "attack damage, block, strength, or weaken. Block absorbs damage and expires " +
    "at the start of your next turn.</li>" +
    "<li><b>Deckbuilding:</b> after each fight, draft 1 of 3 cards (or skip). " +
    "Elites and treasure grant relics. Rests heal or upgrade. Shops sell cards, " +
    "removal and mending for brass.</li>" +
    "<li><b>Statuses:</b> Weak = attacks deal 25% less. Vulnerable = takes 50% more. " +
    "Poison ticks at the start of the enemy turn. Exhaust removes a card for that fight.</li>" +
    "<li><b>Keys:</b> 1–5 play cards · E end turn · D deck · H help · Esc cancel/close.</li>" +
    "</ul>");
}
function pickCardModal(title, onPick, filter) {
  const panel = openModal("<h2>" + title + "</h2>");
  const grid = el("div", "deck-grid");
  G.deck.filter(filter || (() => true)).forEach((c) => {
    const card = cardEl(c, { mini: true, cls: " choice-card" });
    card.addEventListener("click", () => onPick(c));
    grid.appendChild(card);
  });
  panel.appendChild(grid);
}
function renderAll() {
  renderTop();
  if (screen === "combat" && combat) renderCombat();
  else if (screen === "map") renderMap();
  // reward/rest/shop/treasure/end/title render themselves once
}

// ------------------------------------------------------------------ input
document.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "escape") {
    if (!$("#modal").classList.contains("hidden")) closeModal();
    else if (selectedCard >= 0) { selectedCard = -1; renderCombat(); }
    return;
  }
  if (k === "h") { helpModal(); return; }
  if (k === "d" && G) { deckModal(); return; }
  if (screen !== "combat" || !combat) return;
  if (k === "e") { endTurn(); return; }
  const n = parseInt(k, 10);
  if (n >= 1 && n <= combat.hand.length) playCard(n - 1, null);
});
function fitStage() {
  const scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
  $("#stage").style.transform = "translate(-50%,-50%) scale(" + scale + ")";
}
window.addEventListener("resize", fitStage);

// ------------------------------------------------------------------ boot
// Screenshot staging (?shot=combat|map|boss|reward): real game states,
// reached by playing the same code paths a player would, minus the waiting.
function stageShot(name) {
  shotMode = name;
  if (name === "map") {
    G.node = G.map.rows[3][1]; G.node.done = true; G.floor = 4;
    G.hp = 54; G.gold = 132;
    gainRelic("bellrope"); gainRelic("ironclap");
    G.deck.push(freshCard("stormbell"), freshCard("rivet", true), freshCard("tidepool"));
    backToMap();
  } else if (name === "reward") {
    G.hp = 47; G.gold = 96; gainRelic("bellrope"); gainRelic("ironclap");
    screen = "reward"; renderAll();
    showReward(24, "ironclap");
  } else if (name === "boss") {
    G.floor = ROWS + 1; G.hp = 58; G.gold = 210;
    gainRelic("bellrope"); gainRelic("ironclap"); gainRelic("tidecell");
    G.deck.push(freshCard("anchorfall"), freshCard("stormbell", true),
                freshCard("counter"), freshCard("finaltoll"));
    startCombat("boss");
    setTimeout(() => { if (combat) { combat.enemies[0].hp = 121; combat.enemies[0].moveIdx = 4; renderAll(); } }, 220);
  } else { // combat: two beasts, a full readable hand
    G.floor = 6; G.hp = 61; G.gold = 118;
    gainRelic("bellrope"); gainRelic("sparekey");
    G.deck.push(freshCard("stormbell"), freshCard("rivet", true), freshCard("undertow"));
    startCombat("combat");
    setTimeout(() => {
      if (!combat) return;
      // guarantee a showcase hand from the real deck composition
      combat.hand = [freshCard("stormbell"), freshCard("rivet", true),
                     freshCard("lantern"), freshCard("doubletoll"), freshCard("toll")];
      combat.draw = G.deck.slice(0, 7).map((c) => ({ ...c }));
      combat.discard = [freshCard("brace"), freshCard("toll")];
      combat.block = 8; combat.energy = 3;
      const show = [["crab", 27, 34, 2], ["angler", 38, 42, 0]];
      combat.enemies = show.map(([id, hp, maxHp, moveIdx], i) => ({
        id, def: ENEMIES[id], name: ENEMIES[id].name, hp, maxHp, block: 0,
        str: 0, weak: 0, vuln: 0, poison: 0, moveIdx, idx: i, dead: false,
      }));
      renderAll();
    }, 220);
  }
}
(function boot() {
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get("seed") || "20261212", 10) || 20261212;
  $("#brandBell").innerHTML = icon("bell");
  drawSea();
  fitStage();
  newRun(seed);
  $("#soundBtn").addEventListener("click", (ev) => {
    soundOn = !soundOn;
    ev.currentTarget.textContent = soundOn ? "SOUND ON" : "SOUND OFF";
    if (soundOn) sfx.bell();
  });
  $("#helpBtn").addEventListener("click", helpModal);
  $("#statDeck").addEventListener("click", deckModal);
  const shot = params.get("shot");
  if (shot) stageShot(shot);
  else { renderAll(); showTitle(); }
})();
