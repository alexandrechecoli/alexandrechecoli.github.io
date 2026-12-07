"""paginas.py arquivo.nav [paginas...] -> linhas "pagina frame.passo" (todas, ou só as pedidas)"""
import re, sys
nav = open(sys.argv[1], encoding='latin-1').read()
fp = re.findall(r'\\beamer@framepages\s*\{(\d+)\}\{(\d+)\}', nav)
want = set(int(x) for x in sys.argv[2:])
for k, (a, b) in enumerate(fp, 1):
    for p in range(int(a), int(b) + 1):
        if not want or p in want:
            print(p, '%d.%d' % (k, p - int(a) + 1))
