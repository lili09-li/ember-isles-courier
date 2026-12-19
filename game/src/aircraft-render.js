// The courier plane itself: chase view from behind, and a lit cockpit view.
import { VIEW, camera, project } from './world-render.js';
import { clamp } from './input.js';

export function planeScreenPos(s) {
  const cam = camera(s);
  return {
    x: VIEW.w / 2 + (s.x - cam.camX) * 300,
    y: VIEW.h * 0.62 - s.pitch * 46,
  };
}

function drawShadow(ctx, s) {
  const p = planeScreenPos(s);
  const ground = project(s, s.dist + 60, s.x, 0);
  const depth = clamp(1 - s.alt / 1700, 0.12, 1);
  ctx.save();
  ctx.translate(p.x, Math.min(VIEW.h - 26, ground.y + 14));
  ctx.scale(1, 0.24);
  ctx.fillStyle = `rgba(8,30,44,${0.34 * depth})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 150 * depth + 26, 150 * depth + 26, 0, 0, 7); ctx.fill();
  ctx.restore();
}

// A built-looking little seaplane: cream fuselage, ember wings, teal tail.
export function drawChasePlane(ctx, s) {
  drawShadow(ctx, s);
  const p = planeScreenPos(s);
  const bob = Math.sin(s.time * 2.1) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(s.roll * 0.62);
  const squash = 1 - Math.abs(s.pitch) * 0.1;
  ctx.scale(1, squash);
  // Main wing with ember tips and navigation lights.
  const wing = ctx.createLinearGradient(-265, 0, 265, 0);
  wing.addColorStop(0, '#d94f3d'); wing.addColorStop(0.16, '#f2e3c6');
  wing.addColorStop(0.5, '#fbf3df'); wing.addColorStop(0.84, '#f2e3c6'); wing.addColorStop(1, '#d94f3d');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-238, 30); ctx.quadraticCurveTo(-140, -10, -38, -16);
  ctx.lineTo(38, -16); ctx.quadraticCurveTo(140, -10, 238, 30);
  ctx.quadraticCurveTo(140, 44, 40, 36); ctx.lineTo(-40, 36);
  ctx.quadraticCurveTo(-140, 44, -238, 30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,.45)'; ctx.lineWidth = 2; ctx.stroke();
  for (const [x, c] of [[-232, '#ff4757'], [232, '#2ee66b']]) {
    ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(x, 24, 7, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  // Tailplane and teal fin with a sun roundel.
  ctx.fillStyle = '#1f8a8c';
  ctx.beginPath();
  ctx.moveTo(-96, 104); ctx.quadraticCurveTo(0, 84, 96, 104);
  ctx.quadraticCurveTo(0, 122, -96, 104); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, 118); ctx.quadraticCurveTo(-13, 34, 0, 6);
  ctx.quadraticCurveTo(15, 36, 11, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 52, 11, 0, 7); ctx.fill();
  // Fuselage tapering to the nose, with an ember cheatline.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#cdbb96');
  body.addColorStop(0.5, '#fff6e2'); body.addColorStop(1, '#c3ab82');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(38, -104, 48, -52, 44, 8);
  ctx.bezierCurveTo(40, 66, 22, 112, 0, 124);
  ctx.bezierCurveTo(-22, 112, -40, 66, -44, 8);
  ctx.bezierCurveTo(-48, -52, -38, -104, 0, -118);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,.5)'; ctx.stroke();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.ellipse(0, 30, 43, 13, 0, 0, Math.PI); ctx.fill();
  // Glass canopy with a sky reflection and the pilot's helmet.
  const glass = ctx.createLinearGradient(-30, -92, 30, -28);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.55, '#4d86b8'); glass.addColorStop(1, '#274b73');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -58, 31, 42, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#31435c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#f4f0e6'; ctx.beginPath(); ctx.arc(0, -50, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#d94f3d'; ctx.beginPath(); ctx.arc(0, -56, 14, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath(); ctx.ellipse(-13, -76, 8, 17, -0.5, 0, 7); ctx.fill();
  // Spinning propeller disc and hub at the nose.
  ctx.save(); ctx.translate(0, -120); ctx.scale(1, 0.3);
  ctx.fillStyle = 'rgba(240,240,230,.2)';
  ctx.beginPath(); ctx.arc(0, 0, 74, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,50,40,.55)'; ctx.lineWidth = 7;
  for (let i = 0; i < 3; i++) {
    const a = s.propAngle + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#8a5a33'; ctx.beginPath(); ctx.arc(0, -120, 10, 0, 7); ctx.fill();
  // Parcel strapped under the wing on mission 2.
  if (s.parcel === 'aboard') {
    ctx.fillStyle = '#c98d4b'; ctx.fillRect(-24, 44, 48, 34);
    ctx.strokeStyle = '#7a5326'; ctx.lineWidth = 3; ctx.strokeRect(-24, 44, 48, 34);
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, 78); ctx.moveTo(-24, 61); ctx.lineTo(24, 61); ctx.stroke();
  }
  // Tailplane across the rear fuselage, ember-tipped like the wing.
  ctx.fillStyle = '#1f8a8c';
  ctx.beginPath();
  ctx.moveTo(-104, 108); ctx.quadraticCurveTo(0, 88, 104, 108);
  ctx.quadraticCurveTo(0, 128, -104, 108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.ellipse(side * 94, 107, 15, 8, side * 0.18, 0, 7); ctx.fill(); }
  // Twin floats on struts, because the Ember Isles have more lagoon than tarmac.
  ctx.strokeStyle = 'rgba(70,55,40,.8)'; ctx.lineWidth = 5;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 26, 48); ctx.lineTo(side * 86, 84); ctx.stroke();
    ctx.fillStyle = '#1f8a8c';
    ctx.beginPath(); ctx.ellipse(side * 92, 92, 14, 38, side * 0.1, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(side * 92, 60, 13, 10, side * 0.1, 0, 7); ctx.fill();
  }
  ctx.restore();
  // Wingtip vapour when pulling hard.
  if (Math.abs(s.roll) > 0.55 || s.speed > 185) {
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + side * 230, p.y + 26);
      ctx.quadraticCurveTo(p.x + side * 300, p.y + 76, p.x + side * 268, p.y + 150);
      ctx.stroke();
    }
  }
}

function gauge(ctx, x, y, r, label, value, min, max, unit, colour) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#16222f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92); ctx.stroke();
  }
  const t = clamp((value - min) / (max - min), 0, 1);
  const a = Math.PI * 0.75 + t * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#f4f6f8'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.52);
  ctx.font = '800 17px system-ui, sans-serif'; ctx.fillText(`${Math.round(value)}${unit}`, 0, r * 0.52 + 19);
  ctx.restore();
}

// Cockpit: windshield frame, nose and propeller, and a lit instrument panel.
export function drawCockpit(ctx, s) {
  const cx = VIEW.w / 2;
  // Nose and propeller blur ahead of the glass.
  ctx.fillStyle = '#e9dcc0';
  ctx.beginPath();
  ctx.moveTo(cx - 92, VIEW.h * 0.66); ctx.quadraticCurveTo(cx, VIEW.h * 0.5, cx + 92, VIEW.h * 0.66);
  ctx.lineTo(cx + 130, VIEW.h * 0.78); ctx.lineTo(cx - 130, VIEW.h * 0.78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d94f3d'; ctx.fillRect(cx - 96, VIEW.h * 0.655, 192, 12);
  ctx.save(); ctx.translate(cx, VIEW.h * 0.585); ctx.scale(1, 0.92);
  ctx.fillStyle = 'rgba(245,245,235,.16)';
  ctx.beginPath(); ctx.arc(0, 0, 168, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(50,42,34,.5)'; ctx.lineWidth = 11;
  for (let i = 0; i < 3; i++) {
    const a = s.propAngle + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 164, Math.sin(a) * 164); ctx.stroke();
  }
  ctx.restore();
  // Panel with a leather top roll.
  const panelY = VIEW.h * 0.7;
  const panel = ctx.createLinearGradient(0, panelY, 0, VIEW.h);
  panel.addColorStop(0, '#2b3a4a'); panel.addColorStop(1, '#101a26');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(70, VIEW.h); ctx.lineTo(120, panelY + 26);
  ctx.quadraticCurveTo(cx, panelY - 34, VIEW.w - 120, panelY + 26);
  ctx.lineTo(VIEW.w - 70, VIEW.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5326'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(120, panelY + 26);
  ctx.quadraticCurveTo(cx, panelY - 34, VIEW.w - 120, panelY + 26); ctx.stroke();
  gauge(ctx, 300, panelY + 96, 70, 'AIRSPEED', s.speed, 0, 240, ' kt', '#7df0ff');
  gauge(ctx, 492, panelY + 96, 70, 'ALTITUDE', s.alt, 0, 2000, ' ft', '#ffd166');
  // Artificial horizon in the middle.
  ctx.save(); ctx.translate(cx, panelY + 96);
  ctx.beginPath(); ctx.arc(0, 0, 76, 0, 7); ctx.clip();
  ctx.rotate(-s.roll * 0.7); ctx.translate(0, s.pitch * 44);
  ctx.fillStyle = '#5b9bd5'; ctx.fillRect(-110, -130, 220, 130);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-110, 0, 220, 130);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(110, 0); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#c8a86a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, panelY + 96, 74, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 44, panelY + 96); ctx.lineTo(cx - 14, panelY + 96);
  ctx.moveTo(cx + 14, panelY + 96); ctx.lineTo(cx + 44, panelY + 96); ctx.stroke();
  gauge(ctx, 788, panelY + 96, 70, 'HEADING', s.heading, 0, 360, '°', '#57e6a3');
  gauge(ctx, 980, panelY + 96, 70, 'FUEL', s.fuel, 0, 100, '%', s.fuel < 18 ? '#ff6b5e' : '#ffb35c');
  // Warning lamps.
  const lamps = [
    ['STALL', s.speed < 58, '#ff4757'], ['FUEL', s.fuel < 18, '#ffb35c'],
    ['GEAR', s.mission === 3, '#57e6a3'], ['PARCEL', s.parcel === 'aboard', '#7df0ff'],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const x = cx - 150 + i * 100, y = panelY + 192;
    ctx.fillStyle = on ? colour : '#26313f';
    ctx.shadowColor = colour; ctx.shadowBlur = on ? 14 : 0;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#dbe6f0'; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 28);
  });
  // Windshield pillars.
  ctx.strokeStyle = '#1c2a3a'; ctx.lineWidth = 30; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(36, VIEW.h * 0.72); ctx.lineTo(150, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(VIEW.w - 36, VIEW.h * 0.72); ctx.lineTo(VIEW.w - 150, 26); ctx.stroke();
  ctx.lineWidth = 22;
  ctx.beginPath(); ctx.moveTo(150, 26); ctx.quadraticCurveTo(cx, -18, VIEW.w - 150, 26); ctx.stroke();
}
