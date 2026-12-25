const PAD_RADIUS = 52;
const DEADZONE = 0.10;
const FULL_THRUST_RADIUS = 0.85;
const TAP_SLOP = 8;

export const keys = Object.create(null);
export let joyAngle = -Math.PI / 2;
export let joyThrust = 0;

let installed = false;
let options = {};
let padPointer = null;
let canvasPointer = null;
let canvasStart = null;
const heldButtons = new Set();

function callAction(name, ...args) {
  const callback = options[name] || options[`on${name[0].toUpperCase()}${name.slice(1)}`] || window[`on${name[0].toUpperCase()}${name.slice(1)}`];
  if (typeof callback === 'function') callback(...args);
}

function setJoystick(dx, dy) {
  const length = Math.hypot(dx, dy);
  const clampedLength = Math.min(length, PAD_RADIUS);
  const scale = length > PAD_RADIUS ? PAD_RADIUS / length : 1;
  const x = dx * scale;
  const y = dy * scale;
  const nub = document.getElementById('joystickNub');
  if (nub) nub.style.transform = `translate(${x}px, ${y}px)`;

  if (length <= PAD_RADIUS * DEADZONE) {
    joyThrust = 0;
    return;
  }
  joyAngle = Math.atan2(y, x);
  joyThrust = Math.max(0, Math.min(1, (clampedLength / PAD_RADIUS - DEADZONE) / (FULL_THRUST_RADIUS - DEADZONE)));
}

function resetJoystick() {
  padPointer = null;
  joyThrust = 0;
  const nub = document.getElementById('joystickNub');
  if (nub) nub.style.transform = 'translate(0px, 0px)';
}

function bindButton(id, action, pressAction = false) {
  const button = document.getElementById(id);
  if (!button) return;
  if (pressAction) {
    button.addEventListener('pointerdown', (event) => {
      if (button.disabled) return;
      event.preventDefault();
      heldButtons.add(action);
      callAction(action, true, event);
    });
    const release = (event) => {
      if (!heldButtons.has(action)) return;
      heldButtons.delete(action);
      callAction(action, false, event);
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('click', (event) => {
      if (button.disabled) return;
      // Keyboard activation produces click without a preceding pointerdown.
      if (event.detail === 0) callAction(action, true, event);
    });
    return;
  }
  button.addEventListener('click', (event) => {
    if (!button.disabled) callAction(action, event);
  });
}

function onPadPointerDown(event) {
  if (padPointer !== null || event.button > 0) return;
  event.preventDefault();
  padPointer = event.pointerId;
  event.currentTarget.setPointerCapture(event.pointerId);
  const rect = event.currentTarget.getBoundingClientRect();
  setJoystick(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
}

function onPadPointerMove(event) {
  if (event.pointerId !== padPointer) return;
  event.preventDefault();
  const rect = event.currentTarget.getBoundingClientRect();
  setJoystick(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2);
}

function onCanvasPointerDown(event) {
  if (event.button > 0 || event.target.closest('button, .overlay, #controlZone')) return;
  canvasPointer = event.pointerId;
  canvasStart = { x: event.clientX, y: event.clientY };
}

function onCanvasPointerUp(event) {
  if (event.pointerId !== canvasPointer || !canvasStart) return;
  const start = canvasStart;
  canvasPointer = null;
  canvasStart = null;
  if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP) return;
  const canvas = event.currentTarget;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);
  callAction('canvasTap', x, y, event);
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  keys[key] = true;
  if (event.repeat) return;
  if (key === ' ') callAction('fire', true, event);
  else if (key === 'e') callAction('land', event);
  else if (key === 'f') callAction('fleet', event);
  else if (key === 'l') callAction('menu', event);
  else if (key === 'shift') callAction('boost', true, event);
}

function onKeyUp(event) {
  const key = event.key.toLowerCase();
  keys[key] = false;
  if (key === ' ') callAction('fire', false, event);
  else if (key === 'shift') callAction('boost', false, event);
}

export function initControls(config = {}) {
  options = config;
  if (installed) return controls;
  installed = true;

  for (const [name, getter] of [['joyAngle', () => joyAngle], ['joyThrust', () => joyThrust], ['keys', () => keys]]) {
    const descriptor = Object.getOwnPropertyDescriptor(window, name);
    if (!descriptor || descriptor.configurable) {
      Object.defineProperty(window, name, { configurable: true, get: getter });
    }
  }

  const pad = document.getElementById('joystickPad');
  if (pad) {
    pad.addEventListener('pointerdown', onPadPointerDown);
    pad.addEventListener('pointermove', onPadPointerMove);
    pad.addEventListener('pointerup', resetJoystick);
    pad.addEventListener('pointercancel', resetJoystick);
    pad.addEventListener('lostpointercapture', resetJoystick);
  }
  const canvas = document.getElementById('gameCanvas');
  if (canvas) {
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    canvas.addEventListener('pointerup', onCanvasPointerUp);
    canvas.addEventListener('pointercancel', () => { canvasPointer = null; canvasStart = null; });
  }

  bindButton('btnFire', 'fire', true);
  bindButton('btnLand', 'land');
  bindButton('btnBoost', 'boost', true);
  bindButton('btnFleet', 'fleet');
  bindButton('btnMenu', 'menu');
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    for (const key of Object.keys(keys)) keys[key] = false;
    heldButtons.clear();
    resetJoystick();
    callAction('fire', false);
    callAction('boost', false);
  });
  return controls;
}

export const controls = {
  get joyAngle() { return joyAngle; },
  get joyThrust() { return joyThrust; },
  keys,
};

export default initControls;
