// Emberfin Cove — one day's catch. Bootstrap, input and the frame loop.
// Keyboard and mouse share one "action" button: hold to charge a cast,
// release to throw, press to strike on the bite, hold to reel the fish in.

import { newGame, startDay, update, beginCharge, releaseCast, pressAction, dismissCatch, cycleBait, setSpot, buyRow, shopRows } from './engine.js';
import { drawScene, drawHud, drawOverlays } from './ui.js';
import { SoundBank } from './audio.js';
import { W, H } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();
const state = newGame();
state.mouse = { x: -1, y: -1 };

const input = { holding: false };
let actionDown = false;
let gullTimer = 6;

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function hitButton(point) {
  for (let i = state.buttons.length - 1; i >= 0; i--) {
    const b = state.buttons[i];
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b.id;
  }
  return null;
}

function activateButton(id) {
  sound.ensure();
  sound.startAmbient();
  if (id === 'start' || id === 'restart') startDay(state);
  else if (id === 'keep-fishing') dismissCatch(state);
  else if (id === 'log') state.overlay = state.overlay === 'log' ? null : 'log';
  else if (id === 'shop') state.overlay = state.overlay === 'shop' ? null : 'shop';
  else if (id === 'pause') state.overlay = state.overlay === 'pause' ? null : 'pause';
  else if (id === 'close-overlay') state.overlay = null;
  else if (id === 'mute') { state.muted = !state.muted; sound.setMuted(state.muted); }
  else if (id === 'bait') { if (state.phase === 'idle') cycleBait(state, sound); }
  else if (id.startsWith('spot-')) setSpot(state, Number(id.slice(5)), sound);
  else if (id.startsWith('buy-')) buyRow(state, shopRows(state)[Number(id.slice(4))], sound);
}

// The one action button, pressed.
function actionPress() {
  sound.ensure();
  sound.startAmbient();
  if (state.overlay) return;
  if (state.phase === 'title' || state.phase === 'dayend') { startDay(state); return; }
  if (state.phase === 'caught') { dismissCatch(state); return; }
  if (state.phase === 'idle') beginCharge(state);
  else if (state.phase === 'waiting' || state.phase === 'bite') pressAction(state, sound);
  // In 'reeling', holding is read every frame from input.holding.
}

function actionRelease() {
  if (state.phase === 'charging' && !state.overlay) releaseCast(state, sound);
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = canvasPoint(event);
});

canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const point = canvasPoint(event);
  state.mouse = point;
  const id = hitButton(point);
  if (id) { activateButton(id); return; }
  actionDown = true;
  input.holding = true;
  actionPress();
});

window.addEventListener('pointerup', () => {
  if (actionDown) actionRelease();
  actionDown = false;
  input.holding = false;
});

const ACTION_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab') event.preventDefault();
  if (event.repeat) return;
  sound.ensure();
  if (ACTION_KEYS.has(event.code) || event.code === 'Enter') {
    event.preventDefault();
    actionDown = true;
    input.holding = true;
    actionPress();
    return;
  }
  switch (event.code) {
    case 'Digit1': case 'Digit2': case 'Digit3':
      setSpot(state, Number(event.code.slice(5)) - 1, sound);
      break;
    case 'KeyQ': if (state.phase === 'idle' && !state.overlay) cycleBait(state, sound); break;
    case 'KeyL': case 'Tab':
      if (state.phase !== 'title') state.overlay = state.overlay === 'log' ? null : 'log';
      break;
    case 'KeyG':
      if (state.phase !== 'title') state.overlay = state.overlay === 'shop' ? null : 'shop';
      break;
    case 'KeyP':
      if (state.phase !== 'title') state.overlay = state.overlay === 'pause' ? null : 'pause';
      break;
    case 'Escape':
      state.overlay = state.overlay ? null : (state.phase !== 'title' ? 'pause' : null);
      break;
    case 'KeyM':
      state.muted = !state.muted;
      sound.setMuted(state.muted);
      break;
    case 'KeyR':
      if (state.phase !== 'title') startDay(state);
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (event) => {
  if (ACTION_KEYS.has(event.code) || event.code === 'Enter') {
    if (actionDown) actionRelease();
    actionDown = false;
    input.holding = false;
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(state, dt, input, sound);
  gullTimer -= dt;
  if (gullTimer <= 0) {
    gullTimer = 7 + Math.random() * 11;
    if (state.phase !== 'title') sound.gull();
  }
  state.buttons = [];
  drawScene(ctx, state);
  drawHud(ctx, state);
  drawOverlays(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for automated play-testing in a headless browser.
window.EMBERFIN = { state, startDay: () => startDay(state), sound };
