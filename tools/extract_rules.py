#!/usr/bin/env python3
"""Extrae las frases del reglamento (PDF) por columnas, con huella sha1, sección y página.
Uso: python3 tools/extract_rules.py <pdf> [salida.json]
No guarda el texto completo: huella + primeras palabras (el PDF es el original)."""
import sys, re, json, hashlib, warnings
warnings.filterwarnings('ignore')
import pymupdf as fitz

def norm(s):
    s = s.replace('\u00ad', '').replace('\u2019', "'").replace('\u2018', "'").replace('\u201c', '"').replace('\u201d', '"')
    return re.sub(r'\s+', ' ', s).strip()

def page_blocks(pg):
    W = pg.rect.width
    bl = [b for b in pg.get_text('blocks') if b[6] == 0 and b[4].strip()]
    mid = W / 2
    def col(b):
        if b[2] - b[0] > W * 0.6: return 0          # bloque a todo el ancho: primero
        return 1 if (b[0] + b[2]) / 2 < mid else 2
    bl.sort(key=lambda b: (col(b), round(b[1]), b[0]))
    return bl

SEC = re.compile(r'^([A-Z]\d{1,2})\.\s')
SUB = re.compile(r'^([a-z])\.\s')
def sentences(text):
    t = norm(text)
    parts = re.split(r'(?<=[.!?;:])\s+(?=[A-ZÀ-Ý"\'(0-9•\-])', t)
    return [p for p in (x.strip() for x in parts) if len(p) >= 12]

def extract(pdf):
    d = fitz.open(pdf); out = []; sec = '-'; let = ''
    for pn in range(len(d)):
        for b in page_blocks(d[pn]):
            # texto del bloque con marcas de estado (sección / letra del apartado) para asignar cada frase
            marks = []; buf = ''
            for line in b[4].split('\n'):
                nl = norm(line)
                m = SEC.match(nl)
                if m: sec = m.group(1); let = ''
                else:
                    m2 = SUB.match(nl)
                    if m2: let = m2.group(1)
                marks.append((len(buf), sec, let)); buf += line + ' '
            txt = norm(buf)
            for s in sentences(buf):
                if re.fullmatch(r'[\d\W]+', s) or re.fullmatch(r'\d+\s*\|\s*INTERSTELLAR.*', s) or 'INTERSTELLAR |' in s and len(s) < 40: continue
                i = txt.find(s[:30]); st = (sec, let)
                if i >= 0:
                    # la marca más reciente cuyo desplazamiento (en texto normalizado aproximado) no supera i
                    ratio = len(buf) / max(1, len(txt)); pos = i * ratio
                    for off, sc, lt in marks:
                        if off <= pos: st = (sc, lt)
                h = hashlib.sha1(norm(s).lower().encode()).hexdigest()[:12]
                out.append({'h': h, 'sec': st[0], 'l': st[1], 'p': pn + 1, 'w': ' '.join(norm(s).split()[:9])})
    return out

if __name__ == '__main__':
    r = extract(sys.argv[1])
    if len(sys.argv) > 2: json.dump(r, open(sys.argv[2], 'w'), ensure_ascii=False)
    print(len(r), 'frases;', len({x['h'] for x in r}), 'huellas únicas')
