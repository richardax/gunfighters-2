; ============================================================================
;  Bullets are characters, not sprites: copy the character underneath, draw the
;  bullet into the copy, put the copy on the screen. Sixteen of them.
; ============================================================================
bul_clear
        ldx #NBUL-1
        lda #0
-       sta bOn,x
        sta bDr,x
        dex
        bpl -
        rts

bul_erase
        ldx #NBUL-1                     ; reverse order of drawing, so overlaps restore
-       lda bDr,x
        beq +
        lda bAl,x
        sta ba
        lda bAh,x
        sta ba+1
        ldy #0
        tya
        sta bDr,x
        lda bSv,x
        sta (ba),y
+       dex
        bpl -
        rts

bmask1  .byte $3f,$cf,$f3,$fc
bpix1   .byte $c0,$30,$0c,$03           ; ours: thin and white
bmask2  .byte $0f,$c3,$f0,$f0
bpix2w  .byte $f0,$3c,$0f,$0f           ; theirs: fat, flashing white and black
bpix2k  .byte $a0,$28,$0a,$0a

bul_draw
        ldx #0
_l      lda bOn,x
        beq _skip
        lda bX,x
        sec
        sbc #12
        cmp #160
        bcs _kill
        sta t0
        lsr
        lsr
        sta t1                          ; column
        lda t0
        and #3
        sta t0                          ; pixel pair inside it
        lda bY,x
        sec
        sbc ytop
        bcc _kill
        sta t2
        lsr
        lsr
        lsr
        cmp #ROWS
        bcs _kill
        tay
        lda scrlo,y
        clc
        adc t1
        sta ba
        sta bAl,x
        lda scrhi,y
        adc fronthi
        sta ba+1
        sta bAh,x
        ldy #0
        lda (ba),y
        sta bSv,x
        tay
        lda charatt,y
        and #$40
        beq _open
        lda #$80                        ; hit a wall: bul_update makes the ricochet
        sta bOn,x
        bne _skip
_kill   lda #0
        sta bOn,x
_skip   inx
        cpx #NBUL
        bne _l
        rts
_open   lda chlo,y
        sta bs
        lda chhi,y
        sta bs+1
        txa
        asl
        asl
        asl
        adc #<(CHR+BULCH*8)
        sta bd
        lda #>(CHR+BULCH*8)
        sta bd+1
        ldy #7
-       lda (bs),y
        sta (bd),y
        dey
        bpl -
        ldy t0
        cpx #6
        bcs _his
        lda bmask1,y
        sta t3
        lda bpix1,y
        bne _put
_his    lda bmask2,y
        sta t3
        lda frame
        and #4
        beq +
        lda bpix2k,y
        bne _put
+       lda bpix2w,y
_put    sta t4
        lda t2
        and #7
        cmp #5
        bcc +
        lda #5
+       tay
        lda (bd),y
        and t3
        ora t4
        sta (bd),y
        iny
        lda (bd),y
        and t3
        ora t4
        sta (bd),y
        iny
        lda (bd),y
        and t3
        ora t4
        sta (bd),y
        txa
        ora #BULCH
        ldy #0
        sta (ba),y
        inc bDr,x
        inx
        cpx #NBUL
        beq +
        jmp _l
+       rts

bul_update
        ldx #NBUL-1
_l      lda bOn,x
        beq _n
        bmi _wall
        dec bOn,x
        lda bXl,x
        clc
        adc bDXl,x
        sta bXl,x
        lda bX,x
        adc bDXh,x
        sta bX,x
        lda bYl,x
        clc
        adc bDYl,x
        sta bYl,x
        lda bY,x
        adc bDYh,x
        sta bY,x
        cmp #54
        bcc _off
        cmp #216
        bcc _n
_off    lda #0
        sta bOn,x
_n      dex
        bpl _l
        rts
_wall   lda #0
        sta bOn,x
        lda bX,x
        sta tx
        lda bY,x
        sta ty
        stx i2
        jsr act_dust
        ldx i2
        jmp _n

; ---- player X (0/1) fires in direction pDir ----------------------------------
fdxh    .byte $fd,$fe,$00,$01,$02
fdxl    .byte $80,$40,$00,$c0,$80
fdyh    .byte $00,$fc,$fb,$fc,$00
fdyl    .byte $00,$80,$00,$80,$00
fox     .byte 0,1,0,11,12               ; muzzle, relative to the sprite
foy     .byte 11,3,4,3,11
bfirst  .byte 0,3

pl_fire lda bfirst,x
        tay
        lda #3
        sta t0
-       lda bOn,y
        beq +
        iny
        dec t0
        bne -
        rts                             ; three in the air is plenty
+       lda #60
        sta bOn,y
        stx i0
        lda pDir,x
        cmp #2                          ; straight up: left and right colt in turn
        bne +
        lda pAnim,x
        eor #1
        sta pAnim,x
        and #1
        beq +
        lda #11
        .byte $2c
+       lda #0
        sta t1
        lda pX,x
        sta t2
        lda pY,x
        sta t3
        lda pDir,x
        tax
        lda t2
        clc
        adc fox,x
        clc
        adc t1
        sta bX,y
        lda t3
        clc
        adc foy,x
        sta bY,y
        lda #0
        sta bXl,y
        sta bYl,y
        lda fdxh,x
        sta bDXh,y
        lda fdxl,x
        sta bDXl,y
        lda fdyh,x
        sta bDYh,y
        lda fdyl,x
        sta bDYl,y
        ldx i0
        lda #SFX_SHOT
        jmp sfx

; ---- outlaw X shoots at somebody ---------------------------------------------
;  sixteen-ish directions: compare the distances, look up a slope
aimmaj  .byte <384,<372,<343,<307,<271  ; 1.5 pixels per frame, along the longer side
aimmajh .byte >384,>372,>343,>307,>271
aimmin  .byte <0,<93,<172,<230,<271
aimminh .byte >0,>93,>172,>230,>271

act_shoot
        lda level                       ; how much lead the law allows in the air
        asl
        adc #10
        cmp #14
        bcc +
        lda #NBUL
+       sta rq
        ldy #6
-       lda bOn,y
        beq +
        iny
        cpy rq
        bne -
        rts
+       jsr target                      ; tx, ty = who
        lda aX,x
        clc
        adc #6
        sta bX,y
        lda aY,x
        clc
        adc #11
        sta bY,y
        cmp #54
        bcc _no
        cmp #205
        bcc +
_no     rts
+       lda #0
        sta bXl,y
        sta bYl,y
        lda #127
        sta bOn,y
        ; |dx| in pixels, halved like |dy| so that both fit
        lda tx
        sec
        sbc bX,y
        ror t5                          ; sign bit: 1 = to the right
        bmi +
        eor #$ff
        clc
        adc #1
+       sta t0                          ; |dx| in 2-pixel units
        lda ty
        sec
        sbc bY,y
        ror t4                          ; 1 = down
        bmi +
        eor #$ff
        clc
        adc #1
+       lsr
        sta t1                          ; |dy| / 2
        cmp t0
        bcs _steep
        ; mostly sideways
        lda t1
        ldx t0
        jsr ratio
        lda aimmaj,x
        sta t2
        lda aimmajh,x
        sta t3
        lda aimmin,x
        pha
        lda aimminh,x
        tax
        pla
        jmp _set
_steep  lda t0
        ldx t1
        jsr ratio
        lda aimmin,x
        sta t2
        lda aimminh,x
        sta t3
        lda aimmaj,x
        pha
        lda aimmajh,x
        tax
        pla
_set    ; t3:t2 = x speed in pixels, X:A = y speed. early streets: three quarters of it
        stx rq+1
        sta rq
        lda level
        cmp #2
        bcs _fast
        ldx #0
        jsr _slow
        ldx #rq-t2
        jsr _slow
_fast   ldx rq+1
        lda rq
        bit t4
        bmi +
        eor #$ff
        clc
        adc #1
        pha
        txa
        eor #$ff
        adc #0
        tax
        pla
+       sta bDYl,y
        txa
        sta bDYh,y
        lsr t3                          ; x runs in 2-pixel units
        ror t2
        bit t5
        bmi +
        lda #0
        sec
        sbc t2
        sta bDXl,y
        lda #0
        sbc t3
        sta bDXh,y
        jmp _done
+       lda t2
        sta bDXl,y
        lda t3
        sta bDXh,y
_done   ldx i1
        lda #SFX_ESHOT
        jmp sfx
_slow   lda t2+1,x                      ; v = v - v/4 (or v/8 on the second street)
        sta rp+1
        lda t2,x
        lsr rp+1
        ror
        lsr rp+1
        ror
        sta rp
        lda level
        beq +
        lsr rp+1
        ror rp
+       lda t2,x
        sec
        sbc rp
        sta t2,x
        lda t2+1,x
        sbc rp+1
        sta t2+1,x
        rts

; the shorter distance (A) as quarters 0-4 of the longer one (X), result in X
ratio   sta t2
        txa
-       cmp #51                         ; keep 4.5 times the longer side within a byte
        bcc +
        lsr
        lsr t2
        jmp -
+       sta t3
        lsr
        sta ratt
        lda t2
        asl
        asl
        clc
        adc ratt
        ldx #0
-       cmp t3
        bcc +
        sbc t3
        inx
        cpx #4
        bne -
+       rts
ratt    .byte 0
