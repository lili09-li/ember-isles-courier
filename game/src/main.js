// Ember Isles Courier: boot, game loop, camera choice and screenshot scenes.
import { createInput, readFlightCommands } from './input.js';
import { FlightAudio } from './audio.js';
import { newSortie, stepFlight, dropParcel } from './flight-model.js';
import { VIEW, drawWorld } from './world-render.js';
import { drawChasePlane, drawCockpit } from './aircraft-render.js';
import { drawHud, drawTitle, drawDebrief } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = new FlightAudio();
let s = newSortie();
let last = performance.now();

// Screenshot scenes (?shot=flight|cockpit|title|landing) pose the real game
// mid-sortie so the cover shows rings, runway, aircraft and instruments.
function poseShot(name) {
  s = newSortie();
  s.mode = 'play'; s.time = 74; s.score = 1450;
  if (name === 'title') { s.mode = 'title'; s.dist = 420; s.alt = 660; s.speed = 122; }
  if (name === 'flight') {
    s.dist = 2150; s.x = -0.18; s.alt = 585; s.speed = 132; s.heading = 48;
    s.throttle = 0.72; s.roll = 0.18; s.pitch = 0.12; s.ringsHit = 2; s.fuel = 81;
    s.message = 'Through the ring! +300'; s.messageT = 2;
  }
  if (name === 'cockpit') {
    s.view = 'cockpit'; s.dist = 5050; s.x = 0.1; s.alt = 720; s.speed = 126;
    s.heading = 57; s.throttle = 0.66; s.roll = -0.16; s.pitch = 0.05;
    s.mission = 2; s.ringsHit = 3; s.fuel = 64; s.score = 2100;
  }
  if (name === 'landing') {
    s.dist = 6880; s.x = 0.14; s.alt = 285; s.speed = 88; s.heading = 44;
    s.throttle = 0.34; s.pitch = -0.14; s.roll = 0.05; s.mission = 3;
    s.ringsHit = 3; s.parcel = 'delivered'; s.fuel = 47; s.hull = 92; s.score = 2950;
    s.message = 'Final approach — centred, slow, gentle.'; s.messageT = 2;
  }
  draw();
  window.__shotReady = true;
}

function startSortie() {
  const view = s.view;
  s = newSortie();
  s.view = view; s.mode = 'play';
  s.message = 'Thread the golden rings — mind the throttle.';
  s.messageT = 3.4;
  status.textContent = 'Sortie started. Mission 1: thread three sky rings.';
}
const hooks = {
  confirm() {
    audio.ensure();
    if (s.mode === 'title' || s.mode === 'win' || s.mode === 'crash') startSortie();
  },
  confirmOrDrop() {
    audio.ensure();
    if (s.mode !== 'play') startSortie();
    else dropParcel(s);
  },
  camera() { s.view = s.view === 'chase' ? 'cockpit' : 'chase'; },
  drop() { audio.ensure(); dropParcel(s); },
  pause() { if (s.mode === 'play') s.paused = !s.paused; },
  mute() { status.textContent = audio.toggleMute() ? 'Sound off.' : 'Sound on.'; },
  restart() { if (s.mode !== 'title') startSortie(); },
  wheel(dir) { s.throttle = Math.max(0, Math.min(1, s.throttle + dir * 0.07)); },
};
const input = createInput(canvas, hooks);

function drainEvents() {
  for (const event of s.events.splice(0)) {
    if (audio[event]) audio[event]();
    if (event === 'ring') status.textContent = s.message;
  }
}
function draw() {
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((Math.random() - 0.5) * s.shake * 22, (Math.random() - 0.5) * s.shake * 16);
  }
  drawWorld(ctx, s);
  if (s.view === 'cockpit' && s.mode !== 'title') drawCockpit(ctx, s);
  else drawChasePlane(ctx, s);
  ctx.restore();
  if (s.mode === 'title') drawTitle(ctx, s);
  else {
    drawHud(ctx, s);
    if (s.mode === 'win' || s.mode === 'crash') drawDebrief(ctx, s);
  }
  // Gentle vignette to seat the scene.
  const v = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,12,24,.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (s.mode === 'title') { s.time += dt; s.dist += dt * 42; s.propAngle += dt * 30; }
  else stepFlight(s, readFlightCommands(input), dt);
  drainEvents();
  audio.engine(s.throttle, s.speed, s.mode === 'play' && !s.paused);
  draw();
  requestAnimationFrame(frame);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseShot(shot);
else requestAnimationFrame(frame);
