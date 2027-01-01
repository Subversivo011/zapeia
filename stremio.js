/* Lê addons do Stremio que têm canais de TV: o manifesto, os catálogos e os links de cada canal.
   Só entra o que o navegador consegue tocar. Torrent e canal que só abre em outro site ficam de fora, e a pessoa fica sabendo quantos. */
(function (raiz) {
'use strict';
var FIM = '/manifest.json';

/* aceita stremio://, o link que termina em manifest.json, a página "configure" e o link de addon do Stremio Web */
function endereco(t) {
  t = String(t || '').trim(); var m = t.match(/[?&]addon=([^&\s]+)/i);
  if (m && /stremio\.com|strem\.io/i.test(t)) { try { t = decodeURIComponent(m[1]); } catch (e) { return ''; } }
  if (/\s/.test(t)) return '';
  if (/^stremio:\/\//i.test(t)) { t = t.slice(10); if (/^https?:/i.test(t)) t = t.replace(/^(https?):?\/*/i, '$1://'); else t = (/^(127\.0\.0\.1|localhost)[:\/]/i.test(t) ? 'http://' : 'https://') + t; if (!/\/manifest\.json/i.test(t)) t = t.replace(/\/+$/, '') + FIM; }
  if (/^https?:\/\/[^\/]+.*\/configure\/?$/i.test(t)) t = t.replace(/\/configure\/?$/i, FIM);
  return /^https?:\/\/[^\/\s]+(\/\S*)?\/manifest\.json(\?\S*)?$/i.test(t) ? t : '';
}
/* uma ou mais linhas, todas com link de addon */
function enderecos(texto) { var l = String(texto || '').split(/\s+/).filter(Boolean), r = l.map(endereco); return l.length && r.every(Boolean) ? r.filter(function (u, i) { return r.indexOf(u) === i; }) : []; }

function erro(tipo, nome) { var e = new Error(tipo); e.tipo = tipo; e.nome = nome || ''; return e; }
function pegar(u, ms) {
  var corte = raiz.AbortController ? new AbortController() : null, t;
  return Promise.race([fetch(u, { credentials: 'omit', signal: corte ? corte.signal : undefined }), new Promise(function (_, nao) { t = setTimeout(function () { if (corte) corte.abort(); nao(erro('demora')); }, ms || 12000); })])
    .then(function (r) { if (!r.ok) throw erro(r.status === 404 ? 'vazio' : 'servidor'); return r.json(); }).then(function (d) { clearTimeout(t); return d; }, function (e) { clearTimeout(t); throw e; });
}
function rota(man, partes, extra) { return man.replace(/\/manifest\.json/i, '/' + partes.map(encodeURIComponent).join('/') + (extra ? '/' + extra : '') + '.json'); }
function esperar(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
/* vários pedidos ao mesmo tempo, sem afogar o servidor do addon */
function fila(itens, n, fazer) {
  return new Promise(function (ok) { var i = 0, feitos = 0; if (!itens.length) return ok(); function mais() { if (i >= itens.length) return; var x = itens[i++]; Promise.resolve().then(function () { return fazer(x); }).catch(function () {}).then(function () { if (++feitos === itens.length) ok(); else mais(); }); } while (n--) mais(); });
}
/* o addon diz quais recursos atende, às vezes só para alguns tipos ou começos de identificador */
function atende(m, recurso, tipo, id) {
  return (m.resources || []).some(function (r) {
    if (typeof r === 'string') r = { name: r }; var ts = r.types || m.types, ps = r.idPrefixes || m.idPrefixes;
    return r.name === recurso && (!ts || !ts.length || ts.indexOf(tipo) >= 0) && (!id || !ps || !ps.length || ps.some(function (p) { return String(id).indexOf(p) === 0; }));
  });
}
function ehDeTV(c) { var t = String(c.type || '').toLowerCase(); return t === 'tv' || t === 'channel' || (!/^(movie|series|anime|other|subtitles?)$/.test(t) && /\btv\b|iptv|live|ao vivo|cana(l|is)|channel|radio|sport|event/i.test(t + ' ' + (c.name || ''))); }
/* cada catálogo vira uma ou mais buscas. O que só funciona com pesquisa digitada não dá para listar */
function buscas(c) {
  var ex = c.extra || (c.extraSupported || []).map(function (n) { return { name: n, isRequired: (c.extraRequired || []).indexOf(n) >= 0, options: n === 'genre' ? c.genres : undefined }; }), ob = ex.filter(function (e) { return e && e.isRequired; }), pula = ex.some(function (e) { return e && e.name === 'skip'; });
  if (!ob.length) return [{ c: c, x: '', pula: pula }];
  if (ob.length > 1 || ob[0].name !== 'genre') return [];
  return (ob[0].options || c.genres || []).slice(0, 80).map(function (g) { return { c: c, x: 'genre=' + encodeURIComponent(g), g: g, pula: pula }; });
}
function listar(man, b, juntar) {
  var vistos = {}, total = 0;
  return (function pagina(salto) {
    var x = [b.x, salto ? 'skip=' + salto : ''].filter(Boolean).join('&');
    return pegar(rota(man, ['catalog', b.c.type, b.c.id], x), 20000).then(function (d) {
      var ms = d && d.metas || [], novos = ms.filter(function (m) { if (!m || !m.id || vistos[m.id]) return false; return (vistos[m.id] = 1); }); novos.forEach(function (m) { juntar(m, b); }); total += ms.length;
      if (b.pula && novos.length && total < 6000) return pagina(total);
    }, function (e) { if (!salto) throw e; });
  })(0);
}
var MOTIVOS = ['torrent', 'youtube', 'fora'];
/* separa os links que tocam aqui. Quem pede cabeçalho próprio vai para o fim: o navegador não deixa enviar */
function aproveitar(ss) {
  var bons = [], dificeis = [], m = '';
  (ss || []).forEach(function (s) {
    if (!s) return; var u = s.url;
    if (typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(u)) { var h = s.behaviorHints && s.behaviorHints.proxyHeaders; (h && h.request && Object.keys(h.request).length ? dificeis : bons).push(u); }
    else if (s.infoHash || s.nzbUrl) m = m || 'torrent'; else if (s.ytId) m = m || 'youtube'; else if (s.externalUrl) m = m || 'fora';
  });
  var l = bons.concat(dificeis); l = l.filter(function (u, i) { return l.indexOf(u) === i; }).slice(0, 5); l.motivo = l.length ? '' : m || 'vazio'; l.dificil = !!l.length && !bons.length; return l;
}
function links(man, m, tipo, id, ms) {
  var pelaFicha = function (antes) {
    if (m && !atende(m, 'meta', tipo, id)) return antes;
    return pegar(rota(man, ['meta', tipo, id]), ms).then(function (d) { var v = d && d.meta && d.meta.videos || [], s = []; v.slice(0, 5).forEach(function (x) { s = s.concat(x && x.streams || []); }); return s.length ? aproveitar(s) : antes; }, function () { return antes; });
  };
  if (m && !atende(m, 'stream', tipo, id)) return Promise.resolve(pelaFicha(aproveitar([])));
  return pegar(rota(man, ['stream', tipo, id]), ms).then(function (d) { var l = aproveitar(d && d.streams); return l.length || l.motivo !== 'vazio' ? l : pelaFicha(l); }, function (e) { if (e.tipo === 'vazio') return pelaFicha(aproveitar([])); throw e; });
}
function texto(s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n); }
function imagem(u) { return typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u : ''; }

/* devolve { nome, man, canais, fora: {torrent, youtube, fora, vazio, mudo}, dificeis }. avanco(feitos, total) conta o progresso; parar() === true interrompe */
function ler(man, avanco, parar) {
  return pegar(man, 15000).catch(function (e) { throw erro(e.tipo === 'vazio' ? 'naoaddon' : e.tipo || (e instanceof SyntaxError ? 'naoaddon' : 'rede')); }).then(function (m) {
    if (!m || !m.id || !m.name || !m.resources) throw erro('naoaddon'); var nome = texto(m.name, 60), cats = (m.catalogs || []).filter(ehDeTV);
    if (!cats.length) { if (m.behaviorHints && m.behaviorHints.configurationRequired) throw erro('configurar', nome); throw erro((m.catalogs || []).length || (m.types || []).some(function (t) { return t === 'movie' || t === 'series'; }) ? 'semtv' : 'semcatalogo', nome); }
    var bs = []; cats.forEach(function (c) { bs = bs.concat(buscas(c)); }); if (!bs.length) throw erro('sobusca', nome);
    var metas = [], tem = {}, falhas = 0;
    return fila(bs, 4, function (b) {
      return listar(man, b, function (x) { var t = String(x.type || b.c.type), k = t + '|' + x.id; if (tem[k]) return; tem[k] = 1; metas.push({ id: String(x.id), t: t, n: texto(x.name, 120), lg: imagem(x.logo) || imagem(x.poster), g: texto(b.g || [].concat(x.genres || x.genre || [])[0] || b.c.name, 60) }); }).catch(function (e) { falhas++; throw e; });
    }).then(function () {
      if (!metas.length) throw erro(falhas === bs.length ? 'servidor' : 'semcanal', nome);
      var r = { nome: nome, man: man, canais: [], fora: {}, dificeis: 0 }, feitos = 0, mudos = [];
      function um(x, ultima) {
        if (parar && parar()) return;
        return links(man, m, x.t, x.id, 12000).then(function (l) { if (l.length) { if (l.dificil) r.dificeis++; x.u = l; } else r.fora[l.motivo] = (r.fora[l.motivo] || 0) + 1; }, function () { if (!ultima) { mudos.push(x); feitos--; } else r.fora.mudo = (r.fora.mudo || 0) + 1; }).then(function () { feitos++; if (avanco) avanco(feitos, metas.length); });
      }
      /* quem não respondeu ganha outra chance, com menos pressa: muitos servidores limitam pedidos seguidos */
      return fila(metas, 8, um).then(function () { if (mudos.length && mudos.length < metas.length) return esperar(1500); }).then(function () { return fila(mudos.splice(0), 3, function (x) { return um(x, true); }); }).then(function () { if (parar && parar()) throw erro('parou'); r.canais = metas.filter(function (x) { return x.u && x.n; }); return r; });
    });
  });
}
raiz.Stremio = { pegar: pegar, rota: rota, atende: atende, ehDeTV: ehDeTV, endereco: endereco, enderecos: enderecos, ler: ler, links: links, motivos: MOTIVOS };
})(typeof window === 'undefined' ? module.exports : window);
