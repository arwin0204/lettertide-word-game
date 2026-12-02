// The game's rules and state, with no drawing and no browser in it: the river of drifting
// letter tiles, the player's net, the rising tide, scoring, combos, lives and levels.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns.
import {
  FIELD, LANES, LETTER_BAG, LETTER_VALUES, LEVEL, LIVES, MAX_NET, MIN_WORD,
  POOL_SIZE, SCORE, SPAWN, TIDE, TILE,
} from './config.js';
import { WORD_SET } from './words.js';

export const EVENT_CAST = 1;
export const EVENT_INVALID = 2;
export const EVENT_WAVE = 4;
export const EVENT_OVER = 8;

/** The net is empty. */
export const NET_EMPTY = 0;

function drawLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

function tideSeconds(level) {
  return Math.max(TIDE.minSeconds, TIDE.seconds - TIDE.secondsPerLevel * (level - 1));
}

function spawnInterval(level) {
  return Math.max(SPAWN.minInterval, SPAWN.interval - SPAWN.intervalPerLevel * (level - 1));
}

export function createWorld(random) {
  const tiles = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    tiles.push({ active: false, letter: 'A', x: 0, y: 0, speed: 0, golden: false, bob: 0 });
  }
  const net = [];
  const state = {
    tiles, net,
    score: 0, lives: LIVES, level: 1, elapsed: 0,
    tide: 0, combo: 0, words: 0, longest: '',
    message: '', messageTimer: 0, messageGood: true,
    spawnTimer: 0, waveFlash: 0,
  };

  function reset() {
    for (const tile of tiles) tile.active = false;
    net.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.elapsed = 0;
    state.tide = 0;
    state.combo = 0;
    state.words = 0;
    state.longest = '';
    state.message = '';
    state.messageTimer = 0;
    state.spawnTimer = SPAWN.interval;
    state.waveFlash = 0;
    // Seed the river so the first seconds already offer words to catch, instead of
    // a player waiting for the first tiles to drift in from the left. The twelve tiles
    // are spread across twelve slices of the field, so none of them starts on top of
    // another the way two purely random draws can.
    for (let count = 0; count < 12; count += 1) {
      const tile = freeTile();
      if (tile === null) break;
      tile.active = true;
      tile.letter = drawLetter(random);
      tile.x = (count + random() * 0.8) * (FIELD.width / 12);
      tile.y = LANES[Math.floor(random() * LANES.length)];
      tile.speed = TILE.speed + random() * TILE.speedJitter;
      tile.golden = random() < TILE.goldenChance;
      tile.bob = random() * Math.PI * 2;
    }
  }

  function freeTile() {
    for (let index = 0; index < tiles.length; index += 1) if (!tiles[index].active) return tiles[index];
    return null;
  }

  function spawnTile() {
    const tile = freeTile();
    if (tile === null) return;
    tile.active = true;
    tile.letter = drawLetter(random);
    tile.x = -TILE.size;
    tile.y = LANES[Math.floor(random() * LANES.length)];
    tile.speed = TILE.speed + TILE.speedPerLevel * (state.level - 1) + random() * TILE.speedJitter;
    tile.golden = random() < TILE.goldenChance;
    tile.bob = random() * Math.PI * 2;
  }

  /** The word the net spells right now, as one string. */
  function netWord() {
    let word = '';
    for (let index = 0; index < net.length; index += 1) word += net[index].letter;
    return word;
  }

  function say(text, good, seconds) {
    state.message = text;
    state.messageGood = good;
    state.messageTimer = seconds;
  }

  /**
   * Catch a tile into the net. `tile` must be an active tile on the river. Returns true
   * when the tile was caught, false when the net is already full.
   */
  function catchTile(tile) {
    if (net.length >= MAX_NET) return false;
    tile.active = false;
    net.push({ letter: tile.letter, golden: tile.golden });
    return true;
  }

  /** Catch the leftmost drifting tile with `letter`, if one is on the river. The leftmost
   *  is the one nearest the right edge's exit, so typing a letter always saves the tile
   *  closest to washing away. */
  function catchLetter(letter) {
    let best = null;
    for (let index = 0; index < tiles.length; index += 1) {
      const tile = tiles[index];
      if (!tile.active || tile.letter !== letter) continue;
      if (best === null || tile.x < best.x) best = tile;
    }
    if (best === null) return false;
    return catchTile(best);
  }

  /** Drop the last letter back out of the net. */
  function dropLast() {
    if (net.length === 0) return false;
    net.pop();
    return true;
  }

  /** Empty the net without scoring. */
  function clearNet() {
    net.length = 0;
  }

  function wordPoints(word) {
    let sum = 0;
    for (let index = 0; index < net.length; index += 1) {
      const picked = net[index];
      sum += LETTER_VALUES[picked.letter] * (picked.golden ? 2 : 1);
    }
    sum += Math.max(0, word.length - 2) * SCORE.bonusPerLetter;
    const comboMult = 1 + Math.min(state.combo, 8) * SCORE.comboStep;
    return Math.round(sum * Math.min(comboMult, SCORE.maxCombo));
  }

  /**
   * Cast the net's word. A real word scores, pushes the tide back and grows the combo; a
   * non-word washes the letters away and breaks the combo. Returns the event flags.
   */
  function castWord() {
    const word = netWord();
    if (word.length < MIN_WORD) {
      if (word.length > 0) say(`"${word}" is too short — ${MIN_WORD} letters or more`, false, 1.6);
      return 0;
    }
    if (!WORD_SET.has(word)) {
      clearNet();
      state.combo = 0;
      say(`"${word}" is not a word — the letters wash away`, false, 1.8);
      return EVENT_INVALID;
    }
    const points = wordPoints(word);
    state.score += points;
    state.combo += 1;
    state.words += 1;
    if (word.length > state.longest.length) state.longest = word;
    state.tide = Math.max(0, state.tide - (TIDE.pushback + TIDE.pushbackPerLetter * word.length));
    clearNet();
    say(`+${points}  ${word}!`, true, 1.8);
    return EVENT_CAST;
  }

  /** The tide crests: a wave sweeps the river clear and costs a life. */
  function wave() {
    for (const tile of tiles) tile.active = false;
    state.tide = 0;
    state.combo = 0;
    state.lives -= 1;
    state.waveFlash = 1.2;
    if (state.lives <= 0) {
      say('The tide took the last shell…', false, 2.5);
      return EVENT_WAVE | EVENT_OVER;
    }
    say('A wave sweeps the river! One shell lost.', false, 2.2);
    return EVENT_WAVE;
  }

  /**
   * One fixed step. With `harmless` set (the title screen's backdrop) tiles drift but the
   * tide never rises and nothing scores. `paused` freezes everything but the bobbing.
   */
  function step(dt, harmless) {
    let events = 0;
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
    if (state.waveFlash > 0) state.waveFlash = Math.max(0, state.waveFlash - dt);
    if (harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnTile();
        state.spawnTimer += spawnInterval(1);
      }
      for (const tile of tiles) {
        if (!tile.active) continue;
        tile.x += tile.speed * dt;
        tile.bob += dt * 2;
        if (tile.x > FIELD.width + TILE.size) tile.active = false;
      }
      return 0;
    }

    state.elapsed += dt;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.elapsed / LEVEL.seconds));
    state.tide += dt / tideSeconds(state.level);
    if (state.tide >= 1) {
      events |= wave();
      if (events & EVENT_OVER) return events;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnTile();
      state.spawnTimer += spawnInterval(state.level) * (0.7 + random() * 0.6);
    }

    for (const tile of tiles) {
      if (!tile.active) continue;
      tile.x += tile.speed * dt;
      tile.bob += dt * 2;
      if (tile.x > FIELD.width + TILE.size) tile.active = false;
    }
    return events;
  }

  reset();
  return { state, reset, step, catchTile, catchLetter, dropLast, clearNet, castWord, netWord };
}
