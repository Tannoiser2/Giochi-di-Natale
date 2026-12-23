# Disegna le 40 carte italiane (originali) in SVG; poi tools/rasterizza.mjs le trasforma in webp.
import os
OUT='/tmp/ita'; os.makedirs(OUT,exist_ok=True)
INK='#2b1300'
def denari(): 
    pet=''.join(f'<ellipse cx="50" cy="27" rx="7" ry="13" fill="#c8202f" stroke="{INK}" stroke-width="1.5" transform="rotate({a} 50 50)"/>' for a in range(0,360,45))
    return f'<circle cx="50" cy="50" r="46" fill="#f4b92e" stroke="{INK}" stroke-width="3"/><circle cx="50" cy="50" r="38" fill="#ffe07a" stroke="#a8761c" stroke-width="3"/>{pet}<circle cx="50" cy="50" r="13" fill="#2a7a4b" stroke="{INK}" stroke-width="2.5"/><circle cx="50" cy="50" r="5" fill="#ffe07a"/>'
def coppe():
    return f'''<path d="M18 12 H82 Q84 52 58 60 L56 74 Q74 78 76 92 H24 Q26 78 44 74 L42 60 Q16 52 18 12Z" fill="#c8202f" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="50" cy="13" rx="33" ry="8" fill="#f4b92e" stroke="{INK}" stroke-width="3"/><ellipse cx="50" cy="13" rx="24" ry="4.5" fill="#7a111b"/>
<path d="M21 32 Q50 46 79 32 L77 42 Q50 55 24 42Z" fill="#f4b92e" stroke="{INK}" stroke-width="2"/><rect x="40" y="62" width="20" height="8" rx="4" fill="#2a7a4b" stroke="{INK}" stroke-width="2"/><rect x="22" y="87" width="56" height="8" rx="3" fill="#f4b92e" stroke="{INK}" stroke-width="2.5"/>'''
def spade():
    return f'''<path d="M50 2 L59 14 V66 H41 V14Z" fill="#6fb0dc" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 8 V66" stroke="#e8f5ff" stroke-width="4"/>
<path d="M24 62 Q50 72 76 62 L78 72 Q50 82 22 72Z" fill="#f4b92e" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="44" y="75" width="12" height="15" fill="#c8202f" stroke="{INK}" stroke-width="2.5"/><circle cx="50" cy="93" r="6" fill="#f4b92e" stroke="{INK}" stroke-width="2.5"/>'''
def bastoni():
    return f'''<path d="M42 97 L36 40 Q28 12 48 4 Q70 2 68 24 Q68 40 59 97Z" fill="#4c9a4f" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M46 90 L42 40 Q38 18 49 11" fill="none" stroke="#9bd48c" stroke-width="4" stroke-linecap="round"/><path d="M36 44 L22 36 L34 32Z M67 34 L82 24 L66 22Z M62 66 L74 58 L64 54Z" fill="#8a5a2b" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="54" cy="24" rx="5" ry="7" fill="#8a5a2b"/><ellipse cx="51" cy="60" rx="4" ry="6" fill="#8a5a2b"/><path d="M39 78 H62 L61 86 H40Z" fill="#c8202f" stroke="{INK}" stroke-width="2"/>'''
SEMI={'d':(denari,'#a8761c','#c8202f','#f4b92e'),'c':(coppe,'#a01522','#c8202f','#f4b92e'),'s':(spade,'#1f5f8f','#2b6ea5','#d8eefc'),'b':(bastoni,'#1f5c3a','#2e7d46','#cfeac0')}
POS={1:[(160,250,190)],2:[(160,140,130),(160,360,130)],3:[(160,105,110),(160,250,110),(160,395,110)],
4:[(95,145,112),(225,145,112),(95,355,112),(225,355,112)],5:[(92,130,104),(228,130,104),(160,250,104),(92,370,104),(228,370,104)],
6:[(95,115,102),(225,115,102),(95,250,102),(225,250,102),(95,385,102),(225,385,102)],
7:[(92,110,92),(228,110,92),(92,250,92),(228,250,92),(160,180,92),(92,390,92),(228,390,92)]}
def s(sm,x,y,d,rot=0): return f'<g transform="translate({x-d/2} {y-d/2}) scale({d/100}) rotate({rot} 50 50)">{SEMI[sm][0]()}</g>'
SKIN='#f3c79c'
def faccia(barba):
    b=f'<path d="M118 158 Q116 232 160 246 Q204 232 202 158 Q196 186 160 184 Q124 186 118 158Z" fill="{barba}" stroke="{INK}" stroke-width="3"/>' if barba else ''
    return f'''<path d="M118 130 Q116 206 160 212 Q204 206 202 130Z" fill="{SKIN}" stroke="{INK}" stroke-width="3"/>{b}
<path d="M130 146 Q140 138 150 146 M170 146 Q180 138 190 146" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><circle cx="141" cy="156" r="4.5" fill="{INK}"/><circle cx="179" cy="156" r="4.5" fill="{INK}"/>
<path d="M160 156 L154 174 H164" fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/><path d="M146 192 Q160 {202 if barba else 200} 174 192" fill="{'none' if not barba else '#c8202f'}" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="131" cy="174" r="8" fill="#e8806a" opacity=".5"/><circle cx="189" cy="174" r="8" fill="#e8806a" opacity=".5"/>'''
def re(sm):
    _,_,c,l=SEMI[sm]
    return f'''<path d="M44 446 L62 280 Q80 232 160 232 Q240 232 258 280 L276 446Z" fill="{c}" stroke="{INK}" stroke-width="3.5"/><path d="M128 238 L138 446 H182 L192 238Z" fill="{l}" stroke="{INK}" stroke-width="3"/>
<path d="M64 270 Q100 236 160 262 Q220 236 256 270 L262 306 Q214 270 160 296 Q106 270 58 306Z" fill="#fffaf0" stroke="{INK}" stroke-width="3"/>{''.join(f'<path d="M{x} {y} l4 11 l-8 0Z" fill="{INK}"/>' for x,y in [(82,268),(108,262),(134,270),(186,270),(212,262),(238,268)])}
{faccia('#f4efe4')}<path d="M112 134 L100 62 L130 92 L160 48 L190 92 L220 62 L208 134Z" fill="#f4b92e" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/><rect x="110" y="120" width="100" height="18" rx="6" fill="#c8202f" stroke="{INK}" stroke-width="3"/>{''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="#fff" stroke="{INK}" stroke-width="2.5"/>' for x,y in [(100,62),(160,48),(220,62)])}
{s(sm,232,372,110)}<circle cx="88" cy="372" r="17" fill="{SKIN}" stroke="{INK}" stroke-width="3"/><path d="M88 300 V440" stroke="#a8761c" stroke-width="9" stroke-linecap="round"/><circle cx="88" cy="298" r="13" fill="#f4b92e" stroke="{INK}" stroke-width="3"/><path d="M74 366 H102 M74 378 H102" stroke="{INK}" stroke-width="3"/>'''
def fante(sm):
    _,_,c,l=SEMI[sm]
    return f'''<path d="M66 446 L84 276 Q100 226 160 226 Q220 226 236 276 L254 446Z" fill="{l}" stroke="{INK}" stroke-width="3.5"/><path d="M160 230 V446 M112 238 L104 446 M208 238 L216 446" stroke="{c}" stroke-width="14"/><path d="M92 350 H228" stroke="{INK}" stroke-width="13"/><rect x="146" y="340" width="28" height="20" rx="3" fill="#f4b92e" stroke="{INK}" stroke-width="3"/>
<path d="M110 236 Q160 270 210 236 L202 216 H118Z" fill="#fffaf0" stroke="{INK}" stroke-width="3"/>
<path d="M106 134 Q94 216 120 222 L128 150 H192 L200 222 Q226 216 214 134Z" fill="#8a4b1c" stroke="{INK}" stroke-width="3"/>{faccia(None)}
<path d="M100 136 Q92 74 164 70 Q236 74 222 136 Q160 112 100 136Z" fill="{c}" stroke="{INK}" stroke-width="3.5"/><path d="M98 138 Q160 112 224 138 L222 124 Q160 100 99 124Z" fill="#f4b92e" stroke="{INK}" stroke-width="3"/>
<path d="M200 98 Q262 86 262 40 Q214 34 192 90Z" fill="#fffaf0" stroke="{INK}" stroke-width="3"/><path d="M196 96 Q228 78 250 50" fill="none" stroke="{INK}" stroke-width="2.5"/>{s(sm,86,380,112)}<circle cx="236" cy="372" r="16" fill="{SKIN}" stroke="{INK}" stroke-width="3"/>'''
def cavallo(sm):
    _,_,c,l=SEMI[sm]
    camp=''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="#f4b92e" stroke="{INK}" stroke-width="3"/><path d="M{x-5} {y+3} H{x+5}" stroke="{INK}" stroke-width="2.5"/>' for x,y in [(134,372),(166,394),(202,402),(238,394)])
    return f'''<path d="M112 446 Q104 356 134 300 Q150 268 128 262 Q108 282 78 282 Q52 280 50 254 Q50 232 72 208 Q92 178 102 146 Q112 108 150 92 L146 52 L178 84 Q246 104 264 206 Q280 306 270 446Z" fill="#fffaf0" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="M164 78 Q176 60 170 44 Q236 62 268 146 Q296 236 282 446 H244 Q262 330 240 236 Q222 146 164 78Z" fill="{c}" stroke="{INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M196 74 Q250 130 262 230 M222 92 Q272 170 272 330 M212 134 Q250 210 256 330" fill="none" stroke="{l}" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="134" cy="150" rx="9" ry="11" fill="{INK}"/><circle cx="131" cy="146" r="3" fill="#fff"/><path d="M118 134 Q132 124 148 134" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><ellipse cx="66" cy="240" rx="5" ry="7" fill="{INK}"/><path d="M62 264 Q82 266 96 254" fill="none" stroke="{INK}" stroke-width="3.5" stroke-linecap="round"/>
<path d="M88 192 Q112 206 122 262 M100 152 Q142 170 176 158 L196 112 M122 236 Q160 214 176 158" fill="none" stroke="#c8202f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="118" cy="240" r="11" fill="#f4b92e" stroke="{INK}" stroke-width="3"/><circle cx="176" cy="160" r="11" fill="#f4b92e" stroke="{INK}" stroke-width="3"/>
<path d="M120 346 Q180 402 262 366 L266 392 Q180 428 114 372Z" fill="#c8202f" stroke="{INK}" stroke-width="3"/>{camp}{s(sm,76,382,100)}'''
FIG={8:('FANTE',fante),9:('CAVALLO',cavallo),10:('RE',re)}
for sm,(f,cornice,c,l) in SEMI.items():
    for n in range(1,11):
        corpo=''.join(s(sm,*p) for p in POS[n]) if n<8 else FIG[n][1](sm)
        et=str(n) if n<8 else FIG[n][0]
        if n==1: et='ASSO'
        if n<8 and n>1: ang=f'<text x="22" y="52" font-family="Nunito" font-weight="900" font-size="36" fill="{cornice}">{n}</text><text x="22" y="52" font-family="Nunito" font-weight="900" font-size="36" fill="{cornice}" transform="rotate(180 160 250)">{n}</text>'
        else: ang=f'<rect x="{160-(26+13*len(et))}" y="448" width="{52+26*len(et)}" height="36" rx="10" fill="{cornice}"/><text x="160" y="476" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="28" letter-spacing="3" fill="#fff">{et}</text>'
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 500" width="320" height="500"><rect width="320" height="500" rx="18" fill="#fffaf0"/><rect x="9" y="9" width="302" height="482" rx="12" fill="none" stroke="{cornice}" stroke-width="4"/>{corpo}{ang}</svg>'
        open(f'{OUT}/{sm}{n}.svg','w').write(svg)
# dorso
r=''.join(f'<g transform="translate({x} {y})"><path d="M0 -17 L17 0 L0 17 L-17 0Z" fill="none" stroke="#f2c14e" stroke-width="2.5"/><circle r="4" fill="#f2c14e"/></g>' for i,y in enumerate(range(42,480,26)) for x in range(42+(i%2)*26,300-(i%2)*20,52) if 30<x<290 and y<470)
for nome,bg,h,rag in [('italiane/dorso','#1f5c3a',500,4.3),('poker/dorso','#8e1420',448,3)]:
    open(f'{OUT}/{nome.replace("/","_")}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 {h}" width="320" height="{h}"><defs><clipPath id="k"><rect x="22" y="22" width="276" height="{h-44}" rx="10"/></clipPath></defs><rect width="320" height="{h}" rx="18" fill="#fffaf0"/><rect x="16" y="16" width="288" height="{h-32}" rx="12" fill="{bg}"/><g clip-path="url(#k)">{r}</g><rect x="22" y="22" width="276" height="{h-44}" rx="10" fill="none" stroke="#f2c14e" stroke-width="4"/></svg>')
