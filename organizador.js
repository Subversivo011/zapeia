/* Descobre o tema e a língua de um canal pelo nome, código, grupo, escrita e endereço.
   Não acessa a internet e não apaga nada: só responde onde o canal deveria ficar. */
(function (raiz) {
'use strict';

/* temas, na ordem das prateleiras do app */
var ABERTA = 0, NOTICIAS = 1, ESPORTES = 2, FILMES = 3, INFANTIL = 4, MUSICA = 5, ENTRET = 6, CULTURA = 7, AGRO = 8, RELIGIOSOS = 9, PUBLICOS = 10, VARIEDADES = 11;

/* língua principal de cada país. Onde se fala mais de uma, vale a mais comum na TV */
var LINGUA = { US: 'eng', GB: 'eng', UK: 'eng', CA: 'eng', AU: 'eng', NZ: 'eng', IE: 'eng', JM: 'eng', TT: 'eng', NG: 'eng', GH: 'eng', ZA: 'eng', KE: 'eng', PH: 'eng', SG: 'eng', INT: 'eng',
  ES: 'spa', MX: 'spa', AR: 'spa', CO: 'spa', CL: 'spa', PE: 'spa', VE: 'spa', EC: 'spa', UY: 'spa', PY: 'spa', BO: 'spa', CR: 'spa', PA: 'spa', DO: 'spa', GT: 'spa', HN: 'spa', SV: 'spa', NI: 'spa', CU: 'spa', PR: 'spa',
  PT: 'por', AO: 'por', MZ: 'por', CV: 'por', FR: 'fra', BE: 'fra', SN: 'fra', CI: 'fra', CM: 'fra', HT: 'fra', LU: 'fra', IT: 'ita', SM: 'ita', DE: 'deu', AT: 'deu', CH: 'deu', LI: 'deu', NL: 'nld', TR: 'tur', RU: 'rus', BY: 'rus', UA: 'ukr', PL: 'pol', RO: 'ron', MD: 'ron',
  GR: 'ell', CY: 'ell', BG: 'bul', RS: 'srp', HR: 'hrv', BA: 'bos', SI: 'slv', SK: 'slk', CZ: 'ces', HU: 'hun', AL: 'sqi', XK: 'sqi', MK: 'mkd', SE: 'swe', NO: 'nor', DK: 'dan', FI: 'fin', IS: 'isl', EE: 'est', LV: 'lav', LT: 'lit', IL: 'heb', IR: 'fas', AF: 'pus',
  SA: 'ara', AE: 'ara', EG: 'ara', MA: 'ara', DZ: 'ara', TN: 'ara', LY: 'ara', IQ: 'ara', SY: 'ara', LB: 'ara', JO: 'ara', KW: 'ara', QA: 'ara', BH: 'ara', OM: 'ara', YE: 'ara', PS: 'ara', SD: 'ara', IN: 'hin', PK: 'urd', BD: 'ben', LK: 'sin', NP: 'nep',
  CN: 'zho', TW: 'zho', HK: 'zho', MO: 'zho', JP: 'jpn', KR: 'kor', KP: 'kor', VN: 'vie', TH: 'tha', ID: 'ind', MY: 'msa', KH: 'khm', LA: 'lao', MM: 'mya', MN: 'mon', KZ: 'kaz', UZ: 'uzb', AZ: 'aze', AM: 'hye', GE: 'kat', ET: 'amh', SO: 'som', RW: 'kin', TZ: 'swa' };
/* siglas de três letras e apelidos que aparecem no começo dos nomes nas listas */
var SIGLAS = { BRA: 'BR', BRASIL: 'BR', BRAZIL: 'BR', USA: 'US', ENG: 'GB', GBR: 'GB', POR: 'PT', PRT: 'PT', ESP: 'ES', SPA: 'ES', MEX: 'MX', ARG: 'AR', COL: 'CO', CHI: 'CL', CHL: 'CL', PER: 'PE', VEN: 'VE', URU: 'UY', PAR: 'PY', BOL: 'BO', FRA: 'FR', ITA: 'IT', GER: 'DE', DEU: 'DE', TUR: 'TR', RUS: 'RU',
  POL: 'PL', ROM: 'RO', ROU: 'RO', GRE: 'GR', GRC: 'GR', NED: 'NL', NLD: 'NL', SWE: 'SE', NOR: 'NO', DEN: 'DK', DNK: 'DK', FIN: 'FI', ARA: 'SA', ARAB: 'SA', KSA: 'SA', UAE: 'AE', EGY: 'EG', IND: 'IN', PAK: 'PK', CAN: 'CA', AUS: 'AU', JPN: 'JP', JAP: 'JP', KOR: 'KR', CHN: 'CN', LAT: 'MX', LATAM: 'MX', LATINO: 'MX', LA: 'MX', ALB: 'AL', EXYU: 'RS', 'EX-YU': 'RS' };
/* países e línguas escritos por extenso */
var EXTENSO = [['BR', /\b(brasil|brazil|brasileir\w+|pt-?br)\b/], ['MX', /\b(latin ?america|latinoamerica|latino|latam|espanhol|espanol|castellano|spanish)\b/], ['GB', /\b(ingles|english|united kingdom|reino unido)\b/], ['US', /\b(estados unidos|united states|eua)\b/],
  ['FR', /\b(frances|french|francais)\b/], ['IT', /\b(italiano|italian)\b/], ['DE', /\b(alemao|german|deutsch)\b/], ['SA', /\b(arabe|arabic|arab)\b/], ['RU', /\b(russo|russian)\b/], ['JP', /\b(japones|japanese)\b/], ['KR', /\b(coreano|korean|korea)\b/], ['CN', /\b(chines|chinese)\b/], ['TR', /\b(turco|turkish|turk)\b/], ['IN', /\b(hindi)\b/], ['PL', /\b(polones|polish|polska)\b/]];
var ESCRITA = [[/[\u3040-\u30ff]/, 'jpn'], [/[\uac00-\ud7af\u1100-\u11ff]/, 'kor'], [/[\u4e00-\u9fff]/, 'zho'], [/[іїєґ]/i, 'ukr'], [/[ђћџљњј]/i, 'srp'], [/[\u0400-\u04ff]/, 'rus'], [/[پچژگ]/, 'fas'], [/[ٹڈڑےں]/, 'urd'], [/[\u0600-\u06ff]/, 'ara'], [/[\u0370-\u03ff]/, 'ell'], [/[\u0590-\u05ff]/, 'heb'],
  [/[\u0e00-\u0e7f]/, 'tha'], [/[\u0900-\u097f]/, 'hin'], [/[\u0980-\u09ff]/, 'ben'], [/[\u0b80-\u0bff]/, 'tam'], [/[\u0c00-\u0c7f]/, 'tel'], [/[\u0d00-\u0d7f]/, 'mal'], [/[\u0c80-\u0cff]/, 'kan'], [/[\u0a80-\u0aff]/, 'guj'], [/[\u0a00-\u0a7f]/, 'pan'], [/[\u10a0-\u10ff]/, 'kat'], [/[\u0530-\u058f]/, 'hye'], [/[\u1200-\u137f]/, 'amh'], [/[\u1780-\u17ff]/, 'khm'], [/[\u1000-\u109f]/, 'mya']];
/* palavras que entregam a língua quando não há outra pista. "BR" quer dizer canal do Brasil */
/* letras com acento que só algumas línguas usam */
var ACENTOS = [[/[řěůťď]/i, 'ces'], [/[ľĺŕ]/i, 'slk'], [/[łżźśąęń]/i, 'pol'], [/[őű]/i, 'hun'], [/[ğı]|ş/i, 'tur'], [/[ățțşţ]/i, 'ron'], [/[ėįų]/i, 'lit'], [/[āēīķļņģ]/i, 'lav'], [/[ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựơư]/i, 'vie'], [/[đ]/i, 'hrv'], [/ß/, 'deu'], [/[ñ¿¡]/i, 'spa'], [/å/i, 'swe'], [/[æø]/i, 'dan'], [/ë/i, 'sqi']];
var PALAVRAS = [['BR', /\b(esportes?|noticias? do|filmes|futebol|igreja|assembleia|camara|senado|cancao|rede|desenhos?|novelas? da|lancamentos?|dublado|legendado|sertanejo|fazenda|do povo|interior|paulista|carioca|mineira|gaucha|nordeste|goias|bahia|ceara|parana|pernambuco|sao paulo|rio de janeiro|minas gerais|brasilia|24 ?horas?)\b|[ãõ]/],
  ['spa', /\b(deportes?|peliculas?|noticias|cine|futbol|canal de las|television|telenovelas?|musica latina|infantiles|estrellas|clasicos?|radio y|el|los|las|mas|tele)\b|ñ/], ['fra', /\b(chaine|tele|cinema francais|jeunesse|actualites|des|du|le|les|et)\b/], ['ita', /\b(canale|telenorba|notizie|della|calcio|rete|telegiornale)\b/], ['deu', /\b(fernsehen|nachrichten|und|das|der)\b/],
  ['eng', /\b(news|sports?|movies?|channel|network|kids|the|classics?|action|comedy|life|house|world|crime|stories|television)\b/]];

/* marcas e palavras que definem o tema. A primeira que bater vale */
var TEMAS = [
  [NOTICIAS, /россия 24|новости|вести|известия|рбк|اخبار|الاخباري|الجزيرة|العربية|新闻|新聞|ニュース|뉴스|समाचार|न्यूज/],
  [ESPORTES, /спорт|матч|футбол|رياض|سبورت|体育|體育|スポーツ|스포츠/], [INFANTIL, /детск|мульт|карусель|اطفال|كرتون|少儿|卡通|アニメ|애니/], [RELIGIOSOS, /قرآن|القران|السنة النبوية|спас /], [FILMES, /кино|фильм|сериал|افلام|سينما|دراما|电影|電影|映画|영화/], [MUSICA, /музык|муз тв|اغاني|音乐|音楽/],
  [FILMES, /\bs\d{1,2} ?e\d{1,3}\b|\btemporada \d|\((19|20)\d\d\)/],
  [FILMES, /\b(sky|bein|fox|star|canal ?\+?|cinestar tv|astro) ?(movies?|cinema|premiere|series|box office|action)\b/],
  [INFANTIL, /\b(cartoon|cartoonito|nick(elodeon|toons)?|nick ?(jr|junior|online)|disney ?(channel|jr|junior|xd)?|discovery ?kids|gloob|gloobinho|boomerang|tooncast|toon\w*|baby ?tv|baby ?first|dreamworks|cbeebies|pbs kids|panda|kids?|kidz|junior|infantil\w*|crianca\w*|desenhos?|anime\w*|animax|crunchyroll|naruto|boruto|bleach|one piece|one punch|jujutsu|hunter x hunter|yu yu hakusho|sailor moon|cavaleiros do zodiaco|doraemon|shin ?chan|pica ?pau|tom (e|and) jerry|scooby\w*|looney\w*|ben 10|patrulha canina|paw patrol|masha|pokemon|dragon ball|digimon|bob esponja|spongebob|peppa|galinha pintadinha|turma da monica|ra tim bum|zoomoo|duck tv|minimax|jim ?jam|tiny ?pop|gulli|boing|clan|super ?rtl|zaz|pakapaka|cartoons?)\b/],
  [ESPORTES, /\b(espn\w*|sportv\w*|premiere( ?fc| clubes?)?|combate|band ?sports?|fox ?sports?|tnt ?sports?|dazn|bein|sky ?sports?|eurosport|tyc|win ?sports|directv sports|dsports|gol ?(tv|play)|golf|nba|nfl|nhl|mlb|ncaa|ufc|wwe|mma|boxing|boxe|box ?nation|tennis|tenis|racing|motor\w*|formula ?1|f1|moto ?gp|futebol|futbol|football|soccer|calcio|liga|laliga|champions|copa|brasileirao|sport ?tv\w*|sports?|sportsnet|esportes?|deportes?|deportivo|eleven|arena ?sport|setanta|super ?sport|star ?sports|willow|cricket|surf\w*|ski|xsports|cazetv|caze tv|goat|canal goat|nsports|sportynet|futsal|turf|horse|rally|red ?bull|fight\w*|wrestling|lutas?|olympic\w*|billiard|poker|darts|afl|nrl|rugby|marca|real madrid|barca|flamengo|corinthians|benfica|sporting)\b/],
  [RELIGIOSOS, /\b(gospel|igreja|iglesia|church|cancao nova|rede ?vida|aparecida|novo tempo|nuevo tiempo|boas novas|rit tv|cancao|ewtn|cbn|tbn|god ?tv|daystar|3abn|hope channel|adventist\w*|evangel\w*|catolic\w*|catholic|cristo|cristian\w*|crist\w*|christ\w*|jesus|biblia|bible|deus|dios|padre|pai eterno|nossa senhora|santuario|santa|maria|maranatha|enlace|faith|pray\w*|worship|louvor|adoracao|islam\w*|quran|koran|makkah|mecca|madinah|sunnah|bhakti|aastha|sanskar|peace tv|universal ?(tv|igreja)|iurd|assembleia de deus|missionari\w*|fe tv|imperial gospel|telepace|kto|tv2000)\b/],
  [NOTICIAS, /\b(globo ?news|band ?news|record ?news|jovem ?pan( news)?|cnn\w*|cnbc|msnbc|bloomberg|fox ?news|fox ?business|sky ?news|bbc ?(world ?)?news|abc ?news|cbs ?news|nbc ?news|euro ?news|al ?jazeera|aljazeera|al ?arabiya|france ?24|dw|rt ?news|russia today|trt ?world|i24|newsmax|news ?nation|c-?span|ndtv|aaj ?tak|times now|republic|sbt ?news|noticias?|notizie|nachrichten|news\w*|novosti|tg ?com|ntn ?24|telesur|milenio|foro ?tv|c5n|tn|todo ?noticias|a24|cronica|24 ?horas? (noticias|news)|lci|bfm\w*|franceinfo|welt|n-?tv|tagesschau\w*|sic noticias|rtp ?3|informacion|informativo|business|economia|money|weather|clima|tempo|meteo\w*)\b/],
  [MUSICA, /\b(mtv\w*|vh1|bis|music ?box\w*|music|musica\w*|musik|musique|muzik\w*|hits?|vevo|stingray|trace|deluxe|mezzo|qwest|clubbing|dance|radio|fm|rock|jazz|hip ?hop|reggaeton|sertanejo|samba|pagode|funk|karaoke|k-?pop|4fun|box ?hits|kerrang|kiss tv|the box|video ?clip\w*|clipes?|djing|nrj hits|concert|lofi|opera)\b/],
  [CULTURA, /\b(discovery( ?(channel|science|turbo|world|theater|civilization|investigation|id|home))?|investigation discovery|history( ?2| channel)?|h2|nat ?geo\w*|national geographic|smithsonian|curiosity\w*|viasat (explore|history|nature)|docu\w*|documentar\w*|science|ciencia|knowledge|arte|arte ?1|curta|futura|cultura\w*|educa\w*|univesp|sesc ?tv|escola|school|university|universi\w*|unesp|unicamp|usp|ufrj|pbs|museum|planeta|space ?(hd )?tv|nasa|crime ?(\+|plus)? ?investigation|megacity|odisea|odisseia|real ?stories|timeline)\b/],
  [AGRO, /\b(animal planet|terra ?viva|canal rural|canal do boi|agro\w*|rural|fazenda|campo|farm\w*|nature|natureza|naturaleza|wild\w*|outdoor\w*|pesca\w*|fish\w*|hunt\w*|caca|cavalos?|pets?|petlovers|love nature|earth|safari|garden\w*|dog ?tv)\b/],
  [FILMES, /\b(telecine\w*|hbo\w*|cinemax|max (prime|up)|paramount\w*|tnt( ?(series|novelas))?|tbs|tcm|axn|sony ?(channel|movies|tv|entertainment)?|cine ?sony|warner\w*|wb ?tv|universal\w*|studio ?universal|megapix|space|amc|syfy|sci-?fi|fx\w*|fxx|star ?(channel|life|action|cinema|fun|premium|series|hits|plus)|star ?gold|zee ?cinema|starz\w*|encore|showtime|epix|mgm\w*|a ?& ?e|a and e|a e|lifetime|cinecanal|cine\w*|cinema\w*|kino\w*|film\w*|movies?|peliculas?|series?|serie|novelas?|telenovelas?|drama\w*|dorama\w*|terror|horror|thriller|suspense|comedia|western\w*|faroeste|acao|action|romance|ficcao|classicos?|bang bang|oscar|netflix|prime video|hallmark|canal ?(\+|plus) ?(cinema|series)|sundance|rakuten|runtime|filmzie|fawesome|film ?& ?arts?|europa europa|golden|de pelicula|multipremier|dtv cinema|primer ?plano|telenovela\w*|friends|simpsons|os simpsons|chaves|south park|star trek|baywatch|csi|law ?(and|&) ?order|supernatural|the walking dead|game of thrones)\b/],
  [PUBLICOS, /\b(tv ?(camara|senado|justica|assembleia|alesp|alerj|almg|gov)|camara|senado|assembleia|justica|canal ?gov|congress\w*|parliament|parlament\w*|legislativ\w*|governo|government|senate|municip\w*|prefeitura|city of|council|tv ?brasil|alesc|alba tv)\b/],
  [ENTRET, /\b(gnt|multishow|viva|canal ?viva|globoplay ?novelas|off|canal ?off|modo ?viagem|comedy ?central|comed\w*|tlc|hgtv|food ?network|e ?! ?(entertainment)?|e entertainment|entertainment|bbb\w*|big ?brother|a ?fazenda|reality|travel\w*|viagen?s?|viajes|cooking|cozinha|cocina|gourmet|sabor|tastemade|fashion|moda|lifestyle|home|casa|decor\w*|discovery ?(home|h&h|home & health)|woohoo|music brasil|play ?tv|bravo|oxygen|own|usa network|trutv|tru ?tv|game ?show|buzzr|pluto tv|humor|fail ?army|shop\w*|polishop|leil\w*|jewel\w*|qvc|hsn|gems|auto\w*|garage|cars?|vegas|casino|astro\w*|tarot|yoga|health|saude|estilo|glam\w*|glitz\w*|telehit|unicable|distrito comedia|game\w*|esports|twitch|ginx)\b/]
];
/* emissoras abertas do Brasil, com as afiliadas */
var REDES_BR = /^(tv )?(globo|rede globo|sbt|record|recordtv|record tv|band|bandeirantes|rede ?tv|redetv|cultura|tv cultura|gazeta|tv gazeta|tv brasil|cnt|rede cnt|rede brasil|rbtv|manchete)( |$)|^(rpc|rbs|nsc|eptv|inter ?tv|tv (bahia|verdes mares|anhanguera|liberal|morena|integracao|tem|vanguarda|cabo branco|clube|mirante|sergipe|asa branca|tribuna|diario|santa cruz|subae|sudoeste|oeste|sao francisco|centro america|rondonia|acre|amapa|amazonas|roraima|paraiba|rio sul|fronteira|alterosa|jornal|aratu|itapoan|guaiba|pampa|bandeirantes|correio|pajucara|ponta negra|difusao|cidade verde|meio norte|a critica|atalaia|vitoria|gazeta norte))( |$)/;

/* marcas do mundo todo com tema conhecido: valem mais que o tema de um xará na base */
var MARCAS = /\b(discovery|history|nat ?geo\w*|national geographic|animal planet|hbo\w*|cinemax|tnt|telecine\w*|espn\w*|sportv\w*|cartoon network|nick\w*|disney|mtv\w*|food network|tlc|hgtv|cnn\w*|bloomberg)\b/;
/* minúsculas, sem acento; letras enfeitadas (ᴴᴰ, ＨＢＯ) viram letras comuns */
function limpo(s) { s = String(s || '').replace(/[\u2460-\u24ff]/g, ' '); s = s.normalize ? s.normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0655]/g, '').normalize('NFC') : s; return s.toLowerCase(); }
/* bandeirinha no nome: cada uma é um par de letras do país */
function lerBandeira(s) { var m = String(s || '').match(/\ud83c([\udde6-\uddff])\ud83c([\udde6-\uddff])/); return m ? String.fromCharCode(m[1].charCodeAt(0) - 0xdde6 + 65, m[2].charCodeAt(0) - 0xdde6 + 65) : ''; }
/* siglas de estado do Brasil que também são de país: PA, PE, RS... */
var ESTADOS = /^(AC|AL|AM|BA|CE|DF|ES|GO|MA|MG|MS|MT|PA|PB|PE|PI|PR|RJ|RN|RO|RR|RS|SC|SE|SP|TO)$/;
var RUIDO = /\b(full ?hd|fhd|uhd|qhd|hd|sd|4k|8k|hq|lq|1080[pi]?|720p?|576p?|480p?|h\.?26[45]|hevc|raw|vip|backup|alt|alternativ[oa]|opcao ?\d*|op ?\d|dual|multi|ao vivo|live|24\/7)\b/g;
function chave(n) { return limpo(n).replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(RUIDO, ' ').replace(/[\s"#$%'’()*,\-–—.\/:;<=>?@\[\\\]^_`{|}~·•●®™]/g, ''); }
/* tira de um nome a marca do país: "BR | ESPN", "[US] CNN", "ESPN (AR)", "UK: Sky News", "HBO MX" */
function lerPais(nome) {
  var b = lerBandeira(nome), s = String(nome || '').replace(/[\ud800-\udfff\ufe00-\ufe0f]/g, ' ').replace(/[\u2022-\u2bff]/g, '|').replace(/^[\s|]+/, '').trim(), m; if (b) return [LINGUA[b] || b === 'BR' ? b : '', s.replace(/^[A-Z]{2,3}\s*[|:\-]+\s*/, '')];
  m = s.match(/^[\s|\[\](){}•●▪★*#\-:]*([A-Za-z\-]{2,6})\s*(?:[|\]):»›•●▪\-–—]+)\s*(.+)$/); var p;
  if (m && m[1] === m[1].toUpperCase() && (p = SIGLAS[m[1]] || (LINGUA[m[1]] || m[1] === 'BR' ? m[1] : ''))) return [p, m[2]];
  m = s.match(/^(.*?)[\s]*[\[(|]\s*([A-Z]{2,6})\s*[\])|]?\s*$/); if (m && m[1] && (p = SIGLAS[m[2]] || (LINGUA[m[2]] || m[2] === 'BR' ? m[2] : '')) && !/^(HD|SD|FHD)$/.test(m[2])) return [p, m[1]];
  m = s.match(/^(.{3,}?)\s+(BR|PT|US|USA|UK|MX|ARG|ESP|LATAM|LATINO)\s*(?:HD|FHD|SD|4K)?$/); if (m) return [SIGLAS[m[2]] || m[2], m[1]];
  return ['', s];
}
function porExtenso(t) { t = limpo(t); for (var i = 0; i < EXTENSO.length; i++) if (EXTENSO[i][1].test(t)) return EXTENSO[i][0]; return ''; }

function criar(ref, aceitas) {
  var porId = {}, porNome = {}, paises = [], donos = {};
  function por(k, x) { if (!k || k.length < 2 || /^\d+$/.test(k)) return; if (!porNome[k]) porNome[k] = [x]; else if (porNome[k].indexOf(x) < 0 && porNome[k].length < 12) porNome[k].push(x); }
  ref.c.forEach(function (c) {
    var x = { p: (c[0].match(/\.([a-z]{2,3})$/) || [])[1], g: c[3], l: c[4] ? c[4].split(' ') : [] }; x.p = (x.p || '').toUpperCase(); x.br = x.p === 'BR' || x.l.indexOf('BR') >= 0; x.l = x.l.filter(function (l) { return l !== 'BR'; });
    porId[c[0].toLowerCase()] = x; por(chave(c[1]), x); if (c[2]) c[2].split('|').forEach(function (a) { por(chave(a), x); });
  });
  Object.keys(ref.p).forEach(function (k) { var r = ref.p[k]; [r[0], r[1]].forEach(function (n) { n = limpo(n); if (n.length > 3 && !/^(chade|chad|cuba libre|jordan|georgia|mali|niger|peru tv|granada|dominica)$/.test(n)) paises.push([k, new RegExp('(^|[^a-z])' + n.replace(/[^a-z ]/g, '.') + '($|[^a-z])')]); }); });
  function paisNoTexto(t) { var b = lerPais(/^\s*[A-Z]{2,3}\s*$/.test(t || '') ? t + '| x' : t)[0]; if (b) return b; t = limpo(t); if (!t) return ''; var p = porExtenso(t); if (p) return p; for (var i = 0; i < paises.length; i++) if (paises[i][1].test(t)) return paises[i][0]; return ''; }
  function linguaDe(p) { return LINGUA[p] || (ref.p[p] ? ref.p[p][2].split(' ')[0] : ''); }
  function lugar(l) { return !l || aceitas[l] ? l : { cmn: 'zho', yue: 'zho', hbs: 'srp', nob: 'nor', prd: 'fas', arz: 'ara', ary: 'ara' }[l] && aceitas[{ cmn: 'zho', yue: 'zho', hbs: 'srp', nob: 'nor', prd: 'fas', arz: 'ara', ary: 'ara' }[l]] ? { cmn: 'zho', yue: 'zho', hbs: 'srp', nob: 'nor', prd: 'fas', arz: 'ara', ary: 'ara' }[l] : ''; }
  function tema(txt) { for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i][1].test(txt)) return TEMAS[i][0]; return /\b24 ?h(s|rs|oras)?\b/.test(txt) ? FILMES : -1; }
  function maisComum(l, peso) { var n = {}, m = -1, r; l.forEach(function (x) { n[x] = (n[x] || 0) + 1 + (peso && !n[x] ? (peso[x] || 0) / 1e5 : 0); }); Object.keys(n).forEach(function (x) { if (n[x] > m) { m = n[x]; r = x; } }); return peso ? r : +r; }

  /* c = {n: nome, t: código da lista, gt: grupo da lista, u: [links], g: [tema atual]}
     devolve {g: tema, o: língua ou '' para o Brasil, certo: tem prova da língua?} */
  function um(c) {
    var lp = lerPais(c.n), pais = lp[0], nome = lp[1], txt = ' ' + limpo(nome).replace(/[_.]+/g, ' ') + ' ', k = chave(nome), id = limpo(c.t), cod = (id.match(/\.([a-z]{2})$/) || [])[1];
    var exato = porId[id] || null, achados = porNome[k] || [], brDoCodigo = cod === 'br', certo = true, l = '', brasil = false;
    if (!achados.length) { var k2 = k.replace(/^(canal|tv|channel|rede)|(tv|channel|canal)$/g, ''); if (k2.length > 3) achados = porNome[k2] || porNome['tv' + k2] || porNome[k2 + 'tv'] || porNome['canal' + k2] || []; }
    if (!achados.length && /\d$/.test(k)) achados = porNome[k.replace(/\d+$/, '')] || [];
    if (ESTADOS.test(pais) && (REDES_BR.test(txt.trim()) || PALAVRAS[0][1].test(txt) || (achados.length && achados.every(function (x) { return x.br; })))) pais = 'BR';
    var marcado = String(c.pa || '').trim().toUpperCase(); marcado = SIGLAS[marcado] || (LINGUA[marcado] || marcado === 'BR' ? marcado : ''); if (marcado === 'INT') marcado = '';
    pais = pais || marcado || porExtenso(nome) || porExtenso(c.la) || paisNoTexto(c.gt) || (cod && (LINGUA[cod.toUpperCase()] || brDoCodigo) && !exato ? cod.toUpperCase() : '');
    if (!pais) { var par = c.n.match(/[(\[][^)\]]+[)\]]/g); if (par) for (var j = par.length - 1; j >= 0 && !pais; j--) pais = paisNoTexto(par[j]); }
    if (!pais && !exato && !achados.length) pais = paisNoTexto(nome);

    /* ---- língua ---- */
    var esc = ''; for (var i = 0; i < ESCRITA.length && !esc; i++) if (ESCRITA[i][0].test(nome)) esc = ESCRITA[i][1];
    var host = ((c.u && c.u[0] || '').match(/^https?:\/\/([^\/:?#]+)/i) || [])[1] || '', tld = (host.match(/\.([a-z]{2})$/i) || [])[1] || ''; tld = tld.toUpperCase();
    if (pais === 'BR' || (REDES_BR.test(txt.trim()) && !pais && !(exato && !exato.br))) brasil = true;
    else if (esc) { l = esc; var ex = [exato].concat(achados).filter(Boolean)[0]; if (ex && ex.l[0] && !/^(eng|spa|por|fra)$/.test(ex.l[0])) l = ex.l[0]; }
    else if (pais) { var doPais = achados.concat(exato || []).filter(function (x) { return x.p === pais && x.l.length; })[0]; l = doPais ? doPais.l[0] : linguaDe(pais); }
    else if (exato) { if (exato.p === 'BR') brasil = true; else if (exato.br && /\bbra[sz]il\b/.test(txt)) brasil = true; else l = exato.l[0] || linguaDe(exato.p); }
    else if (achados.length) {
      var br = achados.filter(function (x) { return x.br; }), ls = achados.map(function (x) { return x.l[0] || linguaDe(x.p); }).filter(Boolean), unicas = ls.filter(function (x, i) { return ls.indexOf(x) === i; });
      if (br.length === achados.length) brasil = true;
      else if (tld === 'BR' && br.length) brasil = true;
      else if (tld && LINGUA[tld] && ls.indexOf(LINGUA[tld]) >= 0) l = LINGUA[tld];
      else if (unicas.length === 1 && !br.length) l = unicas[0];
      else { certo = false; if (br.length) brasil = true; else l = maisComum(ls, aceitas); }
    }
    if (!brasil && !l) {
      if (tld === 'BR') brasil = true;
      else if (LINGUA[tld] && !/^(ME|TV|IO|CO|LA|CC|TO|AI|GG|FM|SH|ST|WS|IN|ID|LV|LY|EU)$/.test(tld)) l = LINGUA[tld];
      else { for (i = 0; i < ACENTOS.length && !l; i++) if (ACENTOS[i][0].test(nome)) l = ACENTOS[i][1];
        for (i = 0; i < PALAVRAS.length && !l; i++) if (PALAVRAS[i][1].test(PALAVRAS[i][0] === 'BR' ? txt + String(nome).toLowerCase() : txt)) { if (PALAVRAS[i][0] === 'BR') brasil = true; else l = PALAVRAS[i][0]; break; } certo = false; }
    }
    if (brasil) l = ''; else { var ok = lugar(l); if (l && !ok) certo = false; if (!ok) { brasil = !l; ok = l ? (aceitas.und ? 'und' : '') : ''; } l = ok; }

    /* ---- tema ---- */
    var regra = tema(txt), dono = exato && exato.g >= 0 && exato.g !== VARIEDADES ? exato.g : -1, conhecidos = achados.filter(function (x) { return x.g >= 0 && x.g !== VARIEDADES && (l ? x.l.indexOf(l) >= 0 || !x.l.length : x.br || achados.every(function (y) { return !y.br; })); }).map(function (x) { return x.g; });
    if (!conhecidos.length) conhecidos = achados.filter(function (x) { return x.g > 0 && x.g !== VARIEDADES; }).map(function (x) { return x.g; });
    var g = /\/(movie|series|filmes?)\//i.test(c.u && c.u[0] || '') ? FILMES : regra >= 0 && MARCAS.test(txt) ? regra : dono >= 0 ? dono : -1, doGrupo = c.gt ? tema(' ' + limpo(c.gt) + ' ') : -1;
    if (g < 0 && !l && REDES_BR.test(txt.trim()) && (regra < 0 || regra === CULTURA || regra === PUBLICOS)) g = ABERTA;
    /* nas marcas conhecidas no Brasil, a regra escrita à mão vale mais que o tema de um xará de fora */
    if (g < 0 && brasil && regra >= 0 && conhecidos.indexOf(ABERTA) < 0) g = regra;
    if (g < 0 && conhecidos.length) g = maisComum(conhecidos);
    if (g < 0) g = regra;
    if (g < 0 && doGrupo >= 0) g = doGrupo;
    var semTema = g < 0; if (semTema) g = c.g && c.g[0] !== undefined ? c.g[0] : VARIEDADES;
    if (g === ABERTA && l) g = VARIEDADES;
    var opcoes = brasil && certo ? [] : [exato].concat(achados).filter(Boolean).map(function (x) { return x.br ? 'BR' : lugar(x.l[0] || linguaDe(x.p)); });
    return { g: g, semTema: semTema, o: l, certo: certo, sabe: certo || !!opcoes.length || !!l, opcoes: opcoes, host: host, regra: regra, grupo: c.gt || '' };
  }
  /* olha a lista inteira: canais vizinhos e do mesmo servidor costumam ser do mesmo país, e isso decide os duvidosos */
  return { um: um, todos: function (lista) {
    var rs = lista.map(um), hosts = {}, grupos = {}, conf = {};
    /* sem pista de tema, o canal fica onde está, a não ser que os vizinhos de categoria mostrem que ela não vale */
    lista.forEach(function (c, i) { var a = c.g && c.g[0], k; if (a === undefined || rs[i].semTema) return; k = conf[a] = conf[a] || [0, 0]; k[0]++; if (rs[i].g === a) k[1]++; });
    rs.forEach(function (r) { var k = conf[r.g]; if (r.semTema && ((k && k[0] > 2 && k[1] / k[0] < .4) || (r.g === ABERTA && r.o))) r.g = VARIEDADES; });
    function anota(o, k, l) { if (!k) return; o[k] = o[k] || { n: 0 }; o[k][l] = (o[k][l] || 0) + 1; o[k].n++; }
    rs.forEach(function (r) { if (r.certo) { anota(hosts, r.host, r.o || 'BR'); anota(grupos, r.grupo, r.o || 'BR'); } });
    rs.forEach(function (r, i) {
      if (r.certo) return;
      var v = {}, total = 0, d, x, k; function soma(l, n) { v[l] = (v[l] || 0) + n; total += n; }
      for (d = 1; d <= 10; d++) [i - d, i + d].forEach(function (j) { x = rs[j]; if (x && x.certo && (!r.grupo || r.grupo === x.grupo)) soma(x.o || 'BR', 1 / (1 + d / 4)); });
      [[hosts[r.host], 2.5], [grupos[r.grupo], 4]].forEach(function (y) { var h = y[0]; if (h && h.n > 2) Object.keys(h).forEach(function (l) { if (l !== 'n') soma(l, y[1] * h[l] / h.n); }); });
      /* as línguas que a base conhece para esse nome pesam mais que as outras */
      var melhor = '', nota = 0; for (k in v) { var q = v[k] * (r.opcoes.length ? (r.opcoes.indexOf(k) >= 0 ? 2.2 : .55) : 1); if (q > nota) { nota = q; melhor = k; } }
      if (melhor && total > 1.2 && v[melhor] / total >= (r.opcoes.indexOf(melhor) >= 0 ? .3 : .55)) { r.o = melhor === 'BR' ? '' : melhor; r.vizinho = true; r.sabe = true; if (r.o && r.g === ABERTA) r.g = VARIEDADES; }
    });
    return rs;
  } };
}
raiz.Organizador = { criar: criar, chave: chave, lerPais: lerPais };
})(typeof window === 'undefined' ? module.exports : window);
