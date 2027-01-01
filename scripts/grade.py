"""Modo TV e app de celular: número fixo de cada canal do Brasil, programação (o que passa agora e depois) e, com --testar, nova conferida nos canais.

Roda em toda publicação e leva segundos. Com --testar, refaz o teste só dos canais do Brasil: quem voltou ao ar reaparece
e quem caiu some do Modo TV sem esperar a atualização diária, que testa o mundo todo."""
import gzip, json, os, re, sys, time, urllib.request
from datetime import datetime, timezone
import xml.etree.ElementTree as ET
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); sys.path.insert(0, AQUI)
FONTE = 'https://raw.githubusercontent.com/matthuisman/i.mjh.nz/master/{}/br.xml.gz'
SERVICOS = [('SamsungTVPlus', 'stvp-'), ('PlutoTV', 'plu-')]

# faixa de números de cada tema, na ordem dos grupos do site: aberta, notícias, esportes, filmes, infantil, música, entretenimento, cultura, agro, religiosos, públicos, regionais
FAIXAS = [(1, 99), (100, 149), (150, 199), (200, 399), (400, 499), (500, 549), (550, 699), (700, 799), (800, 829), (830, 879), (880, 899), (900, 1199)]
# quem abre cada faixa; o resto segue em ordem alfabética
ABRE = '''CNN Brasil|Record News|SBT News|Jovem Pan News
Times Brasil|CNN Brasil Money|Canal UOL|BM&C News|Pluto TV Record News|BandNews FM|Metrópoles|VEJA+ TV|TVT|CBN|Euronews Português|Bloomberg TV
CazéTV|ge tv|Canal GOAT|Xsports|NSports|SportyNet|FIFA+|Desimpedidos|Pluto TV Esportes|UFC|Red Bull TV|Real Madrid TV|Barça 24H
Pluto TV Cine Sucessos|Filmelier TV|Runtime|MovieSphere|Sony One Cinema|Film Plus TV|Runtime Ação|Runtime Comédia|Runtime Família|Runtime Romance|Pluto TV Filmes Ação|Pluto TV Cine Comédia|Pluto TV Cine Família|Pluto TV Cine Drama|Pluto TV Cine Crime|Pluto TV Filmes Nacionais|Pluto TV Cine Trapalhões|Adrenalina Pura TV|Classique TV|Todo Mundo Odeia o Chris|The Walking Dead|The Nanny|MasterChef|The Chosen|Malhação|Reis|iCarly|NCIS
Turma da Mônica|O Reino Infantil|DPA: Detetives do Prédio Azul|Bob Esponja Calça Quadrada|PAW Patrol Patrulha Canina|Nick Jr. Club|Nickelodeon Toons|Pluto TV Kids|Pokémon|3 Palavrinhas|Baby Shark TV|Teletubbies|Sonic|SBT Kids|TV Rá Tim Bum|Naruto|Naruto Shippuden|One Piece|Pluto TV Anime
Trace Brazuca|Stingray Brazilian Pop|Stingray Hits Brasileiros|Stingray Total Hits Brazil|MTV Biggest Pop|TikTok Rádio Brasil|Now 70's|That's 80s|That's ROCK|Stingray Greatest Hits
MTV Pluto TV|Comedy Central Pluto TV|DiaTV|Podpah|Omelete TV|Mr. Bean|Shark Tank Brasil|Show do Milhão|Mais MasterChef Brasil|MasterChef Brasil Profissionais|Tastemade Brasil|Receitas Fast|Sabor & Arte|Caras TV|BET Pluto TV|FailArmy
Manual do Mundo|Smithsonian Channel Pluto TV|Detetives Médicos|Caçadores de Óvnis|Canal Futura|Arte 1|Sesc TV|Canal Educação|Fatos Desconhecidos|Pluto TV Investigação|Pluto TV Natureza
Canal Rural|Terra Viva|Canal do Boi|AgroMais|Fish TV|Love Nature
TV Canção Nova|TV Pai Eterno|Novo Tempo|Rede Século 21|TV Evangelizar|TV Universal|Boas Novas|Rede Gospel|TV Padre Cícero
TV Senado|TV Câmara|TV Justiça|Canal Gov
'''.split('\n')

def ler(n, falta=None):
    try: return json.load(open(f'{RAIZ}/dados/{n}.json'))
    except (OSError, ValueError): return falta
def gravar(n, d): json.dump(d, open(f'{RAIZ}/dados/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))

def numerar(br, antigos):
    """Quem já tem número fica com ele. Canal novo entra no primeiro número livre da faixa do seu tema."""
    num, usados = dict(antigos), set(antigos.values())
    primeira = not antigos
    def ordem(c):
        t = c['g'][0]; nomes = ABRE[t].split('|'); n = c['n']
        if t == 0: return (0, 0) if primeira else (1, n)          # a TV aberta já vem na ordem certa
        return (0, nomes.index(n)) if n in nomes else (1 if c.get('e', 0) < 2 else 2, re.sub(r'\W', '', n.lower()))
    for t, (de, ate) in enumerate(FAIXAS):
        livres = (x for r in (range(de, ate + 1), range(1200, 9999)) for x in r if x not in usados)
        for c in sorted((c for c in br if c['g'][0] == t), key=ordem):
            k = num.get(c['i'])
            if k and (de <= k <= ate or k >= 1200): continue
            num[c['i']] = n = next(livres); usados.add(n)
    return num

def baixar(nome):
    for k in range(3):
        try:
            with urllib.request.urlopen(FONTE.format(nome), timeout=60) as r: return gzip.decompress(r.read())
        except Exception as e: erro = e; time.sleep(3)
    print('  sem a programação de', nome, '->', erro); return None

LINEAR = 'https://tvpnlogopus.samsungcloud.tv/platform/image/contents/vc/00/LINEAR/'
def imagem(u):
    """Endereço curto da imagem do programa. A primeira letra diz o formato: L deitada, P pôster, Q quadrada."""
    if not u: return None
    if u.startswith(LINEAR): return 'L' + u[len(LINEAR):]
    m = re.match(r'https://images\.pluto\.tv/((?:episodes|series)/[^?]+)', u)
    return m and ('P' if '/poster' in m[1].lower() else 'Q') + m[1]

def cores(br):
    """Cor que mais aparece em cada logo, para o bloco do canal combinar com ele."""
    try: from PIL import Image
    except ImportError: return None
    import colorsys
    saida = {}
    for c in br:
        arq = f"{RAIZ}/logos/{c.get('l')}.webp"
        if not c.get('l') or not os.path.exists(arq): continue
        im = Image.open(arq).convert('RGBA'); im.thumbnail((48, 48)); soma = {}
        for r, g, b, a in im.getdata():
            if a < 130: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255); peso = s * v
            if peso < .18: continue
            x = soma.setdefault(int(h * 18), [0, 0, 0, 0]); x[0] += peso; x[1] += r * peso; x[2] += g * peso; x[3] += b * peso
        if soma:
            p, r, g, b = max(soma.values())
            if p > 12: saida[c['i']] = '%02x%02x%02x' % (int(r / p), int(g / p), int(b / p))
    return saida

def minuto(s): return int(datetime.strptime(s[:14] + ' +0000', '%Y%m%d%H%M%S %z').timestamp() // 60)

def programar(br):
    agora = int(time.time() // 60); de, ate = agora - 240, agora + 1800; grade, fotos, todas = {}, {}, {}
    for nome, prefixo in SERVICOS:
        dados = baixar(nome)
        if not dados: continue
        de_quem = {}
        for c in br:
            for u in c['u']:
                m = re.search(re.escape(prefixo) + r'([0-9A-Za-z]+)', u)
                if m: de_quem.setdefault(m[1], []).append(c['i'])
        lidos = {}
        for p in ET.fromstring(dados).iter('programme'):
            x = p.get('channel')
            if x not in de_quem: continue
            a, b = minuto(p.get('start')), minuto(p.get('stop')); t = ' '.join((p.findtext('title') or '').split())
            m = re.match(r'(.{4,}?) - (\1.*)$', t, re.I)          # "Fulano - Fulano: o episódio" vira "Fulano: o episódio"
            if m: t = m[2]
            if re.match(r'(to be announced|tba|sem informa|programa[çc][ãa]o n[ãa]o)', t, re.I): continue
            if b > de and a < ate and t and b > a: i = p.find('icon'); lidos.setdefault(x, []).append((a, b, t[:90], imagem(i.get('src') if i is not None else '') if a < agora + 620 else None))
        for x, l in lidos.items():
            l.sort(key=lambda y: y[:3]); saida, fig = [], []; fim = None
            for a, b, t, f in l:
                f = todas.setdefault(f, len(todas)) if f else -1
                if a < agora + 620 and (not fig or fig[-1] != f): fig += [a - agora, f]
                if fim is not None and a - fim > 2: saida += [fim - agora, '']       # buraco na grade
                saida += [a - agora, t]
                fim = max(fim or b, b)
            saida += [fim - agora, '']
            for i in de_quem[x]:
                if i not in grade: grade[i] = saida; fotos[i] = fig
    return agora, grade, dict(t=agora, u=list(todas), c={i: f for i, f in fotos.items() if max(f[1::2], default=-1) >= 0})

def testar(br):
    import asyncio
    from testar import testar_todos, HEVC
    peso = dict(ok=0, nativo=1, inseguro=2, bloq=3, lento=4, morto=5); nome = {'nativo': 1, 'bloq': 2, 'lento': 3, 'inseguro': 4, 'morto': 5}
    res = asyncio.run(testar_todos(sorted({u for c in br for u in c['u']}), paralelo=150, aviso=False)); voltou, caiu = [], []
    def est(u): r = res[u]; return 'inseguro' if r in ('ok', 'nativo') and u.startswith('http:') else r
    if sum(est(c['u'][0]) in ('ok', 'nativo') for c in br) < len(br) * .35: print('  poucos canais responderam; fica o teste anterior'); return
    for c in br:
        antes = c.get('e', 0); h = c.pop('h', None); so = {u for i, u in enumerate(c['u']) if h == 1 or (h and i in h)} | {u for u in c['u'] if u in HEVC}
        c['u'].sort(key=lambda u: peso[est(u)] // 2 * 2 if peso[est(u)] < 2 else peso[est(u)])     # quem responde vem antes; no mais, a ordem continua
        e = est(c['u'][0]); c.pop('e', None)
        if e != 'ok': c['e'] = nome[e]
        hv = [i for i, u in enumerate(c['u']) if u in so]
        if hv: c['h'] = 1 if len(hv) == len(c['u']) else hv
        if antes > 1 and c.get('e', 0) < 2: voltou.append(c['n'])
        if antes < 2 and c.get('e', 0) > 1: caiu.append(c['n'])
    print('  voltaram', len(voltou), voltou[:20], '\n  caíram', len(caiu), caiu[:20])
    info = ler('info'); info['brasil_no_ar'] = sum(c.get('e', 0) < 2 for c in br); info['atualizado'] = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ')
    gravar('brasil', br); gravar('info', info)

def main():
    br = ler('brasil')
    if '--testar' in sys.argv: testar(br)
    velho = ler('tv', {}); num = numerar(br, velho.get('n', {})); agora, grade, fotos = programar(br); cor = cores(br)
    if not grade and velho.get('p'): agora, grade = velho['t'], velho['p']
    elif grade: gravar('fotos', fotos)
    gravar('tv', dict(t=agora, n=num, p=grade, k=velho.get('k', {}) if cor is None else cor))
    print('Modo TV:', len(br), 'canais numerados,', len(grade), 'com programação,', os.path.getsize(f'{RAIZ}/dados/tv.json') // 1024, 'KB,', len(fotos['u']), 'imagens')
if __name__ == '__main__': main()
