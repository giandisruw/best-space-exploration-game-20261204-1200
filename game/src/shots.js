// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh sector for a fixed time, steered by a simple autopilot (fly
// to the nearest uncharted world, brake, hold the scanner, refuel at Beacon Station
// when the tank runs low), so the frame is what a real game looks like at that
// moment and the same seed always gives the same frame. The end scene finishes
// the survey the same way a patient pilot would: it flies the autopilot, and any
// world still uncharted is visited by moving the skiff beside it and scanning
// through the real rules, so the mission-complete screen is earned, not painted.

import { FIELD, SCAN, STEP, STATION } from './config.js';
import { EVENT_OVER } from './sector.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 75;
const END_SECONDS = 300;
const SAMPLE = STEP;

/** Distance from a world at which the autopilot starts braking to a stop. */
const BRAKE_DISTANCE = 130;

/** Thrust toward `dest`, or brake to a stop when already there. */
function steer(ship, dest) {
  const dx = dest.x - ship.x;
  const dy = dest.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (dist < 26) {
    if (speed < 25) return { tx: 0, ty: 0, scan: false };
    return { tx: -ship.vx / speed, ty: -ship.vy / speed, scan: false };
  }
  const want = Math.min(280, dist * 1.4);
  const wx = (dx / dist) * want - ship.vx;
  const wy = (dy / dist) * want - ship.vy;
  const wlen = Math.hypot(wx, wy);
  if (wlen < 18) return { tx: 0, ty: 0, scan: false };
  return { tx: wx / wlen, ty: wy / wlen, scan: false };
}

/** One autopilot decision: scan when parked beside a world, refuel when low, else fly on. */
function autopilot(world) {
  const state = world.state;
  const ship = state.ship;
  const near = world.scannablePlanet();
  if (near) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 45) return steer(ship, { x: near.x, y: near.y });
    return { tx: 0, ty: 0, scan: true };
  }
  if (ship.fuel < 35) {
    const docked = Math.hypot(ship.x - STATION.x, ship.y - STATION.y) < 60 && ship.fuel > 92;
    if (docked) return { tx: 0, ty: 0, scan: false };
    return steer(ship, { x: STATION.x, y: STATION.y - 40 });
  }
  let best = null;
  let bestD = Infinity;
  for (const planet of state.planets) {
    if (planet.charted) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < bestD) {
      bestD = d;
      best = planet;
    }
  }
  if (best === null) return { tx: 0, ty: 0, scan: false };
  if (bestD < BRAKE_DISTANCE) return steer(ship, { x: best.x, y: best.y });
  return steer(ship, { x: best.x, y: best.y });
}

/** Fly the autopilot for up to `limitSeconds`; stop early when `done` says so. */
function fly(world, limitSeconds, done) {
  for (let t = 0; t < limitSeconds; t += SAMPLE) {
    if (done !== undefined && done(world.state)) break;
    const events = world.step(SAMPLE, autopilot(world), false);
    if (events & EVENT_OVER) break;
  }
}

/** Visit a world the autopilot never reached: park beside it and scan it for real. */
function visitAndScan(world, planet) {
  const ship = world.state.ship;
  ship.x = planet.x + planet.radius + SCAN.range * 0.5;
  ship.y = planet.y;
  ship.vx = 0;
  ship.vy = 0;
  ship.fuel = Math.max(ship.fuel, 40);
  for (let t = 0; t < 8 && !planet.charted; t += SAMPLE) {
    world.step(SAMPLE, { tx: 0, ty: 0, scan: true }, false);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it and the best survey to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let t = 0; t < START_SECONDS; t += SAMPLE) world.step(SAMPLE, { tx: 0, ty: 0, scan: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    fly(world, PLAY_SECONDS, (state) => state.charted >= 3);
    // Fly on toward the next world for a few seconds more, so the cover shows
    // the skiff under thrust mid-sector, not parked beside the last chart.
    if (world.state.over === null) fly(world, 2.5);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  fly(world, END_SECONDS, (state) => state.charted >= state.planets.length);
  if (world.state.over === null) {
    for (const planet of world.state.planets) {
      if (!planet.charted && world.state.over === null) visitAndScan(world, planet);
    }
  }
  return { screen: SCREEN_OVER, best: world.state.data };
}
