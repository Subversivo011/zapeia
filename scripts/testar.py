"""Testa os links dos canais: responde? é HLS mesmo? o navegador tem permissão (CORS)?"""
import asyncio, aiohttp, re, ssl, os
from collections import Counter, defaultdict
from urllib.parse import urljoin, urlparse

ORIGEM = 'https://zapeia.github.io'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Safari/537.36'

# estados: ok = toca em qualquer navegador | nativo = sem CORS, so player nativo (iPhone, TV)
#          bloq = recusou daqui (geralmente trava por pais) | lento = nao respondeu | morto

async def pegar(s, url, lim=200_000):
    async with s.get(url, headers={'Origin': ORIGEM, 'User-Agent': UA}, allow_redirects=True) as r:
        corpo = b''
        async for p in r.content.iter_chunked(16384):
            corpo += p
            if len(corpo) >= lim: break
        return r.status, r.headers.get('Access-Control-Allow-Origin'), corpo.decode('utf8', 'ignore'), str(r.url)

def variante(txt, base):
    ls = txt.splitlines()
    for i, l in enumerate(ls):
        if l.startswith('#EXT-X-STREAM-INF'):
            for m in ls[i+1:]:
                if m.strip() and not m.startswith('#'): return urljoin(base, m.strip())
    return None

HEVC = set()   # links testados que só oferecem vídeo em HEVC
async def testar(s, url):
    try:
        st, cors, txt, final = await pegar(s, url)
        if st == 429: return 'cheio'                             # pedimos rápido demais; não diz nada sobre o canal
        if st in (401, 403, 451): return 'bloq'
        if st >= 500: return 'lento'
        if st != 200: return 'morto'
        aberto = cors in ('*', ORIGEM)
        if '.mpd' in url:                                        # formato DASH: só serve o que não tem proteção
            return 'morto' if '<MPD' not in txt or 'ContentProtection' in txt else 'ok' if aberto else 'nativo'
        if '#EXTM3U' not in txt[:400]: return 'morto'
        if re.search(r'hvc1|hev1', txt) and 'avc1' not in txt: HEVC.add(url)
        v = variante(txt, final)
        if v:
            st, cors2, t2, _ = await pegar(s, v)
            if st == 429: return 'cheio'
            if st in (401, 403, 451): return 'bloq'
            if st != 200 or '#EXT' not in t2[:400]: return 'morto'
            aberto = aberto and cors2 in ('*', ORIGEM)
            txt = t2
        if '#EXTINF' not in txt: return 'morto'
        if '#EXT-X-KEY' in txt and re.search(r'METHOD=SAMPLE-AES|skd://|widevine', txt): return 'morto'
        return 'ok' if aberto else 'nativo'
    except aiohttp.ClientConnectorDNSError: return 'morto'
    except asyncio.TimeoutError: return 'lento'
    except Exception as e: return 'lento'

async def testar_todos(urls, paralelo=200, tempo=15, aviso=True):
    """Vai com calma em cada servidor. Quando um só servidor tem centenas de canais, testa uma amostra
    e vale para todos: pedir tudo de uma vez faz ele nos bloquear e canais bons parecerem fora do ar."""
    por_host = defaultdict(list)
    for u in urls: por_host[urlparse(u).netloc].append(u)
    amostra, resto = [], {}
    for h, us in por_host.items():
        if len(us) > 250:
            passo = len(us) // 16; am = us[::passo][:16]; resto[h] = (am, us); amostra += am
        else: amostra += us
    total = asyncio.Semaphore(paralelo); portas = {h: asyncio.Semaphore(1 if h in resto else 8) for h in por_host}; res = {}
    async with aiohttp.ClientSession(trust_env=True, timeout=aiohttp.ClientTimeout(total=tempo),
                                     connector=aiohttp.TCPConnector(limit=0, ssl=ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or None))) as s:
        async def um(u):
            h = urlparse(u).netloc
            async with portas[h]:
                async with total:
                    res[u] = await testar(s, u)
                    if h in resto: await asyncio.sleep(2.5)
            if aviso and len(res) % 2000 == 0: print('  testados', len(res), 'de', len(amostra), flush=True)
        await asyncio.gather(*(um(u) for u in amostra))
    for h, (am, us) in resto.items():
        c = Counter(res[u] for u in am); util = [x for x in c.most_common() if x[0] != 'cheio']; maior = util[0][0] if util else 'lento'
        print('  ', h, 'tem', len(us), 'canais; amostra:', dict(c), flush=True)
        for u in us:
            if res.get(u, 'cheio') == 'cheio': res[u] = maior
    return {u: 'lento' if v == 'cheio' else v for u, v in res.items()}
