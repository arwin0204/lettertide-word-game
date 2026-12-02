// Every tuning number, colour and letter value in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Letters drift left to right down five river lanes; the player catches
// them in order to spell words, and every word cast pushes the rising tide back.

export const FIELD = { width: 1280, height: 720, riverTop: 96, riverBottom: 596, trayTop: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Five lanes the letter tiles drift down, as y centres in the river. */
export const LANES = [150, 240, 330, 420, 510];

export const LIVES = 3;

/** The longest word the net can hold. */
export const MAX_NET = 8;

/** A word needs at least this many letters to count. */
export const MIN_WORD = 3;

export const TILE = {
  size: 58,
  /** Base drift speed, pixels per second, before the level adds more. */
  speed: 46,
  speedPerLevel: 7,
  speedJitter: 26,
  /** Chance a spawned tile is golden (its letter value doubles). */
  goldenChance: 0.08,
  /** How far a tile bobs up and down as it drifts, in pixels. */
  bobAmplitude: 4,
};

export const SPAWN = {
  /** A new tile drifts in this often at level 1: fast enough that the river stays full
   *  even while the player casts a word every few seconds. */
  interval: 0.65,
  intervalPerLevel: 0.04,
  minInterval: 0.4,
  intervalJitter: 0.5,
};

/** The tide gauge fills over this many seconds at level 1; each level it fills faster. */
export const TIDE = {
  seconds: 34,
  secondsPerLevel: 2.2,
  minSeconds: 16,
  /** How far one cast word pushes the tide back, plus a little per letter. */
  pushback: 0.14,
  pushbackPerLetter: 0.035,
};

/** Seconds of play per level, and the last level: speeds stop growing there. */
export const LEVEL = { seconds: 45, max: 10 };

/** How many letter tiles can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 48;

/** Scrabble-style letter values: rare letters pay more. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

/** How often each letter appears in the river, as a bag of tiles to draw from. */
export const LETTER_BAG =
  'AAAAAAAAA' + 'BB' + 'CC' + 'DDDD' + 'EEEEEEEEEEEE' + 'FF' + 'GGG' + 'HH' +
  'IIIIIIIII' + 'J' + 'K' + 'LLLL' + 'MM' + 'NNNNNN' + 'OOOOOOOO' + 'PP' + 'Q' +
  'RRRRRR' + 'SSSS' + 'TTTTTT' + 'UUUU' + 'VV' + 'WW' + 'X' + 'YY' + 'Z';

/** Points for a word: its letters' values, plus a bonus per letter past the second. */
export const SCORE = { bonusPerLetter: 10, comboStep: 0.25, maxCombo: 3 };

export const PALETTE = {
  backdrop: '#0b2530',
  skyTop: '#0e3a4a',
  skyBottom: '#0a2a38',
  river: '#12506a',
  riverDeep: '#0d3d52',
  lane: '#ffffff10',
  tile: '#f4ead8',
  tileEdge: '#c9b48a',
  tileText: '#17303e',
  golden: '#f2c94c',
  goldenEdge: '#b8860b',
  goldenText: '#4a3200',
  net: '#1d4256',
  netEdge: '#3d7ea6',
  panel: '#102e3d',
  panelEdge: '#2e6b8a',
  text: '#eef6f8',
  muted: '#9db8c4',
  accent: '#ffd166',
  wave: '#59c2e8',
  danger: '#ef6a5a',
  heart: '#ff7d92',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-tide.best';
