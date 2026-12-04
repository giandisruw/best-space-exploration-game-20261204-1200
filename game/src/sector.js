// Starlight Cartographer — the sector's rules and state, with no drawing and no
// browser in it: the skiff, the seven planets, the asteroids, the Helium-3
// canisters, the solar flares, the fuel and hull, the survey data and the log of
// what was found. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the sector knowing about screens or sound.

import { ASTEROID, CANISTER, FIELD, FLARE, PLANETS, SCAN, SHIP, SKY, STAR, STATION } from './config.js';
import { createRandom, range } from './random.js';

export const EVENT_CHART = 1;
export const EVENT_CANISTER = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_FLARE = 16;
export const EVENT_DOCK = 32;

const LOG_MAX = 6;
const PARTICLE_MAX = 240;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createSector(seed) {
  let random = createRandom(seed);
  let state = null;

  function buildStars() {
    const stars = [];
    for (let i = 0; i < SKY.stars; i += 1) {
      stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: 0.6 + random() * 1.5, phase: random() * Math.PI * 2 });
    }
    const nebulae = [];
    const hues = ['#1d2f5e', '#3a1d4e', '#123f3a', '#4e2a1d'];
    for (let i = 0; i < SKY.nebulae; i += 1) {
      nebulae.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: 180 + random() * 160, colour: hues[i % hues.length] });
    }
    return { stars, nebulae };
  }

  function buildAsteroids() {
    const rocks = [];
    for (let i = 0; i < ASTEROID.count; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = range(random, 8, ASTEROID.maxSpeed);
      const verts = [];
      const points = 8;
      for (let v = 0; v < points; v += 1) verts.push(0.72 + random() * 0.4);
      rocks.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: range(random, ASTEROID.minRadius, ASTEROID.maxRadius),
        rot: random() * Math.PI * 2,
        vr: range(random, -0.5, 0.5),
        verts,
      });
    }
    return rocks;
  }

  function buildCanisters() {
    const cans = [];
    for (let i = 0; i < CANISTER.count; i += 1) {
      cans.push({
        x: 90 + random() * (FIELD.width - 180),
        y: 90 + random() * (FIELD.height - 180),
        active: true,
        bob: random() * Math.PI * 2,
      });
    }
    return cans;
  }

  function buildPlanets() {
    return PLANETS.map((def) => {
      const spots = [];
      for (let i = 0; i < 7; i += 1) {
        spots.push({ a: random() * Math.PI * 2, d: random() * 0.62, r: 0.12 + random() * 0.2 });
      }
      return { ...def, charted: false, scanProgress: 0, spots };
    });
  }

  function freshState() {
    const sky = buildStars();
    return {
      ship: { x: STATION.x, y: STATION.y - 60, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuel, hull: SHIP.hull, invulnerable: 0, thrusting: false },
      planets: buildPlanets(),
      asteroids: buildAsteroids(),
      canisters: buildCanisters(),
      stars: sky.stars,
      nebulae: sky.nebulae,
      particles: [],
      log: [],
      data: 0,
      time: 0,
      charted: 0,
      over: null,
      overReason: '',
      flare: { phase: 'calm', timer: FLARE.cycle },
      target: null,
      docked: false,
    };
  }

  function addLog(text) {
    state.log.push(text);
    while (state.log.length > LOG_MAX) state.log.shift();
  }

  function addParticles(x, y, count, colour, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= PARTICLE_MAX) return;
      const a = random() * Math.PI * 2;
      const v = range(random, speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, maxLife: range(random, 0.4, 0.9), colour, size: 1.5 + random() * 2.5 });
    }
  }

  function reset() {
    random = createRandom(seed);
    const fresh = freshState();
    if (state === null) {
      // First build: the object the caller holds becomes the sector's state.
      state = fresh;
    } else {
      // Later resets refill the SAME object in place: the caller (and the
      // renderer) hold a reference to it, so replacing it would freeze the
      // game on the old sector while the rules ran on the new one.
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, fresh);
    }
    addLog('Launch from Beacon Station. Chart all 7 worlds.');
    addLog('Thrust with WASD or arrows — click a star to fly there.');
  }

  /** The nearest uncharted planet close enough to scan, or null. */
  function scannablePlanet() {
    let best = null;
    let bestD = Infinity;
    for (const planet of state.planets) {
      if (planet.charted) continue;
      const d = distance(state.ship.x, state.ship.y, planet.x, planet.y) - planet.radius;
      if (d < SCAN.range && d < bestD) {
        bestD = d;
        best = planet;
      }
    }
    return best;
  }

  function stepFlare(dt, events) {
    const flare = state.flare;
    flare.timer -= dt;
    if (flare.phase === 'calm' && flare.timer <= 0) {
      flare.phase = 'warn';
      flare.timer = FLARE.warn;
      addLog('WARNING — solar flare building. Keep clear of the star.');
      return events | EVENT_FLARE;
    }
    if (flare.phase === 'warn' && flare.timer <= 0) {
      flare.phase = 'burn';
      flare.timer = FLARE.burn;
      addLog('SOLAR FLARE — the star is burning!');
      return events | EVENT_FLARE;
    }
    if (flare.phase === 'burn') {
      const d = distance(state.ship.x, state.ship.y, STAR.x, STAR.y);
      if (d < FLARE.radius) {
        state.ship.hull -= FLARE.damagePerSecond * dt;
        if (random() < 0.3) addParticles(state.ship.x, state.ship.y, 1, '#ffb347', 60);
      }
      if (flare.timer <= 0) {
        flare.phase = 'calm';
        flare.timer = FLARE.cycle;
      }
    }
    return events;
  }

  /**
   * One fixed step. `control` is { tx, ty, scan }: thrust direction (-1..1 each
   * way) and whether the scanner is held. With `harmless` set (the title screen's
   * backdrop) the sector drifts but nothing is charted, hit or lost.
   */
  function step(dt, control, harmless) {
    let events = 0;
    if (state.over) return events;
    const ship = state.ship;
    state.time += dt;

    // Thrust: accelerate, burn fuel, leave exhaust behind.
    const thrusting = (control.tx !== 0 || control.ty !== 0) && ship.fuel > 0 && !harmless;
    ship.thrusting = thrusting;
    if (thrusting) {
      const len = Math.hypot(control.tx, control.ty);
      const nx = control.tx / len;
      const ny = control.ty / len;
      ship.vx += nx * SHIP.thrust * dt;
      ship.vy += ny * SHIP.thrust * dt;
      ship.angle = Math.atan2(ny, nx);
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelDrain * dt);
      const bx = ship.x - Math.cos(ship.angle) * SHIP.radius;
      const by = ship.y - Math.sin(ship.angle) * SHIP.radius;
      addParticles(bx, by, 2, '#7ec8f7', 70);
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The sector's edge is a soft wall: bounce back, a little slower.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.6; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.6; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.6; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.6; }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Asteroids drift and wrap around the sector's edge.
    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.vr * dt;
      if (rock.x < -40) rock.x = FIELD.width + 40;
      if (rock.x > FIELD.width + 40) rock.x = -40;
      if (rock.y < -40) rock.y = FIELD.height + 40;
      if (rock.y > FIELD.height + 40) rock.y = -40;
      if (harmless || ship.invulnerable > 0) continue;
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.r + SHIP.radius) {
        ship.hull -= ASTEROID.damage;
        ship.invulnerable = ASTEROID.invulnerable;
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 180;
        ship.vy += Math.sin(push) * 180;
        addParticles(ship.x, ship.y, 14, '#e5534b', 160);
        addLog(`Asteroid strike! Hull ${Math.max(0, Math.round(ship.hull))}.`);
        events |= EVENT_HIT;
      }
    }

    // Helium-3 canisters: fly through one to take it.
    for (const can of state.canisters) {
      if (!can.active) continue;
      can.bob += dt * 2;
      if (harmless) continue;
      if (distance(ship.x, ship.y, can.x, can.y) < CANISTER.radius + SHIP.radius) {
        can.active = false;
        ship.fuel = Math.min(100, ship.fuel + CANISTER.fuel);
        state.data += CANISTER.data;
        addParticles(can.x, can.y, 16, '#f2c94c', 120);
        addLog(`Helium-3 recovered: +${CANISTER.fuel} fuel, +${CANISTER.data} data.`);
        events |= EVENT_CANISTER;
      }
    }

    // Scanning: hold the scanner near an uncharted world to chart it.
    const near = scannablePlanet();
    for (const planet of state.planets) {
      if (planet.charted) continue;
      if (planet === near && control.scan && ship.fuel > 0 && !harmless) {
        planet.scanProgress += dt / SCAN.seconds;
        ship.fuel = Math.max(0, ship.fuel - SHIP.scanDrain * dt);
        if (planet.scanProgress >= 1) {
          planet.charted = true;
          planet.scanProgress = 1;
          state.charted += 1;
          state.data += planet.value;
          addParticles(planet.x, planet.y, 26, planet.colour, 140);
          addLog(`Charted ${planet.name} — ${planet.blurb}. +${planet.value} data.`);
          events |= EVENT_CHART;
        }
      } else if (planet.scanProgress > 0 && planet !== near) {
        planet.scanProgress = Math.max(0, planet.scanProgress - dt * 0.5);
      }
    }

    // Beacon Station refuels a docked skiff.
    const dockD = distance(ship.x, ship.y, STATION.x, STATION.y);
    const docked = dockD < STATION.dockRange;
    if (docked && !harmless) {
      if (!state.docked) {
        addLog('Docked at Beacon Station — refuelling.');
        events |= EVENT_DOCK;
      }
      ship.fuel = Math.min(100, ship.fuel + SHIP.refuelRate * dt);
    }
    state.docked = docked;

    // Particles fade.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) state.particles.splice(i, 1);
    }

    events = stepFlare(dt, events);

    // The mission ends: every world charted, or the skiff is lost.
    if (!harmless && state.charted === state.planets.length) {
      state.over = 'won';
      state.overReason = 'Sector fully charted';
      events |= EVENT_OVER;
    } else if (!harmless && ship.hull <= 0) {
      ship.hull = 0;
      state.over = 'hull';
      state.overReason = 'Hull destroyed';
      events |= EVENT_OVER;
    } else if (!harmless && ship.fuel <= 0 && !docked) {
      state.over = 'fuel';
      state.overReason = 'Out of fuel, adrift';
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, scannablePlanet };
}
