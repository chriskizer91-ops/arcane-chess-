# Arcane Chess 3D

A 3D chess game that runs in a web browser, with three rule sets, magic pieces, spells and animated captures.
Everything in it is built in code: there are no 3D model files.

## Play it

**Easiest: open `Arcane-Chess-3D.html`.** It is the whole game in one file (about 5.6 MB) and needs nothing else,
not even an internet connection, so it can be opened straight from a phone's files in Chrome.

`index.html` is the same game in pieces: it needs the `tex/` folder beside it and loads the three.js 3D library
from a public CDN, which is how the hosted version runs.

## The three rule sets

| Level | What it adds |
|---|---|
| **Standard** | Plain chess. |
| **Arcane** | Arcane Rook (rook moves + one step diagonally), Arcane Bishop (bishop moves + one step straight), and the race to summon the Arcane Queen (first side to capture 2 pieces; she moves like a queen and jumps like a knight). |
| **Epic** | Everything in Arcane, plus three one-use spells each: Fireball (destroy an enemy pawn), Frost (freeze a piece for a turn), Blink (teleport one of your pieces up to 2 squares). |

## What is in this repo

| Folder | Contents |
|---|---|
| `Arcane-Chess-3D.html` | The game as one file. Download this to play. |
| `index.html`, `tex/` | The same game as a page plus its textures. |
| `art/` | All the source art: turnaround sheets for the nine pieces, detail sheets and effect sprites, board and scene textures, arcane materials, the original piece materials, the new 8-swatch material atlas, and the queen reference sheets. |
| `src/original/` | The game exactly as it was first uploaded, before any of this work. |
| `src/steps/` | The changes, one script per stage, in order. Each takes the game file and returns it changed. |
| `src/pieces/` | The builders for the nine pieces (pawn, knight, bishop + arcane bishop, rook + arcane rook, queen, king, arcane queen). |
| `src/tools/` | The piece workbench used by the sub-agents, the one-file packer, and the test stage (`stage.py`) with its tests in `tests/`, which play moves and take pictures frame by frame. |
| `src/build.sh` | Rebuilds `index.html`, `Arcane-Chess-3D.html` and the piece textures from all of the above. |
| `experiments/queen-measured/` | The "measure the outline, bake the painting on" queen test. Not used in the game; kept for reference. |
| `docs/` | Notes on what was done and why, pictures, and the sub-agents' piece sheets. |

## Rebuilding the game

```
sh src/build.sh
```

Needs Python 3 with Pillow, numpy and scipy. The result is byte-for-byte the `index.html` in this repo.

To change one piece, edit its file in `src/pieces/` and rebuild.
To change the piece textures, replace `art/material-atlas/Arcane-Chess-Material-Atlas.webp` (a 4 x 2 grid of square
swatches, see `docs/NOTES.md`) and rebuild.

To test a change, run one of the scripts in `src/tools/tests/` (for example `python3 src/tools/tests/attacks.py after`).
They build the game, play the moves with the clock under the test's control, and save picture sheets in `_shots/`.
They need Playwright and Google Chrome.

The older workbench scripts (`bench.py`, `ingame.py`) still contain folder paths from the session they were written
in and need those changed before they will run somewhere else.

See `docs/NOTES.md` for the full history, test results, known issues and the list of ideas for what to do next.
