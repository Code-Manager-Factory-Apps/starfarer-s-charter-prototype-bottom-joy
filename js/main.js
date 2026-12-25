import { loadState, resetState, saveState, PLANETS, SPACE_EVENTS } from './state.js';
import { AudioSys } from './audio.js';
import { createControls } from './controls.js';
import { createEngine } from './engine.js';
import { createRenderer } from './renderer.js';
import { createUI } from './ui.js';

let state = loadState();
let ui;
let engine;
let controls;
let renderer;
let lastFrame = 0;
let startedAudio = false;

const getState = () => state;
const setState = (next) => { state = next; saveState(state); };
const save = () => saveState(state);

function firstInput() {
  if (startedAudio) return;
  startedAudio = true;
  AudioSys.init();
  AudioSys.setMuted(!!state.muted);
}

function newGame() {
  state = resetState();
  AudioSys.setMuted(!!state.muted);
  engine?.resetRuntime?.(state);
  controls?.reset?.();
  ui?.closeAllOverlays();
  ui?.updateHUD();
  ui?.openIntro(false);
}

function landingPlanet() {
  const rt = engine.getRuntime();
  const nearby = rt.nearPlanet || rt.nearestPlanet || rt.landingTarget;
  if (nearby && typeof nearby === 'object') return nearby;
  let best = null; let bestDistance = Infinity;
  for (const planet of PLANETS) {
    const distance = Math.hypot((state.x || 0) - planet.x, (state.y || 0) - planet.y);
    if (distance <= planet.r + 42 && distance < bestDistance) { best = planet; bestDistance = distance; }
  }
  return best;
}

engine = createEngine(state, AudioSys, {
  onToast: (message) => ui?.showToast(message),
  onBattleWin: (result) => { save(); ui?.openBattleResult(result); },
  onSpaceEvent: (id) => { save(); ui?.openSpaceEvent(id); },
  onStateChanged: save
});

renderer = createRenderer(document.getElementById('gameCanvas'), document.getElementById('scannerCanvas'));
controls = createControls({
  canvas: document.getElementById('gameCanvas'),
  joystickPad: document.getElementById('joystickPad'),
  joystickNub: document.getElementById('joystickNub'),
  btnFire: document.getElementById('btnFire'),
  btnLand: document.getElementById('btnLand'),
  btnBoost: document.getElementById('btnBoost'),
  isModalOpen: () => ui?.anyOverlayOpen() || false,
  onCanvasTap: (x, y) => engine.lockTargetAtScreen(x, y, window.innerWidth, window.innerHeight),
  onLand: () => {
    const p = landingPlanet();
    if (p) ui.openPlanet(p);
  },
  onToggleFleet: () => ui.openFleet(),
  onToggleMenu: () => ui.openMenu(),
  onToggleLog: () => ui.openLog(),
  onFirstInput: firstInput
});
ui = createUI({ getState, setState, audio: AudioSys, engine, controls, onNewGame: newGame });

function frame(timestamp) {
  const dt = lastFrame ? Math.min(0.05, Math.max(0, (timestamp - lastFrame) / 1000)) : 0;
  lastFrame = timestamp;
  const input = controls.getInput();
  engine.step(dt, input, ui.anyOverlayOpen());
  AudioSys.setEngine?.(input.joyThrust || input.keyThrust ? 1 : 0);
  renderer.render(state, engine.getRuntime(), timestamp);
  ui.updateHUD();
  requestAnimationFrame(frame);
}

function openPlanetById(id) { const planet = PLANETS.find((item) => item.id === id); if (planet) ui.openPlanet(planet); }
function triggerSpaceEvent(id) { if (SPACE_EVENTS.some((event) => event.id === id)) ui.openSpaceEvent(id); }
function teleportTo(x, y) {
  state.x = Number(x) || 0; state.y = Number(y) || 0; state.vx = 0; state.vy = 0;
  engine.resetRuntime?.(state); save(); ui.updateHUD();
}

window.STARFARER = {
  getState,
  getRuntime: () => engine.getRuntime(),
  getInput: () => controls.getInput(),
  teleportTo,
  openPlanetById,
  triggerSpaceEvent,
  spawnSkirmish: (near) => engine.spawnSkirmish(near),
  saveState: save
};

renderer.resize?.();
window.addEventListener('resize', () => renderer.resize?.());
if (!state.seenIntro) ui.openIntro(false);
else ui.updateHUD();
requestAnimationFrame(frame);
