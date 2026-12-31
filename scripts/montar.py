#!/usr/bin/env python3
"""Baixa a base do iptv-org, testa os links, prepara os logos e grava os arquivos que o app lê.

  python3 scripts/montar.py            faz tudo (é o que a rotina diária roda)
  --api PASTA      usa os .json já baixados em PASTA
  --testes ARQ     reaproveita um resultado de teste salvo
"""
import argparse, asyncio, datetime, hashlib, io, json, os, re, ssl, sys, unicodedata, urllib.request
from collections import Counter, OrderedDict
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
try: import cairosvg
except Exception: cairosvg = None   # sem ela, só os logos em SVG ficam de fora
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testar import testar_todos, UA
from logos import tratar
from brasil import ABERTA, GRUPO_BR, PAGOS, ACENTOS, NOMES, PREFERIR

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://iptv-org.github.io/api/'
Image.MAX_IMAGE_PIXELS = 40_000_000

# As categorias do iptv-org agrupadas em poucas prateleiras
GRUPOS = ['aberta', 'noticias', 'esportes', 'filmes', 'infantil', 'musica', 'entretenimento', 'cultura', 'agro', 'religiosos', 'publicos', 'variedades']
DE_PARA = {}
for g, cats in dict(noticias='news business weather', esportes='sports', filmes='movies series classic', infantil='kids animation',
                    musica='music', entretenimento='entertainment comedy lifestyle cooking travel relax family shop auto interactive woman',
                    cultura='culture education documentary science', agro='outdoor', religiosos='religious', publicos='legislative public',
                    variedades='general').items():
    for c in cats.split(): DE_PARA[c] = GRUPOS.index(g)

ABRE = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or None)
def baixar(url, t=60):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=t, context=ABRE) as r: return r.read(8_000_000 if t < 60 else -1)

def sem_acento(s): return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()

def nome_br(cid, nome):
    if cid in NOMES: return NOMES[cid]
    return ' '.join(ACENTOS.get(p, p) for p in nome.split(' '))

# ---------- logos ----------
def preparar_logo(url, grande=False):
    """Devolve [arquivo, é plaquinha?]; o arquivo fica em logos/ e não é baixado de novo."""
    nome = hashlib.md5(url.encode()).hexdigest()[:12]
    try:
        dados = baixar(url, 20)
        if b'<svg' in dados[:3000]:
            if not cairosvg: return None
            dados = cairosvg.svg2png(bytestring=dados, output_width=600, unsafe=False)
        im = Image.open(io.BytesIO(dados)); im.load()
        if max(im.size) > 900: im.thumbnail((900, 900), Image.LANCZOS)
        im, placa = tratar(im)
        if min(im.size) < 8: return None
        im.thumbnail((400, 216) if grande else (208, 112), Image.LANCZOS)
        im.save(f'{RAIZ}/logos/{nome}.webp', 'WEBP', quality=82 if grande else 66, alpha_quality=80 if grande else 55, method=6)
        return [nome, int(placa)]
    except Exception: return None

# ---------- montagem ----------
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--api'); ap.add_argument('--testes')
    ap.add_argument('--logos', type=int, default=1500, help='quantos logos novos preparar por rodada'); a = ap.parse_args()
    ler = (lambda n: json.load(open(f'{a.api}/{n}.json'))) if a.api else (lambda n: json.loads(baixar(API + n + '.json')))
    print('Baixando a base do iptv-org'); canais = {c['id']: c for c in ler('channels')}
    links = ler('streams'); feeds = {(f['channel'], f['id']): f for f in ler('feeds')}; logos = ler('logos')
    principal = {}
    for (c, _), f in feeds.items():
        if f['is_main'] or c not in principal: principal[c] = f
    nomes = json.load(open(f'{RAIZ}/scripts/nomes-pt.json'))

    logo_de = {}
    for l in logos:
        if l['format'] == 'AVIF' or l['format'] == 'SVG' and not cairosvg: continue
        k = (l['channel'], l['feed']); nota = (bool(l['in_use']), l['format'] == 'PNG', l['width'] or 0)
        if k not in logo_de or nota > logo_de[k][0]: logo_de[k] = (nota, l['url'])
    def logo(c, f): return (logo_de.get((c, f)) or logo_de.get((c, None)) or next((v for k, v in logo_de.items() if k[0] == c), (0, None)))[1] if c else None

    # junta as cópias do mesmo canal no mesmo idioma
    grupos = OrderedDict()
    for s in links:
        c = canais.get(s['channel'] or ''); url = s['url']
        if c and (c['is_nsfw'] or c['closed'] or c['id'] in PAGOS): continue
        titulo = c['name'] if c else (s['title'] or '').strip()
        if not titulo or PAGOS_MARCA.search(titulo) or re.search(r'\bxxx\b|porn|adult', titulo, re.I): continue
        f = (feeds.get((s['channel'], s['feed'])) or principal.get(s['channel'])) if c else None
        idiomas = tuple(f['languages']) if f and f['languages'] else ('und',)
        br = bool(c and c['country'] == 'BR')
        chave = (s['channel'] or 't:' + titulo, () if br else idiomas)
        g = grupos.setdefault(chave, dict(c=c, titulo=titulo, idiomas=idiomas, br=br, feed=f, links=[]))
        g['links'].append(s)

    seguros = sorted({s['url'] for g in grupos.values() for s in g['links'] if s['url'].startswith('https://') and '.mpd' not in s['url']})
    if a.testes: teste = json.load(open(a.testes))
    else:
        print('Testando', len(seguros), 'links'); teste = asyncio.run(testar_todos(seguros))
    print('  ', dict(Counter(teste.get(u, '?') for u in seguros)))

    peso = dict(ok=0, nativo=1, bloq=2, lento=3)
    q = lambda s: int(re.match(r'\d+', s['quality'] or '0').group())
    lista = []
    variantes = Counter(k[0] for k in grupos)
    for (cid, _), g in grupos.items():
        c = g['c']; aceitos = ('ok', 'nativo', 'bloq', 'lento') if g['br'] else ('ok', 'nativo', 'bloq')
        bons = [s for s in g['links'] if s['url'].startswith('https://') and teste.get(s['url']) in aceitos]
        bons.sort(key=lambda s: (peso[teste[s['url']]], PREFERIR.get(cid, '~') not in s['url'], abs(q(s) - 720) if q(s) else 999))
        nome = nome_br(cid, g['titulo']) if g['br'] else g['titulo']
        if variantes[cid] > 1 and not g['br'] and g['feed'] and not g['feed']['is_main']:
            extra = g['feed']['name']
            if extra not in ('SD', 'HD') and extra.lower() not in nome.lower(): nome += ' ' + extra
        gr = [GRUPOS.index(x) for x in GRUPO_BR.get(cid, [])] if g['br'] else []
        if not gr: gr = sorted({DE_PARA[x] for x in (c['categories'] if c else []) if x in DE_PARA}) or [GRUPOS.index('variedades')]
        if cid in ABERTA: gr = [0] + [x for x in gr if x not in (0, 11)]
        g.update(id=cid if c else 'x' + hashlib.md5(cid.encode()).hexdigest()[:9], nome=nome, gr=gr, bons=bons[:5], logo=logo(c and c['id'], g['feed'] and g['feed']['id']))
        if variantes[cid] > 1 and not g['br']: g['id'] += '~' + '-'.join(g['idiomas'][:2])
        if bons: lista.append(g)

    # logos: só baixa o que ainda não foi preparado
    os.makedirs(f'{RAIZ}/logos', exist_ok=True); arq = f'{RAIZ}/logos/indice.json'
    indice = json.load(open(arq)) if os.path.exists(arq) else {}
    faltam = [u for u in OrderedDict.fromkeys(g['logo'] for g in sorted(lista, key=lambda g: not g['br']) if g['logo']) if u not in indice]
    if len([g for g in lista if g['br']]) < 60 or len(lista) < 1000: sys.exit('Resultado pequeno demais, algo falhou. Nada muda no site.')
    print(len(faltam), 'logos novos'); faltam = faltam[:a.logos]
    do_br = {g['logo'] for g in lista if g['br']}
    with ThreadPoolExecutor(24) as ex:
        for u, r in zip(faltam, ex.map(lambda u: preparar_logo(u, u in do_br), faltam)): indice[u] = r or 0
    usados = {g['logo'] for g in lista}; indice = {u: r for u, r in indice.items() if u in usados}
    json.dump(indice, open(arq, 'w'), separators=(',', ':'))
    vivos = {r[0] + '.webp' for r in indice.values() if r}
    for x in os.listdir(f'{RAIZ}/logos'):
        if x.endswith('.webp') and x not in vivos: os.remove(f'{RAIZ}/logos/{x}')
    # um logo que falhou hoje ganha nova chance na próxima rodada
    json.dump({u: r for u, r in indice.items() if r}, open(arq, 'w'), separators=(',', ':'))

    def ficha(g):
        melhor = teste[g['bons'][0]['url']]; d = dict(i=g['id'], n=g['nome'], g=g['gr'], u=[s['url'] for s in g['bons']])
        if melhor != 'ok': d['e'] = {'nativo': 1, 'bloq': 2, 'lento': 3}[melhor]
        r = indice.get(g['logo']) if g['logo'] else None
        if r: d['l'] = r[0]; d.update(f=1) if r[1] else None
        if max(q(s) for s in g['bons']) >= 1080: d['q'] = 1
        if not g['br']: d['o'] = list(g['idiomas'][:4]); d['p'] = g['c']['country'] if g['c'] else ''
        return d
    ordem = {c: i for i, c in enumerate(ABERTA)}
    chave = lambda g: (ordem.get(g['id'], 999), peso[teste[g['bons'][0]['url']]] > 1, sem_acento(g['nome']))
    br = [ficha(g) for g in sorted((g for g in lista if g['br']), key=chave)]
    mundo = [ficha(g) for g in sorted((g for g in lista if not g['br']), key=chave)]

    os.makedirs(f'{RAIZ}/dados', exist_ok=True)
    def gravar(n, d): json.dump(d, open(f'{RAIZ}/dados/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    cont = Counter(o for m in mundo for o in m['o']); paises = {m['p'] for m in mundo}
    gravar('brasil', br); gravar('mundo', mundo)
    gravar('info', dict(atualizado=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), brasil=len(br), mundo=len(mundo),
                        idiomas=[[k, nomes['idiomas'].get(k, 'Idioma não informado' if k == 'und' else k), n, nomes['proprios'].get(k, '')] for k, n in sorted(cont.items(), key=lambda x: (x[0] == 'und', -x[1]))],
                        paises={p: nomes['paises'].get(p, {'UK': 'Reino Unido', 'INT': 'Internacional'}.get(p, p)) for p in sorted(paises) if p}))

    # listas para aplicativos de IPTV: aqui entram também os links http, que navegador nenhum abre em site seguro
    TIT = dict(zip(GRUPOS, ['TV aberta', 'Notícias', 'Esportes', 'Filmes e séries', 'Infantil', 'Música', 'Entretenimento', 'Cultura e educação', 'Agro e natureza', 'Religiosos', 'Canais públicos', 'Variedades']))
    def m3u(arq, so_br):
        saida = ['#EXTM3U']
        for g in sorted(grupos.values(), key=lambda g: (not g['br'], ordem.get(g['id'], 999), nomes['idiomas'].get(g['idiomas'][0], 'zz'), sem_acento(g['nome']))):
            if so_br and not g['br']: continue
            pasta = 'Brasil: ' + TIT[GRUPOS[g['gr'][0]]] if g['br'] else nomes['idiomas'].get(g['idiomas'][0], 'Idioma não informado')
            bons = [s for s in g['links'] if teste.get(s['url']) != 'morto']
            bons.sort(key=lambda s: peso.get(teste.get(s['url']), 1.5))
            for s in bons[:3 if so_br else 1]:
                saida.append(f'#EXTINF:-1 tvg-id="{g["id"]}" tvg-logo="{g["logo"] or ""}" group-title="{pasta}",{g["nome"]}')
                if s['referrer']: saida.append('#EXTVLCOPT:http-referrer=' + s['referrer'])
                if s['user_agent']: saida.append('#EXTVLCOPT:http-user-agent=' + s['user_agent'])
                saida.append(s['url'])
        open(f'{RAIZ}/{arq}', 'w').write('\n'.join(saida) + '\n'); return sum(l.startswith('#EXTINF') for l in saida)
    print('Listas:', m3u('brasil.m3u', True), 'no Brasil,', m3u('tudo.m3u', False), 'no total')
    print('Brasil:', len(br), '| Mundo:', len(mundo), '| Idiomas:', len(cont), '| Logos:', sum(bool(r) for r in indice.values()))

PAGOS_MARCA = re.compile(r'\b(HBO|ESPN\d?|Telecine|Cinemax|Showtime|Starz|SporTV|Premiere FC|Combate|Sky (Sports?|Cinema|Uno|Atlantic)|beIN|DAZN|TNT Sports|Fox Sports|Eurosport|Star Sports|Movistar|Disney|Nickelodeon|Nick Jr|Cartoon Network|Win Sports|TyC Sports|SuperSport)\b', re.I)
if __name__ == '__main__': main()
