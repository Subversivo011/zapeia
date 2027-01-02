/* Só para TV: menu lateral que abre com nomes grandes, escrita pelo celular com QR Code e links de fora. Carregado pelo app.js quando o aparelho é uma TV. */
(function () {
'use strict';
var Z = window.Zapeia, $ = Z.$, $$ = Z.$$, esc = Z.esc, corpo = Z.corpo, menu = $('#menu'), caixa = null, fechado = null;

/* ---------- menu ---------- */
(function () {
  var ordem = ['inicio', 'tv', 'cinema', 'brasil', 'idiomas', 'favoritos', 'buscar', 'config'];
  ordem.forEach(function (k) { var b = $(k === 'tv' ? '[data-faz=tv]' : '[data-vai=' + k + ']', menu); if (b) menu.appendChild(b); });
  var m = $('[data-faz=tv]', menu); if (m && !$('span', m)) { var s = document.createElement('span'); s.textContent = 'Modo TV'; m.appendChild(s); }
  function pessoa() {
    var p = Z.perfilAtual(), b = $('.quemtv', menu); if (!p) { if (b) menu.removeChild(b); return; }
    if (!b) { b = document.createElement('button'); b.className = 'quemtv'; b.dataset.vai = 'perfis'; menu.insertBefore(b, $('button', menu)); }
    if (b._p !== p.id + p.n + p.a) { b._p = p.id + p.n + p.a; b.innerHTML = Z.bolaP(p) + '<span>' + esc(p.n) + '<small>Trocar perfil</small></span>'; Z.pintarGatos(menu); }
  }
  pessoa(); document.addEventListener('focusin', function (e) { var d = menu.contains(e.target); corpo.classList.toggle('menuaberto', d); if (d) pessoa(); });
  window.addEventListener('hashchange', pessoa); setTimeout(pessoa, 3000);
})();

/* ---------- quadro com QR Code ---------- */
function desenhar(t) {
  var q = window.qrcode(0, 'M'), n, h = '', y, x; q.addData(t); q.make(); n = q.getModuleCount();
  for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (q.isDark(y, x)) h += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
  return '<svg class="qrd" viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR Code"><path fill="#fff" stroke="none" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" stroke="none" d="' + h + '"/></svg>';
}
function fechar(semAviso) { if (!caixa) return; var c = caixa, f = fechado; caixa = null; fechado = null; c.parentNode.removeChild(c); corpo.classList.remove('comqr'); if (c._foco && document.contains(c._foco)) Z.focar(c._foco, true); if (f && !semAviso) f(); }
/* o = {t: título, p: [passos], u: endereço do QR, cod: código embaixo, b: [[texto, função]], s: o que está esperando, f: ao fechar} */
function quadro(o) {
  return Promise.all([Z.biblioteca('qr.js')]).then(function () {
    var foco = caixa ? caixa._foco : document.activeElement; if (caixa) { caixa._foco = null; fechar(); } fechado = o.f || null; caixa = document.createElement('div'); caixa.id = 'qrtv'; caixa.setAttribute('role', 'dialog'); caixa._foco = foco;
    caixa.innerHTML = '<div class="folhaqr"><div class="ladoqr">' + desenhar(o.u) + (o.cod ? '<p class="codqr">' + esc(o.cod) + '</p>' : '') + '</div><div class="ladot"><h2>' + esc(o.t) + '</h2><ol>' + o.p.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol><p class="andac"' + (o.s ? '' : ' hidden') + '><i class="roda"></i><span>' + esc(o.s || '') + '</span></p><div class="botoes">' + (o.b || []).map(function (b, i) { return '<button class="botao ' + (i ? 'leve' : 'forte') + '" data-b="' + i + '">' + esc(b[0]) + '</button>'; }).join('') + '<button class="botao ' + (o.b && o.b.length ? 'leve' : 'forte') + '" data-b="x">' + (o.x || 'Fechar') + '</button></div></div></div>';
    caixa.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.b === 'x') return fechar(); var f = o.b[+b.dataset.b][1]; fechar(); f(); });
    corpo.appendChild(caixa); corpo.classList.add('comqr'); $('button', caixa).focus();
  }, function () { Z.recado('O QR Code não carregou. Confira a internet da TV.', 4000); });
}
/* com o quadro aberto, o controle só anda nele */
window.addEventListener('keydown', function (e) {
  if (!caixa) return; var c = e.keyCode, k = e.key, bs = $$('button', caixa), i = bs.indexOf(document.activeElement); e.stopPropagation(); if (c === 13) { if (i < 0) { e.preventDefault(); bs[0].focus(); } return; } e.preventDefault(); corpo.classList.add('teclado');
  if (c === 10009 || c === 461 || k === 'Escape' || k === 'Backspace') return fechar();
  if (c === 39 || c === 40 || k === 'ArrowRight' || k === 'ArrowDown') bs[Math.min(bs.length - 1, i + 1)].focus(); else if (c === 37 || c === 38 || k === 'ArrowLeft' || k === 'ArrowUp') bs[Math.max(0, i - 1)].focus();
}, true);

/* ---------- pedir ao celular ---------- */
function site() { return document.baseURI.split('#')[0].split('?')[0].replace(/index\.html$/, ''); }
/* ped: o que a página do celular mostra. cb(dados) devolve o texto do resultado, ou {ok, m}, ou uma promessa disso */
function pedir(o, ped, cb) {
  return Z.biblioteca('par.js').then(function () {
    var P = window.Par; if (!P.da()) { if (o.semQR) return o.semQR(); return Z.recado('Esta TV é antiga demais para usar o QR Code. Digite pelo controle.', 5000); }
    var cod = P.novo(), parar = P.ouvir(cod, 'tv', function (d) {
      if (d.t !== (ped.t === 'tudo' ? 'tudo' : 'texto')) return; parar(); fechado = null; fechar();
      Promise.resolve().then(function () { return cb(d); }).then(function (r) { r = typeof r === 'string' ? { ok: 1, m: r } : r || { ok: 1, m: 'Chegou na TV.' }; return P.mandar(cod, 'cel', { t: 'fim', ok: r.ok ? 1 : 0, m: r.m }); }).catch(function () {});
    });
    P.mandar(cod, 'cel', ped).catch(function () { if (caixa && caixa._cod === cod) $('.andac span', caixa).textContent = 'Sem conexão com o celular agora. Confira a internet da TV.'; });
    return quadro({ t: o.t, p: o.p, u: site() + '#ligar/' + cod, cod: P.escrever(cod), s: 'Esperando o celular', b: o.b, x: o.x, f: function () { parar(); if (o.f) o.f(); } }).then(function () { if (caixa) caixa._cod = cod; });
  }, function () { Z.recado('O QR Code não carregou. Confira a internet da TV.', 4000); });
}
/* traz do celular a sincronização, a família e as chaves de notas e fichas */
function trazer(primeira) {
  return pedir({ t: primeira ? 'Já usa o Fêstiflix no celular?' : 'Ligar com o celular', p: ['Abra o Fêstiflix no celular, entre em Configurações e toque em Ligar uma TV.', 'Digite o código que está embaixo do QR Code.', 'Toque em Enviar para a TV. Seus canais, addons e notas chegam aqui.'].concat(primeira ? [] : ['Se você usa pelo navegador, basta apontar a câmera.']), x: primeira ? 'Agora não' : '' }, { t: 'tudo' }, function (d) {
    var k = d.k || {}, n = 0, nomes = [], P = window.Par; Object.keys(P.CHAVES).forEach(function (s) { var v = k[s]; if (!v || !/^[\w-]{6,80}$/.test(v)) return; if (s === 'mdb') Z.guardarChave(v); else Z.anotar('api', s, { id: v }); nomes.push(P.CHAVES[s][0]); n++; }); if (n && window.Cinema) window.Cinema.servicos();
    var q = Promise.resolve(); if (d.n && d.n[0]) q = Z.entrarNuvem(String(d.n[0]), /^[0-9a-f]{20,40}$/.test(d.n[1] || '') ? d.n[1] : ''); else if (d.f) q = Z.entrarFamilia(String(d.f)); else Z.recado('Chegou: ' + nomes.join(', '), 5000);
    return q.then(function (e) { if (typeof e === 'string' && e) return { ok: 0, m: e }; Z.ir('inicio'); return 'A TV recebeu tudo.'; });
  });
}
/* uma chave de serviço, escrita no celular */
function chave(s, usar) {
  return Z.biblioteca('par.js').then(function () { var c = window.Par.CHAVES[s]; return pedir({ t: s === 'mdb' ? 'Ligar as notas do Letterboxd' : 'Ligar o ' + c[0], p: ['Aponte a câmera do celular para o QR Code.', 'Na página que abrir, toque em Abrir o ' + c[0] + ' e copie a chave.', 'Cole, toque em Enviar para a TV e pronto.'] }, { t: 'chave', s: s }, function (d) { return usar(String(d.x || '')); }); });
}

/* ---------- campos de texto: OK abre o QR Code ou o teclado da TV ---------- */
function ehTexto(x) { return x && /^(INPUT|TEXTAREA)$/.test(x.tagName) && !/range|checkbox|file|radio/.test(x.type); }
function digitar(x) { x._solto = true; x.readOnly = false; x.blur(); x.focus(); var n = x.value.length; try { x.setSelectionRange(n, n); } catch (e) {} }
function prender(x) { x._solto = false; x.readOnly = true; }
function rotulo(x) { var l = x.getAttribute('aria-label') || x.placeholder || 'Texto'; return l; }
function confirmar(x) { var f = x.closest('form'), c = x.closest('.colar,.servf'), b = f ? $('[type=submit],.forte', f) : c && $('.botao.forte', c); if (b) { b.click(); return true; } return false; }
function receber(x, t) { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); confirmar(x); }
document.addEventListener('focusin', function (e) { var x = e.target; if (ehTexto(x) && !x._solto) prender(x); corpo.classList.toggle('nocampo', ehTexto(x)); });
document.addEventListener('focusout', function (e) { if (ehTexto(e.target)) { var x = e.target; setTimeout(function () { if (document.activeElement !== x) prender(x); }, 0); } });
window.addEventListener('keydown', function (e) {
  var x = e.target, c = e.keyCode; if (caixa || !ehTexto(x)) return;
  if (x._solto) {
    /* Concluir e Cancelar do teclado da TV */
    if (c === 65376 || (c === 13 && x.tagName === 'INPUT')) { e.preventDefault(); e.stopPropagation(); prender(x); if (!confirmar(x)) { var d = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }); x.dispatchEvent(d); } }
    else if (c === 65385 || c === 10009 || c === 461 || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); prender(x); }
    return;
  }
  if (e.key === 'Backspace') { x.blur(); return; }   /* sem escrever, é o voltar */
  if (c !== 13) return; e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
  if (x.type === 'search' || x.id === 'nomep') return digitar(x);
  var n = rotulo(x); pedir({ t: n, p: ['Aponte a câmera do celular para o QR Code.', 'Escreva ou cole na página que abrir.', 'Toque em Enviar para a TV.'], b: [['Digitar com o controle', function () { digitar(x); }]], semQR: function () { digitar(x); } }, { t: 'escrita', r: n, g: x.tagName === 'TEXTAREA' ? 1 : 0 }, function (d) { receber(x, String(d.x || '')); return 'Chegou na TV.'; });
}, true);

/* ---------- o que é de outro site: no celular pelo QR Code, ou no navegador da TV ---------- */
function navegador(u) {
  function nao() { Z.recado('A TV não abriu esse site. Use o QR Code.', 4000); }
  if (window.appLG && window.PalmServiceBridge) { try { var p = new window.PalmServiceBridge(); p.onservicecallback = function (r) { try { if (JSON.parse(r).returnValue === false) nao(); } catch (e) {} }; p.call('luna://com.webos.applicationManager/launch', JSON.stringify({ id: 'com.webos.app.browser', params: { target: u } })); } catch (e) { nao(); } return; }
  if (!window.tizen || location.protocol === 'https:') { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a._vai = true; corpo.appendChild(a); a.click(); corpo.removeChild(a); return; }
  try { window.tizen.application.launchAppControl(new window.tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', u, null, null, null), 'org.tizen.browser', function () {}, nao); } catch (e) { nao(); }
}
function fora(u) { if (!/^https?:/i.test(u)) return; var s = u.split('/')[2].replace(/^www\./, ''); quadro({ t: 'Abrir ' + s, u: u, p: ['Aponte a câmera do celular para o QR Code para abrir lá.', 'Ou abra aqui, no navegador da TV.'], b: [['Abrir na TV', function () { navegador(u); }]] }); }
window.open = function (u) { fora(String(u)); return null; };
document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[target=_blank]'); if (a && !a._vai) { e.preventDefault(); fora(a.href); } });

/* ---------- conta do Stremio: o site deles confirma pelo celular ---------- */
function stremio(l, cancelar) {
  quadro({ t: 'Conectar o Stremio', u: l.l, cod: l.c, s: 'Esperando você confirmar no celular', p: ['Aponte a câmera do celular para o QR Code.', 'Entre na sua conta do Stremio.', 'Confira se o código é o mesmo e confirme.', 'A TV percebe sozinha e traz seus addons e sua biblioteca.'], f: cancelar });
}
/* ---------- foco inicial: as telas chegam aos poucos. Enquanto ninguém apertou nada, o foco vai para o que importa, não para a lupa nem para o voltar ---------- */
var mexeu = 0, voltou = 0, tFoco = 0;
window.addEventListener('keydown', function (e) { mexeu = Date.now(); if (e.keyCode === 10009 || e.keyCode === 461 || e.key === 'Escape' || e.key === 'Backspace') voltou = mexeu; }, true);
function acertarFoco() {
  var de = Date.now(), n = 0, volta = de - voltou < 600; clearInterval(tFoco); tFoco = setInterval(function () {
    if (mexeu > de || ++n > 40) return clearInterval(tFoco); var v = $('.vista.viva'), a = document.activeElement; if (!v || caixa || $('#abertura') || !$('#escolha').hidden || !$('#player').hidden || (window.Cinema && window.Cinema.aberto())) return;
    if (a && ehTexto(a)) return; if (menu.contains(a) && n < 2) return; var b = Z.primeiro(v);
    /* o destaque do On demand chega depois das abas */
    if (a && v.contains(a) && !a.closest('.alto,.cabeca') && (volta || !b || !b.closest('.palco') || a.closest('.palco'))) return; if (b && b !== a && (!b.closest('.alto,.cabeca') || ehTexto(b) || n > 12)) Z.focar(b, n < 2);
  }, 350);
}
window.addEventListener('hashchange', acertarFoco); window.addEventListener('popstate', acertarFoco); document.addEventListener('click', function () { setTimeout(acertarFoco, 0); }); acertarFoco();
window.TV = { trazer: trazer, chave: chave, stremio: stremio, fechar: function () { fechar(true); }, aberto: function () { return !!caixa; } };
/* primeira vez nesta TV: oferece trazer tudo do celular, uma vez só */
function convite() { var g = Z.guardado; if (g.viuQR || g.nuvem || g.familia) return; if (!corpo.classList.contains('pronto') || $('#abertura') || $('#boas') || !g.tuto || caixa || !/^#?(inicio)?$/.test(location.hash) || !$('#escolha').hidden) return void setTimeout(convite, 1500); trazer(true).then(function () { g.viuQR = 1; Z.salvar(); /* se a pessoa já foi para outra tela enquanto ele abria, não atrapalha */ if (!/^#?(inicio)?$/.test(location.hash)) fechar(); }); }
setTimeout(convite, 1500);
})();
