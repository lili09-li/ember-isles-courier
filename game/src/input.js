// Keyboard and mouse flight controls: pitch, roll, throttle, camera, parcel.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = {
    keys, mouseX: 0, mouseY: 0, mouseActive: false,
    down(...codes) { return codes.some((c) => keys.has(c)); },
  };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Enter' || e.code === 'Space') hooks.confirm();
    if (e.code === 'KeyC') hooks.camera();
    if (e.code === 'KeyF') hooks.drop();
    if (e.code === 'KeyP') hooks.pause();
    if (e.code === 'KeyM') hooks.mute();
    if (e.code === 'KeyR') hooks.restart();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
    input.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener('pointerdown', () => hooks.confirmOrDrop());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    hooks.wheel(e.deltaY < 0 ? 1 : -1);
  }, { passive: false });
  return input;
}

// Turn held keys (or mouse position) into pitch / roll / throttle commands.
export function readFlightCommands(input) {
  let pitch = 0, roll = 0, throttle = 0;
  if (input.down('ArrowUp', 'KeyW')) pitch += 1;
  if (input.down('ArrowDown', 'KeyS')) pitch -= 1;
  if (input.down('ArrowLeft', 'KeyA')) roll -= 1;
  if (input.down('ArrowRight', 'KeyD')) roll += 1;
  if (input.down('ShiftLeft', 'ShiftRight')) throttle += 1;
  if (input.down('ControlLeft', 'ControlRight')) throttle -= 1;
  if (pitch === 0 && roll === 0 && input.mouseActive) {
    roll = clamp(input.mouseX * 1.4, -1, 1);
    pitch = clamp(-input.mouseY * 1.2, -1, 1);
    if (Math.abs(roll) < 0.08) roll = 0;
    if (Math.abs(pitch) < 0.08) pitch = 0;
  }
  return { pitch, roll, throttle, boost: input.down('Space') };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
