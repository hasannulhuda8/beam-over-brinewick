// main.js — the keeper's loop: beam sweeps, accuse lit x3 or dark x1,
// wrong dark guesses break lanterns, the tide is the timer, tools between nights.
import { PANEL, LAMP, NIGHTS, TOOLS, nightDifferences } from './world.js';
import { loadArt, draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: 'title', night: 0, diffs: nightDifferences(0), score: 0,
  seconds: NIGHTS[0].seconds, integrity: 3, flares: 1, flareId: null,
  beamAngle: 0.35, beamHalf: 0.17, beamT: 0, tideBonus: 0,
  totalFound: 0, best: Number(localStorage.getItem('brinewick-best') || 0),
  ledger: 'The beam is turning. Watch what it lights, keeper.',
  crosshair: null, frozen: Boolean(shot),
};
let art = {};

function beep(freq, dur = 0.12, type = 'sine') {
  try {
    const ac = beep.ac || (beep.ac = new AudioContext());
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch { /* sound is optional */ }
}

export function isLit(d) {
  const ang = Math.atan2(d.y - LAMP.y, d.x - LAMP.x);
  let diff = Math.abs(ang - state.beamAngle);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff <= state.beamHalf && Math.hypot(d.x - LAMP.x, d.y - LAMP.y) > 46;
}

function startNight(n) {
  state.night = n;
  state.diffs = nightDifferences(n);
  state.seconds = NIGHTS[n].seconds + state.tideBonus;
  state.flareId = null;
  state.mode = 'play';
  state.ledger = `Night ${n + 1}: ${NIGHTS[n].name}. Six details changed — accuse them before the tide.`;
}
function restart() {
  state.score = 0; state.integrity = 3; state.flares = 1;
  state.beamHalf = 0.17; state.tideBonus = 0; state.totalFound = 0;
  startNight(0);
}
function endNight() {
  if (state.night >= 3) {
    state.mode = 'won';
    state.best = Math.max(state.best, state.score);
    localStorage.setItem('brinewick-best', String(state.best));
    beep(880, 0.3);
  } else state.mode = 'tools';
}
function lose(reason) {
  state.mode = 'lost';
  state.ledger = reason;
  state.best = Math.max(state.best, state.score);
  localStorage.setItem('brinewick-best', String(state.best));
  beep(160, 0.35, 'triangle');
}

export function accuse(px, py) {
  if (state.mode !== 'play') return 'not-playing';
  const ox = px >= PANEL.rightX ? PANEL.rightX : PANEL.leftX;
  const x = px - ox, y = py - PANEL.y;
  if (x < 0 || x > PANEL.w || y < 0 || y > PANEL.h) return 'outside';
  const hit = state.diffs.find((d) => !d.found && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    const lit = isLit(hit);
    const points = lit ? 300 : 100;
    hit.found = true; state.totalFound += 1; state.score += points;
    if (state.flareId === hit.id) state.flareId = null;
    state.ledger = `${lit ? 'In the beam' : 'In the dark'}: ${hit.label} accused. 100 x ${lit ? 3 : 1} = +${points}. ${state.diffs.filter((d) => !d.found).length} left.`;
    beep(lit ? 990 : 660);
    if (state.diffs.every((d) => d.found)) endNight();
    return lit ? 'lit' : 'dark';
  }
  const near = { x, y };
  const litSpot = isLit(near);
  if (litSpot) {
    state.seconds = Math.max(0, state.seconds - 5);
    state.ledger = 'Wrong — but the beam showed you. Tide -5 seconds.';
  } else {
    state.integrity -= 1;
    state.ledger = `Wrong in the dark. A lantern breaks — ${state.integrity} left.`;
  }
  beep(220, 0.18, 'square');
  if (state.integrity <= 0) lose('Three lanterns broken in the dark.');
  else if (state.seconds <= 0) lose('The tide came in.');
  return 'wrong';
}

function useFlare() {
  if (state.mode !== 'play' || state.flares <= 0) return false;
  const hidden = state.diffs.find((d) => !d.found);
  if (!hidden) return false;
  state.flares -= 1; state.flareId = hidden.id;
  state.ledger = `Flare up: one hidden difference is ringed in red. Flares left ${state.flares}.`;
  beep(1320, 0.2);
  return true;
}

function chooseTool(i) {
  const tool = TOOLS[i];
  if (!tool) return;
  if (tool.id === 'wide') state.beamHalf += 0.07;
  if (tool.id === 'tide') state.tideBonus += 25;
  if (tool.id === 'flare') state.flares += 2;
  state.ledger = `${tool.name} taken aboard.`;
  startNight(state.night + 1);
  state.ledger = `${tool.name} taken aboard. Night ${state.night + 1}: ${NIGHTS[state.night].name}.`;
}

canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * 1280 / r.width;
  const y = (e.clientY - r.top) * 720 / r.height;
  if (state.mode === 'title') restart();
  else if (state.mode === 'won' || state.mode === 'lost') restart();
  else if (state.mode === 'tools') {
    const i = Math.floor((x - 150) / 340);
    if (y > 250 && y < 490 && i >= 0 && i < 3) chooseTool(i);
  } else accuse(x, y);
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) restart();
  else if (k === 'r' && state.mode !== 'tools') restart();
  else if (k === 'p' && (state.mode === 'play' || state.mode === 'pause')) state.mode = state.mode === 'play' ? 'pause' : 'play';
  else if (k === 'h') useFlare();
  else if (state.mode === 'tools' && ['1', '2', '3'].includes(k)) chooseTool(Number(k) - 1);
  else if (k.startsWith('arrow')) {
    state.crosshair = state.crosshair || { x: 320, y: 360 };
    const step = e.shiftKey ? 40 : 16;
    if (k === 'arrowleft') state.crosshair.x -= step;
    if (k === 'arrowright') state.crosshair.x += step;
    if (k === 'arrowup') state.crosshair.y -= step;
    if (k === 'arrowdown') state.crosshair.y += step;
    e.preventDefault();
  } else if (k === 'enter' && state.crosshair) accuse(state.crosshair.x, state.crosshair.y);
});

function applyShot() {
  if (!shot) return;
  restart();
  if (shot === 'hero') {
    state.diffs[0].found = true; state.diffs[2].found = true;
    state.totalFound = 2; state.score = 600; state.seconds = 71;
    state.beamAngle = 0.42;
    state.ledger = 'In the beam: the sail accused. 100 x 3 = +300. 4 left.';
  } else if (shot === 'decision') {
    state.diffs[0].found = true; state.diffs[1].found = true; state.diffs[3].found = true;
    state.totalFound = 3; state.score = 700; state.seconds = 24; state.integrity = 2;
    state.beamAngle = -0.55;
    state.ledger = 'Beam away, tide low: accuse dark for x1, or wait for x3? 3 left.';
  } else if (shot === 'signature') {
    state.diffs[0].found = true; state.diffs[4].found = true;
    state.totalFound = 2; state.score = 400; state.seconds = 58;
    state.flareId = state.diffs.find((d) => !d.found).id;
    state.beamAngle = 0.1;
    state.ledger = 'Flare up: one hidden difference is ringed in red. Flares left 0.';
    state.flares = 0;
  } else if (shot === 'progression') {
    state.diffs.forEach((d) => { d.found = true; });
    state.totalFound = 6; state.score = 1400; state.mode = 'tools';
    state.ledger = 'Night 1 kept. Choose the tool that shapes the next three nights.';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'play' && !state.frozen) {
    state.beamT += dt * NIGHTS[state.night].beamSpeed;
    state.beamAngle = 0.12 + Math.sin(state.beamT) * 0.62;
    state.seconds -= dt;
    if (state.seconds <= 0) { state.seconds = 0; lose('The tide came in.'); }
  }
  draw(ctx, art, state);
  requestAnimationFrame(frame);
}

loadArt().then((a) => { art = a; applyShot(); requestAnimationFrame(frame); });
window.__brinewick = { state, accuse, restart, useFlare, chooseTool, isLit, startNight };
