; ============================================================================
;  Everybody else: outlaws, animals, presents, coffee, explosions
; ============================================================================
T_BANDIT = 1                            ; runs in, stops, shoots, moves on
T_SNIPER = 2                            ; pops up on a roof edge
T_BARREL = 3                            ; there is somebody in that barrel
T_DYNA   = 4                            ; throws dynamite
T_STICK  = 5
T_BOOM   = 6
T_SNAKE  = 7
T_VULT   = 8
T_WEED   = 9
T_BULL   = 10
T_LADY   = 11                           ; the lady with the log. Do not shoot.
T_GIFT   = 12
T_COFFEE = 13
T_PTS    = 14
T_DYING  = 15
T_DUST   = 16
T_HAT    = 17
T_NONE   = 18
T_BOSS   = 19                           ; Ralton in his sleigh
T_BOMB   = 20                           ; not what it seems
NTYPES   = 21
BOSSHP   = 26

SHOOT   = 1
DEADLY  = 2
PICK    = 4
TOUGH   = 8                             ; bullets bounce off

;                 -  band snip barr dyna stic boom snak vult weed bull lady gift coff pts  die  dust hat
ty_fl   .byte     0, 3,   1,   11,  3,   0,   2,   3,   3,   3,   3,   1,   4,   4,   0,   0,   0,   0, 0, 1, 3
ty_hp   .byte     0, 1,   1,   2,   1,   0,   0,   1,   1,   2,   3,   1,   0,   0,   0,   0,   0,   0, 0, BOSSHP, 1
ty_col  .byte     0, 2,   5,   7,   4,   2,   7,   5,   9,   9,   9,   6,   2,   1,   1,   2,   1,   1, 0, 1, 2
ty_im   .byte     0, SP_bandit_s1, SP_sniper_hide, SP_barrel, SP_bandit_s1, SP_dyn1, SP_boom1, SP_snake1, SP_vulture1
        .byte     SP_weed1, SP_bull1, SP_lady1, SP_present, SP_coffee, SP_pts500, SP_bandit_die1, SP_boom4, SP_hat, 0, SP_boss_tl, SP_present
ty_lo   .byte     <act_next, <do_bandit, <do_sniper, <do_barrel, <do_dyna, <do_stick, <do_boom, <do_snake, <do_vult
        .byte     <do_weed, <do_bull, <do_lady, <do_gift, <do_gift, <do_pts, <do_dying, <do_dust, <do_hat, <act_next, <do_boss, <do_bomb
ty_hi   .byte     >act_next, >do_bandit, >do_sniper, >do_barrel, >do_dyna, >do_stick, >do_boom, >do_snake, >do_vult
        .byte     >do_weed, >do_bull, >do_lady, >do_gift, >do_gift, >do_pts, >do_dying, >do_dust, >do_hat, >act_next, >do_boss, >do_bomb

act_clear
        ldx #NACT-1
        lda #0
        sta bossact
-       sta aT,x
        dex
        bpl -
        jmp mx_init

; find a free slot -> X, carry clear. carry set: none
act_new ldx #NACT-1
-       lda aT,x
        beq +
        dex
        bpl -
        sec
        rts
+       lda #0
        sta aXl,x
        sta aYl,x
        sta aDXh,x
        sta aDXl,x
        sta aDYh,x
        sta aDYl,x
        sta aS,x
        sta aTm,x
        sta aP,x
        clc
        rts

; turn slot X into type A
act_type
        sta aT,x
        tay
        lda ty_fl,y
        sta aG,x
        lda ty_hp,y
        sta aH,x
        lda ty_col,y
        sta aC,x
        lda ty_im,y
        sta aF,x
        rts

act_dust                                ; a puff where a bullet hit something (tx, ty)
        jsr act_new
        bcs +
        lda tx
        sec
        sbc #6
        sta aX,x
        lda ty
        sec
        sbc #9
        sta aY,x
        lda #T_DUST
        jsr act_type
        lda #6
        sta aTm,x
+       rts

; ---- the script: what waits where along the road ---------------------------
evtab_l .byte <ev1, <ev2, <ev3
evtab_h .byte >ev1, >ev2, >ev3

events  ldy #0
        lda (evp),y
        cmp ncoarse
        beq +
        bcs _x                          ; not yet
+       jsr act_new
        bcs _x                          ; crowded, try again next frame
        ldy #2
        lda (evp),y
        sta aX,x
        iny
        lda (evp),y
        sta aP,x
        lda ytop
        sec
        sbc #20
        sta aY,x
        ldy #1
        lda (evp),y
        jsr act_type
        jsr act_init
        lda evp
        clc
        adc #4
        sta evp
        bcc events
        inc evp+1
        jmp events
_x      rts

act_init                                ; first steps, by type
        lda aT,x
        cmp #T_BANDIT
        beq _run
        cmp #T_DYNA
        beq _run
        cmp #T_SNAKE
        beq _snk
        cmp #T_WEED
        beq _wd
        cmp #T_VULT
        beq _vl
        cmp #T_LADY
        beq _ld
        cmp #T_BULL
        beq _bl
        rts
_run    lda aT,x                        ; the sheriff wears red too, so with him around
        cmp #T_BANDIT                   ; the gang changes into something else
        bne +
        lda pS+1
        beq +
        lda #11
        sta aC,x
+       lda aP,x                        ; frames to run; direction from the side he is on
        and #$7f
        sta aTm,x
        lda #<170
        ldy #>170
_side   sta t0
        sty t1
        lda aX,x
        cmp #86
        bcc _east
        lda #0
        sec
        sbc t0
        sta aDXl,x
        lda #0
        sbc t1
        sta aDXh,x
        rts
_east   lda t0
        sta aDXl,x
        lda t1
        sta aDXh,x
        rts
_snk    lda #<110
        ldy #>110
        bne _side
        beq _side
_wd     lda #<260
        ldy #>260
        bne _side
_ld     lda #<90
        ldy #>90
        beq _side
_vl     lda #<200
        ldy #>200
        beq _side
_bl     lda #<460
        sta aDYl,x
        lda #>460
        sta aDYh,x
        rts

; ---- one frame for everybody -----------------------------------------------
act_update
        ldx #NACT-1
_l      stx i1
        lda aT,x
        beq act_next
        lda didscr
        clc
        adc aY,x
        sta aY,x
        lda aXl,x
        clc
        adc aDXl,x
        sta aXl,x
        lda aX,x
        adc aDXh,x
        sta aX,x
        cmp #176
        bcc +
        cmp #246
        bcc _gone
+       lda aYl,x
        clc
        adc aDYl,x
        sta aYl,x
        lda aY,x
        adc aDYh,x
        sta aY,x
        cmp #216
        bcc _do
        cmp #235
        bcs _do
_gone   lda #0
        sta aT,x
        beq act_next
_do     ldy aT,x
        lda ty_lo,y
        sta _j+1
        lda ty_hi,y
        sta _j+2
_j      jmp $ffff
act_next
        ldx i1
        dex
        bmi +
        jmp act_update._l
+       rts

stop    lda #0
        sta aDXl,x
        sta aDXh,x
        sta aDYl,x
        sta aDYh,x
        rts

; image for walking about: A = 0 standing/aiming, else by direction of travel
face    jsr target
        lda tx                          ; look at the lawman
        sec
        sbc aX,x
        sec
        sbc #6
        bcs _r
        cmp #$f4
        bcs _s
        lda #SP_bandit_sw1
        bne _set
_r      cmp #12
        bcc _s
        lda #SP_bandit_se1
        bne _set
_s      lda #SP_bandit_s1
_set    sta aF,x
        rts
stride  lda frame                       ; legs
        lsr
        lsr
        lsr
        and #1
        sta t0
        lda aDXl,x
        ora aDXh,x
        beq _s
        lda aDXh,x
        bmi _w
        lda #SP_bandit_e1
        bne _set
_w      lda #SP_bandit_w1
        bne _set
_s      lda #SP_bandit_s1
_set    clc
        adc t0
        sta aF,x
        rts

do_bandit
        lda aS,x
        beq _run
        cmp #1
        beq _aim
        ; 2: wander
        jsr stride
        dec aTm,x
        bne _x
        beq _stop
_run    jsr stride
        dec aTm,x
        bne _x
_stop   jsr stop
        lda #1
        sta aS,x
        jsr rnd
        and #15
        adc #22
        sta aTm,x
        jmp act_next
_aim    jsr face
        dec aTm,x
        bne _x
        jsr act_shoot
        ldx i1
        lda #2
        sta aS,x
        jsr rnd                         ; pick somewhere else to be
        and #7
        tay
        lda wdxl,y
        sta aDXl,x
        lda wdxh,y
        sta aDXh,x
        lda wdyl,y
        sta aDYl,x
        lda wdyh,y
        sta aDYh,x
        lda aX,x                        ; but stay in the street
        cmp #52
        bcs +
        lda #0
        sta aDXh,x
        lda #110
        sta aDXl,x
+       lda aX,x
        cmp #118
        bcc +
        lda #$ff
        sta aDXh,x
        lda #<-110
        sta aDXl,x
+       jsr rnd
        and #31
        adc #24
        sta aTm,x
_x      jmp act_next
wdxl    .byte <110,<-110,<0,<80,<-80,<130,<-130,<0
wdxh    .byte >110,>-110,>0,>80,>-80,>130,>-130,>0
wdyl    .byte <0,<0,<150,<110,<110,<60,<60,<-60
wdyh    .byte >0,>0,>150,>110,>110,>60,>60,>-60

do_dyna lda aS,x
        beq _run
        cmp #1
        beq _aim
        jsr stride
        dec aTm,x
        bne _x
        jsr stop
        lda #1
        sta aS,x
        lda #30
        sta aTm,x
        bne _x
_run    jsr stride
        dec aTm,x
        bne _x
        jsr stop
        inc aS,x
        lda #24
        sta aTm,x
        bne _x
_aim    jsr face
        dec aTm,x
        bne _x
        inc aS,x
        lda #70
        sta aTm,x
        jsr throw
_x      jmp act_next

throw   jsr target                      ; lob a stick at where he stands now
        lda aX,x
        sta t2
        lda aY,x
        sta t3
        jsr act_new
        bcs _no
        lda t2
        sta aX,x
        lda t3
        sta aY,x
        lda #T_STICK
        jsr act_type
        lda #48                         ; 48 frames in the air
        sta aTm,x
        lda tx                          ; speed = distance / 48, near enough * 5 / 256
        sec
        sbc #6
        sec
        sbc aX,x
        jsr by48
        sta aDXl,x
        tya
        sta aDXh,x
        lda ty
        sec
        sbc #11
        sec
        sbc aY,x
        jsr by48
        sta aDYl,x
        tya
        sta aDYh,x
        lda #SFX_FUSE
        jsr sfx
_no     ldx i1
        rts
by48    php                             ; signed A (sign = borrow) * 5.33 -> Y:A
        sta t0
        ldy #0
        plp
        bcs +
        ldy #$ff
+       sty t1
        sta t4
        sty t5
        asl t0
        rol t1
        asl t0
        rol t1                          ; * 4
        lda t0
        clc
        adc t4
        sta t0
        lda t1
        adc t5
        tay                             ; * 5
        lda t0
        rts

do_stick
        lda frame
        lsr
        lsr
        and #1
        clc
        adc #SP_dyn1
        sta aF,x
        dec aTm,x
        bne _x
        lda #T_BOOM
        jsr act_type
        jsr stop
        lda #20
        sta aTm,x
        lda #SFX_BOOM
        jsr sfx
_x      jmp act_next

do_boom dec aTm,x
        beq _gone
        lda aTm,x
        lsr
        lsr
        tay
        lda boomim,y
        sta aF,x
        cpy #2
        bcs _x
        lda #0                          ; the last wisps are harmless
        sta aG,x
_x      jmp act_next
_gone   lda #0
        sta aT,x
        jmp act_next
boomim  .byte SP_boom4, SP_boom3, SP_boom3, SP_boom2, SP_boom2, SP_boom1

do_dust dec aTm,x
        bne +
        lda #0
        sta aT,x
+       jmp act_next

do_sniper
        lda aS,x
        beq _hid
        dec aTm,x
        beq _down
        lda aTm,x
        cmp #30
        bne _look
        jsr act_shoot
        ldx i1
_look   jsr target
        ldy #SP_sniper_e
        lda tx
        cmp aX,x
        bcs +
        iny
+       tya
        sta aF,x
        lda #SHOOT
        sta aG,x
        jmp act_next
_down   lda #0
        sta aS,x
        lda #SP_sniper_hide
        sta aF,x
        jsr rnd
        and #31
        adc #40
        sta aTm,x
_hid    lda #0
        sta aG,x
        lda aY,x
        cmp #235
        bcs _x
        cmp #180
        bcs _x                          ; too late to bother
        lda aTm,x
        beq _up
        dec aTm,x
        bne _x
_up     inc aS,x
        lda #62
        sta aTm,x
_x      jmp act_next

do_barrel
        lda aS,x
        bne _awake
        jsr target                      ; asleep until he is close
        lda ty
        sec
        sbc aY,x
        bcc _wake
        cmp #96
        bcs _x
_wake   lda aY,x
        cmp #60
        bcc _x
        inc aS,x
        lda #40
        sta aTm,x
_x      jmp act_next
_awake  cmp #1
        bne _walk
        lda #SP_barrel_peek
        sta aF,x
        lda #SHOOT+DEADLY
        sta aG,x
        dec aTm,x
        bne _x
        jsr act_shoot
        ldx i1
        inc aS,x
        lda #60
        sta aTm,x
        jsr target
        lda tx                          ; tiptoe toward him
        cmp aX,x
        lda #0
        ldy #90
        bcs +
        lda #$ff
        ldy #<-90
+       sta aDXh,x
        tya
        sta aDXl,x
        bne _x
_walk   lda frame
        lsr
        lsr
        lsr
        and #1
        beq +
        lda #SP_barrel_walk-SP_barrel
+       clc
        adc #SP_barrel
        sta aF,x
        lda #SHOOT+DEADLY+TOUGH
        sta aG,x
        dec aTm,x
        bne _x
        jsr stop
        lda #1
        sta aS,x
        lda #40
        sta aTm,x
        jmp act_next

do_snake
        inc aTm,x
        lda aTm,x
        and #31
        cmp #16
        lda #0
        ldy #70
        bcc +
        lda #$ff
        ldy #<-40
+       sta aDYh,x
        tya
        sta aDYl,x
        ldy #SP_snake1
        lda aDXh,x
        bpl +
        ldy #SP_snake_m1
+       sty t0
        lda aTm,x
        lsr
        lsr
        lsr
        and #1
        clc
        adc t0
        sta aF,x
        jmp act_next

do_vult inc aTm,x
        lda aTm,x
        lsr
        lsr
        lsr
        and #1
        clc
        adc #SP_vulture1
        sta aF,x
        lda aS,x
        bne _x
        jsr target
        lda tx
        sec
        sbc aX,x
        bcs +
        eor #$ff
+       cmp #14                         ; right above him: dive
        bcs _x
        inc aS,x
        lda #<560
        sta aDYl,x
        lda #>560
        sta aDYh,x
        lda #SFX_SCREECH
        jsr sfx
        ldx i1
_x      jmp act_next

do_weed lda frame
        lsr
        lsr
        and #1
        clc
        adc #SP_weed1
        sta aF,x
        inc aTm,x                       ; bounce
        lda aTm,x
        and #31
        cmp #16
        lda #1
        ldy #80
        bcc +
        lda #$ff
        ldy #40
+       sta aDYh,x
        tya
        sta aDYl,x
        jmp act_next

do_bull lda frame
        lsr
        lsr
        and #1
        clc
        adc #SP_bull1
        sta aF,x
        jsr target                      ; steers, badly
        lda tx
        sec
        sbc #6
        cmp aX,x
        lda #0
        ldy #60
        bcs +
        lda #$ff
        ldy #<-60
+       sta aDXh,x
        tya
        sta aDXl,x
        jmp act_next

do_lady lda frame
        lsr
        lsr
        lsr
        and #1
        sta t0
        ldy #SP_lady1
        lda aDXh,x
        bpl +
        ldy #SP_lady_m1
+       tya
        clc
        adc t0
        sta aF,x
do_gift jmp act_next

do_pts  dec aTm,x
        bne +
        lda #0
        sta aT,x
+       jmp act_next

do_dying
        dec aTm,x
        beq _end
        lda aTm,x
        cmp #22
        bcs +
        lda #SP_bandit_die2
        sta aF,x
        jsr stop
+       jmp act_next
_end    lda aP,x                        ; was he carrying something?
        bmi _drop
        lda #0
        sta aT,x
        jmp act_next
_drop   and #$40
        beq +
        lda #T_COFFEE
        .byte $2c
+       lda #T_GIFT
        jsr act_type
        jmp act_next

do_hat  dec aTm,x
        bne +
        lda #0
        sta aT,x
+       jmp act_next

; ---- presents, thrown ---------------------------------------------------------
do_bomb lda frame
        lsr
        lsr
        and #1
        tay
        lda _c,y
        sta aC,x
        dec aTm,x
        bne _x
        lda #T_BOOM
        jsr act_type
        jsr stop
        lda #20
        sta aTm,x
        lda #SFX_BOOM
        jsr sfx
_x      jmp act_next
_c      .byte 2,7

; ---- Rick Ralton, three colours of trouble --------------------------------------
do_boss lda #2
        sta hold                        ; the road waits
        sta bossact
        inc bossT
        lda aS,x
        beq _enter
        cmp #9
        bne _fight
        ; going down
        lda bossT
        and #7
        bne +
        jsr _pop
+       dec aTm,x
        bne _parts
        lda #0
        sta aT,x
        sta bossact
        sta hold
        ldy #5
        lda #255
-       sta vsY+2+NACT,y
        dey
        bpl -
        jmp act_next
_enter  lda aY,x
        cmp #64
        bcs +
        lda bossT
        lsr
        bcs _parts
        inc aY,x
        bne _parts
+       inc aS,x
        lda #MSG_BOSS
        jsr hud_msg
        lda #SFX_BELL
        jsr sfx
        lda #<150
        sta aDXl,x
        lda #>150
        sta aDXh,x
_fight  lda aX,x                        ; patrol
        cmp #126
        bcc +
        lda #$ff
        sta aDXh,x
        lda #<-150
        sta aDXl,x
        bne _act
+       cmp #34
        bcs _act
        lda #0
        sta aDXh,x
        lda #150
        sta aDXl,x
_act    lda bossT
        and #63
        cmp #20
        beq _throw
        cmp #52
        beq _shoot
        cmp #58
        bne _parts
        lda aH,x                        ; worse when he is losing
        cmp #BOSSHP/2
        bcs _parts
_shoot  jsr act_shoot
        jmp _parts
_throw  jsr _drop
_parts  ldx i1
        ldy #5                          ; the rest of him: right half, sleigh, "reindeer"
-       lda aX,x
        clc
        adc _px,y
        sta vsX+2+NACT,y
        lda aXl,x
        sta vsXl+2+NACT,y
        lda aY,x
        clc
        adc _py,y
        sta vsY+2+NACT,y
        lda _pi,y
        cpy #4
        bcc +
        sta t0
        lda bossT
        lsr
        lsr
        lsr
        and #1
        clc
        adc t0
+       sta vsP+2+NACT,y
        lda _pc,y
        sta vsC+2+NACT,y
        dey
        bpl -
        lda #1
        ldy sfxon                       ; blinks while the hit still rings
        cpy #SFX_HIT
        bne +
        lda #7
        sta vsC+2+NACT+1
        sta vsC+2+NACT+2
+       sta aC,x
        sta vsC+2+NACT
        jmp act_next
_px     .byte 12, 0,12, 0,  <-11, 23
_py     .byte 0, 21,21, 0,  28, 28
_pi     .byte SP_boss_tr, SP_boss_bl, SP_boss_br, SP_boss_tl, SP_deer1, SP_deer1
_pc     .byte 1, 2, 2, 1, 9, 9
_drop   lda aX,x
        sta t2
        lda aY,x
        sta t3
        jsr act_new
        bcs +
        lda t2
        clc
        adc #6
        sta aX,x
        lda t3
        clc
        adc #30
        sta aY,x
        lda #T_BOMB
        jsr act_type
        lda #>400
        sta aDYh,x
        lda #<400
        sta aDYl,x
        jsr rnd
        and #31
        adc #46
        sta aTm,x
        lda #SFX_FUSE
        jsr sfx
+       ldx i1
        rts
_pop    lda aX,x
        sta t2
        lda aY,x
        sta t3
        jsr act_new
        bcs +
        jsr rnd
        and #15
        adc t2
        sta aX,x
        jsr rnd
        and #31
        adc t3
        sta aY,x
        lda #T_BOOM
        jsr act_type
        lda #0
        sta aG,x
        lda #20
        sta aTm,x
        lda #SFX_BOOM
        jsr sfx
+       ldx i1
        rts

; ============================================================================
;  Who hit whom
; ============================================================================
collide
        ; --- our bullets against them. Half of the bullets each frame.
        lda frame
        and #1
        tay
_b      lda bOn,y
        beq _nb
        bmi _nb
        ldx #NACT-1
_a      lda aT,x
        beq _na
        lda aG,x
        and #SHOOT
        beq _na
        lda aT,x
        cmp #T_BOSS
        beq _big
        lda bX,y
        sec
        sbc aX,x
        cmp #12
        bcs _na
        lda bY,y
        sec
        sbc aY,x
        cmp #21
        bcs _na
_hit    lda #0
        sta bOn,y
        sty i2
        ldy #0                          ; who fired it?
        lda i2
        cmp #3
        bcc +
        iny
+       sty tc
        jsr act_hit
        ldy i2
        jmp _nb
_na     dex
        bpl _a
_nb     iny
        iny
        cpy #6
        bcc _b
        bcs _bodies
_big    lda bX,y
        sec
        sbc aX,x
        cmp #24
        bcs _na
        lda bY,y
        sec
        sbc aY,x
        cmp #38
        bcs _na
        bcc _hit
_bodies
        ; --- "Beide Gesetzeshueter sollten aber aufpassen" - mind your colleague
        lda pS
        and pS+1
        cmp #1
        bne _them
        ldx #0                          ; X = who might get hit, Y = the other one's bullets
        ldy #5
_m      lda bOn,y
        beq _mn
        bmi _mn
        lda bX,y
        sec
        sbc pX,x
        cmp #12
        bcs _mn
        lda bY,y
        sec
        sbc pY,x
        cmp #20
        bcs _mn
        lda #0
        sta bOn,y
        lda pY,x                        ; no blood, but it hurts
        adc #5
        cmp #192
        bcs +
        sta pY,x
+       lda #MSG_WATCH
        jsr hud_msg
        lda #SFX_HIT
        jsr sfx
_mn     dey
        cpy #2
        bne +
        ldx #1
+       tya
        bpl _m
_them   ; --- their bullets and bodies against us
        ldx #1
_p      lda pS,x
        cmp #1
        beq +
        jmp _np
+       stx i0
        lda pX,x
        clc
        adc #3
        sta tx                          ; a slimmer target than he looks
        lda pY,x
        clc
        adc #4
        sta ty
        ldy #6
-       lda bOn,y
        beq +
        bmi +
        lda bX,y
        sec
        sbc tx
        cmp #6
        bcs +
        lda bY,y
        sec
        sbc ty
        cmp #13
        bcs +
        lda pInv,x
        bne +
        lda #0
        sta bOn,y
        jsr pl_die
        ldx i0
        jmp _np
+       iny
        cpy #NBUL
        bne -
        ldy #NACT-1
_c      lda aT,y
        beq _nc
        lda aG,y
        and #DEADLY+PICK
        beq _nc
        lda aX,y
        sec
        sbc pX,x
        clc
        adc #8
        cmp #17
        bcs _nc
        lda aY,y
        sec
        sbc pY,x
        clc
        adc #13
        cmp #27
        bcs _nc
        lda aG,y
        and #PICK
        bne _take
        lda pInv,x
        bne _nc
        jsr pl_die
        ldx i0
        jmp _nc
_take   sty i2
        jsr pickup
        ldy i2
        ldx i0
_nc     dey
        bpl _c
_np     dex
        bmi +
        jmp _p
+       rts

; actor X was shot by player tc
act_hit lda aG,x
        and #TOUGH
        beq +
        lda #SFX_RICO
        jmp sfx
+       dec aH,x
        beq _dead
        lda #SFX_HIT
        jmp sfx
_dead   lda aT,x
        cmp #T_LADY
        bne +
        jmp _lady
+       cmp #T_BOSS
        beq _boss
        stx i1
        tay
        lda sc1,y
        sta t1
        lda #0
        sta t0
        ldx tc
        jsr score
        ldx i1
        ldy aT,x
        lda #SFX_KILL
        jsr sfx
        ldx i1
        lda aT,x
        cmp #T_BARREL
        beq _boom
        cmp #T_SNAKE
        bcs _boom
        lda aC,x
        pha
        lda aP,x
        pha
        lda #T_DYING
        jsr act_type
        pla
        sta aP,x
        pla
        sta aC,x
        jsr stop
        lda #$fe                        ; knocked back
        sta aDYh,x
        lda #$c0
        sta aDYl,x
        lda #34
        sta aTm,x
        rts
_boom   lda #T_DYING
        jsr act_type
        lda #SP_boom3
        sta aF,x
        jsr stop
        lda #23
        sta aTm,x
        rts
_boss   jsr stop
        lda #9                          ; the sleigh has had it
        sta aS,x
        lda #100
        sta aTm,x
        lda #0
        sta aG,x
        ldx tc
        lda #$50
        sta t1
        lda #0
        sta t0
        jmp score
_lady   lda #2                          ; the log stops the bullet. She is not amused.
        sta aH,x
        stx i1
        ldx tc
        lda pSc1,x
        sec
        sed
        sbc #$05
        cld
        bcc +
        sta pSc1,x
+       inc hudreq
        lda #MSG_LADY
        jsr hud_msg
        lda #SFX_RICO
        jmp sfx
sc1     .byte 0,5,5,5,5,0,0,2,2,1,$10,0,0,0,0,0,0,0,0,$50,1      ; hundreds of points

; player X takes thing Y
pickup  lda aT,y
        cmp #T_COFFEE
        beq _cof
        sed
        lda gifts
        clc
        adc #1
        sta gifts
        cld
        lda #$02
        sta t1
        lda #$50
        sta t0
        sty i2
        jsr score
        ldy i2
        lda #SP_pts250
        sta aF,y
        lda #SFX_GIFT
        bne _pop
_cof    lda #150
        sta pCaf,x
        lda #MSG_COFFEE
        jsr hud_msg
        lda #SP_pts1k
        sta aF,y
        lda #$10
        sta t1
        lda #0
        sta t0
        jsr score
        lda #SFX_COFFEE
_pop    ldy i2
        jsr sfx
        ldy i2
        lda #T_PTS
        sta aT,y
        lda #0
        sta aG,y
        lda #1
        sta aC,y
        lda #30
        sta aTm,y
        lda #$ff
        sta aDYh,y
        rts

; ---- scripts: map row, type, x (2-pixel units), parameter -------------------
;  parameter: frames to run; +$80 carries a present, +$c0 carries coffee
ev1     .binary "../build/gen/ev1.bin"
ev2     .binary "../build/gen/ev2.bin"
ev3     .binary "../build/gen/ev3.bin"
