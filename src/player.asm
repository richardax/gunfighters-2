; ============================================================================
;  Agent Hooper (port 2, white hat) and Sheriff Tuffman (port 1, red outfit)
; ============================================================================
LIVES   = 5

; joystick nibble -> speed. x in 2-pixel units, y in pixels, 8.8
jdx     .byte <0,<0,<0,<0, <-160,<-120,<-120,<-160, <160,<120,<120,<160, <0,<0,<0,<0
jdxh    .byte >0,>0,>0,>0, >-160,>-120,>-120,>-160, >160,>120,>120,>160, >0,>0,>0,>0
jdy     .byte <0,<-320,<320,<0, <0,<-240,<240,<0, <0,<-240,<240,<0, <0,<-320,<320,<0
jdyh    .byte >0,>-320,>320,>0, >0,>-240,>240,>0, >0,>-240,>240,>0, >0,>-320,>320,>0
jaim    .byte 2,2,2,2, 0,1,0,0, 4,3,4,4, 2,2,2,2        ; which way that points the colts
pimg    .byte SP_hero_w1, SP_hero_nw1, SP_hero_n1, SP_hero_ne1, SP_hero_e1
pcol    .byte 1, 2
pstartx .byte 74, 98

pl_newgame
        ldx #1
-       lda #0
        sta pS,x
        sta pSc0,x
        sta pSc1,x
        sta pSc2,x
        sta pCaf,x
        lda #1
        sta pNext,x
        lda #LIVES
        sta pLives,x
        dex
        bpl -
        lda #0
        sta gifts
        inc pS                          ; Hooper always shows up
        rts

pl_enter                                ; a new street
        ldx #1
-       lda pS,x
        beq +
        cmp #3
        beq +
        jsr pl_place
+       dex
        bpl -
        rts

pl_place
        lda #1
        sta pS,x
        lda pstartx,x
        sta pX,x
        lda #184
        sta pY,x
        lda #0
        sta pXl,x
        sta pYl,x
        sta pFire,x
        sta pHeld,x
        lda #2
        sta pDir,x
        lda #120
        sta pInv,x
        rts

pl_update
        ldx #1
_l      stx i0
        lda pS,x
        beq _absent
        cmp #1
        beq _alive
        cmp #2
        beq _dying
        jmp _n
_absent lda joy,x                       ; fire on the second joystick: join in
        and #$10
        beq _n
        jsr pl_place
        inc hudreq
        lda #MSG_JOIN
        jsr hud_msg
        jmp _n
_dying  dec pTm,x
        beq _over
        lda pTm,x
        ldy #SP_hero_die2
        cmp #50
        bcc +
        lsr                             ; spin first
        lsr
        and #3
        tay
        lda spin,y
        tay
+       tya
        sta vsP,x
        lda didscr
        clc
        adc pY,x
        cmp #196
        bcs _n
        sta pY,x
        jmp _n
_over   dec pLives,x
        inc hudreq
        lda pLives,x
        beq +
        lda pX,x
        pha
        jsr pl_place
        pla
        sta pX,x
        jsr pl_unstick
        jmp _n
+       lda #3
        sta pS,x
        jmp _n
_alive  jsr pl_move
        jsr pl_aim
_n      ldx i0
        dex
        bpl _l
        rts
spin    .byte SP_hero_e1, SP_hero_n1, SP_hero_w1, SP_hero_die1

pl_unstick                              ; never reappear inside a wall
        lda #20
        sta cnt
-       lda pX,x
        clc
        adc #6
        ldy #202
        jsr charat
        beq +
        lda pX,x
        cmp #84
        lda #4
        bcc _r
        lda #-4
_r      clc
        adc pX,x
        sta pX,x
        dec cnt
        bne -
+       rts

pl_move lda pInv,x
        beq +
        dec pInv,x
+       lda joy,x
        and #15
        tay
        sty t5
        ; sideways
        lda pXl,x
        clc
        adc jdx,y
        sta t2
        lda pX,x
        adc jdxh,y
        cmp #13
        bcs +
        lda #13
+       cmp #160
        bcc +
        lda #159
+       sta t3
        cmp pX,x
        beq _xok
        clc
        adc #3
        ldy pY,x
        jsr feet
        bne _nox
        lda t3
        clc
        adc #8
        ldy pY,x
        jsr feet
        bne _nox
_xok    lda t3
        sta pX,x
        lda t2
        sta pXl,x
_nox    ; up and down
        ldy t5
        lda pYl,x
        clc
        adc jdy,y
        sta t2
        lda pY,x
        adc jdyh,y
        cmp #58
        bcs +
        lda #58
+       cmp #193
        bcc +
        lda #192
+       sta t3
        cmp pY,x
        beq _yok
        lda pX,x
        clc
        adc #3
        ldy t3
        jsr feet
        bne _noy
        lda pX,x
        clc
        adc #8
        ldy t3
        jsr feet
        bne _noy
_yok    lda t3
        sta pY,x
        lda t2
        sta pYl,x
_noy    ; the street pushes: standing against a wall means walking backwards
        lda pX,x
        clc
        adc #3
        ldy pY,x
        jsr feet
        bne _push
        lda pX,x
        clc
        adc #8
        ldy pY,x
        jsr feet
        beq _free
_push   inc pY,x
        lda pY,x
        cmp #198
        bcc _free
        lda cheat
        ora pInv,x
        bne _slip
        jmp pl_die                      ; squashed between a house and the future
_slip   dec pY,x                        ; or not, and then he slips out along the wall to the road
        lda pX,x
        cmp #88
        bcs +
        inc pX,x
        rts
+       dec pX,x
_free   rts

feet    sta t1                          ; A = x, Y = sprite y: is it solid under the boots?
        tya
        clc
        adc #14
        tay
        lda t1
        jmp charat

pl_aim  lda joy,x
        and #$10
        bne _held
        sta pHeld,x                     ; finger off: the colts follow the hat
        lda joy,x
        and #15
        tay
        lda jaim,y
        sta pDir,x
        jmp _img
_held   lda pHeld,x
        bne +
        lda joy,x                       ; just pulled: lock this direction
        and #15
        tay
        lda jaim,y
        sta pDir,x
        inc pHeld,x
        lda #0
        sta pFire,x
+       lda pFire,x
        beq _bang
        dec pFire,x
        jmp _img
_bang   lda #11
        ldy pCaf,x
        beq +
        lda #5                          ; damn fine coffee
+       sta pFire,x
        jsr pl_fire
        ldx i0
_img    lda frame
        and #3
        bne +
        lda pCaf,x
        beq +
        dec pCaf,x
+       ldy pDir,x
        lda frame
        lsr
        lsr
        lsr
        and #1
        clc
        adc pimg,y
        sta vsP,x
        lda pcol,x
        ldy pCaf,x
        beq +
        lda frame                       ; caffeinated
        lsr
        and #1
        tay
        lda cafcol,y
        cpx #0
        beq +
        lda cafcol+2,y
+       sta vsC,x
        rts
cafcol  .byte 1,7,2,10

pl_die  lda pInv,x
        bne _x
        lda cheat                       ; POKE 1990,36
        bne _x
        lda pS,x
        cmp #1
        bne _x
        lda pCaf,x                      ; the cup takes the first one
        beq +
        lda #0
        sta pCaf,x
        lda #70
        sta pInv,x
        lda #MSG_SPILL
        jsr hud_msg
        lda #SFX_RICO
        jmp sfx
+       lda #2
        sta pS,x
        lda #90
        sta pTm,x
        lda #0
        sta pCaf,x
        lda #SFX_DIE
        jsr sfx
_x      rts

; who should outlaws shoot at? tx, ty = middle of a living player
target  tya
        pha
        ldy #0
        lda pS
        cmp #1
        bne _two
        lda pS+1
        cmp #1
        bne _go
        lda frame                       ; both there: take turns
        and #$10
        beq _go
_two    iny
_go     lda pX,y
        clc
        adc #6
        sta tx
        lda pY,y
        clc
        adc #11
        sta ty
        pla
        tay
        rts

; add the BCD number t1 (hundreds) t0 (tens and ones) to player X
score   sed
        lda pSc0,x
        clc
        adc t0
        sta pSc0,x
        lda pSc1,x
        adc t1
        sta pSc1,x
        lda pSc2,x
        adc #0
        sta pSc2,x
        cld
        cmp pNext,x                     ; every 10 000 points
        bcc +
        sed
        lda pNext,x
        clc
        adc #1
        sta pNext,x
        cld
        lda pLives,x
        cmp #9
        bcs +
        inc pLives,x
        lda #SFX_LIFE
        jsr sfx
        lda #MSG_LIFE
        jsr hud_msg
+       inc hudreq
        rts
