# Arcane Chess — piece workbench

You are upgrading ONE chess piece model for a three.js (r128) browser game so that it matches the
owner's concept art as closely as possible. Pieces are built **in code** from geometry (no model files).

## Files (all under /home/claude/work/bench)
- `pieces/<builder>.js` — the builder function you edit. It is spliced into the game in place of the old one.
  You may add extra helper functions in the same file (prefix their names with the builder name, e.g. `pawn_scaleRow`).
  The file's code runs *inside* `createModelKit`, so every helper in `kit_source.js` is in scope.
- `kit_source.js` — READ-ONLY reference: the kit helpers, palettes and material. Do not edit; do not copy it into your file.
- `refs/<piece>/` — the concept art for your piece (turnaround: front, 3/4, side, back). `refs/detail-headwear.png`,
  `refs/detail-weapons.png`, `refs/lineup-black.png` are shared detail sheets. LOOK at them (Read tool) before you start.
- `python3 bench.py <piece>` — builds and renders your piece. Prints errors, triangle count, checks; writes
  `out/<piece>/sheet.jpg` (concept art on top, your renders below) and single views `out/<piece>/white-front.png` etc.
  LOOK at the sheet and at individual views after every change. A run takes about a minute. Run it in the foreground.
- `out/<piece>-base/sheet.jpg` — how the piece looked before you started.
Do not touch anything outside `pieces/<your builder>.js`. Do not launch browsers yourself; only use bench.py.

## How a piece is built (read pieces/pawn.js as the worked example)
```js
function pawn(side){                      // side: 1 = white (ivory+gold), -1 = black (obsidian+violet)
  const pal=PAL[side],add=mkAdd(pal),root=new T.Group(),body=jt(root,'body',0,0,0);
  const torso=jt(body,'torso',0,.3,0);    // jt(parent,name,x,y,z) -> a named joint (pivot) the animation rotates
  add(torso,geometry,'main',[x,y,z],[rx,ry,rz],[sx,sy,sz]);   // add a part to a joint, painted with a palette entry
  ...
  return finish(root,side,{arch:'soldier',h:.84});            // merges all parts of each joint into one mesh
}
```
- Units: one board square = 1.0 wide. y is up, the piece stands on y=0 and FACES +z. Keep it inside its square (about ±0.42 in x and z;
  weapons may poke out a little).
- Paint names: `'main'` (ivory / obsidian body), `'trim'` (gold / violet metal), `'cloth'` (patterned fabric), `'dark'` (recesses),
  `'hair'`, `'green'`, `'stone'` (rough rock). A paint can also be a function `(worldPos,localPos)=>[r,g,b,metal,rough,texIndex]`.
  Never hard-code colours for one side: both sides come from the palette.
- Geometry helpers (see kit_source.js for exact signatures): `lth(profile,segs)` lathe from [[radius,y],...]; `ell(rx,ry,rz,w,h)` ellipsoid;
  `hemi`, `tor`, `ringY(R,r,y)`, `cyl(r1,r2,h,segs)`, `ttube(points,r0,r1,segs,radial)` tapered tube along a curve; `chunk(w,h,d)` bevelled block;
  `plate(outline,depth)`, `rim(outline,t,d)`, `star4`, `fleur`, `tower`, `bentPanel(outline,zf)` curved cloth panel + `panelEdge` for its border;
  `prof(profile)` -> radius-at-height function, `onSurf(parent,add,geo,paint,rf,theta,y)` places a part on a lathe surface, `surfLine`.
  You can also build any `T.BufferGeometry` yourself (T is THREE r128): displaced/sculpted lathes, custom shapes, `T.ExtrudeGeometry`, etc.
  Geometry must have normals (call `computeVertexNormals()` on custom geometry).
- Glowing bits that must NOT be merged (eyes, gems, lava, orbs): `eyes(head,side,y,z,dx,r)` and `glowPart(parent,geo,GLOW.lava|green|void|gold,pos,rot,scl)`.
  The glowing eyes are part of the design: every figure has a smooth blank face with two small glowing eyes. They must be clearly VISIBLE from the front
  (in the old models they are often buried inside the head — fix that).
- Smooth, rounded, chunky "carved ivory toy" forms. Use enough segments that silhouettes are round and nothing looks faceted
  (except rock, which is meant to be faceted). Parts should overlap/sink into each other slightly so there are no gaps or floating bits.

## Hard rules
1. Keep every joint name the old builder had, with the same parent/child nesting, and keep pivots where they are (bench.py warns if a joint
   moves more than 0.06). The animation code rotates: body, torso, head, armL, armR, legL, legR, handL, handR, grip, tip, crown, cape and for
   the knight hbody, hfl, hfr, hbl, hbr, hneck, hhead, htail. Parts must be attached to the joint that should carry them
   (a helmet goes on `head`, a shield on the arm, a weapon on `grip`). You may add new child joints.
2. Keep `finish(root,side,{arch,h})` with the same `arch`, and `h` within 0.05 of the original. Overall proportions may change to match the art,
   but the top of the head stays near the same height.
3. Triangle budget is stated in your task. Stay within it (bench.py prints `tris`). Spend triangles where the eye lands: head/helmet, hands, chest detail,
   the weapon; less on hidden undersides.
4. No new textures, no images, no external files, no changes to the material. Detail comes from real geometry.
5. bench.py must report `"errors": []` and `"notes": []` (or you explain each remaining note), for both white and black.
6. Code style: plain ES2019, no modules, no top-level statements other than function declarations. Keep build time (`buildMs`) under ~400 ms.

## Working method
1. Read the concept art, `pieces/<builder>.js`, skim `kit_source.js`, look at `out/<piece>-base/sheet.jpg`.
2. List the differences between the old model and the art (proportions first, then big shapes, then detail).
3. Rebuild in passes: proportions/silhouette -> main forms -> detail. Bench after each pass and LOOK at the result next to the art.
4. Finish with a critical comparison against the art from all four sides and fix what stands out. Check the black side too.

## Final report (your last message)
Short: what you changed, final `tris` (white), `buildMs`, any remaining notes/warnings, and the 2-3 biggest remaining differences from the art.
