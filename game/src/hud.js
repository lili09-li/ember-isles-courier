// Heads-up display: heading tape, speed and altitude tapes, mission banner,
// fuel and hull bars, target marker, warnings, title and debrief panels.
import { VIEW, project } from './world-render.js';
import { missionText, targetInfo } from './flight-model.js';
import { clamp } from './input.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(10,24,40,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,240,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function bar(ctx, x, y, w, label, value, colour) {
  ctx.fillStyle = '#eaf4fb'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.roundRect(x + 58, y - 9, w, 15, 7); ctx.fill();
  ctx.fillStyle = value < 22 ? '#ff6b5e' : colour;
  ctx.beginPath(); ctx.roundRect(x + 58, y - 9, Math.max(4, (w * clamp(value, 0, 100)) / 100), 15, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(`${Math.round(value)}%`, x + 66 + w, y + 4);
}

function headingTape(ctx, s) {
  const cx = VIEW.w / 2, y = 24, w = 430;
  panel(ctx, cx - w / 2, y - 8, w, 52, 0.62);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w / 2 + 8, y - 4, w - 16, 44); ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((Math.round(s.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (d - (s.heading % 15)) * 3.4;
    ctx.strokeStyle = '#cfe8f7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 22); ctx.lineTo(x, y + 32); ctx.stroke();
    ctx.fillStyle = '#eaf4fb'; ctx.font = `700 15px ${FONT}`;
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[heading] || (heading % 30 === 0 ? String(heading / 10).padStart(2, '0') : '');
    if (label) ctx.fillText(label, x, y + 17);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(cx - 9, y + 36); ctx.lineTo(cx + 9, y + 36); ctx.lineTo(cx, y + 48); ctx.closePath(); ctx.fill();
  ctx.font = `800 19px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`${String(Math.round(s.heading)).padStart(3, '0')}°`, cx, y + 68);
}

function tape(ctx, x, label, value, unit, step, colour, dangerBelow = null) {
  const cy = VIEW.h * 0.44, h = 300;
  panel(ctx, x, cy - h / 2, 104, h, 0.58);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 4, cy - h / 2 + 6, 96, h - 12); ctx.clip();
  ctx.textAlign = 'left';
  const base = Math.round(value / step) * step;
  for (let d = -4; d <= 4; d++) {
    const v = base + d * step;
    if (v < 0) continue;
    const y = cy - (v - value) * (64 / step);
    ctx.strokeStyle = dangerBelow !== null && v < dangerBelow ? '#ff6b5e' : '#cfe8f7';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 34, y); ctx.stroke();
    ctx.fillStyle = '#eaf4fb'; ctx.font = `700 16px ${FONT}`;
    ctx.fillText(String(v), x + 42, y + 6);
  }
  ctx.restore();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x + 6, cy - 24, 92, 48, 9); ctx.fill();
  ctx.fillStyle = '#0b1c2c'; ctx.textAlign = 'center';
  ctx.font = `800 25px ${FONT}`; ctx.fillText(String(Math.round(value)), x + 52, cy + 2);
  ctx.font = `700 12px ${FONT}`; ctx.fillText(unit, x + 52, cy + 18);
  ctx.fillStyle = '#eaf4fb'; ctx.font = `800 14px ${FONT}`;
  ctx.fillText(label, x + 52, cy - h / 2 - 12);
}

function targetMarker(ctx, s) {
  const t = targetInfo(s);
  const p = project(s, t.at, t.x, Math.max(t.alt, 240));
  const x = clamp(p.x, 150, VIEW.w - 150), y = clamp(p.y, 130, VIEW.h - 190);
  const dist = Math.max(0, Math.round(t.at - s.dist));
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4;
  ctx.strokeRect(-15, -15, 30, 30);
  ctx.restore();
  ctx.fillStyle = '#fff7e0'; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 6;
  ctx.fillText(`${t.label}  ${dist} m`, x, y + 42);
  ctx.shadowBlur = 0;
}

export function drawHud(ctx, s) {
  headingTape(ctx, s);
  tape(ctx, 26, 'SPEED', s.speed, 'KNOTS', 20, '#7df0ff', 60);
  tape(ctx, VIEW.w - 130, 'ALTITUDE', s.alt, 'FEET', 200, '#ffd166', 200);
  // Mission banner, score and clock.
  panel(ctx, VIEW.w / 2 - 330, 96, 660, 46, 0.66);
  ctx.fillStyle = '#fff7e0'; ctx.font = `800 21px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(missionText(s), VIEW.w / 2, 126);
  panel(ctx, 26, 24, 250, 84, 0.62);
  ctx.textAlign = 'left'; ctx.fillStyle = '#eaf4fb';
  ctx.font = `800 24px ${FONT}`; ctx.fillText(`SCORE ${Math.round(s.score)}`, 44, 56);
  const mins = Math.floor(s.time / 60), secs = String(Math.floor(s.time % 60)).padStart(2, '0');
  ctx.font = `700 16px ${FONT}`; ctx.fillText(`TIME ${mins}:${secs}   WIND ${s.wind >= 0 ? '→' : '←'} ${Math.abs(Math.round(s.wind * 40))} kt`, 44, 84);
  panel(ctx, VIEW.w - 300, 24, 274, 84, 0.62);
  bar(ctx, VIEW.w - 282, 52, 140, 'FUEL', s.fuel, '#ffb35c');
  bar(ctx, VIEW.w - 282, 86, 140, 'HULL', s.hull, '#57e6a3');
  targetMarker(ctx, s);
  // Throttle quadrant, bottom left.
  panel(ctx, 26, VIEW.h - 118, 196, 92, 0.62);
  ctx.fillStyle = '#eaf4fb'; ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('THROTTLE  ⇧ / Ctrl', 42, VIEW.h - 88);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.roundRect(42, VIEW.h - 76, 164, 18, 8); ctx.fill();
  ctx.fillStyle = '#ff8c5a';
  ctx.beginPath(); ctx.roundRect(42, VIEW.h - 76, Math.max(5, 164 * s.throttle), 18, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `700 13px ${FONT}`;
  ctx.fillText(`V/S ${s.vspeed >= 0 ? '+' : ''}${Math.round(s.vspeed)} ft/min · C camera · F drop`, 42, VIEW.h - 38);
  if (s.warning) {
    ctx.fillStyle = Math.floor(s.time * 3) % 2 ? '#ff4757' : '#ffb35c';
    ctx.font = `900 27px ${FONT}`; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8;
    ctx.fillText(`⚠ ${s.warning}`, VIEW.w / 2, 186);
    ctx.shadowBlur = 0;
  }
  if (s.messageT > 0 && s.message) {
    panel(ctx, VIEW.w / 2 - 310, VIEW.h - 108, 620, 50, 0.7);
    ctx.fillStyle = '#fff7e0'; ctx.font = `800 21px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(s.message, VIEW.w / 2, VIEW.h - 75);
  }
  if (s.paused) {
    ctx.fillStyle = 'rgba(6,16,28,.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff'; ctx.font = `900 54px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2);
    ctx.font = `700 20px ${FONT}`; ctx.fillText('P to resume', VIEW.w / 2, VIEW.h / 2 + 44);
  }
}

export function drawTitle(ctx, s) {
  panel(ctx, VIEW.w / 2 - 430, 92, 860, 470, 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = `900 68px ${FONT}`;
  ctx.fillText('EMBER ISLES', VIEW.w / 2, 186);
  ctx.fillStyle = '#fff7e0'; ctx.font = `900 54px ${FONT}`;
  ctx.fillText('C O U R I E R', VIEW.w / 2, 248);
  ctx.font = `600 21px ${FONT}`; ctx.fillStyle = '#cfe8f7';
  ctx.fillText('One little seaplane, three jobs, and the sun going down.', VIEW.w / 2, 292);
  const jobs = [
    ['1', 'Thread 3 sky rings over the lagoon', '#ffd166'],
    ['2', 'Drop the parcel on the glowing island', '#ff8c5a'],
    ['3', 'Land slow and centred on the Ember Strip', '#57e6a3'],
  ];
  jobs.forEach(([n, text, colour], i) => {
    const y = 344 + i * 48;
    ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(VIEW.w / 2 - 300, y - 8, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#0b1c2c'; ctx.font = `900 21px ${FONT}`; ctx.fillText(n, VIEW.w / 2 - 300, y);
    ctx.fillStyle = '#f2f8fc'; ctx.font = `700 22px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(text, VIEW.w / 2 - 262, y); ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#cfe8f7'; ctx.font = `600 17px ${FONT}`;
  ctx.fillText('↑↓ pitch · ←→ roll and turn · Shift/Ctrl throttle · Space boost', VIEW.w / 2, 502);
  ctx.fillText('C cockpit camera · F drop parcel · mouse steers, wheel is throttle', VIEW.w / 2, 530);
  const pulse = 0.72 + Math.sin(s.time * 3.4) * 0.28;
  ctx.fillStyle = `rgba(255,209,102,${pulse})`; ctx.font = `900 27px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', VIEW.w / 2, VIEW.h - 92);
}

export function drawDebrief(ctx, s) {
  const won = s.mode === 'win';
  panel(ctx, VIEW.w / 2 - 400, 150, 800, 430, 0.82);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#57e6a3' : '#ff6b5e'; ctx.font = `900 58px ${FONT}`;
  ctx.fillText(won ? 'DELIVERED & DOWN' : 'SORTIE OVER', VIEW.w / 2, 238);
  ctx.fillStyle = '#f2f8fc'; ctx.font = `600 22px ${FONT}`;
  wrapText(ctx, s.endReason || '', VIEW.w / 2, 292, 680, 32);
  const rows = [
    ['Rings threaded', `${s.ringsHit} / 3`],
    ['Parcel', s.parcel === 'delivered' ? 'Delivered' : s.parcel === 'aboard' ? 'Still aboard' : 'Lost'],
    ['Fuel left', `${Math.round(s.fuel)}%`],
    ['Hull', `${Math.round(s.hull)}%`],
    ['Flight time', `${Math.floor(s.time / 60)}:${String(Math.floor(s.time % 60)).padStart(2, '0')}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 386 + i * 38;
    ctx.fillStyle = '#cfe8f7'; ctx.font = `600 20px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(label, VIEW.w / 2 - 230, y);
    ctx.fillStyle = '#fff7e0'; ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'right';
    ctx.fillText(value, VIEW.w / 2 + 230, y);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166'; ctx.font = `900 34px ${FONT}`;
  ctx.fillText(`SCORE ${Math.round(s.score)}`, VIEW.w / 2, 600);
  ctx.fillStyle = '#fff'; ctx.font = `800 22px ${FONT}`;
  ctx.fillText('ENTER — fly the route again', VIEW.w / 2, VIEW.h - 92);
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineHeight;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) ctx.fillText(line, x, yy);
}
