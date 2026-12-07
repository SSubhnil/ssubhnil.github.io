import math, textwrap, sys
OUT = sys.argv[1]
THEMES = {
 'dark':  dict(bg='#0f1626', surface='#151e31', rule='#253149', text='#e3e7ef', muted='#98a3b7', teal='#6fd0c3', amber='#f0a257'),
 'light': dict(bg='#f5f7fa', surface='#ffffff', rule='#dbe1ea', text='#18202f', muted='#586378', teal='#16796e', amber='#a85612'),
}
SANS = "'Schibsted Grotesk','Inter','Segoe UI',Helvetica,Arial,sans-serif"
SERIF = "'Literata',Georgia,'Times New Roman',serif"
def esc(s): return s.replace('&','&amp;').replace('<','&lt;')

def mulberry32(seed):
    s=[seed]
    def r():
        s[0]=(s[0]+0x6d2b79f5)&0xffffffff; t=s[0]
        t=((t^(t>>15))*(1|t))&0xffffffff
        t=(t+(((t^(t>>7))*(61|t))&0xffffffff))&0xffffffff ^ t
        return ((t^(t>>14))&0xffffffff)/4294967296
    return r

def rollout(x0, y0, W, H, steps=14, pit=9, K=5, seed=20261114, t0=0.3, scale=1.0, labels=True):
    rand=mulberry32(seed); dx=(W-150*scale)/(steps-1)
    pts=[(x0+i*dx, y0+H/2+math.sin(i*0.7)*9*scale+(rand()-0.5)*6*scale) for i in range(steps)]
    out=[]
    for i,(sx,sy) in enumerate(pts[:-1]):
        p=0.88-0.07*i if i<pit else 0
        for k in range(K):
            spread=(k-(K-1)/2)/((K-1)/2); ln=(70+rand()*70)*scale
            off=(spread*(34+rand()*46)+(rand()-0.5)*14)*scale*H/250
            ex=min(sx+ln, x0+W-70*scale); ey=max(y0+8,min(y0+H-8, sy+off))
            ok=rand()<p; d=t0+i*0.09+k*0.02
            cls='ok' if ok else 'no'
            out.append(f'<g class="{cls}" style="animation-delay:{d:.2f}s"><path pathLength="1" style="animation-delay:{d:.2f}s" d="M{sx:.1f} {sy:.1f} C{sx+ln*0.35:.1f} {sy+off*0.1:.1f} {sx+ln*0.7:.1f} {ey:.1f} {ex:.1f} {ey:.1f}"/><circle style="animation-delay:{d+0.55:.2f}s" cx="{ex:.1f}" cy="{ey:.1f}" r="{2.3*scale:.1f}"/></g>')
    trace=' '.join(f"{'L' if i else 'M'}{x:.1f} {y:.1f}" for i,(x,y) in enumerate(pts))
    good=' '.join(f"{'L' if i else 'M'}{x:.1f} {y:.1f}" for i,(x,y) in enumerate(pts[:pit+1]))
    out.append(f'<path class="trace bad" d="{trace}" stroke-width="{2.2*scale:.1f}"/><path class="trace good" d="{good}" stroke-width="{2.2*scale:.1f}"/>')
    for i,(x,y) in enumerate(pts): out.append(f'<circle class="node{" after" if i>=pit else ""}" cx="{x:.1f}" cy="{y:.1f}" r="{3.2*scale:.1f}" stroke-width="{1.6*scale:.1f}"/>')
    px,py=pts[pit]; ex_,ey_=pts[-1]
    out.append(f'<circle class="ring" cx="{px:.1f}" cy="{py:.1f}" r="{9*scale:.1f}"/>')
    if labels:
        out.append(f'<text class="lab" x="{px:.1f}" y="{py+30:.1f}" text-anchor="middle">fails here</text><text class="lab" x="{ex_+14:.1f}" y="{ey_+4.5:.1f}">wrong answer</text>')
    return '\n'.join(out)

def style(c, anim=True):
    a = f"""
  .ok path,.no path{{fill:none;stroke-width:1;stroke-dasharray:1;stroke-dashoffset:1;animation:draw .7s ease-out forwards}}
  .ok circle,.no circle{{opacity:0;animation:fade .3s ease-out forwards}}
  .trace,.ring,.lab{{opacity:0;animation:fade .6s ease-out 1.4s forwards}}
  .node{{opacity:0;animation:fade .4s ease-out 1.2s forwards}}
  @keyframes draw{{to{{stroke-dashoffset:0}}}} @keyframes fade{{to{{opacity:1}}}}
  @media (prefers-reduced-motion:reduce){{*{{animation:none!important;opacity:1!important;stroke-dashoffset:0!important}}}}"""
    return f"""<style>
  .ok path{{stroke:{c['teal']};stroke-opacity:.6}} .ok circle{{fill:{c['teal']}}}
  .no path{{stroke:{c['muted']};stroke-opacity:.32}} .no circle{{fill:{c['muted']};fill-opacity:.5}}
  .trace{{fill:none;stroke-linecap:round;stroke-linejoin:round}} .bad{{stroke:{c['amber']}}} .good{{stroke:{c['text']}}}
  .node{{fill:{c['bg']};stroke:{c['text']}}} .node.after{{stroke:{c['amber']}}}
  .ring{{fill:none;stroke:{c['amber']};stroke-width:1.5}}
  .lab{{font:12px {SANS};fill:{c['muted']}}}
  .t{{font-family:{SANS};fill:{c['text']}}} .m{{font-family:{SANS};fill:{c['muted']}}} .s{{font-family:{SERIF};fill:{c['text']}}}
  {a if anim else ''}
</style>"""

def hero(c):
    W,H=1000,300
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="Shubham Subhnil, machine learning research scientist. A reasoning trace with continuations sampled from each step; from the marked step on, none reach the answer.">
{style(c)}
<rect width="{W}" height="{H}" rx="14" fill="{c['bg']}"/>
<text class="t" x="40" y="66" font-size="38" font-weight="650">Shubham Subhnil</text>
<text class="m" x="40" y="98" font-size="17">Machine learning research scientist, Dublin. LLM reasoning, interpretability and world models.</text>
<line x1="40" x2="{W-40}" y1="122" y2="122" stroke="{c['rule']}"/>
<g>{rollout(40, 128, 920, 145, scale=0.85)}</g>
<text class="m" x="40" y="{H-14}" font-size="12">A reasoning trace and continuations sampled from each step. Teal ones still reach the answer; from the amber step on, none do.</text>
</svg>"""

# glyphs for cards (drawn in a 120x120 box at x,y)
def g_probe(c,x,y): return f'<g transform="translate({x},{y})">{rollout(-6,0,190,130,steps=7,pit=4,K=3,seed=7,scale=0.62,labels=False)}</g>'
def g_data(c,x,y):
    r=mulberry32(11); out=[]
    for i in range(26):
        y0=y+10+r()*100; pts=[]; yy=y0
        for j in range(12):
            yy+= (r()-0.5)*10; pts.append(f"{'L' if j else 'M'}{x+j*12:.1f} {max(y+4,min(y+116,yy)):.1f}")
        col=c['amber'] if i%7==3 else c['teal']; op=.8 if i%7==3 else .35
        out.append(f'<path d="{" ".join(pts)}" fill="none" stroke="{col}" stroke-opacity="{op}" stroke-width="1"/>')
    return '\n'.join(out)
def env(x,y,w,h,a=.12,d=.25,s=.55,r=.3):
    xa=x+w*a; xd=xa+w*d; xr=x+w*(1-r)
    return f"M{x:.1f} {y+h:.1f} L{xa:.1f} {y:.1f} L{xd:.1f} {y+h*(1-s):.1f} L{xr:.1f} {y+h*(1-s):.1f} L{x+w:.1f} {y+h:.1f}"
def g_audio(c,x,y):
    out=[]
    for i in range(3):  # separated notes: clean
        out.append(f'<path d="{env(x+i*42,y+12,36,36)}" fill="{c["teal"]}" fill-opacity=".14" stroke="{c["teal"]}" stroke-width="1.3"/>')
    r=mulberry32(5)
    for i in range(7):  # full mix: overlapping
        w=40+r()*40; xx=x+r()*(120-w)
        out.append(f'<path d="{env(xx,y+66,w,44,a=.1+r()*.1,s=.3+r()*.4)}" fill="{c["amber"]}" fill-opacity=".08" stroke="{c["amber"]}" stroke-opacity=".75" stroke-width="1.1"/>')
    out.append(f'<text class="m" x="{x}" y="{y+6}" font-size="10">alone</text><text class="m" x="{x}" y="{y+62}" font-size="10">full mix</text>')
    return '\n'.join(out)
def g_wm(c,x,y):
    out=[]
    for i in range(4):  # frames
        out.append(f'<rect x="{x+i*7}" y="{y+18+i*7}" width="44" height="34" rx="3" fill="{c["bg"]}" stroke="{c["muted"]}" stroke-opacity=".7"/>')
    out.append(f'<path d="M{x+72} {y+42} L{x+86} {y+42}" stroke="{c["muted"]}" stroke-width="1.2" marker-end="url(#ar)"/>')
    hs=[.5,.85,.3]
    for i,hh in enumerate(hs):  # context vector
        out.append(f'<rect x="{x+92+i*9}" y="{y+52-34*hh:.1f}" width="6" height="{34*hh:.1f}" fill="{c["teal"]}"/>')
        out.append(f'<path d="M{x+95+i*9} {y+56} C{x+95+i*9} {y+72} {x+20+i*40} {y+70} {x+20+i*40} {y+86}" fill="none" stroke="{c["teal"]}" stroke-opacity=".6"/>')
    for i in range(3):  # slices of network
        out.append(f'<rect x="{x+4+i*40}" y="{y+86}" width="32" height="26" rx="2" fill="{c["teal"]}" fill-opacity="{.15+.25*hs[i]:.2f}" stroke="{c["teal"]}" stroke-opacity=".7"/>')
    return '\n'.join(out)

CARDS = {
 'probes': ('Where does a reasoning model go wrong?', 'NeurIPS 2026 workshop · paper, code',
    "A probe on the model's activations flags wrong answers (AUROC 0.81). No probe located the failing step better than a rule based on trace length.", g_probe),
 'dataset': ('Reasoning-Failures dataset', 'Hugging Face · over 1,000 downloads',
    '288k reasoning traces from Qwen3-4B and Qwen3-8B, with step-level rollout labels, probe scores and hidden-state features.', g_data),
 'kolmo': ('A long-horizon failure of coding agents, made small', 'Blog post and open release · December 2026',
    'A 20-hour agent task rebuilt as one of under three hours. The agent fails where many parameters overlap; given the shared presets, it recovers most full mixes.', g_audio),
 'worldmodel': ('World models that adapt at deployment time', 'PhD thesis · IJCAI 2026 Doctoral Consortium',
    'A Mamba world model infers a few context vectors from short windows of pixels, and each vector steers its own slice of the network.', g_wm),
}
def card(c, key):
    title, meta, body, glyph = CARDS[key]; W,H,G=490,222,12
    tl = textwrap.wrap(title, 34); bl = textwrap.wrap(body, 46)
    y=40; parts=[]
    for t in tl: parts.append(f'<text class="t" x="24" y="{y}" font-size="17" font-weight="650">{esc(t)}</text>'); y+=22
    parts.append(f'<text class="m" x="24" y="{y+2}" font-size="12">{esc(meta)}</text>'); y+=28
    for t in bl: parts.append(f'<text class="s" x="24" y="{y}" font-size="13" fill-opacity=".9">{esc(t)}</text>'); y+=19
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{esc(title)}. {esc(meta)}. {esc(body)}">
{style(c)}
<defs><marker id="ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="{c['muted']}"/></marker></defs>
<rect x=".5" y=".5" width="{W-1}" height="{H-1-G}" rx="12" fill="{c['surface']}" stroke="{c['rule']}"/>
{''.join(parts)}
{glyph(c, 340, 44)}
</svg>"""

for th,c in THEMES.items():
    open(f'{OUT}/hero-{th}.svg','w').write(hero(c))
    for k in CARDS: open(f'{OUT}/{k}-{th}.svg','w').write(card(c,k))
print('ok')
