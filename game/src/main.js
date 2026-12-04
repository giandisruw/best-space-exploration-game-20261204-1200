// Starlight Cartographer — boot and the one loop: input is read every frame, the
// sector advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and mission over.
//
// ?seed=N fixes the sector's layout. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSector, EVENT_CANISTER, EVENT_CHART, EVENT_FLARE, EVENT_HIT, EVENT_OVER } from './sector.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How close the skiff must get to its clicked course before the course clears. */
const ARRIVE_DISTANCE = 30;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createSector(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
// A read-only handle for play-testing through the browser console.
window.__cartographer = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best survey then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let scanTickTimer = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each discovery.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Chart all seven worlds.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.setThrust(false);
    if (world.state.data > best) {
      best = world.state.data;
      saveBest(best);
    }
    if (world.state.over === 'won') {
      audio.win();
      announce(`Sector charted. ${world.state.data} survey data. Best ${best}.`);
    } else {
      audio.lose();
      announce(`Mission over: ${world.state.overReason}. ${world.state.data} survey data.`);
    }
  }

  /** Thrust from the keys, or from the clicked nav course when the pilot is hands-off. */
  function control() {
    const keys = input.thrust();
    if (keys.tx !== 0 || keys.ty !== 0) {
      input.clearNavTarget();
      return { tx: keys.tx, ty: keys.ty, scan: input.scanning() };
    }
    const target = input.navTarget();
    if (target !== null) {
      const ship = world.state.ship;
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const dist = Math.hypot(dx, dy);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (dist < ARRIVE_DISTANCE && speed < 30) {
        input.clearNavTarget();
        return { tx: 0, ty: 0, scan: input.scanning() };
      }
      const want = Math.min(280, dist * 1.4);
      const wx = (dx / dist) * want - ship.vx;
      const wy = (dy / dist) * want - ship.vy;
      const wlen = Math.hypot(wx, wy);
      if (wlen < 18) return { tx: 0, ty: 0, scan: input.scanning() };
      return { tx: wx / wlen, ty: wy / wlen, scan: input.scanning() };
    }
    return { tx: 0, ty: 0, scan: input.scanning() };
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { tx: 0, ty: 0, scan: false }, true);
      return;
    }
    const ctl = control();
    const events = world.step(STEP, ctl, false);
    const ship = world.state.ship;
    audio.setThrust(ship.thrusting && screen === SCREEN_PLAY);
    if (events & EVENT_CHART) audio.charted();
    else if (events & EVENT_CANISTER) audio.canister();
    else if (events & EVENT_HIT) audio.hit();
    else if (events & EVENT_FLARE) audio.flare();
    if (events & EVENT_OVER) endGame();
    if (ctl.scan && world.scannablePlanet() !== null) {
      scanTickTimer -= STEP;
      if (scanTickTimer <= 0) {
        audio.scanTick();
        scanTickTimer = 0.25;
      }
    }
    // The renderer draws the scan beam to the world being scanned, and the
    // clicked nav course the skiff is flying toward.
    world.state.scanTarget = ctl.scan ? world.scannablePlanet() : null;
    world.state.target = input.navTarget();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the skiff drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.setThrust(false);
      announce('Paused.');
    }
  });

  announce('Starlight Cartographer. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
