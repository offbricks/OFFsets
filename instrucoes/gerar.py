#!/usr/bin/env python3
"""Gera instrucoes.html a partir de instrucoes/pt.md, en.md e da.md.
Correr na pasta do projecto:  python3 instrucoes/gerar.py
"""
import html, re, os

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)


def inline(t):
    t = html.escape(t, quote=False)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)


def md2html(md):
    out, lines, i = [], md.splitlines(), 0
    title = ''
    while i < len(lines):
        ln = lines[i].rstrip()
        if not ln:
            i += 1
            continue
        if ln.startswith('# '):
            title = ln[2:]
            i += 1
            continue
        if ln.startswith('## '):
            out.append('<h2>%s</h2>' % inline(ln[3:]))
            i += 1
            continue
        if ln.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r'-+', c) for c in cells):
                    rows.append(cells)
                i += 1
            h = '<tr>' + ''.join('<th>%s</th>' % inline(c) for c in rows[0]) + '</tr>'
            b = ''.join('<tr>' + ''.join('<td>%s</td>' % inline(c) for c in r) + '</tr>' for r in rows[1:])
            out.append('<div class="tw"><table><thead>%s</thead><tbody>%s</tbody></table></div>' % (h, b))
            continue
        m = re.match(r'(\d+\.|-) ', ln)
        if m:
            tag = 'ol' if m.group(1) != '-' else 'ul'
            items = []
            while i < len(lines) and re.match(r'(\d+\.|-) ', lines[i]):
                items.append(re.sub(r'^(\d+\.|-) ', '', lines[i]))
                i += 1
            out.append('<%s>%s</%s>' % (tag, ''.join('<li>%s</li>' % inline(x) for x in items), tag))
            continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r'(#|\||\d+\. |- )', lines[i]):
            para.append(lines[i].strip())
            i += 1
        out.append('<p>%s</p>' % inline(' '.join(para)))
    return title, '\n'.join(out)


artigos, titulos = [], {}
for lg in ('pt', 'en', 'da'):
    with open(os.path.join(AQUI, lg + '.md'), encoding='utf-8') as f:
        t, corpo = md2html(f.read())
    titulos[lg] = t
    artigos.append('<article class="man" lang="%s" data-lg="%s" hidden>\n<h1 class="mt">%s</h1>\n%s\n</article>' % (lg, lg, html.escape(t), corpo))

with open(os.path.join(AQUI, 'molde.html'), encoding='utf-8') as f:
    molde = f.read()
pagina = molde.replace('<!--ARTIGOS-->', '\n'.join(artigos))
with open(os.path.join(RAIZ, 'instrucoes.html'), 'w', encoding='utf-8') as f:
    f.write(pagina)
print('instrucoes.html gerado')
