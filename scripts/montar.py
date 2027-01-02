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
from testar import testar_todos, HEVC, UA
from logos import tratar
import recorte
from gratis import canais_gratis, chave as chave_nome, simples, SERVICOS
from brasil import ABERTA, GRUPO_BR, PAGOS, ACENTOS, NOMES, PREFERIR, BERCO

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://iptv-org.github.io/api/'
Image.MAX_IMAGE_PIXELS = 40_000_000

# As categorias do iptv-org agrupadas em poucas prateleiras
GRUPOS = ['aberta', 'noticias', 'esportes', 'filmes', 'infantil', 'musica', 'entretenimento', 'cultura', 'agro', 'religiosos', 'publicos', 'variedades'] + SERVICOS   # os serviços dizem de onde o canal vem, sempre junto com o tema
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

def logo_pluto(links):
    """A Pluto TV publica o logo de cada canal dela; serve para quem não tem logo na base do iptv-org."""
    for l in links:
        m = re.search(r'jmp2\.uk/plu-([0-9a-f]{24})', l['url'])
        if m: return [f'https://images.pluto.tv/channels/{m[1]}/colorLogoPNG.png']
    return []

# ---------- montagem ----------
def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--api'); ap.add_argument('--testes')
    ap.add_argument('--logos', type=int, default=6000, help='quantos logos novos preparar por rodada'); a = ap.parse_args()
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

    # a lista oficial do Brasil no iptv-org: inclui canais de fora feitos para cá, como os da Pluto TV
    lista_br = open(f'{a.api}/br.m3u').read() if a.api else baixar('https://iptv-org.github.io/iptv/countries/br.m3u').decode()
    do_brasil = set(re.findall(r'tvg-id="([^"@]+@[^"]+)"', lista_br))
    # serviços grátis das marcas de TV: completam o Brasil e dão mais endereços ao que já existe
    br_nome, fora_nome = {}, {}
    for s in links:
        c = canais.get(s['channel'] or ''); t = c['name'] if c else (s['title'] or '')
        if c and (c['country'] == 'BR' or f"{s['channel']}@{s['feed']}" in do_brasil): br_nome.setdefault(chave_nome(t), c['id'])
        elif t: fora_nome.setdefault(chave_nome(t), 'outro' if c else 'und')
    extras = json.load(open(f'{RAIZ}/scripts/logos-extra.json')) if os.path.exists(f'{RAIZ}/scripts/logos-extra.json') else {}          # logos achados nos sites das próprias emissoras
    gratis = canais_gratis(baixar, br_nome, fora_nome); novos_k = {simples(x['info'][n]): x['info']['k'] for x in gratis if not x['info']['id'] for n in ('n', 'o')}
    links = [dict(s, gratis=dict(k=novos_k[simples(s['title'])], so_link=1)) if not canais.get(s['channel'] or '') and simples(s['title'] or '') in novos_k else s for s in links]   # o mesmo canal que estava em 'Idioma não informado'
    links = [dict(channel=x['info']['id'], feed=None, title=x['info']['n'], url=x['u'], quality='720p', referrer=None, user_agent=None, gratis=x['info'], serv=x['serv']) for x in gratis if not x['info']['id'] or x['info']['id'] in canais] + links
    # junta as cópias do mesmo canal no mesmo idioma
    grupos = OrderedDict(); fora = dict(adulto=set(), pago=set())
    for s in links:
        c = canais.get(s['channel'] or ''); url = s['url']
        if c and c['is_nsfw']: fora['adulto'].add(c['id']); continue
        titulo = c['name'] if c else (s['title'] or '').strip()
        if not titulo: continue
        if re.search(r'\bxxx\b|porn', titulo, re.I): fora['adulto'].add(titulo); continue
        if not s.get('gratis') and not LIVRE.search(titulo + ' ' + url) and ((c and c['id'] in PAGOS) or PAGOS_MARCA.search(titulo) or ((SEM_DONO.match(url) or f'{s["channel"]}@{s["feed"]}' in do_brasil) and PAGOS_IP.search(titulo))): fora['pago'].add(c['id'] if c else titulo); continue
        f = (feeds.get((s['channel'], s['feed'])) or principal.get(s['channel'])) if c else None
        idiomas = tuple(f['languages']) if f and f['languages'] else ('und',)
        br = bool(s.get('gratis')) or bool(c and (c['country'] == 'BR' or f"{s['channel']}@{s['feed']}" in do_brasil))
        chave = (s['channel'] or 't:' + (s['gratis']['k'] if s.get('gratis') else titulo), 'BR' if br else idiomas)
        g = grupos.setdefault(chave, dict(c=c, titulo=titulo, idiomas=idiomas, br=br, feed=f, links=[]))
        igual = next((i for i, x in enumerate(g['links']) if x['url'] == url), None)
        if igual is None: g['links'].append(s)
        elif not s.get('serv'): g['links'][igual] = dict(s, gratis=g['links'][igual].get('gratis') or s.get('gratis'))   # o mesmo link na base do iptv-org: fica com a prioridade de lá

    # muito link http também atende em https: testa os dois e fica com o seguro, que toca em qualquer navegador
    def com_cadeado(u):
        m = re.match(r'http://([^/:]*[a-z][^/:]*)(:80)?(/.*)$', u, re.I); return f'https://{m[1]}{m[3]}' if m else None
    seguros = sorted({s['url'] for g in grupos.values() for s in g['links']} | {com_cadeado(s['url']) for g in grupos.values() for s in g['links']} - {None})
    if a.testes: teste = json.load(open(a.testes))
    else:
        print('Testando', len(seguros), 'links'); teste = asyncio.run(testar_todos(seguros))
    print('  ', dict(Counter(teste.get(u, '?') for u in seguros)))

    # o atalho da Samsung leva ao mesmo vídeo do link direto dela
    for g in grupos.values():
        if any(s.get('serv') == 'samsung' and s['url'] in HEVC for s in g['links']): HEVC.update(s['url'] for s in g['links'] if s.get('serv') == 'atalho')
    trocados = 0
    for g in grupos.values():
        for s in g['links']:
            v = com_cadeado(s['url'])
            if v and teste.get(v) in ('ok', 'nativo'): s['url'] = v; trocados += 1
    print('  ', trocados, 'links http trocados pela versão segura')
    # do melhor para o pior; todo canal entra, e o que não respondeu fica marcado e no fim da lista
    peso = dict(ok=0, nativo=1, inseguro=2, bloq=3, lento=4, morto=5)
    def estado(s):
        t = teste.get(s['url'], 'lento')
        return 'inseguro' if t in ('ok', 'nativo') and s['url'].startswith('http:') else t
    q = lambda s: int(re.match(r'\d+', s['quality'] or '0').group())
    lista = []
    variantes = Counter(k[0] for k in grupos)
    for (cid, _), g in grupos.items():
        c = g['c']; bons = [s for s in g['links'] if estado(s) != 'morto'] or g['links'][:1]
        bons.sort(key=lambda s: (peso[estado(s)], PREFERIR.get(cid, '~') not in s['url'], ordem_link(s), abs(q(s) - 720) if q(s) else 999))
        gra = next((s['gratis'] for s in g['links'] if s.get('gratis') and not s['gratis'].get('so_link')), None)
        if gra and not c and estado(bons[0]) == 'morto': continue   # canal novo que nem abre não entra
        nome = nome_br(cid, g['titulo']) if g['br'] and c else g['titulo']
        if variantes[cid] > 1 and not g['br'] and g['feed'] and not g['feed']['is_main']:
            extra = g['feed']['name']
            if extra not in ('SD', 'HD') and extra.lower() not in nome.lower(): nome += ' ' + extra
        gr = [GRUPOS.index(x) for x in GRUPO_BR.get(cid, [])] if g['br'] else []
        if not gr: gr = sorted({DE_PARA[x] for x in (c['categories'] if c else []) if x in DE_PARA}) or [GRUPOS.index('variedades')]
        if gra: gr = (gr if c else [GRUPOS.index(gra['g'])]) + [GRUPOS.index(x) for x in gra['s']]
        if cid in ABERTA: gr = [0] + [x for x in gr if x not in (0, 11)]
        g.update(id=cid if c else 'x' + hashlib.md5(cid.encode()).hexdigest()[:9], nome=nome, gr=gr, bons=bons[:5], logo=logo(c and c['id'], g['feed'] and g['feed']['id']) or (gra and gra['l']) or None, logos=([extras[chave_nome(nome)]] if g['br'] and chave_nome(nome) in extras else []) + ((gra and gra['ls']) or []) + logo_pluto(bons))
        if g['br'] and c and c['country'] != 'BR': g['id'] += '~BR'
        if variantes[cid] > 1 and not g['br']: g['id'] += '~' + '-'.join(g['idiomas'][:2])
        lista.append(g)

    # logos: só baixa o que ainda não foi preparado
    os.makedirs(f'{RAIZ}/logos', exist_ok=True); arq = f'{RAIZ}/logos/indice.json'
    indice = json.load(open(arq)) if os.path.exists(arq) else {}
    faltam = [u for u in OrderedDict.fromkeys(u for g in sorted(lista, key=lambda g: not g['br']) for u in [g['logo'], *g['logos'][:3]] if u) if u not in indice]
    if len([g for g in lista if g['br']]) < 60 or len(lista) < 1000: sys.exit('Resultado pequeno demais, algo falhou. Nada muda no site.')
    print(len(faltam), 'logos novos'); faltam = faltam[:a.logos]
    do_br = {u for g in lista if g['br'] for u in [g['logo'], *g['logos'][:3]]}
    with ThreadPoolExecutor(24) as ex:
        for u, r in zip(faltam, ex.map(lambda u: preparar_logo(u, u in do_br), faltam)): indice[u] = r or 0
    recorte.processar(indice)
    # entre um logo recortado e um quadrado com foto, fica o recortado
    for g in lista:
        r = indice.get(g['logo']); o = next((u for u in g['logos'] if (indice.get(u) or [0, 9])[1] == 0), None) or (not r and next((u for u in g['logos'] if indice.get(u)), None))
        if o and (not r or r[1] > 2): g['logo'] = o
    usados = {g['logo'] for g in lista}; indice = {u: r for u, r in indice.items() if u in usados}
    vivos = {r[0] + '.webp' for r in indice.values() if r}
    for x in os.listdir(f'{RAIZ}/logos'):
        if x.endswith('.webp') and x not in vivos: os.remove(f'{RAIZ}/logos/{x}')
    # um logo que falhou hoje ganha nova chance na próxima rodada
    json.dump({u: r for u, r in indice.items() if r}, open(arq, 'w'), separators=(',', ':'))

    def ficha(g):
        melhor = estado(g['bons'][0]); d = dict(i=g['id'], n=g['nome'], g=g['gr'], u=[s['url'] for s in g['bons']])
        if melhor != 'ok': d['e'] = {'nativo': 1, 'bloq': 2, 'lento': 3, 'inseguro': 4, 'morto': 5}[melhor]
        r = indice.get(g['logo']) if g['logo'] else None
        if r:
            d['l'] = r[0]
            if r[1]: d['f'] = r[1]
            if len(r) > 2 and r[2]: d['k'] = r[2]
        if max(q(s) for s in g['bons']) >= 1080: d['q'] = 1
        hv = [i for i, s in enumerate(g['bons']) if s['url'] in HEVC]   # endereços em HEVC: nem todo computador toca
        if hv: d['h'] = 1 if len(hv) == len(g['bons']) else hv
        if not g['br']: d['o'] = list(g['idiomas'][:4]); d['p'] = g['c']['country'] if g['c'] else ''
        return d
    ordem = {c: i for i, c in enumerate(ABERTA)}
    def nivel(g): return (0, 0, 1, 2, 2, 3)[peso[estado(g['bons'][0])]]
    chave = lambda g: (nivel(g) if nivel(g) == 3 else 0, ordem.get(g['id'], 999), nivel(g), sem_acento(g['nome']))
    br = [ficha(g) for g in sorted((g for g in lista if g['br']), key=chave)]
    mundo = [ficha(g) for g in sorted((g for g in lista if not g['br']), key=chave)]

    # países que falam cada língua: primeiro o berço dela, depois onde é oficial, depois de onde vêm os canais
    oficial = {}
    for x in ler('countries'):
        for l in x['languages']: oficial.setdefault(l, []).append(x['code'])
    de_onde = {}
    for m in mundo:
        for o in m['o']: de_onde.setdefault(o, Counter())[m['p']] += 1
    tem = {x[:-5].upper() for x in os.listdir(f'{RAIZ}/bandeiras/g')}
    def bandeiras(k):
        if k == 'und': return []
        n = de_onde.get(k, Counter()); of = sorted(oficial.get(k, []), key=lambda p: (-n[p], p))
        todos = BERCO.get(k, []) + of + ([] if of or k in BERCO else [p for p, _ in n.most_common(3)])
        return [p for p in OrderedDict.fromkeys({'GB': 'GB', 'UK': 'GB'}.get(p, p) for p in todos if p) if p in tem]
    os.makedirs(f'{RAIZ}/dados', exist_ok=True)
    def gravar(n, d): json.dump(d, open(f'{RAIZ}/dados/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    cont = Counter(o for m in mundo for o in m['o']); vivo = lambda m: m.get('e', 0) < 2; no_ar = Counter(o for m in mundo if vivo(m) for o in m['o']); paises = {m['p'] for m in mundo}
    gravar('brasil', br); gravar('mundo', mundo)
    # referência para organizar os canais que a pessoa importa: só nome, tema, país e língua, sem link nenhum
    especifico = ['infantil', 'esportes', 'noticias', 'religiosos', 'musica', 'filmes', 'cultura', 'agro', 'publicos', 'entretenimento', 'variedades']
    linguas = {}
    for f in sorted(feeds.values(), key=lambda f: not f['is_main']):
        l = linguas.setdefault(f['channel'], [])
        for x in f['languages'] + (['BR'] if 'c/BR' in f['broadcast_area'] else []):
            if x not in l: l.append(x)
    ref = []
    for c in canais.values():
        if c['is_nsfw']: continue
        g = [GRUPOS.index(x) for x in GRUPO_BR.get(c['id'], [])] or [DE_PARA[x] for x in c['categories'] if x in DE_PARA]
        tema = 0 if c['id'] in ABERTA and 1 not in g else next((GRUPOS.index(e) for e in especifico if GRUPOS.index(e) in g), -1)
        ref.append([c['id'], c['name'], '|'.join(c['alt_names']), tema, ' '.join(linguas.get(c['id'], [])[:4])])
    gravar('referencia', dict(c=ref, p={x['code']: [x['name'], nomes['paises'].get(x['code'], ''), ' '.join(x['languages'])] for x in ler('countries')}))
    gravar('info', dict(atualizado=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), brasil=len(br), mundo=len(mundo), brasil_no_ar=sum(map(vivo, br)), mundo_no_ar=sum(map(vivo, mundo)),
                        idiomas=[[k, nomes['idiomas'].get(k, 'Idioma não informado' if k == 'und' else k), n, nomes['proprios'].get(k, ''), no_ar[k], bandeiras(k)] for k, n in sorted(cont.items(), key=lambda x: (x[0] == 'und', -x[1]))],
                        paises={p: nomes['paises'].get(p, {'UK': 'Reino Unido', 'INT': 'Internacional'}.get(p, p)) for p in sorted(paises) if p}))

    # listas para aplicativos de IPTV: aqui entram também os links http, que navegador nenhum abre em site seguro
    TIT = dict(zip(GRUPOS, ['TV aberta', 'Notícias', 'Esportes', 'Filmes e séries', 'Infantil', 'Música', 'Entretenimento', 'Cultura e educação', 'Agro e natureza', 'Religiosos', 'Canais públicos', 'Variedades']))
    def m3u(arq, so_br):
        saida = ['#EXTM3U']
        for g in sorted((g for g in grupos.values() if 'id' in g), key=lambda g: (not g['br'], ordem.get(g['id'], 999), nomes['idiomas'].get(g['idiomas'][0], 'zz'), sem_acento(g['nome']))):
            if so_br and not g['br']: continue
            pasta = 'Brasil: ' + TIT[GRUPOS[g['gr'][0]]] if g['br'] else nomes['idiomas'].get(g['idiomas'][0], 'Idioma não informado')
            bons = [s for s in g['links'] if teste.get(s['url']) != 'morto']
            bons.sort(key=lambda s: peso.get(teste.get(s['url']), 4))
            for s in bons[:3 if so_br else 1]:
                saida.append(f'#EXTINF:-1 tvg-id="{g["id"]}" tvg-logo="{g["logo"] or ""}" group-title="{pasta}",{g["nome"]}')
                if s['referrer']: saida.append('#EXTVLCOPT:http-referrer=' + s['referrer'])
                if s['user_agent']: saida.append('#EXTVLCOPT:http-user-agent=' + s['user_agent'])
                saida.append(s['url'])
        open(f'{RAIZ}/{arq}', 'w').write('\n'.join(saida) + '\n'); return sum(l.startswith('#EXTINF') for l in saida)
    print('Listas:', m3u('brasil.m3u', True), 'no Brasil,', m3u('tudo.m3u', False), 'no total')
    print('De fora: TV paga', len(fora['pago']), '| adulto', len(fora['adulto']))
    print('No ar agora: Brasil', sum(map(vivo, br)), '| Mundo', sum(map(vivo, mundo)))
    print('Brasil:', len(br), '| Mundo:', len(mundo), '| Idiomas:', len(cont), '| Logos:', sum(bool(r) for r in indice.values()))

PAGOS_MARCA = re.compile(r'\b(HBO|ESPN\d?|Telecine|Cinemax|Showtime|Starz|SporTV|Premiere FC|Combate|Sky (Sports?|Cinema|Uno|Atlantic)|beIN|DAZN|TNT Sports|Fox Sports|Eurosport|Star Sports|Movistar|Disney|Nickelodeon|Nick Jr|Cartoon Network|Win Sports|TyC Sports|SuperSport)\b', re.I)
# marcas de TV paga vindas de servidor só com o número, ou de provedor que retransmite: nunca é a emissora
SEM_DONO = re.compile(r'https?://(\d+\.\d+\.\d+\.\d+|[\w.-]*(nxplay\.com\.br|netplaygo\.com\.br|srvif\.com|zcast\.com\.br))')
PAGOS_IP = re.compile(r'\b(TCM Latin|Cartoon Network|Disney|DreamWorks|Tooncast|A&E|AXN|TNT|TBS|Warner|Sony (Channel|Movies|Entertainment)|Cine Sony|Discovery|History( 2)?|Animal Planet|Nat Geo\w*|National Geographic|FXX?|Studio Universal|Universal (TV|Cinema|Premiere|Reality|Channel)|Syfy|Paramount|MTV|VH1|Comedy Central|Nick\w*|Cartoonito|Boomerang|AMC|Lifetime|HGTV|TLC|Food Network|Star (Channel|Action|Crime|Life|World)|Canal\+|NBA TV|NFL Network|Golf Channel|Investigation|Cinecanal|FILMBOX|Film & Arts|Viasat|Polsat (Sport|Viasat)|Prima Sport|Max Sport|Arena Sport|Setanta|Ten Sports|Claro (Sports|Cinema)|Premier Sports)\b|^(Fox|Space|A&E.*|E!.*)$|^FOX Central', re.I)
# versões gratuitas que as próprias marcas põem no ar com anúncios: essas entram
LIVRE = re.compile(r'pluto|jmp2\.uk/(plu|sam|stvp|rok|xum|tub)|amagi|wurl|samsung|frequency\.stream|\bXTRA\b|The Ocho|WBTV|DAZN (Combat|Ringside|Darts|Heldinnen)', re.I)
# entre links bons: primeiro o da emissora, depois os serviços grátis, por último quem só retransmite
def ordem_link(s):
    if s.get('serv'): return 5 if s['serv'] == 'atalho' else 2 if s['url'] in HEVC else 3 if 'leiniao.com' in s['url'] else 1   # o leiniao, da TCL, é o mais lento
    if s.get('gratis'): return 4
    return 4 if re.search(r'nxplay|satlabs|netplaygo|//\d+\.\d+\.\d+\.\d+', s['url']) else 0
if __name__ == '__main__': main()
