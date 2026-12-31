"""Ajustes feitos à mão para os canais do Brasil."""

# Ordem das emissoras abertas na primeira prateleira
ABERTA = '''TVGloboSaoPaulo.br RedeGlobo.br SBTNacional.br Record.br Band.br RedeTV.br TVCultura.br TVBrasil.br TVGazeta.br
RecordTVSaoPaulo.br RecordNews.br CNNBrasil.br SBTNews.br JovemPanNews.br BandNews.br RedeBrasil.br RedeVida.br TVAparecida.br
RedeMinas.br RedeMeioNorte.br RedeTVMais.br SBTInterior.br TVGloboBrasilia.br'''.split()

# Canais que o iptv-org deixou sem categoria, ou que ficam melhor em outra prateleira
GRUPO_BR = {k + '.br': v.split() for k, v in dict(
    AmazonSat='cultura agro', BoasNovas='religiosos', CanaldoBoi='agro', CanalRural='agro', TerraViva='agro', AgroMais='agro noticias', Lke='entretenimento',
    PlayTV='entretenimento musica', NovaEraTV='religiosos', RedeCNTRiodeJaneiro='variedades', RedeFamilia='religiosos', RedeGlobo='variedades',
    RedeMeioNorte='variedades', SBTNacional='variedades', SESCTV='cultura', TVBrasil='publicos cultura', TVCultura='cultura publicos', TVCancaoNova='religiosos',
    TVEBahia='publicos cultura', TVERS='publicos cultura', TVJustica='publicos', TVSenado='publicos', TVMaticCrafts='entretenimento', TVMaticFacebook='entretenimento',
    TVMaticFunny='entretenimento', TVMaticTikTok='entretenimento', TVRaTimBum='infantil', WooHoo='esportes musica', TVProfissao='cultura', CanalUOL='noticias entretenimento',
    RedeMinas='publicos cultura', TVParanaTurismo='publicos cultura', CanalGov='publicos', TVPlusPet='entretenimento agro', PetloversTV='entretenimento agro',
    SBTKids='infantil', ShowdoMilhao='entretenimento').items()}

# Canais por assinatura. Os links que circulam deles não vêm da emissora, então ficam de fora
PAGOS = {x + '.br' for x in '''AXN BandSports Combate ComedyCentralBrasil ESPN ESPN3 ESPN4 GloboNews GloboplayNovelas Gloob GNT History Nickelodeon
NickOnline NickOnlineBobEsponja SonyChannel SonyMovies SporTV SporTV2 SporTV3 TelecineAction TelecineCult TelecineFun TelecinePremium TelecineTouch
TooncastBrasil'''.split()}

ACENTOS = dict(Alianca='Aliança', Assembleia='Assembleia', Birigui='Birigui', Camara='Câmara', Cancao='Canção', Ceara='Ceará', Cecilia='Cecília', Cinturao='Cinturão',
    Conexao='Conexão', Critica='Crítica', Cuiaba='Cuiabá', Curuca='Curuçá', Destak='Destak', Diario='Diário', Difusao='Difusão', Educacao='Educação',
    Familia='Família', Gideoes='Gideões', Guara='Guará', Jundiai='Jundiaí', Justica='Justiça', Macapa='Macapá', Maceio='Maceió', Marica='Maricá',
    Metropole='Metrópole', Milhao='Milhão', Noticias='Notícias', Para='Pará', Parana='Paraná', Petropolis='Petrópolis', Piaui='Piauí', Profissao='Profissão',
    Radio='Rádio', Ra='Rá', Rondonopolis='Rondonópolis', Sao='São', Saude='Saúde', Seculo='Século', Sertao='Sertão', Series='Séries', Vicosa='Viçosa',
    Comunitaria='Comunitária', Brasilia='Brasília', Aguas='Águas', Padre='Padre', Cicero='Cícero', Tedio='Tédio',
    Acao='Ação', Comedia='Comédia', Historia='História', Historias='Histórias', Ficcao='Ficção', Cientifica='Científica', Misterios='Mistérios', Negocio='Negócio', Inspiracao='Inspiração',
    Romantica='Romântica', Classicos='Clássicos', Classico='Clássico', Medicos='Médicos', Caes='Cães', Monica='Mônica', Mana='Maná', Geracao='Geração', Calca='Calça', Colecao='Coleção',
    Maes='Mães', Emergencia='Emergência', Investigacao='Investigação', De='de')

NOMES = {'TVGloboSaoPaulo.br': 'Globo São Paulo', 'TVGloboBrasilia.br': 'Globo Brasília', 'RedeGlobo.br': 'Globo', 'SBTNacional.br': 'SBT', 'RedeTV.br': 'RedeTV!',
    'RedeTVMais.br': 'RedeTV! Mais', 'RecordTVSaoPaulo.br': 'Record São Paulo', 'RecordTVInteriorSP.br': 'Record Interior SP', 'TVACritica.br': 'TV A Crítica',
    'REDESBC.br': 'Rede SBC', 'TVGRANDENATALHDTVBRASIL.br': 'TV Grande Natal', 'RedeCNTRiodeJaneiro.br': 'CNT Rio de Janeiro', 'RedeCNTSalvador.br': 'CNT Salvador',
    'CulturaPara.br': 'Cultura Pará', 'TVParanaTurismo.br': 'TV Paraná Turismo', 'RedeTVParana.br': 'RedeTV! Paraná', 'SESCTV.br': 'Sesc TV'}

# Quando há vários endereços, este vai primeiro (o da própria emissora ou o que abre mais rápido)
PREFERIR = {'TVCultura.br': 'uol.com.br', 'TVBrasil.br': 'ebc.com.br', 'RecordNews.br': 'otteravision', 'SBTNacional.br': 'jmvstream'}

# Países que vêm primeiro nas bandeiras de cada idioma
BERCO = {k: v.split() for k, v in dict(eng='US GB CA AU IE NZ', spa='ES MX AR CO CL PE', fra='FR BE CA CH', por='PT AO MZ BR', deu='DE AT CH', ita='IT CH', rus='RU', ara='SA EG AE MA', zho='CN TW HK SG', cmn='CN TW', yue='HK',
    hin='IN', nld='NL BE', tur='TR CY', ron='RO MD', swe='SE FI', dan='DK', nor='NO', fin='FI', ell='GR CY', kor='KR KP', jpn='JP', vie='VN', tha='TH', ind='ID', msa='MY BN', fas='IR', prd='AF', pus='AF', urd='PK IN', ben='BD IN', tam='IN LK SG',
    tel='IN', mal='IN', kan='IN', mar='IN', guj='IN', pan='IN PK', ori='IN', asm='IN', bho='IN', nep='NP', sin='LK', srp='RS BA', hrv='HR BA', bos='BA', slv='SI', slk='SK', ces='CZ', pol='PL', hun='HU', bul='BG', mkd='MK', sqi='AL XK', ukr='UA', bel='BY',
    lit='LT', lav='LV', est='EE', heb='IL', kur='IQ TR', ckb='IQ', kmr='TR IQ', aze='AZ', kat='GE', hye='AM', kaz='KZ', uzb='UZ', kir='KG', tgk='TJ', mon='MN', khm='KH', mya='MM', lao='LA', cat='ES AD', eus='ES', glg='ES', gle='IE', gla='GB', cym='GB',
    isl='IS', mlt='MT', ltz='LU', swa='TZ KE', som='SO', amh='ET', hau='NG NE', yor='NG', ibo='NG', zul='ZA', xho='ZA', afr='ZA NA', kin='RW', lin='CD CG', hat='HT', grn='PY', que='PE BO', tgl='PH', fil='PH', hbs='RS HR BA', bod='CN', uig='CN', tat='RU', bak='RU').items()}
