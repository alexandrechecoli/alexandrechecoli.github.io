"""Correções nas figuras do Ipe/Inkscape da aula 1.0 (revisão de 2026-12-05), feitas direto no PDF
(não há Ipe na máquina). Uso (da pasta da aula):  python html/ferramentas/corrige_figuras_202612.py

- dieta2–5: no Ipe estava "\\textbf Proteina" (o \\textbf sem chaves deixava só a 1ª letra em negrito, e faltava o
  acento). Os rótulos Proteína, Gordura, R$/kg e Demanda são redesenhados inteiros em negrito, como contornos da
  LM Roman 10 Bold (a fonte embutida não tem o "í"), num tamanho que cabe na célula; Demanda centralizado.
- dantzig, good_will_hunting1–2, dantzig_vs_assigment_1–2: "George. B Dantzig" -> "George B. Dantzig".
- dantzig_vs_assigment_2: hifenização "especial-|ista" -> "especia-|lista" (espaços reajustados nas 2 linhas).
- USA5: programa factível (NO -> 100 e 150; NE -> 80 e 50; S -> 200); seta NO -> 100 copiada do USA4.
Em todas, a fonte XML do Ipe embutida (objeto /Type /Ipe) também é atualizada. Originais em img/originais/.
"""
import os, re, shutil, sys
import pymupdf as fitz
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

AULA = os.environ.get('AULA10') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
IMG = os.path.join(AULA, 'img')
ORIG = os.path.join(IMG, 'originais')
BOLD = r'C:/Users/x-eco/AppData/Local/Programs/MiKTeX/fonts/opentype/public/lm/lmroman10-bold.otf'


class PdfPen(BasePen):
    def __init__(self, gs, s, dx, dy):
        super().__init__(gs); self.o = []; self.s = s; self.dx = dx; self.dy = dy
    def _p(self, pt):
        return '%.3f %.3f' % (pt[0] * self.s + self.dx, pt[1] * self.s + self.dy)
    def _moveTo(self, p): self.o.append(self._p(p) + ' m')
    def _lineTo(self, p): self.o.append(self._p(p) + ' l')
    def _curveToOne(self, a, b, c): self.o.append(' '.join(self._p(x) for x in (a, b, c)) + ' c')
    def _closePath(self): self.o.append('h')


_font = TTFont(BOLD)
_gs = _font.getGlyphSet()
_cmap = _font.getBestCmap()


def largura(txt, size):
    return sum(_gs[_cmap[ord(ch)]].width for ch in txt) * size / 1000.0


def contorno(txt, size, x0, y0):
    """Operadores PDF que desenham txt (preenchido) com a base em (x0, y0)."""
    out, x = [], x0
    for ch in txt:
        g = _gs[_cmap[ord(ch)]]
        pen = PdfPen(_gs, size / 1000.0, x, y0)
        g.draw(pen)
        out += pen.o
        x += g.width * size / 1000.0
    return '\n'.join(out) + '\nf\n'


def backup(nome, destino=None):
    os.makedirs(ORIG, exist_ok=True)
    dst = os.path.join(ORIG, destino or nome)
    if not os.path.exists(dst):
        shutil.copy2(os.path.join(IMG, nome), dst)


def troca_ipe_xml(d, pares):
    for x in range(1, d.xref_length()):
        if d.xref_is_stream(x) and d.xref_get_key(x, 'Type') == ('name', '/Ipe'):
            s = d.xref_stream(x).decode('utf-8')
            for a, b in pares:
                s = s.replace(a, b)
            d.update_stream(x, s.encode('utf-8'))


def salva(d, nome):
    tmp = os.path.join(IMG, nome + '.tmp')
    d.save(tmp, garbage=1, deflate=True)
    d.close()
    os.replace(tmp, os.path.join(IMG, nome))


# ---------------------------------------------------------------- dieta
TAM = 9.0          # tamanho (unidades do form; o Ipe escala por 1.5) dos rótulos em negrito
ROTULOS = {        # trecho do form original -> (texto novo, centralizar em [x0, x1] do form ou None)
    b'[(P)]TJ/F29 9.9626 Tf 7.832 0 Td [(roteina)]TJ': ('Proteína', None),
    b'[(G)]TJ/F29 9.9626 Tf 9.008 0 Td [(ordura)]TJ': ('Gordura', None),
    b'[(R$/kg)]TJ': ('R$/kg', None),
    b'[(D)]TJ/F29 9.9626 Tf 8.786 0 Td [(emanda)]TJ': ('Demanda', (-2.397, 42.936)),  # célula 332.2–400.2 pt
}


def corrige_dieta(nome):
    backup(nome)
    d = fitz.open(os.path.join(IMG, nome))
    n = 0
    for x in range(1, d.xref_length()):
        if not d.xref_is_stream(x):
            continue
        try:
            s = d.xref_stream(x)
        except Exception:
            continue
        for chave, (txt, cel) in ROTULOS.items():
            if chave in s and b'BT' in s:
                cm = float(re.search(rb'1 0 0 1 0 (-?[\d.]+) cm', s).group(1))
                td = float(re.search(rb'Tf 0 ([\d.]+) Td', s).group(1))
                base = cm + td
                w = largura(txt, TAM)
                x0 = 0.0 if cel is None else (cel[0] + cel[1]) / 2 - w / 2
                novo = '0 0 0 rg 0 0 0 RG\n' + contorno(txt, TAM, x0, base) + '0 g 0 G\n'
                d.update_stream(x, novo.encode('latin1'))
                bb = '[%.3f -3 %.3f 9]' % (min(-1, x0 - 1), max(x0 + w + 1, 10))
                d.xref_set_key(x, 'BBox', bb)
                n += 1
    troca_ipe_xml(d, [('\\textbf Proteina', '\\textbf{Proteína}'), ('\\textbf Gordura', '\\textbf{Gordura}'),
                      ('\\textbf Demanda', '\\textbf{Demanda}'), ('>R\\$/kg<', '>\\textbf{R\\$/kg}<')])
    salva(d, nome)
    print(nome, 'rótulos trocados:', n)


# ---------------------------------------------------------------- Dantzig
GEORGE = (b'[(George.)-444(B)-334(Dan)28(tzig)]TJ', b'[(George)-333(B.)-333(Dan)28(tzig)]TJ')
ESPEC = (b'[(Dan)28(tzig)-447(virou)-448(um)-447(esp)-28(e)1(cial-)]TJ 0 -11.955 Td '
         b'[(ista)-338(em)-338(criar)-338(planejamen)28(tos)]TJ',
         b'[(Dan)28(tzig)-540(virou)-541(um)-540(esp)-28(e)1(cia-)]TJ 0 -11.955 Td '
         b'[(lista)-245(em)-245(criar)-245(planejamen)28(tos)]TJ')


def corrige_dantzig(nome):
    backup(nome)
    d = fitz.open(os.path.join(IMG, nome))
    n = 0
    for x in range(1, d.xref_length()):
        if not d.xref_is_stream(x):
            continue
        try:
            s = d.xref_stream(x)
        except Exception:
            continue
        t = s.replace(*GEORGE).replace(*ESPEC)
        if t != s:
            d.update_stream(x, t)
            n += 1
    troca_ipe_xml(d, [('George. B Dantzig', 'George B. Dantzig')])
    salva(d, nome)
    print(nome, 'forms trocados:', n)


# ---------------------------------------------------------------- USA5
def corrige_usa5():
    backup('USA5.pdf', 'USA5_2026-11-13.pdf')     # o original de antes de 13/11 já está como USA5.pdf
    d4 = fitz.open(os.path.join(IMG, 'USA4.pdf'))
    s4 = d4[0].read_contents().decode('latin1')
    # seta NO -> depósito de 100 (no USA4 é o 1º trecho da polilinha 100 <- NO -> 50, com a 1ª ponta)
    m = re.search(r'q 1 0 0 1 0 0 cm\n(\S+ \S+) m (\S+ \S+) l (\S+ \S+) l S Q\n'
                  r'(0 0 0 rg 0 0 0 RG \S+ w\nq [^\n]*cm\n(?:[^\n]*\n)*?\S+ \S+ m B\* Q)\n', s4)
    assert m and m.group(1).startswith('66.'), 'seta NO->100 não encontrada no USA4'
    seta = 'q 1 0 0 1 0 0 cm\n%s m %s l S Q\n%s\n' % (m.group(1), m.group(2), m.group(4))

    d = fitz.open(os.path.join(IMG, 'USA5.pdf'))
    p = d[0]
    s = p.read_contents().decode('latin1')
    i0 = s.index('q 1 0 0 1 0 0 cm\n272.68 117.602 m')   # início das setas
    i1 = s.index('0.32549 0.309804 0.54902 rg BT')        # início dos números
    blocos = s[i0:i1].split('0.749999 w\n')
    assert len(blocos) == 4
    # [0]: polilinha 150 <- NO -> 80 + 2 pontas; [1]: S -> 100 + ponta; [2]: 50 <- S -> 200 + 2 pontas; [3]: NE
    def pontas(b):
        return re.findall(r'0 0 0 rg 0 0 0 RG \S+ w\nq [^\n]*cm\n(?:[^\n]*\n)*?\S+ \S+ m B\* Q\n', b)
    b1, b2, b3 = blocos[0], blocos[1], blocos[2]
    assert '74.207 83.062 l 379.23 111.75 l S Q' in b1 and '68.121 173.852 l S Q' in b2 and '120.285 222.703 l 281.324' in b3
    p1 = pontas(b1); p3 = pontas(b3)
    assert len(p1) == 2 and len(pontas(b2)) == 1 and len(p3) == 2
    # NO -> 150 fica; NO -> 80 sai
    b1n = b1.replace('74.207 83.062 l 379.23 111.75 l S Q', '74.207 83.062 l S Q').replace(p1[1], '')
    # S -> 100 sai inteiro; entra NO -> 100
    b2n = seta
    # S -> 200 fica; S -> 50 sai
    b3n = b3.replace('223.363 175.094 m 120.285 222.703 l 281.324 239.676 l S Q',
                     '120.285 222.703 m 281.324 239.676 l S Q').replace(p3[0], '')
    novo = s[:i0] + '0.749999 w\n'.join([b1n, b2n, b3n, blocos[3]]) + s[i1:]
    xref = p.get_contents()[0]
    d.update_stream(xref, novo.encode('latin1'))
    salva(d, 'USA5.pdf')
    print('USA5.pdf: programa trocado')


if __name__ == '__main__':
    for f in ['dieta2.pdf', 'dieta3.pdf', 'dieta4.pdf', 'dieta5.pdf']:
        corrige_dieta(f)
    for f in ['dantzig.pdf', 'good_will_hunting1.pdf', 'good_will_hunting2.pdf',
              'dantzig_vs_assigment_1.pdf', 'dantzig_vs_assigment_2.pdf']:
        corrige_dantzig(f)
    corrige_usa5()
