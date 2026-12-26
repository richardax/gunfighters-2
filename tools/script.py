"""Who waits where. Rows are canvas rows (0 = far end of the street)."""
T=dict(bandit=1,sniper=2,barrel=3,dyna=4,snake=7,vult=8,weed=9,bull=10,lady=11,gift=12,coffee=13,wait=18,boss=19)
GIFT=0x80; COFFEE=0xc0
class Script:
    def __init__(s,cv): s.cv=cv; s.ev=[]; s.gifts=0
    def add(s,R,t,x,p=0):
        n=max(0,s.cv.R-21-R); s.ev.append((n,len(s.ev),T[t],int(x),p))
        if (p&0xc0)==GIFT and t!='boss' or t=='gift': s.gifts+=1
    def col(s,c): return 12+c*4
    def B(s,R,side,run=36,g=0): s.add(R,'bandit',14 if side=='L' else 152,g|run)
    def D(s,R,side,run=34,g=0): s.add(R,'dyna',14 if side=='L' else 152,g|run)
    def K(s,R,c,g=0): s.add(R,'barrel',s.col(c),g)
    def S(s,sign,*rows):
        """snipers on the edge of a named roof, rows counted from its far end"""
        for b in s.cv.blds:
            if b[5]==sign:
                side,top,h,w,bw,_=b
                for r in rows:
                    assert r<h,(sign,r,h); s.add(top+r,'sniper',4*w+8 if side=='L' else 164-4*w)
                return
        raise SystemExit('no such house: '+sign)
    def at(s,R,t,c,p=0): s.add(R,t,s.col(c),p)
    def side(s,R,t,sd,p=0): s.add(R,t,14 if sd=='L' else 152,p)
    def bytes(s):
        out=bytearray()
        for n,_,t,x,p in sorted(s.ev): out+=bytes([n,t,x,p])
        return bytes(out)+b'\xff'

def script1(cv):
    s=Script(cv); B,D,K,S,at,side=s.B,s.D,s.K,s.S,s.at,s.side
    B(227,'R',28,GIFT); B(219,'R',44); B(209,'L',30)
    S('SHERIFF',4); B(204,'R',40); K(203,20,GIFT)
    S('HOTEL',9); B(198,'L',38); S('SALOON',14,6)
    at(186,'gift',19); side(184,'weed','L'); B(181,'R',34); B(180,'L',44,GIFT)
    D(177,'R',30); S('STORE',12); S("64'ER",4); B(168,'R',46); side(166,'lady','L')
    B(159,'L',30); B(158,'R',30,GIFT); K(155,17); B(150,'R',40,COFFEE)
    S("DIANE'S",15); S("BOB'S",5); D(141,'L',44,GIFT); side(138,'weed','R'); B(134,'R',34)
    S('THEATER',17,10,3); B(128,'L',36); at(122,'bull',18); S('STABLES',13,5); K(116,20,GIFT)
    B(107,'L',34); B(106,'R',30,GIFT); B(104,'R',44); S('BATHS',15); S('LAWYER',12,4)
    D(96,'L',34); side(90,'weed','L'); side(88,'weed','R'); B(83,'L',36); B(82,'R',28); B(80,'L',46)
    at(79,'bull',16); at(74,'bull',21); S('CHURCH',19,11,3); S('JAIL',12,4); D(66,'R',34,GIFT)
    K(60,17,GIFT); K(59,22); B(55,'L',34); B(54,'R',34,GIFT); B(53,'L',46); side(50,'lady','R')
    S('TOWN',16,8); S('HALL',15,6); D(42,'L',36); D(40,'R',30,GIFT); B(33,'L',36); B(32,'R',30); B(30,'R',46,COFFEE)
    at(26,'bull',14); at(24,'bull',22); B(20,'L',34); B(19,'R',34); D(12,'L',34); B(10,'R',40); B(6,'L',44); B(4,'R',30,GIFT)
    return s
def script2(cv):
    s=Script(cv); B,D,K,S,at,side=s.B,s.D,s.K,s.S,s.at,s.side
    side(230,'snake','L'); side(224,'snake','R'); B(220,'L',50,GIFT); side(216,'vult','R'); side(212,'weed','L')
    side(208,'snake','R'); side(204,'snake','L'); B(200,'R',46); at(198,'gift',21); at(197,'gift',18)
    B(189,'L',30); B(188,'R',24,GIFT); D(187,'R',30); D(186,'L',36,GIFT); B(185,'L',50); K(184,17); at(183,'gift',29)
    side(178,'vult','L'); side(174,'vult','R'); side(170,'snake','L'); side(168,'weed','R'); B(164,'L',44,COFFEE); side(160,'snake','R')
    side(156,'vult','L'); B(152,'R',40); at(147,'bull',18); B(139,'L',46,GIFT); B(138,'R',46); K(137,20,GIFT); side(134,'lady','L')
    side(128,'snake','L'); side(126,'snake','R'); side(122,'vult','R'); B(118,'L',50); D(114,'R',46); side(108,'weed','L'); side(106,'weed','R')
    side(102,'snake','L'); side(98,'vult','L'); side(97,'vult','R'); B(94,'R',50); B(90,'L',52,GIFT); K(86,20)
    B(83,'L',36); B(82,'R',30); D(80,'L',40); B(78,'R',44); D(75,'R',34); K(74,16); K(72,24,GIFT); B(70,'L',50); side(68,'lady','R')
    side(62,'snake','L'); side(60,'snake','R'); side(58,'vult','L'); side(54,'vult','R'); B(50,'R',48,COFFEE); at(46,'bull',19)
    side(42,'weed','L'); side(40,'weed','R'); B(37,'L',52,GIFT); side(34,'snake','R'); D(30,'R',46); side(26,'snake','L'); side(24,'vult','R')
    at(20,'bull',15); at(18,'bull',21); B(14,'L',50); B(12,'R',46); D(8,'L',44); B(5,'R',50,GIFT); B(3,'L',42)
    return s
def script3(cv):
    s=Script(cv); B,D,K,S,at,side=s.B,s.D,s.K,s.S,s.at,s.side
    B(230,'L',40); B(228,'R',30,GIFT); S('DOUBLE',10,3); at(222,'bull',19); B(220,'L',34); D(216,'R',36,GIFT); S('PEAK',14,5); S('CITY',12,4)
    K(210,19); B(202,'R',36); B(200,'L',44,GIFT); at(197,'bull',16); at(196,'bull',21); D(194,'L',36); S('CASINO',12,4); S('HOTEL',9,3)
    B(186,'R',40,COFFEE); K(182,17); K(180,21,GIFT); side(176,'lady','L'); B(172,'L',36); B(170,'R',36); S('LUMBER',13,5); S('DINER',11,4)
    D(164,'R',40); D(160,'L',36,GIFT); at(154,'bull',18); B(148,'L',36); B(147,'R',34,GIFT); B(146,'L',46); S('OPERA',14,6); S('ARMORY',16,9,2)
    side(136,'weed','L'); side(134,'weed','R'); D(128,'R',36); B(120,'L',34); B(119,'R',36,GIFT); at(116,'bull',15); at(114,'bull',22); S('CANTINA',17,10,3); S('MILL',11,4)
    K(108,18,GIFT); D(102,'L',36); D(100,'R',40); B(94,'L',36,COFFEE); B(92,'R',34); B(90,'L',44); at(87,'bull',19); S("JACK'S",12,4); S('BULLS',15,8,2)
    side(80,'lady','R'); at(78,'bull',16); at(76,'bull',20); at(72,'bull',23); B(68,'L',36,GIFT); D(64,'R',36); S('RALTON',12,4); S('GANG',12,5)
    B(56,'R',40); B(54,'L',36); K(50,20,GIFT); D(46,'L',36); D(44,'R',36); B(40,'L',40); B(38,'R',36)
    s.add(16,'boss',80)
    return s
