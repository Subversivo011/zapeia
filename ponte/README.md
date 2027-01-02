# Ponte do Zapeia

Navegadores não tocam links `http` dentro de um site `https`. Esta ponte, na sua conta gratuita da Cloudflare, busca o canal em `http` e entrega em `https`.

O passo a passo está no Zapeia, em Importar, no quadro "Tocar tudo aqui dentro". A ponte só atende quem tem a senha.

Da versão 2 em diante, ela também leva à API da TorBox os pedidos do `resolver.js`, porque a TorBox recusa pedidos vindos do navegador. A versão 3 inclui o pedido de conversão (`createstream`), que faz MKV, AVI e HEVC tocarem em qualquer navegador. A versão 4 traduz para o português do Brasil as sinopses que só existem em outra língua, com a IA da Cloudflare (Workers AI), que tem uma cota grátis por dia. A versão 5 guarda quem aceitou cada convite da família, só com o nome e o gatinho, num banco D1 ligado com o nome `DB` (tabelas `convites (id TEXT PRIMARY KEY, q INTEGER NOT NULL)` e `pessoas (convite TEXT NOT NULL, pessoa TEXT NOT NULL, n TEXT NOT NULL, a TEXT NOT NULL, d INTEGER NOT NULL, q INTEGER NOT NULL, PRIMARY KEY (convite, pessoa))`). Sem o banco, o resto da ponte funciona igual. A chave da TorBox vai no cabeçalho de cada pedido e não fica guardada na ponte.

Para atualizar uma ponte que já existe, troque o código dela pelo `worker.js` desta pasta.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Subversivo011/zapeia/tree/main/ponte)
