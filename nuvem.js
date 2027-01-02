/* Guarda a coleção importada na conta do GitHub do dono do site, trancada com um código, para aparecer igual em qualquer navegador.
   O arquivo é público, mas só abre com o código: chave PBKDF2, conteúdo AES-GCM. O código nunca sai do aparelho. */
(function (raiz) {
'use strict';
var API = 'https://api.github.com', CRU = 'https://gist.githubusercontent.com', ARQUIVO = 'zapeia-canais.txt', FAMILIA = 'zapeia-familia.txt', LETRAS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', VOLTAS = 120000;
var cr = raiz.crypto, chaves = {};

function erro(tipo, detalhe) { var e = new Error(detalhe || tipo); e.tipo = tipo; return e; }
function aleatorio(n) { return cr.getRandomValues(new Uint8Array(n)); }
function texto64(b) { var s = '', p = 0x8000; for (var i = 0; i < b.length; i += p) s += String.fromCharCode.apply(null, b.subarray(i, i + p)); return btoa(s); }
function de64(t) { var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

/* 12 letras sorteadas, sem as que se confundem (0 e O, 1 e I) */
function novoCodigo() { var r = '', b; while (r.length < 12) { b = aleatorio(1)[0]; if (b < 240) r += LETRAS[b % 30]; } return r; }
function lerCodigo(t) { t = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, 'Q').replace(/U/g, 'V'); return t.length === 12 && t.split('').every(function (l) { return LETRAS.indexOf(l) >= 0; }) ? t : ''; }
function mostrarCodigo(c) { return c.replace(/(.{4})(?=.)/g, '$1-'); }

/* senha escolhida por gente é mais fácil de adivinhar que o código sorteado: dá mais voltas */
function voltasDe(cod) { return cod.indexOf('familia:') === 0 ? 300000 : VOLTAS; }
function chave(cod, sal) {
  var k = cod + sal; if (chaves[k]) return chaves[k];
  if (!cr || !cr.subtle) return Promise.reject(erro('velho'));
  return (chaves[k] = cr.subtle.importKey('raw', new TextEncoder().encode(cod), { name: 'PBKDF2' }, false, ['deriveKey']).then(function (b) {
    return cr.subtle.deriveKey({ name: 'PBKDF2', salt: de64(sal), iterations: voltasDe(cod), hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }));
}
function trancar(dados, cod, sal) {
  sal = sal || texto64(aleatorio(16)); var iv = aleatorio(12);
  return chave(cod, sal).then(function (k) { return cr.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(dados))); }).then(function (d) { return JSON.stringify({ zapeia: 1, s: sal, v: texto64(iv), d: texto64(new Uint8Array(d)) }); });
}
function abrir(t, cod) {
  var c; try { c = JSON.parse(t); } catch (e) { return Promise.reject(erro('estragado')); } if (!c || c.zapeia !== 1) return Promise.reject(erro('estragado'));
  return chave(cod, c.s).then(function (k) { return cr.subtle.decrypt({ name: 'AES-GCM', iv: de64(c.v) }, k, de64(c.d)).catch(function () { throw erro('codigo'); }); }).then(function (d) { var x = JSON.parse(new TextDecoder().decode(d)); x.sal = c.s; return x; });
}

/* ---------- GitHub ---------- */
function pedir(metodo, caminho, tok, corpo) {
  var h = { Accept: 'application/vnd.github+json' }; if (tok) h.Authorization = 'Bearer ' + tok; if (corpo) h['Content-Type'] = 'application/json';
  return fetch(API + caminho, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined, cache: 'no-store', credentials: 'omit' }).catch(function () { throw erro('rede'); }).then(function (r) {
    if (r.status === 204) return null; if (r.ok) return r.json();
    if (r.status === 401) throw erro('chave'); if (r.status === 404) throw erro(metodo === 'GET' ? 'sumiu' : 'permissao');
    if (r.status === 403 || r.status === 429) throw erro(r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429 || metodo === 'GET' ? 'cheio' : 'permissao');
    throw erro('github', 'GitHub ' + r.status);
  });
}
function texto(u) { return fetch(u, { cache: 'no-store', credentials: 'omit' }).catch(function () { throw erro('rede'); }).then(function (r) { if (!r.ok) throw erro(r.status === 404 ? 'sumiu' : 'github'); return r.text(); }); }
function cru(dono, id, arq) { return texto(CRU + '/' + dono + '/' + id + '/raw/' + (arq || ARQUIVO)); }
function conteudo(g, arq) { var a = g.files && g.files[arq || ARQUIVO]; if (!a) throw erro('sumiu'); return a.truncated || a.content === undefined ? texto(a.raw_url) : a.content; }
/* n = {cod, id, t: chave de escrita}. Com a chave vencida, ainda dá para ler */
function ler(n, dono, arq) {
  return pedir('GET', '/gists/' + n.id, n.t).catch(function (e) { if (e.tipo === 'chave' && n.t) return pedir('GET', '/gists/' + n.id); throw e; }).then(function (g) { return conteudo(g, arq); }).catch(function (e) { if (e.tipo === 'cheio') return cru(dono, n.id, arq); throw e; }).then(function (t) { return abrir(t, n.cod); });
}
/* acha, entre os textos públicos do dono, o que abre com este código */
function achar(cod, dono, id, arq) {
  var tentar = function (ids) {
    var i = 0, prox = function (ult) { if (i >= ids.length) throw ult || erro('codigo'); var x = ids[i++]; return ler({ cod: cod, id: x }, dono, arq).then(function (d) { return { id: x, dados: d }; }, function (e) { if (e.tipo === 'codigo' || e.tipo === 'sumiu' || e.tipo === 'estragado') return prox(erro('codigo')); throw e; }); };
    return Promise.resolve().then(prox);
  }, lista = function () { return pedir('GET', '/users/' + dono + '/gists?per_page=100').then(function (l) { return tentar(l.filter(function (g) { return g.files && g.files[arq || ARQUIVO]; }).map(function (g) { return g.id; })); }); };
  return id ? tentar([id]).catch(function (e) { if (e.tipo === 'codigo') return lista(); throw e; }) : lista();
}
function criar(tok, cod, dados, dono, arq) {
  return pedir('GET', '/user', tok).then(function (u) {
    if (u.login.toLowerCase() !== dono.toLowerCase()) throw erro('outra', u.login);
    return trancar(dados, cod);
  }).then(function (t) { var f = {}; f[arq || ARQUIVO] = { content: t }; return pedir('POST', '/gists', tok, { description: arq ? 'Fêstiflix da família, trancado com senha' : 'Canais do Fêstiflix, trancados com código', public: true, files: f }); }).then(function (g) { return g.id; });
}
function gravar(n, dados, sal, arq) { return trancar(dados, n.cod, sal).then(function (t) { var f = {}; f[arq || ARQUIVO] = { content: t }; return pedir('PATCH', '/gists/' + n.id, n.t, { files: f }); }); }

function apagar(tok, id) { return pedir('DELETE', '/gists/' + id, tok); }

/* ---------- juntar duas coleções: nada se perde. Vale a mudança mais nova de cada canal; só some o que foi apagado depois ----------
   l = {c: [canais, cada um com q = quando mudou], x: {id: quando foi apagado}} */
function marca(c) { return JSON.stringify([c.n, c.g, c.o || 0, c.u, c.x || 0, c.d || 0].concat(c.lb ? [c.l || c.lg] : [])); }
function juntar(a, b) {
  var x = {}, pos = {}, c = [], k;
  [a.x || {}, b.x || {}].forEach(function (m) { for (k in m) if (!(x[k] >= m[k])) x[k] = m[k]; });
  a.c.concat(b.c).forEach(function (n) { var p = pos[n.i], v = c[p]; if (p === undefined) { pos[n.i] = c.length; c.push(n); } else if ((n.q || 0) > (v.q || 0) || ((n.q || 0) === (v.q || 0) && marca(n) > marca(v))) c[p] = n; });
  c = c.filter(function (n) { var ap = x[n.i]; if (ap === undefined) return true; if ((n.q || 0) > ap) { delete x[n.i]; return true; } return false; });
  return { c: c, x: x };
}
function igual(a, b) {
  var m = {}, k, ax = a.x || {}, bx = b.x || {}; if (a.c.length !== b.c.length || Object.keys(ax).length !== Object.keys(bx).length) return false;
  for (k in ax) if (ax[k] !== bx[k]) return false;
  a.c.forEach(function (c) { m[c.i] = c; }); return b.c.every(function (c) { var o = m[c.i]; return o && (o.q || 0) === (c.q || 0) && marca(o) === marca(c); });
}
/* addons que a pessoa colocou direto: {l: {link: {n: nome, id, q: quando entrou}}, x: {link: quando saiu}}. Vale o que aconteceu por último */
function juntarAddons(a, b) {
  var l = {}, x = {}, k; [a, b].forEach(function (m) {
    if (!m) return; for (k in m.x || {}) if (!(x[k] >= m.x[k])) x[k] = m.x[k];
    for (k in m.l || {}) if (!l[k] || (m.l[k].q || 0) > (l[k].q || 0) || (m.l[k].q === l[k].q && JSON.stringify(m.l[k]) > JSON.stringify(l[k]))) l[k] = m.l[k];
  });
  for (k in l) if (x[k] >= (l[k].q || 0)) delete l[k]; else delete x[k];
  return { l: l, x: x };
}
function retratoAddons(a) { a = a || {}; return JSON.stringify([Object.keys(a.l || {}).sort().map(function (k) { var v = a.l[k]; return [k, v.q || 0, v.n || '', v.id || '']; }), Object.keys(a.x || {}).sort().map(function (k) { return [k, a.x[k]]; })]); }
function mesmosAddons(a, b) { return retratoAddons(a) === retratoAddons(b); }
raiz.Nuvem = { juntarAddons: juntarAddons, mesmosAddons: mesmosAddons, FAMILIA: FAMILIA, apagar: apagar, novoCodigo: novoCodigo, lerCodigo: lerCodigo, mostrarCodigo: mostrarCodigo, ler: ler, achar: achar, criar: criar, gravar: gravar, juntar: juntar, igual: igual, marca: marca, trancar: trancar, abrir: abrir };
})(typeof window === 'undefined' ? global : window);
