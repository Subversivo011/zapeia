/* On demand: filmes e séries com a mecânica do Stremio. Os addons dão as capas, as fichas, os vídeos e as legendas; aqui fica a tela, o player e o ponto em que a pessoa parou.
   Carregado só quando a pessoa abre a aba. Precisa do stremio.js (protocolo) e do que o app.js expõe em window.Zapeia */
(function (Z) {
'use strict';
var $ = Z.$, $$ = Z.$$, esc = Z.esc, P = window.Stremio;
var API = 'https://api.strem.io/api/', LIGA = 'https://link.stremio.com/api/v2/', CINEMETA = 'https://v3-cinemeta.strem.io/manifest.json';
var PADRAO = [CINEMETA, new URL('acervo/manifest.json', document.baseURI).href, 'https://watchhub.strem.io/manifest.json', 'https://opensubtitles-v3.strem.io/manifest.json'];
var GENEROS = { Action: 'Ação', Adventure: 'Aventura', Animation: 'Animação', Biography: 'Biografia', Comedy: 'Comédia', Crime: 'Crime', Documentary: 'Documentário', Drama: 'Drama', Family: 'Família', Fantasy: 'Fantasia', History: 'História', Horror: 'Terror', Mystery: 'Mistério', Romance: 'Romance', 'Sci-Fi': 'Ficção científica', 'Science Fiction': 'Ficção científica', Sport: 'Esporte', Thriller: 'Suspense', War: 'Guerra', Western: 'Faroeste', Music: 'Música', Musical: 'Musical', News: 'Notícias', Short: 'Curta', 'Reality-TV': 'Reality', 'Talk-Show': 'Entrevistas', 'Game-Show': 'Jogos', Kids: 'Infantil' };
var I = {
  oculto: '<path d="M4 4l16 16M9.900 5.800A9.600 9.600 0 0 1 12 5.500c5 0 8.300 4 9.300 6.500a11.500 11.500 0 0 1-2.700 3.800M6.300 7.600A12 12 0 0 0 2.700 12c1 2.500 4.300 6.500 9.300 6.500 1.600 0 3-.4 4.200-1M9.900 10a3 3 0 0 0 4.100 4.100"/>',
  toca: '<path d="M8 5.500v13l11-6.500z" fill="currentColor" stroke="none"/>', lupa: '<circle cx="10.600" cy="10.600" r="6"/><path d="m15.200 15.200 5 5"/>', volta: '<path d="m14.500 5-7 7 7 7"/>', vai: '<path d="m9.500 5 7 7-7 7"/>',
  mais: '<path d="M12 5v14M5 12h14"/>', feito: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', pecas: '<path d="M4.500 8h4a2.200 2.200 0 1 1 4 0h4v4a2.200 2.200 0 1 1 0 4v4h-12z"/>', trailer: '<path d="M4 6h16v12H4zM4 10h16M8 6l2 4M13 6l2 4"/>', fora: '<path d="M10 5H5v14h14v-5M13.500 4.500h6v6M19.500 4.500 11 13"/>',
  menos10: '<path d="M7 5.500 4 8.500l3 3"/><path d="M4.500 8.500H14a5.500 5.500 0 0 1 0 11H9"/>', mais10: '<path d="m17 5.500 3 3-3 3"/><path d="M19.500 8.500H10a5.500 5.500 0 0 0 0 11h5"/>', pausa: '<path d="M8.500 6v12M15.500 6v12"/>', legenda: '<path d="M4 6h16v12H4zM7.500 14.500h4M14 14.500h2.500M7.500 11h2M12 11h4.500"/>', audio: '<path d="M4 9.500v5h3.600L12 18.200V5.800L7.600 9.500z"/><path d="M15.400 9.200a4 4 0 0 1 0 5.600M17.800 6.800a7.400 7.400 0 0 1 0 10.400"/>',
  ritmo: '<path d="M5 17a8 8 0 1 1 14 0"/><path d="m12 14 3.500-4.500"/>', proximo: '<path d="M6 6v12l9-6zM17.500 6v12"/>', pip: '<path d="M4 5.500h16v13H4z"/><path d="M12.500 12.500H17V16h-4.500z"/>', airplay: '<path d="M7 17H4V5.500h16V17h-3"/><path d="m12 14 5 6H7z"/>', cheia: '<path d="M4 9V4.500h4.500M15.500 4.500H20V9M20 15v4.500h-4.500M8.500 19.500H4V15"/>', xis: '<path d="m6 6 12 12M18 6 6 18"/>', lixo: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 12.500h8L17 7"/>', tv: '<path d="M4 5.500h16v11H4zM9 20h6"/>'
};
function ico(n) { return '<svg viewBox="0 0 24 24">' + I[n] + '</svg>'; }
function pt(g) { return GENEROS[g] || g; }
function num(n) { return n.toLocaleString('pt-BR'); }

/* ---------- o que fica guardado neste navegador ---------- */
var S = { addons: [], conta: null, prog: {}, lib: {}, oculto: {}, leg: 'pob', ritmo: 1, fonte: null }, tSalva;
try { var lido = JSON.parse(localStorage.getItem('zapeia-cinema') || '{}'); Object.keys(lido).forEach(function (k) { S[k] = lido[k]; }); } catch (e) {}
function salvar() { clearTimeout(tSalva); tSalva = setTimeout(salvarJa, 300); }
var travado = false, marcaFam = '';
function salvarJa() {
  if (travado) return; try { localStorage.setItem('zapeia-cinema', JSON.stringify(S)); } catch (e) {}
  /* addon, streaming oculto ou categoria mudou: avisa quem cuida do compartilhamento */
  var m = JSON.stringify([S.addons.map(function (a) { return [a.u, a.on, a.m ? a.m.name : '']; }), S.semServ, S.verCat]); if (m !== marcaFam) { marcaFam = m; Z.familiaMudou(); }
  if (Z.mexeuTudo && !(F && F.aberto)) Z.mexeuTudo();
}
/* a tela inicial mudou: as categorias de addon que estavam marcadas saem uma vez só. Quem quiser marca de novo em Editar categorias */
if (!S.catLimpa) { S.catLimpa = 1; if (S.verCat && Object.keys(S.verCat).length) { S.verCat = {}; salvar(); } }
/* o que veio de quem compartilhou: addons, streamings ocultos e categorias. O que a pessoa mudou por conta própria fica */
function juntarFamilia() {
  var d; try { d = JSON.parse(localStorage.getItem('zapeia-familia') || 'null'); } catch (e) {} if (!d || d.q === S.famq) return false; S.famq = d.q;
  if (!S.addons.length) S.addons = PADRAO.map(function (u) { return { u: u, base: 1 }; }); var era = {}, tem = {}; S.addons.forEach(function (a) { if (a.fam) era[a.u] = a; }); S.addons = S.addons.filter(function (a) { return !a.fam; }); S.addons.forEach(function (a) { tem[a.u] = 1; });
  (d.ad || []).forEach(function (a) { if (!a || typeof a.u !== 'string' || !/^https:\/\//i.test(a.u) || tem[a.u]) return; tem[a.u] = 1; var v = era[a.u] || {}; S.addons.push({ u: a.u, m: v.m, q: v.q, on: v.on, fam: 1 }); });
  if (!S.meuServ) S.semServ = d.sv || {}; if (!S.meuCat) S.verCat = d.vc || {}; pronto = null; guardados = {}; ordemGuardados = []; salvarJa(); return true;
}
/* addons colocados direto aqui: os mesmos em todos os perfis e em todos os aparelhos com o código. Ligar e desligar continua sendo de cada perfil */
function proprio(a) { return !a.base && !a.fam && !a.conta; }
/* addons da conta do Stremio que foram configurados aqui: {endereço na conta: endereço configurado}. O configurado fica no lugar dele, e a conta não muda */
function configurados() { var l = Z.proprios().l, r = {}; Object.keys(l).forEach(function (u) { if (l[u].v) r[l[u].v] = u; }); return r; }
function substitui(u) { var x = Z.proprios().l[u]; return x && x.v || ''; }
function juntarProprios() {
  var d = Z.proprios(), n = S.addons.length, tem = {}, ids = {}, cf = configurados(), mexeu; S.addons = S.addons.filter(function (a) { return !(proprio(a) && !d.l[a.u] && d.x[a.u]) && !(a.conta && cf[a.u]); }); mexeu = S.addons.length !== n;
  S.addons.forEach(function (a) { tem[a.u] = 1; if (a.conta && a.m) ids[a.m.id] = 1; if (proprio(a) && !d.l[a.u]) d.l[a.u] = { n: a.m ? a.m.name : '', id: a.m ? a.m.id : '', q: 1 }; });
  Object.keys(d.l).sort(function (a, b) { return d.l[a].q - d.l[b].q; }).forEach(function (u) { if (tem[u] || (!d.l[u].v && d.l[u].id && ids[d.l[u].id]) || P.endereco(u) !== u) return; S.addons.unshift({ u: u, nome: String(d.l[u].n || '').slice(0, 60) }); mexeu = true; }); return mexeu;
}
window.addEventListener('pagehide', salvarJa);

/* ---------- addons ---------- */
var guardados = {}, ordemGuardados = [];
function pegar(u, ms) {
  var g = guardados[u]; if (g && Date.now() - g.q < 6e5) return g.p;
  var p = P.pegar(u, ms || 15000); guardados[u] = { q: Date.now(), p: p }; ordemGuardados.push(u); if (ordemGuardados.length > 260) delete guardados[ordemGuardados.shift()];
  p.catch(function () { delete guardados[u]; }); return p;
}
function enxuto(m) { return { id: String(m.id), name: String(m.name || 'Addon').slice(0, 60), description: String(m.description || '').slice(0, 240), logo: limpaImg(m.logo), types: m.types || [], resources: m.resources || [], idPrefixes: m.idPrefixes, catalogs: (m.catalogs || []).slice(0, 200), behaviorHints: m.behaviorHints || {} }; }
function limpaImg(u) { return typeof u === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(u) ? u.replace(/^http:/i, 'https:') : ''; }
/* addon antigo, sem manifesto, ou com link http: aparece na lista com o motivo, mas o navegador não alcança */
function barrado(a) { return !/\/manifest\.json(\?|$)/i.test(a.u) ? 'Só funciona no app do Stremio' : location.protocol === 'https:' && /^http:/i.test(a.u) && !/^http:\/\/(127\.0\.0\.1|localhost)[:\/]/i.test(a.u) ? 'Usa http, e o navegador não abre' : ''; }
function ativos() { return S.addons.filter(function (a) { return a.m && a.on !== false && !barrado(a); }); }
function comCanais() { return ativos().filter(function (a) { return a.m.catalogs.some(P.ehDeTV); }); }
function lerManifesto(a) { return P.pegar(a.u, 12000).then(function (m) { if (!m || !m.id || !m.resources) throw new Error('naoaddon'); a.m = enxuto(m); a.q = Date.now(); return a; }); }
var pronto = null;
function preparar() {
  if (pronto) return pronto;
  juntarFamilia(); if (!S.addons.length) S.addons = PADRAO.map(function (u) { return { u: u, base: 1 }; });
  /* o endereço do acervo muda se o site mudar de lugar */
  S.addons.forEach(function (a) { if (/\/acervo\/manifest\.json$/.test(a.u) && a.base) a.u = PADRAO[1]; });
  juntarProprios();
  var novos = S.addons.filter(function (a) { return !a.m && !barrado(a); }), velhos = S.addons.filter(function (a) { return a.m && !barrado(a) && Date.now() - (a.q || 0) > 864e5; });
  velhos.forEach(function (a) { lerManifesto(a).then(salvar, function () { a.q = Date.now() - 828e5; }); });
  pronto = Promise.all(novos.map(function (a) { return lerManifesto(a).catch(function () {}); })).then(function () { salvar(); if (!ativos().length) pronto = null; });
  if (S.conta) setTimeout(puxarConta, 800);
  return pronto;
}
function nomeTipo(t, varios) { return t === 'movie' ? (varios ? 'filmes' : 'filme') : t === 'series' ? (varios ? 'séries' : 'série') : t === 'anime' ? (varios ? 'animes' : 'anime') : t; }
function maiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function extras(c) { return c.extra || (c.extraSupported || []).map(function (n) { return { name: n, isRequired: (c.extraRequired || []).indexOf(n) >= 0, options: n === 'genre' ? c.genres : undefined }; }); }
function extra(c, n) { return extras(c).filter(function (e) { return e && e.name === n; })[0]; }
/* cada catálogo que dá para mostrar sem perguntar nada */
function catalogos(tipo) {
  var l = []; ativos().forEach(function (a) {
    a.m.catalogs.forEach(function (c) {
      if (P.ehDeTV(c) || (tipo && c.type !== tipo && !(tipo === 'series' && c.type === 'anime'))) return; var ob = extras(c).filter(function (e) { return e && e.isRequired; }), g = '';
      if (ob.length > 1 || (ob.length && (ob[0].name !== 'genre' || !(ob[0].options || c.genres || []).length))) return; if (ob.length) g = (ob[0].options || c.genres)[0];
      l.push({ k: a.m.id + '~' + c.type + '~' + c.id, a: a, c: c, g: g, t: tituloCat(a, c, g) });
    });
  }); return l;
}
function tituloCat(a, c, g) {
  if (a.m.id === 'com.linvo.cinemeta') { var q = c.type === 'movie' ? 'Filmes' : 'Séries'; return c.id === 'top' ? q + ' populares' : c.id === 'year' ? q + ' de ' + (g || 'agora') : c.id === 'imdbRating' ? q + ' em destaque' : q; }
  var n = String(c.name || a.m.name).trim(), t = nomeTipo(c.type, true); return /film|movie|s[ée]rie|anime/i.test(n) || a.u === PADRAO[1] ? n : n + ', ' + t;
}
/* ---------- categorias iguais de addons diferentes viram uma só ----------
   "Popular", "Filmes Populares" e "Top" são a mesma coisa; "New", "Recentes" e "Filmes de 2026" também. Só junta quando o nome inteiro é isso: "Populares de terror" continua separado */
var SEM_PESO = /^(filmes?|movies?|films?|series?|shows?|tv|programas?|an?|o|as|os|de|do|da|dos|das|em|no|na|nos|nas|the|of|on|in|by|por|for|com|mais|most|e|and|now|agora|hoje|today|semana|week|day|dia|this|esta|tmdb|trakt|imdb)$/, CATEGORIAS = [
  ['populares', /^(popular|populares|popularity|top)$/], ['lancamentos', /^(lancamentos?|recentes?|recem|recent|recently|novos?|novas?|new|newest|novidades?|latest|ultim[oa]s|releases?|released|estreias?|adicionad[oa]s?|added|anos?|years?|20\d\d)$/],
  ['alta', /^(trending|trends?|tendencias?|alta|hot|bombando)$/], ['destaque', /^(destaques?|featured)$/], ['avaliados', /^(top|bem|best|highest|rated|ratings?|avaliad[oa]s?|melhores)$/], ['vistos', /^(vist[oa]s|assistid[oa]s|watched|viewed)$/], ['cinema', /^(cinemas?|playing|theaters?|theatres?|cartaz)$/]];
function palavras(n) { n = String(n || '').toLowerCase(); return (n.normalize ? n.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : n).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean); }
function categoriaDe(k) {
  if (ehTop10(k.c)) return k.k; var ps = palavras(k.c.name || k.a.m.name), l = ps.filter(function (p) { return !SEM_PESO.test(p) && !(k.c.type === 'anime' && /^animes?$/.test(p)); }), desde = new Date().getFullYear() - 1, ano = /^\d{4}$/.test(k.g) ? +k.g : 0, i;
  if (l.length) for (i = 0; i < CATEGORIAS.length; i++) if (l.every(function (p) { return CATEGORIAS[i][1].test(p); })) {
    if (i === 1 && ((ano && ano < desde) || l.some(function (p) { return /^\d{4}$/.test(p) && +p < desde; }) || (!ano && l.every(function (p) { return /^(anos?|years?)$/.test(p); })))) break; return CATEGORIAS[i][0];
  }
  return 'x-' + (l.length ? l : ps).join('-') + (ano ? '-' + ano : '');
}
function nomeDaCategoria(c, tp) { var n = maiuscula(nomeTipo(tp, true)), f = tp === 'series' ? 'as' : 'os'; return { populares: n + ' populares', lancamentos: 'Lançamentos de ' + nomeTipo(tp, true), alta: n + ' em alta', destaque: n + ' em destaque', avaliados: n + ' mais bem avaliad' + f, vistos: n + ' mais vist' + f, cinema: 'Nos cinemas' }[c]; }
function emPortuguesJa(k) { return /filme|s[ée]rie|populares|recentes|lan[çc]amento|novidade|destaque|[ãçõê]/i.test(k.c.name || '') ? 0 : 1; }
/* uma fileira por categoria. Populares junta o que os addons chamam de popular, em alta ou mais visto com o que é mais procurado nos streamings do Brasil */
function fileiras(l) {
  var por = {}, r = [], peso = function (x) { return x.cat === 'populares' ? 0 : x.cat === 'lancamentos' ? 1 : 2; };
  ['movie', 'series'].forEach(function (t) { r.push(por[t + '~populares'] = { cat: 'populares', ch: t + '~populares', tp: t, ks: [], br: t }); });
  l.forEach(function (k) { var c = categoriaDe(k), t = k.c.type, ch; if (/^(alta|vistos)$/.test(c) && (t === 'movie' || t === 'series')) c = 'populares'; ch = t + '~' + c; if (por[ch]) por[ch].ks.push(k); else r.push(por[ch] = { cat: c, ch: ch, tp: t, ks: [k] }); });
  return r.map(function (x, i) {
    var tit = nomeDaCategoria(x.cat, x.tp) || x.ks[0].t; if (x.ks.length === 1 && !x.br) { var k = x.ks[0]; return [peso(x), i, { k: k.k, a: k.a, c: k.c, g: k.g, t: tit, ch: x.ch, cat: x.cat }]; }
    /* quem já vem em português fica na frente: as capas e os nomes dele valem quando a produção aparece nos dois */
    x.ks = x.ks.map(function (k, j) { return [emPortuguesJa(k), j, k]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (y) { return y[2]; });
    return [peso(x), i, { k: 'junto~' + x.ch, ch: x.ch, cat: x.cat, ks: x.ks, br: x.br, a: x.ks[0] && x.ks[0].a, c: { type: x.tp, id: x.ch, name: tit }, g: '', t: tit }];
  }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
}
/* principais: populares, lançamentos, em alta, destaque, mais bem avaliados. O resto é coisa de cada addon e só aparece se a pessoa pedir */
function principal(x) { return !!nomeDaCategoria(x.cat, x.c.type); }
function htmlEditarCat(fs, aberto) {
  var ver = S.verCat || {}; return '<button class="ficha' + (aberto ? ' sim' : '') + '" data-cine="editarcat">' + (aberto ? 'Pronto' : 'Editar categorias') + '</button>' + (aberto ? '<p class="dicac">Toque nas categorias dos seus addons que você quer ver no On demand.</p><div class="cats10">' + fs.filter(function (x) { return !principal(x); }).map(function (x) { var s = !!ver[x.ch]; return '<button class="ficha' + (s ? ' sim' : '') + '" data-cine="vercat" data-k="' + esc(x.ch) + '" aria-pressed="' + s + '">' + esc(x.t) + '</button>'; }).join('') + '</div>' : '');
}
function semServico(l) { return l.filter(function (k) { return !servicoDe(k.a, k.c); }); }
/* marcas de uma produção: o código e, para quem usa outro tipo de código, nome com ano */
function marcasDe(m) { var a = (String(m.a).match(/\d{4}/) || [''])[0], r = [m.id]; if (m.im) r.push(m.im); if (a) [m.n, m.o, nomes[m.id]].forEach(function (n) { var x = typeof n === 'string' && palavras(semParenteses(n)).join(''); if (x) r.push('n:' + x + a); }); return r; }
function jaTem(tem, m) { var tt = /^tt\d/.test(m.im || m.id); return marcasDe(m).some(function (x) { var v = tem[x]; return v && (x.slice(0, 2) !== 'n:' || !tt || v !== 2); }); }
function guardarMarcas(tem, m) { var tt = /^tt\d/.test(m.im || m.id) ? 2 : 1; marcasDe(m).forEach(function (x) { tem[x] = tem[x] || tt; }); }
/* pede a próxima página de cada addon e intercala, sem repetir produção */
function pedirJunto(k, e) {
  var caiu = 0; if (!e.p) { e.p = k.ks.map(function () { return { n: 0, fim: false }; }); e.tem = {}; } var abertos = e.p.filter(function (x) { return !x.fim; }).length;
  return Promise.all(k.ks.map(function (q, i) { var x = e.p[i], r; if (x.fim) return []; r = pedirCatalogo(q, q.g, x.n).catch(function () { caiu++; x.fim = true; return []; }); return k.br && !e.veio ? Promise.race([r, new Promise(function (ok) { setTimeout(function () { ok(null); }, 6000); })]) : r; })).then(function (rs) {
    /* a primeira leva de Populares sai por ordem de procura. Addon que demora entra só na rolagem */
    if (k.br && !e.veio) return maisProcurados(k.br, rs.filter(Boolean)).then(function (r) {
      if (!r.length && caiu) { e.p = null; throw new Error('fora do ar'); } r.forEach(function (m) { guardarMarcas(e.tem, m); });
      rs.forEach(function (x, n) { var p = e.p[n]; if (!x) return; p.n += x.length; if (!x.length || !extra(k.ks[n].c, 'skip')) p.fim = true; }); e.veio = true; e.mais = e.p.some(function (x) { return !x.fim; }); return r;
    });
    if (abertos && caiu === abertos && !e.veio) { e.p = null; throw new Error('fora do ar'); }
    if (k.sv) rs.forEach(function (x, n) { x.forEach(function (m) { m.sv = [k.ks[n].sv]; }); }); var r = [], novos = rs.map(function () { return 0; }), maior = Math.max.apply(null, rs.map(function (x) { return x.length; })), i, j, m, pt1 = {}; (rs[0] || []).forEach(function (y) { marcasDe(y).forEach(function (x) { pt1[x] = pt1[x] || y; }); });
    for (i = 0; i < maior; i++) for (j = 0; j < rs.length; j++) { m = rs[j][i]; if (!m) continue; if (jaTem(e.tem, m)) { if (k.sv && e.por) { var ig = e.por[m.id]; if (ig && ig.sv.indexOf(m.sv[0]) < 0) ig.sv.push(m.sv[0]); } continue; } novos[j]++; if (k.sv) (e.por = e.por || {})[m.id] = m; else if (j) { var igual = pt1[m.id] || (m.im && pt1[m.im]); if (igual) { guardarMarcas(e.tem, m); m = igual; } } guardarMarcas(e.tem, m); r.push(m); }
    rs.forEach(function (x, n) { var p = e.p[n]; p.n += x.length; if (!x.length || !novos[n] && e.veio || !extra(k.ks[n].c, 'skip')) p.fim = true; }); e.veio = true; e.mais = e.p.some(function (x) { return !x.fim; }); return r;
  });
}
function pedirCatalogo(k, g, salto, busca) { var x = []; if (busca) x.push('search=' + encodeURIComponent(busca)); if (g) x.push('genre=' + encodeURIComponent(g)); if (salto) x.push('skip=' + salto); return pegar(P.rota(k.a.u, ['catalog', k.c.type, k.c.id], x.join('&')), 20000).then(function (d) { return (d && d.metas || []).filter(function (m) { return m && m.id; }).map(function (m) { return leve(m, k.c.type); }); }); }
function leve(m, tipo) { var r = { id: String(m.id), t: String(m.type || tipo), n: semCodigo(m.name || ''), p: limpaImg(m.poster), f: limpaImg(m.background), l: limpaImg(m.logo), a: String(m.releaseInfo || m.year || '').slice(0, 9), r: m.imdbRating && m.imdbRating !== '0' ? String(m.imdbRating) : '', g: (m.genres || m.genre || []).slice ? (m.genres || m.genre || []).slice(0, 3) : [], d: String(m.description || ''), s: m.posterShape || '', im: /^tt\d+$/.test(m.imdb_id || '') ? m.imdb_id : '' }; vistosMeta[r.t + '|' + r.id] = r; return r; }
var vistosMeta = {};
function pedirFicha(t, id) {
  var l = ativos().filter(function (a) { return P.atende(a.m, 'meta', t, id); }), i = 0;
  return (function tenta() { if (i >= l.length) { var v = vistosMeta[t + '|' + id] || S.lib[id]; if (v) return Promise.resolve({ id: id, type: t, name: v.n, poster: v.p, background: v.f, logo: v.l, description: v.d, releaseInfo: v.a, genres: v.g, _pobre: true }); return Promise.reject(new Error('sem ficha')); } var a = l[i++]; return pegar(P.rota(a.u, ['meta', t, id])).then(function (d) { if (!d || !d.meta || !d.meta.name) return tenta(); d.meta._de = a.m.id; return d.meta; }, tenta); })();
}

/* ---------- nomes e sinopses em português: Wikidata e Wikipédia ---------- */
var naBusca = null;   /* na TV e no computador, a busca do menu também mostra filmes e séries: as capas de lá recebem nome, notas e selos como as daqui */
function capas(s) { var l = $$(s, vista); return naBusca && document.contains(naBusca) && (!vista || !vista.contains(naBusca)) && vista ? l.concat($$(s, naBusca)) : l; }
var nomes = {}, pedirNomes = [], tNomes; try { nomes = JSON.parse(localStorage.getItem('zapeia-titulos2') || '{}'); } catch (e) {}
function semParenteses(s) { return String(s || '').replace(/\s*\([^)]*\)\s*$/, ''); }
function iguais(a, b) { function z(s) { s = String(s || '').toLowerCase(); return (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).replace(/[^a-z0-9]/g, ''); } return z(a) === z(b); }
function emPortugues(ms) {
  ms.forEach(function (m) { if (/^tt\d+$/.test(m.id) && nomes[m.id] === undefined && !pedirNomes.some(function (x) { return x.id === m.id; })) pedirNomes.push(m); });
  if (!pedirNomes.length) return Promise.resolve(); clearTimeout(tNomes);
  return new Promise(function (ok) { tNomes = setTimeout(function () {
    var l = pedirNomes.splice(0, 90), q = 'SELECT ?i ?br ?pt ?w ?rt ?rid ?dt WHERE { VALUES ?i { ' + l.map(function (m) { return '"' + m.id + '"'; }).join(' ') + ' } ?f wdt:P345 ?i . OPTIONAL { ?f rdfs:label ?br FILTER(LANG(?br)="pt-br") } OPTIONAL { ?f rdfs:label ?pt FILTER(LANG(?pt)="pt") } OPTIONAL { ?w schema:about ?f ; schema:isPartOf <https://pt.wikipedia.org/> } OPTIONAL { ?f wdt:P1258 ?rid } OPTIONAL { ?f p:P444 ?st . ?st ps:P444 ?rt ; pq:P447 wd:Q105584 . FILTER(CONTAINS(?rt, "%")) OPTIONAL { ?st pq:P585 ?dt } } }';
    P.pegar('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q), 12000).then(function (d) {
      var por = {}; l.forEach(function (m) { por[m.id] = m; nomes[m.id] = 0; });
      d.results.bindings.forEach(function (b) {
        var m = por[b.i.value], rt = b.rt && parseInt(b.rt.value, 10), quando = b.dt ? b.dt.value : ''; if (!m) return; if (nomes[m.id]) { if (rt >= 0 && quando > (nomes[m.id][4] || '')) { nomes[m.id][2] = rt; nomes[m.id][4] = quando; } return; } var br = b.br && b.br.value, p = b.pt && b.pt.value, w = b.w ? decodeURIComponent(b.w.value.split('/wiki/')[1] || '') : '', wt = semParenteses(w.replace(/_/g, ' '));
        /* quando o título brasileiro e o de Portugal divergem, a Wikipédia usa o original: aí só vale um nome marcado como brasileiro */
        var n = br && p && br !== p ? br : wt && iguais(wt, m.n) ? '' : br || p || wt; nomes[m.id] = [n && !iguais(n, m.n) ? n : '', w, rt >= 0 ? rt : '', b.rid ? b.rid.value : '', quando];
      });
      var ks = Object.keys(nomes); if (ks.length > 4000) ks.slice(0, 1500).forEach(function (k) { delete nomes[k]; }); try { localStorage.setItem('zapeia-titulos2', JSON.stringify(nomes)); } catch (e) {}
      l.forEach(function (m) { var n = nomeBR(m); if (n !== m.n) capas('[data-id="' + m.id + '"] .nome').forEach(function (x) { x.textContent = n; }); pintarNotas(m.id); });
      if (pedirNomes.length) emPortugues([]); ok();
    }).catch(function () { ok(); });
  }, 250); });
}
var nomeTm = {};   /* título brasileiro vindo do TMDB: vale mais que o da Wikipédia */
function nomeBR(m) { var x = nomes[m.id]; return nomeTm[m.id] || x && x[0] || m.n || m.name; }
function resumoBR(id) { var x = nomes[id]; if (!x || !x[1]) return Promise.resolve(null); return pegar('https://pt.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(x[1]), 8000).then(function (d) { return d && d.extract && d.type !== 'disambiguation' ? { t: d.extract, u: 'https://pt.wikipedia.org/wiki/' + encodeURIComponent(x[1]) } : null; }, function () { return null; }); }

/* ---------- notas: IMDb vem no catálogo, críticos do Rotten Tomatoes na Wikidata; Letterboxd (e o que faltar) só no MDBList, com uma chave grátis da pessoa ---------- */
var notas = {}, filaNotas = [], notasIndo = 0, imdb = {}, tNotas; try { notas = JSON.parse(localStorage.getItem('zapeia-notas') || '{}'); } catch (e) {}
function notasDe(id, r) { var x = notas[id] || {}, w = nomes[id] || []; if (r) imdb[id] = r; return { i: x.i || imdb[id] || '', c: x.c !== undefined ? x.c : w[2] === undefined ? '' : w[2], l: x.l || '', rid: w[3] || '' }; }
function virgula(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
/* logos de cada fonte, recortados dos arquivos que o dono do site enviou; o do Rotten Tomatoes muda com a nota dos críticos */
var DESENHO = { im: 'imdb.webp', lb: 'letterboxd.svg', bom: 'tomate-selo.webp', medio: 'tomate.webp', ruim: 'tomate-podre.webp' };
function desenho(n) { return '<img class="des d-' + n + '" src="marcas/' + DESENHO[n] + '" alt="" decoding="async">'; }
function tomate(c) { return c >= 75 ? 'bom' : c >= 60 ? 'medio' : 'ruim'; }
function htmlNotas(id, r) {
  var n = notasDe(id, r); return [n.i && ['im', 'IMDb', virgula(n.i)], n.c !== '' && [tomate(n.c), 'Rotten Tomatoes', n.c + '%'], n.l && ['lb', 'Letterboxd', virgula(n.l)]].filter(Boolean).map(function (x) { return '<i title="' + x[1] + '">' + desenho(x[0]) + '<span class="escondido">' + x[1] + ' </span>' + x[2] + '</i>'; }).join('');
}
/* homenagem à Fê: o que ela achou de cada filme. A lista guarda só o número do filme no IMDb e a nota dela, de 1 a 10; zero é filme que ela viu e não avaliou, e q é a lista do que ela queria ver */
var FE = [['viu', 'Fê não opinou', 'Fê viu, mas não foi capaz de opinar'], ['aprova', 'Fê aprova'], ['bom', 'Fê achou bom'], ['ok', 'Fê acha ok'], ['nao', 'Fê não gosta'], ['odeia', 'Fê odeia'], ['quer', 'Fê queria ver']], notaFe = {};
function feDe(id) { var v = notaFe[id]; return v === undefined ? null : FE[v < 0 ? 6 : !v ? 0 : v > 8 ? 1 : v > 6 ? 2 : v > 4 ? 3 : v > 2 ? 4 : 5]; }
function htmlFe(id) { var x = feDe(id); return x ? '<img src="icones/fe/' + x[0] + '.svg" alt="" decoding="async"><b>' + x[1] + '</b>' : ''; }
function htmlFeGrande(id) {
  var x = feDe(id), v = notaFe[id], e = ''; if (!x) return ''; for (var i = 0; i < 5; i++) e += '<i style="--q:' + Math.max(0, Math.min(2, v - i * 2)) * 50 + '%"></i>';
  return '<img src="icones/fe/' + x[0] + '.svg" alt="" decoding="async"><span><b>' + (x[2] || x[1]) + '</b>' + (v > 0 ? '<span class="estr" role="img" aria-label="Nota da Fê: ' + String(v / 2).replace('.', ',') + ' de 5 estrelas">' + e + '</span>' : '') + '</span>';
}
function pintarFe() { capas('.fe[data-fe]').forEach(function (x) { if (!x.firstChild) x.innerHTML = htmlFe(x.dataset.fe); }); $$('.fezona[data-fe]', vista).forEach(function (x) { if (!x.firstChild) x.innerHTML = htmlFeGrande(x.dataset.fe); }); }
fetch('acervo/fe.json').then(function (r) { return r.json(); }).then(function (d) { Object.keys(d).forEach(function (v) { d[v].split(' ').forEach(function (i) { notaFe['tt' + i] = v === 'q' ? -1 : +v; }); }); pintarFe(); }).catch(function () {});
/* Fê recomenda: os filmes que ela avaliou com 3,5 estrelas ou mais, dos favoritos para baixo */
var esperaFe;
function recomendaFe() {
  if (!esperaFe) esperaFe = fetch('acervo/fe-recomenda.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (l) { return l.map(function (x) { return { id: 'tt' + x[0], t: 'movie', n: x[1], a: x[2], g: x[3] ? x[3].split(',') : [], r: x[4], p: 'https://images.metahub.space/poster/small/tt' + x[0] + '/img', f: '', l: '', d: '' }; }); }).catch(function () { esperaFe = null; return []; });
  return esperaFe;
}
function daFe(l, g) { return !g ? l : /^\d{4}$/.test(g) ? l.filter(function (m) { return m.a === g; }) : l.filter(function (m) { return m.g.some(function (x) { return pt(x) === pt(g); }); }); }
/* na fileira, a ordem muda a cada dia entre os filmes de mesma nota, para não mostrar sempre os mesmos */
function ordemDoDia(l) { var d = Math.floor(Date.now() / 864e5); function s(m) { var h = d, i; for (i = 2; i < m.id.length; i++) h = (h * 31 + m.id.charCodeAt(i)) % 100003; return h; } return l.map(function (m) { return [-(notaFe[m.id] || 7), s(m), m]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
function rostoFe() { return '<img class="rostofe" src="icones/fe/aprova.svg" alt="" decoding="async">'; }
function linhaFe(lugar, g) {
  var s = estante(lugar, 'Fê recomenda', '', 'fe' + (g ? '/' + g : '')), b = $('h2 button', s); s.classList.add('defe'); b.insertAdjacentHTML('afterbegin', rostoFe());
  recomendaFe().then(function (l) {
    var f = $('.fileira', s), ms; if (!s.parentNode) return; l = daFe(l, g); if (!l.length) { s.parentNode.removeChild(s); return; } ms = ordemDoDia(l).slice(0, 30); f.removeAttribute('aria-busy');
    Z.aosPoucos(f, ms, function (m) { return htmlPoster(m); }, l.length > 30 ? '<button class="poster todos" data-cine="ir" data-k="fe' + (g ? '/' + esc(g) : '') + '"><span class="foto"><b>Ver tudo</b></span><span class="nome">&nbsp;</span></button>' : '', function () { olharNotas(f); }); emPortugues(ms); olharNotas(f);
  }); return s;
}
function telaFe(pg, g) {
  pg.innerHTML = topo('Fê recomenda', true) + '<div class="filtros soltos"></div><div class="gradec"></div>'; $('.alto h1', pg).insertAdjacentHTML('beforebegin', rostoFe());
  recomendaFe().then(function (l) {
    var ops = Object.keys(GENEROS).filter(function (x, i, o) { return o.map(pt).indexOf(pt(x)) === i && daFe(l, x).length; }), ver = daFe(l, g), gr = $('.gradec', pg), n = 0; if (g && ops.map(pt).indexOf(pt(g)) < 0) ops.unshift(g);
    $('.filtros', pg).innerHTML = [''].concat(ops).map(function (x) { return '<button class="ficha' + (pt(x) === pt(g) ? ' sim' : '') + '" data-cine="trocar" data-k="fe' + (x ? '/' + esc(x) : '') + '">' + esc(x ? pt(x) : 'Todos') + '</button>'; }).join(''); var f = $('.filtros .sim', pg); if (f) f.parentNode.scrollLeft += f.getBoundingClientRect().left - f.parentNode.getBoundingClientRect().left - 60;
    if (!ver.length) { gr.insertAdjacentHTML('afterend', '<div class="vazio"><strong>' + (l.length ? 'Nada da Fê aqui.' : 'Não carregou.') + '</strong>' + (l.length ? '' : 'Confira a internet e tente de novo.') + '</div>'); return; }
    (function mais() { var p = ver.slice(n, n += Z.naTV ? 32 : 60); gr.insertAdjacentHTML('beforeend', p.map(htmlPoster).join('')); emPortugues(p); olharNotas(gr); if (n < ver.length) { var z = document.createElement('i'); z.className = 'fim'; gr.appendChild(z); Z.aparecer(z, vista, function () { if (z.parentNode) gr.removeChild(z); mais(); }); } })();
  });
}
function htmlPlacar(id, r, t) {
  var n = notasDe(id, r), tt = /^tt\d+$/.test(id); if (!tt && !n.i) return '';
  function cela(u, d, v, nome) { var vazio = v === '' || v === undefined; if (vazio && d === 'lb') return celaLetterboxd(id, u); return '<a href="' + u + '" target="_blank" rel="noopener"' + (vazio ? ' class="nada"' : '') + '><span>' + desenho(d) + '<b>' + (vazio ? '–' : v) + '</b></span><small>' + nome + '</small></a>'; }
  return cela('https://www.imdb.com/title/' + esc(id) + '/', 'im', n.i && virgula(n.i), 'IMDb') + cela('https://www.rottentomatoes.com/' + (n.rid ? esc(n.rid) : 'search?search=' + encodeURIComponent((vistosMeta[t + '|' + id] || {}).n || '')), n.c === '' ? 'medio' : tomate(n.c), n.c === '' ? '' : n.c + '%', 'Rotten Tomatoes') + (t === 'movie' ? cela('https://letterboxd.com/imdb/' + esc(id) + '/', 'lb', n.l && virgula(n.l), 'Letterboxd') : '');
}
/* sem nota do Letterboxd: falta a chave, está vindo, o limite do dia acabou ou o filme não tem nota lá */
function celaLetterboxd(id, u) {
  var k = Z.guardado.mdb, x = notas[id], ruim = k && S.mdbRuim === k, cheio = S.mdbDia && S.mdbDia[0] === hoje() && S.mdbDia[1] >= 980, diz = !k ? 'Ligar' : ruim ? 'Trocar chave' : pedindo[id] ? '' : x ? 'Sem nota' : cheio ? 'Volta amanhã' : falhaNotas ? 'Tentar' : '';
  if (!k || ruim) return '<button class="ligar" data-cine="chave" aria-label="Ligar a nota do Letterboxd"><span>' + desenho('lb') + '<b class="dizer2">' + diz + '</b></span><small>Letterboxd</small></button>';
  if (diz === 'Tentar') return '<button class="ligar" data-cine="denovonota" data-v="' + esc(id) + '"><span>' + desenho('lb') + '<b class="dizer2">' + diz + '</b></span><small>Letterboxd</small></button>';
  return '<a href="' + u + '" target="_blank" rel="noopener" class="nada"><span>' + desenho('lb') + (diz ? '<b class="dizer2">' + diz + '</b>' : '<i class="roda"></i>') + '</span><small>Letterboxd</small></a>';
}
var pedindo = {}, falhaNotas = '';
function pintarNotas(id) { capas('[data-id="' + id + '"] .notas').forEach(function (x) { var h = htmlNotas(id); if (x._h !== h) { x._h = h; x.innerHTML = h; } }); $$('.placar[data-id="' + id + '"]', vista).forEach(function (x) { if (x.contains(document.activeElement)) return; x.innerHTML = htmlPlacar(id, '', x.dataset.t); }); }
function hoje() { var d = new Date(); return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(); }
/* o plano grátis tem um limite por dia: as capas param antes, e sobra para as fichas que a pessoa abrir */
function pedirNotas(id, t, ja) {
  if (!/^tt\d+$/.test(id) || (t !== 'movie' && t !== 'series')) return; if (!Z.guardado.mdb || S.mdbRuim === Z.guardado.mdb || (S.mdbDia && S.mdbDia[0] === hoje() && S.mdbDia[1] >= (ja ? 980 : 750))) return pedirOmdb(id, ja); var x = notas[id]; if (x && Date.now() - x.q < (x.l || x.c !== undefined ? 7 : 1) * 864e5) return;
  if (!S.mdbDia || S.mdbDia[0] !== hoje()) S.mdbDia = [hoje(), 0]; if (S.mdbDia[1] >= (ja ? 980 : 750) || filaNotas.some(function (y) { return y[0] === id; })) return; pedindo[id] = 1; filaNotas[ja ? 'unshift' : 'push']([id, t]); andarNotas();
}
function lerNotas(d) { var r = { q: Date.now() }; (d && d.ratings || []).forEach(function (x) { if (!x || x.value === null || x.value === undefined || !(+x.value > 0)) return; var s = String(x.source || '').toLowerCase(), v = +x.value; if (s === 'imdb') r.i = v; else if (s === 'letterboxd') r.l = v > 10 ? v / 20 : v > 5 ? v / 2 : v; else if (s === 'tomatoes') r.c = Math.round(v); }); return r; }
function andarNotas() {
  while (notasIndo < 3 && filaNotas.length) (function (x) {
    notasIndo++; S.mdbDia[1]++; salvar();
    Z.noMaximo(fetch('https://api.mdblist.com/imdb/' + (x[1] === 'movie' ? 'movie' : 'show') + '/' + x[0] + '?apikey=' + encodeURIComponent(Z.guardado.mdb), { credentials: 'omit' }), 12000).then(function (r) {
      if (!r) throw new Error('demora'); if (r.status === 401 || r.status === 403) { S.mdbRuim = Z.guardado.mdb; filaNotas = []; pintarChave(); return; } if (r.status === 429) { S.mdbDia[1] = 1e4; filaNotas = []; return; } if (r.status === 404) return {}; if (!r.ok) throw new Error(r.status); return r.json();
    }).then(function (d) { if (!d) return; notas[x[0]] = lerNotas(d); pintarNotas(x[0]); clearTimeout(tNotas); tNotas = setTimeout(function () { var ks = Object.keys(notas); if (ks.length > 3000) ks.sort(function (a, b) { return notas[a].q - notas[b].q; }).slice(0, 800).forEach(function (k) { delete notas[k]; }); try { localStorage.setItem('zapeia-notas', JSON.stringify(notas)); } catch (e) {} }, 1500); falhaNotas = ''; }).catch(function (e) { falhaNotas = String(e && e.message || 'rede'); }).then(function () { notasIndo--; delete pedindo[x[0]]; pintarNotas(x[0]); andarNotas(); });
  })(filaNotas.shift());
}
/* só pede a nota das capas que a pessoa chega a ver */
var olho = null, olhoB = null;
function olharNotas(raiz) {
  if (!(Z.guardado.mdb || chaveDe('omdb')) || !window.IntersectionObserver) return; var fora = !!naBusca && naBusca.contains(raiz), o = fora ? olhoB : olho;
  if (!o) { o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; o.unobserve(e.target); pedirNotas(e.target.dataset.id, e.target.dataset.t); }); }, { root: fora ? null : vista }); if (fora) olhoB = o; else olho = o; }
  $$('.poster[data-id]', raiz).forEach(function (p) { if (!p._olhada) { p._olhada = true; o.observe(p); } });
}
var voltarPara = '';
function testarChave(k) {
  k = (String(k || '').match(/[A-Za-z0-9_-]{16,80}/g) || []).filter(function (x) { return /\d/.test(x) && /[a-z]/i.test(x); })[0] || ''; if (!k) return Z.recado('Essa não parece a chave. Copie de novo em Preferences, API Access', 5000); Z.recado('Testando a chave');
  return Z.noMaximo(fetch('https://api.mdblist.com/imdb/movie/tt0111161?apikey=' + encodeURIComponent(k), { credentials: 'omit' }), 15000).then(function (r) { if (!r) throw new Error('rede'); if (r.status === 401 || r.status === 403) throw new Error('ruim'); if (!r.ok) throw new Error('rede'); return r.json(); }).then(function (d) { delete S.mdbRuim; S.mdbDia = [hoje(), 1]; salvar(); notas.tt0111161 = lerNotas(d); Z.guardarChave(k); falhaNotas = ''; velho = 'tudo'; pintarChave(); var lb = notas.tt0111161.l; Z.recado(lb ? 'Notas ligadas. Teste: Um Sonho de Liberdade tem ' + virgula(lb) + ' no Letterboxd' : 'Chave aceita, mas o MDBList não mandou a nota do Letterboxd no teste', 5000); if (voltarPara && lb) { voltarPara = ''; setTimeout(function () { if (aqui === 'servicos') history.back(); }, 1600); } }, function (e) { Z.recado(e.message === 'ruim' ? 'O MDBList não aceitou essa chave. Copie de novo' : 'O MDBList não respondeu. Tente daqui a pouco', 5000); });
}

/* ---------- conta do Stremio: a pessoa autoriza no site deles, com um código. A senha nunca passa por aqui ---------- */
var ligando = null;
function chamar(nome, corpo) { corpo.type = corpo.type || nome.charAt(0).toUpperCase() + nome.slice(1); return Z.noMaximo(fetch(API + nome, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }), 20000).then(function (r) { if (!r) throw new Error('demora'); return r.json(); }).then(function (d) { if (d.error) { var e = new Error(d.error.message || 'erro'); e.code = d.error.code; throw e; } return d.result; }); }
function conectar() {
  if (ligando) ligando.fim = true; var eu = ligando = { q: Date.now() }; pintarConta();
  P.pegar(LIGA + 'create?type=Create', 15000).then(function (d) {
    var r = d.result || d; if (!r.code) throw new Error('sem codigo'); if (eu.fim) return; eu.c = r.code; eu.l = r.link || 'https://link.stremio.com/' + r.code; eu.qr = limpaImg(r.qrcode); pintarConta(); setTimeout(espiar, 3000);
  }).catch(function () { if (ligando === eu) { ligando = null; pintarConta(); Z.recado('O Stremio não respondeu. Tente de novo', 4000); } });
  function espiar() {
    if (eu.fim || ligando !== eu) return; if (Date.now() - eu.q > 9e5) { ligando = null; pintarConta(); return Z.recado('O código venceu. Peça outro', 4000); }
    P.pegar(LIGA + 'read?type=Read&code=' + encodeURIComponent(eu.c), 10000).then(function (d) { var k = d && d.result && d.result.authKey; if (!k) return setTimeout(espiar, document.hidden ? 5000 : 2500); if (eu.fim) return; eu.fim = true; ligando = null; entrar(k); }, function () { setTimeout(espiar, 4000); });
  }
}
function entrar(k) {
  S.conta = { k: k, email: '' }; delete S.contaRuim; salvarJa(); pintarConta(); return puxarConta(true).then(function (n) { /* a conta diz quem é a pessoa: se ela já tem gatinho em outro aparelho, ele volta sozinho */
    return Z.conectou('stremio').then(function (achou) { if (achou) { aquiFim(); return; } if (aquiFim()) return Z.recado(n === null ? 'O Stremio não respondeu agora. Tente de novo' : 'Conta conectada. Ela ainda não tem perfil guardado, então crie o seu aqui', 7000); dizer(n); }); });
  function dizer(n) { Z.recado(n === null ? 'Conta conectada, mas o Stremio não entregou os addons agora' : 'Conta conectada. ' + Z.conta(n, 'addon veio', 'addons vieram') + ' dela', 5000); }
}
/* conexão pedida na tela de criar perfil: o código do Stremio aparece numa folha, sem sair dali */
var ligandoAqui = false;
function conectarAqui() { ligandoAqui = true; conectar(); }
function pintarAqui() {
  if (!ligandoAqui || Z.naTV) return; if (!ligando) { if (!S.conta) { ligandoAqui = false; Z.fecharEscolha(); } else Z.folhaTexto('Conectar o Stremio', '<p class="andac"><i class="roda"></i>Procurando o seu perfil</p>'); return; }
  if (ligando.c) Z.folhaTexto('Conectar o Stremio', '<div class="texto"><p class="codigo grandao">' + esc(ligando.c) + '</p><p>Abra o site do Stremio, entre na sua conta e confirme o código. Depois volte aqui: o seu gatinho aparece sozinho.</p></div><div class="botoes"><button class="botao forte" data-cine="abrirliga">Abrir o Stremio</button><button class="botao leve" data-cine="cancelar">Cancelar</button></div><p class="andac"><i class="roda"></i>Esperando você confirmar</p>');
}
function aquiFim() { if (!ligandoAqui) return false; ligandoAqui = false; if (!Z.naTV) Z.fecharEscolha(); return true; }
/* addon desligado em outro aparelho: se ainda não chegou aqui, espera por ele já desligado */
function desligarE() { if (!S.deslE) return; S.deslE = S.deslE.filter(function (u) { var a = S.addons.filter(function (x) { return x.u === u; })[0]; if (a) a.on = false; return !a; }); if (!S.deslE.length) delete S.deslE; }
var puxando = null;
function puxarConta(primeira) {
  if (!S.conta) return Promise.resolve(null); if (puxando) return puxando; var k = S.conta.k;
  puxando = Promise.all([
    chamar('getUser', { authKey: k }).then(function (u) { if (S.conta) { S.conta.email = String(u && u.email || ''); if (u && u._id) S.conta.u = u._id + '|' + (u.dateRegistered || ''); } }, function (e) { if (e.code === 1) throw e; }),
    chamar('addonCollectionGet', { type: 'AddonCollectionGet', authKey: k, update: true }).then(function (r) {
      var l = (r && r.addons || []).filter(function (a) { return a && a.transportUrl && a.manifest && a.manifest.id; }), era = {}, cf = configurados(); S.addons.forEach(function (a) { era[a.u] = a; });
      var novos = l.map(function (a) { var v = era[a.transportUrl] || {}, c = cf[a.transportUrl]; if (c) return era[c] && !era[c].conta ? era[c] : null; return { u: a.transportUrl, m: enxuto(a.manifest), q: Date.now(), on: v.on, cfg: v.cfg, conta: 1 }; }).filter(Boolean), tem = {}; novos.forEach(function (a) { if (a.conta) tem[a.m.id] = 1; tem[a.u] = 1; });
      S.addons = novos.concat(S.addons.filter(function (a) { return !a.conta && !tem[a.u] && (!(a.m && tem[a.m.id]) || substitui(a.u)); })); desligarE(); return l.length;
    }),
    chamar('datastoreGet', { type: 'DatastoreGet', authKey: k, collection: 'libraryItem', ids: [], all: true }).then(function (l) {
      if (!Array.isArray(l)) return; S.conta.lib = l.filter(function (x) { return x && x._id && x.name && (!x.removed || x.temp); }).sort(function (a, b) { return String(b._mtime).localeCompare(String(a._mtime)); }).slice(0, 600).map(function (x) {
        var s = x.state || {}; return { id: x._id, t: x.type, n: x.name, p: limpaImg(x.poster), q: Date.parse(s.lastWatched || x._mtime) || 0, lib: x.removed || x.temp ? 0 : 1, v: s.video_id || '', o: Math.round((s.timeOffset || 0) / 1000), d: Math.round((s.duration || 0) / 1000) };
      });
    }, function () {})
  ]).then(function (r) { pronto = Promise.resolve(); if (juntarProprios()) { pronto = null; preparar().then(mudou); } salvar(); mudou(); return r[1]; }, function (e) {
    if (e.code === 1 && S.conta) { S.contaRuim = S.conta.k; sair(true); Z.recado('O Stremio encerrou a sessão. Conecte de novo', 5000); } return null;
  }).then(function (n) { puxando = null; pintarConta(); return n; }); return puxando;
}
/* quem volta ao app recebe os addons que acrescentou no Stremio nesse meio-tempo */
var contaEm = Date.now(); document.addEventListener('visibilitychange', function () { if (document.hidden || !S.conta || F.aberto || Date.now() - contaEm < 6e5) return; contaEm = Date.now(); puxarConta(); });
function sair(semAviso) {
  var k = S.conta && S.conta.k; S.conta = null; S.addons = S.addons.filter(function (a) { return !a.conta; }); var tem = {}; S.addons.forEach(function (a) { tem[a.u] = 1; }); PADRAO.forEach(function (u) { if (!tem[u]) S.addons.push({ u: u, base: 1 }); });
  salvarJa(); pronto = null; preparar().then(mudou); pintarConta(); if (k && !semAviso) chamar('logout', { authKey: k }).catch(function () {});
}

/* ---------- biblioteca e ponto em que parou ---------- */
/* onde o título está guardado: aqui, na conta do Stremio, no Letterboxd ou no Filmow. Tudo isso junto é a Lista para ver */
function ondeEsta(id) { if (S.lib[id]) return 'aqui'; if ((S.conta && S.conta.lib || []).some(function (x) { return x.lib && x.id === id; })) return 'Stremio'; var g = S.lbx && QV[S.lbx]; if (g && g.l.some(function (x) { return x.id === id; })) return 'Letterboxd'; return listaFw().some(function (x) { return x.id === id; }) ? 'Filmow' : ''; }
/* o que a pessoa começou e não terminou. Tirar daqui esconde o ponto até ela ver de novo; episódio já terminado continua marcado */
function continuar() { return emCurso().slice(0, 24); }
function emCurso() {
  var por = {}; Object.keys(S.prog).forEach(function (v) { var x = S.prog[v]; if (!por[x.ti] || x.q > por[x.ti].q) { por[x.ti] = { id: x.ti, t: x.ty, n: x.n, p: x.p, f: x.f, v: v, o: x.o, d: x.d, q: x.q, ep: x.ep, ok: x.ok }; } });
  (S.conta && S.conta.lib || []).forEach(function (x) { if (!x.o && !(x.t === 'series' && x.v)) return; if (x.d && x.o / x.d > .94) return; if (!x.o) return; if (!por[x.id] || x.q > por[x.id].q) por[x.id] = { id: x.id, t: x.t, n: x.n, p: x.p, v: x.v || x.id, o: x.o, d: x.d, q: x.q, ep: epDoId(x.v) }; });
  return Object.keys(por).map(function (k) { return por[k]; }).filter(function (x) { return !x.ok && !(S.oculto[x.id] >= x.q); }).sort(function (a, b) { return b.q - a.q; });
}
function epDoId(v) { var m = String(v || '').match(/:(\d+):(\d+)$/); return m ? [+m[1], +m[2]] : null; }
function parou(v) { var x = S.prog[v]; if (x) return !x.ok && S.oculto[x.ti] >= x.q ? null : x; x = (S.conta && S.conta.lib || []).filter(function (y) { return y.v === v || (!y.v && y.id === v); })[0]; return x && x.o && !(S.oculto[x.id] >= x.q) ? { o: x.o, d: x.d, q: x.q, ok: x.d && x.o / x.d > .94 ? 1 : 0 } : null; }
function marcar(oque, o, d, ok) {
  var v = oque.v; S.prog[v] = { ti: oque.id, ty: oque.t, n: oque.n, p: oque.p, f: oque.f, ep: oque.ep || null, o: Math.round(o), d: Math.round(d), q: Date.now() }; if (ok) { S.prog[v].ok = 1; if (oque.prox && !(S.prog[oque.prox.v] && S.prog[oque.prox.v].ok)) S.prog[oque.prox.v] = { ti: oque.id, ty: oque.t, n: oque.n, p: oque.p, f: oque.f, ep: oque.prox.ep, o: 0, d: 0, q: Date.now() + 1 }; }
  delete S.oculto[oque.id]; var ks = Object.keys(S.prog); if (ks.length > 900) ks.sort(function (a, b) { return S.prog[a].q - S.prog[b].q; }).slice(0, 200).forEach(function (k) { delete S.prog[k]; }); salvar(); velho = velho || 'linhas';
}

/* ---------- telas ---------- */
var vista = null, paginas = {}, aqui = '', velho = '',   /* o que refazer na volta ao início: 'linhas' (continuar e biblioteca) ou 'tudo' (mudaram os addons) */
  filtro = '', destaqueGuardado = null;
function pagina(nome, fazer) {
  var p = paginas[nome]; if (!p) { p = paginas[nome] = document.createElement('div'); p.className = 'pg pg-' + nome.split('/')[0]; vista.appendChild(p); } if (fazer) fazer(p); return p;
}
function abrir(caminho) {
  if (!vista) { vista = Z.criarVista('cinema'); vista.classList.add('cine'); vista.addEventListener('error', capaQuebrada, true); }
  var p = String(caminho || '').split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }), nome = p[0] || 'inicio', chave = ['inicio', 'buscar', 'addons', 'letterboxd', 'filmow'].indexOf(nome) >= 0 ? nome : nome === 'streaming' ? 'streaming/' + p[1] : p.join('/');
  /* com a Fê desligada em Configurações, um link antigo para o Fê recomenda cai no início do On demand */
  if (nome === 'fe' && document.documentElement.classList.contains('semfe')) { Z.enderecar('#cinema'); nome = chave = 'inicio'; }
  /* #cinema/quero abre o início já na aba; #cinema/filmow/fw1... é a lista que o botão dos favoritos mandou */
  if (nome === 'quero' || nome === 'biblioteca') { Z.enderecar('#cinema'); if (filtro !== 'quero' || !paginas.inicio) velho = 'tudo'; filtro = 'quero'; nome = chave = 'inicio'; if (paginas.inicio) paginas.inicio._topo = 0; }
  if (nome === 'filmow' && /^fw1\./.test(p[1] || '')) { Z.enderecar('#cinema/filmow'); receberFw(p[1]); }
  if (nome === 'configurar' && !cfgAlvo) { Z.enderecar('#cinema/addons'); nome = chave = 'addons'; } if (chave !== 'configurar' && paginas.configurar) { vista.removeChild(paginas.configurar); delete paginas.configurar; if (aqui === 'configurar') aqui = ''; }
  if (nome !== 'tocar' && F.aberto) fecharFilme(); if (nome === 'tocar') { if (!F.aberto) Z.enderecar('#cinema'); else return; nome = chave = 'inicio'; }
  if (aqui && paginas[aqui]) { paginas[aqui]._topo = vista.scrollTop; paginas[aqui]._foco = vista.contains(document.activeElement) ? document.activeElement : paginas[aqui]._foco; }
  var volta = paginas[chave] && paginas[chave]._cheia;
  /* só guarda as telas de passagem mais recentes */
  Object.keys(paginas).forEach(function (k) { if (['inicio', 'buscar', 'addons', 'servicos', 'letterboxd', 'filmow'].indexOf(k) < 0 && k !== chave && Date.now() - (paginas[k]._quando || 0) > 6e5) { vista.removeChild(paginas[k]); delete paginas[k]; } });
  var pg = pagina(chave); pg._quando = Date.now(); aqui = chave; Object.keys(paginas).forEach(function (k) { paginas[k].classList.toggle('ativa', k === chave); });
  vista.dataset.tela = nome;
  if (nome === 'inicio') { if (!volta || velho === 'tudo') telaInicio(pg); else if (velho === 'livres') { if ($('.delivres', pg)) encherL($('.delivres', pg)); } else if (velho) { linhasDaPessoa(pg); var sg = $('.desug', pg); if (sg && !$('.fileira[aria-busy]', sg)) encherLinha(sg, nossa('sug', filtro || 'movie'), 'lista/' + nossa('sug', filtro || 'movie').k); } velho = ''; }
  else if (nome === 'buscar') { if (!volta) telaBuscar(pg); else if (!Z.naTV && !('ontouchstart' in window)) $('input', pg).focus(); }
  else if (nome === 'addons') telaAddons(pg);
  else if (nome === 'configurar') telaConfigurar(pg);
  else if (nome === 'servicos') telaServicos(pg);
  else if (nome === 'letterboxd') telaLb(pg);
  else if (nome === 'filmow') telaFw(pg);
  else if (nome === 'streaming') { if (!volta || p[2]) telaStreaming(pg, p[1], p[2]); }
  else if (nome === 'lista') { if (!volta) telaLista(pg, p[1], p[2] || ''); }
  else if (nome === 'fe') { if (!volta) telaFe(pg, p[1] || ''); }
  else if (nome === 'livres') { if (!volta) telaLivres(pg, p[1] || '', p[2] || ''); }
  else if (nome === 'livre') { if (!volta) telaLivre(pg, p[1]); }
  else if (nome === 'titulo') telaTitulo(pg, p[1], p[2]);
  else if (nome === 'fontes') telaFontes(pg, p[1], p[2], p[3] || p[2]);
  else { Z.enderecar('#cinema'); return abrir(''); }
  if (temLista()) { lerQuero(); andarQuero(); }
  pg._cheia = true; vista.scrollTop = volta && nome !== 'fontes' ? pg._topo || 0 : 0;
  if (Z.corpo.classList.contains('teclado') && !(volta && pg._foco && pg.contains(pg._foco))) setTimeout(function () { if (aqui === chave && !pg.contains(document.activeElement)) Z.focar($('.destaque .botao,.botao,.poster,.fonte,button', pg), true); }, 60); else if (volta && pg._foco && pg.contains(pg._foco) && Z.corpo.classList.contains('teclado')) Z.focar(pg._foco, true);
}
function ir() { Z.ir('cinema/' + Array.prototype.map.call(arguments, function (x) { return encodeURIComponent(encodeURIComponent(x)); }).join('/')); }
/* mudou o que está guardado: as telas prontas são refeitas quando a pessoa voltar a elas */
function mudou() { velho = 'tudo'; Object.keys(paginas).forEach(function (k) { if (/^(lista|streaming)\//.test(k) && k !== aqui) { vista.removeChild(paginas[k]); delete paginas[k]; } }); if (vista && aqui === 'inicio' && vista.classList.contains('viva') && vista.scrollTop < 40) { velho = ''; telaInicio(paginas.inicio); } if (vista && aqui === 'addons') telaAddons(paginas.addons); }
function capaQuebrada(e) { var i = e.target; if (!i || i.tagName !== 'IMG') return; var c = i.closest('.poster .foto,.cont .foto'); if (c) { c.classList.add('sem'); i.parentNode.removeChild(i); } else if (i.classList.contains('logotipo')) { var h = i.parentNode.querySelector('h1,h2'); if (h) h.classList.remove('escondido'); i.parentNode.removeChild(i); } else if (i.parentNode) i.parentNode.classList.add('sem'), i.parentNode.removeChild(i); }
function topo(t, volta, botoes) { return '<header class="alto">' + (volta ? '<button class="redondo" data-cine="volta" aria-label="Voltar">' + ico('volta') + '</button>' : '') + '<h1>' + esc(t) + '</h1>' + (botoes || '') + '</header>'; }
function botaoR(faz, icone, nome) { return '<button class="redondo" data-cine="' + faz + '" aria-label="' + nome + '">' + ico(icone) + '</button>'; }
function htmlPoster(m) { var n = nomeBR(m), s = S.prog[m.id]; return '<button class="poster' + (m.s === 'landscape' ? ' largo' : m.s === 'square' ? ' quadrado' : '') + '" data-cine="titulo" data-t="' + esc(m.t) + '" data-id="' + esc(m.id) + '" aria-label="' + esc(n) + (m.sv ? ', em ' + esc(listar(m.sv)) : '') + '"><span class="foto"><b>' + esc(m.n) + '</b>' + (m.p ? '<img src="' + esc(m.p) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + (s && s.ok ? '<i class="visto">' + ico('feito') + '</i>' : '') + (m.sv ? '<span class="selos">' + m.sv.slice(0, 3).map(function (x) { return '<i' + coresS(x) + '>' + logoS(x) + '</i>'; }).join('') + '</span>' : '') + '</span><span class="nome">' + esc(n) + '</span><span class="notas">' + htmlNotas(m.id, m.r) + '</span><span class="fe" data-fe="' + esc(m.id) + '">' + htmlFe(m.id) + '</span></button>'; }
function htmlCont(x) {
  var fundo = x.f || (/^tt\d+$/.test(x.id) ? 'https://images.metahub.space/background/medium/' + x.id + '/img' : x.p), falta = x.d ? Math.max(1, Math.round((x.d - x.o) / 60)) : 0;
  return '<button class="cont" data-cine="continuar" data-t="' + esc(x.t) + '" data-id="' + esc(x.id) + '" data-v="' + esc(x.v) + '" aria-label="Continuar ' + esc(x.n) + '"><span class="foto"><b>' + esc(x.n) + '</b>' + (fundo ? '<img src="' + esc(fundo) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + '<i class="play">' + ico('toca') + '</i>' + (x.d ? '<i class="barra"><i style="width:' + Math.min(100, x.o / x.d * 100).toFixed(1) + '%"></i></i>' : '') + (Z.naTV ? '' : '<i class="tirax" title="Tirar de Continuar assistindo">' + ico('xis') + '</i>') + '</span><span class="nome">' + esc(x.n) + '</span><span class="nota">' + (x.ep ? 'T' + x.ep[0] + ' E' + x.ep[1] + (falta ? ', ' : '') : '') + (falta ? 'faltam ' + falta + ' min' : x.ep && !x.o ? ', próximo' : '') + '</span></button>';
}
function estante(pg, titulo, html, alvo) {
  var s = document.createElement('section'); s.className = 'estante'; s.innerHTML = '<h2>' + (alvo ? '<button data-cine="ir" data-k="' + esc(alvo) + '">' + esc(titulo) + ico('vai') + '</button>' : esc(titulo)) + '</h2><div class="fileira"' + (html ? '' : ' aria-busy="true"') + '>' + (html || '<i class="vaga"></i><i class="vaga"></i><i class="vaga"></i><i class="vaga"></i><i class="vaga"></i><i class="vaga"></i><i class="vaga"></i><i class="vaga"></i>') + '</div>'; pg.appendChild(s); return s;
}
/* ---------- grátis e legais. Europa Filmes, NetMovies e Canal Eba! publicam filmes inteiros nos canais oficiais do YouTube e deixam incorporar: tocam aqui dentro, sem login.
   Sesc, Itaú, Mercado Play e Tela Brasil só liberam o filme depois do login no site deles, e esse login não funciona dentro de outra página: esses abrem lá ---------- */
var GRATIS = {
  eu: ['Europa Filmes', '#d3222e', '#5a0710', '', '', 'na Europa Filmes', 'pela Europa Filmes'], nm: ['NetMovies', '#f0762b', '#7a2507', '', '', 'na NetMovies', 'pela NetMovies'], eb: ['Canal Eba!', '#1b9aa8', '#07414f', '', '', 'no Canal Eba!', 'pelo Canal Eba!'],
  se: ['Sesc Digital', '#2f6fe0', '#0b2a6b', 'marcas/s/sesc.svg', 'https://sesc.digital/categorias/filmes-e-series', 'no Sesc Digital'], ic: ['Itaú Cultural Play', '#f57821', '#7a2b06', 'marcas/s/icp.svg', 'https://www.itauculturalplay.com.br/browser', 'no Itaú Cultural Play'],
  mp: ['Mercado Play', '#2d3a8c', '#131a4a', '', 'https://play.mercadolivre.com.br/', 'no Mercado Play'], tb: ['Tela Brasil', '#0a8f4f', '#04331d', '', 'https://telabrasil.cultura.gov.br/', 'na Tela Brasil'] }, esperaL = null;
function livres() {
  if (!esperaL) esperaL = fetch('dados/livres.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return fetch('acervo/livres.json').then(function (r) { return r.json(); }); }).then(function (d) {
    var h = new Date().toISOString().slice(0, 10); return d.l.filter(function (x) { return (!x.f || x.f >= h) && !(x.y && S.semL && Date.now() - S.semL[x.y] < 6048e5); }).map(function (x) { x.ch = x.s + '-' + (x.y || x.u.replace(/\/$/, '').split('/').pop()); x.g = x.g || []; x.id = x.ch; return x; });
  }).then(comMeusCanais).catch(function () { esperaL = null; return []; }); return esperaL;
}
function capaL(u, w, h) { return u ? 'https://wsrv.nl/?url=' + encodeURIComponent(u.replace(/^https?:\/\//, '')) + '&w=' + w + (h ? '&h=' + h + '&fit=cover&a=attention' : '') + '&output=webp&q=78' : ''; }
function pontoL(ch) { var p = S.lv && S.lv[ch]; return p && p[0] > 30 && p[1] ? p : null; }
function htmlLivre(x) { var v = GRATIS[x.s], p = pontoL(x.ch); return '<button class="livre" data-cine="ir" data-k="livre/' + esc(x.ch) + '" aria-label="' + esc(x.n + (x.y ? ', grátis ' : ', abre ') + v[5]) + '"><span class="foto"><b>' + esc(x.n) + '</b>' + (x.i || x.c ? '<img src="' + esc(capaL(x.s === 'ic' ? x.c || x.i : x.i, 480, 270)) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + '<i class="selol selol-' + x.s + '">' + (v[3] ? '<img src="' + v[3] + '" alt="">' : v[0]) + (x.y ? '' : ico('fora')) + '</i>' + (p ? '<u style="width:' + Math.round(p[0] / p[1] * 100) + '%"></u>' : '') + '</span><span class="nome">' + esc(x.n) + '</span><small>' + esc([x.a, x.g[0], x.m ? duracaoL(x.m) : ''].filter(Boolean).join(', ')) + '</small></button>'; }
function duracaoL(m) { return m >= 60 ? Math.floor(m / 60) + 'h' + (m % 60 ? (m % 60 < 10 ? '0' : '') + m % 60 : '') : m + ' min'; }
function blocosL(ks, sim) { return '<div class="blocos gratisb q' + ks.length + '" role="group" aria-label="Serviços grátis">' + ks.map(function (k) { var v = GRATIS[k], lista = k !== 'mp' && k !== 'tb'; return '<button class="bloco bl-' + k + (sim === k ? ' sim' : '') + '" style="--m1:' + v[1] + ';--m2:' + v[2] + '" data-cine="' + (lista ? 'ir' : 'siteL') + '" data-k="' + (lista ? 'livres/' + (sim === k ? (v[4] ? 'fora' : '') : k) : k).replace(/\/$/, '') + '" aria-label="' + v[0] + (lista ? '' : ', abre o site') + '">' + (v[3] ? '<img src="' + v[3] + '" alt="">' : '<b>' + v[0] + '</b>') + (lista ? '' : ico('fora')) + '</button>'; }).join('') + '</div>'; }
/* fileira da página inicial: muda a cada dia */
function linhaLivres(lugar) {
  if (filtro === 'series') return; var s = estante(lugar, 'Grátis e legais', '', 'livres'); s.classList.add('delivres');
  encherL(s); return s;
}
function encherL(s) {
  livres().then(function (l) {
    var f = $('.fileira', s); if (!s.parentNode) return; l = l.filter(function (x) { return x.y; }); if (!l.length) { s.parentNode.removeChild(s); return; } f.removeAttribute('aria-busy'); var vi = l.filter(function (x) { return pontoL(x.ch); }).sort(function (a, b) { return S.lv[b.ch][2] - S.lv[a.ch][2]; }).slice(0, 6);
    Z.aosPoucos(f, vi.concat(ordemDoDia(l).filter(function (x) { return vi.indexOf(x) < 0 && !x.z; })).slice(0, 24), htmlLivre, '<button class="livre todos" data-cine="ir" data-k="livres"><span class="foto"><b>Ver tudo</b></span><span class="nome">' + Z.conta(l.length, 'filme', 'filmes') + '</span></button>');
  });
}
function telaLivres(pg, serv, g) {
  chavesYT(); var v = GRATIS[serv], fora = serv === 'fora' || !!(v && v[4]); if (!v && !fora) serv = '';
  pg.innerHTML = topo(fora ? 'Nos sites deles' : 'Grátis e legais', true) + (fora ? blocosL(['se', 'ic', 'mp', 'tb'], serv) + '<p class="dicac">Estes serviços também são grátis, mas pedem login, e o login só funciona no site de cada um. Por isso abrem lá.</p>' : blocosL(['eu', 'nm', 'eb'].concat(chavesYT()), serv) + '<p class="dicac">' + (v && !/^(eu|nm|eb)$/.test(serv) ? 'Vídeos de 40 minutos ou mais do canal ' + esc(v[0]) + ', que você adicionou.' : 'Filmes inteiros que tocam aqui mesmo, sem login, publicados nos canais oficiais dos donos.') + '</p>') + (fora || serv ? '' : '<button class="foral" data-cine="ir" data-k="livres/fora"><span><b>Sesc, Itaú, Mercado Play e Tela Brasil</b><small>Pedem login e abrem no site deles</small></span>' + ico('vai') + '</button>') + '<div class="filtros soltos"></div><div class="gradel"></div>';
  livres().then(function (l) {
    l = l.filter(function (x) { return v ? x.s === serv : fora ? !x.y : x.y; }); var por = {}, gr = $('.gradel', pg), n = 0, ver; l.forEach(function (x) { x.g.forEach(function (y) { if (y !== 'Filme') por[y] = (por[y] || 0) + 1; }); });
    var gs = Object.keys(por).filter(function (x) { return por[x] > 1 || x === g; }).sort(function (a, b) { return por[b] - por[a]; }); $('.filtros', pg).innerHTML = [''].concat(gs).map(function (x) { return '<button class="ficha' + (x === (g || '') ? ' sim' : '') + '" data-cine="trocar" data-k="livres/' + (serv || 'todos') + (x ? '/' + esc(x) : '') + '">' + esc(x || 'Todos') + '</button>'; }).join('');
    ver = l.filter(function (x) { return !g || x.g.indexOf(g) >= 0; }); ver = fora ? ver.sort(function (a, b) { return (b.m > 50) - (a.m > 50) || semAcento(a.n).localeCompare(semAcento(b.n)); }) : ordemDoDia(ver).sort(function (a, b) { return (a.z || 0) - (b.z || 0); }); if (!ver.length) { gr.insertAdjacentHTML('afterend', '<div class="vazio"><strong>' + (l.length ? 'Nada com esse filtro.' : 'Não carregou.') + '</strong>' + (l.length ? '' : 'Confira a internet e tente de novo.') + '</div>'); return; }
    (function mais() { gr.insertAdjacentHTML('beforeend', ver.slice(n, n += 40).map(htmlLivre).join('')); if (n < ver.length) { var z = document.createElement('i'); z.className = 'fim'; gr.appendChild(z); Z.aparecer(z, vista, function () { if (z.parentNode) gr.removeChild(z); mais(); }); } })();
  });
}
function telaLivre(pg, ch) {
  chavesYT(); pg.innerHTML = '<header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header><div class="vazio espera">Abrindo</div>';
  livres().then(function (l) {
    var x = l.filter(function (y) { return y.ch === ch; })[0]; if (!x) { pg.innerHTML = topo('', true) + '<div class="vazio"><strong>Este título saiu do catálogo.</strong>Os serviços trocam os filmes de tempos em tempos.<br><button class="botao leve" data-cine="ir" data-k="livres">Ver os outros</button></div>'; return; }
    var v = GRATIS[x.s], ate = x.f && x.f < new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10) ? new Date(x.f + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : '', fundo = capaL(x.c || x.i, 1280), pt0 = x.y && pontoL(x.ch), lingua = x.l ? 'Legendado' : (x.s === 'nm' || x.s === 'eb') ? 'Dublado' : ''; pg._u = x.u; pg._x = x; pg._ch = ch;
    pg.innerHTML = '<div class="fundot">' + (fundo ? '<img src="' + esc(fundo) + '" alt="" decoding="async" referrerpolicy="no-referrer">' : '') + '</div><header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header><div class="fichac"><h1>' + esc(x.n) + '</h1><p class="dados">' + esc([x.a, x.m ? duracaoL(x.m) : '', x.o, x.k ? (x.k === 'L' ? 'Livre' : x.k + ' anos') : '', lingua, x.x ? 'Com audiodescrição' : ''].filter(Boolean).join(', ')) + '</p><div class="botoes">' + (x.y ? '<button class="botao forte" data-cine="tocaL">' + ico('toca') + (pt0 ? 'Continuar de ' + tempo(pt0[0]) : 'Assistir grátis') + '</button>' + (pt0 ? '<button class="botao leve tirav" data-cine="tiralivre">' + ico('xis') + 'Tirar de onde parei</button>' : '') : '<button class="botao forte" data-cine="abrirL">' + ico('fora') + 'Abrir ' + v[5] + '</button>') + '</div><p class="obsl">' + (x.y ? 'Toca aqui mesmo, sem login. Publicado ' + v[6] + (x.meu ? ' no YouTube' : ' no canal oficial do YouTube') + ', com anúncios.' : 'Abre no site deles, que pede a conta grátis do serviço.') + (ate ? ' Disponível até ' + ate + '.' : '') + '</p></div><div class="sobre"><section class="sinopsec">' + (x.r ? '<h2>Sobre o filme</h2><p class="sinopse">' + esc(x.r) + '</p>' : '') + '</section><div class="fatos"><dl>' + [['Direção', x.d], ['Elenco', x.e], ['Gênero', x.g.join(', ')]].filter(function (y) { return y[1]; }).map(function (y) { return '<div><dt>' + y[0] + '</dt><dd>' + esc(y[1]) + '</dd></div>'; }).join('') + '</dl></div></div>';
    if (Z.corpo.classList.contains('teclado')) Z.focar($('.fichac .botao', pg), true);
  });
}
/* ---------- serviços oficiais: abrir direto onde o título está é o começo mais rápido que existe ---------- */
var BUSCAS = { nfx: 'https://www.netflix.com/search?q=', amp: 'https://www.primevideo.com/search/?phrase=', gop: 'https://globoplay.globo.com/busca/?q=', atp: 'https://tv.apple.com/br/search?term=', cru: 'https://www.crunchyroll.com/pt-br/search?q=' };
function pintarOficiais(pg, sv, m, l) {
  var c = $('.oficiais', pg); if (!c) return; var n = nomeBR(l), chaves = [semAcento(l.n), semAcento(n)], h = (sv || []).filter(function (x) { return BUSCAS[x]; }).slice(0, 3).map(function (x) { return '<button class="oficial" data-cine="abrirU" data-u="' + esc(BUSCAS[x] + encodeURIComponent(n)) + '">' + ico('fora') + 'Abrir ' + (/^(nfx)$/.test(x) ? 'na ' : 'no ') + esc(SERVICOS[x][0]) + '</button>'; }).join('');
  function pinta(g) { c.innerHTML = g + h; c.hidden = !(g + h); } pinta('');
  livres().then(function (lv) { var ano = +String(l.a).slice(0, 4), x = lv.filter(function (y) { return y.tt === l.id || (!y.tt && chaves.indexOf(semAcento(y.n)) >= 0 && y.a && Math.abs(y.a - ano) <= 1); }).sort(function (a, b) { return !a.y - !b.y; })[0]; if (x && c.parentNode) pinta('<button class="oficial gratis" data-cine="ir" data-k="livre/' + esc(x.ch) + '">' + ico(x.y ? 'toca' : 'fora') + (x.y ? 'Assistir grátis aqui' : 'Grátis ' + GRATIS[x.s][5]) + '</button>'); });
}
function semAcento(s) { s = String(s || '').toLowerCase(); return (s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s).replace(/[^a-z0-9]+/g, ''); }
function telaInicio(pg) {
  pg.innerHTML = topo('On demand', false, botaoR('buscar', 'lupa', 'Buscar filmes e séries') + (Z.cel() ? '<button class="redondo" data-vai="config" aria-label="Configurações">' + Z.risco('engrenagem') + '</button>' : botaoR('addons', 'pecas', 'Addons e conta do Stremio'))) + '<section class="destaque"><div class="palcos"></div></section><div class="filtros soltos">' + [['', 'Tudo'], ['movie', 'Filmes'], ['series', 'Séries'], ['quero', 'Lista para ver']].map(function (x) { return '<button class="ficha' + (filtro === x[0] ? ' sim' : '') + '" data-cine="filtro" data-k="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="corpo"><div class="vazio espera">Abrindo os catálogos</div></div>';
  var cx = $('.corpo', pg), eu = pg._vez = (pg._vez || 0) + 1, sel = $('.filtros .sim', pg); if (sel) sel.parentNode.scrollLeft = sel.offsetLeft + sel.offsetWidth + 20 - sel.parentNode.clientWidth;
  preparar().then(function () {
    if (eu !== pg._vez) return; cx.innerHTML = ''; if (filtro === 'quero') return abaQuero(pg, cx); var l = catalogos(filtro);
    if (!S.conta && !S.semConvite) cx.insertAdjacentHTML('beforeend', '<section class="convite"><div><h2>Tem conta no Stremio?</h2><p>Conecte para trazer os seus addons, a sua biblioteca e o que você estava assistindo.</p></div><button class="botao forte" data-cine="conectar">Conectar</button><button class="botao leve" data-cine="semconvite">Agora não</button></section>');
    linhasDaPessoa(pg);
    if (!ativos().length) linhaLivres(cx); if (!ativos().length) return cx.insertAdjacentHTML('beforeend', '<div class="vazio"><strong>Os addons não responderam.</strong>Confira a internet ou veja os addons.<br><button class="botao leve" data-cine="addons">Ver addons</button></div>');
    var gs = streamings(l), fs = fileiras(semServico(l)), ver = S.verCat || {}; pg.classList.toggle('comhub', gs.length > 0);
    if (gs.length) { var h = menuDeStreamings(gs); cx.insertBefore(h, cx.firstChild); } linhaLivres(cx);
    /* abre com populares, lançamentos, sugestões e brasileiros. Depois o resto de filmes, e na aba Tudo também o de séries. Categoria solta de addon só entra se a pessoa marcar */
    var um = filtro || 'movie', nossas = /^(movie|series)$/, tipos = filtro ? [um] : ['movie', 'series'];
    function fila(k) { var alvo = 'lista/' + k.k + (k.g ? '/' + k.g : ''), s = estante(cx, k.t, '', alvo); Z.aparecer(s, vista, function () { encherLinha(s, k, alvo); }); return s; }
    function populares(tp) { fila(fs.filter(function (k) { return k.ch === tp + '~populares'; })[0]); }
    populares(um); fila(nossa('novos', filtro)); var sg = fila(nossa('sug', um)); sg.classList.add('desug'); fila(nossa('bra', um));
    var itens = fs.filter(function (k) { return nossas.test(k.c.type) && /^(populares|lancamentos)$/.test(k.cat) ? false : principal(k) || ver[k.ch]; }); itens.forEach(function (k) { if (tipos.indexOf(k.c.type) < 0) tipos.push(k.c.type); });
    porTipo(tipos, function (x) { return x; }).forEach(function (tp) {
      if (tp !== um) { cx.insertAdjacentHTML('beforeend', '<h2 class="secao">' + esc(maiuscula(nomeTipo(tp, true))) + '</h2>'); if (nossas.test(tp)) populares(tp); } if (tp === 'movie') linhaFe(cx, ''); generos(cx, tp);
      itens.forEach(function (k) { if (k.c.type === tp) fila(k); });
    });
    if (fs.some(function (x) { return !principal(x); })) cx.insertAdjacentHTML('beforeend', '<section class="editcat">' + htmlEditarCat(fs, false) + '</section>'), $('.editcat', cx)._fs = fs;
    cx.insertAdjacentHTML('beforeend', '<p class="credito">Capas e fichas do Cinemeta, o catálogo oficial do Stremio, e dos seus addons. Nomes em português da Wikidata. Os logos são de cada serviço. O Top 10 da Netflix é o oficial dela no Brasil. O dos outros streamings, os lançamentos, os mais procurados e as sinopses são do JustWatch e do TMDB. Os brasileiros aclamados seguem a nota do IMDb. As sugestões são calculadas neste aparelho. O que falta em português é traduzido automaticamente.</p>');
    destaque($('.destaque', pg), l);
  });
}
function encherLinha(s, k, alvo) {
  var f = $('.fileira', s), vez = s._vez = (s._vez || 0) + 1, cx = s.parentNode, top = k.rk || ehTop10(k.c), fixa = s.classList.contains('linhat');
  return (k.rk ? pedirDez(k) : k.pede ? k.pede() : k.ks ? pedirJunto(k, {}) : pedirCatalogo(k, k.g)).then(function (ms) {
    if (vez !== s._vez) return; f.removeAttribute('aria-busy'); f.classList.toggle('ranking', top); f.scrollLeft = 0;
    /* as sugestões esperam a pessoa ver alguma coisa: até lá a fileira fica escondida */
    if (k.fica) { var pq = $('.porque', s); if (pq) s.removeChild(pq); s.hidden = !ms.length; if (!ms.length) return; if (ms.por) f.insertAdjacentHTML('beforebegin', '<p class="porque">' + esc(ms.por) + '</p>'); }
    if (!ms.length) { if (fixa) { if ($$('.linhat', cx).length > 1) cx.removeChild(s); else f.innerHTML = '<p class="dicac">Nada aqui agora.</p>'; } else if (cx) { cx.removeChild(s); semSecaoVazia(cx); } return; }
    Z.aosPoucos(f, ms.slice(0, top ? 10 : 30), top ? htmlRank : function (m) { return htmlPoster(m); }, !top && ms.length > 20 ? '<button class="poster todos" data-cine="ir" data-k="' + esc(alvo) + '"><span class="foto"><b>Ver tudo</b></span><span class="nome">&nbsp;</span></button>' : '', function () { olharNotas(f); }); emPortugues(ms.slice(0, 30)); olharNotas(f);
  }, function () { if (vez !== s._vez) return; if (fixa) f.innerHTML = '<p class="dicac">O addon não respondeu agora.</p>'; else if (cx && cx.contains(s)) { cx.removeChild(s); semSecaoVazia(cx); } });
}
/* ---------- as fileiras que abrem o On demand ----------
   scripts/destaques.py deixa prontos em dados/ os mais procurados, os lançamentos e os brasileiros aclamados. Cada lista vale por alguns dias, e a cópia de acervo/ entra se faltar */
var doRoboJa = {};
function doRobo(nome, dias, semCopia) {
  function ler(u) { return fetch(u + nome + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  var x = doRoboJa[nome]; if (x && x.h === hoje()) return x.p; x = doRoboJa[nome] = { h: hoje() };
  return x.p = ler('dados/').catch(function (e) { if (semCopia) throw e; return ler('acervo/'); }).then(function (d) { if (!(Date.now() - Date.parse(d.q) < dias * 864e5)) throw 0; return d; }).catch(function () { delete doRoboJa[nome]; return {}; });
}
function daLista(l, tp) { return (l || []).filter(function (y) { return y && /^tt\d+$/.test(y.id) && (!tp || y.type === tp); }).map(function (y) { var m = leve(y, y.type); if (y.o) m.o = String(y.o); if (y.sv) m.sv = y.sv.filter(function (k) { return SERVICOS[k]; }); if (!nomeTm[m.id]) nomeTm[m.id] = m.n; return m; }); }
/* tp vazio: filmes e séries juntos */
function nossa(q, tp) {
  var s = tp === 'series', um = s ? 'series' : 'movie', t = q === 'novos' ? 'Lançamentos recentes' : q === 'sug' ? 'Sugestões para você' : s ? 'Séries brasileiras aclamadas' : 'Filmes brasileiros aclamados';
  return { k: 'br~' + q + '~' + tp, t: t, c: { type: um, id: q, name: t }, g: '', fica: q === 'sug', pede: function () { return q === 'novos' ? novosBR(tp) : q === 'sug' ? sugestoes(um) : doRobo('fileiras', 40).then(function (d) { return daLista((d.brasileiros || {})[um], um); }); } };
}
/* lançados nos últimos meses que já estão em algum streaming daqui, do mais novo para o mais antigo. Sem a lista, valem os lançamentos dos addons */
function novosBR(tp) {
  return doRobo('fileiras', 20).then(function (d) {
    var fora = S.semServ || {}, l = daLista(d.lancamentos, tp), seus = l.filter(function (m) { return (m.sv || []).some(function (k) { return !fora[k]; }); }); if (seus.length >= 6) return seus; if (l.length >= 6) return l;
    var k = fileiras(semServico(catalogos(tp || 'movie'))).filter(function (x) { return x.cat === 'lancamentos'; })[0]; return !k ? [] : k.ks ? pedirJunto(k, {}) : pedirCatalogo(k, k.g);
  });
}
/* soma a posição de cada título em cada lista: o que aparece bem em várias vem primeiro, uma vez só. rs: a primeira leva de cada addon */
function maisProcurados(tp, rs) {
  return Promise.all([doRobo('fileiras', 20), doRobo('top10', 20)]).then(function (d) {
    var por = {}, l = [], fora = S.semServ || {}, tops = d[1].s || {};
    function acha(m, tt) { var r = null; marcasDe(m).some(function (x) { var y = por[x]; if (y && (x.slice(0, 2) !== 'n:' || !tt || !y.tt)) { r = y; return true; } return false; }); return r; }
    function soma(ms, peso) { ms.forEach(function (m, i) { var tt = /^tt\d/.test(m.im || m.id), y = acha(m, tt); if (!y) { if (!m.p) return; l.push(y = { m: m, n: 0, i: l.length, tt: tt }); } y.n += peso / (i + 12); marcasDe(m).forEach(function (x) { por[x] = por[x] || y; }); }); }
    soma(daLista((d[0].populares || {})[tp], tp), 1);
    Object.keys(tops).forEach(function (k) { if (SERVICOS[k] && !fora[k] && tops[k].p === 'BR') soma(daLista(tops[k][tp], tp), SERVICOS[k][4] === 'q' ? .1 : .4); });
    rs.forEach(function (ms) { soma(ms, Math.min(.8, 1.6 / rs.length)); });
    return l.sort(function (a, b) { return b.n - a.n || a.i - b.i; }).map(function (y) { return y.m; });
  });
}
/* ---------- sugestões: saem do que foi visto neste perfil, e a conta é feita aqui no aparelho ----------
   quanto pesa cada título: terminado vale mais que começado, recente vale mais que antigo, salvo na biblioteca conta um pouco */
function jaVistos() {
  var por = {}, agora = Date.now();
  function anota(id, t, n, peso, q, viu) { var x = por[id] || (por[id] = { id: String(id), t: t, n: n, p: 0, q: 0 }); x.p = Math.min(1.5, x.p + peso); x.q = Math.max(x.q, q || 0); if (viu) x.viu = true; }
  function quanto(x) { return x.ok ? 1 : !x.o || x.o < 120 ? 0 : x.d ? Math.min(1, x.o / x.d + .1) : .3; }
  Object.keys(S.prog).forEach(function (v) { var x = S.prog[v], n = quanto(x); if (x.ti) anota(x.ti, x.ty, x.n, n * (x.ep ? .4 : 1), x.q, n > .15); });
  (S.conta && S.conta.lib || []).forEach(function (x) { if (x.id && !S.prog[x.v || x.id]) anota(x.id, x.t, x.n, (x.lib ? .4 : 0) + (x.o ? quanto(x) * .7 : x.v ? .4 : 0), x.q, !!(x.o || x.v)); });
  Object.keys(S.lib).forEach(function (id) { var x = S.lib[id]; anota(id, x.t, x.n, .5, x.q); });
  return Object.keys(por).map(function (k) { var x = por[k]; x.p *= .35 + .65 * Math.exp(-Math.max(0, agora - (x.q || 0)) / (60 * 864e5)); return x; }).sort(function (a, b) { return b.p - a.p; });
}
/* linha do catálogo: [código, série ou não, título, ano, nota, gêneros, países, direção, elenco] */
function tracos(x) { return x[5].map(function (y) { return 'g' + y; }).concat((x[6] || []).slice(0, 1).filter(function (y) { return y !== 'US'; }).map(function (y) { return 'p' + y; }), (x[7] || []).map(function (y) { return 'd' + y; }), (x[8] || []).map(function (y) { return 'a' + y; })); }
function emLista(x) { return (Array.isArray(x) ? x : String(x || '').split(',')).map(function (y) { return String(y).trim(); }).filter(Boolean); }
function sugestoes(tp) {
  var vi = jaVistos(), base = vi.filter(function (x) { return x.p > .05 && /^(movie|series)$/.test(x.t); }).slice(0, 25); if (!base.length) return Promise.resolve([]);
  return doRobo('catalogo', 40, true).then(function (d) {
    var l = d.l || [], por = {}; if (!l.length) return []; d._tem = {}; l.forEach(function (x) { por[x[0]] = x; d._tem[x[0]] = x[2]; });
    /* o que não está no catálogo tem a ficha pedida aos addons */
    var faltam = base.filter(function (x) { return !por[x.id]; }).slice(0, 8);
    return Promise.all(faltam.map(function (x) { return pedirFicha(x.t, x.id).then(function (m) { por[x.id] = [x.id, +(x.t === 'series'), m.name, '', 0, emLista(m.genres || m.genre), [], emLista(m.director).slice(0, 2), emLista(m.cast).slice(0, 4)]; }, function () {}); })).then(function () {
      var raro = {}, gosto = {}, PESO = { g: 1, p: .6, d: .9, a: .5 }, fora = {}, nomesV = {}, n = l.length;
      l.forEach(function (x) { tracos(x).forEach(function (t) { raro[t] = (raro[t] || 0) + 1; }); }); function valor(t) { return PESO[t.charAt(0)] * Math.min(3, Math.log(n / (raro[t] || 1))); }
      vi.forEach(function (x) { fora[x.id] = 1; if (x.n) nomesV[semAcento(x.n)] = 1; }); Object.keys(S.oculto).forEach(function (id) { fora[id] = 1; });
      base.forEach(function (x) { var y = por[x.id], ts = y ? tracos(y) : []; ts.forEach(function (t) { gosto[t] = (gosto[t] || 0) + x.p * (x.t === tp ? 1 : .6) / Math.sqrt(ts.length); }); });
      var maior = 0, dia = Math.floor(Date.now() / 864e5), c = l.filter(function (x) { return !!x[1] === (tp === 'series') && !fora[x[0]] && !nomesV[semAcento(x[2])]; }).map(function (x) { var s = 0, ts = tracos(x); ts.forEach(function (t) { if (gosto[t]) s += gosto[t] * valor(t); }); s /= Math.sqrt(x[5].length + 1); maior = Math.max(maior, s); return { x: x, s: s }; }).filter(function (y) { return y.s > 0; });
      /* nota boa ajuda, e um pouco de sorteio por dia muda a ordem sem mudar o gosto */
      c.forEach(function (y) { y.s = y.s / maior + Math.min(.35, Math.max(0, (y.x[4] - 6.3) * .14)) + ((+y.x[0].slice(2) * 7 + dia * 131) % 97) / 97 * .08; }); c.sort(function (a, b) { return b.s - a.s; });
      var r = [], usado = {}; c = c.slice(0, 200); while (c.length && r.length < 60) { var m = 0, mv = -9; c.forEach(function (y, i) { var v = y.s; y.x[5].forEach(function (g) { v -= (usado[g] || 0) * .03 / y.x[5].length; }); if (v > mv) { mv = v; m = i; } }); var e = c.splice(m, 1)[0]; e.x[5].forEach(function (g) { usado[g] = (usado[g] || 0) + 1; }); r.push(e.x); }
      r = daLista(r.map(function (x) { return { id: x[0], type: tp, name: x[2], poster: 'https://images.metahub.space/poster/small/' + x[0] + '/img', releaseInfo: x[3], imdbRating: x[4], genres: x[5] }; }));
      var q = base.filter(function (x) { return x.viu && por[x.id]; }), sal = !q.length; q = (sal ? base.filter(function (x) { return por[x.id]; }) : q).slice(0, 3).map(function (x) { return { id: x.id, t: x.t, n: d._tem[x.id] || x.n || por[x.id][2], a: '' }; }); if (!q.length) return r;
      return Promise.race([emPortugues(q), new Promise(function (ok) { setTimeout(ok, 2500); })]).then(function () {
        q = q.map(nomeBR); r.por = (sal ? 'Porque você salvou ' : 'Porque você viu ') + (q.length > 1 ? q.slice(0, -1).join(', ') + ' e ' + q[q.length - 1] : q[0]); return r;
      });
    });
  });
}
/* ---------- streamings: filmes e séries de cada serviço ficam juntos, com o logo e as cores dele ----------
   código do addon Streaming Catalogs: [nome, logo, cor de cima, cor de baixo, pintura]. Pintura: b branco, i invertido, a logo mais alto, q ícone quadrado */
var SERVICOS = {
  nfx: ['Netflix', 'nfx.svg', '#3d070b', '#080203', ''], hbm: ['HBO Max', 'hbm.svg', '#45455a', '#0c0c12', 'ba'], dnp: ['Disney+', 'dnp.svg', '#12818c', '#07223b', 'ba'], amp: ['Prime Video', 'amp.svg', '#1f8bff', '#0a3c92', 'b'], atp: ['Apple TV+', 'atp.svg', '#3b3b44', '#060607', 'b'],
  pmp: ['Paramount+', 'pmp.svg', '#1f76ff', '#0a2ca0', 'ba'], gop: ['Globoplay', 'gop.svg', '#ff8126', '#ee0f3e', 'b'], cru: ['Crunchyroll', 'cru.svg', '#ff7d24', '#d24200', 'b'], hlu: ['Hulu', 'hlu.svg', '#0f5236', '#04170f', ''], pcp: ['Peacock', 'pcp.svg', '#33333d', '#050506', ''],
  mbi: ['Mubi', 'mbi.svg', '#1d33dd', '#000a58', 'b'], stz: ['Starz', 'stz.svg', '#0c626e', '#03181c', 'b'], sst: ['SkyShowtime', 'sst.svg', '#6b22b8', '#b81d62', 'i'], shd: ['Shudder', 'shd.svg', '#3a0507', '#070102', ''], dpe: ['Discovery+', 'dpe.webp', '#2a3a72', '#0a0e1f', ''],
  nfk: ['Netflix Kids', '#ffffff'], cts: ['Curiosity Stream', '#f9a509'], mgl: ['MagellanTV', '#081a26'], hay: ['Hayu', '#fd285b'], clv: ['Claro video', '#efedf0'], jhs: ['JioHotstar', '#7e33fa'], zee: ['Zee5', '#262635'], nlz: ['NLZIET', '#fe145a'], vil: ['Videoland', '#ff3947'], cpd: ['Canal+', '#000000'], vik: ['Rakuten Viki', '#0b9dff'],
  sgo: ['Sky Go', '#f8f8f8'], sonyliv: ['Sony Liv', '#020105'], mp9: ['Movistar Plus+', '#000000'], bbo: ['BritBox', '#ffffff'], act: ['Acorn TV', '#091a3e'], itv: ['ITVX', '#deec53'], bbc: ['BBC iPlayer', '#242223'], al4: ['Channel 4', '#1e1e1e'], crc: ['Criterion Channel', '#000000'], iqi: ['iQIYI', '#00c953'], sha: ['Shahid VIP', '#01cc9a']
}, PELO_NOME = { disneyplus: 'dnp', max: 'hbm', amazonprime: 'amp', amazonprimevideo: 'amp', amazonvideo: 'amp', appletv: 'atp', appletvplus: 'atp', paramountplus: 'pmp', discoveryplus: 'dpe', peacockpremium: 'pcp', canalplus: 'cpd', clarovideo: 'clv', viki: 'vik' };
Object.keys(SERVICOS).forEach(function (k) { var v = SERVICOS[k]; if (v.length === 2) SERVICOS[k] = v = [v[0], k + '.webp', v[1], v[1], 'q']; PELO_NOME[soLetras(v[0])] = k; });
function soLetras(n) { n = String(n || '').toLowerCase(); return (n.normalize ? n.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : n).replace(/\b(movies?|series|shows?|tv shows?|filmes?|popular(es)?|trending|em alta|catalog(o|ue)?)\b/g, ' ').replace(/[^a-z0-9+]/g, ''); }
function ehTop10(c) { return /top.?10/i.test(c.id + ' ' + (c.name || '')); }
/* o addon Streaming Catalogs traz o código do serviço; em outros, vale o nome do catálogo quando é só o nome de um streaming */
function servicoDe(a, c) { if (/netflix-catalog|streaming.?catalogs/i.test(a.m.id + ' ' + a.m.name)) { if (/^netflix-top10/.test(c.id)) return 'nfx'; if (SERVICOS[c.id]) return c.id; } return PELO_NOME[soLetras(ehTop10(c) ? String(c.name || '').replace(/top.?10|bra[sz]il|global|world|mundo|hoje|today|[()\[\]|·:-]/gi, ' ') : c.name)] || ''; }
function streamings(l) { var g = [], por = {}; l.forEach(function (k) { var x = servicoDe(k.a, k.c); if (!x) return; if (!por[x]) g.push(por[x] = { s: x, ks: [] }); por[x].ks.push(k); }); g.forEach(function (x) { x.ks = porTipo(x.ks, function (k) { return k.c.type; }); }); return g; }
function rotulo(k, g) { var r = (ehTop10(k.c) ? 'Top 10 ' : '') + nomeTipo(k.c.type, true), igual = g.ks.filter(function (x) { return x !== k && x.c.type === k.c.type && ehTop10(x.c) === ehTop10(k.c); }).length; return maiuscula(r) + (igual ? ', ' + k.a.m.name : ''); }
function logoS(x) { var v = SERVICOS[x]; return '<img class="ls' + (v[4] ? ' ls-' + v[4].split('').join(' ls-') : '') + '" src="marcas/s/' + v[1] + '" alt="" decoding="async">'; }
function coresS(x) { var v = SERVICOS[x]; return ' style="--m1:' + v[2] + ';--m2:' + v[3] + '"'; }
function bloco(x, sim) { return '<button class="bloco' + (sim ? ' sim' : '') + (SERVICOS[x][4] === 'q' ? ' chapado' : '') + '"' + coresS(x) + ' data-cine="servico" data-k="' + x + '" aria-pressed="' + !!sim + '" aria-label="' + esc(SERVICOS[x][0]) + '">' + logoS(x) + '</button>'; }
function abasDe(g, faz, qual) { return g.ks.length < 2 ? '' : '<div class="tiras">' + g.ks.map(function (k, i) { return '<button class="tira' + (i === qual ? ' sim' : '') + '" data-cine="' + faz + '" data-k="' + i + '">' + esc(rotulo(k, g)) + '</button>'; }).join('') + '</div>'; }
function menuDeStreamings(gs) { var s = document.createElement('section'); s.className = 'hub'; s._gs = gs; pintarMenu(s, false); return s; }
/* editando: aparecem todos, e tocar oculta ou mostra */
function pintarMenu(s, editar) {
  var gs = s._gs, fora = S.semServ || (S.semServ = {}), ver = gs.filter(function (x) { return !fora[x.s]; }), temG = ver.length;
  s.classList.toggle('editando', editar);
  s.innerHTML = '<div class="titulohub"><h2>Streamings</h2><button class="ficha' + (editar ? ' sim' : '') + '" data-cine="editarserv">' + (editar ? 'Pronto' : 'Editar') + '</button></div>' + (editar ? '<p class="dicac">Toque para ocultar ou mostrar.</p><div class="blocos">' + gs.map(function (x) { return blocoEditar(x.s, !fora[x.s]); }).join('') + '</div>' :
    !temG ? '<p class="dicac">Todos os streamings estão ocultos. Toque em Editar para mostrar algum.</p>' : '<div class="blocos' + (ver.length > 9 ? ' muitos' : '') + '" role="group" aria-label="Escolha um ou mais streamings">' + ver.map(function (x) { return bloco(x.s, false); }).join('') + '</div><div class="painels"><div class="toposerv"></div><div class="linhast"></div></div>');
  if (!editar && temG) mostrarSel(s);
}
function blocoEditar(x, mostra) { return '<button class="bloco' + (SERVICOS[x][4] === 'q' ? ' chapado' : '') + (mostra ? '' : ' fora') + '"' + coresS(x) + ' data-cine="ocultaserv" data-k="' + x + '" aria-pressed="' + mostra + '" aria-label="' + esc(SERVICOS[x][0]) + (mostra ? ', aparecendo' : ', oculto') + '">' + logoS(x) + '<i class="selinho">' + ico(mostra ? 'feito' : 'oculto') + '</i></button>'; }
/* a lista oficial, se algum addon trouxer, de preferência a do Brasil; senão os dez primeiros do catálogo, que já vem por ordem de procura */
function top10De(g, tp) {
  var ks = g.ks.filter(function (k) { return k.c.type === tp; }), of = ks.filter(function (k) { return ehTop10(k.c); }), cat = ks.filter(function (k) { return !ehTop10(k.c); })[0], k = of.filter(function (x) { return /bra[sz]il|\bbr\b/i.test(x.c.id + ' ' + x.c.name); })[0] || of[0] || cat;
  return k && { k: k.k, a: k.a, c: k.c, g: k.g, rk: 1, mais: k !== cat && cat, i: g.ks.indexOf(cat || k), s: g.s, tp: tp };
}
/* o Top 10 do Brasil de cada serviço: scripts/destaques.py refaz todo dia. Serviço que não existe aqui vem com o dos EUA ou, na falta, o do país dele */
var NO_PAIS = { BR: 'no Brasil', US: 'nos EUA', GB: 'no Reino Unido', ES: 'na Espanha', IN: 'na Índia', NL: 'na Holanda', FR: 'na França' };
function topBR(s, tp) {
  return doRobo('top10', 20).then(function (d) {
    var x = (d.s || {})[s], l = x && x[tp] || []; if (l.length < 5) return null;
    return { p: x.p, l: l.map(function (y) { var m = leve(y, tp); m.pos = y.pos; if (!nomeTm[m.id]) nomeTm[m.id] = m.n; return m; }) };
  });
}
/* os dez: tenta de novo se o addon engasgar, e completa a lista oficial quando ela vem com buracos */
function pedirDez(k) { return topBR(k.s, k.tp).then(function (r) { return r ? r.l : dezDoAddon(k); }); }
function dezDoAddon(k) {
  var pede = function (q) { return pedirCatalogo(q, q.g).catch(function () { return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return pedirCatalogo(q, q.g); }); }); };
  return pede(k).then(function (ms) { ms = ms.slice(0, 10); if (ms.length > 9 || !k.mais) return ms; return pede(k.mais).then(function (o) { var tem = {}; ms.forEach(function (m) { guardarMarcas(tem, m); }); o.some(function (m) { if (ms.length > 9) return true; if (!jaTem(tem, m)) { guardarMarcas(tem, m); ms.push(m); } return false; }); return ms; }, function () { return ms; }); });
}
/* os blocos são um filtro: nenhum marcado, todos os serviços; um, só ele; dois ou mais, a mistura dos marcados */
var selServ = [];
function listar(cs) { var n = cs.map(function (x) { return SERVICOS[x][0]; }); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1]; }
function mostrarSel(s) {
  var fora = S.semServ || {}, ver = s._gs.filter(function (x) { return !fora[x.s]; }), sel = ver.filter(function (x) { return selServ.indexOf(x.s) >= 0; }); s.classList.toggle('temsel', sel.length > 0);
  $$('.bloco', s).forEach(function (b) { var eu = sel.some(function (x) { return x.s === b.dataset.k; }); b.classList.toggle('sim', eu); b.setAttribute('aria-pressed', eu); });
  if (sel.length === 1 || ver.length === 1) abrirServico(s, sel[0] || ver[0]); else abrirVarios(s, sel.length ? sel : ver, !sel.length);
}
function tiposDe(gs) { var t = []; gs.forEach(function (g) { g.ks.forEach(function (k) { if (t.indexOf(k.c.type) < 0) t.push(k.c.type); }); }); return porTipo(t, function (x) { return x; }); }
function abrirVarios(s, gs, todos) {
  var p = $('.painels', s), cx = $('.linhast', p), cs = gs.map(function (g) { return g.s; }), rota = 'streaming/' + (todos ? 'todos' : cs.join(',')); p.setAttribute('style', todos ? '--m1:#4a1f9c;--m2:#150829' : '--m1:' + SERVICOS[cs[0]][2] + ';--m2:' + SERVICOS[cs[1]][2]);
  $('.toposerv', p).innerHTML = '<div class="nomeserv"><b>' + (todos ? 'Todos os streamings' : cs.length > 3 ? cs.length + ' streamings' : esc(listar(cs))) + '</b><button class="vertudo" data-cine="ir" data-k="' + rota + '">Ver tudo' + ico('vai') + '</button></div>' + (todos ? '' : '<div class="tiras"><button class="tira" data-cine="limparserv">Limpar escolha</button></div>'); cx.innerHTML = '';
  tiposDe(gs).forEach(function (tp, i) { var l = document.createElement('section'), n = maiuscula(nomeTipo(tp, true)), alvo = rota + (i ? '/' + i : ''); l.className = 'linhat'; l.innerHTML = '<h3><button data-cine="ir" data-k="' + alvo + '">' + n + ' mais procurad' + (tp === 'series' ? 'as' : 'os') + ico('vai') + '</button></h3><div class="fileira" aria-busy="true">' + new Array(9).join('<i class="vaga"></i>') + '</div>'; cx.appendChild(l); encherVarios(l, gs, tp, alvo); });
}
/* intercala os dez de cada serviço: o 1º de cada um, depois o 2º... Título que está em mais de um aparece uma vez, com os selos dos dois */
function encherVarios(l, gs, tp, alvo) {
  var f = $('.fileira', l), cx = l.parentNode, veio = {}, ja = false, t, ks = gs.map(function (g) { return { s: g.s, k: top10De(g, tp) }; }).filter(function (x) { return x.k; }), falta = ks.length, caiu = 0;
  function pinta(fim) {
    if (!cx.contains(l)) return; var r = [], por = {}, i;
    for (i = 0; i < 10; i++) ks.forEach(function (x) { var m = (veio[x.s] || [])[i], igual; if (!m) return; igual = marcasDe(m).map(function (y) { return por[y]; }).filter(Boolean)[0]; if (igual) { if (igual.sv.indexOf(x.s) < 0) igual.sv.push(x.s); return; } m.sv = [x.s]; marcasDe(m).forEach(function (y) { por[y] = por[y] || m; }); r.push(m); });
    if (!r.length) { if (fim) { f.removeAttribute('aria-busy'); if (caiu < ks.length && $$('.linhat', cx).length > 1) cx.removeChild(l); else f.innerHTML = '<p class="dicac">' + (caiu ? 'O addon não respondeu agora.' : 'Nada aqui agora.') + '</p>'; } return; }
    if (ja && (f.scrollLeft > 8 || f.contains(document.activeElement))) return; ja = true; f.removeAttribute('aria-busy');
    Z.aosPoucos(f, r.slice(0, 30), function (m) { return htmlPoster(m); }, '<button class="poster todos" data-cine="ir" data-k="' + esc(alvo) + '"><span class="foto"><b>Ver tudo</b></span><span class="nome">&nbsp;</span></button>', function () { olharNotas(f); }); emPortugues(r.slice(0, 30)); olharNotas(f);
  }
  ks.forEach(function (x) { pedirDez(x.k).then(function (ms) { veio[x.s] = ms; }, function () { caiu++; }).then(function () { if (!--falta) { clearTimeout(t); pinta(true); } }); });
  /* serviço lento não segura os outros */
  t = setTimeout(function () { pinta(false); }, 2500);
}
function abrirServico(s, g) {
  var p = $('.painels', s), cx = $('.linhast', p), tipos = []; p.setAttribute('style', coresS(g.s).slice(8, -1));
  $('.toposerv', p).innerHTML = '<div class="nomeserv">' + logoS(g.s) + '<button class="vertudo" data-cine="ir" data-k="streaming/' + g.s + '">Ver tudo' + ico('vai') + '</button></div>'; cx.innerHTML = '';
  g.ks.forEach(function (k) { if (tipos.indexOf(k.c.type) < 0) tipos.push(k.c.type); });
  tipos.forEach(function (tp) { var k = top10De(g, tp), l = document.createElement('section'), alvo = 'streaming/' + g.s + (k.i ? '/' + k.i : ''); l.className = 'linhat'; l.innerHTML = '<h3><button data-cine="ir" data-k="' + alvo + '">Top 10 ' + nomeTipo(tp, true) + '<span class="nopais"></span>' + ico('vai') + '</button></h3><div class="fileira" aria-busy="true">' + new Array(9).join('<i class="vaga"></i>') + '</div>'; cx.appendChild(l); encherLinha(l, k, alvo); topBR(g.s, tp).then(function (r) { if (r && NO_PAIS[r.p]) $('.nopais', l).textContent = ' ' + NO_PAIS[r.p]; }); });
}
/* número grande atrás da capa, na ordem do ranking */
function htmlRank(m, i) { return htmlPoster(m).replace('class="poster', 'class="rk poster').replace('<span class="foto">', '<em aria-hidden="true">' + (m.pos || i + 1) + '</em><span class="foto">'); }
/* página do serviço: o logo toma o cabeçalho inteiro. Largura dividida pela altura de cada logo, para o cabeçalho já nascer do tamanho certo; ícone quadrado é 1 */
var LARGURA = { nfx: 3.7, hbm: 1.386, dnp: 1.828, amp: 3.18, atp: 2.636, pmp: 1.607, gop: 4.592, cru: 5.827, hlu: 3.036, pcp: 4.018, mbi: 3.263, stz: 4.323, sst: 4.283, shd: 6.165, dpe: 4.966 };
function telaStreaming(pg, x, qual) {
  preparar().then(function () {
    if (x === 'todos' || x.indexOf(',') > 0) return telaVarios(pg, x, qual);
    var g = SERVICOS[x] && streamings(catalogos()).filter(function (y) { return y.s === x; })[0]; if (!g) { pg.innerHTML = topo('Streaming', true) + '<div class="vazio"><strong>Esse serviço não está mais nos seus addons.</strong></div>'; return; }
    pg._g = g; qual = g.ks[qual] ? +qual : 0; if (filtro && !qual) g.ks.some(function (k, i) { if (k.c.type === filtro) { qual = i; return true; } });
    pg.innerHTML = '<section class="capamarca"' + coresS(x) + '><header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header><h1 class="escondido">' + esc(SERVICOS[x][0]) + '</h1><div class="logomarca" style="--r:' + (LARGURA[x] || 1) + '">' + logoS(x) + '</div></section><div class="abas"></div><div class="gradec"></div>'; abaDoServico(pg, qual);
  });
}
function telaVarios(pg, x, qual) {
  var cs = x === 'todos' ? null : x.split(','), fora = S.semServ || {}, gs = streamings(catalogos()).filter(function (g) { return cs ? cs.indexOf(g.s) >= 0 : !fora[g.s]; }); if (!gs.length) { pg.innerHTML = topo('Streamings', true) + '<div class="vazio"><strong>Esses serviços não estão mais nos seus addons.</strong></div>'; return; }
  var ks = tiposDe(gs).map(function (tp) { return { k: 'varios~' + tp, sv: 1, c: { type: tp, id: 'varios', name: '' }, g: '', ks: gs.map(function (g) { var k = g.ks.filter(function (y) { return y.c.type === tp && !ehTop10(y.c); })[0]; return k && { k: k.k, a: k.a, c: k.c, g: k.g, sv: g.s }; }).filter(Boolean) }; }).filter(function (k) { return k.ks.length; });
  pg._g = { s: x, ks: ks }; qual = ks[qual] ? +qual : 0; if (filtro && !qual) ks.some(function (k, i) { if (k.c.type === filtro) { qual = i; return true; } });
  pg.innerHTML = topo(cs ? 'Streamings' : 'Todos os streamings', true) + '<div class="faixalogos">' + gs.map(function (g) { return '<i' + coresS(g.s) + ' title="' + esc(SERVICOS[g.s][0]) + '">' + logoS(g.s) + '</i>'; }).join('') + '</div><div class="abas"></div><div class="gradec"></div>'; abaDoServico(pg, qual);
}
function abaDoServico(pg, i) {
  var g = pg._g, k = g.ks[i], gr = $('.gradec', pg), novo = document.createElement('div'); novo.className = 'gradec' + (ehTop10(k.c) ? ' ranking' : ''); gr.parentNode.replaceChild(novo, gr); var v = $('.vazio', pg); if (v) pg.removeChild(v); $('.abas', pg).innerHTML = abasDe(g, 'aba', i);
  encherGradec(novo, k, k.g);
}
function encherGradec(gr, k, g) {
  var n = 0, tem = {}, salto = !k.ks && !!extra(k.c, 'skip'), top = ehTop10(k.c), e = {}, fila = [], postos = 0;
  function depois(fazer) { var z = document.createElement('i'); z.className = 'fim'; gr.appendChild(z); Z.aparecer(z, vista, function () { if (z.parentNode) gr.removeChild(z); fazer(); }); }
  function solta() {
    var p = fila.splice(0, Z.naTV ? 32 : 60); gr.insertAdjacentHTML('beforeend', p.map(function (m, i) { return top ? htmlRank(m, postos + i) : htmlPoster(m); }).join('')); postos += p.length; emPortugues(p); olharNotas(gr);
    if (fila.length) depois(solta); else if (salto && n < 2000) depois(mais);
  }
  function mais() {
    var fim = document.createElement('i'); fim.className = 'fim'; gr.appendChild(fim);
    (k.pede ? k.pede() : k.ks ? pedirJunto(k, e) : top && !n ? topBR(servicoDe(k.a, k.c), k.c.type).then(function (r) { if (r) salto = false; return r ? r.l : pedirCatalogo(k, g, n); }) : pedirCatalogo(k, g, n)).then(function (ms) {
      if (fim.parentNode) gr.removeChild(fim); if (!document.contains(gr)) return; var novos = ms.filter(function (m) { return tem[m.id] ? false : (tem[m.id] = 1); }); n += ms.length; if (k.ks) salto = e.mais; else if (!novos.length) salto = false; fila = fila.concat(novos);
      if (!n) { gr.innerHTML = ''; gr.insertAdjacentHTML('afterend', '<div class="vazio"><strong>Nada aqui agora.</strong></div>'); return; } solta();
    }, function () { if (fim.parentNode) gr.removeChild(fim); if (!n && document.contains(gr)) gr.insertAdjacentHTML('afterend', '<div class="vazio"><strong>O addon não respondeu.</strong>Tente de novo daqui a pouco.</div>'); });
  }
  mais();
}
function linhasDaPessoa(pg) {
  if (filtro === 'quero') return pintarQuero(pg);
  var cx = $('.corpo', pg), c = continuar().filter(function (x) { return !filtro || x.t === filtro; }), antes = $('.secao,.estante:not(.pessoal)', cx), foco = document.activeElement, era = pg._foco;
  $$('.pessoal', cx).forEach(function (s) { cx.removeChild(s); });
  function por(s) { s.classList.add('pessoal'); if (antes) cx.insertBefore(s, antes); } if (c.length) por(estante(cx, 'Continuar assistindo', c.map(htmlCont).join('')));
  if (temLista()) { var q = linhaQ(cx); if (q) { por(q); olharNotas(cx); } }
  if (era && !cx.contains(era) && era !== foco) pg._foco = $('.pessoal .cont', cx) || era;
}
var TONS = ['#8b2fd6', '#d6336c', '#2f6bd6', '#c2571a', '#1f8f6b', '#7a2ff5', '#a3293d', '#2b7f9e', '#9c6a14', '#5b3bd1'];
/* filmes, séries, animes e o que mais houver, sem mudar a ordem de dentro */
function porTipo(l, qual) { var o = { movie: 0, series: 1, anime: 2 }; return l.map(function (x, i) { var n = o[qual(x)]; return [n === undefined ? 3 : n, i, x]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
/* título de parte que ficou sem nenhuma fileira sai */
function semSecaoVazia(cx) { $$('.secao', cx).forEach(function (h) { var n = h.nextElementSibling; if (!n || !n.classList.contains('estante')) cx.removeChild(h); }); }
function generos(cx, tp) {
  var k = catalogos(tp).filter(function (x) { var g = extra(x.c, 'genre'); return g && !g.isRequired && (g.options || []).length > 8; })[0]; if (!k) return;
  var s = estante(cx, 'Gêneros de ' + nomeTipo(tp, true), extra(k.c, 'genre').options.filter(function (g) { return GENEROS[g]; }).slice(0, 18).map(function (g, i) { return '<button class="genero" style="--cor:' + TONS[i % TONS.length] + '" data-cine="ir" data-k="' + esc('lista/' + k.k + '/' + g) + '">' + esc(pt(g)) + '</button>'; }).join('')); s.classList.add('generos');
}
/* lançamentos populares que estão nos streamings do Brasil: scripts/destaques.py refaz a lista todo dia. Lista velha demais não é mais de lançamentos, então não vale */
function lancamentosBR(tipo) {
  return doRobo('destaques', 40).then(function (d) {
    var fora = S.semServ || {}, l = (d[tipo] || []).filter(function (x) { return x && /^tt\d+$/.test(x.id) && Array.isArray(x.sv); }).map(function (x) { var m = leve(x, tipo); m.sv = x.sv.filter(function (k) { return SERVICOS[k]; }); if (x.br && !nomeTm[m.id] && !iguais(x.br, m.n)) nomeTm[m.id] = String(x.br); return m; }).filter(function (m) { return m.f && m.l; });
    /* quem ocultou um streaming não quer ver o que só está nele */
    var seus = l.filter(function (m) { return m.sv.some(function (k) { return !fora[k]; }); }); return (seus.length < 4 ? l : seus).slice(0, 8);
  });
}
/* na aba Séries, séries; nas outras, filmes. Sem a lista do Brasil, valem os populares dos addons */
function destaque(s, l) { lancamentosBR(filtro === 'series' ? 'series' : 'movie').then(function (m) { if (m.length >= 4) pintarDestaque(s, m); else destaqueDosAddons(s, l); }); }
function destaqueDosAddons(s, l) {
  var f = l.filter(function (k) { return k.c.type === 'movie' && k.a.m.id === 'com.linvo.cinemeta'; })[0] || l.filter(function (k) { return k.c.type === 'movie'; })[0], q = l.filter(function (k) { return k.c.type === 'series' && k.a.m.id === 'com.linvo.cinemeta'; })[0] || l.filter(function (k) { return k.c.type === 'series'; })[0];
  Promise.all([f ? pedirCatalogo(f, f.g).catch(function () { return []; }) : [], q ? pedirCatalogo(q, q.g).catch(function () { return []; }) : []]).then(function (r) {
    var m = [], i; r = r.map(function (x) { return x.filter(function (y) { return y.f && y.l; }); }); for (i = 0; i < 5; i++) { if (r[0][i]) m.push(r[0][i]); if (r[1][i]) m.push(r[1][i]); } m = m.slice(0, 6);
    if (!m.length) { s.classList.add('nada'); return; } pintarDestaque(s, m);
  });
}
function pintarDestaque(s, m) {
    emPortugues(m).then(pinta); if (m.every(function (x) { return nomes[x.id] !== undefined; })) pinta(); else setTimeout(function () { if (!s._feito) pinta(); }, 900);
    function pinta() {
      if (s._feito) return; s._feito = true; var p = $('.palcos', s);
      p.innerHTML = m.map(function (x, i) { var n = nomeBR(x); return '<article class="palco" data-id="' + esc(x.id) + '"><img class="fundo" src="' + esc(x.f) + '" alt=""' + (i ? ' loading="lazy"' : '') + ' decoding="async" referrerpolicy="no-referrer"><div class="dizer"><h2 class="escondido">' + esc(n) + '</h2><img class="logotipo" src="' + esc(x.l) + '" alt="' + esc(n) + '"' + (i ? ' loading="lazy"' : '') + ' decoding="async" referrerpolicy="no-referrer">' + (n !== x.n ? '<p class="embr">' + esc(n) + '</p>' : '') + '<p class="dados">' + dados(x.sv ? { a: x.a, g: x.g.slice(0, 2) } : x) + (x.sv && x.sv.length ? '<span class="nosv">' + esc(x.sv.slice(0, 2).map(function (k) { return SERVICOS[k][0]; }).join(' e ')) + '</span>' : '') + '</p><p class="notas">' + htmlNotas(x.id, x.r) + '</p><p class="fe" data-fe="' + esc(x.id) + '">' + htmlFe(x.id) + '</p><button class="botao forte" data-cine="titulo" data-t="' + esc(x.t) + '" data-id="' + esc(x.id) + '">' + ico('toca') + 'Ver ' + nomeTipo(x.t) + '</button></div></article>'; }).join('');
      m.forEach(function (x) { pedirNotas(x.id, x.t, true); });
      if (m.length > 1) s.insertAdjacentHTML('beforeend', '<div class="pontos" aria-hidden="true">' + m.map(function (_, i) { return '<i' + (i ? '' : ' class="sim"') + '></i>'; }).join('') + '</div>');
      p.addEventListener('scroll', function () { var i = Math.round(p.scrollLeft / p.clientWidth); $$('.pontos i', s).forEach(function (b, j) { b.classList.toggle('sim', i === j); }); }, { passive: true });
      p.addEventListener('focusin', function (e) { var a = e.target.closest('.palco'); if (a) p.scrollLeft = a.offsetLeft; });
      if (m.length > 1) passarSozinho(s, p, m.length);
    }
}
/* os destaques passam sozinhos a cada 7 segundos e também pelas setas. Esperam enquanto a pessoa mexe neles ou mexe o mouse em cima, e um pouco mais com o mouse no botão Ver. O mouse parado não segura: o destaque ocupa quase a tela toda. Param com a tela rolada para baixo, com um filme aberto ou se o aparelho pede menos movimento */
var tDest = 0;
function passarSozinho(s, p, n) {
  var mexeu = Date.now(), calmo = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, emCima = false, segura = 0; function toca() { mexeu = Date.now(); } function onde() { return Math.round(p.scrollLeft / Math.max(1, p.clientWidth)); }
  s._passa = function (d) {
    var i = onde(), v = (i + d + n) % n, a = document.activeElement; mexeu = segura = Date.now(); if (Z.corpo.classList.contains('teclado') && p.contains(a)) { a = $('.botao', p.children[v]); if (a) return Z.focar(a, true); }
    if (Math.abs(v - i) === 1 && !calmo) return Z.rolar(p, 'left', v * p.clientWidth); p.classList.add('trocando'); setTimeout(function () { p.style.scrollBehavior = 'auto'; p.scrollLeft = v * p.clientWidth; p.style.scrollBehavior = ''; p.classList.remove('trocando'); }, calmo ? 0 : 220);
  };
  s.insertAdjacentHTML('beforeend', [[-1, 'volta', 'Destaque anterior'], [1, 'vai', 'Próximo destaque']].map(function (x) { return '<button class="setad ' + (x[0] < 0 ? 'antes' : 'depois') + '" data-cine="passad" data-k="' + x[0] + '" tabindex="-1" aria-label="' + x[2] + '">' + ico(x[1]) + '</button>'; }).join(''));
  ['touchstart', 'touchend', 'wheel', 'pointerdown'].forEach(function (e) { s.addEventListener(e, toca, { passive: true }); }); s.addEventListener('mousemove', function (e) { if (!e.movementX && !e.movementY) return; toca(); emCima = !!e.target.closest('.palco .botao'); }); s.addEventListener('mouseleave', function () { emCima = false; });
  clearInterval(tDest); if (calmo) return; var pt = $('.pontos', s), cheio = 0, era = onde(); pt.classList.add('carrega');
  /* a bolinha do destaque atual vai enchendo: quando completa, passa. Se a espera recomeça, ela esvazia junto */
  function encher(v) { v = Math.round(Math.min(1, v) * 1000) / 1000; if (v !== cheio) { cheio = v; pt.style.setProperty('--carga', v); } }
  /* na troca, a bolinha fica como está até a próxima assumir, e a próxima já nasce vazia */
  p.addEventListener('scroll', function () { var i = onde(); if (i === era) return; era = i; segura = 0; pt.classList.add('nova'); encher(0); }, { passive: true });
  tDest = setInterval(function () {
    if (!document.contains(s)) return clearInterval(tDest); if (document.hidden || F.aberto || aqui !== 'inicio' || !vista.classList.contains('viva') || vista.scrollTop > s.offsetHeight * .55 || document.getElementById('boas') || !(document.getElementById('escolha') || { hidden: true }).hidden) { toca(); return encher(0); }
    var foi = (Date.now() - Math.max(mexeu, Z.naTV ? teclou : 0)) / (emCima ? 15000 : 7000); if (Date.now() - segura < 900) return; pt.classList.remove('nova'); if (foi < 1) return encher(foi); encher(1); s._passa(1);
  }, 200);
}
function dados(m, dur) { return [m.a && esc(String(m.a).replace(/[–-]$/, '')), dur && esc(dur), (m.g || []).length && esc((m.g || []).slice(0, 3).map(pt).join(', '))].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join(''); }

/* catálogo inteiro, com gênero e rolagem sem fim */
function telaLista(pg, chave, g) {
  preparar().then(function () {
    var todos = catalogos(), fs = fileiras(semServico(todos)), junto = /^junto~/.test(chave), nos = /^br~(novos|sug|bra)~(|movie|series)$/.exec(chave), k = nos ? nossa(nos[1], nos[2]) : junto ? fs.filter(function (x) { return 'junto~' + x.ch === chave; })[0] : todos.filter(function (x) { return x.k === chave; })[0]; if (!k) { pg.innerHTML = topo('Catálogo', true) + '<div class="vazio"><strong>Esse catálogo não está mais nos seus addons.</strong></div>'; return; }
    /* numa categoria juntada, os filtros são os do addon que tiver; "Todos" volta para a lista junta */
    var pai = junto ? k : fs.filter(function (x) { return x.ks && x.ks.some(function (y) { return y.k === k.k; }); })[0], dono = k.ks ? k.ks.filter(function (x) { var q = extra(x.c, 'genre'); return q && (q.options || x.c.genres || []).length > 1; })[0] : k;
    var gen = dono && extra(dono.c, 'genre'), ops = gen && (gen.options || dono.c.genres) || [], ano = ops.length && /^\d{4}$/.test(ops[0]), tudo = pai && pai.ks ? pai.k : gen && gen.isRequired ? '' : k.k;
    if (!k.ks && gen && gen.isRequired && !g) g = ops[0];
    pg.innerHTML = topo(k.ks || k.pede ? k.t : ano || !g ? tituloCat(k.a, k.c, g) : pt(g) + ', ' + nomeTipo(k.c.type, true), true) + (ops.length ? '<div class="filtros soltos">' + (tudo ? [''] : []).concat(ops).map(function (x) { return '<button class="ficha' + (x === (g || '') ? ' sim' : '') + '" data-cine="trocar" data-k="' + esc('lista/' + (x ? dono.k + '/' + x : tudo)) + '">' + esc(x ? pt(x) : 'Todos') + '</button>'; }).join('') + '</div>' : '') + '<div class="gradec"></div>';
    var f = $('.filtros .sim', pg); if (f) f.parentNode.scrollLeft += f.getBoundingClientRect().left - f.parentNode.getBoundingClientRect().left - 60;
    if (k.c.type === 'movie' && !k.pede) { var d = document.createElement('div'); d.className = 'topofe'; pg.insertBefore(d, $('.gradec', pg)); linhaFe(d, g || ''); }
    encherGradec($('.gradec', pg), k, g);
  });
}
/* ---------- Lista para ver: o que a pessoa marcou com Quero ver, mais as listas do Letterboxd e do Filmow (quero.js) e a biblioteca do Stremio, separado no que já dá para assistir aqui e no que ainda não.
   Cada perfil liga o seu (S.lbx). As listas lidas ficam em zapeia-quero. O que os addons responderam sobre cada título fica em zapeia-tem: [3 toca, 2 precisa baixar antes ou 0 ninguém tem, quando] ---------- */
var QV = guardado2('zapeia-quero'), TEM = guardado2('zapeia-tem'), lendoQ = null, erroQ = '', tentouQ = 0, nQ = 0, feitosQ = 0, tQ = 0, tPintaQ = 0, tTem = 0, comAddons = false, emVer = {}, deuErro = {}, falhasQ = {}, livreTT = null, teclou = 0, mudaramQ = []; TEM.l = TEM.l || {}; TEM.a = TEM.a || {};
function guardado2(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
function guardar2(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function salvarTem() { clearTimeout(tTem); tTem = setTimeout(function () { var ks = Object.keys(TEM.l); if (ks.length > 4000) ks.sort(function (a, b) { return TEM.l[a][1] - TEM.l[b][1]; }).slice(0, 1000).forEach(function (k) { delete TEM.l[k]; }); guardar2('zapeia-tem', TEM); }, 1500); }
/* a Lista para ver: o que foi marcado aqui, o Letterboxd, o Filmow e a biblioteca do Stremio, nessa ordem e sem repetir, mesmo quando o código muda de um para outro. Nas abas Filmes e Séries, só o que é de cada uma */
var listaC = { k: '', l: [] };
function daQuero() {
  var g = S.lbx && QV[S.lbx], f = listaFw(), ks = Object.keys(S.lib), st = S.conta && S.conta.lib || [], k = [S.lbx, g ? g.q + '.' + g.l.length : '', S.fwx, f.length, fwC.q, ks.join(), st.length, st[0] && st[0].q].join('|'), tem;
  if (k !== listaC.k) { tem = {}; listaC = { k: k, l: ks.map(function (x) { return S.lib[x]; }).sort(function (a, b) { return (b.q || 0) - (a.q || 0); }).concat(g ? g.l : [], f, st.filter(function (x) { return x.lib; }).sort(function (a, b) { return (b.q || 0) - (a.q || 0); })).filter(function (m) { if (!m || !m.id || jaTem(tem, m)) return false; guardarMarcas(tem, m); return true; }) }; }
  return aqui === 'inicio' && /^(movie|series)$/.test(filtro) ? listaC.l.filter(function (m) { return m.t === filtro; }) : listaC.l;
}
function naAbaQ() { return aqui === 'inicio' && filtro === 'quero'; }
function lerDe(u) {
  return Z.biblioteca('quero.js').then(function () { return window.Quero.ler(u); }).then(function (r) {
    var g = QV[u], us; if (r.parcial && g && g.l.length > r.l.length) { g.q = Date.now(); g.parcial = 1; } else if (r.l.length) QV[u] = { q: Date.now(), l: r.l, parcial: r.parcial ? 1 : 0 }; else if (g) { g.q = Date.now(); g.l = []; }
    us = Object.keys(QV); if (us.length > 5) delete QV[us.sort(function (a, b) { return QV[a].q - QV[b].q; })[0]]; guardar2('zapeia-quero', QV); return r;
  }, function (e) { throw new Error(window.Quero ? window.Quero.aviso(e) : 'Não deu para ler a lista. Confira a internet.'); });
}
/* relê sozinho depois de três horas. Se não der, a última lista lida continua valendo */
function lerQuero(forca) {
  var g = QV[S.lbx]; if (!S.lbx) return Promise.resolve(); if (lendoQ) return lendoQ; if (!forca && ((g && Date.now() - g.q < (g.parcial ? 6e5 : 108e5)) || Date.now() - tentouQ < 12e4)) return Promise.resolve(); tentouQ = Date.now();
  lendoQ = lerDe(S.lbx).then(function () { erroQ = ''; }, function (e) { erroQ = e.message; }).then(function () { lendoQ = null; repintarQ(true); andarQuero(); }); repintarQ(); return lendoQ;
}
function temAqui(m) { if (livreTT && livreTT[m.id]) return 3; var x = TEM.l[m.id]; return x ? x[0] : -1; }
/* quem toca é conferido de novo em 10 dias; quem não toca, em 2, e o que é deste ano, duas vezes por dia */
function faltaVer(m) {
  if (m.k || emVer[m.id] || Date.now() - (deuErro[m.id] || 0) < 6e5 || (livreTT && livreTT[m.id])) return false; var x = TEM.l[m.id];
  return !x || Date.now() - x[1] > (x[0] === 3 ? 10 : +m.a >= new Date().getFullYear() ? .5 : 2) * 864e5;
}
function separarQ() {
  var r = { ja: [], nao: [], falta: 0, tudo: daQuero() }, vistos = [], baixa = []; r.tudo.forEach(function (m) { var s = temAqui(m), p = S.prog[m.id]; if (s === 3) (p && p.ok ? vistos : r.ja).push(m); else if (s === 2) baixa.push(m); else if (s === 0 || m.k) r.nao.push(m); else r.falta++; });
  r.ja = r.ja.concat(vistos); r.nao = baixa.concat(r.nao); return r;
}
/* pergunta a um addon por vez, começando por quem mais acerta, e para no primeiro que tiver um vídeo que toque */
function conferirTem(m) {
  var v = m.t === 'movie' ? m.id : /^kitsu:/.test(m.id) ? m.id + ':1' : /^tt/.test(m.id) || m.t === 'series' ? m.id + ':1:1' : m.id, todos = ativos().filter(function (a) { return !/watchhub|opensubtitles/i.test(a.u) && P.atende(a.m, 'stream', m.t, v); }), l = todos.filter(function (a) { return !(falhasQ[a.u] && falhasQ[a.u][1] > Date.now()); }), melhor = 0, caiu = todos.length - l.length;
  l.sort(function (a, b) { return (TEM.a[b.m.id] || 0) - (TEM.a[a.m.id] || 0); }); function achou(a) { TEM.a[a.m.id] = (TEM.a[a.m.id] || 0) + 1; return 3; }
  return (function vai(i) {
    if (i >= l.length) return Promise.resolve(melhor || (caiu ? -1 : 0)); var a = l[i];
    return P.pegar(P.rota(a.u, ['stream', m.t, v]), 20000).then(function (d) { delete falhasQ[a.u]; return d && d.streams || []; }, function (e) {
      /* addon que falha três vezes seguidas descansa cinco minutos */
      if (e && e.tipo === 'vazio') return []; var f = falhasQ[a.u] || (falhasQ[a.u] = [0, 0]); if (++f[0] >= 3) { f[0] = 0; f[1] = Date.now() + 3e5; } caiu++; return [];
    }).then(function (ss) {
      var rs = ss.slice(0, 150).filter(Boolean).map(function (s) { return julgar(s, a); }), hs = []; if (rs.some(function (r) { return r.tipo === 'video' && !r.duro && !r.espera; })) return achou(a); if (rs.some(function (r) { return r.espera; })) melhor = 2;
      rs.filter(function (r) { return r.tipo === 'nuvem'; }).sort(function (x, y) { return y.nota - x.nota; }).forEach(function (r) { var h = hashDe(r); if (hs.length < 40 && hs.indexOf(h) < 0) hs.push(h); }); if (!hs.length) return vai(i + 1);
      return Z.noMaximo(window.Resolver.prontos(hs), 12000).then(function (tem) { if (!tem) caiu++; else if (hs.some(function (h) { return tem[h]; })) return achou(a); else melhor = 2; return vai(i + 1); }, function () { caiu++; return vai(i + 1); });
    });
  })(0);
}
function videoQ() { return ativos().filter(function (a) { return !/watchhub|opensubtitles/i.test(a.u) && P.atende(a.m, 'stream', 'movie', 'tt0000001'); }); }
function paradosQ() { var l = videoQ(); return l.length > 0 && l.every(function (a) { return falhasQ[a.u] && falhasQ[a.u][1] > Date.now(); }); }
/* confere aos poucos e só com o On demand na tela: nunca com um filme aberto nem enquanto a pessoa escolhe onde assistir. Nas outras abas, só um pedaço da lista; em Quero ver, a lista toda */
function andarQuero() {
  clearTimeout(tQ); if (!temLista() || !vista || !vista.classList.contains('viva') || document.hidden) return;
  if (F.aberto || navigator.onLine === false || /^(titulo|fontes)\//.test(aqui) || (Z.naTV && Date.now() - teclou < 2500)) { tQ = setTimeout(andarQuero, 3000); return; }
  if (!comAddons) { preparar().then(function () { comAddons = true; andarQuero(); }); return; }   /* sem os addons abertos, pareceria que ninguém tem nada */
  if (!livreTT) { livreTT = {}; livres().then(function (lv) { lv.forEach(function (x) { if (x.tt && x.y) livreTT[x.tt] = 1; }); repintarQ(); }, function () {}); }
  var s = marcaDe(ativos().map(function (a) { return a.u; }).sort().join(' ') + nuvemPronta()), l, m; if (TEM.s !== s) { TEM.s = s; Object.keys(TEM.l).forEach(function (k) { TEM.l[k][1] = 0; }); salvarTem(); }   /* mudaram os addons: o que se sabia continua na tela, mas é conferido de novo */
  if (paradosQ()) { tQ = setTimeout(andarQuero, 2e4); return; }
  l = daQuero().filter(faltaVer); while (l.length && nQ < (Z.naTV ? 1 : 2) && (naAbaQ() || feitosQ < 60)) { m = l.shift(); nQ++; feitosQ++; conferirUm(m); }
}
function conferirUm(m) {
  emVer[m.id] = 1; conferirTem(m).catch(function () { return -1; }).then(function (s) { nQ--; delete emVer[m.id]; if (s < 0) deuErro[m.id] = Date.now(); else { TEM.l[m.id] = [s, Date.now()]; mudaramQ.push(m.id); salvarTem(); } repintarQ(); clearTimeout(tQ); tQ = setTimeout(andarQuero, 700); });
}
function repintarQ(ja) {
  if (!ja) { if (!tPintaQ) tPintaQ = setTimeout(function () { tPintaQ = 0; pinta(); }, 800); return; } clearTimeout(tPintaQ); tPintaQ = 0; pinta();
  function pinta() { if (!vista) return; if (paginas.letterboxd) pintarLb(); if (paginas.filmow) pintarFw(); if (naAbaQ()) pintarQuero(paginas.inicio); else if (paginas.inicio && aqui === 'inicio') pintarLinhaQ(); else velho = velho || 'linhas'; mudaramQ = []; }
}
function rotuloQ(id) { return ondeEsta(id) ? ico('feito') + '<span>Na lista</span>' : ico('mais') + '<span>Quero ver</span>'; }
function dizerQ(r) { var n = r.ja.length; return n ? Z.conta(n, 'título', 'títulos') + ' da sua lista já ' + (n > 1 ? 'podem ser vistos' : 'pode ser visto') + ' aqui.' : r.falta ? 'Vendo o que da sua lista já dá para assistir aqui.' : 'Nada da sua lista toca aqui ainda.'; }
/* nas abas Tudo, Filmes e Séries: uma fileira com a lista, começando pelo que já toca */
function linhaQ(cx) { var r = separarQ(), l, s; if (!r.tudo.length) return null; l = r.ja.concat(r.tudo.filter(function (m) { return r.ja.indexOf(m) < 0; })).slice(0, 30); s = estante(cx, 'Lista para ver', l.map(htmlPosterQ).join(''), 'quero'); $('h2 button', s).dataset.cine = 'filtro'; s.classList.add('dequero'); $('.fileira', s).insertAdjacentHTML('beforebegin', '<p class="porque">' + dizerQ(r) + '</p>'); emPortugues(l.filter(function (m) { return !m.k; })); return s; }
/* a ordem não muda com a pessoa olhando: só os sinais de quem já toca e o texto */
function pintarLinhaQ() {
  var s = $('.dequero', paginas.inicio), f, tem = {}, n; if (!s) { if (daQuero().length && $('.estante', paginas.inicio)) linhasDaPessoa(paginas.inicio); return; } $('.porque', s).textContent = dizerQ(separarQ()); f = $('.fileira', s); marcarQ(f, daQuero());
  $$('.poster', f).forEach(function (x) { tem[x.dataset.id] = 1; }); n = daQuero().filter(function (m) { return !tem[m.id]; }).slice(0, Math.max(0, 30 - f.children.length)); if (n.length) { f.insertAdjacentHTML('beforeend', n.map(htmlPosterQ).join('')); emPortugues(n); olharNotas(f); }
}
function marcarQ(cx, l) { mudaramQ.forEach(function (i) { var x = $('.poster[data-id="' + i + '"] .foto', cx), m, v; if (!x) return; v = $('.temq,.baixaq', x); if (v) x.removeChild(v); m = l.filter(function (y) { return y.id === i; })[0]; if (m) x.insertAdjacentHTML('beforeend', seloQ(m)); }); }
function seloQ(m) { var s = temAqui(m); return s === 3 ? '<i class="temq">' + ico('toca') + '</i>' : s === 2 ? '<i class="baixaq">Precisa baixar</i>' : ''; }
/* título que o catálogo não conhece abre a busca com o nome dele */
function htmlPosterQ(m) { var h = htmlPoster(m); if (m.k) h = h.replace('data-cine="titulo"', 'data-cine="buscarn"'); return h.replace('</span><span class="nome">', seloQ(m) + '</span><span class="nome">'); }
/* a aba Lista para ver do início. O destaque do alto é da própria lista: só entra o que já toca e tem imagem grande */
function abaQuero(pg, cx) {
  pg._l = null;
  cx.innerHTML = temLista() ? '<div class="altoq"><p class="porque txq" role="status"></p>' + (S.lbx ? '<button class="redondo" data-cine="lerq" aria-label="Ler a lista de novo">' + Z.risco('gira') + '</button>' : '') + '<button class="redondo" data-cine="contaq" aria-label="Letterboxd e Filmow">' + Z.risco('engrenagem') + '</button></div><div class="tiras abasq"></div><div class="gradec gq"></div><div class="nadaq"></div>' :
    '<div class="vazio"><strong>Sua Lista para ver está vazia.</strong>Abra um filme ou uma série e toque em Quero ver. Ou traga a lista que você já tem, e o Fêstiflix separa o que dá para assistir aqui.<br><button class="botao forte" data-cine="ligarq" data-k="letterboxd">Usar o Letterboxd</button><button class="botao leve" data-cine="ligarq" data-k="filmow">Usar o Filmow</button></div>';
  if (temLista()) pintarQuero(pg); var s = $('.destaque', pg), l = separarQ().ja.filter(function (m) { return /^tt/.test(m.id); }).slice(0, 12), bons = []; if (!l.length) return s.classList.add('nada');
  Promise.all(l.map(function (m) { return new Promise(function (ok) { var i = new Image(), u = 'https://images.metahub.space/background/medium/' + m.id + '/img'; i.referrerPolicy = 'no-referrer'; i.onload = function () { if (i.naturalWidth > 300) bons.push({ id: m.id, t: m.t, n: m.n, a: m.a, f: u, l: 'https://images.metahub.space/logo/medium/' + m.id + '/img', g: [], r: '', o: l.indexOf(m) }); ok(); }; i.onerror = ok; setTimeout(ok, 5000); i.src = u; }); })).then(function () {
    if (!s.parentNode || filtro !== 'quero') return; if (!bons.length) return s.classList.add('nada'); pintarDestaque(s, bons.sort(function (a, b) { return a.o - b.o; }).slice(0, 6));
  });
}
function pintarQuero(pg) {
  var gr = $('.gq', pg); if (!gr) { if (temLista() && $('.corpo', pg)) abaQuero(pg, $('.corpo', pg)); return; } var r = separarQ(), l, n = r.tudo.length, tem = {}, novos, h; if (!pg._aba || pg._cedo) { pg._cedo = !n; pg._aba = !n || r.ja.length || r.falta ? 'ja' : 'tudo'; } l = r[pg._aba];
  $('.txq', pg).textContent = (lendoQ && !n ? 'Lendo a sua lista.' : n ? Z.conta(n, 'título', 'títulos') + ' na lista.' + (!r.falta ? '' : paradosQ() ? ' Seus addons não estão respondendo agora. O Fêstiflix tenta de novo sozinho.' : ' Conferindo nos seus addons, faltam ' + num(r.falta) + '.') : '') + (erroQ && !lendoQ ? ' ' + erroQ : '');
  var fs = $('.abasq', pg), foco = fs.contains(document.activeElement) && document.activeElement.dataset.k; h = [['ja', 'Já dá para ver', r.ja.length], ['nao', 'Ainda não', r.nao.length], ['tudo', 'Tudo', n]].map(function (x) { return '<button class="tira' + (x[0] === pg._aba ? ' sim' : '') + '" data-cine="abaq" data-k="' + x[0] + '" aria-pressed="' + (x[0] === pg._aba) + '">' + x[1] + ' <small>' + num(x[2]) + '</small></button>'; }).join(''); if (fs._h !== h) { fs._h = h; fs.innerHTML = h; if (foco) { foco = $('[data-k="' + foco + '"]', fs); if (foco) foco.focus(); } }
  l.forEach(function (m) { tem[m.id] = 1; });
  /* o que chegou entra no fim; se algo saiu da lista, ela é refeita */
  if (!pg._l || pg._l.some(function (m) { return !tem[m.id]; })) { pg._l = l.slice(); pg._n = 0; gr.innerHTML = ''; gr.classList.toggle('soja', pg._aba === 'ja'); maisQ(pg); }
  else { tem = {}; pg._l.forEach(function (m) { tem[m.id] = 1; }); novos = l.filter(function (m) { return !tem[m.id]; }); if (novos.length) { pg._l = pg._l.concat(novos); if (!$('.fim', gr)) maisQ(pg); } }
  if (pg._aba === 'tudo') marcarQ(gr, pg._l);
  h = l.length || (lendoQ && !n) ? '' : !n ? erroQ ? '<button class="botao leve" data-cine="lerq">Tentar de novo</button>' : '<strong>A sua lista está vazia.</strong>O que você marcar para ver no Letterboxd ou no Filmow aparece aqui.' : pg._aba === 'nao' ? r.falta ? '' : '<strong>Tudo da sua lista já dá para assistir.</strong>' : r.falta ? '<strong>Conferindo a sua lista.</strong>O que já dá para assistir aparece aqui aos poucos.' : '<strong>Nada da sua lista toca aqui ainda.</strong>Quem traz os vídeos são os addons. O Fêstiflix confere de novo sozinho.<br><button class="botao leve" data-cine="addons">Ver addons</button>'; var v = $('.nadaq', pg); if (v._h !== h) { v._h = h; v.className = 'nadaq' + (h ? ' vazio' : ''); v.innerHTML = h; }
}
function maisQ(pg) {
  var gr = $('.gq', pg), p = pg._l.slice(pg._n, pg._n + (Z.naTV ? 32 : 60)); if (!p.length) return; pg._n += p.length; gr.insertAdjacentHTML('beforeend', p.map(htmlPosterQ).join('')); emPortugues(p.filter(function (m) { return !m.k; })); olharNotas(gr);
  if (pg._n < pg._l.length) { var z = document.createElement('i'); z.className = 'fim'; gr.appendChild(z); Z.aparecer(z, vista, function () { if (!z.parentNode) return; gr.removeChild(z); maisQ(pg); }); }
}
/* as duas contas. Letterboxd: só o nome de usuário, sem senha */
function telaLb(pg) { pg.innerHTML = topo('Letterboxd', true) + '<section class="servf lbf"></section><p class="credits">O Fêstiflix só lê a lista pública e não muda nada na sua conta. A leitura passa pelo letterboxd-stremio, um conector de código aberto que recebe apenas o nome de usuário. Sem ligação com o Letterboxd.</p>'; pintarLb(); }
function pintarLb() {
  var pg = paginas.letterboxd, cx = pg && $('.lbf', pg); if (!cx) return; if (!S.lbx) {
    if ($('#lbnome', cx)) return; cx.innerHTML = '<p>Traga a sua Watchlist, com tudo que você quer ver. O Fêstiflix separa o que dela já dá para assistir aqui e relê a lista sozinho.</p><input type="text" id="lbnome" placeholder="Nome de usuário ou link do perfil" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Nome de usuário do Letterboxd"><button class="botao forte" data-cine="ligarlb">Conectar</button><p class="dizs" role="status"></p><p class="passo">Não precisa de senha. A Watchlist precisa estar visível para todos no Letterboxd.</p>';
    $('#lbnome', cx).addEventListener('keydown', function (e) { if (e.key === 'Enter' && !Z.naTV) { e.preventDefault(); CL.ligarlb(); } }); return;
  }
  var g = QV[S.lbx]; trocarFolha(cx, '<h2>@' + esc(S.lbx) + '</h2><p>' + (lendoQ ? 'Lendo a sua lista.' : erroQ ? esc(erroQ) : g ? Z.conta(g.l.length, 'título', 'títulos') + ' na lista, lida ' + Z.hora(g.q) + '.' : '') + '</p><div class="botoes"><button class="botao forte" data-cine="verq">Ver a lista</button><button class="botao leve" data-cine="lerq">Atualizar</button><button class="botao leve" data-cine="tirarlb">Desconectar</button></div>');
}
/* troca o conteúdo só quando mudou, sem tirar o foco do botão em que a pessoa está */
function trocarFolha(cx, h) { if (cx._h === h && cx.firstChild) return; var b = cx.contains(document.activeElement) && document.activeElement.dataset.cine; cx._h = h; cx.innerHTML = h; if (b && (b = $('[data-cine="' + b + '"]', cx))) b.focus(); }
/* ---------- Filmow: a lista vem do botão dos favoritos (quero.js), por link ou colada. Fica na coleção fw, que viaja trancada com a sincronização, então basta trazer em um aparelho ---------- */
var chegouFw = null, casaFw = null, erroFw = '', fwC = {};
function listaFw() { var x = S.fwx && Z.colecao('fw').l[S.fwx]; if (!x) return []; if (!window.Quero) { Z.biblioteca('quero.js').then(function () { repintarQ(true); andarQuero(); }, function () {}); return []; } if (fwC.u !== S.fwx || fwC.q !== x.q) fwC = { u: S.fwx, q: x.q, l: window.Quero.abrirLista(x.id) }; return fwC.l; }
function contarFw(u) { var x = Z.colecao('fw').l[u]; return x ? x.id.split('\n').length : 0; }
function temLista() { return !!(S.lbx || S.fwx || Object.keys(S.lib).length || (S.conta && S.conta.lib || []).some(function (x) { return x.lib; })); }
function telaFw(pg) { pg.innerHTML = topo('Filmow', true) + '<section class="servf fwf"></section><p class="credits">O botão roda no seu navegador e lê só a lista Quero ver do perfil que estiver aberto. Nada é enviado para outro lugar, e a sua conta não muda. Sem ligação com o Filmow.</p>'; pintarFw(); }
function pintarFw() {
  var pg = paginas.filmow, cx = pg && $('.fwf', pg), us, h = '', ua = navigator.userAgent, modo = Z.naTV ? 'tv' : /iPhone|iPad|iPod/.test(ua) || Z.iphone ? 'ios' : /Android/.test(ua) ? 'android' : window.FestiflixPC || /Electron/.test(ua) ? 'app' : 'pc'; if (!cx) return;
  if (casaFw) { var b = $('.barraq i', cx); if (b) { b.style.width = casaFw.p + '%'; return; } return trocarFolha(cx, '<h2>Achando os seus filmes</h2><p>' + Z.conta(casaFw.t, 'título', 'títulos') + ' de @' + esc(casaFw.u) + '. Deixe o Fêstiflix aberto, leva cerca de um minuto.</p><div class="barraq"><i style="width:' + casaFw.p + '%"></i></div>'); }
  if (chegouFw) return trocarFolha(cx, '<h2>Sua lista chegou</h2><p>' + Z.conta(chegouFw.l.length, 'título', 'títulos') + ' que @' + esc(chegouFw.u) + ' quer ver.</p><div class="botoes"><button class="botao forte" data-cine="usarfw">Usar esta lista</button><button class="botao leve" data-cine="largarfw">Descartar</button></div>');
  if (S.fwx) { var x = Z.colecao('fw').l[S.fwx]; return trocarFolha(cx, '<h2>@' + esc(S.fwx) + '</h2><p>' + (x ? Z.conta(contarFw(S.fwx), 'título', 'títulos') + ' na lista, trazida ' + Z.hora(x.q) + '.' : 'A lista foi apagada em outro aparelho.') + '</p>' + (erroFw ? '<p class="dizs">' + esc(erroFw) + '</p>' : '') + '<p class="passo">Para atualizar, ' + (modo === 'tv' ? 'use o botão dos favoritos de novo no computador ou no celular.' : 'abra o Filmow e toque de novo no botão que você guardou nos favoritos.') + '</p><div class="botoes"><button class="botao forte" data-cine="verq">Ver a lista</button>' + (modo === 'tv' || modo === 'pc' ? '' : '<button class="botao leve" data-cine="colarfw">Colar a lista nova</button>') + '<button class="botao leve" data-cine="tirarfw">Desconectar</button></div><textarea id="colafw" hidden placeholder="Cole aqui" aria-label="Lista copiada do Filmow"></textarea>'); }
  us = Object.keys(Z.colecao('fw').l); if (us.length) h += '<h2>' + (modo === 'tv' ? 'Qual é a sua lista?' : 'Trazida em outro aparelho') + '</h2><div class="botoes">' + us.map(function (u) { return '<button class="botao forte" data-cine="pegarfw" data-k="' + esc(u) + '">Usar a lista de @' + esc(u) + '</button>'; }).join('') + '</div>'; if (us.length && modo !== 'tv') h += '<h2 class="outrafw">Trazer outra</h2>';
  function passos(l) { return '<ol class="passosq">' + l.map(function (p) { return '<li><div>' + p + '</div></li>'; }).join('') + '</ol>'; } var copia = 'Copie o botão do Fêstiflix.<button class="botao forte" data-cine="copiarfw">Copiar</button>', cola = 'Quando ele terminar, toque em <b>Copiar a lista</b>, volte aqui e cole.<button class="botao forte" data-cine="colarfw">Colar a lista</button>', facil = '<p>O Filmow não deixa outros sites lerem a sua lista, então quem lê é o seu navegador, com um botão guardado nos favoritos.</p>';
  if (modo === 'tv') h += us.length ? '' : '<p>' + ('Traga a lista pelo computador ou pelo celular, em Configurações, Filmes e séries, Filmow. Com o Meu código ou com Sincronizar ligado, ela aparece aqui.') + '</p>';
  else if (modo === 'pc') h += facil + passos(['Arraste este botão para a barra de favoritos do navegador.<a class="botao forte arrasta" draggable="true" href="#">Trazer do Filmow</a><small>A barra não aparece? Aperte Ctrl + Shift + B. No Mac, ⌘ + Shift + B.</small>', 'Abra o seu perfil no Filmow.<button class="botao leve" data-cine="abrirfw">Abrir o Filmow</button>', 'Com o Filmow aberto, clique no botão que você arrastou. Ele lê a lista e mostra <b>Enviar para o Fêstiflix</b>.']);
  else if (modo === 'app') h += facil + passos([copia, 'No seu navegador, crie um favorito chamado <b>Filmow</b> e, no lugar do endereço, cole o que você copiou.', 'Abra o seu perfil no filmow.com e clique nesse favorito.', cola]);
  else h += '<p class="facilq">No computador é mais fácil, é só arrastar um botão. Com o Meu código ou com Sincronizar ligado, a lista chega aqui sozinha.</p>' + facil + passos(modo === 'ios' ? [copia, 'No Safari, abra qualquer página, toque em <b>Compartilhar</b> e em <b>Adicionar aos Favoritos</b>. Dê o nome <b>Filmow</b>.', 'Abra os Favoritos, toque em <b>Editar</b> e escolha o Filmow. Apague o endereço e cole o que você copiou.', 'Ainda no Safari, abra o seu perfil no filmow.com e toque no favorito Filmow.', cola] : [copia, 'No Chrome, salve qualquer página nos favoritos. Edite esse favorito: no nome, escreva <b>Filmow</b>; no endereço, cole o que você copiou.', 'Abra o seu perfil no filmow.com. Toque na barra de endereço, escreva <b>Filmow</b> e toque no favorito que aparece com a estrela.', cola]);
  h += (erroFw ? '<p class="dizs">' + esc(erroFw) + '</p>' : '') + (modo === 'tv' || modo === 'pc' ? '' : '<textarea id="colafw" hidden placeholder="Cole aqui" aria-label="Lista copiada do Filmow"></textarea>'); trocarFolha(cx, h);
  var a = $('.arrasta', cx); if (a && !a._ok) { a._ok = true; Z.biblioteca('quero.js').then(function () { a.href = window.Quero.botaoFilmow(SITEFW); }); a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); Z.recado('Arraste este botão para a barra de favoritos', 4000); }); }
}
var SITEFW = document.baseURI.split('#')[0].split('?')[0].replace(/index\.html$/, '');
function receberFw(t, direto) {
  return Z.biblioteca('quero.js').then(function () { var d = window.Quero.deFilmow(t); erroFw = d && d.l.length ? '' : 'O que foi copiado não é a lista do Filmow. Toque no favorito com o Filmow aberto e depois em Copiar a lista.'; chegouFw = d && d.l.length ? d : null; if (chegouFw && direto) usarFw(); else pintarFw(); return !erroFw; }, function () { erroFw = 'Não carregou. Confira a internet.'; pintarFw(); });
}
function usarFw() {
  var d = chegouFw, con = guardado2('zapeia-fwid'), q = 0; if (!d || casaFw) return; chegouFw = null; erroFw = ''; casaFw = { u: d.u, t: d.l.length, p: 2 }; pintarFw();
  window.Quero.casarFilmow(d.l, con, function (x) { casaFw.p = Math.round(2 + x * 96); if (Date.now() - q > 400) { q = Date.now(); pintarFw(); } }).then(function (l) {
    casaFw = null; if (!l.some(function (x) { return !x.k; }) && l.length > 3) throw 0; guardar2('zapeia-fwid', con); Z.anotar('fw', d.u, { n: d.u, id: window.Quero.guardarLista(l) }); S.fwx = d.u; feitosQ = 0; salvar(); velho = 'tudo'; pintarFw(); Z.recado(Z.conta(l.length, 'título', 'títulos') + ' na sua lista', 4000); if (aqui === 'filmow') CL.verq();
  }).catch(function () { casaFw = null; erroFw = 'Não deu para achar os filmes agora. Confira a internet e tente de novo.'; chegouFw = d; pintarFw(); });
}
window.addEventListener('keydown', function () { teclou = Date.now(); }, true);
document.addEventListener('visibilitychange', function () { if (!document.hidden && temLista() && vista && vista.classList.contains('viva')) { lerQuero(); andarQuero(); } });
function comBusca() { var l = []; ativos().forEach(function (a) { a.m.catalogs.forEach(function (c) { var s = extra(c, 'search'); if (!s || P.ehDeTV(c) || extras(c).some(function (e) { return e.isRequired && e.name !== 'search'; })) return; l.push({ a: a, c: c }); }); }); return l; }
function livresCom(lv, q) { var qs = semAcento(q); return lv.filter(function (x) { return semAcento(x.n).indexOf(qs) >= 0 || (qs.length > 4 && semAcento(x.d).indexOf(qs) >= 0); }).sort(function (a, b) { return !a.y - !b.y; }); }
/* a busca do menu, na TV e no computador: uma fileira de filmes, uma de séries e a dos grátis, dentro de cx. veio(n) a cada resposta, fim(n) quando todos os addons responderam.
   Devolve a função que cancela, para a próxima letra não misturar com a anterior */
function buscarEm(q, cx, veio, fim) {
  var vale = true, achou = 0, filas = {}; if (!vista) { vista = Z.criarVista('cinema'); vista.classList.add('cine'); vista.addEventListener('error', capaQuebrada, true); }
  if (naBusca !== cx) { naBusca = cx; cx.addEventListener('error', capaQuebrada, true); } cx.innerHTML = ''; ['movie', 'series'].forEach(fila);
  function fila(tp) {
    var s = estante(cx, maiuscula(nomeTipo(tp, true)), ''), d; s._o = tp === 'movie' ? 0 : tp === 'series' ? 1 : 2; d = $$('.estante', cx).filter(function (x) { return x._o > s._o; })[0]; if (d) cx.insertBefore(s, d);
    Z.comSetas($('.fileira', s)); return (filas[tp] = { s: s, f: $('.fileira', s), l: [], tem: {} });
  }
  function chegou(tp, ms) {
    var x = filas[tp] || fila(tp), novos = ms.filter(function (m) { return x.tem[m.id] ? false : (x.tem[m.id] = 1); }).slice(0, 40 - x.l.length); if (!novos.length) return;
    var ja = x.l.length, cheia = ja && !x.f._mais; Array.prototype.push.apply(x.l, novos); achou += novos.length; x.f.removeAttribute('aria-busy');
    if (!ja) Z.aosPoucos(x.f, x.l, function (m) { return htmlPoster(m); }, '', function () { olharNotas(x.f); }); else if (cheia) x.f.insertAdjacentHTML('beforeend', novos.map(function (m) { return htmlPoster(m); }).join(''));
    emPortugues(novos); olharNotas(x.f); veio(achou);
  }
  preparar().then(function () {
    if (!vale) return; var l = comBusca().slice(0, 24), falta = l.length + 1, pend = {};
    function menos(tp) { if (!vale) return; if (tp && !--pend[tp] && filas[tp] && !filas[tp].l.length) cx.removeChild(filas[tp].s); if (!--falta) { Object.keys(filas).forEach(function (k) { if (!filas[k].l.length && cx.contains(filas[k].s)) cx.removeChild(filas[k].s); }); fim(achou); } }
    l.forEach(function (k) { pend[k.c.type] = (pend[k.c.type] || 0) + 1; });
    l.forEach(function (k) { pedirCatalogo(k, '', 0, q).catch(function () { return []; }).then(function (ms) { if (!vale) return; if (ms.length) chegou(k.c.type, ms); menos(k.c.type); }); });
    livres().then(function (lv) {
      if (!vale) return; var ach = livresCom(lv, q).slice(0, 24), s; if (ach.length) { s = estante(cx, 'Grátis e legais', '', 'livres'); s._o = 9; var f = $('.fileira', s); f.removeAttribute('aria-busy'); Z.comSetas(f); Z.aosPoucos(f, ach, htmlLivre); achou += ach.length; veio(achou); } menos('');
    });
  });
  return function () { vale = false; };
}
function telaBuscar(pg) {
  pg.innerHTML = topo('Buscar', true) + '<div class="campo"><label class="busca">' + ico('lupa') + '<input type="search" id="buscacine" placeholder="Filme ou série" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Buscar filme ou série"></label></div><div class="achadosc"><p class="dicac">Vale o nome em português ou o original.</p></div>';
  var campo = $('input', pg), cx = $('.achadosc', pg), t, vez = 0;
  campo.addEventListener('input', function () { clearTimeout(t); t = setTimeout(ir2, 420); }); campo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(t); ir2(); campo.blur(); } }); campo.parentNode.addEventListener('focusin', function () { campo.parentNode.classList.add('focada'); }); campo.addEventListener('blur', function () { campo.parentNode.classList.remove('focada'); });
  if (!Z.naTV) campo.focus();
  function ir2() {
    var q = campo.value.trim(), eu = ++vez; if (q.length < 2) { cx.innerHTML = '<p class="dicac">Vale o nome em português ou o original.</p>'; return; }
    preparar().then(function () {
      var l = comBusca();
      cx.innerHTML = '<div class="vazio espera">Procurando</div>'; var falta = l.length, achou = 0, por = {}; if (!falta) cx.innerHTML = '<div class="vazio"><strong>Nenhum addon seu tem busca.</strong></div>';
      livres().then(function (lv) {
        var ach = livresCom(lv, q).slice(0, 12); if (eu !== vez || !ach.length) return; achou += ach.length; var v0 = $('.vazio:not(.espera)', cx); if (v0) cx.removeChild(v0);
        var s = document.createElement('section'); s.className = 'achouc'; s._o = -1; s.innerHTML = '<h2>Grátis e legais</h2><div class="gradel">' + ach.map(htmlLivre).join('') + '</div>'; cx.insertBefore(s, cx.firstChild);
      });
      l.slice(0, 24).forEach(function (k) {
        pedirCatalogo(k, '', 0, q).catch(function () { return []; }).then(function (ms) {
          if (eu !== vez) return; falta--; var e = $('.espera', cx); ms = ms.filter(function (m) { var i = m.t + m.id; return por[i] ? false : (por[i] = 1); });
          if (ms.length) { if (e) cx.removeChild(e); achou += ms.length; var ordem = k.c.type === 'movie' ? 0 : k.c.type === 'series' ? 1 : 2, s = document.createElement('section'); s.className = 'achouc'; s._o = ordem; s.innerHTML = '<h2>' + esc(maiuscula(nomeTipo(k.c.type, true)) + (k.a.m.id === 'com.linvo.cinemeta' ? '' : ', ' + k.a.m.name)) + '</h2><div class="gradec">' + ms.slice(0, 30).map(htmlPoster).join('') + '</div>'; var d = $$('.achouc', cx).filter(function (x) { return x._o > ordem; })[0]; cx.insertBefore(s, d || null); emPortugues(ms.slice(0, 30)); olharNotas(s); }
          if (!falta && !achou) cx.innerHTML = '<div class="vazio"><strong>Nada com esse nome.</strong>Confira a grafia ou tente o título original.</div>';
        });
      }); falta = Math.min(l.length, 24);
    });
  }
}

/* ---------- ficha do filme ou da série ---------- */
function videosDe(m) { return (m.videos || []).filter(function (v) { return v && v.id; }).map(function (v) { var e = epDoId(v.id); return { v: String(v.id), n: String(v.name || v.title || ''), s: v.season === undefined ? e ? e[0] : 1 : +v.season, e: v.episode || v.number || (e ? e[1] : 0), q: Date.parse(v.released || v.firstAired || '') || 0, th: limpaImg(v.thumbnail), d: String(v.overview || v.description || ''), st: v.streams }; }).sort(function (a, b) { return (a.s || 999) - (b.s || 999) || a.e - b.e || a.q - b.q; }); }
function objeto(m, t, id, vs, v) {
  var o = { id: id, t: t, n: m.name, p: limpaImg(m.poster), f: limpaImg(m.background), l: limpaImg(m.logo), v: v, ep: null }, i; if (!vs.length) return o;
  for (i = 0; i < vs.length; i++) if (vs[i].v === v) { o.ep = t === 'movie' ? null : [vs[i].s, vs[i].e]; o.en = vs[i].n; var px = vs[i + 1]; if (px && px.s && (!px.q || px.q < Date.now())) o.prox = { v: px.v, ep: [px.s, px.e], n: px.n }; } return o;
}
/* o episódio da vez: o que ficou no meio, o seguinte ao último visto, ou o primeiro */
function tirarVisto(id, nome, depois) {
  Z.escolher('Tirar ' + (nome || 'este título') + ' de Continuar assistindo?', [[1, 'Tirar'], [0, 'Manter']], null, function (sim) {
    if (!sim) return; var q = Date.now(); emCurso().forEach(function (x) { if (x.id === id) q = Math.max(q, x.q); }); S.oculto[id] = q; salvar(); Z.mexeuPerfil(); velho = velho || 'linhas'; depois(); Z.recado('Tirado de Continuar assistindo');
  });
}
/* o X do cartão fica dentro do botão que abre o título: pega o toque antes dele */
document.addEventListener('click', function (e) {
  var x = e.target.closest && e.target.closest('.tirax'), b = x && x.closest('.cont'); if (!b) return; e.preventDefault(); e.stopPropagation(); var nome = $('.nome', b).textContent;
  tirarVisto(b.dataset.id, nome, function () { if (aqui === 'inicio' && paginas.inicio) { linhasDaPessoa(paginas.inicio); velho = ''; } });
}, true);
function daVez(vs, id) {
  var c = emCurso().filter(function (x) { return x.id === id; })[0], l = vs.filter(function (v) { return v.s > 0 && (!v.q || v.q < Date.now()); }), i; if (c) for (i = 0; i < vs.length; i++) if (vs[i].v === c.v) return vs[i];
  for (i = l.length - 1; i >= 0; i--) { var p = S.prog[l[i].v]; if (p && p.ok) return l[i + 1] || l[i]; } return l[0] || vs[0];
}
function tempo(s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
function telaTitulo(pg, t, id) {
  var eu = pg._vez = (pg._vez || 0) + 1; if (!pg._cheia) pg.innerHTML = '<header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header><div class="vazio espera">Abrindo</div>';
  preparar().then(function () { return pedirFicha(t, id); }).then(function (m) {
    if (eu !== pg._vez) return; var sv0 = (vistosMeta[t + '|' + id] || {}).sv, l = leve(m, t); l.id = id; l.t = t; if (sv0) l.sv = sv0; if (!l.n) l.n = m.name; var vs = videosDe(m), serie = vs.length > 1 || (t !== 'movie' && vs.length > 0), da = serie ? daVez(vs, id) : null, vid = serie ? da && da.v : vs.length === 1 && t !== 'movie' ? vs[0].v : m.behaviorHints && m.behaviorHints.defaultVideoId || (vs[0] && vs[0].v) || id, p = vid && parou(vid), n = nomeBR(l), tr = (m.trailers || []).filter(function (x) { return x && x.source; })[0] || ((m.trailerStreams || [])[0] && { source: m.trailerStreams[0].ytId }), dur = m.runtime ? String(m.runtime).replace(/^(\d+) ?min$/, function (_, x) { return x >= 60 ? Math.floor(x / 60) + 'h' + (x % 60 ? (x % 60 < 10 ? '0' : '') + x % 60 : '') : x + ' min'; }) : '';
    pg._m = m; pg._vs = vs; pg._l = l; var rot = p && p.o > 30 && !p.ok ? 'Continuar' + (serie ? ' T' + da.s + ' E' + da.e : ' de ' + tempo(p.o)) : serie && da ? 'Assistir T' + da.s + ' E' + da.e : 'Assistir';
    pg.innerHTML = '<div class="fundot">' + (l.f ? '<img src="' + esc(l.f) + '" alt="" decoding="async" referrerpolicy="no-referrer">' : '') + '</div><header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header><div class="fichac"><h1' + (l.l ? ' class="escondido"' : '') + '>' + esc(n) + '</h1>' + (l.l ? '<img class="logotipo" src="' + esc(l.l) + '" alt="' + esc(n) + '" decoding="async" referrerpolicy="no-referrer">' : '') + '<p class="embr"' + (l.l && n !== l.n ? '' : ' hidden') + '>' + esc(n) + '</p><p class="dados">' + dados(l, dur) + '</p><div class="placar" data-id="' + esc(id) + '" data-t="' + esc(t) + '">' + htmlPlacar(id, l.r, t) + '</div><div class="fezona" data-fe="' + esc(id) + '">' + htmlFeGrande(id) + '</div>' +
      '<div class="botoes">' + (vid ? '<button class="botao forte" data-cine="fontes" data-v="' + esc(vid) + '">' + ico('toca') + rot + '</button>' : '') + (tr ? '<button class="botao leve" data-cine="trailer" data-k="' + esc(tr.source) + '">' + ico('trailer') + 'Trailer</button>' : '') + '<button class="botao leve guarda" data-cine="guardar" aria-pressed="' + !!ondeEsta(id) + '">' + rotuloQ(id) + '</button>' + (emCurso().some(function (x) { return x.id === id; }) ? '<button class="botao leve tirav" data-cine="tiravisto">' + ico('xis') + 'Tirar de Continuar assistindo</button>' : '') + '</div><div class="oficiais"></div></div>' +
      '<div class="sobre"><section class="sinopsec"><h2>Sinopse</h2><div class="textos"></div></section>' + fatos(m, l, serie, dur) + '</div>' + (serie ? '<div class="epis"></div>' : '');
    pintarOficiais(pg, l.sv, m, l); if (ehPortugues(l.d)) sinopse(pg, l.d); else sinopse(pg, 'Buscando a sinopse em português.', '', '', true); if (vid && !(vs.length && da && da.q > Date.now())) setTimeout(function () { if (eu === pg._vez && pg.classList.contains('ativa')) pedirFontes(t, vid, da && da.st || m.streams || [], function () {}); }, 500);
    pg._tv = undefined; if (serie) temporada(pg, da ? da.s : vs[0].s);
    if (Z.corpo.classList.contains('teclado') && !pg.contains(document.activeElement) && pg.classList.contains('ativa')) Z.focar($('.fichac .botao', pg), true);
    pedirNotas(id, t, true); pg._tm = false; var tmJa = fichaTm(t, id).then(function (d) { if (d && eu === pg._vez) pintarTm(pg, d, l, t, id, !!tr); return d; }, function () { return null; }), nomesJa = emPortugues([l]);
    if (serie) tmJa.then(function (d) { if (eu !== pg._vez) return; pg._tv = d && d.id || 0; episodiosBR(pg); });
    /* sinopse sempre em português do Brasil: a do TMDB de quem tem a chave, a guardada no site, a do addon se já vier em português, a traduzida e, por último, o resumo da Wikipédia */
    sinopseGuardada(id).then(function (s) {
      if (eu !== pg._vez || pg._tm) return; if (s || ehPortugues(l.d)) return sinopse(pg, s || l.d);
      return tmJa.then(function () { if (eu !== pg._vez || pg._tm) return; return traduzir([l.d]).then(function (r) { if (eu !== pg._vez || pg._tm) return; if (r[0]) return sinopse(pg, r[0], '', l.d);
        return nomesJa.then(function () { return m._de === 'com.linvo.cinemeta' ? resumoBR(id) : null; }).then(function (w) { if (eu !== pg._vez || pg._tm) return; if (w) sinopse(pg, w.t.length > 700 ? w.t.slice(0, w.t.lastIndexOf('.', 700) + 1 || 700) : w.t, w.u); else sinopse(pg, l.d ? 'A sinopse em português não veio agora. Tente de novo daqui a pouco.' : '', '', l.d, true); }); }); });
    }).catch(nada);
    nomesJa.then(function () {
      if (eu !== pg._vez) return; pintarNotas(id); var x = nomeBR(l); if (x !== l.n) pintarOficiais(pg, l.sv, m, l); if (x !== l.n) { $('h1', pg).textContent = x; if (l.l) { $('.embr', pg).textContent = x; $('.embr', pg).hidden = false; } }
    });
  }).catch(function () { if (eu === pg._vez) { pg._cheia = false; pg.innerHTML = topo('', true) + '<div class="vazio"><strong>A ficha não abriu.</strong>Confira a internet e tente de novo.<br><button class="botao leve" data-cine="denovo">Tentar de novo</button></div>'; } });
}
/* sinopse com letra de leitura; texto comprido abre com um toque */
function sinopse(pg, texto, fonte, original, aviso) {
  var c = $('.textos', pg); if (!c) return; if (!texto) { $('.sinopsec', pg).hidden = true; return; } $('.sinopsec', pg).hidden = false;
  c.innerHTML = '<p class="sinopse curta' + (aviso ? ' semtexto' : '') + '">' + esc(texto) + '</p><div class="depois"><button data-cine="lertudo" hidden>Ler tudo</button>' + (original ? '<button data-cine="original">Ver a original</button>' : '') + (fonte ? '<a href="' + esc(fonte) + '" target="_blank" rel="noopener">Texto da Wikipédia</a>' : '') + '</div>';
  pg._textos = [texto, original, fonte]; var p = $('.sinopse', c); if (p.scrollHeight > p.clientHeight + 6) $('[data-cine=lertudo]', c).hidden = false; else p.classList.remove('curta');
}
/* ---------- português do Brasil ---------- */
var PALAVRAS_PT = /^(de|que|um|uma|do|da|em|para|com|não|seu|sua|os|as|ao|à|é|e|se|por|mas|dos|das|no|na|quando|mais|ele|ela)$/, OUTRAS_LINGUAS = /^(the|of|and|to|is|his|her|with|for|that|on|el|los|las|una|y|su|con|der|die|und|le|les|des|et|het|een|van)$/;
function ehPortugues(t) { var w = String(t || '').toLowerCase().match(/[a-zà-ú]+/g) || [], a = 0, b = 0; w.forEach(function (x) { if (PALAVRAS_PT.test(x)) a++; else if (OUTRAS_LINGUAS.test(x)) b++; }); return a > b && a >= w.length * .08; }
/* as que scripts/destaques.py guardou, em cem arquivos pequenos: só vem o do título aberto */
function sinopseGuardada(id) { if (!/^tt\d+$/.test(id)) return Promise.resolve(''); return pegar(new URL('dados/sinopses/' + id.slice(-2) + '.json', document.baseURI).href, 6000).then(function (d) { return String(d && d[id] || ''); }, function () { return ''; }); }
/* o que já foi traduzido fica no aparelho. A chave é o próprio texto, resumido num número */
var traduzidos = {}; try { traduzidos = JSON.parse(localStorage.getItem('zapeia-traducoes') || '{}'); } catch (e) {}
function marcaDe(t) { var h = 5381, i; for (i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + t.length.toString(36); }
/* devolve as traduções na mesma ordem, com '' no que não deu. Primeiro a ponte da pessoa; sem ela, um tradutor público que tem limite por dia, então só para textos soltos */
function traduzir(ts) {
  ts = ts.map(function (t) { return String(t || '').trim().slice(0, 2000); }); var falta = ts.filter(function (t, i) { return t && !ehPortugues(t) && !traduzidos[marcaDe(t)] && ts.indexOf(t) === i; }), g = Z.guardado.ponte;
  function pronto() { return ts.map(function (t) { return !t ? '' : ehPortugues(t) ? t : traduzidos[marcaDe(t)] || ''; }); }
  function guarda(l, r) { l.forEach(function (t, i) { var x = String(r[i] || '').trim(); if (x) traduzidos[marcaDe(t)] = x; }); var ks = Object.keys(traduzidos); if (ks.length > 600) ks.slice(0, 200).forEach(function (k) { delete traduzidos[k]; }); try { localStorage.setItem('zapeia-traducoes', JSON.stringify(traduzidos)); } catch (e) {} }
  if (!falta.length) return Promise.resolve(pronto());
  return (g ? Z.noMaximo(fetch(g.u + '/' + encodeURIComponent(g.s) + '/traduzir', { method: 'POST', credentials: 'omit', body: JSON.stringify({ t: falta.slice(0, 20) }) }), 30000).then(function (r) { if (!r || !r.ok) throw new Error('ponte'); return r.json(); }).then(function (d) { guarda(falta.slice(0, 20), d && d.t || []); }) : Promise.reject(new Error('sem ponte'))).catch(nada).then(function () {
    var resta = falta.filter(function (t) { return !traduzidos[marcaDe(t)]; }); if (!resta.length || falta.length > 2) return pronto();
    return Promise.all(resta.map(tradutorPublico)).then(function (r) { guarda(resta, r); return pronto(); });
  });
}
/* o MyMemory aceita até 500 letras por vez: vai frase por frase */
function tradutorPublico(t) {
  var ps = [], a = ''; (t.match(/[^.!?]+[.!?]*\s*/g) || [t]).forEach(function (f) { if (a && (a + f).length > 420) { ps.push(a); a = ''; } a += f; }); if (a) ps.push(a);
  return Promise.all(ps.map(function (p) { return P.pegar('https://api.mymemory.translated.net/get?langpair=' + encodeURIComponent('en|pt-BR') + '&q=' + encodeURIComponent(p.trim().slice(0, 480)), 12000).then(function (d) { var x = d && +d.responseStatus === 200 && d.responseData && d.responseData.translatedText; if (!x || /MYMEMORY WARNING/i.test(x)) throw new Error('limite'); var d = document.createElement('textarea'); d.innerHTML = x; return d.value; }); })).then(function (r) { return r.join(' '); }, function () { return ''; });
}
/* episódios: resumo em outra língua não aparece. O do TMDB, de quem tem a chave, ou a tradução entra no lugar, de dez em dez, conforme a pessoa desce */
function episodiosBR(pg) {
  var bs = $$('.epi .res[data-o]', pg), s = pg._s, tv = pg._tv; if (tv === undefined || !bs.length) return; function vale(b) { return pg._s === s && document.contains(b); } function poe(b, t) { if (!t || !vale(b)) return; b.textContent = t; b.hidden = false; b.removeAttribute('data-o'); }
  (tv ? tm('tv/' + tv + '/season/' + s).then(function (d) { var por = {}; (d.episodes || []).forEach(function (e) { por[e.episode_number] = e.overview; }); bs.forEach(function (b) { poe(b, por[b.dataset.e]); }); }, nada) : Promise.resolve()).then(function () {
    var l = bs.filter(function (b) { return vale(b) && b.hasAttribute('data-o') && !b._indo; }), i; l.forEach(function (b) { b._indo = true; });
    for (i = 0; i < l.length; i += 10) (function (g) { Z.aparecer(g[0].closest('.epi'), vista, function () { if (!vale(g[0])) return; traduzir(g.map(function (b) { return b.getAttribute('data-o'); })).then(function (r) { g.forEach(function (b, j) { b._indo = false; poe(b, r[j]); }); }); }); })(l.slice(i, i + 10));
  });
}
var PAISES = {}; 'United States:US|USA:US|United Kingdom:GB|UK:GB|Canada:CA|Germany:DE|West Germany:DE|East Germany:DE|France:FR|Spain:ES|Australia:AU|New Zealand:NZ|Japan:JP|Italy:IT|Poland:PL|Hungary:HU|China:CN|South Korea:KR|Austria:AT|Norway:NO|Mexico:MX|Ireland:IE|Finland:FI|Hong Kong:HK|Czech Republic:CZ|Czechia:CZ|Iceland:IS|United Arab Emirates:AE|Jordan:JO|Romania:RO|Denmark:DK|Sweden:SE|Cambodia:KH|Switzerland:CH|Malta:MT|Morocco:MA|Brazil:BR|Israel:IL|Belgium:BE|Netherlands:NL|Portugal:PT|Argentina:AR|Chile:CL|Colombia:CO|Peru:PE|Uruguay:UY|Cuba:CU|Venezuela:VE|Bolivia:BO|Ecuador:EC|Paraguay:PY|India:IN|Russia:RU|Soviet Union:RU|Ukraine:UA|Turkey:TR|Türkiye:TR|Greece:GR|Taiwan:TW|Thailand:TH|Vietnam:VN|Philippines:PH|Indonesia:ID|Malaysia:MY|Singapore:SG|South Africa:ZA|Nigeria:NG|Egypt:EG|Iran:IR|Lebanon:LB|Saudi Arabia:SA|Qatar:QA|Luxembourg:LU|Croatia:HR|Serbia:RS|Bulgaria:BG|Slovakia:SK|Slovenia:SI|Estonia:EE|Latvia:LV|Lithuania:LT|Dominican Republic:DO|Puerto Rico:PR|Costa Rica:CR|Panama:PA|Kenya:KE|Tunisia:TN|Algeria:DZ|Georgia:GE|Kazakhstan:KZ|Pakistan:PK|Bangladesh:BD|Cyprus:CY'.split('|').forEach(function (x) { x = x.split(':'); PAISES[x[0]] = x[1]; });
function semCodigo(t) { return String(t).replace(/&apos;|&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
function lista(x) { return [].concat(x || []).map(function (y) { return semCodigo(y && y.name || y).trim(); }).filter(Boolean); }
function premios(a) {
  a = String(a || ''); var r = [], v = a.match(/Won (\d+) ([^.]+)\./i), i = a.match(/Nominated for (\d+) ([^.]+)\./i), w = a.match(/(\d+) wins?/i), n = a.match(/(\d+) nominations?/i); function nome(x, q) { return x.trim().replace(/^Primetime Emmys?$/i, +q === 1 ? 'Emmy' : 'Emmys'); }
  if (v) r.push('Venceu ' + v[1] + ' ' + nome(v[2], v[1])); if (i) r.push('Indicado a ' + i[1] + ' ' + nome(i[2], i[1])); var t = [w && Z.conta(+w[1], 'prêmio', 'prêmios'), n && Z.conta(+n[1], 'indicação', 'indicações')].filter(Boolean).join(' e '); if (t) r.push(r.length ? 'Ao todo, ' + t : t); return r.join('. ');
}
/* os dados do título: direção, ano e país primeiro */
function fatos(m, l, serie, dur) {
  var dir = lista(m.director), rot = lista(m.writer), elenco = lista(m.cast), ano = String(m.year || m.releaseInfo || '').replace(/[–-]$/, ' até hoje').replace('–', ' a '), ps = lista(String(m.country || '').split(',')), lanc = Date.parse(m.released || ''), f = [];
  if (dir.length) f.push(['Direção', esc(dir.slice(0, 3).join(', '))]); if (ano) f.push([serie ? 'Exibição' : 'Ano de produção', esc(ano)]);
  if (ps.length) f.push([ps.length > 1 ? 'Países' : 'País', ps.slice(0, 5).map(function (p) { var c = PAISES[p]; return '<span class="paisc">' + (c ? Z.bandeira(c) : '') + esc(c ? p === 'Soviet Union' ? 'União Soviética' : Z.nomePais(c) || p : p) + '</span>'; }).join('')]);
  if (dur) f.push([serie ? 'Duração do episódio' : 'Duração', esc(dur)]); if (l.g.length) f.push([l.g.length > 1 ? 'Gêneros' : 'Gênero', esc(lista(m.genres || m.genre).slice(0, 4).map(pt).join(', '))]);
  if (!serie && lanc) f.push(['Estreia', new Date(lanc).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })]); if (serie && m.status) f.push(['Situação', m.status === 'Ended' ? 'Encerrada' : m.status === 'Continuing' ? 'Ainda em produção' : esc(m.status)]);
  if (rot.length) f.push(['Roteiro', esc(rot.slice(0, 3).join(', '))]); if (elenco.length) f.push(['Elenco', esc(elenco.slice(0, 6).join(', ')), 1]); var pr = premios(m.awards); if (pr) f.push(['Prêmios', esc(pr), 1]);
  return f.length ? '<section class="fatos"><h2>Ficha técnica</h2><dl>' + f.map(function (x) { return '<div' + (x[2] ? ' class="largo"' : '') + '><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl></section>' : '';
}
function temporada(pg, s) {
  var vs = pg._vs, ts = []; vs.forEach(function (v) { if (ts.indexOf(v.s) < 0) ts.push(v.s); }); var l = vs.filter(function (v) { return v.s === s; }), agora = Date.now(); pg._s = s;
  $('.epis', pg).innerHTML = (ts.length > 1 ? '<div class="filtros soltos">' + ts.map(function (x) { return '<button class="ficha' + (x === s ? ' sim' : '') + '" data-cine="temporada" data-k="' + x + '">' + (x ? 'Temporada ' + x : 'Especiais') + '</button>'; }).join('') + '</div>' : '') + l.map(function (v) {
    var p = parou(v.v), fut = v.q > agora; return '<button class="epi' + (p && p.ok ? ' visto' : '') + '" data-cine="fontes" data-v="' + esc(v.v) + '"' + (fut ? ' disabled' : '') + '><span class="foto">' + (v.th ? '<img src="' + esc(v.th) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + (p && p.ok ? '<i class="visto">' + ico('feito') + '</i>' : p && p.d && p.o ? '<i class="barra"><i style="width:' + Math.min(100, p.o / p.d * 100).toFixed(1) + '%"></i></i>' : '') + '</span><span class="txt"><b>' + (v.e ? v.e + '. ' : '') + esc(v.n || 'Episódio ' + v.e) + '</b><small>' + (v.q ? (fut ? 'Estreia em ' : '') + new Date(v.q).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : '') + '</small>' + (v.d ? ehPortugues(v.d) ? '<span class="res">' + esc(v.d) + '</span>' : '<span class="res" data-e="' + esc(v.e) + '" data-o="' + esc(v.d) + '" hidden></span>' : '') + '</span></button>'; }).join('');
  var f = $('.epis .ficha.sim', pg); if (f) f.parentNode.scrollLeft += f.getBoundingClientRect().left - f.parentNode.getBoundingClientRect().left - 80;
  episodiosBR(pg);
}

/* ---------- onde assistir: pergunta a todos os addons ao mesmo tempo ---------- */
/* addon ligado a um serviço de torrent manda link direto e marca no nome: [TB+] e ⚡ já estão prontos, [TB download], ⬇ e ⏳ ainda precisam baixar.
   Quem abre um que não está pronto recebe, no lugar do filme, um vídeo curto com um aviso em inglês */
var POR_BAIXAR = /\[[a-z.]{2,6}\s*(download|\u2b07|\u23f3)|\u2b07|\u23f3|\buncached\b/i, DE_SERVICO = /\[[a-z.]{2,6}\s*(\+|\u26a1)|\u26a1/i, TRACKERS = ['udp://tracker.opentrackr.org:1337/announce', 'udp://open.demonii.com:1337/announce', 'udp://open.stealth.si:80/announce', 'udp://tracker.torrent.eu.org:451/announce'];
function hashNoLink(u) { var m = u.match(/[\/=:]([0-9a-f]{40})(?=[\/?&#]|$)/i); return m ? m[1].toLowerCase() : ''; }
/* que áudio o arquivo tem. Dublado é quando o nome diz ou quando a bandeira ou a língua é a nossa e não se fala em legenda.
   "Dual" com outras línguas e sem a nossa (comum em anime e em filme indiano) não é português */
function ehDublado(tx) {
  if (/\bdublad[oa]|\bnacional\b/.test(tx)) return true; var nosso = /\ud83c\udde7\ud83c\uddf7|\ud83c\uddf5\ud83c\uddf9|\bpt[-_. ]?br\b|\bportugu[e\u00ea]s/.test(tx);
  if (/\bdual\b/.test(tx)) return nosso || !(/\ud83c[\udde6-\uddff]/.test(tx) || /\b(jpn?|jap|japanese|hindi|tamil|telugu|chinese|korean|latino|castellano|spanish|italian|french)\b/.test(tx));
  return nosso && !/legendad|\bleg\b|legenda|\bsubs?\b|subtitle|multi-?subs?/.test(tx);
}
/* gravado na sala de cinema: nunca entra no meio das outras qualidades */
var NA_SALA = /\b(hd-?)?cam(-?rip)?\b|\b(hd-?)?ts-?rip\b|\bhd-?t[sc]\b|\btele(sync|cine)\b/, COM_HDR = /\bhdr(10)?(\+|plus|\b)|\bdolby[ .]?vision\b|\b(dv|dovi|hlg)\b/;
function julgar(s, a) {
  var u = typeof s.url === 'string' && /^https?:\/\//i.test(s.url) ? s.url : '', h = s.behaviorHints || {}, nome = String(s.name || a.m.name || '').trim(), desc = String(s.description || s.title || '').trim(), tx = [nome, desc, h.filename || '', u.split(/[?#]/)[0].slice(-120)].join(' ').toLowerCase(), r = { s: s, a: a, nome: nome, desc: desc, tags: [], nota: 0, grupo: h.bingeGroup || '' };
  if (u) {
    r.hash = hashNoLink(u); r.arq = (u.split(/[?#]/)[0].match(/[^\/]+\.(mkv|mp4|m4v|avi|mov|ts|webm)$/i) || [''])[0]; try { r.arq = decodeURIComponent(r.arq); } catch (e) {} r.servico = !!r.hash || POR_BAIXAR.test(nome) || DE_SERVICO.test(nome) || /\/(resolve|playback)\//i.test(u);
    /* o que falta baixar vai pela TorBox da pessoa, que mostra a porcentagem e toca quando acaba. Sem ela, fica por último */
    if (POR_BAIXAR.test(nome)) { if (r.hash && nuvemPronta()) { r.link = u; u = ''; } else r.espera = true; }
    /* MKV da TorBox costuma vir com som que o navegador não toca. Pela conta da pessoa ele chega convertido, no áudio certo. As TVs abrem direto */
    else if (r.hash && nuvemPronta() && !Z.naTV && !PCF && /\[tb/i.test(nome) && /\.(mkv|avi)$/i.test(r.arq || h.filename || '') && !/\b(aac|opus)\b/.test(tx)) { r.link = u; u = ''; }
  }
  if (!u) { if (s.ytId) { r.tipo = 'yt'; r.nota = 5; } else if (s.externalUrl) { r.u = s.externalUrl; var dt = String(r.u).match(/^(?:stremio:\/\/\/?|https:\/\/(?:web|app)\.stremio\.com\/#\/|https:\/\/web\.strem\.io\/#\/)detail\/(movie|series)\/([^\/?#]+)/i); r.tipo = dt ? 'ficha' : 'fora'; if (dt) r.vai = [dt[1].toLowerCase(), decodeURIComponent(dt[2])]; } else r.tipo = /^[0-9a-f]{40}$/i.test(s.infoHash || r.hash || '') && nuvemPronta() ? 'nuvem' : s.infoHash || s.nzbUrl || s.sources ? 'torrent' : 'nada'; if (r.tipo !== 'nuvem') return r; }
  if (u) r.tipo = 'video'; r.u = u; var fim = (tx.match(/\.(m3u8|mp4|m4v|webm|mkv|avi|mov|ts)\b/g) || []).pop(); r.fim = fim ? fim.slice(1) : '';
  if (r.fim === 'm3u8') { r.nota += 30; r.tags.push('HLS'); } else if (/^(mp4|m4v|mov|webm)$/.test(r.fim)) { r.nota += 34; r.tags.push(r.fim.toUpperCase()); } else if (r.fim === 'mkv') { r.nota -= PCF ? 0 : !u ? 6 : Z.apple ? 90 : 12; r.tags.push('MKV'); r.duro = !!u && Z.apple; } else if (r.fim === 'avi') { r.nota -= u ? 90 : 20; r.tags.push('AVI'); r.duro = !!u; }
  if (/2160|4k|uhd/.test(tx)) { r.tags.push('4K'); r.nota += Z.cel() ? -8 : 6; } else if (/1080/.test(tx)) { r.tags.push('1080p'); r.nota += 12; } else if (/720/.test(tx)) { r.tags.push('720p'); r.nota += 8; } else if (/480|360/.test(tx)) r.tags.push(/480/.test(tx) ? '480p' : '360p');
  if (/hevc|x265|h\.?265/.test(tx)) { r.tags.push('HEVC'); if (!Z.tocaHevc()) { r.nota -= u ? 40 : 15; r.duro = !!u; } } if (/\bav1\b/.test(tx)) r.nota -= 10; var tq = [nome, desc, h.filename || '', r.arq || ''].join(' ').toLowerCase(); if (ehDublado(tq)) { r.tags.push('Dublado'); r.nota += /\bdublad|\bdual\b/.test(tq) ? 14 : 6; r.dual = /\bdual\b|multi[- ]?[a\u00e1]udio/.test(tq); } else if (/legendad/.test(tq)) { r.tags.push('Legendado'); r.queimada = r.tipo === 'video' && !r.hash && r.fim !== 'mkv'; } if (/\b(e?ac-?3|dts|truehd|atmos|ddp?5)/.test(tx) && !Z.apple && !(PCF && r.fim === 'mkv')) r.nota -= 8;
  if (h.notWebReady) r.nota -= 10; var ph = h.proxyHeaders && h.proxyHeaders.request; if (ph && Object.keys(ph).length && !(PCF && r.fim === 'mkv')) { r.nota -= 60; r.duro = true; } if (/^http:/i.test(u) && location.protocol === 'https:' && !/^http:\/\/(127\.0\.0\.1|localhost)/i.test(u)) { if (Z.guardado.ponte) { r.u = Z.pelaPonte(u); } else { r.u = u.replace(/^http:/i, 'https:'); r.nota -= 50; } }
  if (S.fonte && S.fonte.a === a.m.id && (!S.fonte.g || S.fonte.g === r.grupo)) r.nota += 20; if (r.espera) r.vivo = false;
  r.q = r.tags.filter(function (x) { return /^(4K|\d+p)$/.test(x); })[0] || ''; r.dub = r.tags.indexOf('Dublado') >= 0;
  r.cine = NA_SALA.test(tq); r.qk = r.cine ? 'cine' : r.q === '4K' ? (COM_HDR.test(tq) ? '4kh' : '4k') : r.q === '1080p' || /\b1440p?\b/.test(tq) ? '1080' : r.q === '720p' ? '720' : r.q || /\b(576p?|dvd-?(rip|scr)?)\b/.test(tq) ? '480' : 'auto'; r.srv = (r.u.match(/^https?:\/\/([^\/?#]+)/i) || [])[1] || ''; var hs = S.srv && S.srv[r.srv]; if (hs && Date.now() - hs[2] < 7 * 864e5) r.nota += Math.min(3, hs[0]) * 5 - Math.min(3, hs[1]) * 9; return r;
}
/* o que já tocou neste aparelho passa na frente; servidor que falhou vai para trás */
function anotarServidor(r, deu) { if (!r || !r.srv) return; var s = S.srv || (S.srv = {}), h = s[r.srv] || [0, 0, 0], ks = Object.keys(s); h = deu ? [Math.min(9, h[0] + 1), Math.max(0, h[1] - 1), Date.now()] : [Math.max(0, h[0] - 1), Math.min(9, h[1] + 1), Date.now()]; if (ks.length > 50) delete s[ks[0]]; s[r.srv] = h; salvar(); }
/* uma opção por addon e qualidade. Dentro dela, a melhor vai primeiro e as outras ficam de reserva */
function agrupar(l) {
  function tocou(r) { return r.vivo === true && r.tipo !== 'nuvem'; }   /* em nuvem, vivo só diz que está pronto na TorBox */
  var por = {}, gs = []; l.forEach(function (r) { var k = r.tipo === 'yt' ? 'yt' + r.s.ytId : [r.a.u || r.a.m.id, r.q, r.dub ? 1 : 0].join('|'); if (!por[k]) gs.push(por[k] = []); por[k].push(r); });
  gs.forEach(function (g) { var boas = g.filter(function (r) { return !r.duro && r.vivo !== false; }); g.sort(function (x, y) { return tocou(y) - tocou(x) || (x.vivo === false) - (y.vivo === false) || !!x.duro - !!y.duro || y.nota - x.nota; }); g.util = boas.length || g.length; g.nota = g[0].nota - (boas.length ? 0 : 60); });
  return gs.sort(function (x, y) { return y.nota - x.nota; });
}
/* as reservas de uma opção: o resto dela, depois o melhor das outras com o mesmo áudio e, por último, o que sobrar */
function reservas(gs, g) {
  function serve(r) { return !r.duro && (r.tipo === 'nuvem' ? r.vivo === true : r.tipo === 'video' && r.vivo !== false); } var l = g.slice(1).filter(serve).slice(0, 8);
  [true, false].forEach(function (igual) { gs.forEach(function (x) { if (x !== g && (x[0].dub === g[0].dub) === igual) l = l.concat(x.filter(serve).slice(0, 2)); }); }); return l.slice(0, 12);
}
function ehLista(r) { return r.fim === 'm3u8' || /\.m3u8(\?|$)|[?&]type=m3u8/i.test(r.u); }
/* pergunta se o vídeo abre, sem tocar: true, false ou null, quando não deu para saber */
var sondas = [];
function sondar(r, ms) {
  return new Promise(function (ok) {
    var v, t, x = { para: function () { acaba(null); } }; function acaba(s) { var i = sondas.indexOf(x); if (i < 0) return; sondas.splice(i, 1); clearTimeout(t); if (v) { v.onloadedmetadata = v.onerror = null; v.removeAttribute('src'); try { v.load(); } catch (e) {} if (v.parentNode) v.parentNode.removeChild(v); } ok(s); }
    sondas.push(x); t = setTimeout(function () { acaba(null); }, ms);
    if (ehLista(r) && !(Z.apple && Z.nativoHls)) { fetch(r.u, { credentials: 'omit' }).then(function (q) { return q.text().then(function (s) { acaba(q.ok && s.indexOf('#EXTM3U') >= 0); }); }).catch(function () { acaba(null); }); return; }
    v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; ['muted', 'playsinline', 'webkit-playsinline'].forEach(function (k) { v.setAttribute(k, ''); }); v.className = 'prova'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.onloadedmetadata = function () { acaba(!ehAviso(r, v)); }; v.onerror = function () { acaba(false); }; document.body.appendChild(v); v.src = r.u; v.load();
  });
}
/* abriu, mas é curto demais para ser um filme ou episódio: é o aviso do serviço */
function ehAviso(r, v) { return !!r && r.servico && r.tipo === 'video' && !r.daNuvem && !ehLista(r) && isFinite(v.duration) && v.duration > 0 && v.duration < 100; }
function pararSondas() { sondas.slice().forEach(function (x) { x.para(); }); }
/* enquanto a pessoa escolhe, o melhor arquivo de cada qualidade já é testado: o que não abre sai da frente antes do toque */
function adiantar(pg) {
  if (Z.naTV || (navigator.connection && navigator.connection.saveData)) return; var feitos = pg._adi = pg._adi || {}, au = pg._au, eu = pg._vez; if (feitos[au]) return; feitos[au] = true;
  var ks = Object.keys(pg._ops), b = pg._boa; ks.sort(function (x, y) { return (y === b) - (x === b); }); ks.slice(0, 3).forEach(function (k) { (function vai(n) {
    var r = (pg._todo[au] || {})[k]; r = r && r[0]; if (!r || n > 2 || r.tipo !== 'video' || r.duro || (PCF && r.fim === 'mkv') || r.vivo !== undefined || F.aberto || eu !== pg._vez || !pg.classList.contains('ativa')) return;
    r.vivo = null; sondar(r, 9000).then(function (s) {
      r.vivo = s; if (s !== false || F.aberto || eu !== pg._vez) return; if (r.hash && r.servico && nuvemPronta()) { r.tipo = 'nuvem'; r.link = r.u; r.u = ''; delete r.vivo; }   /* o addon disse que estava pronto e não estava: pergunta à TorBox */
      pintarFontes(pg, pg._todas, pg._falta, pg._total); vai(n + 1);
    });
  })(0); });
}
var fontesG = {};
function pedirFontes(t, vid, embutidas, aoChegar) {
  var k = t + '|' + vid, e = fontesG[k]; if (e && Date.now() - e.q < 3e5 && (e.falta || e.todas.length)) { if (e.falta) e.quem.push(aoChegar); return aoChegar(e.todas, e.falta, e.total); }
  var l = ativos().filter(function (a) { return P.atende(a.m, 'stream', t, vid); }); e = fontesG[k] = { q: Date.now(), falta: l.length, total: l.length, quem: [aoChegar], resp: [], todas: (embutidas || []).map(function (s) { return julgar(s, { m: { id: '', name: 'Addon' } }); }) };
  aoChegar(e.todas, e.falta, e.total); l.forEach(function (a) { P.pegar(P.rota(a.u, ['stream', t, vid]), 25000).then(function (d) { return d && d.streams || []; }, function () { return null; }).then(function (ss) { var c = { a: a, mudo: !ss, n: {} }; e.resp.push(c); (ss || []).slice(0, 300).forEach(function (s) { if (!s) return; var r = julgar(s, a); c.n[r.tipo] = (c.n[r.tipo] || 0) + 1; e.todas.push(r); }); e.falta--; e.quem.forEach(function (f) { f(e.todas, e.falta, e.total); }); }); });
}
function telaFontes(pg, t, id, vid) {
  var eu = pg._vez = (pg._vez || 0) + 1, volta = '<header class="alto claro">' + botaoR('volta', 'volta', 'Voltar') + '</header>'; pg._chave = t + '|' + vid; pg._mais = pg._au0 = pg._adi = pg._ht = pg._fa = pg._pt = undefined; pg._todas = []; pg._erroTb = ''; pg._desde = Date.now(); pg.innerHTML = volta + '<div class="vazio espera">Abrindo</div>';
  preparar().then(function () { return pedirFicha(t, id); }).catch(function () { return { name: '', videos: [] }; }).then(function (m) {
    if (eu !== pg._vez) return; var vs = videosDe(m), o = pg._o = objeto(m, t, id, vs, vid), v = vs.filter(function (x) { return x.v === vid; })[0], l = leve(m, t), n; l.id = id; n = m.name ? nomeBR(l) : 'Assistir';
    pg._pt = /^\s*(bra[sz]il|portugal)\b/i.test(String(m.country || ''));   /* produção em português não tem versão dublada nem legendada */
    pg.innerHTML = '<div class="fundot baixo assis">' + (l.f ? '<img src="' + esc(l.f) + '" alt="" decoding="async" referrerpolicy="no-referrer">' : '') + '</div>' + volta + '<div class="assim">' + (l.l ? '<img class="logotipo" src="' + esc(l.l) + '" alt="" decoding="async" referrerpolicy="no-referrer">' : '') + '<h1>' + esc(n) + '</h1>' + (o.ep ? '<p class="qualep">Temporada ' + o.ep[0] + ', episódio ' + o.ep[1] + (o.en ? ': ' + esc(o.en) : '') + '</p>' : '') + '<div class="fontes"></div></div>';
    pedirFontes(t, vid, v && v.st || (m.streams || []), function (todas, falta, total) { if (eu === pg._vez) pintarFontes(pg, todas, falta, total); });
    setTimeout(function () { if (eu === pg._vez && pg._falta) pintarFontes(pg, pg._todas, pg._falta, pg._total); }, ESPERA + 100);
  });
}
var SERVICO = { rent: 'alugar', buy: 'comprar', subscription: 'com assinatura', free: 'grátis', 'free with ads': 'grátis com anúncios', ads: 'grátis com anúncios' };
function servico(d) { var l = d.split(/\s*,\s*/), r = l.map(function (x) { return SERVICO[x.toLowerCase()]; }); return r.every(Boolean) ? maiuscula(r.length > 1 ? r.slice(0, -1).join(', ') + ' ou ' + r[r.length - 1] : r[0]) : d.slice(0, 120); }
/* resposta de cada addon de vídeo para este título, em uma linha */
function relato(k) {
  var e = fontesG[k]; if (!e || !e.resp.length) return ''; function peso(c) { return c.n.video || c.n.yt || c.n.nuvem ? 0 : c.n.fora || c.n.ficha ? 1 : c.n.torrent ? 2 : c.mudo ? 4 : 3; }
  function diz(c) { var n = c.n, v = (n.video || 0) + (n.yt || 0) + (n.nuvem || 0); return v ? Z.conta(v, 'link', 'links') : n.fora || n.ficha ? 'Sugestões e atalhos, sem vídeo' : n.torrent ? 'Só torrent, que o navegador não toca' : c.mudo ? 'Não respondeu' : n.aviso ? 'Respondeu com um aviso, sem vídeo' : 'Não tem este título'; }
  return e.resp.slice().sort(function (a, b) { return peso(a) - peso(b) || a.a.m.name.localeCompare(b.a.m.name); }).map(function (c) { return '<li class="' + (peso(c) ? '' : 'sim') + '"><b>' + esc(c.a.m.name) + '</b><span>' + diz(c) + '</span></li>'; }).join('');
}
/* ---------- Assistir: a pessoa só escolhe o áudio e a qualidade. Qual addon e qual arquivo, o app resolve sozinho ---------- */
var ESPERA = 9000, pedida = null;   /* até quando esperar addon lento antes de tirar os lugares vazios, e o que a pessoa pediu por último: { au, k } */
var QUAIS = [['4kh', '4K', 'HDR', 'Mais cor e contraste'], ['4k', '4K', '', 'Ultra HD, para tela grande'], ['1080', '1080p', '', 'Full HD, ótima em qualquer tela'], ['720', '720p', '', 'HD, abre mais rápido'], ['480', '480p', '', 'Para internet lenta'], ['auto', 'Padrão', '', 'Sem qualidade informada'], ['cine', 'Câmera', '', 'Filmado na sala de cinema, imagem fraca']];
function nomeQual(k) { var q = QUAIS.filter(function (x) { return x[0] === k; })[0]; return q ? q[1] + (q[2] ? ' ' + q[2] : '') : 'outra qualidade'; }
/* arquivo com dois áudios também serve para Legendado, quando é a TorBox que entrega e dá para pedir o áudio original */
function comOriginal(l) {
  var m = []; l.forEach(function (r) { if (r.tipo !== 'nuvem' || !r.dual) return; var x = {}; Object.keys(r).forEach(function (k) { x[k] = r[k]; }); x.dub = false; x.orig = true; x.nota -= 30; x.tags = r.tags.filter(function (y) { return y !== 'Dublado'; }); m.push(x); }); return l.concat(m);
}
function serve(r) { return !r.duro && (r.tipo === 'nuvem' ? r.vivo === true : r.tipo === 'video' && r.vivo !== false); }
function valor(r) { var v = r.tipo === 'video'; return r.nota + (v && r.vivo === true ? 60 : 0) - (v && r.vivo === false ? 400 : 0) - (porBaixar(r) ? 300 : 0) - (r.espera ? 200 : 0) - (r.duro ? 250 : 0); }
/* { dub: { '1080': [o melhor, as reservas] }, leg: {...} }, ou só { pt: {...} } quando a produção já é em português. O que não abriu some, a não ser que não sobre mais nada */
function separar(pg, l) {
  var o = pg._pt ? { pt: {} } : { dub: {}, leg: {} }, vivas = l.filter(function (r) { return r.tipo === 'nuvem' || r.espera || r.vivo !== false; }); if (vivas.length) l = vivas; if (!pg._pt) l = comOriginal(l);
  l.forEach(function (r) { var g = pg._pt ? o.pt : r.dub ? o.dub : o.leg; (g[r.qk] = g[r.qk] || []).push(r); });
  Object.keys(o).forEach(function (a) { Object.keys(o[a]).forEach(function (k) { o[a][k].sort(function (x, y) { return valor(y) - valor(x); }); }); }); return o;
}
/* a que vem marcada: a última que a pessoa usou ou a que combina com a tela */
function melhorQual(ops) {
  var tela = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1), cor = window.matchMedia && matchMedia('(dynamic-range: high)').matches, ord = tela < 3800 ? ['1080', '720', '4k', '4kh'] : cor ? ['4kh', '4k', '1080', '720'] : ['4k', '1080', '4kh', '720'];
  function pronta(k) { var r = ops[k] && ops[k][0]; return r && !porBaixar(r) && !r.duro; } return pronta(S.qk) ? S.qk : ord.filter(pronta)[0] || '';
}
function assistirEm(pg, k) {
  var ops = pg._ops || {}, g = ops[k], ord = QUAIS.map(function (q) { return q[0]; }), i = ord.indexOf(k), l; if (!g) return;
  /* se todos os arquivos desta qualidade falharem, tenta a de baixo e depois a de cima, sempre com o mesmo áudio */
  l = g.slice(1).filter(serve).slice(0, 7); ord.slice(i + 1).filter(function (x) { return x !== 'cine'; }).concat(ord.slice(0, i).reverse(), 'cine').forEach(function (x) { if (x !== k && ops[x]) l = l.concat(ops[x].filter(serve).slice(0, 2)); });
  pedida = { au: pg._au, k: k }; S.qk = k; if (pg._au === 'leg' && !S.leg) S.leg = 'pob'; salvar(); escolherFonte(pg, g[0], l.slice(0, 12));
}
function azulejo(k, ops, boa, novo) {
  var q = QUAIS.filter(function (x) { return x[0] === k; })[0], g = ops[k], r = g && g[0], nome = '<b>' + q[1] + (q[2] ? '<i>' + q[2] + '</i>' : '') + '</b>'; if (!g) return '<span class="quali vazq" aria-hidden="true">' + nome + '</span>'; var b = porBaixar(r), sim = k === boa;
  return '<button class="quali q-' + k + (sim ? ' boa' : '') + (b ? ' baixa' : '') + (novo ? ' nova' : '') + '" data-cine="qualidade" data-k="' + k + '">' + nome + '<small>' + (b ? 'Precisa baixar antes, pode demorar' : r.duro ? 'Pode não tocar aqui' : q[3]) + '</small>' + (sim ? '<em>' + (S.qk === k ? 'Sua última escolha' : 'Recomendada') + '</em>' : '') + '<span class="irq">' + ico('toca') + '</span></button>';
}
function pintarFontes(pg, todas, falta, total) {
  pg._todas = todas; pg._falta = falta; pg._total = total; var cx = $('.fontes', pg); if (!cx) return;
  var vendo = !pg._erroTb && todas.some(function (r) { return r.tipo === 'nuvem' && typeof r.vivo !== 'boolean'; }), pend = vendo || (falta > 0 && Date.now() - pg._desde < ESPERA), tor = todas.filter(function (r) { return r.tipo === 'torrent'; }).length;
  var pode = todas.filter(function (r) { return r.tipo === 'video' || (r.tipo === 'nuvem' && !pg._erroTb && typeof r.vivo === 'boolean'); }), todo = pg._todo = separar(pg, pode), au, ops, ks, boa, ht, outro, vq = pg._vq = pg._vq || {};
  function tem(a) { return Object.keys(todo[a] || {}).length; }
  au = pg._pt ? 'pt' : pg._au0 || (S.au === 'leg' ? 'leg' : 'dub'); outro = au === 'dub' ? 'leg' : 'dub'; if (!pg._pt && !pg._au0 && !pend && !tem(au) && tem(outro)) { pg._au0 = outro; outro = au; au = pg._au0; }
  pg._au = au; ops = pg._ops = todo[au]; boa = pg._boa = melhorQual(ops); ks = QUAIS.map(function (q) { return q[0]; }).filter(function (k) { return ops[k] || (pend && /^(4kh|4k|1080|720)$/.test(k)); });
  function aba(a, icone, nome, sub) { var sem = !pend && !falta && !tem(a); return '<button class="audioq' + (a === au ? ' sim' : '') + '" data-cine="audio" data-k="' + a + '" aria-pressed="' + (a === au) + '"' + (sem && a !== au ? ' disabled' : '') + '>' + ico(icone) + '<span><b>' + nome + '</b><small>' + (sem ? 'Não encontrei' : sub) + '</small></span></button>'; }
  ht = '<h2>' + (pg._pt ? 'Escolha a qualidade' : 'Como você quer assistir?') + '</h2>' + (pg._pt ? '<p class="emptq">' + ico('audio') + 'Áudio original em português</p>' : tem('dub') || tem('leg') || pend ? '<div class="audios" role="group" aria-label="Áudio">' + aba('dub', 'audio', 'Dublado', 'Em português') + aba('leg', 'legenda', 'Legendado', 'Áudio original') + '</div>' : '') +
    (ks.length ? '<div class="qualis">' + ks.map(function (k) { var n = ops[k] && !vq[au + k]; if (n) vq[au + k] = 1; return azulejo(k, ops, boa, n); }).join('') + '</div>' : '') +
    (falta || vendo ? '<p class="andac"><i class="roda"></i>' + (ks.some(function (k) { return ops[k]; }) ? 'Procurando mais opções' : 'Procurando as melhores opções') + '</p>' : '') +
    (!pend && !falta && !ks.length && tem(outro) ? '<p class="obs">Não encontrei este título ' + (au === 'dub' ? 'dublado' : 'legendado') + ' agora.</p>' : '') +
    (tor && !nuvemPronta() ? '<p class="obs">' + (pode.length ? 'Há mais opções por torrent, que tocam com a TorBox ligada em Serviços.' : 'As opções deste título são por torrent, e o navegador não toca torrent. Com a TorBox ligada em Serviços, toca.') + '</p><button class="botao leve ligator" data-cine="chave">Ligar a TorBox</button>' : '') +
    (pg._erroTb ? '<p class="obs">' + esc(pg._erroTb) + '.</p>' : '') +
    (!falta && !vendo && !pode.length && !pg._erroTb && !tor ? '<div class="vazio"><strong>' + (total ? 'Nenhum addon seu tem vídeo deste título que toque aqui.' : 'Você ainda não tem addon de vídeo.') + '</strong>Quem traz os vídeos são os addons. Conecte sua conta do Stremio ou adicione um addon que entregue link direto.<br><button class="botao leve" data-cine="addons">Addons e conta</button></div>' : '') + (pend || falta ? '' : maisOpcoes(pg, todas, pode));
  if (ht !== pg._ht) {
    var fa = document.activeElement, tec = Z.corpo.classList.contains('teclado'), de = fa && cx.contains(fa) ? fa.dataset.cine + '|' + fa.dataset.k : '', b; pg._ht = ht; cx.innerHTML = ht;
    if (de && de !== pg._fa) b = $$('button', cx).filter(function (x) { return x.dataset.cine + '|' + x.dataset.k === de && !x.disabled; })[0];
    if (!b && tec && (de || !pg.contains(fa) || (pg._fa === undefined && fa.dataset.cine === 'volta'))) { b = $('.quali.boa', cx) || $('button.quali', cx) || $('.audioq.sim', cx) || $('button', cx); pg._fa = b ? b.dataset.cine + '|' + b.dataset.k : ''; }
    if (b && !F.aberto) { if (tec) Z.focar(b, true); else try { b.focus({ preventScroll: true }); } catch (e) {} }
    var dr = $('.relato', cx); if (dr) dr.addEventListener('toggle', function () { pg._rel = dr.open; });
  }
  if (!pend && pode.length) { if (!Z.apple && pode.some(ehLista)) Z.carregarHls(); adiantar(pg); }
  if (!pg._erroTb) verProntos(pg, todas);
}
/* o resto fica guardado em "Mais opções": escolher o arquivo à mão, o YouTube, os outros apps e o que cada addon respondeu */
function maisOpcoes(pg, todas, pode) {
  var vistos = {}, lim = pg._lim || 30, rel = relato(pg._chave), toca = pode.concat(todas.filter(function (r) { return r.tipo === 'yt'; })), gs = pg._gs = baixarPorUltimo(agrupar(toca)), fora, pare, info;
  fora = todas.filter(function (r) { return r.tipo === 'fora' && !vistos[r.u] && (vistos[r.u] = 1); }); pare = todas.filter(function (r) { return r.tipo === 'ficha' && !vistos[r.vai.join('/')] && (vistos[r.vai.join('/')] = 1); }); info = fora.filter(function (r) { return !SERVICO[r.desc.split(/\s*,\s*/)[0].toLowerCase()]; }); fora = fora.filter(function (r) { return info.indexOf(r) < 0; });
  if (!gs.length && !fora.length && !pare.length && !info.length && !rel) return ''; if (pg._mais === undefined && !pode.length && (gs.length || fora.length)) pg._mais = true;
  return '<button class="maisop" data-cine="maisop" data-k="" aria-expanded="' + !!pg._mais + '">Mais opções' + ico('vai') + '</button>' + (!pg._mais ? '' : '<div class="extrasq">' +
    (gs.length ? '<h3>Escolher o arquivo</h3>' + gs.slice(0, lim).map(function (g, i) { var r = g[0], nome = g.length > 1 || r.q ? (r.a.m.id ? r.a.m.name : r.nome.replace(/\s+/g, ' ')) : r.nome.replace(/\s+/g, ' '); return '<button class="fonte" data-cine="tocar" data-k="' + todas.indexOf(r) + '" data-g="' + i + '">' + ico('toca') + '<span><b>' + esc(nome + (r.q && nome.indexOf(r.q) < 0 ? ' ' + r.q : '')) + '</b>' + (porBaixar(r) ? '<small>' + (r.espera ? 'O serviço do addon' : 'A TorBox') + ' precisa baixar antes, pode demorar</small>' : g.util > 1 ? '<small>Se um link não abrir, tenta os outros ' + (g.util - 1) + ' sozinho</small>' : r.desc && r.desc !== r.nome ? '<small>' + esc(r.desc.slice(0, 160)) + '</small>' : '') + '<em>' + r.tags.filter(function (x) { return x !== r.q && !/^(HLS|MP4|M4V|MOV|WEBM)$/.test(x); }).concat(r.duro ? ['Pode não tocar'] : []).map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + '</em></span></button>'; }).join('') + (gs.length > lim ? '<button class="botao leve" data-cine="maisfontes">Mostrar mais ' + num(gs.length - lim) + '</button>' : '') : '') +
    [['Abre em outro app', fora, 24], ['Parecidos', pare, 12], ['Informações e links', info, 12]].map(function (x) { return x[1].length ? '<h3>' + x[0] + '</h3><div class="apps">' + x[1].slice(0, x[2]).map(function (r) { return '<button class="fonte app" data-cine="tocar" data-k="' + todas.indexOf(r) + '"><span><b>' + esc(r.nome.replace(/\s+/g, ' ')) + '</b><small>' + esc(x[1] === fora ? servico(r.desc) : r.desc.replace(/\s+/g, ' ').slice(0, 120)) + '</small></span>' + ico(r.vai ? 'vai' : 'fora') + '</button>'; }).join('') + '</div>' : ''; }).join('') +
    (rel ? '<details class="relato"' + (pg._rel ? ' open' : '') + '><summary>O que cada addon respondeu</summary><ul>' + rel + '</ul></details>' : '') + '</div>');
}
/* ---------- torrent pela TorBox: entra na mesma lista dos outros links, com as mesmas reservas. Só vai para o fim o que ela ainda precisa baixar ---------- */
function porBaixar(r) { return r.espera || (r.tipo === 'nuvem' && r.vivo === false); }
function baixarPorUltimo(gs) { var ja = gs.filter(function (g) { return !porBaixar(g[0]); }); return ja.concat(gs.filter(function (g) { return porBaixar(g[0]); }).slice(0, ja.length ? 3 : 6)); }
function hashDe(r) { return String(r.s.infoHash || r.hash).toLowerCase(); }
function verProntos(pg, todas) {
  var eu = pg._vez, hs = [], l = todas.filter(function (r) { return r.tipo === 'nuvem' && r.vivo === undefined; }); if (!l.length) return;
  l.forEach(function (r) { r.vivo = null; if (hs.indexOf(hashDe(r)) < 0) hs.push(hashDe(r)); });
  window.Resolver.prontos(hs).then(function (tem) { l.forEach(function (r) { r.vivo = !!tem[hashDe(r)]; }); }, function (e) { l.forEach(function (r) { delete r.vivo; }); if (eu === pg._vez) pg._erroTb = window.Resolver.aviso(e); }).then(function () { if (eu === pg._vez && !F.aberto) pintarFontes(pg, pg._todas, pg._falta, pg._total); });
}
/* dentro do player: manda o hash para a TorBox, mostra o download quando ela ainda não tem o arquivo e toca o que voltar */
function liberarNuvem(r) {
  var h = r.s.behaviorHints || {}, R = window.Resolver, p = $('.esperaf p', el); function vale() { return F.aberto && F.r === r; }
  try { vd.load(); } catch (e) {}   /* ainda dentro do toque: o iPhone só deixa o vídeo começar com som depois disso */
  p.textContent = r.vivo ? '' : 'Pedindo à TorBox';
  var tk = [].concat(r.s.sources || []).filter(function (x) { return /^tracker:/.test(x); }); if (!tk.length) tk = TRACKERS.map(function (x) { return 'tracker:' + x; });
  var m = 'magnet:?xt=urn:btih:' + hashDe(r) + tk.slice(0, 12).map(function (x) { return '&tr=' + encodeURIComponent(x.slice(8)); }).join('');
  R.obter(m, {
    arquivo: h.filename || r.arq, episodio: F.o && F.o.ep, prazo: 18e5, parar: function () { return !vale(); },
    avanco: function (x) { if (!vale() || x >= 1) return; F.exata = true; etapa(Math.max(4, x * 90)); p.textContent = x ? 'A TorBox está baixando' : 'A TorBox está procurando quem tem o arquivo'; }
  }).then(function (a) { if (!vale()) return; F.exata = false; p.textContent = ''; r.vivo = true; var l = rotasNuvem(r, a); F.fila = l.slice(1).concat(F.fila); carregarFonte(l[0]); }, function (e) {
    if (e.tipo === 'parou' || !vale()) return; F.motivo = R.aviso(e);
    /* problema da conta ou da ponte vale para todas: não adianta tentar as outras */
    if (/^(chave|plano|cota|limite|ponte|ponteantiga|ponteruim)$/.test(e.tipo)) F.fila = F.fila.filter(function (x) { return x.tipo !== 'nuvem'; }); falhou();
  });
}
/* os jeitos de tocar o arquivo que a TorBox entregou, do melhor para o pior neste aparelho: como ele é ou convertido por ela.
   MKV, AVI e HEVC podem não abrir ou ficar sem som no navegador, então ali o convertido vem primeiro. As TVs abrem quase tudo direto */
/* no programa do computador, o MKV toca inteiro: a imagem vai como está e só o som é refeito, ali mesmo (pc/conversor.js) */
var PCF = window.FestiflixPC && window.FestiflixPC.filme || null;
function rotaPC(r, u) {
  var x = {}, h = r.s.behaviorHints || {}, cab = h.proxyHeaders && h.proxyHeaders.request; Object.keys(r).forEach(function (k) { x[k] = r[k]; }); x.tipo = 'video'; x.fim = 'm3u8'; x.u = ''; x.srv = ''; x.local = x.lento = true; x.duro = x.servico = false; delete x.vivo; x.fora = u;
  x.pedir = function () { return Z.noMaximo(PCF({ u: u, pt: !!r.dub, orig: !r.dub && !(pedida && pedida.au === 'pt'), hevc: Z.tocaHevc(), cab: cab || {} }), 40000).then(function (d) { if (!d || !d.u) { var e = new Error(d && d.erro || 'demora'); e.tipo = 'pc'; throw e; } return d.u; }); }; return x;
}
function rotasNuvem(r, a) {
  function rota(mais) { var x = { s: r.s, a: r.a, nome: r.nome, desc: r.desc, tags: r.tags, nota: r.nota, grupo: r.grupo, q: r.q, qk: r.qk, dub: r.dub, orig: r.orig, tipo: 'video', srv: '', daNuvem: true, fora: a.url }; Object.keys(mais).forEach(function (k) { x[k] = mais[k]; }); return x; }
  var fim = (a.nome.match(/\.(\w+)$/) || [])[1] || '', simples = /^(mp4|m4v|mov|webm)$/i.test(fim) && !(/hevc|x265|h\.?265/i.test(a.nome) && !Z.tocaHevc()), direto = rota({ u: a.url, fim: fim.toLowerCase(), duro: !simples && !Z.naTV }), feito = null;
  var conv = rota({ fim: 'm3u8', lento: true, pedir: function () { return feito || (feito = window.Resolver.transmitir(a.id, a.arquivo, r.dub, r.orig)); } });
  if (PCF && direto.fim === 'mkv') return r.orig ? [rotaPC(r, a.url), conv] : [rotaPC(r, a.url), conv, direto];
  return r.orig ? [conv] : simples || Z.naTV ? [direto, conv] : [conv, direto];
}
/* a versão convertida só é pedida na hora de tocar, porque é aí que a TorBox começa a converter */
function pedirRota(r) {
  function vale() { return F.aberto && F.r === r; } $('.esperaf p', el).textContent = 'Preparando para este aparelho';
  r.pedir().then(function (u) { if (!vale()) return; $('.esperaf p', el).textContent = ''; r.u = u; carregarFonte(r); }, function (e) { if (!vale()) return; if (e.tipo !== 'pc') F.motivo = window.Resolver.aviso(e); falhou(); });
}
/* para o próximo episódio: as opções já prontas na TorBox, com a mesma fonte de agora na frente */
function prontasPara(todas, era) {
  var l = comOriginal(todas.filter(function (r) { return r.tipo === 'nuvem'; })); if (!l.length) return Promise.resolve([]);
  function peso(r) { return r.nota + afim(r, era) + (era && r.a.m.id === era.a.m.id ? 30 + (era.grupo && r.grupo === era.grupo ? 60 : 0) : 0); }
  return Z.noMaximo(window.Resolver.prontos(l.map(hashDe)), 10000).then(function (tem) { l.forEach(function (r) { r.vivo = !!(tem && tem[hashDe(r)]); }); return l.filter(function (r) { return r.vivo; }).sort(function (a, b) { return peso(b) - peso(a); }).slice(0, 8); }, function () { return []; });
}
function escolherFonte(pg, r, fila) {
  if (r.tipo === 'ficha') return ir('titulo', r.vai[0], r.vai[1]);
  if (r.tipo === 'fora') {
    var m = r.u.match(/^stremio:\/\/\/(detail|discover|search|library|board|addons)?\/?([^/?]*)\/?([^/?]*)/i);
    if (m) { if (/detail/i.test(m[1] || '')) return ir('titulo', decodeURIComponent(m[2]), decodeURIComponent(m[3])); return Z.recado('Esse atalho é do app do Stremio'); }
    var ad = P.endereco(r.u); if (ad) return adicionar(ad); if (/^https?:|^[a-z][\w.+-]*:\/\//i.test(r.u) && !/^javascript:/i.test(r.u)) window.open(r.u, '_blank', 'noopener'); return;
  }
  if (r.tipo === 'yt') return tocarYT(r.s.ytId, pg._o);
  var vai = function () { S.fonte = { a: r.a.m.id, g: r.grupo }; salvar(); tocar(r, pg._o, fila); };
  if (r.duro && Z.iphone) return Z.escolher('Esse formato pode não tocar no navegador', [['a', 'Tentar aqui'], ['vlc', 'Abrir no VLC'], ['inf', 'Abrir no Infuse'], ['c', 'Copiar o link']], null, function (o) { if (o === 'a') vai(); else abrirFora(o, r.u); });
  vai();
}
function abrirFora(o, u) {
  if (o === 'vlc') location.href = Z.iphone || Z.apple ? 'vlc-x-callback://x-callback-url/stream?url=' + encodeURIComponent(u) : 'vlc://' + u; else if (o === 'inf') location.href = 'infuse://x-callback-url/play?url=' + encodeURIComponent(u);
  else if (o === 'and') location.href = 'intent:' + u + '#Intent;action=android.intent.action.VIEW;type=video/*;end'; else if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { Z.recado('Link copiado'); }, function () { Z.recado('Não deu para copiar'); });
}

/* ---------- addons e conta ---------- */
/* o que cada addon faz, pelo manifesto */
var PAPEIS = [['video', 'Vídeo', 'Podem aparecer quando você escolhe um filme ou série.'], ['capas', 'Capas, listas e fichas', 'Montam as fileiras do On demand.'], ['legenda', 'Legendas', 'Aparecem no botão Legendas do player.'], ['tv', 'Canais ao vivo', 'Use Importar canais para eles entrarem na aba Canais.'], ['torrent', 'Por torrent', 'O navegador não toca torrent. Com a TorBox ligada em Serviços, eles trazem vídeo.'], ['parado', 'Não abrem no navegador', 'Só funcionam dentro do app do Stremio ou saíram do ar.']];
function papel(a) {
  if (barrado(a) || !a.m) return 'parado'; var r = a.m.resources.map(function (x) { return typeof x === 'string' ? x : x.name; }), tx = a.m.name + ' ' + a.m.description, t = a.m.types || [];
  if (r.indexOf('stream') >= 0) { if ((a.m.behaviorHints || {}).p2p || /torrent|debrid|thepiratebay/i.test(tx)) return nuvemPronta() ? 'video' : 'torrent'; if (t.indexOf('movie') < 0 && t.indexOf('series') < 0) return 'tv'; return 'video'; }
  return a.m.catalogs.some(P.ehDeTV) ? 'tv' : r.indexOf('subtitles') >= 0 && !a.m.catalogs.length ? 'legenda' : 'capas';
}
function telaAddons(pg) {
  pg.innerHTML = topo('Addons e conta', true) + '<section class="contac"></section><section class="meusadd"><h2>Seus addons</h2><p>São eles que trazem capas, vídeos e legendas. Qualquer addon do Stremio serve.</p><div class="listadd"></div><button class="botao leve" data-cine="adicionar">' + ico('mais') + 'Adicionar addon</button><p class="levar">' + (Z.guardado.nuvem ? 'O que você adicionar ou remover aqui muda sozinho nos aparelhos ligados ao seu código.' : 'Por enquanto, o que você adicionar fica só neste aparelho.') + '</p>' + (Z.guardado.nuvem ? '' : '<button class="botao leve" data-vai="importar/nuvem">Levar para todos os aparelhos</button>') + '</section>';
  pintarConta(); preparar().then(function () { pintarAddons(pg); verConfig(pg); });
}
function pintarAddons(pg) {
    var c = $('.listadd', pg); if (!c) return; var hs = S.addons.map(function (a, i) {
      var m = a.m || { name: a.nome || a.u.replace(/^https?:\/\//, '').split('/')[0], resources: [], catalogs: [], types: [] }, r = m.resources.map(function (x) { return typeof x === 'string' ? x : x.name; }), f = [r.indexOf('catalog') >= 0 && m.catalogs.length && 'capas', r.indexOf('stream') >= 0 && 'vídeos', r.indexOf('subtitles') >= 0 && 'legendas', r.indexOf('meta') >= 0 && 'fichas'].filter(Boolean), tv = !barrado(a) && m.catalogs.some(P.ehDeTV);
      return '<div class="add' + (a.on === false || barrado(a) ? ' off' : '') + '"><span class="logoadd">' + (m.logo ? '<img src="' + esc(m.logo) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '') + ico('pecas') + '</span><span class="q"><b>' + esc(m.name) + '</b><small>' + esc(barrado(a) || (a.m ? maiuscula(f.join(', ') || 'sem conteúdo que o Fêstiflix use') + (a.conta ? ', da sua conta' : a.fam ? ', da família' : substitui(a.u) ? ', configurado aqui' : '') : 'Não respondeu')) + '</small>' + (faltaConfig(a) ? '<small class="falta">Falta configurar</small>' : '') + '</span>' + (tv ? '<button class="ficha" data-cine="canais" data-k="' + i + '">Importar canais</button>' : '') + (a.conta || a.base || a.fam ? '' : botaoR('tirar" data-k="' + i, 'lixo', 'Remover ' + esc(m.name))) + (paginaConfig(a) ? '<button class="redondo' + (faltaConfig(a) ? ' falta' : '') + '" data-cine="configurar" data-k="' + i + '" aria-label="Configurar ' + esc(m.name) + '">' + Z.risco('engrenagem') + '</button>' : '') + (barrado(a) ? '' : '<button class="chavinha" role="switch" aria-checked="' + (a.on !== false) + '" data-cine="ligar" data-k="' + i + '" aria-label="' + esc(m.name) + '"><i></i></button>') + '</div>'; }), gr = {}; S.addons.forEach(function (a, i) { var g = papel(a); (gr[g] = gr[g] || []).push(hs[i]); });
    $('.meusadd > p', pg).textContent = Z.conta(S.addons.length, 'addon', 'addons') + (S.conta ? ', os mesmos da sua conta' : '') + '. Cada um faz uma coisa: só os de vídeo aparecem na hora de assistir.';
    c.innerHTML = PAPEIS.map(function (x) { return gr[x[0]] ? '<h3>' + x[1] + '<i>' + gr[x[0]].length + '</i></h3><p>' + x[2] + '</p>' + gr[x[0]].join('') : ''; }).join('');
}
/* ---------- configurar um addon ----------
   No Stremio, a configuração mora no endereço: a página /configure do addon gera um link novo, que entra no lugar do antigo. */
var cfgAlvo = null;
function faltaConfig(a) { return !!(a.m && !a.fam && !barrado(a) && a.m.behaviorHints && a.m.behaviorHints.configurationRequired); }
/* o endereço da página de configuração, ou nada se o addon não tem uma. O que veio da família quem configura é quem compartilhou */
function paginaConfig(a) {
  if (!a || !a.m || a.fam || barrado(a)) return ''; var h = a.m.behaviorHints || {};
  return h.configurable || h.configurationRequired ? a.u.replace(/\/manifest\.json(\?.*)?$/i, '/configure') : a.cfg || '';
}
/* addon feito com o kit do Stremio para de dizer que é configurável depois de configurado. Aí quem diz é o manifesto original, um nível acima no endereço */
function verConfig(pg) {
  var l = S.addons.filter(function (a) { return a.m && a.cfg === undefined && !a.base && !a.fam && !barrado(a) && !paginaConfig(a) && /^https?:\/\/[^\/]+\/[^?]+\/manifest\.json/i.test(a.u); }); if (!l.length) return;
  Promise.all(l.map(function (a) {
    var r = a.u.replace(/\/[^\/]+\/manifest\.json(\?.*)?$/i, ''); return P.pegar(r + '/manifest.json', 8000).then(function (m) { var h = m && m.behaviorHints || {}; return m && String(m.id) === a.m.id && (h.configurable || h.configurationRequired) ? r + '/configure' : ''; }, function (e) { return e.tipo === 'vazio' || e instanceof SyntaxError ? '' : undefined; })
      .then(function (p) { S.addons.forEach(function (x) { if (x.u === a.u) x.cfg = p; }); return p; });
  })).then(function (ps) { salvar(); if (aqui === 'addons' && ps.some(Boolean)) pintarAddons(pg); });
}
/* novo: ainda não está na lista, porque só funciona depois de configurado */
function configurar(a, novo) { cfgAlvo = { a: a, novo: !!novo, p: paginaConfig(a) }; if (cfgAlvo.p) ir('configurar'); }
function telaConfigurar(pg) {
  var c = cfgAlvo, n = c.a.m.name, toque = 'ontouchstart' in window, passos = Z.naTV ? ['Abra a página no celular pelo QR Code e escolha as opções.', 'No fim, copie o link que ela gera.', 'Aperte OK no campo abaixo e mande o link pelo celular.'] : ['Escolha as opções na página abaixo.', 'Copie o link que ela gera: use o botão de copiar ou ' + (toque ? 'segure o dedo' : 'clique com o botão direito') + ' no de instalar.', (toque ? 'Toque' : 'Clique') + ' em Colar e salvar.'];
  pg.innerHTML = topo('Configurar ' + n, true) + '<section class="servf confa"><ol>' + passos.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' + (Z.naTV ? '<button class="botao leve" data-cine="abrircfg">Abrir no celular</button>' : '') + '<div class="linhacfg"><textarea id="linkcfg" rows="1" placeholder="Link gerado" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Link gerado pela página do addon"></textarea><button class="botao forte" data-cine="colarcfg">' + (Z.naTV ? 'Salvar' : 'Colar e salvar') + '</button></div><p class="dizs" role="status"></p></section>' +
    (Z.naTV ? '' : '<iframe class="quadroc" title="Página de configuração de ' + esc(n) + '" src="' + esc(c.p) + '" sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox" allow="clipboard-write" referrerpolicy="no-referrer"></iframe><section class="foracfg"><p>A página não apareceu ou precisa entrar em outra conta?</p><button class="botao leve" data-cine="abrircfg">' + ico('fora') + ' Abrir em outra aba</button></section>');
  $('#linkcfg', pg).addEventListener('paste', function () { setTimeout(function () { var x = $('#linkcfg', pg); if (x && P.endereco(x.value)) salvarConfig(x.value); }, 0); });
}
function dizerCfg(t) { var p = paginas.configurar && $('.dizs', paginas.configurar); if (p) p.textContent = t; }
function salvarConfig(t) {
  var c = cfgAlvo, u = P.endereco(t), n = { u: u }; if (!c || c.indo) return; if (!u) return dizerCfg('Esse não é o link do addon. O certo começa com stremio:// ou termina em manifest.json.'); if (barrado(n)) return dizerCfg(barrado(n) + '.');
  function casa(x) { return x.split('/')[2].toLowerCase(); } c.indo = true; dizerCfg('Conferindo o link.');
  lerManifesto(n).then(function () {
    c.indo = false; if (c !== cfgAlvo) return; if (n.m.behaviorHints.configurationRequired) return dizerCfg('Esse link ainda é o de antes da configuração. Termine na página do addon e copie o link que aparece no fim.');
    if (c.novo) { entrarAddon(n); return fecharConfig(n.m.name + ' configurado e adicionado'); }
    if (n.m.id !== c.a.m.id && casa(u) !== casa(c.a.u)) return Z.escolher('Esse link é de outro addon: ' + n.m.name + '. Colocar no lugar de ' + c.a.m.name + '?', [[1, 'Trocar'], [0, 'Não trocar']], null, function (s) { if (s) trocarConfig(c, n); else dizerCfg('Nada mudou.'); });
    trocarConfig(c, n);
  }, function (e) { c.indo = false; dizerCfg(e.message === 'naoaddon' ? 'Esse link não é de um addon.' : 'O addon não respondeu. Confira a internet e tente de novo.'); });
}
function trocarConfig(c, n) {
  var a = S.addons.filter(function (x) { return x.u === c.a.u; })[0] || c.a, i = S.addons.indexOf(a), ja = S.addons.filter(function (x) { return x.u === n.u && x !== a; })[0], sub = a.conta ? a.u : substitui(a.u);
  if (ja) return dizerCfg('Você já tem ' + n.m.name + ' com essa mesma configuração.');
  /* há addon que guarda a configuração no servidor dele e mantém o link: aí basta ler de novo */
  if (n.u === a.u) { a.m = n.m; a.q = n.q; }
  else { if (a.on === false) n.on = false; if (a.cfg) n.cfg = a.cfg; Z.trocarAddon(a.u, n.u, n.m, sub); if (i < 0) S.addons.unshift(n); else S.addons.splice(i, 1, n); }
  guardados = {}; ordemGuardados = []; fontesG = {}; salvar(); mudou(); fecharConfig(n.m.name + ' configurado' + (a.conta && n.u !== a.u ? '. Na sua conta do Stremio, ele continua como estava' : ''));
}
function fecharConfig(t) { cfgAlvo = null; if (aqui === 'configurar') CL.volta(); Z.recado(t, 4500); }
function pintarConta() {
  if (Z.naTV && window.TV) { if (ligando && ligando.c && !ligando.viu) { ligando.viu = 1; window.TV.stremio(ligando, function () { if (ligando) ligando.fim = true; ligando = null; pintarConta(); }); } else if (S.conta && !ligando && pintarConta.era) window.TV.fechar(); pintarConta.era = !!ligando; }
  pintarAqui(); var pg = paginas.addons, c = pg && $('.contac', pg); if (!c) return;
  if (S.conta) c.innerHTML = '<div class="cartaoc ok"><h2>Stremio conectado</h2><p>' + (S.conta.email ? esc(S.conta.email) + '. ' : '') + (puxando ? 'Trazendo seus addons e sua biblioteca.' : Z.conta(S.addons.filter(function (a) { return a.conta; }).length, 'addon', 'addons') + ' e ' + Z.conta((S.conta.lib || []).filter(function (x) { return x.lib; }).length, 'título na biblioteca', 'títulos na biblioteca') + '.') + '</p><p class="obs">O Fêstiflix lê a sua conta e não muda nada nela. O que você assistir aqui fica marcado só neste navegador.</p>' + (!puxando && comCanais().length ? '<p>' + (comCanais().length === 1 ? comCanais()[0].m.name.replace(/[<>&"]/g, '') + ' tem canais ao vivo.' : comCanais().length + ' addons têm canais ao vivo.') + ' Eles entram na parte de canais do Fêstiflix.</p>' : '') + '<div class="botoes">' + (!puxando && comCanais().length ? '<button class="botao forte" data-cine="canaistodos">Importar canais</button>' : '') + '<button class="botao leve" data-cine="puxar">Atualizar</button><button class="botao leve" data-cine="sair">Desconectar</button></div></div>';
  else if (ligando) c.innerHTML = '<div class="cartaoc">' + (ligando.c ? '<h2>Seu código</h2><p class="codigoc">' + esc(ligando.c) + '</p><p>Abra o site do Stremio, entre na sua conta e confirme o código. Depois volte aqui: o Fêstiflix percebe sozinho.</p>' + (ligando.qr && !Z.cel() ? '<img class="qr" src="' + esc(ligando.qr) + '" alt="QR code para ' + esc(ligando.l) + '" width="180" height="180">' : '') + '<p class="obs">' + esc(ligando.l.replace('https://', '')) + '</p><div class="botoes"><button class="botao forte" data-cine="abrirliga">Abrir o Stremio</button><button class="botao leve" data-cine="cancelar">Cancelar</button></div><p class="andac"><i class="roda"></i>Esperando você confirmar</p>' : '<p class="andac"><i class="roda"></i>Pedindo um código ao Stremio</p>') + '</div>';
  else c.innerHTML = '<div class="cartaoc"><h2>Conta do Stremio</h2><p>Traga os seus addons, a sua biblioteca e o que você estava assistindo. Você confirma no site do Stremio, sem digitar senha aqui.</p><div class="botoes"><button class="botao forte" data-cine="conectar">Conectar Stremio</button></div></div>';
}
/* ---------- serviços: chave de API, link de addon, de lista ou de canal do YouTube no mesmo campo. O formato diz de quem é, e a chave só é testada no próprio serviço ---------- */
var SERVS = {
  tmdb: ['TMDB', 'Título e sinopse em português, trailer, onde assistir no Brasil e títulos parecidos.', 'https://www.themoviedb.org/settings/api', 'Crie a conta grátis, abra Configurações, depois API, e copie a chave.'],
  yt: ['YouTube', 'Junta a Grátis e legais os filmes inteiros dos canais que você escolher.', 'https://console.cloud.google.com/apis/library/youtube.googleapis.com', 'No Google Cloud, ative a YouTube Data API v3 e crie uma chave de API em Credenciais.'],
  mdb: ['MDBList', 'Nota do Letterboxd e dos críticos do Rotten Tomatoes.', 'https://mdblist.com/preferences/', 'Entre, abra Preferences, desça até API Access e copie a chave.'],
  omdb: ['OMDb', 'Nota do IMDb e dos críticos quando o MDBList não estiver ligado ou passar do limite do dia.', 'https://www.omdbapi.com/apikey.aspx', 'Escolha FREE, confirme o e-mail que chega e copie a chave.'],
  torbox: ['TorBox', 'Baixa o arquivo na sua conta e devolve o link direto do vídeo. Os pedidos passam pela sua ponte.', 'https://torbox.app/settings', 'Com a ponte ligada, entre na TorBox, abra Settings e copie a API Key.']
};
function chaveDe(s) { if (s === 'mdb') return Z.guardado.mdb || ''; var x = Z.colecao('api').l[s]; return x ? x.id : s === 'torbox' && Z.guardado.tbFam || ''; }
/* com a chave e a ponte, o que é por torrent toca pela TorBox */
/* pede ao navegador para não apagar a chave quando o site passar dias sem uso */
function firmarGuardados() { if (chaveDe('torbox') && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); }
function nuvemPronta() { return !!(window.Resolver && Z.guardado.ponte && chaveDe('torbox')); }
function recusada(s) { var k = chaveDe(s); return !!k && (s === 'mdb' ? S.mdbRuim === k : !!(S.apiRuim && S.apiRuim[s] === k)); }
function reconhecer(t) {
  t = String(t || '').trim(); var m, d, u = P.endereco(t); function ch(s, k) { return { tipo: 'chave', s: s, v: k }; } if (!t) return null;
  if (u) return { tipo: 'addon', v: u }; if (/^#EXTM3U|^https?:\/\/\S+(\.m3u8?(\?\S*)?|[?&]type=m3u\S*)$/i.test(t)) return { tipo: 'lista', v: t };
  if ((m = t.match(/youtube\.com\/(@[^\/?#\s]+|channel\/UC[\w-]{22}|(?:c|user)\/[^\/?#\s]+)/i)) || (m = t.match(/^(@[\w.\-À-ÿ]{3,40})$/))) { try { m = decodeURIComponent(m[1]); } catch (e) { m = m[1]; } return { tipo: 'canal', v: m }; }
  if (/omdbapi/i.test(t) && (m = t.match(/apikey=([0-9a-f]{8})(?![0-9a-z])/i))) return ch('omdb', m[1]); if ((m = t.match(/(?:^|[^\w-])(AIza[\w-]{35})(?![\w-])/))) return ch('yt', m[1]);
  if ((m = t.match(/\beyJ[\w-]+\.([\w-]+)\.[\w-]+/))) { try { d = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) {} if (d && /^[0-9a-f]{32}$/.test(d.aud || '') && /api_read/.test(JSON.stringify(d.scopes || ''))) return ch('tmdb', d.aud); return { tipo: 'nada' }; }
  if ((m = t.match(/(?:^|[^\w-])([0-9a-f]{32})(?![\w-])/i))) return ch('tmdb', m[1].toLowerCase()); if (/^[0-9a-f]{8}$/i.test(t)) return ch('omdb', t); if (/^[a-z0-9]{25}$/.test(t) && /\d/.test(t)) return ch('mdb', t);
  if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t)) return ch('torbox', t.toLowerCase());
  return { tipo: /^https?:/i.test(t) || /\s/.test(t) || t.length < 8 ? 'nada' : 'duvida', v: t };
}
function dizerServ(t) { var x = $('.dizs', paginas.servicos); if (x) x.textContent = t; else if (t) Z.recado(t, 5000); }
function colarServico(t) {
  var r = reconhecer(t); if (!r) { var c = $('#colaserv'); if (c) c.focus(); return dizerServ('Cole a chave ou o link primeiro.'); }
  if (r.tipo === 'chave') return ligarServ(r.s, r.v); if (r.tipo === 'canal') return porCanal(r.v); if (r.tipo === 'lista') { limparServ(); Z.recado('É uma lista de canais'); return Z.colarLista(r.v); }
  if (r.tipo === 'addon') { limparServ(); dizerServ('É um addon. Abrindo.'); return adicionar(r.v); } if (r.tipo === 'nada') return dizerServ('Não reconheci. Vale chave do TMDB, YouTube, MDBList, OMDb ou TorBox, link de addon, de lista M3U ou de canal do YouTube.');
  /* formato desconhecido: a chave não sai daqui antes de a pessoa dizer de quem ela é */
  Z.escolher('De qual serviço é essa chave?', Object.keys(SERVS).map(function (k) { return [k, SERVS[k][0]]; }).concat([['', 'Nenhum destes']]), null, function (s) { if (s) ligarServ(s, r.v); else if (s === '') dizerServ('O Fêstiflix só usa chaves desses serviços.'); });
}
function limparServ() { var c = $('#colaserv'); if (c) c.value = ''; }
function perguntarA(u) { return Z.noMaximo(fetch(u, { credentials: 'omit' }), 15000).then(function (r) { if (!r) throw new Error('rede'); return r.json().catch(function () { return {}; }).then(function (d) { return { st: r.status, d: d || {} }; }); }); }
var TESTES = {
  tmdb: function (k) { return perguntarA('https://api.themoviedb.org/3/configuration?api_key=' + encodeURIComponent(k)).then(function (r) { return r.st === 200 ? '' : r.st === 401 ? 'O TMDB não aceitou essa chave. Copie de novo.' : 'O TMDB não respondeu direito. Tente daqui a pouco.'; }); },
  omdb: function (k) { return perguntarA('https://www.omdbapi.com/?i=tt0111161&apikey=' + encodeURIComponent(k)).then(function (r) { return r.d.Response === 'True' ? '' : /limit/i.test(r.d.Error || '') ? 'Essa chave do OMDb já usou o limite de hoje.' : r.st === 401 ? 'O OMDb não aceitou. Se a chave é nova, abra antes o link de ativação no seu e-mail.' : 'O OMDb não respondeu direito. Tente daqui a pouco.'; }); },
  yt: function (k) { return perguntarA('https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=' + encodeURIComponent(k)).then(function (r) { return r.st === 200 ? '' : erroYT(r); }); },
  torbox: function (k) { if (!window.Resolver) return Promise.reject(new Error('rede')); return window.Resolver.testar(k).then(function () { return ''; }, function (e) { return e.tipo === 'chave' ? 'A TorBox não aceitou essa chave. Copie de novo.' : window.Resolver.aviso(e) + '.'; }); }
};
function erroYT(r) { var t = JSON.stringify(r.d.error || ''); return /SERVICE_DISABLED|accessNotConfigured|has not been used/i.test(t) ? 'A chave existe, mas falta ativar a YouTube Data API v3 no Google Cloud.' : /quota/i.test(t) ? 'A chave do YouTube já usou o limite de hoje.' : /REFERRER|referer/i.test(t) ? 'A chave está restrita a outro site. Libere subversivo011.github.io no Google Cloud.' : /API_KEY_INVALID|not valid/i.test(t) ? 'O YouTube não aceitou essa chave. Copie de novo.' : 'O YouTube não respondeu direito. Tente daqui a pouco.'; }
function ligarServ(s, k) {
  var n = SERVS[s][0]; dizerServ('É do ' + n + '. Testando.'); if (s === 'mdb') return testarChave(k).then(function () { if (chaveDe('mdb') === k) { Z.conectou('mdb'); limparServ(); dizerServ('MDBList ligado.'); } else dizerServ('O MDBList não aceitou essa chave.'); });
  return TESTES[s](k).then(function (e) { if (e) return dizerServ(e); if (S.apiRuim) delete S.apiRuim[s]; Z.anotar('api', s, { id: k }); salvar(); firmarGuardados(); limparServ(); mudouServicos(); if (s !== 'torbox') Z.conectou(s); dizerServ(n + ' ligado.' + (s === 'yt' ? ' Agora cole o link de um canal com filmes.' : '')); }, function () { dizerServ('O ' + n + ' não respondeu. Confira a internet.'); });
}
function mudouServicos() { fontesG = {}; fichasTm = {}; esperaL = null; velho = 'tudo'; pintarServicos(); repintarQ(true); }
function pintarChave() { pintarServicos(); }
function telaServicos(pg) {
  pg.innerHTML = topo('Serviços', true) + '<section class="servf"><p>Cole uma chave de API e o Fêstiflix reconhece de qual serviço ela é. Também vale link de addon, de lista M3U ou de canal do YouTube.</p><textarea id="colaserv" placeholder="Cole aqui" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Chave ou link"></textarea><button class="botao forte" data-cine="reconhecer">Reconhecer</button><p class="dizs" role="status"></p></section><section class="servs"></section><p class="credits">As chaves ficam neste aparelho. Com a sincronização ligada, vão trancadas com o seu código para os outros. Cada uma só é enviada ao próprio serviço; a da TorBox passa pela sua ponte. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>';
  pintarServicos(); var c = $('#colaserv', pg); c.addEventListener('paste', function () { setTimeout(function () { var r = reconhecer(c.value); if (r && r.tipo === 'chave') colarServico(c.value); }, 60); });
}
function pintarServicos() {
  var cx = paginas.servicos && $('.servs', paginas.servicos); if (!cx) return; var cs = Z.colecao('cyt').l;
  cx.innerHTML = Object.keys(SERVS).map(function (s) {
    var v = SERVS[s], k = chaveDe(s), daFam = s === 'torbox' && k && !Z.colecao('api').l.torbox, ruim = recusada(s), ids = s === 'yt' ? Object.keys(cs) : [];
    return '<div class="serv' + (ruim ? ' ruim' : k ? ' sim' : '') + '"><h3>' + v[0] + '<i>' + (ruim ? 'Chave recusada' : k ? 'Ligado' : 'Desligado') + '</i></h3><p>' + v[1] + '</p>' + (k && !ruim ? (s === 'mdb' && S.mdbDia && S.mdbDia[0] === hoje() ? '<p class="passo">Hoje: ' + num(Math.min(1000, S.mdbDia[1])) + ' de 1.000 consultas.' + (falhaNotas ? ' Não respondeu na última.' : '') + '</p>' : '') : '<p class="passo">' + v[3] + '</p>') +
      (ids.length ? '<ul>' + ids.map(function (i) { var m = meusYT[i]; return '<li><span>' + esc(cs[i].n || 'Canal') + '<small>' + (m ? Z.conta(m.l.length, 'filme', 'filmes') : 'Ainda não carregou') + '</small></span><button class="redondo" data-cine="tirarcanal" data-k="' + esc(i) + '" aria-label="Tirar ' + esc(cs[i].n || 'canal') + '">' + ico('lixo') + '</button></li>'; }).join('') + '</ul>' : '') +
      (s === 'torbox' && !Z.guardado.ponte ? '<button class="botao leve" data-imp="ponte">Criar a ponte</button>' : '') + (daFam ? '<p class="passo">Veio da família. Se colar uma chave sua, vale a sua.</p>' : k ? '<button class="botao leve" data-cine="tirarserv" data-k="' + s + '">Desligar</button>' : '') + (!k || ruim ? '<button class="botao leve" data-cine="abrirserv" data-k="' + s + '">' + ico('fora') + ' Pegar a chave</button>' : '') + '</div>';
  }).join('') + cartaoLegendas();
  if (Z.naTV) $$('[data-cine=abrirserv]', cx).forEach(function (b) { if (b.dataset.k !== 'torbox') b.textContent = 'Ligar pelo celular'; });
}
/* a API do OpenSubtitles não aceita pedido de navegador; as legendas deles chegam pelo addon oficial, que já vem ligado e não pede chave */
function cartaoLegendas() {
  var l = S.addons.filter(function (a) { return /opensubtitles/i.test((a.m && a.m.id || '') + ' ' + a.u) && !barrado(a); }), sim = !l.length ? !S.addons.length : l.some(function (a) { return a.on !== false; });
  return '<div class="serv' + (sim ? ' sim' : '') + '"><h3>OpenSubtitles<i>' + (sim ? 'Ligado' : 'Desligado') + '</i></h3><p>Legendas em português e em outras línguas, no botão Legendas do player.</p><p class="passo">' + (sim ? 'Já vem ligado e não precisa de chave.' : 'Não precisa de chave.') + '</p>' + (sim ? '' : '<button class="botao leve" data-cine="ligarleg">Ligar</button>') + '</div>';
}
/* ---------- TMDB ---------- */
var fichasTm = {};
function tm(cam, mais) {
  var k = chaveDe('tmdb'); if (!k || recusada('tmdb')) return Promise.reject(new Error('sem')); var u = cam + (mais || ''); if (fichasTm[u]) return fichasTm[u];
  var p = fichasTm[u] = perguntarA('https://api.themoviedb.org/3/' + cam + '?api_key=' + k + '&language=pt-BR' + (mais || '')).then(function (r) { if (r.st === 401) { S.apiRuim = S.apiRuim || {}; S.apiRuim.tmdb = k; salvar(); pintarServicos(); } if (r.st !== 200) throw new Error('tmdb'); return r.d; }); p.catch(function () { delete fichasTm[u]; }); return p;
}
function fichaTm(t, id) {
  if (!/^tt\d+$/.test(id) || (t !== 'movie' && t !== 'series')) return Promise.resolve(null);
  return tm('find/' + id, '&external_source=imdb_id').then(function (d) { var l = t === 'movie' ? d.movie_results : d.tv_results, x = l && l[0]; return x ? tm((t === 'movie' ? 'movie/' : 'tv/') + x.id, '&append_to_response=videos,watch/providers,recommendations&include_video_language=pt,en,null') : null; });
}
function pintarTm(pg, d, l, t, id, temTr) {
  var n = d.title || d.name || '', vs = (d.videos && d.videos.results || []).filter(function (v) { return v.site === 'YouTube' && v.type === 'Trailer' && /^[\w-]{11}$/.test(v.key); }).sort(function (a, b) { return (b.iso_639_1 === 'pt') - (a.iso_639_1 === 'pt') || !!b.official - !!a.official; }), br = d['watch/providers'] && d['watch/providers'].results && d['watch/providers'].results.BR, b = $('[data-cine=trailer]', pg), rec = (d.recommendations && d.recommendations.results || []).filter(function (x) { return x.poster_path; }).slice(0, 14);
  if (n && !iguais(n, nomeBR(l))) { nomeTm[id] = n; $('h1', pg).textContent = n; if (l.l && !iguais(n, l.n)) { $('.embr', pg).textContent = n; $('.embr', pg).hidden = false; } }
  if (d.overview) { pg._tm = true; sinopse(pg, d.overview, '', ''); }
  if (vs[0] && (!b || vs[0].iso_639_1 === 'pt')) { if (b) b.dataset.k = vs[0].key; else if (!temTr) { b = document.createElement('button'); b.className = 'botao leve'; b.dataset.cine = 'trailer'; b.dataset.k = vs[0].key; b.innerHTML = ico('trailer') + 'Trailer'; $('.botoes', pg).insertBefore(b, $('.guarda', pg)); } }
  var lugar = $('.epis', pg), fim = document.createElement('div'), ja = {}, h = '';
  if (br) [['flatrate', 'Assinatura'], ['free', 'Grátis'], ['ads', 'Grátis com anúncios'], ['rent', 'Alugar'], ['buy', 'Comprar']].forEach(function (k) { (br[k[0]] || []).forEach(function (p) { if (ja[p.provider_id]) return; ja[p.provider_id] = 1; h += '<a href="' + esc(/^https:\/\/www\.themoviedb\.org\//.test(br.link) ? br.link : 'https://www.themoviedb.org/') + '" target="_blank" rel="noopener">' + (p.logo_path ? '<img src="https://image.tmdb.org/t/p/w92' + esc(p.logo_path) + '" alt="" loading="lazy">' : '') + '<span>' + esc(p.provider_name) + '<small>' + k[1] + '</small></span></a>'; }); });
  fim.innerHTML = (h ? '<section class="ondebr"><h2>Onde assistir no Brasil</h2><div>' + h + '</div><small>Dados do JustWatch, pelo TMDB</small></section>' : '') + (rec.length ? '<section class="estante parecidos"><h2>Parecidos</h2><div class="fileira">' + rec.map(function (x) { var m = x.title || x.name; return '<button class="poster" data-cine="parecido" data-k="' + (x.media_type === 'tv' || t !== 'movie' ? 'tv/' : 'movie/') + (+x.id) + '" aria-label="' + esc(m) + '"><span class="foto"><b>' + esc(m) + '</b><img src="https://image.tmdb.org/t/p/w342' + esc(x.poster_path) + '" alt="" loading="lazy" decoding="async"></span><span class="nome">' + esc(m) + '</span></button>'; }).join('') + '</div></section>' : '');
  var velhoTm = $('.extratm', pg); if (velhoTm) velhoTm.parentNode.removeChild(velhoTm); if (!fim.innerHTML) return; fim.className = 'extratm'; pg.insertBefore(fim, lugar ? lugar.nextSibling : null);
}
/* ---------- OMDb ---------- */
var filaOm = [], omIndo = 0;
function pedirOmdb(id, ja) { var x = notas[id]; if (!chaveDe('omdb') || recusada('omdb') || (x && Date.now() - x.q < 7 * 864e5) || filaOm.indexOf(id) >= 0) return; if (!S.omDia || S.omDia[0] !== hoje()) S.omDia = [hoje(), 0]; if (S.omDia[1] >= (ja ? 980 : 750)) return; filaOm[ja ? 'unshift' : 'push'](id); andarOmdb(); }
function andarOmdb() {
  while (omIndo < 3 && filaOm.length) (function (id) {
    omIndo++; S.omDia[1]++; var k = chaveDe('omdb'); perguntarA('https://www.omdbapi.com/?i=' + id + '&apikey=' + encodeURIComponent(k)).then(function (r) {
      if (r.st === 401 && !/limit/i.test(r.d.Error || '')) { S.apiRuim = S.apiRuim || {}; S.apiRuim.omdb = k; filaOm = []; salvar(); return pintarServicos(); } if (/limit/i.test(r.d.Error || '')) { S.omDia[1] = 1e4; filaOm = []; return; } if (r.d.Response !== 'True') return;
      var c = (r.d.Ratings || []).filter(function (y) { return y.Source === 'Rotten Tomatoes'; })[0], n = { q: Date.now() }; if (+r.d.imdbRating > 0) n.i = +r.d.imdbRating; if (c && parseInt(c.Value, 10) >= 0) n.c = parseInt(c.Value, 10); if (notas[id] && notas[id].l) n.l = notas[id].l; notas[id] = n; pintarNotas(id); try { localStorage.setItem('zapeia-notas', JSON.stringify(notas)); } catch (e) {}
    }).catch(nada).then(function () { omIndo--; andarOmdb(); });
  })(filaOm.shift());
}
/* ---------- canais do YouTube que a pessoa escolheu: entram os vídeos de 40 minutos ou mais que o dono deixa incorporar e que abrem no Brasil ---------- */
var meusYT = {}, lendoYT = {}; try { meusYT = JSON.parse(localStorage.getItem('zapeia-yt') || '{}') || {}; } catch (e) {}
function guardarYT() { try { localStorage.setItem('zapeia-yt', JSON.stringify(meusYT)); } catch (e) {} }
function chavesYT() { var l = Z.colecao('cyt').l; return Object.keys(l).map(function (i) { var n = l[i].n || 'Canal', k = 'y' + i; GRATIS[k] = [n, '#8b45ff', '#2c0f63', '', '', 'em ' + n, 'por ' + n]; return k; }); }
function yt(cam, q) { var k = chaveDe('yt'); if (!k) return Promise.reject(new Error('Cole antes a chave do YouTube.')); return perguntarA('https://www.googleapis.com/youtube/v3/' + cam + '?' + q + '&key=' + encodeURIComponent(k)).then(function (r) { if (r.st !== 200) { var t = erroYT(r); if (/não aceitou/.test(t)) { S.apiRuim = S.apiRuim || {}; S.apiRuim.yt = k; salvar(); } throw new Error(t); } return r.d; }, function () { throw new Error('O YouTube não respondeu. Confira a internet.'); }); }
function porCanal(c) {
  var q = /^channel\//i.test(c) ? 'id=' + c.slice(8) : /^user\//i.test(c) ? 'forUsername=' + encodeURIComponent(c.slice(5)) : 'forHandle=' + encodeURIComponent(c.replace(/^c\//i, '@')); dizerServ('É um canal do YouTube. Procurando os filmes.');
  return yt('channels', 'part=snippet,contentDetails&' + q).then(function (d) {
    var x = d.items && d.items[0]; if (!x) throw new Error('Não achei esse canal. Abra ele no YouTube e copie o link que tem @.'); var v = { n: String(x.snippet.title).slice(0, 40), id: x.contentDetails.relatedPlaylists.uploads };
    return lerCanalYT(x.id, v).then(function (l) { if (!l.length) throw new Error(v.n + ' não tem vídeos de 40 minutos ou mais que possam tocar aqui.'); Z.anotar('cyt', x.id, v); limparServ(); mudouServicos(); dizerServ(v.n + ' entrou em Grátis e legais, com ' + Z.conta(l.length, 'filme', 'filmes') + '.'); });
  }).catch(function (e) { dizerServ(e.message); });
}
function segundosISO(t) { var m = String(t || '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; }
function tituloYT(t) { var a = t.match(/\(((?:19|20)\d\d)\)/), p = t.replace(/\s*\((?:19|20)\d\d\)/, '').split(/\s*[|•]\s*|\s+[-–]\s+(?=filme)/i).filter(Boolean), n = /^filme\b.{0,12}complet/i.test(p[0] || '') && p[1] ? p[1] : p[0] || t; return [n.replace(/\s*[-–:]?\s*filme (?:completo|dublado).*$/i, '').trim().slice(0, 70) || t.slice(0, 70), a ? a[1] : '']; }
var GENYT = [['Terror', /terror/i], ['Suspense', /suspense|thriller/i], ['Ação', /a[çc][ãa]o\b/i], ['Comédia', /com[ée]dia/i], ['Romance', /romance/i], ['Drama', /drama/i], ['Documentário', /document/i], ['Animação', /anima[çc]/i], ['Faroeste', /faroeste|western/i], ['Infantil', /infantil/i]];
function lerCanalYT(id, v) {
  if (lendoYT[id]) return lendoYT[id]; var ids = [], r = [];
  function pagina(tok, n) { return yt('playlistItems', 'part=contentDetails&maxResults=50&playlistId=' + encodeURIComponent(v.id) + (tok ? '&pageToken=' + encodeURIComponent(tok) : '')).then(function (d) { (d.items || []).forEach(function (x) { ids.push(x.contentDetails.videoId); }); return d.nextPageToken && n < 12 ? pagina(d.nextPageToken, n + 1) : null; }); }
  function detalhe(i) {
    if (i >= ids.length) return r; return yt('videos', 'part=snippet,contentDetails,status&maxResults=50&id=' + ids.slice(i, i + 50).join(',')).then(function (d) {
      (d.items || []).forEach(function (x) {
        var c = x.contentDetails, s = x.snippet, reg = c.regionRestriction || {}, seg = segundosISO(c.duration); if (seg < 2400 || !x.status.embeddable || x.status.privacyStatus !== 'public' || (c.contentRating && c.contentRating.ytRating) || s.liveBroadcastContent !== 'none' || (reg.blocked || []).indexOf('BR') >= 0 || (reg.allowed && reg.allowed.indexOf('BR') < 0)) return;
        var n = tituloYT(s.title), th = s.thumbnails || {}, g = GENYT.filter(function (y) { return y[1].test(s.title); }).map(function (y) { return y[0]; }).slice(0, 3); r.push({ s: 'y' + id, meu: 1, y: x.id, u: 'https://www.youtube.com/watch?v=' + x.id, n: n[0], a: n[1], m: Math.round(seg / 60), g: g.length ? g : ['Filme'], i: (th.maxres || th.standard || th.high || th.medium || {}).url || '', r: (String(s.description || '').split('\n').filter(function (y) { return y.length > 90 && !/https?:|inscreva|@|#\w/i.test(y); })[0] || '').slice(0, 260), t: 'movie' });
      }); return detalhe(i + 50);
    });
  }
  return (lendoYT[id] = pagina('', 1).then(function () { return detalhe(0); }).then(function (l) { meusYT[id] = { q: Date.now(), l: l.slice(0, 400) }; guardarYT(); delete lendoYT[id]; return l; }, function (e) { delete lendoYT[id]; throw e; }));
}
/* mostra na hora o que já está guardado e confere as novidades uma vez a cada 12 horas */
function comMeusCanais(base) {
  var cs = Z.colecao('cyt').l, tem = {}, r; chavesYT(); base.forEach(function (x) { if (x.y) tem[x.y] = 1; });
  Object.keys(cs).forEach(function (i) { var m = meusYT[i]; if (chaveDe('yt') && !recusada('yt') && (!m || Date.now() - m.q > 432e5) && !(S.ytTentou && Date.now() - S.ytTentou[i] < 36e5)) { S.ytTentou = S.ytTentou || {}; S.ytTentou[i] = Date.now(); lerCanalYT(i, cs[i]).then(function () { esperaL = null; pintarServicos(); if (/^livres/.test(aqui) && paginas[aqui]) { var p = aqui.split('/'); telaLivres(paginas[aqui], p[1] || '', p[2] || ''); } }, nada); } });
  r = []; Object.keys(cs).forEach(function (i) { ((meusYT[i] || {}).l || []).forEach(function (x) { if (tem[x.y] || (S.semL && Date.now() - S.semL[x.y] < 6048e5)) return; tem[x.y] = 1; var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; }); y.ch = x.s + '-' + x.y; y.id = y.ch; r.push(y); }); }); return base.concat(r);
}
function entrarAddon(a) { S.addons.unshift(a); Z.anotarAddon(a.u, a.m); salvar(); mudou(); if (aqui === 'addons') telaAddons(paginas.addons); }
function adicionar(u) {
  u = P.endereco(u); if (!u) return Z.recado('Cole o link que termina em manifest.json ou começa com stremio://', 5000); var ja = S.addons.filter(function (a) { return a.u === u; })[0];
  if (ja) { if (!ja.conta || Z.proprios().l[u]) return Z.recado('Esse addon já está aqui'); Z.anotarAddon(u, ja.m); return Z.recado((ja.m ? ja.m.name : 'Esse addon') + ' já veio da sua conta. Agora ele fica mesmo se você desconectar o Stremio', 6000); }
  Z.recado('Abrindo o addon'); var a = { u: u }; lerManifesto(a).then(function () {
    if (a.m.behaviorHints.configurationRequired) { Z.recado(a.m.name + ' precisa ser configurado antes de entrar', 4000); return configurar(a, true); }
    var soTV = a.m.catalogs.length && a.m.catalogs.every(P.ehDeTV); entrarAddon(a); Z.recado(a.m.name + ' adicionado' + (soTV ? '. Os canais dele entram em Importar canais' : ''), soTV ? 5000 : 0);
  }, function (e) { Z.recado(e.message === 'naoaddon' ? 'Esse link não é de um addon' : 'O addon não respondeu ou não deixa o navegador ler', 5000); });
}

/* ---------- player ---------- */
var F = { aberto: false }, el = null, vd = null, PLAY = 'M413 233.5A26 26 0 0 1 413 278.5L134 439.6A26 26 0 0 1 95 417.1L95 94.9A26 26 0 0 1 134 72.4Z';
function montar() {
  if (el) return; el = document.createElement('section'); el.id = 'filme'; el.hidden = true; el.setAttribute('aria-label', 'Filme');
  el.innerHTML = '<video playsinline webkit-playsinline x-webkit-airplay="allow" preload="auto"></video><div class="legendac" aria-hidden="true"></div><div class="yt"></div><div class="pulo e" aria-hidden="true">' + ico('menos10') + '<b>10 s</b></div><div class="pulo d" aria-hidden="true">' + ico('mais10') + '<b>10 s</b></div><div class="esperaf"><div class="cenaf"><img alt="" hidden></div><div class="marcaf"><div class="titulof"></div><svg viewBox="76 50 378 412" aria-hidden="true"><path class="trilhof" d="' + PLAY + '"/><path class="cheiof" d="' + PLAY + '"/><path class="trif" d="M212 162L303.8 321H120.2Z"/></svg><b class="pctf"></b><p role="status"></p></div></div><div class="errof" hidden></div>' +
    '<div class="painelf"><header>' + '<button data-f="volta" aria-label="Voltar">' + ico('volta') + '</button><div><h2></h2><p></p></div></header><div class="meiof"><button data-f="menos" aria-label="Voltar 10 segundos">' + ico('menos10') + '</button><button data-f="toca" class="grandef" aria-label="Pausar">' + ico('pausa') + '</button><button data-f="mais" aria-label="Avançar 10 segundos">' + ico('mais10') + '</button></div><footer><div class="tempof"><span>0:00</span><input type="range" min="0" max="1000" value="0" step="1" aria-label="Posição"><span>0:00</span></div><div class="acoesf">' +
    [['legenda', 'legenda', 'Legendas'], ['audio', 'audio', 'Áudio'], ['ritmo', 'ritmo', 'Velocidade'], ['pip', 'pip', 'Janela flutuante'], ['airplay', 'airplay', 'Enviar para a TV'], ['proximo', 'proximo', 'Próximo episódio'], ['cheia', 'cheia', 'Tela cheia']].map(function (x) { return '<button data-f="' + x[0] + '" aria-label="' + x[2] + '">' + ico(x[1]) + '<span>' + x[2] + '</span></button>'; }).join('') + '</div></footer></div><button class="proxf botao forte" data-f="proximo" hidden></button>';
  /* a janelinha de opções pode ter ficado dentro do player dos canais, se foi usada em tela cheia */
  var fo = $('#escolha'); document.body.insertBefore(el, fo && fo.parentNode === document.body ? fo : null); vd = $('video', el);
  $('[data-f=legenda]', el).insertAdjacentHTML('afterend', '<button data-f="sinc" aria-label="Sincronizar legenda" hidden><svg viewBox="0 0 24 24"><path d="M4 10.500v3M8 7v10M12 4v16M16 8v8M20 10.500v3"/></svg><span>Sincronizar</span></button>');
  vd.addEventListener('playing', correrLeg); vd.addEventListener('seeked', function () { legendar(vd.currentTime); }); vd.addEventListener('loadedmetadata', lembrarSinc);
  el.addEventListener('click', clique); var r = $('input', el);
  r.addEventListener('input', function () { F.arrasta = true; var t = r.value / 1000 * (vd.duration || 0); pintaTempo(t); mostrar(); }); r.addEventListener('change', function () { var t = r.value / 1000 * (vd.duration || 0); F.arrasta = false; if (isFinite(t)) vd.currentTime = t; });
  vd.addEventListener('timeupdate', andou); vd.addEventListener('play', estado); vd.addEventListener('pause', function () { estado(); gravar(); }); vd.addEventListener('playing', function () { if (!F.tocou) anotarServidor(F.r, true); F.tocou = true; F.motivo = ''; clearTimeout(F.relogio); clearTimeout(F.tSonda); pararSondas(); el.classList.remove('esperando', 'falhou'); chegou100(); $('.errof', el).hidden = true; estado(); }); vd.addEventListener('waiting', function () { if (!el.classList.contains('falhou')) el.classList.add('esperando'); });
  vd.addEventListener('canplay', function () { etapa(94); if (F.tocou || vd.paused) { el.classList.remove('esperando'); if (vd.paused && F.parouSo) chegou100(); } }); vd.addEventListener('loadedmetadata', function () { etapa(58); }); vd.addEventListener('loadeddata', function () { etapa(78); }); vd.addEventListener('progress', function () { try { var b = vd.buffered, n = vd.readyState > 0 && b.length ? b.end(b.length - 1) - vd.currentTime : 0; if (n > 0) etapa(58 + Math.min(34, n * 7)); } catch (e) {} }); vd.addEventListener('loadedmetadata', aoCarregar); vd.addEventListener('ended', acabou); vd.addEventListener('error', function () { if (F.aberto && vd.getAttribute('src') && !F.hls) falhou(); });
  if (window.PointerEvent) el.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') mostrar(); });
}
function mostrar() { el.classList.add('mostra'); clearTimeout(F.some); F.some = setTimeout(function () { if (!vd.paused && !el.classList.contains('falhou') && $('#escolha').hidden && !F.arrasta) el.classList.remove('mostra'); }, 3600); }
function estado() { var p = vd.paused; $('.grandef', el).innerHTML = ico(p ? 'toca' : 'pausa'); $('.grandef', el).setAttribute('aria-label', p ? 'Tocar' : 'Pausar'); if (p) mostrar(); if (navigator.mediaSession) try { navigator.mediaSession.playbackState = p ? 'paused' : 'playing'; } catch (e) {} }
function pintaTempo(t) { var s = $$('.tempof span', el), d = vd.duration; s[0].textContent = tempo(t); s[1].textContent = isFinite(d) ? '-' + tempo(d - t) : d === Infinity ? 'ao vivo' : ''; var r = $('.tempof input', el), x = isFinite(d) && d ? t / d : 0; if (!F.arrasta) r.value = x * 1000; r.style.setProperty('--ja', (x * 100).toFixed(2) + '%'); }
function andou() {
  if (!F.aberto) return; semSom(); var t = vd.currentTime, d = vd.duration; if (!F.arrasta) pintaTempo(t); legendar(t); if (Date.now() - (F.grava || 0) > 5000) gravar();
  var px = $('.proxf', el), perto = F.o && F.o.prox && isFinite(d) && d > 300 && d - t < 45; if (F.o && F.o.prox && isFinite(d) && d > 300 && d - t < 150 && F.adiantei !== F.o.prox.v) { F.adiantei = F.o.prox.v; pedirFontes(F.o.t, F.o.prox.v, null, function () {}); } if (perto && px.hidden) { px.innerHTML = ico('proximo') + 'Próximo: T' + F.o.prox.ep[0] + ' E' + F.o.prox.ep[1]; px.hidden = false; } else if (!perto && !px.hidden) px.hidden = true;
}
function gravar() { F.grava = Date.now(); var t = vd.currentTime, d = vd.duration; if (!F.o || !F.tocou || !isFinite(d) || d < 60 || t < 15) return; marcar(F.o, t, d, t / d > .93 || (d > 1200 && d - t < 90)); }
function aoCarregar() { if (F.aberto && !F.yt && ehAviso(F.r, vd)) return avisou(); var p = F.comeco; F.comeco = 0; if (p > 30 && isFinite(vd.duration) && p < vd.duration * .95) try { vd.currentTime = p; } catch (e) {} vd.playbackRate = S.ritmo || 1; $('[data-f=audio]', el).hidden = faixas().length < 2; pintaTempo(p || 0); }
function abrirFilme(o, sub) {
  montar(); if (window.Sinc) window.Sinc.sair(); F.sinc = null; F.lembrei = ''; $('[data-f=sinc]', el).hidden = true;
  montar(); Z.pararTV(); F.o = o; F.yt = null; F.tocou = false; F.cues = null; F.legs = []; F.legN = ''; F.atraso = 0; F.grava = Date.now(); if (!F.aberto) { F.aberto = true; el.hidden = false; Z.corpo.classList.add('nofilme'); Z.ir('cinema/tocar'); }
  el.className = 'esperando mostra' + (el.classList.contains('deitado') ? ' deitado' : ''); $('h2', el).textContent = o && o.n ? nomeBR({ id: o.id, n: o.n }) : ''; $('header p', el).textContent = o && o.ep ? 'T' + o.ep[0] + ' E' + o.ep[1] + (o.en ? ', ' + o.en : '') : sub || ''; $('.esperaf p', el).textContent = ''; $('.errof', el).hidden = true; $('.legendac', el).innerHTML = ''; $('.proxf', el).hidden = true; $('.yt', el).innerHTML = '';
  $('[data-f=proximo]', $('.acoesf', el)).hidden = !(o && o.prox); $('[data-f=pip]', el).hidden = !(document.pictureInPictureEnabled || vd.webkitSupportsPresentationMode) || Z.naTV; $('[data-f=airplay]', el).hidden = !window.WebKitPlaybackTargetAvailabilityEvent; $('[data-f=cheia]', el).hidden = Z.naTV; $('[data-f=audio]', el).hidden = true;
  if (document.activeElement && !el.contains(document.activeElement)) document.activeElement.blur(); mostrar(); if (Z.corpo.classList.contains('teclado')) $('.grandef', el).focus();
}
function parar() { clearTimeout(F.relogio); clearTimeout(F.tSonda); pararSondas(); if (F.hls) { F.hls.destroy(); F.hls = null; } if (vd) { vd.pause(); vd.removeAttribute('src'); try { vd.load(); } catch (e) {} } }
function fecharFilme() {
  if (window.Sinc) window.Sinc.sair(); if (el) $('[data-f=sinc]', el).hidden = true;
  if (!F.aberto) return; gravar(); var yt = F.yt; if (yt) { pontoYT(); F.yt = null; } F.aberto = false; parar(); el.hidden = true; el.className = ''; $('.yt', el).innerHTML = ''; Z.corpo.classList.remove('nofilme'); if (document.pictureInPictureElement) document.exitPictureInPicture().catch(function () {}); if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); F.o = null; salvarJa(); Z.mexeuPerfil(15000);
  Object.keys(paginas).forEach(function (k) { if (/^(titulo)/.test(k)) paginas[k]._cheia = paginas[k]._cheia; }); document.title = 'Fêstiflix'; if (yt) { velho = velho || 'livres'; var pl = paginas['livre/' + yt.ch]; if (pl) telaLivre(pl, yt.ch); }
}
/* ---------- carregamento: o cenário do filme ao fundo e o play do Fêstiflix se enchendo. A conta segue as etapas de verdade: conexão, informações, primeira imagem e folga para tocar ---------- */
function etapa(n) { if (n > F.meta) { F.meta = n; F.quando = performance.now(); } }
function comecarCarga(o) {
  var c = $('.esperaf', el), i = $('.cenaf img', c), f = o && (o.f || (/^tt\d+$/.test(o.id) ? 'https://images.metahub.space/background/medium/' + o.id + '/img' : o.p)) || '', tt = $('.titulof', c), n = o ? nomeBR({ id: o.id, n: o.n || '' }) : '';
  F.meta = 4; F.pct = 0; F.exata = false; F.quando = F.desde = performance.now(); el.classList.remove('chegou'); el.classList.add('abrindo', 'esperando'); if (i._u !== f) { i.hidden = true; i._u = f; if (f) { i.onload = function () { i.hidden = false; }; i.referrerPolicy = 'no-referrer'; i.src = f; } }
  tt.innerHTML = (o && o.l ? '<img src="' + esc(o.l) + '" alt="' + esc(n) + '" referrerpolicy="no-referrer">' : '<h3>' + esc(n) + '</h3>') + (o && o.ep ? '<span>Temporada ' + o.ep[0] + ', episódio ' + o.ep[1] + '</span>' : ''); var li = $('img', tt); if (li) li.onerror = function () { var h = document.createElement('h3'); h.textContent = n; if (li.parentNode) li.parentNode.replaceChild(h, li); };
  $('p', c).textContent = ''; cancelAnimationFrame(F.quadro); var risca = $('.cheiof', c), tam = F.tam || (F.tam = risca.getTotalLength()), pct = $('.pctf', c), antes = -1, t0 = performance.now(); risca.style.strokeDasharray = tam + ' ' + tam; risca.style.strokeDashoffset = tam;
  (function anda() {
    if (!F.aberto || !el.classList.contains('abrindo')) return; var t = performance.now(), d = Math.min(.1, (t - t0) / 1000), teto = F.meta >= 100 ? 100 : F.exata ? F.meta : Math.min(97, F.meta < 30 ? 34 : F.meta + 16), alvo = F.meta >= 100 ? 100 : F.meta + (teto - F.meta) * (1 - Math.exp(-(t - F.quando) / 5000)); t0 = t;
    F.pct = Math.min(100, Math.max(F.pct, F.pct + (alvo - F.pct) * Math.min(1, d * (F.meta >= 100 ? 16 : 5)))); if (F.meta >= 100 && F.pct > 99) F.pct = 100;
    risca.style.strokeDashoffset = (tam * (1 - F.pct / 100)).toFixed(1); var n = Math.round(F.pct); if (n !== antes) { antes = n; pct.innerHTML = n + '<i>%</i>'; } F.quadro = requestAnimationFrame(anda);
  })();
}
function chegou100() { if (!el.classList.contains('abrindo') || el.classList.contains('chegou')) return; etapa(100); el.classList.add('chegou'); setTimeout(function () { if (el.classList.contains('chegou')) el.classList.remove('abrindo', 'chegou'); }, 560); }
/* toca r; se não abrir, passa para a próxima da fila sem avisar */
function tocar(r, o, fila) {
  parar0(); abrirFilme(o); F.fila = (fila || []).slice(); F.trocas = 0; F.pediu = false; F.viPC = {}; F.dizq = ''; F.motivo = ''; F.inicio = Date.now(); comecarCarga(o); var p = parou(o.v); F.comeco = p && !p.ok ? p.o : 0; document.title = (o.n || 'Filme') + ', Fêstiflix';
  carregarFonte(r); buscarLegendas(r, o); sessao(o);
}
function carregarFonte(r) {
  F.r = r; F.tocou = false; F.parouSo = false; F.ouviu = F.audioCerto = false; F.mudas = 0; var u = r.u, tem = F.fila.length > 0 && !r.lento; clearTimeout(F.relogio); clearTimeout(F.tSonda);
  if (r.tipo === 'nuvem') return liberarNuvem(r); if (!u && r.pedir) return pedirRota(r); if (PCF && r.fim === 'mkv' && !r.local && !r.daNuvem && !F.viPC[u]) { F.viPC[u] = 1; F.fila.unshift(r); return carregarFonte(rotaPC(r, u)); }
  /* com reserva, 9 s sem resposta já trocam; sem reserva, espera mais */
  F.relogio = setTimeout(function () {
    if (F.tocou || F.r !== r) return; if (tem && !vd.readyState) return falhou(); $('.esperaf p', el).textContent = 'Está demorando mais que o normal'; if (!F.hls && !vd.readyState) { vd.src = u; vd.play().catch(nada); }
    F.relogio = setTimeout(function () { if (!F.tocou && F.r === r && (!vd.readyState || F.fila.length)) falhou(); }, tem ? 9000 : 30000);
  }, tem ? 9000 : 12000);
  /* a resposta demorou: testa as duas seguintes ao mesmo tempo e fica com a que abrir primeiro */
  if (tem) F.tSonda = setTimeout(function () {
    if (F.tocou || F.r !== r || vd.readyState || F.hls && F.hls.levels && F.hls.levels.length) return; F.fila.slice(0, 2).filter(function (q) { return q.u; }).forEach(function (q) { sondar(q, 9000).then(function (s) {
      q.vivo = s; if (s === false) { F.fila = F.fila.filter(function (x) { return x !== q; }); return; } if (s !== true || !F.aberto || F.tocou || F.r !== r || vd.readyState) return; F.fila = F.fila.filter(function (x) { return x !== q; }); F.fila.push(r); soltarVideo(); pararSondas(); carregarFonte(q);
    }); });
  }, 2200);
  if (ehLista(r) && (r.local || !(Z.apple && Z.nativoHls))) Z.carregarHls().then(function () {
    if (!F.aberto || F.r !== r) return; var H = window.Hls; if (!H || !H.isSupported()) { vd.src = u; return vd.play().catch(nada); }
    var h = F.hls = new H({ maxBufferLength: 40, backBufferLength: 30, startFragPrefetch: true, abrEwmaDefaultEstimate: 2500000, startPosition: F.comeco > 30 ? F.comeco : -1 }), tentou = 0; h.on(H.Events.ERROR, function (_, d) { if (!d.fatal) return; if (d.type === H.ErrorTypes.MEDIA_ERROR && tentou++ < 2) return h.recoverMediaError(); if (!F.tocou || d.type !== H.ErrorTypes.NETWORK_ERROR || tentou++ > 3) return falhou(); h.startLoad(); });
    h.on(H.Events.AUDIO_TRACKS_UPDATED, function () { $('[data-f=audio]', el).hidden = faixas().length < 2; certarAudio(); }); h.on(H.Events.MANIFEST_PARSED, function () { etapa(36); vd.play().catch(nada); }); h.loadSource(u); h.attachMedia(vd);
  }); else { vd.src = u; var pr = vd.play(); if (pr && pr.catch) pr.catch(nada); }
}
function soltarVideo() { clearTimeout(F.relogio); clearTimeout(F.tSonda); if (F.hls) { F.hls.destroy(); F.hls = null; } vd.pause(); vd.removeAttribute('src'); try { vd.load(); } catch (e) {} }
function parar0() { if (el) { if (F.aberto) gravar(); parar(); } }
function nada(e) { if (e && e.name === 'NotAllowedError' && F.aberto) { F.parouSo = true; el.classList.remove('esperando'); if (vd.readyState > 2) chegou100(); estado(); } }
function sessao(o) { if (!navigator.mediaSession || !window.MediaMetadata) return; try { navigator.mediaSession.metadata = new MediaMetadata({ title: o.n, artist: o.ep ? 'T' + o.ep[0] + ' E' + o.ep[1] : 'Fêstiflix', artwork: o.p ? [{ src: o.p }] : [] }); [['seekbackward', function () { pular(-10); }], ['seekforward', function () { pular(10); }], ['play', function () { vd.play(); }], ['pause', function () { vd.pause(); }], ['nexttrack', o.prox ? proximo : null], ['previoustrack', null]].forEach(function (x) { try { navigator.mediaSession.setActionHandler(x[0], x[1]); } catch (e) {} }); } catch (e) {} }
/* veio o aviso no lugar do vídeo. Vai para a próxima pronta e, se nenhuma der, pede este mesmo arquivo à TorBox e espera baixar */
function avisou() {
  var r = F.r, q; r.aviso = true; F.motivo = 'Ainda está baixando no serviço do addon. Tente de novo em alguns minutos ou escolha outra';
  if (r.hash && nuvemPronta() && !F.pediu) { F.pediu = true; q = {}; Object.keys(r).forEach(function (k) { q[k] = r[k]; }); q.tipo = 'nuvem'; q.link = r.u; q.u = ''; q.vivo = false; q.aviso = false; F.fila.splice(Math.min(F.fila.length, Math.max(0, 7 - F.trocas)), 0, q); }
  $('.esperaf p', el).textContent = F.fila.length ? 'Essa ainda não está pronta. Tentando outra' : ''; falhou();
}
function falhou() {
  clearTimeout(F.relogio); if (!F.r || !(F.r.aviso || F.r.mudo)) anotarServidor(F.r, false); if (F.r && F.r.tipo !== 'nuvem') F.r.vivo = false;   /* em nuvem, vivo só diz se está pronto na TorBox */
  /* invisível para quem assiste: a próxima reserva entra no lugar, do ponto em que estava */
  if (F.aberto && F.fila && F.fila.length && F.trocas < 8 && navigator.onLine !== false) { var ja = F.tocou ? vd.currentTime : 0, q = F.fila.shift(); F.trocas++; if (pedida && q.qk && F.dizq !== q.qk && q.qk !== (F.dizq || pedida.k)) { F.dizq = q.qk; Z.recado(q.qk === pedida.k ? 'Voltando para ' + nomeQual(q.qk) : nomeQual(pedida.k) + ' não abriu agora. Tentando ' + (q.qk === 'auto' ? 'outra qualidade' : 'em ' + nomeQual(q.qk)), 4500); } if (ja > 30) F.comeco = ja; soltarVideo(); el.classList.remove('falhou'); $('.errof', el).hidden = true; if (F.tocou) comecarCarga(F.o); el.classList.add('esperando'); return carregarFonte(q); }
  el.classList.remove('abrindo', 'chegou'); el.classList.remove('esperando'); el.classList.add('falhou'); mostrar(); var e = $('.errof', el), r = F.r || {}, and = /Android/i.test(navigator.userAgent) && !Z.naTV, online = navigator.onLine !== false;
  e.innerHTML = '<h3>' + (online ? 'Essa opção não tocou' : 'Sem internet agora') + '</h3><p>' + (!online ? 'Seu ponto está guardado.' : F.motivo ? esc(F.motivo) + '.' : r.fim === 'mkv' || r.duro ? 'O formato dela não é aceito pelo navegador.' : pedida ? 'Nenhum arquivo ' + (pedida.au === 'dub' ? 'dublado ' : pedida.au === 'leg' ? 'legendado ' : '') + 'respondeu agora. Tente outra opção ou volte daqui a pouco.' : 'Nenhum link deste addon respondeu. O servidor dele pode estar fora do ar.') + '</p><div>' + (F.o && F.o.n ? '<button class="botao forte" data-f="ondeof">Ver onde está disponível</button>' : '') + '<button class="botao ' + (F.o && F.o.n ? 'leve' : 'forte') + '" data-f="outra">Escolher outra</button>' + (online && (r.fora || r.u) && !Z.naTV ? '<button class="botao leve" data-f="abrefora">' + (Z.iphone || and ? 'Abrir em outro app' : 'Copiar o link') + '</button>' : '') + '</div>'; e.hidden = false; if (Z.corpo.classList.contains('teclado')) $('button', e).focus();
}
function pular(s) { if (!isFinite(vd.duration)) return; vd.currentTime = Math.max(0, Math.min(vd.duration - 1, vd.currentTime + s)); pintaTempo(vd.currentTime); var p = $('.pulo.' + (s < 0 ? 'e' : 'd'), el); p.classList.remove('sim'); void p.offsetWidth; p.classList.add('sim'); }
function acabou() { gravar(); if (F.o && F.o.prox) proximo(); else history.back(); }
/* próximo episódio: procura a mesma fonte que a pessoa estava usando */
function proximo() {
  var o = F.o; if (!o || !o.prox) return; var d = vd.duration; if (isFinite(d) && vd.currentTime / d > .5) marcar(o, d, d, true); var px = o.prox, era = F.r; parar(); el.classList.add('esperando', 'mostra'); $('.proxf', el).hidden = true; comecarCarga({ id: o.id, n: o.n, f: o.f, l: o.l, p: o.p, ep: px.ep }); F.tocou = false; F.pedido = px.v;
  pedirFicha(o.t, o.id).then(function (m) {
    var vs = videosDe(m), n = objeto(m, o.t, o.id, vs, px.v), v = vs.filter(function (x) { return x.v === px.v; })[0], feito = false;
    pedirFontes(o.t, px.v, v && v.st, function (todas, falta) {
      if (feito || !F.aberto || F.pedido !== px.v) return; var l = todas.filter(function (r) { return r.tipo === 'video' && !r.espera && !r.aviso; }).sort(function (a, b) { return b.nota + afim(b, era) - a.nota - afim(a, era); }), igual = era && l.filter(function (r) { return r.a.m.id === era.a.m.id && (!era.grupo || r.grupo === era.grupo) && r.dub === era.dub && r.qk === era.qk; })[0];
      if (!feito && !falta && !igual && (era && era.daNuvem || !l[0] || l[0].duro) && todas.some(function (r) { return r.tipo === 'nuvem'; })) {
        feito = true; return prontasPara(todas, era).then(function (q) { if (!F.aberto || F.pedido !== px.v) return; if (q.length) return tocar(q[0], n, q.slice(1)); if (l[0] && !l[0].duro) return tocar(l[0], n, l.slice(1, 9).filter(function (r) { return !r.duro; })); escolherNaLista(); });
      }
      if (igual || (!falta && l[0] && !l[0].duro)) { feito = true; var es = igual || l[0]; return tocar(es, n, l.filter(function (r) { return r !== es && !r.duro && r.dub === es.dub; }).slice(0, 8)); } if (!falta) { feito = true; escolherNaLista(); }
      function escolherNaLista() { fecharFilme(); Z.enderecar('#cinema/' + ['fontes', o.t, o.id, px.v].map(function (x) { return encodeURIComponent(encodeURIComponent(x)); }).join('/')); abrir(['fontes', o.t, o.id, px.v].map(encodeURIComponent).join('/')); }
    });
  }, falhou);
}
function tocarYT(id, o) {
  if (!/^[\w-]{6,20}$/.test(id || '')) return; var fl = o && o.livre, p = fl && pontoL(fl), de = p ? Math.max(0, Math.floor(p[0]) - 3) : 0, web = /^https?:/.test(location.origin);
  /* no app instalado na TV a página não tem endereço, e o YouTube recusa: o player abre por uma página do site */
  F.ytde = web ? 'https://www.youtube-nocookie.com' : new URL(document.baseURI).origin;
  parar0(); abrirFilme(o && o.n ? { id: o.id, n: o.n } : { n: 'Trailer' }, fl ? o.sub : 'Trailer'); F.o = null; F.yt = fl ? { ch: fl, id: id, t: de, d: 0, pausa: false, ouviu: false } : null; el.className = 'noyt mostra' + (fl ? ' nolivre' : '');
  $('.yt', el).innerHTML = '<iframe src="' + (web ? 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&hl=pt-BR&cc_lang_pref=pt' + (fl ? '&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + (de ? '&start=' + de : '') : '') : new URL('tv/yt.html', document.baseURI).href + '?v=' + id + (de ? '&start=' + de : '')) + '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="' + (fl ? esc(o.n) : 'Trailer') + '"></iframe>';
  if (fl) { var y = F.yt, n = 0, i = setInterval(function () { if (F.yt !== y || !F.aberto || (y.ouviu && n > 3) || ++n > 60) return clearInterval(i); mandarYT({ event: 'listening' }); mandarYT({ event: 'command', func: 'addEventListener', args: ['onError'] }); }, 500); }
}
/* conversa com o player do YouTube: guarda o ponto do filme, avisa quando ele saiu do ar e obedece ao controle da TV */
function mandarYT(m) { var q = $('.yt iframe', el); m.id = 1; m.channel = 'widget'; if (q && q.contentWindow) try { q.contentWindow.postMessage(JSON.stringify(m), F.ytde); } catch (e) {} }
function comandoYT(f, a) { mandarYT({ event: 'command', func: f, args: a || [] }); }
function pontoYT() { var y = F.yt; if (!y || y.d < 60 || y.t < 30) return; S.lv = S.lv || {}; if (y.t / y.d > .95) delete S.lv[y.ch]; else S.lv[y.ch] = [Math.round(y.t), Math.round(y.d), Date.now()]; var ks = Object.keys(S.lv); if (ks.length > 40) { ks.sort(function (a, b) { return S.lv[a][2] - S.lv[b][2]; }); delete S.lv[ks[0]]; } salvar(); }
window.addEventListener('message', function (e) {
  if (!F.yt || !F.aberto || (e.origin !== F.ytde && !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin))) return; var q = $('.yt iframe', el), m; if (!q || e.source !== q.contentWindow) return; try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (x) { return; } if (!m) return; var y = F.yt, i = m.info;
  y.ouviu = true; if (m.event === 'onError' || (i && i.videoData && i.videoData.errorCode)) return caiuYT();
  if (i && typeof i === 'object') { if (i.duration) y.d = i.duration; if (typeof i.playerState === 'number') y.pausa = i.playerState !== 1 && i.playerState !== 3; if (i.currentTime) { y.t = i.currentTime; if (Date.now() - (y.g || 0) > 5000) { y.g = Date.now(); pontoYT(); } } }
});
function caiuYT() { if (F.yt.caiu) return; F.yt.caiu = true; S.semL = S.semL || {}; S.semL[F.yt.id] = Date.now(); salvar(); esperaL = null; velho = velho || 'livres'; var e = $('.errof', el); el.classList.add('falhou'); e.innerHTML = '<h3>Este filme não abriu aqui</h3><p>O canal tirou do ar ou não libera no seu país. Ele sai da sua lista por uma semana.</p><div><button class="botao forte" data-f="outra">Escolher outro</button><button class="botao leve" data-f="noyoutube">Abrir no YouTube</button></div>'; e.hidden = false; if (Z.corpo.classList.contains('teclado')) $('button', e).focus(); }
/* arquivo com mais de um áudio: Dublado abre em português, e Legendado, no original */
function certarAudio() {
  var l = F.hls ? F.hls.audioTracks : vd.audioTracks, r = F.r, pt = -1, ou = -1, nosso = false, i, x, q; if (F.audioCerto || !r || !r.qk || !l || l.length < 2) return;
  for (i = 0; i < l.length; i++) { x = ((l[i].lang || l[i].language || '') + ' ' + (l[i].name || l[i].label || '')).toLowerCase(); if (/coment|comment/.test(x)) continue; q = /^(pt|por|pob)\b|portugu|dublad|bra[sz]il/.test(x); if (q && pt < 0) pt = i; if (!q && ou < 0) ou = i; if (q && (F.hls ? F.hls.audioTrack === i : l[i].enabled)) nosso = true; }
  q = r.dub ? (nosso ? -1 : pt) : nosso && pedida && pedida.au === 'leg' ? ou : -1; F.audioCerto = true; if (q >= 0) trocarAudio(q);
}
function trocarAudio(i) { if (F.hls) F.hls.audioTrack = i; else for (var j = 0; j < vd.audioTracks.length; j++) vd.audioTracks[j].enabled = j === i; }
/* o Chrome abre arquivo com som Dolby ou DTS, mas toca mudo. Quem assiste não precisa saber: entra a próxima opção, do mesmo ponto */
function semSom() {
  if (F.ouviu || !F.tocou || F.hls || vd.muted || !vd.volume || vd.webkitAudioDecodedByteCount === undefined || !F.r || F.r.tipo !== 'video') return; if (vd.webkitAudioDecodedByteCount > 0) { F.ouviu = true; return; }
  if (!vd.webkitVideoDecodedByteCount || ++F.mudas < 14) return; F.ouviu = true; if (F.fila.length && F.trocas < 8) { F.r.mudo = true; falhou(); } else Z.recado('O som deste arquivo não toca no navegador. Tente outra qualidade', 6000);
}
function faixas() { if (F.hls) return F.hls.audioTracks.map(function (t, i) { return { i: i, n: t.name || t.lang || 'Áudio ' + (i + 1), sim: F.hls.audioTrack === i }; }); var l = vd.audioTracks, r = []; for (var i = 0; l && i < l.length; i++) r.push({ i: i, n: l[i].label || l[i].language || 'Áudio ' + (i + 1), sim: l[i].enabled }); return r; }

/* legendas: as do próprio vídeo e as dos addons, desenhadas aqui para funcionar igual em qualquer aparelho */
var LINGUAS = { pob: 'Português (Brasil)', 'pt-br': 'Português (Brasil)', pb: 'Português (Brasil)', por: 'Português', pt: 'Português', eng: 'Inglês', en: 'Inglês', spa: 'Espanhol', es: 'Espanhol', spl: 'Espanhol', ea: 'Espanhol', fre: 'Francês', fra: 'Francês', fr: 'Francês', ita: 'Italiano', it: 'Italiano', ger: 'Alemão', deu: 'Alemão', de: 'Alemão', jpn: 'Japonês', ja: 'Japonês', kor: 'Coreano', ko: 'Coreano' };
var nomeia = null; try { nomeia = new Intl.DisplayNames(['pt-BR'], { type: 'language' }); } catch (e) {}
function lingua(l) { l = String(l || '').toLowerCase(); var n = LINGUAS[l] || LINGUAS[l.split(/[-_]/)[0]]; if (!n && nomeia && /^[a-z]{2,3}([-_][a-z0-9]+)?$/.test(l)) try { n = nomeia.of(l.replace('_', '-')); } catch (e) {} return n ? maiuscula(n) : l || 'Outra'; }
function buscarLegendas(r, o) {
  var eu = o.v, h = r.s.behaviorHints || {}, l = F.legs = (r.s.subtitles || []).filter(function (x) { return x && x.url; }).map(function (x) { return { u: x.url, l: lingua(x.lang) }; }), ex = [h.videoHash && 'videoHash=' + encodeURIComponent(h.videoHash), h.videoSize && 'videoSize=' + h.videoSize, h.filename && 'filename=' + encodeURIComponent(h.filename)].filter(Boolean).join('&');
  var as = ativos().filter(function (a) { return P.atende(a.m, 'subtitles', o.t, o.v); }), falta = as.length + 1, daqui = false; F.legAuto = false; F.legRuim = {}; F.sozinha = escolherSozinha; escolherSozinha();
  function chegou() { falta--; escolherSozinha(); }
  /* filme brasileiro ou português não precisa de legenda em outra língua */
  Z.noMaximo(pedirFicha(o.t, o.id), 6000).then(function (m) { daqui = /bra[sz]il|portugal/i.test(String(m && m.country || '')); }).catch(nada).then(chegou);
  as.forEach(function (a) { pegar(P.rota(a.u, ['subtitles', o.t, o.v], ex), 15000).then(function (d) { if (!F.o || F.o.v !== eu) return; (d && d.subtitles || []).slice(0, 400).forEach(function (x) { if (x && x.url) l.push({ u: x.url, l: lingua(x.lang) }); }); }).catch(nada).then(chegou); });
  /* ordem: a língua que a pessoa escolheu por último, português do Brasil, de Portugal, inglês e espanhol. As de fora do português só entram depois que todos os addons responderam, e saem se uma melhor chegar */
  function escolherSozinha() {
    if (!F.o || F.o.v !== eu || !S.leg || (F.legN && !F.legAuto) || r.queimada || (pedida && pedida.au === 'pt') || /dublado/i.test(r.tags.join())) return;
    var pt = ['Português (Brasil)', 'Português'], q = (S.leg === 'pob' ? [] : [S.leg]).concat(pt, ['Inglês', 'Espanhol']), certas = S.leg === 'pob' ? 2 : 1, onde = F.legN ? q.indexOf(F.legN) : 99, i, x;
    for (i = 0; i < q.length && i < onde; i++) {
      if (F.legRuim[q[i]] || (i >= certas && falta > 0) || (i >= certas && daqui && pt.indexOf(q[i]) < 0)) continue;
      x = l.filter(function (y) { return y.l === q[i]; })[0]; if (x) { F.legAuto = true; F.quebradas = 0; usarLegenda(x); return; }
    }
  }
}
function usarLegenda(x) {
  if (window.Sinc) window.Sinc.sair(); F.sinc = null; F.lembrei = ''; F.legN = x.l; F.legU = x.u; F.cues = null; F.atraso = 0; var u = x.u.replace(/^http:/i, 'https:'), eu = F.o;
  return Z.noMaximo(fetch(u, { credentials: 'omit' }), 20000).then(function (r) { if (!r || !r.ok) throw new Error('legenda'); return r.arrayBuffer(); }).then(function (b) { var t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('windows-1252').decode(b); } if (F.o !== eu || F.legU !== x.u) return; F.cues = lerLegenda(t); if (!F.cues.length) throw new Error('vazia'); $('[data-f=legenda]', el).classList.add('sim'); $('[data-f=sinc]', el).hidden = false; legendar(vd.currentTime); lembrarSinc(); if (!vd.paused) correrLeg(); }).catch(function () { if (F.legU === x.u) { F.legN = ''; F.legU = ''; var i = F.legs.indexOf(x), prox = F.legs.slice(i + 1).filter(function (y) { return y.l === x.l; })[0]; if (i >= 0 && prox && (F.quebradas = (F.quebradas || 0) + 1) < 6) usarLegenda(prox); else if (F.legAuto && F.sozinha) { F.legRuim[x.l] = 1; F.sozinha(); } } });
}
function segundos(t) { var m = t.replace(',', '.').split(':').map(parseFloat); return m.length === 3 ? m[0] * 3600 + m[1] * 60 + m[2] : m[0] * 60 + m[1]; }
function lerLegenda(t) {
  var r = []; t.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/).forEach(function (b) { var m = b.match(/(\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}\s*-->\s*(\d{1,2}:)?\d{1,2}:\d{2}[.,]\d{1,3}/); if (!m) return; var q = m[0].split(/\s*-->\s*/), tx = b.slice(b.indexOf(m[0]) + m[0].length).replace(/^[^\n]*\n/, '').replace(/\{\\[^}]*\}/g, '').replace(/<(?!\/?i>)[^>]*>/gi, '').trim(); if (tx) r.push([segundos(q[0]), segundos(q[1]), esc(tx).replace(/&(?:lt|#60|#x3c);(\/?)i(?:&(?:gt|#62|#x3e);|>)/gi, '<$1i>').replace(/\n/g, '<br>')]); });
  return r.sort(function (a, b) { return a[0] - b[0]; });
}
/* F.sinc = { k: velocidade, a: atraso geral, p: [[segundo do filme, atraso]] }, medido ouvindo o filme; F.atraso = o que a pessoa mexeu por cima */
function desvioA(t) { var s = F.sinc, p = s && s.p, i; if (!s) return 0; if (!p || !p.length) return s.a; if (t <= p[0][0]) return p[0][1]; for (i = 1; i < p.length; i++) if (t <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; }
function desvioLeg(t) { var s = F.sinc; return (s ? t - (t - desvioA(t)) / s.k : 0) + (F.atraso || 0); }
function legendar(t) {
  var c = $('.legendac', el), h = ''; if (F.cues) { t -= desvioLeg(t); var l = F.cues, a = 0, b = l.length, m, i; while (a < b) { m = (a + b) >> 1; if (l[m][0] <= t) a = m + 1; else b = m; } for (i = Math.max(0, a - 12); i < a; i++) if (l[i][1] >= t) h += (h ? '<br>' : '') + l[i][2]; }
  if (c._h !== h) { c._h = h; c.innerHTML = h ? '<span>' + h + '</span>' : ''; }
}
var quadroLeg = 0;
function correrLeg() { cancelAnimationFrame(quadroLeg); (function vai() { if (!F.aberto || !F.cues || vd.paused) return; legendar(vd.currentTime); quadroLeg = requestAnimationFrame(vai); })(); }
/* o ajuste fica guardado por vídeo e por legenda; só volta se o vídeo tiver a mesma duração, porque outra versão tem outro tempo */
function guardarSinc() { var o = F.o, m = S.sinc = S.sinc || {}; if (!o || !F.legU || !isFinite(vd.duration)) return; if (!F.sinc && !F.atraso) delete m[o.v]; else m[o.v] = { u: F.legU, d: Math.round(vd.duration * 10) / 10, s: F.sinc && { k: F.sinc.k, a: F.sinc.a, p: F.sinc.p, auto: F.sinc.auto }, m: F.atraso || 0, q: Date.now() }; var ks = Object.keys(m); if (ks.length > 60) { ks.sort(function (a, b) { return m[a].q - m[b].q; }); delete m[ks[0]]; } salvar(); }
function lembrarSinc() {
  if (!F.o || !F.cues || !isFinite(vd.duration) || F.lembrei === F.legU + vd.duration) return; F.lembrei = F.legU + vd.duration; var g = (S.sinc || {})[F.o.v]; F.sinc = null; F.atraso = 0; if (g && g.u === F.legU && Math.abs(g.d - vd.duration) < 1.5) { F.sinc = g.s || null; F.atraso = g.m || 0; } legendar(vd.currentTime);
  if ((F.sinc && F.sinc.auto) || (S.sincAuto && !F.atraso)) { var cu = F.cues; setTimeout(function () { if (F.aberto && F.cues === cu) Z.biblioteca('sinc.js').then(function () { if (F.aberto && F.cues === cu) window.Sinc.entrou(paraSinc()); }).catch(nada); }, 6000); }
}
function paraSinc() { return { F: F, S: S, el: el, vd: vd, ico: ico, tempo: tempo, salvar: salvar, guardar: guardarSinc, legendar: legendar, desvio: desvioLeg, desvioA: desvioA, pular: pular, mostrar: mostrar, ehLista: ehLista }; }
function abrirSinc() { if (!F.cues) return Z.recado('Escolha uma legenda primeiro'); Z.biblioteca('sinc.js').then(function () { window.Sinc.abrir(paraSinc()); }, function () { Z.recado('Não abriu. Confira a internet'); }); }
function menuLegenda() {
  var n = {}, ord = []; F.legs.forEach(function (x) { if (!n[x.l]) { n[x.l] = 0; ord.push(x.l); } n[x.l]++; }); ord.sort(function (a, b) { var p = ['Português (Brasil)', 'Português', 'Inglês', 'Espanhol'], x = p.indexOf(a), y = p.indexOf(b); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y) || a.localeCompare(b); });
  if (!ord.length) return Z.recado('Nenhuma legenda para este vídeo');
  Z.escolher('Legendas', [['', 'Desligada']].concat(F.cues ? [['sinc', 'Sincronizar esta legenda']] : []).concat(F.cues && n[F.legN] > 1 ? [['outra', 'Trocar por outra versão em ' + F.legN]] : []).concat(ord.slice(0, 40).map(function (l) { return ['l' + l, l, n[l]]; })), F.legN ? 'l' + F.legN : '', function (k) {
    if (k === 'sinc') return abrirSinc();
    if (k === 'outra') { var l = F.legs.filter(function (x) { return x.l === F.legN; }), i = 0; l.forEach(function (x, j) { if (x.u === F.legU) i = j; }); F.legAuto = false; return usarLegenda(l[(i + 1) % l.length]).then(function () { Z.recado('Versão ' + ((i + 1) % l.length + 1) + ' de ' + l.length); }); }
    if (!k) { if (window.Sinc) window.Sinc.sair(); F.sinc = null; $('[data-f=sinc]', el).hidden = true; F.cues = null; F.legN = F.legU = ''; S.leg = ''; salvar(); $('[data-f=legenda]', el).classList.remove('sim'); return legendar(0); } k = k.slice(1); S.leg = /^Portugu/.test(k) ? 'pob' : k; salvar(); F.quebradas = 0; F.legAuto = false; usarLegenda(F.legs.filter(function (x) { return x.l === k; })[0]);
  });
}
function telaCheia() {
  var d = document, r = d.documentElement; if (d.fullscreenElement) { d.exitFullscreen(); return; } if (r.requestFullscreen && !Z.iphone) return r.requestFullscreen().then(function () { try { screen.orientation.lock('landscape').catch(nada); } catch (e) {} }, girar); girar();
}
/* iPhone: o site não pode entrar em tela cheia, então o vídeo vira de lado dentro do app */
function girar() { el.classList.toggle('deitado'); }
var FF = {
  volta: function () { history.back(); }, toca: function () { if (vd.paused) vd.play().catch(nada); else vd.pause(); }, menos: function () { pular(-10); }, mais: function () { pular(10); }, legenda: menuLegenda, proximo: proximo, cheia: telaCheia, outra: function () { history.back(); }, noyoutube: function () { window.open('https://www.youtube.com/watch?v=' + F.yt.id, '_blank', 'noopener'); }, ondeof: function () { window.open('https://www.justwatch.com/br/busca?q=' + encodeURIComponent(nomeBR({ id: F.o.id, n: F.o.n })), '_blank', 'noopener'); },
  audio: function () { var l = faixas(), s = l.filter(function (x) { return x.sim; })[0]; Z.escolher('Áudio', l.map(function (x) { return [x.i, x.n]; }), s ? s.i : 0, trocarAudio); },
  ritmo: function () { Z.escolher('Velocidade', [[.75, '0,75x'], [1, 'Normal'], [1.25, '1,25x'], [1.5, '1,5x'], [2, '2x']], S.ritmo || 1, function (r) { S.ritmo = r; vd.playbackRate = r; salvar(); }); },
  pip: function () { if (document.pictureInPictureElement) document.exitPictureInPicture(); else if (vd.requestPictureInPicture) vd.requestPictureInPicture().catch(nada); else if (vd.webkitSetPresentationMode) vd.webkitSetPresentationMode('picture-in-picture'); }, airplay: function () { vd.webkitShowPlaybackTargetPicker(); },
  abrefora: function () { var u = F.r.fora || F.r.u; if (Z.iphone) return Z.escolher('Abrir em outro app', [['vlc', 'VLC'], ['inf', 'Infuse'], ['c', 'Copiar o link']], null, function (o) { abrirFora(o, u); }); abrirFora(/Android/i.test(navigator.userAgent) ? 'and' : 'c', u); }
};
FF.sinc = abrirSinc;
var ultimoToque = [0, 0];
function clique(e) {
  if (window.Sinc && window.Sinc.aberto()) { e.stopPropagation(); return FF.toca(); }
  e.stopPropagation(); var b = e.target.closest('button'); if (b && b.dataset.f) { FF[b.dataset.f](); if (F.aberto) mostrar(); return; } if (e.target.closest('.tempof,.errof')) return mostrar(); if (el.classList.contains('noyt')) return mostrar();
  if ('ontouchstart' in window) { var r = el.getBoundingClientRect(), dt = el.classList.contains('deitado'), x = dt ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, agora = Date.now(); if (agora - ultimoToque[0] < 320 && (x < .36 || x > .64)) { pular(x < .5 ? -10 : 10); ultimoToque = [agora, x]; return; } ultimoToque = [agora, x]; if (el.classList.contains('mostra') && !vd.paused) el.classList.remove('mostra'); else mostrar(); return; }
  if (e.target === vd || e.target === el || e.target.closest('.legendac,.painelf')) { FF.toca(); mostrar(); }
}
/* controle da TV e teclado dentro do player */
function tecla(e, dir) {
  if (F.aberto && window.Sinc && window.Sinc.aberto() && $('#escolha').hidden && window.Sinc.tecla(e, dir)) return true;
  if (!F.aberto || !$('#escolha').hidden) return false; var c = e.keyCode, k = e.key, a = document.activeElement, v = el.classList.contains('mostra'), faixa = a && a.type === 'range';
  if (c === 10009 || c === 461 || k === 'Escape' || k === 'Backspace') { e.preventDefault(); if (document.fullscreenElement && k === 'Escape') return true; if (v && !vd.paused && Z.naTV && !el.classList.contains('falhou')) { el.classList.remove('mostra'); a && a.blur(); return true; } history.back(); return true; }
  if (F.yt && !F.yt.caiu) {
    if (dir === 'cima') { e.preventDefault(); $('[data-f=volta]', el).focus(); return true; } if (dir === 'baixo') { e.preventDefault(); if (a) a.blur(); return true; } if (c === 13 && a && a.tagName === 'BUTTON') return false;
    if (c === 13 || c === 415 || c === 19 || c === 10252 || k === 'MediaPlayPause' || k === ' ' || k === 'k') { e.preventDefault(); comandoYT(F.yt.pausa ? 'playVideo' : 'pauseVideo'); return true; } if (dir || c === 412 || c === 417) { e.preventDefault(); F.yt.t = Math.max(0, F.yt.t + (dir === 'esquerda' || c === 412 ? -10 : 10)); comandoYT('seekTo', [F.yt.t, true]); return true; } return false;
  }
  if (el.classList.contains('noyt')) return false;
  if (c === 415 || c === 19 || c === 10252 || k === 'MediaPlayPause' || ((k === ' ' || k === 'k') && !(a && a.tagName === 'BUTTON' && el.contains(a)))) { e.preventDefault(); FF.toca(); mostrar(); return true; } if (c === 412) { pular(-10); return true; } if (c === 417) { pular(10); return true; }
  if (k === 'f' && !Z.naTV) { telaCheia(); return true; } if (k === 'c') { menuLegenda(); return true; }
  if (c === 13) { if (!v) { e.preventDefault(); mostrar(); $('.grandef', el).focus(); return true; } mostrar(); return true; }
  /* na TV, da barra do tempo o controle desce para o primeiro botão, que é Legendas */
  if (Z.naTV && v && faixa && dir === 'baixo') { var pa = Z.visiveis($('.acoesf', el))[0]; if (pa) { e.preventDefault(); mostrar(); pa.focus(); return true; } }
  if (dir) { e.preventDefault(); Z.corpo.classList.add('teclado'); if ((!v && (dir === 'esquerda' || dir === 'direita')) || (faixa && (dir === 'esquerda' || dir === 'direita'))) { pular(dir === 'esquerda' ? -10 : 10); if (faixa) mostrar(); return true; } var era = v; mostrar(); if (!era || !el.contains(a) || a === el) { $('.errof', el).hidden ? $('.grandef', el).focus() : $('.errof button', el).focus(); return true; } var n = Z.vizinho(a, dir, Z.visiveis(el)); if (n) n.focus(); return true; }
  return false;
}

/* ---------- toques ---------- */
var CL = {
  passad: function (d, b) { var s = b.closest('.destaque'); if (s && s._passa) s._passa(+d.k); },
  volta: function () { if (history.length > 1 && F.veio !== false) history.back(); else Z.ir('cinema'); }, buscar: function () { ir('buscar'); }, addons: function () { ir('addons'); }, biblioteca: function () { ir('quero'); },
  verq: function () { ir('quero'); }, contaq: function () { Z.ir('config/filmes'); }, ligarq: function (d) { ir(d.k); }, abaq: function (d) { var pg = paginas.inicio; if (pg._aba === d.k) return; pg._aba = d.k; pg._cedo = 0; pg._l = null; pintarQuero(pg); if (Z.corpo.classList.contains('teclado')) Z.focar($('.abasq .sim', pg), true); },
  lerq: function () { if (!S.lbx) return; deuErro = {}; Z.recado('Lendo a sua lista'); lerQuero(true).then(function () { Z.recado(erroQ || 'Lista atualizada', 4000); }); },
  copiarfw: function () { Z.biblioteca('quero.js').then(function () { var t = window.Quero.botaoFilmow(SITEFW), c = navigator.clipboard; if (c && c.writeText) c.writeText(t).then(function () { Z.recado('Copiado. Agora crie o favorito', 4000); }, nao); else nao(); function nao() { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); document.execCommand('copy'); document.body.removeChild(x); Z.recado('Copiado. Agora crie o favorito', 4000); } }, function () { Z.recado('Não carregou. Confira a internet'); }); },
  colarfw: function () { var x = $('#colafw'), c = navigator.clipboard; if (x.value.trim()) return receberFw(x.value, true); function nao() { x.hidden = false; x.focus(); if (!x._ok) { x._ok = true; x.addEventListener('input', function () { if (/fw1\./.test(x.value)) receberFw(x.value, true); }); } Z.recado('Cole a lista no campo', 4000); } if (!c || !c.readText) return nao(); c.readText().then(function (t) { receberFw(t, true); }, nao); },
  usarfw: usarFw, largarfw: function () { chegouFw = null; pintarFw(); }, abrirfw: function () { window.open('https://filmow.com/', '_blank', 'noopener'); }, pegarfw: function (d) { S.fwx = d.k; feitosQ = 0; salvar(); velho = 'tudo'; pintarFw(); Z.recado('Lista de @' + d.k + ' neste perfil'); CL.verq(); },
  tirarfw: function () { Z.escolher('Desconectar o Filmow?', [[1, 'Só deste perfil'], [2, 'Apagar a lista de todos os aparelhos'], [0, 'Manter']], null, function (s) { if (!s) return; if (s === 2) Z.anotar('fw', S.fwx, null); S.fwx = ''; salvar(); velho = 'tudo'; pintarFw(); Z.recado('Filmow desconectado'); }); },
  buscarn: function (d, b) { var n = $('.foto b', b).textContent; ir('buscar'); setTimeout(function () { var c = $('#buscacine'); if (!c) return; c.value = n; c.dispatchEvent(new Event('input', { bubbles: true })); }, 400); },
  ligarlb: function () {
    var c = $('#lbnome'), p = $('.lbf .dizs', paginas.letterboxd), b = $('.lbf .botao', paginas.letterboxd); function diz(t) { p.textContent = t; b.disabled = false; } if (!c || b.disabled) return; if (!c.value.trim()) { c.focus(); return diz('Falta o nome de usuário.'); } b.disabled = true; p.textContent = 'Lendo a sua lista. Listas grandes levam alguns segundos.';
    Z.biblioteca('quero.js').then(function () {
      var u = window.Quero.usuario(c.value); if (!u) return diz('Escreva só o nome de usuário, como aparece no link do seu perfil.');
      return lerDe(u).then(function (r) { if (!r.l.length) return diz('A Watchlist de @' + u + ' está vazia ou fechada. No Letterboxd, deixe ela visível para todos.'); S.lbx = u; erroQ = ''; feitosQ = 0; salvar(); velho = 'tudo'; pintarLb(); Z.recado(Z.conta(r.l.length, 'título', 'títulos') + ' na sua lista'); if (aqui === 'letterboxd') ir('quero'); }, function (e) { diz(e.message); });
    }, function () { diz('Não carregou. Confira a internet.'); });
  },
  tirarlb: function () { Z.escolher('Desconectar o Letterboxd?', [[1, 'Desconectar'], [0, 'Manter']], null, function (s) { if (!s) return; delete QV[S.lbx]; guardar2('zapeia-quero', QV); S.lbx = ''; salvar(); velho = 'tudo'; telaLb(paginas.letterboxd); Z.recado('Letterboxd desconectado'); }); },
  conectar: function () { if (aqui !== 'addons') ir('addons'); setTimeout(conectar, 80); }, semconvite: function (d, b) { S.semConvite = 1; salvar(); var s = b.closest('.convite'); s.parentNode.removeChild(s); },
  titulo: function (d) { ir('titulo', d.t, d.id); }, ir: function (d) { ir.apply(null, partes(d.k)); }, trocar: function (d) { var p = partes(d.k); Z.enderecar('#cinema/' + p.map(function (x) { return encodeURIComponent(encodeURIComponent(x)); }).join('/')); abrir(p.map(encodeURIComponent).join('/')); }, filtro: function (d, b) { var eu = paginas.inicio, f = $('.filtros', eu), y = b && f.contains(b) ? f.getBoundingClientRect().top : null; filtro = d.k; telaInicio(eu); if (filtro === 'quero' && !separarQ().ja.length) $('.destaque', eu).classList.add('nada'); if (y === null) vista.scrollTop = 0; else vista.scrollTop += $('.filtros', eu).getBoundingClientRect().top - y; andarQuero(); if (filtro === 'quero') lerQuero(); if (Z.corpo.classList.contains('teclado')) Z.focar($('.filtros .sim', paginas.inicio), true); },
  siteL: function (d) { window.open(GRATIS[d.k][4], '_blank', 'noopener'); }, tocaL: function () { var x = paginas[aqui]._x; tocarYT(x.y, { n: x.n, livre: x.ch, sub: GRATIS[x.s][0] + ', no YouTube' }); }, abrirL: function () { window.open(paginas[aqui]._u, '_blank', 'noopener'); }, abrirU: function (d) { window.open(d.u, '_blank', 'noopener'); },
  fontes: function (d) { var p = aqui.split('/'); ir('fontes', p[1], p.slice(2).join('/'), d.v); }, continuar: function (d) { ir('titulo', d.t, d.id); }, temporada: function (d) { temporada(paginas[aqui], +d.k); if (Z.corpo.classList.contains('teclado')) Z.focar($('.epis .ficha.sim', paginas[aqui]), true); }, trailer: function (d) { tocarYT(d.k, { n: paginas[aqui]._l.n, id: paginas[aqui]._l.id }); },
  guardar: function (d, b) {
    var l = paginas[aqui]._l, o = ondeEsta(l.id); if (o && o !== 'aqui') return Z.recado('Está na sua lista do ' + o + '. Para tirar, mude por lá', 4500);
    if (o) { delete S.lib[l.id]; (S.lx = S.lx || {})[l.id] = Date.now(); } else S.lib[l.id] = { id: l.id, t: l.t, n: l.n, p: l.p, f: l.f, l: l.l, a: l.a, g: l.g, d: l.d.slice(0, 300), q: Date.now() }; salvar(); Z.mexeuPerfil(); velho = velho || 'linhas'; if (paginas.inicio) paginas.inicio._l = null; o = ondeEsta(l.id);
    b.setAttribute('aria-pressed', !!o); b.innerHTML = rotuloQ(l.id); Z.recado(S.lib[l.id] ? 'Entrou na Lista para ver' : o ? 'Continua na lista, porque está no seu ' + o : 'Saiu da Lista para ver', 4000);
  },
  tiravisto: function () { var pg = paginas[aqui], k = aqui.split('/'), l = pg._l; tirarVisto(l.id, nomeBR(l), function () { var y = vista.scrollTop; telaTitulo(pg, k[1], k.slice(2).join('/')); vista.scrollTop = y; }); },
  tiralivre: function () { var pg = paginas[aqui], x = pg._x; Z.escolher('Esquecer onde você parou em ' + x.n + '?', [[1, 'Esquecer'], [0, 'Manter']], null, function (sim) { if (!sim) return; delete S.lv[x.ch]; salvar(); velho = velho || 'livres'; telaLivre(pg, x.ch); Z.recado('Na próxima vez, começa do início'); }); },
  denovo: function () { telaTitulo(paginas[aqui], aqui.split('/')[1], aqui.split('/').slice(2).join('/')); }, audio: function (d) { var pg = paginas[aqui]; if (pg._au === d.k) return; pg._au0 = d.k; S.au = d.k; salvar(); pintarFontes(pg, pg._todas, pg._falta, pg._total); },
  qualidade: function (d) { assistirEm(paginas[aqui], d.k); }, maisop: function () { var pg = paginas[aqui]; pg._mais = !pg._mais; pintarFontes(pg, pg._todas, pg._falta, pg._total); },
  tocar: function (d) { var pg = paginas[aqui], g = d.g && pg._gs && pg._gs[+d.g]; pedida = null; escolherFonte(pg, pg._todas[+d.k], g ? reservas(pg._gs, g) : []); }, maisfontes: function () { var pg = paginas[aqui]; pg._lim = (pg._lim || 30) + 60; pintarFontes(pg, pg._todas, pg._falta, pg._total); },
  abrirliga: function () { if (ligando) window.open(ligando.l, '_blank', 'noopener'); }, cancelar: function () { if (ligando) ligando.fim = true; ligando = null; pintarConta(); }, puxar: function () { puxarConta().then(function (n) { Z.recado(n === null ? 'O Stremio não respondeu agora' : 'Conta atualizada'); }); pintarConta(); }, sair: function () { Z.escolher('Desconectar do Stremio em todos os seus aparelhos?', [[1, 'Desconectar'], [0, 'Manter']], null, function (s) { if (s) { sair(); Z.recado('Conta desconectada'); } }); },
  adicionar: function () { Z.perguntar('Link do addon', '', adicionar, 8000); }, configurar: function (d) { configurar(S.addons[+d.k]); }, abrircfg: function () { if (!cfgAlvo) return; if (Z.naTV && cfgAlvo.p.length > 900) return Z.recado('O link deste addon é grande demais para um QR Code. Configure pelo celular, em Addons', 6000); window.open(cfgAlvo.p, '_blank', 'noopener'); },
  colarcfg: function () {
    var x = $('#linkcfg'), c = navigator.clipboard; if (x.value.trim()) return salvarConfig(x.value); function nao() { x.focus(); dizerCfg('Cole o link no campo.'); } if (Z.naTV || !c || !c.readText) return nao();
    c.readText().then(function (t) { if (!P.endereco(t)) return dizerCfg('O que está copiado não é o link do addon. Copie o link na página dele e tente de novo.'); x.value = t.trim(); salvarConfig(t); }, nao);
  }, ligar: function (d, b) { var a = S.addons[+d.k]; a.on = a.on === false; if (a.on) delete a.on; salvar(); velho = 'tudo'; b.setAttribute('aria-checked', a.on !== false); b.parentNode.classList.toggle('off', a.on === false); }, tirar: function (d) { var a = S.addons[+d.k], sub = substitui(a.u); Z.escolher('Remover ' + (a.m ? a.m.name : a.nome || 'o addon') + ' de todos os perfis' + (Z.guardado.nuvem ? ' e aparelhos' : '') + '?' + (sub && S.conta ? ' Volta o da sua conta do Stremio.' : ''), [[1, 'Remover'], [0, 'Manter']], null, function (s) { if (!s) return; Z.anotarAddon(a.u, null, true); S.addons.splice(S.addons.indexOf(a), 1); salvar(); velho = 'tudo'; telaAddons(paginas.addons); if (sub && S.conta) puxarConta(); }); },
  denovonota: function (d) { falhaNotas = ''; pedirNotas(d.v, 'movie', true); pintarNotas(d.v); }, chave: function () { voltarPara = aqui; ir('servicos'); },
  reconhecer: function () { var c = $('#colaserv'); colarServico(c ? c.value : ''); }, abrirserv: function (d) { window.open(SERVS[d.k][2], '_blank', 'noopener'); },
  ligarleg: function () { var l = S.addons.filter(function (a) { return /opensubtitles/i.test((a.m && a.m.id || '') + ' ' + a.u) && !barrado(a); }), a; if (l.length) { l.forEach(function (x) { delete x.on; }); salvar(); mudouServicos(); return Z.recado('Legendas ligadas'); } a = { u: PADRAO[3], base: 1 }; lerManifesto(a).then(function () { S.addons.push(a); salvar(); mudouServicos(); Z.recado('Legendas ligadas'); }, function () { Z.recado('O OpenSubtitles não respondeu. Tente daqui a pouco'); }); },
  tirarserv: function (d) { Z.escolher('Desligar o ' + SERVS[d.k][0] + '?', [[1, 'Desligar'], [0, 'Manter']], null, function (s) { if (!s) return; if (d.k === 'mdb') Z.guardarChave(''); else Z.anotar('api', d.k, null); mudouServicos(); Z.recado(SERVS[d.k][0] + ' desligado'); }); },
  tirarcanal: function (d) { var c = Z.colecao('cyt').l[d.k]; Z.escolher('Tirar ' + (c && c.n || 'o canal') + '?', [[1, 'Tirar'], [0, 'Manter']], null, function (s) { if (!s) return; Z.anotar('cyt', d.k, null); delete meusYT[d.k]; guardarYT(); mudouServicos(); }); },
  parecido: function (d) { Z.recado('Abrindo'); tm(d.k + '/external_ids').then(function (x) { if (x.imdb_id) ir('titulo', /^tv/.test(d.k) ? 'series' : 'movie', x.imdb_id); else Z.recado('Este título ainda não tem ficha'); }, function () { Z.recado('O TMDB não respondeu'); }); },
  lertudo: function (d, b) { $('.sinopse', paginas[aqui]).classList.remove('curta'); b.parentNode.removeChild(b); }, original: function (d, b) { var pg = paginas[aqui], x = pg._textos, en = pg._en = !pg._en; $('.sinopse', pg).textContent = en ? x[1] : x[0]; $('.sinopse', pg).classList.remove('curta'); b.textContent = en ? 'Ver em português' : 'Ver a original'; $('.sinopse', pg).classList.remove('semtexto'); var l = $('[data-cine=lertudo]', pg); if (l) l.parentNode.removeChild(l); },
  editarserv: function (d, b) { var h = b.closest('.hub'), e = !h.classList.contains('editando'); pintarMenu(h, e); if (Z.corpo.classList.contains('teclado')) Z.focar($(e ? '.bloco' : '.titulohub .ficha', h), true); },
  ocultaserv: function (d, b) { var fora = S.semServ, n = document.createElement('div'); if (fora[d.k]) delete fora[d.k]; else fora[d.k] = 1; S.meuServ = 1; salvar(); n.innerHTML = blocoEditar(d.k, !fora[d.k]); n = n.firstChild; b.parentNode.replaceChild(n, b); if (Z.corpo.classList.contains('teclado')) Z.focar(n, true); },
  servico: function (d, b) { var h = b.closest('.hub'), i = selServ.indexOf(d.k), v; if (i < 0) selServ.push(d.k); else selServ.splice(i, 1); mostrarSel(h); v = $('.painels', h).getBoundingClientRect(); if (i < 0 && v.top > window.innerHeight * .62) Z.rolar(vista, 'top', vista.scrollTop + v.top - window.innerHeight * .34); },
  limparserv: function (d, b) { var h = b.closest('.hub'); selServ = []; mostrarSel(h); if (Z.corpo.classList.contains('teclado')) Z.focar($('.bloco', h), true); },
  editarcat: function (d, b) { var x = b.closest('.editcat'), abrir = !$('.cats10', x); if (!abrir) { telaInicio(paginas.inicio); return; } x.innerHTML = htmlEditarCat(x._fs, true); if (Z.corpo.classList.contains('teclado')) Z.focar($('.cats10 .ficha', x), true); },
  vercat: function (d, b) { var v = S.verCat || (S.verCat = {}), s = !v[d.k]; if (s) v[d.k] = 1; else delete v[d.k]; S.meuCat = 1; salvar(); b.classList.toggle('sim', s); b.setAttribute('aria-pressed', s); }, aba: function (d) { var pg = paginas[aqui]; abaDoServico(pg, +d.k); if (Z.corpo.classList.contains('teclado')) Z.focar($('.tira.sim', pg), true); },
  canaistodos: function () { Z.importarAddon(comCanais().map(function (a) { return a.u; }).join('\n')); }, canais: function (d) { Z.importarAddon(S.addons[+d.k].u); }
};
function partes(k) { var p = k.split('/'); return p[0] === 'lista' ? ['lista', p[1]].concat(p.length > 2 ? [p.slice(2).join('/')] : []) : p; }
firmarGuardados();
/* na TV, login e chave são pelo celular, com QR Code (tv.js) */
if (Z.naTV) {
  var abrirSite = CL.abrirserv, PELO_CEL = ['tmdb', 'yt', 'mdb', 'omdb'];
  var peloCel = function (s) { window.TV.chave(s, function (x) { var r = reconhecer(x), k = r && r.tipo === 'chave' && r.s === s ? r.v : x.trim(); return Promise.resolve(ligarServ(s, k)).then(function () {
    /* na ficha, a nota entra na hora no lugar do botão Ligar */
    var q = aqui.split('/'); if (chaveDe(s) && q[0] === 'titulo') { Z.focar($('.fichac .botao', paginas[aqui]), true); pedirNotas(q[2], q[1], true); pintarNotas(q[2]); }
    return chaveDe(s) ? { ok: 1, m: SERVS[s][0] + ' ligado na TV.' } : { ok: 0, m: 'O ' + SERVS[s][0] + ' não aceitou essa chave. Copie de novo.' }; }); }); };
  CL.abrirserv = function (d) { if (window.TV && PELO_CEL.indexOf(d.k) >= 0) peloCel(d.k); else abrirSite(d); };
  CL.chave = function () { if (window.TV) peloCel('mdb'); else ir('servicos'); };
}
window.Cinema = { buscarEm: buscarEm, conectarAqui: conectarAqui, servicos: mudouServicos, proprios: function () { if (!juntarProprios()) return; pronto = null; salvarJa(); preparar().then(mudou); }, emCurso: function () { return emCurso().length; }, conta: function () { return puxarConta(true); }, letterboxd: function () { tentouQ = 0; deuErro = {}; return lerQuero(true).then(function () { var g = QV[S.lbx]; return erroQ && !g ? null : g ? g.l.length : 0; }); },
  /* ajustes, Letterboxd e conta do Stremio que chegaram de outro aparelho da mesma pessoa */
  vestir: function (m) {
    var ks = Object.keys(m); if (!ks.length) return; ks.forEach(function (k) {
      var v = m[k]; if (k === 'conta') { if (!v) { if (S.conta) sair(true); } else if (typeof v.k === 'string' && v.k !== S.contaRuim && !(S.conta && v.u && S.conta.u === v.u)) { S.conta = { k: v.k, email: String(v.email || ''), u: String(v.u || '') }; delete S.contaRuim; } }
      else if (k === 'desl') { juntarProprios(); S.addons.forEach(function (a) { if (a.on === false) delete a.on; }); S.deslE = Array.isArray(v) ? v : []; desligarE(); }
      else if (v === null) delete S[k]; else S[k] = v;
    }); pronto = null; guardados = {}; ordemGuardados = []; salvarJa(); mudouServicos(); mudou(); if (m.lbx) { tentouQ = 0; lerQuero(true); }
  }, salvar: salvarJa, chegou: function () { velho = velho || 'linhas'; if (vista && aqui === 'inicio' && paginas.inicio && !F.aberto && !Z.corpo.classList.contains('teclado')) { linhasDaPessoa(paginas.inicio); if (velho === 'linhas') velho = ''; } }, travar: function () { travado = true; }, familia: function () { if (juntarFamilia()) { mudou(); if (aqui === 'addons' && paginas.addons) telaAddons(paginas.addons); } }, abrir: abrir, clique: function (f, d, b) { if (CL[f]) { if (paginas[aqui]) paginas[aqui]._foco = b; CL[f](d, b); } }, tecla: tecla, aberto: function () { return F.aberto; }, atualizar: function () { guardados = {}; ordemGuardados = []; if (S.lbx) { tentouQ = 0; deuErro = {}; lerQuero(true); } return (S.conta ? puxarConta() : Promise.resolve()).then(function () { if (vista && aqui === 'inicio') telaInicio(paginas.inicio); }); }, _: { F: F, lerLegenda: lerLegenda, julgar: julgar, entrar: entrar, lerNotas: lerNotas, premios: premios, S: S, nomes: nomes } };
})(window.Zapeia);
