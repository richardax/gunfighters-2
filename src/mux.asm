; ============================================================================
;  Sprite multiplexer, the thinking half: collect, sort by height, hand out
;  the eight hardware sprites. (The doing half is irq_mux.)
; ============================================================================
bit8    .byte 1,2,4,8,16,32,64,128
nbit8   .byte 254,253,251,247,239,223,191,127
enab    .byte 0,1,3,7,15,31,63,127,255

mx_init ldx #NVS-1
-       txa
        sta ord,x
        lda #255
        sta vsY,x
        dex
        bpl -
        rts

vs_build
        ldx #1
_p      ldy #255
        lda pS,x
        beq _hide
        cmp #3
        beq _hide
        lda pInv,x                      ; just back from the dead: blink
        and #4
        bne _hide
        ldy pY,x
_hide   tya
        sta vsY,x
        lda pX,x
        sta vsX,x
        lda pXl,x
        sta vsXl,x
        dex
        bpl _p
        ldx #NACT-1
_a      ldy #255
        lda aT,x
        beq +
        ldy aY,x
        cpy #235                        ; still above the screen?
        bcc +
        ldy #255
+       tya
        sta vsY+2,x
        lda aX,x
        sta vsX+2,x
        lda aXl,x
        sta vsXl+2,x
        lda aF,x
        sta vsP+2,x
        lda aC,x
        sta vsC+2,x
        dex
        bpl _a
        lda bossact
        bne +
        lda #255
        ldx #NVS-NACT-3
-       sta vsY+2+NACT,x
        dex
        bpl -
+       rts

mx_sort ldx #0
_loop   ldy ord+1,x
        lda vsY,y
        ldy ord,x
        cmp vsY,y
        bcs _skip
        stx _back+1
_swap   lda ord+1,x
        sta ord,x
        tya
        sta ord+1,x
        cpx #0
        beq _back
        dex
        ldy ord+1,x
        lda vsY,y
        ldy ord,x
        cmp vsY,y
        bcc _swap
_back   ldx #0
_skip   inx
        cpx #NVS-1
        bcc _loop

        ; --- build the beam's list in the buffer it is not using
        lda mxcur
        eor #32
        sta mxnew
        tax
        lda #0
        sta mxk
        sta mxd010
_next   ldy mxk
        cpy #NVS
        bcs _pad
        lda ord,y
        tay
        lda vsY,y
        cmp #212
        bcs _pad                        ; sorted: everything after this is off screen too
        inc mxk
        txa
        and #31
        cmp #8
        bcc _fits
        cmp #30
        bcs _pad
        lda mxY-8,x                     ; when does the beam let go of this one?
        clc
        adc #22
        cmp #54
        bcs +
        lda #54
+       sta mxLine,x
        adc #1
        cmp vsY,y
        bcs _next                       ; too late, more than eight on a line: skip it
_fits   lda vsY,y
        sta mxY,x
        lda vsXl,y
        asl
        lda vsX,y
        rol
        sta mxX,x
        stx t0
        txa
        and #7
        tax
        lda mxd010
        bcc +
        ora bit8,x
        bcs ++
+       and nbit8,x
+       sta mxd010
        ldx t0
        sta mxMsb,x
        lda vsP,y
        sta mxPtr,x
        lda vsC,y
        sta mxCol,x
        inx
        jmp _next
_pad    txa
        and #31
        cmp #8
        bcs _full
        tay
        lda enab,y
        ldy mxnew
        sta mxEn,y
_more   lda #255
        sta mxY,x
        lda mxd010
        sta mxMsb,x
        inx
        txa
        and #7
        bne _more
        lda #0
        sta mxLine,x
        rts
_full   lda #0
        sta mxLine,x
        ldy mxnew
        lda #255
        sta mxEn,y
        rts
