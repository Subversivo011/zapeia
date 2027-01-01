"""Logos sem caixa: recorta os que vieram num quadrado de cor lisa, deixa os que são uma arte inteira cobrirem o bloco
e guarda a cor de cada um. Cada logo passa aqui uma vez só; o resultado fica em logos/indice.json como [arquivo, tipo, cor].
Tipo: 0 recortado no escuro, 2 recortado sobre a própria cor, 3 arte que cobre o bloco inteiro, 4 arte larga."""
import colorsys, json, os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); sys.path.insert(0, AQUI)

def hexa(c): return '%02x%02x%02x' % tuple(int(max(0, min(255, x))) for x in c[:3])

def cor_viva(a):
    """A cor que mais aparece no logo, sem contar branco, preto e cinza."""
    im = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA'); im.thumbnail((40, 40)); soma = {}
    p = np.asarray(im).reshape(-1, 4) / 255.
    for r, g, b, al in p:
        if al < .5: continue
        h, s, v = colorsys.rgb_to_hsv(r, g, b); peso = s * v
        if peso < .18: continue
        x = soma.setdefault(int(h * 18), [0, 0, 0, 0]); x[0] += peso; x[1] += r * peso; x[2] += g * peso; x[3] += b * peso
    if not soma: return ''
    m = max(soma.values()); return hexa([255 * x / m[0] for x in m[1:]]) if m[0] > 6 else ''

NOITE, PADRAO = np.array([13., 7., 24.]), np.array([44., 17., 96.])
def claridade(c):
    c = np.asarray(c, float) / 255.; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); return c @ np.array([.2126, .7152, .0722])

def piso(a, cor):
    """Escolhe o fundo em que o logo se destaca. Devolve (cor do bloco, é claro?).
    Mede o contraste de cada ponto do logo: tenta a cor do canal em tons cada vez mais escuros e, se ele for escuro demais, um bloco claro."""
    p = a[a[..., 3] > 130][:, :3]
    if not len(p): return '', False
    p = p[::max(1, len(p) // 4000)]; L = claridade(p); base = np.array([int(cor[i:i + 2], 16) for i in (0, 2, 4)], float) if cor else PADRAO
    h = colorsys.rgb_to_hsv(*(base / 255.))[0] * 360
    if cor and 34 < h < 78: base = np.array([88., 40., 190.])                      # amarelo escurecido vira lama; sobre roxo ele brilha
    def destaque(f): l = claridade(f); return float(((np.maximum(L, l) + .05) / (np.minimum(L, l) + .05) >= 4).mean())
    escuros = [base * k + NOITE * (1 - k) for k in (.46, .34, .24, .15, .07)]; claro = base * .1 + np.array([250., 248., 255.]) * .9
    notas = [destaque(f) for f in escuros]; bom = destaque(claro)
    # letra preta some no escuro mesmo quando o resto do logo aparece bem
    sumido = float((L < .012).mean()); apagado = float((L > .82).mean())
    if sumido > .05 and apagado < .02 and bom > .6: return hexa(claro), True
    for f, n in zip(escuros, notas):
        if n >= .84: return hexa(f), False
    if bom >= .78 and bom > max(notas) + .06 and apagado < .04: return hexa(claro), True
    return hexa(escuros[int(np.argmax(notas))]), False

def aparar(a):
    cx = Image.fromarray((a[..., 3] > 14).astype('uint8') * 255).getbbox(); return a[cx[1]:cx[3], cx[0]:cx[2]] if cx else a

def no_piso(a, cor):
    k, claro = piso(a, cor); return a, 2 if claro else 0, k

def recortar(im, placa):
    a = np.asarray(im.convert('RGBA')).astype(float); h, w = a.shape[:2]
    if not placa: return no_piso(a, cor_viva(a))
    m = max(1, round(min(h, w) * .012)); b = a[m:h - m, m:w - m] if min(h, w) > 40 else a          # a compressão suja a beirada
    borda = np.concatenate([b[0], b[-1], b[:, 0], b[:, -1]])[:, :3]; cor = np.median(borda, axis=0); lisa = (np.abs(borda - cor).max(1) < 20).mean()
    if lisa >= .8:
        d = np.abs(b[..., :3] - cor).max(2); al = np.clip((d - 14) / 62., 0, 1); vis = (al > .5).mean()
        if .012 < vis < .8:
            o = b.copy(); f = np.maximum(al, .08)[..., None]; o[..., :3] = np.clip((b[..., :3] - cor * (1 - f)) / f, 0, 255); o[..., 3] = al * 255; o = aparar(o)
            if cor.max() < 62: return no_piso(o, cor_viva(o))
            if cor.min() > 205 and cor.max() - cor.min() < 26:                                       # fundo claro neutro: vai para o escuro, com as letras clareadas
                try:
                    from logos import clarear
                    c = clarear(o); k, claro = piso(c, cor_viva(c)); base = [int(k[i:i + 2], 16) for i in (0, 2, 4)] if k else NOITE; v = c[c[..., 3] > 130][:, :3]
                    if claro or ((claridade(v) + .05) / (claridade(base) + .05) >= 3.1).mean() > .7: return c, 2 if claro else 0, k
                    return o, 2, hexa(cor)                                                       # clareado não convence: fica como nasceu, no claro
                except ImportError: pass
            return o, 2, hexa(cor)
    return a, 4 if w > h * 1.34 else 3, hexa(borda.mean(0) * .8)

def processar(indice):
    """Passa pelos logos que ainda não foram recortados. Devolve {nome antigo: nome novo}."""
    de = {}
    for u, r in indice.items():
        if not r or len(r) > 2: continue
        p = f'{RAIZ}/logos/{r[0]}.webp'
        if not os.path.exists(p): continue
        try:
            im = Image.open(p); im.load(); a, tipo, cor = recortar(im, r[1]); novo = r[0]
            if r[1]:                                                                                 # nome novo: quem guardou a imagem antiga busca a nova
                novo = r[0][:12] + 'r'; Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA').save(f'{RAIZ}/logos/{novo}.webp', 'WEBP', quality=84, alpha_quality=85, method=6); os.remove(p)
            de[r[0]] = novo; indice[u] = [novo, tipo, cor]
        except Exception as e: print('  ', r[0], e)
    return de

def main():
    arq = f'{RAIZ}/logos/indice.json'; indice = json.load(open(arq)); de = processar(indice); json.dump(indice, open(arq, 'w'), separators=(',', ':'))
    por = {r[0]: r for r in indice.values() if r and len(r) > 2}; cont = {}
    for n in ('brasil', 'mundo'):
        l = json.load(open(f'{RAIZ}/dados/{n}.json'))
        for c in l:
            r = c.get('l') and por.get(de.get(c['l'], c['l']))
            if not r: continue
            c['l'] = r[0]; c.pop('f', None); c.pop('k', None); cont[n, r[1]] = cont.get((n, r[1]), 0) + 1
            if r[1]: c['f'] = r[1]
            if r[2]: c['k'] = r[2]
        json.dump(l, open(f'{RAIZ}/dados/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Logos recortados agora:', len(de), cont)
if __name__ == '__main__': main()
