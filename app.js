/* Fêstiflix: TV ao vivo a partir dos dados do iptv-org.
   JavaScript de propósito "antigo" (ES2015) para abrir também no navegador das TVs Samsung. */
(function () {
'use strict';

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var corpo = document.body, UA = navigator.userAgent;
var naTV = /Tizen|SMART-TV|SmartTV|Web0S|NetCast|HbbTV|BRAVIA|GoogleTV|AFT[A-Z]/i.test(UA);
var apple = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && /Safari/.test(UA) && !/Chrome|Chromium|Edg/.test(UA));
var iphone = /iPhone|iPod/.test(UA);
if (naTV) { corpo.classList.add('natv'); if (!document.querySelector('link[href="tv.css"]')) { var folhaTV = document.createElement('link'); folhaTV.rel = 'stylesheet'; folhaTV.href = 'tv.css'; document.head.appendChild(folhaTV); } }

var GRUPOS = [['aberta', 'TV aberta'], ['noticias', 'Notícias'], ['esportes', 'Esportes'], ['filmes', 'Filmes e séries'], ['infantil', 'Infantil e animes'], ['musica', 'Música'],
  ['entretenimento', 'Entretenimento'], ['cultura', 'Cultura e educação'], ['agro', 'Agro e natureza'], ['religiosos', 'Religiosos'], ['publicos', 'Canais públicos'], ['variedades', 'Regionais e variedades'],
  ['samsung', 'Samsung TV Plus'], ['lg', 'LG Channels'], ['tcl', 'TCL Channel'], ['pluto', 'Pluto TV'], ['soul', 'Soul TV']];
/* dali em diante são os serviços grátis de onde o canal vem. Servem de filtro, mas não são categoria: todo canal deles também tem o seu tema */
var TEMAS = 12;
function bandeira(p, grande) { p = p === 'UK' ? 'GB' : p; return /^[A-Z]{2}$/.test(p || '') ? '<img class="band" src="bandeiras/' + (grande ? 'g/' : 'p/') + p.toLowerCase() + '.webp" alt="" decoding="async">' : ''; }
function bandeiras(ps, n) { return ps.length ? '<span class="paises">' + ps.slice(0, n).map(function (p) { return bandeira(p); }).join('') + (ps.length > n ? '<em>+' + (ps.length - n) + '</em>' : '') + '</span>' : ''; }

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function limpo(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
function conta(n, um, varios) { return n.toLocaleString('pt-BR') + ' ' + (n === 1 ? um : varios); }

/* o Android avisa quando dá para instalar. O aviso só serve guardado, para o botão do tutorial usar depois */
var avisoInstalar = null; window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); avisoInstalar = e; });
/* toda entrada no app começa pela abertura. Quando é o próprio app que recarrega, ela não repete, a não ser que a pessoa tenha tocado em Atualizar agora: aí a versão nova reabre pela abertura, no mesmo perfil.
   zapeia-dentro diz como foi a volta: abre = com a abertura, segue = sem ela. As versões até a 83 escreviam sempre 1, e nelas quem conta é a tela em que o botão fica */
var faltaAbrir = true, cortina = null, atualizou = false, pediuVersao = 0;
try { var volta = sessionStorage.getItem('zapeia-dentro'); sessionStorage.removeItem('zapeia-dentro'); atualizou = volta === 'abre' || (volta === '1' && /^#config(\/ajuda)?$/.test(location.hash)); faltaAbrir = !volta || atualizou; } catch (e) {}
function acabouDePedir() { return Date.now() - pediuVersao < 9e4; }
/* nova: está recarregando porque chegou uma versão */
function recarregar(nova) { try { sessionStorage.setItem('zapeia-dentro', nova && acabouDePedir() ? 'abre' : 'segue'); } catch (e) {} location.reload(); }
/* ---------- o que fica guardado neste aparelho ---------- */
var guardado = { fav: [], rec: [], vol: 1, mudo: false, sabe: {}, dev: {}, quedas: {} };
try { var lido = JSON.parse(localStorage.getItem('zapeia') || '{}'); Object.keys(lido).forEach(function (k) { guardado[k] = lido[k]; }); } catch (e) {}
/* computador: Windows e Mac têm um programa para baixar. Ele é montado em pc/ e fica em Releases, sempre no mesmo endereço.
   Fica vazio na TV, no celular, no tablet, no Xbox e dentro do próprio programa, que se apresenta em window.FestiflixPC. */
var PC = naTV || window.FestiflixPC ? '' : /Windows NT/.test(UA) && !/Xbox|Phone/.test(UA) ? 'Windows' : /Macintosh/.test(UA) && !(navigator.maxTouchPoints > 1) ? 'Mac' : '';
function baixarPC(qual) { var a = document.createElement('a'); a.href = 'https://github.com/Subversivo011/zapeia/releases/download/programa/Festiflix-' + ((qual || PC) === 'Mac' ? 'Mac.dmg' : 'Windows.exe'); a.download = ''; a.rel = 'noopener'; document.body.appendChild(a); a.click(); document.body.removeChild(a); }
var salvarDepois;
function salvar() { if (travado) return; clearTimeout(salvarDepois); salvarDepois = setTimeout(function () { try { localStorage.setItem('zapeia', JSON.stringify(guardado)); } catch (e) {} }, 250); }
/* sabe[id] = [quando, deu certo?, endereço que tocou, motor que tocou] */
function falhouHaPouco(id) { var s = guardado.sabe[id]; return !!s && !s[1] && Date.now() - s[0] < 12 * 36e5; }

/* ---------- dados ---------- */
var brasil = [], mundo = [], info = { idiomas: [], paises: {} }, porId = {}, esperaMundo = null;
var meus = [], base = { br: [], mundo: [], idiomas: [] };   /* meus = canais importados pela pessoa, guardados só neste aparelho */
function pegar(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
function indexar(l) { l.forEach(function (c) { porId[c.i] = c; }); return l; }
/* são mais de 11 mil canais. Na TV, abrir essa lista de uma vez congela a tela: ela é lida em pedaços, com respiro entre um e outro, e mais devagar enquanto a pessoa usa o controle.
   Cada canal começa com {"i": e dentro de um texto as aspas vêm com barra, então o corte nunca cai no meio de um canal */
var pressaMundo = false, ultimaTecla = 0;
function pegarEmPartes(u) {
  return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (x) {
    return new Promise(function (ok, erro) {
      var l = [], de = 1, fim = x.lastIndexOf(']');
      (function pedaco() {
        if (!pressaMundo && Date.now() - ultimaTecla < 700) return void setTimeout(pedaco, 300);
        try { var ate = x.indexOf('},{"i":', de + 60000); ate = ate < 0 || ate > fim ? fim : ate + 1; if (ate > de) Array.prototype.push.apply(l, JSON.parse('[' + x.slice(de, ate) + ']')); } catch (e) { return erro(e); }
        de = ate + 1; if (ate >= fim) return ok(l); setTimeout(pedaco, pressaMundo ? 0 : 30);
      })();
    });
  });
}
function carregarMundo(calma) {
  if (!calma) pressaMundo = true;
  if (!esperaMundo) esperaMundo = (naTV ? pegarEmPartes : pegar)('dados/mundo.json').then(function (d) { base.mundo = d; recompor(); }).catch(function (e) { esperaMundo = null; throw e; });
  return esperaMundo;
}
function recompor() {
  var br = meus.filter(function (c) { return !c.o; }), fora = meus.filter(function (c) { return c.o; }), n = {};
  brasil = br.concat(base.br); mundo = fora.concat(base.mundo); porId = {}; indexar(base.br); indexar(base.mundo); indexar(meus);
  fora.forEach(function (c) { n[c.o[0]] = (n[c.o[0]] || 0) + 1; });
  info.idiomas = base.idiomas.map(function (l) { var x = n[l[0]]; if (!x) return l; l = l.slice(); l[2] += x; if (l[4] !== undefined) l[4] += x; return l; });
}
/* guarda no banco do navegador, que aguenta listas grandes */
function banco(fazer) {
  return new Promise(function (ok, erro) {
    if (!window.indexedDB) return erro(new Error('sem banco'));
    var p = indexedDB.open('zapeia', 1); p.onupgradeneeded = function () { p.result.createObjectStore('dados'); }; p.onerror = function () { erro(p.error); };
    p.onsuccess = function () { var d = p.result, t = d.transaction('dados', 'readwrite'), q = fazer(t.objectStore('dados')); t.oncomplete = function () { d.close(); ok(q.result); }; t.onerror = t.onabort = function () { d.close(); erro(t.error); }; };
  });
}
var antes = null;   /* onde cada canal estava antes da última organização, para poder desfazer */
/* cada canal leva a hora da última mudança (q) e o que foi apagado deixa a hora, para juntar as coleções de vários navegadores sem perder nada */
var apagados = {}, fotos = {};
/* lb = logo achado pela busca: entra na conta para chegar aos outros navegadores */
function foto(c) { return JSON.stringify([c.n, c.g, c.o || 0, c.u, c.x || 0, c.d || 0].concat(c.lb ? [c.l || c.lg] : [])); }
function fotografar() { fotos = {}; meus.forEach(function (c) { if (!c.fm) fotos[c.i] = [foto(c), c.q || 0]; }); }
function carimbar() {
  var tem = {}, mudou = false, t = Date.now();
  meus.forEach(function (c) { if (c.fm) return; tem[c.i] = 1; var f = foto(c), a = fotos[c.i]; if (a && a[0] === f) return; c.q = Math.max(t, (c.q || 0) + 1, (apagados[c.i] || 0) + 1); delete apagados[c.i]; fotos[c.i] = [f, c.q]; mudou = true; });
  Object.keys(fotos).forEach(function (k) { if (!tem[k]) { apagados[k] = Math.max(t, fotos[k][1] + 1); delete fotos[k]; mudou = true; } });
  return mudou;
}
function lerMeus() {
  return banco(function (o) { return o.get('meus'); }).then(function (l) {
    meus = l || []; return Promise.all([banco(function (o) { return o.get('antes'); }), banco(function (o) { return o.get('apagados'); })]).then(function (r) { antes = meus.length && r[0] || null; apagados = r[1] || {}; }, function () {});
  }, function () { try { meus = JSON.parse(localStorage.getItem('zapeia-meus') || '[]'); } catch (e) { meus = []; } }).then(fotografar);
}
function gravarMeus() {
  if (carimbar()) agendarNuvem(); familiaMudou();
  return banco(function (o) { o.put(apagados, 'apagados'); return o.put(meus, 'meus'); }).catch(function () { localStorage.setItem('zapeia-meus', JSON.stringify(meus)); });
}
function nomeIdioma(k) { for (var i = 0; i < info.idiomas.length; i++) if (info.idiomas[i][0] === k) return info.idiomas[i][1]; return k; }
/* canais que falharam neste aparelho vão para o fim da lista */
function tocouAqui(c) { var s = guardado.sabe[c.i]; return !!s && !!s[1]; }
/* canal do Brasil que recusou o teste conta como bom: o teste é feito de fora, e a recusa costuma ser trava de país.
   e: 1 so no player do aparelho | 2 recusou | 3 demorou | 4 sem conexão segura | 5 não respondeu */
/* link http numa página https: só toca aqui se a pessoa liberou no navegador */
function semCadeado(u) { return location.protocol === 'https:' && u.slice(0, 5) === 'http:'; }
/* a Pluto TV só libera seus canais fora do site dela para quem toca direto no aparelho (iPhone, TV); no Chrome, abre o site oficial, que é grátis */
function idPluto(c) { var m = /jmp2\.uk\/plu-([0-9a-f]{24})/.exec(c.u.join(' ')); return m ? m[1] : ''; }
/* boa parte do Samsung TV Plus vem só em HEVC: toca no iPhone e na TV, mas depende da placa de vídeo no computador */
var hevc = null;
function tocaHevc() {
  if (naTV) return true; if (apple) return !!window.ManagedMediaSource; if (hevc === null) { var M = window.MediaSource, t = 'video/mp4; codecs="hvc1.1.6.L120.90"'; hevc = !!(M && M.isTypeSupported && M.isTypeSupported(t)) || !!document.createElement('video').canPlayType(t); }
  return hevc;
}
/* c.h: 1 = só existe em HEVC; lista = quais endereços são HEVC */
/* HEVC em trechos .ts (Samsung TV Plus, LG): o player do iPhone só tira o som. Lá esses endereços vão para o fim e tocam pelo motor próprio */
function ehHevc(c, u) { return c.h === 1 || (Array.isArray(c.h) && c.h.indexOf(c.u.indexOf(u)) >= 0); }
function hevcNoFim(c, us) { return apple && c.h && c.h !== 1 ? us.filter(function (u) { return !ehHevc(c, u); }).concat(us.filter(function (u) { return ehHevc(c, u); })) : us; }
function enderecos(c) { return hevcNoFim(c, enderecos0(c)); }
function enderecos0(c) { if (c._u) return c._u.concat(c.u.filter(function (u) { return c._u.indexOf(u) < 0; })).slice(0, 6); return c.h && c.h !== 1 && !tocaHevc() ? c.u.filter(function (u, i) { return c.h.indexOf(i) < 0; }) : c.u.slice(); }
function semHevc(c) { return c.h === 1 && !tocaHevc(); }
function soPluto(c) { return guardado.pluto === 0 && c.u.every(function (u) { return /jmp2\.uk\/plu-/.test(u); }); }
/* atalho: no iPhone, o link http entregue pelo player do sistema. 1 = funcionou neste aparelho, 0 = não funciona
   ponte: um servidor da própria pessoa que busca em http e entrega em https (pasta ponte) */
function tocaHttp() { return !!guardado.misto || !!guardado.ponte || guardado.atalho === 1; }
function soFora(c) { return !tocaHttp() && !naTV && c.u.every(semCadeado); }
function secao(c) { return tocouAqui(c) ? 0 : soPluto(c) ? 2 : c.m ? (falhouHaPouco(c.i) ? 1 : soFora(c) ? 2 : 0) : c.e === 4 && tocaHttp() ? 0 : falhouHaPouco(c.i) ? 1 : c.e === 5 ? 3 : c.e === 4 ? 2 : c.e === 3 && !(!c.o && c.g[0] === 0) || c.e === 2 && c.o ? 1 : 0; }
function arrumar(l) { var p = [[], [], [], []]; l.forEach(function (c) { var s = secao(c); p[s === 1 && !falhouHaPouco(c.i) ? 0 : s].push(c); }); return p[0].concat(p[1], p[2], p[3]); }
var AVISOS = [null, ['Podem não abrir', 'Não responderam ao último teste, que é feito de fora do Brasil. Alguns só abrem no país deles.'],
  ['Abrem fora do Fêstiflix', 'Este navegador não toca estes canais aqui dentro. Um toque abre no lugar certo.'], ['Fora do ar', 'O endereço não funcionou no último teste. Se o canal voltar, ele sobe sozinho.']];
/* devolve a lista em ordem e, para a tela, a mesma lista com os títulos de cada parte */
/* rodapé das listas: nada some sem explicação */
function foraDoAr(n) { return n > 0 ? '<p class="sumidos">' + (n === 1 ? '1 canal está fora do ar agora. Ele volta' : n.toLocaleString('pt-BR') + ' canais estão fora do ar agora. Cada um volta') + ' a aparecer sozinho quando o sinal voltar.</p>' : ''; }
/* modo normal: some o que está fora do ar. O que só abre fora do Fêstiflix continua, e canal importado só some se falhou neste aparelho */
function visivel(c) {
  var s = guardado.sabe[c.i], d = guardado.dev[c.i], caiu = s && !s[1];
  if (foraDaqui(c)) return !caiu && c.e !== 5;
  if (c.m) return !caiu && !(d && (d[1] === 0 || (d[1] === 2 && !naTV)) && (!s || d[0] > s[0]));
  return estaNoAr(c);
}
function quantos(l) { return l[4] !== undefined ? l[4] : l[2]; }
function separar(l) {
  var p = [[], [], [], []], canais = [], tela = []; l.forEach(function (c) { p[secao(c)].push(c); });
  p.forEach(function (x, i) { if (!x.length) return; if (i) tela.push({ divisa: AVISOS[i], n: x.length }); canais = canais.concat(x); tela = tela.concat(x); });
  return { canais: canais, tela: tela };
}
function vivos(l) { return l.filter(visivel); }

/* ---------- canais numerados: "Canal 1", "Canal 2", "Canal 3"... aparecem como um só, e o toque pergunta qual ---------- */
var SELO = /[\s\-–|:.(\[]+(full ?hd|ultra ?hd|fhd|uhd|hd|sd|4k|8k|h\.?26[45]|x26[45]|hevc|avc|1080[pi]?|720[pi]?|480p?|2160p?|50 ?fps|60 ?fps|hdr|hq|lq|raw|alt(?:ernativ[oa])?|backup|reserva)[)\]\s]*$/i, gruposV = {}, nGrupo = 0;
function partes(c) {
  if (c._pt && c._pt.n === c.n) return c._pt;
  var n = c.n.replace(/[²³¹*#]+/g, ' ').trim(), q = [], x = 0, m, k; while ((m = n.match(SELO)) && m.index > 1) { q.unshift(/^alt/i.test(m[1]) ? 'Alt' : /^(backup|reserva)/i.test(m[1]) ? 'Reserva' : m[1].toUpperCase()); n = n.slice(0, m.index).trim(); }
  if ((m = n.replace(/[(\[]\s*(\d{1,2})\s*[)\]]$/, ' $1').match(/^(.*[^\d\s\-–|:.#])[\s\-–|:.#]*0*(\d{1,2})$/)) && +m[2]) { n = m[1]; x = +m[2]; }
  k = limpo(n).replace(/[^a-z0-9+&]/g, ''); if (k.length < 3 || /^(canal|channel|rede|radio|webtv|novo)$/.test(k)) k = '';
  /* fora do Brasil, "Canal 1" e "Canal 2" costumam ser canais diferentes: só juntam se o logo e o país forem os mesmos */
  if (k && c.o) k += '|' + c.o[0] + (c.m ? '' : '|' + (c.p || '') + '|' + (c.l || c.lg || c.i));
  return (c._pt = { n: c.n, b: n, k: k, x: x, q: q.join(' ') });
}
/* devolve a mesma lista com cada família num lugar só. html: como desenhar, para refazer se um deles cair */
function juntar(l, html) {
  var por = {}, r = []; l.forEach(function (c) { if (c.divisa) { por = {}; return r.push(c); } var k = partes(c).k; if (!k) return r.push(c); if (por[k]) return por[k].push(c); por[k] = [c]; r.push(por[k]); });
  return r.map(function (x) { return !Array.isArray(x) ? x : x.length > 1 ? grupo(x, html) : x[0]; });
}
function grupo(l, html) {
  l = l.slice().sort(function (a, b) { var x = partes(a), y = partes(b); return x.x - y.x || x.q.length - y.q.length; }); var cara = l.filter(function (c) { return c.l || c.lg; })[0] || l[0], g = Object.create(cara), k = 'G' + (++nGrupo);
  g.n = partes(l[0]).b; g._b = g._t = g._pt = null; g._gp = k; g._ql = l.length; gruposV[k] = { t: g.n, l: l.map(function (c) { return c.i; }), html: html }; return g;
}
/* o que escrever em cada botão: o número e, se houver dois iguais, a qualidade */
function rotulos(l) {
  var tem1 = l.some(function (c) { return partes(c).x === 1; }), so = {}, usados = {}, ns; l.forEach(function (c) { so[partes(c).x || (tem1 ? 0 : 1)] = (so[partes(c).x || (tem1 ? 0 : 1)] || 0) + 1; }); ns = Object.keys(so).length;
  return l.map(function (c) { var p = partes(c), x = p.x || (tem1 ? 0 : 1), r = ns === 1 ? p.q || 'Normal' : (x || 'Principal') + (so[x] > 1 && p.q ? ' ' + p.q : ''), f = r, i = 2; while (usados[f]) f = r + ' (' + i++ + ')'; usados[f] = 1; return f; });
}
function doGrupoV(k, tambem) { return gruposV[k].l.map(function (i) { return porId[i]; }).filter(function (c) { return c && (c === tambem || visivel(c)); }); }
function perguntarQual(k, cb) {
  var l = doGrupoV(k, atual), rs = rotulos(l), ult = atual && l.indexOf(atual) >= 0 ? atual.i : guardado.rec.filter(function (i) { return l.some(function (c) { return c.i === i; }); })[0];
  if (l.length < 2) { if (l[0]) cb(l[0]); else recado('Saiu do ar agora. Volta a aparecer quando o sinal voltar.', 4000); return; }
  escolher(gruposV[k].t, l.map(function (c, i) { return [c.i, rs[i]]; }), ult, function (i) { if (porId[i]) cb(porId[i]); }); $('.opcoes', folha).classList.add('numeros');
}
function idDe(c) { return '" data-i="' + esc(c.i) + (c._gp ? '" data-gp="' + c._gp : ''); }
function opcoesDe(c) { return c._gp ? conta(c._ql, 'opção', 'opções') : ''; }
/* um da família caiu ou voltou: o quadro se ajusta no lugar */
function refazerGrupo(b) {
  var g = gruposV[b.dataset.gp], l = doGrupoV(b.dataset.gp); if (!b.parentNode || (g && l.length === g.l.length)) return; if (!l.length || !g.html) return b.parentNode.removeChild(b);
  var t = document.createElement('div'), foco = document.activeElement === b; t.innerHTML = g.html(l.length > 1 ? grupo(l, g.html) : l[0]); var n = t.firstChild; b.parentNode.replaceChild(n, b); if (foco) n.focus();
}
function doGrupo(l, g) { return g < 0 ? l : l.filter(function (c) { return c.g.indexOf(g) >= 0; }); }

/* ---------- ícones das categorias: desenhados para o Fêstiflix, com uma parte acesa em cada um ---------- */
var ICONES = [
  '<path d="m11 3.5 5 6 5-6"/><rect class="a" x="4" y="9.500" width="24" height="17" rx="4.500"/><rect x="4" y="9.500" width="24" height="17" rx="4.500"/><path d="M11 21.500v-2.500M16 21.500v-5M21 21.500v-7.500"/>',
  '<path class="a" d="M9 11h7v6H9z"/><path d="M5 9a2.500 2.500 0 0 1 2.500-2.500h13A2.500 2.500 0 0 1 23 9v15.500a2.500 2.500 0 0 0 2.500 2.500h-17A3.500 3.500 0 0 1 5 23.500zM23 13h4.500v11.500a2.500 2.500 0 0 1-2 2.500M9 11h7v6H9zM9 21.500h10M19.200 12h.1M19.200 16h.1"/>',
  '<path class="a" d="m16 10.800 5.100 3.700-2 6h-6.200l-2-6z"/><circle cx="16" cy="16" r="12"/><path d="m16 10.800 5.100 3.700-2 6h-6.200l-2-6zM16 4v6.800M21.100 14.500l6.300-2.100M19.100 20.500l3.900 5.200M12.900 20.500 9 25.700M10.900 14.500l-6.300-2.100"/>',
  '<path class="a" d="M4.500 13.500h23V25a2.500 2.500 0 0 1-2.500 2.500H7A2.500 2.500 0 0 1 4.500 25z"/><path d="M4.500 13.500h23V25a2.500 2.500 0 0 1-2.500 2.500H7A2.500 2.500 0 0 1 4.500 25zM4.500 13.500l-.9-4.200a2 2 0 0 1 1.500-2.400l18.700-4a2 2 0 0 1 2.400 1.500l.9 4.100-22.600 5zM10.700 5.700l3 5.700M17.500 4.300l3 5.600"/><path d="m13.800 17.500 5.700 3-5.700 3z"/>',
  '<circle class="a" cx="7.800" cy="8.800" r="4"/><circle class="a" cx="24.200" cy="8.800" r="4"/><ellipse class="a" cx="16" cy="21.300" rx="4.800" ry="3.700"/><path d="M11.300 7.600a10.800 10.800 0 0 1 9.400 0 4 4 0 1 1 5.300 5.300 10.800 10.800 0 1 1-20 0 4 4 0 1 1 5.300-5.300z"/><path d="M12 15.300v.2M20 15.300v.2M14.700 19.800h2.600L16 21.300zM16 21.300v1.200"/>',
  '<circle class="a" cx="8.800" cy="24" r="3.800"/><circle class="a" cx="23.200" cy="21" r="3.800"/><circle cx="8.800" cy="24" r="3.800"/><circle cx="23.200" cy="21" r="3.800"/><path d="M12.600 24V8.200L27 5v16M12.600 13.400 27 10.200"/>',
  '<path class="a" d="M10.300 19h11.400c-.6 3.200-2.800 5-5.700 5s-5.100-1.800-5.700-5z"/><path d="M5 6.500c3.300 1.300 7 2 11 2s7.700-.7 11-2V15c0 7-4.300 11.700-11 13.500C9.300 26.700 5 22 5 15zM9.600 14.400c1.200-1.300 3-1.300 4.200 0M18.200 14.400c1.200-1.300 3-1.300 4.200 0M10.300 19h11.400c-.6 3.200-2.800 5-5.700 5s-5.100-1.800-5.700-5z"/>',
  '<path class="a" d="M16 9.300C13 7 8.700 6.200 4 6.600v17.600c4.700-.4 9 .4 12 2.700z"/><path d="M16 9.300C13 7 8.700 6.200 4 6.600v17.600c4.700-.4 9 .4 12 2.700 3-2.300 7.300-3.100 12-2.700V6.600c-4.700-.4-9 .4-12 2.700zM16 9.300v17.600M20.500 13c1.300-.4 2.600-.6 4-.7M20.500 18c1.300-.4 2.600-.6 4-.7"/>',
  '<path class="a" d="M16 19C9.200 19.500 5 15.500 4.500 8 12 8 16 12 16 19z"/><path d="M16 19C9.200 19.500 5 15.500 4.500 8 12 8 16 12 16 19zM16 15c.2-6.300 4-10.200 11.500-10.500C27.700 11.800 23.500 15.500 16 15zM16 15v13M8.500 28h15"/>',
  '<path class="a" d="M16 3c2.800 3.300 3.900 5.300 3.900 7.300a3.900 3.900 0 0 1-7.800 0C12.100 8.300 13.200 6.300 16 3z"/><path d="M16 3c2.800 3.300 3.900 5.300 3.900 7.300a3.900 3.900 0 0 1-7.800 0C12.100 8.300 13.200 6.300 16 3zM16 14.200V18M11.500 18h9v10.500h-9zM8 28.500h16M6 7.500l2 .9M26 7.500l-2 .9M5 13.500h2.200M27 13.500h-2.200"/>',
  '<path class="a" d="M4 12.500 16 4.500l12 8z"/><path d="M4 12.500 16 4.500l12 8zM8 12.500V23M13.300 12.500V23M18.700 12.500V23M24 12.500V23M5.500 23h21M3.500 27.500h25"/>',
  '<circle class="a" cx="16" cy="11" r="3.200"/><path d="M16 3.500a7.500 7.500 0 0 1 7.500 7.500c0 5-7.500 11.500-7.500 11.500S8.500 16 8.500 11A7.500 7.500 0 0 1 16 3.500z"/><circle cx="16" cy="11" r="3.200"/><path d="M8.300 18.300 4 19.700V28l7.800-2.300L20 28l8-2.300v-8.200l-4.200 1"/>'
];
var ICONES2 = { fav: '<path class="a" d="m16 5 3.400 6.900 7.600 1.100-5.500 5.400 1.300 7.600-6.800-3.600L9.200 26l1.300-7.600L5 13l7.600-1.100z"/><path d="m16 5 3.400 6.900 7.600 1.100-5.500 5.400 1.300 7.600-6.800-3.600L9.200 26l1.300-7.600L5 13l7.600-1.100z"/>', todos: '<rect class="a" x="5" y="5" width="9.500" height="9.500" rx="3"/><rect class="a" x="17.500" y="17.500" width="9.500" height="9.500" rx="3"/><rect x="5" y="5" width="9.500" height="9.500" rx="3"/><rect x="17.500" y="5" width="9.500" height="9.500" rx="3"/><rect x="5" y="17.500" width="9.500" height="9.500" rx="3"/><rect x="17.500" y="17.500" width="9.500" height="9.500" rx="3"/>', mundo: '<ellipse class="a" cx="16" cy="16" rx="5.200" ry="12"/><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="5.200" ry="12"/><path d="M4.800 12h22.400M4.800 20h22.400"/>', visto: '<path class="a" d="M16 16V9a7 7 0 0 1 7 7z"/><path d="M5.200 13A11.200 11.200 0 1 1 5 18M5 7.500V13h5.500M16 9.500V16l4.500 2.700"/>', meus: '<path class="a" d="M5 20h22v4.500a2.500 2.500 0 0 1-2.500 2.500h-17A2.500 2.500 0 0 1 5 24.500z"/><path d="M16 5v13M10.500 12.800 16 18.300l5.500-5.500M5 18.500v6A2.500 2.500 0 0 0 7.500 27h17a2.500 2.500 0 0 0 2.500-2.500v-6"/>', tvs: '<rect class="a" x="3.500" y="6.500" width="19" height="13" rx="3"/><rect x="3.500" y="6.500" width="19" height="13" rx="3"/><path d="M26 11h.5a2.500 2.500 0 0 1 2.500 2.500V21a3.500 3.500 0 0 1-3.500 3.500H13M9.500 24.500h-1"/>' };
function icone(k) { var d = typeof k === 'number' ? ICONES[k] : ICONES2[k]; return d ? '<svg class="ic" viewBox="0 0 32 32" aria-hidden="true">' + d + '</svg>' : ''; }
/* marcas dos serviços grátis, com a imagem oficial de cada uma */
var MARCAS = { 12: ['samsung.svg', '#0c3a5c,#120c1e'], 13: ['lg.png', '#6b1420,#1c0a14'], 14: ['tcl.svg', '#5a1712,#190b12'], 15: ['pluto.png', '#4a4400,#14120c'], 16: ['soul.png', '#2b5468,#10161f'] };
function marcaDoServico(i) { return MARCAS[i] ? '<img src="marcas/' + MARCAS[i][0] + '" alt="" decoding="async">' : ''; }
function fundoDaMarca(i) { return MARCAS[i] ? ' style="--a:' + MARCAS[i][1].split(',')[0] + ';--b:' + MARCAS[i][1].split(',')[1] + '"' : ''; }

/* ---------- desenho dos canais ---------- */
/* c.f: nada = logo recortado no escuro | 2 recortado na própria cor | 3 arte que cobre o bloco | 4 arte larga */
function fundoDe(c) { return c.l || (c.lg && c.k) ? c.f === 1 ? ' placa' : c.f === 2 ? ' chapa' : c.f ? ' arteira' + (c.f === 4 ? ' larga' : '') : '' : c.lg ? ' solto' : ' sologo'; }
function corDe(c) { if (c.k) return '#' + c.k; if (c.l || c.lg) return '#1d0d40'; var t = TONS[temaDe(c)]; return t ? t.split(',')[0] : '#6328cf'; }
function estiloDe(c) { return ' style="--cor:' + corDe(c) + (c.f > 2 ? ';--logo:url(' + (c.l ? 'logos/' + c.l + '.webp' : c.lg.replace(/["'()<>\\\s;]/g, function (x) { return '%' + x.charCodeAt(0).toString(16); })) + ')' : '') + '"'; }
/* no celular Brasil e Mundo dividem uma aba só */
var PAR_CANAIS = '<div class="par"><button data-vai="brasil" class="sim">Brasil</button><button data-vai="idiomas">Mundo</button></div>';
function marca(c) { return c.l ? '<img src="logos/' + c.l + '.webp" alt="" decoding="async">' : c.lg ? '<img src="' + esc(c.lg) + '" data-nome="' + esc(c.n) + '" alt="" decoding="async" referrerpolicy="no-referrer">' : '<b>' + esc(c.n) + '</b>' + icone(temaDe(c)); }
/* logo de fora que não carregou vira o nome do canal */
document.addEventListener('error', function (e) { var i = e.target; if (i && i.tagName === 'IMG' && i.dataset.nome) { var b = document.createElement('b'); b.textContent = i.dataset.nome; var v = i.parentNode, d = v && v.closest && v.closest('[data-i]'), c = d && porId[d.dataset.i]; if (!v) return; ['solto', 'chapa', 'arteira', 'larga'].forEach(function (k) { v.classList.remove(k); }); if (v.classList.contains('vidro')) { v.classList.add('sologo'); } v.replaceChild(b, i); if (c && v.classList.contains('sologo') && !$('.ic', v)) b.insertAdjacentHTML('afterend', icone(temaDe(c))); } }, true);
var ESTRELA = '<i class="estrela"><svg viewBox="0 0 24 24"><path d="m12 4.3 2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/></svg></i>';
function nota(c) { return c.p !== undefined ? (info.paises[c.p] || '') : ''; }
function htmlCanal(c, comNota) {
  if (c.divisa) return '<div class="divisa"><h2>' + c.divisa[0] + ' <span>' + c.n.toLocaleString('pt-BR') + '</span></h2><p>' + c.divisa[1] + '</p></div>';
  return '<button class="canal' + classesDe(c) + idDe(c) + '" aria-label="' + esc(c.n) + (c._gp ? ', ' + opcoesDe(c) : '') + '">' +
    '<span class="vidro' + fundoDe(c) + '"' + estiloDe(c) + '>' + marca(c) + ESTRELA + '</span>' +
    '<span class="nome">' + esc(c.n) + '</span>' + (c._gp ? '<span class="nota">' + opcoesDe(c) + '</span>' : comNota && nota(c) ? '<span class="nota">' + bandeira(c.p) + esc(nota(c)) + '</span>' : !c.o && passando(c) ? '<span class="nota">' + esc(passando(c).t) + '</span>' : '') + '</button>';
}
function htmlLingua(l) {
  var proprio = l[3] || l[1], ps = l[5] || [];
  return '<button class="canal lingua" data-l="' + esc(l[0]) + '" aria-label="' + esc(l[1]) + ', ' + conta(quantos(l), 'canal', 'canais') + '"><span class="vidro">' + bandeira(ps[0], true) + '<i class="tom"></i>' + bandeiras(ps.slice(1), 4) +
    '<b' + (proprio.length > 11 ? ' class="longa"' : '') + ' lang="' + esc(l[0]) + '">' + esc(proprio) + '</b></span><span class="nome">' + esc(l[1]) + '</span><span class="nota">' + conta(quantos(l), 'canal', 'canais') + '</span></button>';
}

/* ---------- telas ---------- */
var palco = $('#palco'), vistas = {}, viva = null, listas = {}, nLista = 0;
/* ---------- a mesma cara do On demand: blocos coloridos, painel na cor de quem foi escolhido e faixa no alto ---------- */
var DESENHOS = {
  feito: '<path d="M5 12.6l4.6 4.6L19.2 7.400"/>', relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  lupa: '<circle cx="10.600" cy="10.600" r="6"/><path d="m15.200 15.200 5 5"/>', volta: '<path d="m14.500 5-7 7 7 7"/>', vai: '<path d="m9.500 5 7 7-7 7"/>', toca: '<path d="M8 5.500v13l11-6.500z" fill="currentColor" stroke="none"/>', tv: '<path d="M4 5.500h16v11H4zM9 20h6"/>',
  engrenagem: '<path d="M10.10 5.16L10.27 2.66L13.73 2.66L13.90 5.16L15.50 5.82L17.38 4.17L19.83 6.62L18.18 8.50L18.84 10.10L21.34 10.27L21.34 13.73L18.84 13.90L18.18 15.50L19.83 17.38L17.38 19.83L15.50 18.18L13.90 18.84L13.73 21.34L10.27 21.34L10.10 18.84L8.50 18.18L6.62 19.83L4.17 17.38L5.82 15.50L5.16 13.90L2.66 13.73L2.66 10.27L5.16 10.10L5.82 8.50L4.17 6.62L6.62 4.17L8.50 5.82z"/><circle cx="12" cy="12" r="3"/>',
  surpresa: '<path d="M4 7h3.500l9 10H20M4 17h3.500l2.600-2.900M13.600 10l2.900-3H20M17.600 4.600 20 7l-2.400 2.400M17.600 14.600 20 17l-2.400 2.400"/>', estrela: '<path d="m12 4.300 2.400 5 5.400.7-4 3.800 1 5.400-4.800-2.600-4.800 2.600 1-5.400-4-3.800 5.400-.7z"/>', globo: '<circle cx="12" cy="12" r="8.200"/><path d="M3.800 12h16.400M12 3.800c2.500 2.300 3.700 5 3.700 8.200s-1.200 5.900-3.700 8.200c-2.500-2.300-3.700-5-3.700-8.200s1.200-5.900 3.700-8.200z"/>',
  dado: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8.500 8.500v.01M15.500 8.500v.01M12 12v.01M8.500 15.500v.01M15.500 15.500v.01" stroke-width="2.600"/>', proibido: '<circle cx="12" cy="12" r="8"/><path d="M6.500 17.500l11-11"/>',
  ajuda: '<circle cx="12" cy="12" r="8.200"/><path d="M9.600 9.700a2.450 2.450 0 1 1 3.600 2.200c-.8.450-1.200 1-1.200 1.900M12 16.400v.1"/>',
  baixar: '<path d="M12 4v10M8 10.500l4 4 4-4M4.500 15.500V20h15v-4.500"/>', canais: '<path d="M4 6.500h3M10 6.500h10M4 12h3M10 12h10M4 17.500h3M10 17.500h10"/>', aparelhos: '<path d="M3.500 5.500h12v8.500h-12zM7 17.500h4M17 9.500h4v10h-5.500v-5"/>', pecas: '<path d="M4.500 8h4a2.200 2.200 0 1 1 4 0h4v4a2.200 2.200 0 1 1 0 4v4h-12z"/>', pessoa: '<circle cx="12" cy="8.200" r="3.700"/><path d="M4.800 20c.6-4 3.400-6 7.200-6s6.600 2 7.200 6"/>', pessoas: '<circle cx="9" cy="8.500" r="3.300"/><path d="M2.800 19.500c.5-3.600 2.900-5.400 6.200-5.400s5.700 1.800 6.200 5.400M15.500 5.600a3.200 3.200 0 0 1 0 6M17.600 14.400c2 .7 3.200 2.300 3.600 5.100"/>', gira: '<path d="M19 12a7 7 0 1 1-2.100-5M19 4v4h-4"/>', claquete: '<path d="M4 9.500h16V20H4zM4 9.500 5 5l15-1.500.500 3zM8.800 4.700l2 4.300M13.800 4.200l2 4.300"/>', tema: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', marcador: '<path d="M6.500 4h11v16.500L12 16.200l-5.500 4.300z"/>', chave: '<circle cx="8" cy="15.500" r="4"/><path d="m10.900 12.600 8.600-8.600M16 7.500l3 3M13.500 10l2 2"/>', celular: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M10.800 17.800h2.400"/>'
};
function risco(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + DESENHOS[k] + '</svg>'; }
var NO_ALTO = '<div class="noalto"><button class="redondo" data-vai="buscar" aria-label="Buscar canais">' + risco('lupa') + '</button><button class="redondo" data-vai="config" aria-label="Configurações">' + risco('engrenagem') + '</button></div>';
function curto(i) { return GRUPOS[i][1].replace(/ e (variedades|animes|educação|natureza|séries|documentários)$/, '').replace('Canais públicos', 'Públicos'); }
function coresDe(i) { var c = (i < 0 ? '#6a2fe0,#1b0a44' : MARCAS[i] ? MARCAS[i][1] : TONS[i] || TONS[0]).split(','); return '--m1:' + c[0] + ';--m2:' + c[1]; }
/* serviços grátis das marcas de TV: um toque abre a lista só com eles */
function blocoServico(i) { return '<button class="bloco daloja" style="' + coresDe(i) + '" data-br="' + i + '" aria-label="' + GRUPOS[i][1] + ', ' + conta(vivos(doGrupo(brasil, i)).length, 'canal', 'canais') + '">' + marcaDoServico(i) + '</button>'; }
/* menu de categorias: tocar mostra os canais ali mesmo */
/* cabeçalho de cada tela: as cores dela, uma cena do que está passando e o título por cima */
function faixa(cores, dentro, volta) { return '<div class="cabeca faixa" style="' + cores + '"><div class="fundof"><img class="cenam" alt="" hidden></div>' + (volta ? '<button class="redondo voltar" ' + volta + ' aria-label="Voltar">' + risco('volta') + '</button>' : '') + NO_ALTO + dentro + '</div>'; }
function porCena(v, l) {
  /* de preferência uma cena de filme, esporte ou documentário: as de jornal são cheias de letreiros */
  var i = $('.cenam', v), cs = l.filter(function (x) { var a = arte(x); return a && a[0] === 'L' && estaNoAr(x); }), c = cs.filter(function (x) { return [2, 3, 7].indexOf(temaDe(x)) >= 0; })[0] || cs[0], u = c ? cena(arte(c), cel ? 640 : 1100) : ''; if (!i || i._u === u) return; i._u = u; i.hidden = true; if (!u) return; i.onload = function () { i.hidden = false; }; i.src = u;
}
function guardarLista(titulo, canais) { var k = 'L' + (++nLista); listas[k] = { titulo: titulo, canais: canais }; return k; }
function criarVista(nome) { var v = document.createElement('div'); v.className = 'vista'; v.dataset.vista = nome; palco.appendChild(v); vistas[nome] = v; return v; }
function aparecer(alvo, raiz, fazer) {
  if (!window.IntersectionObserver) { fazer(); return; }
  /* _ja monta na hora, para quem volta achar a fileira pronta */
  var foi = false, vai = alvo._ja = function () { if (foi) return; foi = true; o.disconnect(); fazer(); }, o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting || e.intersectionRatio > 0; })) vai(); }, { root: raiz, rootMargin: (naTV ? 1400 : 900) + 'px 0px' });
  o.observe(alvo);
}
/* a grade cresce aos poucos, conforme a rolagem chega perto do fim */
function encherGrade(grade, itens, html, raiz) {
  var passo = naTV ? 30 : 60, feito = 0; grade.innerHTML = '';
  var vez = grade._vez = (grade._vez || 0) + 1;
  (function mais() {
    if (vez !== grade._vez) return;
    var h = ''; itens.slice(feito, feito + passo).forEach(function (c, i) { h += html(c, feito + i); }); feito += passo;
    grade.insertAdjacentHTML('beforeend', h);
    if (feito < itens.length) { var fim = document.createElement('i'); fim.className = 'fim'; grade.appendChild(fim); aparecer(fim, raiz, function () { if (fim.parentNode) fim.parentNode.removeChild(fim); mais(); }); }
  })();
}
/* na TV a fileira nasce com o que cabe na tela e cresce quando o controle chega perto do fim. Nos outros aparelhos vem inteira */
function aosPoucos(f, itens, html, fim, depois) {
  var n = naTV ? 10 : itens.length, vez = f._cheia = (f._cheia || 0) + 1;
  function parte(de, ate) { return itens.slice(de, ate).map(function (x, i) { return html(x, de + i); }).join('') + (ate >= itens.length ? fim || '' : ''); }
  f.innerHTML = parte(0, n); f._mais = n >= itens.length ? null : function () {
    if (vez !== f._cheia) return; var de = n; n += 10; f.insertAdjacentHTML('beforeend', parte(de, n)); if (n >= itens.length) f._mais = null; if (depois) depois();
  };
}
var SETA = function (l) { return '<button class="seta ' + l + '" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + (l === 'e' ? 'm14.500 5-7 7 7 7' : 'm9.500 5 7 7-7 7') + '"/></svg></button>'; };
function prateleira(v, titulo, canais, html, aoFim) {
  var s = document.createElement('section'); s.className = 'prateleira';
  s.innerHTML = '<h2>' + esc(titulo) + '</h2><div class="trilhos">' + SETA('e') + '<div class="fileira"></div>' + SETA('d') + '</div>';
  v.appendChild(s);
  aparecer(s, v, function () {
    var f = $('.fileira', s); f.dataset.lista = guardarLista(titulo, canais);
    var jeito = html || function (c) { return htmlCanal(c); }; aosPoucos(f, (titulo && canais[0] && canais[0].u && !/^(Vistos há pouco|Minha lista|Favoritos)$/.test(titulo) ? juntar(canais, jeito) : canais).slice(0, 40), function (c) { return jeito(c); }, aoFim);
    if (!naTV) ligarSetas(f);
  });
  return s;
}
/* setas para quem usa o mouse: aparecem ao passar por cima, só quando há mais para aquele lado */
function ligarSetas(f) {
  var tr = f.parentNode; if (!tr.classList.contains('trilhos')) { tr = document.createElement('div'); tr.className = 'trilhos'; f.parentNode.insertBefore(tr, f); tr.innerHTML = SETA('e') + SETA('d'); tr.insertBefore(f, tr.lastChild); }
  var setas = $$('.seta', tr);
  var ver = function () { setas[0].classList.toggle('pode', f.scrollLeft > 4); setas[1].classList.toggle('pode', f.scrollLeft + f.clientWidth < f.scrollWidth - 4); };
  f.addEventListener('scroll', ver, { passive: true }); tr.addEventListener('mouseenter', ver); requestAnimationFrame(ver);
  setas.forEach(function (b, i) { b.onclick = function (e) { e.stopPropagation(); rolar(f, 'left', f.scrollLeft + (i ? 1 : -1) * f.clientWidth * .8); }; });
}
function rolar(el, eixo, ate) { var o = { behavior: 'smooth' }; o[eixo] = ate; try { el.scrollTo(o); } catch (e) { el[eixo === 'left' ? 'scrollLeft' : 'scrollTop'] = ate; } }

function fichas(l, atual) {
  var h = '<button class="ficha' + (atual < 0 ? ' sim' : '') + '" data-g="-1">' + icone('todos') + 'Todos</button>';
  GRUPOS.forEach(function (g, i) { if (doGrupo(l, i).length) h += '<button class="ficha' + (atual === i ? ' sim' : '') + '" data-g="' + i + '">' + (icone(i) || marcaDoServico(i)) + g[1] + '</button>'; });
  return h;
}
function telaBrasil() { telaLista('brasil', 'Brasil', conta(vivos(brasil).length, 'canal no ar agora.', 'canais no ar agora.'), brasil, false, ['BR']); }
/* tela de lista com filtros: serve para o Brasil e para cada idioma */
function telaLista(nome, titulo, sub, canais, volta, ps) {
  var v = vistas[nome] || criarVista(nome), grupo = -1, pais = '', todos = canais; canais = vivos(todos); v._velha = false; v._canais = todos; v._ps = ps;
  v.innerHTML = faixa(coresDe(-1), '<div class="tituloc"><div class="emblema"></div><h1></h1><p></p>' + (nome === 'idioma' && v._k && canais.length > 1 ? '<button class="botao forte tvl" data-faz="tv" data-lingua="' + esc(v._k) + '">' + risco('tv') + 'Modo TV</button>' : '') + '</div>' + (nome === 'brasil' ? PAR_CANAIS : ''), volta ? 'data-vai="idiomas"' : '') + '<div class="filtros"></div><div class="grade"></div>' + foraDoAr(todos.length - canais.length);
  /* a faixa acompanha o filtro: cor, ícone e cena da categoria */
  function pintarFaixa(l) {
    var q = l.length, x = $('.faixa', v), e = $('.emblema', v); x.setAttribute('style', coresDe(grupo)); x.classList.toggle('dalingua', !!volta && grupo < 0);
    e.innerHTML = grupo >= 0 ? icone(grupo) || marcaDoServico(grupo) : volta ? bandeiras(ps || [], window.innerWidth < 760 ? 7 : 12) : '';
    $('h1', v).innerHTML = grupo >= 0 ? esc(GRUPOS[grupo][1]) : nome === 'brasil' ? '<span class="so-pc">Brasil</span><span class="so-cel">Canais</span>' : esc(titulo);
    $('.tituloc p', v).textContent = (grupo >= 0 && volta ? titulo + ': ' : '') + (grupo < 0 && !pais ? sub : conta(q, 'canal no ar agora.', 'canais no ar agora.'));
    if (volta && grupo < 0) { var i = $('.cenam', v), b = (ps || [])[0]; if (b && i) { i.src = 'bandeiras/g/' + (b === 'UK' ? 'GB' : b).toLowerCase() + '.webp'; i.hidden = false; i.onerror = function () { i.hidden = true; }; } } else porCena(v, l);
  }
  var paises = {}; canais.forEach(function (c) { if (c.p) paises[c.p] = (paises[c.p] || 0) + 1; });
  var chaves = Object.keys(paises).sort(function (a, b) { return paises[b] - paises[a]; });
  function pintar() {
    var base = pais ? canais.filter(function (c) { return c.p === pais; }) : canais;
    var f = $('.filtros', v), foco = f.contains(document.activeElement) ? document.activeElement.dataset.g || 'p' : null, x = f.scrollLeft;
    f.innerHTML = (volta && chaves.length > 1 ? '<button class="ficha pais" data-pais="1">' + bandeira(pais) + 'País: ' + esc(pais ? info.paises[pais] || pais : 'todos') + '</button>' : '') + fichas(base, grupo);
    f.scrollLeft = x;
    if (foco) { var b = $(foco === 'p' ? '.pais' : '[data-g="' + foco + '"]', f); if (b) b.focus(); }
    var l = separar(doGrupo(base, grupo)), gr = $('.grade', v); pintarFaixa(l.canais);
    gr.dataset.lista = guardarLista(grupo < 0 ? titulo : GRUPOS[grupo][1], l.canais);
    var ficha = function (c) { return htmlFicha(c, volta); }; encherGrade(gr, juntar(l.tela, ficha), ficha, v);
  }
  v._filtrar = function (b) {
    if (b.dataset.pais) return escolher('País', [['', 'Todos', canais.length]].concat(chaves.map(function (k) { return [k, info.paises[k] || k, paises[k]]; })), pais, function (k) { pais = k; grupo = -1; pintar(); v.scrollTop = 0; }, bandeira);
    grupo = +b.dataset.g; pintar();
    var c = $('.cabeca', v).offsetHeight; if (v.scrollTop > c) v.scrollTop = c;
  };
  v._grupo = function (g) { grupo = g; pais = ''; pintar(); v.scrollTop = 0; var s = $('.filtros .sim', v); if (s) $('.filtros', v).scrollLeft = Math.max(0, s.offsetLeft - window.innerWidth * .3); };
  v._estado = function (e) { if (e && (e[0] >= 0 || e[1])) { grupo = e[0]; pais = e[1]; pintar(); } return [grupo, pais]; };
  /* a barra de filtros só ganha fundo quando gruda no topo */
  if (!v._cola) { v._cola = true; v.addEventListener('scroll', function () { var c = $('.cabeca', v), g = c && v.scrollTop > c.offsetHeight - 4; if (g !== v._g) { v._g = g; v.classList.toggle('colado', !!g); } }, { passive: true }); }
  pintar(); return v;
}
function telaIdiomas() {
  var v = vistas.idiomas || criarVista('idiomas');
  v.innerHTML = faixa(coresDe(-1), '<div class="tituloc"><h1><span class="so-pc">Mundo</span><span class="so-cel">Canais</span></h1><p>' + conta(info.mundo_no_ar || info.mundo || 0, 'canal', 'canais') + ' do resto do mundo no ar, separados pela língua que se fala neles.</p></div>' + PAR_CANAIS.replace('" class="sim', '').replace('"idiomas', '"idiomas" class="sim')) + '<div class="grade larga"></div>';
  encherGrade($('.grade', v), info.idiomas.filter(quantos), htmlLingua, v);
}
function telaIdioma(k) {
  if (vistas.idioma) { palco.removeChild(vistas.idioma); delete vistas.idioma; }
  var v = criarVista('idioma'), l = info.idiomas.filter(function (x) { return x[0] === k; })[0] || [k, k, 0, ''];
  v._k = k; v.innerHTML = '<div class="cabeca"><h1>' + esc(l[1]) + '</h1><p>Carregando os canais</p></div>';
  carregarMundo().then(function () {
    if (v !== vistas.idioma) return;
    telaLista('idioma', l[1], conta(vivos(mundo.filter(function (c) { return c.o.indexOf(k) >= 0; })).length, 'canal no ar agora.', 'canais no ar agora.') + (k === 'por' ? ' Os brasileiros ficam na aba Brasil.' : ''), mundo.filter(function (c) { return c.o.indexOf(k) >= 0; }), true, l[5]);
    if (corpo.classList.contains('teclado')) focar($('.grade .canal', v));
  }).catch(function () { v.innerHTML = '<div class="cabeca"><h1>' + esc(l[1]) + '</h1></div><div class="vazio"><strong>A lista não carregou.</strong>Confira a internet e tente de novo.<br><button class="botao leve" data-vai="idioma/' + esc(k) + '">Tentar de novo</button></div>'; });
}
function telaFavoritos() {
  var v = vistas.favoritos || criarVista('favoritos'), achei = guardado.fav.map(function (i) { return porId[i]; }).filter(Boolean), fav = vivos(achei);
  v.innerHTML = faixa(coresDe(-1), '<div class="tituloc"><h1><span class="so-pc">Favoritos</span><span class="so-cel">Minha lista</span></h1>' + (fav.length ? '<p>' + conta(fav.length, 'canal no ar agora.', 'canais no ar agora.') + '</p>' : '') + '</div>') + (fav.length || achei.length ? '<div class="grade"></div>' + foraDoAr(achei.length - fav.length) : '<div class="vazio"><strong>Nenhum canal por aqui ainda.</strong>' + (cel ? 'Segure o dedo em um canal para guardar, ou toque na estrela enquanto assiste.' : 'Toque na estrela enquanto assiste. Nas listas, segure o dedo no canal, segure OK no controle ou clique com o botão direito.') + '<br><button class="botao leve" data-vai="brasil">Ver canais do Brasil</button></div>');
  porCena(v, fav); if (fav.length) { var g = $('.grade', v); g.dataset.lista = guardarLista('Favoritos', fav); encherGrade(g, fav, function (c) { return htmlFicha(c, true); }, v); }
  if (guardado.fav.length > achei.length) carregarMundo().then(function () { if (guardado.fav.some(function (i) { return porId[i] && achei.indexOf(porId[i]) < 0; })) telaFavoritos(); }).catch(function () {});
}
function telaBuscar() {
  if (vistas.buscar) return;
  var v = criarVista('buscar'), t;
  v.innerHTML = '<div class="cabeca"><h1>Buscar</h1><label class="busca"><svg viewBox="0 0 24 24"><circle cx="10.600" cy="10.600" r="6"/><path d="m15.200 15.200 5 5"/></svg><input id="busca" type="search" placeholder="' + (!cel ? 'Canal, filme, série ou idioma' : 'Canal, país ou idioma') + '" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label></div><div class="achados"></div>';
  var campo = $('#busca', v), caixa = $('.achados', v);
  campo.onfocus = campo.onblur = function (e) { campo.parentNode.classList.toggle('focada', e.type === 'focus'); };
  campo.onkeydown = function (e) { if (e.key === 'Enter') { if (!cel && !naTV) { jaProcura(); if (corpo.classList.contains('teclado')) return descer(); } campo.blur(); if (corpo.classList.contains('teclado')) focar($('.canal', caixa)); } };
  /* na TV e no computador: canais, filmes, séries e idiomas, cada um na sua fileira. Nome de canal que bate com o que foi escrito vem primeiro; senão, o On demand.
     demanda guarda a busca de filmes em curso: se só a lista de canais mudar, ela continua de onde estava */
  var demanda = null, tDemanda = 0, ultimoQ = '', quer = 0, ITEM = '.fileira button,.grade button';
  function jaProcura() { if (limpo(campo.value).trim() !== ultimoQ) { clearTimeout(t); procurar(); } }
  /* quem terminou de escrever desce para o primeiro achado; se os filmes ainda estão vindo, o foco desce sozinho quando chegarem */
  function noAchado() { var b = quer && Date.now() - quer < 15000 && document.activeElement === campo && (campo.readOnly || !naTV) && $(ITEM, caixa); if (b) { quer = 0; focar(b); } }
  function descer() {
    var um = caixa.firstChild, espera = um && um.classList.contains('odbusca') && !$(ITEM, um) && demanda && !demanda.fim; if ($(ITEM, caixa) && !espera) return focar($(ITEM, caixa));
    quer = Date.now(); setTimeout(noAchado, 4000);
  }
  campo.addEventListener('keydown', function (e) { if (cel || e.key !== 'ArrowDown') return; e.preventDefault(); e.stopPropagation(); jaProcura(); descer(); });
  function pararDemanda() { clearTimeout(tDemanda); if (demanda) { demanda.morta = true; if (demanda.para) demanda.para(); } demanda = null; }
  function montarBusca(q, l, linguas, caidos, tudo, melhor) {
    var texto = campo.value.trim(), ao = document.createElement('div'), ficha = function (c) { return htmlFicha(c, true); }, todos = /\d/.test(q) ? l : juntar(l, ficha), antes = melhor < 2 || (linguas.length > 0 && limpo(linguas[0][1]).indexOf(q) === 0 && q.length > 3);
    var velha = $('.aovivob', caixa), noVelho = !!velha && velha.contains(document.activeElement); ao.className = 'aovivob';
    function fileira(titulo, itens, html, fim) { var s = document.createElement('section'); s.className = 'prateleira'; s.innerHTML = '<h2>' + titulo + '</h2><div class="fileira"></div>'; ao.appendChild(s); var f = $('.fileira', s); aosPoucos(f, itens, html, fim); if (!naTV) ligarSetas(f); return f; }
    if (linguas.length && q.length > 3) fileira('Idiomas', linguas, htmlLingua);
    if (todos.length) { var f = fileira('Canais ao vivo', todos.slice(0, 30), ficha, todos.length > 30 ? '<button class="canal vertodos" data-faz="todosbusca"><span class="vidro"><b>Ver todos</b></span><span class="nome">' + conta(todos.length, 'canal', 'canais') + '</span></button>' : ''); f.dataset.lista = guardarLista('Busca: ' + texto, l); f._todos = todos; }
    if (linguas.length && q.length <= 3) fileira('Idiomas', linguas, htmlLingua);
    if (demanda && demanda.q !== q) pararDemanda();
    /* os canais do mundo chegaram depois: troca só a parte ao vivo */
    if (demanda && caixa.contains(demanda.el)) { if (velha) caixa.removeChild(velha); var vz = $('.vazio', caixa); if (vz && vz.parentNode === caixa) caixa.removeChild(vz); if (antes) caixa.insertBefore(ao, demanda.el); else caixa.appendChild(ao); }
    else {
      pararDemanda(); caixa.innerHTML = ''; var d = demanda = { q: q, el: document.createElement('div'), n: 0, fim: q.length < 2 }; d.el.className = 'cine odbusca'; if (!d.fim) d.el.innerHTML = '<p class="dicac">Procurando filmes e séries</p>'; caixa.appendChild(antes ? ao : d.el); caixa.appendChild(antes ? d.el : ao);
      if (!d.fim) tDemanda = setTimeout(function () {
        trazerCinema().then(function () { if (!d.morta) d.para = window.Cinema.buscarEm(texto, d.el, noAchado, function (n) { d.n = n; d.fim = true; if (d.acaba) d.acaba(); }); }, function () { if (d.morta) return; d.el.innerHTML = '<p class="dicac">O On demand não respondeu. Confira a internet.</p>'; d.fim = true; d.n = 1; });
      }, 350);
    }
    demanda.acaba = function () {
      if (demanda.n || todos.length || linguas.length || $('.vazio', caixa)) return;
      caixa.insertAdjacentHTML('beforeend', '<div class="vazio"><strong>Nada com “' + esc(texto) + '”' + (caidos ? ' no ar agora' : '') + '.</strong>' + (caidos ? esc(tudo.slice(0, 3).map(function (c) { return c.n; }).join(', ')) + (caidos > 1 ? ' estão fora do ar. Voltam' : ' está fora do ar. Volta') + ' a aparecer aqui quando o sinal voltar.' : 'Confira a grafia ou tente só uma parte do nome.') + '</div>');
    };
    if (demanda.fim) demanda.acaba(); if (noVelho && $(ITEM, ao)) focar($(ITEM, ao), true); noAchado();
  }
  function procurar() {
    var q = limpo(campo.value).trim();
    if (!cel) { if (q && q === ultimoQ && mundo.length === procurar._n && $('.aovivob', caixa)) return; ultimoQ = q; procurar._n = mundo.length; if (!q) pararDemanda(); }
    if (!q) { caixa.innerHTML = ''; if (cel) { caixa.innerHTML = htmlExplorar(); return; } prateleira(caixa, 'Mais procurados', arrumar(vivos(doGrupo(brasil, 0)))); return; }
    var ps = q.split(/\s+/), nota1 = function (c) { var n = c._b || (c._b = limpo(c.n)); return (n === q ? 0 : n.indexOf(q) === 0 ? 1 : (' ' + n).indexOf(' ' + q) >= 0 ? 2 : 3) + (secao(c) > 1 ? 1.5 : 0); };
    var achar = function (l) {
      return l.filter(function (c) {
        var tudo = c._t || (c._t = limpo(c.n + ' ' + (c.o ? (info.paises[c.p] || '') + ' ' + c.o.map(nomeIdioma).join(' ') : 'brasil') + ' ' + c.g.map(function (g) { return GRUPOS[g][1]; }).join(' ')));
        return ps.every(function (p) { return (' ' + tudo).indexOf(' ' + p) >= 0 || (p.length > 2 && tudo.indexOf(p) >= 0); });
      }).map(function (c, i) { return [nota1(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    };
    var linguas = info.idiomas.filter(function (l) { return limpo(l[1]).indexOf(q) === 0 || limpo(l[3]).indexOf(q) === 0; }).slice(0, 6), tudoAchado = achar(brasil).concat(achar(mundo)), l = vivos(tudoAchado), caidos = tudoAchado.length - l.length;
    if (!cel) return montarBusca(q, l, linguas, caidos, tudoAchado, l.length ? nota1(l[0]) : 9);
    caixa.innerHTML = (linguas.length ? '<div class="grade larga"></div>' : '') + (l.length ? '<div class="grade canais"></div>' : '') +
      (!l.length && !linguas.length ? '<div class="vazio"><strong>Nada com “' + esc(campo.value.trim()) + '”' + (caidos ? ' no ar agora' : '') + '.</strong>' + (caidos ? esc(tudoAchado.slice(0, 3).map(function (c) { return c.n; }).join(', ')) + (caidos > 1 ? ' estão fora do ar. Voltam' : ' está fora do ar. Volta') + ' a aparecer aqui quando o sinal voltar.' : 'Tente só uma parte do nome.') + '</div>' : '');
    if (linguas.length) encherGrade($('.larga', caixa), linguas, htmlLingua, v);
    if (l.length) { var g = $('.canais', caixa); g.dataset.lista = guardarLista('Busca: ' + campo.value.trim(), l); var ficha = function (c) { return htmlFicha(c, true); }; encherGrade(g, /\d/.test(q) ? l : juntar(l, ficha), ficha, v); }
  }
  campo.oninput = function () { quer = 0; clearTimeout(t); t = setTimeout(procurar, naTV ? 260 : 90); };
  procurar(); carregarMundo().then(function () { if (campo.value) procurar(); }).catch(function () {});
}

/* ---------- importar: a pessoa cola uma lista M3U e escolhe em que prateleira cada grupo entra ---------- */
var achados = null, marcados = null, filtroMeus = -1, lugarMeus = null;   /* filtroMeus -2 = os que ficaram em dúvida */
function refazerTelas() { ['inicio', 'brasil', 'idiomas', 'idioma', 'favoritos', 'buscar'].forEach(function (k) { if (vistas[k]) { palco.removeChild(vistas[k]); delete vistas[k]; } }); }
function mudouMeus() { meus.forEach(function (c) { delete c._t; delete c._b; }); recompor(); refazerTelas(); pintarNuvem(); pintarPonte(); pintarMeus(); return gravarMeus().catch(function () { recado('O navegador não deixou guardar os canais'); }); }
function nomeLugar(o) { return o ? nomeIdioma(o[0]) : 'Brasil'; }
function escolherGrupo(atualG, cb, auto) { escolher('Categoria', (auto ? [[-1, 'Automática']] : []).concat(GRUPOS.slice(0, TEMAS).map(function (g, i) { return [i, g[1]]; })), atualG, cb, function (k) { return icone(k < 0 ? 'todos' : k); }); }
function escolherLugar(atualO, cb, auto) { escolher('Mostrar em', (auto ? [['auto', 'Automático, cada um no seu idioma']] : []).concat([['', 'Brasil']]).concat(info.idiomas.filter(function (l) { return l[0] !== 'und'; }).map(function (l) { return [l[0], l[1]]; })), atualO ? atualO[0] : '', function (k) { cb(k ? [k] : undefined); }, function (k) { return k === 'auto' ? '' : k ? bandeira(bandeiraDoIdioma(k)) : bandeira('BR'); }); }
function bandeiraDoIdioma(k) { for (var i = 0; i < info.idiomas.length; i++) if (info.idiomas[i][0] === k) return (info.idiomas[i][5] || [])[0]; }
/* ---------- organizar: descobre a categoria e o idioma de cada canal importado. Só muda de lugar, nunca apaga ---------- */
var org = null, esperaOrg = null;
function organizador() {
  if (!esperaOrg) esperaOrg = Promise.all([biblioteca('organizador.js'), pegar('dados/referencia.json')]).then(function (r) {
    var a = {}; base.idiomas.forEach(function (l) { if (l[0] !== 'und') a[l[0]] = l[2]; }); org = window.Organizador.criar(r[1], a); return org;
  }).catch(function (e) { esperaOrg = null; throw e; });
  return esperaOrg;
}
/* sem certeza do idioma, vale o que a pessoa já tinha escolhido */
function destino(c, r) { return r.certo || !c.o ? r.o : c.o[0]; }
function organizarMeus(sozinho) {
  return organizador().then(function (o) {
    var l = meus.filter(function (c) { return !c.x; }), rs = o.todos(l), mudou = 0, guarda = {};
    l.forEach(function (c, i) {
      var r = rs[i], para = destino(c, r), de = c.o ? c.o[0] : '';
      guarda[c.i] = [c.g, c.o]; if (c.g[0] !== r.g || de !== para) mudou++;
      c.g = [r.g]; if (para) c.o = [para]; else delete c.o; if (r.certo || r.vizinho || (c.o && de === para)) delete c.d; else c.d = 1;
    });
    guardado.org = 1; salvar();
    if (!mudou) { if (!sozinho) recado('Já estava tudo no lugar'); pintarMeus(); gravarMeus().catch(function () {}); return; }
    antes = { n: mudou, de: guarda }; filtroMeus = -1; lugarMeus = null; trocarMeus(); banco(function (b) { return b.put(antes, 'antes'); }).catch(function () {});
    recado(sozinho ? 'Organizei ' + conta(mudou, 'canal importado', 'canais importados') + ' por categoria e idioma' : conta(mudou, 'canal mudou', 'canais mudaram') + ' de lugar', 6000);
  }, function (e) { if (!sozinho) recado('Não deu para organizar agora. Confira a internet'); });
}
function esquecerAntes() { antes = null; banco(function (b) { return b.delete('antes'); }).catch(function () {}); }
function desfazer() {
  if (!antes) return; var d = antes.de; meus.forEach(function (c) { var a = d[c.i]; if (!a || c.x) return; c.g = a[0]; if (a[1]) c.o = a[1]; else delete c.o; delete c.d; });
  esquecerAntes(); trocarMeus(); recado('Canais de volta ao lugar de antes');
}
/* troca as prateleiras sem tirar a pessoa da tela em que ela está */
function trocarMeus() {
  var p = antesDoPlayer.split('/'), noImportar = viva && viva === vistas.importar; if (!noImportar) pararPrevia();
  mudouMeus(); if (!noImportar) mostrar(p[0], resto(p));
}
/* ---------- a mesma coleção em todos os navegadores: fica na conta do GitHub do dono do site, trancada com um código (nuvem.js) ---------- */
var DONO = (location.hostname.match(/^([\w-]+)\.github\.io$/i) || [0, 'Subversivo011'])[1], indo = null, faltou = false, tNuvem = 0, erroNuvem = '';
var CHAVE_NOVA = 'https://github.com/settings/personal-access-tokens/new?name=Festiflix&description=Guarda+os+canais+importados+no+Fêstiflix&expires_in=none&gists=write';
var ERROS_NUVEM = { rede: 'Sem conexão agora. O Fêstiflix tenta de novo quando a internet voltar.', cheio: 'O GitHub limitou os acessos desta rede. Tente de novo em alguns minutos.', chave: 'A chave do GitHub venceu ou foi apagada. As mudanças novas estão só neste navegador.', permissao: 'A chave do GitHub não tem permissão para guardar. Crie outra pelo botão.', sumiu: 'A coleção não está mais no GitHub. Seus canais continuam neste navegador.', codigo: 'Nenhuma coleção abre com esse código.', velho: 'Este navegador é antigo demais para abrir a coleção.', github: 'O GitHub não respondeu direito. Tente de novo em alguns minutos.' };
function falaErro(e) { return e.tipo === 'outra' ? 'Essa chave é da conta ' + e.message + '. Entre no GitHub como ' + DONO + ' e crie outra.' : ERROS_NUVEM[e.tipo] || ERROS_NUVEM.github; }
function carregarNuvem() { return biblioteca('nuvem.js').catch(function () { var e = new Error('rede'); e.tipo = 'rede'; throw e; }).then(function () { return window.Nuvem; }); }
function pacote(n) {
  return { v: 1, org: guardado.org || 0, t: n.t, tq: n.tq || 0, p: guardado.ponteF ? null : guardado.ponte || null, pq: guardado.pq || 0, nk: guardado.mdbF ? '' : guardado.mdb || '', nq: guardado.mdbF ? 0 : guardado.nq || 0, ad: proprios(), gt: gatosAgora(), ap: colecao('api'), cy: colecao('cyt'), fw: colecao('fw'), fm: colecao('fam'), x: apagados, c: meus.filter(function (c) { return !c.fm; }).map(function (c) { var o = {}; Object.keys(c).forEach(function (k) { if (k[0] !== '_') o[k] = c[k]; }); return o; }) };
}
/* addons colocados direto no Fêstiflix, sem passar pelo Stremio: um conjunto só para todos os perfis, que viaja junto com os canais */
function proprios() {
  if (guardado.ads) return guardado.ads; var l = {}, p = perfis();
  function ver(t) { try { ((typeof t === 'string' ? JSON.parse(t) : t).addons || []).forEach(function (a) { if (a && a.u && !a.base && !a.fam && !a.conta && !l[a.u]) l[a.u] = { n: a.m ? a.m.name : '', id: a.m ? a.m.id : '', q: 1 }; }); } catch (e) {} }
  ver(cinemaGuardado()); p.l.forEach(function (x) { if (x.id === p.at) return; try { ver(JSON.parse(localStorage.getItem('zapeia-p-' + x.id)).cine); } catch (e) {} }); guardado.ads = { l: l, x: {} }; salvar(); return guardado.ads;
}
function anotarAddon(u, m, tira) {
  var d = proprios(), t = Date.now(); if (tira) { t = Math.max(t, (d.l[u] && d.l[u].q || 0) + 1); delete d.l[u]; d.x[u] = t; } else { d.l[u] = { n: m && m.name || '', id: m && m.id || '', q: Math.max(t, (d.x[u] || 0) + 1) }; delete d.x[u]; }
  salvar(); agendarNuvem();
}
/* a configuração de um addon mora no endereço dele: configurar é trocar um endereço pelo outro. v = o endereço que está na conta do Stremio e que este substitui aqui, sem mudar a conta */
function trocarAddon(velho, novo, m, v) {
  var f = guardado.familia; if (velho !== novo && proprios().l[velho]) anotarAddon(velho, null, true); anotarAddon(novo, m); if (v) guardado.ads.l[novo].v = v;
  /* o que a pessoa decidiu sobre mandar este addon para a família vale para o endereço novo */
  if (f && f.dono && velho !== novo) ['fora', 'sim'].forEach(function (k) { if (f[k] && f[k][velho]) f[k][novo] = 1; }); salvar();
}
/* coleções pequenas que viajam com os canais: api = chaves de serviços, cyt = canais do YouTube escolhidos, fw = listas trazidas do Filmow */
function colecao(n) { return guardado[n] || (guardado[n] = { l: {}, x: {} }); }
function anotarEm(n, k, v) {
  var d = colecao(n), q = Date.now(); if (v) { d.l[k] = { n: v.n || '', id: v.id || '', q: Math.max(q, (d.x[k] || 0) + 1) }; delete d.x[k]; } else { d.x[k] = Math.max(q, (d.l[k] && d.l[k].q || 0) + 1); delete d.l[k]; } salvar(); agendarNuvem(); if (n === 'api') familiaMudou();
}
function agendarNuvem() { mexeuTudo(); if (!guardado.nuvem) return; if (indo) { faltou = true; return; } clearTimeout(tNuvem); tNuvem = setTimeout(sincronizar, 2000); }
/* traz o que mudou nos outros navegadores e manda o que mudou aqui */
function sincronizar() {
  var n = guardado.nuvem; if (!n) return Promise.resolve(); if (indo) { faltou = true; return indo; } clearTimeout(tNuvem);
  indo = carregarNuvem().then(function (N) {
    return N.ler(n, DONO).catch(function (e) { if (e.tipo !== 'sumiu' && e.tipo !== 'codigo') throw e; return N.achar(n.cod, DONO).then(function (a) { n.id = a.id; return a.dados; }, function (x) { throw x.tipo === 'codigo' ? e : x; }); }).then(function (r) { if (guardado.nuvem === n) return misturar(N, n, r); });
  }).then(function () { erroNuvem = ''; }, function (e) { erroNuvem = e.tipo || 'github'; }).then(function () { indo = null; salvar(); pintarNuvem(); if (faltou) { faltou = false; agendarNuvem(); } });
  pintarNuvem(); return indo;
}
/* os perfis deste aparelho, no formato das coleções que viajam com os canais */
function gatosAgora() {
  var p = perfis(), d = colecao('gt'), l = {}; Object.keys(d.l).forEach(function (k) { if (!d.x[k]) l[k] = d.l[k]; });
  p.l.forEach(function (x) { var f = ficha(x, p), q = f.q; if (d.x[x.id] >= q) return; delete d.x[x.id]; delete f.q; delete f.i; delete f.n; l[x.id] = { n: x.n, id: JSON.stringify(f), q: q }; }); d.l = l; return d;
}
function misturarGatos(N, r) {
  var g = colecao('gt'), l = (r || {}).l || {}, p = perfis(), novo = 0; Object.keys((r || {}).x || {}).forEach(function (k) { if (!(g.x[k] >= r.x[k])) g.x[k] = r.x[k]; }); g.l = {};
  Object.keys(l).sort(function (a, b) { return nasceu(a) - nasceu(b); }).forEach(function (i) { var v = l[i], d; if (g.x[i] >= (v.q || 0)) return; try { d = JSON.parse(v.id); } catch (e) { return; } d.i = i; d.n = v.n; d.q = v.q; if (receberFicha(p, d)) novo++; else if (!g.x[i] && !p.l.some(function (x) { return x.id === i; })) g.l[i] = v; });
  if (novo) { assentar(p); mostrarFicha(); } salvar(); return N.mesmosAddons(gatosAgora(), r);
}
function gatosVistos() { var p = perfis(); p.l.forEach(function (x) { x.b = gavetaDe(x.id, p).fav.slice(0, 400); x.vq = Math.max(x.vq || 0, x.q || 1); }); gravarPerfis(p); }
function misturar(N, n, r) {
  if ((r.tq || 0) > (n.tq || 0)) { n.t = r.t; n.tq = r.tq; } var m = misturarColecoes(N, r), j = m.j, ja2 = m.ad, iguaisC = m.iguais, iguaisG = misturarGatos(N, r.gt);
  n.em = Date.now(); if (iguaisG && N.igual(j, r) && N.mesmosAddons(ja2, r.ad) && iguaisC && (r.nq || 0) >= (guardado.nq || 0) && (r.tq || 0) >= (n.tq || 0) && (r.pq || 0) >= (guardado.pq || 0) && (r.p || !minhaPonte()) && (r.org || !guardado.org)) return gatosVistos();
  if (!n.t) { var e = new Error('chave'); e.tipo = 'chave'; throw e; }
  return N.gravar(n, pacote(n), r.sal).then(function () { n.em = Date.now(); gatosVistos(); });
}
/* canais, addons, chaves e ponte que vieram de outro aparelho. Serve para a coleção do GitHub e para a mala do código pessoal */
function misturarColecoes(N, r) {
  var daFam = meus.filter(function (c) { return c.fm; }), aqui = { c: meus.filter(function (c) { return !c.fm; }), x: apagados }, j = N.juntar(aqui, r); if (r.org) guardado.org = 1;
  /* a ponte daqui vale mais que a que veio de um convite. Aparelho que ficou sem ela pega de volta, mesmo com a data igual */
  if (((r.pq || 0) > (guardado.pq || 0) && (r.p || !guardado.ponteF)) || (r.p && r.p.u && !minhaPonte() && (r.pq || 0) >= (guardado.pq || 0))) { guardado.ponte = r.p; guardado.pq = r.pq; if (r.p) { guardado.senhaPonte = r.p.s; delete guardado.ponteF; } mudouPonte(true); familiaMudou(); }
  if (!N.igual(aqui, j)) { var ja = {}; j.c.forEach(function (c) { ja[c.i] = 1; }); meus = j.c.concat(daFam.filter(function (c) { return !ja[c.i]; })); apagados = j.x; fotografar(); trocarMeus(); }
  if ((r.nq || 0) > (guardado.nq || 0)) { guardado.mdb = String(r.nk || ''); guardado.nq = r.nq; }
  var ja2 = N.juntarAddons(proprios(), r.ad); if (!N.mesmosAddons(ja2, guardado.ads)) { guardado.ads = ja2; salvar(); if (window.Cinema) window.Cinema.proprios(); }
  var iguaisC = [['api', 'ap'], ['cyt', 'cy'], ['fw', 'fw'], ['fam', 'fm']].map(function (x) { var j2 = N.juntarAddons(colecao(x[0]), r[x[1]]); if (!N.mesmosAddons(j2, guardado[x[0]])) { guardado[x[0]] = j2; salvar(); if (x[0] === 'fam') { if (Object.keys(j2.l).length) donoFam(); setTimeout(pintarFamilia, 0); } else if (window.Cinema) window.Cinema.servicos(); } return N.mesmosAddons(j2, r[x[1]]); }).every(Boolean);
  return { j: j, ad: ja2, iguais: iguaisC };
}
function ativarNuvem(tok, botao) {
  tok = tok.replace(/\s+/g, ''); if (!/^(github_pat_|gh[a-z]_)\w{20,}$/.test(tok)) return recado('Cole a chave inteira. Ela começa com github_pat_', 4000);
  var velha = guardado.nuvem; botao.disabled = true; botao.textContent = 'Guardando';
  carregarNuvem().then(function (N) {
    var n = velha || { cod: N.novoCodigo() }, k = { cod: n.cod, id: n.id, t: tok, tq: Date.now() };
    /* chave trocada: a coleção que já existe continua, com o mesmo código */
    if (velha && erroNuvem !== 'sumiu') { n.t = tok; n.tq = k.tq; return sincronizar().then(function () { if (erroNuvem) { var e = new Error(erroNuvem); e.tipo = erroNuvem; throw e; } }); }
    return N.criar(tok, k.cod, pacote(k), DONO).then(function (id) { k.id = id; k.em = Date.now(); guardado.nuvem = k; erroNuvem = ''; });
  }).then(function () { salvar(); fecharEscolha(); pintarNuvem(); recado(contaTudo() + (meus.length + Object.keys(proprios().l).length === 1 ? ' guardado' : ' guardados') + ' no site', 4000); rolar(vistas.importar, 'top', $('.nuvem', vistas.importar).offsetTop - 20); }, function (e) { botao.disabled = false; botao.textContent = 'Ativar'; recado(e.tipo === 'chave' ? 'O GitHub não aceitou essa chave. Copie de novo ou crie outra' : falaErro(e), 6000); });
}
function entrarNuvem(cod, id) {
  var T = abrirSinc(); T.vai(30, 'Abrindo a sua coleção');
  return carregarNuvem().then(function (N) { return N.achar(cod, DONO, id).then(function (a) { var n = guardado.nuvem = { cod: cod, id: a.id, t: a.dados.t, tq: a.dados.tq }; erroNuvem = ''; salvar(); return misturar(N, n, a.dados); }); })
    .then(function () { var pa = perfilAtual(); guardado.convidado = 1; T.feito(contaTudo()); if (pa && pa.falta && pa.c) { T.vai(36); return puxarTudo(pa.c).then(function (ok) { if (!ok) recado('Oi de novo, ' + pa.n + '. ' + contaTudo() + ' neste navegador', 5000); }); } var np = perfis().l.length; if (np) T.feito(conta(np, 'perfil', 'perfis')); if (pa) T.gato(pa); T.fim(pa ? 'Tudo pronto, ' + pa.n : 'Tudo pronto', '', function () { if (viva !== vistas.perfis) return; if (perfis().at) ir('inicio'); else if (!perfis().l.length) telaPerfis(); }); setTimeout(function () { if (!cobrarPerfil() && perfis().l.length && !perfis().at && viva !== vistas.perfis) ir('perfis'); }, 0); }, function (e) { T.fechar(); if (guardado.nuvem && guardado.nuvem.cod === cod) erroNuvem = e.tipo || 'github'; recado(falaErro(e), 6000); }).then(function () { salvar(); pintarNuvem(); });
}
/* ---------- família: um convite para cada pessoa ----------
   Cada convite é um pacote só de leitura, trancado com uma senha própria. Leva o que o dono escolher para aquela pessoa: canais importados, notas, ponte, TorBox, selos da Fê e cada addon. Não leva a chave do GitHub, a conta do Stremio nem o que alguém assistiu, e quem entra não consegue mudar nada do dono.
   Os convites ficam na coleção `fam`, que viaja entre os aparelhos do dono: {gist: {n: nome, id: {s: senha, m: como foi digitada, k: convite na ponte, cp: código pessoal da pessoa, o: o que vai junto, ap: aparelho que envia, d: quando}}}.
   guardado.familia: dono = {dono, env: {gist: {h, em, erro}}, gente: {convite: [quem aceitou]}, avisei} | quem entrou = {id, s, h, em, pn: nome no convite, cp: código pessoal, av: [ponte, convite], avs: o que já contou ao dono} */
var tFamilia = 0, indoFamilia = null, indoGente = null, famT = { t: 'lista' }, ERROS_FAM = { codigo: 'Essa senha não abriu. Confira com quem te mandou.', senha: 'A senha do convite mudou. Peça a nova para continuar recebendo as novidades.', sumiu: 'Quem compartilhou parou de compartilhar. O que já veio continua aqui.' };
function senhaLimpa(t) { return limpo(t).replace(/[^a-z0-9]/g, ''); }
function codFamilia(s) { return 'familia:' + s; }
function falaFamilia(e) { return ERROS_FAM[e.tipo] || falaErro(e); }
function resumo(t) { var a = 5381, b = 52711, i, c; for (i = 0; i < t.length; i++) { c = t.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length.toString(36); }
function sorteado(n) { var b = window.crypto.getRandomValues(new Uint8Array(n)), s = ''; for (var i = 0; i < n; i++) s += ('0' + b[i].toString(16)).slice(-2); return s; }
function esteAparelho() { if (!guardado.apa) { guardado.apa = sorteado(6); salvar(); } return guardado.apa; }
function cinemaGuardado() { if (window.Cinema) return window.Cinema._.S; try { return JSON.parse(localStorage.getItem('zapeia-cinema') || '{}') || {}; } catch (e) { return {}; } }
/* link que parece ter senha ou chave de serviço dentro: não vai sem a pessoa mandar */
function linkPessoal(u) {
  var x = u, opaco = false; try { x = decodeURIComponent(u); } catch (e) {}
  x.replace(/^https?:\/\/[^\/]+/, '').split(/[\/?&=|]/).forEach(function (p) {
    if (p.length < 20 || p === 'manifest.json') return; var d = ''; try { d = atob(p.replace(/-/g, '+').replace(/_/g, '/')); } catch (e) {}
    if (d && /^[\x20-\x7e\s]+$/.test(d)) x += ' ' + d; else if (/^[\w.-]{22,}$/.test(p) && /\d/.test(p)) opaco = true;
  });
  return opaco || /debrid|premiumize|torbox|offcloud|easynews|put\.?io|api.?key|token|passw|senha|secret|auth|rpdb|user(name)?["=:]/i.test(x);
}
function addonsDaCasa() {
  return (cinemaGuardado().addons || []).filter(function (a) { return a && a.u && !a.base && !a.fam && a.on !== false && /^https:/i.test(a.u) && /\/manifest\.json(\?|$)/i.test(a.u); }).map(function (a) { return { u: a.u, n: a.m ? a.m.name : a.u.split('/')[2], p: linkPessoal(a.u) }; });
}
/* só o dono compartilha: é quem tem a chave do GitHub deste site */
function souDono() { var f = guardado.familia, n = guardado.nuvem; return f ? !!f.dono : !!(n && n.t); }
function donoFam() { var f = guardado.familia || (guardado.familia = { dono: 1 }); f.env = f.env || {}; f.avisei = f.avisei || {}; return f; }
function convites() {
  var d = colecao('fam').l; return Object.keys(d).map(function (g) { var c; try { c = JSON.parse(d[g].id); } catch (e) { return null; } if (!c || !c.s) return null; c.g = g; c.n = d[g].n; c.o = c.o || {}; c.o.fora = c.o.fora || {}; c.o.sim = c.o.sim || {}; return c; }).filter(Boolean).sort(function (a, b) { return a.d - b.d; });
}
function conviteDe(g) { return convites().filter(function (c) { return c.g === g; })[0]; }
function gravarConvite(c) { anotarEm('fam', c.g, { n: c.n, id: JSON.stringify({ s: c.s, m: c.m, k: c.k, cp: c.cp || '', o: c.o, ap: c.ap, d: c.d }) }); }
/* antes havia uma senha só para todos: ela vira o primeiro convite, e quem já entrou continua dentro */
function migrarFamilia() { var f = guardado.familia; if (!f || !f.dono || !f.id || !f.s) return; var c = { g: f.id, n: '', s: f.s, m: f.m || f.s, k: sorteado(16), o: { fora: f.fora || {}, sim: f.sim || {} }, ap: esteAparelho(), d: Date.now() }; if (f.tb === 0) c.o.tb = 0; guardado.familia = { dono: 1, env: {}, avisei: f.avisei || {} }; gravarConvite(c); }
/* link pessoal só vai se a pessoa ligar, menos o Torrentio e os da TorBox: esses a família precisa para dar play, então já entram ligados */
function jaLigado(a) { return /torrentio|torbox/i.test(a.u + ' ' + a.n); }
function vaiJunto(o, a) { return o.fora[a.u] ? false : a.p && !jaLigado(a) ? !!o.sim[a.u] : true; }
function minhaPonte() { return guardado.ponteF ? null : guardado.ponte || null; }
function divideTorbox(o) { return !!(o.tb !== 0 && o.p !== 0 && minhaPonte() && colecao('api').l.torbox); }   /* ligada até o dono desligar; só toca com a ponte junto */
function pacoteFamilia(c) {
  var S = cinemaGuardado(), o = c.o, p = minhaPonte(), d = { v: 1, c: o.c === 0 ? [] : meus.filter(function (x) { return !x.fm; }).map(function (x) { var y = {}; Object.keys(x).forEach(function (k) { if (k[0] !== '_' && k !== 'q' && k !== 'd') y[k] = x[k]; }); return y; }), p: o.p === 0 ? null : p, nk: o.nk === 0 || guardado.mdbF ? '' : guardado.mdb || '',
    ad: addonsDaCasa().filter(function (a) { return vaiJunto(o, a); }).map(function (a) { return { u: a.u, n: a.n }; }), sv: S.semServ || {}, vc: S.verCat || {} };
  if (divideTorbox(o)) d.tb = colecao('api').l.torbox.id; if (o.fe === 0) d.fe = 0; if (c.n) d.pn = c.n; if (c.cp) d.cp = c.cp; if (p && p.u) d.av = [p.u, c.k]; return d;
}
/* qualquer mudança nos canais ou nos addons vai sozinha, alguns segundos depois */
function familiaMudou() {
  if (!souDono() || !convites().length) return; clearTimeout(tFamilia); tFamilia = setTimeout(function () {
    var f = donoFam(), l = convites(), novos = addonsDaCasa().filter(function (a) { return a.p && !jaLigado(a) && !f.avisei[a.u] && !l.some(function (c) { return c.o.sim[a.u] || c.o.fora[a.u]; }); });
    if (novos.length) { novos.forEach(function (a) { f.avisei[a.u] = 1; }); salvar(); recado(novos[0].n + ' tem link pessoal e ficou fora da família. Decida em Configurações, Perfis e família, Família', 6000); }
    enviarFamilia();
  }, 3000);
}
/* cada convite é enviado por um aparelho só, o último em que o dono mexeu nele, para dois aparelhos não ficarem trocando os addons um do outro */
function enviarFamilia(qual) {
  if (!souDono()) return Promise.resolve(); if (indoFamilia) return indoFamilia.then(function () { return enviarFamilia(qual); }); var eu = esteAparelho(), n = guardado.nuvem;
  function falta() { return convites().filter(function (c) { return c.ap === eu; }).map(function (c) { var d = pacoteFamilia(c); return { c: c, d: d, h: resumo(JSON.stringify(d)) }; }).filter(function (x) { return x.c.g === qual || x.h !== (donoFam().env[x.c.g] || {}).h; }); }
  if (!convites().length || !falta().length) return Promise.resolve();
  indoFamilia = (indo || Promise.resolve()).then(carregarNuvem).then(function (N) {
    return falta().reduce(function (p, x) { return p.then(function () { var e = donoFam().env[x.c.g] = donoFam().env[x.c.g] || {}; if (!n || !n.t) { e.erro = 'chave'; return; } return N.gravar({ id: x.c.g, cod: codFamilia(x.c.s), t: n.t }, x.d, null, N.FAMILIA).then(function () { e.h = x.h; e.em = Date.now(); e.erro = ''; }, function (er) { e.erro = er.tipo || 'github'; }); }); }, Promise.resolve());
  }).catch(function () {}).then(function () { indoFamilia = null; salvar(); pintarFamilia(); });
  pintarFamilia(); return indoFamilia;
}
function nomeConvite(c) { var l = genteDe(c); return c.n || (l.length ? l.map(function (x) { return x.n; }).join(', ') : 'Convite sem nome'); }
function genteDe(c) { return ((guardado.familia || {}).gente || {})[c.k] || []; }
/* quem aceitou cada convite: só o nome e o gatinho. A ponte responde na hora, e é aqui que os convites ficam registrados nela.
   Sem a ponte, ou quando ela não sabe, quem responde é o cadastro da própria pessoa, guardado trancado com o código que nasceu no convite */
function verGente() {
  var l = souDono() ? convites() : []; if (!l.length) return Promise.resolve(); if (indoGente) return indoGente;
  indoGente = perguntarPonte(l).then(function (g) { if (g) juntarGente(l, g); return verPeloCodigo(); }).catch(function () {}).then(function () { indoGente = null; pintarFamilia(); }); return indoGente;
}
function juntarGente(l, g) {
  var f = donoFam(), antes = f.gente || {}, novos = [], tudo = {}; l.forEach(function (c) {
    var a = antes[c.k], q = (g[c.k] || []).filter(function (x) { return x && x.n; }).map(function (x) { var y = { p: x.p, n: String(x.n).slice(0, 18), a: gatoVale(x.a) ? x.a : GATO0, d: x.d }; if (x.cod) y.cod = 1; return y; }); if (!q.length && a) q = a.filter(function (x) { return x.cod; });
    tudo[c.k] = q; if (a) q.forEach(function (x) { if (!a.some(function (y) { return y.p === x.p; })) novos.push(x.n); });
  });
  f.gente = tudo; salvar(); if (novos.length) recado(novos.join(' e ') + (novos.length > 1 ? ' aceitaram' : ' aceitou') + ' o seu convite', 5000);
}
function perguntarPonte(l) {
  var p = minhaPonte(); if (!p || !p.u) return Promise.resolve(null);
  return fetch(p.u + '/' + encodeURIComponent(p.s) + '/familia', { method: 'POST', credentials: 'omit', body: JSON.stringify({ ids: l.map(function (c) { return c.k; }) }) }).then(function (r) { if (!r.ok) throw new Error('ponte ' + r.status); return r.json(); }).then(function (d) { donoFam().ge = ''; return d && d.g || {}; }).catch(function (e) { donoFam().ge = /^ponte/.test(e.message) ? 'velha' : ''; return null; });
}
var vistoCod = 0;
function verPeloCodigo() {
  var l = convites(), falta = l.filter(function (c) { return c.cp && !genteDe(c).length; }); if (!falta.length || Date.now() - vistoCod < 25000) return Promise.resolve(); vistoCod = Date.now();
  return trazerCad().then(function (C) { return Promise.all(falta.map(function (c) { return C.achar('codigo:' + c.cp).then(function (r) { var d = r && r.d; return fichaVale(d) ? [c, { p: d.i, n: d.n, a: d.a, d: Math.max(c.d, Math.min(Date.now(), nasceu(d.i))), cod: 1 }] : null; }); })); }).then(function (r) {
    r = r.filter(Boolean); if (!r.length) return; var g = {}; l.forEach(function (c) { g[c.k] = genteDe(c); }); r.forEach(function (x) { g[x[0].k] = [x[1]]; }); var f = donoFam(); f.gente = f.gente || {}; r.forEach(function (x) { f.gente[x[0].k] = f.gente[x[0].k] || []; }); juntarGente(l, g);
  });
}
/* a mesma pessoa pode aparecer em dois convites, o antigo de todos e o dela. Fica só no que tem o nome dela */
function listaGente() {
  var vi = {}, l = convites(), por = {}; l.slice().sort(function (a, b) { return !a.n - !b.n || a.d - b.d; }).forEach(function (c) { por[c.g] = genteDe(c).filter(function (x) { if (vi[x.p]) return false; return (vi[x.p] = 1); }); });
  return l.map(function (c) { return [c, por[c.g]]; });
}
setInterval(function () { if (!document.hidden && vistas.importar && viva === vistas.importar && viva.dataset.parte === 'familia') verGente(); }, 10000);
/* de quem foi tirado, sobra um pacote vazio que avisa o aparelho da pessoa. Depois de um tempo ele também some */
function limparFam() {
  var n = guardado.nuvem, x = colecao('fam').x, f = guardado.familia; if (!n || !n.t || !f || !f.dono) return; var g = Object.keys(x).filter(function (k) { return Date.now() - x[k] > 45 * 864e5 && !(f.limpo || {})[k]; })[0]; if (!g) return;
  carregarNuvem().then(function (N) { return N.apagar(n.t, g); }).catch(function (e) { if (!/^(permissao|sumiu)$/.test(e.tipo)) throw e; }).then(function () { f.limpo = f.limpo || {}; f.limpo[g] = 1; salvar(); }).catch(function () {});
}
/* convite com nome é de uma pessoa só, então leva um código pessoal: o link dela abre o mesmo perfil em todos os aparelhos */
function darCodigos() {
  var l = convites().filter(function (c) { return !c.cp && c.n && c.ap === esteAparelho() && genteDe(c).length < 2; }); if (!l.length) return Promise.resolve();
  return carregarNuvem().then(function (N) { l.forEach(function (c) { c.cp = N.novoCodigo(); gravarConvite(c); }); }).catch(function () {});
}
/* para as Configurações: quantas pessoas entraram e se algo falhou */
function quantosFam() { return listaGente().reduce(function (s, x) { return s + x[1].length; }, 0); }
function famLigada() { return souDono() ? convites().length > 0 : !!guardado.familia; }
function erroFam() { var f = guardado.familia; return !f ? '' : f.dono ? convites().map(function (c) { return ((f.env || {})[c.g] || {}).erro; }).filter(Boolean)[0] || '' : f.erro || ''; }
function linhaFam() {
  var n = quantosFam(), l = convites().length, d = souDono(), e = erroFam(); return linhaConf('data-vai="importar/familia"', 'pessoas', 'Família', !d ? guardado.familia ? 'Você recebe o que a família compartilha' : 'Entre com a senha que você recebeu' : !l ? 'Chame alguém para o seu Fêstiflix' : n ? 'Quem está no seu Fêstiflix' : conta(l, 'convite', 'convites') + ' sem resposta ainda', e ? ['ruim', 'Atenção'] : d ? n ? ['sim', num2(n)] : ['nao', 'Ninguém'] : guardado.familia ? ['sim', 'Ligada'] : ['nao', 'Desligada']);
}
/* ao abrir o app, ao voltar para ele e em Atualizar agora */
function cuidarFamilia() { if (souDono()) return darCodigos().then(enviarFamilia).then(verGente).then(limparFam); return guardado.familia ? buscarFamilia() : Promise.resolve(); }
/* com a senha depois do #, que não sai do aparelho de quem abre: o link entra sozinho */
function linkFamilia(c) { return document.baseURI.split('#')[0].split('?')[0].replace(/index\.html$/, '') + '?familia=' + c.g + (c.cp ? '#convite/' + c.s : ''); }
function linkConvite() { var g = (location.search.match(/[?&]familia=([0-9a-f]{20,40})\b/) || [])[1], s = (location.hash.match(/^#convite\/([a-z0-9]{13,80})$/) || [])[1]; return g && s ? { g: g, s: s } : null; }
function convidarFamilia(c) {
  var t = (c.n ? c.n + ', te' : 'Te') + ' chamei para o meu Fêstiflix. ' + (c.cp ? 'Este link é só seu. Abra em cada aparelho que você usa e tudo aparece igual: ' + linkFamilia(c) + '\nNa TV ou no programa do computador, digite a senha: ' + c.m : 'Abra ' + linkFamilia(c) + ' e digite a senha: ' + c.m); if (navigator.share && !naTV) return navigator.share({ text: t }).catch(function () {}); copiar(t, 'Convite copiado. Cole na conversa');
}
/* quem recebeu a senha. Devolve o texto do erro, ou nada se deu certo. Com o link do convite, g já diz qual é */
function entrarFamilia(t, g) {
  var s = senhaLimpa(t); if (souDono()) return Promise.resolve('Este é o aparelho que compartilha'); if (s.length < 13) return Promise.resolve(ERROS_FAM.codigo);
  return carregarNuvem().then(function (N) { return N.achar(codFamilia(s), DONO, /^[0-9a-f]{20,40}$/.test(g || '') ? g : null, N.FAMILIA); }).then(function (a) { if (a.dados.fim) return ERROS_FAM.codigo; guardado.familia = { id: a.id, s: s }; receberFamilia(a.dados); return ''; }).catch(function (e) { return falaFamilia(e); });
}
function receberFamilia(d) {
  if (d.fim) return sairFamilia('Este aparelho saiu da família. O Fêstiflix voltou ao básico');
  var f = guardado.familia, sal = d.sal; delete d.sal; var h = resumo(JSON.stringify(d)); d.sal = sal; f.em = Date.now(); f.erro = ''; f.pn = String(d.pn || '').slice(0, 18); var cp0 = f.cp; f.cp = /^[0-9A-Z]{12}$/.test(d.cp || '') ? d.cp : ''; if (f.cp && !cp0 && f.h) adotarCodigo(f.cp); f.av = Array.isArray(d.av) && /^https:\/\//.test(d.av[0]) && /^[0-9a-f]{32}$/.test(d.av[1]) ? d.av.slice(0, 2) : null; setTimeout(avisarDono, 1500);
  /* mesmo conteúdo: nada a fazer, a não ser que o navegador tenha apagado os canais daqui */ if (h === f.h && (!(d.c || []).length || meus.some(function (c) { return c.fm; }))) { salvar(); return pintarFamilia(); } f.h = h;
  var meusMesmo = meus.filter(function (c) { return !c.fm; }), tem = {}; meusMesmo.forEach(function (c) { tem[c.i] = 1; });
  meus = meusMesmo.concat((d.c || []).filter(function (c) { return c && c.i && c.n && Array.isArray(c.u) && Array.isArray(c.g) && !tem[c.i]; }).map(function (c) { c.fm = 1; return c; })); guardado.org = 1;
  if (d.fe === 0) guardado.semFeF = 1; else delete guardado.semFeF; pintarSelos();
  if (!guardado.mdb || guardado.mdbF) { guardado.mdb = String(d.nk || ''); guardado.mdbF = 1; } if (!guardado.ponte || guardado.ponteF) { guardado.ponte = d.p || null; guardado.senhaPonte = d.p ? d.p.s : undefined; guardado.ponteF = 1; }
  if ((guardado.tbFam || '') !== String(d.tb || '')) { if (d.tb) guardado.tbFam = String(d.tb); else delete guardado.tbFam; if (window.Cinema) window.Cinema.servicos(); }
  try { localStorage.setItem('zapeia-familia', JSON.stringify({ ad: d.ad || [], sv: d.sv || {}, vc: d.vc || {}, q: h })); } catch (e) {}
  salvar(); trocarMeus(); if (window.Cinema) window.Cinema.familia(); pintarFamilia();
}
/* quem já estava dentro quando o convite ganhou o código: ele passa a levar ao perfil que a pessoa já usa */
function adotarCodigo(cp) {
  var p = perfis(), av = guardado.familia.avs || {}, x = p.l.filter(function (y) { return av[y.id]; })[0] || p.l.filter(function (y) { return limpo(y.n) === limpo(guardado.familia.pn); })[0] || (p.l.length === 1 ? p.l[0] : null); if (!x || temCodigo(cp)) return; x.cv = (x.cv || []).concat(cp); gravarPerfis(p); mexeuPerfil(2000, true);
}
function temCodigo(cp) { return perfis().l.some(function (x) { return x.c === cp || (x.cv || []).indexOf(cp) >= 0; }); }
/* quantas pessoas já aceitaram este convite: se ninguém, é a primeira vez e não há perfil para procurar. Sem resposta, devolve -1 */
function jaAceitaram(u, k) { return !u || !k ? Promise.resolve(-1) : noMaximo(fetch(u.replace(/\/+$/, '') + '/aceite/' + k, { method: 'POST', credentials: 'omit', body: '{"ve":1}' }).then(function (r) { return r.ok ? r.json() : {}; }), 7000, {}).then(function (d) { return typeof d.q === 'number' ? d.q : -1; }, function () { return -1; }); }
/* o convite de uma pessoa, com a senha ou pelo link. Na primeira vez, {ok: 1, n: nome, cp: código do perfil novo}; em outro aparelho dela, o perfil vem pronto: {veio: 1}. Se não der, {erro}
   trocar: a pessoa está entrando na família por aqui. Sem isso, é mais um perfil em um aparelho que já tem dono, e o que o aparelho recebe não muda */
function aceitarConvite(t, g, trocar) {
  var s = senhaLimpa(t), f = guardado.familia, c, ruim = { erro: ERROS_FAM.codigo }; if (s.length < 13) return Promise.resolve(ruim);
  if (souDono()) { c = convites().filter(function (x) { return x.s === s; })[0]; return c ? perfilDoConvite(c.cp, c.n, [(minhaPonte() || {}).u, c.k]) : Promise.resolve(ruim); }
  if (f && f.s === s && f.erro !== 'senha') return perfilDoConvite(f.cp, f.pn, f.av || []);
  return abrirConvite(s, g).then(function (a) {
    /* aparelho de uma pessoa só: o convite dela toma o lugar do antigo, que era de todos */
    var d = a.dados; f = guardado.familia; if (f && f.id !== a.id && !f.cp && perfis().l.length < 2) trocar = true; if (f && trocar && f.id !== a.id) avisarDono(true); if (!f || trocar || f.id === a.id) { guardado.familia = { id: a.id, s: s, avs: f && f.id === a.id ? f.avs : {} }; receberFamilia(d); } guardado.convidado = 1; salvar(); return perfilDoConvite(/^[0-9A-Z]{12}$/.test(d.cp || '') ? d.cp : '', String(d.pn || '').slice(0, 18), d.av || []);
  }).catch(function (e) { return { erro: falaFamilia(e) }; });
}
function abrirConvite(s, g) { return carregarNuvem().then(function (N) { return N.achar(codFamilia(s), DONO, /^[0-9a-f]{20,40}$/.test(g || '') ? g : null, N.FAMILIA); }).then(function (a) { if (a.dados.fim) { var e = new Error('codigo'); e.tipo = 'codigo'; throw e; } return a; }); }
function perfilDoConvite(cp, n, av) {
  av = av || []; if (!cp || temCodigo(cp)) return Promise.resolve({ ok: 1, n: cp ? '' : n, ja: !!cp, av: av });
  return jaAceitaram(av[0], av[1]).then(function (q) { if (!q) return { ok: 1, n: n, cp: cp, av: av }; return puxarTudo(cp).then(function (veio) { return veio ? { veio: 1 } : q > 0 ? { perdido: 1, n: n, cp: cp, erro: 'O seu perfil ainda não chegou aqui. Abra o Fêstiflix no aparelho em que você já usa, espere um minuto e tente de novo.' } : { ok: 1, n: n, cp: cp, av: av }; }); });
}
/* conta a quem convidou o nome e o gatinho do perfil aberto, e mais nada. A própria pessoa é avisada disso na entrada e em Família */
function avisarDono(saiu) {
  var f = guardado.familia, x = perfilAtual(), l, av = saiu !== true && x && x.av || f && !f.dono && f.av; if (!f || !av || !av[0] || !av[1] || navigator.onLine === false) return; f.avs = f.avs || {};
  function manda(c) { return fetch(av[0].replace(/\/+$/, '') + '/aceite/' + av[1], { method: 'POST', credentials: 'omit', keepalive: true, body: JSON.stringify(c) }); }
  if (saiu === true) { l = Object.keys(f.avs); return l.forEach(function (p) { manda({ p: p, sai: 1 }).catch(function () {}); }); }
  if (!x || !x.n) return; var c = { p: x.id, n: x.n, a: x.a }, m = resumo(av[1] + JSON.stringify(c)), a = f.avs[x.id]; if (a && a[0] === m && Date.now() - a[1] < 432e5) return;
  manda(c).then(function (r) { if (!r.ok) return; f.avs[x.id] = [m, Date.now()]; salvar(); }).catch(function () {});
}
function buscarFamilia() {
  var f = guardado.familia; if (!f || f.dono || indoFamilia) return indoFamilia || Promise.resolve();
  indoFamilia = carregarNuvem().then(function (N) { var cod = codFamilia(f.s); return N.ler({ id: f.id, cod: cod }, DONO, N.FAMILIA).catch(function (e) { if (e.tipo !== 'sumiu' && e.tipo !== 'codigo') throw e; return N.achar(cod, DONO, null, N.FAMILIA).then(function (a) { f.id = a.id; return a.dados; }, function (x) { if (x.tipo === 'codigo') x.tipo = e.tipo === 'codigo' ? 'senha' : 'sumiu'; throw x; }); }); })
    .then(function (d) { if (guardado.familia === f) receberFamilia(d); }, function (e) { f.erro = e.tipo || 'github'; }).then(function () { indoFamilia = null; salvar(); pintarFamilia(); });
  return indoFamilia;
}
function sairFamilia(dizer) {
  avisarDono(true); delete guardado.familia; delete guardado.tbFam; delete guardado.semFeF; pintarSelos(); if (guardado.mdbF) { delete guardado.mdb; delete guardado.mdbF; } if (guardado.ponteF) { guardado.ponte = null; delete guardado.ponteF; delete guardado.senhaPonte; } meus = meus.filter(function (c) { return !c.fm; });
  try { localStorage.setItem('zapeia-familia', JSON.stringify({ ad: [], sv: {}, vc: {}, q: 'saiu' + Date.now() })); } catch (e) {} salvar(); trocarMeus(); if (window.Cinema) window.Cinema.familia(); pintarFamilia(); recado(dizer || 'Você saiu. O Fêstiflix voltou ao básico', 5000);
}
function folhaSenha(titulo, botao, cb) {
  focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = titulo;
  $('.opcoes', folha).innerHTML = '<form><input id="resposta" type="text" maxlength="80" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Senha da família"><div class="botoes"><button type="submit" class="botao forte">' + botao + '</button><button type="button" class="botao leve" data-imp="fechar">Cancelar</button></div></form><div class="texto"><p>De 13 letras ou números para cima. Maiúscula, espaço e acento não fazem diferença.</p></div>';
  corpo.appendChild(folha); folha.hidden = false; $('#resposta').focus(); $('form', folha).onsubmit = function (e) { e.preventDefault(); var x = $('#resposta').value; if (senhaLimpa(x).length < 13) return recado('A senha precisa de 13 letras ou números, ou mais', 4000); fecharEscolha(); cb(x); };
}
/* ---------- as telas do dono: a lista de pessoas, o convite em três passos (senha, nome, o que vai junto) e a página de cada pessoa ---------- */
var PALAVRAS = 'abelha abacaxi amora anel areia arroz asa azul bala balde banana barco bola bolo boneca botina brasa brisa cabide cacau cadeira caju caneca canoa capim carta casaco cavalo cebola cereja chave chuva cidra coco coelho colher conga copo coral corda coruja couve cravo cuica damasco dente disco doce dominó duna ema escada escova esponja estrela farol fada fivela flauta floco folha fonte formiga fruta fubá gaita galho ganso garoa gato gelo gibi girafa goiaba gota graveto grilo guitarra hortelã ilha ipê jabuti jaca janela jarro jeans jipe joia lagoa lanche lata leite lenha limão livro lobo lousa lua luva macaco madeira mala manga mapa maré mel melão mesa milho moeda mola montanha morango mosca moto muro navio neve ninho noite nuvem oca onça orelha ostra ouriço ovelha paçoca palha panda pão papel pato pavão pedra peixe pena pera pipa pipoca piscina planta poço ponte porta prato pudim quadro quiabo rádio raio ramo rede relva renda rio roda rosa sabiá sacola sapato sapo seda selo serra sino sofá sol sombra sopa sorvete suco tamanco tapete tatu telha tenda tigela tijolo tomate torre trem trigo tucano tulipa uva vaca vagalume vaso vela vento verde viola violeta xale xícara zebra'.split(' ');
function sugerirSenha() { var l = [], b = window.crypto.getRandomValues(new Uint32Array(5)), i; for (i = 0; i < 4; i++) l.push(PALAVRAS[b[i] % PALAVRAS.length]); return l.join(' ') + ' ' + (100 + b[4] % 900); }
function dataCurta(t) { return new Date(t).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); }
function gatosF(l, grande) { return '<span class="gatosf' + (grande ? ' grande' : '') + '">' + (l.length ? l.slice(0, 3).map(function (x) { return '<i class="bolap" data-gato="' + x.a + '">' + miolo(x.a) + '</i>'; }).join('') : '<i class="bolap vagaf">' + risco('pessoa') + '</i>') + '</span>'; }
/* o que dá para mandar. o = as escolhas do convite; 0 é desligado */
function opcoesFam(o) {
  var n = meus.filter(function (c) { return !c.fm; }).length, p = minhaPonte(), l = [];
  function linha(k, nome, sub, sim, para) { return '<button class="linhac" role="switch" aria-checked="' + !!sim + '" data-imp="famopt" data-k="' + k + '"' + (para ? ' disabled' : '') + '><span><b>' + esc(nome) + '</b><small>' + esc(sub) + '</small></span><u class="chavef"></u></button>'; }
  l.push(linha('c', 'Meus canais importados', n ? conta(n, 'canal', 'canais') + '. Os canais abertos todo mundo já tem' : 'Nenhum por enquanto. Os que você importar vão sozinhos', o.c !== 0));
  if (guardado.mdb && !guardado.mdbF) l.push(linha('nk', 'Notas dos filmes', 'IMDb, Rotten Tomatoes e Letterboxd, com a sua chave do MDBList', o.nk !== 0));
  l.push(linha('fe', 'Selos da Fê', o.fe === 0 ? 'A pessoa não vê nada da Fê no app' : 'O que a Fê achou de cada filme e o Fê recomenda', o.fe !== 0));
  if (p) l.push(linha('p', 'Minha ponte', 'Abre canais que o navegador bloqueia e faz a TorBox tocar', o.p !== 0));
  if (colecao('api').l.torbox) l.push(linha('tb', 'Minha TorBox', !p || o.p === 0 ? 'Só funciona com a ponte ligada' : 'Toca pela sua conta, com a sua chave', divideTorbox(o), !p || o.p === 0));
  var ad = addonsDaCasa(); return '<div class="grupoc">' + l.join('') + '</div>' + (divideTorbox(o) ? '<p class="obsf">As regras da TorBox só deixam dividir a conta com autorização deles, e a conta pode ser suspensa.</p>' : '') +
    '<h2 class="sub">Addons</h2>' + (ad.length ? '<div class="grupoc">' + ad.map(function (a, i) { var s = vaiJunto(o, a); return linha('a' + i, a.n, a.p ? /torbox/i.test(a.u) ? 'O link leva a sua chave da TorBox' : 'O link pode ter senha sua dentro' : s ? 'Vai junto' : 'Não vai', s); }).join('') + '</div>' : '<p>Nenhum addon seu neste aparelho por enquanto.</p>');
}
function mexerOpcao(o, k) {
  if (k[0] === 'a' && /^a\d+$/.test(k)) { var a = addonsDaCasa()[+k.slice(1)]; if (!a) return; if (vaiJunto(o, a)) { o.fora[a.u] = 1; delete o.sim[a.u]; } else { delete o.fora[a.u]; if (a.p) o.sim[a.u] = 1; } } else if (o[k] === 0) delete o[k]; else o[k] = 0;
}
function passosF(i) { return '<div class="passosf" aria-label="Passo ' + i + ' de 3">' + [1, 2, 3].map(function (x) { return '<i class="' + (x < i ? 'foi' : x === i ? 'aqui' : '') + '"></i>'; }).join('') + '</div>'; }
function voltaF(t) { return '<button class="voltaf" data-imp="famvolta">' + risco('volta') + t + '</button>'; }
function htmlFamDono() {
  var c, l, g, e, h, n = guardado.nuvem, r = famT.novo;
  if (famT.t === 'senha') return voltaF('Cancelar') + passosF(1) + '<h2>Crie a senha</h2><p>É ela que a pessoa vai digitar para entrar. Cada pessoa tem a sua.</p><form class="campop" data-passo="senha"><input type="text" maxlength="80" value="' + esc(r.m) + '" placeholder="Senha do convite" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Senha do convite"><button class="botao forte" type="submit">Continuar</button></form><p class="errop" role="alert"></p><button class="botao leve" data-imp="famsugere">' + risco('dado') + 'Sugerir uma senha</button><p class="obsf">De 13 letras ou números para cima. Maiúscula, espaço e acento não fazem diferença.</p>';
  if (famT.t === 'nome') return voltaF('Senha') + passosF(2) + '<h2>Para quem é?</h2><p>O nome já aparece escrito quando a pessoa for criar o perfil.</p><form class="campop" data-passo="nome"><input type="text" maxlength="18" value="' + esc(r.n) + '" placeholder="Nome da pessoa" autocomplete="off" aria-label="Nome da pessoa"><button class="botao forte" type="submit">Continuar</button></form><p class="errop" role="alert"></p>';
  if (famT.t === 'dados') return voltaF('Nome') + passosF(3) + '<h2>O que vai para ' + esc(r.n) + '?</h2><p>Dá para mudar depois, a qualquer hora.</p><div class="opsf">' + opcoesFam(r.o) + '</div><div class="botoes fimf"><button class="botao forte" data-imp="famcria"' + (famT.indo ? ' disabled' : '') + '>' + (famT.indo ? 'Criando o convite' : 'Criar convite') + '</button></div>';
  if ((famT.t === 'pronto' || famT.t === 'pessoa') && (c = conviteDe(famT.g))) {
    l = genteDe(c); e = ((guardado.familia || {}).env || {})[c.g] || {}; h = '<p class="senhaf">' + (famT.ver || famT.t === 'pronto' ? esc(c.m) : c.m.replace(/./g, '•')) + '</p>';
    if (famT.t === 'pronto') return '<div class="heroif">' + gatosF(l, 1) + '<h2>' + (l.length ? esc(l[0].n) + ' já entrou' : 'Convite de ' + esc(nomeConvite(c)) + ' pronto') + '</h2><p>' + (l.length ? 'O seu Fêstiflix já aparece por lá.' : 'O link é só dessa pessoa. Em cada aparelho em que ele for aberto, o perfil, os favoritos e onde parou vêm juntos.') + '</p>' + h + '<div class="botoes"><button class="botao forte" data-imp="famconvite">Mandar convite</button><button class="botao leve" data-imp="famlink">Copiar link</button><button class="botao leve" data-imp="famvolta">Pronto</button></div></div>';
    return voltaF('Família') + '<div class="heroif">' + gatosF(l, 1) + '<h2>' + esc(l.length === 1 ? l[0].n : nomeConvite(c)) + '</h2><p>' + (l.length === 1 ? 'Aceitou em ' + dataCurta(l[0].d) + (c.n && limpo(c.n) !== limpo(l[0].n) ? '. Convite de ' + esc(c.n) : '') : l.length ? conta(l.length, 'pessoa entrou', 'pessoas entraram') + ' com esta senha' : 'Ainda não aceitou o convite') + '</p></div>' +
      (l.length > 1 ? '<div class="grupoc">' + l.map(function (x) { return '<div class="linhac">' + gatosF([x]) + '<span><b>' + esc(x.n) + '</b><small>Aceitou em ' + dataCurta(x.d) + '</small></span></div>'; }).join('') + '</div>' : '') +
      '<h2 class="sub">Convite</h2><p>' + (c.cp ? 'O link é só dessa pessoa: abre o mesmo perfil em todos os aparelhos dela. A senha serve para digitar na TV.' : 'Este convite é do jeito antigo, com uma senha para todos. Com um convite para cada pessoa, cada uma ganha o próprio link.') + '</p>' + h + '<div class="botoes"><button class="botao forte" data-imp="famconvite">Mandar convite</button>' + (c.cp ? '<button class="botao leve" data-imp="famlink">Copiar link</button>' : '') + '<button class="botao leve" data-imp="famver">' + (famT.ver ? 'Esconder' : 'Ver senha') + '</button><button class="botao leve" data-imp="famsenha">Mudar senha</button><button class="botao leve" data-imp="famnome">' + (c.n ? 'Mudar nome' : 'Dar um nome') + '</button></div>' +
      '<h2 class="sub">O que vai junto</h2><p class="estadof">' + (indoFamilia ? 'Enviando agora.' : e.erro ? esc(ERROS_NUVEM[e.erro] || ERROS_NUVEM.github) : c.ap !== esteAparelho() ? 'Quem envia é outro aparelho seu. Se você mudar algo aqui, passa a ser este.' : e.em ? 'Enviado ' + hora(e.em) + '. O que você mudar vai sozinho.' : '') + '</p><div class="opsf">' + opcoesFam(c.o) + '</div><div class="botoes fimf"><button class="botao leve ruimf" data-imp="famtirar">Tirar da família</button></div>';
  }
  famT = { t: 'lista' }; l = convites(); g = quantosFam(); e = guardado.familia && guardado.familia.ge; var erro = l.map(function (x) { return ((guardado.familia || {}).env || {})[x.g]; }).filter(function (x) { return x && x.erro; })[0];
  if (!l.length) return '<div class="heroif"><span class="gatosf grande"><i class="bolap" data-gato="2.1.3.0.7.1.0">' + miolo('2.1.3.0.7.1.0') + '</i><i class="bolap" data-gato="6.0.1.0.7.3.0">' + miolo('6.0.1.0.7.3.0') + '</i><i class="bolap" data-gato="9.2.4.0.7.4.0">' + miolo('9.2.4.0.7.4.0') + '</i></span><h2>Chame alguém para o seu Fêstiflix</h2><p>Você cria a senha, diz para quem é e escolhe o que vai junto. Cada pessoa tem o próprio perfil, e ninguém consegue mudar nada seu.</p><div class="botoes"><button class="botao forte" data-imp="famcriar">Compartilhar o meu</button></div>' + (n && n.t ? '' : '<p class="obsf">O Fêstiflix guarda o convite trancado no seu GitHub. Ele pede a chave uma vez.</p>') + '</div>';
  return '<div class="altof"><div><h2>Quem está no seu Fêstiflix</h2><p>' + (erro ? esc(ERROS_NUVEM[erro.erro] || ERROS_NUVEM.github) : g ? conta(g, 'pessoa aceitou', 'pessoas aceitaram') + ' o convite' : 'Ninguém aceitou ainda') + '</p></div><button class="botao forte" data-imp="famcriar">Compartilhar o meu</button></div><div class="grupoc pessoasf">' + listaGente().map(function (z) {
    var x = z[0], q = z[1]; return (q.length ? q : [null]).map(function (y) { return '<button class="linhac' + (y ? '' : ' esperandof') + '" data-imp="famabre" data-k="' + esc(x.g) + '">' + gatosF(y ? [y] : []) + '<span><b>' + esc(y ? y.n : x.n || 'Convite sem nome') + '</b><small>' + (y ? 'Aceitou em ' + dataCurta(y.d) + (x.n && limpo(x.n) !== limpo(y.n) ? '. Convite de ' + esc(x.n) : '') : genteDe(x).length ? 'Convite antigo, com uma senha para todos' : 'Ainda não aceitou o convite') + '</small></span>' + risco('vai') + '</button>'; }).join('');
  }).join('') + '</div>' + (!minhaPonte() ? '<h2 class="sub">A sua ponte não está ligada aqui</h2><p>Sem ela, a sua TorBox não vai para a família, e quem aceita o convite demora mais para aparecer nesta lista.</p><div class="botoes"><button class="botao leve" data-imp="ponte">Ligar a ponte</button></div>' : e ? '<p class="obsf">A sua ponte não respondeu como devia. Quem aceita o convite demora mais para aparecer aqui.</p>' : '');
}
function pintarFamilia() {
  var v = vistas.importar; if (!v) return; var cx = $('.familia', v), f = guardado.familia, foco = document.activeElement, eu = cx.contains(foco) && foco.dataset.imp, k = eu && foco.dataset.k, h; if (!cx) return;
  if (souDono()) h = htmlFamDono();
  else if (!f) h = '<div class="heroif"><h2>Recebeu um convite?</h2><p>Digite a senha que te mandaram e veja os canais, os filmes e as séries de quem te convidou. Os seus favoritos e a sua Lista para ver continuam só seus.</p><div class="botoes"><button class="botao forte" data-imp="famentrar">Recebi uma senha</button></div></div>';
  else h = '<h2>Você está no Fêstiflix da família</h2><p>' + (indoFamilia ? 'Buscando novidades.' : f.erro ? esc(ERROS_FAM[f.erro] || ERROS_NUVEM[f.erro] || ERROS_NUVEM.github) : 'Atualizado ' + hora(f.em) + '. O que mudar lá chega aqui sozinho.') + '</p><div class="botoes"><button class="botao forte" data-imp="famagora">Buscar novidades</button>' + (f.erro === 'senha' ? '<button class="botao leve" data-imp="famentrar">Digitar a senha nova</button>' : '') + '<button class="botao leve" data-imp="famsair">Sair da família</button></div>' + (f.av ? '<p class="obsf">Quem te convidou vê o nome e o gatinho do seu perfil.' + (f.cp ? ' O link que essa pessoa criou para você também abre o seu perfil, então ela conseguiria entrar nele.' : ' Não vê o que você assiste.') + '</p>' : '');
  if (cx._h === h) return; cx._h = h; cx.innerHTML = h; pintarGatos(cx);
  var fo = $('form[data-passo]', cx), er = $('.errop', cx); if (fo) { $('input', fo).oninput = function () { er.textContent = ''; }; fo.onsubmit = function (e) { e.preventDefault(); passarF(fo.dataset.passo, $('input', fo).value, er); }; }
  if (eu) { var b = $('[data-imp="' + eu + '"]' + (k !== undefined ? '[data-k="' + k + '"]' : ''), cx); if (b && corpo.classList.contains('teclado')) focar(b, true); }
}
function irF(t, mais) { famT = { t: t, novo: famT.novo, g: famT.g }; Object.keys(mais || {}).forEach(function (k) { famT[k] = mais[k]; }); pintarFamilia(); var v = vistas.importar, i = $('.familia form input', v); v.scrollTop = 0; if (i && !naTV) { i.focus(); i.select(); } else if (corpo.classList.contains('teclado')) focar($('.familia .botao,.familia button', v), true); }
function passarF(passo, x, er) {
  var r = famT.novo, s = senhaLimpa(x), igual; if (!r) return;
  if (passo === 'senha') { igual = convites().filter(function (c) { return c.s === s; })[0]; if (s.length < 13) return void (er.textContent = 'A senha precisa de 13 letras ou números, ou mais'); if (igual) return void (er.textContent = 'Essa senha já é do convite de ' + nomeConvite(igual) + '. Crie outra.'); r.s = s; r.m = x.trim(); return irF('nome'); }
  r.n = x.replace(/[<>]/g, '').trim().slice(0, 18); if (!r.n) return void (er.textContent = 'Falta o nome'); irF('dados');
}
function criarConvite() {
  var r = famT.novo, n = guardado.nuvem, c, d, cod; if (!r || famT.indo) return; if (!n || !n.t) return folhaChave(); famT.indo = true; c = { g: '', n: r.n, s: r.s, m: r.m, k: sorteado(16), cp: '', o: r.o, ap: esteAparelho(), d: Date.now() }; cod = codFamilia(c.s); pintarFamilia();
  return carregarNuvem().then(function (N) {
    c.cp = N.novoCodigo(); d = pacoteFamilia(c);
    return N.achar(cod, DONO, null, N.FAMILIA).then(function (a) { return N.gravar({ id: a.id, cod: cod, t: n.t }, d, null, N.FAMILIA).then(function () { return a.id; }); }, function (e) { if (e.tipo !== 'codigo') throw e; return N.criar(n.t, cod, d, DONO, N.FAMILIA); });
  }).then(function (g) {
    var f = donoFam(); c.g = g; f.env[g] = { h: resumo(JSON.stringify(d)), em: Date.now(), erro: '' }; addonsDaCasa().forEach(function (a) { if (a.p) f.avisei[a.u] = 1; }); gravarConvite(c); famT.novo = null; if (viva === vistas.importar && viva.dataset.parte === 'familia') irF('pronto', { g: g }); return verGente();
  }, function (e) { famT.indo = false; pintarFamilia(); recado(falaFamilia(e), 6000); });
}
function mudarConvite(c, forca) { c.ap = esteAparelho(); gravarConvite(c); pintarFamilia(); if (forca) return enviarFamilia(c.g); familiaMudou(); }
function tirarConvite(c) {
  var n = guardado.nuvem, p = minhaPonte(); recado('Tirando', 20000);
  return carregarNuvem().then(function (N) { return N.gravar({ id: c.g, cod: codFamilia(c.s), t: n && n.t }, { v: 1, fim: 1 }, null, N.FAMILIA).catch(function (e) { if (e.tipo !== 'permissao' && e.tipo !== 'sumiu') throw e; }); }).then(function () {
    if (p && p.u) fetch(p.u + '/' + encodeURIComponent(p.s) + '/familia', { method: 'POST', credentials: 'omit', body: JSON.stringify({ tira: c.k }) }).catch(function () {});
    var f = donoFam(); delete f.env[c.g]; if (f.gente) delete f.gente[c.k]; anotarEm('fam', c.g, null); irF('lista'); recado(nomeConvite(c) + ' saiu da família', 4000);
  }, function (e) { recado(falaErro(e), 5000); });
}
function acaoFamilia(a, k) {
  var c = famT.g && conviteDe(famT.g), r = famT.novo;
  if (a === 'criar') { if (!souDono()) return; if (!guardado.nuvem || !guardado.nuvem.t) return folhaChave(); return irF('senha', { novo: { s: '', m: '', n: '', o: { fora: {}, sim: {} } } }); }
  if (a === 'sugere') { var i = $('.familia form input', vistas.importar); i.value = sugerirSenha(); i.oninput(); return; }
  if (a === 'volta') return irF({ nome: 'senha', dados: 'nome' }[famT.t] || 'lista');
  if (a === 'cria') return criarConvite();
  if (a === 'abre') { irF('pessoa', { g: k }); return verGente(); }
  if (a === 'opt') { if (famT.t === 'dados') { mexerOpcao(r.o, k); return pintarFamilia(); } if (!c) return; mexerOpcao(c.o, k); return mudarConvite(c); }
  if (a === 'entrar') return folhaSenha('Senha do convite', 'Entrar', function (x) { recado('Abrindo', 20000); if (guardado.familia) delete guardado.familia.h; aceitarConvite(x, '', true).then(function (r) { if (r.veio) return; if (r.erro || !cobrarPerfil()) recado(r.erro || 'Pronto. O Fêstiflix da família abriu aqui', 6000); pintarFamilia(); }); });
  if (a === 'agora') return buscarFamilia().then(function () { recado(guardado.familia && guardado.familia.erro ? 'Não deu agora' : 'Tudo igual ao de quem compartilhou'); });
  if (a === 'sair') return escolher('Sair da família neste aparelho?', [[1, 'Sair'], [0, 'Ficar']], null, function (s) { if (s) sairFamilia(); });
  if (!c) return;
  if (a === 'convite') return convidarFamilia(c); if (a === 'link') return copiar(linkFamilia(c), 'Link copiado. Ele é só de ' + nomeConvite(c));
  if (a === 'ver') { famT.ver = !famT.ver; return pintarFamilia(); }
  if (a === 'nome') return perguntar('Para quem é este convite?', c.n, function (x) { c.n = x.replace(/[<>]/g, '').trim().slice(0, 18); if (c.n) mudarConvite(c); }, 18);
  if (a === 'senha') return folhaSenha('Nova senha do convite', 'Mudar', function (x) { var s = senhaLimpa(x), o = convites().filter(function (y) { return y.s === s && y.g !== c.g; })[0]; if (o) return recado('Essa senha já é do convite de ' + nomeConvite(o) + '. Crie outra', 5000); c.s = s; c.m = x.trim(); mudarConvite(c, true).then(function () { var e = (donoFam().env[c.g] || {}).erro; recado(e ? falaErro({ tipo: e }) : 'Senha mudada. Quem já entrou precisa digitar a nova', 5000); }); });
  if (a === 'tirar') return escolher('Tirar ' + nomeConvite(c) + ' da família? Quando o Fêstiflix abrir por lá de novo, ele volta ao básico.', [[1, 'Tirar'], [0, 'Manter']], null, function (s) { if (s) tirarConvite(c); });
}
document.addEventListener('visibilitychange', function () { var f = guardado.familia; if (!document.hidden && (f || souDono()) && Date.now() - Math.max(f && f.em || 0, cuidei) > 3e5) { cuidei = Date.now(); cuidarFamilia(); } }); var cuidei = 0;

/* ---------- perfis: favoritos, vistos, biblioteca, continuar assistindo e conta do Stremio de cada um, neste aparelho ---------- */
/* o avatar é um gatinho: pelo, estampa, olhos, acessório, roupa, fundo e expressão, guardados como "1.1.1.3.8.3.1". Quantas opções há de cada uma: */
var GATO = [['fur', 15], ['pat', 9], ['eye', 8], ['acc', 21], ['clo', 15], ['bg', 22], ['exp', 12]];
/* todo gatinho começa do zero: pelo liso, sem roupa nem acessório */
var GATO0 = '0.0.0.0.7.0.0';
/* fazendoP é o perfil aberto para criar ou editar: { id, n, a }. Com convite: 1, a tela ainda está pedindo o código de convite; com conv: 1, ele já foi aceito */
/* aparência clara ou escura: fica no perfil da pessoa; sem perfil, no aparelho. A chave zapeia-tema é só um espelho, para o index.html já abrir na cor certa */
var NOME = '<svg class="nomef" role="img" aria-label="Fêstiflix"><use href="#nomefe" xlink:href="#nomefe"/></svg>';
/* telas que começam com imagem escura até o alto; nelas o relógio do iPhone já aparece bem */
palco.addEventListener('scroll', verAlto, { capture: true, passive: true });
function verAlto() { if (!viva) return; var n = viva.dataset.vista, t = viva.dataset.tela; corpo.classList.toggle('altoescuro', viva.scrollTop < 120 && (/^(inicio|brasil|idiomas|idioma|favoritos)$/.test(n) || n === 'cinema' && /^(inicio|titulo|streaming)$/.test(t))); }
function temaAtual() { return document.documentElement.classList.contains('dia') ? 'claro' : 'escuro'; }
function pintarTema(t) {
  var h = document.documentElement, claro = t === 'claro', l = document.getElementById('folhaclara'); try { localStorage.setItem('zapeia-tema', t); } catch (e) {}
  function vai() { h.classList.toggle('dia', claro); var m = $('meta[name=theme-color]'); if (m) m.content = claro ? '#ffffff' : '#000000'; }
  if (!claro || l) return vai(); l = document.createElement('link'); l.id = 'folhaclara'; l.rel = 'stylesheet'; l.href = 'claro.css'; l.onload = vai; l.onerror = function () { l.parentNode.removeChild(l); recado('Não carregou. Confira a internet'); }; document.head.appendChild(l);
}
function aparenciaDe(x) { return (x ? x.m : guardado.tema) === 'claro' ? 'claro' : 'escuro'; }
function escolherTema(t) { var p = perfis(), x = p.l.filter(function (y) { return y.id === p.at; })[0]; if (x) { x.m = t; x.z = Date.now(); gravarPerfis(p); mexeuPerfil(); } else { guardado.tema = t; salvar(); } pintarTema(t); $$('[data-aparencia]', vistas.config).forEach(function (b) { b.setAttribute('aria-checked', b.dataset.aparencia === t); }); }
/* selos da Fê nos filmes e o Fê recomenda: ligados até a pessoa desligar. Cada perfil guarda a sua escolha, como o claro e escuro */
/* quem entrou por um convite sem os selos da Fê não vê nada deles, nem o botão que os liga */
function selosFe() { if (guardado.semFeF) return false; var x = perfilAtual() || guardado; return x.sf !== 0; }
function pintarSelos() { document.documentElement.classList.toggle('semfe', !selosFe()); }
function trocarSelos(b) { var p = perfis(), x = p.l.filter(function (y) { return y.id === p.at; })[0], o = x || guardado; if (o.sf === 0) delete o.sf; else o.sf = 0; if (x) gravarPerfis(p); else salvar(); pintarSelos(); b.setAttribute('aria-checked', selosFe()); }
var travado = false, destinoP = '', editandoP = false, fazendoP = null, abaG = 0;
function gatoVale(a) { var p = String(a || '').split('.'); return p.length === GATO.length && p.every(function (x, i) { return /^\d+$/.test(x) && +x < GATO[i][1]; }); }
function opcoesG(a) { var o = {}; a.split('.').forEach(function (x, i) { o[GATO[i][0]] = +x; }); return o; }
function textoG(o) { return GATO.map(function (x) { return o[x[0]]; }).join('.'); }
function perfis() { try { var p = JSON.parse(localStorage.getItem('zapeia-perfis')); if (p && Array.isArray(p.l)) { p.l.forEach(function (x) { x.a = String(x.a || '').replace(/^(\d+\.\d+\.\d+\.\d+)\.(1[5-9]|[2-4]\d)\./, '$1.1.'); if (!gatoVale(x.a)) x.a = GATO0; }); return p; } } catch (e) {} return { l: [], at: '' }; }
function carregarGato() { return biblioteca('icones/gatinho.js').then(function () { if (!window.Gatinho) throw new Error('gatinho'); }); }
/* o desenho chega depois na primeira vez; até lá o lugar dele fica guardado */
function miolo(a) { return window.Gatinho ? window.Gatinho.svg(opcoesG(a)) : ''; }
function pintarGatos(raiz) { function pinta() { $$('[data-gato]', raiz).forEach(function (x) { if (!x.firstChild) x.innerHTML = miolo(x.dataset.gato); }); } if (window.Gatinho) pinta(); else if ($('[data-gato]', raiz)) carregarGato().then(pinta, function () {}); }
function gravarPerfis(p) { try { localStorage.setItem('zapeia-perfis', JSON.stringify(p)); return true; } catch (e) { recado('O navegador não deixou guardar'); return false; } }
/* quem aceitou o convite (senha da família ou código da coleção) cria o próprio perfil antes de usar, em qualquer aparelho */
function exigePerfil() { return !perfis().l.length && !!(guardado.convidado || (guardado.familia && !guardado.familia.dono)); }
function cobrarPerfil() { if (!exigePerfil() || viva === vistas.perfis) return false; destinoP = 'inicio'; ir('perfis'); recado('Agora crie o seu perfil', 4000); return true; }
function perfilAtual() { var p = perfis(); return p.l.filter(function (x) { return x.id === p.at; })[0]; }
function bolaP(x) { return '<i class="bolap" data-gato="' + x.a + '">' + miolo(x.a) + '</i>'; }
function guardarPerfil(id) { if (window.Cinema) window.Cinema.salvar(); localStorage.setItem('zapeia-p-' + id, JSON.stringify({ fav: guardado.fav, rec: guardado.rec, cine: localStorage.getItem('zapeia-cinema') || '' })); }
/* perfil novo começa sem nada assistido, mas com os addons da casa */
function cinemaNovo() { var S = cinemaGuardado(); return JSON.stringify({ addons: (S.addons || []).filter(function (a) { return !a.conta; }), semServ: S.semServ || {}, verCat: S.verCat || {}, catLimpa: 1, famq: S.famq, leg: S.leg || 'pob', semConvite: S.semConvite }); }
function abrirPerfil(id, ir2, nome) {
  var p = perfis(), d = null; if (p.at === id) { try { sessionStorage.setItem('zapeia-p', id); } catch (e) {} return chegar(ir2, nome); }
  if (!p.at) { assumirGaveta(id, p); gravarPerfis(p); try { sessionStorage.setItem('zapeia-p', id); } catch (e) {} pintarTema(aparenciaDe(perfilAtual())); return chegar(ir2, nome); }
  var leve = !window.Cinema && !esperaCinema;
  try { if (p.at) guardarPerfil(p.at); var novo = cinemaNovo(); d = JSON.parse(localStorage.getItem('zapeia-p-' + id) || 'null'); guardado.fav = d && d.fav || []; guardado.rec = d && d.rec || []; travado = !leve; if (window.Cinema) window.Cinema.travar(); clearTimeout(salvarDepois); localStorage.setItem('zapeia', JSON.stringify(guardado)); localStorage.setItem('zapeia-cinema', d && d.cine || novo); p.at = id; gravarPerfis(p); localStorage.setItem('zapeia-tema', aparenciaDe(p.l.filter(function (y) { return y.id === id; })[0])); sessionStorage.setItem('zapeia-p', id); } catch (e) { travado = false; return recado('O navegador não deixou guardar'); }
  if (leve) { pintarTema(aparenciaDe(perfilAtual())); pintarSelos(); refazerTelas(); sujo = true; setTimeout(publicarNovo, 900); return chegar(ir2, nome); }
  location.hash = ir2 || 'inicio'; recarregar();
}
/* o primeiro perfil fica com o que já havia no aparelho; os outros começam limpos */
function criarPerfil(n, a, ir2, cp, av) {
  var p = perfis(), x = { id: 'p' + Date.now().toString(36), n: n.trim().slice(0, 18), a: a, m: temaAtual(), q: Date.now() }; if (!x.n) return; if (p.l.length > 7) return recado('Cabem 8 perfis por aparelho'); if (cp && !temCodigo(cp)) x.c = cp; if (av && av[1]) x.av = av; p.l.push(x);
  if (!p.at) { p.at = x.id; if (gravarPerfis(p)) { try { sessionStorage.setItem('zapeia-p', x.id); } catch (e) {} mexeuPerfil(3000, true); chegar(ir2, x.n); } return; } if (gravarPerfis(p)) abrirPerfil(x.id, ir2, x.n);
}
/* ---------- o cadastro de cada pessoa volta sozinho em outro aparelho ----------
   Dois caminhos levam nome, gatinho, aparência, favoritos e o que a pessoa estava vendo: a coleção sincronizada (nuvem.js), para quem digita o código dela, e o correio trancado (cadastro.js), para quem conecta o Stremio, um serviço ou digita o código pessoal.
   No perfil: q = última mudança, vq = a última já trocada com os outros, z = última mudança de nome, gatinho ou aparência, falta = veio de outro aparelho e ainda não trouxe a mala, cv = códigos antigos que levam a este, k = o que estava vendo e a biblioteca, c = código pessoal, su = dono da conta do Stremio, b = favoritos da última vez que os aparelhos se falaram */
var tCad = 0;
function trazerCad() { return biblioteca('cadastro.js').then(function () { if (!window.Cadastro.da()) throw new Error('velho'); return window.Cadastro; }); }
function nomeP(x) { return limpo(x.n).trim(); }
function quandoCara(x) { var n = nasceu(x.id); return x.z || (n < 9e15 ? n : 1); }
function nasceu(id) { var n = parseInt(String(id).slice(1), 36); return n > 15e11 ? n : 9e15; }
function unir(a, b) { return a.concat(b.filter(function (x) { return a.indexOf(x) < 0; })); }
/* favoritos dos dois lados, contando o que entrou e o que saiu desde a última vez */
function juntarFav(base, aqui, la) { if (!base) return unir(la, aqui); var saiu = base.filter(function (x) { return aqui.indexOf(x) < 0; }); return unir(la.filter(function (x) { return saiu.indexOf(x) < 0; }), aqui.filter(function (x) { return base.indexOf(x) < 0; })); }
function gavetaDe(id, p) { if (id === p.at) return guardado; try { var d = JSON.parse(localStorage.getItem('zapeia-p-' + id) || 'null'); if (d) { d.fav = d.fav || []; d.rec = d.rec || []; return d; } } catch (e) {} return { fav: [], rec: [] }; }
function porGaveta(id, p, g) { if (id === p.at) { guardado.fav = g.fav; guardado.rec = g.rec; sujo = true; salvar(); } else localStorage.setItem('zapeia-p-' + id, JSON.stringify(g)); }
function ficha(x, p, curta) { var g = gavetaDe(x.id, p), d = { i: x.id, n: x.n, a: x.a, m: x.m === 'claro' ? 'claro' : 'escuro', f: g.fav.slice(0, 400), r: x.r || [], z: quandoCara(x), q: x.q || 1 }; if (x.c) d.c = x.c; var k = x.k || (x.id === p.at ? retratoCine(cinemaGuardado(), 40) : null); if (k) d.k = curta ? cortarCine(k, 8) : k; return d; }
/* o que a pessoa estava vendo no On demand e a biblioteca dela, em forma curta: w = onde parou, b = biblioteca, h = tirados de Continuar, e = tirados da biblioteca */
function retratoCine(S, n) {
  var tt = function (id, u) { return /^tt\d+$/.test(id) ? '' : u || ''; }, pares = function (o) { return Object.keys(o || {}).map(function (k) { return [k, o[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }).slice(0, n); };
  return { w: Object.keys(S.prog || {}).map(function (v) { var x = S.prog[v]; return [v, x.ti, x.ty, x.n, x.ep || 0, x.o, x.d, x.q, x.ok ? 1 : 0, tt(x.ti, x.p), tt(x.ti, x.f)]; }).sort(function (a, b) { return b[7] - a[7] || (a[0] < b[0] ? -1 : 1); }).slice(0, n),
    b: Object.keys(S.lib || {}).map(function (id) { var x = S.lib[id]; return [id, x.t, x.n, x.q || 1, tt(id, x.p), tt(id, x.f), x.a || '']; }).sort(function (a, b) { return b[3] - a[3] || (a[0] < b[0] ? -1 : 1); }).slice(0, n), h: pares(S.oculto), e: pares(S.lx) };
}
function cortarCine(k, n) { var r = {}; ['w', 'b', 'h', 'e'].forEach(function (c) { r[c] = (k[c] || []).slice(0, n); }); return r; }
function assinaCine(k) { return JSON.stringify([(k.w || []).map(function (y) { return y[0] + y[7]; }), (k.b || []).map(function (y) { return y[0] + y[3]; }), k.h || [], k.e || []]); }
/* soma o que veio ao que há aqui: em cada filme ou episódio vale o ponto mais novo */
function somarCine(S, k) {
  var mudou = false, lista = function (c) { return (Array.isArray(k[c]) ? k[c] : []).filter(function (y) { return Array.isArray(y) && typeof y[0] === 'string' && y[0]; }); }, t = function (x) { return typeof x === 'string' ? x : ''; }, arte = function (id, u, q) { return t(u) || (/^tt\d+$/.test(id) ? 'https://images.metahub.space/' + q + '/' + id + '/img' : ''); };
  ['prog', 'lib', 'oculto', 'lx'].forEach(function (c) { S[c] = S[c] || {}; });
  lista('h').forEach(function (y) { if (+y[1] > (S.oculto[y[0]] || 0)) { S.oculto[y[0]] = +y[1]; mudou = true; } }); lista('e').forEach(function (y) { if (+y[1] > (S.lx[y[0]] || 0)) { S.lx[y[0]] = +y[1]; mudou = true; } });
  lista('w').forEach(function (y) { var a = S.prog[y[0]]; if (!(+y[7] > 0) || !t(y[1]) || (a && a.q >= y[7])) return; S.prog[y[0]] = { ti: y[1], ty: t(y[2]), n: t(y[3]), p: arte(y[1], y[9], 'poster/small'), f: t(y[10]), ep: Array.isArray(y[4]) ? [+y[4][0], +y[4][1]] : null, o: +y[5] || 0, d: +y[6] || 0, q: +y[7] }; if (y[8]) S.prog[y[0]].ok = 1; mudou = true; });
  lista('b').forEach(function (y) { var a = S.lib[y[0]]; if (!(+y[3] > 0) || (a && (a.q || 1) >= y[3])) return; S.lib[y[0]] = { id: y[0], t: t(y[1]), n: t(y[2]), p: arte(y[0], y[4], 'poster/small'), f: arte(y[0], y[5], 'background/medium'), l: '', a: t(y[6]), g: [], d: '', q: +y[3] }; mudou = true; });
  Object.keys(S.lx).forEach(function (id) { if (S.lib[id] && (S.lib[id].q || 1) <= S.lx[id]) { delete S.lib[id]; mudou = true; } }); return mudou;
}
function noCine(id, p, k) {
  var S, g; try { if (id === p.at) { S = cinemaGuardado(); if (somarCine(S, k)) { if (window.Cinema) { window.Cinema.salvar(); window.Cinema.chegou(); } else localStorage.setItem('zapeia-cinema', JSON.stringify(S)); } } else { g = gavetaDe(id, p); S = JSON.parse(g.cine || cinemaNovo()); if (somarCine(S, k)) { g.cine = JSON.stringify(S); localStorage.setItem('zapeia-p-' + id, JSON.stringify(g)); } } return retratoCine(S, 40); } catch (e) { return null; }
}
/* quem não tinha perfil aberto assume o que estava guardado para este */
function assumirGaveta(id, p) { var g = gavetaDe(id, p), c = null; try { c = g.cine && JSON.parse(g.cine); } catch (e) {} g.fav = unir(g.fav, guardado.fav); g.rec = unir(g.rec, guardado.rec); localStorage.removeItem('zapeia-p-' + id); p.at = id; porGaveta(id, p, g); if (c) noCine(id, p, retratoCine(c, 900)); }
function codVale(c) { return typeof c === 'string' && /^[2-9A-Z]{12}$/.test(c); }
function fichaVale(d) { return !!d && /^p\w{1,20}$/.test(d.i) && typeof d.n === 'string' && !!d.n.trim() && gatoVale(d.a) && Array.isArray(d.f || []) && Array.isArray(d.r || []); }
/* põe no perfil x o que veio de outro aparelho */
function vestirFicha(p, x, d, tudo) {
  var g = gavetaDe(x.id, p), vem = (d.f || []).filter(function (i) { return typeof i === 'string'; }), novo = tudo || d.t ? unir(g.fav, vem) : juntarFav(x.b, g.fav, vem); g.fav = novo; g.rec = unir(g.rec, (d.r || []).filter(function (i) { return typeof i === 'string'; })).slice(0, 40);
  var zd = quandoCara({ id: d.i, z: d.z }), meu = !tudo && zd < quandoCara(x); if (!meu) { x.n = d.n.trim().slice(0, 18); x.a = d.a; x.m = d.m === 'claro' ? 'claro' : 'escuro'; x.z = zd; } x.q = x.vq = d.q || 1; x.b = vem; x.r = (d.r || []).slice(0, 12); if (meu || (!d.t && novo.slice().sort().join() !== vem.slice().sort().join())) x.q = Date.now(); porGaveta(x.id, p, g);
  if (d.k) { var k = noCine(x.id, p, d.k); if (k) { x.k = k; if (!d.t && assinaCine(d.cu ? cortarCine(k, 8) : k) !== assinaCine(d.k)) x.q = Date.now(); } }
}
/* o perfil y daqui passa a ser o d: mesmo gatinho, mesma identidade nos dois aparelhos, favoritos somados */
function assumirFicha(p, y, d) {
  var era = y.id, g; if (codVale(d.c) && y.c !== d.c) { if (y.c) (y.cv = y.cv || []).push(y.c); y.c = d.c; y.falta = 1; } if (era !== d.i) { if (era !== p.at) { g = gavetaDe(era, p); localStorage.setItem('zapeia-p-' + d.i, JSON.stringify(g)); localStorage.removeItem('zapeia-p-' + era); } else { p.at = d.i; try { sessionStorage.setItem('zapeia-p', d.i); } catch (e) {} } y.id = d.i; colecao('gt').x[era] = Date.now(); } vestirFicha(p, y, d, true); y.q = Date.now();
}
/* devolve '' (nada mudou), 'novo', 'voltou' ou 'outro' (é de alguém com outro nome, e quem decide é a pessoa) */
function receberFicha(p, d, pode) {
  if (!fichaVale(d)) return ''; var x = p.l.filter(function (y) { return y.id === d.i; })[0], y;
  if (x) { if ((d.q || 1) <= (x.vq || 0) || (d.q || 1) === (x.q || 1)) return ''; vestirFicha(p, x, d); return 'voltou'; }
  y = p.l.filter(function (z) { return nomeP(z) === nomeP(d); })[0];
  if (y) {
    /* a mesma pessoa criou o gatinho de novo aqui: vale o primeiro, e os favoritos dos dois se juntam */
    if (nasceu(d.i) < nasceu(y.id)) { assumirFicha(p, y, d); return 'voltou'; }
    var g2 = gavetaDe(y.id, p); g2.fav = unir(g2.fav, d.f || []); porGaveta(y.id, p, g2); if (d.k) y.k = noCine(y.id, p, d.k) || y.k; y.q = Date.now(); colecao('gt').x[d.i] = Date.now(); return 'novo';
  }
  if ((guardado.semP || {})[d.i]) return ''; if (pode === 'outro' && p.l.length) return 'outro'; if (p.l.length > 7) return '';
  p.l.push(x = { id: d.i, n: '', a: d.a }); if (codVale(d.c)) { x.c = d.c; x.falta = 1; } localStorage.removeItem('zapeia-p-' + d.i); vestirFicha(p, x, d, true); return 'novo';
}
/* um só perfil em aparelho novo já assume o que estava aqui (a conta que acabou de ser conectada, por exemplo) */
function assentar(p) { if (!p.at && p.l.length === 1) assumirGaveta(p.l[0].id, p); gravarPerfis(p); }
function mostrarFicha() {
  var x = perfilAtual(); pintarTema(aparenciaDe(x)); sujo = true; if (viva && viva === vistas.perfis) { if (perfis().l.length && !(fazendoP && fazendoP.id)) { fazendoP = null; editandoP = false; fecharEscolha(); telaPerfis(); if (corpo.classList.contains('teclado')) focar($('.bolas button', viva)); } } else if (viva && viva === vistas.config) telaConfig(viva.classList.contains('comparte') ? viva._k : ''); else if (viva && viva === vistas.inicio && viva.scrollTop < 10 && !naTV) { telaInicio(); sujo = false; }
}
/* chegou do correio trancado. sozinho = conferência de rotina, sem a pessoa ter pedido */
function ocupado() { return !player.hidden || !folha.hidden || viva === vistas.perfis || !!(window.Cinema && window.Cinema.aberto()) || !!$('#boas') || !!$('#abertura') || !!sincT; }
function chegouFicha(d, sozinho) {
  var p = perfis(), tinha = p.l.length, r = receberFicha(p, d, 'outro'); if (!r) return false;
  if (r !== 'outro') { assentar(p); mostrarFicha(); if (!sozinho || r === 'voltou' && !tinha) recado('Oi de novo, ' + d.n, 4000); mexeuPerfil(0, true); return true; }
  if (ocupado()) { if (sozinho) return false; fecharEscolha(); }
  var x = perfilAtual() || p.l[0]; escolher('Achamos o perfil de ' + d.n, [['usar', 'Usar o de ' + d.n], ['dois', 'Ficar com os dois'], ['nao', 'Só o de ' + x.n]], null, function (k) {
    var q = perfis(), y = q.l.filter(function (z) { return z.id === x.id; })[0] || q.l[0];
    if (k === 'nao') { (guardado.semP = guardado.semP || {})[d.i] = 1; salvar(); return mexeuPerfil(0); }
    if (k === 'usar' && y) assumirFicha(q, y, d); else receberFicha(q, d);
    assentar(q); mostrarFicha(); if (k === 'usar' && trazerResto()) return; recado(k === 'usar' ? 'Oi de novo, ' + d.n : d.n + ' entrou nos perfis', 4000); mexeuPerfil(0, true);
  }, function (k) { return '<span class="parg">' + (k === 'nao' ? '' : bolaP(d)) + (k === 'usar' ? '' : bolaP(x)) + '</span>'; }); pintarGatos(folha); return true;
}
/* o que identifica a pessoa do perfil aberto. As chaves de serviço são do aparelho, então valem para o primeiro perfil; as que vieram da família não são dela */
function donoStremio(x) {
  var c = cinemaGuardado().conta; if (!c || !c.k) return Promise.resolve(''); var h = resumo(c.k); if (c.u) return Promise.resolve(c.u); if (x && x.su && x.su[0] === h) return Promise.resolve(x.su[1]);
  return noMaximo(fetch('https://api.strem.io/api/getUser', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'GetUser', authKey: c.k }) }).then(function (r) { return r.json(); }), 15000).then(function (d) { var u = d && d.result && d.result._id ? d.result._id + '|' + (d.result.dateRegistered || '') : ''; if (u && x) { var p = perfis(); p.l.forEach(function (y) { if (y.id === x.id) y.su = [h, u]; }); gravarPerfis(p); } return u; }).catch(function () { return ''; });
}
function segredoDe(s) { if (s === 'mdb') return guardado.mdb && !guardado.mdbF ? 'mdb:' + guardado.mdb : ''; var k = colecao('api').l[s]; return k && k.id ? s + ':' + k.id : ''; }
function segredos(x) { var p = perfis(), l = []; return donoStremio(x).then(function (u) { if (x.c) l.push('codigo:' + x.c); if (u) l.push('stremio:' + u); if (p.l[0] && p.l[0].id === x.id) ['mdb', 'tmdb', 'omdb', 'yt'].forEach(function (s) { var k = segredoDe(s); if (k) l.push(k); }); return l; }); }
/* o código pessoal leva também a entrada na família, para a pessoa não digitar a senha outra vez */
function comFamilia(d, s) { var f = guardado.familia; if (f && !f.dono && f.s && s.indexOf('codigo:') === 0) d.fs = f.s; return d; }
function donoDe(s, d) { var p = perfis(), x = p.l.filter(function (y) { return y.id === d.i; })[0] || p.l.filter(function (y) { return nomeP(y) === nomeP(d); })[0]; (guardado.dn = guardado.dn || {})[resumo(s)] = x ? x.id : d.i; salvar(); }
function confereDono(C, s, x) {
  var dn = guardado.dn || (guardado.dn = {}), h = resumo(s); if (!s.indexOf('codigo:')) return Promise.resolve(true); if (dn[h]) return Promise.resolve(dn[h] === x.id);
  return C.achar(s).then(function (r) { if (r && r.d.i !== x.id) { guardado.cdv = 0; salvar(); return false; } donoDe(s, x); return true; });
}
/* o que foi ou veio passa a ser a base de comparação dos favoritos */
function marcarVisto(id, fav, q) { var p = perfis(); p.l.forEach(function (y) { if (y.id === id && q > (y.vq || 0)) { y.vq = q; y.b = fav; } }); gravarPerfis(p); }
function publicarCadastro() {
  var x = perfilAtual(); if (!x || travado || navigator.onLine === false) return Promise.resolve();
  return trazerCad().then(function (C) {
    if (!x.c) { var p = perfis(); p.l.forEach(function (y) { if (y.id === x.id) y.c = x.c = C.novoCodigo(); }); gravarPerfis(p); }
    return segredos(x).then(function (l) { var g = guardado.cd || (guardado.cd = {}), d = ficha(perfilAtual() || x, perfis(), true); d.cu = 1; return Promise.all(l.map(function (s) { var e = comFamilia(JSON.parse(JSON.stringify(d)), s), h = resumo(s), m = resumo(JSON.stringify(e)); if (g[h] && g[h][0] === m) return; return confereDono(C, s, x).then(function (meu) { return meu && C.guardar(s, e); }).then(function (ok) { if (ok) { g[h] = [m, Date.now()]; salvar(); marcarVisto(x.id, d.f, d.q); } }); })); });
  }).then(function () { return Promise.all((x.cv || []).slice(-4).map(function (v) { var g = guardado.cd || (guardado.cd = {}), h = resumo('vai' + v), e; if (!x.c || (g[h] && g[h][0] === x.c && Date.now() - g[h][1] < 2592e6)) return; e = ficha(x, perfis(), true); delete e.k; e.f = []; e.r = []; e.vai = x.c; return trazerCad().then(function (C) { return C.guardar('codigo:' + v, e); }).then(function (ok) { if (ok) { g[h] = [x.c, Date.now()]; salvar(); } }); })); }).catch(function () {});
}
/* mudou nome, gatinho, aparência ou favoritos: os outros aparelhos ficam sabendo */
function mexeuPerfil(ms, semMarca) {
  if (!semMarca) { var p = perfis(), x = p.l.filter(function (y) { return y.id === p.at; })[0]; if (!x) return; x.q = Date.now(); x.r = guardado.rec.slice(0, 12); x.k = retratoCine(cinemaGuardado(), 40); gravarPerfis(p); } if (guardado.nuvem) agendarNuvem(); else mexeuTudo(); clearTimeout(tCad); tCad = setTimeout(publicarCadastro, ms === undefined ? 6000 : ms); setTimeout(avisarDono, 1200);
}
/* perfil ou código que acabou de nascer neste aparelho: vai logo, para o outro aparelho da pessoa e a lista de quem convidou já acharem */
function publicarNovo() { var x = perfilAtual(), g = guardado.cd || {}; if (x && !x.falta && ((x.c && !g[resumo('codigo:' + x.c)]) || (x.cv || []).some(function (v) { return !g[resumo('vai' + v)]; }))) mexeuPerfil(0, true); }
/* de tempos em tempos vê se o gatinho mudou em outro aparelho, e manda de novo o que o robô ainda não recolheu */
function conferirCadastro() {
  var x = perfilAtual(); if (!x || travado || document.hidden || puxandoTudo) return; if (x.falta) { if (!ocupado()) trazerResto(); return; } if (assinaCine(retratoCine(cinemaGuardado(), 40)) !== assinaCine(x.k || {})) { mexeuPerfil(4e4); x = perfilAtual(); } if (Date.now() - (guardado.cdv || 0) < 18e5) return; guardado.cdv = Date.now(); salvar();
  trazerCad().then(function (C) { return segredos(x).then(function (l) { return Promise.all(l.map(function (s) { return C.achar(s).then(function (r) { var g = guardado.cd || {}, h = resumo(s); if (!r || (!r.site && g[h] && Date.now() - g[h][1] > 36e6)) delete g[h]; if (!r) donoDe(s, x); return r && [s, r.d]; }); })); }).then(function (ds) {
    var m = ds.filter(function (y) { return y && soMeu(y[1]); }).sort(function (a, b) { return b[1].q - a[1].q; })[0], d = m && m[1]; if (d) delete d.fs; var veio = d && chegouFicha(d, true); ds.forEach(function (y) { if (y) donoDe(y[0], y[1]); }); x = perfilAtual(); if (x && x.falta) { if (!ocupado()) trazerResto(); return; } if (!veio) publicarCadastro(); return conferirMala();
  }); }).catch(function () {});
}
/* a pessoa acabou de conectar: s = 'stremio' ou o serviço da chave. Devolve se achou o cadastro dela */
function conectou(s) {
  return trazerCad().then(function (C) { return (s === 'stremio' ? donoStremio(perfilAtual()).then(function (u) { return u && 'stremio:' + u; }) : Promise.resolve(segredoDe(s))).then(function (k) { return k ? C.achar(k).then(function (r) { if (!r) { if (perfilAtual()) donoDe(k, perfilAtual()); return null; } var v = chegouFicha(r.d); donoDe(k, r.d); return v; }) : null; }); }).then(function (r) { if (r) { if (viva !== vistas.perfis) trazerResto(); return true; } if (perfilAtual()) mexeuPerfil(0, true); return false; }, function () { return false; });
}
/* ---------- tudo o que a pessoa cadastrou viaja com o código dela ----------
   A mala: canais importados, addons, chaves de serviços, conta do Stremio, Letterboxd, Filmow, ajustes do On demand, favoritos, Lista para ver e onde parou. Só o código da pessoa abre (cadastro.js).
   Cada ajuste leva a hora em que mudou e vale o mais novo. O que não está em FORA_CFG vai sozinho, então ajuste novo já nasce sincronizado.
   zapeia-bag-ID guarda {c: {ajuste: [hora, resumo]}, m: resumo da última mala, q: hora dela, em: quando foi enviada} */
var FORA_CFG = { addons: 1, conta: 1, contaRuim: 1, deslE: 1, prog: 1, lib: 1, oculto: 1, lx: 1, mdbDia: 1, mdbRuim: 1, apiRuim: 1, omDia: 1, ytTentou: 1, semL: 1, srv: 1, catLimpa: 1, famq: 1 }, tMala = 0, indoMala = null, puxandoTudo = null;
function bagDe(id) { try { var b = JSON.parse(localStorage.getItem('zapeia-bag-' + id) || 'null'); if (b && b.c) return b; } catch (e) {} return { c: {} }; }
function guardarBag(id, b) { try { localStorage.setItem('zapeia-bag-' + id, JSON.stringify(b)); } catch (e) {} }
function marcaCfg(k, v) { return resumo(JSON.stringify(k === 'conta' && v && v.u ? v.u : v === undefined ? null : v)); }
function cfgDe(b) {
  var S = cinemaGuardado(), v = {}, r = {}; Object.keys(S).forEach(function (k) { if (!FORA_CFG[k]) v[k] = S[k]; }); v.conta = S.conta && S.conta.k ? { k: S.conta.k, email: S.conta.email || '', u: S.conta.u || '' } : null; v.desl = unir((S.addons || []).filter(function (a) { return a && a.on === false; }).map(function (a) { return a.u; }), S.deslE || []).sort();
  Object.keys(b.c).forEach(function (k) { if (!(k in v)) v[k] = null; }); if (!v.conta && S.contaRuim) delete v.conta;
  Object.keys(v).forEach(function (k) {
    var x = v[k] === undefined ? null : v[k], t = JSON.stringify(x), c = b.c[k], h = marcaCfg(k, x); if (t.length > 24000) return;
    if (!c) { if (/^(null|""|0|false|\[\]|\{\})$/.test(t)) return; c = b.c[k] = [1, h]; } else if (c[1] !== h) c = b.c[k] = [Date.now(), h]; r[k] = [c[0], x];
  }); return r;
}
function malaDe(x, b) {
  var d = pacote({}), ap = { l: {}, x: {} }; delete d.t; delete d.tq; delete d.gt; delete d.fm; ['l', 'x'].forEach(function (c) { Object.keys(d.ap[c] || {}).forEach(function (k) { if (k !== 'torbox') ap[c][k] = d.ap[c][k]; }); }); d.ap = ap;
  if (d.nk && !d.nq) d.nq = 1; if (d.p && !d.pq) d.pq = 1; d.gato = ficha(x, perfis()); delete d.gato.k; d.s = cfgDe(b); d.fv = guardado.fav; d.rc = guardado.rec.slice(0, 40); d.k = retratoCine(cinemaGuardado(), 900); if (guardado.familia && !guardado.familia.dono) d.fs = guardado.familia.s; return d;
}
function assinaMala(N, d) {
  var o = function (m) { return Object.keys(m || {}).sort().map(function (k) { return [k, m[k]]; }); }, col = function (a) { a = a || {}; return [Object.keys(a.l || {}).sort().map(function (k) { return [k, a.l[k].q || 0, a.l[k].id || '']; }), o(a.x)]; };
  return resumo(JSON.stringify([(d.c || []).map(function (c) { return [c.i, c.q || 0, N.marca(c)]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }), o(d.x), col(d.ad), col(d.ap), col(d.cy), col(d.fw), d.nk || '', d.pq || 0, d.org || 0, Object.keys(d.s || {}).sort().map(function (k) { return [k, marcaCfg(k, d.s[k][1])]; })]));
}
/* manda a mala quando algo mudou. O que a pessoa assistiu vai logo na ficha; aqui, só de tempos em tempos ou quando ela abre o código */
function publicarMala(forca) {
  var x = perfilAtual(); if (!x || !x.c || x.falta || travado || puxandoTudo || navigator.onLine === false) return Promise.resolve(false); if (indoMala) return indoMala;
  indoMala = Promise.all([trazerCad(), carregarNuvem()]).then(function (r) {
    var b = bagDe(x.id); if (!window.Cinema && b.q && !localStorage.getItem('zapeia-cinema')) return false; var d = malaDe(x, b), m = assinaMala(r[1], d), mk = resumo(assinaCine(d.k) + d.fv.join()); guardarBag(x.id, b);
    if (b.m === m && !b.refaz && !(mk !== b.mk && (forca || Date.now() - (b.em || 0) > 216e5))) return true;
    d.q = Date.now(); return r[0].guardarTudo('codigo:' + x.c, d).then(function (ok) {
      /* coleção enorme: os canais ficam de fora, e o resto vai */
      if (ok === 'grande') { d.demais = d.c.length; d.c = []; d.x = {}; return r[0].guardarTudo('codigo:' + x.c, d); } return ok;
    }).then(function (ok) { if (ok !== true) return false; b = bagDe(x.id); b.m = m; b.mk = mk; b.q = b.em = d.q; delete b.refaz; guardarBag(x.id, b); return true; });
  }).catch(function () { return false; }).then(function (r) { indoMala = null; return r; }); return indoMala;
}
function mexeuTudo() { if (!tMala && perfis().at) tMala = setTimeout(function () { tMala = 0; publicarMala(); }, naTV ? 30000 : 15000); }
function vestirColecoes(N, d) {
  if (!Array.isArray(d.c)) d.c = []; d.c = d.c.filter(function (c) { return c && c.i && c.n && Array.isArray(c.u) && Array.isArray(c.g); }); misturarColecoes(N, d);
  if (d.nk && ((d.nq || 0) > (guardado.nq || 0) || ((d.nq || 0) === (guardado.nq || 0) && String(d.nk) > (guardado.mdb || '')) || guardado.mdbF)) { guardado.mdb = String(d.nk); guardado.nq = d.nq || 1; delete guardado.mdbF; if (window.Cinema) window.Cinema.servicos(); }
  sujo = true; salvar();
}
/* devolve só o que é mais novo que aqui. puxar: a pessoa acabou de digitar o código, e no empate vale o que veio */
function cfgNova(b, d, puxar) {
  var aqui = cfgDe(b), muda = {}; Object.keys(d.s || {}).forEach(function (k) {
    var y = d.s[k], c = b.c[k], h; if ((FORA_CFG[k] && k !== 'conta') || !Array.isArray(y) || !(y[0] > 0)) return; h = marcaCfg(k, y[1]); if (c && c[1] === h) { c[0] = Math.max(c[0], y[0]); return; }
    if (c && (c[0] > y[0] || (c[0] === y[0] && !puxar && JSON.stringify(y[1]) < JSON.stringify(aqui[k] ? aqui[k][1] : null)))) return; b.c[k] = [y[0], h]; muda[k] = y[1];
  }); return muda;
}
/* de tempos em tempos: o que mudou nos outros aparelhos da mesma pessoa chega, e o que mudou aqui vai */
function conferirMala() {
  var x = perfilAtual(); if (!x || !x.c || x.falta || travado || puxandoTudo) return Promise.resolve();
  return Promise.all([trazerCad(), carregarNuvem()]).then(function (r) {
    return r[0].acharTudo('codigo:' + x.c).then(function (t) {
      var y = perfilAtual(), b = bagDe(x.id), m; if (!y || y.id !== x.id || travado || puxandoTudo) return; if (!t || (!t.site && Date.now() - t.d.q > 36e6)) { b.refaz = 1; guardarBag(x.id, b); } if (!t || t.d.q <= (b.q || 0)) return;
      m = assinaMala(r[1], t.d); vestirColecoes(r[1], t.d); var muda = cfgNova(b, t.d), fim = function () { b.m = m; b.q = t.d.q; guardarBag(x.id, b); }; if (t.d.k) noCine(x.id, perfis(), t.d.k); if (t.d.fs && !guardado.familia) entrarFamilia(String(t.d.fs));
      if (!Object.keys(muda).length) return fim(); return trazerCinema().then(function () { window.Cinema.vestir(muda); fim(); if (muda.conta) return window.Cinema.conta(); });
    });
  }).then(function () { return publicarMala(); }).catch(function () {});
}
/* ---------- a tela que mostra tudo chegando ---------- */
var sincT = null;
function abrirSinc() {
  if (sincT) return sincT; var e = document.createElement('div'), alvo = 0, agora = 0, vivo = true, T, fimF = null, fila = []; e.id = 'sincro'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Sincronizando tudo');
  e.innerHTML = '<div class="centros"><div class="anel"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trilho" cx="60" cy="60" r="54"/><circle class="volta" cx="60" cy="60" r="54" stroke-dasharray="339.3" stroke-dashoffset="339.3" transform="rotate(-90 60 60)"/></svg><div class="meio"><img src="icones/marca.svg" alt="" width="60" height="66"></div></div><p class="pct" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><b>0</b><i>%</i></p><h2>Sincronizando tudo</h2><p class="passo" aria-live="polite"></p><ul></ul><div class="fims"></div></div>';
  corpo.appendChild(e); corpo.classList.add('sincando'); if (corpo.contains(document.activeElement) && document.activeElement.blur) document.activeElement.blur(); setTimeout(function () { e.classList.add('sim'); }, 20);
  function tecla(x) { if (!vivo) return; x.stopPropagation(); x.preventDefault(); var b = $('.fims button', e); if (b && !x.repeat && (x.keyCode === 13 || x.keyCode === 32)) b.click(); } window.addEventListener('keydown', tecla, true);
  /* texto e itens esperam a porcentagem chegar neles, para a tela contar a mesma história */
  function quando(f) { fila.push([alvo, f]); } function solta() { while (fila.length && fila[0][0] <= agora + .5) fila.shift()[1](); }
  (function anda() { if (!vivo) return; if (agora < alvo) { agora = Math.min(alvo, agora + Math.min(2.2, Math.max(.35, (alvo - agora) * .07)) * (naTV ? 1.8 : 1)); var n = Math.floor(agora); $('.pct b', e).textContent = n; $('.pct', e).setAttribute('aria-valuenow', n); $('.volta', e).setAttribute('stroke-dashoffset', (339.3 * (1 - agora / 100)).toFixed(1)); } solta(); var bf = $('.fims button', e); if (bf && document.activeElement !== bf && (naTV || corpo.classList.contains('teclado'))) bf.focus(); if (agora < alvo) ; else if (agora >= 100 && fimF) { var f = fimF; fimF = null; f(); } setTimeout(anda, naTV ? 60 : 33); })();
  T = sincT = {
    vai: function (p, t) { if (t) quando(function () { $('.passo', e).textContent = t; }); alvo = Math.max(alvo, p); },
    gato: function (x) { var m = $('.meio', e); m.innerHTML = bolaP(x); m.classList.add('veio'); pintarGatos(m); },
    feito: function (t, falhou) { quando(function () { var l = document.createElement('li'); if (falhou) l.className = 'depois'; l.innerHTML = risco(falhou ? 'relogio' : 'feito') + '<span>' + esc(t) + '</span>'; $('ul', e).appendChild(l); }); },
    fim: function (t, nota, depois) {
      T.vai(100, 'Terminando'); fimF = function () {
        $('h2', e).textContent = t; $('.passo', e).textContent = nota || ''; e.classList.add('pronto'); var foi = false, b = document.createElement('button'), ok = function () { if (foi) return; foi = true; T.fechar(); if (depois) depois(); }; b.className = 'botao forte'; b.type = 'button'; b.textContent = 'Começar'; b.onclick = ok; $('.fims', e).appendChild(b); if (naTV || corpo.classList.contains('teclado')) b.focus(); if (!nota) setTimeout(ok, 4500);
      };
    },
    fechar: function () { if (!vivo) return; vivo = false; sincT = null; window.removeEventListener('keydown', tecla, true); corpo.classList.remove('sincando'); e.classList.remove('sim'); setTimeout(function () { if (e.parentNode) e.parentNode.removeChild(e); }, 300); }
  }; return T;
}
/* o perfil do código passa a ser o deste aparelho. Com o mesmo nome aqui, os dois viram um só; com outro nome, os dois ficam e este é aberto. Devolve se a página vai recarregar */
function donoDoCodigo(d, cod) {
  var p = perfis(), x = p.l.filter(function (y) { return y.id === d.i; })[0], y; if (guardado.semP) delete guardado.semP[d.i];
  if (x) { if ((d.q || 1) > (x.vq || 0) && (d.q || 1) !== (x.q || 1)) vestirFicha(p, x, d); } else if ((y = p.l.filter(function (z) { return nomeP(z) === nomeP(d); })[0])) { assumirFicha(p, y, d); x = y; }
  else { if (p.l.length > 7) { var e = new Error('cheio'); e.tipo = 'perfis'; throw e; } p.l.push(x = { id: d.i, n: '', a: d.a }); localStorage.removeItem('zapeia-p-' + d.i); delete colecao('gt').x[d.i]; vestirFicha(p, x, d, true); }
  x.c = cod; x.falta = 1; if (!p.at) assumirGaveta(x.id, p); gravarPerfis(p); faltaAbrir = false; if (p.at === x.id) { try { sessionStorage.setItem('zapeia-p', x.id); } catch (e2) {} pintarTema(aparenciaDe(x)); return false; }
  var recarrega = !!(window.Cinema || esperaCinema); abrirPerfil(x.id, 'inicio'); return recarrega;
}
/* código digitado, lido no QR Code ou trazido pela conta do Stremio. Devolve se ele abriu alguma coisa */
function puxarTudo(cod, voltas, segue) {
  if (puxandoTudo) return puxandoTudo; var T = abrirSinc(), C, N, x, mala, d; T.vai(6, 'Procurando o seu código');
  var certo = function (p, ms) { return noMaximo(Promise.resolve().then(p), ms, 'tarde').catch(function () { return 'erro'; }); };
  puxandoTudo = Promise.all([trazerCad(), carregarNuvem()]).then(function (r) {
    C = r[0]; N = r[1]; T.vai(12); return Promise.all([C.achar('codigo:' + cod), C.acharTudo('codigo:' + cod, function (f) { T.vai(12 + f * 20); })]);
  }).then(function (r) {
    var luz = r[0] && r[0].d, g; mala = r[1] && r[1].d; if (luz && luz.vai && luz.vai !== cod && !(voltas > 2)) return { vai: luz.vai }; g = mala && fichaVale(mala.gato) ? mala.gato : null; if (!fichaVale(luz)) luz = null; if (!luz && !g) { if (!segue) T.fechar(); return false; }
    d = luz && (!g || luz.q >= g.q) ? luz : g; var fs = d.fs; delete d.fs; if (mala) { if (d.t) d.f = unir(d.f, mala.fv || []); d.r = unir(d.r, mala.rc || []); } T.vai(38, 'Trazendo o seu gatinho'); T.gato(d); if (donoDoCodigo(d, cod)) return new Promise(function () {});
    x = perfilAtual(); T.feito('Perfil e gatinho'); if (guardado.fav.length) T.feito(conta(guardado.fav.length, 'favorito', 'favoritos')); guardado.convidado = 1; salvar(); T.vai(46, 'Canais e addons');
    return certo(function () { if (mala) vestirColecoes(N, mala); var n = meus.filter(function (c) { return !c.fm; }).length, a = Object.keys(proprios().l).length; if (n) T.feito(conta(n, 'canal importado', 'canais importados')); if (a) T.feito(conta(a, 'addon', 'addons')); }, 8000).then(function () {
      var s = mala && mala.fs || fs; if (!s || guardado.familia) return; T.vai(54, 'Fêstiflix da família'); return certo(function () { return entrarFamilia(String(s)); }, 15000).then(function (e) { T.feito('Fêstiflix da família', !!e); });
    }).then(function () { T.vai(60, 'Abrindo o On demand'); return trazerCinema(); }).then(function () {
      var F = window.Cinema, b = bagDe(x.id), muda = mala ? cfgNova(b, mala, true) : {}, k, S; if (mala) { b.m = assinaMala(N, mala); b.q = mala.q; } guardarBag(x.id, b); F.vestir(muda); if (mala && mala.k) k = noCine(x.id, perfis(), mala.k); S = F._.S;
      k = Object.keys(S.lib || {}).length; if (k) T.feito('Lista para ver com ' + conta(k, 'título', 'títulos')); k = F.emCurso(); if (k) T.feito('Onde parou em ' + conta(k, 'título', 'títulos'));
      k = [guardado.mdb && !guardado.mdbF ? 'MDBList' : ''].concat([['tmdb', 'TMDB'], ['yt', 'YouTube'], ['omdb', 'OMDb']].map(function (s) { return colecao('api').l[s[0]] ? s[1] : ''; })).filter(Boolean); if (k.length) T.feito(k.join(', '));
      if (S.fwx && colecao('fw').l[S.fwx]) T.feito('Filmow ligado'); if (!S.conta) return; T.vai(74, 'Conectando o Stremio'); return certo(function () { return F.conta(); }, 20000).then(function (n) { var ruim = typeof n !== 'number'; T.feito(ruim ? 'Stremio: os addons chegam daqui a pouco' : n ? 'Stremio com ' + conta(n, 'addon', 'addons') : 'Stremio conectado', ruim); });
    }).then(function () {
      var F = window.Cinema, S = F._.S; if (!S.lbx) return; T.vai(88, 'Lendo o seu Letterboxd'); return certo(function () { return F.letterboxd(); }, 20000).then(function (n) { var ruim = typeof n !== 'number'; T.feito('Letterboxd' + (ruim ? ': a lista chega daqui a pouco' : n ? ' com ' + conta(n, 'título', 'títulos') : ' ligado'), ruim); });
    }).then(function () { return true; }, function () { T.feito('O On demand chega daqui a pouco', true); return true; }).then(function () {
      var p = perfis(); p.l.forEach(function (y) { if (y.id === x.id) { delete y.falta; y.q = Date.now(); y.k = retratoCine(cinemaGuardado(), 40); } }); gravarPerfis(p); guardado.cdv = Date.now(); salvar(); sujo = true;
      T.fim('Tudo pronto, ' + x.n, apple && iphone && !noApp && !naTV ? 'Vai usar pelo ícone da Tela de Início? Lá dentro, digite o mesmo código: ' + cod.replace(/(.{4})(?=.)/g, '$1\u2011') : mala && mala.demais ? 'Os ' + conta(mala.demais, 'canal importado', 'canais importados') + ' não couberam. Traga pela sincronização.' : '', function () { mostrarFicha(); ir('inicio'); mexeuPerfil(0, true); mexeuTudo(); });
      return true;
    });
  }).catch(function (e) { T.fechar(); if (e && e.tipo === 'perfis') { recado('Cabem 8 perfis por aparelho. Apague um e tente de novo', 6000); return true; } return false; }).then(function (r) { puxandoTudo = null; return r && r.vai ? puxarTudo(r.vai, (voltas || 0) + 1) : r; }); return puxandoTudo;
}
/* perfil que chegou de outro aparelho e ainda não trouxe o resto: traz agora */
function trazerResto() { var x = perfilAtual(); if (!x || !x.falta || !x.c || travado) return false; puxarTudo(x.c).then(function (ok) { if (ok) return; var p = perfis(); p.l.forEach(function (y) { if (y.id === x.id) delete y.falta; }); gravarPerfis(p); ir('inicio'); }); return true; }
/* quem tem mais de um aparelho aberto com o mesmo Stremio só recebe o que é dele */
function soMeu(d) { var x = perfilAtual(); return !x || d.i === x.id || nomeP(d) === nomeP(x); }
function desenharQR(t) {
  var q = window.qrcode(0, 'M'), n, h = '', y, x; q.addData(t); q.make(); n = q.getModuleCount(); for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (q.isDark(y, x)) h += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
  return '<svg class="qrd" viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR Code"><path fill="#fff" stroke="none" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" stroke="none" d="' + h + '"/></svg>';
}
/* código pessoal de outro aparelho. Devolve se abriu alguma coisa */
function usarCodigo(cod) { return puxarTudo(cod); }
function meuCodigo() {
  var x = perfilAtual(); if (!x) return recado('Crie o seu perfil primeiro', 4000);
  Promise.all([trazerCad(), biblioteca('qr.js')]).then(function (r) {
    if (!x.c) { var p = perfis(); x.c = r[0].novoCodigo(); p.l.forEach(function (y) { if (y.id === x.id) y.c = x.c; }); gravarPerfis(p); }
    var b = x.c.replace(/(.{4})(?=.)/g, '$1-'), u = document.baseURI.split('#')[0].split('?')[0].replace(/index\.html$/, '') + '#codigo/' + x.c;
    folhaTexto('Código de ' + x.n, '<div class="meucod"><div class="ladoqr">' + desenharQR(u) + '</div><div class="texto"><p class="codigo grandao">' + b + '</p><p>Leva tudo o que é seu: gatinho, favoritos, Stremio, Lista para ver, addons, canais e onde você parou.</p><p>No outro aparelho, leia o QR Code ou digite o código em <b>Já tenho perfil</b>. Não mande para ninguém: quem tem o código abre tudo isso.</p></div></div><p class="andac guardando"><i class="roda"></i><span>Guardando tudo</span></p><div class="botoes">' + (naTV ? '' : '<button class="botao forte" data-copia="' + b + '">Copiar</button>') + '<button class="botao leve" data-imp="fechar">Fechar</button></div>');
    var g = $('.guardando', folha); publicarCadastro().then(function () { return publicarMala(true); }).then(function (ok) { if (!g.parentNode) return; g.className = 'guardando ' + (ok ? 'certo' : 'errado'); g.innerHTML = (ok ? risco('feito') : '') + '<span>' + (ok ? 'Tudo guardado. Já pode usar no outro aparelho.' : 'Não deu para guardar agora. Confira a internet e abra de novo.') + '</span>'; });
  }, function () { recado('Não abriu. Confira a internet', 4000); });
}
/* para mandar o perfil à TV: o código existe e o perfil já está no correio antes de a TV ir buscar */
function garantirCodigo() { return publicarCadastro().then(function () { return publicarMala(true); }).then(function () { var x = perfilAtual(); return x && x.c || ''; }); }
function folhaTexto(titulo, h) { focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = titulo; $('.opcoes', folha).classList.remove('numeros'); $('.opcoes', folha).innerHTML = h; ondeAbrir().appendChild(folha); folha.hidden = false; if (corpo.classList.contains('teclado')) focar($('.botao', folha), true); }
/* quem já tem gatinho em outro aparelho não faz de novo */
function jaTenho() {
  escolher('De onde vem o seu perfil?', (naTV ? [['celular', 'Do meu celular, com QR Code']] : []).concat([['codigo', 'Do meu código'], ['stremio', 'Da minha conta do Stremio']]), null, function (k) {
    if (k === 'celular') return window.TV && window.TV.trazer(); if (k === 'codigo') return setTimeout(function () { perguntar('Digite o seu código', '', function (x) { convidar(x); }, 120, 'Continuar'); }, 0);
    recado('Chamando o Stremio', 8000); trazerCinema().then(function () { window.Cinema.conectarAqui(); }, function () { recado('Não abriu. Confira a internet', 4000); });
  });
}
/* ---------- abertura: a cada entrada o nome é escrito e vira o logo. O trabalho pesado espera o logo parado, para a animação não engasgar ---------- */
var somA = null, somLido = null, CALMO = 3.95;
/* o efeito sonoro fica pronto na memória antes do primeiro toque. Aparelho que não entende o m4a usa o mp3 */
function lerSom(c) {
  function ler(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, erro) { var q = c.decodeAudioData(b, ok, erro); if (q && q.catch) q.catch(function () {}); }); }); }
  if (!somLido) somLido = ler('icones/abertura.m4a').catch(function () { return ler('icones/abertura.mp3'); }).catch(function () { somLido = null; return null; });
  return somLido;
}
function novoSom() { var C = window.AudioContext || window.webkitAudioContext; try { return C ? new C() : null; } catch (e) { return null; } }
function prepararAbertura() {
  if (!somA) { var som = somA = { c: novoSom() }; if (som.c) som.p = lerSom(som.c).then(function (b) { som.b = b; }, function () {}); }
  return biblioteca('icones/abertura.js');
}
function quandoDer(f) { if (cortina) cortina.fila.push(f); else f(); }
/* a abertura nunca passa muda. Dentro de um toque (escolher o perfil, entrar com a senha) o som já pode tocar. Sem toque, tenta; se o navegador segurar o som, a cortina mostra o botão Entrar,
   e o toque nele solta a animação e o som juntos. Link direto para um canal não pede toque: sem som liberado, ele só não passa a animação.
   vai: troca a tela por baixo; fim: depois que o app apareceu; inicio: a página acabou de abrir, e a cortina já está lá. Devolve false se não for para tocar */
function tocarAbertura(vai, fim, inicio) {
  var cx = $('#abertura'); if (!faltaAbrir || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { if (cx) cx.parentNode.removeChild(cx); return false; } faltaAbrir = false;
  var som, c, src, ganho, t0 = 0, desde = Date.now(), acabou = false, pulou = false, trava = 0, eu, pronta = prepararAbertura(), direto = /^(ver|entrar|tv|ligar|codigo)\b/.test(location.hash.slice(1)); pronta.catch(function () {}); som = somA; c = som.c; somA = null; eu = cortina = { fila: [], espera: !!inicio };
  if (!cx) { cx = document.createElement('div'); cx.id = 'abertura'; cx.setAttribute('role', 'img'); cx.setAttribute('aria-label', 'Fêstiflix'); cx.style.background = '#0d0522'; if (inicio) cx.className = 'sim'; corpo.appendChild(cx); }
  /* toque: dentro dele o navegador libera o som. No iPhone, a sessão de vídeo faz o efeito tocar mesmo com a chave no silencioso */
  function soltarSom(toque, ms) {
    if (toque) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (!c || c.state === 'closed' || c.state === 'interrupted') { var outro = novoSom(); if (outro) { c = outro; } } }
    if (c && !som.b && !somLido) som.p = lerSom(c).then(function (b) { som.b = b; }, function () {});
    try { if (c && c.state !== 'running') return noMaximo(Promise.resolve(c.resume()).catch(function () {}), ms); } catch (e) {} return Promise.resolve();
  }
  var liberou = inicio ? null : soltarSom(true, 1500);
  function esvaziar() { while (eu.fila.length) { try { eu.fila.shift()(); } catch (e) { if (window.console) console.error(e); } } }
  function acabar() {
    if (acabou) return; acabou = true; clearTimeout(trava); window.removeEventListener('keydown', tecla, true); cortina = null; if (vai) { vai(); vai = null; } esvaziar(); if (cx.parentNode) cx.parentNode.removeChild(cx);
    setTimeout(function () { try { if (c) c.close(); } catch (e) {} try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {} }, 1800); if (fim) fim();
    if (naTV && viva && !$('#boas') && !viva.contains(document.activeElement)) { var b = viva === vistas.inicio && $('.vitrine .ativa') || visiveis(viva)[0]; if (b) focar(b); } if (versaoNova && podeRecarregar()) recarregar(true);
  }
  /* pular: some devagar, mas só depois que houver app para mostrar */
  function pular() { if (Date.now() - desde > 900) pulou = true; if (pulou && !t0) acabar(); }
  function sumir() { if (acabou || eu.indo) return; eu.indo = true; esvaziar(); if (ganho) try { ganho.gain.setValueAtTime(1, c.currentTime); ganho.gain.linearRampToValueAtTime(0, c.currentTime + .3); } catch (e) {} cx.classList.remove('sim'); setTimeout(acabar, 280); }
  function tecla(e) { if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (!eu.porta) return pular();
    if (e.keyCode === 10009 || e.keyCode === 461) { try { if (window.appLG) window.close(); else window.tizen.application.getCurrentApplication().exit(); } catch (x) {} return; } if (!/^(Escape|Shift|Tab|CapsLock)$/.test(e.key)) entrar();
  }
  window.addEventListener('keydown', tecla, true); cx.addEventListener('click', function () { if (eu.porta) entrar(); else pular(); }); trava = setTimeout(acabar, 20000);
  /* quem ainda não tem perfil entra por aqui, para o som poder tocar */
  function porteiro() {
    if (acabou) return; clearTimeout(trava); eu.porta = true; cx.setAttribute('role', 'dialog'); cx.innerHTML = '<div class="entrada porteiro"><img class="simbolo" src="icones/marca.svg" alt="" width="98" height="107">' + NOME + '<button class="botao forte" type="button">Entrar</button></div>'; if (naTV) corpo.classList.add('teclado'); try { $('button', cx).focus({ preventScroll: true }); } catch (e) {}
  }
  function entrar() { eu.porta = false; desde = Date.now(); trava = setTimeout(acabar, 20000); cx.setAttribute('role', 'img'); var b = $('.porteiro', cx); if (b) b.classList.add('foi'); liberou = soltarSom(true, 1500); tocar(); }
  function tocar() { Promise.all([pronta, liberou, som.p ? noMaximo(som.p, 6000) : null]).then(function () { if (!c || c.state !== 'running' || !som.b) return acabar(); setTimeout(function () { try { comecar(); } catch (e) { acabar(); } }, !inicio ? 300 : $('.porteiro', cx) ? 200 : 0); }, acabar); }

  function comecar() {
    if (acabou) return; var L = window.Abertura, A = L.montar(cx), atraso = .05; L.quadro(A, 0);
    try { src = c.createBufferSource(); ganho = c.createGain(); src.buffer = som.b; src.connect(ganho); ganho.connect(c.destination); src.start(c.currentTime + atraso); atraso += Math.min(.3, c.outputLatency || 0); } catch (e) {}
    t0 = performance.now() + atraso * 1000; function agora() { return (performance.now() - t0) / 1000; }
    (function passo() {
      if (acabou || eu.indo) return; var t = agora(), fica = L.ABRE - .03; if (pulou && !eu.espera) return sumir();
      if (t > CALMO && t < L.ABRE && eu.fila.length) { esvaziar(); t = agora(); }
      if (t > fica && (eu.espera || eu.fila.length || !eu.abriu)) { if (eu.fila.length) esvaziar(); if (eu.espera) t0 = performance.now() - fica * 1000; else { eu.abriu = true; if (t > fica + .06) t0 = performance.now() - fica * 1000; } t = Math.min(t, fica); }
      if (t >= L.DUR) return acabar(); L.quadro(A, Math.max(0, t)); requestAnimationFrame(passo);
    })();
  }
  if (!inicio) setTimeout(function () { cx.classList.add('sim'); }, 20);
  setTimeout(function () {
    if (vai) { vai(); vai = null; } if (!inicio) return tocar();
    liberou = soltarSom(false, 400); liberou.then(function () { if (c && c.state === 'running') tocar(); else if (direto || !c) acabar(); else porteiro(); });
  }, inicio ? 30 : 300);
  return true;
}
function chegar(d, nome) { if (trazerResto()) { faltaAbrir = false; return; } function vai() { ir(d || 'inicio'); } function oi() { if (nome) recado('Oi, ' + nome); } if (!tocarAbertura(vai, oi)) { vai(); oi(); } }
/* já entrou com um convite neste aparelho: senha da família, código da coleção ou código aceito em telaConvite */
function aceitouConvite() { return !!(guardado.convidado || guardado.familia || guardado.nuvem); }
/* quem convidou já escreveu o nome. Só vale enquanto ninguém com esse nome entrou neste aparelho */
function nomeNoConvite(n0) { var f = guardado.familia, n = n0 || f && !f.dono && f.pn || ''; return perfis().l.some(function (x) { return limpo(x.n) === limpo(n); }) ? '' : n; }
function codigoNoConvite() { var f = guardado.familia, cp = f && !f.dono && f.cp || ''; return cp && !temCodigo(cp) ? cp : ''; }
function telaPerfis() {
  if (faltaAbrir) prepararAbertura().catch(function () {});
  var v = vistas.perfis || criarVista('perfis'), p = perfis(), f, exige = exigePerfil();
  /* o primeiro perfil do aparelho também pede convite. Quem já entrou com um vai direto ao gatinho */
  if (!p.l.length && (!fazendoP || fazendoP.convite)) fazendoP = aceitouConvite() ? { id: '', n: nomeNoConvite(), a: GATO0, cp: codigoNoConvite() } : fazendoP || { convite: 1 }; f = fazendoP; v.classList.toggle('editap', editandoP && !f); if (f && f.convite) return telaConvite(v);
  if (!f) { v.innerHTML = '<div class="entrada"><img class="simbolo" src="icones/marca.svg" alt="" width="76" height="83"><h1>Quem está assistindo?</h1><div class="bolas">' + p.l.map(function (x) { return '<button data-perfil="' + x.id + '">' + bolaP(x) + '<b>' + esc(x.n) + '</b></button>'; }).join('') + (p.l.length < 8 ? '<button data-perfil="novo"><i class="bolap mais">+</i><b>Novo perfil</b></button>' : '') + '</div><button class="ligacao" data-perfil="editar">' + (editandoP ? 'Pronto' : 'Editar perfis') + '</button></div>'; return pintarGatos(v); }
  v.innerHTML = '<div class="entrada fazg"><h1>' + (f.id ? 'Editar perfil' : p.l.length ? 'Novo perfil' : 'Crie o seu perfil') + '</h1>' + (p.l.length ? '' : '<p>' + (exige ? 'Escreva o seu nome e monte o seu gatinho. ' : '') + 'Seus favoritos, sua Lista para ver e o que você estava vendo ficam só no seu perfil.</p>') +
    '<form><input id="nomep" type="text" maxlength="18" placeholder="Seu nome" autocomplete="off" aria-label="Nome do perfil" value="' + esc(f.n) + '"><div class="palcog"><i class="bolap grande" data-gato="' + f.a + '">' + miolo(f.a) + '</i><button type="button" class="sorte" data-perfil="sorte" aria-label="Sortear um gatinho">' + risco('dado') + '</button></div><div class="abag" role="tablist"></div><div class="opsg"></div>' +
    '<div class="peg"><p class="errop" role="alert"></p><div>' + (exige ? '' : '<button class="botao leve" type="button" data-perfil="pular">' + (p.l.length ? 'Voltar' : 'Agora não') + '</button>') + '<button class="botao forte" type="submit">' + (f.id ? 'Salvar' : 'Começar') + '</button></div></div></form>' + (f.id ? '<button class="ligacao ruim" data-perfil="apagar">Apagar perfil</button>' : '') + '</div>';
  if (!f.id && !p.l.length) $('form', v).insertAdjacentHTML('beforebegin', '<button class="ligacao jatenho" type="button" data-perfil="jatenho">Já tenho perfil em outro aparelho</button>');
  var n = $('#nomep', v); n.oninput = function () { f.n = n.value; $('.errop', v).textContent = ''; }; pintarOpcoes();
  $('form', v).onsubmit = function (e) {
    e.preventDefault(); var nome = n.value.trim().slice(0, 18), q = perfis(), x; if (!nome) { $('.errop', v).textContent = 'Falta o nome'; if (!naTV) n.focus(); return; }
    if ((exige || f.conv) && !f.montou) { $('.errop', v).textContent = 'Falta o gatinho. Escolha a cor ou toque no dado.'; n.blur(); if (corpo.classList.contains('teclado')) focar($('.sorte', v)); return; } n.blur(); fazendoP = null;
    if (!f.id) return criarPerfil(nome, f.a, destinoP, f.cp, f.av); x = q.l.filter(function (y) { return y.id === f.id; })[0]; if (x) { x.n = nome; x.a = f.a; x.z = x.q = Date.now(); gravarPerfis(q); mexeuPerfil(1500, true); } editandoP = false; telaPerfis(); if (corpo.classList.contains('teclado')) focar($('.bolas button', v));
  };
  if (!f.id && !naTV && !('ontouchstart' in window)) n.focus();
}
/* as opções do gatinho, por aba */
var ABASG = ['Pelo', 'Rosto', 'Roupas', 'Acessórios', 'Fundo'];
function pintarOpcoes() {
  var v = vistas.perfis, f = fazendoP, G = window.Gatinho, cx = $('.opsg', v), o, h = '', foco = document.activeElement, era = foco && v.contains(foco) && foco.dataset.perfil;
  if (!G) { cx.innerHTML = '<div class="vazio espera">Chamando os gatinhos</div>'; carregarGato().then(function () { if (fazendoP && !fazendoP.convite && viva === v) { pintarGatos(v); pintarOpcoes(); } }, function () { cx.innerHTML = '<div class="vazio"><strong>Os gatinhos não vieram.</strong>Dá para criar o perfil e escolher depois.</div>'; }); return; }
  o = opcoesG(f.a);
  function com(k, i) { var q = opcoesG(f.a); q[k] = i; return q; }
  function bt(k, i, dentro, nome, classe, escrito) { return '<button type="button" class="' + classe + '" data-perfil="g:' + k + ':' + i + '" aria-pressed="' + (o[k] === i) + '" aria-label="' + esc(nome) + '">' + dentro + (escrito ? '<b>' + esc(escrito) + '</b>' : '') + '</button>'; }
  function cores(k, l, cor) { return '<div class="coresg">' + l.map(function (x) { return bt(k, x[1], '<i style="background:' + cor(x[0]) + '"></i>', x[0][0], 'corg'); }).join('') + '</div>'; }
  function num(l) { return l.map(function (x, i) { return [x, i]; }); } function quadros(l) { return '<div class="quadrosg">' + l.join('') + '</div>'; }
  if (abaG === 0) h = '<h2>Cor</h2>' + cores('fur', num(G.SG.fur), function (x) { return x[1]; }) + (o.fur === G.SPHYNX ? '<p class="dicag">O Sphynx não tem pelo, então não tem estampa.</p>' : '<h2>Estampa</h2>' + quadros(G.SG.pat.map(function (x, i) { return bt('pat', i, '<i class="redg">' + G.svg({ fur: o.fur, pat: i, eye: o.eye, acc: 0, clo: 7, bg: o.bg, exp: 0 }) + '</i>', 'Estampa ' + x, 'quadrog', x); })));
  if (abaG === 1) h = '<h2>Expressão</h2>' + quadros(G.EXP.map(function (x, i) { var q = com('exp', i); q.acc = 0; return bt('exp', i, '<i class="redg">' + G.svg(q) + '</i>', x[0], 'quadrog', x[0]); })) + '<h2>Cor dos olhos</h2>' + cores('eye', num(G.SG.eye), function (x) { return x[2] ? 'linear-gradient(90deg,' + x[1] + ' 50%,' + x[2] + ' 50%)' : x[1]; });
  if (abaG === 2) h = '<h2>Roupas</h2>' + quadros(num(G.SG.clo).slice(0, G.UNI0).sort(function (a, b) { return (b[1] === 7) - (a[1] === 7); }).map(function (x) { return bt('clo', x[1], x[1] === 7 ? '<i class="semg">' + risco('proibido') + '</i>' : '<i>' + G.roupa(x[1]) + '</i>', x[0][0], 'quadrog', x[1] === 7 ? 'Nenhuma' : x[0][0]); }));
  if (abaG === 3) h = '<h2>Acessórios</h2>' + quadros(G.SG.acc.map(function (x, i) { return bt('acc', i, (i ? '<i>' + G.acessorio(i) : '<i class="semg">' + risco('proibido')) + '</i>', x[0], 'quadrog', x[0]); }));
  if (abaG === 4) h = '<h2>Cores</h2>' + cores('bg', num(G.SG.bg).filter(function (x) { return !x[0][2]; }), function (x) { return 'radial-gradient(circle at 35% 30%,' + x[1][0] + ',' + x[1][1] + ')'; }) + '<h2>Orgulho LGBTQIAPN+</h2>' + quadros(num(G.SG.bg).filter(function (x) { return x[0][2]; }).map(function (x) { return bt('bg', x[1], '<i class="redg"><svg viewBox="0 0 200 200" aria-hidden="true">' + G.bandeira(x[0][2]) + '</svg></i>', x[0][0], 'quadrog', maiusc(x[0][0].replace(/^Bandeira /, ''))); }));
  cx.innerHTML = h; $('.abag', v).innerHTML = ABASG.map(function (x, i) { return '<button type="button" role="tab" data-perfil="aba:' + i + '" aria-selected="' + (i === abaG) + '">' + x + '</button>'; }).join('');
  if (era) { foco = $$('[data-perfil]', v).filter(function (b) { return b.dataset.perfil === era; })[0]; if (foco && foco !== document.activeElement) { if (corpo.classList.contains('teclado')) focar(foco); else try { foco.focus({ preventScroll: true }); } catch (e) {} } }
}
function maiusc(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
function vestirGato(a) { var v = vistas.perfis, b = $('.palcog .bolap', v); fazendoP.a = a; if (!fazendoP.montou) { fazendoP.montou = true; $('.errop', v).textContent = ''; } b.dataset.gato = a; b.innerHTML = miolo(a); b.classList.remove('pula'); void b.offsetWidth; b.classList.add('pula'); pintarOpcoes(); }
function abrirFeitio(f) { if (fazendoP) fazendoP.saiu = 1; fazendoP = f; abaG = 0; telaPerfis(); var v = vistas.perfis; v.scrollTop = 0; if (corpo.classList.contains('teclado')) focar($(!f ? '.bolas button' : f.convite ? '#convitep' : '#nomep', v)); }
function tocarPerfil(k) {
  var p = perfis(), v = vistas.perfis, x, q = k.split(':');
  if (k === 'pular') { if (fazendoP && p.l.length) return abrirFeitio(null); if (exigePerfil()) return; fazendoP = null; guardado.pediuP = 1; salvar(); return chegar(destinoP); }
  if (q[0] === 'aba') { abaG = +q[1]; pintarOpcoes(); x = $('.abag [aria-selected=true]', v); x.parentNode.scrollLeft = x.offsetLeft - 60; var fx = $('.palcog', v).getBoundingClientRect().bottom - $('.abag', v).getBoundingClientRect().top, alto = $('.opsg', v).getBoundingClientRect().top - $('.abag', v).getBoundingClientRect().bottom; if (fx > -2 && alto < 0) v.scrollTop += alto; $('.opsg', v).scrollTop = 0; return; }
  if (q[0] === 'g') { x = opcoesG(fazendoP.a); x[q[1]] = +q[2]; return vestirGato(textoG(x)); }
  if (k === 'sorte') return vestirGato(GATO.map(function (g) { var r = Math.floor(Math.random() * (g[0] === 'bg' ? 12 : g[1])); return g[0] === 'bg' && r > 7 ? r + 10 : r; }).join('.'));
  if (k === 'jatenho') return jaTenho();
  if (k === 'editar') { editandoP = !editandoP; telaPerfis(); return corpo.classList.contains('teclado') && focar($('.bolas button', v)); }
  if (k === 'novo') return abrirFeitio({ convite: 1 }); if (k === 'docelular') return window.TV && window.TV.trazer(); x = p.l.filter(function (y) { return y.id === (k === 'apagar' ? fazendoP.id : k); })[0]; if (!x) return;
  if (k !== 'apagar') return editandoP ? abrirFeitio({ id: x.id, n: x.n, a: x.a }) : abrirPerfil(k, destinoP);
  escolher('Apagar ' + x.n + '? Os favoritos e a Lista para ver dele somem deste aparelho.', [[1, 'Apagar'], [0, 'Manter']], null, function (s) {
    if (!s) return; p.l = p.l.filter(function (y) { return y !== x; }); editandoP = false; fazendoP = null; localStorage.removeItem('zapeia-p-' + x.id); if (p.at !== x.id) { gravarPerfis(p); return abrirFeitio(null); }
    p.at = ''; gravarPerfis(p); if (p.l.length) return abrirPerfil(p.l[0].id); guardado.tema = temaAtual(); guardado.fav = []; guardado.rec = []; travado = true; if (window.Cinema) window.Cinema.travar(); clearTimeout(salvarDepois); localStorage.setItem('zapeia', JSON.stringify(guardado)); localStorage.setItem('zapeia-cinema', cinemaNovo()); location.hash = 'inicio'; recarregar(); });
}
/* criar perfil, o primeiro do aparelho ou mais um, é só para quem foi convidado. É só aqui que o convite é conferido: o código de convite de cada pessoa, que o dono gera, entra nesta função.
   Devolve {ok: 1} para montar o gatinho, {veio: 1} se o perfil já chegou pronto ou {erro: texto}. Hoje valem a senha do convite da família e, para quem já usa em outro aparelho, o código pessoal */
function conferirConvite(t) {
  var f = guardado.familia, s = senhaLimpa(t), nao = { erro: 'Esse código não abriu. Confira com quem te convidou.' }; if (!s) return Promise.resolve({ erro: 'Digite o código de convite.' }); 
  return carregarNuvem().then(function (N) {
    var cod = N.lerCodigo(t); if (cod && guardado.nuvem && guardado.nuvem.cod === cod) return { ok: 1 };
    if (cod) return puxarTudo(cod).then(function (veio) { return veio ? { veio: 1 } : navigator.onLine === false ? { erro: ERROS_NUVEM.rede } : nao; });
    return s.length < 13 ? nao : aceitarConvite(s, '', !guardado.familia).then(function (r) { return r.erro === ERROS_FAM.codigo ? nao : r; });
  }).catch(function (e) { return { erro: falaErro(e) }; });
}
function telaConvite(v) {
  var eu = fazendoP, semPerfil = !perfis().l.length;
  v.innerHTML = '<div class="entrada"><img class="simbolo" src="icones/marca.svg" alt="" width="76" height="83"><h1>Código de convite</h1><p>Digite o código que você recebeu. Se você já usa o Fêstiflix em outro aparelho, digite o seu código pessoal e o perfil vem pronto.</p><form class="campop"><input id="convitep" type="text" maxlength="80" placeholder="Código de convite" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Código de convite"><button class="botao forte" type="submit">Continuar</button></form><p class="errop" role="alert"></p>' + (semPerfil ? '<button class="ligacao" data-perfil="jatenho">Já tenho perfil em outro aparelho</button>' : naTV ? '<button class="ligacao" data-perfil="docelular">Já uso no celular</button>' : '') + '<button class="ligacao" data-perfil="pular">' + (semPerfil ? 'Agora não' : 'Voltar') + '</button></div>';
  var c = $('#convitep', v), b = $('[type=submit]', v), er = $('.errop', v); c.oninput = function () { er.textContent = ''; };
  $('form', v).onsubmit = function (e) {
    e.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'Conferindo'; er.textContent = ''; c.blur();
    conferirConvite(c.value).then(function (r) {
      if (r.ok) { guardado.convidado = 1; salvar(); } if (eu.saiu || viva !== v || r.veio) return; if (r.ok) return abrirFeitio({ id: '', n: nomeNoConvite(r.n), a: GATO0, conv: 1, cp: r.cp || '', av: r.av });
      b.disabled = false; b.textContent = 'Continuar'; er.textContent = r.erro; if (corpo.classList.contains('teclado')) focar(c); else if (!('ontouchstart' in window)) c.focus();
    });
  };
  if (!naTV && !('ontouchstart' in window)) c.focus();
}
/* porta de entrada de quem recebeu o link. Com o convite inteiro no endereço, basta um toque; sem ele, pede a senha */
var convP = null;   /* o perfil que a tela Perfis deve abrir para criar, com o nome e o código do convite */
function conviteFeito() { var l = linkConvite(), f = guardado.familia; return !!(l && f && !f.dono && f.id === l.g && perfis().l.length && (!f.cp || temCodigo(f.cp))); }
/* depois do sim: o perfil pronto já abriu sozinho; na primeira vez, a pessoa monta o gatinho. Se o aparelho já tem perfis, pergunta se o convite é de um deles */
function depoisDoConvite(r) {
  function segue(novo) { convP = novo ? { id: '', n: nomeNoConvite(r.n), a: GATO0, conv: 1, cp: r.cp || '', av: r.av } : null; destinoP = 'inicio'; enderecar('#inicio'); ir('perfis'); }
  if (r.veio) return enderecar('#inicio'); var p = perfis(); if (!p.l.length) return segue(true); if (!r.cp) return segue(false);
  escolher('De quem é este convite?', p.l.map(function (x) { return [x.id, x.n]; }).concat([['novo', 'Criar um perfil novo']]), null, function (k) {
    if (k === 'novo') return setTimeout(function () { segue(true); }, 0); var q = perfis(); q.l.forEach(function (x) { if (x.id === k) { x.cv = (x.cv || []).concat(r.cp); if (r.av && r.av[1]) x.av = r.av; } }); gravarPerfis(q); enderecar('#inicio'); if (q.at === k) { mexeuPerfil(0, true); return ir('inicio'); } abrirPerfil(k, 'inicio');
  });
}
function telaFamilia() {
  var v = vistas.familia || criarVista('familia'), fone = iphone && !noApp, l = linkConvite(), marca; if (v._indo) return;   /* os canais que chegam com o convite redesenham as telas, e esta está no meio do sim */
  marca = '<img class="simbolo" src="icones/marca.svg" alt="" width="98" height="107">' + NOME; if (l && !conviteFeito()) return telaLink(v, l, marca, fone);
  v.innerHTML = '<div class="entrada">' + marca + '<h1>Entre com a senha do convite</h1><p>Digite a senha que você recebeu para abrir os canais, os filmes e as séries. Quem te convidou vai ver o nome e o gatinho do seu perfil.</p><form class="campop"><input id="senhaf" type="text" maxlength="80" placeholder="Senha" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Senha do convite"><button class="botao forte" type="submit">Entrar</button></form><p class="errop" role="alert"></p>' +
    (fone ? '<div class="dicap"><b>Quer como aplicativo no iPhone?</b> Antes de digitar, toque em Compartilhar, depois em Adicionar à Tela de Início. Abra por lá e digite a senha.</div>' : '') + '<button class="ligacao" data-perfil="semsenha">Entrar sem senha, só com os canais abertos</button></div>';
  $('form', v).onsubmit = function (e) {
    e.preventDefault(); var b = $('[type=submit]', v), c = $('#senhaf', v); v._indo = true; b.disabled = true; b.textContent = 'Abrindo'; $('.errop', v).textContent = ''; c.blur();
    aceitarConvite(c.value, (location.search.match(/[?&]familia=([0-9a-f]{20,40})\b/) || [])[1], true).then(function (r) { v._indo = false; b.disabled = false; b.textContent = 'Entrar'; if (r.erro) { $('.errop', v).textContent = r.erro; if (!('ontouchstart' in window)) c.focus(); return; } depoisDoConvite(r); });
  };
  if (!naTV && !('ontouchstart' in window)) $('#senhaf', v).focus();
}
/* o link exclusivo de uma pessoa */
function telaLink(v, l, marca, fone) {
  var vez = v._vez = (v._vez || 0) + 1, dono = souDono(), c = dono && conviteDe(l.g); function desenha(h) { if (v._vez === vez) v.innerHTML = '<div class="entrada">' + marca + h + '</div>'; }
  if (dono) { desenha('<h1>' + (c ? 'Este é o link de ' + esc(nomeConvite(c)) : 'Este convite não é seu') + '</h1><p>' + (c ? 'Mande só para essa pessoa. Ele abre o perfil dela em qualquer aparelho.' : 'Você é quem compartilha este Fêstiflix.') + '</p><div class="botoes"><button class="botao forte">Voltar ao meu Fêstiflix</button></div>'); $('.botao', v).onclick = function () { enderecar('#inicio'); ir('inicio'); rota(); }; return; }
  desenha('<h1>Abrindo o seu convite</h1><p class="andac guardando"><i class="roda"></i></p>');
  abrirConvite(l.s, l.g).then(function (a) {
    var n = String(a.dados.pn || '').slice(0, 18); desenha('<h1>Oi' + (n ? ', ' + esc(n) : '') + '</h1><p>Este link é só seu. Abra em cada aparelho que você usa, e o seu perfil, os seus favoritos e o ponto onde você parou aparecem em todos.</p><div class="botoes"><button class="botao forte">Entrar</button></div><p class="errop" role="alert"></p>' +
      (fone ? '<div class="dicap"><b>Quer como aplicativo no iPhone?</b> Antes de entrar, toque em Compartilhar, depois em Adicionar à Tela de Início. Ao abrir por lá, o convite já vai junto.</div>' : '') + '<p class="notaf">Quem te convidou vê o nome e o gatinho do seu perfil, e também tem este link.</p>');
    var b = $('.botao', v), er = $('.errop', v); if (!b) return; if (corpo.classList.contains('teclado')) focar(b, true);
    b.onclick = function () { v._indo = true; b.disabled = true; b.textContent = 'Entrando'; er.textContent = ''; aceitarConvite(l.s, l.g, !guardado.familia).then(function (r) {
      v._indo = false;
      if (!r.erro) return depoisDoConvite(r); b.disabled = false; b.textContent = 'Tentar de novo'; er.textContent = r.erro;
      if (r.perdido && !$('.novof', v)) { er.insertAdjacentHTML('afterend', '<button class="ligacao novof">Começar um perfil novo</button>'); $('.novof', v).onclick = function () { depoisDoConvite({ ok: 1, n: r.n, cp: r.cp }); }; }
    }); };
  }, function (e) {
    var rede = e.tipo !== 'codigo'; desenha('<h1>' + (rede ? 'Não abriu' : 'Este link não vale mais') + '</h1><p>' + esc(rede ? falaErro(e) : 'A senha do convite mudou ou ele foi cancelado. Peça um link novo para quem te convidou.') + '</p><div class="botoes"><button class="botao forte">' + (rede ? 'Tentar de novo' : 'Ver os canais abertos') + '</button></div>');
    var b = $('.botao', v); if (b) b.onclick = function () { if (rede) return telaFamilia(); guardado.pediuP = 1; salvar(); enderecar('#inicio'); rota(); };
  });
}
/* quem entra passa a guardar os próprios canais na mesma coleção, por isso pergunta antes */
function convidar(t, id) {
  carregarNuvem().then(function (N) {
    var cod = N.lerCodigo(t); if (!cod) { if (senhaLimpa(t).length > 12) return aceitarConvite(t, '', !guardado.familia).then(function (r) { if (r.veio) return; if (!r.erro && viva === vistas.perfis && !perfis().l.length) telaPerfis(); if (r.erro || !cobrarPerfil()) recado(r.erro || 'Pronto. O Fêstiflix da família abriu aqui', 6000); }); return recado('O código tem 12 letras e números', 4000); }
    if (guardado.nuvem && guardado.nuvem.cod === cod) { recado('Este navegador já está conectado'); return sincronizar(); }
    /* o código pessoal responde primeiro; se não for um, é o da coleção inteira */
    return puxarTudo(cod, 0, !perfis().l.length && !meus.length).then(function (achou) { if (achou) return; if (!perfis().l.length && !meus.length) return entrarNuvem(cod, id); segue(); });
    function segue() {
    if (!meus.length) return escolher('Trazer seus canais e addons para este navegador?', [[1, 'Trazer'], [0, 'Agora não']], null, function (s) { if (s) entrarNuvem(cod, id); });
    escolher('Juntar os ' + conta(meus.length, 'canal', 'canais') + ' daqui com a coleção do código?', [[1, 'Juntar'], [0, 'Agora não']], null, function (s) { if (s) entrarNuvem(cod, id); });
    }
  }, function (e) { recado(falaErro(e), 5000); });
}
function contaTudo() { var n = Object.keys(proprios().l).length; return (meus.length || !n ? conta(meus.length, 'canal', 'canais') : '') + (n ? (meus.length ? ' e ' : '') + conta(n, 'addon', 'addons') : ''); }
function linkNuvem() { var n = guardado.nuvem; return document.baseURI.split('#')[0].replace(/index\.html$/, '') + '#entrar/' + n.cod + '/' + n.id; }
/* ---------- ponte pessoal na Cloudflare ---------- */
var CRIAR_PONTE = 'https://deploy.workers.cloudflare.com/?url=https://github.com/' + DONO + '/zapeia/tree/main/ponte';
function sortear(n) { var l = 'abcdefghjkmnpqrstvwxyz23456789', r = '', b; while (r.length < n) { b = window.crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 240) r += l[b % 30]; } return r; }
function folhaPonte() {
  var senha = guardado.senhaPonte || (guardado.senhaPonte = sortear(20)); salvar(); focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = 'Tocar tudo aqui dentro';
  $('.opcoes', folha).innerHTML = '<div class="texto"><p>A ponte é um servidor só seu, no plano grátis da Cloudflare. Ela busca o canal em http e entrega com conexão segura. Você cria uma vez.</p><p>Já criou e ela parou aqui? Não crie outra: na Cloudflare, abra a zapeia-ponte, Configurações, Variáveis, e troque a <b>SENHA</b> por esta. Depois cole o endereço dela no passo 4.</p><ol><li>Copie esta senha: <b class="senha">' + senha + '</b></li></ol><button class="botao leve" data-imp="senhaponte">Copiar senha</button><ol start="2"><li>Abra a Cloudflare, entre ou crie a conta e conecte o GitHub quando ela pedir.</li><li>No campo <b>SENHA</b>, cole a senha. Confirme a criação e espere terminar.</li></ol><a class="botao leve" href="' + esc(CRIAR_PONTE) + '" target="_blank" rel="noopener">Abrir a Cloudflare</a><ol start="4"><li>Copie o endereço da ponte, que termina em <b>workers.dev</b>, e cole aqui.</li></ol></div>' +
    '<form><input id="resposta" type="text" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="zapeia-ponte.seunome.workers.dev" aria-label="Endereço da ponte"><div class="botoes"><button type="submit" class="botao forte">Ativar</button><button type="button" class="botao leve" data-imp="fechar">Cancelar</button></div></form><div class="texto"><p>O plano grátis tem limite diário de uso, e a Cloudflare pode limitar contas que passam vídeo demais. A ponte só atende com a sua senha.</p></div>';
  if (cheia()) player.appendChild(folha); else corpo.appendChild(folha); folha.hidden = false; $('.opcoes', folha).scrollTop = 0; if (corpo.classList.contains('teclado')) focar($('.botao', folha), true);
  $('form', folha).onsubmit = function (e) { e.preventDefault(); ligarPonte($('#resposta').value, $('[type=submit]', folha)); };
}
function testarPonte(p) {
  return fetch(p.u + '/' + p.s + '/ok', { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.text().then(function (t) { return r.ok && /^zapeia-ponte/.test(t) ? '' : r.status === 403 && /Senha/.test(t) ? 'A ponte está no ar, mas a senha dela é outra. Troque o campo SENHA na Cloudflare' : r.status === 500 && /SENHA/.test(t) ? 'A ponte está no ar, mas sem senha. Preencha o campo SENHA na Cloudflare' : 'Esse endereço não é de uma ponte do Fêstiflix'; }); }, function () { return 'A ponte não respondeu. Confira o endereço ou espere um minuto'; });
}
function ligarPonte(t, botao) {
  var m = String(t).trim().match(/^(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)*(?::\d+)?)(?:\/.*)?$/i); if (!m || !/\.|localhost/.test(m[1])) return recado('Cole o endereço que termina em workers.dev', 4000);
  var p = { u: 'https://' + m[1].toLowerCase(), s: guardado.senhaPonte }; botao.disabled = true; botao.textContent = 'Testando';
  testarPonte(p).then(function (erro) {
    botao.disabled = false; botao.textContent = 'Ativar'; if (erro) return recado(erro, 7000);
    guardado.ponte = p; guardado.pq = Date.now(); salvar(); fecharEscolha(); mudouPonte(); recado('Ponte ligada. Os canais http agora tocam aqui', 5000); if (atual && player.classList.contains('semsinal')) FAZ.denovo();
  });
}
function mudouPonte(veioDeFora) { sujo = true; if (window.Cinema) window.Cinema.servicos(); if (guardado.nuvem && !veioDeFora) agendarNuvem(); refazerTelas(); if (viva !== vistas.importar) { var p = antesDoPlayer.split('/'); pararPrevia(); mostrar(p[0], resto(p)); } pintarPonte(); pintarMeus(); }
function pintarPonte() {
  var v = vistas.importar; if (!v) return; var cx = $('.ponte', v), n = location.protocol === 'https:' && !naTV ? meus.filter(function (c) { return c.u.every(semCadeado); }).length : 0;
  if (guardado.ponte) cx.innerHTML = '<h2>Ponte ligada</h2><p>Os canais com link http tocam aqui dentro, passando por ' + esc(guardado.ponte.u.replace('https://', '')) + '.</p><div class="botoes"><button class="botao leve" data-imp="testarponte">Testar</button><button class="botao leve" data-imp="tirarponte">Desligar</button></div>';
  /* no iPhone, só oferece a ponte depois que o atalho do sistema falhar */
  else if (!n || tocaHttp() || (apple && guardado.atalho === undefined && !guardado.atalhoF)) cx.innerHTML = '';
  else cx.innerHTML = '<h2>Tocar tudo aqui dentro</h2><p>' + conta(n, 'canal seu usa', 'canais seus usam') + ' link http, que o navegador não toca dentro de um site seguro. Com uma ponte sua, grátis, eles tocam aqui.</p><div class="botoes"><button class="botao forte" data-imp="ponte">Criar a ponte</button>' + (podeLiberar() ? '<button class="botao leve" data-imp="liberar">Liberar neste navegador</button>' : '') + '</div>';
}
function hora(t) { var d = new Date(t), h = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); return d.toDateString() === new Date().toDateString() ? 'hoje às ' + h : 'em ' + d.getDate() + '/' + (d.getMonth() + 1) + ' às ' + h; }
function pintarNuvem() {
  var v = vistas.importar; if (!v) return; var cx = $('.nuvem', v), n = guardado.nuvem, f = document.activeElement, eu = cx.contains(f) && f.dataset.imp;
  $('.ondefica', v).textContent = n ? 'Os canais ficam guardados no site e aparecem em todos os navegadores com o seu código.' : 'Os canais ficam guardados só neste navegador, a não ser que você ligue Sincronizar, em Configurações, TV e aparelhos.';
  cx.innerHTML = !n ? '<h2>Em todos os seus navegadores</h2><p>Guarde no site os canais importados e os addons que você adicionou, trancados com um código. Todo navegador com o código mostra a mesma coleção.</p><div class="botoes">' + (meus.length || Object.keys(proprios().l).length ? '<button class="botao forte" data-imp="ativar">Ativar</button>' : '') + '<button class="botao leve" data-imp="entrar">Tenho um código</button></div>'
    : '<h2>Guardado no site</h2><p>' + (indo ? 'Sincronizando agora.' : erroNuvem ? esc(ERROS_NUVEM[erroNuvem] || ERROS_NUVEM.github) : 'Sincronizado ' + hora(n.em) + '. O que você mudar aqui muda nos outros navegadores.') + '</p><p class="codigo">' + n.cod.replace(/(.{4})(?=.)/g, '$1-') + '</p><p>Em outro navegador, abra o link. Na TV, abra Configurações, TV e aparelhos, Sincronizar, e digite o código. Quem tiver o código vê e muda os seus canais e addons.</p><div class="botoes">' +
      (!indo && /^(chave|permissao|sumiu)$/.test(erroNuvem) ? '<button class="botao forte" data-imp="ativar">Criar outra chave</button>' : '<button class="botao forte" data-imp="link">Copiar link</button>') + '<button class="botao leve" data-imp="codigo">Copiar código</button><button class="botao leve" data-imp="sinc">Sincronizar</button><button class="botao leve" data-imp="desligar">Desligar aqui</button></div>';
  if (eu) refocar('.nuvem [data-imp="' + eu + '"]'); pintarFamilia();
}
function folhaChave() {
  focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = 'Guardar no site';
  $('.opcoes', folha).innerHTML = '<div class="texto"><ol><li>Abra o GitHub pelo botão abaixo. A página já vem preenchida.</li><li>No fim dela, toque em <b>Generate token</b> e confirme.</li><li>Copie a chave que aparecer, volte aqui e cole.</li></ol><a class="botao leve" href="' + esc(CHAVE_NOVA) + '" target="_blank" rel="noopener">Abrir o GitHub</a></div>' +
    '<form><input id="resposta" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_" aria-label="Chave do GitHub"><div class="botoes"><button type="submit" class="botao forte">Ativar</button><button type="button" class="botao leve" data-imp="fechar">Cancelar</button></div></form><div class="texto"><p>Essa chave só cria e muda textos avulsos (gists) na sua conta. Ela não alcança o site nem seus outros projetos.</p></div>';
  corpo.appendChild(folha); folha.hidden = false; focar($('.botao', folha), true);
  $('form', folha).onsubmit = function (e) { e.preventDefault(); ativarNuvem($('#resposta').value, $('[type=submit]', folha)); };
}
function copiar(t, ok) { var nao = function () { recado('Não deu para copiar'); }; if (!navigator.clipboard) return nao(); navigator.clipboard.writeText(t).then(function () { recado(ok, 3500); }, nao); }
document.addEventListener('visibilitychange', function () { var n = guardado.nuvem; if (!document.hidden && n && Date.now() - (n.em || 0) > 12e4) sincronizar(); });
window.addEventListener('online', function () { if (guardado.nuvem) agendarNuvem(); });

/* ---------- configurações: tudo o que se ajusta fica atrás da engrenagem ---------- */
/* celular: manda para a TV o que ela pediu pelo QR Code (par.js) */
function telaLigar(cod) {
  var v = vistas.ligar || criarVista('ligar'); v.innerHTML = '<div class="ligartv"><h1>Ligar uma TV</h1></div>';
  biblioteca('par.js').then(function () { if (viva === v) window.Par.telaCelular(v, cod || '', window.Zapeia); }, function () { v.innerHTML = '<div class="ligartv"><h1>Ligar uma TV</h1><p>Não abriu. Confira a internet e tente de novo.</p></div>'; });
}
/* ---------- configurações ----------
   O começo é curto: quem está usando, o que precisa de atenção e seis partes, cada uma com a sua cor. No celular, cada parte abre a sua tela. Com espaço (computador e TV), as partes ficam à esquerda e o conteúdo, à direita */
var AJUSTES = { filmes: ['Filmes e séries', 'claquete', 'De onde vêm os vídeos e a sua Lista para ver.'], canais: ['Canais ao vivo', 'canais', 'Os canais que você trouxe para o Fêstiflix.'], pessoas: ['Perfis e família', 'pessoas', 'Quem usa e com quem você divide.'], aparelhos: ['TV e aparelhos', 'aparelhos', 'O mesmo Fêstiflix no celular, na TV e no computador.'], aparencia: ['Aparência', 'tema', 'Como as telas ficam.'], ajuda: ['Ajuda', 'ajuda', 'Aprender a usar e pôr em dia.'] };
function largoC() { return naTV || (!cel && window.innerWidth >= 900); }
function estadoC() {
  var c = {}, d = colecao('api').l; try { c = JSON.parse(localStorage.getItem('zapeia-cinema') || '{}'); } catch (e) {}
  return { c: c, ad: (c.addons || []).filter(function (a) { return !a.base; }).length, n: guardado.nuvem, pa: perfilAtual(), ps: perfis().l.length, sv: [['torbox', 'TorBox'], ['tmdb', 'TMDB'], ['yt', 'YouTube'], ['omdb', 'OMDb']].filter(function (x) { return d[x[0]] || (x[0] === 'torbox' && guardado.tbFam); }).map(function (x) { return x[1]; }).concat(guardado.mdb ? ['MDBList'] : []) };
}
/* est: [como está, texto]. sim = ligado, nao = ainda não, ruim = precisa de atenção */
function linhaConf(vai, ic, t, s, est, foto) { return '<button class="linhac" ' + vai + '><i' + (foto ? ' class="foto" data-gato="' + foto + '">' + miolo(foto) : '>' + risco(ic)) + '</i><span><b>' + t + '</b><small>' + esc(s) + '</small></span>' + (est ? '<em class="est e-' + est[0] + '">' + esc(est[1]) + '</em>' : '') + risco('vai') + '</button>'; }
function grupoC(t, linhas) { return (t ? '<h3>' + t + '</h3>' : '') + '<div class="grupoc">' + linhas.filter(Boolean).join('') + '</div>'; }
function resumoC(k, e) {
  return k === 'filmes' ? e.ad || e.c.lbx || e.c.fwx ? [e.ad && conta(e.ad, 'addon', 'addons'), (e.c.lbx || e.c.fwx) && (e.ad ? 'listas' : 'Lista ligada')].filter(Boolean).join(' e ') : 'Addons, TorBox e listas' :
    k === 'canais' ? meus.length ? conta(meus.length, 'canal importado', 'canais importados') : 'Traga a sua lista' :
    k === 'pessoas' ? e.ps ? conta(e.ps, 'perfil', 'perfis') + (famLigada() ? ' e família' : '') : famLigada() ? 'Família ligada' : 'Um espaço para cada um' :
    k === 'aparelhos' ? e.n ? erroNuvem ? 'A sincronização falhou' : 'Sincronizado ' + hora(e.n.em) : naTV ? 'Traga tudo do celular' : 'Leve tudo para a TV' :
    k === 'aparencia' ? temaAtual() === 'claro' ? 'Modo claro' : 'Modo escuro' : 'Como usar e atualizar';
}
function avisosC(e) {
  var l = []; if (e.n && erroNuvem) l.push(['importar/nuvem', 'A última sincronização falhou', 'Ver o que houve']); if (erroFam()) l.push(['importar/familia', 'A família precisa de atenção', 'Ver o que houve']);
  if ((guardado.mdb && e.c.mdbRuim === guardado.mdb) || Object.keys(e.c.apiRuim || {}).some(function (s) { var x = colecao('api').l[s]; return x && x.id === e.c.apiRuim[s]; })) l.push(['cinema/servicos', 'Um serviço recusou a sua chave', 'Trocar a chave']); return l;
}
function parteC(k, e) {
  var c = e.c, n = e.n, h = '';
  if (k === 'filmes') h = grupoC('De onde vêm os vídeos', [linhaConf('data-vai="cinema/addons"', 'pecas', 'Stremio e addons', c.conta ? 'Conta do Stremio conectada' : 'Conecte o Stremio ou adicione addons', e.ad ? ['sim', num2(e.ad)] : ['nao', 'Nenhum']), linhaConf('data-vai="cinema/servicos"', 'chave', 'TorBox e outros serviços', e.sv.length ? e.sv.join(', ') : 'Torrents, notas, trailers e sinopses', e.sv.length ? ['sim', num2(e.sv.length)] : ['nao', 'Nenhum'])]) +
    grupoC('Lista para ver', [linhaConf('data-vai="cinema/letterboxd"', 'marcador', 'Letterboxd', c.lbx ? '@' + c.lbx : 'Traga a sua Watchlist', c.lbx ? ['sim', 'Ligado'] : ['nao', 'Conectar']), linhaConf('data-vai="cinema/filmow"', 'marcador', 'Filmow', c.fwx ? '@' + c.fwx : 'Traga a sua lista Quero ver', c.fwx ? ['sim', 'Ligado'] : ['nao', 'Conectar'])]) +
    (guardado.semFeF ? '' : grupoC('Nas capas e nas fichas', ['<button class="linhac" role="switch" aria-checked="' + selosFe() + '" data-selosfe="1"><i class="foto"><img src="icones/fe/aprova.svg" alt=""></i><span><b>Selos da Fê</b><small>O que a Fê achou de cada filme e o Fê recomenda</small></span><u class="chavef"></u></button>']));
  else if (k === 'canais') h = grupoC('', [linhaConf('data-vai="importar"', 'baixar', 'Importar canais', 'Lista M3U, links ou addon do Stremio'), linhaConf('data-vai="importar/meus"', 'canais', 'Meus canais', meus.length ? 'Mude nome, categoria ou apague' : 'Aparecem aqui depois de importar', meus.length ? ['sim', num2(meus.length)] : ['nao', 'Nenhum'])]);
  else if (k === 'pessoas') h = grupoC('', [linhaConf('data-vai="perfis"', 'pessoa', 'Perfis', e.pa ? 'Você está no perfil ' + e.pa.n : 'Favoritos e Lista para ver separados para cada um', e.ps ? ['sim', num2(e.ps)] : ['nao', 'Criar'], e.pa && e.pa.a), linhaFam()]);
  else if (k === 'aparelhos') h = (naTV ? grupoC('', [linhaConf('data-faz="doCelular"', 'celular', 'Ligar com o celular', 'Traz seu perfil, canais, addons e notas por QR Code')]) : grupoC('Na TV', [linhaConf('data-faz="tutoTV"', 'tv', 'Instalar na TV', 'Passo a passo para cada marca'), linhaConf('data-vai="ligar"', 'celular', 'Ligar uma TV', 'Manda seu perfil, canais, addons e notas com o código que aparece nela')])) +
    grupoC('Em todos os aparelhos', [e.pa && linhaConf('data-faz="meucodigo"', 'aparelhos', 'Meu código', 'Leva tudo o que é seu para outro aparelho, com QR Code'), linhaConf('data-vai="importar/nuvem"', 'gira', 'Sincronizar', n ? erroNuvem ? 'A última tentativa falhou' : 'Canais e addons iguais em todos. Em dia ' + hora(n.em) : 'Canais e addons iguais no celular, na TV e no computador', n ? erroNuvem ? ['ruim', 'Falhou'] : ['sim', 'Ligado'] : ['nao', 'Desligado'])]) +
    (PC && !noApp ? grupoC('Neste computador', [linhaConf('data-faz="tutoInstalar"', 'baixar', 'Baixar o programa', 'Para ' + PC + ', com janela e ícone próprios')]) : !naTV && !noApp && !window.FestiflixPC && ('ontouchstart' in window || 'onbeforeinstallprompt' in window) ? grupoC('Neste aparelho', [linhaConf('data-faz="tutoInstalar"', 'baixar', 'Instalar o Fêstiflix', 'Abre em tela cheia, com ícone próprio')]) : '');
  else if (k === 'aparencia') h = '<div class="aparencias" role="radiogroup" aria-label="Aparência">' + [['claro', 'Claro'], ['escuro', 'Escuro']].map(function (x) { return '<button data-aparencia="' + x[0] + '" role="radio" aria-checked="' + (temaAtual() === x[0]) + '"><i class="amostra a-' + x[0] + '" aria-hidden="true"><u></u><u></u><u></u><u></u><u></u></i><b>' + x[1] + '</b></button>'; }).join('') + '</div><p class="obsf">' + (e.pa ? 'Fica salvo no perfil ' + esc(e.pa.n) + '. Cada pessoa escolhe a sua.' : 'Fica salvo neste aparelho. Com perfis, cada pessoa escolhe a sua.') + '</p>';
  else h = grupoC('', [linhaConf('data-faz="tutorial"', 'ajuda', 'Como usar', 'Um passeio rápido pelo Fêstiflix'), linhaConf('data-faz="atualizar"', 'gira', 'Atualizar agora', 'Busca canais novos, programação e versão nova')]) + (info.atualizado ? '<p class="obsf">Lista de canais de ' + new Date(info.atualizado.replace('Z', ':00Z')).toLocaleDateString('pt-BR') + '.</p>' : '');
  return '<div class="topoc"><i>' + risco(AJUSTES[k][1]) + '</i><div><h2>' + AJUSTES[k][0] + '</h2><p>' + AJUSTES[k][2] + '</p></div></div>' + h;
}
function num2(n) { return n.toLocaleString('pt-BR'); }
function telaConfig(k) {
  var v = vistas.config || criarVista('config'), e = estadoC(), pa = e.pa; k = AJUSTES[k] ? k : '';
  v.innerHTML = '<div class="cabeca simples"><button class="redondo voltar" data-faz="atras" aria-label="Voltar">' + risco('volta') + '</button><h1>' + (k && !largoC() ? AJUSTES[k][0] : 'Configurações') + '</h1></div><div class="conf"><div class="conf-lado">' +
    '<button class="quemc" data-vai="perfis"><i class="bolap"' + (pa ? ' data-gato="' + pa.a + '">' + miolo(pa.a) : '>' + risco('pessoa')) + '</i><span><b>' + (pa ? esc(pa.n) : 'Crie o seu perfil') + '</b><small>' + (pa ? 'Trocar de perfil' : 'Favoritos e lista só seus') + '</small></span>' + risco('vai') + '</button>' +
    avisosC(e).map(function (x) { return '<button class="avisoc" data-vai="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') +
    '<nav class="catsc" aria-label="Partes das configurações">' + Object.keys(AJUSTES).map(function (x) { return '<button class="catc cor-' + x + '" data-conf="' + x + '"><i>' + risco(AJUSTES[x][1]) + '</i><span><b>' + AJUSTES[x][0] + '</b><small>' + esc(resumoC(x, e)) + '</small></span></button>'; }).join('') + '</nav></div><section class="conf-parte"></section></div>';
  v.classList.toggle('comparte', !!k); v.scrollTop = 0; v._e = e; abrirParteC(k || 'filmes', v); pintarGatos(v);
  /* na TV, passar pelas partes já mostra o que há em cada uma */
  if (naTV && !v._ouve) { v._ouve = true; v.addEventListener('focusin', function (x) { var b = x.target.closest('.catc'); if (b && b.dataset.conf !== v._k) abrirParteC(b.dataset.conf, v); }); }
}
function abrirParteC(k, v) { v._k = k; var p = $('.conf-parte', v); p.className = 'conf-parte ajustes cor-' + k; p.innerHTML = parteC(k, v._e); $$('.catc', v).forEach(function (b) { if (b.dataset.conf === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); pintarGatos(p); }
function irParteC(k) { var v = vistas.config; if (!largoC()) return ir('config/' + k); enderecar('#config/' + k); v.classList.add('comparte'); if (v._k !== k) abrirParteC(k, v); if (naTV) focar($('.linhac,.aparencias button', $('.conf-parte', v)), true); }
/* as telas de importar voltam para a parte de onde a pessoa veio */
var PARTES = { '': ['Importar canais', 'Cole uma lista M3U, o link de uma lista, links soltos ou o link de um addon do Stremio com canais de TV. '], meus: ['Meus canais', ''], nuvem: ['Sincronizar', ''], familia: ['Família', ''] };
function parteImportar(p) { var v = vistas.importar; p = PARTES[p] ? p : ''; if (v.dataset.parte !== p) v.scrollTop = 0; v.dataset.parte = p; $('.voltar', v).dataset.vai = 'config/' + ({ nuvem: 'aparelhos', familia: 'pessoas' }[p] || 'canais'); $('h1', v).textContent = PARTES[p][0]; $('.expl', v).textContent = PARTES[p][1]; if (p === 'familia') { famT = { t: 'lista' }; verGente(); } }
function telaImportar(parte) {
  if (!vistas.importar) {
    var v = criarVista('importar');
    v.innerHTML = '<div class="cabeca simples"><button class="redondo voltar" data-vai="config" aria-label="Voltar para Configurações">' + risco('volta') + '</button><h1></h1><p class="sobrei"><span class="expl"></span><span class="ondefica"></span></p></div>' +
      '<div class="colar"><textarea id="cola" rows="6" spellcheck="false" autocapitalize="off" autocorrect="off" aria-label="Lista M3U, links ou addon do Stremio" placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;Filmes&quot;,Meu canal&#10;https://exemplo.com/canal.m3u8&#10;&#10;stremio://addon.com/manifest.json"></textarea>' +
      '<div class="botoes"><button class="botao forte" data-imp="ler">Ler</button><button class="botao leve" data-imp="arquivo">Escolher arquivo</button></div><input id="arquivo" type="file" tabindex="-1" hidden></div><div class="achou"></div><div class="nuvem"></div><div class="familia"></div><div class="ponte"></div><div class="meus"></div><div class="vazio semmeus"><strong>Nenhum canal importado ainda.</strong>Cole uma lista ou um addon para começar.<br><button class="botao forte" data-vai="importar">Importar canais</button></div>';
    $('#arquivo', v).onchange = function () {
      var f = this.files[0]; this.value = ''; if (!f) return; if (f.size > 40e6) return recado('Arquivo grande demais');
      var l = new FileReader(); l.onload = function () { achar(l.result, f.name); }; l.onerror = function () { recado('O arquivo não abriu'); }; l.readAsText(f);
    };
    v.addEventListener('paste', function (e) { if (e.target.id === 'cola') setTimeout(function () { acaoImportar('ler', {}); }, 60); });
  }
  parteImportar(parte || ''); pintarNuvem(); pintarPonte(); pintarMeus();
}
function avisar(t, detalhe) { $('.achou', vistas.importar).innerHTML = '<div class="vazio"><strong>' + esc(t) + '</strong>' + esc(detalhe || '') + '</div>'; }
function lerCola() {
  var t = $('#cola').value, link = M3U.linkDeLista(t), so = /^\s*https?:\/\/\S+\s*$/i.test(t); if (!t.trim()) { $('#cola').focus(); return recado('Cole a lista primeiro'); }
  if (/manifest\.json|stremio:|strem\.io|stremio\.com|\/configure\/?\s*$/i.test(t) && !/#EXTINF|\.m3u/i.test(t)) return lerAddons(t);
  if (!link && !(so && /\.m3u8/i.test(t))) return achar(t);
  avisar('Baixando a lista'); var u = (link || t).trim();
  fetch(u, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (x) { achar(M3U.ehCanal(x) || !/#EXTINF|https?:/i.test(x) ? t : x); }, function () {
    if (!link) return achar(t);
    avisar('Esse endereço não deixou o Fêstiflix ler a lista.', semCadeado(u) ? ' Ele não tem conexão segura. Abra o link em outra aba, copie tudo e cole aqui, ou baixe o arquivo e toque em Escolher arquivo.' : ' Abra o link em outra aba, copie tudo e cole aqui, ou baixe o arquivo e toque em Escolher arquivo.');
  });
}
/* "SBT", "SBT HD" e "SBT (720p)" são o mesmo canal */
function chaveNome(n) { var t = limpo(n).replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\b(full ?hd|fhd|uhd|hd|sd|4k|h\.?26[45]|hevc)\b/g, ' '), k = t.replace(/[^a-z0-9+&]/g, ''); return k || t.replace(/\s+/g, '') || limpo(n); }
function achar(texto) { var l = M3U.ler(texto); if (!l.length) return avisar('Nenhum canal encontrado.', ' A lista precisa ter links que começam com http ou https.'); conferirLista(l); }
/* ---------- addons do Stremio: os canais de TV entram como os de uma lista. O link do vídeo é pedido de novo ao addon a cada vez que o canal abre, porque muitos vencem ---------- */
var vezAddon = 0;
function carregarStremio() { return biblioteca('stremio.js').then(function () { return window.Stremio; }); }
var ERROS_ADDON = { rede: 'Ele pode estar fora do ar ou não deixar outros sites lerem. Confira se o link abre no navegador.', demora: 'Ele demorou demais para responder. Tente de novo daqui a pouco.', servidor: 'O servidor dele respondeu com erro. Tente de novo daqui a pouco.', naoaddon: 'Esse link não é de um addon do Stremio. O certo termina em manifest.json ou começa com stremio://.',
  semtv: 'Ele só tem filmes e séries. O Fêstiflix é de TV ao vivo e importa addons que têm canais.', semcatalogo: 'Ele não traz uma lista de canais.', sobusca: 'Ele só mostra canais por pesquisa, então não dá para trazer a lista.', semcanal: 'A lista de canais dele está vazia agora.', configurar: 'Ele precisa ser configurado antes. Abra a página do addon, faça a configuração e cole aqui o link que ela gera.' };
function lerAddons(t) {
  var minha = ++vezAddon; avisar('Abrindo o addon');
  return carregarStremio().then(function (S) {
    var us = S.enderecos(t); if (!us.length) return /\S\s+\S/.test(t.trim()) && t.split(/\s+/).some(S.endereco) ? avisar('Cole os addons separados dos outros links.', ' Cada um no seu pedido: primeiro os addons, depois a lista.') : avisar('Esse link não é de um addon do Stremio.', ' O certo termina em manifest.json ou começa com stremio://.');
    var l = [], nomes = [], fora = {}, dificeis = 0, erros = [], k = 0;
    return (function proximo() {
      if (minha !== vezAddon) return; if (k >= us.length) return fim(); var u = us[k++];
      if (location.protocol === 'https:' && semCadeado(u) && !/^http:\/\/(127\.0\.0\.1|localhost)[:\/]/i.test(u)) { erros.push(['', 'Ele não tem conexão segura (http), e o navegador não deixa ler. Veja se existe o mesmo link com https.']); return proximo(); }
      return S.ler(u, function (n, tot) { if (minha === vezAddon && (n % 5 === 0 || n === tot)) progressoAddon(n, tot); }, function () { return minha !== vezAddon; }).then(function (r) {
        nomes.push(r.nome); dificeis += r.dificeis; Object.keys(r.fora).forEach(function (m) { fora[m] = (fora[m] || 0) + r.fora[m]; });
        r.canais.forEach(function (c) { var n = M3U.nome(c.n); if (n) l.push({ i: M3U.id(u + '|' + c.t + '|' + c.id), n: n, u: c.u.slice(), lg: c.lg, gt: c.g, t: '', g: [M3U.categoria(c.g, n)], st: [u, c.t, c.id], ad: r.nome }); });
      }, function (e) { if (e.tipo !== 'parou') erros.push([e.nome, ERROS_ADDON[e.tipo] || ERROS_ADDON.rede]); }).then(proximo);
    })();
    function fim() {
      var sobra = contarFora(fora); if (!l.length) return erros.length ? avisar(erros[0][0] ? 'O addon ' + erros[0][0] + ' não entrou.' : 'O addon não abriu.', ' ' + erros[0][1]) : avisar('Nenhum canal de ' + nomes.join(' e ') + ' toca no navegador.', ' ' + sobra);
      l.ruins = 0; return conferirLista(l, { nomes: nomes, sobra: sobra, dificeis: dificeis, erros: erros });
    }
  }, function () { avisar('Sem internet agora.', ' Tente de novo quando a conexão voltar.'); });
}
function progressoAddon(n, tot) { var b = $('.achou .passo', vistas.importar); if (!b) { $('.achou', vistas.importar).innerHTML = '<div class="vazio"><strong>Lendo os canais do addon</strong><p class="passo"></p><span class="anda"><i></i></span><button class="botao leve" data-imp="cancelar">Cancelar</button></div>'; b = $('.achou .passo', vistas.importar); } b.textContent = n.toLocaleString('pt-BR') + ' de ' + tot.toLocaleString('pt-BR'); $('.achou .anda i', vistas.importar).style.width = n / tot * 100 + '%'; }
function contarFora(f) {
  var t = { torrent: ['é por torrent', 'são por torrent'], youtube: ['é do YouTube', 'são do YouTube'], fora: ['só abre em outro site', 'só abrem em outro site'], vazio: ['está sem transmissão agora', 'estão sem transmissão agora'], mudo: ['não respondeu', 'não responderam'] }, n = 0, p = [];
  Object.keys(t).forEach(function (k) { if (f[k]) { n += f[k]; p.push(f[k].toLocaleString('pt-BR') + ' ' + t[k][f[k] === 1 ? 0 : 1]); } });
  return n ? (n === 1 ? 'Ficou 1 canal de fora: ' : 'Ficaram ' + n.toLocaleString('pt-BR') + ' canais de fora: ') + p.join(', ') + '.' : '';
}
/* pede ao addon os links de agora. true = vieram, false = o canal está sem transmissão, null = o addon não respondeu */
function renovarLinks(c, ms, serve) {
  if (!c.st) return Promise.resolve(null); if (c._quando && Date.now() - c._quando < (serve || 45000)) return Promise.resolve(true);
  return noMaximo(carregarStremio().then(function (S) { return S.links(c.st[0], null, c.st[1], c.st[2], ms || 7000); }).then(function (l) { if (!l.length) return false; c._u = l.slice(); c._quando = Date.now(); return true; }, function () { return null; }), (ms || 7000) + 1500, null);
}
/* os addons são descobertos pelos próprios canais, então acompanham a coleção em todos os navegadores */
function meusAddons() { var a = {}, l = []; meus.forEach(function (c) { if (!c.st) return; var x = a[c.st[0]]; if (!x) { x = a[c.st[0]] = { u: c.st[0], n: c.ad || 'Addon', q: 0 }; l.push(x); } x.q++; }); return l; }
function pintarAddons() {
  var l = meusAddons(); return l.length ? '<div class="addons"><h2>Addons do Stremio</h2>' + l.map(function (x, i) { return '<div class="lin"><span class="q">' + esc(x.n) + '<small>' + conta(x.q, 'canal', 'canais') + '</small></span><button class="ficha acao" data-imp="addonver" aria-label="Procurar canais novos em ' + esc(x.n) + '" data-k="' + i + '">Procurar novos</button><button class="ficha acao" data-imp="addontirar" aria-label="Remover ' + esc(x.n) + '" data-k="' + i + '">Remover</button></div>'; }).join('') + '</div>' : '';
}
function conferirLista(l, addon) {
  avisar('Conferindo a lista');
  Promise.all([carregarMundo().catch(function () {}), organizador().catch(function () {})]).then(function () {
    if (org) org.todos(l).forEach(function (r, i) { l[i].r = l[i].z ? { g: l[i].g[0], o: l[i].z === 'br' ? '' : l[i].z, certo: true } : r; });
    achados = { lista: l, ruins: l.ruins, o: undefined, auto: !!org, grupos: [], addon: addon }; organizar();
    rolar(vistas.importar, 'top', $('.achou', vistas.importar).offsetTop - 20);
  });
}
/* separa o que é novo do que já existe: mesmo link em qualquer lugar, ou mesmo canal no lugar escolhido */
function organizar() {
  var a = achados, links = {}, ids = {}, nomes = {}, logos = {}, antigos = {};
  a.grupos.forEach(function (g) { antigos[g.nome] = g; });
  var deAddon = {}; meus.forEach(function (c) { if (c.st) deAddon[c.i] = 1; });
  meus.concat(base.br, base.mundo).forEach(function (c) {
    c.u.forEach(function (u) { links[u] = 1; }); var k = chaveNome(c.n); if (c.l && !logos[k]) logos[k] = c;
    (c.o || ['']).forEach(function (o) { nomes[o + '|' + k] = 1; var t = c.m ? c.t : c.i.split('~')[0]; if (t) ids[o + '|' + t] = 1; });
  });
  a.pulados = []; var novos = [], porChave = {};
  a.lista.forEach(function (c) {
    var o = a.auto ? c.r.o : a.o ? a.o[0] : '', nk = chaveNome(c.n), k = o + '|' + nk; if (deAddon[c.i] || links[c.u[0]] || (c.t && ids[o + '|' + c.t]) || nomes[k]) return a.pulados.push(c.n);
    /* o mesmo canal repetido na lista vira um só, com os outros links de reserva */
    if (porChave[k]) { if (porChave[k].u.length < 5) porChave[k].u.push(c.u[0]); a.juntos = 1; return; }
    var x = porId[c.t] || porId[c.t + '~BR'] || logos[nk], n = { i: c.i, n: c.n, u: c.st ? c.u.slice(0, 5) : c.u.slice(0, 1), lg: c.lg, t: c.t, g: c.r ? [c.r.g] : c.g.slice(), gt: c.gt, m: 1 }; if (o) n.o = [o]; if (a.auto && !c.r.certo && !c.r.vizinho) n.d = 1; if (x && x.l) { n.l = x.l; if (x.f) n.f = x.f; if (x.k) n.k = x.k; }
    if (c.st) { n.st = c.st; n.ad = c.ad; }
    porChave[k] = n; novos.push(n);
  });
  a.total = novos.length; a.soltos = novos.length <= 25; var gs = {}, ordem = [];
  novos.forEach(function (c) { var k = a.soltos ? c.n : c.gt || 'Sem grupo'; if (!gs[k]) { gs[k] = { nome: k, canais: [], sim: true }; ordem.push(gs[k]); } gs[k].canais.push(c); });
  /* a categoria do grupo é a mais comum entre os canais dele; o que a pessoa já escolheu fica */
  ordem.forEach(function (g) { var n = {}; g.canais.forEach(function (c) { n[c.g[0]] = (n[c.g[0]] || 0) + 1; }); g.g = +Object.keys(n).sort(function (x, y) { return n[y] - n[x]; })[0]; if (org) g.g = -1; if (antigos[g.nome]) { g.g = antigos[g.nome].g; g.sim = antigos[g.nome].sim; } });
  var ls = {}; novos.forEach(function (c) { var l = c.o ? c.o[0] : ''; ls[l] = (ls[l] || 0) + 1; }); a.lugares = Object.keys(ls).sort(function (x, y) { return ls[y] - ls[x]; }).map(function (l) { return [l, ls[l]]; });
  a.grupos = ordem; pintarAchados();
}
function pintarAchados() {
  var cx = $('.achou', vistas.importar), a = achados; if (!a) { cx.innerHTML = ''; return; }
  var n = a.grupos.reduce(function (s, g) { return s + (g.sim ? g.canais.length : 0); }, 0), fora = 0; a.grupos.forEach(function (g) { if (g.sim) g.canais.forEach(function (c) { if (soFora(c)) fora++; }); });
  var p = a.pulados.length, detalhe = p ? '<details><summary>' + conta(p, 'canal que já existe foi pulado', 'canais que já existem foram pulados') + '</summary><p>' + esc(a.pulados.slice(0, 400).join(', ')) + (p > 400 ? ' e mais ' + (p - 400) : '') + '.</p></details>' : '';
  if (!a.total) { cx.innerHTML = '<h2>Nada novo para importar</h2><p>' + (p === 1 ? 'Esse canal já existe' : 'Todos os ' + p.toLocaleString('pt-BR') + ' canais já existem') + (a.auto ? '' : ' em ' + esc(nomeLugar(a.o))) + '.</p>' + detalhe + '<div class="botoes"><button class="botao leve" data-imp="lugar">Mostrar em outro lugar</button><button class="botao leve" data-imp="cancelar">Fechar</button></div>'; return; }
  cx.innerHTML = '<h2>' + conta(a.total, 'canal novo', 'canais novos') + (a.addon ? ' de ' + esc(a.addon.nomes.join(' e ')) : '') + '</h2>' + (a.addon ? [a.addon.sobra, a.addon.dificeis ? conta(a.addon.dificeis, 'canal pede', 'canais pedem') + ' um acesso que o navegador não faz e ' + (a.addon.dificeis === 1 ? 'pode' : 'podem') + ' não tocar.' : ''].concat(a.addon.erros.map(function (e) { return 'O addon ' + e[0] + ' não entrou. ' + e[1]; })).filter(Boolean).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') : '') + detalhe + '<p>' + (org ? 'O Fêstiflix já escolheu ' + (a.auto ? 'a categoria e o idioma' : 'a categoria') + ' de cada canal. Mude o que quiser.' : 'Confira onde cada ' + (a.soltos ? 'um' : 'grupo') + ' vai entrar.') + '</p>' + (a.auto && a.total > 1 ? '<p class="destinos">' + a.lugares.slice(0, 6).map(function (l) { return '<span>' + bandeira(l[0] ? bandeiraDoIdioma(l[0]) : 'BR') + esc(nomeLugar(l[0] ? [l[0]] : 0)) + ' ' + l[1].toLocaleString('pt-BR') + '</span>'; }).join('') + (a.lugares.length > 6 ? '<span>e mais ' + (a.lugares.length - 6) + ' idiomas</span>' : '') + '</p>' : '') +
    (fora ? '<div class="alerta"><p>' + (fora === n ? (n === 1 ? 'Este link não tem' : 'Estes links não têm') : conta(fora, 'link não tem', 'links não têm')) + ' conexão segura (http). ' + (podeLiberar() ? 'Para tocarem aqui dentro, libere uma vez no navegador.' : 'Se algum não tocar aqui dentro, o Fêstiflix mostra como criar a sua ponte.') + '</p>' + (podeLiberar() ? '<button class="botao leve" data-imp="liberar">Como liberar</button>' : '') + '</div>' : '') +
    '<div class="tabela"><div class="lin topo"><span class="q">Mostrar em</span><button class="ficha" data-imp="lugar">' + (a.auto ? 'Automático' : bandeira(a.o ? bandeiraDoIdioma(a.o[0]) : 'BR') + esc(nomeLugar(a.o))) + '</button></div>' +
    a.grupos.map(function (g, i) { return '<div class="lin' + (g.sim ? '' : ' nao') + '"><button class="caixa' + (g.sim ? ' sim' : '') + '" data-imp="marcar" data-k="' + i + '" aria-pressed="' + g.sim + '" aria-label="Incluir ' + esc(g.nome) + '"><svg viewBox="0 0 24 24"><path d="m6 12.500 4 4 8-9"/></svg></button><span class="q">' + esc(g.nome) + (a.soltos ? (a.auto ? ' <small>' + esc(nomeLugar(g.canais[0].o)) + '</small>' : '') : ' <small>' + conta(g.canais.length, 'canal', 'canais') + '</small>') + '</span><button class="ficha" data-imp="grupo" data-k="' + i + '">' + (g.g >= 0 ? GRUPOS[g.g][1] : a.soltos ? GRUPOS[g.canais[0].g[0]][1] : 'Automática') + '</button></div>'; }).join('') +
    '</div><div class="botoes"><button class="botao forte" data-imp="salvar"' + (n ? '' : ' disabled') + '>Importar ' + conta(n, 'canal', 'canais') + '</button><button class="botao leve" data-imp="cancelar">Cancelar</button></div>';
}
function ondeFica(c) { return c.o ? c.o[0] : ''; }
function visiveisMeus() { return meus.filter(function (c) { return (filtroMeus === -1 || (filtroMeus === -2 ? c.d : c.g[0] === filtroMeus)) && (lugarMeus === null || ondeFica(c) === lugarMeus); }); }
function pintarMeus() {
  var v = vistas.importar; if (!v) return; var cx = $('.meus', v), usados = {}, onde = {}, duvidas = 0, fora = 0;
  if (!meus.length) { cx.innerHTML = ''; return; }
  meus.forEach(function (c) { var o = ondeFica(c); onde[o] = (onde[o] || 0) + 1; if (o) fora++; if (c.d) duvidas++; }); if (lugarMeus !== null && !onde[lugarMeus]) lugarMeus = null;
  meus.forEach(function (c) { if (lugarMeus === null || ondeFica(c) === lugarMeus) usados[c.g[0]] = (usados[c.g[0]] || 0) + 1; }); if ((filtroMeus >= 0 && !usados[filtroMeus]) || (filtroMeus === -2 && !duvidas)) filtroMeus = -1;
  var l = visiveisMeus(), qs = marcados ? Object.keys(marcados).length : 0, ficha = function (sim, imp, k, t) { return '<button class="ficha' + (sim ? ' sim' : '') + '" data-imp="' + imp + '" data-k="' + k + '">' + t + '</button>'; }, lugares = Object.keys(onde).sort(function (x, y) { return onde[y] - onde[x]; });
  cx.innerHTML = pintarAddons() + '<h2>Seus canais <span>' + meus.length.toLocaleString('pt-BR') + '</span></h2>' +
    (antes ? '<div class="alerta"><p>' + conta(antes.n, 'canal mudou', 'canais mudaram') + ' de lugar. Agora são ' + (meus.length - fora).toLocaleString('pt-BR') + ' no Brasil e ' + fora.toLocaleString('pt-BR') + ' em outros idiomas. Nenhum foi apagado.</p><button class="botao leve" data-imp="manter">Está bom</button><button class="botao leve" data-imp="desfazer">Desfazer</button></div>' : '<p>Já aparecem nas categorias, na busca e em Início.</p>') + '<p class="passoconf" hidden></p>' +
    (lugares.length > 1 ? '<div class="filtros soltos">' + ficha(lugarMeus === null, 'onde', '*', 'Todos os idiomas') + lugares.map(function (o) { return ficha(lugarMeus === o, 'onde', o, bandeira(o ? bandeiraDoIdioma(o) : 'BR') + esc(nomeLugar(o ? [o] : 0)) + ' ' + onde[o]); }).join('') + '</div>' : '') +
    '<div class="filtros soltos">' + ficha(filtroMeus === -1, 'filtro', -1, 'Todas as categorias') + (duvidas ? ficha(filtroMeus === -2, 'filtro', -2, 'Conferir ' + duvidas) : '') + GRUPOS.map(function (g, i) { return usados[i] ? ficha(filtroMeus === i, 'filtro', i, g[1] + ' ' + usados[i]) : ''; }).join('') + '</div>' +
    (filtroMeus === -2 ? '<p>O nome destes canais não deixa claro o idioma. Toque no lápis para corrigir algum.</p>' : '') +
    '<div class="botoes juntos">' + (marcados ? '<button class="botao leve" data-imp="todos">Marcar todos</button><button class="botao forte" data-imp="mover"' + (qs ? '' : ' disabled') + '>Mudar categoria</button><button class="botao leve" data-imp="levar"' + (qs ? '' : ' disabled') + '>Mudar lugar</button><button class="botao leve" data-imp="apagar"' + (qs ? '' : ' disabled') + '>Apagar ' + (qs || '') + '</button><button class="botao leve" data-imp="pronto">Pronto</button>'
      : (filtroMeus === -2 ? '<button class="botao forte" data-imp="certos">Estão certos</button>' : '<button class="botao leve" data-imp="organizar">Organizar</button>') + '<button class="botao leve" data-imp="selecionar">Selecionar vários</button><button class="botao leve" data-imp="copiar">Copiar lista</button>') + '</div><div class="tabela lista" data-lista="' + guardarLista('Seus canais', l) + '"></div>';
  passoConf();
  encherGrade($('.lista', cx), l, function (c) {
    var m = marcados && marcados[c.i];
    return '<div class="lin">' + (marcados ? '<button class="caixa' + (m ? ' sim' : '') + '" data-imp="um" data-k="' + c.i + '" aria-pressed="' + !!m + '" aria-label="Marcar ' + esc(c.n) + '"><svg viewBox="0 0 24 24"><path d="m6 12.500 4 4 8-9"/></svg></button>' : '') +
      '<button class="abre" ' + (marcados ? 'data-imp="um" data-k' : 'data-i') + '="' + c.i + '">' + placaDe(c) + '<span class="q">' + esc(c.n) + '<small>' + GRUPOS[c.g[0]][1] + (c.o ? ', em ' + esc(nomeLugar(c.o)) : '') + (c.st ? ', de ' + esc(c.ad || 'um addon') : '') + (soFora(c) ? ', abre fora' : !visivel(c) ? ', fora do ar agora' : '') + '</small></span></button>' +
      (marcados ? '' : '<button class="editar" data-imp="editar" data-k="' + c.i + '" aria-label="Editar ' + esc(c.n) + '"><svg viewBox="0 0 24 24"><path d="M5 19h3.500L19 8.500 15.500 5 5 15.500z"/></svg></button>') + '</div>';
  }, v);
}
function perguntar(titulo, valor, cb, max, botao) {
  focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = titulo;
  $('.opcoes', folha).innerHTML = '<form><input id="resposta" type="text" maxlength="' + (max || 120) + '" autocomplete="off"><div class="botoes"><button type="submit" class="botao forte">' + (botao || 'Salvar') + '</button><button type="button" class="botao leve" data-imp="fechar">Cancelar</button></div></form>';
  var i = $('#resposta'); i.value = valor; folha.hidden = false; i.focus(); i.select();
  $('form', folha).onsubmit = function (e) { e.preventDefault(); var x = i.value.trim(); fecharEscolha(); if (x) cb(x); };
}
function comoLiberar() {
  focoAntes = document.activeElement; aoEscolher = null; $('h3', folha).textContent = 'Tocar links http aqui dentro';
  $('.opcoes', folha).innerHTML = '<div class="texto"><ol><li>Clique no ícone à esquerda do endereço do site.</li><li>Abra <b>Configurações do site</b>.</li><li>Em <b>Conteúdo não seguro</b>, escolha <b>Permitir</b>.</li><li>Volte e recarregue a página.</li></ol><p>Vale só para o Fêstiflix. Em troca, quem estiver na mesma rede pode ver ou alterar esses vídeos.</p><button class="botao forte" data-imp="fechar">Entendi</button></div>';
  ondeAbrir().appendChild(folha); folha.hidden = false; focar($('.botao', folha), true);
}
function acaoImportar(a, d, b) {
  var v = vistas.importar, k = d.k;
  if (a === 'ler') return lerCola();
  if (a === 'arquivo') return $('#arquivo', v).click();
  if (a === 'fechar') return fecharEscolha();
  if (a === 'liberar') return comoLiberar();
  if (a === 'cancelar') { vezAddon++; achados = null; return pintarAchados(); }
  if (a === 'addonver') { var ax = meusAddons()[k]; if (!ax) return; enderecar('#importar', true); antesDoPlayer = 'importar'; parteImportar(''); rolar(v, 'top', $('.achou', v).offsetTop - 20); return lerAddons(ax.u); }
  if (a === 'addontirar') { var at = meusAddons()[k]; return at && escolher('Remover ' + at.n + ' e ' + (at.q === 1 ? 'o canal dele' : 'os ' + at.q.toLocaleString('pt-BR') + ' canais dele') + '?', [[1, 'Remover'], [0, 'Manter']], null, function (s) { if (!s) return; var tirar = {}; meus = meus.filter(function (c) { if (c.st && c.st[0] === at.u) { tirar[c.i] = 1; return false; } return true; }); guardado.fav = guardado.fav.filter(function (i) { return !tirar[i]; }); guardado.rec = guardado.rec.filter(function (i) { return !tirar[i]; }); marcados = null; salvar(); mudouMeus(); recado(at.n + ' removido'); }); }
  if (a === 'marcar') { achados.grupos[k].sim = !achados.grupos[k].sim; pintarAchados(); return refocar('.achou [data-imp=marcar][data-k="' + k + '"]'); }
  if (a === 'grupo') return escolherGrupo(achados.grupos[k].g < 0 && achados.soltos ? achados.grupos[k].canais[0].g[0] : achados.grupos[k].g, function (g) { achados.grupos[k].g = g; pintarAchados(); refocar('.achou [data-imp=grupo][data-k="' + k + '"]'); }, org && !achados.soltos);
  if (a === 'lugar') return escolherLugar(achados.auto ? ['auto'] : achados.o, function (o) { achados.auto = !!o && o[0] === 'auto'; achados.o = achados.auto ? undefined : o; organizar(); refocar('.achou [data-imp=lugar]'); }, !!org);
  if (a === 'salvar') {
    var novos = [], mao = !achados.auto; achados.grupos.forEach(function (g) { if (g.sim) g.canais.forEach(function (c) { if (g.g >= 0) c.g = [g.g]; if (org && (mao || g.g >= 0)) { c.x = 1; delete c.d; } if (!c.gt) delete c.gt; novos.push(c); }); });
    if (org && !meus.length) { guardado.org = 1; salvar(); }
    var n = novos.length; meus = novos.concat(meus); achados = null; filtroMeus = -1; lugarMeus = null; marcados = null; $('#cola').value = ''; pintarAchados();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    return mudouMeus().then(function () { recado(conta(n, 'canal importado', 'canais importados')); rolar(v, 'top', $('.meus', v).offsetTop - 20); setTimeout(conferirMeus, 1500); });
  }
  if (a === 'filtro') { filtroMeus = +k; pintarMeus(); return refocar('.meus [data-imp=filtro][data-k="' + k + '"]'); }
  if (a === 'onde') { lugarMeus = d.k === '*' ? null : d.k; pintarMeus(); return refocar('.meus [data-imp=onde][data-k="' + d.k + '"]'); }
  if (a === 'ponte') return folhaPonte();
  if (a === 'senhaponte') return copiar(guardado.senhaPonte, 'Senha copiada');
  if (a === 'testarponte') return testarPonte(guardado.ponte).then(function (e) { recado(e || 'A ponte está funcionando', e ? 7000 : 0); });
  if (a === 'tirarponte') return escolher('Desligar a ponte?', [[1, 'Desligar'], [0, 'Manter']], null, function (s) { if (!s) return; guardado.ponte = null; guardado.pq = Date.now(); salvar(); mudouPonte(); recado('Ponte desligada'); });
  if (/^fam/.test(a)) return acaoFamilia(a.slice(3), k);
  if (a === 'ativar') return folhaChave();
  if (a === 'entrar') return perguntar('Código da sua coleção', '', function (x) { convidar(x); });
  if (a === 'link') return copiar(linkNuvem(), 'Link copiado. Abra no outro navegador');
  if (a === 'codigo') return copiar(guardado.nuvem.cod.replace(/(.{4})(?=.)/g, '$1-'), 'Código copiado');
  if (a === 'sinc') return sincronizar().then(function () { recado(erroNuvem ? ERROS_NUVEM[erroNuvem] || ERROS_NUVEM.github : 'Tudo igual nos dois lados', erroNuvem ? 5000 : 0); });
  if (a === 'desligar') return escolher('Parar de sincronizar neste navegador?', [[1, 'Desligar'], [0, 'Manter']], null, function (s) { if (!s) return; delete guardado.nuvem; erroNuvem = ''; faltou = false; clearTimeout(tNuvem); salvar(); pintarNuvem(); recado('Desligado. Os canais continuam aqui', 4000); });
  if (a === 'organizar') return organizarMeus();
  if (a === 'desfazer') return desfazer();
  if (a === 'manter') { esquecerAntes(); pintarMeus(); return refocar('.meus .ficha'); }
  if (a === 'certos') { visiveisMeus().forEach(acertado); filtroMeus = -1; mudouMeus(); return refocar('.meus .ficha'); }
  if (a === 'selecionar') { marcados = {}; return pintarMeus(); }
  if (a === 'pronto') { marcados = null; return pintarMeus(); }
  if (a === 'um') { if (marcados[k]) delete marcados[k]; else marcados[k] = 1; var cx = b.closest('.lin').querySelector('.caixa'); cx.classList.toggle('sim', !!marcados[k]); var q = Object.keys(marcados).length; $$('[data-imp=mover],[data-imp=levar],[data-imp=apagar]', v).forEach(function (x) { x.disabled = !q; if (x.dataset.imp === 'apagar') x.textContent = 'Apagar ' + (q || ''); }); return; }
  if (a === 'todos') { visiveisMeus().forEach(function (c) { marcados[c.i] = 1; }); return pintarMeus(); }
  var alvo = marcados ? meus.filter(function (c) { return marcados[c.i]; }) : [porId[k]];
  if (a === 'mover') return escolherGrupo(-1, function (g) { alvo.forEach(function (c) { c.g = [g]; acertado(c); }); marcados = null; mudouMeus(); recado(conta(alvo.length, 'canal movido', 'canais movidos') + ' para ' + GRUPOS[g][1]); });
  if (a === 'levar') return escolherLugar(null, function (o) { alvo.forEach(function (c) { if (o) c.o = o; else delete c.o; acertado(c); }); marcados = null; mudouMeus(); recado(conta(alvo.length, 'canal agora aparece', 'canais agora aparecem') + ' em ' + nomeLugar(o)); });
  if (a === 'apagar') return escolher('Apagar ' + conta(alvo.length, 'canal', 'canais') + '?', [[1, 'Apagar'], [0, 'Manter']], null, function (sim) { if (!sim) return; var fora = {}; alvo.forEach(function (c) { fora[c.i] = 1; }); meus = meus.filter(function (c) { return !fora[c.i]; }); marcados = null; guardado.fav = guardado.fav.filter(function (i) { return !fora[i]; }); guardado.rec = guardado.rec.filter(function (i) { return !fora[i]; }); salvar(); mudouMeus(); recado(conta(alvo.length, 'canal apagado', 'canais apagados')); });
  if (a === 'copiar') { var ok = function () { recado('Lista copiada. Cole em Importar canais no outro aparelho'); }; return navigator.clipboard ? navigator.clipboard.writeText(M3U.escrever(meus, GRUPOS)).then(ok, function () { recado('Não deu para copiar'); }) : recado('Este navegador não deixa copiar'); }
  if (a === 'editar') { var c = porId[k]; return escolher(c.n, [['n', 'Mudar nome'], ['g', 'Mudar categoria', GRUPOS[c.g[0]][1]], ['o', 'Mostrar em', nomeLugar(c.o)], ['x', 'Apagar']], null, function (o) {
    if (o === 'n') perguntar('Nome do canal', c.n, function (x) { c.n = x; mudouMeus(); });
    if (o === 'g') escolherGrupo(c.g[0], function (g) { c.g = [g]; acertado(c); mudouMeus(); recado(c.n + ' foi para ' + GRUPOS[g][1]); });
    if (o === 'o') escolherLugar(c.o, function (x) { if (x) c.o = x; else delete c.o; acertado(c); mudouMeus(); recado(c.n + ' agora aparece em ' + nomeLugar(x)); });
    if (o === 'x') acaoImportar('apagar', { k: k }); }); }
}
/* o que a pessoa ajustou à mão não é mexido nas próximas organizações */
function acertado(c) { c.x = 1; delete c.d; }
function refocar(s) { if (corpo.classList.contains('teclado')) focar($(s, vistas.importar), true); }

/* ---------- caminhos: cada tela tem endereço, então o botão voltar funciona ---------- */
var antesDoPlayer = 'inicio', sujo = false;
/* no app instalado na TV o endereço base é outro, então monta o caminho completo */
function enderecar(h, novo) { try { history[novo ? 'pushState' : 'replaceState'](null, '', location.href.split('#')[0] + h); } catch (e) { location.hash = h; } }
function ir(d) { if (d === 'buscar' && vistas.buscar && viva !== vistas.buscar) { vistas.buscar._foco = null; vistas.buscar.scrollTop = 0; } if (location.hash.slice(1) === d) rota(); else location.hash = d; }
function rota() {
  var h = decodeURIComponent(location.hash.slice(1)) || 'inicio', p = h.split('/');
  /* link que traz a coleção para um navegador novo; o código sai do endereço na hora */
  if (p[0] === 'entrar') { enderecar('#importar/nuvem'); h = 'importar/nuvem'; convidar(p[1], /^[0-9a-f]{20,40}$/.test(p[2] || '') ? p[2] : ''); p = ['importar', 'nuvem']; }
  /* link de convite: fica no endereço até a pessoa entrar, porque no iPhone o ícone da Tela de Início guarda o endereço inteiro */
  if (p[0] === 'convite') { if (linkConvite() && !conviteFeito()) { desligarTV(); antesDoPlayer = 'familia'; return mostrar('familia'); } enderecar('#inicio'); h = 'inicio'; p = ['inicio']; }
  /* QR Code ou link do código pessoal: o código sai do endereço na hora */
  if (p[0] === 'codigo') { enderecar('#inicio'); h = 'inicio'; convidar(p[1] || ''); p = ['inicio']; if (!vistas.inicio) mostrar('inicio'); return; }
  if (exigePerfil() && ['perfis', 'ligar', guardado.familia ? '' : 'familia'].indexOf(p[0]) < 0 && !(p[0] === 'importar' && p[1] === 'nuvem')) { if (h !== 'inicio') destinoP = h; enderecar('#perfis'); desligarTV(); if (viva && viva === vistas.perfis && fazendoP && !fazendoP.convite) return; h = 'perfis'; p = ['perfis']; }
  if (p[0] === 'ver') {
    desligarTV();
    var id = h.slice(4);
    if (!vistas.inicio) mostrar('inicio');
    if (atual && atual.i === id) return modo('cheio');
    var achou = function () { var c = porId[id]; if (c && !cel && !foraDaqui(c)) { antesDoPlayer = 'inicio'; return abrirNaTV(c, true); } if (c) sintonizar(c, contexto || { titulo: c.o ? nomeIdioma(c.o[0]) : 'Brasil', canais: separar(vivos(c.o ? mundo.filter(function (x) { return x.o[0] === c.o[0]; }) : brasil)).canais }); else { recado('Esse canal saiu da lista.'); ir('inicio'); } };
    if (porId[id]) achou(); else carregarMundo().then(achou, achou);
    return;
  }
  if (p[0] === 'tv') {
    if (!vistas.inicio) mostrar('inicio'); var kt = p[1] || ''; if (tv && tv.k === kt) return; if (tv) desligarTV(); if (!kt) return ligarTV();
    antesDoPlayer = 'idioma/' + kt; return void carregarMundo().then(function () { if (tv || location.hash !== '#tv/' + kt) return; if (mundo.some(function (c) { return c.o.indexOf(kt) >= 0; })) ligarTV(kt); else ir('idiomas'); }, function () { recado('A lista não carregou. Confira a internet'); ir('idiomas'); });
  }
  desligarTV(); antesDoPlayer = h;
  if (!$('#player').hidden && !corpo.classList.contains('min')) { if (naTV || player.classList.contains('semsinal')) desligar(); else modo('mini'); }
  mostrar(p[0], resto(p));
}
/* ---------- On demand: filmes e séries (cinema.js), carregado só quando a pessoa abre a aba ---------- */
var esperaCinema = null;
function resto(p) { return p[0] === 'cinema' ? p.slice(1).join('/') : p[1]; }
function trazerCinema() {
  if (!esperaCinema) {
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'cinema.css'; document.head.appendChild(l);
    esperaCinema = new Promise(function (ok) { l.onload = l.onerror = ok; setTimeout(ok, 4000); }).then(carregarStremio).then(function () { return biblioteca('resolver.js').catch(function () {}); }).then(function () { return biblioteca('cinema.js'); }); esperaCinema.catch(function () { esperaCinema = null; });
  }
  return esperaCinema;
}
function abrirCinema(caminho) {
  if (window.Cinema) return window.Cinema.abrir(caminho);
  var v = vistas.cinema || criarVista('cinema'); v.innerHTML = '<div class="cabeca"></div><div class="vazio">Abrindo</div>'; if (v._abrindo) return; v._abrindo = true;
  trazerCinema().then(function () { v.innerHTML = ''; if (/^#cinema/.test(location.hash)) rota(); }, function () { v._abrindo = false; v.innerHTML = '<div class="cabeca"></div><div class="vazio"><strong>Não carregou.</strong>Confira a internet.<br><button class="botao leve" onclick="location.reload()">Tentar de novo</button></div>'; });
}
var abrirGrupo = -1;   /* tema ou serviço que a aba Brasil deve abrir já filtrado */
function mostrar(nome, extra) {
  if (['inicio', 'brasil', 'idiomas', 'idioma', 'favoritos', 'buscar', 'importar', 'config', 'cinema', 'perfis', 'familia', 'ligar'].indexOf(nome) < 0) nome = 'inicio';
  /* na TV, tela escondida não existe para o navegador: a que vai abrir aparece antes de ser preenchida, para lembrar a altura em que estava */
  if (naTV && vistas[nome]) Object.keys(vistas).forEach(function (k) { vistas[k].classList.toggle('viva', k === nome); });
  if (nome === 'cinema') abrirCinema(extra);
  if (nome === 'inicio' && (!vistas.inicio || (sujo && (viva !== vistas.inicio || (viva.scrollTop < 10 && !corpo.classList.contains('teclado')))))) { telaInicio(); sujo = false; }
  if (nome === 'brasil' && !vistas.brasil) telaBrasil(); if (vistas[nome] && vistas[nome]._velha) renovar(vistas[nome]);
  if (nome === 'brasil' && abrirGrupo >= 0) { vistas.brasil._grupo(abrirGrupo); abrirGrupo = -1; }
  if (nome === 'idiomas' && !vistas.idiomas) telaIdiomas();
  if (nome === 'idioma' && (!vistas.idioma || vistas.idioma._k !== extra)) telaIdioma(extra);
  if (nome === 'favoritos') telaFavoritos();
  if (nome === 'buscar') telaBuscar();
  if (nome === 'importar') telaImportar(extra);
  if (nome === 'config') telaConfig(extra);
  if (nome === 'perfis') { fazendoP = convP; convP = null; editandoP = false; telaPerfis(); } if (nome === 'familia') telaFamilia(); corpo.classList.toggle('semmenu', nome === 'perfis' || nome === 'familia' || nome === 'ligar');
  if (nome === 'ligar') telaLigar(extra); else if (window.Par) window.Par.sair();
  var v = vistas[nome], mudou = v !== viva; viva = v; setTimeout(verAlto, 60); setTimeout(verAlto, 900);
  Object.keys(vistas).forEach(function (k) { vistas[k].classList.toggle('viva', vistas[k] === v); });
  $$('#menu button').forEach(function (b) { b.classList.toggle('aqui', b.dataset.vai === (nome === 'idioma' || nome === 'idiomas' ? cel ? 'brasil' : 'idiomas' : nome === 'importar' || nome === 'perfis' ? 'config' : nome)); });
  if (nome === 'inicio') { if (!$('.cartao.passando')) previa(); } else if (mudou) pararPrevia();
  /* volta da ficha de um filme: a busca continua na altura em que estava */
  if (mudou && nome === 'buscar' && !naTV && !('ontouchstart' in window)) $('#busca').focus({ preventScroll: !!$('#busca').value });
  if (mudou && corpo.classList.contains('teclado') && (nome !== 'buscar' || (v._foco && v._foco !== $('#busca') && v.contains(v._foco))) && nome !== 'importar' && nome !== 'familia') focar(v._foco && v.contains(v._foco) ? v._foco : $('.vitrine .ativa, .grade .canal, .catc[aria-current], .linhac, .bolas button, .campop input, .vazio .botao', v));
}

/* ---------- player ---------- */
var player = $('#player'), video = $('#video'), atual = null, contexto = null, hls = null, dash = null, mpg = null, espera = {}, vez = 0, relogio = 0, tentativa = null;
var Hls = null, esperaHls = null;
var nativoHls = !!video.canPlayType('application/vnd.apple.mpegurl') || !!video.canPlayType('application/x-mpegURL');
function carregarHls() {
  if (!esperaHls) esperaHls = new Promise(function (ok) { var s = document.createElement('script'); s.src = 'hls.min.js'; s.onload = function () { Hls = window.Hls; ok(); }; s.onerror = function () { esperaHls = null; ok(); }; document.head.appendChild(s); });
  return esperaHls;
}
/* bibliotecas de formatos menos comuns: só baixam quando um canal precisa */
function biblioteca(u) { if (!espera[u]) espera[u] = new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { espera[u] = null; erro(); }; document.head.appendChild(s); }); return espera[u]; }
function modo(m) {
  var era = player.hidden ? 0 : player.classList.contains('mini') ? 1 : 2; if (cel && !tv) { player.classList.toggle('subindo', m === 'cheio' && era < 2); player.classList.toggle('descendo', m === 'mini' && era === 2); }
  player.hidden = false; player.classList.toggle('mini', m === 'mini'); corpo.classList.toggle('min', m === 'mini');
  if (m === 'mini') { player.classList.remove('guiado', 'mostra'); corpo.classList.remove('semcursor'); sairDaTelaCheia(); if (viva && corpo.classList.contains('teclado')) focar(viva._foco); }
  else { var a = document.activeElement; if (a && a !== corpo && !player.contains(a)) a.blur(); mostrarControles(); desenharGuia(true); }
}
/* no computador e na TV, todo canal abre no Modo TV: tela cheia, setas para trocar e Enter para o guia. No celular continua o player com a lista embaixo.
   O canal que este aparelho não toca fica com a tela que leva para o lugar certo */
function abrirNaTV(c, troca) {
  var k = !c.o ? '' : viva && viva === vistas.idioma && c.o.indexOf(viva._k) >= 0 ? viva._k : c.o[0]; if (tv && tv.k === k) return tvIr(c); if (tv) desligarTV();
  player._veio = !troca; enderecar('#tv' + (k ? '/' + k : ''), !troca); ligarTV(k, c); if (!troca) tvCheia();
}
function abrir(c, lista) {
  if (!cel && c && !foraDaqui(c)) return abrirNaTV(c);
  contexto = lista && lista.canais.indexOf(c) >= 0 ? lista : { titulo: 'Brasil', canais: brasil };
  if (location.hash.slice(0, 5) === '#ver/') { enderecar('#ver/' + encodeURIComponent(c.i), false); sintonizar(c, contexto); }
  else { player._veio = true; sintonizar(c, contexto); enderecar('#ver/' + encodeURIComponent(c.i), true); }
}
function sintonizar(c, lista) {
  pararPrevia();
  contexto = lista; atual = c; vez++; aceitaSom = false; limpar();
  var s = $('#sintonia'); $('.logo', s).innerHTML = marca(c); $('.logo', s).className = 'logo' + fundoDe(c); $('.logo', s).style.cssText = estiloDe(c).slice(8, -1); $('.aviso', s).textContent = 'Sintonizando'; $('.acoes', s).innerHTML = '';
  $('#controles h2').textContent = c.n; $('#mini .nome').innerHTML = esc(c.n) + (cel && !c.o && passando(c) ? '<em>' + esc(passando(c).t) + '</em>' : '');
  player.classList.remove('semsinal', 'parado', 'fora'); player.classList.add('sintonizando'); player.classList.toggle('favorito', guardado.fav.indexOf(c.i) >= 0);
  modo('cheio'); document.title = c.n + ' no Fêstiflix'; tvFaixa(); pintarPassagem();
  if ('mediaSession' in navigator && window.MediaMetadata) {
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: c.n, artist: 'Fêstiflix', artwork: c.l ? [{ src: new URL('logos/' + c.l + '.webp', document.baseURI).href }] : [] });
      navigator.mediaSession.setActionHandler('nexttrack', function () { zapear(1); }); navigator.mediaSession.setActionHandler('previoustrack', function () { zapear(-1); }); } catch (e) {}
  }
  var minha = vez;
  /* zapear rápido não dispara um carregamento por canal que passou */
  clearTimeout(relogio); relogio = setTimeout(function () { (window.MediaSource || window.ManagedMediaSource ? carregarHls() : Promise.resolve()).then(function () { return c.st ? renovarLinks(c, 7000, 3000) : null; }).then(function () { return Promise.all([conferirMisto(c), conferirMestre(c)]); }).then(function () { if (minha === vez) tentar(roteiro(c), 0, minha); }); }, sintonizar._rapido ? 260 : 0);
  sintonizar._rapido = true; clearTimeout(sintonizar._t); sintonizar._t = setTimeout(function () { sintonizar._rapido = false; }, 700);
}
/* descobre se a pessoa liberou "conteúdo não seguro" para este site: o navegador recusa na hora quando não liberou */
function conferirMisto(c) {
  var us = enderecos(c), u = us.filter(semCadeado)[0]; if (!u || naTV || (us.some(function (x) { return !semCadeado(x); }) && !guardado.misto)) return Promise.resolve();
  var corte = window.AbortController && new AbortController(), antes = guardado.misto, t0 = Date.now();
  return Promise.race([fetch(u, { mode: 'no-cors', credentials: 'omit', signal: corte ? corte.signal : undefined }).then(function () { return true; }, function () { return Date.now() - t0 > 400 && !!antes; }), new Promise(function (ok) { setTimeout(function () { ok(true); }, 3000); })])
    .then(function (sim) { if (corte) corte.abort(); if (sim !== !!antes) { guardado.misto = sim; salvar(); sujo = true; } });
}
/* ---------- som sem imagem ----------
   No iPhone, o player do sistema às vezes toca só o som: lista que começa por uma versão só de áudio, ou vídeo HEVC em trechos .ts.
   Nesses casos o motor próprio vai na frente, e em qualquer canal um vigia confere se a imagem chegou */
var prefereH = {}, aceitaSom = false;
function listaDificil(t) {
  var vs = [], l = t.split(/\r?\n/), i, k; for (i = 0; i < l.length; i++) if (l[i].indexOf('#EXT-X-STREAM-INF') === 0) { k = i + 1; while (l[k] !== undefined && (!l[k] || l[k][0] === '#')) k++; vs.push([(l[i].match(/CODECS="([^"]*)"/) || [])[1] || '', l[k] || '']); }
  return vs.some(function (v) { return /hvc1|hev1/.test(v[0]); }) || (vs.some(function (v) { return v[0] && !/avc|hvc|hev|vp0?9|av01|mp4v/.test(v[0]); }) && vs.some(function (v) { return /avc/.test(v[0]); }));
}
function conferirMestre(c) {
  if (!apple || !Hls || !Hls.isSupported()) return Promise.resolve(); var us = enderecos(c).filter(function (u) { return !semCadeado(u) && /m3u8|jmp2\.uk/i.test(u) && prefereH[u] === undefined; }).slice(0, 2); if (!us.length) return Promise.resolve();
  return noMaximo(Promise.all(us.map(function (u) { return fetch(u, { credentials: 'omit' }).then(function (r) { return r.text(); }).then(function (t) { prefereH[u] = listaDificil(t); }, function () { prefereH[u] = false; }); })), 900);
}
function chaveVia(u, m) { return resumo(m + u); }
function viaSemImagem(c, r) { var s = guardado.semImg && guardado.semImg[c.i], t = s && s[chaveVia(r[0], r[1])]; return !!t && Date.now() - t < 3 * 864e5; }
function anotarSemImagem(c, u, m) { var s = guardado.semImg || (guardado.semImg = {}), ks = Object.keys(s); if (ks.length > 60) delete s[ks[0]]; (s[c.i] || (s[c.i] = {}))[chaveVia(u, m)] = Date.now(); if (guardado.sabe[c.i] && guardado.sabe[c.i][2] === u) delete guardado.sabe[c.i]; salvar(); }
/* chama falta() se o relógio anda e nenhum quadro aparece. Só confia na contagem de quadros depois de ela ter funcionado uma vez neste aparelho, com o mesmo tipo de motor */
function vigiarImagem(motor, falta) {
  var conta = guardado.conta || (guardado.conta = {}), tipo = motor === 'n' ? 'n' : 'm', viu = false, andou = 0, antes = video.currentTime, fontes = video.getVideoPlaybackQuality ? function () { return video.getVideoPlaybackQuality().totalVideoFrames || 0; } : function () { return video.webkitDecodedFrameCount || 0; }, q0 = fontes();
  clearInterval(limpar._imagem); function tem() { if (viu) return; viu = true; clearInterval(limpar._imagem); if (!conta[tipo]) { conta[tipo] = 1; salvar(); } player.classList.remove('sosom'); }
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(tem);
  limpar._imagem = setInterval(function () {
    if (video.videoWidth && fontes() > q0 + 2) return tem(); if (document.hidden || video.paused || video.seeking || player.classList.contains('sintonizando')) { antes = video.currentTime; return; }
    var d = video.currentTime - antes; antes = video.currentTime; if (d > 0 && d < 2) andou += d; if (andou < 3.6) return; clearInterval(limpar._imagem); if (!video.videoWidth || conta[tipo]) falta();
  }, 500);
}
/* em que ordem tentar: endereço que já funcionou, depois os demais; motor próprio ou o do aparelho */
/* o iPhone não toca .ts solto; os servidores que dão "usuario/senha/123.ts" também dão a versão em lista */
function emLista(u) { return u.replace(/^(https?:\/\/[^\/]+)\/(?:live\/)?([^\/?#]+)\/([^\/?#]+)\/(\d+)(?:\.ts)?$/i, '$1/live/$2/$3/$4.m3u8'); }
function finalDo(u) { return ((u.split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '').toLowerCase(); }
function embrulhar(u) { return 'data:application/vnd.apple.mpegurl;base64,' + btoa('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=3000000\n' + encodeURI(decodificar(u)) + '\n'); }
function decodificar(u) { try { return decodeURI(u); } catch (e) { return u; } }
function pelaPonte(u) { var p = guardado.ponte; return p.u + '/' + p.s + '/' + btoa(unescape(encodeURIComponent(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '/' + ((u.split(/[?#]/)[0].split('/').pop() || '').replace(/[^\w.\-]/g, '').slice(-40) || 'canal'); }
function rotasDaPonte(u, temHls) {
  var fim = finalDo(u), mse = !!(window.MediaSource || window.ManagedMediaSource), p = pelaPonte(u), r = [];
  if (/^(mp4|m4v|webm|mov|mp3|aac|m4a|ogg)$/.test(fim)) return [[p, 'n', 12000, u]];
  if (/^(ts|flv|mpegts)$/.test(fim)) { if (mse) r.push([p, 't', 10000, u]); if (emLista(u) !== u) r.push([pelaPonte(emLista(u)), temHls ? 'h' : 'n', 10000, u]); return r; }
  if (apple) r.push([p, 'n', 12000, u]); else { if (temHls) r.push([p, 'h', 12000, u]); if (nativoHls || !temHls) r.push([p, 'n', 8000, u]); }
  if (!/^m3u8?$/.test(fim) && mse && !apple) r.push([p, 't', 8000, u]);
  return r;
}
function roteiro(c) {
  if (soPluto(c) || semHevc(c)) return [];
  var s = guardado.sabe[c.i], us = enderecos(c), r = [], temHls = Hls && Hls.isSupported();
  if (s && s[1] && apple && ehHevc(c, s[2])) s = null;
  if (s && s[1] && us.indexOf(s[2]) > 0) { us.splice(us.indexOf(s[2]), 1); us.unshift(s[2]); }
  else if (!(s && s[1]) && guardado.dev[c.i] && us.indexOf(guardado.dev[c.i][2]) > 0 && !(apple && ehHevc(c, guardado.dev[c.i][2]))) { s = guardado.dev[c.i][2]; us.splice(us.indexOf(s), 1); us.unshift(s); s = null; }
  us.forEach(function (u) {
    if (semCadeado(u)) {
      if (apple) u = emLista(u);
      if (guardado.ponte && guardado.atalho !== 1) { r = r.concat(rotasDaPonte(u, temHls)); if (!guardado.misto) return; }
      /* muitos servidores também atendem com cadeado: tenta o mesmo endereço em https primeiro */
      if (naTV) r.push([u, 'n']);
      if (/^http:\/\/[^\/:]*[a-z][^\/:]*(:80)?\//i.test(u)) { var seguro = 'https:' + u.slice(5).replace(/^(\/\/[^\/:]+):80\//, '$1/'); if (temHls) r.push([seguro, 'h', 8000]); if (nativoHls || !temHls) r.push([seguro, 'n', 6000]); }
      if (apple && guardado.atalho !== 0) { if (/^(m3u8?|)$/.test(finalDo(u))) r.push([embrulhar(u), 'n', 8000, u]); r.push([u, 'n', 3500]); }
      if (guardado.ponte && !guardado.misto) r = r.concat(rotasDaPonte(u, temHls));
      if (!guardado.misto) return;
    }
    if (apple && emLista(u) !== u) r.push([emLista(u), 'n', 8000, u]);
    var fim = (u.split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '', mse = !!(window.MediaSource || window.ManagedMediaSource);
    if (/^(mp4|m4v|webm|mov|mp3|aac|m4a|ogg)$/i.test(fim)) { r.push([u, 'n']); return; }
    if (/^(ts|flv|mpegts)$/i.test(fim)) { if (mse) r.push([u, 't']); r.push([u, 'n']); return; }
    if (/\.mpd(\?|$)/.test(u)) { if (window.MediaSource || window.ManagedMediaSource) r.push([u, 'd']); return; }
    var ms = []; if (temHls) ms.push('h'); if (nativoHls || !temHls) ms.push('n');
    if (ms.length > 1 && (apple || naTV || c.e === 1) && !(apple && (prefereH[u] || ehHevc(c, u)))) ms.reverse();
    if (s && s[1] && s[2] === u && !prefereH[u] && ms.indexOf(s[3]) > 0) ms.reverse();
    if (!/^m3u8?$/i.test(fim) && mse) ms.push('t');
    ms.forEach(function (m) { r.push([u, m]); });
  });
  /* importado em https que o servidor não deixa tocar em outro site: a ponte também resolve */
  if (guardado.ponte && c.m && !apple) us.forEach(function (u) { if (u.slice(0, 6) === 'https:' && !/\.mpd$/.test(u)) r = r.concat(rotasDaPonte(u, temHls).slice(0, 1)); });
  /* o que já deu certo neste aparelho vai na frente */
  if (s && s[1] && !(prefereH[s[2]] && s[3] === 'n')) for (var i = 1; i < r.length; i++) if (r[i][0] === s[2] && r[i][1] === s[3]) { r.unshift(r.splice(i, 1)[0]); break; }
  var boas = r.filter(function (x) { return !viaSemImagem(c, x); }); return (boas.length ? boas : r).slice(0, 10);
}
/* alguns canais trazem legenda automática dentro do sinal. O navegador desenhava por conta própria, e ela ficava presa na tela quando o canal mudava */
function semLegenda() { var l = video.textTracks, i; for (i = 0; l && i < l.length; i++) if (l[i].mode !== 'disabled') l[i].mode = 'disabled'; }
if (video.textTracks && video.textTracks.addEventListener) ['addtrack', 'change'].forEach(function (t) { video.textTracks.addEventListener(t, semLegenda); });
function limpar() {
  semLegenda();
  clearTimeout(relogio); clearInterval(limpar._vigia); clearInterval(limpar._imagem); tentativa = null; player.classList.remove('sosom');
  if (hls) { hls.destroy(); hls = null; }
  if (dash) { try { dash.reset(); } catch (e) {} dash = null; }
  if (mpg) { try { mpg.destroy(); } catch (e) {} mpg = null; }
  video.onplaying = video.onerror = video.ontimeupdate = null;
  if (video.getAttribute('src')) { video.removeAttribute('src'); video.load(); }
}
var atalhoFalhou = false;
function tentar(lista, k, minha) {
  if (minha !== vez) return;
  limpar(); if (!k) { tentar._desde = Date.now(); atalhoFalhou = false; }
  if (k >= lista.length) { if (idPluto(atual) && !apple && !naTV) guardado.pluto = 0; return semSinal(); }
  var url = lista[k][0], motor = lista[k][1], tocou = false, acabou = false;
  if (k && url !== lista[k - 1][0]) $('#sintonia .aviso').textContent = 'Procurando outro sinal de ' + atual.n;
  /* pular: o servidor recusou ou não respondeu, então trocar de motor no mesmo endereço não adianta */
  function proxima(pular) { if (acabou || minha !== vez) return; acabou = true; if (url.slice(0, 5) === 'data:' && !tocou) { atalhoFalhou = true; if (guardado.atalho === undefined && (guardado.atalhoF = (guardado.atalhoF || 0) + 1) >= 6) guardado.atalho = 0; salvar(); } var j = k + 1; while (pular === true && j < lista.length && lista[j][0] === url) j++; if (Date.now() - tentar._desde > (tv ? 15000 : 26000)) j = lista.length; setTimeout(function () { tentar(lista, j, minha); }, 0); }
  function deuCerto() {
    if (tocou || minha !== vez) return; tocou = true; clearTimeout(relogio);
    player.classList.remove('sintonizando', 'semsinal'); mostrarControles(); var sumido = !visivel(atual); if (tv) tvTocou(); else { delete guardado.quedas[atual.i]; delete guardado.dev[atual.i]; }
    if (/jmp2\.uk\/plu-/.test(url)) guardado.pluto = 1;
    if (apple && url.slice(0, 5) === 'data:') guardado.atalho = 1; else if (apple && atalhoFalhou && guardado.atalho !== 1 && guardado.ponte && url.indexOf(guardado.ponte.u) === 0) guardado.atalho = 0;
    guardado.sabe[atual.i] = [Date.now(), 1, url, motor]; guardado.rec = [atual.i].concat(guardado.rec.filter(function (i) { return i !== atual.i; })).slice(0, 16); sujo = true; salvar(); if (sumido) mudouNoAr(atual);
    vigiar(function () { if (minha === vez) { tentar(lista, k, minha); player.classList.add('sintonizando'); $('#sintonia .aviso').textContent = 'O sinal caiu. Reconectando'; } });
    vigiarImagem(motor, function () { if (minha === vez) pretou(); });
  }
  /* só som: tenta os outros caminhos; rádio e canal de música ficam com o logo na tela */
  function pretou() {
    if (aceitaSom) return player.classList.add('sosom'); var c = atual; anotarSemImagem(c, url, motor); var resta = lista.slice(k + 1).concat(lista.slice(0, k)).filter(function (x) { return !viaSemImagem(c, x); });
    acabou = true; if (resta.length) { player.classList.add('sintonizando'); $('#sintonia .aviso').textContent = 'Procurando a imagem de ' + c.n; return tentar(resta, 0, minha); }
    if (c.g.indexOf(5) >= 0) { aceitaSom = true; if (guardado.semImg) delete guardado.semImg[c.i]; player.classList.add('sosom'); guardado.sabe[c.i] = [Date.now(), 1, url, motor]; return salvar(); }
    limpar(); semSinal(); if (!tv) $('#sintonia .aviso').textContent = c.n + ' está só com som agora, sem imagem.';
  }
  tentar._pretou = function () { if (minha === vez && tocou) pretou(); };
  tentativa = { url: url, motor: motor };
  relogio = setTimeout(function () { if (!tocou) proxima(); }, lista[k][2] || (tv ? k ? 6000 : 9000 : k ? 7000 : 10000));
  video.onplaying = function () { if (video.videoWidth || video.currentTime > 0) deuCerto(); };
  video.ontimeupdate = function () { if (video.currentTime > .05 && !video.paused) deuCerto(); };
  video.volume = guardado.vol; video.muted = guardado.mudo;
  if (motor === 'h') {
    var quedas = 0;
    hls = new Hls({ enableWorker: !naTV || !/Tizen [345]/.test(UA), capLevelToPlayerSize: true, liveSyncDurationCount: 3, liveMaxLatencyDurationCount: 12, maxBufferLength: naTV ? 20 : 30, backBufferLength: 20,
      abrEwmaDefaultEstimate: 2500000, manifestLoadingTimeOut: 6000, manifestLoadingMaxRetry: 0, levelLoadingTimeOut: 8000, fragLoadingTimeOut: 15000, startFragPrefetch: true, enableCEA708Captions: false, enableWebVTT: false, enableIMSC1: false });
    hls.on(Hls.Events.MANIFEST_PARSED, function () { tocar(); });
    hls.on(Hls.Events.ERROR, function (_, d) {
      if (!d.fatal || minha !== vez) return;
      if (tocou && d.type === Hls.ErrorTypes.NETWORK_ERROR && quedas++ < 4) return void setTimeout(function () { if (minha === vez && hls) hls.startLoad(); }, 900 * quedas);
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && quedas++ < 2) return hls.recoverMediaError();
      if (tocou) { tocou = false; acabou = false; player.classList.add('sintonizando'); }
      proxima((d.response && d.response.code >= 400) || /TimeOut/.test(d.details));
    });
    hls.loadSource(url); hls.attachMedia(video);
  } else if (motor === 'd') {
    biblioteca('dash.min.js').then(function () {
      if (minha !== vez || acabou) return;
      dash = window.dashjs.MediaPlayer().create(); dash.updateSettings({ debug: { logLevel: 0 } });
      dash.on('error', function () { if (tocou) { tocou = false; acabou = false; player.classList.add('sintonizando'); } proxima(true); });
      dash.initialize(video, url, false); tocar();
    }, function () { proxima(true); });
  } else if (motor === 't') {
    biblioteca('mpegts.min.js').then(function () {
      if (minha !== vez || acabou) return;
      if (!window.mpegts || !window.mpegts.isSupported()) return proxima();
      window.mpegts.LoggingControl.enableAll = false;
      mpg = window.mpegts.createPlayer({ type: /\.flv(\?|$)/i.test(url) ? 'flv' : 'mpegts', isLive: true, url: url, cors: true }, { lazyLoad: false, enableStashBuffer: true });
      mpg.on(window.mpegts.Events.ERROR, function () { if (tocou) { tocou = false; acabou = false; player.classList.add('sintonizando'); } proxima(); });
      mpg.attachMediaElement(video); mpg.load(); tocar();
    }, function () { proxima(); });
  } else {
    video.onerror = function () { if (tocou) { tocou = false; acabou = false; player.classList.add('sintonizando'); } proxima(); };
    video.src = url; tocar();
  }
}
function tocar() {
  var p = video.play(); if (!p || !p.catch) return;
  p.catch(function (e) { if (e && e.name === 'NotAllowedError') { clearTimeout(relogio); player.classList.add('sintonizando');
    $('#sintonia .aviso').textContent = atual.n; $('#sintonia .acoes').innerHTML = '<button class="botao forte" data-faz="tocar"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500z"/></svg>Assistir</button>'; focar($('#sintonia .acoes button'), true); } });
}
/* se a imagem congelar por 12 segundos, reconecta sozinho */
function vigiar(cair) {
  var antes = -1, parado = 0; clearInterval(limpar._vigia);
  limpar._vigia = setInterval(function () {
    if (video.paused || document.hidden) { parado = 0; return; }
    if (video.currentTime === antes) { if (++parado >= 6) { clearInterval(limpar._vigia); cair(); } } else parado = 0;
    antes = video.currentTime;
  }, 2000);
}
function semSinal() {
  if (tv) return tvFalhou();
  if (idPluto(atual) && !naTV) return abrirPluto();
  if (semHevc(atual)) {
    player.classList.remove('sintonizando'); player.classList.add('semsinal'); $('#sintonia .aviso').textContent = atual.n + ' usa um formato de vídeo (HEVC) que este aparelho não toca. Na TV ele toca.';
    $('#sintonia .acoes').innerHTML = '<button class="botao forte" data-faz="proximo">Próximo canal</button>'; mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes button'), true); return;
  }
  var solto = atual.u.filter(function (u) { return u.slice(0, 5) === 'http:'; })[0];
  if (solto && location.protocol === 'https:' && !guardado.misto && guardado.atalho !== 1) return abrirFora(solto);
  /* sem internet nenhum canal leva a culpa */
  var caiu = atual; temInternet().then(function (tem) {
    if (!tem) { if (atual === caiu && player.classList.contains('semsinal')) $('#sintonia .aviso').textContent = 'Sem internet agora. Seus canais continuam aqui.'; return; }
    guardado.sabe[caiu.i] = [Date.now(), 0]; guardado.quedas[caiu.i] = (guardado.quedas[caiu.i] || 0) + 1; salvar(); mudouNoAr(caiu);
  });
  player.classList.remove('sintonizando'); player.classList.add('semsinal');
  $('#sintonia .aviso').textContent = atual.n + ' está sem sinal agora.' + (atual.e === 2 && atual.o ? ' Pode ser um canal liberado só em outro país.' : '');
  $('#sintonia .acoes').innerHTML = '<button class="botao forte" data-faz="proximo"><svg viewBox="0 0 24 24"><path d="M6 6v12l9-6zM17.500 6v12"/></svg>Próximo canal</button><button class="botao leve" data-faz="denovo">Tentar de novo</button>';
  mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes button'), true);
}
/* só Chrome, Edge e parecidos no computador têm a opção de liberar */
function podeLiberar() { return location.protocol === 'https:' && !naTV && !!window.chrome && !/Android|Mobile/.test(UA); }
/* canais sem conexão segura: o navegador não toca dentro de um site seguro, então o link abre direto no aparelho */
function abrirPluto() {
  player.classList.remove('sintonizando'); player.classList.add('semsinal', 'fora'); salvar(); sujo = true;
  $('#sintonia .aviso').textContent = atual.n + ' é da Pluto TV, que não deixa este navegador tocar aqui dentro. No site dela é de graça e sem cadastro.';
  $('#sintonia .acoes').innerHTML = '<a class="botao forte" target="_blank" rel="noopener" href="https://pluto.tv/' + (!atual.o || atual.m ? 'br/' : '') + 'live-tv/' + idPluto(atual) + '"><svg viewBox="0 0 24 24"><path d="M13 5h6v6M19 5l-8.500 8.500M10 6H5v13h13v-5" fill="none"/></svg>Abrir na Pluto TV</a><button class="botao leve" data-faz="proximo">Próximo canal</button>';
  mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes .botao'), true);
}
function abrirFora(u) {
  var href = /Android/.test(UA) && !naTV ? 'intent:' + u.slice(5) + '#Intent;scheme=http;action=android.intent.action.VIEW;type=application/x-mpegURL;S.browser_fallback_url=' + encodeURIComponent(u) + ';end' : u;
  player.classList.remove('sintonizando'); player.classList.add('semsinal', 'fora');
  $('#sintonia .aviso').textContent = naTV ? atual.n + ' transmite sem conexão segura, e o navegador da TV não toca.' : podeLiberar() && !guardado.ponte ? 'Este canal transmite sem conexão segura. Para tocar aqui, libere uma vez no navegador e pronto: vale para todos.' :
    (guardado.ponte ? atual.n + ' não respondeu nem pela ponte. O servidor pode estar fora do ar ou recusar a ponte.' : 'Este link é http, e o navegador do celular não toca http aqui dentro. Com uma ponte sua, toca.');
  var pc = podeLiberar() && !guardado.ponte, semPonte = !pc && !naTV && !guardado.ponte;
  if (guardado.ponte) { guardado.sabe[atual.i] = [Date.now(), 0]; sujo = true; salvar(); }
  $('#sintonia .acoes').innerHTML = (semPonte ? '<button class="botao forte" data-faz="ponte"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500z"/></svg>Tocar aqui</button>' : '') + (pc ? '<button class="botao forte" data-faz="liberar"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500z"/></svg>Tocar aqui</button>' : '') + (naTV ? '' : '<a class="botao ' + (pc || semPonte ? 'leve' : 'forte') + '" target="_blank" rel="noreferrer noopener" href="' + esc(href) + '"><svg viewBox="0 0 24 24"><path d="M13 5h6v6M19 5l-8.500 8.500M10 6H5v13h13v-5" fill="none"/></svg>Abrir fora</a>' + (semPonte ? '' : '<button class="botao leve" data-copia="' + esc(u) + '">Copiar link</button>')) + (semPonte ? '' : '<button class="botao leve" data-faz="proximo">Próximo canal</button>');
  mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes .botao'), true);
}
function zapear(d) {
  if (tv) return atual && tvZap(d);
  if (!contexto || !atual) return; var l = contexto.canais, i = l.indexOf(atual), n = l.length;
  for (var k = 1; k <= n; k++) { var c = l[(i + d * k + n * k) % n]; if (secao(c) < 2 && !falhouHaPouco(c.i) || k === n) break; }
  var mini = player.classList.contains('mini'); sintonizar(c, contexto);
  if (mini) modo('mini'); else enderecar('#ver/' + encodeURIComponent(c.i), false);
}
function surpresa() { var l = brasil.filter(function (c) { return !c.e && !falhouHaPouco(c.i) && !semHevc(c) && c !== atual; }); abrir(l[Math.floor(Math.random() * l.length)], { titulo: 'Brasil', canais: l }); }
function fechar() { if (player._veio) { player._veio = false; history.back(); } else ir(antesDoPlayer); }
function desligar() { vez++; limpar(); atual = null; player.hidden = true; player.classList.remove('mini', 'sintonizando', 'semsinal'); corpo.classList.remove('min', 'semcursor'); document.title = 'Fêstiflix'; previa(); if (viva && corpo.classList.contains('teclado')) focar(viva._foco); }
function favoritar(id) {
  var i = guardado.fav.indexOf(id), entrou = i < 0; if (entrou) guardado.fav.unshift(id); else guardado.fav.splice(i, 1);
  sujo = true; salvar(); mexeuPerfil(15000); if (atual && atual.i === id) player.classList.toggle('favorito', entrou);
  $$('.canal').forEach(function (b) { if (b.dataset.i === id) b.classList.toggle('fav', entrou); });
  recado(entrou ? 'Guardado nos favoritos' : 'Tirado dos favoritos');
}
function pausar() { if (player.classList.contains('semsinal')) return; if (video.paused) { voltarAoVivo(); tocar(); } else video.pause(); }
function voltarAoVivo() { try { var b = video.seekable; if (b.length && b.end(b.length - 1) - video.currentTime > 25 && isFinite(b.end(b.length - 1))) video.currentTime = hls && hls.liveSyncPosition || b.end(b.length - 1) - 6; } catch (e) {} }
function volume(v, mudo) { guardado.vol = v; guardado.mudo = mudo; video.volume = v; video.muted = mudo; $('#volume').value = mudo ? 0 : v; var vt = $('.voltv'); if (vt) vt.value = mudo ? 0 : v; player.classList.toggle('calado', mudo || !v); salvar(); }
function ondeAbrir() { return cheia() && !player.hidden ? player : corpo; }
function cheia() { return document.fullscreenElement || document.webkitFullscreenElement; }
function deitar() { try { if (screen.orientation && screen.orientation.lock && 'ontouchstart' in window) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }
function telaCheia() {
  if (tv) return tvTrocaCheia();
  if (cheia()) return sairDaTelaCheia();
  var pedir = player.requestFullscreen || player.webkitRequestFullscreen;
  if (pedir) { var p = pedir.call(player); if (p && p.then) p.then(deitar, function () {}); else deitar(); }
  else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
}
function sairDaTelaCheia() { if (cheia()) { var s = document.exitFullscreen || document.webkitExitFullscreen; var p = s.call(document); if (p && p.catch) p.catch(function () {}); } }
function qualidade() {
  if (!hls || !hls.levels || hls.levels.length < 2) return recado(hls ? 'Este canal só tem uma qualidade' : 'A qualidade é automática neste aparelho');
  var vistos = {}, op = [[-1, 'Automática', hls.autoLevelEnabled && hls.levels[hls.currentLevel] ? hls.levels[hls.currentLevel].height + 'p agora' : '']];
  hls.levels.map(function (l, i) { return [i, l.height ? l.height + 'p' : Math.round(l.bitrate / 1000) + ' kbps', (l.bitrate / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' Mb/s', l.height || l.bitrate]; })
    .sort(function (a, b) { return b[3] - a[3]; }).forEach(function (o) { if (!vistos[o[1]]) { vistos[o[1]] = 1; op.push(o); } });
  escolher('Qualidade', op, hls.autoLevelEnabled ? -1 : hls.currentLevel, function (k) { if (!hls) return; hls.config.capLevelToPlayerSize = k < 0; if (k >= 0) hls.autoLevelCapping = -1; hls.nextLevel = k; });
}
var somem;
function mostrarControles() {
  if (player.classList.contains('mini')) return;
  player.classList.add('mostra'); corpo.classList.remove('semcursor'); clearTimeout(somem);
  somem = setTimeout(function () { if (video.paused || player.classList.contains('sintonizando') || player.classList.contains('semsinal')) { if (!player.classList.contains('semsinal')) mostrarControles(); return; } esconderControles(); }, 3600);
}
function esconderControles() { player.classList.remove('mostra'); if (!emPe()) corpo.classList.add('semcursor'); if ($('#controles').contains(document.activeElement)) document.activeElement.blur(); }
function emPe() { return window.matchMedia('(max-width:760px) and (orientation:portrait)').matches; }
video.onpause = function () { player.classList.add('parado'); if (!player.classList.contains('sintonizando')) mostrarControles(); };
video.onplay = function () { player.classList.remove('parado'); };

/* ---------- lista de canais ao lado do vídeo (só desenha o que aparece) ---------- */
var rolo = $('.rolo'), trilho = $('.trilho'), alturaLinha = 64, desenhado = '', linhasG = [];
function linhaDe(c) { for (var i = 0; i < linhasG.length; i++) if (linhasG[i] === c || (linhasG[i]._gp && gruposV[linhasG[i]._gp].l.indexOf(c.i) >= 0)) return i; return -1; }
function desenharGuia(centrar) {
  if (!contexto) return;
  alturaLinha = window.innerWidth >= 1700 ? 80 : cel ? 70 : 64; $('#guia h3').textContent = contexto.titulo;
  linhasG = juntar(contexto.canais.filter(function (c) { return c === atual || visivel(c); })); trilho.style.height = linhasG.length * alturaLinha + 20 + 'px'; desenhado = '';
  if (centrar) rolo.scrollTop = Math.max(0, linhaDe(atual) * alturaLinha - (emPe() ? 0 : rolo.clientHeight / 2 - alturaLinha / 2));
  pintarGuia();
}
function pintarGuia() {
  if (!contexto || player.hidden) return;
  var a = Math.max(0, Math.floor(rolo.scrollTop / alturaLinha) - 6), b = Math.min(linhasG.length, a + Math.ceil((rolo.clientHeight || 700) / alturaLinha) + 12), chave = a + '-' + b + atual.i;
  if (chave === desenhado) return; desenhado = chave;
  var foco = trilho.contains(document.activeElement) ? document.activeElement.dataset.n : null, h = '';
  var eu = linhaDe(atual); for (var i = a; i < b; i++) { var c = linhasG[i];
    h += '<button class="linha' + (i === eu ? ' agora' : '') + (c._gp ? '' : falhouHaPouco(c.i) || (c.e === 5 && !tocouAqui(c)) ? ' falhou' : '') + '" data-n="' + i + '" style="top:' + i * alturaLinha + 'px"><span class="vidro' + fundoDe(c) + '"' + estiloDe(c) + '>' + (c.l || c.lg ? marca(c) : '<b>' + esc(c.n.slice(0, 3)) + '</b>') + '</span><span class="nome">' + esc(i === eu ? atual.n : c.n) + (c._gp ? '<em>' + opcoesDe(c) + '</em>' : cel && !c.o && passando(c) ? '<em>' + esc(passando(c).t) + '</em>' : '') + '</span></button>'; }
  trilho.innerHTML = h; if (foco !== null) { var f = $('[data-n="' + foco + '"]', trilho); if (f) f.focus(); }
}
rolo.addEventListener('scroll', function () { requestAnimationFrame(pintarGuia); }, { passive: true });
window.addEventListener('resize', function () { if (atual) desenharGuia(false); });
function guia(abre) {
  player.classList.toggle('guiado', abre); if (abre) { desenharGuia(true); if (corpo.classList.contains('teclado')) focarLinha(linhaDe(atual)); }
  else if (corpo.classList.contains('teclado') && document.activeElement) document.activeElement.blur();
}
function focarLinha(i) {
  if (i < 0 || i >= linhasG.length) return;
  rolo.scrollTop = i * alturaLinha - rolo.clientHeight / 2 + alturaLinha / 2; pintarGuia(); var b = $('[data-n="' + i + '"]', trilho); if (b) focar(b, true);
}

/* ---------- escolhas e recados ---------- */
var folha = $('#escolha'), aoEscolher = null, focoAntes = null;
function escolher(titulo, opcoes, atualK, cb, icone) {
  focoAntes = document.activeElement; aoEscolher = function (i) { cb(opcoes[i][0]); };
  $('h3', folha).textContent = titulo; $('.opcoes', folha).classList.remove('numeros');
  $('.opcoes', folha).innerHTML = opcoes.map(function (o, i) { return '<button data-op="' + i + '"' + (o[0] === atualK ? ' class="sim"' : '') + '>' + (icone ? icone(o[0]) || '<span class="band"></span>' : '') + esc(o[1]) + (o[2] ? '<i>' + esc(typeof o[2] === 'number' ? o[2].toLocaleString('pt-BR') : o[2]) + '</i>' : '') + '</button>'; }).join('');
  ondeAbrir().appendChild(folha);
  folha.hidden = false; if (corpo.classList.contains('teclado')) focar($('.sim', folha) || $('.opcoes button', folha), true);
}
function fecharEscolha() { folha.hidden = true; if (focoAntes && document.contains(focoAntes) && corpo.classList.contains('teclado')) focoAntes.focus(); }
function fecharRecado() { clearTimeout(tRecado); $('#recado').classList.remove('sim'); }
var tRecado; function recado(t, tempo) { if (tv) return tvNota(t); var r = $('#recado'); ondeAbrir().appendChild(r); r.textContent = t; clearTimeout(tRecado); setTimeout(function () { r.classList.add('sim'); }, 20); tRecado = setTimeout(function () { r.classList.remove('sim'); }, tempo || 2200); }

/* ---------- capa ao vivo: o canal passa sem som atrás do título ---------- */
var hlsPrevia = null, tPrevia, vezPrevia = 0;
function palcoPrevia() {
  var i = vistas.inicio, c = i && ($('.vitrine .ativa', i)); previa._palco = c; if (!c || !c.classList.contains('aovivo') || (cel && !c.classList.contains('logo')) || $('video', c)) return c;
  var v = document.createElement('video'); v.muted = true; ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); }); v.tabIndex = -1; $('.tela', c).appendChild(v); return c;
}
function pararPrevia() {
  vezPrevia++; clearTimeout(tPrevia); if (hlsPrevia) { hlsPrevia.destroy(); hlsPrevia = null; }
  var c = previa._palco, v = c && $('video', c); if (!v) return; c.classList.remove('passando'); v.onplaying = null; if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); }
}
function podePrevia() {
  var r = navigator.connection || {}, c = previa.canal;
  return !naTV && c && (!c.e || (c.e === 1 && apple)) && !falhouHaPouco(c.i) && viva === vistas.inicio && player.hidden && !document.hidden && !r.saveData && r.type !== 'cellular' && !/2g|3g/.test(r.effectiveType || '') &&
    !window.matchMedia('(prefers-reduced-motion:reduce)').matches && vistas.inicio.scrollTop < window.innerHeight * .5;
}
function previa() {
  pararPrevia(); var minha = vezPrevia;
  tPrevia = setTimeout(function () {
    if (!podePrevia()) return;
    if (previa.canal.st && !(previa.canal._quando && Date.now() - previa.canal._quando < 45000)) { renovarLinks(previa.canal).then(function (r) { if (r && minha === vezPrevia) previa(); }); return; }
    var capa = palcoPrevia(), v = capa && $('video', capa), c = previa.canal, s = guardado.sabe[c.i], u = s && s[1] && c.u.indexOf(s[2]) >= 0 && !(apple && ehHevc(c, s[2])) ? s[2] : enderecos(c)[0]; if (!v || (apple && ehHevc(c, u))) return;
    v.muted = true; v.onplaying = function () { function mostra() { if (minha === vezPrevia) capa.classList.add('passando'); } if (v.requestVideoFrameCallback && guardado.conta && guardado.conta[apple && nativoHls ? 'n' : 'm']) v.requestVideoFrameCallback(mostra); else if (v.videoWidth) mostra(); else setTimeout(function () { if (v.videoWidth) mostra(); }, 2500); };
    var toca = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (apple && nativoHls) { v.src = u; toca(); return; }
    carregarHls().then(function () {
      if (minha !== vezPrevia || !podePrevia() || !Hls || !Hls.isSupported()) return;
      hlsPrevia = new Hls({ maxBufferLength: 8, maxMaxBufferLength: 12, backBufferLength: 0, startLevel: 0, manifestLoadingTimeOut: 6000, manifestLoadingMaxRetry: 0, enableCEA708Captions: false, enableWebVTT: false, enableIMSC1: false });
      hlsPrevia.on(Hls.Events.MANIFEST_PARSED, function (_, d) { var t = -1; d.levels.forEach(function (l, i) { if (!l.height || l.height <= 720) t = Math.max(t, i); }); hlsPrevia.autoLevelCapping = t; toca(); });
      hlsPrevia.on(Hls.Events.ERROR, function (_, d) { if (d.fatal && minha === vezPrevia) pararPrevia(); });
      hlsPrevia.loadSource(u); hlsPrevia.attachMedia(v);
    });
  }, 700);
}
document.addEventListener('visibilitychange', function () { if (document.hidden) pararPrevia(); else previa(); });

/* ---------- toques e cliques ---------- */
var FAZ = { fechar: fechar, abrir: function () { abrirDoMini(); }, desligar: desligar, pausar: pausar, tocar: function () { player.classList.add('sintonizando'); $('#sintonia .acoes').innerHTML = ''; sintonizar(atual, contexto); },
  anterior: function () { zapear(-1); }, proximo: function () { zapear(1); }, denovo: function () { delete guardado.sabe[atual.i]; sintonizar(atual, contexto); }, mudo: function () { volume(guardado.vol || 1, !guardado.mudo); },
  favoritar: function () { favoritar(atual.i); }, semdica: function () { guardado.semDica = 1; salvar(); var e = $('.dica'); if (e) e.parentNode.removeChild(e); }, semPC: function () { guardado.semPC = 1; salvar(); var d = $('.dicapc'); if (d) d.parentNode.removeChild(d); }, tv: entrarTV, qualidade: qualidade, lista: function () { guia(!player.classList.contains('guiado')); }, telacheia: telaCheia, surpresa: surpresa, meucodigo: meuCodigo, guiatv: function () { entrarTV(); setTimeout(function () { if (tv && !tv.guia) tvGuia(true); }, 700); },
  todosbusca: function () { var b = $('.vertodos', vistas.buscar), f = b && b.parentNode, l = f && f._todos, g; if (!l) return; g = document.createElement('div'); g.className = 'grade canais'; g.dataset.lista = f.dataset.lista; if (f.parentNode.classList.contains('trilhos')) f = f.parentNode; f.parentNode.replaceChild(g, f); encherGrade(g, l, function (c) { return htmlFicha(c, true); }, vistas.buscar); if (corpo.classList.contains('teclado')) focar(g.children[Math.min(29, g.children.length - 1)]); },
  pip: function () { if (document.pictureInPictureElement) document.exitPictureInPicture(); else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(function () { recado('A janela flutuante não abriu'); }); else if (video.webkitSetPresentationMode) video.webkitSetPresentationMode('picture-in-picture'); },
  airplay: function () { video.webkitShowPlaybackTargetPicker(); }, atras: function () { if (history.length > 1) history.back(); else ir('inicio'); }, atualizar: function () { recado('Atualizando', 2500); pediuVersao = Date.now(); atualizar(); }, liberar: comoLiberar, ponte: folhaPonte, tutorial: function () { verTuto(); }, tutoInstalar: function () { verTuto('instalar'); }, baixarWindows: function () { baixarE('Windows'); }, baixarMac: function () { baixarE('Mac'); }, tutoTV: function () { verTuto('tv'); }, semimagem: function () { if (tentar._pretou) { aceitaSom = false; tentar._pretou(); } } };
/* baixa e mostra como abrir */
function baixarE(qual) { baixarPC(qual); verTuto('instalar', qual); }
function verTuto(so, baixou) { tutorial(so, baixou).catch(function () { recado('Não carregou. Confira a internet'); }); }
function abrirDoMini() { player._veio = true; modo('cheio'); enderecar('#ver/' + encodeURIComponent(atual.i), true); }
var segurou = false;
document.addEventListener('click', function (e) {
  if (segurou) { segurou = false; e.preventDefault(); return; }
  var b = e.target.closest('button,a'), d = b && b.dataset;
  if (!folha.hidden) { if (d && d.op) { var f = aoEscolher; fecharEscolha(); f(+d.op); } else if (d && d.imp) acaoImportar(d.imp, d, b); else if (d && d.cine && window.Cinema) window.Cinema.clique(d.cine, d, b); else if (d && d.copia) copiar(d.copia, 'Código copiado'); else if (!e.target.closest('.folha')) fecharEscolha(); return; }
  if (tv && !(d && d.faz)) return tvClique(e, d);
  if (b && b.classList.contains('marca')) { e.preventDefault(); return ir('inicio'); }
  if (!b) {
    if (player.classList.contains('mini') && e.target.closest('#tela')) return abrirDoMini();
    if (e.target.closest('#tela')) { if (player.classList.contains('guiado')) return guia(false); if ('ontouchstart' in window && player.classList.contains('mostra') && !emPe()) return esconderControles(); if (!('ontouchstart' in window) && e.target === video) { clearTimeout(telaCheia._t); telaCheia._t = setTimeout(pausar, 230); } mostrarControles(); }
    return;
  }
  if (d.cine) { if (window.Cinema) window.Cinema.clique(d.cine, d, b); return; }
  if (d.copia) { var ok = function () { recado('Link copiado'); }, nao = function () { recado('Não deu para copiar'); }; if (navigator.clipboard) navigator.clipboard.writeText(d.copia).then(ok, nao); else nao(); return; }
  if (d.imp) return acaoImportar(d.imp, d, b);
  if (d.n) { var c = linhasG[+d.n], vaiG = function (c) { if (c !== atual) { sintonizar(c, contexto); enderecar('#ver/' + encodeURIComponent(c.i), false); } if (!emPe() && !naTV) guia(false); else if (naTV) guia(false); }; return c._gp ? perguntarQual(c._gp, vaiG) : vaiG(c); }
  if (d.num) { var cn = porId[d.num]; if (cn && cn !== atual) { sintonizar(cn, contexto); enderecar('#ver/' + encodeURIComponent(cn.i), false); } return; }
  if (d.gp) { if (viva) viva._foco = b; var lg = b.closest('[data-lista]'); return perguntarQual(d.gp, function (x) { abrir(x, lg && listas[lg.dataset.lista]); }); }
  if (d.i) { if (viva) viva._foco = b; var l = b.closest('[data-lista]'); return abrir(porId[d.i], l && listas[l.dataset.lista]); }
  if (d.l) { if (viva) viva._foco = b; return ir('idioma/' + d.l); }
  if (d.aparencia) return escolherTema(d.aparencia);
  if (d.selosfe) return trocarSelos(b); if (d.conf) return irParteC(d.conf);
  if (d.perfil) return d.perfil === 'semsenha' ? chegar('inicio') : tocarPerfil(d.perfil);
  if (d.casa !== undefined) return trocarCasa(/^\d+$/.test(d.casa) ? +d.casa : d.casa); if (d.pula) return pularC(d.pula);
  if (d.g || d.pais) return viva._filtrar(b);
  if (d.br) { abrirGrupo = +d.br; return ir('brasil'); }
  if (d.vai) { if (viva && vistas[d.vai] === viva) return rolar(viva, 'top', 0); return ir(d.vai); }
  if (d.faz === 'tv') return entrarTV(d.lingua);
  if (d.faz && FAZ[d.faz]) { FAZ[d.faz](); if (['desligar', 'fechar', 'abrir', 'favoritar', 'surpresa'].indexOf(d.faz) < 0 && !player.hidden && !player.classList.contains('mini')) mostrarControles(); }
});
video.addEventListener('dblclick', function () { clearTimeout(telaCheia._t); if (!naTV) telaCheia(); });
$('#volume').addEventListener('input', function () { volume(+this.value, false); mostrarControles(); });
player.addEventListener('mousemove', function () { mostrarControles(); });
document.addEventListener('contextmenu', function (e) { var b = e.target.closest('.canal[data-i]:not([data-gp])'); if (b) { e.preventDefault(); if (!segurou) favoritar(b.dataset.i); } });
/* celular: segurar o canal favorita; deslizar no vídeo troca de canal, puxar para baixo minimiza */
var toque = null, tSegura;
document.addEventListener('touchstart', function (e) { corpo.classList.remove('teclado'); segurou = false; clearTimeout(tSegura); var b = e.target.closest('.canal[data-i]:not([data-gp])'); if (b) tSegura = setTimeout(function () { segurou = true; favoritar(b.dataset.i); if (navigator.vibrate) navigator.vibrate(18); }, 520); }, { passive: true });
['touchmove', 'touchend', 'touchcancel'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(tSegura); }, { passive: true }); });
$('#tela').addEventListener('touchstart', function (e) { toque = e.touches.length === 1 && !e.target.closest('button,input') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('#tela').addEventListener('touchend', function (e) { if (!toque || player.classList.contains('mini')) return; var x = e.changedTouches[0].clientX - toque[0], y = e.changedTouches[0].clientY - toque[1]; toque = null;
  if (tv) return player.classList.contains('deitado') ? tvDeslize(y, -x) : tvDeslize(x, y);
  if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 1.6) zapear(x < 0 ? 1 : -1); else if (y > 80 && y > Math.abs(x) * 1.6) { if (cheia()) sairDaTelaCheia(); else fechar(); } }, { passive: true });

/* ---------- controle remoto e teclado ---------- */
var ultimoMouse = 0;
document.addEventListener('mousemove', function (e) { if (e.movementX || e.movementY || e.movementX === undefined) { if (Date.now() - ultimoMouse > 60) corpo.classList.remove('teclado'); ultimoMouse = Date.now(); } });
function focar(el, semRolar) {
  if (!el) return; corpo.classList.add('teclado');
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  if (viva && viva.contains(el)) viva._foco = el; if (semRolar) return;
  var f = el.closest('.fileira,.filtros,.vitrine,.blocos.muitos,.tiras'), s = focar._repete || naTV ? 'auto' : 'smooth';
  var vai = function (c, eixo, ate) { var o = { behavior: s }; o[eixo] = ate; try { c.scrollTo(o); } catch (e) { c[eixo === 'left' ? 'scrollLeft' : 'scrollTop'] = ate; } };
  if (f) vai(f, 'left', el.offsetLeft - f.clientWidth / 2 + el.offsetWidth / 2);
  /* fileira de filtros só puxa a tela quando está fora dela */
  var v = el.closest('.vista'), semPuxar = el.closest('.filtros') && (function (q) { return q.top > 0 && q.bottom < window.innerHeight; })(el.getBoundingClientRect()); if (v && !semPuxar) { var r = el.getBoundingClientRect(), rv = v.getBoundingClientRect(); vai(v, 'top', el.closest('.agora') ? 0 : v.scrollTop + r.top - rv.top - rv.height / 2 + r.height / 2); }
  var og = el.closest('.opsg'); if (og && og.scrollHeight > og.clientHeight + 4) { var re = el.getBoundingClientRect(), ro = og.getBoundingClientRect(); og.scrollTop += re.top - ro.top - ro.height / 2 + re.height / 2; }
  var o = el.closest('.opcoes'); if (o) o.scrollTop = el.offsetTop - o.clientHeight / 2;
}
function visiveis(raiz) { return $$('button:not(.seta),input:not([type=file]),textarea,summary,a.botao', raiz).filter(function (b) { return b.offsetParent !== null && !b.disabled && b.tabIndex >= 0; }); }
/* onde o controle começa numa tela: o botão principal, senão o primeiro item que não seja do cabeçalho */
function primeiro(v) {
  var r = v && $('.pg.ativa', v) || v; if (!r) return null; var p = $('.vitrine .ativa,.palco .botao.forte,.fichac .botao,input[type=search]', r); if (p && p.offsetParent !== null) return p;
  var l = visiveis(r); return l.filter(function (b) { return !b.closest('.alto,.cabeca'); })[0] || l[0] || null;
}
function vizinho(de, dir, itens) {
  var r = de.getBoundingClientRect(), cx = (r.left + r.right) / 2, melhor = null, nota = 1e9;
  itens.forEach(function (b) {
    if (b === de) return; var q = b.getBoundingClientRect(), n;
    if (dir === 'baixo' || dir === 'cima') { var dy = dir === 'baixo' ? q.top - r.bottom : r.top - q.bottom; if (dy < -10) return; var dx = Math.max(0, q.left - cx, cx - q.right); n = dy * 6 + dx + (dx ? 30 : 0); }
    else { var ex = dir === 'direita' ? q.left - r.right : r.left - q.right; if (ex < -10 || q.bottom < r.top + 6 || q.top > r.bottom - 6) return; n = ex; }
    if (n < nota) { nota = n; melhor = b; }
  });
  return melhor;
}
function mover(dir) {
  var a = document.activeElement;
  if (!folha.hidden) { var op = visiveis(folha), k = op.indexOf(a); return focar(op[Math.max(0, Math.min(op.length - 1, k + (dir === 'baixo' ? 1 : dir === 'cima' ? -1 : 0)))]); }
  if (!player.hidden && !player.classList.contains('mini')) return moverNoPlayer(dir, a);
  var menu = $('#menu');
  if (menu.contains(a) && a.tagName === 'BUTTON') {
    var emBaixo = window.innerWidth <= 760, itens = visiveis(menu), i = itens.indexOf(a);
    if (dir === (emBaixo ? 'cima' : 'direita')) return focar(viva._foco && viva.contains(viva._foco) ? viva._foco : visiveis(viva)[0]);
    if (dir === (emBaixo ? 'esquerda' : 'cima')) return focar(itens[Math.max(0, i - 1)], true);
    if (dir === (emBaixo ? 'direita' : 'baixo')) return focar(itens[Math.min(itens.length - 1, i + 1)], true);
    return;
  }
  if (!viva.contains(a)) { var alvo = viva._foco && viva.contains(viva._foco) ? viva._foco : visiveis(viva)[0]; return focar(alvo || $('#menu .aqui')); }
  var linha = a.closest('.fileira,.filtros,.vitrine');
  if (linha && linha._mais && dir === 'direita') { var resta = 0, px = a; while (resta < 6 && (px = px.nextElementSibling)) resta++; if (resta < 6) linha._mais(); }
  if (linha && (dir === 'direita' || dir === 'esquerda')) { var ir2 = dir === 'direita' ? a.nextElementSibling : a.previousElementSibling; if (ir2 && ir2.tagName === 'BUTTON') return focar(ir2); return dir === 'esquerda' ? focar($('#menu .aqui'), true) : null; }
  var v = vizinho(a, dir, visiveis(viva).filter(function (b) { return !linha || !linha.contains(b); }));
  if (v) {
    /* ao trocar de prateleira, prefere o primeiro bloco visível na mesma coluna. Nas abas do Início, a que está aberta */
    return focar(v.closest('.casaf') && $('.sim', v.parentNode) || v);
  }
  if (dir === 'esquerda') focar($('#menu .aqui'), true);
}
function moverNoPlayer(dir, a) {
  if (player.classList.contains('guiado')) {
    if (dir === 'direita' || dir === 'esquerda') return guia(false);
    var n = a.dataset && a.dataset.n !== undefined ? +a.dataset.n : linhaDe(atual); return focarLinha(n + (dir === 'baixo' ? 1 : -1));
  }
  var erro = $('#sintonia .acoes'), noErro = player.classList.contains('semsinal') || erro.children.length;
  if (noErro && (erro.contains(a) || dir === 'baixo') && (dir === 'esquerda' || dir === 'direita' || !erro.contains(a))) { var bs = visiveis(erro), j = bs.indexOf(a); return focar(bs[Math.max(0, Math.min(bs.length - 1, j + (dir === 'direita' ? 1 : dir === 'esquerda' ? -1 : 1)))], true); }
  var ct = $('#controles'), dentro = ct.contains(a);
  if (!dentro) { if (dir === 'cima') return zapear(-1); if (dir === 'baixo') return zapear(1); if (dir === 'esquerda') return guia(true); mostrarControles(); return focar($('.grande', ct), true); }
  mostrarControles(); if (a.id === 'volume' && (dir === 'esquerda' || dir === 'direita')) return volume(Math.max(0, Math.min(1, guardado.vol + (dir === 'direita' ? .06 : -.06))), false);
  var v = vizinho(a, dir, visiveis(ct)); if (v) focar(v, true); else if (dir === 'baixo' || dir === 'cima') { a.blur(); esconderControles(); }
}
/* o botão voltar do controle: fecha o que estiver por cima, uma camada de cada vez */
function voltar() {
  if (!folha.hidden) { fecharEscolha(); return true; }
  if (!player.hidden && !player.classList.contains('mini')) { if (player.classList.contains('guiado')) guia(false); else fechar(); return true; }
  if (viva === vistas.perfis && fazendoP && perfis().l.length) { abrirFeitio(null); return true; }
  return false;
}
var SETAS = { ArrowUp: 'cima', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowRight: 'direita', 38: 'cima', 40: 'baixo', 37: 'esquerda', 39: 'direita' }, okDesde = 0, desenhando = false;
document.addEventListener('keydown', function (e) {
  var c = e.keyCode, k = e.key, dir = SETAS[k] || SETAS[c], noTexto = /^(TEXTAREA|INPUT)$/.test(e.target.tagName) && !/range|checkbox|file/.test(e.target.type), aberto = !player.hidden && !player.classList.contains('mini');
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  /* seta segurada: se a TV ainda está desenhando o passo anterior, pula este. Assim a tela para junto com o dedo, sem fila */
  if (naTV) { ultimaTecla = Date.now(); if (dir && e.repeat && !noTexto) { if (desenhando) { e.preventDefault(); return; } desenhando = true; requestAnimationFrame(function () { setTimeout(function () { desenhando = false; }, 0); }); } }
  if (window.Cinema && window.Cinema.aberto() && window.Cinema.tecla(e, dir)) return;
  if (tv && folha.hidden) { if (tvTecla(c, k, dir, e.repeat)) { e.preventDefault(); return; } }
  if (dir) { if (noTexto && e.target.value && (dir === 'esquerda' || dir === 'direita' || (e.target.tagName === 'TEXTAREA' && !(dir === 'baixo' && e.target.selectionStart >= e.target.value.length)))) return; e.preventDefault(); corpo.classList.add('teclado'); focar._repete = e.repeat; return mover(dir); }
  if (c === 13) { if (e.repeat && e.target.dataset && e.target.dataset.i && !e.target.dataset.gp) { e.preventDefault(); if (!okDesde) { okDesde = 1; segurou = true; favoritar(e.target.dataset.i); } return; } if (aberto && folha.hidden && (e.target === corpo || e.target === video)) { mostrarControles(); focar($('#controles .grande'), true); e.preventDefault(); } corpo.classList.add('teclado'); return; }
  if (c === 10009 || c === 461 || k === 'Escape' || (k === 'Backspace' && !noTexto)) { if (voltar()) e.preventDefault(); else if (k === 'Backspace' || c === 10009 || window.appLG) { e.preventDefault(); if (viva !== vistas.inicio) history.back(); else if (window.tizen || window.appLG) escolher('Sair do Fêstiflix?', [[1, 'Sair'], [0, 'Ficar']], 0, function (sim) { if (sim) try { if (window.appLG) window.close(); else window.tizen.application.getCurrentApplication().exit(); } catch (x) {} }); } return; }
  if (noTexto) return;
  if (c === 427 || c === 33 || k === 'PageUp' || k === 'ChannelUp') { if (aberto) { e.preventDefault(); zapear(1); } return; }
  if (c === 428 || c === 34 || k === 'PageDown' || k === 'ChannelDown') { if (aberto) { e.preventDefault(); zapear(-1); } return; }
  if (c === 415 || c === 10252 || c === 19 || k === 'MediaPlayPause' || ((k === ' ' || k === 'k') && aberto && e.target.tagName !== 'BUTTON')) { if (atual) { e.preventDefault(); pausar(); mostrarControles(); } return; }
  if (k === '/') { e.preventDefault(); return ir('buscar'); }
  if (!aberto) return;
  if (k === 'm') volume(guardado.vol || 1, !guardado.mudo); else if (k === 'f') telaCheia(); else if (k === 'l') guia(!player.classList.contains('guiado')); else if (k === 'n') zapear(1); else if (k === 'p') zapear(-1); else if (k === 's') favoritar(atual.i); else return;
  mostrarControles();
});
document.addEventListener('keyup', function (e) { if (e.keyCode === 13) { setTimeout(function () { okDesde = 0; segurou = false; }, 0); } });

/* ---------- celular: a tela de início mostra o que passa agora, com a luz do programa acendendo a sala ---------- */
var telaCel = window.matchMedia('(max-width:760px)'), noApp = window.navigator.standalone === true || window.matchMedia('(display-mode:standalone)').matches;
function celular() { return !naTV && (telaCel.matches || ('ontouchstart' in window && Math.min(screen.width, screen.height) <= 500)); }
var cel = celular(), cenas = null, esperaCenas = null, tVitrine;
corpo.classList.toggle('cel', cel); corpo.classList.toggle('semtv', !cel); corpo.classList.toggle('noapp', noApp);
/* iPhone, aberto pela Tela de Início: o sistema informa uma altura sem a faixa do relógio, e sobrava um vão embaixo do menu. Vale a altura da tela */
function alturaReal() { var h = window.innerHeight, t = window.innerWidth > h ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); return noApp && iphone && t > h && t - h < 130 ? t : h; }
function ajustarAltura() { document.documentElement.style.setProperty('--altura', alturaReal() + 'px'); }
if (noApp && iphone) {
  document.documentElement.classList.add('telatoda'); ajustarAltura(); window.addEventListener('resize', ajustarAltura); window.addEventListener('orientationchange', function () { setTimeout(ajustarAltura, 250); });
  document.addEventListener('focusout', function () { setTimeout(function () { window.scrollTo(0, 0); ajustarAltura(); }, 60); });
}
if (telaCel.addListener) telaCel.addListener(function () { var c = celular(); if (c === cel) return; cel = c; corpo.classList.toggle('cel', c); corpo.classList.toggle('semtv', !c); if (base.br.length) { if (c) carregarCenas(); repintar(); } });
function carregarCenas(denovo) {
  if (!esperaCenas || denovo) esperaCenas = (denovo ? pegarNovo : pegar)('dados/fotos.json').then(function (d) { cenas = d; }, function () { if (!cenas) esperaCenas = null; });
  return esperaCenas || Promise.resolve();
}
/* imagem do programa que está no ar. Formato: L deitada, P pôster, Q quadrada */
function arte(c) {
  var p = cenas && cenas.c[c.i]; if (!p) return ''; var m = Date.now() / 6e4 - cenas.t, k = -1; for (var i = 0; i < p.length; i += 2) if (p[i] <= m) k = i; else break;
  return k < 0 || (k === p.length - 2 && m - p[k] > 300) ? '' : cenas.u[p[k + 1]] || '';
}
/* cada imagem chega já no tamanho em que aparece: as originais passam de 2 MB */
function cena(a, w) { return a[0] === 'L' ? 'https://wsrv.nl/?url=tvpnlogopus.samsungcloud.tv/platform/image/contents/vc/00/LINEAR/' + encodeURIComponent(a.slice(1)) + '&w=' + w + '&output=webp&q=74' : 'https://images.pluto.tv/' + a.slice(1) + '?fm=webp&q=72&w=' + w; }
function imgArte(c, a, w) { return '<img class="arte" data-arte="' + esc(c.i) + '" src="' + esc(cena(a, w)) + '" alt="" decoding="async" loading="lazy">'; }
document.addEventListener('error', function (e) { var i = e.target; if (!i || i.tagName !== 'IMG' || !i.dataset.arte || !i.parentNode) return; var c = porId[i.dataset.arte], b = i.closest('button'), p = i.parentNode; if (i.classList.contains('fundo') || !c || !b) return p.removeChild(i); b.classList.add('logo'); p.innerHTML = marca(c); }, true);
function classesDe(c) { return c._gp ? ' grupo' : (guardado.fav.indexOf(c.i) >= 0 ? ' fav' : '') + (falhouHaPouco(c.i) || (c.e === 5 && !tocouAqui(c)) ? ' falhou' : ''); }
function andamento(p) { return '<i class="anda"><i style="width:' + p.feito.toFixed(0) + '%"></i></i>'; }
function quadro(c) { return '<span class="vidro' + fundoDe(c) + '"' + estiloDe(c) + '>' + marca(c) + '</span>'; }

/* ícone: o canal como botão, cor do próprio logo */
function htmlIcone(c) { return '<button class="canal icone' + classesDe(c) + idDe(c) + '" aria-label="' + esc(c.n) + '">' + quadro(c) + '<span class="nome">' + esc(c.n) + '</span></button>'; }
/* bloco: o programa de agora; sem imagem, o logo */
function htmlAgora(c) {
  var a = c._gp ? '' : arte(c), p = c._gp ? null : passando(c), f = a ? { L: 'deitada', P: 'poster', Q: 'quadrada' }[a[0]] : 'logo', t = p ? p.t : c.n;
  return '<button class="canal passa ' + f + classesDe(c) + idDe(c) + '" aria-label="' + esc(p ? p.t + ', em ' + c.n : c.n) + '"><span class="vidro' + (a ? '' : fundoDe(c)) + '"' + estiloDe(c) + '>' + (a ? imgArte(c, a, f === 'deitada' ? 520 : f === 'poster' ? 300 : 340) : marca(c)) + (p ? andamento(p) : '') + '</span><span class="nome">' + esc(t) + '</span><span class="nota">' + esc(c._gp ? opcoesDe(c) : p ? c.n : GRUPOS[temaDe(c)][1]) + '</span></button>';
}
/* listas: a cena do que está passando, com o logo do canal no canto; sem cena, o logo na cor dele */
function htmlQuadro(c, comNota) {
  if (c.divisa) return htmlCanal(c);
  var a = c._gp ? '' : arte(c), p = c.o || c._gp ? null : passando(c), k = cel && !c.o && !c._gp && grade && grade.n[c.i], s = c._gp ? opcoesDe(c) : comNota && nota(c) ? bandeira(c.p) + esc(nota(c)) : p ? esc(p.t) : '';
  return '<button class="canal quad' + (a ? ' comcena' + (a[0] === 'L' ? '' : ' recorte') : '') + classesDe(c) + idDe(c) + '" aria-label="' + esc(p ? c.n + ', passando ' + p.t : c.n) + '"><span class="vidro' + (a ? '' : fundoDe(c)) + '"' + estiloDe(c) + '>' + (a ? imgArte(c, a, cel ? 400 : 480) + '<span class="selo' + fundoDe(c) + '"' + estiloDe(c) + '>' + marca(c) + '</span>' : marca(c)) + (p ? andamento(p) : '') + ESTRELA + '</span>' +
    '<span class="nome">' + (k ? '<em>' + k + '</em>' : '') + esc(c.n) + '</span>' + (s ? '<span class="nota">' + s + '</span>' : '') + '</button>';
}
function htmlFicha(c, comNota) { return htmlQuadro(c, comNota); }
function htmlBola(l) { return '<button class="canal bola" data-l="' + esc(l[0]) + '" aria-label="' + esc(l[1]) + ', ' + conta(quantos(l), 'canal', 'canais') + '"><span class="vidro">' + (bandeira((l[5] || [])[0], true) || '<b>' + esc(l[1].slice(0, 2)) + '</b>') + '</span><span class="nome">' + esc(l[1]) + '</span></button>'; }
var TONS = ['#8b45ff,#4a1aa0', '#b0397f,#4a1470', '#2f6be0,#25127a', '#7a2ff5,#2c1160', '#ff6fae,#6328cf', '#a873ff,#4b1fb0', '#d0488f,#5a1a8f', '#3f8f9a,#26136b', '#3f9a6a,#1f1358', '#c08a3a,#4a1a78', '#5a62e8,#231066', '#8f5cff,#1c0a42'];
/* busca vazia no celular: as categorias, cada uma com a cena de algo que está passando nela */
function htmlExplorar() {
  var usado = {}; return '<div class="explorar">' + GRUPOS.slice(0, TEMAS).map(function (g, i) {
    var c = brasil.filter(function (x) { return temaDe(x) === i && arte(x) && !usado[arte(x)] && estaNoAr(x); })[0], a = c && arte(c); if (a) usado[a] = 1;
    return '<button data-br="' + i + '" style="--a:' + TONS[i].split(',')[0] + ';--b:' + TONS[i].split(',')[1] + '">' + (a ? '<img class="fundo" data-arte="' + esc(c.i) + '" src="' + esc(cena(a, 300)) + '" alt="" loading="lazy" decoding="async">' : '') + icone(i) + '<b>' + g[1] + '</b></button>';
  }).join('') + '</div>';
}
function agoraHora() { return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }

/* ---------- tela de início ----------
   Uma pergunta só: o que assistir agora? Ela junta o que está passando na TV com o que a pessoa abre quando quiser.
   Vermelho, com o triângulo do logo, é sempre o que está ao vivo. Lilás é o que é da pessoa: onde ela parou e as listas dela.
   Filmes e séries vêm prontos de dados/destaques.json e dados/fileiras.json (scripts/destaques.py), então o On demand não precisa estar ligado. */
var casa = null, esperaCasa = null, filtroC = '', tPassa = 0, VIVO = '<svg class="trig" viewBox="0 0 12 11" aria-hidden="true"><path d="M6 0l6 11H0z"/></svg>';
var ONDE = { nfx: 'na Netflix', amp: 'no Prime Video', hbm: 'na HBO Max', dnp: 'no Disney+', atp: 'na Apple TV', pmp: 'no Paramount+', gop: 'no Globoplay', cru: 'na Crunchyroll', mbi: 'na MUBI' };
var GENEROS = { Action: 'Ação', Adventure: 'Aventura', Animation: 'Animação', Biography: 'Biografia', Comedy: 'Comédia', Crime: 'Crime', Documentary: 'Documentário', Drama: 'Drama', Family: 'Família', Fantasy: 'Fantasia', History: 'História', Horror: 'Terror', Music: 'Música', Musical: 'Musical', Mystery: 'Mistério', Romance: 'Romance', 'Sci-Fi': 'Ficção científica', Sport: 'Esporte', Thriller: 'Suspense', War: 'Guerra', Western: 'Faroeste' };
function carregarCasa(denovo) {
  function ler(n, dura) { return (dura ? Promise.reject() : (denovo ? pegarNovo : pegar)('dados/' + n + '.json')).catch(function () { return pegar('acervo/' + n + '.json'); }).catch(function () { return null; }); }
  if (!esperaCasa || denovo) esperaCasa = Promise.all([ler('destaques'), ler('fileiras'), casa && casa.fe || ler('fe-recomenda', true)]).then(function (r) { if (r[0] || r[1]) casa = { d: r[0] || {}, f: r[1] || {}, fe: r[2] || [] }; else esperaCasa = null; });
  return esperaCasa || Promise.resolve();
}
/* muda de ponto de partida a cada dia, para a tela não ser sempre a mesma */
function giro(l, passo) { if (!l.length) return l; var k = Math.floor((Date.now() - 108e5) / 864e5) * passo % l.length; return l.slice(k).concat(l.slice(0, k)); }
function ehTitulo(m) { return m && /^tt\d+$/.test(m.id); }
function estreias(tp) {
  var fora = cinemaGuardado().semServ || {}, l = (casa && casa.d[tp] || []).filter(function (m) { return ehTitulo(m) && m.background && m.logo; }), seus = l.filter(function (m) { return (m.sv || []).some(function (k) { return !fora[k]; }); });
  return giro((seus.length < 4 ? l : seus).slice(0, 12), 3);
}
function emAlta(tp) { return (casa && casa.f.populares && casa.f.populares[tp] || []).filter(ehTitulo); }
function paraTitulo(t, id) { function p(x) { return /^[\w.-]+$/.test(x) ? x : encodeURIComponent(encodeURIComponent(x)); } return 'cinema/titulo/' + p(t) + '/' + p(id); }
function foto2(u, preguica) { return '<img src="' + esc(u) + '" alt="" decoding="async" referrerpolicy="no-referrer"' + (preguica ? ' loading="lazy"' : '') + '>'; }

/* ---------- o palco: o que está passando e o que dá para ver quando quiser, um de cada vez ---------- */
function destaques(noAr) {
  var l = [], tem = {}, hora = new Date().getHours(); function por(c) { if (c && !tem[c.i] && !tem[arte(c)] && l.length < 6) { tem[c.i] = tem[arte(c)] = 1; l.push(c); } }
  function bons(t) { return noAr.filter(function (c) { var a = arte(c); return temaDe(c) === t && (a[0] === 'L' || (cel && a[0] === 'P')) && passando(c); }).map(function (c) { var p = passando(c); return [p.feito > 70 ? 1 : 0, (c.i.length * 7 + hora * 13 + c.n.charCodeAt(0) * 5) % 23, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; }); }
  var fi = bons(3), es = bons(2), en = bons(6), no = bons(0).concat(bons(1)), cu = bons(7), inf = bons(4); por(fi[0]); por(es[0]); por(no[0]); por(fi[1]); por(en[0]); por(cu[0]); por(inf[0]); return l;
}
function escalar(noAr) {
  var l = [], vivo = destaques(noAr), f = estreias('movie'), s = estreias('series'), od = [f[0], s[0], f[1]].filter(Boolean), i;
  for (i = 0; i < 3; i++) { if (od[i]) l.push({ m: od[i] }); if (vivo[i]) l.push({ c: vivo[i] }); } for (i = 3; l.length < 6 && vivo[i]; i++) l.push({ c: vivo[i] });
  return l.length ? l : [{ c: noAr[0] }];
}
function htmlCartao(x, k) {
  var c = x.c, m = x.m, cab = '<button class="cartao ', i = k ? true : false;
  if (m) {
    var n = m.br || m.name, g = (m.genres || []).slice(0, 2).map(function (y) { return GENEROS[y] || y; }).join(', '), sv = (m.sv || []).filter(function (y) { return ONDE[y]; })[0], tipo = m.type === 'series' ? 'Série' : 'Filme';
    return cab + 'dem deitada" data-vai="' + paraTitulo(m.type, m.id) + '" aria-label="' + tipo + ' ' + esc(n) + '"><span class="tela">' + foto2(m.background, i) + '</span><i class="veu"></i><span class="diz"><span class="de"><b>On demand</b><span>' + tipo + (sv ? ' ' + ONDE[sv] : '') + '</span></span><img class="logotipo" src="' + esc(m.logo) + '" alt="" decoding="async" referrerpolicy="no-referrer">' + (n !== m.name ? '<span class="embr">' + esc(n) + '</span>' : '') +
      '<span class="dadosc">' + [m.releaseInfo, g, m.imdbRating ? 'IMDb ' + String(m.imdbRating).replace('.', ',') : ''].filter(Boolean).map(function (y) { return '<span>' + esc(y) + '</span>'; }).join('') + '</span><span class="botao forte">' + risco('toca') + 'Ver ' + tipo.toLowerCase() + '</span></span></button>';
  }
  var a = arte(c), p = passando(c), t = p ? p.t : c.n; 
  return cab + 'aovivo ' + (a[0] === 'P' ? 'poster' : a ? 'deitada' : 'logo') + '" data-i="' + esc(c.i) + '" aria-label="Ao vivo, ' + esc(p ? p.t + ', em ' + c.n : c.n) + '" style="--cor:' + corDe(c) + '"><span class="tela' + (a ? '' : fundoDe(c)) + '">' + (a ? imgArte(c, a, cel ? a[0] === 'P' ? 640 : 760 : 1280) : marca(c)) + '</span><i class="veu"></i>' +
    '<span class="diz"><span class="de">' + VIVO + '<b>Ao vivo</b><span>' + esc(p ? c.n : 'na TV') + '</span></span><b class="titulo' + (t.length > 26 ? ' longo' : '') + '">' + esc(t) + '</b>' + (p ? '<span class="tempo">' + p.de + andamento(p) + p.ate + '</span>' : '') + '<span class="botao forte">' + risco('toca') + 'Assistir</span></span></button>';
}
/* as miniaturas contam o que vem no palco e servem para pular direto */
function htmlTrilha(d) { return '<div class="trilha"><button class="redondo setac" data-pula="-1" tabindex="-1" aria-label="Destaque anterior">' + risco('volta') + '</button><div class="minis">' + d.map(function (x, k) { var a = x.c && arte(x.c); return '<button class="mini' + (x.c ? ' aovivo' : '') + '" data-pula="=' + k + '" tabindex="-1" aria-label="' + esc(x.m ? x.m.br || x.m.name : x.c.n) + '">' + (x.m ? foto2(x.m.background.replace('/medium/', '/small/'), true) : a ? '<img src="' + esc(cena(a, 220)) + '" alt="" decoding="async">' : quadro(x.c)) + (x.c ? VIVO : '') + '</button>'; }).join('') + '</div><button class="redondo setac" data-pula="1" tabindex="-1" aria-label="Próximo destaque">' + risco('vai') + '</button></div>'; }
function pularC(d) {
  var v = vistas.inicio, vi = v && $('.vitrine', v); if (!vi) return; var cs = vi.children, n = cs.length, eu = [].indexOf.call(cs, $('.ativa', vi)), k = String(d)[0] === '=' ? +String(d).slice(1) : (eu + +d + n) % n, calmo = naTV || matchMedia('(prefers-reduced-motion:reduce)').matches; v._mexeu = Date.now(); if (k === eu || !cs[k]) return;
  if (corpo.classList.contains('teclado') && vi.contains(document.activeElement)) return focar(cs[k]);
  if (Math.abs(k - eu) === 1 && !calmo) return rolar(vi, 'left', cs[k].offsetLeft); vi.classList.add('trocando'); setTimeout(function () { vi.style.scrollBehavior = 'auto'; vi.scrollLeft = cs[k].offsetLeft; vi.style.scrollBehavior = ''; vi.classList.remove('trocando'); }, calmo ? 0 : 200);
}
/* passa sozinho a cada 7 segundos, como no On demand, e fica o dobro onde o canal começa a tocar. A marca do destaque atual vai enchendo até ele passar. Espera a pessoa mexer, rolar a tela ou abrir alguma coisa */
function encherC(v, x) { var q = $('.quadrov', v); x = Math.round(Math.min(1, x) * 1000) / 1000; if (q && q._cheio !== x) { q._cheio = x; q.style.setProperty('--carga', x); } }
function passarC() {
  clearInterval(tPassa); var v = vistas.inicio, s = $('.agora', v); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; $('.quadrov', s).classList.add('carrega');
  tPassa = setInterval(function () {
    if (!document.contains(s)) return clearInterval(tPassa); if (viva !== v || document.hidden || !(player.hidden || player.classList.contains('mini')) || !folha.hidden || $('#abertura') || $('#boas') || $('#sincro') || v.scrollTop > s.offsetHeight * .5) { v._mexeu = Date.now(); return encherC(v, 0); }
    if (Date.now() - (v._trocou || 0) < 900) return; $('.quadrov', s).classList.remove('nova'); var foi = (Date.now() - Math.max(v._mexeu || 0, naTV ? ultimaTecla : 0)) / (v._dura || 7000); if (foi < 1) return encherC(v, foi); encherC(v, 1); v._trocou = Date.now(); pularC(1);
  }, 200);
}

/* ---------- continuar: filmes, séries e canais na mesma fileira ---------- */
function vendo() {
  var S = cinemaGuardado(), por = {}, oculto = S.oculto || {}; Object.keys(S.prog || {}).forEach(function (v) { var x = S.prog[v]; if (!por[x.ti] || x.q > por[x.ti].q) por[x.ti] = { id: x.ti, t: x.ty, n: x.n, p: x.p, f: x.f, o: x.o, d: x.d, q: x.q, ep: x.ep, ok: x.ok }; });
  (S.conta && S.conta.lib || []).forEach(function (x) { if (!x.o || (x.d && x.o / x.d > .94) || (por[x.id] && x.q <= por[x.id].q)) return; var e = /:(\d+):(\d+)$/.exec(x.v || ''); por[x.id] = { id: x.id, t: x.t, n: x.n, p: x.p, o: x.o, d: x.d, q: x.q, ep: e && [+e[1], +e[2]] }; });
  return Object.keys(por).map(function (k) { return por[k]; }).filter(function (x) { return x.n && !x.ok && !(oculto[x.id] >= x.q); }).sort(function (a, b) { return b.q - a.q; }).slice(0, 12);
}
function htmlSegue(x) {
  if (x.u) {
    var a = arte(x), p = passando(x);
    return '<button class="canal segue' + idDe(x) + '" aria-label="' + esc(x.n + (p ? ', passando ' + p.t : '')) + '"><span class="vidro' + (a ? '' : fundoDe(x)) + '"' + estiloDe(x) + '>' + (a ? imgArte(x, a, 480) + '<span class="selo' + fundoDe(x) + '"' + estiloDe(x) + '>' + marca(x) + '</span>' : marca(x)) + '<i class="aov">' + VIVO + 'Ao vivo</i></span><span class="nome">' + esc(p ? p.t : x.n) + '</span><span class="nota">' + esc(p ? x.n + (p.ate ? ', até ' + p.ate : '') : 'Canal ao vivo') + '</span></button>';
  }
  var f = x.f || (/^tt\d+$/.test(x.id) ? 'https://images.metahub.space/background/medium/' + x.id + '/img' : x.p), falta = x.d ? Math.max(1, Math.round((x.d - x.o) / 60)) : 0;
  return '<button class="canal segue dem" data-vai="' + paraTitulo(x.t, x.id) + '" aria-label="Continuar ' + esc(x.n) + '"><span class="vidro">' + (f ? foto2(f, true) : '<b>' + esc(x.n) + '</b>') + '<i class="tocac">' + risco('toca') + '</i>' + (x.d ? '<i class="anda"><i style="width:' + Math.min(100, x.o / x.d * 100).toFixed(1) + '%"></i></i>' : '') + '</span><span class="nome">' + esc(x.n) + '</span><span class="nota">' + (x.ep ? 'T' + x.ep[0] + ' E' + x.ep[1] + (falta ? ', ' : '') : '') + (falta ? 'faltam ' + (falta > 59 ? Math.floor(falta / 60) + 'h' + (falta % 60 ? ('0' + falta % 60).slice(-2) : '') : falta + ' min') : '') + '</span></button>';
}

/* ---------- no ar agora: a programação em linha do tempo. A linha vermelha, com o triângulo do logo, é a hora de agora ---------- */
/* alguns canais mandam nome de arquivo no lugar do programa */
function legivel(t) { return !!t && !/^\S*[-_]\S*\d\S*$/.test(t) && !/^[a-z0-9]+([-_][a-z0-9]+)+$/i.test(t); }
/* programas de um canal, com os repetidos em sequência juntados: [começo, fim, título], em minutos */
function faixasDe(c) {
  var p = grade && grade.p[c.i], r = []; if (!p) return r; for (var i = 0; i < p.length; i += 2) { var t = p[i + 1], f = p[i + 2], u = r[r.length - 1]; if (!t || f === undefined) continue; t = brando(t); if (u && u[1] === p[i] && u[2] === t) u[1] = f; else r.push([p[i], f, t]); } return r;
}
function agoraEm(c) { var m = Date.now() / 6e4 - grade.t, l = faixasDe(c), i; for (i = 0; i < l.length; i++) if (l[i][0] <= m && l[i][1] > m) return { b: l[i], dep: l[i + 1] || null, m: m, l: l }; return null; }
function noGuia(c) { if (!grade || c._gp || !passando(c)) return false; var a = agoraEm(c); return !!a && a.b[1] - a.b[0] <= 300 && a.b[1] - a.m >= 2 && limpo(a.b[2]) !== limpo(c.n); }
/* favoritos e vistos há pouco primeiro; depois, um canal de cada assunto por vez */
function escolherGuia(noAr, n, tema) {
  var r = [], tem = {}, l = noAr.filter(function (c) { return (tema === undefined || c.g.indexOf(tema) >= 0) && noGuia(c); }); function por(c) { if (c && !tem[c.i] && r.length < n && l.indexOf(c) >= 0) { tem[c.i] = 1; r.push(c); } }
  guardado.fav.concat(guardado.rec).forEach(function (i) { por(porId[i]); }); if (tema !== undefined) { l.filter(arte).concat(l).forEach(por); return r; }
  for (var k = 0; k < 4 && r.length < n; k++) [0, 3, 2, 6, 4, 7].forEach(function (t) { por(l.filter(function (c) { return temaDe(c) === t && !tem[c.i] && arte(c); })[0]); }); return r;
}
function linhaDoTempo() { return !cel && window.innerWidth >= 900; }
function janelaG() { var m = Math.floor(Date.now() / 6e4), ini = Math.floor((m - 18) / 30) * 30; return { ini: ini - grade.t, tam: window.innerWidth < 1200 ? 120 : 150 }; }
function htmlLg(c, j) {
  var a = agoraEm(c), im = arte(c); if (!a) return ''; var k = a.b[0] + ':' + (a.dep ? a.dep[0] : '') + ':' + (j ? j.ini : ''), dep = a.dep && legivel(a.dep[2]) ? a.dep : null, h = '<button class="canal lg' + classesDe(c) + idDe(c) + '" data-k="' + k + '" aria-label="' + esc(c.n + ', passando ' + a.b[2] + ' até ' + horas(a.b[1]) + (dep ? '. Depois, ' + dep[2] : '')) + '"' + estiloDe(c) + '>', feito = ((a.m - a.b[0]) / (a.b[1] - a.b[0]) * 100).toFixed(1);
  if (!j) return h + '<span class="fotog' + (im ? '' : ' so') + '">' + (im ? imgArte(c, im, 300) : quadro(c)) + '</span><span class="qg"><small>' + esc(c.n) + '</small><b>' + esc(a.b[2]) + '</b><i class="anda vm"><i style="width:' + feito + '%"></i></i><small class="dep">até ' + horas(a.b[1]) + (dep ? ', depois ' + esc(dep[2]) : '') + '</small></span></button>';
  return h + quadro(c) + '<span class="faixas">' + a.l.filter(function (x) { return x[1] > j.ini && x[0] < j.ini + j.tam; }).map(function (x) {
    var e = Math.max(0, (x[0] - j.ini) / j.tam * 100), d = Math.min(100, (x[1] - j.ini) / j.tam * 100), no = x === a.b, ja = no ? Math.min(100, ((a.m - j.ini) / j.tam * 100 - e) / (d - e) * 100) : 0, antes = no && (100 - ja) * (d - e) / 100 < 15 && ja > 50; if (d - e < .6) return '';
    return '<span class="bl' + (no ? ' no' : '') + (x[1] <= a.m ? ' foi' : '') + '" style="left:' + e.toFixed(2) + '%;width:' + (d - e).toFixed(2) + '%">' + (no && ja > 1 ? '<i class="jafoi" style="width:' + ja.toFixed(2) + '%">' + (im && !antes ? imgArte(c, im, 400) : '') + '</i>' : '') + (d - e > 5 ? '<span' + (no ? ' style="' + (antes ? '-webkit-flex:none;flex:none;width:' + ja.toFixed(2) + '%' : 'margin-left:' + ja.toFixed(2) + '%') + '"' : '') + '><b>' + esc(legivel(x[2]) ? x[2] : c.n) + '</b><small>' + (no ? 'até ' + horas(x[1]) : horas(x[0])) + '</small></span>' : '') + '</span>';
  }).join('') + '</span></button>';
}
function pistaG(j) {
  var x = (Date.now() / 6e4 - grade.t - j.ini) / j.tam * 100, h = ''; for (var i = 0; i < j.tam; i += 30) { var p = i / j.tam * 100; h += '<i class="tq' + (Math.abs(p - x) < 7 ? ' perto' : '') + '" style="left:' + p + '%">' + horas(j.ini + i) + '</i>'; }
  return h + '<b class="agorinha" style="left:' + x.toFixed(2) + '%">' + VIVO + '<time>' + agoraHora() + '</time></b>';
}
function guiaCasa(cx, canais, titulo) {
  if (!grade || canais.length < 2) return; var s = document.createElement('section'), j = linhaDoTempo() ? janelaG() : null; s.className = 'guiac ' + (j ? 'emlinha' : 'emlista'); s._l = canais;
  s.innerHTML = '<h2><button data-' + (cel ? 'vai="brasil"' : 'faz="guiatv"') + '>' + VIVO + titulo + risco('vai') + '</button></h2>' + (j ? '<div class="pista" aria-hidden="true">' + pistaG(j) + '</div>' : '') + '<div class="linhasg" data-lista="' + guardarLista(titulo, canais) + '">' + canais.map(function (c) { return htmlLg(c, j); }).join('') + '</div>'; cx.appendChild(s); return s;
}
/* de meio em meio minuto a linha anda. Só a faixa que trocou de programa é refeita */
function andarGuia() {
  var v = vistas.inicio; if (!v || viva !== v || !grade) return; $$('.guiac', v).forEach(function (s) {
    var j = s.classList.contains('emlinha') ? janelaG() : null, pi = $('.pista', s); if (pi) pi.innerHTML = pistaG(j);
    $$('.lg', s).forEach(function (b) { var c = porId[b.dataset.i], a = c && agoraEm(c), t; if (!a) return; t = document.createElement('div'); t.innerHTML = htmlLg(c, j); t = t.firstChild; if (!t) return; if (t.dataset.k === b.dataset.k) { var w = $('.vm i', b); if (w) w.style.width = $('.vm i', t).style.width; ['.jafoi', '.no>span'].forEach(function (q) { var x = $(q, b), y = $(q, t); if (x && y) x.setAttribute('style', y.getAttribute('style')); }); return; } var foco = b === document.activeElement; b.parentNode.replaceChild(t, b); if (foco) focar(t, true); });
  });
}

/* ---------- filmes e séries para ver quando quiser ---------- */
function htmlCapa(m) { var n = m.br || m.name || m.n, no = m.imdbRating && m.imdbRating !== '0' ? 'IMDb ' + String(m.imdbRating).replace('.', ',') : ''; return '<button class="canal capa" data-vai="' + paraTitulo(m.type || m.t, m.id) + '" aria-label="' + esc(n) + '"><span class="vidro">' + foto2(m.poster || m.p || 'https://images.metahub.space/poster/small/' + m.id + '/img', true) + '<b>' + esc(n) + '</b></span>' + (m.soCapa ? '' : '<span class="nome">' + esc(n) + '</span><span class="nota">' + esc([String(m.releaseInfo || m.a || '').slice(0, 4), no].filter(Boolean).join(', ')) + '</span>') + '</button>'; }
/* imagem que não veio: fica o nome do filme no lugar */
document.addEventListener('error', function (e) { var i = e.target, b = i && i.tagName === 'IMG' && i.closest && i.closest('.capa,.segue.dem,.cartao.dem,.minis'); if (!b) return; if (i.classList.contains('logotipo')) { var t = document.createElement('b'), n = b.getAttribute('aria-label').replace(/^(Filme|Série) /, ''); t.className = 'titulo' + (n.length > 26 ? ' longo' : ''); t.textContent = n; i.parentNode.replaceChild(t, i); var x = $('.embr', b); if (x) x.parentNode.removeChild(x); } else i.parentNode.removeChild(i); }, true);
/* a Lista para ver, pelo que o On demand já descobriu nos addons: primeiro o que dá para assistir */
function daLista() {
  function ler(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  var S = cinemaGuardado(), q = S.lbx && ler('zapeia-quero')[S.lbx], t = ler('zapeia-tem').l || {}, tem = {}, l = Object.keys(S.lib || {}).map(function (k) { return S.lib[k]; }).sort(function (a, b) { return (b.q || 0) - (a.q || 0); }).concat(q && q.l || []).filter(function (m) { if (!m || !m.id || m.k || tem[m.id] || ((S.prog || {})[m.id] || {}).ok) return false; return tem[m.id] = 1; });
  var ja = l.filter(function (m) { return t[m.id] && t[m.id][0] === 3; }); return ja.length > 2 ? { t: 'Da sua lista, já dá para ver', l: ja.slice(0, 30) } : { t: 'Lista para ver', l: l.slice(0, 30) };
}
function saudacao() { var h = new Date().getHours(); return h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite'; }
function abasCasa(noAr) { return [['', 'Tudo'], ['movie', 'Filmes'], ['series', 'Séries']].concat([0, 2, 1, 4, 5, 6, 7].filter(function (i) { return GRUPOS[i] && doGrupo(noAr, i).length; }).map(function (i) { return [i, curto(i)]; })); }
/* a tela é refeita quando algo muda. Quem volta encontra cada fileira onde deixou e o controle no mesmo lugar */
function tituloS(s) { var h = s && $('h2', s); return h ? h.textContent : ''; }
function ondeEstava(v) { var f = v._foco && v.contains(v._foco) ? v._foco : null, d = f && f.dataset; return { foco: f && { k: d.vai || d.i || d.casa, t: tituloS(f.closest('section')) }, x: $$('.miolo .fileira', v).filter(function (e) { return e.scrollLeft > 0; }).map(function (e) { return [tituloS(e.closest('section')), e.scrollLeft]; }) }; }
function porOnde(v, o) {
  function secao2(t) { var s = t && $$('.miolo>section', v).filter(function (x) { return tituloS(x) === t; })[0]; if (s && s._ja) s._ja(); return s; }
  o.x.forEach(function (y) { var s = secao2(y[0]), f = s && $('.fileira', s); if (!f) return; while (f._mais && f.scrollWidth < y[1] + f.clientWidth) f._mais(); f.scrollLeft = y[1]; });
  if (!o.foco || !o.foco.k) return; var s = o.foco.t ? secao2(o.foco.t) : v, b = s && $$('button', s).filter(function (x) { var d = x.dataset; return (d.vai || d.i || d.casa) === o.foco.k; })[0]; if (b) v._foco = b;
}
function telaInicio() {
  pararPrevia(); var v = vistas.inicio || criarVista('inicio'), topo = v.scrollTop, pa = perfilAtual(), era = $('.cartao.ativa', v), eraK = era && (era.dataset.vai || era.dataset.i), ondeE = ondeEstava(v); v.innerHTML = ''; v._quando = Date.now(); var mexeu = era && v._mexeu || v._quando;
  var noAr = brasil.filter(estaNoAr), s = document.createElement('section'), d, fi = document.createElement('div'), cx = document.createElement('div'), vi; if (!noAr.length) noAr = brasil; d = escalar(noAr); v._noAr = noAr;
  s.className = 'agora'; s.innerHTML = '<header>' + (pa ? '<button class="eu" data-vai="perfis" aria-label="Trocar de perfil">' + bolaP(pa) + '</button>' : '') + '<h1>' + saudacao() + (pa ? ', ' + esc(pa.n) : '') + '</h1>' + NO_ALTO + '</header><div class="quadrov"><div class="vitrine"></div>' + (d.length > 1 ? '<div class="pontos" aria-hidden="true">' + d.map(function () { return '<i></i>'; }).join('') + '</div>' + htmlTrilha(d) : '') + '</div>';
  vi = $('.vitrine', s); vi.dataset.lista = guardarLista('Agora na TV', d.map(function (x) { return x.c; }).filter(Boolean).concat(doGrupo(noAr, 0).filter(function (c) { return !d.some(function (x) { return x.c === c; }); }))); vi.innerHTML = d.map(htmlCartao).join(''); v.appendChild(s);
  vi.addEventListener('scroll', function () { clearTimeout(tVitrine); tVitrine = setTimeout(function () { ativar(vi, d, v); }, 70); }, { passive: true });
  ['touchstart', 'touchend', 'wheel', 'mousemove', 'focusin'].forEach(function (e) { s.addEventListener(e, function (x) { if (x.type !== 'mousemove' || x.movementX || x.movementY) v._mexeu = Date.now(); }, { passive: true }); });
  var abas = abasCasa(noAr); if (!abas.some(function (x) { return String(x[0]) === String(filtroC); })) filtroC = '';
  fi.className = 'filtros casaf'; fi.setAttribute('role', 'tablist'); fi.innerHTML = abas.map(function (x) { var sim = String(x[0]) === String(filtroC); return '<button class="ficha' + (sim ? ' sim' : '') + '" role="tab" aria-selected="' + sim + '" data-casa="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="ficha" data-vai="brasil">Mais canais</button>'; v.appendChild(fi);
  cx.className = 'miolo'; v.appendChild(cx); miolo2(v, cx); v.scrollTop = topo;
  /* redesenhar não devolve o palco ao começo */
  d.forEach(function (x, k) { if (k && eraK && (vi.children[k].dataset.vai || vi.children[k].dataset.i) === eraK) { vi.style.scrollBehavior = 'auto'; vi.scrollLeft = vi.children[k].offsetLeft; } }); ativar(vi, d, v); v._mexeu = mexeu; porOnde(v, ondeE); pintarGatos(v); passarC();
  if (!v._olha) { v._olha = true; v.addEventListener('scroll', function () { var longe = v.scrollTop > 260; if (longe !== v._longe) { v._longe = longe; if (longe) pararPrevia(); else previa(); } }, { passive: true }); }
}
/* o que vem embaixo das abas */
function miolo2(v, cx) {
  var noAr = v._noAr, F = filtroC, simples = cel ? htmlIcone : function (c) { return htmlCanal(c); }, br = function (tp) { return (casa && casa.f.brasileiros && casa.f.brasileiros[tp] || []).filter(ehTitulo); }, novos = function (tp) { return (casa && casa.f.lancamentos || []).filter(function (m) { return ehTitulo(m) && m.type === tp; }); }; cx.innerHTML = '';
  function porTema(t) { return noAr.filter(function (c) { return c.g.indexOf(t) >= 0; }); } function comArte(l) { var a = l.filter(arte); return a.concat(l.filter(function (c) { return a.indexOf(c) < 0; })); }
  /* alvo: número abre a categoria de canais; texto é um endereço. vivo: o triângulo vermelho no título */
  function estante(titulo, l, html, alvo, classe, vivo) {
    if (!l.length) return; var e = prateleira(cx, titulo, l, html), h = $('h2', e), t = (vivo ? VIVO : '') + titulo; if (classe) classe.split(' ').forEach(function (k) { e.classList.add(k); });
    h.innerHTML = alvo === undefined ? t : '<button data-' + (typeof alvo === 'string' ? 'vai' : 'br') + '="' + alvo + '">' + t + '<svg class="vai" viewBox="0 0 24 24"><path d="m9.500 5 7 7-7 7"/></svg></button>'; return e;
  }
  var fs = porTema(3), po = fs.filter(function (c) { return arte(c)[0] === 'P'; }), resto = comArte(fs.filter(function (c) { return po.indexOf(c) < 0; })), L = daLista();
  function naTVagora(tp) { if (tp === 'movie') estante('Filmes passando na TV', po, htmlAgora, 3, 'cartazes', true); else estante('Séries e novelas na TV', resto, htmlAgora, 3, '', true); }
  function deFe() { if (!casa || !casa.fe.length || !selosFe()) return; var e = estante('Fê recomenda', giro(casa.fe.slice(0, 120), 17).slice(0, 20).map(function (x) { return { id: 'tt' + x[0], t: 'movie', n: x[1], soCapa: 1 }; }), htmlCapa, 'cinema/fe', 'capas defe'); $('h2 button', e).insertAdjacentHTML('afterbegin', '<img class="rostofe" src="icones/fe/aprova.svg" alt="" decoding="async">'); }
  function pessoais() { if (L.l.length > 2) estante(L.t, L.l, htmlCapa, 'cinema/quero', 'capas'); }
  if (F === 'movie' || F === 'series') {
    var s = F === 'series', w = s ? 'Séries' : 'Filmes'; naTVagora(F); estante(w + ' em alta', emAlta(F), htmlCapa, 'cinema/lista/junto~' + F + '~populares', 'capas'); estante('Lançamentos', novos(F), htmlCapa, 'cinema/lista/br~novos~' + F, 'capas'); if (!s) deFe(); estante(s ? 'Séries brasileiras aclamadas' : 'Filmes brasileiros aclamados', br(F), htmlCapa, 'cinema/lista/br~bra~' + F, 'capas'); if (s) return; pessoais(); return;
  }
  if (F !== '') {
    var l = porTema(+F), todos = arrumar(vivos(doGrupo(brasil, +F))), gs = escolherGuia(noAr, cel ? 5 : 6, +F), ps, sg = document.createElement('section'); if (gs.length < 2) gs = []; ps = l.filter(function (c) { return arte(c) && passando(c) && gs.indexOf(c) < 0; });
    /* na TV aberta quase ninguém manda a programação: os canais vêm antes */
    if (F !== 0) { guiaCasa(cx, gs, 'No ar agora'); if (ps.length) estante(gs.length ? 'Também no ar' : 'Passando agora', ps, htmlAgora, undefined, '', true); }
     sg.className = 'todosc'; sg.innerHTML = '<h2><button data-br="' + F + '">' + (F !== 0 && (ps.length || gs.length) ? 'Todos os canais' : esc(GRUPOS[F][1])) + '<svg class="vai" viewBox="0 0 24 24"><path d="m9.500 5 7 7-7 7"/></svg></button></h2><div class="grade canais"></div>'; cx.appendChild(sg); var gr = $('.grade', sg), t24 = todos.slice(0, 30); gr.dataset.lista = guardarLista(GRUPOS[F][1], todos); gr.innerHTML = juntar(t24, htmlQuadro).map(function (c) { return htmlQuadro(c); }).join('');
    if (todos.length > 30) sg.insertAdjacentHTML('beforeend', '<button class="botao leve maisc" data-br="' + F + '">Ver os ' + todos.length + ' canais</button>'); if (F === 0) guiaCasa(cx, gs, 'No ar agora'); return;
  }
  var od = vendo(), rec = vivos(guardado.rec.map(function (i) { return porId[i]; }).filter(Boolean)).slice(0, 10), mix = [], i; for (i = 0; i < 12; i++) { if (od[i]) mix.push(od[i]); if (rec[i]) mix.push(rec[i]); }
  if (mix.length) { estante(od.length ? 'Continue de onde parou' : 'Vistos há pouco', mix, htmlSegue, undefined, 'segues'); } dica(cx);
  var fav = vivos(guardado.fav.map(function (x) { return porId[x]; }).filter(Boolean)), ab = arrumar(doGrupo(noAr, 0)).filter(function (c) { return fav.indexOf(c) < 0; }), dir = estante(fav.length ? 'Favoritos e TV aberta' : 'TV aberta', fav.concat(ab).slice(0, 26), htmlIcone, fav.length ? 'favoritos' : 0, 'diretos');
  if (dir) $('h2', dir).insertAdjacentHTML('beforeend', '<button class="ficha sorteio" data-faz="surpresa">' + risco('surpresa') + (cel ? 'Surpresa' : 'Canal surpresa') + '</button>');
  guiaCasa(cx, escolherGuia(noAr, cel ? 5 : 6), 'No ar agora'); estante('Filmes em alta', emAlta('movie'), htmlCapa, 'cinema/lista/junto~movie~populares', 'capas'); pessoais(); naTVagora('movie'); estante('Séries em alta', emAlta('series'), htmlCapa, 'cinema/lista/junto~series~populares', 'capas');
  var ms = vivos(meus); estante('Seus canais', arrumar(ms), simples, 'importar/meus', cel && ms.length > 8 ? 'duas' : ''); estante('Esportes ao vivo', comArte(porTema(2)), htmlAgora, 2, '', true); deFe(); estante('Notícias', comArte(porTema(1)), htmlAgora, 1, '', true); naTVagora('series'); estante('Infantil e animes', comArte(porTema(4)), htmlAgora, 4, '', true);
  var sv = [12, 13, 14, 15, 16].filter(function (x) { return GRUPOS[x] && doGrupo(brasil, x).length; }); if (sv.length) { var q = document.createElement('section'); q.className = 'lojas'; q.innerHTML = '<h2>Canais grátis das TVs</h2><div class="blocos">' + sv.map(blocoServico).join('') + '</div>'; cx.appendChild(q); }
  if (info.idiomas.length) estante('Do resto do mundo', info.idiomas.filter(function (x) { return x[0] !== 'und'; }).slice(0, 24), cel ? htmlBola : htmlLingua, 'idiomas');
  var p = document.createElement('p'); p.className = 'credito'; p.textContent = 'Canais do projeto iptv-org e dos serviços grátis das marcas de TV' + (info.atualizado ? ', atualizados em ' + new Date(info.atualizado.replace('Z', ':00Z')).toLocaleDateString('pt-BR') : '') + '. Programação e imagens: Samsung TV Plus e Pluto TV. Filmes e séries: Cinemeta, JustWatch e IMDb.'; cx.appendChild(p);
}
function trocarCasa(k) {
  var v = vistas.inicio, fi = $('.casaf', v), cx = $('.miolo', v), y; if (String(k) === String(filtroC)) return; filtroC = k; $$('[data-casa]', fi).forEach(function (b) { var sim = b.dataset.casa === String(k); b.classList.toggle('sim', sim); b.setAttribute('aria-selected', sim); }); cx.style.minHeight = v.clientHeight + 'px'; miolo2(v, cx);
  /* a tela sobe até as abas, para o que mudou aparecer inteiro */
  y = $('.agora', v).offsetHeight; if (naTV) { if (k !== '') v.scrollTop = Math.max(v.scrollTop, y - v.clientHeight * .3); } else if (k !== '' || v.scrollTop > y) rolar(v, 'top', y); var b = $('.sim', fi); if (b && !naTV) rolar(fi, 'left', b.offsetLeft - fi.clientWidth / 2 + b.offsetWidth / 2);
}
/* o cartão do meio acende: as marcas acompanham e, se for um canal, ele começa a passar sem som */
function ativar(vi, d, v) {
  var cs = vi.children, meio = vi.scrollLeft + vi.clientWidth / 2, k = 0, perto = 1e9; for (var i = 0; i < cs.length; i++) { var x = Math.abs(cs[i].offsetLeft + cs[i].offsetWidth / 2 - meio); if (x < perto) { perto = x; k = i; } }
  if (!cs[k] || cs[k].classList.contains('ativa')) return; pararPrevia(); for (i = 0; i < cs.length; i++) cs[i].classList.toggle('ativa', i === k); $$('.pontos i,.minis .mini', v).forEach(function (b) { b.classList.toggle('sim', [].indexOf.call(b.parentNode.children, b) === k); });
  previa.canal = d[k] && d[k].c || null; v._mexeu = Date.now(); v._trocou = 0; v._dura = previa.canal && (!cel || cs[k].classList.contains('logo')) && podePrevia() ? 14000 : 7000; $('.quadrov', v).classList.add('nova'); encherC(v, 0); if (previa.canal) previa();
}
/* quem abre pelo Safari ainda não sabe que dá para instalar */
function dica(v) {
  if (PC) return dicaPC(v); if (!apple || naTV || noApp || guardado.semDica || /CriOS|FxiOS|EdgiOS/.test(UA)) return; var e = document.createElement('section'); e.className = 'dica';
  e.innerHTML = '<img src="icones/icone-180.png" alt="" width="58" height="58"><div><b>Coloque o Fêstiflix na Tela de Início</b><p>Toque em <svg viewBox="0 0 24 24"><path d="M12 14V3.500M8.500 7 12 3.500 15.500 7M7 10.500H5V20.500h14v-10h-2"/></svg> Compartilhar e depois em Adicionar à Tela de Início.</p></div><button data-faz="semdica" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>'; v.appendChild(e);
}
/* no navegador do computador, o programa fica à mão até a pessoa baixar ou fechar */
function dicaPC(v) {
  if (noApp || guardado.semPC) return; var e = document.createElement('section'); e.className = 'dica dicapc';
  e.innerHTML = '<img src="icones/icone-180.png" alt="" width="58" height="58"><div><b>Fêstiflix no computador</b><p>Uma janela só dele, com ícone próprio. As novidades chegam sozinhas.</p></div><div class="selospc">' + selosPC() + '</div><button class="fechad" data-faz="semPC" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>'; var m = $('.agora', v); v.insertBefore(e, m ? m.nextSibling : null);
}
/* o botão de baixar, desenhado aqui: um monitor para o Windows e um notebook para o Mac. O do sistema da pessoa (seu) vem aceso. Serve no menu, no Início e no tutorial */
var APARELHO = {
  Windows: '<path class="vidro" d="M5.500 4h21A2.500 2.500 0 0 1 29 6.500v13a2.500 2.500 0 0 1-2.500 2.500h-21A2.500 2.500 0 0 1 3 19.500v-13A2.500 2.500 0 0 1 5.500 4z"/><path d="M13 22l-.800 5M19 22l.800 5M9.500 27.500h13"/><path class="desce" d="M16 8v9M12.300 13.600 16 17.300l3.700-3.700"/>',
  Mac: '<path class="vidro" d="M7.500 5h17A2.500 2.500 0 0 1 27 7.500V21H5V7.500A2.500 2.500 0 0 1 7.500 5z"/><path d="M1.800 24.300h28.400c0 1.700-1.300 2.900-3 2.900H4.800c-1.700 0-3-1.200-3-2.900z"/><path class="desce" d="M16 8.300v8.200M12.500 13.200 16 16.700l3.500-3.500"/>'
};
function seloPC(x, attr) { return '<button type="button" class="selopc' + (x === PC ? ' seu' : '') + '" ' + (attr || 'data-faz="baixar' + x + '"') + ' title="Baixar o Fêstiflix para ' + x + '" aria-label="Baixar o Fêstiflix para ' + x + '"><svg viewBox="0 0 32 32" aria-hidden="true">' + APARELHO[x] + '</svg><span><small>Baixar para</small><b>' + x + '</b></span></button>'; }
function selosPC(attr) { return (PC === 'Mac' ? ['Mac', 'Windows'] : ['Windows', 'Mac']).map(function (x) { return seloPC(x, attr && attr(x)); }).join(''); }
/* e no menu lateral os dois ficam sempre: um clique já baixa */
function botoesPC() {
  if (!PC || noApp || $('#menu .baixadores')) return; var d = document.createElement('div'); d.className = 'pe baixadores'; d.innerHTML = selosPC(); $('#menu').appendChild(d); corpo.classList.add('compc', 'combaixa');
}
/* dentro do programa, o mesmo lugar é da tela cheia da janela inteira. A versão 1.0 dele ainda não tem esse pedido, e aí vale a tela cheia da página */
function botaoTela() {
  var X = window.FestiflixPC; if (!X || $('#menu .telapc')) return; var b = document.createElement('button'), ja = false; b.className = 'pe telapc'; b.dataset.faz = 'telapc';
  function pinta(s) { ja = !!s; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (ja ? 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5') + '"/></svg><span>' + (ja ? 'Sair da tela cheia' : 'Tela cheia') + '</span>'; b.title = (ja ? 'Sair da tela cheia' : 'Tela cheia') + ' (F11)'; b.setAttribute('aria-pressed', ja); }
  FAZ.telapc = function () { if (X.telaCheia) return X.telaCheia(!ja).then(pinta); if (cheia()) sairDaTelaCheia(); else document.documentElement.requestFullscreen().catch(function () {}); };
  if (X.telaCheia) { X.aoMudarTela(pinta); X.telaCheia().then(pinta); } else document.addEventListener('fullscreenchange', function () { pinta(cheia()); });
  pinta(false); $('#menu').appendChild(b); corpo.classList.add('compc');
}
/* relógio e barras andam sozinhos; quem volta ao app depois de um tempo encontra a tela em dia */
function emDia() {
  var v = vistas.inicio; if (!v || document.hidden) return; andarGuia(); pintarPassagem();
  if (viva !== v || !(player.hidden || player.classList.contains('mini')) || Date.now() - (v._quando || 0) < 6e5 || v.scrollTop > 40 || corpo.classList.contains('teclado')) return;
  var velha = grade && Date.now() / 6e4 - grade.t > 200; (velha ? Promise.all([carregarGrade(true), carregarCenas(true), carregarCasa(true)]) : Promise.resolve()).then(function () { if (viva === v && v.scrollTop <= 40) telaInicio(); });
}
setInterval(emDia, 30000); document.addEventListener('visibilitychange', emDia);

/* ---------- celular: o programa embaixo do vídeo, e a luz da imagem em volta ---------- */
var luz = null, pincel = null;
function pintarPassagem() {
  if (!cel || !atual) return; var e = $('#passagem'), c = atual, p = c.o ? null : passando(c); if (!e) return;
  e.innerHTML = '<div class="quem">' + quadro(c) + '<div><h2>' + esc(p ? p.t : c.n) + '</h2><p>' + (p ? esc(c.n) : c.o ? bandeira(c.p) + esc(nota(c) || nomeIdioma(c.o[0])) : esc(GRUPOS[temaDe(c)][1])) + '</p></div><button class="redondo estrelar" data-faz="favoritar" aria-label="Favoritar"><svg viewBox="0 0 24 24"><path d="m12 4.300 2.400 5 5.400.7-4 3.800 1 5.400-4.800-2.600-4.800 2.600 1-5.400-4-3.800 5.400-.7z"/></svg></button></div>' +
    (p ? '<p class="tempo">' + p.de + andamento(p) + p.ate + '</p>' + (p.dep ? '<p class="depois">A seguir: ' + esc(p.dep) + '</p>' : '') : '') +
    htmlQuais(c) + '<div class="pilulas">' + '<button data-faz="tv"' + (c.o ? ' data-lingua="' + esc(viva && viva === vistas.idioma && c.o.indexOf(viva._k) >= 0 ? viva._k : c.o[0]) + '"' : '') + '><svg viewBox="0 0 24 24"><path d="M4 5.500h16v11H4zM9 20h6"/></svg>Modo TV</button>' + '<button data-faz="telacheia"><svg viewBox="0 0 24 24"><path d="M4 9V4.500h4.500M15.500 4.500H20V9M20 15v4.500h-4.500M8.500 19.500H4V15"/></svg>Tela cheia</button><button data-faz="qualidade"><svg viewBox="0 0 24 24"><path d="M4 8h9M17.500 8H20M4 16h2.500M11 16h9"/><circle cx="15.200" cy="8" r="2.200"/><circle cx="8.800" cy="16" r="2.200"/></svg>Qualidade</button><button data-faz="semimagem"><svg viewBox="0 0 24 24"><path d="M4 5.500h12M19.500 7v9.500H9M5.500 16.500H4V8M9 20h6M4 4l16 16"/></svg>Sem imagem?</button></div>';
}
/* os outros números do mesmo canal, na ordem */
function irmaos(c) { var k = partes(c).k; return !k || !contexto ? [] : contexto.canais.filter(function (x) { return partes(x).k === k && (x === c || visivel(x)); }).sort(function (a, b) { return partes(a).x - partes(b).x; }); }
function htmlQuais(c) { var l = irmaos(c), rs; if (l.length < 2) return ''; rs = rotulos(l); return '<div class="quais" role="group" aria-label="Opções deste canal">' + l.map(function (x, i) { return '<button data-num="' + esc(x.i) + '"' + (x === c ? ' class="sim" aria-current="true"' : '') + ' aria-label="Opção ' + esc(rs[i]) + '">' + esc(rs[i]) + '</button>'; }).join('') + '</div>'; }
/* amostra pequena e borrada do vídeo. Onde o navegador não deixa copiar a imagem, fica só o roxo */
setInterval(function () {
  if (!cel || !atual || tv || player.hidden || document.hidden || player.classList.contains('mini') || video.paused || !video.videoWidth || !emPe()) return;
  if (!luz) { luz = $('#luz'); pincel = luz && luz.getContext && luz.getContext('2d'); } if (!pincel) return;
  try { pincel.globalAlpha = .3; pincel.drawImage(video, 0, 0, luz.width, luz.height); } catch (e) {}
}, 240);

/* arrastar o vídeo para baixo leva o player junto com o dedo */
(function () {
  var t = $('#tela'), y0 = 0, x0 = 0, d = 0, indo = false, vale = false, t0 = 0;
  function solta(dur) { player.style.transition = dur ? 'transform ' + dur + 'ms cubic-bezier(.2,.8,.3,1),border-radius .2s' : ''; }
  t.addEventListener('touchstart', function (e) { vale = cel && !tv && !cheia() && emPe() && !player.classList.contains('mini') && e.touches.length === 1 && !e.target.closest('input'); indo = false; d = 0; if (vale) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); } }, { passive: true });
  t.addEventListener('touchmove', function (e) {
    if (!vale) return; var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!indo) { if (Math.abs(x) < 6 && Math.abs(y) < 6) return; if (y < Math.abs(x) * 1.2) { vale = false; return; } indo = true; y0 += y; y = 0; player.classList.remove('subindo'); solta(0); }
    if (e.cancelable) e.preventDefault(); toque = null; d = Math.max(0, y); player.style.transform = 'translate3d(0,' + d + 'px,0) scale(' + (1 - Math.min(.08, d / 5000)) + ')'; player.style.borderRadius = Math.min(38, d / 4) + 'px';
  }, { passive: false });
  function fim() {
    if (!vale || !indo) { vale = false; return; } vale = indo = false; var some = d > 130 || (d > 40 && d / (Date.now() - t0) > .6); solta(some ? 200 : 260);
    player.style.transform = some ? 'translate3d(0,100%,0)' : ''; if (!some) player.style.borderRadius = ''; setTimeout(function () { solta(0); if (some) { player.style.visibility = 'hidden'; fechar(); setTimeout(function () { player.style.transform = player.style.borderRadius = player.style.visibility = ''; }, 60); } }, some ? 200 : 270);
  }
  t.addEventListener('touchend', fim, { passive: true }); t.addEventListener('touchcancel', fim, { passive: true });
})();

/* ---------- Modo TV: tela cheia, um canal depois do outro, com número e guia por categoria. Só canais que estão funcionando.
   Sem idioma (tv.k vazio) são os do Brasil; com idioma, os do Mundo que falam aquela língua ---------- */
function canaisTV() { return tv && tv.k ? mundo.filter(function (c) { return c.o.indexOf(tv.k) >= 0; }) : brasil; }
/* no Mundo o número segue a ordem do guia: categoria, país em que a língua é mais falada e nome. Quem está fora do ar guarda o lugar */
function numerarLingua() {
  if (tv._de === mundo) return tv.num; var n = {}, ps = (info.idiomas.filter(function (x) { return x[0] === tv.k; })[0] || [])[5] || [];
  function pais(c) { var i = ps.indexOf(c.p === 'GB' ? 'GB' : c.p); return i < 0 ? 99 : i; }
  canaisTV().map(function (c) { return [temaDe(c), pais(c), limpo(c.n), c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0); }).forEach(function (x, i) { n[x[3].i] = i + 1; }); tv._de = mundo; return n;
}
var tv = null, grade = null, esperaGrade = null, caixaTV = null;
function carregarGrade(denovo) {
  if (!esperaGrade || denovo) esperaGrade = (denovo ? pegarNovo : pegar)('dados/tv.json').then(function (d) { grade = d; }, function () { if (!grade) esperaGrade = null; });
  return esperaGrade;
}
/* o número vem pronto do servidor e não muda de um dia para o outro; canal importado entra no fim */
function numerar() {
  if (tv && tv.k) return numerarLingua();
  var n = {}, fim = 1199, falta = [];
  brasil.forEach(function (c) { var k = grade && grade.n[c.i]; if (k) { n[c.i] = k; if (k > fim) fim = k; } else falta.push(c); });
  if (!grade) fim = 0;
  falta.map(function (c, i) { return [c.m ? 1 : 0, temaDe(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; }).forEach(function (x) { n[x[3].i] = ++fim; });
  return n;
}
function temaDe(c) { return c.g[0] < TEMAS ? c.g[0] : TEMAS - 1; }
/* guardado.dev[id] = [quando, resultado] da conferida feita neste aparelho: 1 no ar, 0 fora, 2 não deu para saber */
function foraDaqui(c) { return soPluto(c) || semHevc(c) || soFora(c); }
function estaNoAr(c) {
  if (foraDaqui(c)) return false;
  var s = guardado.sabe[c.i], d = guardado.dev[c.i], agora = Date.now();
  if (s && !s[1]) return false;
  if (d && d[1] === 0 && (!s || d[0] > s[0])) return false;
  if (s && (c.m || agora - s[0] < 3 * 864e5)) return true;
  if (d && d[1] === 1 && agora - d[0] < 2 * 864e5) return true;
  if (c.m) return naTV && !!d && d[1] === 2;
  return !c.e || c.e === 4 || (c.e === 1 && (nativoHls || naTV));
}
function relistar() {
  if (!tv) return; tv.num = numerar();
  tv.lista = canaisTV().filter(function (c) { return c === tv.pedido || estaNoAr(c); }).sort(function (a, b) { return tv.num[a.i] - tv.num[b.i]; });
  if (!tv.lista.length) tv.lista = canaisTV().slice(0, 1);
  tv.contexto.canais = tv.lista; tvFaixa(); if (tv.guia) tvTemas(true);
}
function ligarTV(k, pedido) {
  k = k || ''; var c = pedido || (atual && (k ? atual.o && atual.o.indexOf(k) >= 0 : !atual.o) ? atual : porId[k ? (guardado.tvk || {})[k] : guardado.tvc]); pararPrevia();
  tv = { k: k, num: {}, lista: [], contexto: { titulo: k ? nomeIdioma(k) : 'Modo TV', canais: [] }, sentido: 1, seguidas: 0, fila: [], guia: false, tema: 0, temas: [], sel: 0, col: 1, digitado: '', pedido: pedido || null, escolhido: pedido ? pedido.i : null };
  if (!caixaTV) montarTV();
  player.classList.add('tv'); player.hidden = false; player.classList.remove('mini', 'guiado'); corpo.classList.remove('min');
  relistar(); tvMedir();
  if (!c || tv.lista.indexOf(c) < 0) c = tv.lista[0];
  tvSintoniza(c); if (k && !pedido) tvNota(nomeIdioma(k) + ': ' + conta(tv.lista.length, 'canal no ar', 'canais no ar'));
  tv.relogio = setInterval(function () { tvFaixa(); if (tv.guia) tvLinhas(); }, 30000);
  tv.dados = setInterval(function () { Promise.all([carregarGrade(true), buscarCanais().catch(function () {})]).then(function () { if (!tv) return; if (atual) atual = porId[atual.i] || atual; relistar(); }); }, 36e5);
  if (!grade) (carregarGrade() || Promise.resolve()).then(relistar);
}
function entrarTV(k) {
  if (tv) return; player._veio = true; enderecar('#tv' + (k ? '/' + k : ''), true); ligarTV(k); tvCheia();
}
function desligarTV() {
  if (!tv) return; clearInterval(tv.relogio); clearInterval(tv.dados); clearTimeout(tv.tNum); clearTimeout(tv.tRede); clearTimeout(tv.tNota); clearTimeout(tv.tTema);
  tv = null; player.classList.remove('tv', 'comguia', 'deitado', 'estreita'); player.style.width = player.style.height = ''; $('.numero', caixaTV).hidden = $('.nota', caixaTV).hidden = true; sairDaTelaCheia(); desligar();
}
/* a página inteira, e não só o player: em tela cheia o navegador não deixa o player girar */
function tvCheia() { var r = document.documentElement, pedir = r.requestFullscreen || r.webkitRequestFullscreen; if (cheia() || naTV || !pedir) return; try { var p = pedir.call(r); if (p && p.then) p.then(deitar, function () {}); else deitar(); } catch (e) {} }
function tvTrocaCheia() { if (cheia()) { tv.cheia = false; sairDaTelaCheia(); } else tvCheia(); }
/* no celular em pé a imagem deita sozinha: é só virar o aparelho, mesmo com o giro de tela travado */
function tvMedir() {
  if (!tv) return; var w = window.innerWidth, h = alturaReal(), deita = h > w && 'ontouchstart' in window && w <= 820 && !naTV; if (deita) { var t = w; w = h; h = t; }
  player.classList.toggle('deitado', deita); player.classList.toggle('estreita', w < 760); player.style.width = w + 'px'; player.style.height = h + 'px'; player.style.setProperty('--tvh', Math.round(h * (h < 430 ? .3 : .34)) + 'px');
  caixaTV.style.fontSize = Math.max(13, Math.min(34, h * .026)).toFixed(1) + 'px'; if (tv.guia) tvRolar();
}
window.addEventListener('resize', tvMedir);

/* ---------- Modo TV: trocar de canal ---------- */
function tvZap(d, deNum) {
  var l = tv.lista, n = deNum || tv.num[atual.i], k; tv.sentido = d; tv.escolhido = null; if (!deNum) tv.seguidas = 0;
  if (d > 0) { for (k = 0; k < l.length && tv.num[l[k].i] <= n; k++); if (k === l.length) k = 0; }
  else { for (k = l.length - 1; k >= 0 && tv.num[l[k].i] >= n; k--); if (k < 0) k = l.length - 1; }
  tvSintoniza(l[k]);
}
/* no Mundo muito canal é bloqueado por país: enquanto um abre, o servidor dele e o dos próximos são perguntados. Quem recusa é pulado na hora, sem esperar o player desistir */
function tvSintoniza(c) {
  sintonizar(c, tv.contexto); if (!tv.k) return; var minha = vez, k = tv.lista.indexOf(c), n = tv.lista.length, i, x;
  ronda.curso[c.i] = 1; testarCanal(c).then(function (r) { delete ronda.curso[c.i]; if (!r || r[0] !== 0 || !tv || minha !== vez || !player.classList.contains('sintonizando')) return; internetBoa().then(function (boa) { if (boa && tv && minha === vez && player.classList.contains('sintonizando')) tvFalhou(); }); }, function () { delete ronda.curso[c.i]; });
  for (i = 1; i <= (naTV ? 2 : 4) && i < n; i++) { x = tv.lista[(k + i * tv.sentido + n * 8) % n]; if (x && x !== c && !ronda.curso[x.i] && testadoHa(x) > 18e5) (function (y) { ronda.curso[y.i] = 1; sondar(y).then(function (r) { anotar(y, r); }); })(x); }
}
function tvIr(c) { tv.sentido = 1; tv.seguidas = 0; tv.escolhido = c.i; if (c === atual && !player.classList.contains('semsinal')) return mostrarControles(); tvSintoniza(c); }
function tvDigito(n) {
  if (tv.guia) tvGuia(false); clearTimeout(tv.tNum); tv.digitado = (tv.digitado + n).replace(/^0+/, '').slice(0, 4); if (!tv.digitado) return;
  var c = tv.lista.filter(function (x) { return tv.num[x.i] === +tv.digitado; })[0], el = $('.numero', caixaTV); el.hidden = false; $('b', el).textContent = tv.digitado; $('span', el).textContent = c ? c.n : '';
  tv.tNum = setTimeout(tvConfirma, tv.digitado.length > 3 ? 500 : 1700);
}
/* número sem canal no ar leva ao seguinte que existe */
function tvConfirma() {
  clearTimeout(tv.tNum); var n = +tv.digitado, l = tv.lista; tv.digitado = ''; $('.numero', caixaTV).hidden = true; if (!n) return;
  tvIr(l.filter(function (x) { return tv.num[x.i] >= n; })[0] || l[l.length - 1]);
}
function tvTocou() { tv.seguidas = 0; tv.fila = []; tv.tocou = atual.i; delete guardado.quedas[atual.i]; if (guardado.dev[atual.i]) delete guardado.dev[atual.i]; if (tv.k) (guardado.tvk = guardado.tvk || {})[tv.k] = atual.i; else guardado.tvc = atual.i; salvar(); setTimeout(rondar, 1200); }
function temInternet() {
  if (navigator.onLine === false) return Promise.resolve(false);
  return noMaximo(fetch('icones/icone.svg?' + Date.now(), { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; }), 6000, false);
}
/* o canal não abriu: sai da lista e a TV segue para o próximo. Se o problema é a internet, nenhum canal é culpado */
function tvFalhou() {
  var c = atual, minha = vez;
  temInternet().then(function (tem) {
    if (!tv || minha !== vez) return;
    if (!tem) { $('#sintonia .aviso').textContent = 'Sem internet. Tentando de novo'; tv.tRede = setTimeout(function () { if (tv && minha === vez) sintonizar(c, tv.contexto); }, 5000); return; }
    var n = tv.num[c.i], caiu = tv.tocou === c.i, quis = tv.escolhido === c.i; tv.tocou = null; if (tv.pedido === c) tv.pedido = null;
    guardado.sabe[c.i] = [Date.now(), 0]; guardado.quedas[c.i] = (guardado.quedas[c.i] || 0) + 1; sujo = true; salvar(); tv.fila.push(c.i);
    if (++tv.seguidas >= (tv.k ? 25 : 6)) {
      tv.fila.forEach(function (i) { delete guardado.sabe[i]; delete guardado.quedas[i]; }); tv.fila = []; tv.seguidas = 0; relistar();
      player.classList.remove('sintonizando'); player.classList.add('semsinal'); $('#sintonia .aviso').textContent = (tv.k ? 'Vinte e cinco' : 'Seis') + ' canais seguidos não abriram. A internet pode estar lenta agora.';
      $('#sintonia .acoes').innerHTML = '<button class="botao forte" data-faz="tocar">Tentar de novo</button>'; return mostrarControles();
    }
    relistar(); if (caiu || quis) tvNota(c.n + (caiu ? ' saiu do ar' : ' está fora do ar agora')); tvZap(tv.sentido, n);
  });
}
function tvNota(t) { var e = $('.nota', caixaTV); e.textContent = t; e.hidden = false; clearTimeout(tv.tNota); tv.tNota = setTimeout(function () { e.hidden = true; }, 4200); }

/* ---------- Modo TV: conferir em silêncio. Canal que caiu some antes de a pessoa chegar nele, e o que voltou reaparece ---------- */
/* a falha só vale se a internet daqui estiver boa */
var tPing = 0, ping = null;
function internetBoa() { if (!ping || Date.now() - tPing > 15000) { tPing = Date.now(); ping = noMaximo(fetch('sw.js?' + tPing, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; }), 4000, false); } return ping; }
var provas = 0, filaProvas = [];
function provar(u, soSom) { return new Promise(function (ok) { filaProvas.push([u, ok, soSom]); proximaProva(); }); }
function proximaProva() {
  if (provas >= 3 || !filaProvas.length) return; var x = filaProvas.shift(), v = document.createElement('video'), t, fim = false; provas++;
  function acaba(r) { if (fim) return; fim = true; clearTimeout(t); v.onloadeddata = v.oncanplay = v.onloadedmetadata = v.onerror = null; try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} if (v.parentNode) v.parentNode.removeChild(v); provas--; x[1](r); proximaProva(); }
  /* com um canal tocando ou o app escondido, fica para depois: null = não testou */
  if (!player.hidden || document.hidden) return acaba(null);
  v.muted = true; ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture'].forEach(function (a) { v.setAttribute(a, ''); }); v.preload = 'auto'; v.tabIndex = -1; v.className = 'prova'; v.setAttribute('aria-hidden', 'true'); corpo.appendChild(v);
  v.onloadedmetadata = function () { if (v.videoWidth) acaba(1); }; v.onloadeddata = v.oncanplay = function () { if (v.videoWidth || x[2]) return acaba(1); setTimeout(function () { acaba(v.videoWidth ? 1 : 0); }, 1500); }; v.onerror = function () { acaba(0); }; t = setTimeout(function () { acaba(0); }, 9000);
  v.src = x[0]; var p; try { p = v.play(); } catch (e) {} if (p && p.catch) p.catch(function (e) { if (e && e.name === 'NotAllowedError') acaba(null); });
}
function sondar(c) { return testarCanal(c).then(function (r) { return !r || r[0] === 1 ? r : internetBoa().then(function (boa) { return boa ? r : null; }); }); }
function testarCanal(c) {
  if (c.st && !(c._quando && Date.now() - c._quando < 45000)) return renovarLinks(c, 9000).then(function (r) { return r === null ? [2, ''] : r === false ? [0, ''] : testarCanal(c); });
  var es = enderecos(c), us = es.filter(function (u) { return !semCadeado(u) && /m3u8|jmp2\.uk/i.test(u); }).slice(0, 3), de = us.slice();
  if (guardado.ponte && c.m) es.slice(0, 3).forEach(function (u) { var x = emLista(u); if (/m3u8/i.test(x)) { us.push(pelaPonte(x)); de.push(u); } });
  var pode = !!window.AbortController, pior = us.length ? 0 : 2, bom = '';
  function busca(u, soCabeca) {
    var corte = pode ? new AbortController() : null, t = setTimeout(function () { if (corte) corte.abort(); }, 9000);
    return noMaximo(fetch(u, { credentials: 'omit', cache: 'no-store', signal: corte ? corte.signal : undefined }).then(function (r) { if (soCabeca) { if (corte) corte.abort(); return { ok: r.ok }; } return r.text().then(function (x) { return { ok: r.ok, url: r.url || u, x: x }; }); }), 9500, null)
      .then(function (r) { clearTimeout(t); if (!r) throw new Error('demora'); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function depois(r, marca) { var l = r.x.split(/\r?\n/), achou = null, k; for (k = 0; k < l.length; k++) if (l[k].indexOf(marca) === 0) { while (++k < l.length && (!l[k] || l[k][0] === '#')); if (l[k]) { achou = l[k].trim(); if (marca === '#EXT-X-STREAM-INF') break; } } return achou && new URL(achou, r.url).href; }
  function um(i) {
    if (i >= us.length) return pior;
    return busca(us[i]).then(function (r) {
      if (!r.ok || r.x.indexOf('#EXTM3U') < 0) return 0; var v = depois(r, '#EXT-X-STREAM-INF');
      return (v ? busca(v) : Promise.resolve(r)).then(function (m) { var p = m.ok && depois(m, '#EXTINF'); if (!p) return 0; if (!pode) return 1; return busca(p, true).then(function (s) { return s.ok ? 1 : 0; }, function () { return apple ? 1 : 2; }); });
    }).catch(function () { return 2; }).then(function (x) { if (x === 1) { bom = de[i]; return 1; } if (x === 2) pior = 2; return um(i + 1); });
  }
  /* canal importado que não deixa o site perguntar: tenta abrir de verdade, pelos mesmos caminhos do player */
  function experimentar() {
    var rs = roteiro(c).filter(function (r) { return r[1] === 'n' || !/m3u8|jmp2\.uk/i.test(r[3] || r[0]); }).slice(0, 4), pulou = false;
    return (function vai(i) {
      if (i >= rs.length) return Promise.resolve(pulou ? null : [0, '']);
      return (rs[i][1] === 'n' ? provar(rs[i][0], c.g.indexOf(5) >= 0) : busca(rs[i][0], true).then(function (r) { return r.ok ? 1 : 0; }, function () { return 0; })).then(function (x) { if (x === 1) return [1, rs[i][3] || rs[i][0]]; if (x === null) pulou = true; return vai(i + 1); });
    })(0);
  }
  return Promise.resolve(um(0)).then(function (x) { return x === 2 && c.m && !naTV ? experimentar() : [x, x === 1 ? bom : '']; });
}
/* quem caiu espera cada vez mais antes de ganhar outra chance: 20 min, 1 h, 3 h, 9 h, 1 dia.
   No Modo TV confere primeiro os vizinhos do canal e depois todos; no modo normal, os que sumiram e os que a pessoa mais usa */
var ronda = { n: 0, curso: {}, pulou: {} };
function proximoATestar() {
  var agora = Date.now(), H = 36e5, i, c, vistos = {}, sumidos = [], resto = [];
  function velho(x, h) { var d = guardado.dev[x.i]; return !ronda.curso[x.i] && !(agora - ronda.pulou[x.i] < 3e5) && (!d || agora - d[0] > h * H); }
  if (tv) { var k = tv.lista.indexOf(atual), n = tv.lista.length; for (i = 1; i <= (tv.k ? 10 : 4) && k >= 0; i++) { c = tv.lista[(k + i) % n]; if (velho(c, .5)) return c; if (i < 3) { c = tv.lista[(k - i + n) % n]; if (velho(c, .5)) return c; } } }
  function olhar(x) {
    if (!x || vistos[x.i] || x === atual || ronda.curso[x.i] || foraDaqui(x)) return; vistos[x.i] = 1; var s = guardado.sabe[x.i];
    if (s && !s[1]) { if (agora - s[0] > [.33, 1, 3, 9, 24][Math.min(4, (guardado.quedas[x.i] || 1) - 1)] * H && velho(x, 1)) sumidos.push(x); }
    else if (!visivel(x)) { if (velho(x, x.o ? 12 : 1)) sumidos.push(x); } else if (tv && velho(x, 12)) resto.push(x);
  }
  /* uma língua pode ter quase dois mil canais: confere só a vizinhança, para não gastar a internet à toa */
  if (tv && tv.k) { var tl = canaisTV().sort(function (a, b) { return tv.num[a.i] - tv.num[b.i]; }), onde = tl.indexOf(atual); tl.slice(Math.max(0, onde - 15), onde + 45).forEach(olhar); return sumidos[0] || resto[0]; }
  brasil.forEach(olhar); if (sumidos.length) return sumidos[0]; if (tv) return resto[0];
  Object.keys(guardado.sabe).forEach(function (id) { if (!guardado.sabe[id][1]) olhar(porId[id]); });
  if (viva && viva === vistas.idioma && viva._canais) viva._canais.forEach(olhar);
  if (sumidos.length) return sumidos[0];
  var meus1 = guardado.fav.slice(0, 30).concat(guardado.rec).map(function (id) { return porId[id]; }).concat(doGrupo(brasil, 0));
  return meus1.filter(function (x) { return x && x !== atual && !foraDaqui(x) && visivel(x) && velho(x, 6); })[0];
}
function rondar() {
  if (!brasil.length || ronda.n >= (naTV ? 1 : tv && tv.k || viva && viva === vistas.idioma ? 4 : 2) || document.hidden || navigator.onLine === false || (!player.hidden && player.classList.contains('sintonizando'))) return;
  /* na TV, os testes em segundo plano esperam o controle parar e não disputam a internet com o que está tocando */
  if (naTV && !tv && (Date.now() - ultimaTecla < 12000 || !player.hidden || (window.Cinema && window.Cinema.aberto()))) return;
  var c = proximoATestar(); if (!c) return; ronda.n++; ronda.curso[c.i] = 1;
  sondar(c).then(function (r) { ronda.n--; anotar(c, r); setTimeout(rondar, naTV ? 700 : 150); });
  setTimeout(rondar, 60);
}
function anotar(c, r) {
    var id = c.i; delete ronda.curso[id]; if (!r) { ronda.pulou[id] = Date.now(); return; } var x = r[0], s = guardado.sabe[id]; c = porId[id] || c; var antes = visivel(c), antesTV = estaNoAr(c);
    guardado.dev[id] = x === 1 && r[1] !== c.u[0] ? [Date.now(), x, r[1]] : [Date.now(), x];
    /* o aparelho não conseguiu perguntar: vale o teste do robô, se for mais novo que a falha */
    if (s && !s[1] && (x === 1 || (x === 2 && !(c.e > 1) && Date.parse((info.atualizado || '').replace('Z', ':00Z')) > s[0]))) delete guardado.sabe[id];
    salvar(); if (visivel(c) !== antes || estaNoAr(c) !== antesTV) mudouNoAr(c);
}
/* ---------- conferência dos canais importados, em segundo plano: testa cada um e procura o logo de quem não tem. Começa ao importar e ao puxar a tela; avisa no fim ---------- */
var conf = null, nomesDeLogo = null, ultimaConf = 0;
/* sem ninguém pedir: confere de novo quem está há mais de 6 horas sem teste */
function confereSozinho() { if (meus.length && !naTV && !conf && !tv && player.hidden && !document.hidden && Date.now() - ultimaConf > 6e5 && (guardado.conferir || meus.some(function (c) { return (testadoHa(c) > 216e5 && !foraDaqui(c)) || (!c.l && !c._lv) || (!c.l && !c.lg && c._lm !== 1 && marcaDoNome(c)); }))) conferirMeus(true); }
setInterval(confereSozinho, 45000);
function paisesDe(c) { if (!c.o) return ['BR']; for (var i = 0; i < info.idiomas.length; i++) if (info.idiomas[i][0] === c.o[0]) return info.idiomas[i][5] || []; return []; }
function testadoHa(c) { var d = guardado.dev[c.i], s = guardado.sabe[c.i]; return Date.now() - Math.max(d ? d[0] : 0, s && s[1] ? s[0] : 0); }
function faltaTestar(c) { return !(foraDaqui(c) && !guardado.ponte) && testadoHa(c) > (visivel(c) ? 36e5 : 6e5); }
/* canal com nome de streaming usa a marca que já está no On demand */
var MARCAS_S = { primevideo: 'amp.svg', amazonprimevideo: 'amp.svg', amazonprime: 'amp.svg', 'disney+': 'dnp.svg', disneyplus: 'dnp.svg', 'appletv+': 'atp.svg', appletv: 'atp.svg', appletvplus: 'atp.svg', 'paramount+': 'pmp.svg', paramountplus: 'pmp.svg', hbomax: 'hbm.svg', max: 'hbm.svg', netflix: 'nfx.svg', globoplay: 'gop.svg', crunchyroll: 'cru.svg', mubi: 'mbi.svg', peacock: 'pcp.svg', 'discovery+': 'dpe.webp', discoveryplus: 'dpe.webp' };
function marcaDoNome(c) { var k = partes(c).k.split('|')[0]; return MARCAS_S.hasOwnProperty(k) ? 'marcas/s/' + MARCAS_S[k] : ''; }
function faltaLogo(c) { return c.l ? false : !c.lg && c._lm !== 1 && marcaDoNome(c) ? true : c.lg && !(c._lv < 0) ? c._lv !== 1 : Date.now() + (c._lv || 0) > 2 * 864e5; }
/* logos do próprio Fêstiflix, por nome e país */
function logosDaCasa() { var m = {}; base.br.concat(base.mundo).forEach(function (c) { if (!c.l) return; var k = chaveNome(c.n) + '|' + (c.p || 'BR'); if (!m[k]) m[k] = c; m[c.l] = c; }); return m; }
function conferirMeus(quieto) {
  if (conf) { conf.outra = true; if (!quieto) conf.avisa = true; return true; }
  var testar = meus.filter(faltaTestar).sort(function (a, b) { return testadoHa(b) - testadoHa(a); }), logos = meus.filter(faltaLogo), total = testar.length + logos.length;
  if (!total || navigator.onLine === false) { if (!total) delete guardado.conferir; return false; }
  ultimaConf = Date.now(); conf = { n: 0, total: total, logos: 0, mudou: false }; guardado.conferir = Date.now(); salvar(); passoConf(); var minha = conf;
  var fila = function (l, quantos, fazer) { return new Promise(function (ok) {
    var i = 0, indo = 0; (function mais() {
      if (i >= l.length && !indo) return ok(); var max = player.hidden ? quantos : Math.min(2, quantos);
      while (i < l.length && indo < max) { indo++; noMaximo(Promise.resolve(fazer(l[i++])), 60000).catch(function () {}).then(function () { indo--; minha.n++; passoConf(); mais(); }); }
    })();
  }); };
  var t1 = fila(testar, naTV ? 2 : 6, function (c) { c = porId[c.i]; if (!c || ronda.curso[c.i] || (atual && atual.i === c.i)) return; ronda.curso[c.i] = 1; return sondar(c).then(function (r) { if (navigator.onLine !== false && porId[c.i]) anotar(c, r); else delete ronda.curso[c.i]; }); });
  var t2 = !logos.length ? null : Promise.all([biblioteca('achalogo.js'), carregarMundo().catch(function () {}), nomesDeLogo || pegar('dados/logos.json').then(function (d) { nomesDeLogo = d; }, function () {})]).then(function () {
    var casa = logosDaCasa(); return fila(logos, naTV ? 2 : 4, function (c) { c = porId[c.i]; return c && c.m ? procurarLogo(c, casa, minha) : null; });
  }).catch(function () {});
  Promise.all([t1, t2]).then(function () {
    var outra = conf.outra, avisa = !quieto || conf.avisa, n = conf.logos, mudou = conf.mudou; conf = null; if (navigator.onLine === false) { passoConf(); return; }
    delete guardado.conferir; salvar(); nomesDeLogo = null; if (mudou) gravarMeus().catch(function () {}); pintarMeus();
    if (outra && conferirMeus(!avisa)) return; if (meus.length && (avisa || n)) recado(resumoConf(n), 6500);
  }); return true;
}
function resumoConf(n) {
  var fora = 0, bons = 0; meus.forEach(function (c) { var d = guardado.dev[c.i], s = guardado.sabe[c.i]; if ((d && d[1] === 1) || (!d && s && s[1])) bons++; else if (!visivel(c)) fora++; });
  return 'Tudo atualizado. ' + [conta(bons, 'canal importado no ar', 'canais importados no ar'), fora ? conta(fora, 'fora do ar', 'fora do ar') : '', n ? conta(n, 'logo novo', 'logos novos') : ''].filter(Boolean).join(', ') + '.';
}
function procurarLogo(c, casa, minha) {
  var A = window.AchaLogo, ps = paisesDe(c);
  function vale(u, r, novo) { var era = [c.lg, c.k, c.f].join(); c.lg = u; c._lv = 1; if (r.k) { c.k = r.k; if (r.f) c.f = r.f; else delete c.f; } else { delete c.k; delete c.f; } if (novo) { c.lb = 1; minha.logos++; } if (novo || [c.lg, c.k, c.f].join() !== era) { minha.mudou = true; trocarLogo(c); } }
  return (c.lg && !(c._lv < 0) ? A.ver(c.lg) : Promise.resolve({ ok: false })).then(function (r) {
    if (r.ok) return vale(c.lg, r); if (r.ok === null && !r.wiki) return;
    var mn = marcaDoNome(c); if (mn && c._lm !== 1) { c._lm = 1; return A.ver(mn).then(function (r) { if (r.ok) return vale(mn, r, true); }); }
    var duvida = false, p = A.pistas(c.n), x = null; (p.pais ? [p.pais] : []).concat(ps.slice(0, 14)).some(function (pais) { return p.chaves.some(function (k) { return (x = casa[k + '|' + pais]); }); });
    if (x) { c.l = x.l; if (x.f) c.f = x.f; else delete c.f; if (x.k) c.k = x.k; else delete c.k; c.lb = 1; minha.logos++; minha.mudou = true; return trocarLogo(c); }
    var us = nomesDeLogo ? A.procurar(nomesDeLogo, c.n, ps, c.t) : [];
    return (function tenta(i) { if (i >= us.length) { if (nomesDeLogo && !duvida) { c._lv = -Date.now(); minha.mudou = true; } return; } return A.ver(us[i]).then(function (r) { if (r.ok) return vale(us[i], r, true); if (r.ok === null) duvida = true; return tenta(i + 1); }); })(0);
  });
}
/* troca o logo onde o canal estiver na tela, sem redesenhar nem mexer na rolagem */
function trocarLogo(c) {
  $$('[data-gp]').forEach(function (b) { var g = gruposV[b.dataset.gp], r = porId[b.dataset.i], v = $('.vidro', b); if (g && v && r !== c && r && !r.l && !r.lg && g.l.indexOf(c.i) >= 0) { b.dataset.i = c.i; v.outerHTML = quadro(c); } });
  $$('[data-i="' + c.i.replace(/["\\]/g, '\\$&') + '"] .vidro').forEach(function (v) { var t = document.createElement('div'), e = $('.estrela', v); t.innerHTML = v.closest('.abre') ? placaDe(c) : quadro(c); var n = t.firstChild; if (e) n.appendChild(e); v.parentNode.replaceChild(n, v); });
}
function passoConf() { var x = $('.passoconf'); if (x) { x.hidden = !conf; if (conf) x.textContent = 'Conferindo os canais e procurando logos: ' + conf.n.toLocaleString('pt-BR') + ' de ' + conf.total.toLocaleString('pt-BR'); } }
setInterval(rondar, 4000);
(function () { var t = Date.now(); Object.keys(guardado.dev).forEach(function (k) { if (t - guardado.dev[k][0] > (guardado.dev[k][1] === 0 ? 30 : 4) * 864e5) delete guardado.dev[k]; }); })();
/* um canal caiu ou voltou: as listas acompanham sem tirar a pessoa do lugar */
var tMudou;
function mudouNoAr(c) {
  sujo = true; ['brasil', 'idioma'].forEach(function (k) { if (vistas[k]) vistas[k]._velha = true; }); if (tv) return relistar();
  $$('[data-gp]').forEach(function (b) { var g = gruposV[b.dataset.gp]; if (g && g.l.indexOf(c.i) >= 0) refazerGrupo(b); });
  if (!visivel(c) && viva !== vistas.importar) $$('.canal[data-i="' + c.i.replace(/["\\]/g, '\\$&') + '"]:not([data-gp]),.cartao[data-i="' + c.i.replace(/["\\]/g, '\\$&') + '"]:not(.ativa)').forEach(function (b) { if (b.parentNode) b.parentNode.removeChild(b); });
  clearTimeout(tMudou); tMudou = setTimeout(function () { if (!viva || tv || viva.scrollTop > 10 || (corpo.classList.contains('teclado') && player.hidden)) return; if (viva === vistas.inicio && cel && !$('.cartao.passando')) { telaInicio(); sujo = false; } else if (viva === vistas.favoritos) telaFavoritos(); else if (viva._velha) renovar(viva); }, 5000);
}
/* refaz a lista com a mesma categoria, o mesmo país e na mesma altura */
function renovar(v) { var e = v._estado && v._estado(), t = v.scrollTop; if (v === vistas.brasil) { telaBrasil(); } else if (v === vistas.idioma && v._k) { var k = v._k; telaLista('idioma', $('h1', v).textContent, conta(vivos(v._canais).length, 'canal no ar agora.', 'canais no ar agora.'), v._canais, true, v._ps); vistas.idioma._k = k; } if (v._estado && e) v._estado(e); v.scrollTop = t; }

/* ---------- Modo TV: o que aparece por cima da imagem ---------- */
function montarTV() {
  caixaTV = document.createElement('div'); caixaTV.id = 'tv';
  var b = function (faz, rotulo, d) { return '<button data-tv="' + faz + '" aria-label="' + rotulo + '"><svg viewBox="0 0 24 24">' + d + '</svg></button>'; };
  caixaTV.innerHTML = '<div class="faixa"></div>' +
    '<div class="maos"><div class="topo"><button data-tv="guia" class="escrito"><svg viewBox="0 0 24 24"><path d="M4 6.500h3M10 6.500h10M4 12h3M10 12h10M4 17.500h3M10 17.500h10"/></svg>Guia</button>' +
    b('fav', 'Favoritar', '<path d="m12 4.300 2.400 5 5.400.7-4 3.800 1 5.400-4.800-2.600-4.800 2.600 1-5.400-4-3.800 5.400-.7z"/>') + b('som', 'Som', '<path d="M4 9.500v5h3.600L12 18.200V5.800L7.600 9.500z"/><path class="onda" d="M15.400 9.200a4 4 0 0 1 0 5.600M17.800 6.800a7.400 7.400 0 0 1 0 10.400"/><path class="xis" d="m15.800 9.800 4.400 4.400M20.200 9.800l-4.400 4.400"/>') +
    (!naTV && !('ontouchstart' in window) ? '<input class="voltv" type="range" min="0" max="1" step="0.02" aria-label="Volume">' : '') + (!naTV && (player.requestFullscreen || player.webkitRequestFullscreen) ? b('cheia', 'Tela cheia', '<path d="M4 9V4.500h4.500M15.500 4.500H20V9M20 15v4.500h-4.500M8.500 19.500H4V15"/>') : '') +
    (naTV ? '' : b('qual', 'Qualidade', '<path d="M4 8h9M17.500 8H20M4 16h2.500M11 16h9"/><circle cx="15.200" cy="8" r="2.200"/><circle cx="8.800" cy="16" r="2.200"/>')) + (!naTV && document.pictureInPictureEnabled ? b('pip', 'Janela flutuante', '<path d="M4 5.500h16v13H4z"/><path d="M12.500 11.500H18V16h-5.500z" fill="currentColor"/>') : '') + b('sair', 'Fechar', '<path d="m6 6 12 12M18 6 6 18"/>') + '</div>' +
    '<div class="troca">' + b('mais', 'Próximo canal', '<path d="m6 15 6-6 6 6"/>') + '<i>CH</i>' + b('menos', 'Canal anterior', '<path d="m6 9 6 6 6-6"/>') + '</div></div>' +
    '<div class="numero" hidden><b></b><span></span></div><p class="nota" role="status" hidden></p>' +
    '<div class="guiatv"><button data-tv="guia" class="volta" aria-label="Fechar o guia"><svg viewBox="0 0 24 24"><path d="M4 9V4.500h4.500M15.500 4.500H20V9M20 15v4.500h-4.500M8.500 19.500H4V15"/></svg></button><div class="sobre"></div><div class="temas"></div><div class="linhas"></div></div>';
  player.appendChild(caixaTV); var vt = $('.voltv', caixaTV); if (vt) { vt.value = guardado.mudo ? 0 : guardado.vol; vt.addEventListener('input', function () { volume(+vt.value, false); mostrarControles(); }); vt.addEventListener('keydown', function (e) { e.stopPropagation(); }); }
  var ls = $('.linhas', caixaTV);
  ls.addEventListener('mousemove', function (e) { var b = e.target.closest('[data-tvc]'); if (b && !corpo.classList.contains('teclado') && !('ontouchstart' in window) && (+b.dataset.tvc !== tv.sel || !tv.col)) tvMarcar(+b.dataset.tvc, 1, true); });
  player.addEventListener('wheel', function (e) { if (!tv || tv.guia || Math.abs(e.deltaY) < 12 || Date.now() - (tv.roda || 0) < 420) return; tv.roda = Date.now(); tvZap(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  player.addEventListener('touchmove', function (e) { if (tv && e.cancelable && !e.target.closest('.linhas,.temas')) e.preventDefault(); }, { passive: false });
}
function horas(m) { return new Date((grade.t + m) * 6e4).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
/* [título agora, começo, fim, título seguinte] */
/* alguns canais mandam o título todo em maiúsculas. Siglas ficam como estão */
function brando(t) {
  if (t !== t.toUpperCase() || !/[A-ZÀ-Ý]{4}/.test(t) || (!/\s/.test(t) && !/^[A-ZÀ-Ý]{6,}$/.test(t))) return t; var ini = true;
  return t.split(' ').map(function (w) { var so = w.replace(/[^A-ZÀ-Ý]/g, ''), sigla = /^(CNN|SBT|RIT|JP|TV|NBA|NFL|UFC|WWE|MMA|F1|BBB|GP|FM|MTV|BET|UOL|CJ|K-?POP|DJ|EUA|II|III|IV|VI|VII|VIII|IX)$/.test(so) || (so.length > 1 && !/[AEIOUYÀ-Ý]/.test(so)); var r = sigla || !so ? w : w.toLowerCase(); if (ini && so) { r = r.replace(/[a-zà-ý]/, function (x) { return x.toUpperCase(); }); ini = false; } if (/[.!?:]$/.test(w) || w === '-') ini = true; return r; }).join(' ');
}
function passando(c) {
  var p = grade && grade.p[c.i]; if (!p) return null; var m = Date.now() / 6e4 - grade.t, k = -1; for (var i = 0; i < p.length; i += 2) if (p[i] <= m) k = i; else break;
  if (k < 0 || !legivel(p[k + 1]) || limpo(p[k + 1]) === limpo(c.n)) return null; var fim = p[k + 2];
  return { t: brando(p[k + 1]), de: horas(p[k]), ate: fim === undefined ? '' : horas(fim), feito: fim === undefined ? 0 : Math.max(2, Math.min(100, (m - p[k]) / (fim - p[k]) * 100)), dep: legivel(p[k + 3]) ? brando(p[k + 3]) : '' };
}
function placaDe(c) { return '<span class="vidro' + fundoDe(c) + '"' + estiloDe(c) + '>' + (c.l || c.lg ? marca(c) : '<b>' + esc(c.n.slice(0, 3)) + '</b>') + '</span>'; }
function textoDe(c) {
  var p = passando(c); if (!p) return '<p class="passa">' + esc(c.n) + '</p><p class="canal2">' + (c.o && c.p ? esc(info.paises[c.p] || '') + (info.paises[c.p] ? ', ' : '') + esc(GRUPOS[temaDe(c)][1].toLowerCase()) : esc(GRUPOS[temaDe(c)][1])) + '</p>';
  return '<p class="passa">' + esc(p.t) + '</p><p class="canal2">' + esc(c.n) + '</p><p class="tempo">' + p.de + '<i><i style="width:' + p.feito.toFixed(0) + '%"></i></i>' + p.ate + (p.dep ? '<span>A seguir: ' + esc(p.dep) + '</span>' : '') + '</p>';
}
function tvFaixa() {
  if (!tv || !atual || !caixaTV) return; $('.faixa', caixaTV).innerHTML = '<b class="num">' + tv.num[atual.i] + '</b>' + placaDe(atual) + '<div class="diz">' + textoDe(atual) + '</div><time>' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + '</time>';
  $('[data-tv=fav]', caixaTV).classList.toggle('sim', guardado.fav.indexOf(atual.i) >= 0);
}

/* ---------- Modo TV: guia ---------- */
function tvDoTema(t) { return t < 0 ? tv.lista.filter(function (c) { return guardado.fav.indexOf(c.i) >= 0; }) : tv.lista.filter(function (c) { return temaDe(c) === t; }); }
function tvGuia(abre) {
  if (!tv) return; tv.guia = abre; player.classList.toggle('comguia', abre); if (!abre) return mostrarControles();
  tv.col = 1; tv.tema = temaDe(atual); tvTemas(); tvMarcar(Math.max(0, tv.linhas.indexOf(atual)), 1);
}
/* fica = a lista mudou por trás: mantém a pessoa na mesma linha */
function tvTemas(fica) {
  var noSel = fica && tv.linhas[tv.sel]; tv.temas = (tvDoTema(-1).length ? [-1] : []); for (var t = 0; t < TEMAS; t++) if (tvDoTema(t).length) tv.temas.push(t);
  if (tv.temas.indexOf(tv.tema) < 0) tv.tema = tv.temas[0];
  $('.temas', caixaTV).innerHTML = tv.temas.map(function (t) { return '<button data-tvt="' + t + '">' + icone(t < 0 ? 'fav' : t) + (t < 0 ? 'Favoritos' : esc(GRUPOS[t][1])) + '</button>'; }).join('');
  tvLinhas(); if (fica) { for (t = 0; noSel && t < tv.linhas.length; t++) if (tv.linhas[t].i === noSel.i) { tv.sel = t; break; } tvMarcar(tv.sel, tv.col, true); }
}
function tvLinhas() {
  tv.linhas = tvDoTema(tv.tema); var el = $('.linhas', caixaTV), topo = el.scrollTop;
  el.innerHTML = tv.linhas.map(function (c, i) {
    var p = passando(c); return '<button data-tvc="' + i + '" class="' + (c === atual ? 'agora' : '') + (i === tv.sel ? ' sel' : '') + '"><b>' + tv.num[c.i] + '</b>' + placaDe(c) + '<span class="nome">' + esc(c.n) + '</span><span class="bloco"' + (p ? ' style="background-size:' + p.feito.toFixed(0) + '% 100%,100% 100%"' : '') + '>' + (p ? esc(p.t) : 'Ao vivo') + '</span>' + (p && p.dep ? '<span class="bloco seguinte"><i>' + p.ate + '</i>' + esc(p.dep) + '</span>' : '') + '</button>';
  }).join(''); el.scrollTop = topo; tvPintar();
}
function tvTema(t, col) {
  function troca() { if (!tv || !tv.troca) return; clearTimeout(tv.tTroca); tv.troca = null; tvLinhas(); $('.linhas', caixaTV).scrollTop = 0; tvMarcar(Math.max(0, tv.linhas.indexOf(atual)), tv.col); }
  tv.tema = t; tv.col = col; clearTimeout(tv.tTroca); tv.troca = troca; if (!naTV || col) return troca();
  /* na TV, passar pelas categorias só acende o nome; os canais entram quando o controle para numa delas */
  $$('.temas>button', caixaTV).forEach(function (b) { var s = +b.dataset.tvt === t; b.classList.toggle('aqui', s); if (s) b.parentNode.scrollTop = b.offsetTop - b.parentNode.clientHeight / 2 + b.offsetHeight / 2; }); tv.tTroca = setTimeout(troca, 180);
}
function tvMarcar(i, col, parado) { if (tv.troca && col) { tv.col = col; tv.troca(); return; } tv.sel = Math.max(0, Math.min(tv.linhas.length - 1, i)); tv.col = col; tvPintar(); if (!parado) tvRolar(); }
function tvPintar() {
  var c = tv.linhas[tv.sel], ls = $('.linhas', caixaTV).children, era = tv.acesa; if (era && era.parentNode) era.classList.remove('sel'); if (!naTV || !era || !era.parentNode) $$('.linhas>button.sel', caixaTV).forEach(function (b) { b.classList.remove('sel'); }); tv.acesa = ls[tv.sel]; if (tv.acesa) tv.acesa.classList.add('sel');
  $$('.temas>button', caixaTV).forEach(function (b) { b.classList.toggle('aqui', +b.dataset.tvt === tv.tema); }); $('.guiatv', caixaTV).classList.toggle('nostemas', !tv.col);
  if (c) $('.sobre', caixaTV).innerHTML = '<b class="num">' + tv.num[c.i] + '</b><div class="diz">' + textoDe(c) + '</div>';
}
function tvRolar() {
  [['.linhas', '.sel'], ['.temas', '.aqui']].forEach(function (x) { var p = $(x[0], caixaTV), e = $(x[1], p); if (e) p.scrollTop = e.offsetTop - p.clientHeight / 2 + e.offsetHeight / 2; });
}
function tvEscolhe(i) { var c = tv.linhas[i]; if (!c) return; tvGuia(false); tvIr(c); }

/* ---------- Modo TV: controle remoto, teclado, dedo e mouse ---------- */
function tvTecla(c, k, dir, repete) {
  var g = tv.guia, acao = $('#sintonia .acoes button'), n = /^[0-9]$/.test(k) ? +k : c >= 48 && c <= 57 ? c - 48 : c >= 96 && c <= 105 ? c - 96 : -1, sobe = c === 427 || c === 33 || k === 'PageUp' || k === 'ChannelUp', desce = c === 428 || c === 34 || k === 'PageDown' || k === 'ChannelDown'; corpo.classList.add('teclado');
  if (n >= 0) { tvDigito(n); return true; }
  if (c === 10009 || c === 461 || k === 'Escape' || k === 'Backspace') { if (repete) return true; if (tv.digitado) { tv.digitado = ''; clearTimeout(tv.tNum); $('.numero', caixaTV).hidden = true; } else if (g) tvGuia(false); else fechar(); return true; }
  if (k === 'm') { tvFaz('som'); return true; } if (k === 'f') { telaCheia(); return true; } if (k === 'g' || k === 'l' || c === 458) { tvGuia(!g); return true; } if (c === 457 || k === 'i') { mostrarControles(); return true; }
  if (g) {
    if (sobe || desce) tvMarcar(tv.sel + (desce ? 6 : -6), 1);
    else if (dir === 'cima' || dir === 'baixo') { var d = dir === 'baixo' ? 1 : -1; if (tv.col) tvMarcar(tv.sel + d, 1); else { var t = tv.temas[Math.max(0, Math.min(tv.temas.length - 1, tv.temas.indexOf(tv.tema) + d))]; if (t !== tv.tema) tvTema(t, 0); } }
    else if (dir) tvMarcar(tv.sel, dir === 'direita' ? 1 : 0, true);
    else if (c === 13 || k === 'Enter') { if (repete) return true; if (tv.col) tvEscolhe(tv.sel); else tvMarcar(tv.sel, 1); } else return false;
    return true;
  }
  if (c === 13 || k === 'Enter') { if (repete) return true; if (tv.digitado) tvConfirma(); else if (acao) acao.click(); else tvGuia(true); return true; }
  if (sobe || dir === 'cima') { tvZap(1); return true; } if (desce || dir === 'baixo') { tvZap(-1); return true; }
  if (dir === 'esquerda') { tvGuia(true); return true; } if (dir === 'direita') { mostrarControles(); return true; }
  return false;
}
function tvFaz(f) {
  if (f === 'guia') return tvGuia(!tv.guia); if (f === 'sair') return fechar(); if (f === 'mais') return tvZap(1); if (f === 'menos') return tvZap(-1);
  if (f === 'som') { volume(guardado.vol || 1, !guardado.mudo); tvNota(guardado.mudo ? 'Sem som' : 'Som ligado'); } if (f === 'cheia') tvTrocaCheia(); if (f === 'qual') qualidade(); if (f === 'pip') FAZ.pip(); if (f === 'fav') { favoritar(atual.i); tvFaixa(); } mostrarControles();
}
function tvClique(e, d) {
  if (d && d.tv) return tvFaz(d.tv); if (d && d.tvc) return tvEscolhe(+d.tvc); if (d && d.tvt) return tvTema(+d.tvt, 1);
  if (tv.guia) { if (e.target === video || e.target.closest('#sintonia')) tvGuia(false); return; }
  if ('ontouchstart' in window && Date.now() - (tv.tMostrou || 0) < 9e3 && player.classList.contains('mostra')) { tv.tMostrou = 0; return esconderControles(); }
  tv.tMostrou = Date.now(); mostrarControles();
}
/* x e y já vêm no sentido da imagem, mesmo com o celular em pé */
function tvDeslize(x, y) { if (tv.guia) return; if (Math.abs(y) > 50 && Math.abs(y) > Math.abs(x) * 1.3) tvZap(y < 0 ? 1 : -1); else if (x > 60 && x > Math.abs(y) * 1.3) tvGuia(true); }
['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) { document.addEventListener(t, function () { if (!tv) return; if (cheia()) { tv.cheia = true; setTimeout(tvMedir, 60); } else if (tv.cheia) { tv.cheia = false; if (tv.guia) tvGuia(false); else fechar(); } }); });

/* ---------- app instalado na TV Samsung ---------- */
if (window.tizen) {
  ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'ChannelUp', 'ChannelDown', 'Guide', 'Info', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach(function (k) { try { window.tizen.tvinputdevice.registerKey(k); } catch (e) {} });
  try { window.webapis.appcommon.setScreenSaver(window.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e) {}
}
/* instalado na TV: sem service worker, é aqui que ele percebe a versão nova. O botão Atualizar agora também pergunta por aqui */
var versaoTV = null;
if ((window.tizen || window.appLG) && location.protocol !== 'https:') {
  /* a TV costuma só esconder o app. Ao voltar, e de hora em hora, vê se o site tem versão nova e recarrega quando nada está tocando */
  var cascaTV = '', veCasca = function () { versaoTV().then(function (nova) { if (nova && podeRecarregar() && !tv) recarregar(true); }); };
  versaoTV = function () {
    return fetch(new URL('sw.js?t=' + Date.now(), document.baseURI).href).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { var m = t.match(/zapeia-casca-(\d+)/); if (!m) return false; if (!cascaTV) cascaTV = m[1]; if (m[1] !== cascaTV) versaoNova = true; return m[1] !== cascaTV; }).catch(function () { return false; });
  };
  setTimeout(veCasca, 5000); setInterval(veCasca, 36e5); document.addEventListener('visibilitychange', function () { if (!document.hidden) veCasca(); });
}

/* ---------- partida ---------- */
if (!document.pictureInPictureEnabled && !(video.webkitSupportsPresentationMode && video.webkitSupportsPresentationMode('picture-in-picture'))) $('[data-faz=pip]').hidden = true;
$('[data-faz=airplay]').hidden = true;
if (window.WebKitPlaybackTargetAvailabilityEvent) video.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) { $('[data-faz=airplay]').hidden = e.availability !== 'available'; });
if (iphone) $('#volume').hidden = true;
volume(guardado.vol, guardado.mudo);
window.addEventListener('hashchange', rota); window.addEventListener('popstate', function () { if (location.hash.slice(0, 5) === '#ver/' || !player.hidden) rota(); });
window.addEventListener('online', function () { if (atual && player.classList.contains('semsinal')) FAZ.denovo(); });

/* ---------- atualizar: canais novos, versão nova do Fêstiflix e a coleção guardada no site. No celular, é só puxar a tela para baixo ---------- */
var atualizando = false, registro = null, versaoNova = false;
/* recarregar a página só quando não atrapalha: nada tocando, nenhuma janela aberta e nenhuma lista colada esperando */
function podeRecarregar() { var c = $('#cola'); return !atual && !(window.Cinema && window.Cinema.aberto()) && !$('#boas') && !$('#abertura') && folha.hidden && !achados && !(c && c.value.trim()); }
function pegarNovo(u) {
  return new Promise(function (ok, erro) { var t = setTimeout(function () { erro(new Error('demora')); }, 15000); fetch(u, { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { clearTimeout(t); ok(d); }, function (e) { clearTimeout(t); erro(e); }); });
}
/* redesenha a tela em que a pessoa está, com a mesma busca e os mesmos filtros */
function repintar() {
  var p = antesDoPlayer.split('/'), b = $('#busca'), q = viva === vistas.buscar && b ? b.value : '', e = viva && viva._estado && viva._estado(); pararPrevia();
  refazerTelas(); if (vistas.importar) { pintarMeus(); pintarPonte(); } mostrar(p[0], resto(p));
  if (q) { $('#busca').value = q; $('#busca').oninput(); }
  if (e) setTimeout(function () { if (viva && viva._estado) viva._estado(e); }, 0);
}
function buscarCanais() {
  return pegarNovo('dados/info.json').then(function (i) {
    if (i.atualizado === info.atualizado) return -1;
    return Promise.all([pegarNovo('dados/brasil.json'), base.mundo.length ? pegarNovo('dados/mundo.json') : null]).then(function (r) {
      var tinha = porId, novos = 0; base.br = r[0]; if (r[1]) base.mundo = r[1]; info = i; base.idiomas = i.idiomas; recompor();
      Object.keys(porId).forEach(function (k) { if (!tinha[k]) novos++; }); repintar(); return novos;
    });
  });
}
/* nada aqui pode deixar a pessoa esperando para sempre */
function noMaximo(p, ms, senao) { return new Promise(function (ok, erro) { var t = setTimeout(function () { ok(senao); }, ms); p.then(function (x) { clearTimeout(t); ok(x); }, function (e) { clearTimeout(t); erro(e); }); }); }
function buscarVersao() {
  if (!registro) return versaoTV ? versaoTV() : Promise.resolve(false);
  return Promise.resolve().then(function () { return registro.update(); }).then(function () { return versaoNova || !!(registro.installing || registro.waiting); }, function () { return versaoNova; });
}
function atualizar() {
  if (atualizando) return Promise.resolve(); atualizando = true; var ini = Date.now(), falhou = false, novos = -1, versao = false;
  return noMaximo(Promise.all([buscarVersao(), carregarGrade(true), carregarCenas(true), carregarCasa(true)]), 8000, [false]).then(function (v) { versao = v[0]; return buscarCanais().then(function (n) { novos = n; }, function () { falhou = true; }); })
    .then(function () { if (guardado.nuvem && !falhou) return noMaximo(sincronizar(), 12000); })
    .then(function () { if (!falhou) return noMaximo(cuidarFamilia(), 12000); })
    .then(function () { if (!falhou && window.Cinema && viva === vistas.cinema) return noMaximo(window.Cinema.atualizar(), 9000); })
    .then(function () {
      if (novos < 0 && !falhou) { if (viva === vistas.inicio) { telaInicio(); previa(); } else if (viva === vistas.favoritos) telaFavoritos(); }
      if (versao && meus.length) guardado.conferir = Date.now();
      if (versao && podeRecarregar()) { salvar(); recado('Abrindo a versão nova', 9000); if (versaoNova) recarregar(true); return new Promise(function (ok) { setTimeout(ok, 8000); }); }
      return new Promise(function (ok) { setTimeout(ok, Math.max(0, 700 - (Date.now() - ini))); }).then(function () {
        var fundo = !falhou && conferirMeus(); recado(falhou ? 'Sem internet agora. Seus canais continuam aqui' : versao ? 'Versão nova pronta. Ela entra quando você abrir o Fêstiflix de novo' : novos > 0 ? 'Atualizado, com ' + conta(novos, 'canal novo', 'canais novos') : fundo ? 'Conferindo seus canais em segundo plano' : 'Tudo atualizado', falhou || versao ? 4000 : fundo ? 3200 : 0);
      });
    }).catch(function () {}).then(function () { atualizando = false; });
}
(function () {
  if (naTV || !('ontouchstart' in window)) return;
  var PASSOU = 74, bola = document.createElement('div'), seta, v = null, x0, y0, d = 0, indo = false;
  bola.id = 'puxar'; bola.setAttribute('aria-hidden', 'true'); bola.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.300-5.200M17 3.200v4h-4"/></svg>'; corpo.appendChild(bola); seta = bola.firstChild;
  function por(n) {
    d = n; v.style.transform = n ? 'translate3d(0,' + n * .8 + 'px,0)' : ''; bola.style.transform = 'translate3d(-50%,' + (n * .8 - 50) + 'px,0)'; bola.style.opacity = Math.min(1, n / 50);
    seta.style.transform = 'rotate(' + Math.round(n * 3.2) + 'deg)';
  }
  function voltar() { var e = v; e.classList.add('voltando'); bola.className = 'voltando'; por(0); setTimeout(function () { e.classList.remove('voltando'); e.classList.remove('puxada'); bola.className = ''; }, 260); v = null; indo = false; }
  palco.addEventListener('touchstart', function (e) {
    if (atualizando || v) { if (v && !atualizando && e.touches.length > 1) voltar(); return; }
    if (e.touches.length !== 1 || !viva || !viva.contains(e.target) || viva.scrollTop > 0 || !folha.hidden || e.target.closest('textarea') || /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    v = viva; indo = false; d = 0; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  palco.addEventListener('touchmove', function (e) {
    if (!v || atualizando) return; var x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!indo) {
      if (y < 3 && y > -3 && Math.abs(x) < 3) return;
      /* de lado é prateleira, para cima é rolagem: nos dois casos a tela segue normal */
      if (y < 3 || y < Math.abs(x) * 1.3 || v.scrollTop > 0 || !e.cancelable) { v = null; return; }
      indo = true; v.classList.add('puxada'); y0 += y; y = 0; pararPrevia();
    }
    if (e.cancelable) e.preventDefault(); var antes = d >= PASSOU; y = Math.max(0, y); por(130 * (1 - Math.exp(-y / 170)));
    if (d >= PASSOU !== antes) { bola.classList.toggle('pronto', !antes); if (!antes && navigator.vibrate) navigator.vibrate(8); }
  }, { passive: false });
  function soltar(e) {
    if (!v || atualizando) return; if (!indo) { v = null; return; }
    if (e.type === 'touchcancel' || d < PASSOU) { voltar(); if (viva === vistas.inicio) previa(); return; }
    var e1 = v; e1.classList.add('voltando'); bola.className = 'voltando girando'; por(PASSOU); seta.style.transform = '';
    /* a tela pode ser redesenhada no meio: quem volta ao lugar é a que estiver aberta */
    atualizar().then(function () { if (viva !== e1) { e1.style.transform = ''; e1.classList.remove('puxada'); e1.classList.remove('voltando'); } v = viva; voltar(); });
  }
  palco.addEventListener('touchend', soltar, { passive: true }); palco.addEventListener('touchcancel', soltar, { passive: true });
})();

/* o que o On demand usa daqui */
window.Zapeia = { pc: PC, baixarPC: baixarPC, selosPC: selosPC, bandeira: bandeira, nomePais: function (c) { return info.paises[c === 'GB' && !info.paises.GB ? 'UK' : c]; }, guardarChave: function (k) { guardado.mdb = k; delete guardado.mdbF; guardado.nq = Date.now(); salvar(); agendarNuvem(); familiaMudou(); }, familiaMudou: familiaMudou, proprios: proprios, anotarAddon: anotarAddon, trocarAddon: trocarAddon, colecao: colecao, anotar: anotarEm, colarLista: function (x) { ir('importar'); setTimeout(function () { var c = $('#cola'); if (c) { c.value = x; lerCola(); } }, 350); }, $: $, $$: $$, esc: esc, recado: recado, escolher: escolher, perguntar: perguntar, conta: conta, ir: ir, enderecar: enderecar, aparecer: aparecer, aosPoucos: aosPoucos, comSetas: function (f) { if (!naTV && !cel) ligarSetas(f); }, rolar: rolar, risco: risco, focar: focar, vizinho: vizinho, visiveis: visiveis, noMaximo: noMaximo, carregarHls: carregarHls, pelaPonte: pelaPonte, guardado: guardado, corpo: corpo, naTV: naTV, apple: apple, iphone: iphone, nativoHls: nativoHls, tocaHevc: function () { return apple || tocaHevc(); }, cel: function () { return cel; },
  criarVista: function (n) { return vistas[n] || criarVista(n); }, pararTV: function () { pararPrevia(); if (!player.hidden) desligar(); }, importarAddon: function (u) { ir('importar'); setTimeout(function () { $('#cola').value = u; lerAddons(u); }, 400); } };
Object.assign(window.Zapeia, { conectou: conectou, mexeuPerfil: mexeuPerfil, usarCodigo: usarCodigo, garantirCodigo: garantirCodigo, mexeuTudo: mexeuTudo, desenharQR: desenharQR, folhaTexto: folhaTexto, fecharEscolha: fecharEscolha, perfilAtual: perfilAtual, bolaP: bolaP, pintarGatos: pintarGatos, hora: hora, biblioteca: biblioteca, entrarNuvem: entrarNuvem, entrarFamilia: entrarFamilia, salvar: salvar, primeiro: primeiro, vistaViva: function () { return viva; }, instalador: function (usou) { var e = avisoInstalar; if (usou) avisoInstalar = null; return e; } });
botoesPC(); botaoTela();
if (naTV) { FAZ.doCelular = function () { if (window.TV) window.TV.trazer(); }; biblioteca('tv.js').catch(function () {}); }
(function () { var t = aparenciaDe(perfilAtual()); if (t !== temaAtual()) pintarTema(t); pintarSelos(); })();
/* por onde entra: o link da família pede a senha; com mais de um perfil, pergunta quem é; quem já usa o app e ainda não tem perfil cria o dele */
/* ---------- boas-vindas: o tutorial aparece uma vez em cada aparelho, antes de senha e perfil, porque no iPhone o ícone da Tela de Início começa do zero ---------- */
function folhaBoas() { return new Promise(function (ok, erro) { var l = $('link[href="boasvindas.css"]'); if (l) return ok(); l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'boasvindas.css'; l.onload = ok; l.onerror = function () { l.parentNode.removeChild(l); erro(); }; document.head.appendChild(l); }); }
function trazerBoas() { return Promise.all([biblioteca('boasvindas.js'), folhaBoas()]); }
function canaisDoTuto() { var bons = ['TVGloboSaoPaulo.br', 'SBTNacional.br', 'Record.br', 'Band.br', 'TVCultura.br', 'TVBrasil.br', 'RedeTV.br', 'TVGazeta.br', 'CNNBrasil.br', 'JovemPanNews.br'].map(function (i) { return porId[i]; }).filter(function (c) { return c && c.l; }); return bons.concat(brasil.filter(function (c) { return c.l && bons.indexOf(c) < 0; }).slice(0, 10)).slice(0, 10); }
function tutorial(so, baixou) { return trazerBoas().then(function () { window.Boas.abrir({ canais: canaisDoTuto(), so: so, baixou: baixou, fim: function () { if (!guardado.tuto) { guardado.tuto = 1; salvar(); } } }); }); }
function boasVindas() { if (!guardado.tuto && !/^((ver|entrar|tv|ligar|codigo)\b|cinema\/filmow\/)/.test(location.hash.slice(1))) tutorial().catch(function () {}); }
if (!guardado.tuto) trazerBoas().catch(function () {});
function portaDe() {
  var h = location.hash.slice(1), p = perfis(), ja = '', direto = /^(ver|entrar|tv|ligar|codigo)\b/.test(h); try { ja = sessionStorage.getItem('zapeia-p') || ''; } catch (e) {}
  if (linkConvite() && !conviteFeito()) return 'convite'; if ((/[?&]familia\b/.test(location.search) || h === 'familia') && !guardado.familia) return 'familia';
  if (exigePerfil() && !/^(ligar|entrar|codigo)\b/.test(h)) return 'perfis';
  /* com perfil, pergunta a cada entrada; o toque também libera o som da abertura */
  return !direto && (p.l.length ? (faltaAbrir && !atualizou) || (p.l.length > 1 && ja !== p.at) : !p.l.length && !guardado.pediuP && (guardado.familia || guardado.nuvem || guardado.org)) ? 'perfis' : '';
}
function porta() {
  var h = location.hash.slice(1), d = portaDe(); if (d === 'convite') return; if (d === 'familia') return enderecar('#familia'); if (h === 'familia') { enderecar('#inicio'); h = 'inicio'; }
  if (d) { destinoP = h && h !== 'perfis' ? decodeURIComponent(h) : 'inicio'; enderecar('#perfis'); }
}
if (faltaAbrir) prepararAbertura().catch(function () {});
/* depois de atualizar, o app reabre no Início e avisa */
function dizerNovo() { if (atualizou) recado('Fêstiflix atualizado', 3500); }
if (atualizou) enderecar('#inicio');
if (!portaDe()) { if (!tocarAbertura(null, dizerNovo, true)) setTimeout(dizerNovo, 1800); } else if ($('#abertura')) $('#abertura').parentNode.removeChild($('#abertura'));
/* voltar depois de meia hora fora também é entrar */
var saiuEm = 0; document.addEventListener('visibilitychange', function () { if (document.hidden) { saiuEm = Date.now(); return; } if (saiuEm && Date.now() - saiuEm > 18e5 && corpo.classList.contains('pronto') && player.hidden && !tv && !(window.Cinema && window.Cinema.aberto()) && viva !== vistas.perfis && viva !== vistas.familia) { faltaAbrir = true; if (perfis().l.length) { destinoP = decodeURIComponent(location.hash.slice(1)) || 'inicio'; return ir('perfis'); } if (tocarAbertura(null, null, true)) cortina.espera = false; } });
if (/[?&]familia\b/.test(location.search)) { var lm = $('link[rel=manifest]'); if (lm && iphone && linkConvite()) lm.parentNode.removeChild(lm); else if (lm) lm.href = 'icones/familia.webmanifest'; }
Promise.all([pegar('dados/brasil.json'), pegar('dados/info.json'), lerMeus(), noMaximo(Promise.all([carregarGrade(), carregarCenas(), carregarCasa()]), 2500)]).then(function (r) { return new Promise(function (ok, erro) { if (cortina) cortina.espera = false; quandoDer(function () { try { montarApp(r); ok(); } catch (e) { erro(e); } }); }); }).catch(function (e) { if (window.console) console.error(e); if (cortina) cortina.espera = false; quandoDer(semLista); });
function montarApp(r) {
  base.br = r[0]; info = r[1]; base.idiomas = info.idiomas; recompor(); porta(); rota(); corpo.classList.add('pronto'); boasVindas(); if (viva !== vistas.perfis) trazerResto();
  if (naTV) focar(primeiro(viva));
  migrarFamilia(); setTimeout(function () { cuidei = Date.now(); cuidarFamilia(); }, 4000);
  if (meus.length && !guardado.org) organizarMeus(true); if (guardado.nuvem) sincronizar();
  var quieto = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
  setTimeout(confereSozinho, 3500); setTimeout(publicarNovo, naTV ? 9000 : 3000); setTimeout(conferirCadastro, naTV ? 15000 : 9000); setInterval(conferirCadastro, 6e5);
  if (naTV) { var quietoTV = quieto; quieto = function (f) { setTimeout(function () { quietoTV(f); }, 2500); }; }
  /* deixa os arquivos do On demand já baixados, sem ligar nada: ele abre mais rápido na primeira vez */
  if (naTV) setTimeout(function () { ['cinema.css', 'stremio.js', 'resolver.js', 'cinema.js'].forEach(function (u) { fetch(u).catch(function () {}); }); }, 6000);
  quieto(function () { if (naTV) (function calma() { if (Date.now() - ultimaTecla < 4000) return void setTimeout(calma, 1500); carregarHls(); })(); else carregarHls(); carregarGrade(); carregarMundo(true).then(function () { if (guardado.rec.concat(guardado.fav).some(function (i) { return porId[i] && porId[i].o; }) && viva === vistas.inicio && viva.scrollTop < 10 && !atual) { if (naTV && Date.now() - ultimaTecla < 4000) sujo = true; else { telaInicio(); if (naTV) focar(primeiro(viva), true); } } }).catch(function () {}); });
}
function semLista() { palco.innerHTML = '<div class="vista viva"><div class="cabeca"><h1>Fêstiflix</h1></div><div class="vazio"><strong>A lista de canais não carregou.</strong>Confira a internet e abra de novo.<br><button class="botao leve" onclick="location.reload()">Tentar de novo</button></div></div>'; }

/* a janela do programa pode ficar aberta por dias: ele procura versão nova a cada meia hora e troca quando ninguém está assistindo nem mexendo há dois minutos */
var abriuEm = Date.now(), mexeu = abriuEm;
if (window.FestiflixPC) {
  ['mousemove', 'mousedown', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, function () { mexeu = Date.now(); }, { passive: true, capture: true }); });
  setInterval(function () { buscarVersao(); }, 18e5); setInterval(function () { if (versaoNova && Date.now() - mexeu > 12e4 && podeRecarregar()) { salvar(); recarregar(true); } }, 2e4);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  var jaTinha = !!navigator.serviceWorker.controller, recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (recarregou) return; if (!jaTinha) { jaTinha = true; return; } if (!podeRecarregar() || (window.FestiflixPC && Date.now() - abriuEm > 9e4 && !acabouDePedir())) { versaoNova = true; return; } recarregou = true; recarregar(true); });
  navigator.serviceWorker.register('sw.js').then(function (r) { registro = r; }, function () {});
}
})();
