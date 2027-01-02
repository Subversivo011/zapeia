# Fêstiflix

O nome e o logo são uma homenagem à Fê, amiga que amava cinema: é um play branco com o triângulo da bandeira de Minas Gerais dentro. Por dentro, o código e as chaves guardadas ainda usam o nome antigo, Zapeia, para ninguém perder canais, perfis e favoritos.

TV ao vivo no celular, na TV Samsung e no computador. Os canais vêm do [iptv-org](https://github.com/iptv-org/iptv): o Brasil na frente, o resto do mundo separado por idioma.

## No computador

No navegador do Windows e do Mac, o site oferece um programa para baixar: dois botões fixos no pé do menu lateral, Windows e Mac, que baixam com um clique, uma faixa no Início, o tutorial e Configurações, TV e aparelhos. Os links são `releases/download/programa/Festiflix-Windows.exe` e `Festiflix-Mac.dmg`, e cada arquivo só vai para lá se abrir no teste. TV, celular, tablet, Xbox e Linux não veem a oferta, e o próprio programa se identifica por `window.FestiflixPC` para não oferecer a si mesmo.

- O programa fica em `pc/` (Electron). Ele abre o site que está no ar, então as novidades chegam sem baixar de novo.
- `.github/workflows/programa.yml` monta o `.exe` e o `.dmg`, instala em uma máquina Windows e em um Mac, testa com `pc/testar.mjs` e põe os arquivos na versão `programa`, em Releases. O endereço é sempre o mesmo.
- Mudou algo em `pc/`? Aumente `version` em `pc/package.json`. No Windows, quem já tem recebe sozinho. No Mac, é preciso baixar de novo.
- O Chrome não toca som Dolby, DTS e TrueHD. No programa, `pc/conversor.js` resolve: a imagem do MKV passa como está e só o som é refeito em AAC, na hora, pelo ffmpeg que vai junto (licença GPL, em `ffmpeg/LICENCA.txt`). O site pede por `window.FestiflixPC.filme` e recebe uma lista HLS. HEVC toca quando a placa de vídeo do computador sabe mostrar; se não der, entra a conversão da TorBox.
- Dentro do programa, o pé do menu tem o botão Tela cheia, da janela inteira (também F11). Ele passa por `window.FestiflixPC.telaCheia`.
- Versão nova do site: ele procura ao abrir e a cada meia hora, e só recarrega quando ninguém está assistindo nem mexendo há dois minutos.
- Versão nova da moldura, no Windows: baixa por trás e entra ao fechar. `pc/testar-atualizacao.mjs` confere isso a cada versão, partindo da anterior.
- Não há assinatura paga da Microsoft nem da Apple. Por isso os dois sistemas avisam na primeira vez, e o site explica o que clicar.

## Todo dia, sozinho

Às 5h17 (Brasília) a rotina em `.github/workflows` baixa a lista nova do iptv-org, testa cada link, tira os que morreram e publica de novo. Se algo falhar, o site continua com a última lista boa. Para rodar na hora: aba **Actions**, **Zapeia**, **Run workflow**.

## On demand

Filmes e séries com a mecânica do Stremio: capas por catálogo, busca, ficha com sinopse, notas e direção, temporadas, legendas e continuar assistindo. Os vídeos vêm dos addons da pessoa. Os que entregam link direto tocam na hora; os que só têm torrent tocam pela TorBox de quem ligou a chave em Serviços e tem a ponte: MP4 vai direto; MKV, AVI e HEVC vão convertidos por ela, o que pede a ponte atualizada e o plano Pro. O Fêstiflix não traz addon de torrent nem procura torrents por conta própria.

- **Conta do Stremio**: On demand, botão de addons, **Conectar Stremio**. O Fêstiflix mostra um código e a pessoa confirma no site do Stremio. A chave da sessão fica só no navegador, e nada é alterado na conta.
- **Torrent que ainda não está pronto**: addon configurado com um serviço de torrent (Torrentio, Comet e outros) marca o link com [TB download], ⬇ ou ⏳ e, se alguém abre, manda um vídeo curto de aviso em inglês no lugar do filme. Esses links vão para o fim da lista e são pedidos à TorBox da pessoa, com a porcentagem na tela. Se um link marcado como pronto trouxer o aviso, o player reconhece pela duração e passa para a próxima opção sozinho.
- **Destaque**: o topo do On demand mostra lançamentos dos últimos 9 meses que são os mais procurados no Brasil e estão em algum streaming daqui. `scripts/destaques.py` refaz a lista uma vez por dia com dados do JustWatch. Streaming oculto em Editar não entra.
- **Assistir**: a tela mostra só Dublado ou Legendado e as qualidades (4K HDR, 4K, 1080p, 720p). `pintarFontes` junta o que todos os addons responderam, escolhe o melhor arquivo de cada qualidade e guarda os outros de reserva: se um não abrir ou vier sem som, entra o próximo, sempre com o mesmo áudio. Produção brasileira ou portuguesa não mostra a escolha do áudio. A lista completa fica em *Mais opções*.
- **Fileiras do On demand**: abrem com Filmes populares, Lançamentos recentes, Sugestões para você e Filmes brasileiros aclamados. Na aba Séries, as mesmas quatro com séries.
  - *Populares* soma a posição de cada título nos mais procurados do JustWatch no Brasil, no Top 10 de cada streaming daqui e nos catálogos populares dos addons. Ninguém aparece duas vezes.
  - *Lançamentos recentes* é o que saiu nos últimos 150 dias e já está em algum streaming do Brasil, do mais novo para o mais antigo.
  - *Sugestões para você* compara gênero, direção e elenco do que foi visto no perfil com uns mil títulos de `dados/catalogo.json`. A conta é feita no aparelho e nada do que a pessoa viu sai dele. Sem nada visto, a fileira não aparece.
  - *Brasileiros aclamados* são produções daqui com nota 7,2 ou mais no IMDb, ou 85% ou mais no Rotten Tomatoes, com um mínimo de votos.
  - As categorias soltas dos addons só aparecem se forem marcadas em Editar categorias.
- **Top 10**: o de cada streaming é o do Brasil. Na Netflix, o oficial que ela publica toda semana; nos outros, os mais procurados daqui. Serviço que não existe no Brasil, como Shudder e Hulu, mostra o dos EUA, e o título da fileira diz de onde é. Também sai de `scripts/destaques.py`.
- **Sinopses em português do Brasil**: vêm do TMDB, para quem tem a chave, ou de `dados/sinopses`, que o mesmo robô preenche. O que faltar é traduzido na hora pela ponte da pessoa (ou por um tradutor público, com limite diário) e fica guardado no aparelho.
- **Configurar addon**: quem avisa que é configurável (`configurable` ou `configurationRequired` no manifesto) ganha uma engrenagem na lista. Ela abre a página do addon dentro do Fêstiflix, e o link que a página gera entra no lugar do antigo em todos os perfis e aparelhos. Addon da conta do Stremio é trocado só aqui; a conta não muda.
- **Notas**: IMDb vem do catálogo e a dos críticos do Rotten Tomatoes, da Wikidata. Letterboxd pede uma chave grátis do MDBList.
- **Lista para ver**: aba do On demand com o que a pessoa quer assistir. Junta, sem repetir, o que ela marcou com **Quero ver** na ficha, a Watchlist do Letterboxd, a lista Quero ver do Filmow e a biblioteca do Stremio. O Fêstiflix pergunta aos addons sobre cada título, aos poucos e só com o On demand na tela, e separa em *Já dá para ver* e *Ainda não*. Com a TorBox ligada, conta o que já está pronto nela; o que ela ainda precisa baixar fica em *Ainda não*, com a etiqueta.
  - *Letterboxd*: só o nome de usuário, e a Watchlist pública é relida a cada três horas. Quem lê é o [letterboxd-stremio](https://github.com/harunsahinol/letterboxd-stremio), um conector aberto que recebe só esse nome. Se ele sair do ar, vale a última lista lida.
  - *Filmow*: o site recusa leitura por outros programas, então quem lê é o navegador da pessoa, com um botão guardado nos favoritos. A lista vem por link ou colada, os filmes são achados pelos dois nomes (catálogo do Stremio e Wikidata) e ela viaja com a sincronização.
- **Destaques**: passam sozinhos a cada 7 segundos e também pelas setas.
- **Acervo livre** (`acervo/`): filmes em domínio público e curtas abertos, guardados no Internet Archive.

Arquivos: `cinema.js`, `cinema.css`, `quero.js` (Letterboxd e Filmow), `stremio.js` (protocolo dos addons) e `resolver.js` (manda um magnet para a TorBox da pessoa e devolve o link direto; precisa da ponte).

## Tela de início

Responde *o que assistir agora?*, juntando os canais e o On demand. Vermelho, com o triângulo do logo, é sempre o que está ao vivo. Lilás é o que é da pessoa.

- **Palco**: seis destaques que se alternam entre filme ou série e o que está passando na TV. Passa sozinho a cada 7 segundos, com a marca enchendo até a troca, pelas setas e, no computador, pelas miniaturas. No computador, o canal do destaque começa a tocar sem som.
- **Abas**: Filmes, Séries, TV aberta, Esportes e as outras trocam o conteúdo ali mesmo, com TV e On demand juntos.
- **Continue de onde parou**: filmes, séries e canais na mesma fileira.
- **No ar agora**: a programação em linha do tempo, com a hora atual marcada. No celular vira lista. Favoritos e vistos há pouco vêm primeiro, e só entram canais que mandam a programação. Os dados são de `dados/tv.json` e `dados/fotos.json`.
- Os filmes e as séries saem prontos de `dados/destaques.json` e `dados/fileiras.json`, então o On demand não precisa estar ligado para a tela abrir.

## Atualizar agora

Em Configurações, Ajuda, *Atualizar agora* busca canais, programação e versão nova. Se houver versão nova, o app reabre pela abertura, no Início e no mesmo perfil, e avisa que foi atualizado. Sem versão nova, ele não reabre. Quando a versão chega sozinha, sem ninguém pedir, a abertura não se repete.

## O código de cada pessoa

Cada perfil tem um código de 12 letras e números, em Configurações, TV e aparelhos, *Meu código*, com QR Code. Ele é só daquela pessoa e leva tudo o que ela cadastrou: nome e gatinho, favoritos, conta do Stremio, Letterboxd, Filmow, addons, chaves de serviços, canais importados, Lista para ver, onde parou em cada título e os ajustes do On demand. Ajuste novo, ou serviço novo que se ligue no futuro, entra sozinho: o que não viaja está na lista `FORA_CFG` do `app.js`. A chave da TorBox também fica de fora.

No aparelho novo, a pessoa lê o QR Code ou digita o código em *Já tenho perfil*, e uma tela mostra a porcentagem enquanto tudo chega. Depois disso os aparelhos continuam iguais: o que muda em um vai para os outros, e em cada item vale a mudança mais nova. Quem conecta o Stremio em um aparelho novo também recebe o próprio perfil de volta. A conta do Stremio só é lida.

**Família**, em Configurações, *Perfis e família*: só quem tem a chave do GitHub do site vê *Compartilhar o meu*. O dono cria a senha, escreve para quem é e escolhe o que vai junto (canais importados, notas, ponte, TorBox, selos da Fê e cada addon). Cada pessoa tem o seu convite, um gist trancado com a senha dela, e os convites ficam na coleção `fam`, que viaja entre os aparelhos do dono. Cada convite tem um link exclusivo, `?familia=<gist>#convite/<senha>`, e já nasce com um código pessoal: o perfil que a pessoa cria usa esse código, então o mesmo link (ou a senha digitada na TV) abre o perfil dela pronto em cada aparelho. Quem manda o link também consegue abrir esse perfil, e a tela do convite avisa. Quem entra manda o nome e o gatinho do perfil para a ponte (`POST /aceite/<convite>`), e a tela do dono lê de lá (`POST /<senha>/familia`). Se o aparelho do dono estiver sem a ponte, a lista sai do cadastro trancado da própria pessoa, que abre com o código do convite, e só o nome e o gatinho são usados. O que a pessoa assiste não vai para a tela do dono.

Na tela *Quem está assistindo?*, **Novo perfil** pede um código de convite antes de montar o gatinho. O primeiro perfil de um aparelho também pede, a não ser que a pessoa já tenha entrado com a senha da família ou com um código. Quem confere é a função `conferirConvite`, no `app.js`: hoje ela aceita a senha de um convite da família e o código pessoal.

Por dentro: `cadastro.js` tranca o pacote no aparelho (AES-GCM, com chave tirada do código por PBKDF2) e manda por servidores ntfy públicos, que guardam por 12 horas. `scripts/cadastros.py` roda junto com a atualização do site, recolhe o que chegou e guarda no ramo `cadastros`, que é publicado em `dados/cadastros`. Nos servidores e no repositório só há texto trancado. Sem o código, ninguém abre, nem o dono do site.

## Importar canais

Na aba **Importar**, cole uma lista M3U, o link de uma lista, links soltos ou o link de um addon do Stremio que tenha canais de TV. Canal que já existe (mesmo link, mesmo código ou mesmo nome) é pulado. Os importados ficam guardados só no aparelho, não vão para este repositório.

## Instalar na TV Samsung

`tv/zapeia.wgt` é o app para TVs Samsung de 2018 em diante, ainda sem assinatura. O [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) assina e instala pela rede Wi-Fi. O pacote leva só um carregador, que busca `tv/app.html` no site a cada entrada: mudar o site já muda a TV, sem instalar de novo. Só precisa reinstalar se mudar o nome, o ícone ou as permissões em `tv/fonte`. Login, chaves e textos são escritos no celular por QR Code (`tv.js` e `par.js`). O código está em `tv/fonte`.

Na TV o app é mais leve: telas fora de vista não são desenhadas, fileiras e listas entram aos poucos, e os testes em segundo plano esperam o controle parar. Na TV e no computador, a busca do menu reúne canais, idiomas, filmes e séries.

## Instalar na TV LG

`tv/festiflix-lg.ipk` é o app para TVs LG de 2018 em diante (webOS 4 ou mais novo). Ele entra pelo Developer Mode da LG com o [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop/releases), com o computador na mesma rede da TV, por Wi-Fi ou cabo. O tempo do Developer Mode acaba em cerca de 40 dias: é preciso tocar em EXTEND antes, senão a TV apaga o app. O pacote leva o mesmo carregador da Samsung, então mudar o site já muda a TV. O código está em `tv/fonte-lg`. Para refazer o pacote: `npx -p @webos-tools/cli ares-package tv/fonte-lg -o tv` e troque o nome do arquivo.

## O que é cada arquivo

| Arquivo | Para quê |
| --- | --- |
| `index.html`, `app.css`, `app.js` | O app |
| `sw.js`, `manifest.webmanifest` | Instalação na tela de início e abertura rápida |
| `m3u.js` | Lê as listas importadas |
| `hls.min.js`, `dash.min.js`, `mpegts.min.js` | Bibliotecas hls.js e mpegts.js (Apache 2.0) e dash.js (BSD), que tocam as transmissões |
| `tv.js`, `tv.css`, `tv/` | O que só existe na TV: menu lateral, letras maiores, foco do controle, QR Code e o pacote da Samsung |
| `sinc.js`, `sinc.css` | Painel de sincronizar a legenda: arrastar, passo fino, marcar a fala e o encaixe sozinho |
| `voz.js`, `voz.bin` | Detector de fala (Silero VAD 6, licença MIT, reescrito em JavaScript) e o encaixe da legenda nas vozes. Roda no aparelho, num Worker |
| `boasvindas.js`, `boasvindas.css` | Tutorial que aparece uma vez em cada aparelho: como mexer, instalar no iPhone e no Android e abrir em cada marca de TV. Fica em Configurações, Ajuda |
| `par.js`, `qr.js` | Ligação entre a TV e o celular por QR Code, trancada com AES-GCM, e o gerador qrcode-generator (MIT) |
| `cadastro.js`, `scripts/cadastros.py` | O código de cada pessoa: tranca tudo o que é dela no aparelho, leva para os outros e guarda no ramo `cadastros` |
| `bandeiras/` | Bandeiras do projeto flag-icons (licença MIT) |
| `dados/`, `logos/` | Canais e logos, gerados pela rotina |
| `scripts/icones.py`, `scripts/pacote_lg.py` | Refazem o logo e todos os ícones a partir das medidas dele, e o pacote da LG |
| `scripts/montar.py`, `scripts/logos.py` | Montam a lista e preparam os logos para o fundo preto |
| `scripts/brasil.py` | Ordem da TV aberta, nomes com acento e canais deixados de fora |
| `brasil.m3u`, `tudo.m3u` | As mesmas listas para usar em aplicativos de IPTV |

## Atalhos

| Controle ou teclado | Faz |
| --- | --- |
| Setas para cima e para baixo | Troca de canal |
| Seta para a esquerda | Abre a lista de canais sobre o vídeo |
| OK ou Enter | Mostra os botões |
| Segurar OK em um canal | Guarda nos favoritos |
| Espaço, M, F, S, / | Pausa, som, tela cheia, favorito, busca |

O site não guarda nem retransmite vídeo: ele abre os links públicos listados pelo iptv-org.
