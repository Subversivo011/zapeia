#!/usr/bin/env python3
"""Recolhe os cadastros que os aparelhos mandaram (cadastro.js) e guarda no ramo `cadastros`, um arquivo por pessoa.
Tudo chega trancado: aqui só se confere o formato. O nome do arquivo é o sha256 da senha de gravação, que só o dono do cadastro tem, então ninguém grava por cima do cadastro de outra pessoa.
Os arquivos ficam em _perfis/, e a publicação copia para dados/cadastros do site."""
import hashlib, json, os, re, subprocess, sys, time, urllib.request
SERV = ('https://ntfy.sh', 'https://ntfy.adminforge.de', 'https://ntfy.hostux.net')
TOPICO, RAMO, PASTA = os.environ.get('TOPICO', 'festiflix-cadastros-1'), 'cadastros', '_perfis'
VERSOES, TETO, MAIS = 3, 3800, 30000   # versões guardadas de cada um, tamanho máximo e quantas pessoas cabem
DESDE = 1798913310000   # o que é de antes da estreia são os testes
PEDACO, PEDACOS, MALAS = 3600, 60, 400   # a mala (tudo o que a pessoa cadastrou) vem em pedaços: tamanho, quantos e quantas por vez


def git(*a, em=None, pode=False):
    r = subprocess.run(['git', *a], cwd=em, capture_output=True, text=True)
    if r.returncode and not pode: raise SystemExit('git ' + ' '.join(a) + ': ' + r.stderr[-300:])
    return r


def mensagens(s, topico, maximo):
    t = urllib.request.urlopen(urllib.request.Request(f'{s}/{topico}/json?poll=1&since=all', headers={'User-Agent': 'festiflix'}), timeout=40).read(maximo).decode('utf-8', 'replace')
    for linha in t.split('\n'):
        try:
            x = json.loads(linha)
            if x.get('event') == 'message': yield json.loads(x['message'])
        except Exception: continue


def certo(x): return isinstance(x, dict) and isinstance(x.get('w'), str) and re.fullmatch(r'[0-9a-f]{64}', x['w']) and type(x.get('q')) is int and DESDE < x['q'] < (time.time() + 900) * 1000


def mala(s, x):
    """Junta os pedaços de uma mala. Só serve inteira."""
    p = {}
    for y in mensagens(s, x['t'], 60_000_000):
        if certo(y) and y.get('v') == 2 and (y['w'], y['q'], y.get('n')) == (x['w'], x['q'], x['n']) and type(y.get('i')) is int and isinstance(y.get('c'), str) and len(y['c']) <= PEDACO: p[y['i']] = y['c']
    c = ''.join(p.get(i, '\0') for i in range(x['n']))
    return c if re.fullmatch(r'[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{20,}', c) else None


def recolher(tem):
    novos, avisos = {}, {}
    for s in SERV:
        n = 0
        try:
            for x in mensagens(s, TOPICO, 40_000_000):
                if not certo(x): continue
                f = hashlib.sha256(x['w'].encode()).hexdigest()
                if x.get('v') == 1 and isinstance(x.get('c'), str) and re.fullmatch(r'[A-Za-z0-9+/=]{16}\.[A-Za-z0-9+/=]{20,%d}' % TETO, x['c']):
                    n += 1
                    if f not in novos or x['q'] > novos[f][0]: novos[f] = [x['q'], x['c']]
                elif x.get('v') == 2 and isinstance(x.get('t'), str) and re.fullmatch(r'fxc[0-9a-f]{32}', x['t']) and type(x.get('n')) is int and 0 < x['n'] <= PEDACOS:
                    n += 1; avisos.setdefault(f, []).append((x['q'], s, x))
        except Exception as e: print(s, 'não respondeu:', e); continue
        print(s, n, 'recados')
    for f, l in list(avisos.items())[:MALAS]:
        for q, s, x in sorted(l, key=lambda a: -a[0]):   # a mais nova que estiver inteira
            if q <= tem(f): break
            try: c = mala(s, x)
            except Exception as e: print('mala', f[:8], 'em', s, 'não veio:', e); continue
            if c: novos[f] = [q, c]; break
    return novos


def main():
    git('worktree', 'remove', '--force', PASTA, pode=True); git('worktree', 'prune', pode=True)
    if git('fetch', '-q', '--depth=1', 'origin', f'+refs/heads/{RAMO}:refs/remotes/origin/{RAMO}', pode=True).returncode == 0:
        git('worktree', 'add', '-q', '--force', '-B', RAMO, PASTA, f'origin/{RAMO}')
    elif git('ls-remote', '--exit-code', '--heads', 'origin', RAMO, pode=True).returncode == 2:   # ainda não existe: nasce vazio
        git('worktree', 'add', '-q', '--force', '--detach', PASTA); git('checkout', '-q', '--orphan', RAMO, em=PASTA); git('rm', '-rfq', '.', em=PASTA, pode=True)
    else: raise SystemExit('o ramo dos cadastros não respondeu')
    mudou, ja = 0, len([f for f in os.listdir(PASTA) if f.endswith('.json')])
    def tem(f):
        cam = os.path.join(PASTA, f + '.json'); return max([v[0] for v in json.load(open(cam)).get('l', [])] or [0]) if os.path.exists(cam) else 0
    for f, (q, c) in recolher(tem).items():
        cam = os.path.join(PASTA, f + '.json'); l = []
        if os.path.exists(cam): l = json.load(open(cam)).get('l', [])
        elif ja >= MAIS: continue
        else: ja += 1
        if any(v[0] >= q for v in l): continue
        l = sorted([[q, c]] + l, reverse=True)[:1 if len(c) > TETO + 20 else VERSOES]; json.dump({'l': l}, open(cam, 'w'), separators=(',', ':')); mudou += 1
    print(mudou, 'cadastros novos ou mudados,', ja, 'no total')
    if mudou:
        git('add', '-A', em=PASTA)
        git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-qm', 'Cadastros', em=PASTA)
        if git('push', '-q', 'origin', f'HEAD:refs/heads/{RAMO}', em=PASTA, pode=True).returncode: print('não deu para guardar agora; vai de novo na próxima')


if __name__ == '__main__': main()
