#!/usr/bin/env python3
"""Refaz o logo em todo lugar a partir das medidas dele: icones/marca.svg, nome.svg, icone.svg, o nome no index.html e os ícones em PNG do site, das TVs e do programa de PC.
Os PNGs usam as mesmas peças da abertura (icones/abertura.js). Precisa do playwright com o Chrome e do Pillow. Depois de rodar: scripts/pacote_tv.py, scripts/pacote_lg.py e aumentar a versão em pc/package.json."""
import base64, io, json, math, os, re
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ab = open(f'{R}/icones/abertura.js').read()
LETRAS = ''.join(''.join(l) for l in json.loads(re.search(r'var LETRAS = (\[\[.*?\]\]),', ab).group(1)))
ACENTO = 'M640.6 1235L697.2 1300.2L664.4 1300.2L640.6 1283.9L616.8 1300.2L584 1300.2Z'; X, Y = 930.8, 792.9
def n(v): return ('%.1f' % v).rstrip('0').rstrip('.')
def redondo(lado, r):
    x, x2, y, y2 = X - lado / 2 / math.sqrt(3), X + lado / math.sqrt(3), Y - lado / 2, Y + lado / 2; c, s = r / 2, r * math.sqrt(3) / 2
    return f'M{n(x - r)} {n(y)}A{r} {r} 0 0 1 {n(x + c)} {n(y - s)}L{n(x2 + c)} {n(Y - s)}A{r} {r} 0 0 1 {n(x2 + c)} {n(Y + s)}L{n(x + c)} {n(y2 + s)}A{r} {r} 0 0 1 {n(x - r)} {n(y2)}Z'
def tri(cx, cy, w, h): return f'M{n(cx)} {n(cy - h / 2)}L{n(cx + w / 2)} {n(cy + h / 2)}L{n(cx - w / 2)} {n(cy + h / 2)}Z'
def grad(i, x1, y1, x2, y2, ps): return f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"' + (f' stop-opacity="{a[0]}"' if a else '') + '/>' for o, c, *a in ps) + '</linearGradient>'
def marca():
    d = grad('a', 740, 480, 1180, 1120, [(0, '#eef0f4'), (.5, '#d3d9de'), (1, '#aeb9c0')]) + grad('b', 740, 500, 1120, 1080, [(0, '#fff'), (.35, '#f3f4f7'), (1, '#dce1e5')]) + grad('c', 790, 560, 1060, 1010, [(0, '#fff'), (.38, '#f2f4f7'), (1, '#dee2e7')]) + grad('d', 0, 633, 0, 886, [(0, '#c4ccd3'), (.42, '#d3d9de'), (.66, '#fff'), (.86, '#eceff2'), (1, '#c6ced5')]) + grad('e', 0, 648, 0, 877, [(0, '#c41b26'), (1, '#a0111b')]) + grad('f', 894, 672, 972, 865, [(0, '#f4494f'), (.42, '#e8242c'), (1, '#d31a22')])
    d += '<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="17"/></filter><clipPath id="g"><path d="' + redondo(499.3, 88) + '"/></clipPath>'
    return d, f'<path d="{redondo(499.3, 98)}" fill="url(#a)"/><path d="{redondo(499.3, 88)}" fill="url(#b)"/><g clip-path="url(#g)"><path d="{redondo(499.3, 88)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="13"/><path d="{redondo(457.5, 49)}" fill="#5c6a96" fill-opacity=".62" transform="translate(2 14)" filter="url(#s)"/></g><path d="{redondo(457.5, 49)}" fill="#f9fafb"/><path d="{redondo(457.5, 42)}" fill="url(#c)"/><path d="{tri(939, 759.5, 296, 253)}" fill="url(#d)"/><path d="{tri(939, 762.5, 264, 229)}" fill="url(#e)"/><path d="{tri(939, 768.5, 223, 193)}" fill="url(#f)"/>'
SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s">%s</svg>'; defs, m = marca()
open(f'{R}/icones/marca.svg', 'w').write(SVG % ('684 441 638 704', f'<defs>{defs}</defs>{m}'))
VB = '396 1232 1143 265'; nome = f'<path d="{LETRAS}" fill="currentColor" fill-rule="evenodd" stroke="none"/><path d="{ACENTO}" fill="#e81f2a" stroke="none"/>'
open(f'{R}/icones/nome.svg', 'w').write(SVG % (VB, nome.replace('currentColor', '#fff')))
h = open(f'{R}/index.html').read(); h, k = re.subn(r'<symbol id="nomefe".*?</symbol>', lambda _: f'<symbol id="nomefe" viewBox="{VB}">{nome}</symbol>', h, flags=re.S); assert k == 1; open(f'{R}/index.html', 'w').write(h)
z = .765 * 512 / 695.6; fundo = '<linearGradient id="h" x1="0" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="#6a2fd6"/><stop offset=".5" stop-color="#411a96"/><stop offset="1" stop-color="#1f0b4f"/></linearGradient><radialGradient id="i" cx=".5" cy=".46" r=".6"><stop offset="0" stop-color="#9650ff" stop-opacity=".5"/><stop offset="1" stop-color="#1e0850" stop-opacity="0"/></radialGradient>'
open(f'{R}/icones/icone.svg', 'w').write(SVG % ('0 0 512 512', f'<defs>{defs}{fundo}</defs><rect width="512" height="512" rx="115" fill="url(#h)"/><rect width="512" height="512" rx="115" fill="url(#i)"/><g transform="translate(256 256) scale({z:.4f}) translate(-969.6 -792.9)">{m}</g>'))
# f: {w, alto: altura do play em relação ao fundo, raio, margem}. O centro é o ponto que deixa as três pontas à mesma distância da borda
DESENHA = """f=>{const P=Abertura.pecas,q=document.createElement('canvas');q.width=q.height=f.w;const c=q.getContext('2d'),m=f.margem||0,w=f.w-2*m,r=f.raio||0;c.translate(m,m);
if(r){c.beginPath();c.moveTo(r,0);c.arcTo(w,0,w,w,r);c.arcTo(w,w,0,w,r);c.arcTo(0,w,0,0,r);c.arcTo(0,0,w,0,r);c.closePath();c.clip()}
let g=c.createLinearGradient(0,0,w*.45,w);g.addColorStop(0,'#6a2fd6');g.addColorStop(.5,'#411a96');g.addColorStop(1,'#1f0b4f');c.fillStyle=g;c.fillRect(0,0,w,w);g=c.createRadialGradient(w*.5,w*.46,0,w*.5,w*.46,w*.6);g.addColorStop(0,'rgba(150,80,255,.5)');g.addColorStop(1,'rgba(30,8,80,0)');c.fillStyle=g;c.fillRect(0,0,w,w);
const z=f.alto*w/695.6;c.translate(w/2,w/2);c.scale(z,z);c.translate(-969.6,-792.9);const p=P.placa(Math.max(z,.35)),a=P.aura();c.globalAlpha=.42;c.globalCompositeOperation='lighter';c.drawImage(a.c,a.x,a.y,a.w,a.h);c.globalCompositeOperation='source-over';c.globalAlpha=.55;c.shadowColor='rgba(10,2,40,.9)';c.shadowBlur=70*z;c.shadowOffsetY=26*z;P.redondo(c,499.3,96);c.fillStyle='#1c0a45';c.fill();c.shadowColor='transparent';c.globalAlpha=1;c.imageSmoothingQuality='high';c.drawImage(p.c,p.x,p.y,p.w,p.h);c.translate(P.ALVO.x,P.ALVO.y);P.vermelho(c,1,P.ALVO.w,P.ALVO.h);return q.toDataURL('image/png')}"""
A = .765; ICONES = {'icones/icone-512.png': {'w': 512}, 'icones/icone-192.png': {'w': 192}, 'icones/icone-180.png': {'w': 180}, 'icones/icone-mascara.png': {'w': 512, 'alto': .66}, 'tv/fonte/icon.png': {'w': 512}, 'tv/fonte-lg/icone-130.png': {'w': 130}, 'tv/fonte-lg/icone-80.png': {'w': 80}, 'pc/icone.png': {'w': 512, 'raio': 112}, 'pc/icone-mac.png': {'w': 1024, 'raio': 185, 'margem': 100}}
from PIL import Image
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(channel=None if os.path.exists('/usr/bin/google-chrome') else 'chrome', executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None, args=['--force-color-profile=srgb']); g = b.new_page(); g.set_content('<body></body>'); g.add_script_tag(path=f'{R}/icones/abertura.js')
    for a, f in ICONES.items(): im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(DESENHA, {'alto': A, **f}).split(',')[1]))); (im if f.get('raio') else im.convert('RGB')).save(f'{R}/{a}', optimize=True); print(a, im.size)  # sem cantos, sem transparência: o iPhone e as TVs pintariam de preto
    b.close()
