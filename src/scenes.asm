; ============================================================================
;  Everything that is not the street: title, telegrams to Diane, duels, ending.
;  No interrupts here. The main program counts raster lines itself.
; ============================================================================
FLAKES  = SPARE                         ; two layers of 4 x 64 bytes
SKL     = SPARE+$200                    ; raster line of each colour change
SK1     = SPARE+$240                    ; sky
SK2     = SPARE+$280                    ; sun, and $80 where the sprites move as well
WORDS   = 228                           ; three sprites for the big word
FIGL    = 192                           ; Hooper, 3 poses of 6
FIGR    = 210                           ; the other fellow

        .include "../build/gen/skies.inc"

; ---- the words live in the unused street buffer during scenes -----------------
words_in
        ldx #<txtpak
        ldy #>txtpak
        lda #>TXTBUF
        jmp unpackto

; ---- quiet machine: no interrupts, no sprites, dark ---------------------------
hush    sei
        lda #0
        sta $d01a
        sta $d015
        sta $d017
        sta $d01d
        sta $d01b
        sta $d01c
        sta $d021
        lda #$ff
        sta $d019
        lda #$0b
        sta $d011
        lda #$c8
        sta $d016
        rts

; ---- wait until line A of this frame ----------------------------------------
line    cmp $d012
        bne line
        rts

vsync   lda $d011                       ; from anywhere below the picture to the next top
        bmi vsync
-       lda $d012
        cmp #200
        bcs -
        rts

; ---- clear rows of SCRA to snow (character base in t2), colour in t3 ----------
;  X = first row, Y = row after the last
snowrows
        sty cnt
_r      lda scrlo,x
        sta _a+1
        sta _b+1
        lda scrhi,x
        ora #>SCRA
        sta _a+2
        lda colhi,x
        sta _b+2
        txa
        and #3
        clc
        adc t2
        sta t4
        ldy #39
_c      tya
        and #3
        asl
        asl
        clc
        adc t4
_a      sta $ffff,y
        lda t3
_b      sta $ffff,y
        dey
        bpl _c
        inx
        cpx cnt
        bne _r
        rts

; ---- plain spaces, white
textrows
        sty cnt
_r      lda scrlo,x
        sta _a+1
        sta _b+1
        lda scrhi,x
        ora #>SCRA
        sta _a+2
        lda colhi,x
        sta _b+2
        ldy #39
-       lda #0
_a      sta $ffff,y
        lda #1
_b      sta $ffff,y
        dey
        bpl -
        inx
        cpx cnt
        bne _r
        rts

; ---- snow: 16 characters forming a 32 x 32 pattern, two layers falling -------
;  A = page, Y = low byte of the character bitmaps
snow_init
        sty snow._d0+1
        sta snow._d0+2
        sta snow._d1+2
        sta snow._d2+2
        sta snow._d3+2
        tya
        clc
        adc #32
        sta snow._d1+1
        adc #32
        sta snow._d2+1
        adc #32
        sta snow._d3+1
        ldx #0
        txa
-       sta FLAKES,x
        sta FLAKES+$100,x
        inx
        bne -
        ldx #flk2-flk1-2
_f      ldy flk1,x                      ; column * 64 + line
        lda flk1+1,x
        sta FLAKES,y
        sta FLAKES+1,y
        sta FLAKES+32,y                 ; doubled, so it can be read from any phase
        sta FLAKES+33,y
        dex
        dex
        bpl _f
        ldx #flke-flk2-2
_g      ldy flk2,x
        lda flk2+1,x
        sta FLAKES+$100,y
        sta FLAKES+$120,y
        dex
        dex
        bpl _g
        rts
flk1    .byte 0*64+3,$30, 0*64+21,$03, 1*64+12,$0c, 2*64+27,$60, 2*64+8,$06, 3*64+17,$18
flk2    .byte 0*64+10,$08, 0*64+28,$40, 1*64+2,$02, 1*64+19,$20, 1*64+25,$01, 2*64+15,$10, 2*64+1,$80, 3*64+6,$04, 3*64+24,$40, 3*64+30,$02
flke

snow    inc snt
        lda snt
        lsr
        and #31
        sta t0
        lda #31                         ; phases run backwards: the pattern falls
        sec
        sbc t0
        sta t1                          ; near layer, 1 pixel every other frame... twice that
        lda snt
        lsr
        lsr
        and #31
        sta t0
        lda #31
        sec
        sbc t0
        sta t0                          ; far layer, slower
        lda t1
        sta _a0+1
        ora #64
        sta _a1+1
        eor #64+128
        sta _a2+1
        ora #64
        sta _a3+1
        lda t0
        sta _b0+1
        ora #64
        sta _b1+1
        eor #64+128
        sta _b2+1
        ora #64
        sta _b3+1
        ldy #31
_a0     lda FLAKES,y
_b0     ora FLAKES+$100,y
_d0     sta CHR,y
_a1     lda FLAKES+64,y
_b1     ora FLAKES+$140,y
_d1     sta CHR+32,y
_a2     lda FLAKES+128,y
_b2     ora FLAKES+$180,y
_d2     sta CHR+64,y
_a3     lda FLAKES+192,y
_b3     ora FLAKES+$1c0,y
_d3     sta CHR+96,y
        dey
        bpl _a0
        rts
snt     .byte 0

; ---- list the lines where the sky changes. X/Y = table of 72 nibble pairs -----
sky     stx p0
        sty p0+1
        ldx #0
        ldy #0
        lda #255
        sta t0
_l      lda (p0),y
        cmp t0
        beq _z
_put    sta t0
        and #15
        sta SK1,x
        lda t0
        lsr
        lsr
        lsr
        lsr
        cpy #28                         ; raster 106: figures, first two rows
        beq +
        cpy #51                         ; raster 152: third row
        bne ++
+       ora #$80                        ; the chip ignores this bit, the kernel does not
+       sta SK2,x
        tya
        asl
        adc #49                         ; change in the right border of the line before
        sta SKL,x
        inx
_n      iny
        cpy #72
        bne _l
        lda #0
        sta SKL,x
        rts
_z      cpy #28
        beq _put
        cpy #51
        beq _put
        bne _n

; ---- unpack a picture from Y:X. rows 0-17 graphics, 18-24 text --------------
picture lda #>(CHR+128)
        sta p1+1
        stx p0
        sty p0+1
        lda #<(CHR+128)
        sta p1
        jsr unpack
        lda #<SCRA
        sta p1
        lda #>SCRA
        sta p1+1
        jsr unpack
        lda #<WORK
        sta p1
        lda #>WORK
        sta p1+1
        jsr unpack
        ldx #0
-       lda WORK,x
        sta $d800,x
        lda WORK+$100,x
        sta $d900,x
        lda WORK+$1d0,x
        sta $d9d0,x
        inx
        bne -
        ldx #18
        ldy #25
        jsr textrows
        lda #>CHR
        ldy #<CHR
        jmp snow_init

; ---- draw the picture part of the frame, return on line 195 in text mode -----
kernel  jsr vsync
        lda #$1b
        sta $d011
        lda #$02
        sta $d018
        lda #$d8
        sta $d016
        lda #0
        sta $d023
        ldx #0
        ldy edge
        iny
        iny
_k      lda SK1,x
        sta _u+1
        lda SK2,x
        sta _v+1
        lda SKL,x
        beq _end
        jsr atcycle
_u      lda #0                          ; begins in cycle 52, sprites or not
        sta $d021
_v      lda #0
        sta $d022
        bmi _zone
_n      inx
        bne _k
_end    lda #194
        dey
        dey
        ldx #0
        jsr atcycle
        stx $d021
        lda #$0a
        sta $d018
        lda #$c8
        sta $d016
        rts
_zone   lda figs                        ; only when there is anybody to draw
        beq _n
        lda #0
        sta $d017
        sta $d01d
        .for q := 0, q < 8, q += 1
        sta $d027+q
        .next
        .for q := 0, q < 8, q += 1
        lda figp+q
        sta SCRA+$3f8+q
        .next
        lda #119
        sta $d001
        sta $d003
        sta $d005
        sta $d007
        lda #140
        sta $d009
        sta $d00b
        sta $d00d
        sta $d00f
        lda #XL
        sta $d000
        sta $d008
        lda #XL+24
        sta $d002
        sta $d00a
        lda #XR
        sta $d004
        sta $d00c
        lda #<(XR+24)
        sta $d006
        sta $d00e
        lda #$88
        sta $d010
        lda #$ff
        sta $d015
; Eight sprites leave 44 cycles a line, and on every eighth line none. No time for
; finesse: change the colours as soon as the line begins. The houses hide the seam.
_m      inx
        lda SK2,x
        sta _w+1
        ldy SKL,x
        beq _e2
        lda SK1,x
-       cpy $d012
        bcs -
        sta $d021
_w      lda #0
        sta $d022
        bpl _m
        lda #161                        ; third row
        sta $d001
        sta $d003
        sta $d005
        sta $d007
        .for q := 0, q < 4, q += 1
        lda figp+8+q
        sta SCRA+$3f8+q
        .next
        jmp _m
_e2     ldy edge
        iny
        iny
        jmp _end
XL      = 84
XR      = 236
figs    .byte 0
figp    .fill 12

; ---- text. p2 = pointer, row/column kept in txr/txc ---------------------------
;  codes: $fe new line, $ff end, $f0-$fd..: $e0+c colour, $fd the presents
print   sta p2                          ; whole text at once: X:A = pointer, Y = row
        stx p2+1
        sty txr
        lda #0
        sta txc
        lda #1
        sta txcol
-       jsr putc
        bcc -
        rts
putc    ldy #0
        lda (p2),y
        cmp #$ff
        beq _end
        inc p2
        bne +
        inc p2+1
+       cmp #$fe
        beq _nl
        cmp #$fd
        beq _gifts
        cmp #$e0
        bcs _col
        ldy txc
        inc txc
        cmp #0
        beq _sp                         ; leave the snow alone
        jsr _put
_sp     clc
        rts
_put    pha
        ldx txr
        lda scrlo,x
        sta _a+1
        sta _b+1
        lda scrhi,x
        ora #>SCRA
        sta _a+2
        lda colhi,x
        sta _b+2
        pla
_a      sta $ffff,y
        lda txcol
_b      sta $ffff,y
        rts
_nl     inc txr
        lda #0
        sta txc
        clc
        rts
_col    and #15
        sta txcol
        jmp putc
_gifts  lda gifts
        pha
        lsr
        lsr
        lsr
        lsr
        ora #16
        ldy txc
        jsr _put
        inc txc
        pla
        and #15
        ora #16
        ldy txc
        jsr _put
        inc txc
        clc
        rts
_end    sec
        rts
txr     .byte 0
txc     .byte 0
txcol   .byte 0

anyfire jsr input                       ; carry set when fire has just been pressed
        lda joy
        ora joy+1
        and #$10
        cmp firel
        sta firel
        beq _no
        cmp #$10
        bne _no
        sec
        rts
_no     clc
        rts
firel   .byte $10

; ============================================================================
;  Title
; ============================================================================
title   lda #0
        sta scene
        jsr hush
        jsr words_in
        ldx #<ttlpak
        ldy #>ttlpak
        jsr picture
        ldx #<sky_title
        ldy #>sky_title
        jsr sky
        lda #0
        sta figs
        lda #<txt_title
        ldx #>txt_title
        ldy #18
        jsr print
        ldy #19                         ; best score of the day
        lda hisc
        jsr _bcd
        lda hisc+1
        jsr _bcd
        lda hisc+2
        jsr _bcd
        lda #<txt_go                    ; a new game, or on from where it ended
        ldx #>txt_go
        ldy conlev
        beq +
        lda #<txt_cont
        ldx #>txt_cont
+       ldy #22
        jsr print
        lda #SONG_TITLE
        jsr mus_play
        lda #<scroltxt
        sta p2
        lda #>scroltxt
        sta p2+1
        lda #7
        sta scx
        lda #$10
        sta firel
_frame  jsr kernel
        jsr snow
        inc frame
        lda frame                       ; the bottom line breathes
        lsr
        lsr
        lsr
        and #7
        tax
        lda glow,x
        ldx #39
-       sta $d800+22*40,x
        dex
        bpl -
        lda #242
        jsr line
        ldx scx
        nop
        nop
        nop
        stx $d016                       ; 38 columns, shifted
        lda #251
        jsr line
        lda #$c8
        sta $d016
        jsr sound
        ; move the scroll text two pixels
        lda scx
        sec
        sbc #2
        bpl _s
        ldx #0
-       lda SCRA+24*40+1,x
        sta SCRA+24*40,x
        inx
        cpx #39
        bne -
        ldy #0
        lda (p2),y
        cmp #$ff
        bne +
        lda #<scroltxt
        sta p2
        lda #>scroltxt
        sta p2+1
        lda #0
        beq ++
+       inc p2
        bne +
        inc p2+1
+       sta SCRA+24*40+39
        lda scx
        clc
        adc #6
_s      sta scx
        jsr rnd                         ; keep the dice warm
        jsr anyfire
        bcc _frame
        lda #SFX_SHOT
        jsr sfx
        ldx #12
-       stx t5
        jsr kernel
        jsr snow
        lda #251
        jsr line
        jsr sound
        ldx t5
        dex
        bne -
        jmp hush
_bcd    pha
        lsr
        lsr
        lsr
        lsr
        ora #16
        sta SCRA+20*40,y
        iny
        pla
        and #15
        ora #16
        sta SCRA+20*40,y
        iny
        rts
scx     .byte 0
glow    .byte 11,12,15,1,1,15,12,11
hisc    .byte 0,$50,0                   ; the page keeps this between visits

; ============================================================================
;  Telegrams. A = number
; ============================================================================
story   pha
        lda #1
        sta scene
        jsr hush
        jsr words_in
        pla
        asl
        tax
        lda stories,x
        sta p2
        lda stories+1,x
        sta p2+1
        lda #72                         ; snow lives in unused characters of the font
        sta t2
        lda #11
        sta t3
        ldx #0
        ldy #25
        jsr snowrows
        lda #>(TXT+72*8)
        ldy #<(TXT+72*8)
        jsr snow_init
        lda #1
        sta txr
        lda #3
        sta txc
        lda #1
        sta txcol
        lda #$0a
        sta $d018
        lda #0
        sta fldi
-       lda $d011                       ; start in the lower border
        bpl -
        lda #$1b
        sta $d011
        #setirq 55, irq_fld
        lda #1
        sta $d01a
        lda #$ff
        sta $d019
        cli
        lda #$10
        sta firel
        lda #0
        sta t5
        sta stp
_f      jsr vsync
        lda #251
        jsr line
        jsr sound
        jsr snow
        inc frame
        jsr anyfire
        bcs _key
        lda stp
        bne _f
        lda frame                       ; a character every other frame
        lsr
        bcs _f
_one    jsr putstory
        bcc _f
        inc stp
        lda #<txt_go
        ldx #>txt_go
        ldy #19
        jsr print
        jmp _f
_key    lda stp
        bne _out
-       jsr putstory                    ; impatient? all of it, now
        bcc -
        bcs _one
_out    jmp hush
putstory
        lda txc                         ; left margin
        bne +
        lda #3
        sta txc
+       jsr putc
        php
        lda txc
        lsr
        bcc +
        lda #SFX_TICK
        jsr sfx
+       plp
        rts
stp     .byte 0

; Letters 8 lines high want a little air. Every character row is told to start
; two lines late, which makes twenty rows of ten lines out of twenty-five of eight.
irq_fld pha
        txa
        pha
        ldx fldi
        lda fldy,x
        sta $d011
        inx
        cpx #20
        bne +
        ldx #0
+       stx fldi
        lda fldl,x
        sta $d012
        lda #$ff
        sta $d019
        pla
        tax
        pla
        rti
fldi    .byte 0
fldl    .for i := 0, i < 20, i += 1
        .byte 55+10*i
        .next
fldy    .for i := 1, i < 20, i += 1
        .byte $18|((3+2*i)&7)
        .next
        .byte $1b

; ============================================================================
;  High noon. A = 0, 1, 2. Returns when it is settled; carry set = nobody left
; ============================================================================
duel    sta dnum
        lda #3
        sta scene
        jsr hush
        jsr words_in
        ldx #<dulpak
        ldy #>dulpak
        jsr picture
        ldx dnum
        lda skyl,x
        ldy skyh,x
        tax
        jsr sky
        ldx #<hoopak                    ; the cast
        ldy #>hoopak
        lda #>($c000+FIGL*64)
        jsr unpackto
        ldx dnum
        lda castl,x
        ldy casth,x
        tax
        lda #<($c000+FIGR*64)
        sta p1
        lda #>($c000+FIGR*64)
        sta p1+1
        stx p0
        sty p0+1
        jsr unpack
        lda #1
        sta figs
        lda #SONG_DUEL
        jsr mus_play
_again  lda #0
        sta poseL
        sta poseR
        sta word
        sta dst
        sta mscnt
        sta mscnt+1
        lda #110
        sta dtm
        lda dnum                        ; number of dirty tricks
        sta tricks
        ldx #18
        ldy #25
        jsr textrows
        ldx dnum
        lda namel,x
        pha
        lda nameh,x
        tax
        pla
        ldy #19
        jsr print
_f      jsr poses
        jsr kernel
        jsr snow
        inc frame
        jsr anyfire                     ; fire of either player
        lda #0
        rol
        sta trig
        jsr _state
        lda #251
        jsr line
        jsr sound
        jsr wordspr
        jsr rnd
        lda dst
        cmp #9
        bne _f
        jsr mus_stop
        jsr hush
        lda pS                          ; anybody left?
        cmp #1
        beq _ok
        lda pS+1
        cmp #1
        beq _ok
        sec
        rts
_ok     clc
        rts

_state  lda dst
        asl
        tax
        lda _tab+1,x
        pha
        lda _tab,x
        pha
        rts
_tab    .word _s0-1, _s1-1, _s2-1, _s3-1, _s4-1, _s5-1

_s0     dec dtm                         ; read the card
        bne _x
        jsr _wait
        inc dst
_x      rts
_wait   jsr rnd                         ; 1.5 to 5 seconds of nothing
        and #127
        adc #90
        sta dtm
        rts
_s1     lda trig                        ; waiting. do not touch that button
        beq +
        jmp _foul
+       dec dtm
        bne _x
        lda tricks
        beq _go
        dec tricks
        jsr rnd
        and #3
        clc
        adc #1                          ; something that looks a lot like it
        jsr mkword
        lda #2
        sta dst
        lda #34
        sta dtm
        lda #SFX_BELL
        jmp sfx
_go     lda #0
        jsr mkword
        lda #3
        sta dst
        lda #0
        sta dtm
        lda #SFX_DRAW
        jmp sfx
_s2     lda trig                        ; a trick word is up
        beq +
        jmp _foul
+       dec dtm
        bne _x
        lda #0
        sta word
        lda #1
        sta dst
        jmp _wait
_s3     jsr _clock                      ; DRAW!
        lda trig
        bne _won
        inc dtm
        ldx dnum
        lda dtm
        cmp limit,x
        bcc _x
        lda #0                          ; too late
        sta word
        lda #1
        sta poseR
        lda #2
        sta poseL
        lda #SFX_SHOT
        jsr sfx
        lda #<txt_late
        ldx #>txt_late
        jsr _say
        jmp _hurt
_foul   lda #0
        sta word
        lda #1
        sta poseL
        lda #<txt_early
        ldx #>txt_early
        jsr _say
_hurt   lda cheat                       ; an immortal just gets embarrassed
        bne ++
        ldx #1                          ; everybody on our side pays
-       lda pS,x
        cmp #1
        bne +
        dec pLives,x
        bne +
        lda #3
        sta pS,x
+       dex
        bpl -
+       lda #SFX_DIE
        jsr sfx
        lda #4
        sta dst
        lda #170
        sta dtm
        rts
_won    lda #1
        sta poseL
        lda #2
        sta poseR
        lda #0
        sta word
        lda #SFX_BOOM
        jsr sfx
        lda #5
        sta dst
        lda #230
        sta dtm
        ldx #18
        ldy #25
        jsr textrows
        lda #<txt_ms
        ldx #>txt_ms
        ldy #19
        jsr print
        lda mscnt+1                     ; the stopwatch
        ora #16
        sta SCRA+19*40+21
        lda mscnt
        lsr
        lsr
        lsr
        lsr
        ora #16
        sta SCRA+19*40+22
        lda mscnt
        and #15
        ora #16
        sta SCRA+19*40+23
        ldy #0                          ; and the verdict
        lda mscnt+1
        cmp #3
        bcc +
        iny
        cmp #4
        bcc +
        iny
        cmp #5
        bcc +
        iny
+       lda prize,y
        sta t1
        lda #0
        sta t0
        lda verdl,y
        pha
        lda verdh,y
        pha
        ldx #0
        lda pS
        cmp #1
        beq +
        inx
+       jsr score
        pla
        tax
        pla
        ldy #21
        jmp print
_say    pha
        txa
        pha
        ldx #18
        ldy #25
        jsr textrows
        pla
        tax
        pla
        ldy #19
        jmp print
_s4     dec dtm                         ; we lost this one
        bne +
        lda pS
        cmp #1
        beq _re
        lda pS+1
        cmp #1
        beq _re
        lda #9
        sta dst
+       rts
_re     pla                             ; try again
        pla
        jmp _again
_s5     dec dtm
        bne +
        lda #9
        sta dst
+       rts
_clock  sed                             ; milliseconds, in decimal
        lda ntsc
        beq _pal
        lda dtm
        and #3
        cmp #3
        lda #$17
        bcc _add
        lda #$16
        bne _add
_pal    lda #$20
_add    clc
        adc mscnt
        sta mscnt
        lda mscnt+1
        adc #0
        sta mscnt+1
        cld
        rts

dnum    .byte 0
dst     .byte 0
dtm     .byte 0
tricks  .byte 0
trig    .byte 0
word    .byte 0
poseL   .byte 0
poseR   .byte 0
mscnt   .byte 0,0
limit   .byte 52,44,38                  ; frames he gives you
prize   .byte $50,$30,$20,$10
skyl    .byte <sky_dusk, <sky_noon, <sky_night
skyh    .byte >sky_dusk, >sky_noon, >sky_night
castl   .byte <jakpak, <matpak, <ralpak
casth   .byte >jakpak, >matpak, >ralpak

poses   ldy poseL                       ; fill in the twelve sprite pointers
        lda six,y
        clc
        adc #FIGL
        sta figp
        adc #1
        sta figp+1
        adc #1
        sta figp+4
        adc #1
        sta figp+5
        adc #1
        sta figp+8
        adc #1
        sta figp+9
        ldy poseR
        lda six,y
        clc
        adc #FIGR
        sta figp+2
        adc #1
        sta figp+3
        adc #1
        sta figp+6
        adc #1
        sta figp+7
        adc #1
        sta figp+10
        adc #1
        sta figp+11
        rts
six     .byte 0,6,12

; ---- write word A into the three big sprites ----------------------------------
mkword  tax
        lda wofs,x
        sta t5
        lda #1
        sta word
        lda #0
        sta t4                          ; letter 0-8
_l      ldx t5
        inc t5
        lda words,x
        sta p0                          ; font address = TXT + 8 * code
        lda #0
        sta p0+1
        asl p0
        rol p0+1
        asl p0
        rol p0+1
        asl p0
        rol p0+1
        lda p0+1
        ora #>TXT
        sta p0+1
        ldx t4                          ; sprite and column
        lda wcol,x
        sta p1
        lda wpag,x
        sta p1+1
        ldy #0
_row    sty t3
        lda (p0),y
        pha
        tya                             ; each font line twice: rows 6*y and 6*y+3
        asl
        sta t2
        asl
        clc
        adc t2
        tay
        pla
        sta (p1),y
        iny
        iny
        iny
        sta (p1),y
        ldy t3
        iny
        cpy #7
        bne _row
        inc t4
        lda t4
        cmp #9
        bne _l
        rts
WSPR    = $c000+WORDS*64
wcol    .byte <WSPR,<WSPR+1,<WSPR+2,<(WSPR+64),<(WSPR+65),<(WSPR+66),<(WSPR+128),<(WSPR+129),<(WSPR+130)
wpag    .byte >WSPR,>WSPR,>WSPR,>(WSPR+64),>(WSPR+64),>(WSPR+64),>(WSPR+128),>(WSPR+128),>(WSPR+128)
wofs    .byte 0,9,18,27,36
words   .text "  DRAW!  ", "  DRAT!  ", " DRAPES! ", " DRAMA!  ", " DRAWERS "

wordspr lda #0
        sta $d015
        sta $d010
        lda word
        beq _x
        ldx #WORDS
        stx SCRA+$3fc
        inx
        stx SCRA+$3fd
        inx
        stx SCRA+$3fe
        lda #112
        sta $d008
        lda #160
        sta $d00a
        lda #208
        sta $d00c
        lda #62
        sta $d009
        sta $d00b
        sta $d00d
        lda frame
        lsr
        lsr
        and #1
        tax
        lda _wc,x
        sta $d02b
        sta $d02c
        sta $d02d
        lda #$70
        sta $d017
        sta $d01d
        sta $d015
_x      rts
_wc     .byte 1,7

; ============================================================================
;  Quiet night in Twin Peak City
; ============================================================================
ending  lda #4
        sta scene
        jsr hush
        ldx #<ttlpak
        ldy #>ttlpak
        jsr picture
        lda #0                          ; take the sign down, let the snow in
        sta t2
        sta figs
        lda #1
        sta t3
        ldx #0
        ldy #7
        jsr snowrows
        ldx #<sky_calm
        ldy #>sky_calm
        jsr sky
        lda #SONG_SILENT
        jsr mus_play
        lda #0
        sta dnum
_page   ldx dnum
        lda endl,x
        sta p2
        lda endh,x
        bne +
        jmp _out
+       sta p2+1
        jsr kernel                      ; turn the page while the beam is busy below the picture
        ldx #18
        ldy #25
        jsr textrows
        lda #18
        sta txr
        lda #1
        sta txcol
        lda #0
        sta stp
        sta txc
        sta dtm
        lda #$10
        sta firel
_f      jsr kernel
        jsr snow
        inc frame
        lda frame                       ; northern lights: roll colours through part of the sky
        lsr
        lsr
        lsr
        tay
        ldx #AUR0
-       tya
        and #31
        tay
        lda aurora,y
        sta SK1,x
        iny
        inx
        cpx #AUR1
        bne -
        jsr anyfire
        bcs _key
        lda stp
        bne _hold
        lda frame
        and #1
        bne _s
        jsr putstory
        bcc _s
        inc stp
        bne _s
_hold   lda frame
        and #1
        bne _s
        inc dtm
        lda dtm
        cmp #200
        beq _next
_s      lda #251
        jsr line
        jsr sound
        jmp _f
_key    lda stp
        bne _next
-       jsr putstory
        bcc -
        inc stp
        bne _s
_next   inc dnum
        jmp _page
_out    jsr mus_stop
        jmp hush

AUR0    = 5
AUR1    = 27
aurora  .byte 6,6,6,5,6,5,5,5,13,5,3,13,3,13,5,3,5,5,14,5,6,5,6,6,14,6,6,4,6,4,4,6

; ---- remember the best score ----------------------------------------------------
best    ldx #1
_p      lda pSc2,x
        cmp hisc
        bcc _n
        bne _yes
        lda pSc1,x
        cmp hisc+1
        bcc _n
        bne _yes
        lda pSc0,x
        cmp hisc+2
        bcc _n
_yes    lda pSc2,x
        sta hisc
        lda pSc1,x
        sta hisc+1
        lda pSc0,x
        sta hisc+2
_n      dex
        bpl _p
        rts
