#!/usr/bin/env python3
"""Monta tv/festiflix-lg.ipk a partir de tv/fonte-lg. Rodar só quando algo de lá mudar: o pacote leva só um carregador, e o app vem do site."""
import gzip, io, json, os, tarfile
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); F = os.path.join(R, 'tv/fonte-lg'); info = json.load(open(f'{F}/appinfo.json')); ID, V, DATA = info['id'], info['version'], 1798830000
def pacote(itens):
    b = io.BytesIO()
    with tarfile.open(fileobj=b, mode='w', format=tarfile.USTAR_FORMAT) as t:
        for nome, d in itens:
            i = tarfile.TarInfo(nome); i.mtime = DATA
            if d is None: i.type, i.mode = tarfile.DIRTYPE, 0o777; t.addfile(i)
            else: i.size, i.mode = len(d), 0o644; t.addfile(i, io.BytesIO(d))
    return gzip.compress(b.getvalue(), 9, mtime=DATA)
arqs = [(a, open(f'{F}/{a}', 'rb').read()) for a in sorted(os.listdir(F))]; A, P = f'usr/palm/applications/{ID}/', f'usr/palm/packages/{ID}/'
dados = pacote([(x, None) for x in ('usr/', 'usr/palm/', 'usr/palm/applications/', 'usr/palm/packages/', A, P)] + [(A + a, d) for a, d in arqs] + [(P + 'packageinfo.json', json.dumps({'id': ID, 'version': V, 'app': ID}, indent=2).encode())])
controle = pacote([('control', f'Package: {ID}\nVersion: {V}\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: {sum(len(d) for _, d in arqs)}\nMaintainer: N/A <nobody@example.com>\nDescription: This is a webOS application.\nwebOS-Package-Format-Version: 2\nwebOS-Packager-Version: x.y.x\n'.encode())])
with open(os.path.join(R, 'tv/festiflix-lg.ipk'), 'wb') as s:
    s.write(b'!<arch>\n')
    for nome, d in (('debian-binary', b'2.0\n'), ('control.tar.gz', controle), ('data.tar.gz', dados)): s.write(f'{nome:<16}{DATA:<12}{0:<6}{0:<6}{"100644":<8}{len(d):<10}`\n'.encode() + d + (b'\n' if len(d) % 2 else b''))
print('pacote LG pronto', V, os.path.getsize(os.path.join(R, 'tv/festiflix-lg.ipk')))
