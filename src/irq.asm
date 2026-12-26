; ============================================================================
;  Raster interrupts during play. One frame, top to bottom:
;    48  music         56-205 sprite multiplexer       212 223 status panel
;    250 sprites and scroll values for the next frame
; ============================================================================
irqin   .macro
        pha
        txa
        pha
        tya
        pha
        .endm
irqout  .macro
        pla
        tay
        pla
        tax
        pla
        rti
        .endm
setirq  .macro line, vec
        lda #\line
        sta $d012
        lda #<\vec
        sta $fffe
        lda #>\vec
        sta $ffff
        .endm

irq_game
        sei
        lda #$10
        sta v_d011
        lda #0
        sta mxcur
        sta mxnew
        sta mxEn
        sta mxEn+32
        lda #$ff
        sta $d01c                       ; all sprites multicolour
        lda #0
        sta $d017
        sta $d01d
        sta $d01b
        sta $d015
        sta $d025                       ; black
        lda #10
        sta $d026                       ; skin
        #setirq 250, irq_top
        lda #$1b
        and #$7f
        sta $d011
        lda #1
        sta $d01a
        lda #$ff
        sta $d019
        cli
        rts

; ---- line 250: the street is out of sight, get everything ready -----------
irq_top #irqin
        lda v_d011
        sta $d011
        and #7
        sta i_ysc
        lda v_d018
        sta $d018
        lda #$d8
        sta $d016
        lda v_bg
        sta $d021
        ldx mxcur
        lda mxEn,x
        sta $d015
        ldy #0
-       lda mxY,x
        sta $d001,y
        lda mxX,x
        sta $d000,y
        inx
        iny
        iny
        cpy #16
        bne -
        lda mxMsb-1,x
        sta $d010
        ldx mxcur
        ldy #0
-       lda mxPtr,x
        sta SCRA+$3f8,y
        sta SCRB+$3f8,y
        lda mxCol,x
        sta $d027,y
        inx
        iny
        cpy #8
        bne -
        stx mx_i
        #setirq 48, irq_mus
        lda #$ff
        sta $d019
        #irqout

; ---- line 48: music, politely interruptible ---------------------------------
irq_mus #irqin
        jsr mx_next
        lda #$ff
        sta $d019
        cli
        jsr sound
        #irqout

mx_next ldx mx_i                        ; aim the next raster interrupt
        lda mxLine,x
        beq +
        sta $d012
        lda #<irq_mux
        sta $fffe
        lda #>irq_mux
        sta $ffff
        rts
+       #setirq 212, irq_hud1
        rts

; ---- sprite multiplexer: reuse sprites the beam has finished with ----------
irq_mux #irqin
        ldx mx_i
_next   txa
        and #7
        asl
        tay
        lda mxY,x
        sta $d001,y
        lda mxX,x
        sta $d000,y
        lda mxMsb,x
        sta $d010
        tya
        lsr
        tay
        lda mxPtr,x
        sta SCRA+$3f8,y
        sta SCRB+$3f8,y
        lda mxCol,x
        sta $d027,y
        inx
        stx mx_i
        lda mxLine,x
        beq _done
        sec
        sbc $d012
        bcc _next                       ; that line has gone by already
        beq _next
        cmp #3
        bcs _later
        lda mxLine,x                    ; nearly there, not worth going home for
-       cmp $d012
        beq _next
        bcs -
        jmp _next
_later  lda mxLine,x
        sta $d012
        jmp _out
_done   #setirq 212, irq_hud1
_out    lda #$ff
        sta $d019
        #irqout

; ---- the status panel. The street above it scrolls, the panel must not. ----
;  Row 21 has to start on line 223 whatever the fine scroll is, and the VIC must
;  have finished exactly 21 rows by then. One store does it: an impossible video
;  mode, which is black, and a fine scroll of 7. It has to land while the beam is
;  off the street, between cycle 56 of line 215 and cycle 15 of line 216.
irq_hud1 #irqin
        lda i_ysc
        bne +
        lda #$13                        ; a street row would start on line 216. not today
        sta $d011
+       cmp #7
        beq _bad
        ldx #$57
        ldy edge
        lda #215
        jsr atcycle
        stx $d011                       ; begins in cycle 54, just before the sprites want the bus
        jmp _black
_bad    ldx #$57                        ; row 20 starts on line 215, and from cycle 12 to 54 the VIC
        ldy edge+1                      ; stops the processor. be at the store when that happens
        lda #214
        jsr atcycle
        lda #215
-       cmp $d012                       ; looks in cycle 2, or a little later behind sprites
        beq +
        bcs -
+       nop
        bit t0
        stx $d011                       ; begins in cycle 11
_black  lda #0
        sta $d021
        #setirq 223, irq_hud3
        lda #$8a
        sta $d018                       ; its own screen, font and (empty) sprites
        lda #1
        sta frflag                      ; main program may touch the street now
        lda #$ff
        sta $d019
        #irqout

; Wait for line A, then return at an exact cycle of it. The ruler (CIA 2, timer A,
; see below) tells how late we are, and one cycle is one byte of the slide.
SLIDE   = 30
atcycle cmp $d012
        beq +
        bcs atcycle
+       tya
        sec
        sbc $dd04
        cmp #SLIDE
        bcs _out                        ; no time to lose
        sta _b+1
_b      bcc _s
_s      .fill SLIDE-2,$c9               ; cmp #$c9, over and over
        .byte $c5,$ea                   ; the last one is cmp $ea or nop
_out    rts
        .cerror (>_out) != (>_s), "the slide must stay in one page"

; Once, at the start: make timer A count one raster line over and over, and find out
; where in the line it stands. Needs a dark screen. Lines have 63, 64 or 65 cycles.
ruler   ldx #$ff
        stx $dd04
        stx $dd05
        lda #100                        ; time 64 lines
-       cmp $d012
        bne -
        lda #$11
        sta $dd0e
        lda #164
-       cmp $d012
        bne -
        lda #0
        sta $dd0e
        lda $dd04
        eor #$ff
        clc
        adc #32
        sta t0
        lda $dd05
        eor #$ff
        adc #0
        asl t0
        rol
        asl t0
        rol
        sta t1                          ; cycles in a line
        tax
        dex
        stx $dd04
        lda #0
        sta $dd05
        lda #180                        ; start it late in a line, so that it does not
-       cmp $d012                       ; run out while we need it
        bne -
        ldx #9
-       dex
        bne -
        lda #$11
        sta $dd0e
        ldy #64                         ; the highest reading after the line number has
        stx t0                          ; changed is the one that saw its first cycle
_l      lda $d012
-       cmp $d012
        beq -
        ldx $dd04                       ; six cycles later
        cpx t0
        bcc +
        stx t0
+       dey
        bne _l
        lda t0
        clc
        adc #SLIDE-28
        sta edge
        adc #66
        sec
        sbc t1
        sta edge+1
        rts

irq_hud3 #irqin
        lda #$c8
        sta $d016
        lda #$17
        sta $d011
        #setirq 250, irq_top
        lda #$ff
        sta $d019
        #irqout

