/* Abertura do Fêstiflix: o nome é escrito com luz, o triângulo vermelho crava como acento do "ê", voa para dentro do play branco e o nome se apaga. No fim, a câmera atravessa o triângulo e chega no app.
   As batidas seguem o som (abertura.m4a): 1,92 s, 3,33 s e 5,1 s. Tudo sai de quadro(t), com t em segundos: o mesmo código toca no app e gera o vídeo de amostra. */
(function () {
'use strict';
/* medidas do logo: unidades do desenho original, com 1932 de lado */
var LETRAS = [["M399.2 1311.5C399.2 1283.7 421.7 1261.2 449.5 1261.2L548.7 1261.2L548.7 1302.8L455.3 1302.8C450.9 1302.8 447.3 1306.4 447.3 1310.8L447.3 1327.7C428 1336 412.5 1348.5 399.2 1365Z", "M399.2 1491.2L399.2 1416C399.2 1384.5 422.5 1359.4 453.5 1359.4L536.7 1359.4L536.7 1401.5L447.4 1401.5L447.4 1491.2Z"], ["M721.4 1420.1C727 1364.5 696.5 1319 640.3 1319C592 1319 557 1356 557 1407C557 1459 592 1496 642.5 1496C678.5 1496 704.5 1480 716.8 1451.3L681.1 1437.6C673.5 1450.8 661 1458 644 1458C619.5 1458 603.5 1442.5 602.8 1420.1ZM602.8 1389C605 1367.5 619 1354.4 640.3 1354.4C662 1354.4 676 1367.5 677.7 1389Z"], ["M834.3 1373.5L870.4 1362C864 1334 839 1319 805.5 1319C767 1319 740.8 1340.5 740.8 1372.5C740.8 1400.5 758 1412.5 792 1421.3C819 1428.3 831.5 1432 831.5 1444C831.5 1453.5 822 1459.6 806.5 1459.6C788.5 1459.6 778 1452.5 773 1437.3L735.5 1449C743 1478 769 1496 805.5 1496C848 1496 875.8 1472.5 875.8 1438.5C875.8 1409 857.5 1397.8 821.5 1389.5C795 1383.5 783.5 1380 783.5 1369C783.5 1359.5 792 1353.6 804.5 1353.6C819.5 1353.6 828.5 1359.5 834.3 1373.5Z"], ["M955.4 1277.4L955.4 1323.8L993.3 1323.8L993.3 1360L955.4 1360L955.4 1432C955.4 1448 961.5 1454.8 974.5 1454.8C981 1454.8 987 1454 992.5 1453.2L994.1 1489C986 1492.5 976.5 1494.3 966 1494.3C929.5 1494.3 910.7 1474.5 910.7 1437L910.7 1360L884.6 1360L884.6 1323.8L910.7 1323.8L910.7 1277.4Z"], ["M1020.1 1323.8L1064.6 1323.8L1064.6 1491.2L1020.1 1491.2Z", "M1042.4 1250A26.4 26.4 0 1 1 1042.4 1302.8A26.4 26.4 0 1 1 1042.4 1250Z"], ["M1113.4 1491.2L1113.4 1360L1087.4 1360L1087.4 1323.8L1113.4 1323.8L1113.4 1312C1113.4 1272 1135 1251.6 1174 1251.6C1184 1251.6 1192 1252.8 1198.9 1255.4L1197.6 1291.9C1192 1290.2 1186.5 1289.3 1181 1289.3C1165.5 1289.3 1157.9 1296.5 1157.9 1312L1157.9 1323.8L1197.1 1323.8L1197.1 1360L1157.9 1360L1157.9 1491.2Z"], ["M1221.8 1255L1266.6 1255L1266.6 1491.2L1221.8 1491.2Z"], ["M1301.3 1323.8L1345.8 1323.8L1345.8 1491.2L1301.3 1491.2Z", "M1323.6 1250A26.4 26.4 0 1 1 1323.6 1302.8A26.4 26.4 0 1 1 1323.6 1250Z"], ["M1367 1323.7L1417.9 1323.7L1536.2 1491.2L1484.3 1491.2L1449.2 1439L1414.8 1491.2L1364.3 1491.2L1423.4 1405.4Z", "M1482.9 1323.7L1532.8 1323.7L1487.9 1389.9L1463.1 1353.8Z"]], RAIZ3 = Math.sqrt(3);
var PLAY = { x: 930.8, y: 792.9 }, ALVO = { x: 939, y: 762.5, w: 264, h: 229 }, ACENTO = { x: 640.6, y: 1267.6, w: 113.2, h: 65.2 }, NOME = { x: 968, y: 1368 };
var T = { escreve: .22, passo: .125, letra: .72, cai: 1.6, bate: 1.92, play: 2.2, solta: 2.4, encaixa: 3.325, apaga: 2.62, abre: 4.6 }, DUR = 5.45, FOGO = Math.PI * 2;
function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; } function em(t, a, b) { return lim((t - a) / (b - a)); } function mix(a, b, k) { return a + (b - a) * k; }
function sai(x) { return 1 - Math.pow(1 - x, 3); } function saiQ(x) { return 1 - Math.pow(1 - x, 5); } function suave(x) { return x * x * (3 - 2 * x); } function vem(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
function sino(x) { return x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI); }
function acaso(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function rampa(c, a, pontos) { var g = a.length === 4 ? c.createLinearGradient(a[0], a[1], a[2], a[3]) : c.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]); pontos.forEach(function (p) { g.addColorStop(p[0], p[1]); }); return g; }
/* triângulo de cantos redondos apontando para a direita: lado entre os centros e raio dos cantos */
function redondo(c, lado, r) {
  var x = PLAY.x - lado / 2 / RAIZ3, X = PLAY.x + lado / RAIZ3, y = PLAY.y - lado / 2, Y = PLAY.y + lado / 2, q = Math.PI / 3; c.beginPath(); c.arc(x, y, r, Math.PI, -q, false); c.arc(X, PLAY.y, r, -q, q, false); c.arc(x, Y, r, q, Math.PI, false); c.closePath();
}
/* o triângulo vermelho: k = 0 é o acento do nome, com o recorte embaixo; k = 1 é o do logo, inteiro e com relevo */
function pontos(k, w, h) { var n = .21, e = .25 * (1 - k); return [[0, -h / 2], [w / 2, h / 2], [n * w, h / 2], [0, h / 2 - e * h], [-n * w, h / 2], [-w / 2, h / 2]]; }
function traco(c, p) { c.beginPath(); p.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); }
function vermelho(c, k, w, h) {
  traco(c, pontos(k, w, h)); c.fillStyle = rampa(c, [0, -h / 2, 0, h / 2], k > .01 ? [[0, 'rgb(' + Math.round(mix(238, 196, k)) + ',' + Math.round(mix(40, 27, k)) + ',' + Math.round(mix(50, 38, k)) + ')'], [1, 'rgb(' + Math.round(mix(222, 160, k)) + ',' + Math.round(mix(24, 17, k)) + ',' + Math.round(mix(34, 27, k)) + ')']] : [[0, '#ee2832'], [1, '#de1822']]); c.fill();
  if (k < .02) return; var a = c.globalAlpha, W = w * .845, H = h * .843, y = h * (.026 + .0), i, b; c.save(); c.globalAlpha = a * k; c.translate(0, y); traco(c, pontos(k, W, H)); c.fillStyle = rampa(c, [-W * .2, -H / 2, W * .15, H / 2], [[0, '#f4494f'], [.42, '#e8242c'], [1, '#d31a22']]); c.fill();
  /* fios de luz nas quinas */
  b = [[0, -H / 2], [-W / 2, H / 2], [W / 2, H / 2]]; c.lineWidth = w * .0095; for (i = 0; i < 3; i++) { var p = b[i], q = b[(i + 1) % 3], forte = [.9, .55, .8][i]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.strokeStyle = rampa(c, [p[0], p[1], q[0], q[1]], [[.16, 'rgba(255,170,170,0)'], [.5, 'rgba(255,176,174,' + forte + ')'], [.84, 'rgba(255,170,170,0)']]); c.stroke(); } c.restore();
}
/* o play branco, sem o triângulo: no lugar dele fica o encaixe vazio. Desenhado uma vez só */
function placa(z) {
  var m = 24, x0 = 688 - m, y0 = 445 - m, c0 = tela((629 + m * 2) * z, (696 + m * 2) * z), c = c0.getContext('2d'); c.scale(z, z); c.translate(-x0, -y0);
  redondo(c, 499.3, 98); c.fillStyle = rampa(c, [740, 480, 1180, 1120], [[0, '#eef0f4'], [.5, '#d3d9de'], [1, '#aeb9c0']]); c.fill();
  redondo(c, 499.3, 88); c.fillStyle = rampa(c, [740, 500, 1120, 1080], [[0, '#ffffff'], [.35, '#f3f4f7'], [1, '#dce1e5']]); c.fill();
  c.save(); redondo(c, 499.3, 88); c.clip(); redondo(c, 499.3, 88); c.lineWidth = 13; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke();
  [[46, 2, 20, .5], [22, 0, 6, .34]].forEach(function (s) { c.shadowColor = 'rgba(92,106,150,' + s[3] + ')'; c.shadowBlur = s[0] * z; c.shadowOffsetX = s[1] * z; c.shadowOffsetY = s[2] * z; redondo(c, 457.5, 49); c.fillStyle = '#e6e9ee'; c.fill(); }); c.restore();
  redondo(c, 457.5, 49); c.fillStyle = rampa(c, [780, 540, 1120, 980], [[0, '#ffffff'], [1, '#f2f4f6']]); c.fill();
  redondo(c, 457.5, 42); c.fillStyle = rampa(c, [790, 560, 1060, 1010], [[0, '#ffffff'], [.38, '#f2f4f7'], [1, '#dee2e7']]); c.fill();
  /* encaixe: moldura de metal e o fundo rebaixado */
  c.translate(939, 759.5); traco(c, pontos(1, 296, 253)); c.fillStyle = rampa(c, [0, -126, 0, 127], [[0, '#c4ccd3'], [.42, '#d3d9de'], [.66, '#ffffff'], [.86, '#eceff2'], [1, '#c6ced5']]); c.fill();
  c.translate(0, 3); traco(c, pontos(1, 264, 229)); c.fillStyle = rampa(c, [0, -114, 0, 114], [[0, '#7d879b'], [.5, '#a9b2c1'], [1, '#c9d0da']]); c.fill(); c.save(); traco(c, pontos(1, 264, 229)); c.clip(); c.shadowColor = 'rgba(40,36,84,.75)'; c.shadowBlur = 26 * z; c.shadowOffsetY = 8 * z; c.lineWidth = 8; c.strokeStyle = 'rgba(70,74,110,.8)'; traco(c, pontos(1, 276, 240)); c.stroke(); c.restore();
  return { c: c0, x: x0, y: y0, w: c0.width / z, h: c0.height / z };
}
function halo(raio, cor) { var c0 = tela(256, 256), c = c0.getContext('2d'); c.fillStyle = rampa(c, [128, 128, 0, 128, 128, 128], cor); c.fillRect(0, 0, 256, 256); return { c: c0, r: raio }; }
/* brilho em volta do play, no formato dele */
function aura() { var z = .32, m = 260, x0 = 688 - m, y0 = 445 - m, c0 = tela((629 + m * 2) * z, (696 + m * 2) * z), c = c0.getContext('2d'); c.scale(z, z); c.translate(-x0, -y0); c.shadowColor = '#ee6492'; c.shadowBlur = 165 * z; redondo(c, 499.3, 92); c.fillStyle = '#ee6492'; c.fill(); c.shadowColor = 'rgba(128,66,200,.75)'; c.shadowBlur = 260 * z; c.globalCompositeOperation = 'destination-over'; redondo(c, 499.3, 92); c.fill(); return { c: c0, x: x0, y: y0, w: c0.width / z, h: c0.height / z }; }
function fundoDe(w, h, leve) { var c0 = tela(w / (leve ? 6 : 3), h / (leve ? 6 : 3)), c = c0.getContext('2d'), W = c0.width, H = c0.height, R = Math.sqrt(W * W + H * H) / 2, d, i, n; c.fillStyle = rampa(c, [W / 2, H * .52, 0, W / 2, H * .52, R], [[0, '#341466'], [.3, '#26104c'], [.62, '#190a33'], [1, '#0d0522']]); c.fillRect(0, 0, W, H); if (leve) return c0; try { d = c.getImageData(0, 0, W, H); for (i = 0; i < d.data.length; i += 4) { n = (Math.random() - .5) * 2.4; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } c.putImageData(d, 0, 0); } catch (e) {} return c0; }

function montar(caixa) {
  caixa.innerHTML = ''; caixa.style.background = '#0d0522'; var r = caixa.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height), tv = /\bnatv\b/.test(document.body.className), fixo = window.Abertura.pixels, d = Math.min(window.devicePixelRatio || 1, Math.sqrt((fixo || (tv ? 9e5 : 2.6e6)) / (W * H))), cv = tela(W * d, H * d);
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block'; caixa.appendChild(cv);
  var A = { caixa: caixa, cv: cv, c: cv.getContext('2d'), W: W, H: H, d: d, leve: tv, letras: [], ritmo: fixo ? null : { l: [], ult: 0, cortes: 0 } }, z3, zl, svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  /* câmera: o nome, o logo inteiro e o play sozinho */
  A.cam = [{ x: NOME.x, y: NOME.y, z: Math.min(W * .86, H * 1.02) / 1137 }, { x: 968, y: 962, z: Math.min(W * .86 / 1137, H * .8 / 1060) }, { x: 972, y: PLAY.y, z: Math.min(W * .62 / 629, H * .5 / 696) }, { x: 939, y: 800, z: Math.sqrt(W * W + H * H) / 2 / 52 }];
  z3 = Math.max(A.cam[1].z, A.cam[2].z) * d * 1.06; zl = A.cam[0].z * d * 1.04; A.placa = placa(z3); A.aura = aura(); A.fundo = fundoDe(W, H, tv);
  A.ponta = halo(1, [[0, 'rgba(255,255,255,1)'], [.12, 'rgba(246,232,255,.95)'], [.34, 'rgba(178,120,255,.42)'], [1, 'rgba(120,50,255,0)']]); A.clarao = halo(1, [[0, 'rgba(255,240,250,1)'], [.18, 'rgba(255,150,196,.8)'], [.5, 'rgba(170,70,240,.28)'], [1, 'rgba(90,30,200,0)']]); A.brasa = halo(1, [[0, 'rgba(255,90,96,.95)'], [.3, 'rgba(255,50,80,.42)'], [1, 'rgba(210,20,90,0)']]);
  LETRAS.forEach(function (ds) {
    var l = { p: [], x0: 1e9, x1: -1e9 }, c, i; ds.forEach(function (x) { x.split(/(?=M)/).forEach(function (q) { var n, pts = []; svg.setAttribute('d', q); n = svg.getTotalLength(); for (i = 0; i <= 60; i++) { var u = svg.getPointAtLength(n * i / 60); pts.push([u.x, u.y]); l.x0 = Math.min(l.x0, u.x); l.x1 = Math.max(l.x1, u.x); } l.p.push({ d: new Path2D(q), n: n, pts: pts }); }); });
    l.m = (l.x0 + l.x1) / 2; l.tudo = new Path2D(ds.join('')); l.img = tela((l.x1 - l.x0 + 12) * zl, 262 * zl); c = l.img.getContext('2d'); c.scale(zl, zl); c.translate(-l.x0 + 6, -1242);
    c.fillStyle = rampa(c, [0, 1250, 0, 1492], [[0, '#ffffff'], [.42, '#f7f8fa'], [1, '#d3d9de']]); c.fill(l.tudo, 'evenodd'); c.save(); c.clip(l.tudo, 'evenodd'); c.lineWidth = 11; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke(l.tudo); c.restore(); A.letras.push(l);
  });
  return A;
}
function camera(A, t) {
  var a = vem(em(t, T.bate + .05, T.bate + .88)), b = vem(em(t, T.encaixa - .42, T.encaixa + .5)), k = em(t, T.abre, DUR), q = A.cam, x = mix(mix(q[0].x, q[1].x, a), q[2].x, b), y = mix(mix(q[0].y, q[1].y, a), q[2].y, b), z = Math.exp(mix(mix(Math.log(q[0].z * mix(.95, 1, sai(em(t, 0, 1.9)))), Math.log(q[1].z), a), Math.log(q[2].z), b)), e;
  if (k > 0) { k = em(t, T.abre, T.abre + .7); e = Math.pow(k, 2.15); x = mix(x, q[3].x, sai(lim(k * 1.9))); y = mix(y, q[3].y, sai(lim(k * 1.9))); z = Math.exp(mix(Math.log(z), Math.log(q[3].z), e)); }
  /* tranco curto a cada batida */
  var s = 0; if (t > T.bate) s += 5 * Math.exp(-(t - T.bate) * 13) * Math.sin((t - T.bate) * 62); if (t > T.encaixa) s += 9 * Math.exp(-(t - T.encaixa) * 11) * Math.sin((t - T.encaixa) * 58); return { x: x, y: y + s, z: z };
}
/* onde está o triângulo em cada instante */
function voo(t) {
  var f = { x: ACENTO.x, y: ACENTO.y, w: ACENTO.w, h: ACENTO.h, k: 0, g: 0, a: 1 }, z = t - T.bate, k, s, u, e;
  if (t < T.cai) { f.a = 0; return f; }
  if (z < 0) { k = em(t, T.cai, T.bate); f.a = lim(k * 5); u = 1 - k * k * k; f.y -= 300 * u; f.w *= 1 + .9 * u; f.h *= 1 + .9 * u; f.k = 0; f.g = -.22 * u; return f; }
  if (t < T.solta) { e = Math.exp(-z * 15) * Math.cos(z * 34); f.w *= 1 + .2 * e; f.h *= 1 - .24 * e; f.y += .12 * ACENTO.h * e; k = em(t, T.solta - .2, T.solta); f.y += 9 * suave(k); f.h *= 1 - .1 * suave(k); return f; }
  if (t >= T.encaixa) { z = t - T.encaixa; e = Math.exp(-z * 16) * Math.cos(z * 30); return { x: ALVO.x, y: ALVO.y, w: ALVO.w * (1 - .035 * e), h: ALVO.h * (1 - .035 * e), k: 1, g: 0, a: 1 }; }
  k = em(t, T.solta, T.encaixa); s = .38 * suave(k) + .62 * Math.pow(k, 2.3); var A0 = [ACENTO.x, ACENTO.y + 9], B = [560, 940], C = [770, 470], D = [ALVO.x, ALVO.y], i = 1 - s; function bz(n) { return i * i * i * A0[n] + 3 * i * i * s * B[n] + 3 * i * s * s * C[n] + s * s * s * D[n]; }
  f.x = bz(0); f.y = bz(1); f.k = suave(em(t, T.solta + .12, T.encaixa - .2)); u = 1 + .42 * Math.pow(sino(Math.pow(s, 1.35)), 1.2); f.w = mix(ACENTO.w, ALVO.w, sai(s)) * u; f.h = mix(ACENTO.h * .9, ALVO.h, sai(s)) * u; f.g = -.34 * sino(Math.pow(s, .8)) * (1 - .3 * s); return f;
}
function brilho(c, h, x, y, r, a) { if (a <= .003) return; c.globalAlpha = Math.min(1, a); c.drawImage(h.c, x - r, y - r, r * 2, r * 2); }
function faiscas(c, t, t0, x, y, n, forca, semente, de) {
  var k = em(t, t0, t0 + .7), i, a, v, d, d2; if (k <= 0 || k >= 1) return; c.lineCap = 'round'; for (i = 0; i < n; i++) { a = acaso(i + semente) * FOGO; v = forca * (.35 + .65 * acaso(i * 3 + semente + 5)); d = de + v * saiQ(k); d2 = de + v * saiQ(lim(k - .07)); c.globalAlpha = Math.pow(1 - k, 1.6) * (.5 + .5 * acaso(i + 40)); c.strokeStyle = i % 3 ? '#ffd9ea' : '#ff6a78'; c.lineWidth = mix(4.2, .6, k) * (.5 + acaso(i * 7 + 2)); c.beginPath(); c.moveTo(x + Math.cos(a) * d2, y + Math.sin(a) * d2 * .9); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .9); c.stroke(); }
}
function nome(A, c, t) {
  var i, j, l, p, k, f, q, u, dx, on, some, sub, cheia, s, pt, x; if (t > T.encaixa + .5) return;
  for (i = 0; i < A.letras.length; i++) {
    l = A.letras[i]; dx = Math.abs(l.m - ACENTO.x); s = T.escreve + i * T.passo; k = em(t, s, s + T.letra); if (k <= 0) continue;
    /* o triângulo crava e a batida corre pelas letras */
    on = t - T.bate - dx / 5200; sub = on > 0 ? 13 * Math.exp(-dx / 620) * Math.exp(-on * 9) * Math.sin(on * 30) : 0;
    /* saída: a luz desescreve o nome, do "ê" para as pontas */
    u = T.apaga + dx / 900 * .3; some = em(t, u, u + .52); cheia = sai(em(t, s + T.letra * .55, s + T.letra * 1.12)) * (1 - suave(em(t, u, u + .26))); if (some >= 1) continue;
    c.save(); c.translate(0, sub + 26 * some * some);
    if (cheia > .003) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = cheia; c.drawImage(l.img, l.x0 - 6, 1242, l.x1 - l.x0 + 12, 262); }
    f = some > 0 ? 1 : 1 - em(t, s + T.letra * .8, s + T.letra * 1.3); if (f > .003 || some > 0) {
      c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round'; for (j = 0; j < l.p.length; j++) {
        p = l.p[j]; q = some > 0 ? 1 - vem(some) : vem(k); if (q <= .002) continue; c.setLineDash([p.n * q, p.n * 1.2]); x = (some > 0 ? lim(some * 6) * (1 - Math.pow(some, 4)) : f);
        if (!A.leve) { c.globalAlpha = x * .16; c.lineWidth = 17; c.strokeStyle = '#8a3dff'; c.stroke(p.d); } c.globalAlpha = x * .42; c.lineWidth = 7.5; c.strokeStyle = '#a767ff'; c.stroke(p.d); c.globalAlpha = x; c.lineWidth = 2.8; c.strokeStyle = '#fff'; c.stroke(p.d);
        if (q < .998) { pt = p.pts[Math.min(60, Math.round(q * 60))]; var v = q * 60, a = p.pts[Math.floor(v)], b = p.pts[Math.min(60, Math.floor(v) + 1)], w = v - Math.floor(v); brilho(c, A.ponta, mix(a[0], b[0], w), mix(a[1], b[1], w), 44, x * (some > 0 ? .9 : Math.min(1, k * 9, (1 - k) * 7))); }
      } c.setLineDash([]);
    } c.restore();
  }
  /* brilho que corre pelo nome depois da batida */
  k = em(t, T.bate, T.bate + .62); if (k > 0 && k < 1) { c.globalCompositeOperation = 'lighter'; [-1, 1].forEach(function (lado) { brilho(c, A.ponta, ACENTO.x + lado * 950 * sai(k), 1400, 150, .32 * (1 - k)); }); }
}
/* aparelho que não acompanha desenha em menos pontos, sem mudar a cena */
function folego(A) {
  var r = A.ritmo, n = performance.now(), dt = n - r.ult; r.ult = n; if (dt > 400 || dt < 1) return; r.l.push(dt); if (r.l.length < 9) return; var media = r.l.sort(function (a, b) { return a - b; })[4]; r.l = [];
  if (media > 27 && r.cortes < 3) { r.cortes++; A.leve = true; A.d *= media > 45 ? .6 : .74; A.cv.width = Math.round(A.W * A.d); A.cv.height = Math.round(A.H * A.d); }
}
function quadro(A, t) {
  if (A.ritmo && t < T.encaixa) folego(A);
  var c = A.c, d = A.d, W = A.W, H = A.H, m = camera(A, t), f = voo(t), k, i, g, p, a, z, abrindo = em(t, T.abre, DUR), base = d * m.z;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (abrindo > 0) { A.caixa.style.background = 'transparent'; c.clearRect(0, 0, A.cv.width, A.cv.height); } else if (A.caixa.style.background === 'transparent') A.caixa.style.background = '#0d0522';
  /* o app aparece primeiro dentro do triângulo; depois o resto do cenário se desfaz */
  var resto = 1; c.globalAlpha = resto; c.drawImage(A.fundo, 0, 0, A.cv.width, A.cv.height); if (t < .5) { c.globalAlpha = 1 - sai(em(t, 0, .5)); c.fillStyle = '#0d0522'; c.fillRect(0, 0, A.cv.width, A.cv.height); }
  c.setTransform(base, 0, 0, base, A.cv.width / 2 - m.x * base, A.cv.height / 2 - m.y * base);
  /* play */
  k = em(t, T.play, T.play + .7); z = t - T.encaixa; var esc = mix(.8, 1, saiQ(k)), ap = suave(em(t, T.play, T.play + .3)); if (z > 0) esc *= 1 - .05 * Math.exp(-z * 10) * Math.cos(z * 24); if (abrindo <= 0) esc *= 1 - .03 * suave(em(t, T.abre - .16, T.abre)); else esc *= mix(.97, 1, sai(lim(abrindo * 3)));
  c.globalCompositeOperation = 'lighter'; var pulsa = z > 0 ? Math.exp(-z * 3.2) : 0; c.save(); c.translate(PLAY.x, PLAY.y); c.scale(esc, esc); c.translate(-PLAY.x, -PLAY.y); c.globalAlpha = Math.min(1, ap * (.2 + .16 * em(t, T.encaixa, T.encaixa + .2) + .64 * pulsa)) * resto; g = 1 + .16 * pulsa; if (ap > 0) c.drawImage(A.aura.c, PLAY.x - (PLAY.x - A.aura.x) * g, PLAY.y - (PLAY.y - A.aura.y) * g, A.aura.w * g, A.aura.h * g); c.restore();
  if (z > 0) brilho(c, A.clarao, ALVO.x, ALVO.y + 30, 300 + 620 * saiQ(lim(z / .5)), .95 * Math.exp(-z * 7.5));
  if (z > 0) { c.globalCompositeOperation = 'lighter'; faiscas(c, t, T.encaixa, PLAY.x, PLAY.y, A.leve ? 20 : 46, 560, 60, 190); }
  nome(A, c, t); c.globalCompositeOperation = 'source-over';
  if (ap > 0) {
    c.save(); c.translate(PLAY.x, PLAY.y + 70 * (1 - saiQ(k))); c.scale(esc, esc); c.translate(-PLAY.x, -PLAY.y); c.globalAlpha = ap * resto; c.drawImage(A.placa.c, A.placa.x, A.placa.y, A.placa.w, A.placa.h);
    /* contorno de luz enquanto o play nasce */
    a = sino(em(t, T.play, T.play + .85)); if (a > 0) { c.globalCompositeOperation = 'lighter'; redondo(c, 499.3, 96); c.lineCap = 'round'; for (i = 0; i < 5; i++) { c.setLineDash([560 - i * 105, 2300]); c.lineDashOffset = -2100 * vem(em(t, T.play, T.play + .85)) - i * 105; c.globalAlpha = a * .2; c.lineWidth = 16; c.strokeStyle = '#a45cff'; c.stroke(); c.globalAlpha = a * .36; c.lineWidth = 4.5; c.strokeStyle = '#fff'; c.stroke(); } c.setLineDash([]); c.globalCompositeOperation = 'source-over'; }
    /* sombra do triângulo chegando */
    if (t > T.solta + .3 && z < 0) { p = em(t, T.solta + .35, T.encaixa); redondo(c, 499.3, 96); c.save(); c.clip(); c.globalAlpha = .34 * p; c.translate(f.x + 60 * (1 - p), f.y + 95 * (1 - p)); c.rotate(f.g); traco(c, pontos(1, f.w * .96, f.h * .96)); c.fillStyle = '#39205e'; c.fill(); c.restore(); }
    /* reflexo que atravessa o logo */
    a = em(t, T.encaixa + .1, T.encaixa + .62); if (a > 0 && a < 1) A.reflexo = a; else A.reflexo = 0; c.restore();
  }
  /* triângulo vermelho, com rastro no voo */
  if (f.a > 0) {
    var voando = t > T.solta && z < 0, caindo = t < T.bate; if (voando || caindo) { c.globalCompositeOperation = 'lighter'; for (i = A.leve ? 5 : 11; i > 0; i--) { g = voo(t - i * (A.leve ? .022 : .011)); if (g.a <= 0) continue; brilho(c, A.brasa, g.x, g.y, Math.max(g.w, g.h) * .62, .2 * (1 - i / 12) * g.a * (caindo ? .8 : 1)); } brilho(c, A.brasa, f.x, f.y, Math.max(f.w, f.h) * 1.05, .55 * f.a); c.globalCompositeOperation = 'source-over'; }
    else if (t < T.solta) { c.globalCompositeOperation = 'lighter'; brilho(c, A.brasa, f.x, f.y, 110 + 190 * Math.exp(-(t - T.bate) * 7), .9 * Math.exp(-(t - T.bate) * 5) + .6 * suave(em(t, T.solta - .2, T.solta))); c.globalCompositeOperation = 'source-over'; }
    c.save(); if (z >= 0) { c.translate(PLAY.x, PLAY.y); c.scale(esc, esc); c.translate(-PLAY.x, -PLAY.y); } c.translate(f.x, f.y); c.rotate(f.g); c.globalAlpha = f.a * resto; vermelho(c, f.k, f.w, f.h);
    if (z >= 0 && z < .4) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .75 * Math.exp(-z * 11); traco(c, pontos(1, f.w, f.h)); c.fillStyle = '#ffd6d2'; c.fill(); } c.restore();
  }
  if (A.reflexo) { a = vem(A.reflexo); c.save(); c.globalCompositeOperation = 'lighter'; redondo(c, 499.3, 97); c.clip(); c.translate(mix(560, 1440, a), PLAY.y); c.rotate(.42); c.globalAlpha = .62 * sino(A.reflexo); c.fillStyle = rampa(c, [-120, 0, 120, 0], [[0, 'rgba(255,255,255,0)'], [.42, 'rgba(255,255,255,.55)'], [.5, 'rgba(255,255,255,1)'], [.58, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(-120, -700, 240, 1400); c.restore(); }
  c.globalCompositeOperation = 'lighter';
  /* ondas no formato do que bateu */
  k = em(t, T.bate, T.bate + .6); if (k > 0 && k < 1) { c.save(); c.translate(ACENTO.x, ACENTO.y); g = 1 + 2.4 * saiQ(k); traco(c, pontos(0, ACENTO.w * g, ACENTO.h * g)); c.globalAlpha = Math.pow(1 - k, 2) * .9; c.lineWidth = mix(5, 1, k); c.strokeStyle = '#ff7d88'; c.stroke(); c.restore(); } faiscas(c, t, T.bate, ACENTO.x, ACENTO.y + 12, A.leve ? 12 : 22, 210, 3, 62);
  for (i = 0; i < 2; i++) { k = em(t, T.encaixa + i * .09, T.encaixa + .85 + i * .09); if (k > 0 && k < 1) { c.save(); c.translate(PLAY.x, PLAY.y); g = 1 + (i ? .5 : .95) * saiQ(k); c.scale(g, g); c.translate(-PLAY.x, -PLAY.y); redondo(c, 499.3, 98); c.globalAlpha = Math.pow(1 - k, 2.2) * (i ? .5 : .85); c.lineWidth = mix(9, 1, k) / g; c.strokeStyle = i ? '#9a5cff' : '#ff9ccb'; c.stroke(); c.restore(); } }
  /* a câmera atravessa o triângulo */
  if (abrindo > 0) {
    k = suave(em(t, T.abre + .16, T.abre + .56)); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = suave(em(t, T.abre + .1, T.abre + .36)); c.fillStyle = '#5b2bb0'; c.fillRect(0, 0, A.cv.width, A.cv.height); c.globalCompositeOperation = 'source-over'; c.globalAlpha = .88 * k; c.fillStyle = '#150728'; c.fillRect(0, 0, A.cv.width, A.cv.height); c.setTransform(base, 0, 0, base, A.cv.width / 2 - m.x * base, A.cv.height / 2 - m.y * base);
    c.save(); c.translate(PLAY.x, PLAY.y); c.scale(esc, esc); c.translate(-PLAY.x, -PLAY.y); c.translate(ALVO.x, ALVO.y + ALVO.h * .026); c.globalCompositeOperation = 'lighter'; g = sino(em(t, T.abre + .02, DUR)); traco(c, pontos(1, ALVO.w * .88, ALVO.h * .88)); c.lineJoin = 'miter'; [[26, .16, '#ff2f5e'], [13, .3, '#ff3b4c'], [4.5, .95, '#ff8d8d']].forEach(function (q) { c.lineWidth = q[0] * Math.pow(A.cam[2].z / m.z, .42); c.globalAlpha = q[1] * g; c.strokeStyle = q[2]; c.stroke(); }); c.restore();
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = suave(lim(abrindo / .26)); c.fillStyle = '#000'; c.save(); c.translate(PLAY.x, PLAY.y); c.scale(esc, esc); c.translate(-PLAY.x, -PLAY.y); c.translate(ALVO.x, ALVO.y + ALVO.h * .026); traco(c, pontos(1, ALVO.w * .845, ALVO.h * .843)); c.fill(); c.restore();
    k = em(t, T.abre + .66, DUR); if (k > 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = suave(k); c.fillRect(0, 0, A.cv.width, A.cv.height); }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
window.Abertura = { montar: montar, quadro: quadro, DUR: DUR, ABRE: T.abre, pecas: { placa: placa, aura: aura, vermelho: vermelho, redondo: redondo, ALVO: ALVO } };
})();
