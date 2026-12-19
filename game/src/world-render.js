// The Ember Isles from the air: sunset sky, sea, islands, rings and runway.
// Everything is drawn with canvas paths; there are no image assets.
import { ROUTE } from './flight-model.js';
import { clamp } from './input.js';

export const VIEW = { w: 1280, h: 800 };
const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function camera(s) {
  return {
    cx: VIEW.w / 2, horizon: VIEW.h * 0.455 - s.pitch * 105 + clamp((640 - s.alt) * 0.028, -46, 46),
    camX: s.x * 0.55,
  };
}
// Project a route object (distance ahead, lateral x, altitude) to the screen.
export function project(s, dist, x, alt) {
  const cam = camera(s);
  const dz = dist - s.dist;
  const scale = 300 / (Math.max(dz, -80) + 300);
  return {
    dz, scale,
    x: cam.cx + (x - cam.camX) * 640 * scale,
    y: cam.horizon + (s.alt - alt) * 0.62 * scale,
    horizon: cam.horizon,
  };
}
const groundY = (s, dist) => project(s, dist, 0, 0).y;

function sky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h * 0.62);
  g.addColorStop(0, '#1d3a6e'); g.addColorStop(0.42, '#4a6fa5');
  g.addColorStop(0.72, '#e8906f'); g.addColorStop(1, '#f7c873');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const cam = camera(s);
  // Low sun with a halo, slightly left of the route.
  const sunX = VIEW.w * 0.7 - s.roll * 26, sunY = cam.horizon - 92;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 210);
  halo.addColorStop(0, 'rgba(255,236,180,.95)'); halo.addColorStop(0.25, 'rgba(255,190,110,.45)');
  halo.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  // Drifting cloud banks, seeded so they hold still between frames.
  ctx.fillStyle = 'rgba(255,240,225,.68)';
  for (let i = 0; i < 16; i++) {
    const seed = i * 7 + Math.floor(s.dist / 2600);
    const cx = ((hash(seed) * 1500 - (s.dist * 0.012 * (1 + hash(seed + 1))) % 1500) + 1500) % 1500 - 110;
    const cy = 44 + hash(seed + 2) * 205, w = 76 + hash(seed + 3) * 150;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 0.1, 0.24], [0.36, 0.12, 0.26], [0.05, -0.16, 0.24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * w, cy + oy * w * 0.4, w * r, w * r * 0.42, 0, 0, 7); ctx.fill();
    }
  }
  // Far island silhouettes on the horizon.
  ctx.fillStyle = 'rgba(52,74,104,.75)';
  for (let i = 0; i < 7; i++) {
    const bx = (i / 6) * VIEW.w + (hash(i + 40) - 0.5) * 130 - s.x * 18;
    const bh = 34 + hash(i + 41) * 74, bw = 190 + hash(i + 42) * 230;
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2, cam.horizon + 4);
    ctx.quadraticCurveTo(bx - bw * 0.18, cam.horizon - bh, bx, cam.horizon - bh * 0.82);
    ctx.quadraticCurveTo(bx + bw * 0.24, cam.horizon - bh * 0.55, bx + bw / 2, cam.horizon + 4);
    ctx.closePath(); ctx.fill();
  }
}

function seaAndIslands(ctx, s) {
  const cam = camera(s);
  const g = ctx.createLinearGradient(0, cam.horizon, 0, VIEW.h);
  g.addColorStop(0, '#2e7d9b'); g.addColorStop(0.35, '#1f6f8f'); g.addColorStop(1, '#14486e');
  ctx.fillStyle = g; ctx.fillRect(0, cam.horizon, VIEW.w, VIEW.h - cam.horizon);
  // Sun glitter path on the water.
  ctx.fillStyle = 'rgba(255,205,130,.35)';
  for (let i = 0; i < 42; i++) {
    const y = cam.horizon + 8 + hash(i + Math.floor(s.time * 2)) * (VIEW.h - cam.horizon - 20);
    const spread = 26 + (y - cam.horizon) * 0.55;
    const x = VIEW.w * 0.7 + (hash(i * 3 + 9) - 0.5) * spread * 2;
    ctx.fillRect(x, y, 14 + hash(i + 5) * 42, 2.4);
  }
  // Island segments rushing underneath, far to near.
  const segLen = 240, first = Math.floor(s.dist / segLen);
  for (let k = 15; k >= 0; k--) {
    const seg = first + k, d0 = Math.max(seg * segLen, s.dist + 30), d1 = seg * segLen + segLen;
    const y0 = groundY(s, d1), y1 = groundY(s, d0);
    if (y1 < cam.horizon - 4 || y0 > VIEW.h + 90) continue;
    const side = hash(seg) > 0.5 ? 1 : -1;
    const islandX = side * (0.85 + hash(seg + 1) * 1.15);
    const p0 = project(s, d1, islandX, 0), p1 = project(s, d0, islandX, 0);
    const w0 = 430 * p0.scale * (0.7 + hash(seg + 2) * 0.7);
    const w1 = 430 * p1.scale * (0.7 + hash(seg + 2) * 0.7);
    // Sandy shore, then green interior, then a darker ridge.
    for (const [shrink, colour] of [[1, '#e8cf96'], [0.82, '#4d9464'], [0.55, '#35714e']]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(p0.x - w0 * shrink, y0); ctx.lineTo(p0.x + w0 * shrink, y0);
      ctx.lineTo(p1.x + w1 * shrink, y1); ctx.lineTo(p1.x - w1 * shrink, y1);
      ctx.closePath(); ctx.fill();
    }
    // Palm-ish tree dots and a hut or two on nearer islands.
    if (k < 9) {
      ctx.fillStyle = '#265c3c';
      for (let t = 0; t < 7; t++) {
        const tx = p1.x + (hash(seg * 9 + t) - 0.5) * w1 * 1.15;
        const ty = y0 + hash(seg * 5 + t) * Math.max(4, y1 - y0);
        const r = 3 + p1.scale * 13;
        ctx.beginPath(); ctx.arc(tx, ty, r, 0, 7); ctx.fill();
      }
    }
  }
}

function drawRing(ctx, s, ring, index) {
  const p = project(s, ring.at, ring.x, ring.alt);
  if (p.dz < -60 || p.dz > 3200) return;
  const r = 168 * p.scale;
  const active = s.mission === 1 && ROUTE.rings.find((q) => q.at > s.dist) === ring;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = ring.hit ? 'rgba(90,255,170,.9)' : 'rgba(255,190,70,.95)';
  ctx.shadowBlur = active ? 34 : 16;
  ctx.lineWidth = Math.max(3, 17 * p.scale);
  ctx.strokeStyle = ring.hit ? '#57e6a3' : active ? '#ffd166' : 'rgba(255,209,102,.72)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1.5, 5 * p.scale);
  ctx.strokeStyle = '#fff7e0';
  ctx.beginPath(); ctx.arc(0, 0, r - Math.max(4, 13 * p.scale), 0, 7); ctx.stroke();
  // Pennant flags around the rim so the ring reads at a glance.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + s.time * 0.35;
    const fx = Math.cos(a) * r, fy = Math.sin(a) * r;
    ctx.fillStyle = i % 2 ? '#ff6b5e' : '#2ec4b6';
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(a + 0.5) * r * 0.22, fy + Math.sin(a + 0.5) * r * 0.22);
    ctx.lineTo(fx + Math.cos(a) * r * 0.2, fy + Math.sin(a) * r * 0.2);
    ctx.closePath(); ctx.fill();
  }
  if (active && r > 26) {
    ctx.fillStyle = '#fff7e0'; ctx.font = `800 ${Math.max(15, 30 * p.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText(`RING ${index + 1}`, 0, -r - 16 * p.scale);
  }
  ctx.restore();
}

function drawDropIsland(ctx, s) {
  const z = ROUTE.dropZone, p = project(s, z.at, z.x, 0);
  if (p.dz < -300 || p.dz > 3400) return;
  const w = 760 * p.scale, h = Math.max(7, 150 * p.scale);
  ctx.fillStyle = '#e8cf96';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, w, h, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4d9464';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 0.14, w * 0.8, h * 0.78, 0, 0, 7); ctx.fill();
  // Painted target rings and a light beacon.
  for (const [f, c] of [[0.52, '#ff6b5e'], [0.36, '#fff7e0'], [0.2, '#ff6b5e']]) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(p.x, p.y - h * 0.16, w * f, h * f * 1.5, 0, 0, 7); ctx.fill();
  }
  if (s.mission === 2 && s.parcel === 'aboard') {
    const beam = ctx.createLinearGradient(0, p.y - 430 * p.scale, 0, p.y);
    beam.addColorStop(0, 'rgba(255,230,150,0)'); beam.addColorStop(1, 'rgba(255,230,150,.55)');
    ctx.fillStyle = beam;
    ctx.fillRect(p.x - 26 * p.scale, p.y - 430 * p.scale, 52 * p.scale, 430 * p.scale);
    ctx.fillStyle = '#fff7e0'; ctx.font = `800 ${Math.max(15, 34 * p.scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('DROP ZONE', p.x, p.y - 450 * p.scale);
  }
}

function drawRunway(ctx, s) {
  const r = ROUTE.runway;
  const near = project(s, r.at, 0, 0), far = project(s, r.at + r.length, 0, 0);
  if (far.dz < -200 || near.dz > 4200) return;
  const nw = 250 * near.scale + 6, fw = 250 * far.scale + 2;
  // Island the strip sits on.
  ctx.fillStyle = '#4d9464';
  ctx.beginPath();
  ctx.moveTo(far.x - fw * 3.4, far.y); ctx.lineTo(far.x + fw * 3.4, far.y);
  ctx.lineTo(near.x + nw * 3.1, near.y + 30); ctx.lineTo(near.x - nw * 3.1, near.y + 30);
  ctx.closePath(); ctx.fill();
  // Asphalt, threshold bars, centreline dashes and edge lights.
  ctx.fillStyle = '#333c48';
  ctx.beginPath();
  ctx.moveTo(far.x - fw, far.y); ctx.lineTo(far.x + fw, far.y);
  ctx.lineTo(near.x + nw, near.y); ctx.lineTo(near.x - nw, near.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f6f8';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const bx = near.x + (i / 3.6) * nw;
    ctx.beginPath();
    ctx.moveTo(bx - nw * 0.045, near.y); ctx.lineTo(bx + nw * 0.045, near.y);
    ctx.lineTo(far.x + (i / 3.6) * fw + fw * 0.05, far.y + (near.y - far.y) * 0.1);
    ctx.lineTo(far.x + (i / 3.6) * fw - fw * 0.05, far.y + (near.y - far.y) * 0.1);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const t0 = i / 9, t1 = t0 + 0.045;
    const yA = near.y + (far.y - near.y) * t0, yB = near.y + (far.y - near.y) * t1;
    const xA = near.x + (far.x - near.x) * t0, xB = near.x + (far.x - near.x) * t1;
    const wA = 9 * (1 - t0) + 1.5;
    ctx.fillRect(xA - wA / 2, yB, wA, Math.max(2, yA - yB));
  }
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, y = near.y + (far.y - near.y) * t;
    const x = near.x + (far.x - near.x) * t, w = nw + (fw - nw) * t;
    ctx.fillStyle = i % 2 ? '#ffd166' : '#7df0ff';
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(x + side * (w + 7), y, Math.max(2, 6 * (1 - t) + 1.6), 0, 7); ctx.fill(); }
  }
  // Approach chevrons guiding the eye to the threshold.
  ctx.strokeStyle = 'rgba(125,240,255,.9)'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const p = project(s, r.at - 420 + i * 150, 0, 120 - i * 28);
    if (p.dz < 0) continue;
    const w = 90 * p.scale;
    ctx.beginPath(); ctx.moveTo(p.x - w, p.y - w * 0.4); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + w, p.y - w * 0.4); ctx.stroke();
  }
  if (near.dz > 0 && near.dz < 2600 && s.mission === 3) {
    ctx.fillStyle = '#fff7e0'; ctx.font = `800 ${clamp(44 * near.scale, 15, 40)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('EMBER STRIP 09', far.x, far.y - 26);
  }
}

function drawBalloon(ctx, s, b) {
  const p = project(s, b.at, b.x, b.alt + Math.sin(s.time * 0.7 + b.at) * 16);
  if (p.dz < -60 || p.dz > 3000 || b.hit) return;
  const r = 92 * p.scale;
  ctx.save(); ctx.translate(p.x, p.y);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ff6b5e' : '#fff1d6';
    ctx.beginPath(); ctx.ellipse(0, 0, r * (1 - Math.abs(i - 2.5) * 0.13), r * 1.12, 0, 0, 7);
    ctx.save(); ctx.clip(); ctx.fillRect(-r + (i * r * 2) / 6, -r * 1.2, (r * 2) / 6, r * 2.4); ctx.restore();
  }
  ctx.strokeStyle = 'rgba(60,40,30,.8)'; ctx.lineWidth = Math.max(1, 3 * p.scale);
  ctx.beginPath(); ctx.moveTo(-r * 0.4, r * 0.95); ctx.lineTo(-r * 0.22, r * 1.5);
  ctx.moveTo(r * 0.4, r * 0.95); ctx.lineTo(r * 0.22, r * 1.5); ctx.stroke();
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r * 0.26, r * 1.48, r * 0.52, r * 0.4);
  ctx.restore();
}

function drawParcel(ctx, s) {
  if (s.parcel !== 'falling' || !s.parcelAnim) return;
  const p = s.parcelAnim;
  const fallTime = Math.sqrt(Math.max(0, p.fromAlt) / 520) + 0.4;
  const t = clamp(p.t / fallTime, 0, 1);
  const dist = p.fromDist + p.speed * 0.514 * 1.35 * p.t * 0.72;
  const alt = p.fromAlt * (1 - t * t);
  const q = project(s, dist, p.fromX, alt);
  const r = Math.max(9, 58 * q.scale);
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath(); ctx.arc(q.x, q.y - r * 0.7, r, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5b4632'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(q.x - r, q.y - r * 0.7); ctx.lineTo(q.x, q.y + r * 0.4);
  ctx.moveTo(q.x + r, q.y - r * 0.7); ctx.lineTo(q.x, q.y + r * 0.4); ctx.stroke();
  ctx.fillStyle = '#c98d4b'; ctx.fillRect(q.x - r * 0.42, q.y + r * 0.35, r * 0.84, r * 0.7);
  ctx.strokeStyle = '#7a5326'; ctx.strokeRect(q.x - r * 0.42, q.y + r * 0.35, r * 0.84, r * 0.7);
}

export function drawWorld(ctx, s) {
  sky(ctx, s);
  seaAndIslands(ctx, s);
  drawRunway(ctx, s);
  drawDropIsland(ctx, s);
  ROUTE.balloons.forEach((b) => drawBalloon(ctx, s, b));
  // Rings far to near so the next one overlaps correctly.
  [...ROUTE.rings].reverse().forEach((ring) => drawRing(ctx, s, ring, ROUTE.rings.indexOf(ring)));
  drawParcel(ctx, s);
  // Birds crossing the route for life.
  ctx.strokeStyle = 'rgba(30,45,70,.85)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((s.time * (26 + i * 7) + i * 310) % 1500) - 110;
    const by = 150 + i * 34 + Math.sin(s.time * 2 + i) * 9;
    const flap = Math.sin(s.time * 9 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx, by + 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 8, by + 4, bx + 15, by - flap); ctx.stroke();
  }
}
