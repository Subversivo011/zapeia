/* Boas-vindas: mostra como mexer no Fêstiflix, como instalar no iPhone, no Android e no computador e como abrir em cada marca de TV.
   Uma sala escura e um aparelho só, que é a luz do lugar e muda de forma a cada passo. O triângulo vermelho do logo aponta onde tocar.
   Abre uma vez em cada aparelho e fica em Configurações, Ajuda. Carregado pelo app.js só quando precisa. */
(function () {
'use strict';
var Z = window.Zapeia, $ = Z.$, $$ = Z.$$, esc = Z.esc, UA = navigator.userAgent, doc = document.documentElement;
var ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), android = /Android/.test(UA) && !Z.naTV, toque = ios || android;
/* dentro do Instagram, do Chrome e de outros, o caminho do iPhone é abrir no Safari */
var safari = ios && /Safari\//.test(UA) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\/|YaBrowser|Instagram|FBA[NV]/.test(UA);
var noApp = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode:standalone)').matches) || !!window.FestiflixPC, calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var endereco = (location.host + location.pathname).replace(/\/(index\.html)?$/, ''), link = location.href.split('#')[0];
var el = null, passos = [], n = 0, marca = '', sistema = '', canais = [], filmes = [], vez = 0, relogio = 0, focoAntes = null, aoFim = null, manual = false, instalado = false, baixou = '', so = '';

/* ---------- as TVs: o que fazer depende do sistema, e a mesma marca pode ter mais de um ---------- */
var FAVORITO = 'Guarde nos favoritos para abrir rápido da próxima vez.';
var SISTEMAS = {
  samsung: ['', ['Aperte a casinha no controle e abra o app <b>Internet</b>.', 'Digite o endereço e aperte OK.', FAVORITO]],
  lg: ['', ['Aperte a casinha no controle e abra o <b>Navegador da web</b>.', 'Digite o endereço e aperte OK.', FAVORITO]],
  google: ['Google TV', ['Abra a <b>Google Play Store</b> na TV.', 'Procure por <b>TV Bro</b>, um navegador grátis feito para TV, e instale.', 'Abra o TV Bro e digite o endereço.', FAVORITO]],
  roku: ['Roku', null], apple: ['', null],
  vidaa: ['VIDAA', ['Na tela inicial da TV, abra o app <b>Navegador</b>.', 'Digite o endereço e aperte OK.', FAVORITO]],
  fire: ['', ['Na busca do Fire TV, procure por <b>Silk Browser</b>, o navegador da Amazon, e instale.', 'Abra o Silk e digite o endereço.', FAVORITO]],
  outra: ['Nenhum desses', ['Procure entre os apps da TV um chamado <b>Navegador</b>, <b>Internet</b> ou <b>Browser</b>.', 'Digite o endereço e aperte OK.', 'Não achou? Dá para mandar do celular, como está abaixo.']]
};
var MARCAS = [['Samsung', 'samsung'], ['LG', 'lg'], ['TCL', 'google,roku,outra'], ['Philips', 'google,roku,outra'], ['Sony', 'google'], ['Philco', 'google,roku,outra'], ['AOC', 'roku,google,outra'], ['Hisense', 'vidaa,google,outra'], ['Toshiba', 'vidaa,google,outra'], ['Semp', 'roku,google,outra'], ['Multi', 'roku,google,outra'], ['Britânia', 'roku,google,outra'],
  ['Fire TV', 'fire'], ['Roku', 'roku'], ['Google TV', 'google'], ['Apple TV', 'apple'], ['Outra TV', 'outra']];

/* ---------- desenhos ---------- */
function ic(d, cheio) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cheio ? ' class="cheio"' : '') + '><path d="' + d + '"/></svg>'; }
var CASA = 'M4 11.2 12 4l8 7.2V20h-5.4v-5.6H9.4V20H4z', LOSANGO = 'M12 4.2 21.6 12 12 19.8 2.4 12z', TELA = 'M4 5h16v11H4zM9 19.500h6', CLAQUETE = 'M4 9.500h16V20H4zM4 9.500 5 5l15-1.500.500 3z', ESTRELA = 'm12 4.300 2.400 5 5.400.700-4 3.800 1 5.400-4.800-2.600-4.800 2.600 1-5.400-4-3.800 5.400-.700z',
  PLAY = 'M8 5.500v13l11-6.500z', DIVIDIR = 'M12 14V3.500M8.500 7 12 3.500 15.500 7M7 10.500H5V20.500h14v-10h-2', MAISQ = 'M5 5h14v14H5zM12 9v6M9 12h6', VOLTA = 'm14.500 5-7 7 7 7', VAI = 'm9.500 5 7 7-7 7', COPIAR = 'M9 9h11v11H9zM5 15H4V4h11v1', BAIXA = 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14', FEITO = 'm5 12.500 4.500 4.500L19 7.500';
function pontos(deitado) { return '<svg viewBox="0 0 24 24" aria-hidden="true" class="cheio"><circle cx="' + (deitado ? 5 : 12) + '" cy="' + (deitado ? 12 : 5) + '" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="' + (deitado ? 19 : 12) + '" cy="' + (deitado ? 12 : 19) + '" r="1.900"/></svg>'; }
function logo(c) { return c ? '<img src="logos/' + c.l + '.webp" alt="" decoding="async">' : ''; }
function barraMenu(q) { return '<div class="d-menu">' + [CASA, LOSANGO, TELA, CLAQUETE, ESTRELA].map(function (d, i) { return '<i class="' + (i === 2 ? 'meio' : i === q ? 'aqui' : '') + '">' + ic(d) + '</i>'; }).join('') + '</div>'; }
function azulejos(k) { return canais.slice(0, 8).map(function (c, i) { return '<span class="d-canal' + (i === k ? ' alvo' : '') + '">' + logo(c) + (i === k ? '<u>' + ic(ESTRELA, true) + '</u>' : '') + '</span>'; }).join(''); }
function poster(m) { return '<span class="d-poster"' + (m ? ' style="background-image:url(' + esc(m.p) + ')"' : '') + '></span>'; }
function grade(nova) { var h = ''; for (var i = 0; i < 15; i++) h += '<i></i>'; return '<div class="d-grade">' + h + '<i class="' + nova + '"><img src="icones/icone-180.png" alt=""></i></div>'; }
var MARCA = '<img class="d-marca" src="icones/marca.svg" alt=""><svg class="d-nome"><use href="#nomefe" xlink:href="#nomefe"/></svg>';

/* ---------- as cenas. Cada linha do roteiro: [estado, quanto dura, onde o triângulo vai (x, y), 1 = toca, 2 = segura, cor da luz, item da lista que acende] ---------- */
var CENAS = {
  vivo: { m: 'fone', h: function () { return '<b class="d-h">Ao vivo</b><div class="d-canais">' + azulejos() + '</div>' + barraMenu(0) + '<div class="d-abre"><div class="d-sinal"></div>' + logo(canais[2]) + '<b>' + esc((canais[2] || {}).n || '') + '</b><small>Ao vivo agora</small>' + [3, 4, 5].map(function (i) { return '<span>' + logo(canais[i]) + '<i></i></span>'; }).join('') + '</div>'; },
    r: [['0', 1100, 100, 330, 0, '#8b45ff'], ['0', 1000, 52, 172, 1], ['1', 3400, 100, 330, 0, '#a873ff']] },
  zap: { m: 'deita', h: function () { return '<div class="d-tira">' + [0, 1, 2, 3].map(function (i) { return '<div class="d-zap z' + i + '"><em>' + [1, 3, 4, 5][i] + '</em>' + logo(canais[i + 1]) + '</div>'; }).join('') + '</div>'; },
    r: [['0', 1000, 212, 158, 0, '#8b45ff'], ['1', 1100, 212, 54, 3, '#2f74ff'], ['1', 700, 212, 158], ['2', 1100, 212, 54, 3, '#ff4f8b'], ['2', 700, 212, 158], ['3', 1500, 212, 54, 3, '#1fb89a'], ['3', 500, 212, 158]] },
  cinema: { m: 'fone', h: function () {
      return '<div class="d-heroi" style="background-image:url(' + esc((filmes[0] || {}).f || '') + ')"></div><div class="d-posters">' + [1, 2, 3, 4, 5, 6].map(function (i) { return poster(filmes[i]); }).join('') + '</div>' + barraMenu(3) +
        '<div class="d-ficha">' + poster(filmes[2]) + '<b>' + esc((filmes[2] || {}).n || '') + '</b><span class="d-bt">' + ic(PLAY, true) + 'Assistir</span><div class="d-ops"><strong>Toca aqui</strong><span>' + ic(PLAY, true) + '<i></i></span><span>' + ic(PLAY, true) + '<i></i></span><span>' + ic(PLAY, true) + '<i></i></span></div></div><div class="d-filme" style="background-image:url(' + esc((filmes[2] || {}).f || '') + ')"><u></u></div>'; },
    r: [['0', 1100, 100, 372, 0, '#8b45ff'], ['0', 1000, 98, 244, 1], ['1', 900, 100, 372], ['1', 900, 98, 256, 1], ['2', 900, 130, 372], ['2', 900, 60, 262, 1], ['3', 3000, 100, 372, 0, '#e2a25a']] },
  lista: { m: 'fone', h: function () { return '<b class="d-h">Canais</b><div class="d-canais">' + azulejos(3) + '</div>' + barraMenu(1) + '<span class="d-voa">' + ic(ESTRELA, true) + '</span>'; },
    r: [['0', 1000, 100, 340, 0, '#8b45ff'], ['0', 1700, 146, 172, 2], ['1', 900, 146, 172, 0, '#b14dff'], ['2', 2200, 100, 300]] },
  iphone: { m: 'fone', h: function () {
      return '<div class="d-site">' + MARCA + '</div><div class="d-safari"><i>' + ic(VOLTA) + '</i><span>' + esc(location.host.replace(/^www\./, '')) + '</span><i class="d-pt">' + pontos(true) + '</i></div><div class="d-balao"><span>' + ic(DIVIDIR) + 'Compartilhar</span><span><i></i></span><span><i></i></span></div>' +
        '<div class="d-folha"><strong>Fêstiflix</strong><span>' + ic(COPIAR) + '<i></i></span><span class="forte">' + ic(MAISQ) + 'Adicionar à Tela de Início</span><span>' + ic(ESTRELA) + '<i></i></span></div><div class="d-inicio">' + grade('novo') + '</div>'; },
    r: [['0', 1300, 100, 210, 0, '#8b45ff', 0], ['0', 800, 172, 398, 1, '', 0], ['1', 700, 150, 330, 0, '', 0], ['1', 800, 110, 290, 1, '', 0], ['2', 900, 130, 392, 0, '', 1], ['2', 900, 100, 340, 1, '', 1], ['3', 3000, 62, 300, 0, '#b14dff', 2]] },
  android: { m: 'fone', h: function () {
      return '<div class="d-site">' + MARCA + '</div><div class="d-chrome"><span>' + esc(location.host) + '</span><i class="d-pt">' + pontos() + '</i></div><div class="d-balao alto"><span><i></i></span><span class="forte">' + ic(BAIXA) + 'Instalar app</span><span><i></i></span></div><div class="d-inicio">' + grade('novo') + '</div>'; },
    r: [['0', 1300, 100, 210, 0, '#8b45ff', 0], ['0', 800, 180, 36, 1, '', 0], ['1', 800, 150, 180, 0, '', 1], ['1', 900, 110, 104, 1, '', 1], ['2', 3000, 62, 300, 0, '#b14dff', 2]] },
  pc: { m: 'tv', h: function () {
      return '<div class="d-pasta"><img src="icones/icone-180.png" alt=""><em>Fêstiflix</em></div><div class="d-janela d-nav"><div class="d-faixa"><i></i><i></i><i></i><span>' + esc(endereco) + '</span></div>' + MARCA + '<span class="d-bt">' + ic(BAIXA) + 'Baixar</span><div class="d-desce"><img src="icones/icone-180.png" alt=""><span><b>Fêstiflix</b><u></u></span></div></div>' +
        '<div class="d-janela d-prog"><div class="d-faixa"><em>Fêstiflix</em><i></i><i></i><i></i></div><div class="d-lado">' + [CASA, CLAQUETE, LOSANGO, ESTRELA].map(function (d, i) { return '<i' + (i ? '' : ' class="aqui"') + '>' + ic(d) + '</i>'; }).join('') + '</div><div class="d-palco"><div class="d-sinal"></div><b>Ao vivo</b><span class="d-bt">' + ic(PLAY, true) + 'Assistir</span></div><div class="d-fila">' + canais.slice(0, 5).map(function (c) { return '<span class="d-canal">' + logo(c) + '</span>'; }).join('') + '</div></div>'; },
    r: [['0', 1200, 330, 226, 0, '#8b45ff'], ['0', 900, 227, 186, 1], ['1', 2100, 330, 226], ['2', 1000, 120, 150], ['2', 900, 52, 60, 1, '#b14dff'], ['3', 3400, 330, 226, 0, '#a873ff']] },
  tv: { m: 'tv', h: function () {
      return '<div class="d-lado">' + [CASA, CLAQUETE, LOSANGO, ESTRELA].map(function (d, i) { return '<i' + (i ? '' : ' class="aqui"') + '>' + ic(d) + '</i>'; }).join('') + '</div><div class="d-palco"><div class="d-sinal"></div><b>Ao vivo</b><span class="d-bt">' + ic(PLAY, true) + 'Assistir</span></div><div class="d-fila">' + canais.slice(0, 5).map(function (c) { return '<span class="d-canal">' + logo(c) + '</span>'; }).join('') + '<u></u></div>' +
        '<div class="d-navega"><span><em>' + esc(endereco) + '</em></span>' + MARCA + '</div>'; },
    r: [['0', 1300, 0, 0, 9, '#8b45ff'], ['1', 1100, 0, 0, 9], ['2', 1100, 0, 0, 9], ['3', 1500, 0, 0, 9, '#a873ff']] },
  controle: { m: 'controle', h: function () { return '<div class="d-anel">' + ['m7 14 5-5 5 5', 'm10 7 5 5-5 5', 'm7 10 5 5 5-5', 'm14 7-5 5 5 5'].map(function (d, i) { return '<i class="s' + i + '">' + ic(d) + '</i>'; }).join('') + '<b>OK</b></div><i class="d-tecla volta">' + ic('M9 7 4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2') + '</i><i class="d-tecla casa">' + ic(CASA) + '</i><i class="d-fio"></i><i class="d-fio"></i>'; },
    r: [['0', 900, 52, 62, 1, '#8b45ff', 0], ['0', 900, 86, 96, 1, '', 0], ['0', 900, 52, 130, 1, '', 0], ['1', 2000, 52, 98, 1, '#b14dff', 1], ['2', 2000, 26, 204, 1, '#4f6dff', 2]] }
};

/* ---------- os passos ---------- */
function li(l) { return '<ol class="b-lista">' + l.map(function (x) { return '<li><span>' + x + '</span></li>'; }).join('') + '</ol>'; }
var PASSOS = {
  vivo: { c: 'vivo', t: toque ? 'Toque no canal e assista' : 'Clique no canal e assista', p: toque ? 'O Início mostra o que está passando agora. Em Canais ficam todos, separados por categoria.' : 'O Início mostra o que está passando agora. Em Brasil e Mundo ficam todos os canais, separados por categoria.' },
  zap: { c: 'zap', t: toque ? 'Troque de canal com o dedo' : 'Troque de canal com as setas', p: toque ? 'O botão roxo do meio é o Modo TV. Deslize para cima ou para baixo e o canal muda.' : 'O canal abre em tela cheia. As setas para cima e para baixo trocam de canal, e Enter mostra a lista.' },
  cinema: { c: 'cinema', t: 'Escolha um filme ou uma série', p: 'Em On demand, abra um título, ' + (toque ? 'toque' : 'clique') + ' em Assistir e depois em uma das opções da lista.' },
  lista: { c: 'lista', t: toque ? 'Segure para guardar' : 'Guarde seus canais', p: toque ? 'Segure o dedo em um canal e ele vai para Minha lista. Para tirar, segure de novo.' : 'Clique com o botão direito em um canal e ele vai para Favoritos. Para tirar, clique de novo.' },
  tv: { c: 'tv', t: 'Leve para a TV', p: 'Escolha a marca da sua TV para ver o passo a passo.', x: function () { return '<div class="b-marcas">' + MARCAS.map(function (m, i) { return '<button data-b="marca" data-k="' + i + '">' + m[0] + '</button>'; }).join('') + '</div>'; } },
  instalar: {},
  controle: { c: 'controle', t: 'É só usar o controle', p: '', x: function () { return '<ul class="b-lista">' + [['M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', 'As <b>setas</b> andam pela tela.'], ['M12 5.500a6.500 6.500 0 1 0 .01 0', '<b>OK</b> abre o que está marcado. Em um canal, segure OK para guardar nos favoritos.'], ['M9 7 4.500 11.500 9 16M5 11.500h9a5 5 0 0 1 0 10h-2', '<b>Voltar</b> sai do vídeo e volta uma tela.']].map(function (x) { return '<li><em>' + ic(x[0]) + '</em><span>' + x[1] + '</span></li>'; }).join('') + '</ul>'; } }
};
function passoInstalar() {
  if (ios && !safari) return { c: 'iphone', t: 'Abra no Safari', p: 'No iPhone, é pelo Safari que o Fêstiflix funciona melhor e vai para a Tela de Início.', x: function () { return li(['Copie o link e cole no Safari.', 'No Safari, toque em ' + pontos(true) + ' e em <b>Compartilhar</b>.', 'Escolha <b>Adicionar à Tela de Início</b>.']) + '<button class="botao forte b-acao" data-b="copiar">' + ic(COPIAR) + 'Copiar o link</button>'; } };
  if (ios) return { c: 'iphone', t: 'Coloque na Tela de Início', p: 'Ele abre em tela cheia, como um aplicativo. Faça isso primeiro: o ícone começa do zero, sem o que você já fez no Safari.', x: function () { return li(['Toque em ' + pontos(true) + ' e depois em ' + ic(DIVIDIR) + ' <b>Compartilhar</b>. Em alguns aparelhos, Compartilhar já fica na barra.', 'Escolha <b>Adicionar à Tela de Início</b>.', 'Toque em <b>Adicionar</b> e abra pelo ícone.']); } };
  if (Z.pc && !instalado) return passoPC();
  var cel = android;
  return { c: 'android', t: instalado ? 'Instalado' : cel ? 'Instale o aplicativo' : 'Instale no computador', p: instalado ? 'Agora é só abrir pelo ícone do Fêstiflix.' : cel ? 'Ele abre em tela cheia e fica junto dos seus outros aplicativos.' : 'Ele ganha um ícone e abre em uma janela só dele.', x: function () {
    if (instalado) return ''; return '<button class="botao forte b-acao" data-b="instalar">' + ic(BAIXA) + 'Instalar o app</button>' + (manual ? li(cel ? ['Toque em ' + pontos() + ' no canto do navegador.', 'Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.', 'Confirme e abra pelo ícone.'] : ['Abra o menu ' + pontos() + ' do navegador.', 'Escolha <b>Instalar Fêstiflix</b>. No Chrome, fica em Transmitir, salvar e compartilhar.', 'Confirme e abra pelo ícone.']) : ''); } };
}
/* Windows e Mac: o programa de pc/. Sem a assinatura paga da Microsoft e da Apple, os dois avisam antes de abrir, e é melhor a pessoa saber disso aqui */
function passoPC() {
  /* baixou: o sistema que a pessoa escolheu, que pode não ser o deste computador */
  var qual = baixou || Z.pc, outro = qual !== Z.pc, mac = qual === 'Mac', arq = mac ? 'Festiflix-Mac.dmg' : 'Festiflix-Windows.exe';
  return { c: 'pc', t: baixou ? 'Baixando. Agora é só abrir' : 'Baixe para o ' + Z.pc, p: baixou ? 'O arquivo <b>' + arq + '</b> vai para a pasta Downloads.' + (outro ? ' Ele só abre em um computador com ' + qual + '.' : '') : 'O Fêstiflix ganha uma janela só dele e um ícone no computador. As novidades chegam sozinhas.', x: function () {
    var h = baixou ? li(mac ? ['Abra o arquivo e arraste o Fêstiflix para a pasta <b>Aplicativos</b>.', 'Abra o Fêstiflix. Na primeira vez o Mac bloqueia: feche o aviso.', 'Em <b>Ajustes do Sistema</b>, <b>Privacidade e Segurança</b>, role até o fim e clique em <b>Abrir Mesmo Assim</b>.'] :
      ['Abra o arquivo. Se o navegador disser que ele não é baixado com frequência, escolha <b>Manter</b>.', 'Se aparecer <b>O Windows protegeu o computador</b>, clique em <b>Mais informações</b> e em <b>Executar assim mesmo</b>.', 'Ele instala e abre sozinho.']) +
      '<p class="b-miudo">O aviso aparece porque o programa não tem a assinatura paga da ' + (mac ? 'Apple' : 'Microsoft') + '. Ele começa do zero: para levar seus canais e addons, use Sincronizar, em Configurações.</p><button class="b-denovo" data-b="baixar">Baixar de novo</button>' :
      '<button class="botao forte b-acao" data-b="baixar">' + ic(BAIXA) + 'Baixar para ' + Z.pc + '</button><button class="b-denovo" data-b="baixar" data-k="' + (mac ? 'Windows' : 'Mac') + '">Baixar para ' + (mac ? 'Windows' : 'Mac') + '</button>';
    return h + ('onbeforeinstallprompt' in window && !outro ? '<details' + (manual ? ' open' : '') + '><summary>Instalar sem baixar nada</summary><p>O próprio navegador cria o ícone e a janela, sem avisos.</p>' + (manual ? li(['Abra o menu ' + pontos() + ' do navegador.', 'Escolha <b>Instalar Fêstiflix</b>. No Chrome, fica em Transmitir, salvar e compartilhar.', 'Confirme e abra pelo ícone.']) : '<button class="botao leve b-acao" data-b="instalar">Instalar pelo navegador</button>') + '</details>' : ''); } };
}
function passo() { var k = passos[n]; return k === 'instalar' ? passoInstalar() : PASSOS[k]; }

/* ---------- a tela de uma marca ---------- */
function blocoEndereco() { var b = endereco.lastIndexOf('/'); return '<p class="b-ender"><small>Digite na TV</small><b>' + esc(b > 0 ? endereco.slice(0, b + 1) : endereco) + (b > 0 ? '<wbr>' + esc(endereco.slice(b + 1)) : '') + '</b></p>'; }
function espelhar() {
  var iph = ['Abra o Fêstiflix no iPhone e comece um canal.', 'Toque em <b>Enviar para a TV</b>, ao lado dos controles do vídeo, e escolha a sua TV.', 'Se ela não aparecer, abra a Central de Controle e toque em <b>Espelhar a Tela</b>.'], and = ['Arraste o topo da tela para baixo.', 'Toque em <b>Transmitir</b>, <b>Smart View</b> ou <b>Espelhar tela</b>. O nome muda com a marca do celular.', 'Escolha a sua TV e abra o Fêstiflix.'];
  return ios ? [['Pelo iPhone', iph]] : android ? [['Pelo Android', and]] : [['Pelo iPhone', iph], ['Pelo Android', and]];
}
function htmlMarca() {
  var m = MARCAS[marca], ss = m[1].split(','), s = SISTEMAS[sistema], h = '<div class="b-cabeca"><button data-b="marcas" aria-label="Voltar para as marcas">' + ic(VOLTA) + '</button><h1 tabindex="-1">' + m[0] + '</h1></div>';
  if (ss.length > 1) h += '<p class="b-pergunta">O que aparece quando você liga a TV?</p><div class="b-abas">' + ss.map(function (x) { return '<button data-b="sistema" data-k="' + x + '" aria-pressed="' + (x === sistema) + '">' + SISTEMAS[x][0] + '</button>'; }).join('') + '</div>';
  if (s[1]) h += li(s[1]) + blocoEndereco() + '<h2>Seus canais e addons também vão</h2><p>Com o Fêstiflix aberto na TV, entre em Configurações e escolha <b>Ligar com o celular</b>. Aponte a câmera para o código e pronto.</p>';
  else h += '<p class="b-aviso">' + (sistema === 'apple' ? 'A Apple TV não tem navegador.' : 'A Roku não tem navegador.') + ' O caminho é mandar do celular, com os dois no mesmo Wi-Fi.</p>';
  if (sistema === 'samsung') h += '<details><summary>Instalar o app na TV</summary><p>Vale para Samsung de 2018 em diante. Dá mais trabalho e pede um computador ou celular na mesma internet da TV. O computador pode estar no cabo, ligado ao mesmo roteador.</p>' + li(['Na TV, abra <b>Apps</b> e digite <b>12345</b> no controle. Ligue o <b>Developer mode</b>, escreva o IP do computador e reinicie a TV.', 'Baixe o <a href="tv/zapeia.wgt" download>arquivo do Fêstiflix</a> e o programa <a href="https://github.com/Apps2Samsung/Apps2Samsung" target="_blank" rel="noopener">Apps2Samsung</a>.', 'No Apps2Samsung, entre na sua conta Samsung, escolha a TV e o arquivo que você baixou.']) + '</details>';
  if (sistema === 'lg') h += '<details><summary>Instalar o app na TV</summary><p>Vale para LG de 2018 em diante. Dá mais trabalho e pede um computador na mesma internet da TV. Ele pode estar no cabo, ligado ao mesmo roteador.</p>' + li(['No computador, crie uma conta grátis em <a href="https://webostv.developer.lge.com" target="_blank" rel="noopener">webostv.developer.lge.com</a> e confirme o e-mail.', 'Na TV, abra a loja de apps, procure por <b>Developer Mode</b> e instale.', 'Abra o Developer Mode, entre com essa conta e ligue <b>Dev Mode Status</b>. A TV reinicia.', 'Abra o Developer Mode de novo e ligue <b>Key Server</b>. Deixe a TV nessa tela: ela mostra o IP e a Passphrase.', 'No computador, baixe o <a href="tv/festiflix-lg.ipk" download>arquivo do Fêstiflix</a> e o programa <a href="https://github.com/webosbrew/dev-manager-desktop/releases/latest" target="_blank" rel="noopener">webOS Dev Manager</a>.', 'No programa, clique em <b>Add Device</b> e escreva o IP e a Passphrase da TV. Depois clique em <b>Install</b> e escolha o arquivo que você baixou.']) + '<p>A LG apaga o app quando o tempo do Developer Mode acaba, em cerca de 40 dias. Uma vez por mês, abra o Developer Mode e aperte <b>EXTEND</b>.</p></details>';
  if (!s[1] || sistema === 'outra') h += espelhar().map(function (x) { return '<h2>' + x[0] + '</h2>' + li(x[1]); }).join('');
  else h += '<details><summary>Não deu certo na minha TV</summary>' + espelhar().map(function (x) { return '<h2>' + x[0] + '</h2>' + li(x[1]); }).join('') + '<p>Um Fire TV Stick ou um aparelho com Google TV, ligado na entrada HDMI, também resolve em qualquer TV.</p></details>';
  return h;
}

/* ---------- montar e andar ---------- */
function montar() {
  el = document.createElement('div'); el.id = 'boas'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Como usar o Fêstiflix');
  el.innerHTML = '<div class="b-topo"><div class="b-trilha" aria-hidden="true"></div><button class="b-pular" data-b="pular">Pular</button></div><div class="b-sala" aria-hidden="true"><i class="b-luz"></i><i class="b-chao"></i><div class="b-apar"><div class="b-tela"></div><i class="b-pe"></i><div class="b-guia"><i></i><svg viewBox="0 0 40 38"><path d="M20 3.500 36.500 34h-33z"/></svg></div></div></div>' +
    '<div class="b-lado"><div class="b-texto"></div><div class="b-botoes"><button class="b-volta" data-b="volta" aria-label="Voltar">' + ic(VOLTA) + '</button><button class="botao forte b-vai" data-b="vai"></button></div></div>';
  el.addEventListener('click', clique); ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'touchstart') x0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; if (t === 'touchend' && x0) { var dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && marca === '') { if (dx < 0) { if (n < passos.length - 1) ir(n + 1); } else if (n) ir(n - 1); } } }, { passive: true }); });
  Z.corpo.appendChild(el); window.addEventListener('resize', medir); window.addEventListener('keydown', tecla, true); window.addEventListener('hashchange', saiu); document.addEventListener('focusin', prender);
}
/* o app por baixo também escolhe onde o controle começa; enquanto o tutorial está aberto, o foco é dele */
function prender(e) { if (el && !el.contains(e.target)) foco(); }
var x0 = null, TAMANHO = { fone: [212, 440], deita: [440, 212], tv: [470, 300], controle: [120, 440] };
function medir() { if (!el) return; var s = $('.b-sala', el), t = TAMANHO[el.dataset.m] || TAMANHO.fone, w = s.clientWidth, h = s.clientHeight; if (!h) return; el.style.setProperty('--e', Math.max(.2, Math.min((h - 24) / t[1], (w - 44) / t[0], Z.naTV ? 9 : 1.45)).toFixed(3)); }
function ir(i) { n = i; marca = ''; pintar(true); }
function pintar(entra) {
  var p = passo(), tx = $('.b-texto', el), fim = n === passos.length - 1;
  el.classList.toggle('namarca', marca !== ''); el.classList.toggle('marcas', passos[n] === 'tv' && marca === ''); el.classList.toggle('so1', passos.length < 2); el.dataset.p = passos[n];
  $('.b-trilha', el).innerHTML = passos.length > 1 ? passos.map(function (x, k) { return '<i class="' + (k <= n ? 'ja' : '') + '"></i>'; }).join('') : ''; $('.b-pular', el).hidden = fim;
  tx.innerHTML = marca !== '' ? htmlMarca() : '<h1 tabindex="-1">' + p.t + '</h1>' + (p.p ? '<p>' + p.p + '</p>' : '') + (p.x ? p.x() : ''); tx.scrollTop = 0;
  $('.b-volta', el).hidden = !n && marca === ''; $('.b-vai', el).innerHTML = marca !== '' ? 'Pronto' : fim ? so ? 'Pronto' : 'Começar' : 'Próximo';
  /* quando o que importa é instalar ou copiar o link, o botão de seguir fica quieto */
  var quieto = !!$('.b-acao.forte', tx); $('.b-vai', el).classList.toggle('forte', !quieto); $('.b-vai', el).classList.toggle('leve', quieto);
  if (!entra) medir();
  if (entra) { tx.classList.remove('entra'); void tx.offsetWidth; tx.classList.add('entra'); encenar(p.c); }
  if (Z.corpo.classList.contains('teclado')) foco(); else { var h = $('h1', tx); try { h.focus({ preventScroll: true }); } catch (e) {} }
}
function foco(b) { b = b || $('.b-vai', el); try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
function encenar(k) {
  var c = CENAS[k], t = $('.b-tela', el), velha = $('.cena:not(.sai)', t), nova; vez++; clearTimeout(relogio);
  $$('.cena.sai', t).forEach(function (x) { t.removeChild(x); }); if (velha) { velha.classList.add('sai'); setTimeout(function () { if (velha.parentNode) velha.parentNode.removeChild(velha); }, 420); }
  el.dataset.m = c.m; medir(); nova = document.createElement('div'); nova.className = 'cena c-' + k; nova.innerHTML = c.h(); nova.dataset.f = c.r[0][0]; t.appendChild(nova); void nova.offsetWidth; nova.classList.add('entra');
  if (calmo) { var u = c.r[c.r.length - 1]; nova.dataset.f = u[0]; guia(u[2], u[3], 9); luz(c.r[0][5]); return; }
  atuar(nova, c.r, 0, vez);
}
/* espera a abertura sair da frente para começar */
function atuar(cena, r, i, v) {
  if (v !== vez || !el) return; if ($('#abertura') || document.hidden) { relogio = setTimeout(function () { atuar(cena, r, i, v); }, 400); return; }
  var x = r[i], l = $$('.b-texto>.b-lista:first-of-type li', el); if (x[4] !== 3) cena.dataset.f = x[0]; if (x[5]) luz(x[5]); if (x[6] !== undefined && l.length && marca === '') l.forEach(function (y, k) { y.classList.toggle('agora', k === x[6]); });
  guia(x[2], x[3], x[4]); if (x[4] === 3) setTimeout(function () { if (v === vez) cena.dataset.f = x[0]; }, 180);
  relogio = setTimeout(function () { atuar(cena, r, (i + 1) % r.length, v); }, x[1]);
}
function luz(c) { el.style.setProperty('--luz', c); }
var tToque;
function guia(x, y, modo) {
  var g = $('.b-guia', el); g.style.transform = 'translate(' + x + 'px,' + y + 'px)'; clearTimeout(tToque); g.className = 'b-guia' + (modo === 9 ? ' some' : modo === 3 ? ' puxa' : modo ? '' : ' longe');
  if (modo === 1 || modo === 2) tToque = setTimeout(function () { g.className = 'b-guia ' + (modo === 1 ? 'toca' : 'segura'); }, 560);
}

/* ---------- ações ---------- */
function clique(e) {
  e.stopPropagation(); var b = e.target.closest('button'); if (!b) return; var a = b.dataset.b, k = b.dataset.k;
  if (a === 'pular') return fechar(); if (a === 'vai') return marca !== '' || n === passos.length - 1 ? fechar() : ir(n + 1); if (a === 'volta') return marca !== '' ? semMarca() : ir(n - 1);
  if (a === 'marca') { marca = +k; sistema = MARCAS[marca][1].split(',')[0]; cena('3'); return pintar(); }
  if (a === 'marcas') return semMarca();
  if (a === 'sistema') { sistema = k; pintar(); return foco($('.b-abas [aria-pressed=true]', el)); }
  if (a === 'copiar') { var ok = function () { Z.recado('Link copiado. Agora cole no Safari', 4000); }, nao = function () { Z.recado(link, 9000); }; return navigator.clipboard ? navigator.clipboard.writeText(link).then(ok, nao) : nao(); }
  if (a === 'instalar') return instalar(); if (a === 'baixar') { baixou = k || baixou || Z.pc; Z.baixarPC(baixou); return pintar(); }
}
function semMarca() { var era = marca; marca = ''; pintar(); if (Z.corpo.classList.contains('teclado')) foco($$('.b-marcas button', el)[era]); }
function cena(f) { var c = $('.cena:not(.sai)', el); if (c && calmo) c.dataset.f = f; }
/* o navegador só deixa instalar depois de um tempo na página. Enquanto não deixa, mostra o caminho pelo menu dele */
function instalar() {
  var ev = Z.instalador(); if (!ev) { manual = true; return pintar(); }
  ev.prompt(); return ev.userChoice.then(function (r) { Z.instalador(true); if (r.outcome === 'accepted') pronto(); else { manual = true; if (el && passos[n] === 'instalar') pintar(); } }, function () {});
}
function pronto() { instalado = true; if (el && passos[n] === 'instalar') pintar(); }
window.addEventListener('appinstalled', pronto);
function saiu() { if (el) fechar(true); }
function tecla(e) {
  if (!el || e.ctrlKey || e.metaKey || e.altKey) return; var c = e.keyCode, k = e.key, d = { 37: 'esquerda', 38: 'cima', 39: 'direita', 40: 'baixo' }[c]; e.stopPropagation();
  if (c === 9) { var t = $$('button,a,summary', el).filter(function (b) { return b.offsetParent !== null; }), i = t.indexOf(document.activeElement); Z.corpo.classList.add('teclado'); e.preventDefault(); return foco(t[(i + (e.shiftKey ? -1 : 1) + t.length) % t.length]); }
  if (c === 27 || c === 8 || c === 461 || c === 10009) { e.preventDefault(); return marca !== '' ? semMarca() : c === 27 || !n ? fechar() : ir(n - 1); }
  if (c === 13 && !el.contains(document.activeElement)) { e.preventDefault(); return foco(); }
  if (!d) return; e.preventDefault(); Z.corpo.classList.add('teclado'); var a = document.activeElement, l = Z.visiveis(el);
  if (!Z.naTV && marca === '' && passos[n] !== 'tv') { if (d === 'direita' && n < passos.length - 1) return ir(n + 1); if (d === 'esquerda' && n) return ir(n - 1); }
  if (!el.contains(a) || a.tagName === 'H1') return foco(); var q = Z.vizinho(a, d, l); if (q) { foco(q); if (q.scrollIntoView) try { q.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
}
/* o: {canais, so: 'tv' ou 'instalar' para abrir só essa parte, fim} */
function abrir(o) {
  if (el) return; o = o || {}; canais = o.canais || []; aoFim = o.fim || null; focoAntes = document.activeElement; manual = false; baixou = o.baixou || ''; n = 0; marca = ''; so = o.so || '';
  var podeInstalar = !noApp && !instalado && (toque || Z.pc || 'onbeforeinstallprompt' in window);
  passos = Z.naTV ? ['controle'] : o.so ? [o.so] : ios && podeInstalar ? ['instalar', 'vivo', 'zap', 'cinema', 'lista', 'tv'] : ['vivo', 'zap', 'cinema', 'lista'].concat(podeInstalar ? ['instalar'] : [], ['tv']);
  return Z.noMaximo(fetch('acervo/destaques.json').then(function (r) { return r.json(); }).then(function (d) { filmes = (d.movie || []).concat(d.series || []).slice(0, 12).map(function (x) { return { n: x.br || x.name, p: x.poster, f: x.background }; }); }).catch(function () {}), 1200).then(function () { if (el) return; montar(); doc.classList.add('comboas'); Z.pararTV(); pintar(true); setTimeout(function () { if (el) el.classList.add('sim'); }, 30); });
}
function fechar(semFoco) {
  if (!el) return; var x = el, f = aoFim; el = null; vez++; clearTimeout(relogio); clearTimeout(tToque); window.removeEventListener('resize', medir); window.removeEventListener('keydown', tecla, true); window.removeEventListener('hashchange', saiu); document.removeEventListener('focusin', prender);
  x.classList.remove('sim'); x.classList.add('sai'); doc.classList.remove('comboas'); setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, calmo ? 0 : 420); if (f) f();
  if (semFoco !== true && focoAntes && document.contains(focoAntes) && focoAntes !== document.body) { if (Z.corpo.classList.contains('teclado')) Z.focar(focoAntes, true); } else if (Z.naTV) Z.focar(Z.primeiro(Z.vistaViva()));
}
window.Boas = { abrir: abrir, aberto: function () { return !!el; } };
})();
