"""Use case and architecture diagrams for the report (English labels).
Run: python3 make_report_diagrams.py -> usecase.html, architecture.html in the working directory.
"""
INK, MUTED, LINE, BLUE = '#142c40', '#637586', '#8fa6b8', '#174f70'
FONT = 'font-family="Cairo, Arial, sans-serif"'


def wrap(body, W, H):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" {FONT}>' \
          f'<rect width="{W}" height="{H}" fill="#fff"/>' \
          '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">' \
          f'<path d="M0 0L10 5L0 10z" fill="{LINE}"/></marker>' \
          '<marker id="o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">' \
          f'<path d="M1 1L9 5L1 9" fill="none" stroke="{MUTED}" stroke-width="1.4"/></marker></defs>' + body + '</svg>'
    return ('<!doctype html><html><head><meta charset="utf-8">'
            '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">'
            f'<style>@page{{size:{W / 96 * 25.4:.2f}mm {H / 96 * 25.4:.2f}mm;margin:0}}html,body{{margin:0;background:#fff}}'
            f'svg{{display:block;width:{W}px;height:{H}px}}</style></head><body>{svg}</body></html>')


def T(x, y, s, size=16, fill=INK, w=400, a='middle'):
    return f'<text x="{x}" y="{y}" text-anchor="{a}" font-size="{size}" font-weight="{w}" fill="{fill}">{s}</text>'


def usecase():
    W, H = 1640, 920
    o = [T(60, 62, 'Use Case Diagram', 30, INK, 800, 'start'),
         T(60, 92, 'Registration eligibility is checked on the server. A course can be dropped only while it has no published grade.', 15, MUTED, 400, 'start')]
    bx0, bx1, by0, by1 = 230, 1390, 130, 850
    o.append(f'<rect x="{bx0}" y="{by0}" width="{bx1 - bx0}" height="{by1 - by0}" fill="none" stroke="#5b6b78" stroke-width="1.6"/>')
    o.append(T(810, by0 + 32, 'CHI Student Portal - Course Registration System', 17, INK, 700))

    def ell(cx, cy, label, w=320, h=54, fill='#ffffff', stroke='#5b6b78'):
        return (f'<ellipse cx="{cx}" cy="{cy}" rx="{w / 2}" ry="{h / 2}" fill="{fill}" stroke="{stroke}" stroke-width="1.3"/>'
                + T(cx, cy + 5, label, 14.5, INK))

    def actor(x, y, name):
        return (f'<circle cx="{x}" cy="{y - 38}" r="13" fill="#fff" stroke="#3b4a56" stroke-width="2"/>'
                f'<path d="M{x} {y - 25}V{y + 20}M{x - 28} {y - 8}H{x + 28}M{x} {y + 20}L{x - 22} {y + 56}M{x} {y + 20}L{x + 22} {y + 56}" '
                'stroke="#3b4a56" stroke-width="2" fill="none"/>' + T(x, y + 84, name, 17, INK, 700))
    ys = [300 + 72 * i for i in range(8)]
    student = ['View Profile and Dashboard', 'View Study Plan and Curriculum Map', 'Register Course', 'Drop Course',
               'Submit Sheet', 'View Grades', 'View Library', 'Pay Fees and Activate Account']
    admin = ['Manage Students', 'Confirm Fees', 'Manage Courses', 'Manage Student Registrations',
             'Manage Sheets', 'View Submissions', 'Manage Grades']
    sx, ax, ix = 480, 1210, 850
    ay = [300 + 72 * i for i in range(7)]
    py = 540
    # actor links first (under shapes)
    sa = (110, 540)
    aa = (1520, 540)
    for y in ys:
        o.append(f'<path d="M{sa[0] + 24} {py - 5}L{sx - 160} {y}" stroke="#5b6b78" stroke-width="1.1" fill="none"/>')
    for y in ay:
        o.append(f'<path d="M{aa[0] - 24} {py - 5}L{ax + 160} {y}" stroke="#5b6b78" stroke-width="1.1" fill="none"/>')
    # sign in, elbow links outside the boundary
    o.append(f'<path d="M{sa[0]} {py - 25}V{by0 + 85}H{ix - 150}" stroke="#5b6b78" stroke-width="1.1" fill="none" transform="translate(0,0)"/>')
    o.append(f'<path d="M{aa[0]} {py - 25}V{by0 + 85}H{ix + 150}" stroke="#5b6b78" stroke-width="1.1" fill="none"/>')
    o.append(ell(ix, by0 + 85, 'Sign In / Sign Out', 300, 50, '#eef3f7'))
    for i, s in enumerate(student):
        o.append(ell(sx, ys[i], s))
    for i, s in enumerate(admin):
        o.append(ell(ax, ay[i], s))
    # includes
    inc = [(2, 'Validate Prerequisites and Fees'), (3, 'Check Course Has No Published Grade')]
    for i, lab in inc:
        y = ys[i]
        o.append(f'<path d="M{sx + 160} {y}L{ix - 150} {y}" stroke="{MUTED}" stroke-width="1.3" stroke-dasharray="6 5" fill="none" marker-end="url(#o)"/>')
        o.append(T((sx + 160 + ix - 150) / 2, y - 8, '&lt;&lt;include&gt;&gt;', 12, MUTED))
        o.append(ell(ix, y, lab, 300, 54, '#f7f9fb'))
    o.append(actor(*sa, 'Student'))
    o.append(actor(*aa, 'Admin'))
    return wrap(''.join(o), W, H)


def box(x, y, w, h, title, sub='', fill='#ffffff', stroke='#cfd9e1', tw=15):
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{fill}" stroke="{stroke}" stroke-width="1.3"/>'
    if sub:
        s += T(x + w / 2, y + h / 2 - 3, title, tw, INK, 700) + T(x + w / 2, y + h / 2 + 18, sub, 12, MUTED)
    else:
        s += T(x + w / 2, y + h / 2 + 5, title, tw, INK, 700)
    return s


def arrow(x1, y1, x2, y2, both=False):
    m = ' marker-start="url(#a)"' if both else ''
    return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{LINE}" stroke-width="2" fill="none" marker-end="url(#a)"{m}/>'


def architecture():
    W, H = 1500, 1110
    o = [T(60, 62, 'System Architecture', 30, INK, 800, 'start'),
         T(60, 92, 'Three layers: browser interface, PHP application, MySQL database. Every rule is enforced on the server.', 15, MUTED, 400, 'start')]
    L = [(130, 250, '#eef4f8', 'Presentation Layer', 'Browser: HTML5, CSS3, JavaScript, Arabic RTL'),
         (470, 290, '#eff6f2', 'Application Layer', 'PHP 8 on Apache or Nginx'),
         (880, 190, '#f7f3ea', 'Data Layer', 'MySQL or MariaDB')]
    for y, h, f, t, s in L:
        o.append(f'<rect x="60" y="{y}" width="1380" height="{h}" rx="16" fill="{f}" stroke="#d6e0e7" stroke-width="1.3"/>')
        o.append(T(90, y + 34, t, 20, BLUE, 800, 'start'))
        o.append(T(90, y + 56, s, 13, MUTED, 400, 'start'))
    # presentation
    px = [('Sign In and Sign Up', 'one plain form'), ('Student Dashboard', 'profile, year, fees'),
          ('Study Plan and Curriculum', 'prerequisites shown'), ('Course Registration', 'blocked with reason'),
          ('Sheets, Grades, Library', 'student pages'), ('Admin Console', 'students, courses, grades')]
    for i, (a, b) in enumerate(px):
        o.append(box(90 + i * 222, 220, 202, 80, a, b, tw=14))
    o.append(T(750, 342, 'Single page app: app.js renders every page, all requests go through one fetch wrapper', 13, MUTED))
    # arrow presentation -> application
    o.append(arrow(750, 360, 750, 470, True))
    o.append(T(766, 405, 'JSON over HTTPS (fetch), session cookie, CSRF token', 13, MUTED, 600, 'start'))
    # application
    o.append(box(90, 545, 1260, 56, 'API Router - api.php', 'one endpoint, action name selects the handler', '#ffffff'))
    ax = [('Authentication', 'password_hash, sessions', 90), ('Registration Rules', 'prerequisites, year from ID', 360),
          ('Admin Services', 'students, courses, grades', 630), ('Sheets and Library', 'submissions, notes', 900),
          ('Upload Handler', 'upload.php, type and size checks', 1170)]
    for a, b, x in ax:
        o.append(box(x, 650, 180, 80, a, b, tw=14))
        o.append(arrow(x + 90, 601, x + 90, 650))
    # application -> data
    for x in (250, 450, 720, 990):
        o.append(arrow(x, 730, x, 940))
    o.append(T(270, 800, 'PDO prepared statements', 13, MUTED, 600, 'start'))
    o.append(arrow(1260, 730, 1260, 950))
    # data
    tabs = ['users', 'courses', 'registrations', 'grades', 'sheets', 'submissions']
    o.append(f'<rect x="90" y="940" width="1000" height="90" rx="12" fill="#ffffff" stroke="#e1d6bd" stroke-width="1.3"/>')
    o.append(T(104, 960, 'MySQL tables', 12, MUTED, 600, 'start'))
    for i, t in enumerate(tabs):
        o.append(box(106 + i * 160, 972, 146, 46, t, '', '#fbfaf5', '#e1d6bd', 14))
    o.append(box(1170, 950, 180, 72, 'uploads/', 'student solution files', '#ffffff', '#e1d6bd', 14))
    o.append(T(750, 1092, 'Sample data is seeded by database.sql. login_attempts keeps failed sign-ins for throttling.', 13, MUTED))
    return wrap(''.join(o), W, H)


if __name__ == '__main__':
    open('usecase.html', 'w', encoding='utf-8').write(usecase())
    open('architecture.html', 'w', encoding='utf-8').write(architecture())
    print('ok')
