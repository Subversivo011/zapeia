"""Testa os links dos canais: responde? é HLS mesmo? o navegador tem permissão (CORS)?"""
import asyncio, aiohttp, re, ssl, os
from urllib.parse import urljoin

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

async def testar(s, url):
    try:
        st, cors, txt, final = await pegar(s, url)
        if st in (401, 403, 451, 429): return 'bloq'
        if st >= 500: return 'lento'
        if st != 200: return 'morto'
        aberto = cors in ('*', ORIGEM)
        if '.mpd' in url:                                        # formato DASH: só serve o que não tem proteção
            return 'morto' if '<MPD' not in txt or 'ContentProtection' in txt else 'ok' if aberto else 'nativo'
        if '#EXTM3U' not in txt[:400]: return 'morto'
        v = variante(txt, final)
        if v:
            st, cors2, t2, _ = await pegar(s, v)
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

async def testar_todos(urls, paralelo=200, tempo=14, aviso=True):
    fila = asyncio.Semaphore(paralelo); res = {}
    async with aiohttp.ClientSession(trust_env=True, timeout=aiohttp.ClientTimeout(total=tempo),
                                     connector=aiohttp.TCPConnector(limit=0, ssl=ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE') or None))) as s:
        async def um(u):
            async with fila:
                res[u] = await testar(s, u)
                if aviso and len(res) % 2000 == 0: print('  testados', len(res), 'de', len(urls), flush=True)
        await asyncio.gather(*(um(u) for u in urls))
    return res
