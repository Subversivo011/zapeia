/* Procura o logo de um canal pelo nome e mede a imagem para escolher o fundo em que ela aparece bem. Carregado só quando há canal importado sem logo. */
(function (raiz) {
'use strict';
function simples(s) { s = String(s || '').replace(/[²³¹]/g, ' '); if (s.normalize) s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); return s.toLowerCase(); }
var QUALIDADE = /\b(full ?hd|ultra ?hd|fhd|uhd|qhd|hd|sd|4k|8k|h\.?26[45]|x26[45]|hevc|avc|1080[pi]?|720[pi]?|480p?|2160p?|50 ?fps|60 ?fps|hdr|hq|lq|raw)\b/g;
var SOBRA = /^(\d{1,2}|alt|alternativo|alternativa|backup|reserva|op\d?|opcao|leste|oeste|east|west|ao|vivo|online|live|latam|latino|latinoamerica|brasil|brazil|brasileiro|ac|al|am|ap|ba|ce|df|es|go|ma|mg|ms|mt|pa|pb|pe|pi|pr|rj|rn|ro|rr|rs|sc|se|sp|to|sao|paulo|rio|de|do|da|janeiro|minas|gerais|belo|horizonte|brasilia|salvador|bahia|recife|pernambuco|fortaleza|ceara|curitiba|parana|porto|alegre|santa|catarina|florianopolis|goiania|goias|manaus|amazonas|belem|para|vitoria|espirito|santo|campinas|interior|litoral|sul|norte|nordeste|sudeste|h|plus|\+)$/;
var PAIS3 = { usa: 'US', eua: 'US', uk: 'GB', bra: 'BR', esp: 'ES', fra: 'FR', ger: 'DE', deu: 'DE', ita: 'IT', por: 'PT', arg: 'AR', mex: 'MX', col: 'CO', chi: 'CL', tur: 'TR', pol: 'PL', rus: 'RU', jpn: 'JP', kor: 'KR', can: 'CA', aus: 'AU' };
var PERTO = ['US', 'AR', 'MX', 'CL', 'CO', 'PT', 'ES', 'GB', 'BO', 'UY'];
function chave(n) { return n.replace(/[^a-z0-9+&]/g, '') || n.replace(/[\s|:\-_.]+/g, ''); }

/* "BR | SporTV 2 FHD [Alt]" vira as chaves sportv2, sportv2tv... da mais exata para a mais solta */
function pistas(nome) {
  var n = simples(nome), pais = '', m = n.match(/^[\s|\[(:*#\-]*([a-z]{2,3})\s*[|\])::\-–]+\s*(?=\S)/); if (m && (m[1].length === 2 || PAIS3[m[1]])) { pais = PAIS3[m[1]] || m[1].toUpperCase(); n = n.slice(m[0].length); }
  n = n.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(QUALIDADE, ' ').replace(/[*#²³¹|]+/g, ' ').trim(); var l = [], p, w, k;
  function poe(t) { var c = chave(t); if (c.length > 1 && l.indexOf(c) < 0) l.push(c); }
  function familia(t) { poe(t); poe(t.replace(/^(tv|rede|canal|channel)\s+/, '')); poe(t.replace(/\s+(tv|channel|network|canal)$/, '')); if (!/\btv\b/.test(t)) { poe('tv ' + t); poe(t + ' tv'); } poe('rede ' + t); poe(t + ' channel'); poe('canal ' + t); if (/\band\b|\be\b/.test(t)) poe(t.replace(/\band\b|\be\b/g, '&')); if (/&/.test(t)) poe(t.replace(/&/g, ' and ')); }
  familia(n); poe(n + ' brazil'); poe(n + ' brasil'); familia(n.replace(/\b(brasil|brazil)\b/g, ' ').trim()); var exatas = l.length; w = n.split(/[\s\-–:.]+/).filter(Boolean);
  while (w.length > 1 && SOBRA.test(w[w.length - 1])) { w.pop(); p = w.join(' '); k = chave(p); if (k.length >= 3) familia(p); }
  k = (p || '').match(/^(.*[a-z])\d{1,2}$/); if (!p && (k = n.match(/^(.*[a-z]{3,})\s?\d{1,2}$/))) familia(k[1]);
  return { pais: pais, chaves: l, exatas: exatas };
}
function abrir(ix, t) { var m = t.match(/^((?:[A-Z]{2})*)(\d)(.*)$/); return { ps: m[1].match(/../g) || [], u: ix.b[+m[2]] + m[3] }; }
/* só aceita logo do mesmo país do canal, ou marca internacional sem dúvida: nome longo e o mesmo logo em vários países */
function procurar(ix, nome, paises, tvg) {
  var p = pistas(nome), ps = (p.pais ? [p.pais] : []).concat(paises || []), achou = [], t = simples(tvg).match(/^([^@]+)\.([a-z]{2})(@.*)?$/);
  function por(u) { if (u && achou.indexOf(u) < 0) achou.push(u); }
  function doPais(k, quais) { var v = ix.n[k]; if (!v) return; (Array.isArray(v) ? v : [v]).map(function (x) { return abrir(ix, x); }).forEach(function (e) { if (e.ps.some(function (x) { return quais.indexOf(x) >= 0; })) por(e.u); }); }
  if (t) doPais(chave(t[1]), [t[2].toUpperCase() === 'UK' ? 'GB' : t[2].toUpperCase()]);
  p.chaves.forEach(function (k) { doPais(k, ps.slice(0, 1)); }); if (!achou.length) p.chaves.forEach(function (k) { doPais(k, ps.slice(0, 14)); });
  /* canal pago do Brasil costuma ser marca de fora: vale a dos vizinhos, se a marca existe em mais de um país */
  if (!achou.length) p.chaves.slice(0, p.exatas).some(function (k) {
    var v = ix.n[k]; if (!v) return false; v = (Array.isArray(v) ? v : [v]).map(function (x) { return abrir(ix, x); });
    if (ps[0] === 'BR') v.forEach(function (e) { if ((e.ps.length > 1 || k.length >= 7) && e.ps.some(function (x) { return PERTO.indexOf(x) >= 0; })) por(e.u); });
    if (!achou.length && k.length >= 5 && (v[0].ps.length >= 3 || (v.length === 1 && k.length >= 7))) por(v[0].u); return achou.length;
  });
  return achou.slice(0, 4);
}

/* ---------- a mesma medida que o robô faz nos logos do site (scripts/recorte.py) ---------- */
function hexa(c) { return c.map(function (x) { x = Math.max(0, Math.min(255, Math.round(x))); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
function luz(c) { var l = [.2126, .7152, .0722], s = 0; for (var i = 0; i < 3; i++) { var x = c[i] / 255; s += l[i] * (x <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); } return s; }
function tom(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), h = 0; if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s: mx ? d / mx : 0, v: mx }; }
function corViva(px) {
  var soma = {}, melhor = null; px.forEach(function (c) { var t = tom(c), peso = t.s * t.v; if (peso < .18) return; var k = Math.floor(t.h / 20), x = soma[k] || (soma[k] = [0, 0, 0, 0]); x[0] += peso; x[1] += c[0] * peso; x[2] += c[1] * peso; x[3] += c[2] * peso; });
  Object.keys(soma).forEach(function (k) { if (!melhor || soma[k][0] > melhor[0]) melhor = soma[k]; }); return melhor && melhor[0] > px.length * .01 ? [melhor[1] / melhor[0], melhor[2] / melhor[0], melhor[3] / melhor[0]] : null;
}
function piso(px) {
  var cor = corViva(px), base = cor || [44, 17, 96], noite = [13, 7, 24], L = px.map(luz), h = tom(base).h; if (cor && h > 34 && h < 78) base = [88, 40, 190];
  function mistura(a, b, k) { return a.map(function (x, i) { return x * k + b[i] * (1 - k); }); }
  function destaque(f) { var l = luz(f), n = 0; L.forEach(function (x) { if ((Math.max(x, l) + .05) / (Math.min(x, l) + .05) >= 4) n++; }); return n / L.length; }
  function parte(t) { return L.filter(t).length / L.length; }
  var escuros = [.46, .34, .24, .15, .07].map(function (k) { return mistura(base, noite, k); }), claro = mistura(base, [250, 248, 255], .1), notas = escuros.map(destaque), bom = destaque(claro), i, max = Math.max.apply(null, notas);
  var sumido = parte(function (x) { return x < .012; }), apagado = parte(function (x) { return x > .82; });
  if (sumido > .05 && apagado < .02 && bom > .6) return { f: 2, k: hexa(claro) };
  for (i = 0; i < 5; i++) if (notas[i] >= .84) return { f: 0, k: hexa(escuros[i]) };
  if (bom >= .78 && bom > max + .06 && apagado < .04) return { f: 2, k: hexa(claro) };
  return { f: 0, k: hexa(escuros[notas.indexOf(max)]) };
}
function julgar(d, w, h) {
  var vis = [], borda = [], cheios = 0, x, y, i; function pt(x, y) { i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; }
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var c = pt(x, y); if (c[3] > 130) vis.push(c); if (!x || !y || x === w - 1 || y === h - 1) { borda.push(c); if (c[3] > 200) cheios++; } }
  if (vis.length < w * h * .004) return null;                                        /* imagem vazia */
  if (cheios < borda.length * .9) return piso(vis);
  var meio = [0, 1, 2].map(function (k) { return borda.map(function (c) { return c[k]; }).sort(function (a, b) { return a - b; })[borda.length >> 1]; });
  var lisa = borda.filter(function (c) { return Math.max(Math.abs(c[0] - meio[0]), Math.abs(c[1] - meio[1]), Math.abs(c[2] - meio[2])) < 20; }).length / borda.length;
  if (lisa >= .55) return { f: 2, k: hexa(meio) };
  return { f: 4, k: hexa(meio.map(function (v) { return v * .8; })) };
}
function carregar(u, comCors, ms) {
  return new Promise(function (ok, nao) { var i = new Image(), t = setTimeout(function () { i.src = ''; nao('demora'); }, ms || 9000); if (comCors) i.crossOrigin = 'anonymous'; i.referrerPolicy = 'no-referrer'; i.onload = function () { clearTimeout(t); if (i.naturalWidth > 7 || /\.svg/i.test(u)) ok(i); else nao('vazia'); }; i.onerror = function () { clearTimeout(t); nao('erro'); }; i.src = u; });
}
/* { ok: abriu?, f, k } ; f e k só vêm quando o servidor da imagem deixa medir. ok null = não deu para saber */
var vezWiki = Promise.resolve();
function ver(u) {
  if (!/\.wikimedia\.org\//.test(u)) return olhar(u);
  /* o Wikimedia recusa pedidos em rajada: um por vez, e quem falhou ganha mais uma chance */
  var r = vezWiki.then(function () { return olhar(u); }).then(function (x) { return x.ok === false ? esperar(2500).then(function () { return olhar(u); }).then(function (y) { return y.ok === false ? { ok: null, wiki: 1 } : y; }) : x; }); vezWiki = r.then(function () { return esperar(150); }); return r;
}
function esperar(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function olhar(u) {
  return carregar(u, true).then(function (i) {
    var lw = i.naturalWidth || 200, lh = i.naturalHeight || 120, e = Math.min(1, 72 / Math.max(lw, lh)), c = document.createElement('canvas'), w = c.width = Math.max(4, Math.round(lw * e)), h = c.height = Math.max(4, Math.round(lh * e)), x = c.getContext('2d'); x.drawImage(i, 0, 0, w, h);
    try { var r = julgar(x.getImageData(0, 0, w, h).data, w, h); return r ? { ok: true, f: r.f, k: r.k } : { ok: false }; } catch (e1) { return { ok: true }; }
  }, function (m) { if (m === 'vazia') return { ok: false }; if (m === 'demora') return { ok: null }; return carregar(u, false).then(function () { return { ok: true }; }, function (m2) { return { ok: m2 === 'demora' ? null : false }; }); });
}
raiz.AchaLogo = { procurar: procurar, pistas: pistas, ver: ver, julgar: julgar };
})(typeof window === 'undefined' ? module.exports : window);
