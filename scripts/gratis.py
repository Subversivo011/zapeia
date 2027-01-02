"""Canais grátis que as marcas de TV e os serviços com anúncios oferecem no Brasil:
Samsung TV Plus, Pluto TV, LG Channels, TCL Channel, MovieArk e Soul TV.

Os endereços vêm de índices públicos mantidos por voluntários. O mesmo canal costuma estar em vários serviços:
aqui vira um canal só, com todos os endereços. Canal com proteção contra cópia fica de fora.
Se um índice não abrir, vale o que está em gratis-base.json."""
import gzip, json, os, re, time, unicodedata, urllib.request, urllib.error
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
AQUI = os.path.dirname(os.path.abspath(__file__)); BASE = f'{AQUI}/gratis-base.json'
MJH = 'https://raw.githubusercontent.com/matthuisman/i.mjh.nz/master/%s/.channels.json.gz'
APS = 'https://www.apsattv.com/%s.m3u'
SERVICOS = ['samsung', 'lg', 'tcl', 'pluto', 'soul']          # viram filtro na aba Brasil, nesta ordem
ATALHO = 'https://jmp2.uk/stvp-'

# ---------- nomes ----------
def simples(s): return unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
SOLTAS = set('tv channel canal brasil brazil hd fast portugues pluto o a os as series'.split())
def chave(n):
    """O mesmo canal escrito de jeitos diferentes cai na mesma chave."""
    s = re.sub(r'^\d+\s+', '', simples(n)); s = re.sub(r'\((br|nr|pt|geo|south|not log)\)|h265|\b(by lionsgate|by amc|by noverama tv|by stingray|ao vivo)\b', ' ', s)
    p = re.findall(r'[a-z0-9]+', s.replace('+', ' mais ').replace('&', ' e ')); k = ''.join(x for x in p if x not in SOLTAS) or ''.join(p)
    if len(k) < 4: k = ''.join(p)
    if k.endswith('tv') and len(k) > 4: k = k[:-2]
    return IGUAIS.get(k, k)
# chaves que são o mesmo canal: a da esquerda vira a da direita
IGUAIS = dict(x.split('=') for x in '''jovempan=jovempannews radiobandnewsfm=bandnewsfm newbrasil=new wheplaymais=wheplay manualdemundo=manualdomundo accelerados=acelerados novelisimaem=novelissima
 novelisima=novelissima like=likemais fifaplus=fifamais saborarte2=saborearte saborarte=saborearte grjngofilmesdefaroeste=grjngo worldpokertourem=worldpokertour worldpokertourportuguese=worldpokertour
 sonicoourico=sonic sonicourico=sonic narutonextgeneration=borutonarutonextgenerations mrbeanliveaction=mrbean mrbeananimated=mrbeananimacao elreinoinfantil=reinoinfantil elreinoinfantilpor=reinoinfantil
 wedoamorpielsalvaje=wedotvamorpeleselvagem wedotvamorpeleselvagem=wedotvamorpeleselvagem runtimeefilmes=runtime runtimetvefilmes=runtime novelajesus=jesus westernboundem=westernbound westernboundemportuges=westernbound
 bloombergmais=bloomberg podpah=podpah timescnbc=times sonyonesharktank=sharktank adicionadokwai=kwai topbarcaspanish=barca24h carasmais=caras pegadinhasjustforlaughs=justforlaughsgags
 fashioninternational=fashion cindielite=cindelite freetvdrama=freedrama freetvcrime=freecrime rockieblue=rookieblue narturetime=naturetime sessaotrash=sessaotrash travelxp=travelxp eunews=euronews
 dpafast=dpa gefast=getv plutotvcanaluol=canaluol homemqueveiodoceu=highwaytoheaven cnnbrasil=cnnbrasil tiktokradioby=tiktokradio zynga=zynga bandeirantes=radiobandeirantes trace=tracebrazuca'''.split())

# chave -> canal do iptv-org, quando o nome sozinho não liga um ao outro
DO_IPTV = dict(recordnews='RecordNews.br', comedycentral='ComedyCentralPlutoTV.us', jovempannews='JovemPanNews.br', times='TimesBrasil.br', tracebrazuca='TraceBrazuca.fr', cnn='CNNBrasil.br', terraviva='TerraViva.br', nickelodeonicarly='iCarly.us')
# nomes parecidos que são canais diferentes: não junta com o que já existe
SEPARADO = {'oeste'}
DA_SOUL = {'historia': 'tvhistoria'}   # a TV História não é a Pluto TV História
# canais estrangeiros que só constam na lista do Brasil: já estão nos idiomas deles, ou não têm nada em português
PULAR = set('''nbcnewsnow cbsnews247 usatodaynews weeplay weeklyidol naturevision thisishappening kstargolf refreshmysoulcbs goodgame easl mubeat showchampion kmusic kasmr essential kvibe americanclassics misty
 documentryplus documentrymais gousa funnyordie stingraymusicthespa stingraymusichotcountry stingraymusicgreatesthits ditty watchmojo stingraymusicclassicrock stingraycmusic xplorationstation roi realnosey
 stingraymusiceasylistening stingrayqelloconcerts stingraymusichitlist thehomestyle 4acervb 4acetvrnb acionthegonotlog acionthego stingraymusicsmoothjazz charliesilentmovies latinatestinterno thelede theledm theledp
 hackathon sera rbtimaissports mubeat yg stingrayhotcountrychristmas stingraysoulstormchristmas miidentificacionesbellezadegangnam 4ace weplay dumdum designnetwork'''.split())
# estes existem em outro idioma, mas a versão destes serviços é a do Brasil
DAQUI = set('teletubbies captaintsubasa duck showdogarfield ogarfield garfield narutoshippuden inuyasha thats80s thatsrock romance andromeda cbn mundo englishclub shift highwaytoheaven superonze beyblade winxclub nosey'.split()) - {'nosey', 'shift'}

NOMES = dict(getv='ge tv', gefast='ge tv', satomais='SATO+', runtimeacao='Runtime Ação', likemais='Canal Like', babyshark='Baby Shark TV', znation='Z Nation', clubedoterror='Clube do Terror', grjngo='Grjngo: Filmes de Faroeste',
    qelloconcerts='Qello Concerts', zenlife='ZENLife', mrbeananimacao='Mr. Bean: Animação', royalworldnobrezaedinastias='Royalworld: Nobreza e Dinastias', adrenalinapurahalloween='Adrenalina Pura TV: Halloween',
    amordealuguel='Amor de Aluguel', thewalkingdead='The Walking Dead', westernbound='Western Bound', wedotvamorpeleselvagem='Amor Pele Selvagem', malhacao='Malhação', dpa='DPA: Detetives do Prédio Azul',
    worldpokertour='World Poker Tour', euronews='Euronews Português', cnnmoney='CNN Brasil Money', bandnewsfm='BandNews FM', radiobandeirantes='Rádio Bandeirantes', new='New Brasil', aurivverde='AuriVerde Brasil',
    sharktank='Shark Tank Brasil', justforlaughsgags='Just for Laughs: Pegadinhas', superfinancas='Superfinanças', saborearte='Sabor & Arte', fitdance='FitDance', freedrama='FreeTV Drama', freecrime='FreeTV Crime',
    cinespanto='CinEspanto', runtimefamilia='Runtime Família', runtimecomedia='Runtime Comédia', sessaotrash='Sessão Trash', filmriseseriesgratuitas='FilmRise Séries Gratuitas', filmrisegratuitas='FilmRise Séries Gratuitas',
    sonyonecinema='Sony One Cinema', sonyoneemocoes='Sony One Emoções', naturemomentsbylovenature='Nature Moments', sonic='Sonic', podpah='Podpah', caras='Caras TV', brin='BR IN TV', mrbean='Mr. Bean',
    highwaytoheaven='O Homem que Veio do Céu', jesus='Jesus, a novela', dora='Dora, a Aventureira', zumofilmesgratis='Xumo Filmes Grátis', emnomedopenhor='Em Nome do Penhor', now70s="Now 70's", kwai='Kwai', ubisoft='Ubisoft TV Brasil')

# ---------- temas ----------
TEMA = {'Notícias': 'noticias', 'Esportes': 'esportes', 'Filmes': 'filmes', 'Boas Festas': 'filmes', 'Séries': 'filmes', 'Retrô': 'filmes', 'Drama': 'filmes', 'Novelas': 'filmes', 'Reality': 'entretenimento',
    'Humor': 'entretenimento', 'Comédia': 'entretenimento', 'TV Brasileira': 'entretenimento', 'Infantil': 'infantil', 'Nickelodeon': 'infantil', 'Anime': 'infantil', 'Geek': 'infantil', 'Cultura Pop': 'entretenimento',
    'Estilo de Vida': 'entretenimento', 'Criar & Fazer': 'cultura', 'Documentários': 'cultura', 'Documentary': 'cultura', 'Curiosidades': 'cultura', 'Mistérios e Sobrenatural': 'cultura', 'Investigação': 'cultura',
    'Natureza': 'agro', 'Ambiente': 'variedades', 'Música': 'musica', 'Locais': 'variedades'}
TEMA_DE = {k: t for t, l in dict(
    infantil='mrbeananimacao smurfs inspetorbugiganga popeye cocobi kongsuni tobot robocarpoli teletubbies duck garfield showdogarfield dmkids kidsmais captaintsubasa winxclub',
    entretenimento='newkfood mtvinkmaster ubisoft wheplay kwai caras dia adorocinema saborearte receitas travelxp travelplus mylittlepet fashion nerdshow shift homeful oeste soumaispop geekdot',
    cultura='brin cultne space curtahumanidades curtamusicaeartes sobrevivi emnomedopenhor hardcorepawnnegociosextremos englishclub educar vivaeeduque viajandopelo sesc',
    agro='agro360 drone naturemomentsbylovenature notiticiasagricolas noticiasagricolas dapesca folhadocampo novaagrotour playhorse fish',
    noticias='oestenoticias superfinancas aurivverde auriverde new cbn cbnrio bandnewsfm radiobandeirantes metropoles tvt ps bloomberg afolha oreporter onda',
    esportes='fitdance rssports rssports2 rssports3 uniquesports strongmanchampionsleague glorykickboxing',
    musica='smtown yg ygtv stingrayhinosdefutebol stingrayhiphop stingraybrazilianpop stingraytotalhits thats80s thatsrock hiphopvaialem kpop now70s now80s nowrock tracelatina traceurban stingrayhitsbrasileiros',
    filmes='romcomkdrama sparkluzeamor acaototal medo cinespanto sessaotrash romance andromeda csinewyork filmriseseriesgratuitas filmrisegratuitas xumofilmesgratis minhavenus friendlyrivalry herdeiros wherestarsland jesus highwaytoheaven freedrama freecrime classic mundo',
    religiosos='avivandonacoes tenda judaica adorar evangelizar verdade aurora ergaomnes').items() for k in l.split()}
def tema(k, grupos):
    if k in TEMA_DE: return TEMA_DE[k]
    for g in grupos:
        if g in TEMA: return TEMA[g]
    for t, r in (('filmes', r'^(filmplus|runtime|filmelier|sonyone|movie|cine)'), ('esportes', r'sport|futebol|poker|mma|combat'), ('musica', r'^(stingray|trace|now\d)|music'), ('infantil', r'kids|infantil'), ('noticias', r'news|noticias'), ('religiosos', r'gospel|igreja|jesus')):
        if re.search(r, k): return t
    return 'variedades'

# ---------- fontes ----------
def limpar(u):
    """Tira do link os campos que o aplicativo original preencheria com dados do aparelho."""
    a, _, q = u.strip().partition('?'); q = [x for x in q.split('&') if x and not re.search(r'[\[\]{}]|%5B|%7B|REPLACE', x, re.I)]; return a + ('?' + '&'.join(q) if q else '')
def ler_m3u(t):
    s, inf = [], None
    for l in t.splitlines():
        if l.startswith('#EXTINF'): inf = l
        elif l.strip() and l[0] != '#' and inf:
            n = re.sub(r'\s*\((BR|NR|PT|Geo|not log)\)|\s*H265\b|^\d+\s+', '', inf.rsplit(',', 1)[-1].strip()).strip(); logo = re.search(r'tvg-logo="(https?://[^"]+)"', inf)
            if n and re.match(r'https?://', l.strip()): s.append(dict(n=re.sub(r'\bTv\b', 'TV', n), g='', l=logo[1] if logo else '', u=limpar(l)))
            inf = None
    return s
def do_mjh(baixar, qual, link):
    ch = json.loads(gzip.decompress(baixar(MJH % qual)))['regions']['br']['channels']
    return [dict(n=c['name'].strip(), g=c.get('group') or '', l=c.get('logo') or '', u=link(i)) for i, c in ch.items() if c.get('name') and not c.get('license_url')]
def fontes(baixar):
    base = json.load(open(BASE)) if os.path.exists(BASE) else {}; saida = OrderedDict()
    for nome, minimo, f in (('samsung', 60, lambda: do_mjh(baixar, 'SamsungTVPlus', lambda i: ATALHO + i)), ('pluto', 80, lambda: do_mjh(baixar, 'PlutoTV', lambda i: f'https://jmp2.uk/plu-{i}.m3u8')),
                            *((n, m, lambda a=a: ler_m3u(baixar(APS % a).decode('utf8', 'ignore'))) for n, a, m in (('lg', 'brlg', 80), ('tcl', 'tclbr', 30), ('movieark', 'moviearkbr', 50), ('soul', 'soultv', 50)))):
        try:
            l = f()
            if len(l) < minimo: raise ValueError(f'só {len(l)} canais')
        except Exception as e: l = base.get(nome, []); print(f'  {nome}: índice não abriu ({e}); usando os {len(l)} guardados')
        saida[nome] = l
    return saida

class Parado(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
def destino(u):
    """O endereço de verdade por trás do atalho da Samsung, com nova tentativa quando ele pede calma."""
    for t in range(4):
        try: urllib.request.build_opener(Parado).open(urllib.request.Request(u, headers={'User-Agent': 'Zapeia'}), timeout=20)
        except urllib.error.HTTPError as e:
            l = e.headers.get('Location') or ''
            if e.code in (301, 302, 303, 307, 308) and l.startswith('https://'): return l
            if e.code == 404: return ''
        except Exception: pass
        time.sleep(3 + 5 * t)
    return ''
def canais_gratis(baixar, conhecidos_br, conhecidos_fora):
    """conhecidos_*: {chave: id ou título} do que o iptv-org já tem. Devolve links no formato da base dele."""
    juntos = OrderedDict()
    for serv, l in fontes(baixar).items():
        for x in l:
            k = chave(x['n'])
            if serv == 'soul': k = DA_SOUL.get(k, k)
            if k in PULAR: continue
            if serv in ('lg', 'tcl', 'movieark') and k not in conhecidos_br and k in conhecidos_fora and k not in DAQUI and not (serv == 'movieark' and conhecidos_fora[k] == 'und'): x = dict(x, talvez=1)
            juntos.setdefault(k, []).append(dict(x, s=serv))
    # o que só a LG e a TCL têm, e já existe no Zapeia em outro idioma, continua lá
    juntos = OrderedDict((k, v) for k, v in juntos.items() if not all(x.get('talvez') for x in v))
    atalhos = sorted({x['u'] for v in juntos.values() for x in v if x['u'].startswith(ATALHO)})
    with ThreadPoolExecutor(3) as ex: fim = dict(zip(atalhos, ex.map(destino, atalhos)))
    saida = []
    for k, v in juntos.items():
        us = OrderedDict()
        for x in v:
            u = fim.get(x['u'], x['u']); pluto = re.search(r'pluto\.tv/.*channel/([0-9a-f]{24})', u)
            if pluto: us.setdefault(f'https://jmp2.uk/plu-{pluto[1]}.m3u8', x['s'])   # alguns da Samsung são da Pluto por trás
            else:
                if u: us.setdefault(u, x['s'])
                if x['u'] != u: us.setdefault(x['u'], 'atalho')
        melhor = next((x for x in v if x['s'] in ('samsung', 'pluto')), v[0])
        info = dict(k=k, n=NOMES.get(k, melhor['n']), o=melhor['n'], g=tema(k, [x['g'] for x in v]), l=next((x['l'] for x in v if x['l']), ''), ls=list(dict.fromkeys(x['l'] for x in sorted(v, key=lambda x: x['s'] != 'lg') if x['l'])), s=[s for s in SERVICOS if any(x['s'] == s for x in v)], id=None if k in SEPARADO else DO_IPTV.get(k) or conhecidos_br.get(k))
        saida += [dict(u=u, serv=s, info=info) for u, s in us.items()]
    print('Serviços grátis:', len(juntos), 'canais,', sum(bool(x['id']) for x in {x['info']['k']: x['info'] for x in saida}.values()), 'já existiam e ganharam endereços;', len(saida), 'links')
    return saida
if __name__ == '__main__':   # refaz a cópia de segurança dos índices
    import sys; sys.path.insert(0, AQUI); from montar import baixar
    d = fontes(baixar); json.dump(d, open(BASE, 'w'), ensure_ascii=False, separators=(',', ':')); print({k: len(v) for k, v in d.items()})
