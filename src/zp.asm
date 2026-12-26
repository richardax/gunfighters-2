; ---- zero page and other variables ----------------------------------------
        .virtual $02
t0      .byte ?
t1      .byte ?
t2      .byte ?
t3      .byte ?
t4      .byte ?
t5      .byte ?
p0      .word ?
p1      .word ?
p2      .word ?                         ; text
mp      .word ?                         ; map stream
rp      .word ?
rq      .word ?
tp      .word ?
ba      .word ?                         ; bullets
bs      .word ?
bd      .word ?
cnt     .byte ?
tn      .byte ?
tc      .byte ?
seed    .word ?
ntsc    .byte ?
frame   .byte ?
frflag  .byte ?
busyend .byte ?
level   .byte ?
; scrolling
ysc     .byte ?                         ; fine scroll 0-7
ytop    .byte ?                         ; raster line of screen row 0
ncoarse .byte ?                         ; map row shown on the bottom screen row
mrow    .byte ?                         ; next map row to decode
nrows   .byte ?                         ; rows in this level
scfrac  .byte ?
scspeed .byte ?
didscr  .byte ?                         ; 1 = the street moved this frame
flipreq .byte ?
front   .byte ?                         ; $d018 value of the visible screen
fronthi .byte ?                         ; its page
backhi  .byte ?
lgchi   .byte ?                         ; the screen the game logic looks at
bbrow   .byte ?
rowdue  .byte ?
tm      .byte ?
atend   .byte ?
; interrupts
v_d011  .byte ?
v_d018  .byte ?
v_bg    .byte ?
i_ysc   .byte ?
edge    .byte ?, ?                      ; ruler readings for the edge of the panel
mxcur   .byte ?                         ; 0 or 32: list the beam is using
mxnew   .byte ?
mx_i    .byte ?
mxtmp   .byte ?
mxd010  .byte ?
mxk     .byte ?
; input
joy     .byte ?, ?
; events
evp     .word ?
actfree .byte ?
hudreq  .byte ?
hold    .byte ?                         ; >0: street stands still
gifts   .byte ?                         ; BCD
extra   .byte ?, ?                      ; next bonus life at (BCD, ten thousands)
vsn     .byte ?
i0      .byte ?
i1      .byte ?
i2      .byte ?
tx      .byte ?                         ; aim target
ty      .byte ?
overT   .byte ?                         ; countdown to game over
clearT  .byte ?                         ; countdown to the duel
patien  .byte ?
msgT    .byte ?
bossact .byte ?
bossT   .byte ?
scene   .byte ?                         ; 0 title 1 telegram 2 street 3 duel 4 ending (for the page around the game)
zpend
        .endv
        .cerror zpend > $100, "zero page full"

        .virtual $0200
mxY     .fill 64
mxX     .fill 64
mxMsb   .fill 64
mxPtr   .fill 64
mxCol   .fill 64
mxLine  .fill 64
mxEn    .fill 33                        ; [0] and [32]
vsY     .fill NVS
vsX     .fill NVS
vsXl    .fill NVS
vsP     .fill NVS
vsC     .fill NVS
ord     .fill NVS
curcol  .fill 40
; actors
aT      .fill NACT                      ; type, 0 = free
aX      .fill NACT                      ; x in 2-pixel units (sprite coordinates)
aXl     .fill NACT
aY      .fill NACT
aYl     .fill NACT
aDXh    .fill NACT
aDXl    .fill NACT
aDYh    .fill NACT
aDYl    .fill NACT
aS      .fill NACT                      ; state
aTm     .fill NACT                      ; timer
aP      .fill NACT                      ; parameter
aH      .fill NACT                      ; hit points
aF      .fill NACT                      ; sprite image
aC      .fill NACT                      ; colour
aG      .fill NACT                      ; flags: 1 shootable, 2 deadly to touch, 4 pick-up, 8 bulletproof
; bullets
bOn     .fill NBUL
bX      .fill NBUL
bXl     .fill NBUL
bY      .fill NBUL
bYl     .fill NBUL
bDXh    .fill NBUL
bDXl    .fill NBUL
bDYh    .fill NBUL
bDYl    .fill NBUL
bDr     .fill NBUL                      ; 1 = is on the screen now
bAl     .fill NBUL
bAh     .fill NBUL
bSv     .fill NBUL
; players
pS      .fill 2                         ; 0 absent, 1 alive, 2 dying, 3 gone
pX      .fill 2
pXl     .fill 2
pY      .fill 2
pYl     .fill 2
pTm     .fill 2
pInv    .fill 2                         ; blinking after a new life
pDir    .fill 2                         ; 0 W, 1 NW, 2 N, 3 NE, 4 E
pFire   .fill 2                         ; cool-down
pHeld   .fill 2
pLives  .fill 2
pCaf    .fill 2                         ; caffeine
pSc0    .fill 2                         ; score, BCD
pSc1    .fill 2
pSc2    .fill 2
pNext   .fill 2                         ; ten-thousands digit that earns the next life
pAnim   .fill 2
varend
        .endv
        .cerror varend > $0800, "variables overflow"
