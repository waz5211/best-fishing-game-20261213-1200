// Emberfin Cove engine: the day, the cast, the bite and the fight.
// Pure game logic over a plain state object; main.js feeds it input and time,
// ui.js and art.js draw whatever it decides.

import { SPECIES, SPOTS, BAITS, UPGRADES, speciesById } from './species.js';
import { WATER_Y, phaseAt, clamp } from './art.js';

export const DAY_SECONDS = 210; // one fishing day, dawn to dusk
export const ZONE_NAMES = ['Near water', 'Mid water', 'Far water'];
export const ZONE_X = [560, 800, 1030]; // where a cast of each power lands

export function newGame() {
  return {
    phase: 'title', // title | idle | charging | casting | waiting | bite | reeling | caught | dayend
    overlay: null, // null | log | shop | pause | help
    dayT: 0.04,
    timeLeft: DAY_SECONDS,
    coins: 24,
    spot: 0,
    bait: 0,
    baitStock: { worm: Infinity, grub: 2, minnow: 1, ember: 0 },
    upgrades: { rod: 0, line: 0, lantern: 0, creel: 0 },
    catches: [],
    logbook: {}, // speciesId -> { count, bestKg }
    totalWorth: 0,
    bestCatch: null,
    power: 0,
    powerDir: 1,
    wind: 0,
    bobber: null, // { x, y, vx, vy, landed }
    zone: 0,
    waitTimer: 0,
    nibbleTimer: 0,
    nibbling: 0,
    biteTimer: 0,
    biteAge: 0,
    pendingFish: null,
    fight: null, // { species, kg, distance, tension, stamina, surge, surgeTimer, snapTimer }
    lastCatch: null,
    toast: null, // { text, sub, until }
    rodBend: 0,
    ripples: [],
    splashes: [],
    ambientFish: makeAmbientFish(),
    buttons: [],
    muted: false,
    castCount: 0,
    hookGrade: '',
    message: '',
    time: 0,
  };
}

function makeAmbientFish() {
  const fish = [];
  for (let i = 0; i < 9; i++) {
    fish.push({
      x: 380 + Math.random() * 820,
      y: WATER_Y + 70 + Math.random() * 190,
      dir: Math.random() < 0.5 ? -1 : 1,
      speed: 14 + Math.random() * 30,
      size: 44 + Math.random() * 66,
      species: SPECIES[Math.floor(Math.random() * SPECIES.length)],
      wobble: Math.random() * Math.PI * 2,
    });
  }
  return fish;
}

export function startDay(state) {
  const keepMuted = state.muted;
  Object.assign(state, newGame());
  state.muted = keepMuted;
  state.phase = 'idle';
  state.wind = rollWind();
  toast(state, 'Dawn on Emberfin Cove', 'Hold SPACE or the mouse to charge a cast, release to throw.');
}

export function rollWind() {
  return Math.round((Math.random() * 2 - 1) * 3); // -3..3, shown as arrows
}

export function toast(state, text, sub = '', seconds = 3.2) {
  state.toast = { text, sub, until: state.time + seconds };
}

export function phaseName(state) {
  return ['Dawn', 'Midday', 'Dusk'][phaseAt(state.dayT)];
}

export function currentBait(state) {
  return BAITS[state.bait];
}

export function cycleBait(state, sound) {
  for (let step = 1; step <= BAITS.length; step++) {
    const idx = (state.bait + step) % BAITS.length;
    if (state.baitStock[BAITS[idx].id] > 0) {
      state.bait = idx;
      toast(state, `Bait: ${BAITS[idx].name}`, BAITS[idx].note, 2.2);
      sound.nibble();
      return;
    }
  }
}

export function setSpot(state, spot, sound) {
  if (state.phase !== 'idle' && state.phase !== 'title') {
    toast(state, 'Finish this cast first', 'You can move spots between casts.', 1.8);
    return;
  }
  state.spot = spot;
  toast(state, SPOTS[spot].name, SPOTS[spot].note, 2.6);
  sound.nibble();
}

// ---- casting -------------------------------------------------------------

export function beginCharge(state) {
  if (state.phase !== 'idle' || state.overlay) return false;
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
  return true;
}

export function releaseCast(state, sound) {
  if (state.phase !== 'charging') return;
  const bait = currentBait(state);
  if (state.baitStock[bait.id] !== Infinity) {
    state.baitStock[bait.id] -= 1;
    if (state.baitStock[bait.id] <= 0 && bait.id !== 'worm') {
      toast(state, `Out of ${bait.name}`, 'Back to Dock Worms. The shop sells more (G).', 2.6);
    }
  }
  state.zone = state.power < 36 ? 0 : state.power < 72 ? 1 : 2;
  const targetX = ZONE_X[state.zone] + (state.power % 36) * 2.2 + state.wind * 26;
  const startX = 452, startY = 210;
  const flight = 0.85 + state.power / 220;
  state.bobber = {
    x: startX, y: startY,
    vx: (targetX - startX) / flight,
    vy: (WATER_Y + 16 - startY) / flight - 0.5 * 900 * flight,
    landed: false,
    targetX,
  };
  state.phase = 'casting';
  state.castCount += 1;
  sound.cast();
}

function landBobber(state, sound) {
  const b = state.bobber;
  b.landed = true;
  b.y = WATER_Y + 16;
  state.phase = 'waiting';
  const spot = SPOTS[state.spot];
  const bait = currentBait(state);
  const base = 2.6 + Math.random() * 4.6;
  state.waitTimer = base / (spot.biteSpeed * bait.biteSpeed);
  state.nibbleTimer = 0.9 + Math.random() * 1.4;
  state.nibbling = 0;
  splash(state, b.x, WATER_Y + 14, 16);
  sound.splash(false);
}

export function splash(state, x, y, count = 12, spread = 90) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x, y,
      vx: (Math.random() - 0.5) * spread,
      vy: -(40 + Math.random() * 130),
      life: 0.55 + Math.random() * 0.4,
      age: 0,
      r: 1.6 + Math.random() * 2.6,
    });
  }
  state.ripples.push({ x, y: y + 2, r: 8, alpha: 0.75 });
}

// ---- choosing the fish ---------------------------------------------------

export function chooseFish(state) {
  const phase = phaseAt(state.dayT);
  const bait = currentBait(state);
  const spot = SPOTS[state.spot];
  const duskBoost = phase === 2 ? state.upgrades.lantern * 0.5 : 0;
  const rarityBoost = bait.rarityBoost + spot.rarityBoost + duskBoost;
  const pool = [];
  for (const sp of SPECIES) {
    let w = Math.pow(0.42, sp.rarity - 1) * 100;
    if (!sp.spots.includes(state.spot)) w *= 0.06;
    if (!sp.zones.includes(state.zone)) w *= 0.14;
    if (!sp.phases.includes(phase)) w *= sp.rarity >= 4 ? 0.02 : 0.22;
    w *= Math.pow(1.9, (sp.rarity - 1) * rarityBoost * 0.55);
    pool.push({ sp, w });
  }
  let total = pool.reduce((sum, p) => sum + p.w, 0);
  let roll = Math.random() * total;
  let chosen = pool[0].sp;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) { chosen = p.sp; break; }
  }
  // Weight skews small; a perfect hook later nudges value, not size.
  const skew = Math.pow(Math.random(), 1.6);
  const kg = chosen.minKg + (chosen.maxKg - chosen.minKg) * skew;
  return { species: chosen, kg: Math.round(kg * 10) / 10 };
}

// ---- the bite and the fight ----------------------------------------------

export function pressAction(state, sound) {
  // One button does the moment's job: hook on the bite, or startle on a nibble.
  if (state.phase === 'bite') {
    state.hookGrade = state.biteAge < 0.28 ? 'PERFECT HOOK' : state.biteAge < 0.6 ? 'Clean hook' : 'Just in time';
    const fish = state.pendingFish || chooseFish(state);
    state.fight = {
      species: fish.species,
      kg: fish.kg,
      distance: 62 + state.zone * 16 + fish.species.fight * 6,
      maxDistance: 118,
      tension: 34,
      stamina: 55 + fish.species.fight * 34 + fish.kg * 2.4,
      maxStamina: 55 + fish.species.fight * 34 + fish.kg * 2.4,
      surge: 0, // 0 calm, 1 telegraph, 2 pulling
      surgeTimer: 1.1 + Math.random() * 1.2,
      snapTimer: 0,
      x: state.bobber ? state.bobber.x : 800,
      y: WATER_Y + 74,
      clickTimer: 0,
    };
    state.phase = 'reeling';
    state.bobber = null;
    splash(state, state.fight.x, WATER_Y + 12, 22, 130);
    sound.hook();
    toast(state, `${state.hookGrade}!`, 'Hold to reel. Ease off when it surges — watch the tension.', 2.4);
    return 'hooked';
  }
  if (state.phase === 'waiting') {
    // Struck too soon: the fish bolts and the bait is gone.
    state.phase = 'idle';
    state.bobber = null;
    state.wind = rollWind();
    sound.escape();
    toast(state, 'Too soon!', 'That was only a nibble. Wait for the bobber to plunge and the ! to flash.', 2.8);
    return 'startled';
  }
  return null;
}

export function snapPoint(state) {
  return 100 + state.upgrades.line * 12;
}

function updateFight(state, dt, holding, sound) {
  const f = state.fight;
  const rodBonus = 1 + state.upgrades.rod * 0.18;
  f.surgeTimer -= dt;
  if (f.surgeTimer <= 0) {
    if (f.surge === 0) { f.surge = 1; f.surgeTimer = 0.55; }
    else if (f.surge === 1) { f.surge = 2; f.surgeTimer = 0.9 + Math.random() * 0.9; sound.strain(); }
    else { f.surge = 0; f.surgeTimer = (1.5 + Math.random() * 1.6) / (0.7 + f.species.fight * 0.35); }
  }
  const pulling = f.surge === 2;
  if (holding) {
    const gain = (pulling ? 2.2 : 10.5) * rodBonus * (f.stamina <= 0 ? 1.7 : 1);
    f.distance -= gain * dt;
    f.tension += (pulling ? 34 : 15) * f.species.fight * dt * (f.stamina <= 0 ? 0.55 : 1);
    f.clickTimer -= dt;
    if (f.clickTimer <= 0) { sound.reelClick(); f.clickTimer = 0.09; }
    if (f.tension > 42 && f.tension < 86) f.stamina -= 13 * rodBonus * dt;
    else f.stamina -= 5 * dt;
  } else {
    f.tension -= 46 * dt;
    f.distance += (pulling ? 7.5 * f.species.fight : 0.8) * dt;
    f.stamina -= 1.6 * dt;
  }
  if (pulling && !holding) f.tension += 6 * dt;
  f.tension = clamp(f.tension, 0, snapPoint(state) + 14);
  f.stamina = Math.max(0, f.stamina);
  state.rodBend = clamp(0.22 + f.tension / 130, 0, 1);

  // The fish shows itself under the surface, thrashing toward open water.
  const targetX = 420 + f.distance * 6.4;
  f.x += (targetX - f.x) * Math.min(1, dt * 2.2);
  f.y = WATER_Y + 62 + Math.sin(state.time * (pulling ? 9 : 4)) * (pulling ? 13 : 6) + f.distance * 0.35;
  if (pulling && Math.random() < dt * 7) splash(state, f.x, WATER_Y + 12, 5, 80);

  if (f.tension >= snapPoint(state)) {
    f.snapTimer += dt;
    if (f.snapTimer > 0.38) {
      state.fight = null;
      state.bobber = null;
      state.phase = 'idle';
      state.wind = rollWind();
      sound.snap();
      toast(state, 'The line snapped!', 'Ease off during a surge, or buy Braided Line in the shop (G).', 3.4);
      return;
    }
  } else {
    f.snapTimer = Math.max(0, f.snapTimer - dt * 2);
  }
  if (f.distance >= f.maxDistance) {
    state.fight = null;
    state.bobber = null;
    state.phase = 'idle';
    state.wind = rollWind();
    sound.escape();
    toast(state, 'It slipped the hook…', 'Reel while it rests; giving line forever lets it reach deep water.', 3.2);
    return;
  }
  if (f.distance <= 0) landFish(state, sound);
}

function landFish(state, sound) {
  const f = state.fight;
  const creelBonus = 1 + state.upgrades.creel * 0.15;
  const hookBonus = state.hookGrade === 'PERFECT HOOK' ? 1.25 : 1;
  const value = Math.max(2, Math.round(f.kg * f.species.coinsPerKg * creelBonus * hookBonus));
  const isNew = !state.logbook[f.species.id];
  const entry = state.logbook[f.species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, f.kg);
  state.logbook[f.species.id] = entry;
  const record = {
    species: f.species, kg: f.kg, value, isNew,
    spot: SPOTS[state.spot].name, phase: phaseName(state), hook: state.hookGrade,
  };
  state.catches.push(record);
  state.lastCatch = record;
  state.coins += value;
  state.totalWorth += value;
  if (!state.bestCatch || value > state.bestCatch.value) state.bestCatch = record;
  splash(state, 360, WATER_Y + 10, 30, 150);
  state.fight = null;
  state.bobber = null;
  state.phase = 'caught';
  sound.catchFanfare(f.species.rarity);
}

export function dismissCatch(state) {
  if (state.phase !== 'caught') return;
  state.phase = 'idle';
  state.wind = rollWind();
  if (state.baitStock[currentBait(state).id] <= 0) state.bait = 0;
}

// ---- the shop --------------------------------------------------------------

export function shopRows(state) {
  const rows = [];
  for (const bait of BAITS) {
    if (bait.id === 'worm') continue;
    rows.push({
      kind: 'bait', id: bait.id, name: `${bait.name} ×3`, price: bait.price * 3,
      note: bait.note, owned: `in pouch: ${state.baitStock[bait.id]}`,
      canBuy: state.coins >= bait.price * 3,
    });
  }
  for (const up of UPGRADES) {
    const lvl = state.upgrades[up.id];
    const maxed = lvl >= up.max;
    rows.push({
      kind: 'upgrade', id: up.id, name: up.name, price: maxed ? null : up.prices[lvl],
      note: up.note, owned: maxed ? 'fully upgraded' : `level ${lvl} → ${lvl + 1} · ${up.effect(lvl + 1)}`,
      canBuy: !maxed && state.coins >= up.prices[lvl],
    });
  }
  return rows;
}

export function buyRow(state, row, sound) {
  if (!row || row.price === null || state.coins < row.price) {
    sound.denied();
    return false;
  }
  state.coins -= row.price;
  if (row.kind === 'bait') {
    state.baitStock[row.id] += 3;
    toast(state, `Bought ${row.name}`, 'Press Q to change bait between casts.', 2.4);
  } else {
    state.upgrades[row.id] += 1;
    const up = UPGRADES.find((u) => u.id === row.id);
    toast(state, `${up.name} level ${state.upgrades[row.id]}`, up.effect(state.upgrades[row.id]), 2.6);
  }
  sound.buy();
  return true;
}

// ---- per-frame update ------------------------------------------------------

export function update(state, dt, input, sound) {
  state.time += dt;
  // Ambient fish always swim, even behind the title.
  for (const fish of state.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.wobble += dt * 3;
    if (fish.x < 340) fish.dir = 1;
    if (fish.x > 1230) fish.dir = -1;
  }
  for (const r of state.ripples) { r.r += dt * 46; r.alpha -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
  for (const s of state.splashes) {
    s.age += dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 520 * dt;
  }
  state.splashes = state.splashes.filter((s) => s.age < s.life && s.y < WATER_Y + 60);
  if (state.bobber && state.bobber.landed && Math.random() < dt * 0.8) {
    state.ripples.push({ x: state.bobber.x, y: WATER_Y + 18, r: 7, alpha: 0.5 });
  }

  if (state.overlay || state.phase === 'title' || state.phase === 'dayend' || state.phase === 'caught') {
    state.rodBend += (0 - state.rodBend) * Math.min(1, dt * 4);
    return;
  }

  // The day runs while you fish.
  state.timeLeft -= dt;
  state.dayT = clamp(1 - state.timeLeft / DAY_SECONDS, 0, 1);
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'dayend';
    state.fight = null;
    state.bobber = null;
    sound.dayEnd();
    return;
  }

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt * 88;
    if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.rodBend = state.power / 260;
  } else if (state.phase === 'casting') {
    const b = state.bobber;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 900 * dt;
    if (b.y >= WATER_Y + 16 && b.vy > 0) landBobber(state, sound);
  } else if (state.phase === 'waiting') {
    state.rodBend += (0.06 - state.rodBend) * Math.min(1, dt * 4);
    state.waitTimer -= dt;
    state.nibbleTimer -= dt;
    state.nibbling = Math.max(0, state.nibbling - dt);
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.7) {
      state.nibbling = 0.45;
      state.nibbleTimer = 1.1 + Math.random() * 1.8;
      if (state.bobber) state.ripples.push({ x: state.bobber.x, y: WATER_Y + 18, r: 6, alpha: 0.65 });
      sound.nibble();
    }
    if (state.waitTimer <= 0) {
      state.phase = 'bite';
      state.biteAge = 0;
      state.biteTimer = 0.95;
      state.pendingFish = chooseFish(state);
      if (state.bobber) splash(state, state.bobber.x, WATER_Y + 12, 14, 100);
      sound.bite();
    }
  } else if (state.phase === 'bite') {
    state.biteAge += dt;
    state.biteTimer -= dt;
    state.rodBend = 0.34 + Math.sin(state.time * 26) * 0.05;
    if (state.biteTimer <= 0) {
      state.phase = 'idle';
      state.bobber = null;
      state.pendingFish = null;
      state.wind = rollWind();
      sound.escape();
      toast(state, 'It spat the hook…', 'Strike the instant the bobber plunges and the ! appears.', 2.8);
    }
  } else if (state.phase === 'reeling') {
    updateFight(state, dt, input.holding, sound);
  } else {
    state.rodBend += (0 - state.rodBend) * Math.min(1, dt * 4);
  }
}

export { speciesById };
