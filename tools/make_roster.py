"""Roster of the 130 sample students: roster.csv, roster.xlsx (if openpyxl exists) and roster.html (print to PDF).
Grouped by department, then year. Run from the repo root: python3 tools/make_roster.py
"""
import json, os, csv, html
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ros = json.load(open(os.path.join(HERE, 'roster.json'), encoding='utf-8'))
DEPT = [('cs', 'علوم الحاسب', 'Computer Science'), ('mgmt', 'إدارة الأعمال', 'Business Administration'), ('eng', 'الهندسة', 'Engineering')]
FEES = {'active': 'مفعّل', 'paid': 'مدفوع (بانتظار التفعيل)', 'unpaid': 'غير مدفوع'}
YEAR = {1: 'السنة الأولى', 2: 'السنة الثانية', 3: 'السنة الثالثة', 4: 'السنة الرابعة', 5: 'السنة الخامسة'}
COLS = ['الرقم الجامعي', 'اسم المستخدم', 'كلمة المرور', 'الاسم', 'Name', 'القسم', 'السنة', 'حالة المصاريف']

def rows():
    for d, ar, en in DEPT:
        for y in range(1, 6):
            for r in sorted((r for r in ros if r['dept'] == d and r['year'] == y), key=lambda r: r['number']):
                yield r, d, ar, en, y

table = [[r['number'], r['username'], r['password'], r['name_ar'], r['name_en'], ar, YEAR[y], FEES[r['fees']]] for r, d, ar, en, y in rows()]
with open(os.path.join(ROOT, 'roster.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f); w.writerow(COLS); w.writerows(table)
try:
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Roster'; ws.sheet_view.rightToLeft = True
    ws.append(COLS)
    for c in ws[1]:
        c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='174F70'); c.alignment = Alignment(horizontal='center')
    for t in table:
        ws.append(t)
    for col, wd in zip('ABCDEFGH', [14, 18, 14, 22, 26, 18, 16, 24]):
        ws.column_dimensions[col].width = wd
    ws.freeze_panes = 'A2'
    wb.save(os.path.join(ROOT, 'roster.xlsx'))
    print('xlsx written')
except ImportError:
    print('openpyxl missing, xlsx skipped')

out = ['<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet">'
       '<style>@page{size:A4 landscape;margin:12mm}body{font-family:Cairo,Arial,sans-serif;color:#142c40;font-size:10.5px}h1{font-size:20px;margin:0 0 2px}h2{font-size:15px;margin:0 0 6px;color:#174f70}'
       'h3{font-size:12px;margin:10px 0 4px}.note{color:#637586;font-size:10px;margin-bottom:8px}.sec{page-break-before:always}.sec:first-of-type{page-break-before:auto}'
       'table{border-collapse:collapse;width:100%;margin-bottom:6px}th,td{border:1px solid #dfe7ed;padding:3px 6px;text-align:right}th{background:#eef4f8}td.l{direction:ltr;text-align:left}tr{page-break-inside:avoid}</style></head><body>']
first = True
for d, ar, en in DEPT:
    out.append(f'<section class="sec"><h1>كشف الطلاب · {ar}</h1><div class="note">{en} · بيانات عيّنة للعرض · العام الدراسي 2026/2027 · كلمة المرور الافتراضية = الرقم الجامعي</div>')
    for y in range(1, 6):
        rs = sorted((r for r in ros if r['dept'] == d and r['year'] == y), key=lambda r: r['number'])
        if not rs: continue
        out.append(f'<h3>{YEAR[y]} · {len(rs)} طلاب</h3><table><tr><th>الرقم الجامعي</th><th>اسم المستخدم</th><th>كلمة المرور</th><th>الاسم</th><th>Name</th><th>حالة المصاريف</th></tr>')
        for r in rs:
            out.append(f'<tr><td class="l">{r["number"]}</td><td class="l">{html.escape(r["username"])}</td><td class="l">{r["password"]}</td><td>{html.escape(r["name_ar"])}</td><td class="l">{html.escape(r["name_en"])}</td><td>{FEES[r["fees"]]}</td></tr>')
        out.append('</table>')
    out.append('</section>')
out.append('</body></html>')
open(os.path.join(ROOT, 'roster.html'), 'w', encoding='utf-8').write('\n'.join(out))
print(len(table), 'rows')
