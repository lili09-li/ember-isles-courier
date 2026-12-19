// Flight physics and the three-mission sortie: rings, parcel drop, landing.
// Units: speed knots, altitude feet, distance metres along the route.
import { clamp } from './input.js';

export const ROUTE = {
  rings: [
    { at: 900, x: 0, alt: 620 }, { at: 1750, x: -0.45, alt: 760 },
    { at: 2600, x: 0.5, alt: 540 }, { at: 3450, x: -0.2, alt: 860 },
    { at: 4300, x: 0.25, alt: 640 },
  ],
  dropZone: { at: 5600, x: 0.15 },
  runway: { at: 7400, length: 1500, x: 0 },
  balloons: [
    { at: 1400, x: 0.75, alt: 700 }, { at: 3050, x: -0.8, alt: 620 },
    { at: 4800, x: 0.8, alt: 780 }, { at: 6300, x: -0.7, alt: 520 },
  ],
};

export function newSortie() {
  return {
    mode: 'title', view: 'chase', paused: false, time: 0, score: 0,
    dist: 0, x: 0, alt: 640, speed: 118, heading: 42, throttle: 0.62,
    pitch: 0, roll: 0, vspeed: 0, fuel: 100, hull: 100,
    mission: 1, ringsHit: 0, ringsSeen: 0, parcel: 'aboard', parcelAnim: null,
    wind: 0, gustPhase: 0, message: '', messageT: 0, warning: '',
    landingGrade: '', shake: 0, propAngle: 0, events: [],
  };
}

export const missionText = (s) => [
  '',
  `MISSION 1 · Thread the sky rings  ${s.ringsHit} / 3`,
  s.parcel === 'aboard' ? 'MISSION 2 · Drop the parcel on the glowing island  [F]' : 'MISSION 2 · Parcel away — watch it fall',
  'MISSION 3 · Land on the Ember Strip: centred, slow, gentle',
][s.mission];

function say(s, text) { s.message = text; s.messageT = 3.2; }
function hurt(s, amount, why) {
  s.hull = clamp(s.hull - amount, 0, 100);
  s.shake = Math.max(s.shake, 0.55);
  s.events.push('thud');
  say(s, why);
  if (s.hull <= 0) endSortie(s, false, 'The airframe gave up over the Ember Isles.');
}
export function endSortie(s, won, reason) {
  s.mode = won ? 'win' : 'crash';
  s.endReason = reason;
  s.events.push(won ? 'fanfare' : 'thud');
}

export function dropParcel(s) {
  if (s.mode !== 'play' || s.mission !== 2 || s.parcel !== 'aboard') return;
  s.parcel = 'falling';
  s.parcelAnim = { t: 0, fromDist: s.dist, fromX: s.x, fromAlt: s.alt, speed: s.speed };
  s.events.push('drop');
  say(s, 'Parcel away!');
}

export function stepFlight(s, cmd, dt) {
  if (s.mode !== 'play' || s.paused) return;
  s.time += dt;
  s.messageT = Math.max(0, s.messageT - dt);
  s.shake = Math.max(0, s.shake - dt * 1.6);
  s.propAngle += dt * (14 + s.throttle * 46);

  // Throttle, boost and fuel: every decision burns something.
  s.throttle = clamp(s.throttle + cmd.throttle * dt * 0.55, 0, 1);
  const boost = cmd.boost && s.fuel > 0;
  s.fuel = clamp(s.fuel - dt * (0.22 + s.throttle * 0.62 + (boost ? 1.9 : 0)), 0, 100);
  const power = s.fuel > 0 ? s.throttle : 0;

  // Pitch trades speed for altitude; roll turns and drifts across the route.
  const targetPitch = cmd.pitch * 0.85;
  const targetRoll = cmd.roll * 0.95;
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 3.4);
  s.roll += (targetRoll - s.roll) * Math.min(1, dt * 3.8);
  const stalled = s.speed < 58;
  if (stalled) s.pitch -= dt * 0.9; // nose drops until speed returns
  const accel = power * 46 + (boost ? 34 : 0) - 24 - s.pitch * 30 - (s.speed - 118) * 0.16;
  s.speed = clamp(s.speed + accel * dt, 34, 228);
  s.vspeed = s.pitch * s.speed * 34 - (stalled ? 1500 : 0);
  s.alt += (s.vspeed / 60) * dt;
  s.heading = (s.heading + s.roll * dt * 26 + 360) % 360;
  s.gustPhase += dt;
  s.wind = Math.sin(s.gustPhase * 0.45) * 0.16 + Math.sin(s.gustPhase * 1.7) * 0.05;
  s.x = clamp(s.x + (s.roll * 0.62 + s.wind * 0.35) * dt * (s.speed / 118), -1.55, 1.55);
  const prevDist = s.dist;
  s.dist += s.speed * 0.514 * dt * 1.35; // compressed route so a sortie lasts minutes, not hours
  s.score += dt * 2;

  s.warning = stalled ? 'STALL — nose down, add throttle'
    : s.fuel <= 0 ? 'FUEL EMPTY — glide her in'
    : s.fuel < 18 ? 'LOW FUEL'
    : s.alt < 190 && s.mission < 3 ? 'TERRAIN — climb'
    : s.speed > 205 ? 'OVERSPEED — airframe shaking' : '';
  if (s.speed > 205) { s.shake = Math.max(s.shake, 0.25); s.hull = clamp(s.hull - dt * 1.4, 0, 100); }

  // Mission 1: sky rings. Centre hits pay most; clipping a ring costs hull.
  if (s.mission === 1) {
    for (const ring of ROUTE.rings) {
      if (prevDist < ring.at && s.dist >= ring.at) {
        s.ringsSeen += 1;
        const dx = Math.abs(s.x - ring.x), dAlt = Math.abs(s.alt - ring.alt);
        if (dx < 0.34 && dAlt < 175) {
          const centred = dx < 0.15 && dAlt < 80;
          s.ringsHit += 1;
          s.score += centred ? 500 : 300;
          ring.hit = true;
          s.events.push('ring');
          say(s, centred ? 'Dead centre! +500' : 'Through the ring! +300');
          if (s.ringsHit >= 3) { s.mission = 2; say(s, 'Rings done. Find the glowing drop island.'); }
        } else if (dx < 0.52 && dAlt < 260) {
          hurt(s, 9, 'Clipped the ring frame! Hull damaged.');
        } else {
          s.events.push('miss');
          say(s, 'Missed that ring — line up the next one.');
        }
        if (s.ringsSeen >= ROUTE.rings.length && s.ringsHit < 3) {
          s.mission = 2;
          say(s, 'Rings behind you. The parcel still needs delivering.');
        }
      }
    }
  }

  // Mission 2: the parcel keeps the aircraft's speed while it falls.
  if (s.parcel === 'falling' && s.parcelAnim) {
    const p = s.parcelAnim;
    p.t += dt;
    const fallTime = Math.sqrt(Math.max(0, p.fromAlt) / 520) + 0.4;
    if (p.t >= fallTime) {
      const landDist = p.fromDist + p.speed * 0.514 * 1.35 * fallTime * 0.72;
      const off = Math.abs(landDist - ROUTE.dropZone.at);
      const offX = Math.abs(p.fromX - ROUTE.dropZone.x);
      if (off < 260 && offX < 0.45) {
        s.score += off < 110 ? 800 : 500;
        s.parcel = 'delivered';
        say(s, off < 110 ? 'Bullseye delivery! +800' : 'Parcel delivered! +500');
        s.events.push('ring');
      } else {
        s.parcel = 'lost';
        say(s, 'The parcel splashed wide of the island.');
        s.events.push('miss');
      }
      s.mission = 3;
    }
  }
  if (s.mission === 2 && s.parcel === 'aboard' && s.dist > ROUTE.dropZone.at + 900) {
    s.parcel = 'lost'; s.mission = 3;
    say(s, 'Drop island behind you — bring her home.');
  }

  // Balloons are soft, but not that soft.
  for (const b of ROUTE.balloons) {
    if (!b.hit && Math.abs(s.dist - b.at) < 26 && Math.abs(s.x - b.x) < 0.2 && Math.abs(s.alt - b.alt) < 90) {
      b.hit = true;
      hurt(s, 12, 'You thumped a survey balloon!');
    }
  }

  // Ground, sea and the runway decide how the sortie ends.
  const overRunway = s.dist >= ROUTE.runway.at && s.dist <= ROUTE.runway.at + ROUTE.runway.length;
  if (s.alt <= 4) { // wheels (or floats) meet the surface
    s.alt = 0;
    if (s.mission === 3 && overRunway && Math.abs(s.x) < 0.3) {
      const gentle = s.vspeed > -1300, slow = s.speed < 112, centred = Math.abs(s.x) < 0.14;
      if (gentle && slow) {
        s.landingGrade = centred && s.speed < 88 ? 'S — a postcard landing' : centred ? 'A — smooth and centred' : 'B — down safe, a little wide';
        s.score += centred ? 1000 : 650;
        endSortie(s, true, `Touchdown on the Ember Strip. Grade ${s.landingGrade}.`);
      } else {
        hurt(s, 34, slow ? 'Slammed in too hard!' : 'Too fast — you bounced down the strip!');
        if (s.mode === 'play') { s.alt = 130; s.pitch = 0.35; s.speed = Math.max(72, s.speed - 26); say(s, 'Go around! Climb, slow down, try again.'); }
      }
    } else if (s.mission === 3 && s.dist > ROUTE.runway.at + ROUTE.runway.length) {
      endSortie(s, false, 'You overshot the Ember Strip and ditched in the lagoon.');
    } else {
      endSortie(s, false, overRunway ? 'Down off the centreline, into the rough.' : 'You flew into the sea. The isles keep the parcel.');
    }
  }
  if (s.alt > 2600) { s.alt = 2600; say(s, 'Ceiling of the courier corridor.'); }
  if (s.dist > ROUTE.runway.at + ROUTE.runway.length + 1400 && s.mode === 'play') {
    endSortie(s, false, 'The strip is far behind you and the tanks are dry.');
  }
}

export function targetInfo(s) {
  if (s.mission === 1) {
    const ring = ROUTE.rings.find((r) => r.at > s.dist) || ROUTE.rings[ROUTE.rings.length - 1];
    return { label: 'NEXT RING', at: ring.at, x: ring.x, alt: ring.alt };
  }
  if (s.mission === 2) return { label: 'DROP ISLAND', at: ROUTE.dropZone.at, x: ROUTE.dropZone.x, alt: 0 };
  return { label: 'EMBER STRIP', at: ROUTE.runway.at + 500, x: 0, alt: 0 };
}
