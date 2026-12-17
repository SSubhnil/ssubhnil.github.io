# Draws the GitHub profile's hero and work cards, in a dark and a light version,
# in the site's colours. Usage: python3 github-profile/make_svgs.py public/github-profile
# Teal marks what reaches the answer or is recovered, muted grey what does not,
# and amber only the failing step (SITE-GUIDE.md, "Design").
import math, os, sys, textwrap

OUT = sys.argv[1]
THEMES = {
    'dark': dict(bg='#0d1117', gap=.5, rule='#30394d', text='#e3e7ef', muted='#98a3b7', teal='#6fd0c3', amber='#f0a257'),
    'light': dict(bg='#ffffff', gap=.3, rule='#d4dbe5', text='#18202f', muted='#586378', teal='#16796e', amber='#a85612'),
}
# GitHub's own stack: web fonts never load inside an <img>.
SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;')


def mulberry32(seed):
    s = [seed]

    def r():
        s[0] = (s[0] + 0x6D2B79F5) & 0xFFFFFFFF
        t = s[0]
        t = ((t ^ (t >> 15)) * (1 | t)) & 0xFFFFFFFF
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return r


def css(c, anim):
    motion = """
  .ok path,.no path{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .7s ease-out forwards}
  .ok circle,.no circle{opacity:0;animation:fade .3s ease-out forwards}
  .late{opacity:0;animation:fade .6s ease-out 1.4s forwards}
  @keyframes draw{to{stroke-dashoffset:0}} @keyframes fade{to{opacity:1}}
  @media (prefers-reduced-motion:reduce){*{animation:none!important;opacity:1!important;stroke-dashoffset:0!important}}"""
    return f"""<style>
  text{{font-family:{SANS}}}
  .ok path{{fill:none;stroke:{c['teal']};stroke-opacity:.6;stroke-width:1}} .ok circle{{fill:{c['teal']}}}
  .no path{{fill:none;stroke:{c['muted']};stroke-opacity:.3;stroke-width:1}} .no circle{{fill:{c['muted']};fill-opacity:.5}}
  .t{{fill:{c['text']}}} .m{{fill:{c['muted']}}} .tl{{fill:{c['teal']}}}
  {motion if anim else ''}
</style>"""


# ---------- hero: one reasoning trace and continuations sampled from each step ----------
def hero(c):
    W, H = 1000, 330
    x0, y0, w, h = 40, 138, 880, 165
    steps, pit, K = 14, 9, 5
    rand = mulberry32(20261114)
    dx = (w - 120) / (steps - 1)
    pts = [(x0 + i * dx, y0 + h / 2 + math.sin(i * 0.7) * 8 + (rand() - 0.5) * 5) for i in range(steps)]
    out = []
    for i, (sx, sy) in enumerate(pts[:-1]):
        p = 0.88 - 0.07 * i if i < pit else 0
        for k in range(K):
            spread = (k - (K - 1) / 2) / ((K - 1) / 2)
            ln = 62 + rand() * 62
            off = (spread * (34 + rand() * 40) + (rand() - 0.5) * 12) * h / 230
            ex = min(sx + ln, x0 + w - 10)
            ey = max(y0 + 6, min(y0 + h - 6, sy + off))
            ok = rand() < p
            endx, endy = pts[-1]
            if ex > endx - 10 and abs(ey - endy) < 16:
                # keep the label right of the trace's end clear
                ey = endy + (16 if ey >= endy else -16)
            d = 0.3 + i * 0.09 + k * 0.02
            out.append(
                f'<g class="{"ok" if ok else "no"}"><path pathLength="1" style="animation-delay:{d:.2f}s" '
                f'd="M{sx:.1f} {sy:.1f} C{sx + ln * .35:.1f} {sy + off * .1:.1f} {sx + ln * .7:.1f} {ey:.1f} {ex:.1f} {ey:.1f}"/>'
                f'<circle style="animation-delay:{d + .55:.2f}s" cx="{ex:.1f}" cy="{ey:.1f}" r="2.3"/></g>'
            )
    good = ' '.join(f"{'L' if i else 'M'}{x:.1f} {y:.1f}" for i, (x, y) in enumerate(pts[: pit + 1]))
    bad = ' '.join(f"{'L' if i else 'M'}{x:.1f} {y:.1f}" for i, (x, y) in enumerate(pts[pit:]))
    late = [
        f'<path d="{bad}" fill="none" stroke="{c["muted"]}" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>',
        f'<path d="{good}" fill="none" stroke="{c["text"]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    ]
    for i, (x, y) in enumerate(pts):
        col = c['text'] if i < pit else c['muted']
        late.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.3" fill="none" stroke="{col}" stroke-width="1.6"/>')
    px, py = pts[pit]
    ex_, ey_ = pts[-1]
    late += [
        f'<circle cx="{px:.1f}" cy="{py:.1f}" r="9" fill="none" stroke="{c["amber"]}" stroke-width="1.8"/>',
        f'<path d="M{px:.1f} {py - 12:.1f} V{y0 - 2:.1f}" stroke="{c["amber"]}" stroke-width="1"/>',
        f'<text x="{px:.1f}" y="{y0 - 8:.1f}" text-anchor="middle" font-size="14" fill="{c["amber"]}">failing step</text>',
        f'<text class="m" x="{ex_ + 12:.1f}" y="{ey_ + 5:.1f}" font-size="14">wrong answer</text>',
        f'<text class="tl" x="{x0 + 150:.1f}" y="{y0 - 8:.1f}" font-size="14">still reach the answer</text>',
    ]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="Shubham Subhnil, machine learning research scientist. Continuations sampled from each step of one reasoning trace; after the marked step, none reach the answer.">
{css(c, True)}
<rect x=".5" y=".5" width="{W - 1}" height="{H - 1}" rx="10" fill="none" stroke="{c['rule']}"/>
<text class="t" x="40" y="64" font-size="36" font-weight="650">Shubham Subhnil</text>
<text class="m" x="40" y="90" font-size="17"><tspan x="40" y="90">Machine learning research scientist in Dublin.</tspan><tspan x="40" y="112">PhD on world models under distribution shift; LLM interpretability with IBM Research.</tspan></text>
<g>{''.join(out)}</g>
<g class="late">{''.join(late)}</g>
<text class="m" x="40" y="{H - 16}" font-size="14">Continuations sampled from each step of one reasoning trace. After the amber step, none reach the answer.</text>
</svg>"""


# ---------- glyphs, drawn in a 442 x 86 strip ----------
def g_probes(c):
    out = []
    n, fail = 9, 5
    xs = [12 + i * 43 for i in range(n)]
    y = 30
    rand = mulberry32(31)
    out.append(f'<path d="M{xs[0]} {y} H{xs[fail]}" stroke="{c["text"]}" stroke-width="1.8"/>')
    out.append(f'<path d="M{xs[fail]} {y} H{xs[-1]}" stroke="{c["muted"]}" stroke-opacity=".7" stroke-width="1.8"/>')
    for i, x in enumerate(xs):
        col = c['text'] if i <= fail else c['muted']
        out.append(f'<circle cx="{x}" cy="{y}" r="4" fill="none" stroke="{col}" stroke-width="1.6"/>')
        for k in range(5):
            op = 0.15 + rand() * 0.55
            out.append(f'<rect x="{x - 3}" y="{y + 12 + k * 9}" width="7" height="7" rx="1" fill="{c["teal"]}" fill-opacity="{op:.2f}"/>')
    xf = xs[fail]
    out.append(f'<circle cx="{xf}" cy="{y}" r="9" fill="none" stroke="{c["amber"]}" stroke-width="1.6"/>')
    out.append(f'<text x="{xf}" y="{y - 15}" text-anchor="middle" font-size="13" fill="{c["amber"]}">failing step</text>')
    out.append(f'<text class="m" x="{xs[-1] + 12}" y="{y + 4}" font-size="13">wrong answer</text>')
    out.append(f'<text class="m" x="{xs[0] - 4}" y="{y - 15}" font-size="13">steps</text>')
    out.append(f'<text class="tl" x="{xs[-1] + 12}" y="{y + 36}" font-size="13">activations</text>')
    return '\n'.join(out)


def g_dataset(c):
    out = []
    rand = mulberry32(17)
    labelled = {1: ('fail', 6), 6: ('fail', 9), 8: ('ok', None)}
    for r in range(10):
        y = 8 + r * 7.8
        n = 8 + int(rand() * 15)
        for j in range(n):
            x = 78 + j * 16
            col, op = c['muted'], 0.45
            if r in labelled:
                kind, at = labelled[r]
                if kind == 'ok' or j < at:
                    col, op = c['teal'], 0.9
                elif j == at:
                    col, op = c['amber'], 1
            out.append(f'<circle cx="{x}" cy="{y:.1f}" r="2.1" fill="{col}" fill-opacity="{op}"/>')
    out.append(f'<text x="{78 + 9 * 16 + 8}" y="{8 + 6 * 7.8 + 4.5:.1f}" font-size="13" fill="{c["amber"]}" paint-order="stroke" stroke="{c["bg"]}" stroke-width="5">failing step</text>')
    out.append(f'<text class="m" x="0" y="{8 + 2 * 7.8 + 4:.1f}" font-size="13">Qwen3-4B</text>')
    out.append(f'<text class="m" x="0" y="{8 + 7 * 7.8 + 4:.1f}" font-size="13">Qwen3-8B</text>')
    return '\n'.join(out)


def g_kolmo(c):
    out = []
    lanes = lambda k: 26 + k * 14
    panels = [(0, 'solo'), (152, 'full mix'), (304, 'full mix, presets given')]
    rand = mulberry32(9)
    mix = [(rand() * 100, 22 + rand() * 30, int(rand() * 4)) for _ in range(12)]
    for x0, lab in panels:
        out.append(f'<text class="m" x="{x0}" y="12" font-size="13">{lab}</text>')
        for k in range(4):
            out.append(f'<path d="M{x0} {lanes(k) + 3} H{x0 + 136}" stroke="{c["rule"]}" stroke-width="1"/>')
    for i, k in enumerate([1, 3, 0, 2]):  # solo: one note at a time
        out.append(f'<rect x="{6 + i * 33}" y="{lanes(k)}" width="22" height="6" rx="2" fill="{c["teal"]}"/>')
    for x0, give in [(152, False), (304, True)]:
        for i, (st, ln, k) in enumerate(mix):
            ok = give and i not in (3, 8)
            col, op = (c['teal'], 1) if ok else (c['muted'], 0.5)
            out.append(f'<rect x="{x0 + st:.1f}" y="{lanes(k)}" width="{min(ln, 136 - st):.1f}" height="6" rx="2" fill="{col}" fill-opacity="{op}"/>')
    return '\n'.join(out)


def g_worldmodel(c):
    xs = [i * 2 for i in range(222)]
    old = lambda x: 30 + 12 * math.sin(2 * math.pi * x / 100)
    phi = math.asin(max(-1, min(1, (old(200) - 44) / 18)))
    new = lambda x: 44 + 18 * math.sin(2 * math.pi * (x - 200) / 52 + math.pi - phi)
    true = lambda x: old(x) if x < 200 else new(x)

    def pred(x):
        if x < 200:
            return old(x)
        if x > 280:
            return new(x)
        w = (x - 200) / 80
        return (1 - w) * old(x) + w * new(x)

    path = lambda f: ' '.join(f"{'L' if i else 'M'}{x} {f(x):.1f}" for i, x in enumerate(xs))
    gx = [x for x in xs if 200 <= x <= 280]
    gap = ' '.join(f'{x} {true(x):.1f}' for x in gx) + ' ' + ' '.join(f'{x} {pred(x):.1f}' for x in reversed(gx))
    return '\n'.join([
        f'<path d="M0 66 H442" stroke="{c["rule"]}"/>',
        f'<path d="M200 4 V66" stroke="{c["muted"]}" stroke-dasharray="3 3"/>',
        f'<text class="m" x="206" y="13" font-size="13">dynamics change</text>',
        f'<polygon points="{gap}" fill="{c["amber"]}" fill-opacity="{c["gap"]}"/>',
        f'<path d="{path(true)}" fill="none" stroke="{c["text"]}" stroke-opacity=".85" stroke-width="1.4"/>',
        f'<path d="{path(pred)}" fill="none" stroke="{c["teal"]}" stroke-width="2.2" stroke-dasharray="5 4"/>',
        f'<path d="M200 72 V76 H280 V72" fill="none" stroke="{c["muted"]}"/>',
        f'<text class="m" x="286" y="80" font-size="13">short window</text>',
        f'<text class="t" x="4" y="13" font-size="13">true</text>',
        f'<text class="tl" x="34" y="13" font-size="13">predicted</text>',
    ])


CARDS = {
    'probes': ('Hidden-state probes for reasoning failures', 'NeurIPS 2026 workshop · paper and code',
               'A classifier on the model\'s activations flags wrong answers. '
               'None of the probes we tested located the failing step better than a rule based on trace length.', g_probes),
    'worldmodel': ('World models under distribution shift', 'PhD thesis · blog post with results',
                   'When the dynamics or the task change, no single image may show it. '
                   'TrajD infers a context from recent images, actions and rewards, and acts zero-shot at out-of-distribution (OOD) values.', g_worldmodel),
    'kolmo': ('A coding-agent failure made small enough to study', 'Blog post with code and data · December 2026',
              'I rebuilt one failure of a 20-hour coding-agent task as a task of under three hours. The agent failed where '
              'many parameters overlap in the output. Given the few parameters that many notes share, it reproduced most of those files.', g_kolmo),
    'dataset': ('Reasoning-Failures dataset and pipeline', 'Hugging Face and GitHub',
                '288k reasoning traces from Qwen3-4B and Qwen3-8B, with hidden-state features. A subset has step-level '
                'labels from rollouts. The vLLM pipeline that produced the traces is on GitHub.', g_dataset),
}
ROWS = [('worldmodel', 'probes'), ('kolmo', 'dataset')]
W, GAP = 490, 12


def layout(key):
    title, meta, body, _ = CARDS[key]
    tl = textwrap.wrap(title, 42)
    if len(tl) > 1:
        tl = textwrap.wrap(title, math.ceil(len(title) / 2) + 4)
    return tl, meta, textwrap.wrap(body, 54)


def card(c, key, side, H):
    tl, meta, bl, = layout(key)
    glyph = CARDS[key][3]
    x0 = 0 if side == 'left' else GAP / 2
    x1 = W - GAP / 2 if side == 'left' else W
    ix = x0 + 22
    y = 132
    parts = []
    for t in tl:
        parts.append(f'<text class="t" x="{ix}" y="{y}" font-size="18" font-weight="650">{esc(t)}</text>')
        y += 23
    parts.append(f'<text class="m" x="{ix}" y="{y}" font-size="13">{esc(meta)}</text>')
    y += 27
    for t in bl:
        parts.append(f'<text class="t" x="{ix}" y="{y}" font-size="15">{esc(t)}</text>')
        y += 21
    title, meta_, body, _ = CARDS[key]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H + GAP}" width="{W}" height="{H + GAP}" role="img" aria-label="{esc(title)}. {esc(meta_)}. {esc(body)}">
{css(c, False)}
<rect x="{x0 + .5}" y=".5" width="{x1 - x0 - 1}" height="{H - 1}" rx="10" fill="none" stroke="{c['rule']}"/>
<g transform="translate({ix},20)">{glyph(c)}</g>
{''.join(parts)}
</svg>"""


def height(key):
    tl, _, bl = layout(key)
    return 132 + 23 * len(tl) + 27 + 21 * len(bl) + 6


os.makedirs(OUT, exist_ok=True)
for th, c in THEMES.items():
    open(f'{OUT}/hero-{th}.svg', 'w').write(hero(c))
    for row in ROWS:
        H = max(height(k) for k in row)
        for side, key in zip(('left', 'right'), row):
            open(f'{OUT}/{key}-{th}.svg', 'w').write(card(c, key, side, H))
print('ok')
