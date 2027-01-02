#!/usr/bin/env python3
"""Filmes grátis e legais: lê o catálogo público da Itaú Cultural Play e do Sesc Digital e grava dados/livres.json.
Guarda só o que um guia precisa (título, ano, direção, imagem e o endereço da página oficial). Os dois pedem login próprio, que só funciona no site deles, então abrem lá.
Também acompanha os canais oficiais do YouTube que publicam filmes completos com licença (Europa Filmes, NetMovies e Canal Eba!): só entra o que o dono deixa incorporar, e esses tocam dentro do Fêstiflix.
Se um deles não responder, vale o que já estava guardado."""
import datetime, html, json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ARQ = f'{RAIZ}/dados/livres.json'; BASE = f'{RAIZ}/acervo/livres.json'
IC = 'https://www.itauculturalplay.com.br'; SE = 'https://public.plataforma.producao.sesc.digital/public-area/contents/search/category?page=%d&size=20&birthdate=2001-01-01'
def pegar(u, corpo=None, **h):
    for vez in range(3):
        try:
            r = urllib.request.Request(u, data=json.dumps(corpo).encode() if corpo else None, headers={'User-Agent': 'Mozilla/5.0 (compatible; Festiflix, guia de filmes gratis)', 'Accept': 'application/json, text/plain, */*', **h})
            return json.load(urllib.request.urlopen(r, timeout=30))
        except Exception:
            if vez == 2: raise
            time.sleep(2 + vez * 3)
def limpo(t): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t or ''))).strip()
def curto(t, n=230):
    t = limpo(t)
    if len(t) <= n: return t
    c = t[:n]; p = max(c.rfind('. '), c.rfind('? '), c.rfind('! ')); return c[:p + 1] if p > 90 else c[:c.rfind(' ')] + '…'
def idade(x): x = str(x or '').upper(); m = re.search(r'\d\d', x); return m[0] if m else 'L' if 'L' in x else ''
GEN = {'ficção científica': 'Ficção científica', 'comédia musical': 'Comédia', 'série': 'Série', 'infantil': 'Infantil', 'policial': 'Policial'}

def itau(antes):
    col = next(m['destination']['id'] for m in pegar(IC + '/api/v1/ui/header')['menu'] if 'Filmes' in m['title']); l, cur = [], ''
    for _ in range(40):
        d = pegar(f'{IC}/api/v1/contents/collections/{col}/items?limit=100' + (f'&cursor={cur}' if cur else '')); l += d['items']
        if not d['pageInfo']['hasNextPage']: break
        cur = d['pageInfo']['cursor'].replace('=', '%3D')
    ano = {x['u']: (x.get('a', ''), x.get('e', '')) for x in antes}
    def um(x):
        serie = x['type'] == 'SERIES'; u = f"{IC}/content/{'series' if serie else 'movies'}/{x['slug']}"; a, e = ano.get(u, ('', ''))
        if not a and not serie:
            try: d = pegar(f"{IC}/api/v1/contents/movies/{x['slug']}"); a = str(d.get('releaseYear') or ''); e = d.get('cast') or ''
            except Exception: pass
        gs = [GEN.get(g.lower(), g) for g in x.get('genres') or [] if g != 'Série']
        return dict(s='ic', n=x['title'], u=u, i=x.get('thumbnail') or '', c=x.get('coverUrl') or '', a=a, m=round((x.get('duration') or 0) / 60000), k=idade(x.get('ageRating')), g=gs[:3], o=x.get('region') or '', d=x.get('directors') or '', e=e, r=curto(x.get('synopsis')), t='series' if serie else 'movie')
    with ThreadPoolExecutor(5) as ex: return list(ex.map(um, l))

def sesc(_):
    corpo = {k: [] for k in 'credits specialities formats personalities tags parentalRatings publisherContentSources publisherSescUnits publisherUsers publishers ageGroups'.split()}; corpo.update(categories=[{'id': 6}], searchTerms='', filterTerms=''); l = []
    for n in range(60):
        d = pegar(SE % n, corpo, **{'Content-Type': 'application/json', 'Accept-Language': '1', 'Referer': 'https://sesc.digital/'})['contents']; l += d['content']
        if d['last'] or not d['content']: break
    r, vistos = [], set()
    for x in l:
        tipo = (x.get('mainSpeciality') or {}).get('title'); f = limpo(x.get('catalogCard')); tags = [t['text'].strip().lower() for t in x.get('tags') or [] if t.get('clazz') == 'TAG_DESCRIPTION']
        if tipo in ('programa', 'show', 'espetáculo') or (not tipo and ('Curadoria' in f or 'Dire' not in f)) or x.get('format') != 'FORMAT_VIDEO': continue
        base = re.sub(r'\s*[-–|:]\s*(Ep\.?|Epis[óo]dio)\s*\d+.*$', '', x['title'], flags=re.I).strip()
        if base.lower() in vistos: continue
        vistos.add(base.lower()); a = re.search(r'\|\s*((?:19|20)\d\d)\s*\|', f) or re.search(r'\bAno[^0-9]{0,25}((?:19|20)\d\d)', f); p = re.search(r'([A-ZÀ-Ú][\wÀ-ú ,/]{2,40}?)\s*\|\s*(?:19|20)\d\d', f); m = re.search(r'(\d{2,3})\s*min', f); k = re.search(r'(\d\d)\s*anos|\blivre\b', f, re.I)
        di = re.search(r'Dire[çc][ãa]o(?: Geral)?\s*[:\-–]+\s*(.+?)(?=\s+(?:Elenco|Roteiro|Produ|Filme|Empresa|Ano|Narra|Fotografia|Montagem|Realiza|Trilha|Com)\b|\s{2}|$)', f)
        g = ['Documentário'] if tipo == 'documentário' or 'documentário' in tags or re.search('document', f, re.I) else []; g += [v for t, v in (('comédia', 'Comédia'), ('drama', 'Drama'), ('animação', 'Animação'), ('terror', 'Terror'), ('romance', 'Romance'), ('infantil', 'Infantil'), ('ficção científica', 'Ficção científica')) if t in tags]
        if not g: g = ['Ficção']
        fim = (x.get('endDateAvailability') or '')[:10]
        pais = re.sub(r'^.*?\b(?=Brasil$)', '', p[1].strip()) if p else ('Brasil' if 'cinema brasileiro' in tags else ''); pais = re.sub('^' + re.escape(x['title'].strip()) + r'\s*', '', pais, flags=re.I).strip(' ,|'); pais = pais if len(pais) < 32 and not pais.isupper() else ''
        r.append(dict(s='se', n=base, u='https://sesc.digital/conteudo/filmes-e-series/' + x['customUrl'], i=x.get('thumbnail') or '', c='', a=a[1] if a else '', m=int(m[1]) if m else round((x.get('duration') or 0) / 60), k=(k[1] or 'L') if k else '', g=g[:3], o=pais, d=(re.split(r'\s+(?:Produ\w+|Roteiro|Realiza\w+)\b', di[1])[0].strip(' ,-')[:80] if di else ', '.join(c['title'] for c in (x.get('credits') or [])[:2])), e=', '.join(t['text'] for t in x.get('tags') or [] if t.get('clazz') == 'TAG_PERSONALITY')[:160], r=curto(x.get('shortDescription') or x.get('description')), t='movie', f=fim if fim and fim < '2035' else ''))
    return r

# canais oficiais do YouTube: endereço do canal e listas só de filmes (o RSS de cada uma traz as 15 novidades mais recentes)
CANAIS = {'eu': ('UCxXVNGnoLYuHaudSjm_-lhw', ['PLv8UFQN07mPLtIckBqyE39niLSR-arNu7', 'PLv8UFQN07mPKqDrue9sOpq8ftfhctqPox', 'PLv8UFQN07mPIvg0bTqDo3evxYq_4R9fnk', 'PLv8UFQN07mPKaKNodEkvCQnjPEsYD_oQM', 'PLv8UFQN07mPIAhLZT29vVWRGnP8mGFZKn']),
          'nm': ('UCetITyXUBHTTv0P8UJET7tQ', ['PLhqkN8Gazq5rM_UEUzuO_MesyYsC5syI5']), 'eb': ('UCe6NBXI7ym6TddPh0gEfBvw', ['PLUCAnTAhbeyVOyvRb0Nm1F71P2Y5gmEmY', 'PLUCAnTAhbeyURpqNGfnO3MCEdKpsJRmWV'])}
GENY = [('Terror', 'terror|possess|exorcis'), ('Suspense', 'suspense|thriller'), ('Ação', r'\ba[çc][ãa]o\b'), ('Comédia', 'com[ée]dia'), ('Romance', r'\bromance'), ('Drama', r'\bdrama'), ('Documentário', 'document'), ('Animação', 'anima[çc]'), ('Ficção científica', 'sci-?fi|fic[çc][ãa]o cient'), ('Policial', r'\bpolicial|\bcrime'), ('Aventura', 'aventura'), ('Infantil', 'infantil|fam[ií]lia\\s*\\|'), ('Faroeste', 'faroeste'), ('Guerra', r'\bguerra\b'), ('Musical', 'musical')]
AJUSTE = {'A História Real Que Tocou Milhões: O Terceiro Verso': 'O Terceiro Verso', 'Refuge - Encontro Com A Felicidade': 'Encontro com a Felicidade', 'Obsessão Fatal: A Caçada Implacável de Megan Paige': 'Obsessão Fatal: A Caçada de Megan Paige', 'Através das Sombra': 'Através das Sombras', 'ANOA - A Nova Onda do Apocalipse': 'A Nova Onda do Apocalipse'}
FORA = re.compile('cal[ií]gula', re.I)   # filmes para maiores ficam fora: o app é de família
def sem(t): return re.sub(r'[^a-z0-9]+', '', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode())
def chave(t): return re.sub(r'^(?:o|a|os|as) (?=\w)', '', t.strip().lower()) and sem(re.sub(r'^(?:o|a|os|as) (?=\w)', '', t.strip(), flags=re.I))
def titulo(s, t):
    """Tira do título do vídeo o nome do filme, o ano e o gênero. Devolve None quando não é um filme completo com nome claro."""
    t = re.sub(r'\s+', ' ', html.unescape(unicodedata.normalize('NFKC', t))).strip()
    if re.search(r'membros|trailer|epis[óo]dio|temporada|s[ée]rie|news|#\d+|melhores momentos|cena\b|\blista\b', t, re.I) or not re.search(r'filme|film', t, re.I) or not re.search(r'complet|FilmeDaNoite|acess[ií]vel', t, re.I): return None
    a = re.search(r'\(((?:19|20)\d\d)\)', t); p = [x.strip() for x in re.split(r'\s*[|•]\s*|\s+[-–]\s+(?=filme)', t, flags=re.I) if x.strip()]; n = p[0]
    if re.match(r'filme (?:acess|complet|brasil)', n, re.I) and len(p) > 1: n = p[-1] if 'acess' in n.lower() else p[1]
    n = re.sub(r'\s*\((?:19|20)\d\d\)', '', n); n = re.sub(r'^(?:com|baseado em|do diretor|da diretora|estrelado por)\b[^:]{3,70}:\s*', '', n, flags=re.I); n = re.sub(r'\s+com [A-ZÀ-Ú][\w.]+ [A-ZÀ-Ú].*$', '', n); n = re.sub(r'\s+com [A-ZÀ-Ú]\w+$', '', n) if s == 'nm' else n; n = re.sub(r'^"|"$', '', n).strip(' -–:.')
    n = re.sub(r'\s*\(?\bREMASTERIZAD[OA]\b.*$', '', n, flags=re.I).strip(' -–:.('); m = re.match(r'(.+?)\s*\(([A-Z][^()]{2,40})\)$', n); n = m[1] if m else n
    if re.search('[^\\w\\s.,:;!?&\'’()/%°ºª+-]', n) or not 2 <= len(n) <= 70 or re.match(r'filme\b|assista', n, re.I) or (n.isupper() and len(n) > 24) or n.count('!') > 1: return None
    if n.isupper() and len(n) > 5: n = n.title()
    n = AJUSTE.get(n, n)
    if FORA.search(n): return None
    resto = ' | '.join(p[1:]) + ' |'; g = [nome for nome, r in GENY if re.search(r, resto, re.I)]
    return dict(n=n, a=a[1] if a else '', g=g[:3], o='Brasil' if re.search('filme brasileir|brasileir[oa]s? complet', t, re.I) else '', l='leg' if re.search('legendad', t, re.I) else '', q='4k' if '4K' in t else '', x='ad' if 'acess' in t.lower() else '')
def texto(u):
    for vez in range(2):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (compatible; Festiflix, guia de filmes gratis)', 'Accept-Language': 'pt-BR'}), timeout=30).read().decode('utf8', 'replace')
        except urllib.error.HTTPError as e:
            if e.code in (400, 401, 403, 404): return e.code
        except Exception: pass
        time.sleep(2)
    return 0
def capay(y):
    for n in ('maxresdefault', 'hq720'):
        try: urllib.request.urlopen(urllib.request.Request(f'https://i.ytimg.com/vi/{y}/{n}.jpg', method='HEAD'), timeout=20); return f'https://i.ytimg.com/vi/{y}/{n}.jpg'
        except Exception: pass
    return f'https://i.ytimg.com/vi/{y}/mqdefault.jpg'
def resumo(t):
    for l in (t or '').split('\n'):
        l = re.sub(r'^\s*(?:sinopse|resumo|synopsis)\s*[:\-–]?\s*', '', limpo(l), flags=re.I)
        if len(l) > 90 and not re.search(r'https?://|inscrev|siga|instagram|@|direitos|canal|assista|#\w', l, re.I): return curto(l)
    return ''
def ficha(x):
    """Ano, código do IMDb e sinopse: só quando o nome bate e a duração também (até 6 minutos de diferença)."""
    x['v'] = 1
    try: l = pegar('https://v3-cinemeta.strem.io/catalog/movie/top/search=' + urllib.parse.quote(x['n']) + '.json').get('metas') or []
    except Exception: return x
    certos = []
    for c in [m for m in l if chave(m.get('name') or '') == chave(x['n'])][:5]:
        try: m = pegar('https://v3-cinemeta.strem.io/meta/movie/' + c['id'] + '.json')['meta']
        except Exception: continue
        d = re.search(r'\d+', str(m.get('runtime') or '')); a = str(m.get('releaseInfo') or m.get('year') or '')[:4]; p = m.get('country') or ''
        if x.get('o') == 'Brasil' and p and not re.search('brazil|brasil', p, re.I): continue
        if (x.get('a') and a == x['a']) or (d and x.get('m') and abs(int(d[0]) - x['m']) <= 6): certos.append((c['id'], a, m))
        elif not d: certos.append(None)   # pode ser este, mas não dá para ter certeza
    if len(certos) == 1 and certos[0]: i, a, m = certos[0]; x.update(tt=i, a=a, d=', '.join(m.get('director') or [])[:80], e=', '.join((m.get('cast') or [])[:5])[:160])
    return x
def youtube(s):
    def ler(antes):
        canal, listas = CANAIS[s]; por = {x['y']: x for x in antes}; vistos = 0
        for q in ['channel_id=' + canal, 'playlist_id=UULF' + canal[2:]] + ['playlist_id=' + l for l in listas]:
            f = texto('https://www.youtube.com/feeds/videos.xml?' + q)
            for e in re.findall(r'<entry>.*?</entry>', f, re.S) if isinstance(f, str) else []:
                vistos += 1; y = re.search(r'<yt:videoId>([\w-]{11})<', e); c = re.search(r'<yt:channelId>([^<]+)', e); t = re.search(r'<title>([^<]*)', e); d = re.search(r'<media:description>([^<]*)', e)
                if not (y and t) or (c and c[1].replace('UC', '') not in canal): continue
                if y[1] in por:
                    if not por[y[1]].get('r') and d: por[y[1]]['r'] = resumo(html.unescape(d[1]))
                    continue
                n = titulo(s, t[1])
                if n: por[y[1]] = dict(s=s, y=y[1], u='https://www.youtube.com/watch?v=' + y[1], n=n['n'], a=n['a'], g=n['g'] or ['Filme'], i=capay(y[1]), r=resumo(html.unescape(d[1])) if d else '', t='movie', **{k: n[k] for k in 'lxo'}, w=datetime.date.today().isoformat())
        if not vistos: raise ValueError('RSS não respondeu')
        def vale(x): r = texto('https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote(x['u'])); return r not in (400, 401, 403, 404)   # saiu do ar, ficou privado ou o dono não deixa incorporar
        l = list(por.values())
        with ThreadPoolExecutor(5) as ex: list(ex.map(ficha, [x for x in l if not x.get('v')]))
        with ThreadPoolExecutor(5) as ex: ok = list(ex.map(vale, l))
        if sum(ok) < len(l) * .6: ok = [True] * len(l)
        r, nomes = [], set()
        for x in [x for x, k in zip(l, ok) if k]:
            k = chave(x['n'])
            if k not in nomes: nomes.add(k); r.append(x)
        return r
    return ler

def main():
    try: velho = json.load(open(ARQ if os.path.exists(ARQ) else BASE))['l']
    except Exception: velho = []
    novo = []
    for s, f, minimo in (('eu', youtube('eu'), 60), ('nm', youtube('nm'), 3), ('eb', youtube('eb'), 15), ('ic', itau, 80), ('se', sesc, 40)):
        antes = [x for x in velho if x['s'] == s]
        try:
            l = f(antes)
            if len(l) < minimo: raise ValueError(f'só {len(l)} títulos')
        except Exception as e: print(s, 'não respondeu, segue o anterior:', str(e)[:120]); l = antes
        print(s, len(l)); novo += l
    if not novo: sys.exit('Nada para gravar.')
    try: z = {x['y'] for x in json.load(open(BASE))['l'] if x.get('z')}   # z: o canal só libera em alguns países; aparecem depois dos outros
    except Exception: z = set()
    for x in novo:
        if x.get('y') in z: x['z'] = 1
    for x in novo:
        for k in [k for k, v in x.items() if v in ('', 0, [], None)]: del x[k]
    os.makedirs(f'{RAIZ}/dados', exist_ok=True); json.dump(dict(q=datetime.date.today().isoformat(), l=novo), open(ARQ, 'w'), ensure_ascii=False, separators=(',', ':')); print('dados/livres.json', os.path.getsize(ARQ))
if __name__ == '__main__': main()
