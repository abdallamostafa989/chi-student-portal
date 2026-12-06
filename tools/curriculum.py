"""CHI portal: curriculum + sample roster generator (source of truth).
Programmes: cs 4 years, mgmt 4 years, eng 5 years. 5 courses per year, 10 students per year per programme.
Run: python3 curriculum.py  -> writes curriculum.json and roster.json next to this file.
"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
CURRENT = 2026
PROGRAMME = {'cs': 4, 'mgmt': 4, 'eng': 5}

CS1 = [('CS101','Programming I','البرمجة ١',[],'PRG'),('CS102','Computer Mathematics','رياضيات الحاسب',[],'MTH'),
       ('CS103','Introduction to Computers','مقدمة في الحاسب',[],'INT'),('CS104','Digital Logic','المنطق الرقمي',[],'LOG'),
       ('CS105','Computer Skills','مهارات الحاسب',[],'SKL')]
CS2 = [('CS201','Programming II','البرمجة ٢',['CS101'],'PR2'),('CS202','Data Structures','هياكل البيانات',['CS201'],'DST'),
       ('CS203','Networks I','شبكات الحاسب ١',['CS103'],'NET'),('CS204','Databases I','قواعد البيانات ١',['CS103'],'DBS'),
       ('CS205','Web I','تطوير الويب ١',['CS101'],'WEB')]
CS3 = [('CS301','Networks II','شبكات الحاسب ٢',['CS203'],'NT2'),('CS302','Databases II','قواعد البيانات ٢',['CS204'],'DB2'),
       ('CS303','Web II','تطوير الويب ٢',['CS205'],'WB2'),('CS304','Software Engineering','هندسة البرمجيات',['CS202'],'SEW'),
       ('CS305','Operating Systems','نظم التشغيل',['CS202'],'OPS')]
CS4 = [('CS401','Network Security','أمن الشبكات',['CS301'],'SEC'),('CS402','Advanced Databases','قواعد البيانات المتقدمة',['CS302'],'ADB'),
       ('CS403','Mobile Applications','تطبيقات الموبايل',['CS303'],'MOB'),('CS404','Software Project Management','إدارة مشروعات البرمجيات',['CS304'],'SPM'),
       ('CS405','Graduation Project','مشروع التخرج',['CS404','CS402'],'PRJ')]
MG1 = [('MG101','Principles of Management','مبادئ الإدارة',[],'MGT'),('MG102','Principles of Accounting','مبادئ المحاسبة',[],'ACC'),
       ('MG103','Business Mathematics','رياضيات الأعمال',[],'BMT'),('MG104','Principles of Economics','مبادئ الاقتصاد',[],'ECO'),
       ('MG105','Business Communication','الاتصال الإداري',[],'COM')]
MG2 = [('MG201','Organizational Behavior','السلوك التنظيمي',['MG101'],'ORG'),('MG202','Financial Accounting','المحاسبة المالية',['MG102'],'FAC'),
       ('MG203','Marketing','التسويق',['MG101'],'MKT'),('MG204','Business Statistics','الإحصاء للأعمال',['MG103'],'STA'),
       ('MG205','Business Law','القانون التجاري',['MG104'],'LAW')]
MG3 = [('MG301','Human Resource Management','إدارة الموارد البشرية',['MG201'],'HRM'),('MG302','Marketing Management','إدارة التسويق',['MG203'],'MKM'),
       ('MG303','Managerial Accounting','المحاسبة الإدارية',['MG202'],'MAC'),('MG304','Operations Management','إدارة العمليات',['MG204'],'OPS'),
       ('MG305','Financial Management','الإدارة المالية',['MG202'],'FIN')]
MG4 = [('MG401','Strategic Management','الإدارة الاستراتيجية',['MG301'],'STR'),('MG402','Entrepreneurship','ريادة الأعمال',['MG302'],'ENT'),
       ('MG403','International Business','إدارة الأعمال الدولية',['MG303'],'ITB'),('MG404','Business Research Methods','مناهج البحث',['MG304'],'RES'),
       ('MG405','Graduation Project','مشروع التخرج',['MG401','MG404'],'PRJ')]
EN1 = [('EN101','Mathematics I','رياضيات ١',[],'M1'),('EN102','Physics I','فيزياء ١',[],'P1'),('EN103','Engineering Drawing I','الرسم الهندسي ١',[],'DR1'),
       ('EN104','Chemistry','كيمياء',[],'CHM'),('EN105','Introduction to Engineering','مقدمة في الهندسة',[],'INE')]
EN2 = [('EN201','Mathematics II','رياضيات ٢',['EN101'],'M2'),('EN202','Physics II','فيزياء ٢',['EN102'],'P2'),('EN203','Engineering Mechanics','الميكانيكا الهندسية',['EN102'],'MEC'),
       ('EN204','Electrical Circuits I','الدوائر الكهربية ١',['EN102'],'EL1'),('EN205','Engineering Drawing II','الرسم الهندسي ٢',['EN103'],'DR2')]
EN3 = [('EN301','Mathematics III','رياضيات ٣',['EN201'],'M3'),('EN302','Electrical Circuits II','الدوائر الكهربية ٢',['EN204'],'EL2'),
       ('EN303','Thermodynamics','الديناميكا الحرارية',['EN202'],'THM'),('EN304','Mechanics of Materials','مقاومة المواد',['EN203'],'MOM'),
       ('EN305','Numerical Methods','الطرق العددية',['EN201'],'NUM')]
EN4 = [('EN401','Control Systems','نظم التحكم',['EN302'],'CTL'),('EN402','Machine Design','تصميم الآلات',['EN304'],'MDS'),('EN403','Heat Transfer','انتقال الحرارة',['EN303'],'HTR'),
       ('EN404','Power Systems','نظم القوى',['EN302'],'PWR'),('EN405','Engineering Economics','اقتصاديات الهندسة',['EN301'],'EEC')]
EN5 = [('EN501','Graduation Project I','مشروع التخرج ١',['EN401','EN402'],'GP1'),('EN502','Graduation Project II','مشروع التخرج ٢',['EN501'],'GP2'),
       ('EN503','Renewable Energy','الطاقة المتجددة',['EN403'],'REN'),('EN504','Embedded Systems','الأنظمة المدمجة',['EN401'],'EMB'),
       ('EN505','Engineering Seminar','الندوة الهندسية',['EN405'],'SEM')]
BOOK = {'CS203':'network','CS204':'database','CS104':'logic','CS304':'software','CS205':'web'}
PLAN = {'cs':[CS1,CS2,CS3,CS4],'mgmt':[MG1,MG2,MG3,MG4],'eng':[EN1,EN2,EN3,EN4,EN5]}

def curriculum():
    cur=[]
    for dept, years in PLAN.items():
        for y, group in enumerate(years, start=1):
            for code, en, ar, pre, icon in group:
                cur.append(dict(dept=dept, year=y, code=code, name=en, arabic=ar,
                                prereq_codes=pre, icon=icon, book=BOOK.get(code,''), hours=3))
    ids={c['code']: i+1 for i,c in enumerate(cur)}
    for c in cur:
        c['id']=ids[c['code']]; c['prereqs']=[ids[p] for p in c['prereq_codes']]
    return cur

MALE = [('أحمد','Ahmed'),('محمد','Mohamed'),('محمود','Mahmoud'),('مصطفى','Mostafa'),('عمر','Omar'),('يوسف','Youssef'),('كريم','Karim'),('علي','Ali'),('حسن','Hassan'),('خالد','Khaled'),('طارق','Tarek'),('إبراهيم','Ibrahim'),('عبدالله','Abdullah'),('زياد','Ziad'),('هشام','Hesham'),('ياسر','Yasser'),('وليد','Walid'),('سامح','Sameh'),('أسامة','Osama'),('باسم','Basem'),('تامر','Tamer'),('شريف','Sherif'),('رامي','Ramy'),('ماجد','Maged'),('حسام','Hossam'),('إسلام','Islam'),('مؤمن','Moamen'),('هاني','Hany'),('فادي','Fady'),('نادر','Nader')]
FEMALE = [('مريم','Mariam'),('سلمى','Salma'),('منى','Mona'),('نور','Nour'),('هنا','Hana'),('آية','Aya'),('ياسمين','Yasmin'),('فاطمة','Fatma'),('إيمان','Eman'),('دعاء','Doaa'),('رنا','Rana'),('دينا','Dina'),('هبة','Heba'),('أسماء','Asmaa'),('شيماء','Shaimaa'),('نهى','Noha'),('ريم','Reem'),('جميلة','Gamila'),('ليلى','Layla'),('سارة','Sara'),('بسمة','Basma'),('هدى','Hoda'),('رحمة','Rahma'),('أمل','Amal'),('ندى','Nada'),('جنى','Jana'),('لمياء','Lamia'),('عبير','Abeer'),('وفاء','Wafaa'),('سماح','Samah')]
FAM = [('حسن','Hassan'),('عادل','Adel'),('فؤاد','Fouad'),('نبيل','Nabil'),('هاني','Hany'),('السيد','El Sayed'),('طارق','Tarek'),('مصطفى','Mostafa'),('أشرف','Ashraf'),('شريف','Sherif'),('فتحي','Fathy'),('سعيد','Said'),('رمضان','Ramadan'),('جمال','Gamal'),('صلاح','Salah'),('كمال','Kamal'),('زكي','Zaki'),('منصور','Mansour'),('عبدالرحمن','Abdelrahman'),('الشافعي','El Shafei'),('البنا','El Banna'),('عثمان','Othman'),('بدر','Badr'),('رزق','Rizk'),('ماهر','Maher'),('يوسف','Youssef'),('إسماعيل','Ismail'),('خليل','Khalil'),('عوض','Awad'),('شاكر','Shaker')]

def roster(cur):
    by_id={c['id']:c for c in cur}
    out=[]; used={'Ahmed Hassan'}
    groups={}
    for d in ['cs','mgmt','eng']:
        for y in range(1, PROGRAMME[d]+1):
            groups.setdefault(CURRENT-y+1, []).append((d,y))
    k=0
    for intake in sorted(groups, reverse=True):
        seq=0
        for d,y in groups[intake]:
            for i in range(10):
                seq+=1; k+=1
                number='%d03%04d'%(intake,seq)
                fem=(k%2==1); a,b=(k*7+3)%30,(k*11+5)%30
                while True:
                    fn=(FEMALE if fem else MALE)[a]; fm=FAM[b]
                    en='%s %s'%(fn[1],fm[1])
                    if en not in used and fn[1]!=fm[1]: break
                    b=(b+1)%30
                used.add(en)
                ar='%s %s'%(fn[0],fm[0])
                if intake==2024 and d=='cs' and i==0: ar,en='أحمد حسن','Ahmed Hassan'
                fail=''
                if y>=2 and i%5==4:
                    pool=[c for c in cur if c['dept']==d and c['year']==y-1 and any(c['id'] in x['prereqs'] for x in cur)]
                    fail=pool[(i+y)%len(pool)]['code']
                fees='active'
                if intake==2026 and d=='eng' and i==9: fees='unpaid'
                if intake==2026 and d=='mgmt' and i==9: fees='paid'
                out.append(dict(number=number, name_ar=ar, name_en=en, dept=d, year=y,
                                programme_years=PROGRAMME[d], fees=fees, fail_code=fail,
                                username=en[0].upper()+'.'+number, password=number))
    return out

if __name__=='__main__':
    cur=curriculum(); ros=roster(cur)
    json.dump(cur, open(os.path.join(HERE,'curriculum.json'),'w'), ensure_ascii=False, indent=1)
    json.dump(ros, open(os.path.join(HERE,'roster.json'),'w'), ensure_ascii=False, indent=1)
    print('courses', len(cur), 'students', len(ros),
          'blocked', sum(1 for r in ros if r['fail_code']))
