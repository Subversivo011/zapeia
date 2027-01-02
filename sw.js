/* Deixa o app abrir na hora: a casca vem do aparelho e se atualiza por trás. O vídeo nunca passa por aqui. */
var CASCA = 'zapeia-casca-83', LOGOS = 'zapeia-logos-4';
var ARQUIVOS = ['./', 'app.css', 'visual.css', 'celular.css', 'claro.css', 'm3u.js', 'app.js', 'hls.min.js', 'fontes/redhat.woff2', 'fontes/onest.woff2', 'icones/icone.svg', 'icones/marca.svg', 'icones/icone-512.png', 'icones/abertura.js', 'icones/abertura.m4a', 'manifest.webmanifest'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CASCA).then(function (c) { return c.addAll(ARQUIVOS.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CASCA && k !== LOGOS; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function guardar(nome, req, res) { if (res && res.ok) { var copia = res.clone(); caches.open(nome).then(function (c) { c.put(req, copia); }); } return res; }
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(logos|bandeiras)\//.test(u.pathname)) return e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (n) { return guardar(LOGOS, e.request, n); }); }));
  if (/\.m3u$/.test(u.pathname)) return;
  /* lista de canais: tenta a nova; se a internet demorar, usa a guardada */
  /* quem puxou a tela para atualizar quer a lista nova de verdade, não a guardada */
  if (/\/dados\//.test(u.pathname) && e.request.cache === 'no-cache') return e.respondWith(fetch(e.request).then(function (n) { return guardar(CASCA, e.request.url, n); }));
  if (/\/dados\//.test(u.pathname)) return e.respondWith(new Promise(function (ok, erro) {
    var pronto = false, da = function (r) { if (r && !pronto) { pronto = true; ok(r); } };
    var t = setTimeout(function () { caches.match(e.request).then(da); }, 1800);
    fetch(e.request, { cache: 'no-cache' }).then(function (n) { clearTimeout(t); da(guardar(CASCA, e.request, n)); }, function (x) { clearTimeout(t); caches.match(e.request).then(function (r) { if (r) da(r); else erro(x); }); });
  }));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) { var rede = fetch(e.request, { cache: 'no-cache' }).then(function (n) { return guardar(CASCA, e.request, n); }); if (r) { rede.catch(function () {}); return r; } return rede; }));
});
