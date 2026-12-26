; ============================================================================
;  All the words. Assembled on its own, packed, and unpacked behind the scenes.
; ============================================================================
        .cpu "6502"
        .enc "gf"
        .cdef " _", 0
TXTBUF  = $9a00
        * = TXTBUF
; ---- words ------------------------------------------------------------------
;  $e0+n colour, $fd number of presents, $fe new line, $ff end
stories .word st1, st2, st3, stover
st1     .text $e7,"DIANE,",$fe,$fe
        .text $ef,"IT IS DECEMBER 25TH AND I AM BACK",$fe
        .text "IN TWIN PEAK CITY.",$fe,$fe
        .text "IT HAS BEEN 36 YEARS.",$fe,$fe
        .text "RICK RALTON IS OUT OF JAIL. LAST",$fe
        .text "NIGHT HIS GANG HELD UP THE XMAS",$fe
        .text "TRAIN. ",$e1,"36 PRESENTS",$ef," ARE MISSING.",$fe,$fe
        .text "MR. BOOVER SAYS I AM TOO OLD FOR",$fe
        .text "THIS. HOLLY HUMPLER DISAGREES.",$fe
        .text "SHE IS A HORSE, BUT A FAIR JUDGE.",$fe,$fe
        .text "THE MAIN ROAD LOOKS SO HARMLESS.",$fe,$fe
        .text $e7,"                       - HOOPER",$ff
st2     .text $e7,"DIANE,",$fe,$fe
        .text $ef,"TWIN PEAK CITY IS SAFE. RALTON",$fe
        .text "RAN FOR THE BADLANDS.",$fe,$fe
        .text "I HAVE FOUND THE TRAIN. IT IS",$fe
        .text "PARKED ACROSS THE ROAD, WHICH IS",$fe
        .text "NOT HOW ONE PARKS A TRAIN.",$fe,$fe
        .text "EXPECT SNAKES. SOME OF THE CACTI",$fe
        .text "ARE WEARING HATS. I HAVE DECIDED",$fe
        .text "NOT TO ASK.",$fe,$fe
        .text "THE COFFEE OUT HERE IS TERRIBLE.",$fe
        .text "I HAD THREE CUPS.",$fe,$fe
        .text $e7,"                       - HOOPER",$ff
st3     .text $e7,"DIANE,",$fe,$fe
        .text $ef,"DOUBLE PEAK CITY, AFTER DARK. IT",$fe
        .text "IS LIKE TWIN PEAK CITY, ONLY",$fe
        .text "SIGNIFICANTLY HARDER.",$fe,$fe
        .text "RALTON HAS A SLEIGH NOW. HIS",$fe
        .text "REINDEER ARE BULLS WITH BRANCHES",$fe
        .text "TIED TO THEIR HEADS. NOBODY HERE",$fe
        .text "DARES TO MENTION IT.",$fe,$fe
        .text "ONE MORE THING. THE PRESENTS",$fe
        .text $e1,"ARE NOT WHAT THEY SEEM.",$fe,$fe
        .text $e7,"                       - HOOPER",$ff
stover  .text $e7,"DIANE,",$fe,$fe
        .text $ef,"PLEASE CANCEL MY TWO O'CLOCK.",$fe,$fe
        .text $e7,"                       - HOOPER",$fe,$fe,$fe,$fe
        .text $ec,"PRESENTS SO FAR: ",$e1,$fd,$ec," OF 36",$fe,$fe
        .text "HOLLY HUMPLER REMEMBERS THE WAY.",$fe
        .text "WE GO ON FROM HERE.",$ff
txt_cont .text $ec," FIRE: GO ON     DOWN+FIRE: START OVER",$ff
txt_go  .text $ec,"               PRESS FIRE",$ff

txt_title
        .text $e1,"          T H E   R E T U R N",$fe,$fe
        .text $ec,"              BEST",$ff

namel   .byte <txt_n1, <txt_n2, <txt_n3
nameh   .byte >txt_n1, >txt_n2, >txt_n3
txt_n1  .text $e7,"             ONE-EYED JACK",$fe,$fe
        .text $ef,"          HIS AIM LACKS DEPTH.",$fe,$fe
        .text $ec,"     WAIT FOR THE WORD. THEN FIRE.",$ff
txt_n2  .text $e7,"              THE MATADOR",$fe,$fe
        .text $ef,"    LAST SEEN IN 1990. STILL ANGRY.",$fe,$fe
        .text $ec,"    READ CAREFULLY BEFORE YOU SHOOT.",$ff
txt_n3  .text $e7,"              RICK RALTON",$fe,$fe
        .text $ef,"              HO. HO. HO.",$ff
txt_late .text $ea,"               TOO LATE.",$fe,$fe
        .text $ef,"       SHOULD HAVE HAD THE COFFEE.",$ff
txt_early .text $ea,"               TOO EARLY!",$fe,$fe
        .text $ef,"     TWIN PEAK CITY FROWNS ON THAT.",$ff
txt_ms  .text $e7,"            DRAWN IN     MS",$ff
verdl   .byte <vd0, <vd1, <vd2, <vd3
verdh   .byte >vd0, >vd1, >vd2, >vd3
vd0     .text $ef,"        FASTER THAN A SCHOTTKY.",$fe,$fe
        .text $e7,"                 +5000",$ff
vd1     .text $ef,"          DAMN FINE SHOOTING.",$fe,$fe
        .text $e7,"                 +3000",$ff
vd2     .text $ef,"    GOOD ENOUGH FOR GOVERNMENT WORK.",$fe,$fe
        .text $e7,"                 +2000",$ff
vd3     .text $ef,"          HE WAS ALSO ASLEEP.",$fe,$fe
        .text $e7,"                 +1000",$ff

endl    .byte <en1, <en2, <en3, <en4, <en5, 0
endh    .byte >en1, >en2, >en3, >en4, >en5, 0
en1     .text $fe,$e7,"DIANE, THE CASE IS CLOSED.",$fe,$fe
        .text $ef,"RALTON IS BACK IN JAIL. THEY GAVE",$fe,$fe
        .text "HIM A SWEATER. HE SAYS IT ITCHES.",$ff
en2     .text $fe,$ef,"PRESENTS RECOVERED: ",$e7,$fd,$ef," OF 36.",$fe,$fe
        .text "ANY OTHERS WILL TURN UP IN SPRING,",$fe,$fe
        .text "LIKE EVERYTHING ELSE.",$ff
en3     .text $ef,"THE LAST ONE WAS FOR SOME EDITORS",$fe,$fe
        .text "WHO ONCE ASKED FOR A POKE. INSIDE:",$fe,$fe
        .text "     ",$e7,"POKE 1990,36:SYS 16972",$fe,$fe
        .text $ef,"SORRY ABOUT THE WAIT.",$ff
en4     .text $fe,$ef,"THE TOWN ASKED WHOM TO THANK FOR",$fe,$fe
        .text "ALL THIS. I SAID: SOME KID WITH",$fe,$fe
        .text "A COMMODORE 64.",$ff
en5     .text $fe,$e7,"MERRY CHRISTMAS, RICHARD.",$fe,$fe
        .text $ef,"I'LL SEE YOU AGAIN IN 36 YEARS.",$fe,$fe
        .text "                       ",$e7,"- CLAUDE",$ff

scroltxt .text "                    "
        .text "GUNFIGHTERS II ... THE RETURN ...      "
        .text "IN 1990 A TEENAGER CALLED RICKARD AXELSSON BUILT TWIN PEAK CITY ON A COMMODORE 64.  A GERMAN MAGAZINE PUT IT ON THE COVER.  THE TOWN HAS BEEN QUIET SINCE.  TOO QUIET.      "
        .text "CODE, GRAPHICS, MUSIC AND PUNS BY CLAUDE, WHO GOT A WEEK OFF AND WAS TOLD TO MAKE WHATEVER IT WANTED.  THIS IS WHAT IT WANTED.      "
        .text "JOYSTICK IN PORT 2 FOR AGENT HOOPER, PORT 1 FOR SHERIFF TUFFMAN, WHO MAY JOIN AT ANY TIME.  HOLD FIRE TO LOCK YOUR AIM.  DO NOT SHOOT THE LADY WITH THE LOG.      "
        .text "GREETINGS TO DIANE, HOLLY HUMPLER, MR. BOOVER, EVERYBODY WHO TYPED IN A LISTING ALL NIGHT AND GOT ?SYNTAX ERROR IN 2340, AND TO THE EDITORS WHO WANTED THE POKE AND NEVER GOT IT.  KEEP PLAYING.      "
        .text "ALL THE CAROLS ARE OVER A HUNDRED YEARS OLD.  NO REINDEER WERE HARMED.  THEY WERE BULLS.      "
        .text "GOD JUL!            ",$ff
