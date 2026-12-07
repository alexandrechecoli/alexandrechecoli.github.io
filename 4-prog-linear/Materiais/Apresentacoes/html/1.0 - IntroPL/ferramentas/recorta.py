"""recorta.py pdf pagina x0 y0 x1 y1 saida.svg -- recorta um trecho de uma página do PDF como SVG vetorial"""
import pymupdf, sys, subprocess, os
pdf, pg, x0, y0, x1, y1, out = sys.argv[1], int(sys.argv[2]), *map(float, sys.argv[3:7]), sys.argv[7]
src = pymupdf.open(pdf)
r = pymupdf.Rect(x0, y0, x1, y1)
d = pymupdf.open(); p = d.new_page(width=r.width, height=r.height)
p.show_pdf_page(p.rect, src, pg - 1, clip=r)
tmp = out[:-4] + '.tmp.pdf'; d.save(tmp)
subprocess.run(['pdftocairo', '-svg', '-noshrink', '-nocenter', tmp, out], check=True)
os.remove(tmp)
print(out, round(r.width, 3), round(r.height, 3), os.path.getsize(out))
