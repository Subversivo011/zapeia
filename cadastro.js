/* O cadastro de cada pessoa (nome, gatinho, aparência, favoritos e o que estava vendo) volta sozinho em outro aparelho.
   Quem reconhece a pessoa é algo que só ela tem: a conta do Stremio, a chave de um serviço ou o código dela. Disso saem, por PBKDF2, a chave que tranca o cadastro e o endereço dele. Nada é escrito na conta do Stremio.
   O recado trancado passa por servidores ntfy públicos, que guardam por 12 horas: é o que faz aparecer na hora. scripts/cadastros.py recolhe algumas vezes por dia e deixa em dados/cadastros, para sempre.
   Quem cuida dos servidores ou olha o repositório vê só letras embaralhadas. */
(function (raiz) {
'use strict';
var SERV = ['https://ntfy.sh', 'https://ntfy.adminforge.de', 'https://ntfy.hostux.net'], GERAL = 'festiflix-cadastros-1', VOLTAS = 200000, TETO = 3900, LETRAS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', cr = raiz.crypto, feitos = {};
function da() { return !!(cr && cr.subtle && raiz.TextEncoder && raiz.fetch); }
function bytes(t) { return new TextEncoder().encode(t); }
function hex(b) { b = new Uint8Array(b); var r = ''; for (var i = 0; i < b.length; i++) r += ('0' + b[i].toString(16)).slice(-2); return r; }
function b64(b) { b = new Uint8Array(b); var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
function de64(t) { var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function sha(t) { return cr.subtle.digest('SHA-256', bytes(t)); }
function novoCodigo() { var r = '', b; while (r.length < 12) { b = cr.getRandomValues(new Uint8Array(1))[0]; if (b < 240) r += LETRAS[b % 30]; } return r; }
/* w = a senha de gravação; o arquivo no site tem o nome embaralhado dela, então quem só lê o repositório não consegue gravar por cima */
function lugar(segredo) {
  if (!feitos[segredo]) feitos[segredo] = cr.subtle.importKey('raw', bytes(segredo), { name: 'PBKDF2' }, false, ['deriveBits']).then(function (k) { return cr.subtle.deriveBits({ name: 'PBKDF2', salt: bytes('festiflix-cadastro'), iterations: VOLTAS, hash: 'SHA-256' }, k, 256); }).then(function (x) {
    x = hex(x); return Promise.all([sha('w' + x), sha('k' + x), sha('t' + x)]);
  }).then(function (r) { var w = hex(r[0]); return Promise.all([sha(w), cr.subtle.importKey('raw', r[1], { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])]).then(function (y) { return { w: w, f: hex(y[0]), k: y[1], t: 'fxc' + hex(r[2]).slice(0, 32) }; }); });
  return feitos[segredo];
}
function trancar(l, d) { var iv = cr.getRandomValues(new Uint8Array(12)); return cr.subtle.encrypt({ name: 'AES-GCM', iv: iv }, l.k, bytes(JSON.stringify(d))).then(function (c) { return b64(iv) + '.' + b64(c); }); }
function abrir(l, t) { t = String(t).split('.'); if (t.length !== 2) return Promise.resolve(null); return Promise.resolve().then(function () { return cr.subtle.decrypt({ name: 'AES-GCM', iv: de64(t[0]) }, l.k, de64(t[1])); }).then(function (d) { return JSON.parse(new TextDecoder().decode(d)); }).catch(function () { return null; }); }
function espera(p, ms) { return new Promise(function (ok) { var t = setTimeout(function () { ok(null); }, ms); p.then(function (x) { clearTimeout(t); ok(x); }, function () { clearTimeout(t); ok(null); }); }); }
function mandar(topico, t) { return Promise.all(SERV.map(function (s) { return espera(fetch(s + '/' + topico, { method: 'POST', body: t, credentials: 'omit' }).then(function (r) { return r.ok; }), 9000); })).then(function (l) { return l.some(Boolean); }); }
/* o recado tem tamanho máximo: se não couber, os favoritos mais antigos ficam de fora */
function guardar(segredo, d) {
  return lugar(segredo).then(function (l) {
    return (function tenta(d) {
      return trancar(l, d).then(function (c) { var m = JSON.stringify({ v: 1, w: l.w, q: d.q, c: c }); if (m.length <= TETO) return Promise.all([mandar(GERAL, m), mandar(l.t, m)]).then(function (r) { return r[0]; }); var n = {}; Object.keys(d).forEach(function (k) { n[k] = d[k]; }); n.t = 1; if ((n.r || []).length) n.r = []; else if (n.k) { var y = {}; if ((n.k.b || []).length) { Object.keys(n.k).forEach(function (q) { y[q] = n.k[q]; }); y.b = []; n.k = y; } else if ((n.k.w || []).length > 2) { Object.keys(n.k).forEach(function (q) { y[q] = n.k[q]; }); y.w = y.w.slice(0, Math.floor(y.w.length / 2)); n.k = y; } else delete n.k; } else if ((n.f || []).length) n.f = n.f.slice(0, Math.floor(n.f.length * .8)); else return false; return tenta(n); });
    })(d);
  });
}
/* devolve {d: o cadastro mais novo, site: já está guardado para sempre} ou null */
function achar(segredo) {
  return lugar(segredo).then(function (l) {
    var site = espera(fetch('dados/cadastros/' + l.f + '.json', { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }), 9000).then(function (x) { return (x && x.l || []).map(function (y) { return [y[0], y[1], 1]; }); });
    var novos = SERV.map(function (s) { return espera(fetch(s + '/' + l.t + '/json?poll=1&since=all', { credentials: 'omit', cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }), 7000).then(function (x) { return String(x || '').split('\n').map(function (y) { try { y = JSON.parse(y); if (y.event !== 'message') return null; y = JSON.parse(y.message); return y.w === l.w && y.c ? [+y.q || 0, y.c, 0] : null; } catch (e) { return null; } }).filter(Boolean); }); });
    return Promise.all([site].concat(novos)).then(function (r) {
      var t = [].concat.apply([], r).sort(function (a, b) { return b[0] - a[0] || b[2] - a[2]; }), i = 0;
      return (function vai() { if (i >= t.length) return null; var x = t[i++]; return abrir(l, x[1]).then(function (d) { return d && d.i && d.n ? { d: d, site: t.some(function (y) { return y[2] && y[0] >= d.q; }) } : vai(); }); })();
    });
  });
}
/* ---------- a mala: tudo o que a pessoa cadastrou, só com o código dela ----------
   É maior que um recado, então vai apertada e em pedaços para um canal próprio. No canal geral fica só o aviso de onde buscar, para o robô guardar no site. */
var PEDACO = 3600, CABEM = 60;
function corrente(Tipo, b) { var f = new Tipo('deflate'), w = f.writable.getWriter(); w.write(b).catch(function () {}); w.close().catch(function () {}); return new Response(f.readable).arrayBuffer().then(function (x) { return new Uint8Array(x); }); }
function apertar(t) { var b = bytes(t), cru = function () { return [0, b]; }; if (!raiz.CompressionStream) return Promise.resolve(cru()); try { return corrente(raiz.CompressionStream, b).then(function (x) { return [1, x]; }, cru); } catch (e) { return Promise.resolve(cru()); } }
function soltar(b) { var z = b.subarray(1), t = function (x) { return new TextDecoder().decode(x); }; if (!b[0]) return Promise.resolve(t(z)); if (!raiz.DecompressionStream) return Promise.resolve().then(function () { return t(abrirDeflate(z.subarray(2))); }); return corrente(raiz.DecompressionStream, z).then(t, function () { return t(abrirDeflate(z.subarray(2))); }); }
/* TV e iPhone antigos não têm DecompressionStream: o formato deflate é aberto aqui mesmo */
function abrirDeflate(e) {
  var p = 0, bit = 0, n = 0, s = new Uint8Array(Math.max(1024, e.length * 5)), o = 0, fim, tipo, L = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], D = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORDEM = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function ler(q) { while (n < q) { if (p >= e.length) throw new Error('cortado'); bit |= e[p++] << n; n += 8; } var v = bit & ((1 << q) - 1); bit >>>= q; n -= q; return v; }
  function caber(q) { if (o + q <= s.length) return; var m = new Uint8Array(Math.max(s.length * 2, o + q)); m.set(s); s = m; }
  function arvore(c) { var q = new Uint16Array(16), de = new Uint16Array(16), y = new Uint16Array(c.length), i; for (i = 0; i < c.length; i++) q[c[i]]++; q[0] = 0; for (i = 1; i < 16; i++) de[i] = de[i - 1] + q[i - 1]; for (i = 0; i < c.length; i++) if (c[i]) y[de[c[i]]++] = i; return { q: q, y: y }; }
  function letra(a) { var c = 0, pr = 0, i = 0, l, q; for (l = 1; l < 16; l++) { c |= ler(1); q = a.q[l]; if (c - q < pr) return a.y[i + c - pr]; i += q; pr = (pr + q) << 1; c <<= 1; } throw new Error('estragado'); }
  do {
    fim = ler(1); tipo = ler(2); var lit, dis, c, i, q, v, tam, longe;
    if (!tipo) { bit = 0; n = 0; tam = e[p] | (e[p + 1] << 8); p += 4; if (p + tam > e.length) throw new Error('cortado'); caber(tam); s.set(e.subarray(p, p + tam), o); o += tam; p += tam; continue; } if (tipo === 3) throw new Error('estragado');
    if (tipo === 1) { c = []; for (i = 0; i < 288; i++) c.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lit = arvore(c); c = []; for (i = 0; i < 30; i++) c.push(5); dis = arvore(c); }
    else { var nl = ler(5) + 257, nd = ler(5) + 1, nc = ler(4) + 4, a; c = []; for (i = 0; i < 19; i++) c.push(0); for (i = 0; i < nc; i++) c[ORDEM[i]] = ler(3); a = arvore(c); c = []; while (c.length < nl + nd) { v = letra(a); if (v < 16) c.push(v); else { q = v === 16 ? c[c.length - 1] : 0; i = v === 16 ? 3 + ler(2) : v === 17 ? 3 + ler(3) : 11 + ler(7); while (i--) c.push(q); } } lit = arvore(c.slice(0, nl)); dis = arvore(c.slice(nl, nl + nd)); }
    for (;;) { v = letra(lit); if (v === 256) break; if (v < 256) { caber(1); s[o++] = v; continue; } v -= 257; if (v > 28) throw new Error('estragado'); tam = L[v] + ler(LX[v]); v = letra(dis); if (v > 29) throw new Error('estragado'); longe = D[v] + ler(DX[v]); if (longe > o) throw new Error('estragado'); caber(tam); while (tam--) { s[o] = s[o - longe]; o++; } }
  } while (!fim);
  return s.subarray(0, o);
}
function b64m(b) { var r = '', i; for (i = 0; i < b.length; i += 0x8000) r += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(r); }
/* um servidor recusa quando chegam recados demais: espera e tenta de novo */
function insistir(s, topico, t, vezes) { return espera(fetch(s + '/' + topico, { method: 'POST', body: t, credentials: 'omit' }).then(function (r) { return r.ok ? 1 : r.status === 429 ? 2 : 0; }), 12000).then(function (r) { if (r === 1) return true; if (!vezes) return false; return new Promise(function (ok) { setTimeout(ok, r === 2 ? 6000 : 1200); }).then(function () { return insistir(s, topico, t, vezes - 1); }); }); }
function emFila(l, quantos, fazer) { return new Promise(function (ok) { var i = 0, n = 0, bem = true; if (!l.length) return ok(true); function mais() { if (i >= l.length || !bem) return; fazer(l[i++]).then(function (r) { if (!r) { if (bem) { bem = false; ok(false); } return; } if (++n === l.length) ok(bem); else mais(); }); } while (quantos--) mais(); }); }
/* d.q = quando. Devolve se pelo menos um servidor ficou com tudo; 'grande' se não cabe */
function guardarTudo(segredo, d) {
  return Promise.all([lugar(segredo + '|mala'), apertar(JSON.stringify(d))]).then(function (r) {
    var l = r[0], m = new Uint8Array(r[1][1].length + 1), iv = cr.getRandomValues(new Uint8Array(12)); m[0] = r[1][0]; m.set(r[1][1], 1);
    return cr.subtle.encrypt({ name: 'AES-GCM', iv: iv }, l.k, m).then(function (x) {
      var t = b64(iv) + '.' + b64m(new Uint8Array(x)), ps = [], i; if (t.length > PEDACO * CABEM) return 'grande'; for (i = 0; i < t.length; i += PEDACO) ps.push(t.slice(i, i + PEDACO));
      var aviso = JSON.stringify({ v: 2, w: l.w, q: d.q, n: ps.length, t: l.t });
      return Promise.all(SERV.map(function (s) { return emFila(ps.map(function (c, i) { return JSON.stringify({ v: 2, w: l.w, q: d.q, i: i, n: ps.length, c: c }); }), 3, function (m) { return insistir(s, l.t, m, 4); }).then(function (ok) { return ok && insistir(s, GERAL, aviso, 2); }); })).then(function (l) { return l.some(Boolean); });
    });
  });
}
/* andou(de 0 a 1): cada lugar que respondeu */
function acharTudo(segredo, andou) {
  return lugar(segredo + '|mala').then(function (l) {
    var falta = SERV.length + 1, feito = 0; function conta(p) { return p.then(function (x) { feito++; if (andou) andou(feito / falta); return x; }); }
    var site = conta(espera(fetch('dados/cadastros/' + l.f + '.json', { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }), 15000).then(function (x) { return (x && x.l || []).map(function (y) { return [y[0], y[1], 1]; }); }));
    var novos = SERV.map(function (s) {
      return conta(espera(fetch(s + '/' + l.t + '/json?poll=1&since=all', { credentials: 'omit', cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }), 15000)).then(function (x) {
        var por = {}; String(x || '').split('\n').forEach(function (y) { try { y = JSON.parse(y); if (y.event !== 'message') return; y = JSON.parse(y.message); if (y.v !== 2 || y.w !== l.w || !(y.n > 0 && y.n <= CABEM) || !(y.i >= 0 && y.i < y.n) || typeof y.c !== 'string') return; var k = y.q + '/' + y.n; (por[k] = por[k] || { q: y.q, n: y.n, p: [] }).p[y.i] = y.c; } catch (e) {} });
        return Object.keys(por).map(function (k) { var g = por[k], i; for (i = 0; i < g.n; i++) if (!g.p[i]) return null; return [g.q, g.p.join(''), 0]; }).filter(Boolean);
      });
    });
    return Promise.all([site].concat(novos)).then(function (r) {
      var t = [].concat.apply([], r).sort(function (a, b) { return b[0] - a[0] || b[2] - a[2]; }), i = 0;
      return (function vai() {
        if (i >= t.length) return null; var x = t[i++], c = String(x[1]).split('.');
        return Promise.resolve().then(function () { return cr.subtle.decrypt({ name: 'AES-GCM', iv: de64(c[0]) }, l.k, de64(c[1])); }).then(function (b) { return soltar(new Uint8Array(b)); }).then(function (y) { var d = JSON.parse(y); return { d: d, site: t.some(function (z) { return z[2] && z[0] >= d.q; }) }; }).catch(vai);
      })();
    });
  });
}
raiz.Cadastro = { da: da, novoCodigo: novoCodigo, guardar: guardar, achar: achar, guardarTudo: guardarTudo, acharTudo: acharTudo, abrirDeflate: abrirDeflate, lugar: lugar };
})(window);
