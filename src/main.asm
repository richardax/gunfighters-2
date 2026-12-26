; ============================================================================
;  GUNFIGHTERS II - THE RETURN
;  Commodore 64, 6502 assembly (64tass).            Christmas 2026
;
;  The sequel to GUNFIGHTERS by Rickard Axelsson (1990, printed in 64'er Sonderheft 74).
;  Like the original it (re)starts with SYS 16972.
; ============================================================================
        .cpu "6502"
        .enc "gf"
        .cdef " _", 0                   ; ASCII 32..95 -> screen codes 0..63

SCRA    = $c000                         ; the two scrolling screens
SCRB    = $c400
CHR     = $c800                         ; street characters (last 16 are bullets)
HUD     = $e000                         ; status panel / text screen
TXT     = $e800                         ; font
BULCH   = 240
ROWS    = 21                            ; visible street rows
NACT    = 12                            ; outlaws, presents, explosions...
NBUL    = 16                            ; 0-2 player 1, 3-5 player 2, 6-15 theirs
NVS     = 24                            ; virtual sprites
MAPBUF  = $8880                         ; the unpacked street, 252 rows of 40
WORK    = MAPBUF                        ; scratch space between streets
SPARE   = $b000                         ; 1280 bytes
TRNS    = $b500                         ; 32 lists of colour changes of 64
charatt = $bd00                         ; attributes for each street character
chlo    = $be00                         ; address of each character's bitmap
chhi    = $bf00

        .weak
AUTOTEST = 0                            ; 64tass -D AUTOTEST=1: plays by rote, for comparing emulators
        .endweak

        .include "zp.asm"
        .include "../build/gen/sprites.inc"
        .include "../build/gen/levels.inc"
        .include "../build/gen/texts.inc"

        * = $0801
        .word (+), 1990
        .enc "none"
        .null $9e, "16972"
        .enc "gf"
+       .word 0

; ---- packed artwork lives below the entry point ----------------------------
l1pak   .binary "../build/gen/l1.pak"
l2pak   .binary "../build/gen/l2.pak"
l3pak   .binary "../build/gen/l3.pak"
ttlpak  .binary "../build/gen/title.pak"
dulpak  .binary "../build/gen/duel.pak"
hoopak  .binary "../build/gen/hooper.pak"
jakpak  .binary "../build/gen/jack.pak"
matpak  .binary "../build/gen/matador.pak"
ralpak  .binary "../build/gen/ralton.pak"
txtpak  .binary "../build/gen/texts.pak"
        .cerror * > $424c, "artwork runs into the entry point by ", *-$424c

        * = $424c                       ; SYS 16972, same as in 1990
start   jmp init
playit  jmp mus_play                    ; (tools use these)

        .include "irq.asm"
        .include "scroll.asm"
        .include "mux.asm"
        .include "bullets.asm"
        .include "player.asm"
        .include "actors.asm"
        .include "hud.asm"
        .include "music.asm"
        .include "scenes.asm"

; ============================================================================
init    sei
        cld
        ldx #0                          ; somebody typed POKE 1990,36 ?
        lda 1990
        cmp #36
        bne +
        inx
+       .if AUTOTEST
        ldx #1
        .endif
        stx cheat
        ldx #$ff
        txs
        lda #$35                        ; all RAM, but keep the chips
        sta $01
        lda #$7f
        sta $dc0d
        sta $dd0d
        lda $dc0d
        lda $dd0d
        lda #0
        sta $d01a
        sta $d015
        sta $d020
        sta $dc03
        sta $dc02
        lda #$0b
        sta $d011
        lda $dd02                       ; VIC looks at $c000-$ffff
        ora #3
        sta $dd02
        lda $dd00
        and #$fc
        sta $dd00
        lda #<nmi
        sta $fffa
        lda #>nmi
        sta $fffb
        jsr clrvars
        jsr palntsc
        jsr ruler
        lda inited
        bne +
        inc inited
        jsr unpackgfx
+       jsr mktables
        jsr mus_tune
        lda #$34                        ; anything but zero
        sta seed
        lda #$92
        sta seed+1
        jmp game

nmi     rti
inited  .byte 0

clrvars ldx #0
        txa
-       sta $02,x
        inx
        cpx #$fe
        bne -
        ldx #0
-       sta $0200,x
        sta $0300,x
        sta $0400,x
        sta $0500,x
        sta $0600,x
        sta $0700,x
        inx
        bne -
        rts

palntsc                                 ; 312 lines or 263?
-       lda $d011
        bpl -
        ldx #0
-       cpx $d012
        bcs +
        ldx $d012
+       lda $d011
        bmi -
        lda #0
        cpx #30
        bcs +                           ; PAL
        lda #1
+       sta ntsc
        rts

unpackgfx
        lda #0                          ; whatever the RAM chips woke up with, away with it
        tax
-       sta TXT,x
        sta TXT+$100,x
        sta TXT+$200,x
        sta TXT+$300,x
        sta TXT+$400,x
        sta TXT+$500,x
        sta TXT+$600,x
        sta TXT+$700,x
        inx
        bne -
        ldx #<fontpak
        ldy #>fontpak
        lda #>TXT
        jsr unpackto
        ldx #<sprpak                    ; sprites go to scratch space first
        ldy #>sprpak
        lda #>SPARE2
        jsr unpackto
        lda #0
        sta p0
        lda #>SPARE2
        sta p0+1
        lda #$34                        ; then to their slots, some under the I/O chips
        sta $01
        ldx #0
_spr    ldy #64                         ; image number -> slot
        cpx #64
        bcc +
        ldy #144-64
        cpx #80
        bcc +
        ldy #192-80
+       sty t0
        txa
        clc
        adc t0
        jsr spraddr
        ldy #63
-       lda (p0),y
        sta (p1),y
        dey
        bpl -
        lda p0
        clc
        adc #64
        sta p0
        bcc +
        inc p0+1
+       inx
        cpx #NSPRITES
        bne _spr
        ldy #63                         ; an empty one for the status panel
        lda #0
-       sta BLANK,y
        dey
        bpl -
        lda #$35
        sta $01
        rts
SPARE2  = $9800
BLANK   = $e300                         ; in a corner of the panel's screen

; ---- unpack from Y:X to page A. Afterwards p0 is at the next stream ----------
unpackto
        sta p1+1
        lda #0
        sta p1
        stx p0
        sty p0+1
unpack  ldy #0
        lda (p0),y
        inc p0
        bne +
        inc p0+1
+       tax
        beq _done
        bmi _match
        sta cnt                         ; that many plain bytes
-       lda (p0),y
        sta (p1),y
        iny
        cpy cnt
        bne -
        tya
        clc
        adc p0
        sta p0
        bcc _adv
        inc p0+1
_adv    tya                             ; Y bytes were written
        clc
        adc p1
        sta p1
        bcc unpack
        inc p1+1
        bcs unpack
_done   rts
_match  and #$3f
        clc
        adc #2
        sta cnt
        lda p1                          ; source = destination - offset
        sec
        sbc (p0),y
        sta rq
        php
        lda (p0),y
        inc p0
        bne +
        inc p0+1
+       cpx #$c0
        bcs _far
        cmp #1                          ; 0 means 256
        lda #0
        bcs +
        lda #1
        bne +
_far    lda (p0),y
        inc p0
        bne +
        inc p0+1
+       sta rq+1
        plp
        lda p1+1
        sbc rq+1
        sta rq+1
-       lda (rq),y
        sta (p1),y
        iny
        cpy cnt
        bne -
        beq _adv

spraddr sta p1                          ; slot in A -> address in p1
        lda #0
        sta p1+1
        ldy #6
-       asl p1
        rol p1+1
        dey
        bne -
        lda p1+1
        clc
        adc #$c0
        sta p1+1
        rts

mktables
        ldx #0                          ; character bitmap addresses
-       txa
        asl
        asl
        asl
        sta chlo,x
        txa
        lsr
        lsr
        lsr
        lsr
        lsr
        ora #>CHR
        sta chhi,x
        inx
        bne -
        rts

; ============================================================================
game    jsr title
        jsr pl_newgame                  ; carry on where he fell, unless told otherwise
        lda joy
        and #2
        beq +
        lda #0
        sta conlev
        sta congif
+       lda conlev
        sta level
        lda congif
        sta gifts
_street lda #SONG_DUEL
        jsr mus_play
        lda level
        jsr story
        jsr street
        bcs _over
        lda level
        jsr duel
        bcs _over
        inc level
        lda level
        cmp #3
        bne _street
        sed                             ; the last one was in his saddlebag
        lda gifts
        clc
        adc #1
        sta gifts
        cld
        jsr best
        jsr ending
        lda #0
        sta conlev
        sta congif
        jmp game
conlev  .byte 0
congif  .byte 0
_over   jsr best
        lda #SONG_OVER
        jsr mus_play
        lda #3
        jsr story
        jmp game

; ---- one street, from the first step to the last outlaw. carry set = game over
street  lda gifts
        sta congif
        lda level
        sta conlev
        jsr lev_load
        jsr act_clear
        jsr bul_clear
        jsr pl_enter
        jsr hud_init
        ldx level
        lda evtab_l,x
        sta evp
        lda evtab_h,x
        sta evp+1
        lda songs,x
        jsr mus_play
        lda #0
        sta overT
        sta clearT
        sta patien
        lda level
        clc
        adc #MSG_PLACE
        ldx cheat
        beq +
        lda #MSG_POKE
+       jsr hud_msg
        lda #2
        sta scene
        jsr irq_game

main    lda #0
        sta frflag
-       lda frflag                      ; wait for the beam to reach the status panel
        beq -
        jsr commit                      ; everything that must not be seen half-done
        inc frame
        jsr input
        jsr scroll
        jsr events
        jsr pl_update
        jsr act_update
        jsr bul_update
        jsr collide
        jsr vs_build
        jsr mx_sort
        jsr hud_update
        jsr bb_work
        inc busyend                     ; (the test harness watches this)
        jsr chkend
        bcc main
        lda overT                       ; which way out?
        bne +
        jsr hush
        jsr mus_stop
        clc
        rts
+       jsr hush
        jsr mus_stop
        sec
        rts

chkend  lda overT                       ; carry set: this street is finished
        beq +
        dec overT
        bne _no
        inc overT
        sec
        rts
+       lda pS                          ; is anybody still on his feet?
        beq +
        cmp #3
        bne _alive
+       lda pS+1
        beq +
        cmp #3
        bne _alive
+       lda #100
        sta overT
_no     clc
        rts
_alive  lda clearT
        beq +
        dec clearT
        bne _no
        sec
        rts
+       lda atend
        beq _no
        ldx #NACT-1                     ; let him finish the last ones, but not for ever
-       lda aG,x
        and #SHOOT+DEADLY+PICK
        beq +
        lda aT,x
        beq +
        lda frame
        and #3
        bne _no
        inc patien
        lda patien
        cmp #150
        bcc _no
+       dex
        bpl -
        lda pS
        cmp #2                          ; nor while he is falling over
        beq _no
        lda #250
        sta clearT
        lda #SONG_CLEAR
        jsr mus_play
        lda #MSG_CLEAR
        jsr hud_msg
        clc
        rts

songs   .byte SONG_TOWN, SONG_DESERT, SONG_NIGHT

commit  lda mxnew                       ; hand the new sprite list and scroll position to the beam
        sta mxcur
        lda ysc
        ora #$10
        sta v_d011
        lda flipreq
        beq +
        jsr flip
        jmp bul_draw
+       jsr bul_erase
        jmp bul_draw

input   .if AUTOTEST
        inc rote                        ; same moves every time
        lda rote
        lsr
        lsr
        lsr
        and #15
        tax
        lda _moves,x
        sta joy
        lda #0
        sta joy+1
        rts
_moves  .byte 16,0,20,4,1,17,17,16,0,24,8,8,17,1,2,0
rote    .byte 0
        .endif
        lda $dc00
        eor #$1f
        and #$1f
        sta joy
        lda $dc01
        eor #$1f
        and #$1f
        sta joy+1
        rts

rnd     lda seed                        ; 16 bit LFSR
        lsr
        rol seed+1
        bcc +
        eor #$b4
+       sta seed
        eor seed+1
        rts

        .cerror * > MAPBUF, "program too long: ", *
progend
; ---- needed once: unpacked into the video bank at the first start, then the
;  street is built on top of them. A restart after a reset finds them done.
        * = MAPBUF
sprpak  .binary "../build/gen/sprites.pak"
fontpak .binary "../build/gen/font.pak"
        .cerror * > SPARE2, "start-up artwork too long"
