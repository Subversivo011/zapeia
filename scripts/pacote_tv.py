#!/usr/bin/env python3
"""Monta o app da TV Samsung. O pacote (tv/zapeia.wgt) leva só um carregador: a cada entrada ele busca tv/app.html no site.
tv/app.html é a cópia do index.html preparada para a TV. Rodar sempre que o index.html mudar; o pacote só muda se tv/fonte mudar."""
import os, re, zipfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); h = open(os.path.join(R, 'index.html')).read()
h = '\n'.join(l for l in h.split('\n') if not re.search(r'rel="(manifest|icon|apple-touch-icon|apple-touch-startup-image|preload)"', l))
# a página é montada depois de carregada, e aí document.write apagaria tudo: a folha clara entra como elemento
velho = """document.write('<link rel="stylesheet" href="claro.css" id="folhaclara">')"""; assert h.count(velho) == 1
h = h.replace(velho, "var f=document.createElement('link');f.rel='stylesheet';f.href='claro.css';f.id='folhaclara';document.head.appendChild(f)"); assert 'document.write' not in h
h = h.replace('<link rel="stylesheet" href="celular.css">', '<link rel="stylesheet" href="celular.css">\n<link rel="stylesheet" href="tv.css">', 1); assert 'tv.css' in h
# os arquivos que a TV vai pedir logo em seguida começam a baixar junto com os estilos, e não só depois deles
adianta = ''.join('<link rel="preload" as="script" href="%s">\n' % u for u in ('m3u.js', 'app.js', 'icones/abertura.js', 'tv.js')) + ''.join('<link rel="preload" as="fetch" crossorigin href="%s">\n' % u for u in ('dados/brasil.json', 'dados/info.json', 'icones/abertura.m4a'))
h = h.replace('<link rel="stylesheet" href="app.css">', adianta + '<link rel="stylesheet" href="app.css">', 1); assert adianta in h
open(os.path.join(R, 'tv/app.html'), 'w').write(h)
# data fixa: o arquivo só fica diferente quando o conteúdo dele muda
with zipfile.ZipFile(os.path.join(R, 'tv/zapeia.wgt'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in ('config.xml', 'index.html', 'icon.png'):
        i = zipfile.ZipInfo(f, (2027, 1, 2, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, open(os.path.join(R, 'tv/fonte', f), 'rb').read())
print('pacote pronto', len(h))
