# Arcane Chess 3D

A 3D chess game that runs in a web browser, with three rule sets, magic pieces, spells and animated captures.
Everything in it is built in code: there are no 3D model files.

## Play it

Open `index.html` in a browser. It needs the `tex/` folder beside it and an internet connection the first
time (it loads the three.js 3D library from a public CDN).

### The Eighth Bell

`eighth-bell/index.html` is a separate, single-file edition with a campaign, a fourth rule set (Legacy), lessons,
hints and move review. Open it on its own; it needs no other files and no internet connection. It is not made by
`src/build.sh`.

## The three rule sets

| Level | What it adds |
|---|---|
| **Standard** | Plain chess. |
| **Arcane** | Arcane Rook (rook moves + one step diagonally), Arcane Bishop (bishop moves + one step straight), and the race to summon the Arcane Queen (first side to capture 2 pieces; she moves like a queen and jumps like a knight). |
| **Epic** | Everything in Arcane, plus three one-use spells each: Fireball (destroy an enemy pawn), Frost (freeze a piece for a turn), Blink (teleport one of your pieces up to 2 squares). |

## What is in this repo

| Folder | Contents |
|---|---|
| `index.html`, `tex/` | The game as it is live now, and the textures it loads. |
| `art/` | All the source art: turnaround sheets for the nine pieces, detail sheets and effect sprites, board and scene textures, arcane materials, the original piece materials, the new 8-swatch material atlas, and the queen reference sheets. |
| `src/original/` | The game exactly as it was first uploaded, before any of this work. |
| `src/steps/` | The changes, one script per stage, in order. Each takes the game file and returns it changed. |
| `src/pieces/` | The builders for the nine pieces (pawn, knight, bishop + arcane bishop, rook + arcane rook, queen, king, arcane queen). |
| `src/tools/` | The piece workbench used by the sub-agents (renders one piece from every side next to its concept art) and helper scripts. |
| `src/build.sh` | Rebuilds `index.html` and the piece textures from all of the above. |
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

The workbench scripts in `src/tools/` (`bench.py`, `ingame.py`) still contain folder paths from the session they
were written in. They need those paths changed before they will run somewhere else.

See `docs/NOTES.md` for the full history, test results, known issues and the list of ideas for what to do next.
