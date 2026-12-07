"""sinais.py aula.pdf frame.passo:pagina [...]   (rodar da pasta da aula; usa html/index.html)

Compara as linhas de base dos sinais = ≤ ≥ das fórmulas KaTeX do HTML (medidas no Chrome sem interface, com
sinais_inj.js) com os mesmos sinais no PDF (PyMuPDF). Cada linha de um sistema/modelo tem o seu sinal, então dá o
deslocamento de cada linha (dy > 0: HTML mais abaixo; dx > 0: mais à direita). Criado na aula 2.0 de PO I: a
comparação por imagem erra até ~1 pt e o meio das linhas do PDF não serve para sistemas com \\left\\{.
Variável CHROME_PROF: pasta de perfil do Chrome (padrão: %TEMP%\\chrome_profs)."""
import os, re, subprocess, sys, html as H
import pymupdf

AQUI = os.path.dirname(os.path.abspath(__file__))
pdf, alvos = sys.argv[1], [a.split(':') for a in sys.argv[2:]]
pasta = os.path.abspath('html')
js = 'window.__ALVOS = [%s];\n' % ','.join('"%s"' % a[0] for a in alvos) + open(os.path.join(AQUI, 'sinais_inj.js'), encoding='utf-8').read()
open(os.path.join(pasta, '__sinais.js'), 'w', encoding='utf-8').write(js)
src = open(os.path.join(pasta, 'index.html'), encoding='utf-8').read().replace('</body>', '<script src="__sinais.js"></script></body>')
open(os.path.join(pasta, '__sinais.html'), 'w', encoding='utf-8').write(src)
prof = os.environ.get('CHROME_PROF') or os.path.join(os.environ.get('TEMP', '/tmp'), 'chrome_profs')
url = 'file:///' + os.path.join(pasta, '__sinais.html').replace('\\', '/').replace(' ', '%20') + '?estatico'
try:
    dom = subprocess.run([r'C:\Program Files\Google\Chrome\Application\chrome.exe', '--headless=new', '--disable-gpu',
                          '--user-data-dir=' + prof, '--window-size=1210,681', '--virtual-time-budget=250000',
                          '--dump-dom', url], capture_output=True).stdout.decode('utf-8')
finally:
    os.remove(os.path.join(pasta, '__sinais.html')); os.remove(os.path.join(pasta, '__sinais.js'))
m = re.search(r'<pre id="medidas">(.*?)</pre>', dom, re.S)
if not m:
    sys.exit('SEM MEDIDAS')
blocos, cur = {}, None
for l in H.unescape(m.group(1)).splitlines():
    if l.startswith('### '):
        cur = l[4:].strip(); blocos[cur] = []
    elif l.startswith('R ') and cur:
        _, y, x, t = l.split(' ', 3); blocos[cur].append((float(y), float(x), t))
doc = pymupdf.open(pdf)
REL = '=≤≥'
for fp, pg in alvos:
    sinais = []
    for b in doc[int(pg) - 1].get_text('rawdict')['blocks']:
        for ln in b.get('lines', []):
            for sp in ln['spans']:
                for c in sp['chars']:
                    if c['c'] in REL and 30 < c['origin'][1] < 240:
                        sinais.append((c['origin'][1], c['bbox'][0], c['c']))
    print('== %s (p%s)' % (fp, pg))
    for (y, x, t) in sorted(b for b in blocos.get(fp, []) if b[2] in REL):
        cand = [p for p in sinais if p[2] == t and abs(p[1] - x) < 8 and abs(p[0] - y) < 8]
        if not cand:
            print('   %7.2f %7.2f %s  sem par' % (y, x, t)); continue
        p = min(cand, key=lambda p: abs(p[0] - y) + abs(p[1] - x))
        print('   %7.2f %7.2f %s  dy %+.2f  dx %+.2f' % (y, x, t, y - p[0], x - p[1]))
