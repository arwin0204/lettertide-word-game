// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the river, the tiles and the panels.
// Text that holds a number is rebuilt only when the number changes, so a frame allocates
// nothing.
import { FIELD, FONT, LIVES, PALETTE, TILE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The net tray and its two buttons, in field coordinates. */
export const TRAY = { x: 24, y: 624, width: 876, height: 72 };
export const CAST_BUTTON = { x: 920, y: 628, width: 160, height: 64 };
export const CLEAR_BUTTON = { x: 1096, y: 628, width: 144, height: 64 };

const TIDE_BAR = { x: 24, y: 66, width: 1232, height: 16 };
const PANEL = { width: 780, titleZone: 118, line: 32, bottom: 76 };
const HEART_SIZE = 26;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const scoreLabel = cachedLabel('Score ');
  const levelLabel = cachedLabel('Level ');
  const wordsLabel = cachedLabel('Words ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.ratio = ratio;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Convert a client-pixel pointer position to playfield coordinates. */
  function fieldPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * view.ratio;
    const py = (clientY - rect.top) * view.ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function tileCentre(tile) {
    return { x: tile.x + TILE.size / 2, y: tile.y + Math.sin(tile.bob) * TILE.bobAmplitude };
  }

  /** The tile under a playfield point, if any; the topmost (rightmost) tile wins. */
  function tileAt(state, fx, fy) {
    let found = null;
    for (let index = 0; index < state.tiles.length; index += 1) {
      const tile = state.tiles[index];
      if (!tile.active) continue;
      const centre = tileCentre(tile);
      if (Math.abs(fx - centre.x) <= TILE.size / 2 + 6 && Math.abs(fy - centre.y) <= TILE.size / 2 + 6) {
        if (found === null || tile.x > found.x) found = tile;
      }
    }
    return found;
  }

  function drawRiver(state) {
    const gradient = context.createLinearGradient(0, FIELD.riverTop, 0, FIELD.riverBottom);
    gradient.addColorStop(0, PALETTE.river);
    gradient.addColorStop(1, PALETTE.riverDeep);
    context.fillStyle = gradient;
    context.fillRect(0, FIELD.riverTop, FIELD.width, FIELD.riverBottom - FIELD.riverTop);

    // Three slow waves roll across the river, so the water feels alive.
    context.strokeStyle = 'rgba(255,255,255,0.10)';
    context.lineWidth = 2;
    for (let wave = 0; wave < 3; wave += 1) {
      const baseY = FIELD.riverTop + 90 + wave * 160;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const y = baseY + Math.sin(x / 90 + state.elapsed * 1.1 + wave * 2.1) * 7;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }

    // The tiles themselves, bobbing gently as they drift.
    for (let index = 0; index < state.tiles.length; index += 1) {
      const tile = state.tiles[index];
      if (!tile.active) continue;
      const centre = tileCentre(tile);
      const half = TILE.size / 2;
      roundRect(context, centre.x - half, centre.y - half, TILE.size, TILE.size, 10);
      context.fillStyle = tile.golden ? PALETTE.golden : PALETTE.tile;
      context.fill();
      context.lineWidth = 3;
      context.strokeStyle = tile.golden ? PALETTE.goldenEdge : PALETTE.tileEdge;
      context.stroke();
      // The letter sits on the tile's centre: set the baseline here, because the HUD
      // draws with a 'top' baseline and a leaked baseline would sink every letter.
      context.textBaseline = 'middle';
      text(tile.letter, centre.x, centre.y + 1, 32, tile.golden ? PALETTE.goldenText : PALETTE.tileText, 'center', true);
      if (tile.golden) text('★', centre.x + half - 11, centre.y - half + 12, 14, PALETTE.goldenText, 'center');
    }
  }

  function drawTide(state) {
    const danger = state.tide > 0.75;
    context.fillStyle = '#0a2a38';
    roundRect(context, TIDE_BAR.x, TIDE_BAR.y, TIDE_BAR.width, TIDE_BAR.height, 8);
    context.fill();
    const fillWidth = Math.max(0, Math.min(1, state.tide)) * TIDE_BAR.width;
    if (fillWidth > 0) {
      context.fillStyle = danger && Math.floor(state.elapsed * 4) % 2 === 0 ? PALETTE.danger : PALETTE.wave;
      roundRect(context, TIDE_BAR.x, TIDE_BAR.y, fillWidth, TIDE_BAR.height, 8);
      context.fill();
    }
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    roundRect(context, TIDE_BAR.x, TIDE_BAR.y, TIDE_BAR.width, TIDE_BAR.height, 8);
    context.stroke();
    // The label lives inside the bar's right end, so it can never run off the field.
    context.textBaseline = 'middle';
    text('TIDE', TIDE_BAR.x + TIDE_BAR.width - 8, TIDE_BAR.y + 9, 13, danger ? PALETTE.text : PALETTE.muted, 'right', true);
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 16, 28, PALETTE.text, 'left', true);
    text(levelLabel(state.level), FIELD.width / 2, 16, 28, PALETTE.text, 'center', true);
    text(wordsLabel(state.words), FIELD.width / 2 + 150, 16, 24, PALETTE.muted, 'center');
    const firstHeart = FIELD.width - 24 - LIVES * (HEART_SIZE + 8) + 8;
    for (let life = 0; life < LIVES; life += 1) {
      text('♥', firstHeart + life * (HEART_SIZE + 8), 18, HEART_SIZE, life < state.lives ? PALETTE.heart : '#33475a', 'left');
    }
    if (state.combo >= 2) {
      // The multiplier the next cast word earns: +0.25 per chained word, capped at x3.
      const mult = Math.min(1 + state.combo * 0.25, 3);
      const shown = mult % 1 === 0 ? mult.toFixed(0) : mult.toFixed(2);
      text(`COMBO x${shown}`, FIELD.width - 24, 52, 20, PALETTE.accent, 'right', true);
    }
    drawTide(state);
  }

  function drawTray(state, screen) {
    context.fillStyle = PALETTE.net;
    roundRect(context, TRAY.x, TRAY.y, TRAY.width, TRAY.height, 12);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.netEdge;
    roundRect(context, TRAY.x, TRAY.y, TRAY.width, TRAY.height, 12);
    context.stroke();
    text('NET', TRAY.x + 16, TRAY.y + 26, 16, PALETTE.muted, 'left', true);
    for (let index = 0; index < state.net.length; index += 1) {
      const picked = state.net[index];
      const x = TRAY.x + 78 + index * 62;
      const y = TRAY.y + 10;
      roundRect(context, x, y, 52, 52, 8);
      context.fillStyle = picked.golden ? PALETTE.golden : PALETTE.tile;
      context.fill();
      context.textBaseline = 'middle';
      text(picked.letter, x + 26, y + 27, 30, picked.golden ? PALETTE.goldenText : PALETTE.tileText, 'center', true);
    }
    if (state.net.length === 0) {
      text('Catch letters to spell a word — click a tile or type its letter', TRAY.x + 78, TRAY.y + 28, 18, PALETTE.muted, 'left');
    }
    const playing = screen === SCREEN_PLAY;
    context.textBaseline = 'middle';
    context.fillStyle = playing && state.net.length > 0 ? PALETTE.accent : '#2a4a5e';
    roundRect(context, CAST_BUTTON.x, CAST_BUTTON.y, CAST_BUTTON.width, CAST_BUTTON.height, 10);
    context.fill();
    text('CAST ⏎', CAST_BUTTON.x + CAST_BUTTON.width / 2, CAST_BUTTON.y + 33, 24, playing && state.net.length > 0 ? '#17303e' : PALETTE.muted, 'center', true);
    context.fillStyle = '#1d4256';
    roundRect(context, CLEAR_BUTTON.x, CLEAR_BUTTON.y, CLEAR_BUTTON.width, CLEAR_BUTTON.height, 10);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.netEdge;
    roundRect(context, CLEAR_BUTTON.x, CLEAR_BUTTON.y, CLEAR_BUTTON.width, CLEAR_BUTTON.height, 10);
    context.stroke();
    text('CLEAR', CLEAR_BUTTON.x + CLEAR_BUTTON.width / 2, CLEAR_BUTTON.y + 33, 24, PALETTE.text, 'center', true);
  }

  function drawMessage(state) {
    if (state.messageTimer <= 0) return;
    const alpha = Math.min(1, state.messageTimer / 0.5);
    context.save();
    context.globalAlpha = alpha;
    text(state.message, FIELD.width / 2, 300, 34, state.messageGood ? PALETTE.accent : PALETTE.danger, 'center', true);
    context.restore();
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.titleZone + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(6, 20, 28, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, PANEL.width, height, 16);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    roundRect(context, x, y, PANEL.width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 68, 52, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.titleZone + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 24, PALETTE.accent, 'center', true);
  }

  const TITLE_LINES = [
    'Letters drift down the river — catch them in order to spell words.',
    'Every word you cast pushes the rising tide back.',
    'If the tide fills, a wave sweeps the river and costs you a shell.',
    'Golden letters pay double. Chain words to raise your combo.',
    'Click a tile — or type its letter — to catch it. Enter casts, C clears, P pauses.',
    '',
  ];
  const PAUSED_LINES = ['The river waits for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the river and the HUD, then a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawRiver(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('LETTER TIDE', TITLE_LINES, 'Press Space or click to play');
      return;
    }
    drawHud(state);
    drawTray(state, screen);
    drawMessage(state);
    if (state.waveFlash > 0) {
      context.save();
      context.globalAlpha = Math.min(0.35, state.waveFlash / 3);
      context.fillStyle = PALETTE.wave;
      context.fillRect(0, FIELD.riverTop, FIELD.width, FIELD.riverBottom - FIELD.riverTop);
      context.restore();
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = `Words cast ${state.words}   Longest word ${state.longest === '' ? '—' : state.longest}`;
      drawPanel('The tide wins', OVER_LINES, 'Press Space or click to play again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, fieldPoint, tileAt };
}
