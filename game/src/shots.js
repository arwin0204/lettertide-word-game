// The screenshot scenes behind ?shot=start|play|cast|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// that finds a dictionary word among the drifting tiles and catches its letters in
// order, so the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { WORDS } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const CAST_LIMIT_SECONDS = 240;
const END_LIMIT_SECONDS = 600;
/**
 * The play and cast scenes only stage once the river is full and the game has been
 * going a while: a frame taken in the first seconds shows an empty river and a flat
 * tide gauge, which is not what the game looks like once it is under way.
 */
const PLAY_MIN_WORDS = 3;
const PLAY_MIN_SECONDS = 18;
const CAST_MIN_WORDS = 2;
const CAST_MIN_SECONDS = 16;

/**
 * Find the longest dictionary word whose letters are all on the river right now, in
 * the order the player would catch them. Prefers words that use a golden tile. The
 * autopilot only ever plays words a player could play from the same board.
 */
function findWord(state) {
  const onRiver = [];
  for (let index = 0; index < state.tiles.length; index += 1) {
    const tile = state.tiles[index];
    if (tile.active) onRiver.push(tile);
  }
  let best = null;
  let bestScore = -1;
  for (let wordIndex = 0; wordIndex < WORDS.length; wordIndex += 1) {
    const word = WORDS[wordIndex];
    if (word.length < 3) continue;
    const used = new Set();
    let golden = 0;
    let possible = true;
    for (let letterIndex = 0; letterIndex < word.length; letterIndex += 1) {
      const letter = word[letterIndex];
      let found = -1;
      for (let tileIndex = 0; tileIndex < onRiver.length; tileIndex += 1) {
        if (!used.has(tileIndex) && onRiver[tileIndex].letter === letter) {
          found = tileIndex;
          break;
        }
      }
      if (found === -1) {
        possible = false;
        break;
      }
      used.add(found);
      if (onRiver[found].golden) golden += 1;
    }
    if (!possible) continue;
    const score = word.length * 10 + golden * 25;
    if (score > bestScore) {
      bestScore = score;
      best = word;
    }
  }
  return best;
}

/** Catch the letters of `word`, leftmost tile first for each letter, then cast it. */
function playWord(world, word) {
  for (let index = 0; index < word.length; index += 1) {
    if (!world.catchLetter(word[index])) return false;
  }
  world.castWord();
  return true;
}

/**
 * Set `world` to the named scene (start, play, cast or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'cast' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A player who never catches a letter: the tide crests again and again until the
    // shells are gone, exactly as a hurried first game can end.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Play and cast: the autopilot spells words until the scene is ready. The play scene
  // stops mid-word, with letters already in the net; the cast scene stops the moment a
  // long word is cast, so its "+points WORD!" message is still on screen. Neither stages
  // before the minimum words and seconds above, so the river is full when it does.
  const wantCast = name === 'cast';
  let wordsCast = 0;
  // The pilot plays at a human pace: after each cast it spends a few seconds scanning
  // the river, so tiles pile up between words instead of being eaten the instant a word
  // exists. Without the pause the river drains to a handful of tiles.
  let nextLookAt = 0;
  for (let index = 0; index < CAST_LIMIT_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, false);
    if (events & EVENT_OVER) break;
    if (world.state.net.length === 0 && world.state.elapsed >= nextLookAt) {
      const word = findWord(world.state);
      if (word !== null) {
        if (!wantCast && wordsCast >= PLAY_MIN_WORDS && world.state.elapsed > PLAY_MIN_SECONDS) {
          // Leave three letters of the next word in the net and stop: a game in progress.
          for (let letter = 0; letter < 3 && letter < word.length; letter += 1) world.catchLetter(word[letter]);
          break;
        }
        const before = world.state.words;
        playWord(world, word);
        if (world.state.words > before) {
          wordsCast += 1;
          nextLookAt = world.state.elapsed + 6;
          if (wantCast && word.length >= 6 && wordsCast > CAST_MIN_WORDS && world.state.elapsed > CAST_MIN_SECONDS) break;
        }
      }
    }
    if (!wantCast && world.state.elapsed > PLAY_SECONDS && wordsCast >= PLAY_MIN_WORDS) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}
