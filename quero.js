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
function simples(s) { s = String(s || '').toLowerCase(); s = (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).replace(/&/g, 'and'); var r = s.replace(/[^a-z0-9]+/g, ''); return r.length > 1 || !/[^\x00-\u024f]/.test(s) ? r : s.replace(/[\s!-\/:-@\[-`{-~\u2010-\u2027\u3000-\u3002]+/g, ''); }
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
/* ---------- Filmow ----------
   O Filmow não deixa outros programas lerem as páginas dele. Quem lê é o navegador da própria pessoa, com um botão que ela guarda nos favoritos e toca com o Filmow aberto (BOTAO, mais embaixo).
   O botão manda {u: usuário, l: [[número no Filmow, 'Título daqui (Título original)', 1 se for série]]}. Não há ano nem código do IMDb: o filme certo é achado pelos dois nomes ---------- */
function deFilmow(t) {
  t = String(t || '').trim(); var m = t.match(/fw1\.([A-Za-z0-9_-]+)/), d; if (!m) return null;
  try { d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; }
  if (!d || !/^[\w.\-]{1,60}$/.test(d.u || '') || !Array.isArray(d.l)) return null; var tem = {}, l = [];
  d.l.slice(0, MAXIMO).forEach(function (x) { if (!Array.isArray(x) || !/^\d{1,9}$/.test(x[0]) || typeof x[1] !== 'string') return; var f = doisNomes(x[1].slice(0, 300), x[2]), k = f.t + simples(f.o) + '|' + simples(f.n); if (!f.n || tem[k]) return; tem[k] = 1; f.k = String(x[0]); l.push(f); });
  return { u: d.u.toLowerCase(), l: l };
}
/* 'Bridgerton (1ª Temporada) (Bridgerton (Season 1))': o original é o último parêntese inteiro. Temporada sai, porque a lista aqui é por série */
var TEMPORADA = /\s*[,:-]?\s*\(?\s*(\d+\s*[ªa]\s*temporada|(season|series|temporada|stagione|saison|staffel|part|parte)\s*\d+)\s*\)?\s*$/i;
function doisNomes(alt, serie) {
  var i = alt.length - 1, n = alt.trim(), o = '', f = 0, a = ''; alt = n; i = alt.length - 1;
  if (alt[i] === ')') for (; i > 0; i--) { if (alt[i] === ')') f++; else if (alt[i] === '(' && !--f) { o = alt.slice(i + 1, -1).trim(); n = alt.slice(0, i).trim(); break; } }
  if (!n) { n = o; o = ''; } var era = n + o; n = n.replace(TEMPORADA, ''); o = o.replace(TEMPORADA, ''); if (n + o !== era) serie = 1;
  var m = o.match(/^(.+?)\s*\(((?:19|20)\d\d)\)$/); if (m) { o = m[1]; a = m[2]; } return { t: serie ? 'series' : 'movie', n: n, o: o || n, a: a };
}
/* vai por POST porque a pergunta pode ser longa. A Wikidata recusa quem pergunta depressa demais: espera e tenta de novo. Se ela não atende mesmo, as outras perguntas nem são feitas, e vale só o que o catálogo achou */
var semWiki = 0;
function sparql(q) {
  var n = 0; function uma() { return Promise.race([fetch('https://query.wikidata.org/sparql', { method: 'POST', credentials: 'omit', headers: { Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(q) }), esperar(30000).then(function () { throw erro('demora'); })]).then(function (r) { if (!r.ok) throw erro('' + r.status); return r.json(); }).then(function (d) { return d.results.bindings; }); }
  if (Date.now() < semWiki) return Promise.reject(erro('wiki')); return (function vai() { return uma().catch(function (e) { if (e.tipo === '400') throw e; if (++n > 2) { semWiki = Date.now() + 12e4; throw e; } return esperar(n * 3000).then(vai); }); })();
}
/* os nomes que cada código tem na Wikidata: o daqui, o título original e os de outras línguas. f = em quantas Wikipédias ele aparece, que serve de fama */
function nomesDe(ts, guarda, passo) {
  var l = ts.filter(function (x, i) { return !guarda[x] && ts.indexOf(x) === i; }), b = [], i; for (i = 0; i < l.length; i += 110) b.push(l.slice(i, i + 110));
  var feitas = 0; return fila(b, 1, function (c) {
    return sparql('SELECT ?i ?p ?n ?s WHERE { VALUES ?i { ' + c.map(function (x) { return '"' + x + '"'; }).join(' ') + ' } ?f wdt:P345 ?i . ?f wikibase:sitelinks ?s . { ?f wdt:P1476 ?n BIND("o" AS ?p) } UNION { ?f rdfs:label ?n FILTER(LANG(?n) IN ("pt-br","pt")) BIND("b" AS ?p) } UNION { ?f rdfs:label ?n FILTER(LANG(?n) IN ("en","mul","fr","es","it","de")) BIND("x" AS ?p) } UNION { ?f skos:altLabel ?n FILTER(LANG(?n) IN ("pt-br","pt")) BIND("b" AS ?p) } UNION { ?f skos:altLabel ?n FILTER(LANG(?n) IN ("en","mul","fr")) BIND("x" AS ?p) } }').then(function (r) {
      c.forEach(function (x) { guarda[x] = { b: {}, o: {}, f: 0 }; }); r.forEach(function (y) { var g = guarda[y.i.value]; if (!g) return; g.f = +y.s.value || 0; g[y.p.value === 'b' ? 'b' : 'o'][simples(semPar(y.n.value))] = 1; }); if (passo) passo(++feitas / b.length);
    });
  });
}
function semPar(s) { return String(s).replace(/\s*\([^)]*\)\s*$/, ''); }
/* os números do Filmow crescem com o tempo: um título antigo lá não pode ser um filme que saiu anos depois, e entre dois de mesmo nome o da época do número é o mais provável */
var EPOCAS = [[6000, 2009], [25000, 2010], [38000, 2012], [46000, 2013], [62000, 2014], [80000, 2015], [100000, 2016], [118000, 2017], [200000, 2019], [300000, 2021]];
function epoca(k) { var i; for (i = 0; i < EPOCAS.length; i++) if (+k < EPOCAS[i][0]) return EPOCAS[i][1]; return 0; }
/* quanto um candidato combina. O nome daqui igual vale mais, porque separa refilmagens; vir em primeiro nas duas buscas também diz muito, porque o catálogo conhece os nomes em outras línguas */
function combina(x, c, g) {
  var n = simples(x.n), o = simples(x.o), w = g[c.id] || { b: {}, o: {}, f: 0 }, s = 0, ano = parseInt(c.a, 10), ep = epoca(x.k); if (ano && ((x.a && Math.abs(ano - x.a) > 1) || (ep && ano > ep + 2))) return 0; c.b = !!(n && w.b[n]);
  if (n && w.b[n]) s += 5; if (o && (w.o[o] || w.b[o])) s += 4; else if (o && simples(c.n) === o) s += 4; else if (n && (w.o[n] || simples(c.n) === n)) s += 3; if (c.v > 1) s += 3; if (s < 3) return 0;
  /* só o nome daqui bateu, o original não, e a época é outra: é mais seguro não arriscar */
  if (s === 5 && o !== n && ep && ano && Math.abs(ano - ep) > 2) return 0;
  return s + (x.a && ano ? 2 : 0) + (+x.k > 25000 && ano && (ep ? Math.abs(ano - ep) < 2 : ano > 2020) ? 1.5 : 0) - c.p * .15 + Math.min(40, w.f) * .03;
}
function escolher(x, g) { var m = null, v = 0; x._c.forEach(function (c) { var s = combina(x, c, g); if (s > v) { v = s; m = c; } }); x._s = m && m.b ? 1 : 0; return m; }
function noCatalogo(x, nome) {
  return raiz.Stremio.pegar(CINEMETA + x.t + '/top/search=' + encodeURIComponent(nome) + '.json', 12000).then(function (d) {
    (d && d.metas || []).filter(function (y) { return /^tt\d+$/.test(y.id); }).slice(0, 10).forEach(function (y, i) { var c = x._c.filter(function (z) { return z.id === y.id; })[0]; if (!c) x._c.push(c = { id: y.id, n: y.name, a: y.releaseInfo, p: i, v: 0 }); if (!i) c.v++; c.p = Math.min(c.p, i); });
  });
}
/* último recurso: títulos e nomes em português iguais na Wikidata, todos de uma vez */
function naWikidata(ls) {
  function t64(s) { return '"' + s.replace(/\\/g, '').replace(/"/g, '\\"') + '"'; } function formas(s) { var b = s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); return s === b ? [s] : [s, b]; }
  var vs = []; ls.forEach(function (x) { formas(x.n).forEach(function (n) { ['pt-br', 'pt'].forEach(function (g) { vs.push(t64(n) + '@' + g); }); }); formas(x.o).forEach(function (n) { ['en', 'mul', 'pt', 'es', 'fr', 'it', 'de'].forEach(function (g) { vs.push(t64(n) + '@' + g); }); }); });
  return sparql('SELECT DISTINCT ?n ?i ?d ?p ?ep WHERE { hint:Query hint:optimizer "None" . VALUES ?n { ' + vs.filter(function (v, i) { return vs.indexOf(v) === i; }).join(' ') + ' } { ?f rdfs:label ?n } UNION { ?f skos:altLabel ?n } ?f wdt:P345 ?i . OPTIONAL { ?f wdt:P577 ?d } OPTIONAL { ?f wdt:P580 ?p } OPTIONAL { ?f wdt:P2437 ?ep } }').then(function (r) {
    var por = {}; r.forEach(function (y) { var i = y.i.value, k = simples(y.n.value), a = parseInt((y.d || y.p || { value: '' }).value, 10) || 0, e; if (!/^tt\d+$/.test(i)) return; e = (por[k] = por[k] || {})[i] = por[k][i] || { a: a, s: false }; if (a && (!e.a || a < e.a)) e.a = a; if (y.ep || (y.p && !y.d)) e.s = true; });
    ls.forEach(function (x) { [x.n, x.o].forEach(function (n) { var l = por[simples(n)] || {}; Object.keys(l).forEach(function (i) { if (l[i].s !== (x.t === 'series') || x._c.some(function (c) { return c.id === i; })) return; x._c.push({ id: i, n: '', a: l[i].a || '', p: 3, v: 0 }); }); }); });
  });
}
/* conhecidos: {número no Filmow: código}, para não procurar de novo na próxima vez. avanco recebe de 0 a 1 */
function casarFilmow(l, conhecidos, avanco) {
  var g = {}, feitos = 0, falta = l.filter(function (x) { if (conhecidos[x.k]) x.id = conhecidos[x.k]; else { x.id = 'fw:' + x.k; x._c = []; } return x._c; }), total = falta.length; function anda(x) { if (avanco) avanco(x); } function foi() { feitos++; anda(.65 * feitos / total); }
  function fecha(ls, de, ate) { var ts = []; ls.forEach(function (x) { x._c.forEach(function (c) { ts.push(c.id); }); }); return nomesDe(ts, g, function (x) { anda(de + (ate - de) * x); }).then(function () { ls.forEach(function (x) { var m = escolher(x, g); if (m) { x.id = m.id; x.a = String(m.a || x.a || '').slice(0, 4); } }); }); }
  return fila(falta, 4, function (x) { return noCatalogo(x, x.o).catch(function () {}).then(function () { if (simples(x.n) !== simples(x.o)) return noCatalogo(x, x.n); else if (x._c.filter(function (c) { return simples(c.n) === simples(x.o); }).length < 2) x._c.forEach(function (c) { if (!c.p) c.v++; }); }).then(foi, foi); }).then(function () { return fecha(falta, .65, .88); }).then(function () {
    /* quem não foi achado, ou combinou sem o nome daqui bater, é procurado também na Wikidata */
    var b = [], sobra = falta.filter(function (x) { return !x._s; }), i; for (i = 0; i < sobra.length; i += 25) b.push(sobra.slice(i, i + 25)); return fila(b, 1, naWikidata).then(function () { return fecha(sobra, .9, 1); });
  }).then(function () { var tem = {}; l.forEach(function (x) { delete x._c; delete x._s; if (x.id.slice(0, 3) !== 'fw:') { conhecidos[x.k] = x.id; x.k = ''; } }); return l.filter(function (x) { return tem[x.id] ? false : (tem[x.id] = 1); }); });
}
/* o botão dos favoritos. Roda dentro do Filmow, no navegador da pessoa, quando ela toca nele: abre as páginas de Quero ver do perfil, uma por vez, e junta o número e os nomes de cada título.
   Vai como texto para dentro do favorito, por isso não usa nada deste arquivo nem comentário de linha */
function dentroDoFilmow(S) {
  var D = document, u, l = [], ja = {}, P = ['filmes', 'curtas', 'tv', 'series'], falhas = 0, cx, p, bs, dados;
  if (!/(^|\.)filmow\.com$/.test(location.hostname)) { alert('Abra o seu perfil no filmow.com e toque de novo neste favorito.'); return; }
  if (D.getElementById('fxfw')) return;
  function faz(t, css, pai) { var e = D.createElement(t); e.style.cssText = css; pai.appendChild(e); return e; }
  cx = faz('div', 'position:fixed;z-index:2147483647;left:12px;right:12px;bottom:16px;max-width:430px;margin:0 auto;padding:20px;border-radius:22px;background:#170a30;color:#fff;font:16px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;text-align:left;box-shadow:0 12px 50px rgba(0,0,0,.6)', D.body); cx.id = 'fxfw';
  faz('b', 'display:block;font-size:19px;margin-bottom:4px;color:#fff', cx).textContent = 'Fêstiflix'; p = faz('div', 'color:#e6dff3', cx); bs = faz('div', 'margin-top:14px', cx);
  function diz(t) { p.textContent = t; }
  function bot(t, forte, f) { var b = faz('button', 'display:inline-block;height:48px;margin:0 8px 8px 0;padding:0 20px;border:0;border-radius:24px;font:600 16px -apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer;color:#fff;background:' + (forte ? '#8b45ff' : 'rgba(255,255,255,.16)'), bs); b.textContent = t; b.onclick = f; }
  function sai() { cx.parentNode.removeChild(cx); }
  u = (location.pathname.match(/^\/(?:usuario\/|@)([^\/]+)/) || [])[1]; if (!u) { var a0 = D.querySelector('header a[href*="/usuario/"],nav a[href*="/usuario/"],a[href*="/usuario/"],a[href*="/@"]'); u = a0 && (a0.getAttribute('href').match(/\/(?:usuario\/|@)([^\/?#]+)/) || [])[1]; }
  if (!u) { diz('Abra o seu perfil no Filmow e toque de novo neste favorito.'); bot('Fechar', 0, sai); return; }
  function pag(i, n) {
    if (i >= P.length) return fim(); diz('Lendo a lista Quero ver de ' + u + ': ' + l.length + (l.length === 1 ? ' título.' : ' títulos.'));
    fetch('/usuario/' + u + '/' + P[i] + '/quero-ver/?pagina=' + n, { credentials: 'same-origin' }).then(function (r) { if (r.status === 404) return ''; if (!r.ok) throw r.status; return r.text(); }).then(function (h) {
      var d = new DOMParser().parseFromString(h, 'text/html'), r = d.querySelector('#movies-list') || d, novos = 0, mais = 0, es = r.querySelectorAll('[data-movie-pk]');
      function um(k, im) { var t = im && (im.getAttribute('alt') || '').trim(); if (!k || !t || ja[k]) return; ja[k] = 1; novos++; l.push([k, t, i === 3 ? 1 : 0]); }
      if (es.length) [].forEach.call(es, function (e) { um(e.getAttribute('data-movie-pk'), e.querySelector('img[alt]')); });
      if (!novos) [].forEach.call(r.querySelectorAll('a[href] img[alt]'), function (im) { var a = im.parentNode; while (a && a.tagName !== 'A') a = a.parentNode; um(a && (a.getAttribute('href').match(/-t(\d+)\/?$/) || [])[1], im); });
      [].forEach.call(d.querySelectorAll('a[href*="pagina="]'), function (a) { mais = Math.max(mais, +(a.getAttribute('href').match(/pagina=(\d+)/) || [])[1] || 0); });
      falhas = 0; setTimeout(function () { if (novos && mais > n && n < 200) pag(i, n + 1); else pag(i + 1, 1); }, 400);
    }).catch(function () { if (++falhas < 4) setTimeout(function () { pag(i, n); }, falhas * 2500); else { diz('O Filmow parou de responder. Espere um minuto e toque de novo no favorito.'); bot('Fechar', 0, sai); } });
  }
  function copiar() {
    function foi() { bs.innerHTML = ''; diz('Copiado. Agora abra o Fêstiflix, vá em Configurações, Filmes e séries, Filmow, e toque em Colar a lista.'); bot('Fechar', 0, sai); }
    function velho() { var t = faz('textarea', 'position:fixed;left:0;top:0;opacity:.01', D.body); t.value = dados; t.focus(); t.setSelectionRange(0, dados.length); D.execCommand('copy'); D.body.removeChild(t); foi(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(dados).then(foi, velho); else velho();
  }
  function fim() {
    if (!l.length) { diz('Não há nada em Quero ver no perfil ' + u + '. Se não é o seu, abra o seu perfil e toque de novo.'); bot('Fechar', 0, sai); return; }
    dados = 'fw1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ u: u, l: l })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); diz(l.length + (l.length === 1 ? ' título lido.' : ' títulos lidos.'));
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent); function abre() { window.open(S + '#cinema/filmow/' + dados, '_blank'); sai(); } if (ios) bot('Copiar a lista', 1, copiar); bot(ios ? 'Abrir no Safari' : 'Enviar para o Fêstiflix', !ios, abre); if (!ios) bot('Copiar a lista', 0, copiar);
  }
  pag(0, 1);
}
function botaoFilmow(site) { var t = '(' + dentroDoFilmow.toString().replace(/\n\s*/g, ' ') + ')(' + JSON.stringify(site) + ');void 0'; return 'javascript:' + encodeURIComponent(t).replace(/%(20|2C|3B|3A|3D|26|2F|3F|40|24|7B|7D|5B|5D|7C)/g, function (x, h) { return h === '20' ? '%20' : String.fromCharCode(parseInt(h, 16)); }); }
/* como a lista fica guardada e viaja entre os aparelhos: uma linha por título */
function guardarLista(l) { return l.map(function (x) { return [x.id, x.t === 'series' ? 's' : 'm', x.a || '', String(x.n).replace(/[|\n]/g, ' ').slice(0, 120)].join('|'); }).join('\n'); }
function abrirLista(s) { return String(s || '').split('\n').map(function (x) { var p = x.split('|'); return /^(tt|fw:)\d+$/.test(p[0]) && p[3] ? { id: p[0], k: p[0].slice(0, 3) === 'fw:' ? p[0].slice(3) : '', t: p[1] === 's' ? 'series' : 'movie', a: p[2], n: p[3], p: p[0].slice(0, 2) === 'tt' ? 'https://images.metahub.space/poster/small/' + p[0] + '/img' : '' } : null; }).filter(Boolean); }
var AVISOS = { naoexiste: 'O Letterboxd não tem esse perfil. Confira o nome de usuário.', fora: 'O Letterboxd não respondeu agora. Tente daqui a pouco.', rede: 'Não deu para ler a lista. Confira a internet.' };
raiz.Quero = { botaoFilmow: botaoFilmow, guardarLista: guardarLista, abrirLista: abrirLista, deFilmow: deFilmow, doisNomes: doisNomes, casarFilmow: casarFilmow, usuario: usuario, ler: ler, casar: casar, uma: uma, aviso: function (e) { return AVISOS[e && e.tipo] || AVISOS.fora; } };
})(window);
