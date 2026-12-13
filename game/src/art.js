// Emberfin Cove art: the whole cove is drawn in code on a 1280x720 canvas.
// Sky and water shift from dawn peach through noon blue to dusk ember as the
// day runs down; fish are drawn per species with their own colours and marks.

export const W = 1280;
export const H = 720;
export const WATER_Y = 408; // the surface line

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function mixColor(c1, c2, t) {
  const p = (c) => (c.startsWith('#')
    ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
    : c.match(/\d+/g).slice(0, 3).map(Number));
  const a = p(c1), b = p(c2);
  const m = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Three skies: dawn, noon, dusk. dayT runs 0..1 across the fishing day.
const SKIES = [
  { top: '#7fb2d9', mid: '#f6c98b', low: '#ffe3b3', waterTop: '#4d93a8', waterDeep: '#173f57', sun: '#fff3c4' },
  { top: '#3f8fd2', mid: '#8fd0ee', low: '#d8f2f4', waterTop: '#2e9db8', waterDeep: '#0f4a63', sun: '#fffbe8' },
  { top: '#3a3568', mid: '#b85c7a', low: '#ff9e5e', waterTop: '#4a5f8f', waterDeep: '#141c3d', sun: '#ffb066' },
];

export function paletteAt(dayT) {
  const t = clamp(dayT, 0, 1);
  const [a, b, k] = t < 0.5 ? [SKIES[0], SKIES[1], t * 2] : [SKIES[1], SKIES[2], (t - 0.5) * 2];
  const out = {};
  for (const key of Object.keys(a)) out[key] = mixColor(a[key], b[key], k);
  return out;
}

export function phaseAt(dayT) {
  return dayT < 0.3 ? 0 : dayT < 0.72 ? 1 : 2;
}
export const PHASE_NAMES = ['Dawn', 'Midday', 'Dusk'];

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rounded, clamp, lerp };

export function drawSky(ctx, state, t) {
  const pal = paletteAt(state.dayT);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y + 40);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Sun travelling its arc; a pale moon rises as dusk deepens.
  const sunX = lerp(150, 1130, state.dayT);
  const sunY = 330 - Math.sin(state.dayT * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,240,190,0.85)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();

  if (state.dayT > 0.78) {
    const a = clamp((state.dayT - 0.78) / 0.22, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(1085, 92, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.beginPath(); ctx.arc(1097, 84, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = (i * 67) % 240;
      ctx.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i)));
      ctx.fillRect(sx, sy, 2.2, 2.2);
    }
    ctx.restore();
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + t * (6 + i * 1.7)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 46;
    const s = 0.8 + (i % 3) * 0.28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 42 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5 * s, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far headlands, two ridges.
  const ridge = (base, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fill();
  };
  ridge(WATER_Y - 66, 92, 'rgba(70,105,135,0.55)', 1.7);
  ridge(WATER_Y - 26, 58, 'rgba(43,84,92,0.78)', 4.2);

  // Pine silhouettes on the near ridge.
  ctx.fillStyle = 'rgba(24,58,60,0.9)';
  for (let i = 0; i < 26; i++) {
    const x = 24 + i * 50 + ((i * 37) % 23);
    const y = WATER_Y - 24 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 52;
    const hgt = 22 + ((i * 29) % 18);
    ctx.beginPath();
    ctx.moveTo(x, y - hgt);
    ctx.lineTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.closePath();
    ctx.fill();
  }

  drawLighthouse(ctx, t, state.dayT);
  drawBirds(ctx, t);
}

function drawLighthouse(ctx, t, dayT) {
  const x = 1172, base = WATER_Y + 4;
  ctx.fillStyle = '#54626e';
  ctx.beginPath();
  ctx.ellipse(x + 12, base + 6, 86, 22, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f43';
    const wBottom = 34 - i * 3.4, wTop = 34 - (i + 1) * 3.4, y = base - i * 30;
    ctx.beginPath();
    ctx.moveTo(x - wBottom / 2, y);
    ctx.lineTo(x + wBottom / 2, y);
    ctx.lineTo(x + wTop / 2, y - 30);
    ctx.lineTo(x - wTop / 2, y - 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2c3540';
  ctx.fillRect(x - 13, base - 168, 26, 20);
  ctx.beginPath();
  ctx.moveTo(x - 17, base - 168);
  ctx.lineTo(x, base - 188);
  ctx.lineTo(x + 17, base - 168);
  ctx.closePath();
  ctx.fill();
  const lit = dayT > 0.62;
  ctx.fillStyle = lit ? '#ffe98a' : '#cfd8d2';
  ctx.fillRect(x - 8, base - 164, 16, 13);
  if (lit) {
    const sweep = Math.sin(t * 0.55) * 0.5;
    const grad = ctx.createLinearGradient(x, base - 158, x - 420, base - 158 + sweep * 160);
    grad.addColorStop(0, 'rgba(255,233,138,0.34)');
    grad.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 6, base - 162);
    ctx.lineTo(x - 430, base - 196 + sweep * 170);
    ctx.lineTo(x - 430, base - 118 + sweep * 170);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBirds(ctx, t) {
  ctx.strokeStyle = 'rgba(30,48,66,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 310 + t * (16 + i * 3)) % (W + 160)) - 80;
    const by = 84 + (i % 3) * 34 + Math.sin(t * 1.3 + i * 2) * 6;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

export function drawWater(ctx, state, t) {
  const pal = paletteAt(state.dayT);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mixColor(pal.waterTop, pal.waterDeep, 0.55));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path.
  const sunX = lerp(150, 1130, state.dayT);
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const yy = WATER_Y + 8 + ((i * 53) % 250);
    const spread = 26 + (yy - WATER_Y) * 0.55;
    const xx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 2 + i) * 7;
    ctx.globalAlpha = 0.1 + 0.24 * Math.abs(Math.sin(t * 2.6 + i * 1.3));
    ctx.fillStyle = '#fff2c0';
    ctx.fillRect(xx, yy, 14 + (i % 4) * 7, 2.4);
  }
  ctx.restore();

  // Rolling surface waves.
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 14 + row * 34;
    ctx.strokeStyle = `rgba(255,255,255,${0.20 - row * 0.03})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * (1.5 + row * 0.24) + row * 2.1) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Underwater light shafts and plants.
  ctx.save();
  ctx.globalAlpha = state.dayT > 0.8 ? 0.05 : 0.13;
  ctx.fillStyle = '#dff6ff';
  for (let i = 0; i < 5; i++) {
    const x = 330 + i * 205 + Math.sin(t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 4);
    ctx.lineTo(x + 54, WATER_Y + 4);
    ctx.lineTo(x + 130, H);
    ctx.lineTo(x + 30, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(46,125,90,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = 300 + ((i * 97) % 940);
    const hgt = 34 + ((i * 41) % 66);
    const sway = Math.sin(t * 1.2 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
  }

  // Rocks on the cove floor.
  ctx.fillStyle = 'rgba(30,50,66,0.65)';
  for (let i = 0; i < 9; i++) {
    const x = 340 + i * 112 + ((i * 53) % 40);
    ctx.beginPath();
    ctx.ellipse(x, H - 6, 44 + (i % 3) * 16, 20 + (i % 2) * 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Lily pads near the reeds.
  for (let i = 0; i < 6; i++) {
    const x = 560 + ((i * 137) % 420);
    const y = WATER_Y + 26 + ((i * 47) % 54) + Math.sin(t * 1.6 + i * 2) * 2;
    ctx.fillStyle = '#3f9464';
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 8, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.fill();
    if (i % 3 === 0) {
      ctx.fillStyle = '#ffb7d5';
      ctx.beginPath(); ctx.arc(x + 8, y - 5, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff0a0';
      ctx.beginPath(); ctx.arc(x + 8, y - 5, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawReeds(ctx, t, spot) {
  const clusters = spot === 1 ? [470, 640, 830, 1010] : [1010, 1105];
  for (const baseX of clusters) {
    for (let i = 0; i < 9; i++) {
      const x = baseX + (i - 4) * 11;
      const hgt = 74 + ((i * 37) % 52);
      const sway = Math.sin(t * 1.4 + i * 0.8 + baseX) * 5;
      ctx.strokeStyle = i % 2 ? '#2f7a4d' : '#3f9464';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 30);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 30 - hgt * 0.6, x + sway, WATER_Y + 30 - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = '#7a4a2b';
        rounded(ctx, x + sway - 4, WATER_Y + 22 - hgt, 8, 26, 4);
        ctx.fill();
      }
    }
  }
}

// A fish drawn facing right, centred on (x, y). size is its body length.
export function drawFish(ctx, x, y, size, species, { flip = false, wiggle = 0, silhouette = false, alpha = 1 } = {}) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -1 : 1, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? '#22384a' : species.body;
  const belly = silhouette ? '#22384a' : species.belly;
  const fin = silhouette ? '#1a2c3c' : species.fin;
  const stripe = silhouette ? '#22384a' : species.stripe;
  const tailSwing = Math.sin(wiggle) * s * 0.09;
  const eel = species.pattern === 'eel';

  // Tail fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, 0);
  ctx.quadraticCurveTo(-s * 0.56, -s * 0.26 + tailSwing, -s * 0.60, -s * 0.30 + tailSwing);
  ctx.quadraticCurveTo(-s * 0.49, tailSwing * 0.6, -s * 0.60, s * 0.30 + tailSwing);
  ctx.quadraticCurveTo(-s * 0.56, s * 0.24 + tailSwing, -s * 0.34, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-s * 0.16, -s * (eel ? 0.10 : 0.20));
  ctx.quadraticCurveTo(s * 0.02, -s * (eel ? 0.20 : 0.35), s * 0.20, -s * (eel ? 0.10 : 0.22));
  ctx.quadraticCurveTo(0, -s * 0.16, -s * 0.16, -s * (eel ? 0.10 : 0.20));
  ctx.fill();

  // Body.
  const grad = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  const depth = eel ? 0.13 : 0.27;
  ctx.moveTo(-s * 0.42, 0);
  ctx.quadraticCurveTo(-s * 0.1, -s * depth, s * 0.28, -s * depth * 0.82);
  ctx.quadraticCurveTo(s * 0.52, -s * 0.06, s * 0.52, 0);
  ctx.quadraticCurveTo(s * 0.52, s * 0.08, s * 0.28, s * depth * 0.86);
  ctx.quadraticCurveTo(-s * 0.1, s * depth, -s * 0.42, 0);
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    ctx.clip();
    if (species.pattern === 'bars') {
      ctx.fillStyle = stripe;
      for (let i = 0; i < 4; i++) ctx.fillRect(-s * 0.24 + i * s * 0.17, -s * 0.3, s * 0.07, s * 0.6);
    } else if (species.pattern === 'stripe' || species.pattern === 'ember') {
      ctx.fillStyle = stripe;
      ctx.fillRect(-s * 0.45, -s * 0.045, s * 0.95, s * 0.09);
      if (species.pattern === 'ember') {
        ctx.fillStyle = 'rgba(255,220,120,0.75)';
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          ctx.arc(-s * 0.3 + i * s * 0.11, Math.sin(i * 2.2) * s * 0.12, s * 0.035, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (species.pattern === 'spots') {
      ctx.fillStyle = stripe;
      for (let i = 0; i < 14; i++) {
        const px = -s * 0.34 + ((i * 53) % 80) / 100 * s;
        const py = (((i * 31) % 36) - 18) / 100 * s;
        ctx.beginPath(); ctx.arc(px, py, s * 0.032, 0, Math.PI * 2); ctx.fill();
      }
    } else if (species.pattern === 'patch') {
      ctx.fillStyle = stripe;
      ctx.beginPath(); ctx.ellipse(-s * 0.05, -s * 0.08, s * 0.20, s * 0.15, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s * 0.30, s * 0.10, s * 0.14, s * 0.11, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-s * 0.32, s * 0.08, s * 0.11, s * 0.09, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (species.pattern === 'scales' || species.pattern === 'armor') {
      ctx.strokeStyle = stripe;
      ctx.lineWidth = Math.max(1.4, s * 0.016);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(-s * 0.3 + i * s * 0.13 + (row % 2) * s * 0.06, -s * 0.12 + row * s * 0.12, s * 0.075, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.ellipse(s * 0.08, s * 0.13, s * 0.13, s * 0.055, 0.65 + Math.sin(wiggle * 1.4) * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = silhouette ? '#1a2c3c' : 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.4, s * 0.018);
  ctx.beginPath();
  ctx.arc(s * 0.24, 0, s * 0.17, -1.1, 1.1);
  ctx.stroke();
  if (species.pattern === 'whiskers' && !silhouette) {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = Math.max(1.6, s * 0.02);
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 0.48, dir * s * 0.03);
      ctx.quadraticCurveTo(s * 0.66, dir * s * 0.12, s * 0.60, dir * s * 0.26);
      ctx.stroke();
    }
  }
  if (!silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s * 0.36, -s * 0.07, s * 0.042, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14222c';
    ctx.beginPath(); ctx.arc(s * 0.372, -s * 0.07, s * 0.024, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,34,44,0.65)';
    ctx.lineWidth = Math.max(1.4, s * 0.016);
    ctx.beginPath();
    ctx.arc(s * 0.50, s * 0.02, s * 0.045, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

// The dock, the angler and the rod. rodBend 0..1 pulls the tip toward the fish.
export function drawDockAndAngler(ctx, state, t) {
  const deckY = WATER_Y + 26;
  // Posts and planks.
  ctx.fillStyle = '#5d4230';
  for (const px of [46, 150, 254]) ctx.fillRect(px, deckY, 16, 150);
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(0, deckY - 14, 330, 18);
  ctx.fillStyle = '#75553a';
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, deckY - 14, 3, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, deckY + 2, 330, 4);

  // Lantern post (brighter once bought / at dusk).
  const lampX = 296, lampY = deckY - 118;
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(lampX - 4, lampY, 8, 104);
  const lit = state.upgrades.lantern > 0 || state.dayT > 0.6;
  if (lit) {
    const glow = ctx.createRadialGradient(lampX, lampY - 8, 4, lampX, lampY - 8, 110);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 115, lampY - 123, 230, 230);
  }
  ctx.fillStyle = '#2c3540';
  rounded(ctx, lampX - 13, lampY - 26, 26, 34, 5); ctx.fill();
  ctx.fillStyle = lit ? '#ffd98a' : '#b9c9c2';
  rounded(ctx, lampX - 8, lampY - 21, 16, 24, 3); ctx.fill();

  // Creel basket and bait bucket on the dock.
  ctx.fillStyle = '#a9763c';
  ctx.beginPath();
  ctx.moveTo(52, deckY - 14); ctx.lineTo(58, deckY - 48); ctx.lineTo(104, deckY - 48); ctx.lineTo(110, deckY - 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5426'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(55, deckY - 24 - i * 9); ctx.lineTo(107, deckY - 24 - i * 9); ctx.stroke(); }
  if (state.catches.length > 0) {
    const last = state.catches[state.catches.length - 1];
    drawFish(ctx, 82, deckY - 52, 56, last.species, { wiggle: t * 6 });
  }
  ctx.fillStyle = '#c94f43';
  ctx.beginPath();
  ctx.moveTo(196, deckY - 14); ctx.lineTo(200, deckY - 42); ctx.lineTo(234, deckY - 42); ctx.lineTo(238, deckY - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(198, deckY - 46, 38, 6);

  // Angler.
  const ax = 168, feetY = deckY - 14;
  const bob = Math.sin(t * 1.8) * 1.6;
  const lean = state.rodBend * 7 + (state.phase === 'charging' ? -state.power * 0.05 : 0);
  ctx.save();
  ctx.translate(ax + lean * 0.4, feetY + bob);
  // Legs and boots.
  ctx.fillStyle = '#3d5a73';
  ctx.fillRect(-13, -52, 11, 48);
  ctx.fillRect(3, -52, 11, 48);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-15, -7, 17, 7);
  ctx.fillRect(2, -7, 17, 7);
  // Coat.
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.moveTo(-17, -52);
  ctx.quadraticCurveTo(-20, -104, -6, -112);
  ctx.lineTo(12, -112);
  ctx.quadraticCurveTo(21, -100, 18, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96a26';
  ctx.fillRect(-2, -110, 5, 56);
  // Scarf.
  ctx.fillStyle = '#2e7d8f';
  rounded(ctx, -11, -118, 26, 10, 5); ctx.fill();
  ctx.fillRect(8, -110, 8, 24 + Math.sin(t * 2.4) * 2);
  // Head and hat.
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(2, -128, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath(); ctx.ellipse(2, -138, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -140, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f43';
  ctx.fillRect(-13, -143, 30, 5);
  ctx.fillStyle = '#14222c';
  ctx.beginPath(); ctx.arc(10, -128, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,34,44,0.6)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(11, -121, 4.5, 0.2, 1.7); ctx.stroke();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e8873a';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -100); ctx.lineTo(34, -84); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -92); ctx.lineTo(27, -74); ctx.stroke();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(35, -84, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(28, -73, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: a quadratic curve from grip to a tip that bends with tension.
  const grip = { x: ax + lean * 0.4 + 30, y: feetY - 80 + bob };
  const tipBase = { x: 468, y: 196 };
  const tip = {
    x: tipBase.x - state.rodBend * 86 - (state.phase === 'charging' ? state.power * 0.55 : 0),
    y: tipBase.y + state.rodBend * 96 - (state.phase === 'charging' ? state.power * 0.18 : 0),
  };
  const ctrl = { x: (grip.x + tip.x) / 2 + 26, y: (grip.y + tip.y) / 2 - 34 + state.rodBend * 40 };
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.lineTo(grip.x, grip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6544';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2c3540';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 13, 4.5, 0, Math.PI * 2); ctx.fill();
  return { grip, tip };
}

export function drawBobber(ctx, x, y, t, plunged = false) {
  ctx.save();
  ctx.translate(x, y + (plunged ? 7 : Math.sin(t * 3.1) * 2.4));
  ctx.strokeStyle = '#e8e2d4';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 2); ctx.stroke();
  ctx.fillStyle = '#c94f43';
  ctx.beginPath(); ctx.arc(0, -17, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6ead2';
  ctx.beginPath(); ctx.arc(0, 2, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e2574c';
  ctx.beginPath(); ctx.arc(0, 2, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawRipple(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#eafcff';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
