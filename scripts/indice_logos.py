"""Monta dados/logos.json: nome do canal -> logo, para o Zapeia achar o logo dos canais que a pessoa importou.
Junta o acervo da iptv-org (nomes e apelidos de 31 mil canais) com os logos de canais de TV do Wikidata."""
import hashlib, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); API = 'https://iptv-org.github.io/api/'
AGENTE = {'User-Agent': 'Zapeia/1.0 (https://github.com/Subversivo011/zapeia)', 'Accept': 'application/json'}

# como estes canais costumam aparecer nas listas brasileiras -> canal de quem é o logo
APELIDOS = {'premiere': 'PremiereClubes.br', 'canalbrasil': 'CanalBrasil.br', 'ebrasil': 'E.it', 'a&e': 'AE.us', 'babytv': 'BabyTV.uk', 'zoomoo': 'ZooMooKids.sg', 'h2': 'History2.pl', 'history2': 'History2.pl', 'idinvestigation': 'InvestigationDiscovery.br',
  'investigacaodiscovery': 'InvestigationDiscovery.br', 'discoveryid': 'InvestigationDiscovery.br', 'eentertainment': 'E.it', 'canaleentertainment': 'E.it', 'universalchannel': 'UniversalTV.us', 'hh': 'DiscoveryHomeHealth.br'}

def baixar(u, dados=None, t=120):
    for n in range(3):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(u, data=dados, headers=AGENTE), timeout=t).read())
        except Exception as e:
            if n == 2: raise
            print('  de novo:', u[:60], e); time.sleep(8 * (n + 1))

def chave(n):
    """A mesma conta de chaveNome() no app.js."""
    n = ''.join(c for c in unicodedata.normalize('NFD', str(n).lower()) if not 0x300 <= ord(c) <= 0x36f)
    t = re.sub(r'\[[^\]]*\]|\([^)]*\)', ' ', n); t = re.sub(r'\b(full ?hd|fhd|uhd|hd|sd|4k|h\.?26[45]|hevc)\b', ' ', t, flags=re.A)
    return re.sub(r'[^a-z0-9+&]', '', t) or re.sub(r'\s+', '', t) or n

def menor(u):
    """Imagem do Wikimedia num tamanho bom para a tela: PNG de 500 px em vez do original enorme ou do SVG cru."""
    m = re.match(r'(https://upload\.wikimedia\.org/wikipedia/[\w-]+/)([0-9a-f]/[0-9a-f]{2}/)([^/]+\.svg)$', u, re.I)
    if m: return f'{m[1]}thumb/{m[2]}{m[3]}/330px-{m[3]}.png'
    return re.sub(r'/(?:960|1280|1920|2560|3840)px-([^/]+)$', r'/500px-\1', u) if '/thumb/' in u and 'wikimedia.org' in u else u

def do_commons(u):
    """Endereço direto da imagem no Commons. SVG vem já desenhado em PNG, que qualquer TV abre."""
    f = urllib.parse.unquote(u.rsplit('/', 1)[1]).replace(' ', '_'); h = hashlib.md5(f.encode()).hexdigest(); q = urllib.parse.quote(f, safe="!$&'()*,;=:@_-.~"); b = 'https://upload.wikimedia.org/wikipedia/commons/'
    return f'{b}thumb/{h[0]}/{h[:2]}/{q}/330px-{q}.png' if f.lower().endswith('.svg') else f'{b}{h[0]}/{h[:2]}/{q}' if re.search(r'\.(png|jpe?g|webp)$', f, re.I) else ''

def wikidata():
    for classe in ('Q2001305', 'Q1616075', 'Q10689397'):
        for v in baixar('https://query.wikidata.org/sparql', urllib.parse.urlencode({'format': 'json', 'query': '''SELECT ?c (SAMPLE(?l) AS ?logo) (SAMPLE(?p) AS ?pais) (GROUP_CONCAT(DISTINCT ?n;separator="\\u001f") AS ?nomes) WHERE {
          ?c wdt:P31 wd:%s ; wdt:P154 ?l . OPTIONAL { ?c wdt:P17/wdt:P297 ?p } { ?c rdfs:label ?n } UNION { ?c skos:altLabel ?n } FILTER(LANG(?n) IN ("pt","pt-br","en","es","fr","de","it","mul")) } GROUP BY ?c''' % classe}).encode())['results']['bindings']:
            yield v['logo']['value'], v.get('pais', {}).get('value', ''), v['nomes']['value'].split('\x1f')
        time.sleep(2)

def main():
    local = sys.argv[1] if len(sys.argv) > 1 else ''; ler = lambda n: json.load(open(f'{local}/{n}.json')) if local else baixar(API + n + '.json')
    canais, bruto = {c['id']: c for c in ler('channels')}, {}
    for l in ler('logos'):
        if not l['url'].startswith('https://') or (l.get('format') or '') in ('GIF', 'AVIF') or re.search(r'encrypted-tbn|[?&](token|sig|expires)=', l['url']): continue
        l['url'] = menor(l['url'])
        nota = (bool(l.get('in_use')), not l.get('feed'), l.get('format') in ('PNG', 'SVG', 'WebP'), min(l.get('width') or 0, 512), -len(l['url']))
        if l['channel'] not in bruto or nota > bruto[l['channel']][0]: bruto[l['channel']] = (nota, l['url'])
    mapa = {}
    def por(nome, pais, url, peso):
        k = chave(nome); pais = 'GB' if pais == 'UK' else pais
        if len(k) < 2 or len(k) > 60: return
        v = mapa.setdefault(k, {}); 
        if pais not in v or peso > v[pais][0]: v[pais] = (peso, url)
    for cid, (nota, url) in bruto.items():
        c = canais.get(cid)
        if not c or c.get('is_nsfw'): continue
        vivo = not c.get('closed'); por(c['name'], c['country'], url, 3 + vivo)
        for a in c.get('alt_names') or []: por(a, c['country'], url, 1 + vivo)
    for k, cid in APELIDOS.items():
        if cid in bruto: mapa.setdefault(k, {})['BR'] = (9, bruto[cid][1])
    antes = len(mapa); achados = 0
    try:
        for logo, pais, nomes in wikidata():
            u = do_commons(logo)
            if u: achados += 1; [por(n, pais, u, 0) for n in nomes]
    except Exception as e: print('Wikidata não respondeu, segue só com a iptv-org:', e)
    bases, saida = ['https://i.imgur.com/', 'https://upload.wikimedia.org/wikipedia/commons/', 'https://upload.wikimedia.org/wikipedia/', 'https://images.pluto.tv/channels/', 'https://jiotvimages.cdn.jio.com/dare_images/images/', 'https://static.wikia.nocookie.net/', 'https://i.ibb.co/', 'https://'], {}
    for k, v in sorted(mapa.items()):
        t = []
        for pais, (_, u) in sorted(v.items(), key=lambda x: -x[1][0]):
            r = next((x for x in t if x[1] == u), None)
            if r: r[0].append(pais)
            else: t.append([[pais], u])
        t.sort(key=lambda x: -len(x[0])); junto = []
        for ps, u in t[:16]:
            i = next(i for i, b in enumerate(bases) if u.startswith(b)); junto.append(''.join(sorted(ps)) + str(i) + u[len(bases[i]):])
        saida[k] = junto if len(junto) > 1 else junto[0]
    json.dump({'b': bases, 'n': saida}, open(f'{RAIZ}/dados/logos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('Logos por nome:', antes, 'da iptv-org,', len(mapa), 'com os', achados, 'do Wikidata')
if __name__ == '__main__': main()
