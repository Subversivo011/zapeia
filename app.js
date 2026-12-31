/* Zapeia: TV ao vivo a partir dos dados do iptv-org.
   JavaScript de propósito "antigo" (ES2015) para abrir também no navegador das TVs Samsung. */
(function () {
'use strict';

var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var corpo = document.body, UA = navigator.userAgent;
var naTV = /Tizen|SMART-TV|SmartTV|Web0S|NetCast|HbbTV|BRAVIA|GoogleTV|AFT[A-Z]/i.test(UA);
var apple = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && /Safari/.test(UA) && !/Chrome|Chromium|Edg/.test(UA));
var iphone = /iPhone|iPod/.test(UA);
if (naTV) corpo.classList.add('natv');

var GRUPOS = [['aberta', 'TV aberta'], ['noticias', 'Notícias'], ['esportes', 'Esportes'], ['filmes', 'Filmes e séries'], ['infantil', 'Infantil'], ['musica', 'Música'],
  ['entretenimento', 'Entretenimento'], ['cultura', 'Cultura e educação'], ['agro', 'Agro e natureza'], ['religiosos', 'Religiosos'], ['publicos', 'Canais públicos'], ['variedades', 'Regionais e variedades']];
function bandeira(p, grande) { p = p === 'UK' ? 'GB' : p; return /^[A-Z]{2}$/.test(p || '') ? '<img class="band" src="bandeiras/' + (grande ? 'g/' : 'p/') + p.toLowerCase() + '.webp" alt="" decoding="async">' : ''; }
function bandeiras(ps, n) { return ps.length ? '<span class="paises">' + ps.slice(0, n).map(function (p) { return bandeira(p); }).join('') + (ps.length > n ? '<em>+' + (ps.length - n) + '</em>' : '') + '</span>' : ''; }

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function limpo(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
function conta(n, um, varios) { return n.toLocaleString('pt-BR') + ' ' + (n === 1 ? um : varios); }

/* ---------- o que fica guardado neste aparelho ---------- */
var guardado = { fav: [], rec: [], vol: 1, mudo: false, sabe: {} };
try { var lido = JSON.parse(localStorage.getItem('zapeia') || '{}'); Object.keys(lido).forEach(function (k) { guardado[k] = lido[k]; }); } catch (e) {}
var salvarDepois;
function salvar() { clearTimeout(salvarDepois); salvarDepois = setTimeout(function () { try { localStorage.setItem('zapeia', JSON.stringify(guardado)); } catch (e) {} }, 250); }
/* sabe[id] = [quando, deu certo?, endereço que tocou, motor que tocou] */
function falhouHaPouco(id) { var s = guardado.sabe[id]; return !!s && !s[1] && Date.now() - s[0] < 12 * 36e5; }

/* ---------- dados ---------- */
var brasil = [], mundo = [], info = { idiomas: [], paises: {} }, porId = {}, esperaMundo = null;
function pegar(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
function indexar(l) { l.forEach(function (c) { porId[c.i] = c; }); return l; }
function carregarMundo() {
  if (!esperaMundo) esperaMundo = pegar('dados/mundo.json').then(function (d) { mundo = indexar(d); }).catch(function (e) { esperaMundo = null; throw e; });
  return esperaMundo;
}
function nomeIdioma(k) { for (var i = 0; i < info.idiomas.length; i++) if (info.idiomas[i][0] === k) return info.idiomas[i][1]; return k; }
/* canais que falharam neste aparelho vão para o fim da lista */
function tocouAqui(c) { var s = guardado.sabe[c.i]; return !!s && !!s[1]; }
/* e: 1 so no player do aparelho | 2 recusou | 3 demorou | 4 sem conexão segura | 5 não respondeu */
function secao(c) { return tocouAqui(c) ? 0 : falhouHaPouco(c.i) ? 1 : c.e === 5 ? 3 : c.e === 4 ? 2 : c.e > 1 && !(!c.o && c.g[0] === 0) ? 1 : 0; }
function arrumar(l) { var p = [[], [], [], []]; l.forEach(function (c) { var s = secao(c); p[s === 1 && !falhouHaPouco(c.i) ? 0 : s].push(c); }); return p[0].concat(p[1], p[2], p[3]); }
var AVISOS = [null, ['Podem não abrir', 'Não responderam ao último teste, que é feito de fora do Brasil. Alguns só abrem no país deles.'],
  ['Abrem fora do Zapeia', 'Transmitem sem conexão segura, e o navegador não deixa tocar aqui dentro.'], ['Fora do ar', 'O endereço não funcionou no último teste. Se o canal voltar, ele sobe sozinho.']];
/* devolve a lista em ordem e, para a tela, a mesma lista com os títulos de cada parte */
function separar(l) {
  var p = [[], [], [], []], canais = [], tela = []; l.forEach(function (c) { p[secao(c)].push(c); });
  p.forEach(function (x, i) { if (!x.length) return; if (i) tela.push({ divisa: AVISOS[i], n: x.length }); canais = canais.concat(x); tela = tela.concat(x); });
  return { canais: canais, tela: tela };
}
function vivos(l) { return l.filter(function (c) { return c.e !== 5 || tocouAqui(c); }); }
function doGrupo(l, g) { return g < 0 ? l : l.filter(function (c) { return c.g.indexOf(g) >= 0; }); }

/* ---------- desenho dos canais ---------- */
function marca(c) { return c.l ? '<img src="logos/' + c.l + '.webp" alt="" decoding="async">' : '<b>' + esc(c.n) + '</b>'; }
var ESTRELA = '<i class="estrela"><svg viewBox="0 0 24 24"><path d="m12 4.3 2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/></svg></i>';
function nota(c) { return c.p !== undefined ? (info.paises[c.p] || '') : ''; }
function htmlCanal(c, comNota) {
  if (c.divisa) return '<div class="divisa"><h2>' + c.divisa[0] + ' <span>' + c.n.toLocaleString('pt-BR') + '</span></h2><p>' + c.divisa[1] + '</p></div>';
  return '<button class="canal' + (guardado.fav.indexOf(c.i) >= 0 ? ' fav' : '') + (falhouHaPouco(c.i) || (c.e === 5 && !tocouAqui(c)) ? ' falhou' : '') + '" data-i="' + esc(c.i) + '" aria-label="' + esc(c.n) + '">' +
    '<span class="vidro' + (c.f ? ' placa' : '') + '">' + marca(c) + ESTRELA + '</span>' +
    '<span class="nome">' + esc(c.n) + '</span>' + (comNota && nota(c) ? '<span class="nota">' + bandeira(c.p) + esc(nota(c)) + '</span>' : '') + '</button>';
}
function htmlLingua(l) {
  var proprio = l[3] || l[1], ps = l[5] || [];
  return '<button class="canal lingua" data-l="' + esc(l[0]) + '" aria-label="' + esc(l[1]) + ', ' + conta(l[2], 'canal', 'canais') + '"><span class="vidro">' + bandeira(ps[0], true) + '<i class="tom"></i>' + bandeiras(ps.slice(1), 4) +
    '<b' + (proprio.length > 11 ? ' class="longa"' : '') + ' lang="' + esc(l[0]) + '">' + esc(proprio) + '</b></span><span class="nome">' + esc(l[1]) + '</span><span class="nota">' + conta(l[2], 'canal', 'canais') + '</span></button>';
}

/* ---------- telas ---------- */
var palco = $('#palco'), vistas = {}, viva = null, listas = {}, nLista = 0;
function guardarLista(titulo, canais) { var k = 'L' + (++nLista); listas[k] = { titulo: titulo, canais: canais }; return k; }
function criarVista(nome) { var v = document.createElement('div'); v.className = 'vista'; v.dataset.vista = nome; palco.appendChild(v); vistas[nome] = v; return v; }
function aparecer(alvo, raiz, fazer) {
  if (!window.IntersectionObserver) { fazer(); return; }
  var o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting || e.intersectionRatio > 0; })) { o.disconnect(); fazer(); } }, { root: raiz, rootMargin: '900px 0px' });
  o.observe(alvo);
}
/* a grade cresce aos poucos, conforme a rolagem chega perto do fim */
function encherGrade(grade, itens, html, raiz) {
  var passo = 60, feito = 0; grade.innerHTML = '';
  var vez = grade._vez = (grade._vez || 0) + 1;
  (function mais() {
    if (vez !== grade._vez) return;
    var h = ''; itens.slice(feito, feito + passo).forEach(function (c, i) { h += html(c, feito + i); }); feito += passo;
    grade.insertAdjacentHTML('beforeend', h);
    if (feito < itens.length) { var fim = document.createElement('i'); fim.className = 'fim'; grade.appendChild(fim); aparecer(fim, raiz, function () { if (fim.parentNode) fim.parentNode.removeChild(fim); mais(); }); }
  })();
}
var SETA = function (l) { return '<button class="seta ' + l + '" tabindex="-1" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="' + (l === 'e' ? 'm14.500 5-7 7 7 7' : 'm9.500 5 7 7-7 7') + '"/></svg></button>'; };
function prateleira(v, titulo, canais, html, aoFim) {
  var s = document.createElement('section'); s.className = 'prateleira';
  s.innerHTML = '<h2>' + esc(titulo) + '</h2><div class="trilhos">' + SETA('e') + '<div class="fileira"></div>' + SETA('d') + '</div>';
  v.appendChild(s);
  aparecer(s, v, function () {
    var f = $('.fileira', s); f.dataset.lista = guardarLista(titulo, canais);
    f.innerHTML = canais.slice(0, 40).map(html || function (c) { return htmlCanal(c); }).join('') + (aoFim || '');
    var setas = $$('.seta', s);
    var ver = function () { setas[0].classList.toggle('pode', f.scrollLeft > 4); setas[1].classList.toggle('pode', f.scrollLeft + f.clientWidth < f.scrollWidth - 4); };
    f.addEventListener('scroll', ver, { passive: true }); requestAnimationFrame(ver);
    setas.forEach(function (b, i) { b.onclick = function (e) { e.stopPropagation(); rolar(f, 'left', f.scrollLeft + (i ? 1 : -1) * f.clientWidth * .8); }; });
  });
  return s;
}
function rolar(el, eixo, ate) { var o = { behavior: 'smooth' }; o[eixo] = ate; try { el.scrollTo(o); } catch (e) { el[eixo === 'left' ? 'scrollLeft' : 'scrollTop'] = ate; } }

function telaInicio() {
  pararPrevia(); var v = vistas.inicio || criarVista('inicio'), topo = v.scrollTop; v.innerHTML = '';
  var rec = guardado.rec.map(function (i) { return porId[i]; }).filter(Boolean), fav = guardado.fav.map(function (i) { return porId[i]; }).filter(Boolean);
  var aberta = arrumar(vivos(doGrupo(brasil, 0))), c = rec[0] || aberta.filter(function (x) { return !x.e; })[0] || brasil[0];
  if (c) {
    var capa = document.createElement('section'); capa.className = 'capa';
    capa.dataset.lista = guardarLista(rec[0] ? 'Vistos há pouco' : 'TV aberta', rec[0] ? rec.concat(aberta.filter(function (x) { return rec.indexOf(x) < 0; })) : aberta);
    capa.innerHTML = '<div class="cena"><i class="luz"></i><div class="logo' + (c.f ? ' placa' : '') + '">' + marca(c) + '</div><video muted playsinline webkit-playsinline disablepictureinpicture tabindex="-1" aria-hidden="true"></video><i class="veu"></i></div>' +
      '<div class="dizer"><p class="vivo"><i></i>' + (rec[0] ? 'Continue assistindo' : 'Ao vivo agora') + '</p><h1' + (c.n.length > 16 ? ' class="longo"' : '') + '>' + esc(c.n) + '</h1>' +
      '<button class="botao forte" data-i="' + esc(c.i) + '"><svg viewBox="0 0 24 24"><path d="M8 5.500v13l11-6.500z"/></svg>Assistir</button>' +
      '<button class="botao leve" data-faz="surpresa"><svg viewBox="0 0 24 24"><path d="M4 7h3.500l9 10H20M4 17h3.500l2.600-2.900M13.600 10l2.900-3H20M17.600 4.600 20 7l-2.400 2.400M17.600 14.600 20 17l-2.400 2.400"/></svg>Canal surpresa</button></div>';
    v.appendChild(capa); previa.canal = c;
  }
  if (rec.length > 1) prateleira(v, 'Vistos há pouco', rec);
  if (fav.length) prateleira(v, 'Favoritos', fav);
  GRUPOS.forEach(function (g, i) {
    var l = arrumar(vivos(doGrupo(brasil, i))); if (l.length) prateleira(v, g[1], l).classList.toggle('maior', !i);
    if (!i && info.idiomas.length) prateleira(v, 'Canais em outros idiomas', info.idiomas.filter(function (x) { return x[0] !== 'und'; }).slice(0, 24), htmlLingua, '<button class="canal lingua" data-vai="idiomas"><span class="vidro"><b>Ver todos</b></span><span class="nome">Todos os idiomas</span></button>');
  });
  var p = document.createElement('p'); p.className = 'credito';
  p.textContent = 'Canais do projeto iptv-org' + (info.atualizado ? ', atualizados em ' + new Date(info.atualizado.replace('Z', ':00Z')).toLocaleDateString('pt-BR') : '') + '.'; v.appendChild(p);
  v.scrollTop = topo;
  if (!v._olha) { v._olha = true; v.addEventListener('scroll', function () { var longe = v.scrollTop > window.innerHeight * .5; if (longe !== v._longe) { v._longe = longe; if (longe) pararPrevia(); else previa(); } }, { passive: true }); }
}
function fichas(l, atual) {
  var h = '<button class="ficha' + (atual < 0 ? ' sim' : '') + '" data-g="-1">Todos</button>';
  GRUPOS.forEach(function (g, i) { if (doGrupo(l, i).length) h += '<button class="ficha' + (atual === i ? ' sim' : '') + '" data-g="' + i + '">' + g[1] + '</button>'; });
  return h;
}
/* tela de lista com filtros: serve para o Brasil e para cada idioma */
function telaLista(nome, titulo, sub, canais, volta, ps) {
  var v = vistas[nome] || criarVista(nome), grupo = -1, pais = '';
  v.innerHTML = '<div class="cabeca">' + (volta ? '<button class="volta" data-vai="idiomas"><svg viewBox="0 0 24 24"><path d="m14.500 5-7 7 7 7"/></svg>Idiomas</button>' : '') +
    '<h1>' + esc(titulo) + '</h1>' + bandeiras(ps || [], window.innerWidth < 760 ? 9 : 14) + '<p>' + esc(sub) + '</p></div><div class="filtros"></div><div class="grade"></div>';
  var paises = {}; canais.forEach(function (c) { if (c.p) paises[c.p] = (paises[c.p] || 0) + 1; });
  var chaves = Object.keys(paises).sort(function (a, b) { return paises[b] - paises[a]; });
  function pintar() {
    var base = pais ? canais.filter(function (c) { return c.p === pais; }) : canais;
    var f = $('.filtros', v), foco = f.contains(document.activeElement) ? document.activeElement.dataset.g || 'p' : null, x = f.scrollLeft;
    f.innerHTML = (volta && chaves.length > 1 ? '<button class="ficha pais" data-pais="1">' + bandeira(pais) + 'País: ' + esc(pais ? info.paises[pais] || pais : 'todos') + '</button>' : '') + fichas(base, grupo);
    f.scrollLeft = x;
    if (foco) { var b = $(foco === 'p' ? '.pais' : '[data-g="' + foco + '"]', f); if (b) b.focus(); }
    var l = separar(doGrupo(base, grupo)), gr = $('.grade', v);
    gr.dataset.lista = guardarLista(grupo < 0 ? titulo : GRUPOS[grupo][1], l.canais);
    encherGrade(gr, l.tela, function (c) { return htmlCanal(c, volta); }, v);
  }
  v._filtrar = function (b) {
    if (b.dataset.pais) return escolher('País', [['', 'Todos', canais.length]].concat(chaves.map(function (k) { return [k, info.paises[k] || k, paises[k]]; })), pais, function (k) { pais = k; grupo = -1; pintar(); v.scrollTop = 0; }, bandeira);
    grupo = +b.dataset.g; pintar();
    var c = $('.cabeca', v).offsetHeight; if (v.scrollTop > c) v.scrollTop = c;
  };
  v._grupo = function (g) { grupo = g; pintar(); v.scrollTop = 0; };
  /* a barra de filtros só ganha fundo quando gruda no topo */
  if (!v._cola) { v._cola = true; v.addEventListener('scroll', function () { var c = $('.cabeca', v), g = c && v.scrollTop > c.offsetHeight - 4; if (g !== v._g) { v._g = g; v.classList.toggle('colado', !!g); } }, { passive: true }); }
  pintar(); return v;
}
function telaIdiomas() {
  var v = vistas.idiomas || criarVista('idiomas');
  v.innerHTML = '<div class="cabeca"><h1>Idiomas</h1><p>' + conta(info.mundo || 0, 'canal', 'canais') + ' do resto do mundo, separados pela língua que se fala neles.</p></div><div class="grade larga"></div>';
  encherGrade($('.grade', v), info.idiomas, htmlLingua, v);
}
function telaIdioma(k) {
  if (vistas.idioma) { palco.removeChild(vistas.idioma); delete vistas.idioma; }
  var v = criarVista('idioma'), l = info.idiomas.filter(function (x) { return x[0] === k; })[0] || [k, k, 0, ''];
  v._k = k; v.innerHTML = '<div class="cabeca"><h1>' + esc(l[1]) + '</h1><p>Carregando os canais</p></div>';
  carregarMundo().then(function () {
    if (v !== vistas.idioma) return;
    telaLista('idioma', l[1], conta(l[2], 'canal', 'canais') + (l[4] !== undefined ? ', ' + l[4].toLocaleString('pt-BR') + ' no ar no último teste.' : '.') + (k === 'por' ? ' Os brasileiros ficam na aba Brasil.' : ''), mundo.filter(function (c) { return c.o.indexOf(k) >= 0; }), true, l[5]);
    if (corpo.classList.contains('teclado')) focar($('.grade .canal', v));
  }).catch(function () { v.innerHTML = '<div class="cabeca"><h1>' + esc(l[1]) + '</h1></div><div class="vazio"><strong>A lista não carregou.</strong>Confira a internet e tente de novo.<br><button class="botao leve" data-vai="idioma/' + esc(k) + '">Tentar de novo</button></div>'; });
}
function telaFavoritos() {
  var v = vistas.favoritos || criarVista('favoritos'), fav = guardado.fav.map(function (i) { return porId[i]; }).filter(Boolean);
  v.innerHTML = '<div class="cabeca"><h1>Favoritos</h1></div>' + (fav.length ? '<div class="grade"></div>' : '<div class="vazio"><strong>Nenhum canal por aqui ainda.</strong>Toque na estrela enquanto assiste. Nas listas, segure o dedo no canal, segure OK no controle ou clique com o botão direito.<br><button class="botao leve" data-vai="brasil">Ver canais do Brasil</button></div>');
  if (fav.length) { var g = $('.grade', v); g.dataset.lista = guardarLista('Favoritos', fav); encherGrade(g, fav, function (c) { return htmlCanal(c, true); }, v); }
  if (guardado.fav.length > fav.length) carregarMundo().then(function () { if (guardado.fav.some(function (i) { return porId[i] && fav.indexOf(porId[i]) < 0; })) telaFavoritos(); }).catch(function () {});
}
function telaBuscar() {
  if (vistas.buscar) return;
  var v = criarVista('buscar'), t;
  v.innerHTML = '<div class="cabeca"><h1>Buscar</h1><label class="busca"><svg viewBox="0 0 24 24"><circle cx="10.600" cy="10.600" r="6"/><path d="m15.200 15.200 5 5"/></svg><input id="busca" type="search" placeholder="Canal, país ou idioma" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label></div><div class="achados"></div>';
  var campo = $('#busca', v), caixa = $('.achados', v);
  campo.onfocus = campo.onblur = function (e) { campo.parentNode.classList.toggle('focada', e.type === 'focus'); };
  campo.onkeydown = function (e) { if (e.key === 'Enter') { campo.blur(); if (corpo.classList.contains('teclado')) focar($('.canal', caixa)); } };
  function procurar() {
    var q = limpo(campo.value).trim();
    if (!q) { caixa.innerHTML = ''; prateleira(caixa, 'Mais procurados', arrumar(vivos(doGrupo(brasil, 0)))); return; }
    var ps = q.split(/\s+/), nota1 = function (c) { var n = c.b || (c.b = limpo(c.n)); return (n === q ? 0 : n.indexOf(q) === 0 ? 1 : (' ' + n).indexOf(' ' + q) >= 0 ? 2 : 3) + (secao(c) > 1 ? 1.5 : 0); };
    var achar = function (l) {
      return l.filter(function (c) {
        var tudo = c.t || (c.t = limpo(c.n + ' ' + (c.o ? (info.paises[c.p] || '') + ' ' + c.o.map(nomeIdioma).join(' ') : 'brasil') + ' ' + c.g.map(function (g) { return GRUPOS[g][1]; }).join(' ')));
        return ps.every(function (p) { return (' ' + tudo).indexOf(' ' + p) >= 0 || (p.length > 2 && tudo.indexOf(p) >= 0); });
      }).map(function (c, i) { return [nota1(c), i, c]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
    };
    var linguas = info.idiomas.filter(function (l) { return limpo(l[1]).indexOf(q) === 0 || limpo(l[3]).indexOf(q) === 0; }).slice(0, 6), l = achar(brasil).concat(achar(mundo));
    caixa.innerHTML = (linguas.length ? '<div class="grade larga"></div>' : '') + (l.length ? '<div class="grade canais"></div>' : '') +
      (!l.length && !linguas.length ? '<div class="vazio"><strong>Nada com “' + esc(campo.value.trim()) + '”.</strong>Tente só uma parte do nome.</div>' : '');
    if (linguas.length) encherGrade($('.larga', caixa), linguas, htmlLingua, v);
    if (l.length) { var g = $('.canais', caixa); g.dataset.lista = guardarLista('Busca: ' + campo.value.trim(), l); encherGrade(g, l, function (c) { return htmlCanal(c, true); }, v); }
  }
  campo.oninput = function () { clearTimeout(t); t = setTimeout(procurar, 90); };
  procurar(); carregarMundo().then(function () { if (campo.value) procurar(); }).catch(function () {});
}

/* ---------- caminhos: cada tela tem endereço, então o botão voltar funciona ---------- */
var antesDoPlayer = 'inicio', sujo = false;
function ir(d) { if (location.hash.slice(1) === d) rota(); else location.hash = d; }
function rota() {
  var h = decodeURIComponent(location.hash.slice(1)) || 'inicio', p = h.split('/');
  if (p[0] === 'ver') {
    var id = h.slice(4);
    if (!vistas.inicio) mostrar('inicio');
    if (atual && atual.i === id) return modo('cheio');
    var achou = function () { var c = porId[id]; if (c) sintonizar(c, contexto || { titulo: c.o ? nomeIdioma(c.o[0]) : 'Brasil', canais: separar(c.o ? mundo.filter(function (x) { return x.o[0] === c.o[0]; }) : brasil).canais }); else { recado('Esse canal saiu da lista.'); location.replace('#inicio'); } };
    if (porId[id]) achou(); else carregarMundo().then(achou, achou);
    return;
  }
  antesDoPlayer = h;
  if (!$('#player').hidden && !corpo.classList.contains('min')) { if (naTV || player.classList.contains('semsinal')) desligar(); else modo('mini'); }
  mostrar(p[0], p[1]);
}
function mostrar(nome, extra) {
  if (['inicio', 'brasil', 'idiomas', 'idioma', 'favoritos', 'buscar'].indexOf(nome) < 0) nome = 'inicio';
  if (nome === 'inicio' && (!vistas.inicio || (sujo && (viva !== vistas.inicio || (viva.scrollTop < 10 && !corpo.classList.contains('teclado')))))) { telaInicio(); sujo = false; }
  if (nome === 'brasil' && !vistas.brasil) telaLista('brasil', 'Brasil', conta(brasil.length, 'canal', 'canais') + (info.brasil_no_ar ? ', ' + info.brasil_no_ar.toLocaleString('pt-BR') + ' no ar no último teste.' : ' brasileiros.'), brasil, false, ['BR']);
  if (nome === 'idiomas' && !vistas.idiomas) telaIdiomas();
  if (nome === 'idioma' && (!vistas.idioma || vistas.idioma._k !== extra)) telaIdioma(extra);
  if (nome === 'favoritos') telaFavoritos();
  if (nome === 'buscar') telaBuscar();
  var v = vistas[nome], mudou = v !== viva; viva = v;
  Object.keys(vistas).forEach(function (k) { vistas[k].classList.toggle('viva', vistas[k] === v); });
  $$('#menu button').forEach(function (b) { b.classList.toggle('aqui', b.dataset.vai === (nome === 'idioma' ? 'idiomas' : nome)); });
  if (nome === 'inicio') { if (!$('.capa.passando')) previa(); } else if (mudou) pararPrevia();
  if (mudou && nome === 'buscar' && !naTV && !('ontouchstart' in window)) $('#busca').focus();
  if (mudou && corpo.classList.contains('teclado') && nome !== 'buscar') focar(v._foco && v.contains(v._foco) ? v._foco : $('.capa .botao, .grade .canal, .vazio .botao', v));
}

/* ---------- player ---------- */
var player = $('#player'), video = $('#video'), atual = null, contexto = null, hls = null, dash = null, esperaDash = null, vez = 0, relogio = 0, tentativa = null;
var Hls = null, esperaHls = null;
var nativoHls = !!video.canPlayType('application/vnd.apple.mpegurl') || !!video.canPlayType('application/x-mpegURL');
function carregarHls() {
  if (!esperaHls) esperaHls = new Promise(function (ok) { var s = document.createElement('script'); s.src = 'hls.min.js'; s.onload = function () { Hls = window.Hls; ok(); }; s.onerror = function () { esperaHls = null; ok(); }; document.head.appendChild(s); });
  return esperaHls;
}
function modo(m) {
  player.hidden = false; player.classList.toggle('mini', m === 'mini'); corpo.classList.toggle('min', m === 'mini');
  if (m === 'mini') { player.classList.remove('guiado', 'mostra'); corpo.classList.remove('semcursor'); sairDaTelaCheia(); if (viva && corpo.classList.contains('teclado')) focar(viva._foco); }
  else { var a = document.activeElement; if (a && a !== corpo && !player.contains(a)) a.blur(); mostrarControles(); desenharGuia(true); }
}
function abrir(c, lista) {
  contexto = lista && lista.canais.indexOf(c) >= 0 ? lista : { titulo: 'Brasil', canais: brasil };
  if (location.hash.slice(0, 5) === '#ver/') { history.replaceState(null, '', '#ver/' + encodeURIComponent(c.i)); sintonizar(c, contexto); }
  else { player._veio = true; sintonizar(c, contexto); history.pushState(null, '', '#ver/' + encodeURIComponent(c.i)); }
}
function sintonizar(c, lista) {
  pararPrevia();
  contexto = lista; atual = c; vez++; limpar();
  var s = $('#sintonia'); $('.logo', s).innerHTML = marca(c); $('.logo', s).classList.toggle('placa', !!c.f); $('.aviso', s).textContent = 'Sintonizando'; $('.acoes', s).innerHTML = '';
  $('#controles h2').textContent = c.n; $('#mini .nome').textContent = c.n;
  player.classList.remove('semsinal', 'parado', 'fora'); player.classList.add('sintonizando'); player.classList.toggle('favorito', guardado.fav.indexOf(c.i) >= 0);
  modo('cheio'); document.title = c.n + ' no Zapeia';
  if ('mediaSession' in navigator && window.MediaMetadata) {
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: c.n, artist: 'Zapeia', artwork: c.l ? [{ src: new URL('logos/' + c.l + '.webp', location.href).href }] : [] });
      navigator.mediaSession.setActionHandler('nexttrack', function () { zapear(1); }); navigator.mediaSession.setActionHandler('previoustrack', function () { zapear(-1); }); } catch (e) {}
  }
  var minha = vez;
  /* zapear rápido não dispara um carregamento por canal que passou */
  clearTimeout(relogio); relogio = setTimeout(function () { (window.MediaSource || window.ManagedMediaSource ? carregarHls() : Promise.resolve()).then(function () { if (minha === vez) tentar(roteiro(c), 0, minha); }); }, sintonizar._rapido ? 260 : 0);
  sintonizar._rapido = true; clearTimeout(sintonizar._t); sintonizar._t = setTimeout(function () { sintonizar._rapido = false; }, 700);
}
/* em que ordem tentar: endereço que já funcionou, depois os demais; motor próprio ou o do aparelho */
function roteiro(c) {
  var s = guardado.sabe[c.i], us = c.u.slice(), r = [], temHls = Hls && Hls.isSupported();
  if (s && s[1] && us.indexOf(s[2]) > 0) { us.splice(us.indexOf(s[2]), 1); us.unshift(s[2]); }
  us.forEach(function (u) {
    if (location.protocol === 'https:' && u.slice(0, 5) === 'http:') { if (naTV) r.push([u, 'n']); return; }
    if (/\.mpd(\?|$)/.test(u)) { if (window.MediaSource || window.ManagedMediaSource) r.push([u, 'd']); return; }
    var ms = []; if (temHls) ms.push('h'); if (nativoHls || !temHls) ms.push('n');
    if (ms.length > 1 && (apple || naTV || c.e === 1)) ms.reverse();
    if (s && s[1] && s[2] === u && ms.indexOf(s[3]) > 0) ms.reverse();
    ms.forEach(function (m) { r.push([u, m]); });
  });
  return r.slice(0, 8);
}
function limpar() {
  clearTimeout(relogio); clearInterval(limpar._vigia); tentativa = null;
  if (hls) { hls.destroy(); hls = null; }
  if (dash) { try { dash.reset(); } catch (e) {} dash = null; }
  video.onplaying = video.onerror = video.ontimeupdate = null;
  if (video.getAttribute('src')) { video.removeAttribute('src'); video.load(); }
}
function tentar(lista, k, minha) {
  if (minha !== vez) return;
  limpar(); if (!k) tentar._desde = Date.now();
  if (k >= lista.length) return semSinal();
  var url = lista[k][0], motor = lista[k][1], tocou = false, acabou = false;
  if (k && url !== lista[k - 1][0]) $('#sintonia .aviso').textContent = 'Procurando outro sinal de ' + atual.n;
  /* pular: o servidor recusou ou não respondeu, então trocar de motor no mesmo endereço não adianta */
  function proxima(pular) { if (acabou || minha !== vez) return; acabou = true; var j = k + 1; while (pular === true && j < lista.length && lista[j][0] === url) j++; if (Date.now() - tentar._desde > 26000) j = lista.length; setTimeout(function () { tentar(lista, j, minha); }, 0); }
  function deuCerto() {
    if (tocou || minha !== vez) return; tocou = true; clearTimeout(relogio);
    player.classList.remove('sintonizando', 'semsinal'); mostrarControles();
    guardado.sabe[atual.i] = [Date.now(), 1, url, motor]; guardado.rec = [atual.i].concat(guardado.rec.filter(function (i) { return i !== atual.i; })).slice(0, 16); sujo = true; salvar();
    vigiar(function () { if (minha === vez) { tentar(lista, k, minha); player.classList.add('sintonizando'); $('#sintonia .aviso').textContent = 'O sinal caiu. Reconectando'; } });
  }
  tentativa = { url: url, motor: motor };
  relogio = setTimeout(function () { if (!tocou) proxima(); }, k ? 7000 : 10000);
  video.onplaying = function () { if (video.videoWidth || video.currentTime > 0) deuCerto(); };
  video.ontimeupdate = function () { if (video.currentTime > .05 && !video.paused) deuCerto(); };
  video.volume = guardado.vol; video.muted = guardado.mudo;
  if (motor === 'h') {
    var quedas = 0;
    hls = new Hls({ enableWorker: !naTV || !/Tizen [345]/.test(UA), capLevelToPlayerSize: true, liveSyncDurationCount: 3, liveMaxLatencyDurationCount: 12, maxBufferLength: naTV ? 20 : 30, backBufferLength: 20,
      abrEwmaDefaultEstimate: 2500000, manifestLoadingTimeOut: 6000, manifestLoadingMaxRetry: 0, levelLoadingTimeOut: 8000, fragLoadingTimeOut: 15000, startFragPrefetch: true });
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
    if (!esperaDash) esperaDash = new Promise(function (ok, erro) { var s = document.createElement('script'); s.src = 'dash.min.js'; s.onload = ok; s.onerror = function () { esperaDash = null; erro(); }; document.head.appendChild(s); });
    esperaDash.then(function () {
      if (minha !== vez || acabou) return;
      dash = window.dashjs.MediaPlayer().create(); dash.updateSettings({ debug: { logLevel: 0 } });
      dash.on('error', function () { if (tocou) { tocou = false; acabou = false; player.classList.add('sintonizando'); } proxima(true); });
      dash.initialize(video, url, false); tocar();
    }, function () { proxima(true); });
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
  var solto = atual.u.filter(function (u) { return u.slice(0, 5) === 'http:'; })[0];
  if (solto && location.protocol === 'https:') return abrirFora(solto);
  guardado.sabe[atual.i] = [Date.now(), 0]; sujo = true; salvar();
  $$('.canal[data-i="' + atual.i.replace(/["\\]/g, '\\$&') + '"]').forEach(function (b) { b.classList.add('falhou'); });
  player.classList.remove('sintonizando'); player.classList.add('semsinal');
  $('#sintonia .aviso').textContent = atual.n + ' está sem sinal agora.' + (atual.e === 2 && atual.o ? ' Pode ser um canal liberado só em outro país.' : '');
  $('#sintonia .acoes').innerHTML = '<button class="botao forte" data-faz="proximo"><svg viewBox="0 0 24 24"><path d="M6 6v12l9-6zM17.500 6v12"/></svg>Próximo canal</button><button class="botao leve" data-faz="denovo">Tentar de novo</button>';
  mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes button'), true);
}
/* canais sem conexão segura: o navegador não toca dentro de um site seguro, então o link abre direto no aparelho */
function abrirFora(u) {
  var href = /Android/.test(UA) && !naTV ? 'intent:' + u.slice(5) + '#Intent;scheme=http;action=android.intent.action.VIEW;type=application/x-mpegURL;S.browser_fallback_url=' + encodeURIComponent(u) + ';end' : u;
  player.classList.remove('sintonizando'); player.classList.add('semsinal', 'fora');
  $('#sintonia .aviso').textContent = naTV ? atual.n + ' transmite sem conexão segura, e o navegador da TV não toca.' : (atual.e === 5 ? 'Não respondeu no último teste, mas você pode tentar fora do Zapeia.' : 'Este canal só abre fora do Zapeia, porque transmite sem conexão segura.') + ' Se baixar um arquivo, abra com o VLC.';
  $('#sintonia .acoes').innerHTML = (naTV ? '' : '<a class="botao forte" target="_blank" rel="noreferrer noopener" href="' + esc(href) + '"><svg viewBox="0 0 24 24"><path d="M13 5h6v6M19 5l-8.500 8.500M10 6H5v13h13v-5" fill="none"/></svg>Abrir fora</a><button class="botao leve" data-copia="' + esc(u) + '">Copiar link</button>') + '<button class="botao leve" data-faz="proximo">Próximo canal</button>';
  mostrarControles(); if (corpo.classList.contains('teclado') && !player.classList.contains('mini')) focar($('#sintonia .acoes .botao'), true);
}
function zapear(d) {
  if (!contexto || !atual) return; var l = contexto.canais, i = l.indexOf(atual), n = l.length;
  for (var k = 1; k <= n; k++) { var c = l[(i + d * k + n * k) % n]; if ((!falhouHaPouco(c.i) && (!(c.e > 3) || tocouAqui(c))) || k === n) break; }
  var mini = player.classList.contains('mini'); sintonizar(c, contexto);
  if (mini) modo('mini'); else history.replaceState(null, '', '#ver/' + encodeURIComponent(c.i));
}
function surpresa() { var l = brasil.filter(function (c) { return !c.e && !falhouHaPouco(c.i) && c !== atual; }); abrir(l[Math.floor(Math.random() * l.length)], { titulo: 'Brasil', canais: l }); }
function fechar() { if (player._veio) { player._veio = false; history.back(); } else ir(antesDoPlayer); }
function desligar() { vez++; limpar(); atual = null; player.hidden = true; player.classList.remove('mini', 'sintonizando', 'semsinal'); corpo.classList.remove('min', 'semcursor'); document.title = 'Zapeia'; previa(); if (viva && corpo.classList.contains('teclado')) focar(viva._foco); }
function favoritar(id) {
  var i = guardado.fav.indexOf(id), entrou = i < 0; if (entrou) guardado.fav.unshift(id); else guardado.fav.splice(i, 1);
  sujo = true; salvar(); if (atual && atual.i === id) player.classList.toggle('favorito', entrou);
  $$('.canal').forEach(function (b) { if (b.dataset.i === id) b.classList.toggle('fav', entrou); });
  recado(entrou ? 'Guardado nos favoritos' : 'Tirado dos favoritos');
}
function pausar() { if (player.classList.contains('semsinal')) return; if (video.paused) { voltarAoVivo(); tocar(); } else video.pause(); }
function voltarAoVivo() { try { var b = video.seekable; if (b.length && b.end(b.length - 1) - video.currentTime > 25 && isFinite(b.end(b.length - 1))) video.currentTime = hls && hls.liveSyncPosition || b.end(b.length - 1) - 6; } catch (e) {} }
function volume(v, mudo) { guardado.vol = v; guardado.mudo = mudo; video.volume = v; video.muted = mudo; $('#volume').value = mudo ? 0 : v; player.classList.toggle('calado', mudo || !v); salvar(); }
function cheia() { return document.fullscreenElement || document.webkitFullscreenElement; }
function telaCheia() {
  if (cheia()) return sairDaTelaCheia();
  var pedir = player.requestFullscreen || player.webkitRequestFullscreen;
  if (pedir) { var p = pedir.call(player); var girar = function () { try { if (screen.orientation && screen.orientation.lock && 'ontouchstart' in window) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {} }; if (p && p.then) p.then(girar, function () {}); else girar(); }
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
var rolo = $('.rolo'), trilho = $('.trilho'), alturaLinha = 64, desenhado = '';
function desenharGuia(centrar) {
  if (!contexto) return;
  alturaLinha = window.innerWidth >= 1700 ? 80 : 64; $('#guia h3').textContent = contexto.titulo;
  trilho.style.height = contexto.canais.length * alturaLinha + 20 + 'px'; desenhado = '';
  if (centrar) rolo.scrollTop = Math.max(0, contexto.canais.indexOf(atual) * alturaLinha - (emPe() ? 0 : rolo.clientHeight / 2 - alturaLinha / 2));
  pintarGuia();
}
function pintarGuia() {
  if (!contexto || player.hidden) return;
  var a = Math.max(0, Math.floor(rolo.scrollTop / alturaLinha) - 6), b = Math.min(contexto.canais.length, a + Math.ceil((rolo.clientHeight || 700) / alturaLinha) + 12), chave = a + '-' + b + atual.i;
  if (chave === desenhado) return; desenhado = chave;
  var foco = trilho.contains(document.activeElement) ? document.activeElement.dataset.n : null, h = '';
  for (var i = a; i < b; i++) { var c = contexto.canais[i];
    h += '<button class="linha' + (c === atual ? ' agora' : '') + (falhouHaPouco(c.i) || (c.e === 5 && !tocouAqui(c)) ? ' falhou' : '') + '" data-n="' + i + '" style="top:' + i * alturaLinha + 'px"><span class="vidro' + (c.f ? ' placa' : '') + '">' + (c.l ? marca(c) : '<b>' + esc(c.n.slice(0, 3)) + '</b>') + '</span><span class="nome">' + esc(c.n) + '</span></button>'; }
  trilho.innerHTML = h; if (foco !== null) { var f = $('[data-n="' + foco + '"]', trilho); if (f) f.focus(); }
}
rolo.addEventListener('scroll', function () { requestAnimationFrame(pintarGuia); }, { passive: true });
window.addEventListener('resize', function () { if (atual) desenharGuia(false); });
function guia(abre) {
  player.classList.toggle('guiado', abre); if (abre) { desenharGuia(true); if (corpo.classList.contains('teclado')) focarLinha(contexto.canais.indexOf(atual)); }
  else if (corpo.classList.contains('teclado') && document.activeElement) document.activeElement.blur();
}
function focarLinha(i) {
  if (i < 0 || i >= contexto.canais.length) return;
  rolo.scrollTop = i * alturaLinha - rolo.clientHeight / 2 + alturaLinha / 2; pintarGuia(); var b = $('[data-n="' + i + '"]', trilho); if (b) focar(b, true);
}

/* ---------- escolhas e recados ---------- */
var folha = $('#escolha'), aoEscolher = null, focoAntes = null;
function escolher(titulo, opcoes, atualK, cb, icone) {
  focoAntes = document.activeElement; aoEscolher = function (i) { cb(opcoes[i][0]); };
  $('h3', folha).textContent = titulo;
  $('.opcoes', folha).innerHTML = opcoes.map(function (o, i) { return '<button data-op="' + i + '"' + (o[0] === atualK ? ' class="sim"' : '') + '>' + (icone ? icone(o[0]) || '<span class="band"></span>' : '') + esc(o[1]) + (o[2] ? '<i>' + esc(typeof o[2] === 'number' ? o[2].toLocaleString('pt-BR') : o[2]) + '</i>' : '') + '</button>'; }).join('');
  if (cheia()) player.appendChild(folha); else corpo.appendChild(folha);
  folha.hidden = false; if (corpo.classList.contains('teclado')) focar($('.sim', folha) || $('.opcoes button', folha), true);
}
function fecharEscolha() { folha.hidden = true; if (focoAntes && document.contains(focoAntes) && corpo.classList.contains('teclado')) focoAntes.focus(); }
var tRecado; function recado(t) { var r = $('#recado'); (cheia() ? player : corpo).appendChild(r); r.textContent = t; clearTimeout(tRecado); setTimeout(function () { r.classList.add('sim'); }, 20); tRecado = setTimeout(function () { r.classList.remove('sim'); }, 2200); }

/* ---------- capa ao vivo: o canal passa sem som atrás do título ---------- */
var hlsPrevia = null, tPrevia, vezPrevia = 0;
function pararPrevia() {
  vezPrevia++; clearTimeout(tPrevia); if (hlsPrevia) { hlsPrevia.destroy(); hlsPrevia = null; }
  var c = $('.capa'), v = c && $('video', c); if (!v) return; c.classList.remove('passando'); v.onplaying = null; if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); }
}
function podePrevia() {
  var r = navigator.connection || {}, c = previa.canal;
  return !naTV && c && !c.e && !falhouHaPouco(c.i) && viva === vistas.inicio && player.hidden && !document.hidden && !r.saveData && r.type !== 'cellular' && !/2g|3g/.test(r.effectiveType || '') &&
    !window.matchMedia('(prefers-reduced-motion:reduce)').matches && vistas.inicio.scrollTop < window.innerHeight * .5;
}
function previa() {
  pararPrevia(); var minha = vezPrevia;
  tPrevia = setTimeout(function () {
    if (!podePrevia()) return;
    var capa = $('.capa'), v = capa && $('video', capa), c = previa.canal, s = guardado.sabe[c.i], u = s && s[1] && c.u.indexOf(s[2]) >= 0 ? s[2] : c.u[0]; if (!v) return;
    v.muted = true; v.onplaying = function () { if (minha === vezPrevia) capa.classList.add('passando'); };
    var toca = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    if (apple && nativoHls) { v.src = u; toca(); return; }
    carregarHls().then(function () {
      if (minha !== vezPrevia || !podePrevia() || !Hls || !Hls.isSupported()) return;
      hlsPrevia = new Hls({ maxBufferLength: 8, maxMaxBufferLength: 12, backBufferLength: 0, startLevel: 0, manifestLoadingTimeOut: 6000, manifestLoadingMaxRetry: 0 });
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
  favoritar: function () { favoritar(atual.i); }, qualidade: qualidade, lista: function () { guia(!player.classList.contains('guiado')); }, telacheia: telaCheia, surpresa: surpresa,
  pip: function () { if (document.pictureInPictureElement) document.exitPictureInPicture(); else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(function () { recado('A janela flutuante não abriu'); }); else if (video.webkitSetPresentationMode) video.webkitSetPresentationMode('picture-in-picture'); },
  airplay: function () { video.webkitShowPlaybackTargetPicker(); } };
function abrirDoMini() { player._veio = true; modo('cheio'); history.pushState(null, '', '#ver/' + encodeURIComponent(atual.i)); }
var segurou = false;
document.addEventListener('click', function (e) {
  if (segurou) { segurou = false; e.preventDefault(); return; }
  var b = e.target.closest('button,a'), d = b && b.dataset;
  if (!folha.hidden) { if (d && d.op) { folha.hidden = true; aoEscolher(+d.op); if (focoAntes && document.contains(focoAntes) && corpo.classList.contains('teclado')) focoAntes.focus(); } else if (!e.target.closest('.folha')) fecharEscolha(); return; }
  if (!b) {
    if (player.classList.contains('mini') && e.target.closest('#tela')) return abrirDoMini();
    if (e.target.closest('#tela')) { if (player.classList.contains('guiado')) return guia(false); if ('ontouchstart' in window && player.classList.contains('mostra') && !emPe()) return esconderControles(); if (!('ontouchstart' in window) && e.target === video) { clearTimeout(telaCheia._t); telaCheia._t = setTimeout(pausar, 230); } mostrarControles(); }
    return;
  }
  if (d.copia) { var ok = function () { recado('Link copiado'); }, nao = function () { recado('Não deu para copiar'); }; if (navigator.clipboard) navigator.clipboard.writeText(d.copia).then(ok, nao); else nao(); return; }
  if (d.n) { var c = contexto.canais[+d.n]; if (c !== atual) { sintonizar(c, contexto); history.replaceState(null, '', '#ver/' + encodeURIComponent(c.i)); } if (!emPe() && !naTV) guia(false); else if (naTV) guia(false); return; }
  if (d.i) { if (viva) viva._foco = b; var l = b.closest('[data-lista]'); return abrir(porId[d.i], l && listas[l.dataset.lista]); }
  if (d.l) { if (viva) viva._foco = b; return ir('idioma/' + d.l); }
  if (d.g || d.pais) return viva._filtrar(b);
  if (d.vai) { if (viva && vistas[d.vai] === viva) return rolar(viva, 'top', 0); return ir(d.vai); }
  if (d.faz && FAZ[d.faz]) { FAZ[d.faz](); if (['desligar', 'fechar', 'abrir', 'favoritar', 'surpresa'].indexOf(d.faz) < 0 && !player.hidden && !player.classList.contains('mini')) mostrarControles(); }
});
video.addEventListener('dblclick', function () { clearTimeout(telaCheia._t); if (!naTV) telaCheia(); });
$('#volume').addEventListener('input', function () { volume(+this.value, false); mostrarControles(); });
player.addEventListener('mousemove', function () { mostrarControles(); });
document.addEventListener('contextmenu', function (e) { var b = e.target.closest('.canal[data-i]'); if (b) { e.preventDefault(); if (!segurou) favoritar(b.dataset.i); } });
/* celular: segurar o canal favorita; deslizar no vídeo troca de canal, puxar para baixo minimiza */
var toque = null, tSegura;
document.addEventListener('touchstart', function (e) { corpo.classList.remove('teclado'); segurou = false; clearTimeout(tSegura); var b = e.target.closest('.canal[data-i]'); if (b) tSegura = setTimeout(function () { segurou = true; favoritar(b.dataset.i); if (navigator.vibrate) navigator.vibrate(18); }, 520); }, { passive: true });
['touchmove', 'touchend', 'touchcancel'].forEach(function (t) { document.addEventListener(t, function () { clearTimeout(tSegura); }, { passive: true }); });
$('#tela').addEventListener('touchstart', function (e) { toque = e.touches.length === 1 && !e.target.closest('button,input') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('#tela').addEventListener('touchend', function (e) { if (!toque || player.classList.contains('mini')) return; var x = e.changedTouches[0].clientX - toque[0], y = e.changedTouches[0].clientY - toque[1]; toque = null;
  if (Math.abs(x) > 70 && Math.abs(x) > Math.abs(y) * 1.6) zapear(x < 0 ? 1 : -1); else if (y > 80 && y > Math.abs(x) * 1.6) { if (cheia()) sairDaTelaCheia(); else fechar(); } }, { passive: true });

/* ---------- controle remoto e teclado ---------- */
var ultimoMouse = 0;
document.addEventListener('mousemove', function (e) { if (e.movementX || e.movementY || e.movementX === undefined) { if (Date.now() - ultimoMouse > 60) corpo.classList.remove('teclado'); ultimoMouse = Date.now(); } });
function focar(el, semRolar) {
  if (!el) return; corpo.classList.add('teclado');
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  if (viva && viva.contains(el)) viva._foco = el; if (semRolar) return;
  var f = el.closest('.fileira,.filtros'), s = focar._repete ? 'auto' : 'smooth';
  var vai = function (c, eixo, ate) { var o = { behavior: s }; o[eixo] = ate; try { c.scrollTo(o); } catch (e) { c[eixo === 'left' ? 'scrollLeft' : 'scrollTop'] = ate; } };
  if (f) vai(f, 'left', el.offsetLeft - f.clientWidth / 2 + el.offsetWidth / 2);
  var v = el.closest('.vista'); if (v && !el.closest('.filtros')) { var r = el.getBoundingClientRect(), rv = v.getBoundingClientRect(); vai(v, 'top', el.closest('.capa') ? 0 : v.scrollTop + r.top - rv.top - rv.height / 2 + r.height / 2); }
  var o = el.closest('.opcoes'); if (o) o.scrollTop = el.offsetTop - o.clientHeight / 2;
}
function visiveis(raiz) { return $$('button:not(.seta),input,a.botao', raiz).filter(function (b) { return b.offsetParent !== null && !b.disabled && b.tabIndex >= 0; }); }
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
  var linha = a.closest('.fileira,.filtros');
  if (linha && (dir === 'direita' || dir === 'esquerda')) { var ir2 = dir === 'direita' ? a.nextElementSibling : a.previousElementSibling; if (ir2 && ir2.tagName === 'BUTTON') return focar(ir2); return dir === 'esquerda' ? focar($('#menu .aqui'), true) : null; }
  var v = vizinho(a, dir, visiveis(viva).filter(function (b) { return !linha || !linha.contains(b); }));
  if (v) {
    /* ao trocar de prateleira, prefere o primeiro bloco visível na mesma coluna */
    return focar(v);
  }
  if (dir === 'esquerda') focar($('#menu .aqui'), true);
}
function moverNoPlayer(dir, a) {
  if (player.classList.contains('guiado')) {
    if (dir === 'direita' || dir === 'esquerda') return guia(false);
    var n = a.dataset && a.dataset.n !== undefined ? +a.dataset.n : contexto.canais.indexOf(atual); return focarLinha(n + (dir === 'baixo' ? 1 : -1));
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
  return false;
}
var SETAS = { ArrowUp: 'cima', ArrowDown: 'baixo', ArrowLeft: 'esquerda', ArrowRight: 'direita', 38: 'cima', 40: 'baixo', 37: 'esquerda', 39: 'direita' }, okDesde = 0;
document.addEventListener('keydown', function (e) {
  var c = e.keyCode, k = e.key, dir = SETAS[k] || SETAS[c], noTexto = e.target.id === 'busca', aberto = !player.hidden && !player.classList.contains('mini');
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (dir) { if (noTexto && (dir === 'esquerda' || dir === 'direita') && e.target.value) return; e.preventDefault(); corpo.classList.add('teclado'); focar._repete = e.repeat; return mover(dir); }
  if (c === 13) { if (e.repeat && e.target.dataset && e.target.dataset.i) { e.preventDefault(); if (!okDesde) { okDesde = 1; segurou = true; favoritar(e.target.dataset.i); } return; } if (aberto && folha.hidden && (e.target === corpo || e.target === video)) { mostrarControles(); focar($('#controles .grande'), true); e.preventDefault(); } corpo.classList.add('teclado'); return; }
  if (c === 10009 || c === 461 || k === 'Escape' || (k === 'Backspace' && !noTexto)) { if (voltar()) e.preventDefault(); else if (k === 'Backspace' || c === 10009) { e.preventDefault(); if (viva !== vistas.inicio) history.back(); } return; }
  if (noTexto) return;
  if (c === 427 || k === 'PageUp' || k === 'ChannelUp') { if (aberto) { e.preventDefault(); zapear(1); } return; }
  if (c === 428 || k === 'PageDown' || k === 'ChannelDown') { if (aberto) { e.preventDefault(); zapear(-1); } return; }
  if (c === 415 || c === 10252 || c === 19 || k === 'MediaPlayPause' || ((k === ' ' || k === 'k') && aberto && e.target.tagName !== 'BUTTON')) { if (atual) { e.preventDefault(); pausar(); mostrarControles(); } return; }
  if (k === '/') { e.preventDefault(); return ir('buscar'); }
  if (!aberto) return;
  if (k === 'm') volume(guardado.vol || 1, !guardado.mudo); else if (k === 'f') telaCheia(); else if (k === 'l') guia(!player.classList.contains('guiado')); else if (k === 'n') zapear(1); else if (k === 'p') zapear(-1); else if (k === 's') favoritar(atual.i); else return;
  mostrarControles();
});
document.addEventListener('keyup', function (e) { if (e.keyCode === 13) { setTimeout(function () { okDesde = 0; segurou = false; }, 0); } });

/* ---------- partida ---------- */
if (!document.pictureInPictureEnabled && !(video.webkitSupportsPresentationMode && video.webkitSupportsPresentationMode('picture-in-picture'))) $('[data-faz=pip]').hidden = true;
$('[data-faz=airplay]').hidden = true;
if (window.WebKitPlaybackTargetAvailabilityEvent) video.addEventListener('webkitplaybacktargetavailabilitychanged', function (e) { $('[data-faz=airplay]').hidden = e.availability !== 'available'; });
if (iphone) $('#volume').hidden = true;
volume(guardado.vol, guardado.mudo);
window.addEventListener('hashchange', rota); window.addEventListener('popstate', function () { if (location.hash.slice(0, 5) === '#ver/' || !player.hidden) rota(); });
window.addEventListener('online', function () { if (atual && player.classList.contains('semsinal')) FAZ.denovo(); });

Promise.all([pegar('dados/brasil.json'), pegar('dados/info.json')]).then(function (r) {
  brasil = indexar(r[0]); info = r[1]; rota();
  if (naTV) focar($('.capa .botao'));
  var quieto = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
  quieto(function () { carregarHls(); carregarMundo().then(function () { if (guardado.rec.concat(guardado.fav).some(function (i) { return porId[i] && porId[i].o; }) && viva === vistas.inicio && viva.scrollTop < 10 && !atual) telaInicio(); }).catch(function () {}); });
}).catch(function () { palco.innerHTML = '<div class="vista viva"><div class="cabeca"><h1>Zapeia</h1></div><div class="vazio"><strong>A lista de canais não carregou.</strong>Confira a internet e abra de novo.<br><button class="botao leve" onclick="location.reload()">Tentar de novo</button></div></div>'; });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  var jaTinha = !!navigator.serviceWorker.controller, recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (jaTinha && !atual && !recarregou) { recarregou = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(function () {});
}
})();
