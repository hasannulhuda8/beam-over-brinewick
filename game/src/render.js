// render.js — draws both harbors, the sweeping beam, markers and the HUD.
import { PANEL, LAMP, NIGHTS, TOOLS } from './world.js';

const INK = '#0b1b3a', PAPER = '#f6e7c8', GOLD = '#ffc94d', RED = '#ff5a4e', TEAL = '#37d6c2';

export function loadArt() {
  const names = ['night-plate', 'lighthouse', 'sailboat', 'houses', 'cat', 'lantern', 'barrels', 'sign'];
  const art = {};
  return Promise.all(names.map((n) => new Promise((res) => {
    const img = new Image();
    img.onload = () => { art[n] = img; res(); };
    img.onerror = () => res();
    img.src = `art/${n}.${n === 'night-plate' ? 'jpg' : 'png'}`;
  }))).then(() => art);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

function drawHarbor(ctx, art, ox, changed, state) {
  const { w, h, y } = PANEL;
  ctx.save();
  rr(ctx, ox, y, w, h, 14); ctx.clip();
  if (art['night-plate']) ctx.drawImage(art['night-plate'], ox, y, w, h);
  else { ctx.fillStyle = '#123'; ctx.fillRect(ox, y, w, h); }
  const put = (name, x, yy, ww, hh) => { if (art[name]) ctx.drawImage(art[name], ox + x, y + yy, ww, hh); };
  const has = (id) => changed && state.diffs.some((d) => d.id === id);

  // moon (code-drawn so its variant is exact)
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(ox + 498, y + 54, 30, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  if (has('moon')) { ctx.fillStyle = '#16265c'; ctx.beginPath(); ctx.arc(ox + 514, y + 46, 26, 0, 7); ctx.fill(); }

  put('houses', 318, 128, 224, 98);
  if (has('window')) { ctx.fillStyle = '#1c2b52'; ctx.fillRect(ox + 418, y + 202, 20, 24); }
  else { ctx.fillStyle = 'rgba(255,201,77,.9)'; ctx.fillRect(ox + 418, y + 202, 20, 24); }

  put('lighthouse', 34, 34, 156, 244);
  // flag variant
  const sky = ctx.createLinearGradient(0, y + 20, 0, y + 70);
  sky.addColorStop(0, '#14245a'); sky.addColorStop(1, '#1d3268');
  ctx.fillStyle = sky; ctx.fillRect(ox + 52, y + 28, 46, 30);
  ctx.fillStyle = has('flag') ? TEAL : RED;
  ctx.beginPath(); ctx.moveTo(ox + 84, y + 24); ctx.lineTo(ox + 116, y + 34); ctx.lineTo(ox + 84, y + 46); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  // lamp glow variant
  if (!has('lamp')) {
    const g = ctx.createRadialGradient(ox + LAMP.x, y + LAMP.y, 4, ox + LAMP.x, y + LAMP.y, 52);
    g.addColorStop(0, 'rgba(255,230,150,.95)'); g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox + LAMP.x, y + LAMP.y, 52, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(10,16,40,.55)'; ctx.beginPath(); ctx.arc(ox + LAMP.x, y + LAMP.y, 20, 0, 7); ctx.fill();
  }

  put('sailboat', 178, 168, 168, 207);
  if (has('sail')) {
    ctx.fillStyle = 'rgba(255,90,78,.55)';
    ctx.beginPath(); ctx.moveTo(ox + 262, y + 182); ctx.lineTo(ox + 262, y + 300); ctx.lineTo(ox + 322, y + 300); ctx.closePath(); ctx.fill();
  }

  // gull: present in the true harbor, gone (or recolored) in the changed one
  if (!has('buoy')) {
    ctx.strokeStyle = '#f4f7ff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(ox + 236, y + 78, 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(ox + 268, y + 78, 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }

  put('barrels', 52, 322, 88, 62);
  if (!has('barrels')) put('barrels', 118, 336, 62, 44);

  ctx.fillStyle = '#6b4423'; ctx.fillRect(ox + 388, y + 318, 8, 66);
  ctx.fillStyle = '#8a5a2b'; rr(ctx, ox + 362, y + 288, 60, 36, 6); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = has('sign') ? TEAL : GOLD;
  ctx.save(); ctx.translate(ox + 392, y + 306); if (has('sign')) ctx.scale(-1, 1);
  ctx.beginPath(); ctx.moveTo(-20, -9); ctx.lineTo(12, -9); ctx.lineTo(24, 0); ctx.lineTo(12, 9); ctx.lineTo(-20, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();

  put('lantern', 496, 216, 56, 104);
  if (has('lantern')) { ctx.fillStyle = 'rgba(12,18,44,.62)'; ctx.beginPath(); ctx.ellipse(ox + 524, y + 262, 26, 34, 0, 0, 7); ctx.fill(); }
  if (!has('lantern')) {
    const g = ctx.createRadialGradient(ox + 524, y + 262, 3, ox + 524, y + 262, 42);
    g.addColorStop(0, 'rgba(255,220,130,.9)'); g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox + 524, y + 262, 42, 0, 7); ctx.fill();
  }
  if (!has('cat')) put('cat', 458, 314, 56, 76);

  // the sweeping beam, from this panel's lamp
  const a = state.beamAngle, half = state.beamHalf;
  const grad = ctx.createRadialGradient(ox + LAMP.x, y + LAMP.y, 10, ox + LAMP.x, y + LAMP.y, 620);
  grad.addColorStop(0, 'rgba(255,236,160,.50)'); grad.addColorStop(1, 'rgba(255,236,160,.04)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(ox + LAMP.x, y + LAMP.y);
  ctx.arc(ox + LAMP.x, y + LAMP.y, 620, a - half, a + half); ctx.closePath(); ctx.fill();

  // found markers + flare ring
  for (const d of state.diffs) {
    if (d.found) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(ox + d.x, y + d.y, 34, 0, 7); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox + d.x, y + d.y, 39, 0, 7); ctx.stroke();
    } else if (state.flareId === d.id) {
      ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.arc(ox + d.x, y + d.y, 40, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  ctx.restore();
  ctx.strokeStyle = PAPER; ctx.lineWidth = 3; rr(ctx, ox, y, w, h, 14); ctx.stroke();
}

function chip(ctx, x, label, value, accent) {
  ctx.fillStyle = 'rgba(246,231,200,.96)'; rr(ctx, x, 78, 192, 52, 12); ctx.fill();
  ctx.fillStyle = '#5a6b8f'; ctx.font = '700 15px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(label, x + 96, 99);
  ctx.fillStyle = accent || INK; ctx.font = '900 24px Georgia';
  ctx.fillText(value, x + 96, 125);
}

export function draw(ctx, art, state) {
  ctx.fillStyle = '#0a1736'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAPER; ctx.font = '900 40px Georgia';
  ctx.fillText('BEAM OVER BRINEWICK', 640, 46);
  ctx.fillStyle = GOLD; ctx.font = '700 19px Georgia';
  ctx.fillText('Accuse a difference in the beam for x3 — in the dark it pays x1, and a wrong dark guess breaks a lantern', 640, 70);

  const left = state.diffs.filter((d) => !d.found).length;
  const mm = String(Math.floor(Math.max(0, state.seconds) / 60));
  const ss = String(Math.floor(Math.max(0, state.seconds) % 60)).padStart(2, '0');
  chip(ctx, 40, `NIGHT ${state.night + 1}/4`, `${left} LEFT`, RED);
  chip(ctx, 240, 'DIFFERENCES LEFT', `${left} of ${state.diffs.length}`);
  chip(ctx, 440, 'TIDE', `${mm}:${ss}`, state.seconds < 20 ? RED : INK);
  chip(ctx, 640, 'BEAM PAYS', 'x3 / x1', '#b97d00');
  chip(ctx, 840, 'SCORE', String(state.score));
  chip(ctx, 1040, 'LANTERNS', '●'.repeat(Math.max(0, state.integrity)) + '○'.repeat(Math.max(0, 3 - state.integrity)), RED);

  drawHarbor(ctx, art, PANEL.leftX, false, state);
  drawHarbor(ctx, art, PANEL.rightX, true, state);
  ctx.fillStyle = PAPER; ctx.font = '900 20px Georgia';
  ctx.fillText('TRUE HARBOR', PANEL.leftX + 280, PANEL.y + PANEL.h + 30);
  ctx.fillText('CHANGED HARBOR', PANEL.rightX + 280, PANEL.y + PANEL.h + 30);

  ctx.fillStyle = 'rgba(246,231,200,.96)'; rr(ctx, 40, 632, 1200, 64, 14); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '700 21px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(state.ledger, 64, 660);
  ctx.fillStyle = '#5a6b8f'; ctx.font = '16px Georgia';
  ctx.fillText('Click either harbor · Arrows + Enter · H flare · P pause · R restart', 64, 686);
  ctx.textAlign = 'right'; ctx.fillStyle = '#b97d00'; ctx.font = '900 19px Georgia';
  ctx.fillText(`FLARES ${state.flares}`, 1216, 686);

  if (state.crosshair) {
    ctx.strokeStyle = RED; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.crosshair.x, state.crosshair.y, 24, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(state.crosshair.x - 34, state.crosshair.y); ctx.lineTo(state.crosshair.x + 34, state.crosshair.y);
    ctx.moveTo(state.crosshair.x, state.crosshair.y - 34); ctx.lineTo(state.crosshair.x, state.crosshair.y + 34); ctx.stroke();
  }

  if (state.mode !== 'play') drawOverlay(ctx, state);
}

function drawOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,10,28,.72)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center'; ctx.fillStyle = PAPER;
  if (state.mode === 'title') {
    ctx.font = '900 58px Georgia'; ctx.fillText('BEAM OVER BRINEWICK', 640, 250);
    ctx.font = '24px Georgia';
    ctx.fillText('Four nights. Six changed details a night. One rotating beam.', 640, 300);
    ctx.fillText('Wait for the light to pay x3 — or accuse in the dark and risk a lantern.', 640, 336);
    ctx.fillStyle = GOLD; ctx.font = '900 30px Georgia';
    ctx.fillText('CLICK OR PRESS ENTER TO KEEP THE LIGHT', 640, 420);
  } else if (state.mode === 'tools') {
    ctx.font = '900 44px Georgia'; ctx.fillText(`NIGHT ${state.night + 1} KEPT — CHOOSE ONE TOOL`, 640, 190);
    TOOLS.forEach((t, i) => {
      const x = 150 + i * 340;
      ctx.fillStyle = PAPER; rr(ctx, x, 250, 300, 240, 18); ctx.fill();
      ctx.fillStyle = INK; ctx.font = '900 28px Georgia'; ctx.fillText(t.name, x + 150, 320);
      ctx.font = '21px Georgia';
      t.text.split('\n').forEach((line, j) => ctx.fillText(line, x + 150, 372 + j * 30));
      ctx.fillStyle = RED; ctx.font = '900 24px Georgia'; ctx.fillText(`PRESS ${i + 1}`, x + 150, 462);
    });
  } else if (state.mode === 'won' || state.mode === 'lost' || state.mode === 'pause') {
    ctx.font = '900 54px Georgia';
    ctx.fillText(state.mode === 'won' ? 'THE HARBOR STAYS TRUE' : state.mode === 'lost' ? 'THE TIDE TOOK THE LIGHT' : 'PAUSED', 640, 300);
    ctx.font = '26px Georgia';
    ctx.fillText(`Score ${state.score} · ${state.totalFound} differences accused · Best ${state.best}`, 640, 352);
    ctx.fillStyle = GOLD; ctx.font = '900 28px Georgia';
    ctx.fillText(state.mode === 'pause' ? 'PRESS P TO RESUME' : 'PRESS R OR CLICK TO KEEP ANOTHER NIGHT', 640, 430);
  }
}
