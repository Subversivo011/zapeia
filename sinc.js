/* Sincronizar a legenda: painel com a linha do tempo, ajuste à mão, marcar pela fala e o encaixe sozinho.
   Sozinho, ele lê só o som do vídeo (HLS ou MP4), acha onde tem gente falando (voz.js) e desloca a legenda até as falas caírem em cima das vozes. Tudo no aparelho. */
(function () {
'use strict';
/* ---------- o motor roda num Worker ---------- */
var W = 45, oficina = null, aoDizer = null, voz = null;
function preparar() {
  if (oficina) return oficina; function url(x) { return new URL(x, document.baseURI).href; }
  oficina = Promise.all([fetch(url('voz.js')).then(function (r) { if (!r.ok) throw 0; return r.text(); }), fetch(url('voz.bin')).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(function (x) {
    return new Promise(function (ok) {
      function ouvir(m) { if (m.t === 'pronto') return ok(voz); if (aoDizer) aoDizer(m); }
      try { var w = new Worker(URL.createObjectURL(new Blob([x[0]], { type: 'text/javascript' }))); w.onmessage = function (e) { ouvir(e.data); }; voz = function (m, leva) { w.postMessage(m, leva || []); }; w.onerror = function () { naPagina(); }; } catch (e) { naPagina(); }
      function naPagina() { var s = document.createElement('script'); s.text = x[0]; document.head.appendChild(s); var f = window.Voz.oficina(ouvir); voz = function (m) { if (m.t === 'som') m.solto = true; setTimeout(function () { f(m); }, 0); }; voz({ t: 'pesos', b: x[1].slice(0) }); }
      voz({ t: 'pesos', b: x[1] });
    });
  }).catch(function () { oficina = null; throw erro('rede'); }); return oficina;
}

/* ---------- ouvir e encaixar ---------- */
var C = null, Z = window.Zapeia, $ = Z.$, $$ = Z.$$, esc = Z.esc, corta = null, parado = false, gasto = 0, tarefa = null, ondas = [], leitor = null, fixa = null;
function limpo(h) { return h.replace(/<br>/g, ' ').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(); }
/* fora: som ambiente descrito, música e créditos, que ninguém fala */
function faladas(l) { return l.filter(function (x) { var t = limpo(x[2]); return x[1] > x[0] && x[1] - x[0] < 12 && !/[♪♫]|opensubtitles|legendas?\b.*(por|:)|tradu[çz]|sincroni|subtitle|www\.|https?:/i.test(t) && t.replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/[#\-\s.]+/g, ''); }).map(function (x) { return [x[0], x[1]]; }); }
function endereco() { var F = C.F, s = C.vd.currentSrc || ''; return F.hls ? F.hls.url : /^https?:/i.test(s) ? s : F.r && F.r.u; }
function abrirSom() {
  var u = endereco(); if (!u) return Promise.reject(erro('fechado')); if (leitor && leitor.u === u) return Promise.resolve(leitor); leitor = null; ondas = [];
  return (C.F.hls || C.ehLista(C.F.r) || /\.m3u8(\?|$)/i.test(u) ? abrirHls(u) : abrirMp4(u)).then(function (l) { l.u = u; return leitor = l; });
}
function largar() { parado = true; if (corta) corta.abort(); corta = null; tarefa = null; aoDizer = null; }
function novaTarefa() { largar(); parado = false; corta = window.AbortController ? new AbortController() : null; return tarefa = {}; }
function trecho(t, extra) { var eu = tarefa; return leitor.trecho(t, t + W).then(function (x) { return decodificar(x.som).then(function (p) { if (eu !== tarefa) return; var m = { t: 'som', em: x.t, pcm: p }; for (var k in extra) m[k] = extra[k]; voz(m, [p.buffer]); }); }); }
function guardarOnda(m) { ondas = ondas.filter(function (o) { return o.em + o.p.length * .032 <= m.em + 1 || o.em >= m.em + m.p.length * .032 - 1; }); ondas.push({ em: m.em, p: m.p }); }
/* ouve trechos até ter certeza. aoAndar(etapa, n, parte) */
function encaixar(aoAndar) {
  var eu = novaTarefa(), vd = C.vd, falas = faladas(C.F.cues), n = 0; if (falas.length < 25) { largar(); return Promise.reject(erro('poucas')); } if (!isFinite(vd.duration)) { largar(); return Promise.reject(erro('aovivo')); } aoAndar('abrindo', 0, 0);
  return Promise.all([abrirSom(), preparar()]).then(function () {
    if (eu !== tarefa) throw erro('parou'); return new Promise(function (ok, ruim) {
      aoDizer = function (m) {
        if (eu !== tarefa) return; if (m.t === 'ouvindo') return aoAndar('ouvindo', n, .5 + m.v / 2); if (m.t === 'fala') return guardarOnda(m); if (m.t !== 'andar') return;
        if (m.v.fim) { var r = m.v.fim; r.gasto = gasto; return r.certo ? ok(r) : ruim(erro('naoachou')); }
        n++; aoAndar('ouvindo', n, 0); var t = m.v.ouvir, de = 0; (function tenta() { trecho(t, {}).catch(function (e) { if (eu !== tarefa) return; if (/fechado|demorou/.test(e.tipo) && de++ < 1) return tenta(); ruim(e.tipo ? e : erro('codec')); }); })();
      };
      gasto = 0; voz({ t: 'comecar', falas: falas, dura: vd.duration, agora: vd.currentTime, W: W });
    });
  }).then(function (r) { if (eu === tarefa) { tarefa = null; aoDizer = null; } return r; }, function (e) { if (eu === tarefa) { tarefa = null; aoDizer = null; } throw eu === tarefa || tarefa === null ? (e.tipo ? e : erro('codec')) : erro('parou'); });
}
/* ---------- acompanha o filme: muita legenda tem salto no meio. De tempos em tempos ouve um trecho mais à frente e corrige antes de chegar lá ---------- */
var vigia = 0;
function vigiar() {
  clearInterval(vigia); vigia = setInterval(function () {
    var F = C.F, s = F.sinc, vd = C.vd, t = vd.currentTime; if (!F.aberto || !s || !s.auto) return clearInterval(vigia); if (vd.paused || tarefa || !leitor || leitor.u !== endereco() || (navigator.connection && navigator.connection.saveData) || !F.cues) return;
    if ((s.ouvi || []).some(function (x) { return x > t + 45 && x < t + 420 || Math.abs(x - t) < 45; }) || vd.duration - t < 120) return; var base = s.pulei > t - 10 ? s.pulei + 25 : t + 60; if (base > t + 420) return; var eu = novaTarefa(), falas = faladas(F.cues), cs = C.desvioA(t);
    aoDizer = function (m) {
      if (eu !== tarefa) return; if (m.t === 'onde') { if (m.v == null) { (s.ouvi = s.ouvi || []).push(t + 120); return largar(); } (s.ouvi = s.ouvi || []).push(m.v + W / 2); return trecho(m.v, { perto: true, junta: true, falas: falas, k: s.k, a: cs, al: 12 }).catch(largar); }
      if (m.t === 'fala') return guardarOnda(m); if (m.t !== 'trecho') return; tarefa = null; if (F.sinc !== s) return; if (guardarPonto(s, m.v) || m.j && guardarPonto(s, m.j, .36)) s.pulei = 0; else { s.pulei = m.v.t; s.ouvi.pop(); }   /* trecho sem conversa que sirva: o próximo fica para a volta seguinte */
    }; voz({ t: 'onde', falas: falas.map(function (q) { var d = cs; return [q[0] * s.k + d, q[1] * s.k + d]; }), dura: vd.duration, agora: base, W: W });
  }, 7000);
}

/* ---------- painel ---------- */
var cx = null, tela = null, estado = { e: 'livre' }, quadro = 0, antes = null, arrasto = null, modo = 'ajuste', segura = 0;
var ICO = { onda: '<path d="M4 10.500v3M8 7v10M12 4v16M16 8v8M20 10.500v3"/>', dedo: '<path d="M9.500 11.500V5.600a1.600 1.600 0 0 1 3.200 0v5l4.700.9a2 2 0 0 1 1.600 2.200l-.5 3.900a3 3 0 0 1-3 2.600h-3a4 4 0 0 1-3.200-1.600L5.400 13.900a1.500 1.500 0 0 1 2.300-1.900z"/>', certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', fecha: '<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>', desfaz: '<path d="M8 5 4 9l4 4M4.500 9H14a5 5 0 0 1 0 10H9"/>' };
function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[n] + '</svg>'; }
function num(s, c) { return Math.abs(s).toLocaleString('pt-BR', { minimumFractionDigits: c || 1, maximumFractionDigits: 2 }) + ' s'; }
function desvio() { return Math.round(C.desvio(C.vd.currentTime) * 100) / 100; }
function estilos() { if (document.querySelector('link[href$="sinc.css"]')) return Promise.resolve(); return new Promise(function (ok) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'sinc.css'; l.onload = l.onerror = ok; document.head.appendChild(l); }); }
function montarPainel() {
  cx = document.createElement('div'); cx.className = 'sinc'; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-label', 'Sincronizar legenda');
  cx.innerHTML = '<div class="sinc-topo"><div class="sinc-valor" aria-live="polite"><b></b><span></span></div><div class="sinc-som"><button data-s="menos" aria-label="Voltar 10 segundos">' + C.ico('menos10') + '</button><button data-s="toca" aria-label="Pausar"></button><button data-s="fecha" aria-label="Fechar">' + ic('fecha') + '</button></div></div>' +
    '<div class="sinc-ajuste"><button class="sinc-fita" data-s="fita" aria-label="Arraste para adiantar ou atrasar a legenda"><canvas></canvas></button><div class="sinc-passos"><button data-p="-.5" aria-label="Meio segundo mais cedo">0,5</button><button data-p="-.1" aria-label="Um décimo mais cedo">0,1</button><button data-p=".1" aria-label="Um décimo mais tarde">0,1</button><button data-p=".5" aria-label="Meio segundo mais tarde">0,5</button></div><p class="sinc-lados"><span>Mais cedo</span><span>Mais tarde</span></p><div class="sinc-pe"></div></div>' +
    '<div class="sinc-lista" hidden><h3>Toque na frase na hora em que ela for dita</h3><div class="sinc-falas"></div><button class="sinc-b leve" data-s="ajuste">Voltar ao ajuste</button></div>';
  C.el.appendChild(cx); tela = $('canvas', cx); cx.addEventListener('click', clicar); var f = $('.sinc-fita', cx);
  function onde(e) { return C.el.classList.contains('deitado') ? e.clientY : e.clientX; }
  function pegar(x) { arrasto = { x: x, d: 0, de: desvio(), andou: false }; cx.classList.add('puxando'); } function levar(x) { if (!arrasto) return; var d = (x - arrasto.x) / escala(); if (Math.abs(x - arrasto.x) > 4) arrasto.andou = true; if (arrasto.andou) mudar(Math.round((arrasto.de + d) * 20) / 20 - desvio(), true); } function soltar() { if (!arrasto) return; arrasto = null; cx.classList.remove('puxando'); C.guardar(); }
  if (window.PointerEvent) { f.addEventListener('pointerdown', function (e) { e.preventDefault(); try { f.setPointerCapture(e.pointerId); } catch (x) {} pegar(onde(e)); }); f.addEventListener('pointermove', function (e) { levar(onde(e)); }); f.addEventListener('pointerup', soltar); f.addEventListener('pointercancel', soltar); }
  else { f.addEventListener('touchstart', function (e) { e.preventDefault(); pegar(onde(e.touches[0])); }); f.addEventListener('touchmove', function (e) { levar(onde(e.touches[0])); }); f.addEventListener('touchend', soltar); f.addEventListener('mousedown', function (e) { pegar(onde(e)); }); window.addEventListener('mousemove', function (e) { levar(onde(e)); }); window.addEventListener('mouseup', soltar); }
}
function escala() { var w = tela.clientWidth || 300; return w / (w < 560 ? 6.5 : 11); }
function mudar(d, quieto) { if (!d) return; C.F.atraso = Math.round(((C.F.atraso || 0) + d) * 100) / 100; C.legendar(C.vd.currentTime); valor(); if (!quieto) C.guardar(); }
function valor() {
  var d = desvio(), b = $('.sinc-valor b', cx), s = $('.sinc-valor span', cx), perto = Math.abs(d) < .03, t = perto ? 'Tempo original' : num(d), u = perto ? (comVoz ? 'Arraste até as vozes' : 'Arraste para acertar') : d < 0 ? 'mais cedo que o original' : 'mais tarde que o original'; if (b._t !== t) { b._t = t; b.textContent = t; b.className = perto ? 'sem' : ''; } if (s._t !== u) { s._t = u; s.textContent = u; }
  var p = C.vd.paused, k = $('[data-s=toca]', cx); if (k._p !== p) { k._p = p; k.innerHTML = C.ico(p ? 'toca' : 'pausa'); k.setAttribute('aria-label', p ? 'Tocar' : 'Pausar'); }
}
function pe() {
  var c = $('.sinc-pe', cx), e = estado.e, h, tinha = c.contains(document.activeElement); c.className = 'sinc-pe ' + e;
  if (e === 'ouvindo') h = '<div class="sinc-anda"><p role="status">' + esc(estado.m) + '</p><i><b style="width:' + Math.round(estado.v * 100) + '%"></b></i></div><button class="sinc-b leve" data-s="cancela">Cancelar</button>';
  else if (e === 'certo') h = '<p class="sinc-ok" role="status">' + ic('certo') + '<span>' + esc(estado.m) + '</span></p><div class="sinc-dupla"><button class="sinc-b forte" data-s="fecha">Pronto</button><button class="sinc-b leve" data-s="desfaz">' + ic('desfaz') + 'Desfazer</button></div>';
  else h = (e === 'ruim' ? '<p class="sinc-ruim" role="status">' + esc(estado.m) + '</p>' : '') + '<div class="sinc-dupla"><button class="sinc-b ' + (e === 'ruim' ? 'leve' : 'forte') + '" data-s="auto">' + ic('onda') + (e === 'ruim' ? 'Tentar de novo' : 'Sincronizar sozinha') + '</button><button class="sinc-b ' + (e === 'ruim' ? 'forte' : 'leve') + '" data-s="marca">' + ic('dedo') + 'Marcar a fala</button></div>';
  h += '<div class="sinc-fim"><button class="sinc-sempre" role="switch" aria-checked="' + !!C.S.sincAuto + '" data-s="sempre"><i></i><span>Sincronizar sozinha em todo vídeo</span></button>' + (Math.abs(desvio()) >= .03 && e !== 'certo' ? '<button class="sinc-zera" data-s="zera">Voltar ao original</button>' : '') + '</div>'; c.innerHTML = h; medir(); if (tinha || document.activeElement === document.body && Z.corpo.classList.contains('teclado')) { var b = $('.sinc-b.forte,.sinc-b', c); if (b) b.focus(); }
}
function medir() { C.el.style.setProperty('--sinc', cx.offsetHeight + 'px'); }
var MOTIVOS = { fechado: 'O servidor deste vídeo não deixa o app ler o som. Marque a fala: leva uns 10 segundos.', codec: 'O som deste vídeo está num formato que o navegador não abre. Marque a fala: leva uns 10 segundos.', poucas: 'Esta legenda tem poucas falas para comparar. Marque a fala.', aovivo: 'Em transmissão ao vivo não dá para ouvir antes. Marque a fala.', naoachou: 'Não encaixou com segurança, então não mudei nada. Esta legenda pode ser de outra versão do filme: troque por outra ou marque a fala.', demorou: 'O servidor do vídeo demorou demais para entregar o som. Tente de novo ou marque a fala.', rede: 'Sem conexão para abrir o sincronizador. Tente de novo.', aparelho: 'Este navegador não consegue ler o som. Marque a fala.' }; MOTIVOS.semfaixa = MOTIVOS.fechado; MOTIVOS.formato = MOTIVOS.mkv = MOTIVOS.protegido = MOTIVOS.fim = MOTIVOS.codec;
function aplicar(r) { antes = { s: C.F.sinc, a: C.F.atraso || 0 }; C.F.sinc = { k: r.k, a: r.a, p: r.pontos.map(function (x) { return [x.t, x.a]; }), auto: 1, ouvi: r.pontos.map(function (x) { return x.t; }) }; C.F.atraso = 0; C.legendar(C.vd.currentTime); C.guardar(); vigiar(); }
function auto(quieto) {
  var de = C.F.cues, o = C.F.o, d0 = C.desvio(C.vd.currentTime); return encaixar(function (e, n, v) { if (quieto) return; estado = { e: 'ouvindo', m: e === 'abrindo' ? 'Abrindo o som do filme' : n < 2 ? 'Ouvindo as vozes do filme' : 'Conferindo em outro trecho, ' + n + ' até agora', v: Math.min(.96, e === 'abrindo' ? .04 : .06 + (1 - Math.pow(.72, n - 1 + v))) }; if (cx && !cx.hidden) { var b = $('.sinc-anda b', cx); if (b) { b.style.width = Math.round(estado.v * 100) + '%'; var p = $('.sinc-anda p', cx); if (p.textContent !== estado.m) p.textContent = estado.m; } else pe(); } }).then(function (r) {
    if (C.F.cues !== de || C.F.o !== o) return; aplicar(r); var d = desvio(), m = d - d0; if (quieto) { if (Math.abs(m) >= .2) Z.recado('Legenda sincronizada com as vozes'); return r; }
    estado = { e: 'certo', m: Math.abs(m) < .12 ? 'Já estava no tempo certo.' : 'Encaixou nas vozes do filme.' }; if (cx) { valor(); pe(); } return r;
  }, function (e) { if (quieto || e.tipo === 'parou') return; estado = { e: 'ruim', m: navigator.onLine === false ? 'Sem internet agora.' : MOTIVOS[e.tipo] || MOTIVOS.codec }; if (cx) pe(); });
}
/* ---------- marcar pela fala ---------- */
function listar() {
  var l = C.F.cues, t = C.vd.currentTime - C.desvio(C.vd.currentTime), h = '', i, perto = 0; fixa = []; for (i = 0; i < l.length; i++) { if (l[i][0] < t - 240 || l[i][0] > t + 420) continue; var x = limpo(l[i][2]); if (!x) continue; if (l[i][0] <= t) perto = fixa.length; h += '<button data-i="' + fixa.length + '"><small>' + C.tempo(l[i][0]) + '</small><span>' + esc(x) + '</span></button>'; fixa.push(l[i]); }
  var c = $('.sinc-falas', cx); c.innerHTML = h || '<p>Não há falas perto deste ponto do filme.</p>'; var b = c.children[perto]; if (b) { c.scrollTop = Math.max(0, b.offsetTop - c.offsetTop - 8); b.classList.add('aqui'); if (Z.corpo.classList.contains('teclado')) b.focus(); }
}
function trocarModo(m) { modo = m; cx.classList.toggle('marcando', m === 'marca'); $('.sinc-ajuste', cx).hidden = m === 'marca'; $('.sinc-lista', cx).hidden = m !== 'marca'; if (m === 'marca') listar(); else pe(); medir(); if (m !== 'marca' && Z.corpo.classList.contains('teclado')) $('.sinc-fita', cx).focus(); }
function marcar(c) {
  /* o dedo chega um pouco depois do ouvido */
  var t = C.vd.currentTime - (Z.naTV ? .35 : .25) * (C.vd.playbackRate || 1); antes = { s: C.F.sinc, a: C.F.atraso || 0 }; C.F.sinc = null; C.F.atraso = Math.round((t - c[0]) * 20) / 20; C.legendar(C.vd.currentTime); C.guardar(); var d = desvio(); estado = { e: 'certo', m: Math.abs(d) < .03 ? 'Já estava no tempo.' : 'Marcado. Se faltar um pouco, ajuste acima.' }; trocarModo('ajuste'); valor();
}
function clicar(e) {
  e.stopPropagation(); var b = e.target.closest('button'); if (!b) return; var s = b.dataset.s; if (b.dataset.p) { if (estado.e === 'certo') estado = { e: 'livre' }; mudar(+b.dataset.p); return pe2(); } if (b.dataset.i) return marcar(fixa[+b.dataset.i]);
  if (s === 'fecha') fechar(); else if (s === 'toca') { if (C.vd.paused) C.vd.play().catch(function () {}); else C.vd.pause(); setTimeout(valor, 60); } else if (s === 'menos') C.pular(-10); else if (s === 'auto') auto(); else if (s === 'cancela') { largar(); estado = { e: 'livre' }; pe(); } else if (s === 'marca') { largar(); trocarModo('marca'); } else if (s === 'ajuste') trocarModo('ajuste');
  else if (s === 'zera') { C.F.sinc = null; C.F.atraso = 0; estado = { e: 'livre' }; C.legendar(C.vd.currentTime); C.guardar(); valor(); pe(); } else if (s === 'desfaz') { if (antes) { C.F.sinc = antes.s; C.F.atraso = antes.a; } estado = { e: 'livre' }; C.legendar(C.vd.currentTime); C.guardar(); valor(); pe(); }
  else if (s === 'sempre') { C.S.sincAuto = C.S.sincAuto ? 0 : 1; C.salvar(); b.setAttribute('aria-checked', !!C.S.sincAuto); }
}
/* só redesenha o pé quando aparece ou some o Voltar ao original, para o foco não pular */
function pe2() { var z = !!$('.sinc-zera', cx), q = Math.abs(desvio()) >= .03; if (z !== q || estado.e !== 'livre' || !$('.sinc-pe', cx).classList.contains('livre')) { var a = document.activeElement; pe(); if (a && document.contains(a)) a.focus(); } }
/* ---------- a fita: em cima as vozes ouvidas, embaixo as falas da legenda. O risco branco é o agora ---------- */
function redondo(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
var tAnt = 0, rel = 0, comVoz = false, proxVoz = 0;
function desenhar(ts) {
  if (!cx || cx.hidden) return; quadro = requestAnimationFrame(desenhar); if (Z.naTV && (segura = (segura + 1) % 2)) return; var w = tela.clientWidth, h = tela.clientHeight, dp = Z.naTV ? 1 : Math.min(3, window.devicePixelRatio || 1); if (!w || modo === 'marca') return; if (tela.width !== Math.round(w * dp) || tela.height !== Math.round(h * dp)) { tela.width = Math.round(w * dp); tela.height = Math.round(h * dp); }
  var g = tela.getContext('2d'), vd = C.vd, t = vd.currentTime, e = escala(), x0 = w / 2, i; if (t !== tAnt) { tAnt = t; rel = ts; } else if (!vd.paused && ts - rel < 400) t += (ts - rel) / 1000 * vd.playbackRate; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h); var t0 = t - x0 / e, t1 = t + (w - x0) / e, f = h / 100, meia = 25 * f, tem = false;
  /* vozes */
  var pas = Math.max(5, w / 110), q; for (q = Math.floor(t0 * e / pas); q * pas < t1 * e; q++) { var tt = q * pas / e, v = -1; for (i = 0; i < ondas.length; i++) { var o = ondas[i], a = Math.floor((tt - o.em) / .032), z = Math.max(a + 1, Math.floor((tt + pas / e - o.em) / .032)), so = 0, n = 0; if (a < 0 || a >= o.p.length) continue; for (; a < z && a < o.p.length; a++) { so += o.p[a]; n++; } v = n ? so / n : -1; } var X = (q * pas - t * e) + x0, al = v < 0 ? 2 : 3 + v * 34 * f * (.72 + .28 * Math.sin(q * 2.4)); if (v >= 0) tem = true; g.fillStyle = v < 0 ? 'rgba(198,166,255,.22)' : X < x0 ? '#c6a6ff' : 'rgba(198,166,255,.66)'; redondo(g, X, meia - al / 2, pas * .55, al, pas * .3); g.fill(); }
  /* falas */
  var l = C.F.cues || [], by = 52 * f, bh = 44 * f, fs = Math.max(12, Math.min(26, bh * .34)); g.font = '600 ' + fs + 'px Onest, sans-serif'; g.textBaseline = 'middle'; for (i = 0; i < l.length; i++) {
    var d = C.desvio(t), k = C.F.sinc ? C.F.sinc.k : 1, a0 = (l[i][0] - (t - d)) * k * e + x0, a1 = (l[i][1] - (t - d)) * k * e + x0; if (a1 < 0) continue; if (a0 > w) break; var lg = Math.max(8, a1 - a0 - 3), ja = a0 <= x0 && a1 >= x0; redondo(g, a0, by, lg, bh, 12 * f + 4); g.fillStyle = ja ? '#8b45ff' : 'rgba(139,69,255,.34)'; g.fill(); if (lg > 34) { g.save(); g.clip(); g.fillStyle = ja ? '#fff' : 'rgba(246,242,252,.78)'; g.fillText(l[i]._t || (l[i]._t = limpo(l[i][2])), Math.max(a0, 0) + fs * .7, by + bh / 2 + 1); g.restore(); }
  }
  g.fillStyle = '#fff'; redondo(g, x0 - 1.5, 2, 3, h - 4, 1.5); g.fill(); g.beginPath(); g.arc(x0, 5, 5, 0, 7); g.fill(); comVoz = tem; valor(); vozesDaqui(vd.currentTime);
}
/* com o painel aberto, busca o som daqui para desenhar as vozes: dá para acertar no olho, mesmo sem o automático */
function vozesDaqui(t) {
  if (tarefa || Date.now() < proxVoz || arrasto || estado.e === 'ouvindo' || C.vd.seeking || !isFinite(C.vd.duration) || C.vd.duration - t < 12 || (navigator.connection && navigator.connection.saveData)) return; if (ondas.some(function (o) { return o.em <= t + .5 && o.em + o.p.length * .032 > t + 7; }) || (ondas.some(function (o) { return o.em <= t + 7 && o.em + o.p.length * .032 > t + 7; }) && ondas.some(function (o) { return o.em <= t + .5 && o.em + o.p.length * .032 > t; }))) return;
  proxVoz = Date.now() + 2500; var eu = novaTarefa(), F = C.F, s = F.sinc, de = ondas.some(function (o) { return o.em <= t && o.em + o.p.length * .032 > t + 1; }) ? ondas.reduce(function (m, o) { var f = o.em + o.p.length * .032; return o.em <= t && f > m ? f : m; }, t) : t - 5;
  Promise.all([abrirSom(), preparar()]).then(function () {
    if (eu !== tarefa) return; aoDizer = function (m) { if (eu !== tarefa) return; if (m.t === 'fala') return guardarOnda(m); if (m.t !== 'trecho') return; tarefa = null; var x = m.v; if (s && s.auto && F.sinc === s && !F.atraso) guardarPonto(s, x); };
    return trecho(Math.max(0, de), { perto: true, falas: faladas(F.cues), k: s ? s.k : 1, a: s ? C.desvioA(t) : 0, al: 3 });
  }).catch(function (e) { if (eu !== tarefa) return; tarefa = null; proxVoz = Date.now() + (/fechado|codec|formato|mkv|semfaixa|protegido|aovivo|aparelho/.test(e.tipo || 'codec') ? 9e8 : 15000); });
}
function guardarPonto(s, x, min) { if (x.acerto < (min || .5) || x.folga < (min ? .1 : .08) || x.borda || (Math.abs(x.a - C.desvioA(x.t)) > 3 && (x.folga < .13 || x.acerto < .58))) return false; s.p = s.p.filter(function (q) { return Math.abs(q[0] - x.t) > 60; }); s.p.push([x.t, x.a]); s.p.sort(function (a, b) { return a[0] - b[0]; }); (s.ouvi = s.ouvi || []).push(x.t); C.guardar(); return true; }
function abrir(c) { C = c; estilos().then(function () {
  if (!C.F.aberto || !C.F.cues) return; if (!cx) montarPainel(); cx.hidden = false; proxVoz = 0; if (!tarefa && estado.e !== 'certo' || estado.o !== C.F.o) estado = { e: tarefa && estado.e === 'ouvindo' ? 'ouvindo' : 'livre', m: estado.m, v: estado.v }; C.el.classList.add('sincando'); C.el.classList.remove('mostra'); trocarModo('ajuste'); valor(); cancelAnimationFrame(quadro); quadro = requestAnimationFrame(desenhar); medir(); if (Z.corpo.classList.contains('teclado') || Z.naTV) $('.sinc-fita', cx).focus(); else if (document.activeElement) document.activeElement.blur();
}); }
function fechar() { if (!cx || cx.hidden) return; cx.hidden = true; cancelAnimationFrame(quadro); C.el.classList.remove('sincando'); if (estado.e === 'ouvindo') { largar(); } estado = { e: 'livre' }; C.guardar(); C.mostrar(); var b = $('[data-f=sinc]', C.el); if (b && Z.corpo.classList.contains('teclado')) b.focus(); }
/* controle da TV e teclado */
var rep = 0;
function tecla(e, dir) {
  if (!cx || cx.hidden) return false; var c = e.keyCode, k = e.key, a = document.activeElement, fita = a && a.classList.contains('sinc-fita');
  if (c === 10009 || c === 461 || k === 'Escape' || k === 'Backspace') { e.preventDefault(); if (modo === 'marca') trocarModo('ajuste'); else fechar(); return true; }
  if (c === 13 || k === ' ') { if (fita) { e.preventDefault(); if (!e.repeat) { if (C.vd.paused) C.vd.play().catch(function () {}); else C.vd.pause(); } } else if (!cx.contains(a)) { e.preventDefault(); $('.sinc-fita', cx).focus(); } return true; }
  if (!dir) return false; e.preventDefault(); Z.corpo.classList.add('teclado'); if (!cx.contains(a)) { (modo === 'marca' ? $('.sinc-falas .aqui', cx) || $('.sinc-lista button', cx) : $('.sinc-fita', cx)).focus(); return true; }
  if (fita && (dir === 'esquerda' || dir === 'direita')) { rep = e.repeat ? rep + 1 : 0; mudar((dir === 'esquerda' ? -1 : 1) * (rep > 14 ? 1 : rep > 5 ? .5 : .1)); pe2(); return true; }
  var n = Z.vizinho(a, dir, Z.visiveis(cx)); if (n) { n.focus(); if (n.parentNode.classList.contains('sinc-falas')) { var l = n.parentNode; l.scrollTop = n.offsetTop - l.offsetTop - (l.clientHeight - n.offsetHeight) / 2; } } return true;
}
/* chamado quando uma legenda nova entra: refaz o encaixe guardado ou, se a pessoa pediu, procura sozinha */
function entrou(c) { C = c; if (C.F.sinc && C.F.sinc.auto) { abrirSom().then(preparar).then(vigiar).catch(function () {}); } else if (C.S.sincAuto && !C.F.atraso && !C.F.sinc) auto(true); }
window.Sinc = { abrir: abrir, fechar: fechar, aberto: function () { return !!cx && !cx.hidden; }, tecla: tecla, entrou: entrou, sair: function () { largar(); clearInterval(vigia); leitor = null; ondas = []; estado = { e: 'livre' }; if (cx) { cx.hidden = true; cancelAnimationFrame(quadro); } if (C) C.el.classList.remove('sincando'); }, _: function () { return { estado: estado, gasto: gasto, ondas: ondas, leitor: leitor, tarefa: !!tarefa, encaixar: encaixar }; } };
/* ---------- leitura do som, sem encostar no vídeo que está tocando ---------- */
function erro(t) { var e = new Error(t); e.tipo = t; return e; }
function baixar(u, a, b) {
  if (parado) return Promise.reject(erro('parou')); var o = { credentials: 'omit' }; if (b != null) o.headers = { Range: 'bytes=' + a + '-' + b }; if (corta) o.signal = corta.signal;
  return Z.noMaximo(fetch(u, o), 25000).catch(function () { throw erro(parado ? 'parou' : 'fechado'); }).then(function (r) {
    if (!r) throw erro('demorou'); if (!r.ok) throw erro('fechado'); if (b != null && r.status !== 206) { try { r.body.cancel(); } catch (e) {} throw erro('semfaixa'); }
    return Z.noMaximo(r.arrayBuffer(), 60000).then(function (x) { if (!x) throw erro('demorou'); gasto += x.byteLength; return x; });
  });
}
/* faz n pedidos por vez, devolvendo na ordem */
function emFila(l, n, f) { return new Promise(function (ok, ruim) { var r = [], i = 0, feitos = 0, fim = false; if (!l.length) return ok(r); function vai() { if (fim || i >= l.length) return; var j = i++; f(l[j], j).then(function (x) { r[j] = x; if (++feitos === l.length) ok(r); else vai(); }, function (e) { if (!fim) { fim = true; ruim(e); } }); } for (var k = 0; k < n; k++) vai(); }); }
function tipoDe(d, p) { return String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3)); }
function u64(d, p) { return d.getUint32(p) * 4294967296 + d.getUint32(p + 4); }
function caixas(d, p, fim, f) { while (p + 8 <= fim) { var n = d.getUint32(p), c = 8; if (n === 1) { n = u64(d, p + 8); c = 16; } else if (!n) n = fim - p; if (n < c) return; if (f(tipoDe(d, p + 4), p + c, Math.min(fim, p + n), p) === false) return; p += n; } }
function dentro(d, p, fim, nome) { var r = null; caixas(d, p, fim, function (t, a, b) { if (t === nome) { r = [a, b]; return false; } }); return r; }
/* o que o decodificador precisa saber do AAC */
function lerAAC(d, p, fim) {
  function tam() { var n = 0, b; do { b = d.getUint8(p++); n = n << 7 | b & 127; } while (b & 128); return n; }
  while (p < fim) { var t = d.getUint8(p++), n = tam(); if (t === 3) p += 3; else if (t === 4) { if (d.getUint8(p) !== 0x40) throw erro('codec'); p += 13; } else if (t === 5) { var v = [], i; for (i = 0; i < n; i++) v.push(d.getUint8(p + i)); return asc(v); } else p += n; }
  throw erro('codec');
}
function asc(v) { var pos = 0; function b(n) { var r = 0; while (n--) { r = r << 1 | (v[pos >> 3] >> (7 - (pos & 7)) & 1); pos++; } return r; } var o = b(5); if (o === 31) o = 32 + b(6); var f = b(4); if (f === 15) b(24); var c = b(4); if (o === 5 || o === 29) { var e = b(4); if (e === 15) b(24); o = b(5); } if (o > 4 || f > 12 || !c) throw erro('codec'); return { o: o, f: f, c: c }; }
function comCabeca(a, n) { var t = n + 7; return [255, 241, (a.o - 1) << 6 | a.f << 2 | a.c >> 2, (a.c & 3) << 6 | t >> 11, t >> 3 & 255, (t & 7) << 5 | 31, 252]; }
function adts(a, quadros) { var n = 0, p = 0; quadros.forEach(function (q) { n += q.length + 7; }); var r = new Uint8Array(n); quadros.forEach(function (q) { r.set(comCabeca(a, q.length), p); r.set(q, p + 7); p += q.length + 7; }); return r; }
/* a descrição da faixa de som dentro de moov */
function faixaDeSom(d, m) {
  var achou = null, escalaF = 1000; caixas(d, m[0], m[1], function (t, a, b) {
    if (t === 'mvhd') { escalaF = d.getUint32(a + (d.getUint8(a) ? 20 : 12)); return; } if (t !== 'trak' || achou) return; var md = dentro(d, a, b, 'mdia'); if (!md) return; var h = dentro(d, md[0], md[1], 'hdlr'); if (!h || tipoDe(d, h[0] + 8) !== 'soun') return;
    var x = dentro(d, md[0], md[1], 'mdhd'), mi = dentro(d, md[0], md[1], 'minf'), st = mi && dentro(d, mi[0], mi[1], 'stbl'), sd = st && dentro(d, st[0], st[1], 'stsd'); if (!sd) return;
    var e = sd[0] + 8, nome = tipoDe(d, e + 4), id = (function (k) { return d.getUint32(k[0] + (d.getUint8(k[0]) ? 20 : 12)); })(dentro(d, a, b, 'tkhd')); if (nome !== 'mp4a') { achou = { erro: 1 }; return; }
    var v = d.getUint16(e + 16), q = e + 36 + (v === 1 ? 16 : v === 2 ? 36 : 0), es = dentro(d, q, e + d.getUint32(e), 'esds'); if (!es) { var w = dentro(d, q, e + d.getUint32(e), 'wave'); es = w && dentro(d, w[0], w[1], 'esds'); } if (!es) { achou = { erro: 1 }; return; }
    var f = { id: id, ts: d.getUint32(x[0] + (d.getUint8(x[0]) ? 20 : 12)), aac: lerAAC(d, es[0] + 4, es[1]), st: st, corre: 0 }, ed = dentro(d, a, b, 'edts'), el = ed && dentro(d, ed[0], ed[1], 'elst');
    /* lista de edição: o silêncio do começo e o que o codificador põe antes do som */
    if (el) { var ver = d.getUint8(el[0]), n = d.getUint32(el[0] + 4), p = el[0] + 8, i; for (i = 0; i < n; i++) { var du = ver ? u64(d, p) : d.getUint32(p), me = ver ? d.getInt32(p + 8) * 4294967296 + d.getUint32(p + 12) : d.getInt32(p + 4); p += ver ? 20 : 12; if (me < 0) f.corre += du / escalaF; else { f.corre -= me / f.ts; break; } } }
    achou = f;
  });
  if (!achou || achou.erro) throw erro('codec'); return achou;
}
/* MP4 comum: lê o índice e busca só os pedacinhos de som do trecho pedido */
function abrirMp4(u) {
  return baixar(u, 0, 65535).then(function anda(b, base) {
    base = base || 0; var d = new DataView(b), p = 0; if (!base && tipoDe(d, 4) !== 'ftyp') throw erro(d.getUint32(0) === 0x1A45DFA3 ? 'mkv' : 'formato');
    while (p + 16 <= b.byteLength) { var n = d.getUint32(p), t = tipoDe(d, p + 4); if (n === 1) n = u64(d, p + 8); if (t === 'moov') { if (n > 6e7) throw erro('formato'); return p + n <= b.byteLength ? { d: d, m: [p + 8, p + n] } : baixar(u, base + p, base + p + n - 1).then(function (x) { return { d: new DataView(x), m: [8, n] }; }); } if (t === 'moof' || n < 8) throw erro('formato'); p += n; }
    var ir = base + p; return baixar(u, ir, ir + 15).then(function (x) { var y = new DataView(x), nn = y.getUint32(0); if (tipoDe(y, 4) === 'moov') { if (nn > 6e7) throw erro('formato'); return baixar(u, ir, ir + nn - 1).then(function (z) { return { d: new DataView(z), m: [8, nn] }; }); } return anda(x, ir); });
  }).then(function (x) {
    var d = x.d, f = faixaDeSom(d, x.m), T = function (n) { return dentro(d, f.st[0], f.st[1], n); }, tts = T('stts'), sc = T('stsc'), sz = T('stsz'), co = T('stco'), c64 = !co && T('co64'); co = co || c64; if (!tts || !sc || !sz || !co) throw erro('formato');
    var total = d.getUint32(sz[0] + 8), fixo = d.getUint32(sz[0] + 4), passo = d.getUint32(tts[0] + 12); if (!total) throw erro('formato'); function tam(i) { return fixo || d.getUint32(sz[0] + 12 + i * 4); }
    var nc = d.getUint32(co[0] + 4), ns = d.getUint32(sc[0] + 4), blocos = [], am = 0, e = 0, c; for (c = 0; c < nc; c++) { while (e + 1 < ns && d.getUint32(sc[0] + 8 + (e + 1) * 12) <= c + 1) e++; var q = d.getUint32(sc[0] + 8 + e * 12 + 4); blocos.push([c64 ? u64(d, co[0] + 8 + c * 8) : d.getUint32(co[0] + 8 + c * 4), am, q]); am += q; }
    return { dura: total * passo / f.ts, trecho: function (t0, t1) {
      var i0 = Math.max(0, Math.floor((t0 - f.corre) * f.ts / passo)), i1 = Math.min(total, Math.ceil((t1 - f.corre) * f.ts / passo)), peds = [], onde = []; if (i1 - i0 < 20) return Promise.reject(erro('fim'));
      blocos.forEach(function (b) { if (b[1] + b[2] <= i0 || b[1] >= i1) return; var o = b[0], i; for (i = b[1]; i < b[1] + b[2] && i < total; i++) { var n = tam(i); if (i >= i0 && i < i1) onde.push([o, n]); o += n; } });
      onde.forEach(function (q) { var p = peds[peds.length - 1]; if (p && q[0] >= p[0] && q[0] - p[1] < 180000 && q[0] + q[1] - p[0] < 3e6) p[1] = Math.max(p[1], q[0] + q[1]); else peds.push([q[0], q[0] + q[1]]); });
      return emFila(peds, 6, function (p) { return baixar(u, p[0], p[1] - 1); }).then(function (bs) { var j = 0; return { t: i0 * passo / f.ts + f.corre, som: adts(f.aac, onde.map(function (q) { while (j < peds.length - 1 && !(q[0] >= peds[j][0] && q[0] + q[1] <= peds[j][1])) j++; return new Uint8Array(bs[j], q[0] - peds[j][0], q[1]); })) }; });
    } };
  });
}
/* ---------- HLS ---------- */
function atributos(l) { var r = {}; l.replace(/([A-Z0-9-]+)=("[^"]*"|[^,]*)/g, function (_, k, v) { r[k] = v.replace(/^"|"$/g, ''); }); return r; }
function texto(u) { return baixar(u).then(function (b) { return new TextDecoder().decode(b); }); }
function abrirHls(u) {
  return texto(u).then(function (t) {
    if (!/^\s*#EXTM3U/.test(t)) throw erro('formato'); if (!/#EXT-X-STREAM-INF/.test(t)) return lista(u, t);
    var l = t.split(/\r?\n/), sons = [], vs = [], i; for (i = 0; i < l.length; i++) { if (/^#EXT-X-MEDIA:/.test(l[i])) { var m = atributos(l[i]); if (m.TYPE === 'AUDIO' && m.URI) sons.push(m); } else if (/^#EXT-X-STREAM-INF:/.test(l[i])) { var v = atributos(l[i]), j = i + 1; while (l[j] && l[j][0] === '#') j++; if (l[j]) vs.push({ b: +v.BANDWIDTH || 9e9, u: l[j].trim(), a: v.AUDIO, c: v.CODECS || '' }); } }
    vs.sort(function (a, b) { return a.b - b.b; }); var aac = vs.filter(function (v) { return !v.c || /mp4a/.test(v.c); }); if (!aac.length) throw erro('codec');
    /* só o som, quando ele vem separado; senão, a imagem mais leve */
    var s = sons.filter(function (x) { return aac.some(function (v) { return v.a === x['GROUP-ID']; }); }); s = s.filter(function (x) { return x.DEFAULT === 'YES'; })[0] || s[0]; var e = new URL(s ? s.URI : aac[0].u, u).href; return texto(e).then(function (x) { return lista(e, x); });
  });
}
function lista(u, t) {
  if (!/#EXT-X-ENDLIST/.test(t)) throw erro('aovivo'); var l = t.split(/\r?\n/), segs = [], dur = 0, em = 0, chave = null, mapa = null, n = 0, faixa = null, ult = 0;
  l.forEach(function (x) { x = x.trim(); var m;
    if ((m = x.match(/^#EXT-X-MEDIA-SEQUENCE:(\d+)/))) n = +m[1]; else if ((m = x.match(/^#EXTINF:([\d.]+)/))) dur = +m[1]; else if (/^#EXT-X-KEY:/.test(x)) { m = atributos(x); chave = m.METHOD === 'NONE' ? null : m; } else if (/^#EXT-X-MAP:/.test(x)) { m = atributos(x); mapa = { u: new URL(m.URI, u).href, f: m.BYTERANGE }; } else if ((m = x.match(/^#EXT-X-BYTERANGE:(\d+)(?:@(\d+))?/))) { var o = m[2] ? +m[2] : ult; faixa = [o, o + +m[1] - 1]; ult = o + +m[1]; }
    else if (x && x[0] !== '#') { segs.push({ t: em, d: dur, u: new URL(x, u).href, k: chave, m: mapa, n: n++, f: faixa }); em += dur; faixa = null; } });
  if (!segs.length) throw erro('formato'); var chaves = {}, mapas = {};
  function abrir(s) {
    return baixar(s.u, s.f ? s.f[0] : 0, s.f ? s.f[1] : null).then(function (b) {
      if (!s.k) return b; if (s.k.METHOD !== 'AES-128' || (s.k.KEYFORMAT && s.k.KEYFORMAT !== 'identity') || !window.crypto || !crypto.subtle) throw erro('protegido'); var ku = new URL(s.k.URI, u).href, iv = new Uint8Array(16), i; if (s.k.IV) for (i = 0; i < 16; i++) iv[i] = parseInt(s.k.IV.slice(2).padStart ? s.k.IV.slice(2).padStart(32, '0').substr(i * 2, 2) : s.k.IV.substr(2 + i * 2, 2), 16); else new DataView(iv.buffer).setUint32(12, s.n);
      chaves[ku] = chaves[ku] || baixar(ku).then(function (k) { return crypto.subtle.importKey('raw', k, { name: 'AES-CBC' }, false, ['decrypt']); }); return chaves[ku].then(function (k) { return crypto.subtle.decrypt({ name: 'AES-CBC', iv: iv }, k, b); });
    }).then(function (b) { if (!s.m) return soDoTS(b); mapas[s.m.u] = mapas[s.m.u] || (function () { var f = s.m.f && s.m.f.split('@'); return f ? baixar(s.m.u, +f[1] || 0, (+f[1] || 0) + +f[0] - 1) : baixar(s.m.u); })().then(function (x) { var d = new DataView(x), m = dentro(d, 0, x.byteLength, 'moov'); if (!m) throw erro('formato'); return faixaDeSom(d, m); }); return mapas[s.m.u].then(function (f) { return doPedaco(b, f); }); });
  }
  return { dura: em, trecho: function (t0, t1) { var q = segs.filter(function (s) { return s.t + s.d > t0 && s.t < t1; }); if (!q.length) return Promise.reject(erro('fim')); return emFila(q, 4, abrir).then(function (r) { var n = 0, p = 0; r.forEach(function (x) { n += x.som.length; }); var s = new Uint8Array(n); r.forEach(function (x) { s.set(x.som, p); p += x.som.length; }); return { t: q[0].t + r[0].atras, som: s }; }); } };
}
/* MPEG-TS: junta os pacotes do som e mede quanto ele começa depois da imagem */
function soDoTS(b) {
  var d = new Uint8Array(b), p = 0, pmt = -1, som = -1, img = -1, tipo = 0, partes = [], n = 0, ps = null, pi = null, i; if (d[0] === 0x49 && d[1] === 0x44 && d[2] === 0x33) { var t = 10 + (d[6] << 21 | d[7] << 14 | d[8] << 7 | d[9]); return { som: d.subarray(t), atras: 0 }; } if (d[0] === 255 && (d[1] & 246) === 240) return { som: d, atras: 0 };
  while (p < d.length && !(d[p] === 0x47 && (p + 188 >= d.length || d[p + 188] === 0x47))) p++; if (p >= d.length) throw erro('formato');
  function pts(o) { return ((d[o] & 14) * 536870912 + (d[o + 1] << 22) + ((d[o + 2] & 254) << 14) + (d[o + 3] << 7) + (d[o + 4] >> 1)) / 90000; }
  for (; p + 188 <= d.length; p += 188) {
    if (d[p] !== 0x47) continue; var ini = d[p + 1] & 64, pid = (d[p + 1] & 31) << 8 | d[p + 2], ad = d[p + 3] >> 4 & 3, o = p + 4, fim = p + 188; if (!(ad & 1)) continue; if (ad & 2) o += 1 + d[o]; if (o >= fim) continue;
    if (pid === 0 && ini && pmt < 0) { o += 1 + d[o]; pmt = (d[o + 10] & 31) << 8 | d[o + 11]; }
    else if (pid === pmt && ini && som < 0) { o += 1 + d[o]; var ate = o + 3 + ((d[o + 1] & 15) << 8 | d[o + 2]) - 4; o += 12 + ((d[o + 10] & 15) << 8 | d[o + 11]); while (o < ate && o + 5 <= fim) { var ty = d[o], id = (d[o + 1] & 31) << 8 | d[o + 2]; if ((ty === 15 || ty === 3 || ty === 4) && som < 0) { som = id; tipo = ty; } else if ((ty === 0x1b || ty === 0x24 || ty === 2) && img < 0) img = id; o += 5 + ((d[o + 3] & 15) << 8 | d[o + 4]); } if (som < 0) throw erro('codec'); }
    else if (pid === som || pid === img) { if (ini) { if (d[o + 7] & 128) { var v = pts(o + 9); if (pid === som) { if (ps === null) ps = v; } else if (pi === null || v < pi) pi = v; } o += 9 + d[o + 8]; } if (pid === som && ps !== null && o < fim) { partes.push(d.subarray(o, fim)); n += fim - o; } }
  }
  if (!n) throw erro('codec'); var r = new Uint8Array(n); p = 0; partes.forEach(function (x) { r.set(x, p); p += x.length; }); var at = pi === null ? 0 : ps - pi; return { som: r, atras: Math.abs(at) < 5 ? at : 0 };
}
/* MP4 em pedaços (fMP4) */
function doPedaco(b, f) {
  var d = new DataView(b), q = []; caixas(d, 0, b.byteLength, function (t, a, fim, ini) {
    if (t !== 'moof') return; caixas(d, a, fim, function (t2, a2, b2) {
      if (t2 !== 'traf') return; var h = dentro(d, a2, b2, 'tfhd'), fl = d.getUint32(h[0]) & 0xffffff, p = h[0] + 8, base = ini, pad = 0; if (d.getUint32(h[0] + 4) !== f.id) return; if (fl & 1) { base = u64(d, p); p += 8; if (base >= b.byteLength) base = ini; } if (fl & 2) p += 4; if (fl & 8) p += 4; if (fl & 16) pad = d.getUint32(p); var o = base;
      caixas(d, a2, b2, function (t3, a3) { if (t3 !== 'trun') return; var g = d.getUint32(a3) & 0xffffff, n = d.getUint32(a3 + 4), x = a3 + 8, i; if (g & 1) { o = base + d.getInt32(x); x += 4; } if (g & 4) x += 4; for (i = 0; i < n; i++) { if (g & 256) x += 4; var s = pad; if (g & 512) { s = d.getUint32(x); x += 4; } if (g & 1024) x += 4; if (g & 2048) x += 4; if (o + s <= b.byteLength) q.push(new Uint8Array(b, o, s)); o += s; } });
    });
  }); if (!q.length) throw erro('formato'); return { som: adts(f.aac, q), atras: 0 };
}
/* ---------- do som comprimido para 16 mil amostras por segundo ---------- */
var ctx = null;
function decodificar(s) {
  var C = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!C) return Promise.reject(erro('aparelho')); if (!ctx) { try { ctx = new C(1, 16000, 16000); } catch (e) { ctx = new C(1, 44100, 44100); } }
  return Z.noMaximo(new Promise(function (ok, ruim) { var b = s.buffer.byteLength === s.length ? s.buffer : s.buffer.slice(s.byteOffset, s.byteOffset + s.length), r = ctx.decodeAudioData(b, ok, function () { ruim(erro('codec')); }); if (r && r.catch) r.catch(function () {}); }), 25000).then(function (b) {
    if (!b) throw erro('codec');
    var n = b.numberOfChannels, l = b.length, r = new Float32Array(l), i, c, x; /* em 5.1, a fala fica no canal do centro */
    if (n >= 6) { x = b.getChannelData(2); var en = 0; for (i = 0; i < l; i += 97) en += Math.abs(x[i]); if (en / (l / 97) > 1e-4) { r.set(x); n = 0; } } for (c = 0; c < Math.min(n, 2); c++) { x = b.getChannelData(c); for (i = 0; i < l; i++) r[i] += x[i] / Math.min(n, 2); }
    if (b.sampleRate === 16000) return r; var f = b.sampleRate / 16000, m = Math.floor(l / f), y = new Float32Array(m), j; for (i = 0; i < m; i++) { var a = Math.floor(i * f), z = Math.max(a + 1, Math.floor((i + 1) * f)), so = 0; for (j = a; j < z; j++) so += r[j] || 0; y[i] = so / (z - a); } return y;
  });
}
})();
