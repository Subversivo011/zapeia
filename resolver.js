/* Manda um magnet (ou só o hash) para a TorBox, espera ela baixar e devolve o link direto do arquivo.
   1. POST do magnet com a chave da pessoa   2. pergunta de tempos em tempos se ficou pronto   3. GET do link direto
   A TorBox recusa pedidos vindos do navegador, então eles passam pela ponte da pessoa (pasta ponte, versão 2 em diante).
   Com a ponte atualizada (rota createstream), transmitir() também pede o arquivo convertido para HLS, para os formatos que o navegador não abre.
   A chave é colada em On demand, Serviços. Nunca escrever uma chave neste arquivo, que é público. */
(function (raiz) {
'use strict';
var VIDEO = /\.(mp4|m4v|webm|mov|mkv|avi|ts)$/i;
var PASSAGEIROS = ['rede', 'demora', 'servidor', 'limite'];   /* erros que podem sumir sozinhos durante a espera */

function erro(tipo, detalhe) { var e = new Error(detalhe || tipo); e.tipo = tipo; return e; }
function esperar(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function formulario(campos) { var f = new FormData(); Object.keys(campos).forEach(function (k) { f.append(k, campos[k]); }); return f; }
function consulta(campos) { return '?' + Object.keys(campos).map(function (k) { return k + '=' + encodeURIComponent(campos[k]); }).join('&'); }

/* aceita o magnet inteiro ou só o hash, com 40 letras e números (hexadecimal) ou 32 (base32) */
function magnetDe(t) {
  t = String(t || '').trim();
  if (/^([0-9a-f]{40}|[a-z2-7]{32})$/i.test(t)) return 'magnet:?xt=urn:btih:' + t;
  return /^magnet:\?/i.test(t) && /[?&]xt(\.\d+)?=urn:(btih|btmh):[0-9a-z]+/i.test(t) ? t : '';
}

/* ---------- a ponte e a chave, as mesmas que a pessoa já ligou no app ---------- */
/* a da própria pessoa vem antes; sem ela, vale a que quem compartilhou decidiu dividir com a família */
function chaveGuardada() { var z = raiz.Zapeia, x = z && z.colecao('api').l.torbox; return x ? x.id : z && z.guardado.tbFam || ''; }
var conferida = {};
/* uma falha de rede não desliga nada: espera um pouco e confere a ponte mais uma vez */
function ponte() { return acharPonte().catch(function (e) { if (e.tipo !== 'ponteruim') throw e; return esperar(1500).then(acharPonte); }); }
/* devolve o endereço da ponte, depois de confirmar que ela está no ar e já sabe falar com a TorBox */
function acharPonte() {
  var g = raiz.Zapeia && raiz.Zapeia.guardado.ponte, u = g && g.u && g.s ? g.u + '/' + encodeURIComponent(g.s) : '';
  if (!u) return Promise.reject(erro('ponte')); if (conferida[u]) return Promise.resolve(u);
  return responder(u + '/ok', { cache: 'no-store', credentials: 'omit' }, 15000).then(function (r) {
    var v = r.texto.match(/^zapeia-ponte (\d+)/); if (!r.ok || !v) throw erro('ponteruim', r.texto.slice(0, 80)); if (+v[1] < 2) throw erro('ponteantiga'); conferida[u] = 1; return u;
  }, function () { throw erro('ponteruim'); });
}

/* ---------- um pedido, com a chave no cabeçalho e prazo para responder ---------- */
function responder(url, o, ms) {
  var corte = typeof AbortController === 'function' ? new AbortController() : null, t; if (corte) o.signal = corte.signal;
  var resposta = fetch(url, o).then(function (r) { return r.text().then(function (x) { return { ok: r.ok, status: r.status, texto: x }; }); });
  var prazo = new Promise(function (_, nao) { t = setTimeout(function () { nao(erro('demora')); if (corte) corte.abort(); }, ms); });
  return Promise.race([resposta, prazo]).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e.tipo ? e : erro('rede'); });
}
function pedir(metodo, rota, chave, campos) {
  var post = metodo === 'POST';
  return ponte().then(function (u) {
    return responder(u + '/torbox/' + rota + (post ? '' : consulta(campos)), { method: metodo, headers: { Accept: 'application/json', Authorization: 'Bearer ' + chave }, body: post ? formulario(campos) : undefined, cache: 'no-store', credentials: 'omit' }, 25000);
  }).then(conferir);
}
function conferir(r) {
  var d = null; try { d = JSON.parse(r.texto); } catch (e) {} if (!d && r.status === 404 && /^Rota/.test(r.texto)) throw erro('ponteconverte');   /* ponte antiga, que ainda não conhece este pedido */
  var codigo = d && typeof d.error === 'string' ? d.error : '', detalhe = d && typeof d.detail === 'string' ? d.detail : codigo;
  if (r.status >= 500 || codigo === 'AUTH_ERROR') throw erro('servidor', detalhe);   /* a TorBox não conseguiu conferir a chave agora: não quer dizer que ela esteja errada */
  if (r.status === 401 || /TOKEN|AUTH/i.test(codigo) || (r.status === 403 && !codigo)) throw erro('chave', detalhe);
  if (/^(MONTHLY|ACTIVE|COOLDOWN)_LIMIT$/.test(codigo)) throw erro('cota', detalhe);
  if (codigo === 'PLAN_RESTRICTED_FEATURE') throw erro('plano', detalhe);
  if (r.status === 429) throw erro('limite', detalhe);
  if (!r.ok || (d && d.success === false)) throw erro('recusou', detalhe || 'Erro ' + r.status);
  if (!d) throw erro('servidor', 'A resposta não é JSON');
  return d;
}

/* ---------- os três passos ---------- */
function enviar(chave, magnet) {
  return pedir('POST', 'createtorrent', chave, { magnet: magnet, allow_zip: 'false' }).then(function (d) { var t = d.data || {}; if (t.torrent_id) return t.torrent_id; throw erro(t.queued_id ? 'fila' : 'servidor'); });
}
function olhar(chave, id) {
  return pedir('GET', 'mylist', chave, { id: id, bypass_cache: true }).then(function (d) {
    var t = [].concat(d.data || [])[0] || {}, e = String(t.download_state || '');
    return { pronto: !!(t.download_finished && t.download_present), falhou: /^(error|failed)/i.test(e), progresso: Math.max(0, Math.min(1, +t.progress || 0)), estado: e, arquivos: (t.files || []).map(function (f) { return { id: f.id, nome: String(f.short_name || f.name || ''), tamanho: +f.size || 0 }; }) };
  });
}
function direto(chave, id, arquivo) {
  return pedir('GET', 'requestdl', chave, { torrent_id: id, file_id: arquivo.id }).then(function (d) { if (!/^https?:\/\//i.test(d.data || '')) throw erro('servidor'); return d.data; });
}
/* pelo nome; depois pelo episódio, como S01E02 ou 1x02; sem nenhum dos dois, o maior vídeo. Nunca troca um episódio por outro: só aceita no escuro se o pacote tiver um vídeo só */
function escolher(arquivos, nome, ep) {
  var vs = arquivos.filter(function (a) { return VIDEO.test(a.nome) && !/\bsample\b/i.test(a.nome); }).sort(function (a, b) { return b.tamanho - a.tamanho; }), x;
  if (nome) { nome = String(nome).split('/').pop().toLowerCase(); x = arquivos.filter(function (a) { return a.nome.split('/').pop().toLowerCase() === nome; })[0]; }
  if (!x && ep) x = vs.filter(function (a) { var m = a.nome.match(/s(\d{1,2})[ ._-]*e(\d{1,3})(?!\d)/i) || a.nome.match(/(?:^|\D)(\d{1,2})x(\d{2,3})(?!\d)/i); return m && +m[1] === +ep[0] && +m[2] === +ep[1]; })[0];
  return x || (nome || ep ? vs.length === 1 ? vs[0] : undefined : vs[0]);
}

/* origem: magnet ou hash. opcoes, todas com valor padrão:
     chave    token da pessoa (padrão: a que ela colou em Serviços)
     arquivo  nome do arquivo desejado, quando o pacote tem vários
     episodio [temporada, episódio], para achar o arquivo quando o nome não vem
     avanco   function (progresso de 0 a 1, estado)
     parar    function que devolve true para desistir
     prazo    espera máxima em ms (10 minutos)     pausa  primeiro intervalo entre perguntas (2 s, cresce até 10 s)
   Devolve uma Promise com { url, nome, tamanho, id, arquivo }. Nos erros, e.tipo diz o motivo; e.message traz o detalhe da TorBox */
function obter(origem, opcoes) {
  var o = opcoes || {}, chave = String(o.chave || chaveGuardada()).trim(), magnet = magnetDe(origem);
  var fim = Date.now() + (o.prazo || 600000), pausa = o.pausa || 2000, falhas = 0, id;
  if (!magnet) return Promise.reject(erro('origem'));
  if (!chave) return Promise.reject(erro('chave'));
  function seguir() { if (o.parar && o.parar()) throw erro('parou'); if (Date.now() > fim) throw erro('prazo'); }

  function perguntar() {
    seguir();
    return olhar(chave, id).then(function (x) { falhas = 0; return x; }, function (e) {
      if (PASSAGEIROS.indexOf(e.tipo) < 0 || ++falhas > 5) throw e; if (e.tipo === 'limite') pausa = 10000; return null;
    }).then(function (x) {
      if (x && x.falhou) throw erro('falhou', x.estado);
      if (x && o.avanco) o.avanco(x.pronto ? 1 : x.progresso, x.estado);
      if (x && x.pronto) return x.arquivos;
      var agora = pausa; pausa = Math.min(10000, pausa * 1.3); return esperar(agora).then(perguntar);
    });
  }

  return enviar(chave, magnet).then(function (n) { id = n; return perguntar(); }).then(function (arquivos) {
    seguir(); var a = escolher(arquivos, o.arquivo, o.episodio); if (!a) throw erro('semarquivo');
    return direto(chave, id, a).then(function (u) { return { url: u, nome: a.nome, tamanho: a.tamanho, id: id, arquivo: a.id }; });
  });
}
/* quais hashes a TorBox já tem prontos: devolve { hash: true }. Só pergunta, não põe nada na conta */
function prontos(hashes) {
  var chave = chaveGuardada(), tem = {}, l = hashes.slice(0, 240), partes = []; if (!chave) return Promise.reject(erro('chave')); while (l.length) partes.push(l.splice(0, 80));
  return Promise.all(partes.map(function (p) { return pedir('GET', 'checkcached', chave, { hash: p.join(','), format: 'object' }).then(function (d) { var x = d.data || {}; (Array.isArray(x) ? x.map(function (y) { return y.hash; }) : Object.keys(x)).forEach(function (h) { tem[String(h).toLowerCase()] = true; }); }); })).then(function () { return tem; });
}
/* pede à TorBox o mesmo arquivo convertido para HLS, que toca em qualquer navegador. Só no plano Pro dela.
   portugues: em arquivo com mais de um áudio, escolhe o em português */
function transmitir(id, arquivo, portugues, original) {
  var chave = chaveGuardada(); if (!chave) return Promise.reject(erro('chave'));
  function criar(audio) { return pedir('GET', 'createstream', chave, { id: id, file_id: arquivo, type: 'torrent', chosen_audio_index: audio }).then(function (d) { d = d.data || {}; if (!/^https:\/\//i.test(d.hls_url || '')) throw erro('servidor'); return d; }); }
  return criar(0).then(function (d) {
    var as = d.metadata && d.metadata.audios || [], i = -1; if (portugues || original) as.forEach(function (a, n) { var nosso = /^(pt|por|pob)\b/i.test(a.language || '') || /portugu/i.test((a.language_full || '') + ' ' + (a.title || '')); if (i < 0 && nosso === !original) i = n; });
    return i > 0 ? criar(i).catch(function () { return d; }) : d;
  }).then(function (d) { return d.hls_url; });
}
/* só confere se a chave vale, sem mudar nada na conta */
function testar(chave) { return pedir('GET', 'mylist', chave, { limit: 1 }).then(function () { return true; }); }

var AVISOS = {
  origem: 'Esse link não é um magnet nem um hash', chave: 'A chave da TorBox falta ou não vale mais', limite: 'Pedidos demais. Espere um pouco', rede: 'Não deu para falar com a TorBox', demora: 'A TorBox demorou a responder',
  servidor: 'A TorBox está com problema', recusou: 'A TorBox não aceitou este arquivo', fila: 'Entrou na fila da TorBox. Tente mais tarde', falhou: 'A TorBox não conseguiu baixar', prazo: 'Ainda está baixando. Tente de novo daqui a pouco',
  semarquivo: 'O vídeo não está neste pacote', ponte: 'A TorBox precisa da sua ponte ligada', ponteantiga: 'A sua ponte está na versão antiga. Atualize na Cloudflare', ponteruim: 'A ponte não respondeu', ponteconverte: 'Este formato precisa ser convertido, e a sua ponte está na versão antiga. Atualize na Cloudflare',
  plano: 'O seu plano da TorBox não libera isso', cota: 'A TorBox chegou ao limite de downloads do seu plano', parou: ''
};
function aviso(e) { var t = e && e.tipo; return t in AVISOS ? AVISOS[t] : 'Não deu certo'; }

raiz.Resolver = { obter: obter, prontos: prontos, transmitir: transmitir, testar: testar, magnetDe: magnetDe, aviso: aviso };
})(typeof window === 'undefined' ? global : window);
