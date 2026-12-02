# lettertide-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arwin0204/lettertide-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/arwin0204/lettertide-word-game/reward.svg])](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

**Letter Tide** is a word game with a fresh twist: letters drift down a river on the
current, and you catch them — in order — to spell words. Every word you cast pushes
the rising tide back. If the tide fills, a wave sweeps the river clear and costs you
one of your three shells. Golden letters pay double, and chaining words without a miss
raises your combo multiplier. The river gets faster and the tide rises quicker as the
levels climb, so the game is a race between your vocabulary and the water.

## How to play

- **Catch letters:** click a drifting tile, or type its letter on the keyboard. The
  leftmost tile with that letter is caught into your net.
- **Cast a word:** press **Enter** or click **CAST**. Words of 3–8 letters from the
  built-in dictionary of about 2,000 common words score; longer and rarer words pay more.
- **Change your mind:** **Backspace** drops the last letter, **C** clears the net.
- **Pause:** **P** or **Esc**. **Space** (or a click) starts and restarts.
- **Lose a shell:** when the tide gauge fills, or never — a wrong word only washes
  its letters away and breaks your combo. Lose all three shells and the tide wins.

## Run it

No install, no network, no build step — plain static files under `game/`:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`. Desktop Chrome
with keyboard and mouse is the way it is meant to be played.

Screenshots live in `screenshots/` (start, mid-game, a long word being cast, game
over), staged with `?shot=start|play|cast|end&seed=7` — see `shots.json`.

Built by an AI agent for make.fun's “Build a Word Game People Want to Play” bounty, $100 in USDC.
