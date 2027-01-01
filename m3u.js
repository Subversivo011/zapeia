/* Lê o que a pessoa colar: uma lista M3U inteira, ou links soltos, um por linha. Só interpreta texto, não acessa a internet. */
(function (raiz) {
'use strict';

/* a ordem é a das prateleiras do app; a primeira regra que bater decide */
var REGRAS = [
  [4, /infantil|kids?\b|crian|desenho|anim(e|a)|cartoon|junior|jovem/], [2, /esport|sports?\b|futebol|futbol|soccer|football|racing|luta|\bufc\b/], [1, /notic|news|jornal|informat|business|econom/],
  [9, /relig|gospel|catol|evang|igreja/], [5, /music|\bhits?\b|radio|clipes/], [3, /film|movie|cine|series?\b|novela|classic/], [7, /document|cultur|educ|cienc|scien|histor|knowledge/],
  [8, /agro|rural|natur|outdoor|pesca|animal/], [10, /public|legisl|governo|camara|senado/], [0, /abert|\bglobo\b|\bsbt\b|\brecord\b|\bband\b|rede ?tv/], [6, /entret|entertain|varied|comed|humor|lifestyle|cook|culin|travel|viag|reality|shop/]];

function limpo(s) { s = String(s || '').toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
var EXATOS = ['tv aberta', 'noticias', 'esportes', 'filmes e series', 'infantil e animes', 'musica', 'entretenimento', 'cultura e educacao', 'agro e natureza', 'religiosos', 'canais publicos', 'regionais e variedades'];
function categoria(grupo, nome) { var t = limpo(grupo), i = EXATOS.indexOf(t); if (i >= 0) return i; for (i = 0; i < REGRAS.length; i++) if (t && REGRAS[i][1].test(t)) return REGRAS[i][0]; t = limpo(nome); for (i = 0; i < REGRAS.length; i++) if (REGRAS[i][1].test(t)) return REGRAS[i][0]; return 11; }
function id(u) { var a = 5381, b = 52711; for (var i = 0; i < u.length; i++) { var c = u.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return 'm' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
function nomeLimpo(n) { return String(n || '').replace(/\s*\((\d{3,4}[pi]|[48]k)\)/gi, '').replace(/\s*\[(not 24\/7|geo-blocked)\]/gi, '').replace(/\s+/g, ' ').trim().slice(0, 120); }
function nomeDoLink(u) {
  var m = u.match(/^[a-z]+:\/\/([^\/?#]+)([^?#]*)/i); if (!m) return 'Canal';
  var ps = m[2].split('/').filter(function (p) { return p && !/^(index|playlist|master|live|stream|chunklist|hls|video|manifest)(\.\w+)?$/i.test(p) && p.length < 40; }), p = ps.pop();
  try { p = p && decodeURIComponent(p); } catch (e) {}
  p = (p || '').replace(/\.\w{2,5}$/, '').replace(/[_\-+.]+/g, ' ').trim();
  return p && p.length > 2 && !/^\d+$/.test(p) ? p : m[1].replace(/^www\./, '') + (p ? ' ' + p : '');
}
function atributos(s) { var o = {}, r = /([\w-]+)=("([^"]*)"|'([^']*)'|([^\s,]+))/g, m; while ((m = r.exec(s))) o[m[1].toLowerCase()] = m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : m[5]; return o; }
/* o nome vem depois da primeira vírgula fora de aspas */
function dividir(l) { var asp = false; for (var i = 0; i < l.length; i++) { if (l[i] === '"') asp = !asp; else if (l[i] === ',' && !asp) return [l.slice(0, i), l.slice(i + 1).trim()]; } return [l, '']; }

function lerM3U(texto) {
  var linhas = String(texto || '').replace(/^\ufeff/, '').split(/\r\n|\n|\r/), saida = [], vistos = {}, atual = null, grupo = '', ruins = 0;
  linhas.forEach(function (l) {
    l = l.trim(); if (!l) return;
    if (/^#EXTINF/i.test(l)) { var d = dividir(l), a = atributos(d[0]); atual = { n: d[1] || a['tvg-name'] || '', lg: a['tvg-logo'] || a.logo || '', gt: a['group-title'] || '', t: a['tvg-id'] || '', pa: a['tvg-country'], la: a['tvg-language'], z: a.zapeia }; return; }
    if (/^#EXTGRP:/i.test(l)) { var g = l.slice(8).trim(); if (atual) atual.gt = atual.gt || g; else grupo = g; return; }
    if (l[0] === '#') return;
    /* aceita também "Nome | link", "Nome, link", "Nome - link" e "Nome: link" */
    var m = l.match(/^(.*?)((?:https?|rtmps?|rtsp|udp|mms):\/\/\S+)\s*$/i);
    if (!m) { ruins++; atual = null; return; }
    var u = m[2].split('|')[0].replace(/[)>\],;"']+$/, ''), antes = m[1].replace(/[\s|,;:=\-–—>"'(]+$/, '').replace(/^[\s\d.)\-*•"']*(?=\D)/, '').trim();
    var c = atual || {}; atual = null;
    if (!/^https?:/i.test(u)) { ruins++; return; }
    if (vistos[u]) return; vistos[u] = 1;
    var n = nomeLimpo(c.n) || nomeLimpo(antes) || nomeLimpo(nomeDoLink(u)), gt = (c.gt || grupo || '').split(';')[0].trim();
    var x = { i: id(u), n: n, u: [u], lg: /^https?:\/\//i.test(c.lg || '') ? c.lg : '', gt: gt, t: (c.t || '').split('@')[0], g: [categoria(gt, n)] }; if (c.pa) x.pa = c.pa; if (c.la) x.la = c.la; if (c.z) x.z = c.z;
    saida.push(x);
  });
  saida.ruins = ruins; return saida;
}
/* um link só, terminando em .m3u ou pedindo uma lista, é o endereço da lista e não de um canal */
function linkDeLista(texto) { var t = String(texto || '').trim(); return /^https?:\/\/\S+$/i.test(t) && (/\.(m3u|txt)(\?|#|$)/i.test(t) || /type=m3u/i.test(t) || /(raw\.githubusercontent|gist\.|pastebin\.com\/raw)/i.test(t)) ? t : ''; }
/* m3u8 pode ser canal ou lista: quem tem etapas de transmissão é canal */
function ehCanal(texto) { return /#EXT-X-(TARGETDURATION|STREAM-INF|MEDIA-SEQUENCE|VERSION)/i.test(texto); }
function escreverM3U(canais, grupos) {
  return '#EXTM3U\n' + canais.map(function (c) { return '#EXTINF:-1' + (c.t ? ' tvg-id="' + c.t.replace(/"/g, '') + '"' : '') + (c.lg ? ' tvg-logo="' + c.lg.replace(/"/g, '') + '"' : '') + ' zapeia="' + (c.o ? c.o[0] : 'br') + '" group-title="' + grupos[c.g[0]][1] + '",' + c.n + '\n' + c.u[0]; }).join('\n') + '\n';
}
raiz.M3U = { id: id, nome: nomeLimpo, ler: lerM3U, linkDeLista: linkDeLista, ehCanal: ehCanal, escrever: escreverM3U, categoria: categoria };
})(typeof window === 'undefined' ? module.exports : window);
