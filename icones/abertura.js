/* Abertura do Fêstiflix: o nome é escrito, o triângulo vermelho cai como acento do "ê", sobe e vira o logo, e o play se abre para o app.
   Tudo sai de quadro(t), com t em segundos: o mesmo código toca no app e gera o vídeo de amostra. */
(function () {
'use strict';
var D = {"letras": [{"d": "M12 0V-103.1H107.9V-80.3H42.9V-59.8H100.4V-37.2H42.9V0Z", "x0": 12.0, "x1": 107.9}, {"d": "M164.5 1.8Q148.9 1.8 137.4 -2.6Q126 -7 119.7 -16.2Q113.4 -25.3 113.4 -39.5Q113.4 -53.5 119.6 -62.7Q125.8 -71.9 137 -76.4Q148.2 -80.9 163.3 -80.9Q179 -80.9 190 -76.5Q201.1 -72.1 206.9 -63.1Q212.8 -54.1 212.8 -40.2V-34.2H142.4Q142.7 -28.1 145.3 -24Q147.9 -19.9 152.8 -17.9Q157.7 -16 164.7 -16Q168.7 -16 172.2 -16.8Q175.7 -17.7 178.3 -19.3Q181 -20.9 182.5 -23.1Q184 -25.3 184.1 -28H212.6Q212.6 -21 209 -15.4Q205.5 -9.9 199.1 -6Q192.7 -2.2 183.9 -0.2Q175.1 1.8 164.5 1.8ZM142.6 -48.7H183.3Q183.3 -52.1 181.9 -54.7Q180.6 -57.4 178 -59.2Q175.5 -61.1 172 -62.1Q168.5 -63.1 164.3 -63.1Q157.8 -63.1 153.2 -61.4Q148.6 -59.6 145.9 -56.3Q143.3 -53.1 142.6 -48.7Z", "x0": 113.4, "x1": 212.8}, {"d": "M268.6 1.8Q260 1.8 251.9 0.3Q243.8 -1.1 237.3 -4.1Q230.8 -7.1 227 -11.8Q223.1 -16.4 223.1 -22.9Q223.1 -23.5 223.2 -24Q223.2 -24.6 223.3 -25.2H251.5Q251.4 -24.7 251.4 -24.3Q251.4 -23.9 251.4 -23.6Q251.5 -20.6 253.9 -18.7Q256.3 -16.7 260.2 -15.8Q264.1 -14.9 268.7 -14.9Q272.4 -14.9 276.6 -15.4Q280.8 -15.9 283.7 -17.3Q286.6 -18.7 286.6 -21.8Q286.6 -25 282.7 -26.4Q278.8 -27.8 272.3 -28.7Q265.9 -29.5 258 -30.6Q251.8 -31.6 246 -33.2Q240.2 -34.8 235.5 -37.4Q230.9 -40.1 228.2 -44.4Q225.5 -48.7 225.5 -55.1Q225.5 -62.3 228.9 -67.3Q232.4 -72.2 238.5 -75.2Q244.5 -78.3 252.6 -79.6Q260.6 -80.9 269.7 -80.9Q277.8 -80.9 285.3 -79.6Q292.8 -78.3 298.8 -75.6Q304.8 -72.8 308.4 -68.5Q311.9 -64.2 311.9 -58.3Q311.9 -57.7 311.9 -57.1Q311.9 -56.4 311.7 -56H283.8V-57Q283.8 -59.5 281.7 -61.1Q279.6 -62.6 276.3 -63.4Q273 -64.2 269.3 -64.2Q267.7 -64.2 265 -64Q262.3 -63.9 259.5 -63.3Q256.8 -62.7 255 -61.6Q253.1 -60.4 253.1 -58.3Q253.1 -55.7 256.3 -54.4Q259.5 -53.2 264.8 -52.5Q270 -51.9 276.2 -51Q283 -50.2 289.7 -48.9Q296.5 -47.6 302.1 -45Q307.6 -42.4 311 -37.8Q314.3 -33.1 314.3 -25.5Q314.3 -17.7 310.8 -12.4Q307.3 -7.1 301.1 -4Q294.9 -0.9 286.5 0.4Q278.2 1.8 268.6 1.8Z", "x0": 223.1, "x1": 314.3}, {"d": "M365.7 1.8Q356.3 1.8 349.8 -0.4Q343.3 -2.6 339.9 -7.9Q336.5 -13.2 336.5 -22.3V-60.1H322.4V-79.1H337.6L343.2 -102.7H364.5V-79.1H384.9V-60.1H364.5V-28.2Q364.5 -22.9 366.8 -20.1Q369 -17.2 375.6 -17.2H384.9V-0.9Q382.8 -0.2 379.3 0.5Q375.7 1.1 372.1 1.5Q368.4 1.8 365.7 1.8Z", "x0": 322.4, "x1": 384.9}, {"d": "M399 -89.7V-108.7H426.9V-89.7ZM399 0V-79.1H426.9V0Z", "x0": 399.0, "x1": 426.9}, {"d": "M452.2 0V-60.1H436.9V-79.1H452.2V-83.5Q452.2 -92.9 455.8 -98.8Q459.4 -104.7 466.1 -107.5Q472.8 -110.4 481.8 -110.4Q484.8 -110.4 488.4 -110Q492 -109.7 495.5 -109.1Q499 -108.5 501.6 -107.8V-91.4H492.5Q485.5 -91.4 482.9 -89.5Q480.2 -87.7 480.2 -83.4V-79.1H501.6V-60.1H480.2V0Z", "x0": 436.9, "x1": 501.6}, {"d": "M512 0V-108.7H540V0Z", "x0": 512.0, "x1": 540.0}, {"d": "M558 -89.7V-108.7H585.9V-89.7ZM558 0V-79.1H585.9V0Z", "x0": 558.0, "x1": 585.9}, {"d": "M595.4 0 631.5 -41.6 598.4 -79.1H633.4L651.1 -57.3H651.9L669.5 -79.1H702.3L669 -41.1L704.4 0H669.7L649.5 -25.4H648.7L628.4 0Z", "x0": 595.4, "x1": 704.4}], "w": 704.5, "cx": 163.1, "cy": -99.9, "play": "M413.0 233.5A26 26 0 0 1 413.0 278.5L134.0 439.6A26 26 0 0 1 95.0 417.1L95.0 94.9A26 26 0 0 1 134.0 72.4Z"}, DUR = 5.45, NS = 'http://www.w3.org/2000/svg';
function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function em(t, a, b) { return lim((t - a) / (b - a)); }
function sai(x) { return 1 - Math.pow(1 - x, 3); } function entra(x) { return x * x * x; } function vaiEvem(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function mola(x, q) { return x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(x * (q || 11)); }
function mistura(a, b, k) { return a + (b - a) * k; }
function no(n, a, pai) { var e = document.createElementNS(NS, n), k; for (k in a) e.setAttribute(k, a[k]); if (pai) pai.appendChild(e); return e; }
/* triângulo de pontas retas, em pé */
function reto(x, y, r) { return 'M' + x + ' ' + (y - r) + 'L' + (x + r * .866) + ' ' + (y + r / 2) + 'L' + (x - r * .866) + ' ' + (y + r / 2) + 'Z'; }
function montar(caixa) {
  caixa.innerHTML = ''; var fundo = document.createElement('div'), s, df, g, i; fundo.style.cssText = 'position:absolute;left:0;top:0;right:0;bottom:0;background:#0d0522'; caixa.appendChild(fundo);
  var luz = document.createElement('div'); luz.style.cssText = 'position:absolute;left:50%;top:50%;width:190vmax;height:190vmax;margin:-95vmax 0 0 -95vmax;background:radial-gradient(closest-side,rgba(126,58,242,.95),rgba(74,26,170,.62) 34%,rgba(30,8,80,.25) 66%,rgba(13,5,34,0))'; fundo.appendChild(luz);
  var cx = caixa.getBoundingClientRect(), lado = Math.round(Math.min(cx.width * .92, cx.height * .72, 900));
  s = no('svg', { viewBox: '-20 0 756 756', style: 'position:absolute;left:50%;top:50%;width:' + lado + 'px;height:' + lado + 'px;margin:' + -lado / 2 + 'px 0 0 ' + -lado / 2 + 'px;overflow:visible;fill:none;stroke:none' }); caixa.appendChild(s);
  df = no('defs', {}, s); g = no('linearGradient', { id: 'abV', x1: 0, y1: 0, x2: 0, y2: 1 }, df); no('stop', { offset: 0, 'stop-color': '#f5404e' }, g); no('stop', { offset: 1, 'stop-color': '#c8102e' }, g);
  g = no('radialGradient', { id: 'abP' }, df); no('stop', { offset: 0, 'stop-color': '#fff' }, g); no('stop', { offset: .25, 'stop-color': '#e9d8ff', 'stop-opacity': .85 }, g); no('stop', { offset: 1, 'stop-color': '#b98bff', 'stop-opacity': 0 }, g);
  var A = { caixa: caixa, fundo: fundo, luz: luz, s: s, letras: [], palavra: no('g', {}, s) };
  for (i = 0; i < D.letras.length; i++) { var L = {}; L.cheia = no('path', { d: D.letras[i].d, fill: '#fff' }, A.palavra); L.risco = no('path', { d: D.letras[i].d, stroke: '#fff', 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, A.palavra); L.t = L.risco.getTotalLength(); L.risco.setAttribute('stroke-dasharray', L.t + ' ' + L.t); L.ponto = no('circle', { r: 22, fill: 'url(#abP)' }, A.palavra); A.letras.push(L); }
  A.onda = no('path', { stroke: '#ff8a95', 'stroke-width': 3, 'stroke-linejoin': 'miter' }, A.palavra); A.acento = no('path', { fill: 'url(#abV)' }, A.palavra);
  A.logo = no('g', {}, s); A.brancoR = no('path', { d: D.play, stroke: '#fff', 'stroke-width': 9, 'stroke-linejoin': 'round' }, A.logo); A.tp = A.brancoR.getTotalLength(); A.brancoR.setAttribute('stroke-dasharray', A.tp + ' ' + A.tp); A.branco = no('path', { d: D.play, fill: '#fff' }, A.logo);
  A.voo = no('path', { fill: 'url(#abV)' }, s);
  return A;
}
/* tempos, em segundos */
var T = { escreve: .25, passo: .11, letra: .74, cai: 1.72, sobe: 2.4, chega: 3.12, play: 2.82, abre: 4.6 };
function quadro(A, t) {
  var i, L, k, f, p, base = mistura(430, 560, vaiEvem(em(t, T.sobe - .05, T.chega))), u = 1;
  A.luz.style.opacity = sai(em(t, 0, .9)) * (.72 + .28 * sai(em(t, T.chega - .2, T.chega + .5))); A.luz.style.transform = 'scale(' + (.8 + .2 * sai(em(t, 0, 2))) + ')';
  A.palavra.setAttribute('transform', 'translate(0 ' + base.toFixed(2) + ')');
  for (i = 0; i < A.letras.length; i++) {
    L = A.letras[i]; k = em(t, T.escreve + i * T.passo, T.escreve + i * T.passo + T.letra); f = em(t, T.escreve + i * T.passo + T.letra * .62, T.escreve + i * T.passo + T.letra * 1.15); p = vaiEvem(k);
    L.risco.setAttribute('stroke-dashoffset', (L.t * (1 - p)).toFixed(1)); L.risco.style.opacity = k <= 0 ? 0 : 1 - f; L.cheia.style.opacity = sai(f);
    if (k > 0 && k < 1) { var q = L.risco.getPointAtLength(L.t * p); L.ponto.setAttribute('cx', q.x); L.ponto.setAttribute('cy', q.y); L.ponto.style.opacity = Math.min(1, k * 8, (1 - k) * 6); } else L.ponto.style.opacity = 0;
  }
  /* o acento cai do alto, quica e espalha uma onda */
  k = em(t, T.cai, T.cai + .55); var caiu = k > 0, y = D.cy, bate = T.cai + .2;
  if (t < bate) y = D.cy - 330 * (1 - entra(em(t, T.cai, bate))); else { var z = t - bate; y = D.cy - Math.abs(Math.sin(Math.min(z / .17, 3) * Math.PI / 1)) * 26 * Math.exp(-z * 9); }
  var amassa = t >= bate ? 1 - .22 * Math.exp(-Math.pow((t - bate) / .05, 2)) : 1, indo = t >= T.sobe; A.acento.style.opacity = caiu ? 1 : 0;
  A.acento.setAttribute('d', reto(D.cx, 0, 31)); var renasce = mola(em(t, T.chega + .1, T.chega + .75)); u = indo ? renasce : 1;
  A.acento.setAttribute('transform', 'translate(0 ' + y.toFixed(2) + ') translate(' + D.cx + ' 15.5) scale(' + (u * (2 - amassa)).toFixed(3) + ' ' + (u * amassa).toFixed(3) + ') translate(' + -D.cx + ' -15.5)'); if (indo && !renasce) A.acento.style.opacity = 0;
  k = em(t, bate, bate + .5); A.onda.style.opacity = k > 0 && k < 1 ? (1 - k) * .9 : 0; A.onda.setAttribute('d', reto(D.cx, D.cy, 31 + 62 * sai(k)));
  /* o acento sobe, cresce e vira o triângulo do logo */
  k = vaiEvem(em(t, T.sobe, T.chega)); var S = .78, lx = D.w / 2 - 232 * S, ly = 18, dx = lx + 212 * S, dy = ly + 268 * S, sx = D.cx, sy = base + D.cy, arco = Math.sin(k * Math.PI) * 40, r = mistura(31, 106 * S, k);
  A.voo.style.opacity = indo ? 1 : 0; var cxv = mistura(sx, dx, k) - arco, cyv = mistura(sy, dy, k); A.voo.setAttribute('d', reto(0, 0, r)); A.voo.setAttribute('transform', 'translate(' + cxv.toFixed(2) + ' ' + cyv.toFixed(2) + ') rotate(' + (k < 1 ? vaiEvem(k) * 120 : 0).toFixed(1) + ')');
  /* o play branco é traçado em volta e acende */
  k = em(t, T.play, T.play + .6); f = em(t, T.play + .38, T.play + .78); var pulo = 1 + .07 * Math.sin(em(t, T.play + .42, T.play + .95) * Math.PI), cg = 214, ch = 256;
  A.logo.setAttribute('transform', 'translate(' + lx + ' ' + ly + ') scale(' + S + ') translate(' + cg + ' ' + ch + ') scale(' + pulo.toFixed(4) + ') translate(' + -cg + ' ' + -ch + ')');
  A.brancoR.setAttribute('stroke-dashoffset', (A.tp * (1 - vaiEvem(k))).toFixed(1)); A.brancoR.style.opacity = k > 0 ? 1 - f : 0; A.branco.style.opacity = sai(f);
  /* o play cresce e vira a janela por onde o app aparece */
  k = em(t, T.abre, DUR); var ab = entra(k) * .55 + k * k * .45; A.s.style.transformOrigin = '50% 50%';
  var some = 1 - sai(em(t, T.abre - .12, T.abre + .2)); A.palavra.style.opacity = some; A.voo.style.opacity = indo ? some : 0;
  if (k > 0) {
    var b = A.branco.getBoundingClientRect(), c = A.caixa.getBoundingClientRect(), W = c.width, H = c.height; if (!A._b) A._b = { x: b.left - c.left + b.width * .333, y: b.top - c.top + b.height / 2, r: b.width * .667 };
    var R = A._b.r * (1 + ab * (Math.max(W, H) * 3.1 / A._b.r)), X = mistura(A._b.x, W / 2, sai(k)), Y = mistura(A._b.y, H / 2, sai(k)), pts = [[X + R, Y], [X - R / 2, Y + R * .866], [X - R / 2, Y - R * .866]].map(function (q) { return q[0].toFixed(1) + 'px ' + q[1].toFixed(1) + 'px'; });
    var cl = 'polygon(evenodd,0 0,' + W + 'px 0,' + W + 'px ' + H + 'px,0 ' + H + 'px,0 0,' + pts[0] + ',' + pts[1] + ',' + pts[2] + ',' + pts[0] + ',0 0)'; A.caixa.style.webkitClipPath = cl; A.caixa.style.clipPath = cl;
    A.branco.style.opacity = 1 - sai(em(t, T.abre, T.abre + .25));
  } else { A._b = null; A.caixa.style.webkitClipPath = A.caixa.style.clipPath = 'none'; }
}
window.Abertura = { montar: montar, quadro: quadro, DUR: DUR, ABRE: T.abre };
})();
