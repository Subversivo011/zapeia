/* Liga a TV a um celular por QR Code. A TV sorteia um código e mostra; o celular lê e manda o que ela pediu.
   Os recados passam por servidores ntfy públicos, trancados com AES-GCM. A chave e o endereço do canal saem do código, que só existe na tela da TV: quem cuida do servidor não consegue ler. */
(function (raiz) {
'use strict';
var SERV = ['https://ntfy.envs.net', 'https://ntfy.adminforge.de', 'https://ntfy.sh'], LETRAS = '23456789ABCDEFGHJKMNPQRSTVWXYZ', VOLTAS = 120000, cr = raiz.crypto, canais = {};
/* o endereço do site vem daqui, nunca do recado: um QR falso não consegue mandar a pessoa para outro lugar */
var CHAVES = {
  mdb: ['MDBList', 'As notas vêm do MDBList, que é grátis. Entre nele, abra Preferences, desça até API Access e copie a chave.', 'https://mdblist.com/preferences/'],
  tmdb: ['TMDB', 'Entre no TMDB, abra Configurações, depois API, e copie a chave.', 'https://www.themoviedb.org/settings/api'],
  yt: ['YouTube', 'No Google Cloud, ative a YouTube Data API v3 e crie uma chave de API em Credenciais.', 'https://console.cloud.google.com/apis/library/youtube.googleapis.com'],
  omdb: ['OMDb', 'Escolha FREE, confirme o e-mail que chega e copie a chave.', 'https://www.omdbapi.com/apikey.aspx']
};
function b64(b) { var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
function de64(t) { var s = atob(t), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
function da() { return !!(cr && cr.subtle && raiz.EventSource && raiz.TextEncoder); }
function novo() { var r = '', b; while (r.length < 10) { b = cr.getRandomValues(new Uint8Array(1))[0]; if (b < 240) r += LETRAS[b % 30]; } return r; }
function ler(t) { t = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, 'Q').replace(/U/g, 'V'); return t.length === 10 && t.split('').every(function (l) { return LETRAS.indexOf(l) >= 0; }) ? t : ''; }
function escrever(c) { return c.slice(0, 5) + '-' + c.slice(5); }
/* as mesmas voltas lentas valem para o endereço e para a chave, para o endereço não entregar o código */
function canal(cod) {
  if (!canais[cod]) canais[cod] = cr.subtle.importKey('raw', new TextEncoder().encode(cod), { name: 'PBKDF2' }, false, ['deriveBits']).then(function (b) { return cr.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode('festiflix-ligar-tv'), iterations: VOLTAS, hash: 'SHA-256' }, b, 512); }).then(function (x) {
    x = new Uint8Array(x); var t = ''; for (var i = 0; i < 16; i++) t += ('0' + x[i].toString(16)).slice(-2);
    return cr.subtle.importKey('raw', x.slice(32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']).then(function (k) { return { t: 'fx' + t, k: k }; });
  });
  return canais[cod];
}
/* para: 'tv' ou 'cel' */
function mandar(cod, para, dados) {
  return canal(cod).then(function (c) {
    var iv = cr.getRandomValues(new Uint8Array(12)); dados.i = b64(cr.getRandomValues(new Uint8Array(6)));
    return cr.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: new TextEncoder().encode(para) }, c.k, new TextEncoder().encode(JSON.stringify(dados))).then(function (d) {
      var t = b64(iv) + '.' + b64(new Uint8Array(d)); if (t.length > 3900) throw new Error('grande');
      return new Promise(function (ok, erro) { var falta = SERV.length; SERV.forEach(function (s) { fetch(s + '/' + c.t + para, { method: 'POST', body: t, credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; ok(); }).catch(function () { if (!--falta) erro(new Error('rede')); }); }); });
    });
  });
}
function ouvir(cod, para, cb) {
  var fontes = [], fim = false, ja = {};
  canal(cod).then(function (c) {
    if (fim) return; SERV.forEach(function (s) {
      var e = new EventSource(s + '/' + c.t + para + '/sse?since=all'); fontes.push(e);
      e.onmessage = function (m) {
        var t; try { t = JSON.parse(m.data); if (t.event !== 'message') return; t = String(t.message).split('.'); } catch (x) { return; } if (t.length !== 2) return;
        Promise.resolve().then(function () { return cr.subtle.decrypt({ name: 'AES-GCM', iv: de64(t[0]), additionalData: new TextEncoder().encode(para) }, c.k, de64(t[1])); }).then(function (d) { var x = JSON.parse(new TextDecoder().decode(d)); if (fim || ja[x.i]) return; ja[x.i] = 1; cb(x); }).catch(function () {});
      };
    });
  });
  return function () { fim = true; fontes.forEach(function (e) { e.close(); }); };
}

/* ---------- a página que abre no celular ---------- */
var parar = null;
function telaCelular(v, c0, Z) {
  var esc = Z.esc, cod = ler(c0), g = Z.guardado, relogio = 0; if (parar) { parar(); parar = null; }
  function folha(h) { v.innerHTML = '<div class="ligartv"><button class="redondo" data-vai="config/aparelhos" aria-label="Voltar para Configurações">' + Z.risco('volta') + '</button>' + h + '</div>'; }
  function espera(t) { folha('<h1>Ligar uma TV</h1><p class="andac"><i class="roda"></i>' + t + '</p>'); }
  function pedirCodigo(aviso) {
    folha('<h1>Ligar uma TV</h1><p>Na TV, abra Configurações, TV e aparelhos, e depois Ligar com o celular. Digite aqui o código que aparece embaixo do QR Code.</p><form><input type="text" maxlength="14" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCDE-FGHJK" aria-label="Código da TV"><button class="botao forte" type="submit">Continuar</button></form><p class="errop" role="alert">' + (aviso || '') + '</p>');
    Z.$('form', v).onsubmit = function (e) { e.preventDefault(); cod = ler(Z.$('input', v).value); if (!cod) { Z.$('.errop', v).textContent = 'O código tem 10 letras e números.'; return; } falar(); };
  }
  function nossas() { var k = {}, l = Z.colecao('api').l; if (g.mdb) k.mdb = g.mdb; ['tmdb', 'yt', 'omdb'].forEach(function (s) { if (l[s]) k[s] = l[s].id; }); return k; }
  function confere() { return '<p class="confere">Código <b>' + escrever(cod) + '</b>. Só envie se for o mesmo que está na sua TV.</p>'; }
  function enviar(d, b) {
    b.disabled = true; b.textContent = 'Enviando';
    mandar(cod, 'tv', d).then(function () { espera('Enviado. Esperando a TV.'); clearTimeout(relogio); relogio = setTimeout(function () { acabou('Enviado. Confira na TV.'); }, 20000); }, function (e) { b.disabled = false; b.textContent = 'Enviar para a TV'; Z.$('.errop', v).textContent = e.message === 'grande' ? 'É texto demais para enviar assim. Importe aqui no celular e use a sincronização.' : 'Não foi. Confira a internet e tente de novo.'; });
  }
  function acabou(t, ruim) { clearTimeout(relogio); if (parar) { parar(); parar = null; } folha('<h1>' + (ruim ? 'A TV não aceitou' : 'Pronto') + '</h1><p>' + esc(t) + '</p>' + (ruim ? '<button class="botao forte outra">Tentar de novo</button>' : '')); var b = Z.$('.outra', v); if (b) b.onclick = function () { falar(); }; }
  function mostrar(p) {
    clearTimeout(relogio); var k = nossas(), s = p.t === 'chave' && CHAVES[p.s], h;
    if (p.t === 'fim') return acabou(String(p.m || 'A TV recebeu.'), !p.ok);
    if (p.t === 'tudo') {
      var tem = [], nomes = Object.keys(k).map(function (x) { return CHAVES[x][0]; }), fam = g.familia && !g.familia.dono && g.familia.s, pa = Z.perfilAtual(), eu = !!pa;
      if (eu) tem.push('Tudo do seu perfil: gatinho, favoritos, Stremio, Lista para ver e onde você parou'); if (g.nuvem) tem.push('Canais importados e addons, sempre iguais aos daqui'); if (fam) tem.push('A entrada no Fêstiflix da família'); if (nomes.length) tem.push(nomes.length > 1 ? 'As chaves de ' + nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : 'A chave do ' + nomes[0]);
      if (!tem.length) return folha('<h1>Este navegador está vazio</h1><p>Se você usa o Fêstiflix pelo ícone da tela de início, abra por lá: é onde ficam os seus canais e chaves.</p><ol><li>Abra o Fêstiflix pelo ícone.</li><li>Entre em Configurações, TV e aparelhos, e toque em Ligar uma TV.</li><li>Digite <b class="codn">' + escrever(cod) + '</b></li></ol>');
      folha('<h1>Levar para a TV</h1><p>Vai para a TV:</p><ul>' + tem.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' + (g.nuvem || fam || eu ? '' : '<p>Canais importados e addons só vão com a sincronização ligada, em Configurações, TV e aparelhos.</p>') + confere() + '<button class="botao forte vai">Enviar para a TV</button><p class="errop" role="alert"></p>');
      Z.$('.vai', v).onclick = function () { var d = { t: 'tudo', k: k }; if (g.nuvem) d.n = [g.nuvem.cod, g.nuvem.id]; if (fam) d.f = g.familia.s; if (!eu) return enviar(d, this); var b = this; if (b.disabled) return; b.disabled = true; b.textContent = 'Juntando tudo'; Z.noMaximo(Z.garantirCodigo(), 40000).then(function (c) { d.c = c; }, function () {}).then(function () { b.disabled = false; enviar(d, b); }); }; return;
    }
    if (s) h = '<h1>' + (p.s === 'mdb' ? 'Ligar as notas do Letterboxd' : 'Ligar o ' + s[0] + ' na TV') + '</h1>' + (k[p.s] ? '<p>Este celular já tem a chave.</p><button class="botao forte usa">Usar a chave daqui</button><p>Ou cole outra:</p>' : '<p>' + s[1] + ' Depois volte aqui e cole.</p><a class="botao leve" href="' + s[2] + '" target="_blank" rel="noopener">Abrir o ' + s[0] + '</a>');
    else h = '<h1>Escrever na TV</h1><p>' + esc(String(p.r || 'Texto').slice(0, 80)) + '</p>';
    folha(h + '<form>' + (p.g ? '<textarea rows="5" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Texto"></textarea>' : '<input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + (s ? 'Cole a chave' : '') + '" aria-label="' + esc(s ? 'Chave do ' + s[0] : String(p.r || 'Texto').slice(0, 80)) + '">') + confere() + '<button class="botao ' + (s && k[p.s] ? 'leve' : 'forte') + '" type="submit">Enviar para a TV</button></form><p class="errop" role="alert"></p>');
    if (Z.$('.usa', v)) Z.$('.usa', v).onclick = function () { enviar({ t: 'texto', x: k[p.s] }, this); };
    Z.$('form', v).onsubmit = function (e) { e.preventDefault(); var x = Z.$('input,textarea', v).value.trim(); if (!x) { Z.$('.errop', v).textContent = 'Falta escrever.'; return; } enviar({ t: 'texto', x: x }, Z.$('[type=submit]', v)); };
  }
  function falar() {
    if (!da()) return folha('<h1>Ligar uma TV</h1><p>Este navegador é antigo demais para isso. Tente pelo Safari ou pelo Chrome atualizados.</p>');
    espera('Falando com a TV.'); if (parar) parar(); parar = ouvir(cod, 'cel', function (p) { if (v.parentNode) mostrar(p); });
    clearTimeout(relogio); relogio = setTimeout(function () { if (parar) { parar(); parar = null; } pedirCodigo('A TV não respondeu. Veja se o QR Code ainda está aberto nela e se o código é este: ' + escrever(cod) + '.'); }, 20000);
  }
  if (cod) falar(); else pedirCodigo('');
}
raiz.Par = { da: da, novo: novo, ler: ler, escrever: escrever, mandar: mandar, ouvir: ouvir, telaCelular: telaCelular, CHAVES: CHAVES, SERV: SERV, sair: function () { if (parar) { parar(); parar = null; } } };
})(window);
