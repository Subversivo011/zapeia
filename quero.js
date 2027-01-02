/* Quero ver: lê a lista de desejos pública (Watchlist) de um perfil do Letterboxd e descobre o código de cada título no IMDb.
   O Letterboxd não deixa outro site ler as páginas dele, então quem lê é o letterboxd-stremio (github.com/harunsahinol/letterboxd-stremio, MIT),
   um conector aberto no formato dos addons. Ele recebe só o nome de usuário. As telas ficam no cinema.js. */
(function (raiz) {
'use strict';
var LB = 'https://letterboxd-stremio.netlify.app/', CINEMETA = 'https://v3-cinemeta.strem.io/catalog/', WIKI = 'https://query.wikidata.org/sparql?format=json&query=', POR = 100, MAXIMO = 4000;
var NAO_PERFIL = /^(film|films|list|lists|members|journal|activity|settings|search|about|pro|apps|create-account|sign-in|legal|contact|year-in-review|crew|actor|director)$/i;
function erro(tipo) { var e = new Error(tipo); e.tipo = tipo; return e; }
function esperar(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
/* alguns pedidos por vez. O que falhar fica sem resposta e não para os outros */
function fila(itens, n, fazer) {
  return new Promise(function (ok) { var i = 0, feitos = 0; if (!itens.length) return ok(); function mais() { if (i >= itens.length) return; var x = itens[i++]; fazer(x).catch(function () {}).then(function () { if (++feitos === itens.length) ok(); else mais(); }); } while (n--) mais(); });
}
function simples(s) { s = String(s || '').toLowerCase(); return (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ''); }
/* vale o nome, @nome ou o link de qualquer página do perfil */
function usuario(t) {
  t = String(t || '').trim(); var m = t.match(/letterboxd\.com\/([^\/?#\s]+)/i), u = m ? m[1] : t.replace(/^@/, '');
  return /^[a-z0-9_]{2,40}$/i.test(u) && !NAO_PERFIL.test(u) ? u.toLowerCase() : '';
}
function conferir(u) {
  return raiz.Stremio.pegar(LB + 'api/check?u=' + encodeURIComponent(u), 20000).then(function (d) { if (d && d.ok) return +d.count || 0; throw erro(d && d.error === 'notfound' ? 'naoexiste' : 'fora'); }, function () { throw erro('rede'); });
}
function uma(m) {
  var id = String(m.id || ''), tt = /^tt\d+$/.test(id), k = id.indexOf('lbxd:') ? '' : id.slice(5); if (!tt && !k) return null;
  /* a capa vem grande; a de 230 por 345 é a que o próprio Letterboxd usa nas listas */
  var p = typeof m.poster === 'string' && /^https:\/\/a\.ltrbxd\.com\/[^\s"'<>]+$/.test(m.poster) ? m.poster.replace(/-0-\d+-0-\d+-crop/, '-0-230-0-345-crop') : '';
  return { id: tt ? id : 'lb:' + k, k: k, t: m.type === 'series' ? 'series' : 'movie', n: String(m.name || ''), a: String(m.releaseInfo || '').slice(0, 4), p: p };
}
function pagina(u, n) {
  var c = btoa(JSON.stringify({ users: [u] })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), e = LB + c + '/catalog/movie/lbxd-watchlist-' + u + (n ? '/skip=' + n * POR : '') + '.json';
  function pedir() { return raiz.Stremio.pegar(e, 25000).then(function (d) { var l = d && d.metas || []; if (!l.length) throw erro('fora'); return l; }); }
  return pedir().catch(function () { return esperar(1500).then(pedir); });
}
/* devolve {l: títulos na ordem da pessoa, total, parcial}. Parcial quer dizer que alguma página não veio */
function ler(u) {
  return conferir(u).then(function (total) {
    var ps = [], i, rs = []; for (i = 0; i < Math.min(total, MAXIMO) / POR; i++) ps.push(i); if (!ps.length) return { l: [], total: 0 };
    return fila(ps, 3, function (n) { return pagina(u, n).then(function (l) { rs[n] = l; }); }).then(function () {
      var tem = {}, l = [], faltou = 0; ps.forEach(function (n) { if (!rs[n]) { faltou++; return; } rs[n].forEach(function (m) { var x = m && uma(m); if (x && !tem[x.id]) { tem[x.id] = 1; l.push(x); } }); });
      if (!l.length) throw erro('fora'); return casar(l).then(function () { tem = {}; return { l: l.filter(function (x) { return tem[x.id] ? false : (tem[x.id] = 1); }), total: total, parcial: faltou > 0 }; });
    });
  });
}
/* o conector resolve o código de cada filme aos poucos. O que ele ainda não achou é procurado na Wikidata, pelo endereço no Letterboxd, e depois no catálogo do Stremio, por nome e ano */
function casar(l) {
  var sem = l.filter(function (x) { return x.k; }); if (!sem.length) return Promise.resolve(l); var lotes = [], i; for (i = 0; i < sem.length; i += 80) lotes.push(sem.slice(i, i + 80));
  return fila(lotes, 2, function (b) {
    var q = 'SELECT ?k ?i WHERE { VALUES ?k { ' + b.map(function (x) { return '"' + x.k.replace(/[^\w-]/g, '') + '"'; }).join(' ') + ' } ?f wdt:P6127 ?k ; wdt:P345 ?i . }';
    return raiz.Stremio.pegar(WIKI + encodeURIComponent(q), 15000).then(function (d) { var por = {}; d.results.bindings.forEach(function (y) { if (/^tt\d+$/.test(y.i.value)) por[y.k.value] = y.i.value; }); b.forEach(function (x) { if (por[x.k]) { x.id = por[x.k]; x.k = ''; } }); });
  }).then(function () {
    return fila(l.filter(function (x) { return x.k && x.n && x.a; }).slice(0, 60), 3, function (x) {
      return raiz.Stremio.pegar(CINEMETA + x.t + '/top/search=' + encodeURIComponent(x.n) + '.json', 12000).then(function (d) {
        var m = (d && d.metas || []).filter(function (y) { return /^tt\d+$/.test(y.id) && simples(y.name) === simples(x.n) && Math.abs(parseInt(y.releaseInfo, 10) - x.a) <= 1; })[0]; if (m) { x.id = m.id; x.k = ''; }
      });
    });
  }).then(function () { return l; });
}
var AVISOS = { naoexiste: 'O Letterboxd não tem esse perfil. Confira o nome de usuário.', fora: 'O Letterboxd não respondeu agora. Tente daqui a pouco.', rede: 'Não deu para ler a lista. Confira a internet.' };
raiz.Quero = { usuario: usuario, ler: ler, casar: casar, uma: uma, aviso: function (e) { return AVISOS[e && e.tipo] || AVISOS.fora; } };
})(window);
