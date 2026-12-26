; ============================================================================
;  Three voices, a wavetable per instrument, vibrato, pulse sweeps.
;  Sound effects borrow voice 3 and give it back.
; ============================================================================
        .include "../build/gen/music.inc"

        .virtual $0790
mOl     .fill 3                         ; order list
mOh     .fill 3
mOi     .fill 3
mPi     .fill 3                         ; pattern number, position in it
mPp     .fill 3
mTr     .fill 3
mLen    .fill 3
mCnt    .fill 3
mIns    .fill 3
mNote   .fill 3
mWt     .fill 3
mGate   .fill 3
mFl     .fill 3
mFh     .fill 3
mPl     .fill 3
mPh     .fill 3
mVd     .fill 3
mVp     .fill 3
mOn     .fill 1
mSpd    .fill 1
mTick   .fill 1
mSkip   .fill 1
sfxreq  .fill 1
sfxcur  .fill 1
sfxi    .fill 1
sfxon   .fill 1
muswant .fill 1
musend
        .endv
        .cerror musend > $0800, "music variables"

sidoff  .byte 0,7,14
; equal temperament for a PAL clock, C0 up
fql     .for i := 0, i < 96, i += 1
        .byte <int(16.3515978*2.0**(i/12.0)*16777216/985248+.5)
        .next
fqh     .for i := 0, i < 96, i += 1
        .byte >int(16.3515978*2.0**(i/12.0)*16777216/985248+.5)
        .next

mus_tune                                ; NTSC machines run 3.8% fast: retune the table once
        lda ntsc
        beq _x
        lda tuned
        bne _x
        inc tuned
        ldx #95
-       lda fqh,x                       ; f - f/32 - f/256 - f/1024
        sta t1
        lda fql,x
        sta t0
        lda #0
        sta t3
        lda fqh,x
        sta t2                          ; t3:t2 = f/256
        jsr _sub
        lsr t2
        lsr t2
        jsr _sub                        ; f/1024
        lda fqh,x
        sta t3
        lda fql,x
        sta t2
        ldy #5
_s      lsr t3
        ror t2
        dey
        bne _s
        jsr _sub                        ; f/32
        lda t0
        sta fql,x
        lda t1
        sta fqh,x
        dex
        bpl -
_x      rts
_sub    lda t0
        sec
        sbc t2
        sta t0
        lda t1
        sbc t3
        sta t1
        rts
tuned   .byte 0

mus_play                                ; song number in A. call with interrupts running or not
        php
        sei
        tax
        lda sospd,x
        sta mSpd
        lda sol0,x
        sta mOl
        lda soh0,x
        sta mOh
        lda sol1,x
        sta mOl+1
        lda soh1,x
        sta mOh+1
        lda sol2,x
        sta mOl+2
        lda soh2,x
        sta mOh+2
        ldx #2
-       lda #0
        sta mOi,x
        sta mTr,x
        sta mGate,x
        sta mIns,x
        sta mWt,x
        lda #1
        sta mCnt,x
        jsr nextpat
        dex
        bpl -
        lda #1
        sta mTick
        sta mOn
        lda #6
        sta mSkip
        ldx #$18
        lda #0
-       sta $d400,x
        dex
        bpl -
        lda #$0f
        sta $d418
        plp
        rts

mus_stop
        lda #0
        sta mOn
        sta sfxon
        sta sfxreq
        ldx #$17
-       sta $d400,x
        dex
        bpl -
        rts

nextpat lda mOl,x                       ; next entry of voice X's order list
        sta _r+1
        lda mOh,x
        sta _r+2
_again  ldy mOi,x
_r      lda $ffff,y
        inc mOi,x
        cmp #$fe
        bcs _ctl
        cmp #$80
        bcc _pat
        sbc #$a0                        ; transpose
        sta mTr,x
        jmp _again
_ctl    bne _halt
        iny                             ; loop
        lda _r+1
        sta _q+1
        lda _r+2
        sta _q+2
_q      lda $ffff,y
        sta mOi,x
        jmp _again
_halt   lda #$ff                        ; voice is done
_pat    sta mPi,x
        lda #0
        sta mPp,x
        rts

; ---- once per frame ---------------------------------------------------------
sound   lda mOn
        bne +
        jmp _fx
+       lda ntsc                        ; 60 Hz: sit out every sixth call
        beq +
        dec mSkip
        bne +
        lda #6
        sta mSkip
        jmp _fx
+       dec mTick
        bne _hold
        lda mSpd
        sta mTick
        ldx #2
-       dec mCnt,x
        bne +
        jsr fetch
+       dex
        bpl -
_hold   ldx #2
-       jsr voice
        dex
        bpl -
_fx     jmp sfx_run

fetch   ldy mPi,x
        cpy #$ff
        bne +
        lda #0                          ; silent for good
        sta mGate,x
        lda #255
        sta mCnt,x
        rts
+       lda ptl,y
        sta _r+1
        lda pth,y
        sta _r+2
        ldy mPp,x
_ev
_r      lda $ffff,y
        iny
        cmp #$60
        bcc _note
        beq _rest
        cmp #$62
        bcc _tie
        cmp #$a0
        bcc _len
        cmp #$ff
        beq _end
        and #$1f
        sta mIns,x
        bpl _ev
_len    and #$1f
        clc
        adc #1
        sta mLen,x
        bne _ev
_end    jsr nextpat
        jmp fetch
_rest   lda #0
        sta mGate,x
        beq _tie
_note   clc
        adc mTr,x
        sta mNote,x
        tya
        pha
        ldy mIns,x
        lda in_wt,y
        sta mWt,x
        lda in_pl,y
        sta mPl,x
        lda in_ph,y
        sta mPh,x
        lda in_vd,y
        sta mVd,x
        lda #0
        sta mVp,x
        lda #$ff
        sta mGate,x
        cpx #2                          ; voice 3 on loan to the effects department?
        bne +
        lda sfxon
        bne ++
+       lda in_ad,y
        pha
        lda in_sr,y
        ldy sidoff,x
        sta $d406,y
        pla
        sta $d405,y
+       pla
        tay
_tie    lda mLen,x
        sta mCnt,x
        tya
        sta mPp,x
        rts

voice   lda mGate,x                     ; rests stay closed
        beq _wave
        lda mCnt,x                      ; let go a little before the next note
        cmp #1
        bne _wave
        ldy mIns,x
        lda in_ct,y
        cmp mTick
        bcc _wave
        lda #$fe
        sta mGate,x
_wave   ldy mWt,x
        lda wtw,y
        cmp #$ff
        bne +
        lda wtn,y
        sta mWt,x
        tay
        lda wtw,y
+       sta t_w
        lda wtn,y
        inc mWt,x
        cmp #$80
        and #$7f
        bcs +
        adc mNote,x
+       tay
        lda fql,y
        sta mFl,x
        lda fqh,y
        sta mFh,x
        ; vibrato
        ldy mIns,x
        lda in_vp,y
        beq _novib
        lda mVd,x
        beq +
        dec mVd,x
        jmp _novib
+       inc mVp,x
        lda in_vp,y
        sta t_k
        lda mFh,x
        sta t_v
        lda #0
        sta t_v+1
-       dec t_k
        beq +
        asl t_v
        rol t_v+1
        jmp -
+       lda mVp,x
        and #7
        beq _novib
        cmp #4
        beq _novib
        php
        cmp #2
        beq _full
        cmp #6
        beq _full
        lsr t_v+1
        ror t_v
_full   plp
        bcs _down
        lda mFl,x
        clc
        adc t_v
        sta mFl,x
        lda mFh,x
        adc t_v+1
        sta mFh,x
        jmp _novib
_down   lda mFl,x
        sec
        sbc t_v
        sta mFl,x
        lda mFh,x
        sbc t_v+1
        sta mFh,x
_novib  ; pulse width sweep
        lda in_ps,y
        beq _regs
        bmi _neg
        clc
        adc mPl,x
        sta mPl,x
        bcc _regs
        inc mPh,x
        jmp _regs
_neg    clc
        adc mPl,x
        sta mPl,x
        bcs _regs
        dec mPh,x
_regs   cpx #2
        bne +
        lda sfxon
        bne _x
+       ldy sidoff,x
        lda mFl,x
        sta $d400,y
        lda mFh,x
        sta $d401,y
        lda mPl,x
        sta $d402,y
        lda mPh,x
        and #15
        sta $d403,y
        lda t_w
        and mGate,x
        sta $d404,y
_x      rts
t_w     .byte 0
t_k     .byte 0
t_v     .word 0

; ============================================================================
;  Effects. A = number; higher numbers may interrupt lower ones. Keeps X and Y.
; ============================================================================
sfx     cmp sfxreq
        bcc +
        sta sfxreq
+       rts

sfx_run lda sfxreq
        beq _go
        cmp sfxon
        bcc _drop
        sta sfxon
        tax
        lda #0
        sta $d412                       ; hard stop
        lda sfa,x
        sta $d413
        lda sfs,x
        sta $d414
        lda #0
        sta $d410
        lda #8
        sta $d411
        lda sfl,x
        sta _r1+1
        sta _r2+1
        lda sfh,x
        sta _r1+2
        sta _r2+2
        lda #0
        sta sfxi
_drop   lda #0
        sta sfxreq
_go     lda sfxon
        beq _x
        ldy sfxi
_r1     lda $ffff,y
        beq _end
        sta $d412
        iny
_r2     lda $ffff,y
        sta $d40f
        lda #0
        sta $d40e
        iny
        sty sfxi
_x      rts
_end    sta sfxon
        sta $d412
        rts

SFX_ESHOT = 1
SFX_RICO = 2
SFX_SHOT = 3
SFX_HIT = 4
SFX_FUSE = 5
SFX_KILL = 6
SFX_SCREECH = 7
SFX_BOOM = 8
SFX_GIFT = 9
SFX_COFFEE = 10
SFX_LIFE = 11
SFX_BELL = 12
SFX_DIE = 13
SFX_DRAW = 14
SFX_TICK = 15
sfa     .byte 0, $07,$05,$08,$06,$0a,$09,$0a,$0c,$09,$2a,$09,$0b,$0a,$0b,$01
sfs     .byte 0, $00,$00,$00,$00,$00,$00,$00,$a9,$00,$00,$00,$00,$89,$88,$00
sfl     .byte 0, <d_es, <d_ri, <d_sh, <d_hi, <d_fu, <d_ki, <d_sc, <d_bo, <d_gi, <d_co, <d_li, <d_be, <d_di, <d_dr, <d_ti
sfh     .byte 0, >d_es, >d_ri, >d_sh, >d_hi, >d_fu, >d_ki, >d_sc, >d_bo, >d_gi, >d_co, >d_li, >d_be, >d_di, >d_dr, >d_ti
        ; waveform, frequency (high byte), one pair per frame, 0 ends
d_es    .byte $81,$50,$81,$2a,$80,$20,$80,$18,$80,$12,0
d_ri    .byte $11,$60,$11,$6c,$11,$78,$11,$88,$10,$98,$10,$a8,0
d_sh    .byte $81,$ff,$81,$60,$41,$18,$81,$34,$80,$26,$80,$1c,$80,$14,0
d_hi    .byte $81,$30,$21,$14,$20,$10,0
d_fu    .byte $81,$f0,$81,$e8,$80,$f4,$80,$e0,$80,$f8,$80,$e8,$80,$f0,$80,$e0,0
d_ki    .byte $81,$70,$21,$20,$21,$1c,$21,$18,$21,$14,$20,$11,$20,$0e,$20,$0c,0
d_sc    .byte $21,$58,$21,$64,$21,$6e,$21,$74,$21,$70,$21,$66,$20,$5a,$20,$50,$20,$48,0
d_bo    .byte $81,$20,$81,$14,$81,$10,$81,$0c,$81,$0a,$81,$09,$81,$08,$80,$07,$80,$07,$80,$06,$80,$06,$80,$05,$80,$05,$80,$04,$80,$04,$80,$03,0
d_gi    .byte $11,$22,$11,$22,$11,$2b,$11,$2b,$11,$33,$11,$33,$11,$45,$11,$45,$10,$45,$10,$45,$10,$45,0
d_co    .byte $81,$90,$81,$98,$81,$a0,$81,$a8,$81,$b0,$81,$b8,$80,$c0,$80,$c8,$10,0,$11,$2b,$11,$2b,$11,$33,$11,$33,$10,$33,$10,$33,0
d_li    .byte $41,$11,$41,$11,$41,$15,$41,$15,$41,$1a,$41,$1a,$41,$22,$41,$22,$41,$1a,$41,$1a,$41,$22,$41,$22,$40,$22,$40,$22,$40,$22,0
d_be    .byte $11,$1c,$11,$1c,$11,$1c,$11,$1c,$11,$1c,$11,$1c,$11,$1c,$11,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,$10,$1c,0
d_di    .byte $21,$20,$21,$1e,$21,$20,$21,$1c,$21,$1a,$21,$1c,$21,$18,$21,$16,$21,$18,$21,$14,$21,$12,$21,$13,$21,$0f,$21,$0d,$20,$0b,$20,$09,0
d_dr    .byte $41,$30,$41,$30,$41,$40,$41,$40,$41,$30,$41,$40,$40,$40,$40,$40,$40,$40,0
d_ti    .byte $81,$38,0
