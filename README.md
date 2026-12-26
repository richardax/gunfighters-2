# Gunfighters II: The Return

**[Play it in your browser](https://richardax.github.io/gunfighters-2/)**, on a phone or a computer. Nothing to install, no Commodore needed.

![The title screen](docs/preview.png)

A Commodore 64 game in 6502 assembly, and a small Commodore 64 to run it in a web page.

It is a sequel to *Gunfighters*, which Rickard Axelsson wrote in 1990. Agent Hooper is back in Twin Peak City. Rick Ralton has robbed the Christmas train and 36 presents are missing.

## Play

| Where | How |
| --- | --- |
| Browser | The link above, or open `web/index.html`. Arrow keys and space, W A S D and Q for player two, or touch, or gamepads. |
| VICE or a real C64 | `LOAD"GUNFIGHTERS II",8,1` from `dist/gunfighters2.d64`, then `RUN`. Joystick in port 2, the sheriff in port 1. |
| After a reset | `SYS 16972`, the same address as in 1990. |
| Immortal | `POKE 1990,36:SYS 16972`. In the browser there is a button for it. |

Hold fire to lock your aim while you walk. Coffee makes you shoot faster and stops one bullet. Don't shoot the lady with the log.

## Put it on the web

`docs/` is the finished web site. On GitHub: Settings, Pages, Source "Deploy from a branch", branch `main`, folder `/docs`, Save. The repository has to be public unless you have a paid plan. Any other web host works too: upload the contents of `docs/`.

On a phone, "Add to Home Screen" turns the site into an app that also plays offline.

## Build

```
./build.sh        # everything
./build.sh -q     # only the program, when no art or music has changed
```

Needs `64tass`, `node`, and `python3` with `pillow`, `fonttools` and `brotli`. The output is `dist/gunfighters2.prg`, `dist/gunfighters2.d64`, `web/index.html` and `docs/`.

## What is where

| Path | Contents |
| --- | --- |
| `src/main.asm` | Memory map, start-up, unpacker, the flow of the game |
| `src/irq.asm` | Raster interrupts for the street and the status panel split |
| `src/scroll.asm` | Double-buffered vertical scrolling |
| `src/mux.asm` | Sprite sorting and multiplexing, 24 virtual sprites on 8 real ones |
| `src/bullets.asm` | Bullets drawn as characters, and aiming |
| `src/player.asm`, `src/actors.asm` | Hooper and Tuffman, and everybody else |
| `src/scenes.asm`, `src/texts.asm` | Title, telegrams, duels, ending |
| `src/music.asm` | Three-voice player and sound effects |
| `art/` | Sprites and font as text, the score in a small notation |
| `tools/` | Paints the streets and scenes, compiles art and music, packs, makes the disk |
| `web/c64.js` | The Commodore 64: 6510, VIC-II, SID, both CIAs |
| `docs/` | The web site, made by `tools/site.py`. Don't edit it by hand |
| `test/` | A bot that plays the game, and the checks below |

## Memory

```
0801-424B  packed streets, scenes, duellists and texts
424C-7EC7  code, music, tables
8880-AFFF  the unpacked street (252 rows of 40), or the texts between streets
B000-BFFF  snow, colour-change lists, character attributes
C000-CFFF  two scrolling screens and the street's character set
D000-DFFF  sprites, under the I/O chips
E000-FFFF  status panel, font, duellists
```

## Five things worth a look

**Scrolling without a second colour RAM.** There are two screens but only one colour RAM, and copying it takes too long. While a new map row is prepared, the program lists the cells whose colour differs from the row below. When the screens flip, only those are written, top row first, so the beam never catches up.

**The panel split.** The street scrolls but the panel must stay put, so one store has to land between cycle 56 of line 215 and cycle 15 of line 216, whatever the sprites do. At the start the program measures how long a raster line is (63, 64 or 65 cycles) and sets a CIA timer to count it over and over. The interrupt reads the timer, sees how late it is, and slides into place one cycle at a time. When row 20 starts on line 215 the VIC stops the processor from cycle 12 to 54, so then the store simply waits at the gate. See `irq_hud1`, `atcycle` and `ruler` in `src/irq.asm`.

**The sunset.** The same ruler puts every colour change of the title and the duels in the right border, on the same cycle in every frame, `DRAW!` sign or not. No interrupts there: the main program follows the beam.

**Bullets are characters.** Each one copies the character underneath, draws itself into the copy and puts the copy on screen. All eight sprites stay free for people.

## Tests

| Command | Checks |
| --- | --- |
| `node test/play.mjs ntsc` | A bot plays from title to ending |
| `node test/soak.mjs 6 pal` | Whole games in a row: no hangs, no crashes |
| `node test/tear.mjs pal 0` | Every scrolled frame is rebuilt from the map and compared with the picture, first to last line |
| `node test/phase.mjs pal` | The scripted game, started at ten different moments, must stay the same game step by step. Same `build/auto.prg` as below |
| `node test/versus.mjs pal 45000000` | The same scripted game here and in VICE, compared pixel by pixel. Needs VICE and `OPENROMS` (see `test/vice.sh`). Assemble first with `64tass -C -a -D AUTOTEST=1 src/main.asm -o build/auto.prg --labels=build/auto.lbl` |
| `node test/restart.mjs` | Reset, then `SYS 16972`, with and without the POKE |
| `node test/balance.mjs` | Loudness of each voice in every song |

State at Christmas 2026:

- 20 of 20 bot games reached the ending: PAL and NTSC, one and two players.
- No torn frames in any street.
- Compared with VICE at 21 points up to 105 million cycles, PAL and NTSC: not one of 90,240 pixels differs. Title, telegram, streets and duels are covered, the ending is not.
- VICE also runs it as an old NTSC machine and as a PAL-N one, judged by eye.
- It has not been tried on real hardware.
- The page's Commodore 64 does what this game needs. It has no disk drive, no sprite collision registers and no Commodore ROMs.

## The original

64'er printed *Gunfighters* in Sonderheft 74 (1992), with its name on the cover and an article on [page 14](https://archive.org/details/64er_sonderheft_74/page/n13/mode/1up), in German. In short: Agent Hooper is sent from Washington to free a small western town from Rick Ralton's gang. A friend can join in as the sheriff. And the editors would love a POKE for eternal life, but nobody ever sent them one.

## Credits

Code, graphics, music arrangements and puns by Claude. Twin Peak City, Agent Hooper, Sheriff Tuffman, Diane, Mr. Boover, Holly Humpler and Rick Ralton come from the 1990 original.

Tunes: *God Rest Ye Merry, Gentlemen* (traditional), *Jingle Bells* (Pierpont, 1857), *We Three Kings* (Hopkins, 1857), *Shchedryk* (Leontovych, 1916) and *Stille Nacht* (Gruber, 1818).

The page's typeface is Zilla Slab by the Mozilla Foundation, under the SIL Open Font License (`web/fonts/OFL.txt`).
