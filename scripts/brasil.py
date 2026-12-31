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
    Comunitaria='Comunitária', Brasilia='Brasília', Aguas='Águas', Padre='Padre', Cicero='Cícero', Tedio='Tédio')

NOMES = {'TVGloboSaoPaulo.br': 'Globo São Paulo', 'TVGloboBrasilia.br': 'Globo Brasília', 'RedeGlobo.br': 'Globo', 'SBTNacional.br': 'SBT', 'RedeTV.br': 'RedeTV!',
    'RedeTVMais.br': 'RedeTV! Mais', 'RecordTVSaoPaulo.br': 'Record São Paulo', 'RecordTVInteriorSP.br': 'Record Interior SP', 'TVACritica.br': 'TV A Crítica',
    'REDESBC.br': 'Rede SBC', 'TVGRANDENATALHDTVBRASIL.br': 'TV Grande Natal', 'RedeCNTRiodeJaneiro.br': 'CNT Rio de Janeiro', 'RedeCNTSalvador.br': 'CNT Salvador',
    'CulturaPara.br': 'Cultura Pará', 'TVParanaTurismo.br': 'TV Paraná Turismo', 'RedeTVParana.br': 'RedeTV! Paraná', 'SESCTV.br': 'Sesc TV'}

# Quando há vários endereços, este vai primeiro (o da própria emissora ou o que abre mais rápido)
PREFERIR = {'TVCultura.br': 'uol.com.br', 'TVBrasil.br': 'ebc.com.br', 'RecordNews.br': 'otteravision', 'SBTNacional.br': 'jmvstream'}
