// A small seeded random generator (mulberry32) plus helpers, so one seed always
// builds the same sector, the same starfield and the same screenshot scenes.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max). */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one entry of an array. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length)];
}
