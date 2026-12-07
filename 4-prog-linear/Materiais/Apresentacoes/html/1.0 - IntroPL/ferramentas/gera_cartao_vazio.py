"""Gera html/ferramentas/cartao_vazio.tex: o cartão do frame 46 em branco (todos os dígitos, sem furos nem texto),
com o comando \\cartaoVazio{escala}. Roda o html/ferramentas/gera_cartao.py com o texto vazio e troca nome e destino."""
import io, os, sys
aula = sys.argv[1]
src = io.open(os.path.join(aula, 'html', 'ferramentas', 'gera_cartao.py'), encoding='utf-8').read()
rep = [
    ("TEXTO = sys.argv[1] if len(sys.argv) > 1 else 'MIN Z = 5.5X1 + 24X2 + 11X3 + 25X4'", "TEXTO = ''"),
    ("\\\\newcommand{\\\\cartaoPerfurado}", "\\\\newcommand{\\\\cartaoVazio}"),
    ("out = os.path.join(AULA, 'cartao_perfurado.tex')", "out = os.path.join(AULA, 'html', 'ferramentas', 'cartao_vazio.tex')"),
]
rep.append((r"L.append('\t\\fill[cartaoFuro] %s;' % ' '.join(rets))", "pass"))   # sem a linha vazia dos furos
for a, b in rep:
    assert src.count(a) == 1, a
    src = src.replace(a, b)
exec(compile(src, 'gera_cartao.py', 'exec'),
     {'__file__': os.path.join(aula, 'html', 'ferramentas', 'gera_cartao.py'), '__name__': '__main__'})
