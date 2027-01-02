#!/usr/bin/env python3
"""O que é do Brasil no On demand, refeito uma vez por dia:
- dados/destaques.json: lançamentos populares que estão em streaming no Brasil, para o topo da tela.
- dados/top10.json: os dez de cada streaming no Brasil. Serviço que não existe aqui usa os EUA e, se também não existir lá, o país dele.
- dados/sinopses/00.json a 99.json: sinopses em português do Brasil, separadas pelos dois últimos números do código do IMDb.
Na Netflix vale o Top 10 oficial do Brasil, que ela publica toda semana. Nos outros, que não publicam, vale a ordem de procura do JustWatch naquele país.
Títulos, serviços e sinopses vêm do JustWatch, em poucas consultas por dia, para uso pessoal e sem fins comerciais, com crédito na tela. Capa, logo e ficha vêm do Cinemeta, o catálogo oficial do Stremio.
Cada parte é independente: se uma falhar, vale o que já estava guardado."""
import datetime, glob, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); DADOS, ACERVO = f'{RAIZ}/dados', f'{RAIZ}/acervo'
DIAS, QUANTOS = 270, 16; HOJE = datetime.date.today()
# código do serviço no JustWatch (com os planos com anúncio e os canais dentro de outros) -> código do Fêstiflix, em SERVICOS no cinema.js
NO_BRASIL = {'nfx': 'nfx', 'nfa': 'nfx', 'prv': 'amp', 'pva': 'amp', 'mxx': 'hbm', 'aho': 'hbm', 'dnp': 'dnp', 'atp': 'atp', 'avl': 'atp', 'pmp': 'pmp', 'app': 'pmp', 'ppa': 'pmp', 'ppp': 'pmp', 'gop': 'gop', 'cru': 'cru', 'cra': 'cru', 'mbi': 'mbi', 'amu': 'mbi'}
# código do Fêstiflix -> (país do ranking, código no JustWatch). Brasil primeiro, depois EUA, depois o país do serviço
TOP = {'nfx': ('BR', 'nfx'), 'hbm': ('BR', 'mxx'), 'dnp': ('BR', 'dnp'), 'amp': ('BR', 'prv'), 'atp': ('BR', 'atp'), 'pmp': ('BR', 'pmp'), 'gop': ('BR', 'gop'), 'cru': ('BR', 'cru'), 'mbi': ('BR', 'mbi'), 'cts': ('BR', 'cts'), 'mgl': ('BR', 'mgl'), 'sha': ('BR', 'sha'),
       'hlu': ('US', 'hlu'), 'pcp': ('US', 'pcp'), 'stz': ('US', 'stz'), 'shd': ('US', 'shd'), 'dpe': ('US', 'dpu'), 'nfk': ('US', 'nfk'), 'vik': ('US', 'vik'), 'bbo': ('US', 'bbo'), 'act': ('US', 'act'), 'crc': ('US', 'crc'), 'iqi': ('US', 'iqi'),
       'sst': ('ES', 'sst'), 'hay': ('GB', 'hay'), 'sgo': ('GB', 'skg'), 'itv': ('GB', 'itv'), 'bbc': ('GB', 'bbc'), 'al4': ('GB', 'al4'), 'jhs': ('IN', 'jhs'), 'zee': ('IN', 'zee'), 'sonyliv': ('IN', 'snl'), 'nlz': ('NL', 'nlz'), 'vil': ('NL', 'vil'), 'cpd': ('FR', 'cpd'), 'mp9': ('ES', 'mp9')}
TIPOS = (('MOVIE', 'movie'), ('SHOW', 'series')); UA = {'User-Agent': 'Mozilla/5.0 (compatible; Festiflix, uso pessoal)'}
CAMPOS = 'title originalTitle shortDescription posterUrl originalReleaseYear originalReleaseDate productionCountries externalIds { imdbId } scoring { imdbScore }'
sinopses = {}   # código do IMDb -> sinopse em português, juntada de todas as consultas

def pegar(u, corpo=None):
    for vez in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, data=json.dumps(corpo).encode() if corpo else None, headers={**UA, 'Content-Type': 'application/json'}), timeout=40))
        except Exception:
            if vez == 2: raise
            time.sleep(2 + vez * 3)
def jw(consulta, **v):
    d = pegar('https://apis.justwatch.com/graphql', {'query': consulta, 'variables': v})
    if d.get('errors'): raise RuntimeError(json.dumps(d['errors'])[:300])
    return d['data']
def abre(u):
    try: r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25); return r.status == 200 and r.headers.get('Content-Type', '').startswith('image/')
    except Exception: return False
def ler(arq):
    try: return json.load(open(arq))
    except Exception: return {}
def gravar(d, nome, base=True):
    for p in [DADOS] + ([ACERVO] if base and '--base' in sys.argv else []):
        os.makedirs(os.path.dirname(f'{p}/{nome}'), exist_ok=True); json.dump(d, open(f'{p}/{nome}', 'w'), ensure_ascii=False, separators=(',', ':'))
def letras(s): return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', (s or '').lower()))

PT = set('de que um uma do da em para com não seu sua os ao é e se por mas dos das no na quando mais ele ela'.split()); OUTRAS = set('the of and to is his her with for that on el los las una y su con der die und le les des et het een van'.split())
def em_portugues(t): w = re.findall(r'[a-zà-ú]+', t.lower()); a, b = sum(x in PT for x in w), sum(x in OUTRAS for x in w); return a > b and a >= len(w) * .08
def imdb(c): i = (c.get('externalIds') or {}).get('imdbId') or ''; return i if re.fullmatch(r'tt\d+', i) else ''
def anotar(c):
    i, t = imdb(c), re.sub(r'\s+', ' ', c.get('shortDescription') or '').strip()
    if i and len(t) > 20 and em_portugues(t): sinopses[i] = t if len(t) <= 900 else t[:t.rfind('.', 0, 900) + 1] or t[:900]
    return i

# ---------- destaque ----------
def populares(tipo):
    desde = HOJE - datetime.timedelta(days=DIAS)
    d = jw('query P($f: TitleFilter) { popularTitles(country: BR, filter: $f, first: 70, sortBy: POPULAR) { edges { node { content(country: BR, language: "pt-BR") { ' + CAMPOS + ' } offers(country: BR, platform: WEB) { monetizationType package { shortName } } } } } }',
           f={'objectTypes': [tipo], 'monetizationTypes': ['FLATRATE', 'FREE', 'ADS'], 'releaseYear': {'min': desde.year}}); l = []
    for e in d['popularTitles']['edges']:
        c = e['node']['content']; i = anotar(c); q = c.get('originalReleaseDate') or ''; sv = []
        for o in e['node']['offers'] or []:
            s = NO_BRASIL.get(o['package']['shortName'])
            if s and s not in sv and o['monetizationType'] in ('FLATRATE', 'FREE', 'ADS'): sv.append(s)
        if i and sv and desde.isoformat() <= q <= HOJE.isoformat(): l.append((i, titulo(c), sv))
    return l
def ficha(x, tipo):
    i, br, sv = x
    try: m = pegar(f'https://v3-cinemeta.strem.io/meta/{tipo}/{i}.json').get('meta') or {}
    except Exception: return None
    if not m.get('name') or not m.get('background') or not m.get('logo') or not abre(m['background']) or not abre(m['logo']): return None
    return dict(id=i, type=tipo, name=m['name'], br=br, poster=m.get('poster') or '', background=m['background'], logo=m['logo'], releaseInfo=str(m.get('releaseInfo') or m.get('year') or ''), genres=(m.get('genres') or m.get('genre') or [])[:3], imdbRating=str(m.get('imdbRating') or ''), sv=sv)
def destaques():
    d = dict(q=HOJE.isoformat())
    for no, tipo in TIPOS:
        with ThreadPoolExecutor(6) as p: l = [x for x in p.map(lambda x: ficha(x, tipo), populares(no)[:30]) if x]
        if len(l) < 6: raise RuntimeError(f'poucos resultados de {tipo}: {len(l)}')
        d[tipo] = l[:QUANTOS]
    gravar(d, 'destaques.json'); print('destaques:', ', '.join(x['br'] for x in d['movie'][:8]))

# ---------- top 10 ----------
def netflix():
    """As 20 linhas mais novas do Brasil no arquivo que a Netflix publica. Ele tem 34 MB e vem por país, em ordem alfabética: basta ler até o Brasil."""
    l, semana = [], ''
    with urllib.request.urlopen(urllib.request.Request('https://www.netflix.com/tudum/top10/data/all-weeks-countries.tsv', headers=UA), timeout=60) as r:
        for b in r:
            p = b.decode('utf-8', 'replace').rstrip('\r\n').split('\t')
            if len(p) > 5 and p[1] == 'BR':
                semana = semana or p[2]
                if p[2] != semana: break
                l.append(('movie' if p[3] == 'Films' else 'series', int(p[4]), p[5]))
            elif l: break
    if len(l) < 12 or (HOJE - datetime.date.fromisoformat(semana)).days > 21: raise RuntimeError(f'Netflix sem lista nova: {len(l)} {semana}')
    return semana, l
def achar(nome, tipo):
    """O título do ranking da Netflix vem em inglês, sem código. Procura pelo nome entre os que estão na Netflix daqui e, se não achar, no Cinemeta."""
    d = jw('query P($f: TitleFilter) { popularTitles(country: BR, filter: $f, first: 6, sortBy: POPULAR) { edges { node { en: content(country: US, language: "en") { title originalTitle } content(country: BR, language: "pt-BR") { ' + CAMPOS + ' } } } } }',
           f={'searchQuery': nome, 'packages': ['nfx'], 'objectTypes': ['MOVIE' if tipo == 'movie' else 'SHOW']}); n = letras(nome); l = [e['node'] for e in d['popularTitles']['edges'] if imdb(e['node']['content'])]
    nomes = lambda x: [y for y in (letras(x['en']['title']), letras(x['content']['title']), letras(x['content']['originalTitle']), letras(x['en']['originalTitle'])) if y]
    x = next((x for x in l if n in nomes(x)), None) or next((x for x in l if any(len(y) > 7 and (y in n or n in y) for y in nomes(x))), None)
    if x: return x['content']
    for m in (pegar(f'https://v3-cinemeta.strem.io/catalog/{tipo}/top/search={urllib.parse.quote(nome)}.json').get('metas') or [])[:5]:
        if letras(m.get('name')) == n and re.fullmatch(r'tt\d+', m.get('id', '')): return dict(title=m['name'], externalIds=dict(imdbId=m['id']), originalReleaseYear=str(m.get('releaseInfo') or '')[:4], scoring=None, posterUrl='', shortDescription='')
def titulo(c):
    """Produção brasileira às vezes vem com o nome internacional: nesse caso vale o original."""
    o = (c.get('originalTitle') or '').strip(); return o if o and (c.get('productionCountries') or [''])[0] == 'BR' else (c.get('title') or '').strip()
def top10():
    antes = ler(f'{DADOS}/top10.json') or ler(f'{ACERVO}/top10.json'); capas = {x['id']: x['poster'] for s in (antes.get('s') or {}).values() for t in ('movie', 'series') for x in s.get(t) or []}; veio, pedidos = {}, [(s, p, c, no, tipo) for s, (p, c) in TOP.items() for no, tipo in TIPOS]
    for n in range(0, len(pedidos), 8):
        parte = pedidos[n:n + 8]
        try: d = jw('query T { ' + ' '.join(f'{s}_{tipo}: popularTitles(country: {p}, filter: {{objectTypes: [{no}], packages: ["{c}"]}}, first: 16, sortBy: POPULAR) {{ edges {{ node {{ content(country: {p}, language: "pt-BR") {{ {CAMPOS} }} }} }} }}' for s, p, c, no, tipo in parte) + ' }')
        except Exception as e: print('  sem resposta para', [x[0] for x in parte], str(e)[:120]); continue
        for s, p, c, no, tipo in parte:
            l, ja = [], set()
            for e in (d.get(f'{s}_{tipo}') or {}).get('edges') or []:
                x = e['node']['content']; i = anotar(x)
                if i and i not in ja and len(l) < 10: ja.add(i); l.append((len(l) + 1, x))
            veio[s, tipo] = l
    oficial = {}
    try:
        semana, l = netflix(); velho = (antes.get('s') or {}).get('nfx') or {}
        if velho.get('w') == semana: oficial = {t: velho[t] for t in ('movie', 'series')}
        else:
            for t in ('movie', 'series'):
                r = []
                for tipo, pos, nome in l:
                    if tipo != t: continue
                    c = achar(nome, tipo); i = c and anotar(c)
                    if i: r.append((pos, c))
                    else: print('  não achei na Netflix:', tipo, pos, nome)
                if len(r) >= 7: veio['nfx', t] = r
                else: semana = ''
    except Exception as e: semana = ''; print('  Netflix pela procura:', str(e)[:160])
    falta = {imdb(c): c for l in veio.values() for _, c in l if imdb(c) not in capas}
    def capa(i):
        u = f'https://images.metahub.space/poster/small/{i}/img'; p = falta[i].get('posterUrl') or ''
        return i, u if abre(u) or not p else 'https://images.justwatch.com' + p.replace('{profile}', 's332').replace('{format}', 'jpg')
    with ThreadPoolExecutor(8) as p: capas.update(p.map(capa, falta))
    s = {}
    for k, (pais, _) in TOP.items():
        x = {t: [dict(id=imdb(c), type=t, name=titulo(c), poster=capas[imdb(c)], releaseInfo=str(c.get('originalReleaseYear') or ''), imdbRating=str((c.get('scoring') or {}).get('imdbScore') or ''), pos=n) for n, c in veio.get((k, t)) or []] for t in ('movie', 'series')}
        if k == 'nfx' and semana: x.update(oficial); x['w'] = semana
        if x['movie'] or x['series']: s[k] = dict(p=pais, **x)
        elif k in (antes.get('s') or {}): s[k] = antes['s'][k]
    if len(s) < 8 or len(s.get('nfx', {}).get('movie') or []) < 7: raise RuntimeError(f'poucos serviços: {len(s)}')
    gravar(dict(q=HOJE.isoformat(), s=s), 'top10.json'); print('top 10:', len(s), 'serviços;', ' '.join(f'{k}:{v["p"]}:{len(v["movie"])}+{len(v["series"])}' for k, v in s.items()))

# ---------- sinopses ----------
def guardar_sinopses():
    """Uma vez por semana, também as dos mais procurados no Brasil. O que já estava guardado fica."""
    marca = f'{DADOS}/sinopses/q.json'; feito = ler(marca).get('q') or '2000-01-01'
    if (HOJE - datetime.date.fromisoformat(feito)).days >= 7:
        for no, _ in TIPOS:
            fim = None
            for _ in range(5):
                d = jw('query P($f: TitleFilter, $a: String) { popularTitles(country: BR, filter: $f, first: 100, after: $a, sortBy: POPULAR) { pageInfo { endCursor hasNextPage } edges { node { content(country: BR, language: "pt-BR") { ' + CAMPOS + ' } } } } }', f={'objectTypes': [no]}, a=fim)['popularTitles']
                for e in d['edges']: anotar(e['node']['content'])
                fim = d['pageInfo']['endCursor']
                if not d['pageInfo']['hasNextPage']: break
        feito = HOJE.isoformat()
    por = {}
    for i, t in sinopses.items(): por.setdefault(i[-2:], {})[i] = t
    for k, v in por.items(): gravar({**ler(f'{DADOS}/sinopses/{k}.json'), **v}, f'sinopses/{k}.json', False)
    gravar(dict(q=feito), 'sinopses/q.json', False); print('sinopses: novas', len(sinopses), 'guardadas', sum(len(ler(a)) for a in glob.glob(f'{DADOS}/sinopses/[0-9][0-9].json')))

if __name__ == '__main__':
    ruim = 0
    for parte in (destaques, top10, guardar_sinopses):
        try: parte()
        except Exception as e: ruim += 1; print(parte.__name__, 'falhou:', type(e).__name__, str(e)[:300])
    sys.exit(1 if ruim == 3 else 0)
