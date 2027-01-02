/* Ouve a fala no som e encaixa a legenda nela. Roda num Worker, sem mandar nada para fora.
   O detector é o Silero VAD 6 (https://github.com/snakers4/silero-vad, licença MIT), reescrito aqui em JavaScript puro; os pesos ficam em voz.bin, em 8 bits. */
(function (raiz) {
'use strict';
var N = 256, FREQ = 129;
function dot(a, i, b, j, n) { var s = 0, m = n - 3, k = 0; for (; k < m; k += 4) s += a[i + k] * b[j + k] + a[i + k + 1] * b[j + k + 1] + a[i + k + 2] * b[j + k + 2] + a[i + k + 3] * b[j + k + 3]; for (; k < n; k++) s += a[i + k] * b[j + k]; return s; }
function sig(x) { return 1 / (1 + Math.exp(-x)); }
function Detector(buf) {
  var forma = [[128, 387], [64, 384], [64, 192], [128, 192], [512, 128], [512, 128], [1, 128]], f = 0, i8 = 0, self = this; forma.forEach(function (x) { i8 += x[0] * 8; });
  this.m = forma.map(function (x) { var l = x[0], c = x[1], e = new Float32Array(buf, f, l), b = new Float32Array(buf, f + l * 4, l), q = new Int8Array(buf, i8, l * c), w = new Float32Array(l * c), i, j; f += l * 8; i8 += l * c; for (i = 0; i < l; i++) for (j = 0; j < c; j++) w[i * c + j] = q[i * c + j] * e[i]; return { w: w, b: b, l: l, c: c }; });
  this.jan = new Float32Array(N); this.co = new Float32Array(N); this.se = new Float32Array(N); this.rev = new Uint8Array(N);
  for (var i = 0; i < N; i++) { this.jan[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N); this.co[i] = Math.cos(2 * Math.PI * i / N); this.se[i] = Math.sin(2 * Math.PI * i / N); var r = 0; for (var b = 0; b < 8; b++) if (i & (1 << b)) r |= 128 >> b; this.rev[i] = r; }
  this.re = new Float32Array(N); this.im = new Float32Array(N); this.x = new Float32Array(640); this.esp = new Float32Array(FREQ * 6); this.a = new Float32Array(128 * 6); this.c2 = new Float32Array(64 * 4); this.c3 = new Float32Array(64 * 3); this.c4 = new Float32Array(128); this.g = new Float32Array(512); this.zerar();
}
Detector.prototype.zerar = function () { this.h = new Float32Array(128); this.c = new Float32Array(128); this.antes = new Float32Array(64); };
Detector.prototype.fourier = function (o, t) {
  var re = this.re, im = this.im, x = this.x, jan = this.jan, co = this.co, se = this.se, rev = this.rev, i, k, m, p, q, tr, ti, e = this.esp, d = (t + 1) * FREQ; for (i = 0; i < N; i++) { re[rev[i]] = x[o + i] * jan[i]; im[i] = 0; }
  for (m = 2; m <= N; m <<= 1) { var me = m >> 1, pa = N / m; for (i = 0; i < N; i += m) for (k = 0; k < me; k++) { p = i + k; q = p + me; tr = re[q] * co[k * pa] + im[q] * se[k * pa]; ti = im[q] * co[k * pa] - re[q] * se[k * pa]; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; } }
  for (i = 0; i < FREQ; i++) e[d + i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
};
/* 512 amostras a 16 kHz viram a chance de ter alguém falando nesses 32 ms */
Detector.prototype.passo = function (pcm, o) {
  var x = this.x, i, t, k, m = this.m, L; x.set(this.antes, 0); for (i = 0; i < 512; i++) x[64 + i] = pcm[o + i]; for (i = 0; i < 64; i++) { this.antes[i] = x[512 + i]; x[576 + i] = x[574 - i]; }
  for (t = 0; t < 4; t++) this.fourier(t * 128, t);   /* as pontas de esp, a e c2 ficam em zero: é a borda das convoluções */
  L = m[0]; for (k = 0; k < 128; k++) for (t = 0; t < 4; t++) { var v = dot(L.w, k * 387, this.esp, t * FREQ, 387) + L.b[k]; this.a[(t + 1) * 128 + k] = v > 0 ? v : 0; }
  L = m[1]; for (k = 0; k < 64; k++) for (t = 0; t < 2; t++) { v = dot(L.w, k * 384, this.a, t * 256, 384) + L.b[k]; this.c2[(t + 1) * 64 + k] = v > 0 ? v : 0; }
  L = m[2]; for (k = 0; k < 64; k++) { v = dot(L.w, k * 192, this.c2, 0, 192) + L.b[k]; this.c3[64 + k] = v > 0 ? v : 0; }
  L = m[3]; for (k = 0; k < 128; k++) { v = dot(L.w, k * 192, this.c3, 0, 192) + L.b[k]; this.c4[k] = v > 0 ? v : 0; }
  var A = m[4], B = m[5], g = this.g, h = this.h, c = this.c; for (k = 0; k < 512; k++) g[k] = dot(A.w, k * 128, this.c4, 0, 128) + A.b[k] + dot(B.w, k * 128, h, 0, 128) + B.b[k];
  for (k = 0; k < 128; k++) { c[k] = sig(g[128 + k]) * c[k] + sig(g[k]) * Math.tanh(g[256 + k]); h[k] = sig(g[384 + k]) * Math.tanh(c[k]); }
  L = m[6]; v = L.b[0]; for (k = 0; k < 128; k++) if (h[k] > 0) v += L.w[k] * h[k]; return sig(v);
};
/* ---------- encaixe ----------
   janelas: [{ t: segundo do filme em que começa, p: chance de fala a cada 32 ms }]; falas: [[início, fim]] no tempo da legenda.
   Procura o deslocamento a e a velocidade k em que  tempo do filme = tempo da legenda * k + a  e as falas escritas caem em cima das faladas. */
var PASSO = .032, RITMOS = [1, 24 / 25, 25 / 24, 23.976 / 25, 25 / 23.976, 23.976 / 24, 24 / 23.976];
/* quanto de cada pedaço de passo s a legenda ocupa */
function trilho(falas, k, s) {
  var fim = 0, i, j; for (i = 0; i < falas.length; i++) if (falas[i][1] * k > fim) fim = falas[i][1] * k; var g = new Float32Array(Math.ceil(fim / s) + 2);
  for (i = 0; i < falas.length; i++) { var a = falas[i][0] * k / s, b = falas[i][1] * k / s, x = Math.floor(a), y = Math.floor(b); if (x < 0) continue; if (x === y) g[x] += b - a; else { g[x] += x + 1 - a; for (j = x + 1; j < y; j++) g[j] += 1; g[y] += b - y; } }
  for (i = 0; i < g.length; i++) if (g[i] > 1) g[i] = 1; return g;
}
function juntar(p, n) { var r = new Float32Array(Math.floor(p.length / n)), i, j, s; for (i = 0; i < r.length; i++) { s = 0; for (j = 0; j < n; j++) s += p[i * n + j]; r[i] = s / n; } return r; }
/* cada janela tem a própria média, para música alta num trecho não pesar no outro */
function preparar(js, n) { var vP = 0, l = js.map(function (w) { var p = juntar(w.p, n), m = 0, i; for (i = 0; i < p.length; i++) m += p[i]; m /= p.length || 1; for (i = 0; i < p.length; i++) { p[i] -= m; vP += p[i] * p[i]; } return { t: w.t, p: p }; }); l.v = vP; return l; }
/* acerto entre -1 e 1 para cada deslocamento de a0 a a1 */
function varrer(l, g, s, a0, a1) {
  var n = Math.round((a1 - a0) / s) + 1, c = new Float32Array(n), G = g.length, q = new Float64Array(G + 1), q2 = new Float64Array(G + 1), i, o; for (i = 0; i < G; i++) { q[i + 1] = q[i] + g[i]; q2[i + 1] = q2[i] + g[i] * g[i]; }
  for (o = 0; o < n; o++) {
    var a = a0 + o * s, cov = 0, vG = 0; for (var w = 0; w < l.length; w++) { var p = l[w].p, m = p.length, d = Math.round((l[w].t - a) / s), x = Math.max(0, -d), y = Math.min(m, G - d), t = 0; if (y <= x) continue; for (i = x; i < y; i++) t += p[i] * g[i + d]; cov += t; var so = q[y + d] - q[x + d]; vG += q2[y + d] - q2[x + d] - so * so / m; }
    c[o] = vG > 1e-6 && l.v > 1e-6 ? cov / Math.sqrt(vG * l.v) : 0;
  }
  return c;
}
function encaixar(js, falas, op) {
  op = op || {}; var centro = op.centro || 0, al = op.alcance || 90, s = PASSO * 3, l = preparar(js, 3), ks = op.ritmos || RITMOS, tudo = [], melhor = null;
  ks.forEach(function (k) {
    /* com outra velocidade, o deslocamento que importa é o do trecho ouvido, não o do começo do filme */
    var meio = l.reduce(function (x, w) { return x + w.t; }, 0) / l.length, desvio = meio * (1 - k), c = varrer(l, trilho(falas, k, s), s, centro - al + desvio, centro + al + desvio), i; for (i = 0; i < c.length; i++) { var x = { k: k, a: centro - al + desvio + i * s, d: centro - al + i * s, c: c[i] - (k === 1 ? 0 : Math.abs(k - 1) < .002 ? .04 : .02) }; tudo.push(x); if (!melhor || x.c > melhor.c) melhor = x; }
  });
  var segundo = 0; tudo.forEach(function (x) { if (Math.abs(x.d - melhor.d) > 1.6 && x.c > segundo) segundo = x.c; });
  /* ajuste fino, de 8 em 8 ms */
  var f = preparar(js, 1), g = trilho(falas, melhor.k, PASSO / 4), a, b = { c: -1 }; for (a = melhor.a - .25; a <= melhor.a + .25; a += PASSO / 4) { var cov = 0, vG = 0; f.forEach(function (w) { var d = Math.round((w.t - a) / (PASSO / 4)), m = w.p.length, so = 0, s2 = 0, i, j; for (i = 0; i < m; i++) { j = d + i * 4; var v = j < 0 || j + 3 >= g.length ? 0 : (g[j] + g[j + 1] + g[j + 2] + g[j + 3]) / 4; cov += w.p[i] * v; so += v; s2 += v * v; } vG += s2 - so * so / m; }); var c = vG > 1e-6 ? cov / Math.sqrt(vG * f.v) : 0; if (c > b.c) b = { c: c, a: a }; }
  return { a: b.a, k: melhor.k, acerto: melhor.c, segundo: segundo, folga: melhor.c - segundo, ouvidos: js.reduce(function (x, w) { return x + w.p.length * PASSO; }, 0) };
}
/* o atraso de um trecho só, perto do que já se sabe: muita legenda tem salto no meio, de corte ou de intervalo de TV */
function deTrecho(w, falas, k, a, al) {
  /* aceita um trecho ou vários vizinhos, que somados decidem melhor */
  var s = PASSO / 2, ws = Array.isArray(w) ? w : [w], v = 0, l = ws.map(function (x) { var p = dobrar(x.p), m = 0, i; for (i = 0; i < p.length; i++) m += p[i]; m /= p.length; for (i = 0; i < p.length; i++) { p[i] -= m; v += p[i] * p[i]; } return { t: x.t, p: p }; }), i, b = 0, seg = 0; l.v = v; w = ws[ws.length - 1];
  var c = varrer(l, trilho(falas, k, s), s, a - al, a + al); for (i = 1; i < c.length; i++) if (c[i] - .01 * Math.abs(i * s - al) / al > c[b] - .01 * Math.abs(b * s - al) / al) b = i; for (i = 0; i < c.length; i++) if (Math.abs(i - b) * s > .9 && c[i] > seg) seg = c[i];
  return { t: w.t + w.p.length * PASSO / 2, a: a - al + b * s, acerto: c[b], folga: c[b] - seg, borda: b < 3 || b > c.length - 4 };
}
function dobrar(p) { var r = new Float32Array(p.length * 2); for (var i = 0; i < p.length; i++) r[i * 2] = r[i * 2 + 1] = p[i]; return r; }
/* trechos que mais ajudam: muita troca entre fala e silêncio. O primeiro é perto de onde a pessoa está, os outros se espalham pelo filme */
function escolher(falas, dura, agora, W, quantos) {
  var s = 1, g = trilho(falas, 1, s), nota = [], i, t; for (t = 0; t + W <= dura - 5; t += 5) { var so = 0, tr = 0; for (i = 0; i < W; i++) { var v = g[t + i] || 0; so += v; tr += Math.abs(v - (g[t + i + 1] || 0)); } var m = so / W; nota.push({ t: t, n: m * (1 - m) * 4 * Math.min(1, tr / (W * .35)) }); }
  function melhor(a, b, perto, ja) { var r = null; nota.forEach(function (x) { if (x.t < a || x.t > b || ja.some(function (y) { return Math.abs(y - x.t) < W; })) return; var n = x.n - (perto == null ? 0 : Math.abs(x.t - perto) / 900); if (!r || n > r.n) r = { t: x.t, n: n }; }); return r && r.t; }
  var l = [], pe = [], lo = [], q = Math.max(0, agora - 5), jaqui = nota.filter(function (x) { return Math.abs(x.t - q) <= 2.5; })[0]; if (jaqui && jaqui.n > .4) { l.push(q); pe.push(q); } for (i = pe.length; i < 4; i++) { q = melhor(agora - 30, agora + 420, agora, l); if (q != null) { l.push(q); pe.push(q); } } if (!pe.length) for (i = 0; i < 2; i++) { q = melhor(agora - 600, agora + 600, agora, l); if (q != null) { l.push(q); pe.push(q); } }
  [.5, .14, .82, .3, .66, .94, .05].forEach(function (o) { var c = o * (dura - W), q = melhor(c - dura * .07, c + dura * .07, null, l); if (q != null) { l.push(q); lo.push(q); } }); return { perto: pe, longe: lo };
}
/* o próximo trecho a ouvir, ou o resultado. e = { falas, dura, agora, W, js: [], op } */
function seguir(e) {
  if (!e.plano) e.plano = escolher(e.falas, e.dura, e.agora, e.W); var pe = e.plano.perto, lo = e.plano.longe, n = e.js.length, r = null; if (n >= 2) { e.js.sort(function (a, b) { return a.t - b.t; }); r = decidir(e.js, e.falas, e.op); }
  /* legenda de outra montagem não bate no filme todo, mas bate por partes: vale o que dois ou mais trechos daqui disserem juntos */
  if (r && !(r.certo && r.pontos.some(function (x) { return Math.abs(x.t - e.agora) < 460; }))) { var ca = e.js.filter(function (w) { return Math.abs(w.t - e.agora) < 460; }); if (ca.length >= 2) { var q = decidir(ca, e.falas, { alcance: e.op.alcance, ritmos: [1] }); if (q.certo && q.folga > .09 && q.acerto > .52) { q.parte = true; r = q; } } }
  r = r || { certo: false, pontos: [] }; r.aqui = r.pontos.some(function (x) { return Math.abs(x.t - e.agora) < 460; }); if (r.certo && (r.aqui || !pe.length)) return { fim: r };
  /* última chance, sem ouvir mais nada: legenda muito longe do lugar */
  if (n >= 9 || (!pe.length && !lo.length)) { if (!r.certo && n > 3) { var lg = decidir(e.js, e.falas, { alcance: 240, ritmos: [1, 24 / 25, 25 / 24] }); if (lg.certo && lg.folga > .08 && lg.acerto > .45) r = lg; } return { fim: r }; } var t = !n ? (pe.length ? pe : lo).shift() : n === 1 || !r.certo && (n % 3 || !pe.length) && lo.length ? (lo.length ? lo : pe).shift() : (pe.length ? pe : lo).shift(); return { ouvir: t, r: r };
}
/* junta tudo: o encaixe geral, o de cada trecho, e se dá para confiar */
function decidir(js, falas, op) {
  var g = encaixar(js, falas, op), tr = js.map(function (w) { var x = deTrecho(w, falas, g.k, g.a, 4); x.ok = x.acerto > .48 && x.folga > .065 && !x.borda; return x; }), bons = tr.filter(function (x) { return x.ok; }), med = bons.map(function (x) { return x.a; }).sort(function (a, b) { return a - b; }), m = med.length ? med[med.length >> 1] : g.a, juntos = bons.filter(function (x) { return Math.abs(x.a - m) < 1.1; });
  return { a: g.a, k: g.k, acerto: g.acerto, folga: g.folga, pontos: juntos, bons: bons.length, certo: g.folga > .05 && g.acerto > .4 && juntos.length >= 2 && juntos.length >= bons.length * .6 || juntos.length >= 4 && juntos.length >= bons.length * .75 && g.acerto > .33 && g.folga > .06, ouvidos: g.ouvidos };
}
/* atraso no segundo t do filme, a partir dos pontos medidos */
function noPonto(r, t) { var p = r.pontos, i; if (!p.length) return r.a; if (t <= p[0].t) return p[0].a; for (i = 1; i < p.length; i++) if (t <= p[i].t) { var f = (t - p[i - 1].t) / (p[i].t - p[i - 1].t); return p[i - 1].a + (p[i].a - p[i - 1].a) * f; } return p[p.length - 1].a; }
/* conversa com a página: a mesma dentro do Worker ou, se ele não existir, na própria página */
function oficina(dizer) {
  var d = null, e = null, viz = []; return function (m) {
    if (m.t === 'pesos') { d = new Detector(m.b); return dizer({ t: 'pronto' }); }
    if (m.t === 'comecar') { e = { falas: m.falas, dura: m.dura, agora: m.agora, W: m.W, js: [], op: { alcance: m.alcance || 75 } }; return dizer({ t: 'andar', v: seguir(e) }); }
    if (m.t === 'onde') { var o = escolher(m.falas, m.dura, m.agora, m.W).perto[0]; return dizer({ t: 'onde', v: o == null ? null : o }); }
    if (m.t === 'som') {
      var x = m.pcm, n = Math.floor(x.length / 512), p = new Float32Array(n), i = 0; d.zerar(); (function pouco() { var ate = Math.min(n, i + 160); for (; i < ate; i++) p[i] = d.passo(x, i * 512); if (i < n) { dizer({ t: 'ouvindo', v: i / n }); return m.solto ? setTimeout(pouco, 0) : pouco(); }
        var w = { t: m.em, p: p }; dizer({ t: 'fala', em: m.em, p: p }); if (m.perto) { if (m.junta) { viz = viz.filter(function (x) { return x.t < w.t - 20 && x.t > w.t - 420; }); viz.push(w); if (viz.length > 4) viz.shift(); } return dizer({ t: 'trecho', v: deTrecho(w, m.falas, m.k, m.a, m.al || 4), j: m.junta && viz.length > 1 ? deTrecho(viz, m.falas, m.k, m.a, 3) : null }); } e.js.push(w); dizer({ t: 'andar', v: seguir(e) }); })();
    }
  };
}
raiz.Voz = { Detector: Detector, encaixar: encaixar, deTrecho: deTrecho, escolher: escolher, seguir: seguir, decidir: decidir, noPonto: noPonto, oficina: oficina, PASSO: PASSO };
if (typeof window === 'undefined' && typeof importScripts === 'function') { var of = oficina(function (m) { raiz.postMessage(m); }); raiz.onmessage = function (m) { of(m.data); }; }
})(typeof self !== 'undefined' ? self : globalThis);
