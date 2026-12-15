#!/bin/sh
# Rebuilds ../index.html and the piece textures in ../tex from the original game, the change steps and the piece builders.
# Needs python3 with Pillow, numpy and scipy.
set -e
cd "$(dirname "$0")"
T=$(mktemp -d)
python3 steps/1_ui.py original/index.html "$T/1.html"        # full-screen board, menu drawer
python3 steps/2_modes.py "$T/1.html" "$T/2.html"             # Standard / Arcane / Epic rules, high graphics default
python3 steps/3_extras.py "$T/2.html" "$T/3.html"            # close-up camera fix, title card, reminders
python3 steps/4_look.py "$T/3.html" "$T/4.html"              # cleaner ivory and gold, less violet light on pieces
python3 steps/5_texpack.py "$T/4.html" "$T/5.html" ../tex    # marble texture pack cut from art/material-atlas
python3 steps/6_glow.py "$T/5.html" "$T/6.html"              # glow slider, horse-cloth brightness fix
python3 steps/7_polish.py "$T/6.html" "$T/7.html"
python3 steps/8_motion.py "$T/7.html" "$T/8.html"
PIECES_DIR=pieces python3 tools/splice.py "$T/8.html" ../index.html
python3 tools/single.py ../index.html ../tex "../Arcane-Chess-3D.html"   # put the nine piece builders in
rm -rf "$T"
echo "built ../index.html and ../Arcane-Chess-3D.html (one file, works offline)"
