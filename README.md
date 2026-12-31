# Zapeia

TV ao vivo no celular, na TV Samsung e no computador. Os canais vêm do [iptv-org](https://github.com/iptv-org/iptv): o Brasil na frente, o resto do mundo separado por idioma.

## Todo dia, sozinho

Às 5h17 (Brasília) a rotina em `.github/workflows` baixa a lista nova do iptv-org, testa cada link, tira os que morreram e publica de novo. Se algo falhar, o site continua com a última lista boa. Para rodar na hora: aba **Actions**, **Zapeia**, **Run workflow**.

## Importar canais

Na aba **Importar**, cole uma lista M3U, o link de uma lista ou links soltos, um por linha. Canal que já existe (mesmo link, mesmo código ou mesmo nome) é pulado. Os importados ficam guardados só no aparelho, não vão para este repositório.

## Instalar na TV Samsung

`tv/zapeia.wgt` é o app para TVs Samsung de 2017 em diante, ainda sem assinatura. O [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) assina e instala pela rede Wi-Fi. A casca fica na TV e o conteúdo vem do site, então ele se atualiza sozinho. O código está em `tv/fonte`.

## O que é cada arquivo

| Arquivo | Para quê |
| --- | --- |
| `index.html`, `app.css`, `app.js` | O app |
| `sw.js`, `manifest.webmanifest` | Instalação na tela de início e abertura rápida |
| `m3u.js` | Lê as listas importadas |
| `hls.min.js`, `dash.min.js`, `mpegts.min.js` | Bibliotecas hls.js e mpegts.js (Apache 2.0) e dash.js (BSD), que tocam as transmissões |
| `bandeiras/` | Bandeiras do projeto flag-icons (licença MIT) |
| `dados/`, `logos/` | Canais e logos, gerados pela rotina |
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
