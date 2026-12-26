; ============================================================================
;  The black panel at the bottom, where the 1990 game had it too
; ============================================================================
HR1     = HUD+22*40
HR2     = HUD+23*40

hud_init
        ldx #119
-       lda #0
        sta HUD+21*40,x
        lda hudcol,x
        sta $d800+21*40,x
        dex
        bpl -
        ldx #63
        lda #0
-       sta BLANK,x
        dex
        bpl -
        ldx #7
        lda #(BLANK-$c000)/64
-       sta HUD+$3f8,x
        dex
        bpl -
        lda #66                         ; a present
        sta HR1+17
        lda #15                         ; "/36"
        sta HR1+20
        lda #19
        sta HR1+21
        lda #22
        sta HR1+22
        lda #0
        sta msgT
        inc hudreq
        rts
hudcol  .fill 40, 1
        .fill 14, 1
        .fill 12, 15
        .fill 14, 10
        .fill 12, 12
        .fill 16, 7
        .fill 12, 10

hud_update
        lda msgT                        ; messages fade by themselves
        beq +
        dec msgT
        bne +
        ldx #15
        lda #0
-       sta HR2+12,x
        dex
        bpl -
+       lda hudreq
        bne +
        rts
+       lda #0
        sta hudreq
        lda gifts
        lsr
        lsr
        lsr
        lsr
        ora #16
        sta HR1+18
        lda gifts
        and #15
        ora #16
        sta HR1+19
        ldx #0
        ldy #1
        jsr _score
        lda #1                          ; colts: one per life, five at most
        sta t1
        lda pLives
        jsr _colts
        lda pS+1
        beq _x
        ldx #1
        ldy #33
        jsr _score
        lda #29
        sta t1
        lda pLives+1
        jmp _colts
_x      rts
_colts  sta t0
        ldx #5
        ldy t1
-       lda #0
        sta HR2,y
        sta HR2+1,y
        dec t0
        bmi +
        lda #64
        sta HR2,y
        lda #65
        sta HR2+1,y
+       iny
        iny
        dex
        bne -
        rts
_score  lda pSc2,x
        jsr _bcd
        lda pSc1,x
        jsr _bcd
        lda pSc0,x
_bcd    pha
        lsr
        lsr
        lsr
        lsr
        ora #16
        sta HR1,y
        iny
        pla
        and #15
        ora #16
        sta HR1,y
        iny
        rts

; ---- sixteen letters in the middle: message A. Keeps X and Y -----------------
hud_msg stx _sx+1
        sty _sy+1
        asl
        asl
        asl
        asl
        tax
        ldy #0
-       lda msgs,x
        sta HR2+12,y
        inx
        iny
        cpy #16
        bne -
        lda #110
        sta msgT
_sx     ldx #0
_sy     ldy #0
        rts
MSG_COFFEE = 0
MSG_LADY = 1
MSG_LIFE = 2
MSG_CLEAR = 3
MSG_JOIN = 4
MSG_POKE = 5
MSG_BOSS = 6
MSG_SPILL = 7
MSG_WATCH = 8
MSG_PLACE = 9                           ; and 10, 11
msgs    .text "DAMN FINE COFFEE"
        .text " NOT THE LADY!  "
        .text "   EXTRA LIFE   "
        .text "  STREET CLEAR  "
        .text "  THE SHERIFF!  "
        .text "POKE. AT LAST.  "
        .text "  HO. HO. HO.   "
        .text " IT WAS EMPTY.  "
        .text "   WATCH IT!    "
        .text " TWIN PEAK CITY "
        .text "  THE BADLANDS  "
        .text "DOUBLE PEAK CITY"
cheat   .byte 0                         ; POKE 1990,36
