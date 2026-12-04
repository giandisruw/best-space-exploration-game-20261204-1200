// Starlight Cartographer — every tuning number, planet and colour in one place.
// The sector is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ship: a survey skiff with real drift — thrust accelerates, drag is gentle. */
export const SHIP = {
  radius: 14,
  thrust: 300,
  maxSpeed: 330,
  drag: 0.35,
  turnRate: 9,
  fuelDrain: 2.6,
  scanDrain: 1.4,
  refuelRate: 22,
  hull: 100,
  fuel: 100,
};

/** How close the skiff must be to chart a planet, and how long a scan takes. */
export const SCAN = {
  range: 96,
  seconds: 1.6,
  /** Survey data a planet is worth, by how far out it sits. */
  valueNear: 40,
  valueMid: 70,
  valueFar: 110,
};

export const ASTEROID = {
  count: 14,
  minRadius: 10,
  maxRadius: 26,
  maxSpeed: 42,
  /** Hull lost on a rock strike, and the seconds the skiff is invulnerable after one. */
  damage: 12,
  invulnerable: 1.2,
};

export const CANISTER = {
  count: 6,
  radius: 11,
  fuel: 25,
  data: 15,
};

/** The solar flare cycle: a warning, then the star burns anything too close. */
export const FLARE = {
  cycle: 26,
  warn: 3,
  burn: 4.5,
  radius: 250,
  damagePerSecond: 16,
};

export const STAR = { x: 640, y: 360, radius: 46 };

/** Beacon Station, the skiff's home: dock close to refuel. */
export const STATION = { x: 640, y: 560, radius: 26, dockRange: 78 };

/** Seven original worlds, each with its own colour, size, orbit ring and story. */
export const PLANETS = [
  { name: 'Virelia', colour: '#3fa7e8', deep: '#1d5f96', radius: 34, x: 250, y: 170, orbit: 430, value: 110, blurb: 'an ocean world under a thin blue sky' },
  { name: 'Kethra', colour: '#e0a44a', deep: '#8a5f1d', radius: 28, x: 1010, y: 150, orbit: 400, value: 110, blurb: 'a desert world of dune seas and old riverbeds' },
  { name: 'Nymbos', colour: '#5fd3c0', deep: '#22796c', radius: 44, x: 1060, y: 520, orbit: 470, value: 110, blurb: 'a ringed gas giant humming with storms', ringed: true },
  { name: 'Ferron', colour: '#d95f43', deep: '#7e2f1d', radius: 26, x: 330, y: 540, orbit: 350, value: 70, blurb: 'a rust-red world pocked with craters' },
  { name: 'Glaciem', colour: '#cfe8f5', deep: '#6d9db5', radius: 24, x: 890, y: 330, orbit: 260, value: 70, blurb: 'an ice world, bright as a cracked mirror' },
  { name: 'Myrrh', colour: '#7cc46a', deep: '#3c6e31', radius: 30, x: 180, y: 380, orbit: 480, value: 70, blurb: 'a jungle world breathing green spores' },
  { name: 'Obsidia', colour: '#9a6ee8', deep: '#4a2d85', radius: 22, x: 760, y: 130, orbit: 310, value: 40, blurb: 'a volcanic world veined with glowing glass' },
];

/** Starfield and nebula dressing, seeded so every seed paints the same sky. */
export const SKY = { stars: 230, nebulae: 4 };

export const PALETTE = {
  backdrop: '#05070f',
  panel: 'rgba(10, 16, 32, 0.82)',
  panelEdge: '#2b3d63',
  text: '#e8eef7',
  muted: '#93a3bd',
  gold: '#f2c94c',
  fuel: '#4fc3f7',
  hull: '#7ee081',
  danger: '#e5534b',
  scan: '#7ee0d2',
  log: '#c9d6ea',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey is kept between visits (this browser only). */
export const BEST_KEY = 'starlight-cartographer.best';
