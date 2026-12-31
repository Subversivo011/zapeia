"""Prepara os logos para o fundo preto: tira o fundo chapado e clareia o que sumiria no escuro."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def luz(rgb): return rgb @ np.array([.2126, .7152, .0722])

def tirar_fundo(a):
    """Remove fundo branco ou preto que encosta na borda. Devolve (imagem, é uma plaquinha?)."""
    al = a[..., 3]; borda = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    cheios = borda[borda[:, 3] > 240]
    if len(cheios) < .86 * len(borda): return a, False
    cor = np.median(cheios[:, :3], axis=0); iguais = np.abs(cheios[:, :3] - cor).max(1) < 18
    if iguais.mean() < .75: return a, True
    if not (cor.min() > 222 or cor.max() < 34): return a, True          # cor própria: fica como plaquinha
    dist = np.abs(a[..., :3] - cor).max(2); parecido = dist < 26
    rot, _ = nd.label(parecido); nas_bordas = np.unique(np.concatenate([rot[0], rot[-1], rot[:, 0], rot[:, -1]])); nas_bordas = nas_bordas[nas_bordas > 0]
    fora = np.isin(rot, nas_bordas); sobra = (~fora) & (al > 40)
    if sobra.mean() < .015: return a, True
    a = a.copy(); perto = nd.binary_dilation(fora, iterations=2) & ~fora
    a[..., 3] = np.where(fora, 0, al)
    alfa = np.clip(dist / 90., 0, 1); m = perto & (alfa < 1)             # borda suave: tira a mistura com o fundo antigo
    f = np.maximum(alfa, .05)[..., None]; a[..., :3] = np.where(m[..., None], np.clip((a[..., :3] - cor * (1 - f)) / f, 0, 255), a[..., :3]); a[..., 3] = np.where(m, al * alfa, a[..., 3])
    return a, False

def clarear(a):
    """Letra a letra: o que é escuro vira claro, e cor escura demais ganha brilho."""
    vis = a[..., 3] > 60; rot, n = nd.label(vis, structure=np.ones((3, 3)))
    if not n: return a
    rgb = a[..., :3] / 255.; L = luz(rgb); idx = np.arange(1, n + 1)
    visivel = nd.mean((L > .30).astype(float), rot, idx)
    alvo = np.concatenate([[False], np.asarray(visivel) < .38])[rot]
    if not alvo.any(): return a
    mx, mn = rgb.max(2), rgb.min(2); l = (mx + mn) / 2; c = mx - mn
    s = np.where(c < 1e-6, 0, c / np.maximum(1 - np.abs(2 * l - 1), 1e-6))
    neutro = (s < .28) | (mx < .16)
    novo = np.where(neutro[..., None], (1 - l * .55)[..., None] * np.array([1., .985, 1.]), 0)
    # cor escura: sobe a claridade guardando o tom, e só mistura branco no que ainda ficar apagado (azuis, roxos)
    li = np.maximum(l, .5); k = (1 - np.abs(2 * li - 1)) / np.maximum(1 - np.abs(2 * l - 1), 1e-6)
    viva = np.clip(li[..., None] + (rgb - l[..., None]) * np.minimum(k, 6)[..., None], 0, 1)
    y = luz(viva); viva = viva + (1 - viva) * np.clip((.22 - y) / (1 - y), 0, 1)[..., None]
    novo = np.where(neutro[..., None], novo, viva); out = a.copy()
    troca = alvo & (L < .42); out[..., :3] = np.where(troca[..., None], novo * 255, a[..., :3])
    return out

def tratar(im):
    a = np.asarray(im.convert('RGBA')).astype(float); a, placa = tirar_fundo(a)
    if not placa:
        a = clarear(a); v = a[..., 3] > 120
        if v.any():                                                      # logo todo cinza: puxa para o branco
            p = a[v][:, :3]; teto = np.percentile(p.max(1), 95)
            if np.percentile(p.max(1) - p.min(1), 95) < 40 and teto < 225: a[..., :3] = np.clip(a[..., :3] * 240 / max(teto, 40), 0, 255)
    im = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')
    cx = im.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()
    return (im.crop(cx) if cx else im), placa
