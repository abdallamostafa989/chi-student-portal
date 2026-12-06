"""Prerequisite flow diagrams, one per programme, Arabic (RTL) or English (LTR).
Run: python3 make_diagrams.py [ar|en]  -> diagram[-en]-<dept>.html next to the working dir.
"""
import json, os, sys, html
HERE = os.path.dirname(os.path.abspath(__file__))
CUR = json.load(open(os.path.join(HERE, 'curriculum.json'), encoding='utf-8'))
DEPT = {'cs': ('Computer Science', 'علوم الحاسب'), 'mgmt': ('Business Administration', 'إدارة الأعمال'),
        'eng': ('Engineering', 'الهندسة')}
YEARS_AR = {1: 'السنة الأولى', 2: 'السنة الثانية', 3: 'السنة الثالثة', 4: 'السنة الرابعة', 5: 'السنة الخامسة'}
YEARS_EN = {1: 'Year 1', 2: 'Year 2', 3: 'Year 3', 4: 'Year 4', 5: 'Year 5'}
COLOR = {1: '#2f6f8f', 2: '#3f7f6a', 3: '#7a6a3a', 4: '#5c5f8a', 5: '#8a5c5c'}
BOX_W, BOX_H, GAP_X, GAP_Y, M = 250, 84, 56, 26, 56
TOP = 196


def layout(dept):
    mine = [c for c in CUR if c['dept'] == dept]
    nyears = max(c['year'] for c in mine)
    cols = {y: sorted([c for c in mine if c['year'] == y], key=lambda c: c['code']) for y in range(1, nyears + 1)}
    by_id = {c['id']: c for c in CUR}
    order = {1: cols[1]}
    row = {c['id']: i for i, c in enumerate(cols[1])}
    for y in range(2, nyears + 1):
        def key(c):
            pres = [by_id[p] for p in c['prereqs'] if p in by_id]
            vals = ([row.get(p['id'], 0) for p in pres if p['year'] < y]
                    or [row.get(p['id'], 0) for p in pres if p['year'] == y] or [99])
            return sum(vals) / len(vals)
        order[y] = sorted(cols[y], key=key)
        for i, c in enumerate(order[y]):
            row[c['id']] = i
    return nyears, order, by_id


def svg(dept, lang='ar'):
    en = lang == 'en'
    nyears, order, by_id = layout(dept)
    W = M * 2 + nyears * BOX_W + (nyears - 1) * GAP_X
    H = TOP + max(len(v) for v in order.values()) * (BOX_H + GAP_Y) + 84
    # geometry is built right-to-left; English mirrors every x around the page
    fx = (lambda x: W - x) if en else (lambda x: x)
    anchor = {'end': 'start', 'start': 'end', 'middle': 'middle'} if en else {'end': 'end', 'start': 'start', 'middle': 'middle'}
    pos = {}
    for y in range(1, nyears + 1):
        x = W - M - BOX_W - (y - 1) * (BOX_W + GAP_X)
        for j, c in enumerate(order[y]):
            pos[c['id']] = (x, TOP + j * (BOX_H + GAP_Y))
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
         f'font-family="Cairo, Arial, sans-serif" direction="ltr">']
    o.append(f'<rect width="{W}" height="{H}" fill="#ffffff"/>')

    def text(x, y, s, size, fill, weight=400, a='end'):
        o.append(f'<text x="{fx(x):.1f}" y="{y}" text-anchor="{anchor[a]}" font-size="{size}" '
                 f'font-weight="{weight}" fill="{fill}">{s}</text>')
    enn, ar = DEPT[dept]
    if en:
        text(W - M, 62, f'Study plan: {enn}', 30, '#142c40', 800)
        text(W - M, 92, f'Cairo Higher Institute · {nyears} years · Academic year 2026/2027', 15, '#637586')
    else:
        text(W - M, 62, f'الخطة الدراسية — {ar}', 30, '#142c40', 800)
        text(W - M, 92, f'Cairo Higher Institute · {enn} · العام الدراسي 2026/2027', 15, '#637586')
    o.append(f'<line x1="{M}" y1="108" x2="{W - M}" y2="108" stroke="#e3eaf0" stroke-width="1.5"/>')
    for y in range(1, nyears + 1):
        x = W - M - BOX_W - (y - 1) * (BOX_W + GAP_X)
        text(x + BOX_W / 2, 146, (YEARS_EN if en else YEARS_AR)[y], 21, COLOR[y], 700, 'middle')
        text(x + BOX_W / 2, 170, f'{len(order[y])} courses' if en else f'{len(order[y])} مقرر', 13, '#7a8b98', 400, 'middle')
        o.append(f'<line x1="{fx(x):.1f}" y1="180" x2="{fx(x + BOX_W):.1f}" y2="180" stroke="{COLOR[y]}" '
                 f'stroke-width="2.5" opacity="0.45"/>')
    o.append('<defs><marker id="ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" '
             'orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#8fa6b8"/></marker></defs>')
    for y in range(1, nyears + 1):
        for c in order[y]:
            x1, y1 = pos[c['id']]
            for pid in c['prereqs']:
                p = by_id.get(pid)
                if not p or pid not in pos:
                    continue
                x0, y0 = pos[pid]
                sy = y0 + BOX_H / 2
                ty = y1 + BOX_H / 2
                if p['year'] == c['year']:
                    cx = x1 - 22
                    P = [(x0, sy), (cx, sy), (cx, ty), (x1 + 1, ty)]
                else:
                    tx = x1 + BOX_W
                    P = [(x0, sy), (x0 - 34, sy), (tx + 34, ty), (tx - 1, ty)]
                d = (f'M {fx(P[0][0]):.1f} {P[0][1]} C {fx(P[1][0]):.1f} {P[1][1]}, '
                     f'{fx(P[2][0]):.1f} {P[2][1]}, {fx(P[3][0]):.1f} {P[3][1]}')
                o.append(f'<path d="{d}" fill="none" stroke="#8fa6b8" stroke-width="1.8" marker-end="url(#ah)"/>')
    for y in range(1, nyears + 1):
        for c in order[y]:
            x, yy = pos[c['id']]
            grad = 'Graduation Project' in c['name']
            rx = fx(x + BOX_W) if en else x
            o.append(f'<rect x="{min(fx(x), fx(x + BOX_W)):.1f}" y="{yy}" width="{BOX_W}" height="{BOX_H}" rx="11" '
                     f'fill="#ffffff" stroke="{"#b78938" if grad else "#dbe3ea"}" stroke-width="{2.2 if grad else 1}"/>')
            o.append(f'<rect x="{fx(x + BOX_W - 9) - (4 if en else 0):.1f}" y="{yy + 18}" width="4" height="{BOX_H - 36}" rx="2" fill="{COLOR[y]}"/>')
            if en:
                text(x + BOX_W - 22, yy + 35, html.escape(c['name']), 17, '#142c40', 700)
                text(x + BOX_W - 22, yy + 60, c['code'], 13, '#637586')
            else:
                text(x + BOX_W - 22, yy + 35, html.escape(c['arabic']), 17, '#142c40', 700)
                text(x + BOX_W - 22, yy + 60, f'{c["code"]} · {html.escape(c["name"])}', 13, '#637586')
    ly = H - 40
    if en:
        o.append(f'<path d="M {W - M - 38} {ly - 6} L {W - M} {ly - 6}" stroke="#8fa6b8" stroke-width="1.8" marker-end="url(#ah)"/>')
        o.append(f'<text x="{W - M - 48}" y="{ly}" text-anchor="end" font-size="13" fill="#637586">Arrow: pass this course first</text>')
        o.append(f'<text x="{M}" y="{ly}" font-size="13" fill="#7a8b98">Sample data · A course opens only after its prerequisite is passed · Gold border = graduation project</text>')
    else:
        o.append(f'<path d="M {M} {ly - 6} L {M + 38} {ly - 6}" stroke="#8fa6b8" stroke-width="1.8" marker-end="url(#ah)"/>')
        o.append(f'<text x="{M + 48}" y="{ly}" font-size="13" fill="#637586">السهم: لازم تنجح في المادة دي الأول</text>')
        o.append(f'<text x="{W - M}" y="{ly}" text-anchor="end" font-size="13" fill="#7a8b98">بيانات عيّنة للعرض · المقرر لا يُسجَّل إلا بعد النجاح في متطلبه · الإطار الذهبي = مشروع التخرج</text>')
    o.append('</svg>')
    return '\n'.join(o), W, H


def page(dept, lang='ar'):
    body, W, H = svg(dept, lang)
    d = 'ltr' if lang == 'en' else 'rtl'
    return (f'<!doctype html><html lang="{lang}" dir="{d}"><head><meta charset="utf-8">'
            '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">'
            f'<style>@page{{size:{W / 96 * 25.4:.2f}mm {H / 96 * 25.4:.2f}mm;margin:0}}'
            f'html,body{{margin:0;padding:0;background:#fff}}svg{{display:block;width:{W}px;height:{H}px}}</style>'
            f'</head><body>{body}</body></html>')


if __name__ == '__main__':
    lang = sys.argv[1] if len(sys.argv) > 1 else 'ar'
    pre = 'diagram-en-' if lang == 'en' else 'diagram-'
    for d in ['cs', 'mgmt', 'eng']:
        open(f'{pre}{d}.html', 'w', encoding='utf-8').write(page(d, lang))
        print(pre + d, svg(d, lang)[1:])
