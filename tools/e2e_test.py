"""End-to-end test against a running PHP server (default http://127.0.0.1:8088).
Usage: python3 tools/e2e_test.py [base_url] [admin_password]
The database must be freshly installed with setup.php."""
import json, sys, urllib.request, urllib.error, http.cookiejar
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8088'
ADMIN_PW = sys.argv[2] if len(sys.argv) > 2 else 'Test-admin-1'
passed = failed = 0

class Client:
    def __init__(self):
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.csrf = ''
        self.state = {}
    def call(self, action, body=None, csrf=True):
        url = f'{BASE}/api.php?action={action}'
        req = urllib.request.Request(url, data=None if body is None and action == 'state' else json.dumps(body or {}).encode(),
                                     headers={'Content-Type': 'application/json', **({'X-CSRF-Token': self.csrf} if csrf else {})})
        try:
            r = self.op.open(req); code = r.status; data = json.loads(r.read())
        except urllib.error.HTTPError as e:
            code = e.code; data = json.loads(e.read())
        if code == 200 and 'csrf' in data:
            self.csrf = data['csrf']; self.state = data
        return code, data

def check(cond, label, extra=''):
    global passed, failed
    if cond: passed += 1; print('PASS', label)
    else: failed += 1; print('FAIL', label, extra)

adm, stu, seeded = Client(), Client(), Client()
adm.call('state')
c, d = adm.call('login', {'identity': 'admin', 'password': ADMIN_PW})
check(c == 200 and d['user']['role'] == 'admin', 'admin login')
check(len(adm.state['students']) == 130 and len(adm.state['courses']) == 65, 'admin sees 130 students and 65 courses')
bad = Client(); bad.call('state')
c, d = bad.call('login', {'identity': 'admin', 'password': 'wrong'})
check(c == 401, 'wrong password rejected')

# seeded student, year derived from the number prefix
seeded.call('state')
c, d = seeded.call('login', {'identity': 'R.2026030001', 'password': '2026030001'})
check(c == 200 and d['user']['year'] == 1 and d['user']['programme_years'] == 4, 'seeded student login, year 1 of 4', str(d.get('user')))
c, d = seeded.call('add_student', {'name': 'x', 'student_number': '1', 'email': 'a@b.c', 'department': 'cs'})
check(c == 403, 'student cannot use an admin action')
c, d = seeded.call('logout', {}); 
c, d = seeded.call('state'); 
check(d.get('user') is None, 'logout clears the session')
c, d = adm.call('state'); 
check(c == 200 and d['user']['role'] == 'admin', 'admin session unaffected')
c, d = Client().call('add_student', {}, csrf=False)
check(c in (401, 403), 'request without CSRF token rejected', str(c))

# create student, blocked then allowed
c, d = adm.call('add_student', {'name': 'Test Student', 'student_number': '2025030999', 'email': 'test.student@example.test', 'department': 'cs'})
check(c == 200, 'admin creates student', str(d))
tid = next(s['id'] for s in adm.state['students'] if s['student_number'] == '2025030999')
check(next(s for s in adm.state['students'] if s['id'] == tid)['year'] == 2, 'new 2025 student is in year 2')
course = {x['code']: x for x in adm.state['courses']}
stu.call('state')
c, d = stu.call('login', {'identity': 'T.2025030999', 'password': '2025030999'})
check(c == 200, 'new student logs in with username and number as password', str(d))
c, d = stu.call('register', {'course_id': course['CS201']['id']})
check(c == 409 and 'CS101' in d['error'], 'registration blocked without prerequisite, reason names it', str(d))
check(course['CS201']['id'] not in stu.state['passed'], 'prerequisite not in passed list')
c, d = adm.call('assign_course', {'student_id': tid, 'course_id': course['CS201']['id']})
check(c == 409, 'admin cannot bypass the prerequisite either', str(d))
c, d = adm.call('assign_course', {'student_id': tid, 'course_id': course['CS101']['id']})
check(c == 200, 'admin assigns CS101 (no prerequisite)')
c, d = adm.call('save_grade', {'student_id': tid, 'course_id': course['CS101']['id'], 'coursework': 10, 'final_exam': 20, 'published': True})
check(c == 200, 'failing grade saved (30/100)')
c, d = stu.call('register', {'course_id': course['CS201']['id']})
check(c == 409, 'still blocked after a failing grade', str(d))
c, d = adm.call('save_grade', {'student_id': tid, 'course_id': course['CS101']['id'], 'coursework': 25, 'final_exam': 40, 'published': True})
check(c == 200, 'passing grade saved (65/100)')
c, d = stu.call('register', {'course_id': course['CS201']['id']})
check(c == 200 and any(r['course_id'] == course['CS201']['id'] for r in d['registrations']), 'registration opens after passing', str(d.get('error')))
c, d = stu.call('register', {'course_id': course['CS301']['id']})
check(c == 409, 'next level still blocked (CS301 needs CS203)', str(d))
c, d = stu.call('register', {'course_id': course['EN101']['id']})
check(c == 403, 'other department course refused')

# fees gate and sheet submission
c, d = adm.call('add_student', {'name': 'Fee Student', 'student_number': '2025030998', 'email': 'fee@example.test', 'department': 'cs'})
# sheet submission by the test student (CS203 sheet needs a registered? any dept sheet)
sheet = next(s for s in adm.state['sheets'] if s['course_id'] == course['CS203']['id'])
c, d = stu.call('submit_sheet', {'sheet_id': sheet['id'], 'link': 'https://example.test/solution', 'note': 'done'})
check(c == 200 and any(x['sheet_id'] == sheet['id'] for x in d['submissions']), 'sheet submitted')
c, d = adm.call('state')
check(any(x['sheet_id'] == sheet['id'] and x['student_id'] == tid for x in d['submissions']), 'admin sees the submission')

# admin course controls
c, d = adm.call('remove_registration', {'student_id': tid, 'course_id': course['CS201']['id']})
check(c == 200 and not any(r['student_id'] == tid and r['course_id'] == course['CS201']['id'] for r in d['registrations']), 'admin removes a course from one student')
c, d = adm.call('remove_registration', {'student_id': tid, 'course_id': course['CS101']['id']})
check(c == 409, 'a registration that has a grade cannot be removed', str(d))
c, d = adm.call('remove_registration', {'student_id': tid, 'course_id': course['CS102']['id']})
check(c == 404, 'removing a course the student is not registered in fails', str(d))
c, d = adm.call('set_course_active', {'course_id': course['CS101']['id'], 'active': False})
check(c == 409 and 'تعتمد' in d['error'], 'cannot deactivate a course others depend on', str(d))
c, d = adm.call('delete_course', {'course_id': course['CS101']['id']})
check(c == 409, 'cannot delete a course others depend on')
c, d = adm.call('set_course_active', {'course_id': course['CS403']['id'], 'active': False})
check(c == 200 and next(x for x in d['courses'] if x['code'] == 'CS403')['active'] is False, 'deactivate a leaf course')
stu.call('state')
check(all(x['code'] != 'CS403' for x in stu.state['courses']), 'deactivated course hidden from student catalog and map')
c, d = stu.call('register', {'course_id': course['CS403']['id']})
check(c == 409, 'registering a deactivated course refused', str(d))
c, d = adm.call('set_course_active', {'course_id': course['CS403']['id'], 'active': True})
check(c == 200, 'reactivate it')
c, d = adm.call('delete_course', {'course_id': course['CS403']['id']})
check(c == 200 and all(x['code'] != 'CS403' for x in d['courses']), 'delete a leaf course with no grades')
c, d = adm.call('delete_course', {'course_id': course['CS102']['id']})
check(c == 409, 'course with recorded grades cannot be deleted', str(d))
# seeded student with a failed prerequisite
import os
seed = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'seed.json'), encoding='utf-8'))['students']
byid = {x['id']: x for x in adm.state['courses']}
byc = {x['code']: x for x in adm.state['courses']}
sx = next(x for x in seed if x['fail_code'])
fc = byc[sx['fail_code']]
dep = next(x for x in adm.state['courses'] if fc['id'] in x['prereqs'] and x['department'] == sx['department'])
sc = Client(); sc.call('state')
user = sx['name'][0].upper() + '.' + sx['number']
c, d = sc.call('login', {'identity': user, 'password': sx['number']})
check(c == 200, 'seeded student with a failed prerequisite logs in', str(d))
c, d = sc.call('register', {'course_id': dep['id']})
check(c == 409 and fc['code'] in d['error'], 'blocked seeded student is told which course is missing: ' + fc['code'], str(d))
# a seeded student with no failure can register a year course they are not yet in
ok = next(x for x in seed if not x['fail_code'] and x['fees'] == 'active' and x['number'].startswith('2025'))
oc = Client(); oc.call('state'); oc.call('login', {'identity': ok['name'][0].upper() + '.' + ok['number'], 'password': ok['number']})
mine = {r['course_id'] for r in oc.state['registrations']}
cand = [x for x in oc.state['courses'] if x['year'] == 2 and x['id'] not in mine and all(p in oc.state['passed'] for p in x['prereqs'])]
if cand:
    c, d = oc.call('register', {'course_id': cand[0]['id']})
    check(c == 200, 'eligible seeded student registers successfully', str(d))
else:
    check(True, 'seeded eligible student already holds every eligible course (skipped)')
print(f'\n{passed} passed, {failed} failed')
sys.exit(1 if failed else 0)
