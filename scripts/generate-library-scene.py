"""Generate the decorative, resolution-independent library illustration."""
from pathlib import Path
import math
import random

random.seed(17)
parts = ['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMid slice">
<defs>
 <linearGradient id="room" x2="0" y2="1"><stop stop-color="#191e1b"/><stop offset=".55" stop-color="#403528"/><stop offset="1" stop-color="#191f20"/></linearGradient>
 <linearGradient id="wood" x2=".15" y2="1"><stop stop-color="#b58a52"/><stop offset=".22" stop-color="#775337"/><stop offset=".65" stop-color="#422b22"/><stop offset="1" stop-color="#251b19"/></linearGradient>
 <linearGradient id="bark" x2=".8" y2="1"><stop stop-color="#38271e"/><stop offset=".4" stop-color="#815b35"/><stop offset=".7" stop-color="#543622"/><stop offset="1" stop-color="#241c19"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#527e75" stop-opacity=".2"/><stop offset=".48" stop-color="#356a69" stop-opacity=".7"/><stop offset="1" stop-color="#132b31"/></linearGradient>
 <radialGradient id="bubble" cx=".3" cy=".25"><stop stop-color="#e1ffff" stop-opacity=".55"/><stop offset=".25" stop-color="#a1dfd7" stop-opacity=".12"/><stop offset=".8" stop-color="#61bcb6" stop-opacity=".05"/><stop offset="1" stop-color="#95ded5" stop-opacity=".55"/></radialGradient>
 <radialGradient id="light"><stop stop-color="#e9bc6c" stop-opacity=".35"/><stop offset="1" stop-color="#d29b4e" stop-opacity="0"/></radialGradient>
 <linearGradient id="fade" x2="1" y2="0"><stop stop-color="#171d19" stop-opacity="0"/><stop offset=".42" stop-color="#171d19" stop-opacity=".85"/><stop offset=".7" stop-color="#171d19" stop-opacity=".6"/><stop offset="1" stop-color="#171d19" stop-opacity="0"/></linearGradient>
</defs><path fill="url(#room)" d="M0 0h1200v440H0z"/>
<ellipse cx="840" cy="150" rx="280" ry="200" fill="url(#light)"/>''']

# Receding arched bookshelves.
for x in [-25, 190, 405, 620, 835, 1050]:
    parts.append(f'<g opacity=".72"><path d="M{x} 362V103q0-72 96-94 96 22 96 94v259z" fill="#211b19" stroke="#795c40" stroke-width="6"/><path d="M{x+9} 356V105q0-61 87-84 87 23 87 84v251" fill="none" stroke="#9c7951" stroke-opacity=".55" stroke-width="2"/>')
    for y in [132, 206, 280, 354]:
        bx = x + 13
        while bx < x + 172:
            w = random.randint(9, 18); h = random.randint(36, 59)
            color = random.choice(['#67452f','#514333','#3e5147','#6b5039','#414a46','#794d34'])
            parts.append(f'<path d="M{bx} {y-5}v-{h}q{w/2} -3 {w} 0v{h}z" fill="{color}" stroke="#281e19" stroke-width="1.4"/><path d="M{bx+2} {y-h+3}h{w-4}m-{w-4} {h-10}h{w-4}" stroke="#b9915d" stroke-opacity=".6" stroke-width="1"/>')
            bx += w + 2
        parts.append(f'<path d="M{x+3} {y}h186v8H{x+3}z" fill="url(#wood)" stroke="#2b201a" stroke-width="2"/>')
    parts.append('</g>')

# The sweeping tree and its carved bark.
parts.append('''<path d="M-30 390C40 318 55 240 38 167 25 112 13 61 30-15h93C74 54 76 102 93 146c21 58 5 116-12 157 49-65 76-108 145-141 56-27 108-40 153-85C341 143 275 162 233 191 158 243 131 317 111 390z" fill="url(#bark)" stroke="#302218" stroke-width="4"/>
<path d="M62 273C97 170 50 118 60 53 64 29 78 9 92-9M47 319c48-109 17-155 14-191M82 272c33-59 59-91 109-122 57-34 119-43 160-83M16 349c48-70 72-99 105-126M74 341c29-65 56-104 91-132" fill="none" stroke="#ba8951" stroke-opacity=".55" stroke-width="3"/>
<path d="M73 135c28-39 49-62 92-76 47-16 80-34 108-68h42c-35 53-87 75-140 96-42 16-66 41-91 79z" fill="url(#bark)" stroke="#33241b" stroke-width="3"/>
<path d="M88 133c47-52 86-54 126-77 33-19 58-39 73-62" fill="none" stroke="#be925c" stroke-opacity=".6" stroke-width="2"/>''')

# Leaves, veins, and suspended golden seeds.
for i in range(55):
    x = random.uniform(2, 335); y = random.uniform(-10, 65) + x * .08
    angle = random.randint(-65, 65); scale = random.uniform(.55, 1.25)
    color = random.choice(['#4f7150','#67815a','#809364','#3d604d','#a19a60'])
    parts.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({angle}) scale({scale:.2f})"><path d="M0 0Q-13 12 0 27 13 12 0 0z" fill="{color}" stroke="#293b2d" stroke-width="1.2"/><path d="M0 2v22m0-9-6-5m6 9 6-6" fill="none" stroke="#b4ac73" stroke-opacity=".65" stroke-width=".8"/></g>')
for i in range(50):
    x=random.uniform(30,1170); y=random.uniform(20,355); r=random.uniform(.8,2.2)
    parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="#e7bc76" opacity="{random.uniform(.2,.75):.2f}"/>')
parts.append('''<path d="M0 360q130-22 260 2t260 0 260 2 260-4 160-2v82H0z" fill="url(#water)"/>
<g fill="none" stroke="#9fcac0" stroke-opacity=".28"><path d="M0 380q120-17 250 0t250 0 250 0 250 0 200 0"/><path d="M0 400q140-13 280 0t280 0 280 0 360 0"/><path d="M30 423q120-10 240 0m450-6q110-12 220 0m50 10q110-8 210 0"/></g>''')
for x,y,r in [(1090,311,15),(1124,277,8),(1062,259,5),(1160,235,11),(1104,211,4),(1148,175,5),(1028,337,6),(51,370,7),(88,390,4)]:
    parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#bubble)" stroke="#b0e2d9" stroke-opacity=".4"/><path d="M{x-r*.65:.1f} {y:.1f}q0 -{r*.65:.1f} {r*.55:.1f} -{r*.75:.1f}" stroke="#e0ffff" stroke-opacity=".5" fill="none" stroke-linecap="round"/>')
parts.append('<path fill="url(#fade)" d="M0 0h1200v440H0z"/></svg>')
Path('src/assets/library-scene.svg').write_text(''.join(parts), encoding='utf-8')
