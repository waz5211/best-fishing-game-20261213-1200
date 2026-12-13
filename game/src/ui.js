// Emberfin Cove interface: HUD, title, catch card, logbook, shop and the
// end-of-day tally. Everything is drawn on the canvas so the whole game is
// one picture; buttons register their hit-boxes on state.buttons each frame.

import { SPECIES, SPOTS, BAITS, UPGRADES, RARITY_NAMES, RARITY_COLORS } from './species.js';
import { ZONE_NAMES, ZONE_X, DAY_SECONDS, phaseName, currentBait, shopRows, snapPoint } from './engine.js';
import { W, H, WATER_Y, drawSky, drawWater, drawReeds, drawDockAndAngler, drawFish, drawBobber, drawRipple, rounded, clamp } from './art.js';

const INK = '#17303e';
const PAPER = 'rgba(255,248,232,0.96)';
const GOLD = '#ffb340';

function text(ctx, str, x, y, { size = 20, color = INK, align = 'left', weight = '700', font = '"Trebuchet MS", system-ui, sans-serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = PAPER) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,24,36,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  rounded(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(122,84,38,0.55)';
  ctx.lineWidth = 2.5;
  rounded(ctx, x, y, w, h, 20);
  ctx.stroke();
}

function button(state, ctx, id, x, y, w, h, label, { fill = '#2e7d8f', color = '#ffffff', size = 19, disabled = false } = {}) {
  const hover = !disabled && state.mouse && state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.fillStyle = disabled ? '#9db3ba' : hover ? '#3799ad' : fill;
  rounded(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,35,48,0.35)';
  ctx.lineWidth = 1.6;
  rounded(ctx, x, y, w, h, 12);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { size, color, align: 'center' });
  if (!disabled) state.buttons.push({ id, x, y, w, h });
}

function stars(ctx, x, y, rarity, size = 15, align = 'left') {
  const str = '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
  text(ctx, str, x, y, { size, color: RARITY_COLORS[rarity], align });
}

function clockText(state) {
  const mins = Math.max(0, Math.ceil(state.timeLeft));
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
}

export function drawScene(ctx, state) {
  const t = state.time;
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);

  // Ambient fish silhouettes under the surface.
  for (const fish of state.ambientFish) {
    const y = fish.y + Math.sin(fish.wobble) * 5;
    drawFish(ctx, fish.x, y, fish.size, fish.species, {
      flip: fish.dir < 0, wiggle: t * 5 + fish.wobble, silhouette: true, alpha: 0.34,
    });
  }

  // Cast target zones while charging.
  if (state.phase === 'charging') {
    const zone = state.power < 36 ? 0 : state.power < 72 ? 1 : 2;
    ZONE_X.forEach((zx, i) => {
      const active = i === zone;
      ctx.save();
      ctx.globalAlpha = active ? 0.95 : 0.45;
      ctx.strokeStyle = active ? GOLD : '#eafcff';
      ctx.lineWidth = active ? 4 : 2.4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.ellipse(zx + state.wind * 26, WATER_Y + 18, 92, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      text(ctx, ZONE_NAMES[i].toUpperCase(), zx + state.wind * 26, WATER_Y + 52, {
        size: 17, color: active ? '#ffe9a8' : '#dff4fb', align: 'center',
      });
      ctx.restore();
    });
  }

  drawReeds(ctx, t, state.spot);
  const { tip } = drawDockAndAngler(ctx, state, t);

  for (const r of state.ripples) drawRipple(ctx, r.x, r.y, r.r, Math.max(0, r.alpha));

  // The hooked fish, on the end of the line.
  if (state.phase === 'reeling' && state.fight) {
    const f = state.fight;
    const size = clamp(120 + f.kg * 16, 130, 300);
    drawFish(ctx, f.x, f.y, size, f.species, {
      flip: true, wiggle: t * (f.surge === 2 ? 16 : 8), alpha: 0.96,
    });
    // Line from rod tip to the fish's mouth, sagging with slack.
    const mouthX = f.x - size * 0.5, mouthY = f.y - 4;
    const sag = clamp(90 - f.tension, 6, 90);
    ctx.strokeStyle = f.tension > snapPoint(state) * 0.86 ? '#ff5a4e' : 'rgba(255,255,255,0.92)';
    ctx.lineWidth = f.tension > snapPoint(state) * 0.86 ? 3.2 : 2.2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + mouthX) / 2, (tip.y + mouthY) / 2 + sag, mouthX, mouthY);
    ctx.stroke();
    if (f.surge === 1) {
      text(ctx, '!', f.x, f.y - 86, { size: 52, color: '#ffd23e', align: 'center', weight: '900' });
      text(ctx, 'IT IS ABOUT TO RUN', f.x, f.y - 48, { size: 17, color: '#ffe9a8', align: 'center' });
    }
  }

  // Bobber and its line.
  if (state.bobber) {
    const b = state.bobber;
    const by = b.landed ? WATER_Y + 16 + (state.phase === 'bite' ? 10 : state.nibbling > 0 ? 5 : 0) : b.y;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = b.landed ? 46 : 10;
    ctx.quadraticCurveTo((tip.x + b.x) / 2, (tip.y + by) / 2 + sag, b.x, by - 14);
    ctx.stroke();
    drawBobber(ctx, b.x, by, t, state.phase === 'bite');
    if (state.phase === 'bite') {
      const pulse = 1 + Math.sin(t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, by - 74);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.stroke();
      text(ctx, '!', 0, 2, { size: 40, color: '#ffffff', align: 'center', weight: '900' });
      ctx.restore();
      text(ctx, 'STRIKE!', b.x, by - 122, { size: 30, color: '#ffffff', align: 'center', weight: '900' });
    }
  }

  // Splash droplets.
  ctx.fillStyle = 'rgba(234,252,255,0.9)';
  for (const s of state.splashes) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  if (state.phase === 'title') return;
  // Top bar.
  ctx.fillStyle = 'rgba(10,34,48,0.72)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = 'rgba(255,179,64,0.9)';
  ctx.fillRect(0, 58, W, 3);

  text(ctx, 'EMBERFIN COVE', 22, 30, { size: 21, color: '#ffe9c4', weight: '900' });
  // Day clock with a little sun track.
  const trackX = 250, trackW = 210;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(trackX, 34); ctx.lineTo(trackX + trackW, 34); ctx.stroke();
  const sunPos = trackX + state.dayT * trackW;
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(sunPos, 34 - Math.sin(state.dayT * Math.PI) * 13, 8, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${phaseName(state)} · ${clockText(state)} of light left`, trackX + trackW / 2, 14, { size: 15, color: '#cfe8f2', align: 'center' });

  const stats = [
    [`Caught ${state.catches.length}`, '#ffffff'],
    [`Worth ${state.totalWorth} coins`, '#ffe9a8'],
    [`Purse ${state.coins}`, GOLD],
  ];
  let sx = 510;
  for (const [label, color] of stats) {
    text(ctx, label, sx, 30, { size: 20, color });
    sx += ctx.measureText(label).width + 34;
  }

  button(state, ctx, 'log', 1012, 9, 76, 40, 'Log L', { size: 17 });
  button(state, ctx, 'shop', 1096, 9, 82, 40, 'Shop G', { size: 17, fill: '#b97a1e' });
  button(state, ctx, 'mute', 1186, 9, 40, 40, state.muted ? '✕' : '♪', { size: 19 });
  button(state, ctx, 'pause', 1234, 9, 36, 40, '❚❚', { size: 15 });

  // Spot tabs and bait, bottom-left above the hint bar.
  SPOTS.forEach((spot, i) => {
    const x = 18 + i * 168, y = H - 108;
    const active = state.spot === i;
    ctx.fillStyle = active ? 'rgba(255,179,64,0.95)' : 'rgba(10,34,48,0.66)';
    rounded(ctx, x, y, 158, 40, 11); ctx.fill();
    text(ctx, `${spot.key} · ${spot.name.replace('The ', '')}`, x + 79, y + 21, {
      size: 16.5, color: active ? INK : '#eaf6fb', align: 'center',
    });
    state.buttons.push({ id: `spot-${i}`, x, y, w: 158, h: 40 });
  });
  const bait = currentBait(state);
  const stock = state.baitStock[bait.id] === Infinity ? '∞' : state.baitStock[bait.id];
  ctx.fillStyle = 'rgba(10,34,48,0.66)';
  rounded(ctx, 530, H - 108, 252, 40, 11); ctx.fill();
  ctx.fillStyle = bait.color;
  ctx.beginPath(); ctx.arc(552, H - 88, 8, 0, Math.PI * 2); ctx.fill();
  text(ctx, `Q · ${bait.name} × ${stock}`, 570, H - 87, { size: 16.5, color: '#eaf6fb' });
  state.buttons.push({ id: 'bait', x: 530, y: H - 108, w: 252, h: 40 });

  // Wind.
  const windLabel = state.wind === 0 ? 'Wind calm' : `Wind ${state.wind > 0 ? '→'.repeat(state.wind) : '←'.repeat(-state.wind)}`;
  ctx.fillStyle = 'rgba(10,34,48,0.66)';
  rounded(ctx, 794, H - 108, 150, 40, 11); ctx.fill();
  text(ctx, windLabel, 869, H - 87, { size: 16.5, color: '#cfe8f2', align: 'center' });

  drawHintBar(ctx, state);
  if (state.phase === 'charging') drawPowerMeter(ctx, state);
  if (state.phase === 'reeling' && state.fight) drawFightMeters(ctx, state);
  if (state.toast && state.time < state.toast.until && !state.overlay
    && state.phase !== 'caught' && state.phase !== 'dayend') drawToast(ctx, state);
}

function drawHintBar(ctx, state) {
  const hints = {
    idle: 'Hold SPACE / mouse to charge a cast — release to throw.  1/2/3 spot · Q bait · L log · G shop · P pause',
    charging: 'Release to cast! Near = quick small fish · Far = slow, heavy, dangerous. Mind the wind.',
    casting: '…',
    waiting: 'Watch the bobber. Nibbles dip it — a real bite plunges it with a red !  Strike then, not before.',
    bite: 'STRIKE NOW — SPACE or click!',
    reeling: 'HOLD to reel · RELEASE when it surges. Keep tension out of the red or the line snaps.',
    caught: 'Click or press SPACE to keep fishing.',
    dayend: 'The light is gone.',
  };
  ctx.fillStyle = 'rgba(8,28,40,0.82)';
  ctx.fillRect(0, H - 52, W, 52);
  text(ctx, hints[state.phase] || '', W / 2, H - 26, { size: 19, color: '#eaf6fb', align: 'center', weight: '600' });
}

function drawPowerMeter(ctx, state) {
  const x = 440, y = 108, w = 400, h = 30;
  panel(ctx, x - 18, y - 46, w + 36, 104);
  text(ctx, 'CAST POWER', x + w / 2, y - 24, { size: 19, color: INK, align: 'center', weight: '900' });
  const zones = [[0, 0.36, '#7fd08a', 'NEAR'], [0.36, 0.72, '#5fb6e8', 'MID'], [0.72, 1, '#ffb340', 'FAR']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x + a * w, y, (b - a) * w, h);
    ctx.globalAlpha = 1;
    text(ctx, label, x + ((a + b) / 2) * w, y + h / 2 + 1, { size: 15, color: INK, align: 'center' });
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  const px = x + (state.power / 100) * w;
  ctx.fillStyle = '#e23b2e';
  ctx.beginPath();
  ctx.moveTo(px, y - 8); ctx.lineTo(px - 9, y - 22); ctx.lineTo(px + 9, y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(px - 2, y, 4, h);
}

function drawFightMeters(ctx, state) {
  const f = state.fight;
  const x = 790, y = 84, w = 440;
  panel(ctx, x - 20, y - 16, w + 40, 182);
  text(ctx, f.species.name, x, y + 12, { size: 26, color: INK, weight: '900' });
  stars(ctx, x + w, y + 12, f.species.rarity, 18, 'right');
  text(ctx, `${f.kg.toFixed(1)} kg · ${RARITY_NAMES[f.species.rarity]}`, x, y + 40, { size: 17, color: '#5a6d76' });

  const meter = (label, value, max, my, colorFn) => {
    text(ctx, label, x, my, { size: 15.5, color: '#41565f' });
    ctx.fillStyle = 'rgba(23,48,62,0.14)';
    rounded(ctx, x + 92, my - 10, w - 92, 20, 9); ctx.fill();
    ctx.fillStyle = colorFn(value / max);
    const fw = clamp(value / max, 0, 1) * (w - 92);
    if (fw > 4) { rounded(ctx, x + 92, my - 10, fw, 20, 9); ctx.fill(); }
  };
  meter('Distance', f.distance, f.maxDistance, y + 70, () => '#2e9db8');
  const snap = snapPoint(state);
  meter('Tension', f.tension, snap, y + 98, (k) => (k > 0.86 ? '#e23b2e' : k > 0.62 ? '#ffb340' : '#7fd08a'));
  // Sweet-spot band on the tension meter.
  ctx.strokeStyle = 'rgba(23,48,62,0.55)';
  ctx.lineWidth = 2;
  const bx = x + 92 + (42 / snap) * (w - 92);
  const bw = ((86 - 42) / snap) * (w - 92);
  ctx.strokeRect(bx, y + 88, bw, 20);
  meter('Stamina', f.stamina, f.maxStamina, y + 126, () => '#c792ff');
  if (f.surge === 2) {
    text(ctx, 'SURGE — EASE OFF!', x + w / 2, y + 152, { size: 19, color: '#e23b2e', align: 'center', weight: '900' });
  } else if (f.tension >= snap) {
    text(ctx, 'LINE ABOUT TO SNAP!', x + w / 2, y + 152, { size: 19, color: '#e23b2e', align: 'center', weight: '900' });
  } else {
    text(ctx, 'reel inside the boxed sweet spot to tire it', x + w / 2, y + 152, { size: 14.5, color: '#5a6d76', align: 'center', weight: '600' });
  }
}

function drawToast(ctx, state) {
  const { text: headline, sub } = state.toast;
  ctx.font = '900 30px "Trebuchet MS", system-ui, sans-serif';
  const w = Math.max(ctx.measureText(headline).width, sub ? sub.length * 9.4 : 0) + 64;
  const x = (W - w) / 2, y = 84;
  ctx.fillStyle = 'rgba(10,34,48,0.86)';
  rounded(ctx, x, y, w, sub ? 86 : 58, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,64,0.8)'; ctx.lineWidth = 2;
  rounded(ctx, x, y, w, sub ? 86 : 58, 16); ctx.stroke();
  text(ctx, headline, W / 2, y + 30, { size: 29, color: '#ffe9c4', align: 'center', weight: '900' });
  if (sub) text(ctx, sub, W / 2, y + 62, { size: 17.5, color: '#cfe8f2', align: 'center', weight: '600' });
}

export function drawTitle(ctx, state) {
  const t = state.time;
  // A leaping Emberfin over the title water.
  const leap = Math.abs(Math.sin(t * 0.9));
  const ember = SPECIES[SPECIES.length - 1];
  drawFish(ctx, 972, WATER_Y - 16 - leap * 104, 238, ember, {
    flip: Math.cos(t * 0.9) > 0, wiggle: t * 12,
  });
  if (leap < 0.12) drawRipple(ctx, 972, WATER_Y + 16, 54 + (0.12 - leap) * 460, 0.6);

  ctx.fillStyle = 'rgba(8,28,40,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 92, 64, 700, 530, 'rgba(255,248,232,0.97)');
  text(ctx, 'EMBERFIN COVE', 442, 152, { size: 66, color: INK, align: 'center', weight: '900', font: 'Georgia, "Times New Roman", serif' });
  text(ctx, "—  one day's catch  —", 442, 202, { size: 25, color: '#b97a1e', align: 'center', weight: '700', font: 'Georgia, serif' });
  const lines = [
    'You have one day of light on a small, strange cove.',
    'Cast into near, mid or far water. Read the bobber:',
    'nibbles lie, the plunge tells the truth.',
    'Hook it, then fight it — reel while it rests,',
    'give line when it surges, and never let the',
    'tension sit in the red.',
    '',
    'Twelve species live here. Dawn, midday and dusk',
    'each keep their own secrets, and something',
    'ember-bright rises at last light…',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 442, 244 + i * 26, { size: 20.5, color: '#33505e', align: 'center', weight: '600' });
  });
  button(state, ctx, 'start', 292, 514, 300, 58, '▶  Start fishing', { size: 25, fill: '#d96f32' });
  text(ctx, 'SPACE / mouse: cast, strike, reel   ·   1/2/3 spots   ·   Q bait   ·   L log   ·   G shop', 640, H - 30, {
    size: 18, color: '#eaf6fb', align: 'center', weight: '600',
  });
}

export function drawCatchCard(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  ctx.fillStyle = 'rgba(8,28,40,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 330, 108, 620, 470);
  text(ctx, c.hook === 'PERFECT HOOK' ? 'PERFECT HOOK!' : 'CAUGHT!', 640, 158, {
    size: 40, color: c.hook === 'PERFECT HOOK' ? '#d96f32' : INK, align: 'center', weight: '900',
    font: 'Georgia, serif',
  });
  if (c.isNew) {
    ctx.save();
    ctx.translate(852, 196);
    ctx.rotate(0.24);
    ctx.strokeStyle = '#e23b2e';
    ctx.lineWidth = 3.4;
    rounded(ctx, -86, -24, 172, 48, 10); ctx.stroke();
    text(ctx, 'NEW SPECIES', 0, 1, { size: 24, color: '#e23b2e', align: 'center', weight: '900' });
    ctx.restore();
  }
  // The fish, big, over a painted pool.
  ctx.fillStyle = 'rgba(46,157,184,0.20)';
  ctx.beginPath(); ctx.ellipse(640, 308, 252, 92, 0, 0, Math.PI * 2); ctx.fill();
  const size = clamp(300 + c.kg * 14, 320, 520);
  drawFish(ctx, 640, 300, size, c.species, { wiggle: state.time * 7 });
  text(ctx, c.species.name, 640, 428, { size: 42, color: INK, align: 'center', weight: '900', font: 'Georgia, serif' });
  stars(ctx, 640, 466, c.species.rarity, 22, 'center');
  text(ctx, `${RARITY_NAMES[c.species.rarity]} · ${c.kg.toFixed(1)} kg · ${c.spot} · ${c.phase}`, 640, 498, {
    size: 20, color: '#41565f', align: 'center',
  });
  text(ctx, `Worth ${c.value} coins   ·   Day so far: ${state.catches.length} fish, ${state.totalWorth} coins`, 640, 530, {
    size: 21, color: '#b97a1e', align: 'center', weight: '900',
  });
  button(state, ctx, 'keep-fishing', 490, 556 - 44 + 58, 300, 52, 'Keep fishing  (SPACE)', { size: 21, fill: '#d96f32' });
}

export function drawLogbook(ctx, state) {
  ctx.fillStyle = 'rgba(8,28,40,0.58)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 70, 52, 1140, 616);
  text(ctx, "The Day's Log", 110, 98, { size: 38, color: INK, weight: '900', font: 'Georgia, serif' });
  const found = Object.keys(state.logbook).length;
  text(ctx, `${state.catches.length} fish caught · worth ${state.totalWorth} coins · purse ${state.coins} · ${found} of ${SPECIES.length} species found`,
    110, 134, { size: 20, color: '#b97a1e', weight: '800' });
  button(state, ctx, 'close-overlay', 1108, 72, 64, 44, '✕', { size: 22, fill: '#c94f43' });

  // Species grid.
  const cols = 4, cellW = 262, cellH = 118, startX = 102, startY = 162;
  SPECIES.forEach((sp, i) => {
    const x = startX + (i % cols) * (cellW + 10);
    const y = startY + Math.floor(i / cols) * (cellH + 12);
    const entry = state.logbook[sp.id];
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.75)' : 'rgba(23,48,62,0.10)';
    rounded(ctx, x, y, cellW, cellH, 14); ctx.fill();
    ctx.strokeStyle = entry ? RARITY_COLORS[sp.rarity] : 'rgba(23,48,62,0.25)';
    ctx.lineWidth = entry ? 2.6 : 1.6;
    rounded(ctx, x, y, cellW, cellH, 14); ctx.stroke();
    drawFish(ctx, x + 72, y + 46, 96, sp, { silhouette: !entry, wiggle: state.time * 4 + i, alpha: entry ? 1 : 0.8 });
    text(ctx, entry ? sp.name : '???', x + 130, y + 30, { size: 16.5, color: INK, weight: '900' });
    stars(ctx, x + 132, y + 56, sp.rarity, 14.5);
    text(ctx, entry ? `× ${entry.count} · best ${entry.bestKg.toFixed(1)} kg` : 'not yet caught',
      x + 132, y + 82, { size: 15, color: '#5a6d76', weight: '600' });
    text(ctx, entry ? RARITY_NAMES[sp.rarity] : sp.phases.map((p) => ['dawn', 'midday', 'dusk'][p]).join(' · '),
      x + 20, y + cellH - 18, { size: 14.5, color: '#7a8b93', weight: '600' });
  });

  // Recent catches strip.
  const recent = state.catches.slice(-5).reverse();
  const label = recent.length
    ? 'Latest: ' + recent.map((c) => `${c.species.name} ${c.kg.toFixed(1)}kg (${c.value}c)`).join('   ·   ')
    : 'Nothing in the creel yet — the cove is waiting.';
  text(ctx, label, 640, 640, { size: 17.5, color: '#41565f', align: 'center', weight: '700' });
}

export function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(8,28,40,0.58)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 44, 900, 632);
  text(ctx, 'Harbour Shop', 232, 92, { size: 38, color: INK, weight: '900', font: 'Georgia, serif' });
  text(ctx, `Purse: ${state.coins} coins · today's catch is worth ${state.totalWorth} coins`, 232, 126, {
    size: 20, color: '#b97a1e', weight: '800',
  });
  button(state, ctx, 'close-overlay', 1008, 64, 64, 44, '✕', { size: 22, fill: '#c94f43' });

  const rows = shopRows(state);
  rows.forEach((row, i) => {
    const y = 146 + i * 68;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    rounded(ctx, 226, y, 828, 58, 13); ctx.fill();
    ctx.strokeStyle = 'rgba(122,84,38,0.35)';
    ctx.lineWidth = 1.6;
    rounded(ctx, 226, y, 828, 58, 13); ctx.stroke();
    const bait = BAITS.find((b) => b.id === row.id);
    if (bait) {
      ctx.fillStyle = bait.color;
      ctx.beginPath(); ctx.arc(262, y + 31, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(23,48,62,0.4)'; ctx.stroke();
    } else {
      text(ctx, '⚙', 262, y + 32, { size: 26, color: '#b97a1e', align: 'center' });
    }
    text(ctx, row.name, 292, y + 21, { size: 21, color: INK, weight: '900' });
    text(ctx, `${row.note}  (${row.owned})`, 292, y + 45, { size: 15.5, color: '#5a6d76', weight: '600' });
    if (row.price === null) {
      text(ctx, 'MAX', 986, y + 32, { size: 19, color: '#7a8b93', align: 'center', weight: '900' });
    } else {
      button(state, ctx, `buy-${i}`, 912, y + 10, 124, 42, `${row.price} coins`, {
        size: 18, fill: '#b97a1e', disabled: !row.canBuy,
      });
    }
  });
  text(ctx, 'Click a price to buy. Bait is spent per cast; gear lasts all day. Esc / G closes.', 640, 644, {
    size: 16.5, color: '#5a6d76', align: 'center', weight: '600',
  });
}

export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(8,28,40,0.58)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 390, 150, 500, 400);
  text(ctx, 'Paused', 640, 208, { size: 44, color: INK, align: 'center', weight: '900', font: 'Georgia, serif' });
  const lines = [
    'Hold SPACE / mouse — charge & cast,',
    'strike on the plunge, hold to reel.',
    '1 / 2 / 3 — fishing spot      Q — bait',
    'L — logbook      G — shop      M — sound',
    'R — restart the day',
    '',
    'Nibbles dip the bobber. A bite plunges it',
    'with a red ! — strike then, not before.',
    'Reel in the tension sweet spot to tire',
    'the fish; ease off when it surges.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 258 + i * 27, { size: 19.5, color: '#33505e', align: 'center', weight: '600' });
  });
  button(state, ctx, 'close-overlay', 510, 476, 260, 50, 'Back to the water', { size: 20, fill: '#d96f32' });
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 76, 700, 540);
  text(ctx, 'Dusk. The cove exhales.', 640, 136, { size: 40, color: INK, align: 'center', weight: '900', font: 'Georgia, serif' });
  const found = Object.keys(state.logbook).length;
  const grade = state.totalWorth >= 900 ? 'Legend of the cove' : state.totalWorth >= 550 ? 'Master angler'
    : state.totalWorth >= 320 ? 'Seasoned hand' : state.totalWorth >= 160 ? 'Promising fisher'
    : state.totalWorth > 0 ? 'A quiet day' : 'The fish win today';
  text(ctx, grade, 640, 182, { size: 27, color: '#b97a1e', align: 'center', weight: '900' });
  const rows = [
    ['Fish caught', `${state.catches.length}`],
    ['Species found', `${found} of ${SPECIES.length}`],
    ['Casts made', `${state.castCount}`],
    ["The day's worth", `${state.totalWorth} coins`],
    ['Coins left in purse', `${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 238 + i * 44;
    text(ctx, label, 420, y, { size: 22, color: '#41565f' });
    text(ctx, value, 860, y, { size: 22, color: INK, align: 'right', weight: '900' });
    ctx.strokeStyle = 'rgba(122,84,38,0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(420, y + 20); ctx.lineTo(860, y + 20); ctx.stroke();
  });
  if (state.bestCatch) {
    const b = state.bestCatch;
    drawFish(ctx, 500, 512, 190, b.species, { wiggle: state.time * 6 });
    text(ctx, `Best of the day: ${b.species.name}, ${b.kg.toFixed(1)} kg — ${b.value} coins`, 640, 512 + 52, {
      size: 20, color: '#33505e', align: 'center', weight: '800',
    });
  } else {
    text(ctx, 'No fish today. Tomorrow the cove forgives.', 640, 512, { size: 20, color: '#33505e', align: 'center' });
  }
  button(state, ctx, 'restart', 490, 640 - 96, 300, 54, 'Fish another day  (R)', { size: 21, fill: '#d96f32' });
}

export function drawOverlays(ctx, state) {
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'caught') drawCatchCard(ctx, state);
  else if (state.phase === 'dayend') drawDayEnd(ctx, state);
  if (state.overlay === 'log') drawLogbook(ctx, state);
  else if (state.overlay === 'shop') drawShop(ctx, state);
  else if (state.overlay === 'pause') drawPause(ctx, state);
}
