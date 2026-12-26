; ============================================================================
;  The street. Two screens, one shown while the other is prepared; colour RAM
;  has no second copy, so only the cells whose colour really changes are poked
;  while the beam is away.
; ============================================================================
scrlo   .for i := 0, i < 25, i += 1
        .byte <(i*40)
        .next
scrhi   .for i := 0, i < 25, i += 1
        .byte >(i*40)
        .next
colhi   .for i := 0, i < 25, i += 1
        .byte >($d800+i*40)
        .next

levtab_l   .byte <l1pak, <l2pak, <l3pak
levtab_h   .byte >l1pak, >l2pak, >l3pak
levtab_r   .byte L1_ROWS, L2_ROWS, L3_ROWS
levtab_bg  .byte 8, 9, 6
levtab_m1  .byte 9, 8, 14
levtab_m2  .byte 0, 0, 0
levtab_sp  .byte $80, $88, $90

lev_load tax                            ; level number in A
        lda #0
        sta $d015
        lda #$0b                        ; lights out while we build
        sta $d011
        stx t5
        lda levtab_l,x
        ldy levtab_h,x
        tax
        lda #>CHR
        jsr unpackto                    ; characters
        lda #<charatt
        sta p1
        lda #>charatt
        sta p1+1
        ldy #0
        lda #$80
-       sta charatt,y
        iny
        bne -
        jsr unpack                      ; their attributes
        lda #<MAPBUF
        sta p1
        lda #>MAPBUF
        sta p1+1
        jsr unpack                      ; and the street itself
        ldx t5
        lda levtab_r,x
        sta nrows
        lda levtab_bg,x
        sta v_bg
        lda levtab_m1,x
        sta $d022
        lda levtab_m2,x
        sta $d023
        lda levtab_sp,x
        sta scspeed
        ; first screenful
        lda #0
        sta ysc
        sta ncoarse
        sta mrow
        sta scfrac
        sta flipreq
        sta didscr
        sta atend
        sta hold
        ldx #39
        lda #9
-       sta curcol,x
        dex
        bpl -
        lda #48
        sta ytop
        lda #20
        sta tm
_r      jsr next_row
        ldx tm
        lda scrlo,x
        sta _a+1
        sta _b+1
        sta _k+1
        lda scrhi,x
        ora #>SCRA
        sta _a+2
        eor #>(SCRA^SCRB)
        sta _b+2
        lda colhi,x
        sta _k+2
        ldy #39
-       lda (rp),y
_a      sta $ffff,y
_b      sta $ffff,y
        lda curcol,y
_k      sta $ffff,y
        dey
        bpl -
        dec tm
        bpl _r
        lda #$02
        sta front
        lda #>SCRA
        sta fronthi
        sta lgchi
        lda #>SCRB
        sta backhi
        jsr next_row
        lda #0
        sta bbrow
        sta rowdue
        rts

; ---- list the colour changes map row 'mrow' brings with it ------------------
next_row
        lda mrow
        cmp nrows
        bcc +
        rts
+       jsr rowaddr
        lda p1
        sta rp
        lda p1+1
        sta rp+1
        lda mrow
        jsr trptr
        lda #0
        sta tn
        ldy #39
_t      lda (rp),y
        tax
        lda charatt,x
        bmi _same                       ; does not use its own colour
        and #7
        ora #8
        cmp curcol,y
        beq _same
        sta curcol,y
        sty tc
        ldy tn
        iny
        sta (tp),y
        dey
        lda tc
        sta (tp),y
        iny
        iny
        sty tn
        ldy tc
_same   dey
        bpl _t
        ldy tn
        lda #$ff
        sta (tp),y
        inc mrow
        rts

rowaddr sta t0                          ; p1 = MAPBUF + 40 * A
        lda #0
        sta p1+1
        lda t0
        asl
        rol p1+1
        asl
        rol p1+1
        adc t0
        bcc +
        inc p1+1
+       asl
        rol p1+1
        asl
        rol p1+1
        asl
        rol p1+1
        clc
        adc #<MAPBUF
        sta p1
        lda p1+1
        adc #>MAPBUF
        sta p1+1
        rts

trptr   and #31                         ; tp -> list of colour changes for row A
        tay
        lda trlo,y
        sta tp
        lda trhi,y
        sta tp+1
        rts
trlo    .for i := 0, i < 32, i += 1
        .byte <(TRNS+i*64)
        .next
trhi    .for i := 0, i < 32, i += 1
        .byte >(TRNS+i*64)
        .next

; ---- show the prepared screen ----------------------------------------------
flip    lda #0
        sta flipreq
        lda front
        eor #$10
        sta front
        sta v_d018
        ldx fronthi
        lda backhi
        sta fronthi
        stx backhi
        inc ncoarse
        ldx #NBUL-1                     ; the old screen gets rewritten anyway
        lda #0
-       sta bDr,x
        dex
        bpl -
        sta bbrow
        lda #2                          ; decode the next map row, but not in this busy frame
        sta rowdue
        ; colours, top row first so we stay ahead of the beam
        lda ncoarse
        clc
        adc #20
        sta tm
        ldx #0
_row    stx t0
        lda scrlo,x
        sta _w+1
        lda colhi,x
        sta _w+2
        lda tm
        and #31
        tay
        lda trlo,y
        sta tp
        lda trhi,y
        sta tp+1
        ldy #0
_l      lda (tp),y
        bmi _e
        tax
        iny
        lda (tp),y
        iny
_w      sta $d800,x
        bne _l
_e      dec tm
        ldx t0
        inx
        cpx #ROWS
        bne _row
        rts

; ---- advance the street ----------------------------------------------------
scroll  lda #0
        sta didscr
        lda hold
        beq +
        dec hold
        rts
+       lda atend
        bne _x
        lda scfrac
        clc
        adc scspeed
        sta scfrac
        bcc _x
        lda ysc
        cmp #7
        bcs _wrap
        inc ysc
        inc ytop
        inc didscr
_x      rts
_wrap   lda ncoarse                     ; end of the road?
        clc
        adc #ROWS
        cmp nrows
        bcs _end
        lda bbrow
        cmp #ROWS
        bcc _late
        lda #0
        sta ysc
        lda #48
        sta ytop
        inc didscr
        inc flipreq
        lda backhi                      ; game logic looks at the new screen from now on
        sta lgchi
        rts
_late   lda #$ff                        ; next screen not ready yet, try again
        sta scfrac
        rts
_end    inc atend
        rts

; ---- background work: a little of the next screen every frame ---------------
bb_work lda flipreq
        bne bb_row._x
        lda rowdue
        beq +
        dec rowdue
        bne bb_row._x
        jmp next_row
+       jsr bb_row
bb_row  ldx bbrow
        cpx #ROWS
        bcs _x
        lda scrlo,x
        sta _d+1
        lda scrhi,x
        ora backhi
        sta _d+2
        lda ncoarse
        clc
        adc #ROWS
        sec
        sbc bbrow
        jsr rowaddr
        lda p1
        sta _s+1
        lda p1+1
        sta _s+2
        ldy #39
_s      lda $ffff,y
_d      sta $ffff,y
        dey
        bpl _s
        inc bbrow
_x      rts

; ---- what is under (A = x in 2-pixel units, Y = raster line)? --------------
;  returns the character attribute, Z set when it can be walked on
charat  sec
        sbc #12
        bcc _off
        lsr
        lsr
        cmp #40
        bcs _off
        sta t0
        tya
        sec
        sbc ytop
        bcc _off
        lsr
        lsr
        lsr
        tay
        lda scrlo,y
        clc
        adc t0
        sta p1
        lda scrhi,y
        ora lgchi
        adc #0
        sta p1+1
        ldy #0
        lda (p1),y
        tay
        lda charatt,y
        and #$40
        rts
_off    lda #0
        rts
