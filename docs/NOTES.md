# Arcane Chess 3D: project notes

Written 5 December 2026, at the first push to this repo. Plain-language record of what the game is,
what was changed, what was tested, what is known to be wrong, and what could come next.

## How the game is put together

- **One file.** `index.html` holds the chess engine, the computer opponent, the 3D scene, the pieces, the
  animations and the screens. Textures are separate files in `tex/`.
- **Pieces are built in code.** Each piece type has a builder function (in `src/pieces/`) that assembles it from
  shapes and attaches each part to a named joint (body, torso, head, arms, weapon grip and so on). The animation
  code turns those joints.
- **Painting.** Every bit of surface carries a label: body stone, trim, cloth or rock. Each label has one small
  repeating texture. Swap a texture file and every surface with that label changes on every piece.
  The glowing parts (eyes, lava, gems, void) are separate and use the arcane materials.
- **Two graphics levels.** High uses the detailed pieces and glow effects. Low uses simple pieces. High is the
  default everywhere; if the game runs under 24 frames a second it lowers screen sharpness one step and keeps the
  piece detail.

## What was changed, in order (`src/steps/`)

1. **Screen layout (`1_ui.py`).** The board fills the whole screen. Only the turn line, the three spells, the Arcane
   Queen race dots and one menu button sit on top of it. Everything else is in a menu with four tabs (Game, Battle,
   Options, Rules). On a 915-pixel-tall phone screen the page went from 1,922 pixels tall with 21 buttons showing
   to 915 pixels with 5. Tall screens look down at the board more steeply so it stands taller.
2. **Rules and graphics (`2_modes.py`).** Standard / Arcane / Epic rule sets. High graphics by default with the
   slow-down safety net. Pinch zoom reaches the whole board on tall screens.
3. **Camera, title card, reminders (`3_extras.py`).** Capture close-ups used to aim at the empty midpoint between
   attacker and target, and on a tall screen the shot was too narrow to hold both; they now aim at the square where
   the fight happens and pull back to fit. A title card explains what is new for the chosen level. Short reminders
   during play can be switched on or off.
4. **Look (`4_look.py`).** Smoother stone, plain cloth, brighter satin gold, less violet in the light that falls on
   the pieces.
5. **Texture pack (`5_texpack.py`).** Cuts the 8-swatch material atlas into the piece textures: white marble with
   gold veins, gold, plain white marble, cream stone; black marble with purple veins, violet metal, plain black
   marble, charcoal stone. Makes the stone more polished.
6. **Glow slider and knight fix (`6_glow.py`).** A Glow slider in Options (0 to 150 percent). Fixed the knights'
   horse cloth, which was glowing a flat bright colour because of a lighting bug on inward-facing surfaces.

## The nine pieces (`src/pieces/`)

Rebuilt one at a time by sub-agents (Fable 5.2, medium effort), each working from the turnaround sheet for its
piece on the workbench in `src/tools/`. Their side-by-side sheets are in `docs/piece-sheets/`.

| Piece | Triangles before | Triangles now | Minutes | Tokens |
|---|---|---|---|---|
| Pawn | 13,948 | 30,540 | 13 | 172,000 |
| Knight | 20,248 | 53,148 | 15 | 198,000 |
| Bishop / Arcane Bishop | 12,528 / 17,520 | 34,464 / 44,784 | 22 | 220,000 |
| Rook / Arcane Rook | 4,764 / 4,764 | 29,458 / 33,880 | 29 | 251,000 |
| Queen | 15,018 | 47,008 | 19 | 222,000 |
| King | 14,660 | 47,736 | 24 | 238,000 |
| Arcane Queen | 14,714 | 53,804 | 10 | 172,000 |

Total about 1.47 million tokens and 131 minutes. The board at the start position is about 1,200,000 triangles
(it was 459,000). No Opus 5.5 run was made on the same pieces, so this shows what Fable medium costs and produces,
not that it beats Opus.

## What was tested

- Rules: 150 random games per level through the engine. Standard had 0 arcane pieces and 0 spells; Arcane had
  arcane pieces and 0 spells; Epic had 898 spell casts. Every move was undone and redone to check consistency.
- The game loads in high graphics at phone size (412 x 915) with no errors after every stage.
- Three captures were played with close-ups on (pawn takes pawn, queen takes pawn from three squares away).
- The glow slider was set to 30 percent, saved, and confirmed.
- `sh src/build.sh` reproduces the live `index.html` exactly.

All testing was on a simulated phone with a software renderer, which is far slower than a real phone.
**Speed, load time and feel on a real phone have not been measured.**

## Known issues

- Not checked in the game with the rebuilt pieces: the Arcane Queen summon, each spell, checkmate.
- Several pieces now hold their weapon up in front as in the art. The old attack moves still run, but a spear or
  sword may swing from an odd spot.
- Most pieces hold their weapon in the opposite hand from the concept art.
- The Arcane Bishop and Arcane Queen each have a small extra floating gem.
- On the white side the gold veins in the marble are very faint at board distance; the glow washes white out.
  The Glow slider helps.
- The violet trim on the black side is brighter than the plum swatch in the atlas.
- The two chiselled-stone swatches are loaded but barely used: the rooks are painted as body stone.
- `src/pieces/royal.js` still contains the dormant code for the measured queen experiment. It only switches on if
  that experiment's data is added to the page.

## The measured queen experiment (`experiments/queen-measured/`)

Idea: trace the queen's outline off new orthographic sheets, build a shape whose outline matches from the front and
side, then bake the paintings onto it.

- Outline overlap with the sheets reached about 98 percent on all four views (the previous queen was about 86).
  The sheets only agree with each other 98.0 to 98.5 percent, so 99 was the ceiling.
- Baked with the paintings she read as the art from the four straight-on views, but smeared at three-quarter
  angles, and the head, hair and collar were lumpy.
- With the painting removed, the bare model is a smooth cone with puffed sleeves: all the detail was the picture.
- Side by side (`docs/img/queen-compared.jpg`) the previous, sculpted queen looked cleaner.

Decision: keep the sculpted pieces and improve them with textures and normal modelling passes.

## Material atlas format

One image, a grid of 8 square swatches, 4 across and 2 down, no gaps:

| | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Top row (white side) | body stone | trim metal | cloth stone | rock |
| Bottom row (black side) | body stone | trim metal | cloth stone | rock |

Swatches do not need to tile perfectly; the game mirrors them at the edges. Bump detail is worked out from the
colours, so no height maps are needed.

## Camera facts that set priorities

In normal play the only close view of a piece is from behind. In combat the view is side-on or frontal.
So backs matter most (cloaks, hair, the back of gowns and crowns), then fronts for the duels.

## Ideas for next passes

- Backs first on each piece.
- Remove the extra floating gems; put weapons in the hands the art shows.
- Movement with weight: a sway of gown and cloak, a lean into each step, a settle on stopping.
- Attacks with a wind-up and follow-through; the target flinches before it falls.
- Idle life: slow breathing, a head turn toward the selected piece, a king that shifts when in check.
- Stronger gold veins on white, and less glow on white by default.
- A high-detail sculpt baked onto a lighter model is possible, but the phone already draws the detail directly,
  so it would mostly save triangles. Worth doing if the game runs slow on a real phone.
