#!/usr/bin/env python3
"""Gera o claro.css a partir das folhas escuras.

Cada cor do app vira uma variável. No modo claro (<html class="dia">) ela recebe o par claro; dentro das ilhas,
que são o player, o Modo TV e tudo que tem imagem ou logo por baixo, ela volta a ser a cor escura de sempre.
Rodar de novo sempre que mexer nas cores de app.css, visual.css, celular.css ou cinema.css:  python3 scripts/modo_claro.py
Ajuste fino à mão fica em scripts/claro_extra.css, que entra no fim.
"""
import math, os, re
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FOLHAS = ['app.css', 'visual.css', 'celular.css', 'cinema.css']
ILHAS = '#player,#filme,#tv,.cartao,.bl.no,.palco,.capamarca,.painels,.bloco,.genero,.lingua .vidro,.canal .vidro,.poster .foto,.cont .foto,.epi .foto,.selos,.ilha,#abre,.agora>header,.agora .quadrov,.faixa,.destaque,.pg-inicio>.alto,.alto.claro,.explorar button,.fundot:not(.baixo),.fichac>h1,.fichac>.embr,.fichac>.dados'

# ---------- cor ----------
def le_cor(t):
    t = t.strip().lower()
    if t[0] == '#':
        h = t[1:]; h = ''.join(c * 2 for c in h) if len(h) < 6 else h
        return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [int(h[6:8], 16) / 255 if len(h) > 6 else 1]
    n = [float(x.strip().rstrip('%')) for x in t[t.index('(') + 1:-1].replace('/', ',').split(',')]
    return [n[0] / 255, n[1] / 255, n[2] / 255, n[3] if len(n) > 3 else 1]
def lin(c): return c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def gam(c): return max(0, min(1, 12.92 * c if c <= .0031308 else 1.055 * max(c, 0) ** (1 / 2.4) - .055))
def oklch(c):
    r, g, b = map(lin, c[:3]); l = (.4122214708 * r + .5363325363 * g + .0514459929 * b) ** (1 / 3); m = (.2119034982 * r + .6806995451 * g + .1073969566 * b) ** (1 / 3); s = (.0883024619 * r + .2817188376 * g + .6299787005 * b) ** (1 / 3)
    L = .2104542553 * l + .793617785 * m - .0040720468 * s; A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s; B = .0259040371 * l + .7827717662 * m - .808675766 * s
    return L, math.hypot(A, B), math.atan2(B, A)
def de_oklch(L, C, H, a):
    for _ in range(24):
        A, B = C * math.cos(H), C * math.sin(H); l = (L + .3963377774 * A + .2158037573 * B) ** 3; m = (L - .1055613458 * A - .0638541728 * B) ** 3; s = (L - .0894841775 * A - 1.291485548 * B) ** 3
        v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
        if all(-.002 <= x <= 1.002 for x in v): break
        C *= .9
    return [gam(x) for x in v] + [a]
def escreve(c):
    r = [round(x * 255) for x in c[:3]]; a = round(c[3], 3)
    return '#%02x%02x%02x' % tuple(r) if a >= 1 else 'rgba(%d,%d,%d,%s)' % (*r, ('%g' % a).lstrip('0') or '0')
ROXO = 5.15  # matiz dos roxos do app, em radianos no OKLCH
def texto(c, sobre):
    """sobre: 'vivo' = botão colorido, a letra continua clara; 'branco' = fundo branco que vira tinta, a letra escura clareia"""
    L, C, H = oklch(c)
    if sobre == 'vivo' and L > .6: return c
    if L < .42: return de_oklch(.99, .005, ROXO, c[3]) if sobre == 'branco' else c
    if C < .11: return de_oklch(min(.53, .23 + (1 - L) * 1.02), .045 + (1 - L) * .06, ROXO, min(1, c[3] * 1.05))
    return de_oklch(min(.54, max(.42, 1.2 - L)), C * 1.5, H, c[3])
def fundo(c):
    L, C, H = oklch(c); a = c[3]
    if a == 0: return [1, 1, 1, 0]
    if C > .14 and .33 < L < .8: return c if a == 1 else c[:3] + [a * .42]           # roxo da marca e brilhos
    if L < .36: return de_oklch(1 - L * .2 if L > .1 else 1, min(.03, C * .32), ROXO, a if a == 1 else a * .96)   # fundos e véus escuros viram papel
    if a < 1: return [88 / 255, 36 / 255, 190 / 255, a * (.62 if C < .03 else .72)]   # vidro branco ou lilás vira lilás de tinta
    if L > .9: return de_oklch(.24, .07, ROXO, 1)                                   # pílula branca vira tinta
    return de_oklch(.72, max(C, .09), H, 1)
def sombra(parte):
    def f(m):
        c = le_cor(m[0]); L, C, H = oklch(c)
        if c[3] == 0: return m[0]
        if L < .3: return escreve([1, 1, 1, c[3]]) if c[3] == 1 else escreve([46 / 255, 16 / 255, 104 / 255, c[3] * .3])
        if C > .14 and L < .7: return m[0] if c[3] == 1 else escreve(c[:3] + [c[3] * .45])
        if c[3] < 1: return escreve([88 / 255, 36 / 255, 190 / 255, min(1, c[3] * .95)])
        return escreve(texto(c, ''))
    return COR.sub(f, parte)
COR = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)')

# ---------- folha ----------
def blocos(s):
    """percorre o CSS: devolve (cabeça, corpo) no nível de fora"""
    i = 0
    while i < len(s):
        j = s.find('{', i)
        if j < 0: return
        k, n = j + 1, 1
        while n: n += {'{': 1, '}': -1}.get(s[k], 0); k += 1
        yield s[i:j].strip().split(';')[-1].strip(), s[j + 1:k - 1]; i = k
def decl(s):
    o, p, n = [], '', 0
    for c in s:
        n += {'(': 1, ')': -1}.get(c, 0)
        if c == ';' and not n: o.append(p); p = ''
        else: p += c
    o.append(p); return [tuple(x.strip() for x in d.split(':', 1)) for d in o if ':' in d]
def virgulas(s):
    o, p, n = [], '', 0
    for c in s:
        n += {'(': 1, ')': -1}.get(c, 0)
        if c == ',' and not n: o.append(p); p = ''
        else: p += c
    return o + [p]
VARS = {}
raiz_ilha = {}   # variáveis de cor definidas fora do :root, que as ilhas também precisam recuperar
def var(escura, clara):
    if escura == clara: return escura
    return 'var(--k%d)' % VARS.setdefault((escura, clara), len(VARS))
def regra(sel, corpo):
    d = decl(corpo); fs = ' '.join(v for p, v in d if p.startswith('background')); vivo = 'var(--roxo)' in fs
    for m in COR.finditer(fs):
        c = le_cor(m[0]); L, C, H = oklch(c); vivo = vivo or (c[3] > .8 and C > .12 and .3 < L < .75)
    branco = any(le_cor(m[0])[3] > .85 and oklch(le_cor(m[0]))[0] > .9 for m in COR.finditer(fs)); sobre = 'vivo' if vivo else 'branco' if branco else ''; o = []
    for p, v in d:
        if not COR.search(v):
            # sem cor escrita também vai: senão uma regra geral repetida aqui passaria na frente da específica
            if re.match(r'(color|background|box-shadow|border(?!-radius|-collapse|-spacing)|fill|stroke(?!-width|-line|-dash)|text-shadow|outline)', p): o.append((p, v))
            continue
        if re.search(r'color$|^fill|^stroke', p) and 'background' not in p and 'border' not in p: f = lambda m: var(m[0], escreve(texto(le_cor(m[0]), sobre)))
        elif 'text-shadow' in p: f = lambda m: var(m[0], 'rgba(255,255,255,0)')
        elif 'shadow' in p: o.append((p, ','.join(pedaco if not COR.search(pedaco) else COR.sub(lambda m: var(m[0], sombra(m[0])), pedaco) for pedaco in virgulas(v)))); continue
        else: f = lambda m: var(m[0], escreve(fundo(le_cor(m[0]))))
        o.append((p, COR.sub(f, v)))
    return o
def sai(sels): return ','.join('.dia' + ('' if s in (':root', 'html') else ' ' + s) for s in map(str.strip, virgulas(sels)))
def folha(s, raiz):
    o = ''
    for cab, corpo in blocos(s):
        if cab.startswith(('@font-face', '@keyframes', '@-webkit-keyframes')): continue
        if cab.startswith('@'):
            d = folha(corpo, raiz); o += cab + '{' + d + '}\n' if d else ''; continue
        if cab == ':root':
            for p, v in decl(corpo):
                if COR.search(v): raiz[p] = v
            continue
        if '.a-claro' in cab or '.a-escuro' in cab: continue   # miniaturas da escolha: mostram as duas aparências
        d = regra(cab, corpo)
        if cab == '.cel': raiz_ilha.update((p, v) for p, v in decl(corpo) if p.startswith('--') and COR.search(v))
        if d: o += sai(cab) + '{' + ';'.join(p + ':' + v for p, v in d) + '}\n'
    return o
def gera():
    raiz, o = {}, ''
    for f in FOLHAS: o += folha(re.sub(r'/\*.*?\*/', '', open(os.path.join(RAIZ, f)).read(), flags=re.S), raiz)
    claros = {'--preto': '#ffffff', '--bloco1': '#2c1b57', '--bloco2': '#150a2e', '--placa': '#f4f0fb', '--texto': '#1d1033', '--apoio': '#6a5d83', '--roxo': '#7a35ee', '--lilas': '#6a25dc'}
    for p, v in raiz.items(): claros.setdefault(p, v)
    vs = lambda i: ''.join('--k%d:%s;' % (n, par[i]) for par, n in VARS.items())
    extra = open(os.path.join(RAIZ, 'scripts/claro_extra.css')).read() if os.path.exists(os.path.join(RAIZ, 'scripts/claro_extra.css')) else ''
    topo = '/* Gerado por scripts/modo_claro.py. Não editar aqui: mudar as folhas escuras ou scripts/claro_extra.css e rodar o script. */\n'
    topo += '.dia{color-scheme:light;' + ''.join('%s:%s;' % x for x in claros.items()) + vs(1) + '}\n'
    topo += ','.join('.dia ' + x for x in ILHAS.split(',')) + '{' + ''.join('%s:%s;' % x for x in list(raiz.items()) + list(raiz_ilha.items())) + vs(0) + 'color:var(--texto)}\n'
    open(os.path.join(RAIZ, 'claro.css'), 'w').write(topo + o + re.sub(r'/\*.*?\*/\n?', '', extra, flags=re.S)); print('claro.css', len(topo + o + extra), 'bytes,', len(VARS), 'cores')
gera()
