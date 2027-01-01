#!/usr/bin/env python3
"""Monta tv/zapeia.wgt (app da TV Samsung) a partir do index.html do site. Rodar sempre que o index.html mudar."""
import os, re, zipfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); h = open(os.path.join(R, 'index.html')).read()
h = '\n'.join(l for l in h.split('\n') if not re.search(r'rel="(manifest|icon|apple-touch-icon|apple-touch-startup-image|preload)"', l))
h = h.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<script src="$WEBAPIS/webapis/webapis.js"></script>\n<base href="https://subversivo011.github.io/zapeia/">', 1)
aviso = '<div id="semrede" style="display:none;position:fixed;z-index:99;left:0;top:0;right:0;bottom:0;background:#000;color:#fff;font:28px sans-serif;text-align:center;padding-top:42vh">O Fêstiflix não carregou. Confira a internet da TV e abra de novo.</div>'
assert h.count('<script src="app.js"></script>') == 1
h = h.replace('<script src="app.js"></script>', '<script src="app.js" onerror="document.getElementById(\'semrede\').style.display=\'block\'"></script>').replace('</body>', aviso + '\n</body>')
# dentro do pacote, href="#x" seria resolvido contra o site; o desenho do nome precisa apontar para o próprio documento
open(os.path.join(R, 'tv/fonte/index.html'), 'w').write(h)
with zipfile.ZipFile(os.path.join(R, 'tv/zapeia.wgt'), 'w', zipfile.ZIP_DEFLATED) as z:
    for f in ('config.xml', 'index.html', 'icon.png'): z.write(os.path.join(R, 'tv/fonte', f), f)
print('pacote pronto', len(h))
