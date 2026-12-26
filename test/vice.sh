#!/bin/bash
# usage: vice.sh prg out.png cycles [pal|ntsc] [extra args]  - run a PRG in VICE (Open ROMs), save the last frame
R=${OPENROMS:?set OPENROMS to the bin folder of github.com/MEGA65/open-roms}
prg=$1; out=$2; cyc=$3; std=${4:-pal}; shift 4
timeout 100 xvfb-run -a x64sc -default -kernal $R/kernal_generic.rom -basic $R/basic_generic.rom -chargen $R/chargen_openroms.rom \
  -$std -sounddev dummy -warp -VICIIfilter 0 -autostartprgmode 1 -autostart-warp -limitcycles $cyc -exitscreenshot "$out" "$@" -autostart "$prg" > /dev/null 2>&1
exit 0
