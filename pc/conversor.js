'use strict';
/* Faz tocar no programa o filme que o Chrome não sabe abrir inteiro: MKV com som Dolby, DTS ou TrueHD.
   A imagem passa como está, sem perder nada e quase sem usar o processador. Só o som é refeito em AAC estéreo, pelo ffmpeg que vem junto.
   Para o site é uma lista HLS comum: festiflix-filme://v/<filme>/lista.m3u8. Cada pedaço é feito na hora em que o player pede, um pouco adiantado, e apagado depois.
   O ffmpeg nunca fala com a internet: ele lê de um endereço deste computador, que busca o arquivo e segura a pressa quando já há o bastante pronto. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const ALVO = 5, ADIANTE = 12, GUARDA = 30, ESPERA = 45000;   /* segundos por pedaço, pedaços prontos à frente, pedaços guardados no disco e quanto esperar por um */
const calma = ms => new Promise(ok => setTimeout(ok, ms));
const erro = (tipo, d) => Object.assign(new Error(d || tipo), { tipo });

/* ---------- MKV: as faixas e os pontos em que dá para cortar, lidos do começo e do índice do arquivo ---------- */
function numero(b, p, comMarca) { const a = b[p]; if (!a) return null; let n = 1, m = 128; while (!(a & m)) { m >>= 1; n++; } if (p + n > b.length) return null; let v = comMarca ? a : a & (m - 1), todos = v === m - 1; for (let i = 1; i < n; i++) { v = v * 256 + b[p + i]; if (b[p + i] !== 255) todos = false; } return { v: todos && !comMarca ? -1 : v, n }; }
function cabeca(b, p) { const i = numero(b, p, true); if (!i) return null; const t = numero(b, p + i.n); if (!t) return null; return { id: i.v, tam: t.v, de: p + i.n + t.n }; }
function* filhos(b, de, ate) { let p = de; while (p < ate) { const c = cabeca(b, p); if (!c || c.tam < 0) return; yield { id: c.id, de: c.de, ate: c.de + c.tam, ini: p }; p = c.de + c.tam; } }
const inteiro = (b, f) => { let v = 0; for (let i = f.de; i < f.ate; i++) v = v * 256 + b[i]; return v; }, real = (b, f) => f.ate - f.de === 4 ? b.readFloatBE(f.de) : f.ate - f.de === 8 ? b.readDoubleBE(f.de) : 0, letras = (b, f) => b.toString('utf8', f.de, f.ate).replace(/\0+$/, '');
async function lerMkv(pegar) {
  let b = await pegar(0, 262144); const e = cabeca(b, 0); if (!e || e.id !== 0x1A45DFA3) throw erro('formato'); const s = cabeca(b, e.de + e.tam); if (!s || s.id !== 0x18538067) throw erro('formato');
  const INFO = 0x1549A966, FAIXAS = 0x1654AE6B, INDICE = 0x1C53BB6B, MAPA = 0x114D9B74, onde = {}, tem = {};
  const guarda = (id, buf, f) => { tem[id] = { b: buf, f }; };
  const mapa = (buf, f) => { for (const x of filhos(buf, f.de, f.ate)) if (x.id === 0x4DBB) { let id = 0, p = -1; for (const y of filhos(buf, x.de, x.ate)) { if (y.id === 0x53AB) id = inteiro(buf, y); if (y.id === 0x53AC) p = inteiro(buf, y); } if (p >= 0 && !(id in onde)) onde[id] = s.de + p; } };
  for (const f of filhos(b, s.de, b.length)) { if (f.id === 0x1F43B675) break; if (f.ate > b.length) { onde[f.id] = f.ini; break; } if (f.id === MAPA) mapa(b, f); else guarda(f.id, b, f); }
  const buscar = async id => { if (tem[id]) return tem[id]; if (!(id in onde)) return null; let c = await pegar(onde[id], 65536); const h = cabeca(c, 0); if (!h || h.id !== id || h.tam < 0 || h.tam > 32e6) return null; if (h.de + h.tam > c.length) c = await pegar(onde[id], h.de + h.tam); guarda(id, c, { de: h.de, ate: Math.min(c.length, h.de + h.tam) }); return tem[id]; };
  if (onde[MAPA]) { const m = await buscar(MAPA); if (m) mapa(m.b, m.f); }
  const inf = await buscar(INFO), fx = await buscar(FAIXAS), ix = await buscar(INDICE); if (!inf || !fx) throw erro('formato'); if (!ix) throw erro('indice');
  let escala = 1e6, dur = 0; for (const f of filhos(inf.b, inf.f.de, inf.f.ate)) { if (f.id === 0x2AD7B1) escala = inteiro(inf.b, f); if (f.id === 0x4489) dur = real(inf.b, f); } dur = dur * escala / 1e9;
  const faixas = []; for (const f of filhos(fx.b, fx.f.de, fx.f.ate)) if (f.id === 0xAE) { const t = { lingua: 'eng', nome: '', padrao: true }; for (const x of filhos(fx.b, f.de, f.ate)) { if (x.id === 0xD7) t.n = inteiro(fx.b, x); if (x.id === 0x83) t.tipo = inteiro(fx.b, x); if (x.id === 0x86) t.codec = letras(fx.b, x); if (x.id === 0x22B59C) t.lingua = letras(fx.b, x); if (x.id === 0x22B59D) t.lingua2 = letras(fx.b, x); if (x.id === 0x536E) t.nome = letras(fx.b, x); if (x.id === 0x88) t.padrao = !!inteiro(fx.b, x); if (x.id === 0x63A2) t.extra = fx.b.subarray(x.de, x.ate); if (x.id === 0xE1) for (const y of filhos(fx.b, x.de, x.ate)) if (y.id === 0x9F) t.canais = inteiro(fx.b, y); if (x.id === 0xE0) for (const y of filhos(fx.b, x.de, x.ate)) if (y.id === 0xBA) t.altura = inteiro(fx.b, y); } faixas.push(t); }
  const video = faixas.find(t => t.tipo === 1); if (!video) throw erro('video');
  const ks = []; for (const f of filhos(ix.b, ix.f.de, ix.f.ate)) if (f.id === 0xBB) { let t = -1, dele = false; for (const x of filhos(ix.b, f.de, f.ate)) { if (x.id === 0xB3) t = inteiro(ix.b, x); if (x.id === 0xB7) for (const y of filhos(ix.b, x.de, x.ate)) if (y.id === 0xF7 && inteiro(ix.b, y) === video.n) dele = true; } if (dele && t >= 0) ks.push(t * escala / 1e9); }
  ks.sort((x, y) => x - y); if (ks.length < 2 || !(dur > 5)) throw erro('indice'); return { dur, video, sons: faixas.filter(t => t.tipo === 2), ks };
}
/* onde cada pedaço começa: sempre em um ponto em que a imagem pode ser cortada */
function cortar(ks, dur) { const c = [0]; for (const k of ks) if (k - c[c.length - 1] >= ALVO && dur - k >= 1) c.push(k); if (c.some((x, i) => (c[i + 1] || dur) - x > 32)) throw erro('indice'); return c; }
const ehPortugues = t => /^(pt|por|pob)\b/i.test(t.lingua2 || t.lingua) || /portugu|dublad|bra[sz]il/i.test(t.nome);
/* o áudio pedido: em português, o original ou o que o arquivo marca como padrão. Comentário do diretor nunca entra sozinho */
function escolherSom(sons, p) { const l = sons.filter(t => !/coment|comment/i.test(t.nome)), a = (p.pt && l.find(ehPortugues)) || (p.orig && l.find(t => !ehPortugues(t))) || l.find(t => t.padrao) || l[0] || sons[0]; return sons.indexOf(a); }

function criarConversor({ ffmpeg, buscar, pasta }) {
  let atual = null, porta = 0, servidor = null;
  const pedir = async (s, de, ate, sinal) => {
    const h = { ...s.cab, Range: 'bytes=' + de + '-' + (ate === undefined ? '' : ate) }; let r = await buscar(s.u2 || s.u, { headers: h, redirect: 'follow', signal: sinal });
    if (!r.ok && s.u2) { s.u2 = ''; r = await buscar(s.u, { headers: h, redirect: 'follow', signal: sinal }); } if (r.ok && r.url && /^https?:/.test(r.url)) s.u2 = r.url; return r;
  };
  /* o endereço que o ffmpeg lê. Se a conexão cair no meio, continua do ponto em que parou */
  async function entregar(req, res) {
    const s = atual; if (!s || req.url !== '/' + s.segredo || req.method !== 'GET') { res.writeHead(404); return res.end(); }
    const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), fim = m && m[2] ? +m[2] : undefined, c = new AbortController(); let p = m ? +m[1] : 0, comecou = false, falhas = 0; res.on('close', () => c.abort()); res.on('error', () => {});
    while (!c.signal.aborted && falhas < 4) {
      try {
        const r = await pedir(s, p, fim, c.signal); if (r.status !== 206 && !(r.status === 200 && p === 0)) { if (!comecou) { res.writeHead(r.status === 416 ? 416 : 502); return res.end(); } throw erro('rede'); }
        if (!comecou) { comecou = true; const h = { 'Accept-Ranges': 'bytes', 'Content-Type': 'video/x-matroska' }; for (const k of ['content-length', 'content-range']) if (r.headers.get(k)) h[k] = r.headers.get(k); res.writeHead(r.status, h); }
        const l = r.body.getReader(); for (;;) {
          while (!c.signal.aborted && atual === s && s.feito - s.pedido >= ADIANTE) await calma(120); if (atual !== s) c.abort(); if (c.signal.aborted) { l.cancel().catch(() => {}); return res.destroy(); }
          const { done, value } = await l.read(); if (done) return res.end(); falhas = 0; p += value.length; if (!res.write(value)) await new Promise(ok => { const f = () => { res.off('drain', f); res.off('close', f); ok(); }; res.on('drain', f); res.on('close', f); });
        }
      } catch (e) { if (c.signal.aborted) return; falhas++; await calma(400 * falhas); }
    }
    res.destroy();
  }
  function ligar() { return porta ? Promise.resolve() : new Promise((ok, nao) => { servidor = http.createServer((q, r) => entregar(q, r).catch(() => r.destroy())); servidor.on('error', nao); servidor.listen(0, '127.0.0.1', () => { porta = servidor.address().port; ok(); }); }); }
  function parar(s) { if (s && s.proc) { const p = s.proc; s.proc = null; try { p.kill('SIGKILL'); } catch (e) {} } }
  function fechar() { const s = atual; atual = null; if (!s) return; parar(s); setTimeout(() => fs.rm(s.pasta, { recursive: true, force: true }, () => {}), 800); }
  function comecar(s, n) {
    parar(s); const vez = ++s.vez, dir = path.join(s.pasta, String(vez)); fs.mkdirSync(dir, { recursive: true }); s.de = n; s.feito = n - 1; s.queixa = '';
    const som = s.som >= 0 ? ['-map', '0:a:' + s.som, '-c:a', 'aac', '-b:a', '224k', ...(s.canais > 2 ? ['-af', 'aformat=channel_layouts=stereo,volume=5dB,alimiter=limit=0.97:level=false'] : ['-ac', '2'])] : [], resto = s.c.slice(n + 1);
    const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-protocol_whitelist', 'http,tcp,file,pipe', '-rw_timeout', '30000000', ...(s.c[n] > 0 ? ['-ss', (s.c[n] + .001).toFixed(3)] : []), '-copyts', '-f', 'matroska', '-i', 'http://127.0.0.1:' + porta + '/' + s.segredo,
      '-map', '0:v:0', '-c:v', 'copy', ...som, '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1', '-muxdelay', '0', '-muxpreload', '0', '-max_muxing_queue_size', '4096', '-f', 'segment', '-segment_format', 'mpegts', '-segment_format_options', 'mpegts_copyts=1',
      ...(resto.length ? ['-segment_times', resto.map(x => x.toFixed(3)).join(','), '-segment_time_delta', '0.02'] : ['-segment_time', '100000']), '-segment_start_number', String(n), '-segment_list', 'pipe:1', '-segment_list_type', 'flat', '-y', path.join(dir, '%05d.ts')];
    const p = s.proc = spawn(ffmpeg, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); let sobra = '';
    p.stdout.on('data', d => { if (s.proc !== p) return; sobra += d; const l = sobra.split(/\r?\n/); sobra = l.pop(); for (const x of l) { const m = /(\d{5,})\.ts$/.exec(x.trim()); if (m) { s.prontos.set(+m[1], path.join(dir, m[1] + '.ts')); s.feito = Math.max(s.feito, +m[1]); } } limpar(s); });
    p.stderr.on('data', d => { s.queixa = (s.queixa + d).slice(-600); }); p.on('error', e => { s.queixa = String(e.message); if (s.proc === p) s.proc = null; }); p.on('exit', c => { if (s.proc === p) { s.proc = null; s.saiu = c; } });
  }
  function limpar(s) { if (s.prontos.size <= GUARDA) return; [...s.prontos.keys()].sort((a, b) => Math.abs(b - s.pedido) - Math.abs(a - s.pedido)).slice(0, s.prontos.size - GUARDA).forEach(n => { if (Math.abs(n - s.pedido) <= 2) return; fs.rm(s.prontos.get(n), { force: true }, () => {}); s.prontos.delete(n); }); }
  async function pedaco(s, n) {
    s.pedido = n; const ate = Date.now() + ESPERA; let voltas = 0;
    while (atual === s && Date.now() < ate) {
      if (s.prontos.has(n)) try { return await fs.promises.readFile(s.prontos.get(n)); } catch (e) { s.prontos.delete(n); s.feito = -1; }
      if (s.pedido !== n && Math.abs(s.pedido - n) > ADIANTE) return null;   /* a pessoa já pulou para outro ponto */
      if (!s.proc || n < s.de || n > s.feito + 4) { if (s.pedido === n) { if (++voltas > 3) return null; comecar(s, n); } }
      await calma(60);
    } return null;
  }
  /* p = { u: link, pt: quer em português, orig: quer o original, hevc: este computador mostra HEVC, cab: cabeçalhos que o servidor exige } */
  async function abrir(p) {
    if (!p || !/^https?:\/\//i.test(p.u || '')) throw erro('link'); await ligar(); const s = { u: String(p.u), u2: '', cab: {}, prontos: new Map(), vez: 0, de: 0, feito: -1, pedido: 0, segredo: crypto.randomBytes(16).toString('hex'), id: crypto.randomBytes(8).toString('hex') };
    Object.entries(p.cab || {}).slice(0, 12).forEach(([k, v]) => { if (/^[\w-]{1,40}$/.test(k) && !/^(host|range|connection|content-length)$/i.test(k)) s.cab[k] = String(v).replace(/[\r\n]/g, '').slice(0, 2000); });
    const pegar = async (de, tam) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); try { const r = await pedir(s, de, de + tam - 1, c.signal); if (r.status !== 206) { c.abort(); throw erro(r.ok ? 'pedaco' : 'rede', String(r.status)); } return Buffer.from(await r.arrayBuffer()); } finally { clearTimeout(t); } };
    const i = await lerMkv(pegar), v = i.video; s.c = cortar(i.ks, i.dur); s.dur = i.dur;
    /* imagem que o Chrome não mostra: H.264 de 10 bits, HEVC sem placa para isso e os outros formatos */
    if (/AVC/.test(v.codec) ? v.extra && [110, 122, 144, 244].includes(v.extra[1]) : !(/HEVC/.test(v.codec) && p.hevc)) throw erro('video', v.codec);
    s.som = i.sons.length ? escolherSom(i.sons, p) : -1; s.canais = s.som >= 0 ? i.sons[s.som].canais || 2 : 0; s.pasta = path.join(pasta, s.id); fechar(); fs.mkdirSync(s.pasta, { recursive: true }); atual = s; comecar(s, 0);
    return { u: 'festiflix-filme://v/' + s.id + '/lista.m3u8', dur: s.dur, video: v.codec, altura: v.altura || 0, som: s.som >= 0 ? i.sons[s.som].codec : '', lingua: s.som >= 0 ? i.sons[s.som].lingua2 || i.sons[s.som].lingua : '' };
  }
  const H = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
  async function responder(url) {
    const [, id, arq] = new URL(url).pathname.split('/'), s = atual; if (!s || s.id !== id) return new Response('', { status: 404, headers: H });
    if (arq === 'lista.m3u8') return new Response('#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:' + Math.ceil(Math.max(...s.c.map((x, i) => (s.c[i + 1] || s.dur) - x))) + '\n#EXT-X-MEDIA-SEQUENCE:0\n#EXT-X-PLAYLIST-TYPE:VOD\n' + s.c.map((x, i) => '#EXTINF:' + ((s.c[i + 1] || s.dur) - x).toFixed(3) + ',\n' + i + '.ts').join('\n') + '\n#EXT-X-ENDLIST\n', { headers: { ...H, 'Content-Type': 'application/vnd.apple.mpegurl' } });
    const m = /^(\d+)\.ts$/.exec(arq || ''); if (!m || +m[1] >= s.c.length) return new Response('', { status: 404, headers: H }); const b = await pedaco(s, +m[1]); return b ? new Response(b, { headers: { ...H, 'Content-Type': 'video/mp2t' } }) : new Response(s.queixa, { status: 503, headers: H });
  }
  /* sobras de quando o programa foi fechado à força */
  function faxina() { fs.rm(pasta, { recursive: true, force: true }, () => {}); }
  return { abrir, responder, fechar, faxina, _: () => atual };
}
module.exports = { criarConversor, lerMkv, cortar, escolherSom };
