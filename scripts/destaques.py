#!/usr/bin/env python3
"""Destaque do On demand: lançamentos populares que estão em streaming no Brasil. Grava dados/destaques.json.
A ordem de procura no Brasil, o título brasileiro e os serviços vêm do JustWatch (duas consultas por dia, uso pessoal e sem fins comerciais, com crédito na tela). Capa, logo e ficha vêm do Cinemeta, o catálogo oficial do Stremio.
Só entra o que estreou há menos de 9 meses, está em algum streaming por assinatura ou grátis e tem imagem de fundo e logo. Se algo falhar, vale a lista anterior."""
import datetime, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ARQ = f'{RAIZ}/dados/destaques.json'; BASE = f'{RAIZ}/acervo/destaques.json'
DIAS, QUANTOS = 270, 16
# código do serviço no JustWatch (com os planos com anúncio e os canais dentro de outros) -> código do Fêstiflix, em SERVICOS no cinema.js
SERVICOS = {'nfx': 'nfx', 'nfa': 'nfx', 'prv': 'amp', 'pva': 'amp', 'mxx': 'hbm', 'aho': 'hbm', 'dnp': 'dnp', 'atp': 'atp', 'avl': 'atp', 'pmp': 'pmp', 'app': 'pmp', 'ppa': 'pmp', 'ppp': 'pmp', 'gop': 'gop', 'cru': 'cru', 'cra': 'cru', 'mbi': 'mbi', 'amu': 'mbi', 'clv': 'clv', 'dpe': 'dpe'}
CONSULTA = '''query P($filter: TitleFilter) { popularTitles(country: BR, filter: $filter, first: 70, sortBy: POPULAR) { edges { node {
  content(country: BR, language: "pt-BR") { title originalReleaseDate externalIds { imdbId } } offers(country: BR, platform: WEB) { monetizationType package { shortName } } } } } }'''
UA = {'User-Agent': 'Mozilla/5.0 (compatible; Festiflix, uso pessoal)'}

def pegar(u, corpo=None):
    for vez in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, data=json.dumps(corpo).encode() if corpo else None, headers={**UA, 'Content-Type': 'application/json'}), timeout=30))
        except Exception:
            if vez == 2: raise
            time.sleep(2 + vez * 3)
def abre(u):
    try: r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25); return r.status == 200 and r.headers.get('Content-Type', '').startswith('image/')
    except Exception: return False

def populares(tipo):
    hoje = datetime.date.today(); desde = hoje - datetime.timedelta(days=DIAS)
    d = pegar('https://apis.justwatch.com/graphql', {'query': CONSULTA, 'variables': {'filter': {'objectTypes': [tipo], 'monetizationTypes': ['FLATRATE', 'FREE', 'ADS'], 'releaseYear': {'min': desde.year}}}})
    if d.get('errors'): raise RuntimeError(json.dumps(d['errors'])[:300])
    l = []
    for e in d['data']['popularTitles']['edges']:
        c = e['node']['content']; i = (c.get('externalIds') or {}).get('imdbId') or ''; q = c.get('originalReleaseDate') or ''; sv = []
        for o in e['node']['offers'] or []:
            s = SERVICOS.get(o['package']['shortName'])
            if s and s not in sv and o['monetizationType'] in ('FLATRATE', 'FREE', 'ADS'): sv.append(s)
        if i.startswith('tt') and sv and desde.isoformat() <= q <= hoje.isoformat(): l.append((i, c['title'].strip(), sv))
    return l

def ficha(x, tipo):
    i, br, sv = x
    try: m = pegar(f'https://v3-cinemeta.strem.io/meta/{tipo}/{i}.json').get('meta') or {}
    except Exception: return None
    if not m.get('name') or not m.get('background') or not m.get('logo') or not abre(m['background']) or not abre(m['logo']): return None
    return dict(id=i, type=tipo, name=m['name'], br=br, poster=m.get('poster') or '', background=m['background'], logo=m['logo'], releaseInfo=str(m.get('releaseInfo') or m.get('year') or ''), genres=(m.get('genres') or m.get('genre') or [])[:3], imdbRating=str(m.get('imdbRating') or ''), sv=sv)

def lista(jw, tipo):
    with ThreadPoolExecutor(6) as p: l = [x for x in p.map(lambda x: ficha(x, tipo), populares(jw)[:30]) if x]
    if len(l) < 6: raise RuntimeError(f'poucos resultados de {tipo}: {len(l)}')
    return l[:QUANTOS]

if __name__ == '__main__':
    d = dict(q=datetime.date.today().isoformat(), movie=lista('MOVIE', 'movie'), series=lista('SHOW', 'series'))
    for arq in [ARQ] + ([BASE] if '--base' in sys.argv else []):
        os.makedirs(os.path.dirname(arq), exist_ok=True); json.dump(d, open(arq, 'w'), ensure_ascii=False, separators=(',', ':'))
    for t in ('movie', 'series'): print(t, len(d[t])); [print('  ', x['id'], x['br'], '|', x['name'], '|', x['releaseInfo'], '|', ' '.join(x['sv'])) for x in d[t]]
