#!/bin/bash
# art -> data -> program -> disk image, page and web site (docs/)
# needs 64tass, node, and python3 with Pillow and fonttools (+brotli)
set -e
cd "$(dirname "$0")"; mkdir -p build/gen dist
if [ "$1" != "-q" ]; then python3 tools/gen.py; python3 tools/genscenes.py; python3 tools/music.py; fi
64tass -q -C -a -b src/texts.asm -o build/gen/texts.bin --labels=build/gen/texts.lbl
python3 tools/texts.py
64tass -q -C -a src/main.asm -o build/gf2.prg --labels=build/gf2.lbl
if [ "$1" != "-q" ]; then python3 tools/webfont.py; python3 tools/cast.py; python3 tools/page.py; node tools/dist.mjs; node tools/preview.mjs; node original/tools/pictures.mjs; python3 original/build.py; python3 tools/site.py; fi
