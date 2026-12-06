'use strict';
const Demo = (() => {
 const key='chi_portal_demo_v6';
 const courses=[
  {id:1,code:'CS101',name:"Programming I",arabic:"البرمجة ١",hours:3,icon:'PRG',book:'',department:'cs',year:1,prereqs:[]},
  {id:2,code:'CS102',name:"Computer Mathematics",arabic:"رياضيات الحاسب",hours:3,icon:'MTH',book:'',department:'cs',year:1,prereqs:[]},
  {id:3,code:'CS103',name:"Introduction to Computers",arabic:"مقدمة في الحاسب",hours:3,icon:'INT',book:'',department:'cs',year:1,prereqs:[]},
  {id:4,code:'CS104',name:"Digital Logic",arabic:"المنطق الرقمي",hours:3,icon:'LOG',book:'logic',department:'cs',year:1,prereqs:[]},
  {id:5,code:'CS105',name:"Computer Skills",arabic:"مهارات الحاسب",hours:3,icon:'SKL',book:'',department:'cs',year:1,prereqs:[]},
  {id:6,code:'CS201',name:"Programming II",arabic:"البرمجة ٢",hours:3,icon:'PR2',book:'',department:'cs',year:2,prereqs:[1]},
  {id:7,code:'CS202',name:"Data Structures",arabic:"هياكل البيانات",hours:3,icon:'DST',book:'',department:'cs',year:2,prereqs:[6]},
  {id:8,code:'CS203',name:"Networks I",arabic:"شبكات الحاسب ١",hours:3,icon:'NET',book:'network',department:'cs',year:2,prereqs:[3]},
  {id:9,code:'CS204',name:"Databases I",arabic:"قواعد البيانات ١",hours:3,icon:'DBS',book:'database',department:'cs',year:2,prereqs:[3]},
  {id:10,code:'CS205',name:"Web I",arabic:"تطوير الويب ١",hours:3,icon:'WEB',book:'web',department:'cs',year:2,prereqs:[1]},
  {id:11,code:'CS301',name:"Networks II",arabic:"شبكات الحاسب ٢",hours:3,icon:'NT2',book:'',department:'cs',year:3,prereqs:[8]},
  {id:12,code:'CS302',name:"Databases II",arabic:"قواعد البيانات ٢",hours:3,icon:'DB2',book:'',department:'cs',year:3,prereqs:[9]},
  {id:13,code:'CS303',name:"Web II",arabic:"تطوير الويب ٢",hours:3,icon:'WB2',book:'',department:'cs',year:3,prereqs:[10]},
  {id:14,code:'CS304',name:"Software Engineering",arabic:"هندسة البرمجيات",hours:3,icon:'SEW',book:'software',department:'cs',year:3,prereqs:[7]},
  {id:15,code:'CS305',name:"Operating Systems",arabic:"نظم التشغيل",hours:3,icon:'OPS',book:'',department:'cs',year:3,prereqs:[7]},
  {id:16,code:'CS401',name:"Network Security",arabic:"أمن الشبكات",hours:3,icon:'SEC',book:'',department:'cs',year:4,prereqs:[11]},
  {id:17,code:'CS402',name:"Advanced Databases",arabic:"قواعد البيانات المتقدمة",hours:3,icon:'ADB',book:'',department:'cs',year:4,prereqs:[12]},
  {id:18,code:'CS403',name:"Mobile Applications",arabic:"تطبيقات الموبايل",hours:3,icon:'MOB',book:'',department:'cs',year:4,prereqs:[13]},
  {id:19,code:'CS404',name:"Software Project Management",arabic:"إدارة مشروعات البرمجيات",hours:3,icon:'SPM',book:'',department:'cs',year:4,prereqs:[14]},
  {id:20,code:'CS405',name:"Graduation Project",arabic:"مشروع التخرج",hours:3,icon:'PRJ',book:'',department:'cs',year:4,prereqs:[19,17]},
  {id:21,code:'MG101',name:"Principles of Management",arabic:"مبادئ الإدارة",hours:3,icon:'MGT',book:'',department:'mgmt',year:1,prereqs:[]},
  {id:22,code:'MG102',name:"Principles of Accounting",arabic:"مبادئ المحاسبة",hours:3,icon:'ACC',book:'',department:'mgmt',year:1,prereqs:[]},
  {id:23,code:'MG103',name:"Business Mathematics",arabic:"رياضيات الأعمال",hours:3,icon:'BMT',book:'',department:'mgmt',year:1,prereqs:[]},
  {id:24,code:'MG104',name:"Principles of Economics",arabic:"مبادئ الاقتصاد",hours:3,icon:'ECO',book:'',department:'mgmt',year:1,prereqs:[]},
  {id:25,code:'MG105',name:"Business Communication",arabic:"الاتصال الإداري",hours:3,icon:'COM',book:'',department:'mgmt',year:1,prereqs:[]},
  {id:26,code:'MG201',name:"Organizational Behavior",arabic:"السلوك التنظيمي",hours:3,icon:'ORG',book:'',department:'mgmt',year:2,prereqs:[21]},
  {id:27,code:'MG202',name:"Financial Accounting",arabic:"المحاسبة المالية",hours:3,icon:'FAC',book:'',department:'mgmt',year:2,prereqs:[22]},
  {id:28,code:'MG203',name:"Marketing",arabic:"التسويق",hours:3,icon:'MKT',book:'',department:'mgmt',year:2,prereqs:[21]},
  {id:29,code:'MG204',name:"Business Statistics",arabic:"الإحصاء للأعمال",hours:3,icon:'STA',book:'',department:'mgmt',year:2,prereqs:[23]},
  {id:30,code:'MG205',name:"Business Law",arabic:"القانون التجاري",hours:3,icon:'LAW',book:'',department:'mgmt',year:2,prereqs:[24]},
  {id:31,code:'MG301',name:"Human Resource Management",arabic:"إدارة الموارد البشرية",hours:3,icon:'HRM',book:'',department:'mgmt',year:3,prereqs:[26]},
  {id:32,code:'MG302',name:"Marketing Management",arabic:"إدارة التسويق",hours:3,icon:'MKM',book:'',department:'mgmt',year:3,prereqs:[28]},
  {id:33,code:'MG303',name:"Managerial Accounting",arabic:"المحاسبة الإدارية",hours:3,icon:'MAC',book:'',department:'mgmt',year:3,prereqs:[27]},
  {id:34,code:'MG304',name:"Operations Management",arabic:"إدارة العمليات",hours:3,icon:'OPS',book:'',department:'mgmt',year:3,prereqs:[29]},
  {id:35,code:'MG305',name:"Financial Management",arabic:"الإدارة المالية",hours:3,icon:'FIN',book:'',department:'mgmt',year:3,prereqs:[27]},
  {id:36,code:'MG401',name:"Strategic Management",arabic:"الإدارة الاستراتيجية",hours:3,icon:'STR',book:'',department:'mgmt',year:4,prereqs:[31]},
  {id:37,code:'MG402',name:"Entrepreneurship",arabic:"ريادة الأعمال",hours:3,icon:'ENT',book:'',department:'mgmt',year:4,prereqs:[32]},
  {id:38,code:'MG403',name:"International Business",arabic:"إدارة الأعمال الدولية",hours:3,icon:'ITB',book:'',department:'mgmt',year:4,prereqs:[33]},
  {id:39,code:'MG404',name:"Business Research Methods",arabic:"مناهج البحث",hours:3,icon:'RES',book:'',department:'mgmt',year:4,prereqs:[34]},
  {id:40,code:'MG405',name:"Graduation Project",arabic:"مشروع التخرج",hours:3,icon:'PRJ',book:'',department:'mgmt',year:4,prereqs:[36,39]},
  {id:41,code:'EN101',name:"Mathematics I",arabic:"رياضيات ١",hours:3,icon:'M1',book:'',department:'eng',year:1,prereqs:[]},
  {id:42,code:'EN102',name:"Physics I",arabic:"فيزياء ١",hours:3,icon:'P1',book:'',department:'eng',year:1,prereqs:[]},
  {id:43,code:'EN103',name:"Engineering Drawing I",arabic:"الرسم الهندسي ١",hours:3,icon:'DR1',book:'',department:'eng',year:1,prereqs:[]},
  {id:44,code:'EN104',name:"Chemistry",arabic:"كيمياء",hours:3,icon:'CHM',book:'',department:'eng',year:1,prereqs:[]},
  {id:45,code:'EN105',name:"Introduction to Engineering",arabic:"مقدمة في الهندسة",hours:3,icon:'INE',book:'',department:'eng',year:1,prereqs:[]},
  {id:46,code:'EN201',name:"Mathematics II",arabic:"رياضيات ٢",hours:3,icon:'M2',book:'',department:'eng',year:2,prereqs:[41]},
  {id:47,code:'EN202',name:"Physics II",arabic:"فيزياء ٢",hours:3,icon:'P2',book:'',department:'eng',year:2,prereqs:[42]},
  {id:48,code:'EN203',name:"Engineering Mechanics",arabic:"الميكانيكا الهندسية",hours:3,icon:'MEC',book:'',department:'eng',year:2,prereqs:[42]},
  {id:49,code:'EN204',name:"Electrical Circuits I",arabic:"الدوائر الكهربية ١",hours:3,icon:'EL1',book:'',department:'eng',year:2,prereqs:[42]},
  {id:50,code:'EN205',name:"Engineering Drawing II",arabic:"الرسم الهندسي ٢",hours:3,icon:'DR2',book:'',department:'eng',year:2,prereqs:[43]},
  {id:51,code:'EN301',name:"Mathematics III",arabic:"رياضيات ٣",hours:3,icon:'M3',book:'',department:'eng',year:3,prereqs:[46]},
  {id:52,code:'EN302',name:"Electrical Circuits II",arabic:"الدوائر الكهربية ٢",hours:3,icon:'EL2',book:'',department:'eng',year:3,prereqs:[49]},
  {id:53,code:'EN303',name:"Thermodynamics",arabic:"الديناميكا الحرارية",hours:3,icon:'THM',book:'',department:'eng',year:3,prereqs:[47]},
  {id:54,code:'EN304',name:"Mechanics of Materials",arabic:"مقاومة المواد",hours:3,icon:'MOM',book:'',department:'eng',year:3,prereqs:[48]},
  {id:55,code:'EN305',name:"Numerical Methods",arabic:"الطرق العددية",hours:3,icon:'NUM',book:'',department:'eng',year:3,prereqs:[46]},
  {id:56,code:'EN401',name:"Control Systems",arabic:"نظم التحكم",hours:3,icon:'CTL',book:'',department:'eng',year:4,prereqs:[52]},
  {id:57,code:'EN402',name:"Machine Design",arabic:"تصميم الآلات",hours:3,icon:'MDS',book:'',department:'eng',year:4,prereqs:[54]},
  {id:58,code:'EN403',name:"Heat Transfer",arabic:"انتقال الحرارة",hours:3,icon:'HTR',book:'',department:'eng',year:4,prereqs:[53]},
  {id:59,code:'EN404',name:"Power Systems",arabic:"نظم القوى",hours:3,icon:'PWR',book:'',department:'eng',year:4,prereqs:[52]},
  {id:60,code:'EN405',name:"Engineering Economics",arabic:"اقتصاديات الهندسة",hours:3,icon:'EEC',book:'',department:'eng',year:4,prereqs:[51]},
  {id:61,code:'EN501',name:"Graduation Project I",arabic:"مشروع التخرج ١",hours:3,icon:'GP1',book:'',department:'eng',year:5,prereqs:[56,57]},
  {id:62,code:'EN502',name:"Graduation Project II",arabic:"مشروع التخرج ٢",hours:3,icon:'GP2',book:'',department:'eng',year:5,prereqs:[61]},
  {id:63,code:'EN503',name:"Renewable Energy",arabic:"الطاقة المتجددة",hours:3,icon:'REN',book:'',department:'eng',year:5,prereqs:[58]},
  {id:64,code:'EN504',name:"Embedded Systems",arabic:"الأنظمة المدمجة",hours:3,icon:'EMB',book:'',department:'eng',year:5,prereqs:[56]},
  {id:65,code:'EN505',name:"Engineering Seminar",arabic:"الندوة الهندسية",hours:3,icon:'SEM',book:'',department:'eng',year:5,prereqs:[60]}
 ];
 const PROGRAMME={cs:4,mgmt:4,eng:5};
 const CURRENT_ACADEMIC_YEAR=2026;
 const intakeYear=n=>Number(String(n||'').slice(0,4))||0;
 const yearOfNumber=n=>{const y=CURRENT_ACADEMIC_YEAR-intakeYear(n)+1;return y>0?y:0;};
 const yearOf=u=>yearOfNumber(u.student_number);
 const labels={cs:'علوم الحاسب',mgmt:'الإدارة',eng:'الهندسة'};
 const today=new Date();
 const iso=d=>new Date(today.getTime()+d*86400000).toISOString().slice(0,10);
 const makeUser=(name,number)=>String(name).trim().charAt(0).toUpperCase()+'.'+number;
 const SEED=[
  ["Rana Zaki","2026030001","cs","active",""],
  ["Sameh Khalil","2026030002","cs","active",""],
  ["Nada Ashraf","2026030003","cs","active",""],
  ["Mohamed El Shafei","2026030004","cs","active",""],
  ["Eman Hassan","2026030005","cs","active",""],
  ["Yasser Said","2026030006","cs","active",""],
  ["Rahma Badr","2026030007","cs","active",""],
  ["Nader Nabil","2026030008","cs","active",""],
  ["Yasmin Salah","2026030009","cs","active",""],
  ["Ziad Youssef","2026030010","cs","active",""],
  ["Basma Tarek","2026030011","mgmt","active",""],
  ["Hany Mansour","2026030012","mgmt","active",""],
  ["Hana Awad","2026030013","mgmt","active",""],
  ["Ibrahim Sherif","2026030014","mgmt","active",""],
  ["Layla El Banna","2026030015","mgmt","active",""],
  ["Islam Adel","2026030016","mgmt","active",""],
  ["Mona Ramadan","2026030017","mgmt","active",""],
  ["Khaled Rizk","2026030018","mgmt","active",""],
  ["Reem Hany","2026030019","mgmt","active",""],
  ["Maged Kamal","2026030020","mgmt","paid",""],
  ["Mariam Ismail","2026030021","eng","active",""],
  ["Ali Mostafa","2026030022","eng","active",""],
  ["Shaimaa Abdelrahman","2026030023","eng","active",""],
  ["Sherif Shaker","2026030024","eng","active",""],
  ["Wafaa Fathy","2026030025","eng","active",""],
  ["Youssef Othman","2026030026","eng","active",""],
  ["Heba Fouad","2026030027","eng","active",""],
  ["Basem Gamal","2026030028","eng","active",""],
  ["Lamia Maher","2026030029","eng","active",""],
  ["Mostafa El Sayed","2026030030","eng","unpaid",""],
  ["Rana Mansour","2025030001","cs","active",""],
  ["Sameh Awad","2025030002","cs","active",""],
  ["Nada Sherif","2025030003","cs","active",""],
  ["Mohamed El Banna","2025030004","cs","active",""],
  ["Eman Adel","2025030005","cs","active","CS101"],
  ["Yasser Ramadan","2025030006","cs","active",""],
  ["Rahma Rizk","2025030007","cs","active",""],
  ["Nader Hany","2025030008","cs","active",""],
  ["Yasmin Kamal","2025030009","cs","active",""],
  ["Ziad Ismail","2025030010","cs","active","CS103"],
  ["Basma Mostafa","2025030011","mgmt","active",""],
  ["Hany Abdelrahman","2025030012","mgmt","active",""],
  ["Hana Shaker","2025030013","mgmt","active",""],
  ["Ibrahim Fathy","2025030014","mgmt","active",""],
  ["Layla Othman","2025030015","mgmt","active","MG103"],
  ["Islam Fouad","2025030016","mgmt","active",""],
  ["Mona Gamal","2025030017","mgmt","active",""],
  ["Khaled Maher","2025030018","mgmt","active",""],
  ["Reem El Sayed","2025030019","mgmt","active",""],
  ["Maged Zaki","2025030020","mgmt","active","MG104"],
  ["Mariam Khalil","2025030021","eng","active",""],
  ["Ali Ashraf","2025030022","eng","active",""],
  ["Shaimaa El Shafei","2025030023","eng","active",""],
  ["Sherif Hassan","2025030024","eng","active",""],
  ["Wafaa Said","2025030025","eng","active","EN101"],
  ["Youssef Badr","2025030026","eng","active",""],
  ["Heba Nabil","2025030027","eng","active",""],
  ["Basem Salah","2025030028","eng","active",""],
  ["Lamia Youssef","2025030029","eng","active",""],
  ["Mostafa Tarek","2025030030","eng","active","EN103"],
  ["Ahmed Hassan","2024030001","cs","active",""],
  ["Sameh Shaker","2024030002","cs","active",""],
  ["Nada Fathy","2024030003","cs","active",""],
  ["Mohamed Othman","2024030004","cs","active",""],
  ["Eman Fouad","2024030005","cs","active","CS203"],
  ["Yasser Gamal","2024030006","cs","active",""],
  ["Rahma Maher","2024030007","cs","active",""],
  ["Nader El Sayed","2024030008","cs","active",""],
  ["Yasmin Zaki","2024030009","cs","active",""],
  ["Ziad Khalil","2024030010","cs","active","CS203"],
  ["Basma Ashraf","2024030011","mgmt","active",""],
  ["Hany El Shafei","2024030012","mgmt","active",""],
  ["Hana Hassan","2024030013","mgmt","active",""],
  ["Ibrahim Said","2024030014","mgmt","active",""],
  ["Layla Badr","2024030015","mgmt","active","MG204"],
  ["Islam Nabil","2024030016","mgmt","active",""],
  ["Mona Salah","2024030017","mgmt","active",""],
  ["Khaled Youssef","2024030018","mgmt","active",""],
  ["Reem Tarek","2024030019","mgmt","active",""],
  ["Maged Mansour","2024030020","mgmt","active","MG201"],
  ["Mariam Awad","2024030021","eng","active",""],
  ["Ali Sherif","2024030022","eng","active",""],
  ["Shaimaa El Banna","2024030023","eng","active",""],
  ["Sherif Adel","2024030024","eng","active",""],
  ["Wafaa Ramadan","2024030025","eng","active","EN204"],
  ["Youssef Rizk","2024030026","eng","active",""],
  ["Heba Hany","2024030027","eng","active",""],
  ["Basem Kamal","2024030028","eng","active",""],
  ["Lamia Ismail","2024030029","eng","active",""],
  ["Mostafa Ashraf","2024030030","eng","active","EN201"],
  ["Rana El Shafei","2023030001","cs","active",""],
  ["Sameh Hassan","2023030002","cs","active",""],
  ["Nada Said","2023030003","cs","active",""],
  ["Mohamed Badr","2023030004","cs","active",""],
  ["Eman Nabil","2023030005","cs","active","CS301"],
  ["Yasser Salah","2023030006","cs","active",""],
  ["Rahma Youssef","2023030007","cs","active",""],
  ["Nader Tarek","2023030008","cs","active",""],
  ["Yasmin Mansour","2023030009","cs","active",""],
  ["Ziad Awad","2023030010","cs","active","CS302"],
  ["Basma Sherif","2023030011","mgmt","active",""],
  ["Hany El Banna","2023030012","mgmt","active",""],
  ["Hana Adel","2023030013","mgmt","active",""],
  ["Ibrahim Ramadan","2023030014","mgmt","active",""],
  ["Layla Rizk","2023030015","mgmt","active","MG301"],
  ["Islam Hany","2023030016","mgmt","active",""],
  ["Mona Kamal","2023030017","mgmt","active",""],
  ["Khaled Ismail","2023030018","mgmt","active",""],
  ["Reem Mostafa","2023030019","mgmt","active",""],
  ["Maged Abdelrahman","2023030020","mgmt","active","MG302"],
  ["Mariam Shaker","2023030021","eng","active",""],
  ["Ali Fathy","2023030022","eng","active",""],
  ["Shaimaa Othman","2023030023","eng","active",""],
  ["Sherif Fouad","2023030024","eng","active",""],
  ["Wafaa Gamal","2023030025","eng","active","EN301"],
  ["Youssef Maher","2023030026","eng","active",""],
  ["Heba El Sayed","2023030027","eng","active",""],
  ["Basem Zaki","2023030028","eng","active",""],
  ["Lamia Khalil","2023030029","eng","active",""],
  ["Mostafa Sherif","2023030030","eng","active","EN302"],
  ["Rana El Banna","2022030001","eng","active",""],
  ["Sameh Adel","2022030002","eng","active",""],
  ["Nada Ramadan","2022030003","eng","active",""],
  ["Mohamed Rizk","2022030004","eng","active",""],
  ["Eman Hany","2022030005","eng","active","EN402"],
  ["Yasser Kamal","2022030006","eng","active",""],
  ["Rahma Ismail","2022030007","eng","active",""],
  ["Nader Mostafa","2022030008","eng","active",""],
  ["Yasmin Abdelrahman","2022030009","eng","active",""],
  ["Ziad Shaker","2022030010","eng","active","EN403"]
 ];
 function initial(){
  const students=SEED.map(([name,number,department,fees],i)=>({id:i+1,role:'student',username:makeUser(name,number),student_number:number,name,email:'student'+(i+1)+'@example.test',department,fees,password:number}));
  const failOf={};SEED.forEach(([name,number,dept,fees,fail])=>{if(fail)failOf[number]=fail;});
  const grades=[],registrations=[];
  students.forEach(st=>{
   const y=yearOf(st);
   courses.filter(c=>c.department===st.department&&c.year<y).forEach(c=>{
    const fail=failOf[st.student_number]===c.code;
    grades.push({student_id:st.id,course_id:c.id,coursework:fail?12:20+(c.id%9),final_exam:fail?20:38+(c.id%20),published:true});
   });
   const passed=new Set(grades.filter(g=>g.student_id===st.id&&(Number(g.coursework)+Number(g.final_exam))>=50).map(g=>Number(g.course_id)));
   courses.filter(c=>c.department===st.department&&c.year===y&&c.prereqs.every(p=>passed.has(Number(p)))).slice(0,3).forEach(c=>registrations.push({student_id:st.id,course_id:c.id}));
  });
  const C=code=>courses.find(c=>c.code===code).id;
  return {
   students,
   admin:{id:0,username:'admin',name:'مسؤول النظام',role:'admin',password:'admin123'},
   registrations,
   grades,
   sheets:[
    {id:1,course_id:C('CS203'),title:'شيت ١: تحليل شبكة صغيرة',description:'ارسم مخطط الشبكة واحسب عناوين الشبكات الفرعية، وسلّم الحل كملف أو رابط.',link:'',file_path:'',due_date:iso(4)},
    {id:2,course_id:C('CS204'),title:'شيت ٢: تصميم جدولين بعلاقة',description:'صمّم جدولين بعلاقة واحد لمتعدد، واكتب استعلامين عليهما.',link:'',file_path:'',due_date:iso(7)},
    {id:3,course_id:C('MG201'),title:'شيت ١: خطة تنظيمية مختصرة',description:'اكتب صفحة واحدة عن هيكل تنظيمي لشركة صغيرة وحدد المسؤوليات.',link:'',file_path:'',due_date:iso(5)},
    {id:4,course_id:C('EN201'),title:'شيت ١: تفاضل وتكامل',description:'حل المسائل المرفقة في المحاضرة الثالثة.',link:'',file_path:'',due_date:iso(-2)}
   ],
   submissions:[{id:1,sheet_id:1,student_id:1,link:'https://example.test/solution-1',note:'تم الحل كامل',file_path:'',submitted_at:new Date().toISOString()}],
   session:null
  };
 }
 let db;try{db=JSON.parse(localStorage.getItem(key))||initial();}catch{db=initial();}
 if(!db||!Array.isArray(db.students)||!Array.isArray(db.courses)||!db.admin)db=initial();
 db.session=null; // every page load starts logged out
 db.inactive=Array.isArray(db.inactive)?db.inactive:[];
 db.removed=Array.isArray(db.removed)?db.removed:[];
 db.removed.forEach(id=>{const i=courses.findIndex(c=>c.id===id);if(i>=0)courses.splice(i,1);});
 const isOn=id=>!db.inactive.includes(Number(id));
 const hasGrade=(sid,cid)=>db.grades.some(g=>g.student_id===sid&&g.course_id===cid);
 const save=()=>localStorage.setItem(key,JSON.stringify({...db,session:null}));
 try{save();}catch{} // strip any session left by an older build
 const deptCourses=d=>courses.filter(c=>c.department===d&&isOn(c.id));
 const publicUser=u=>{const {password,...rest}=u;if(u.role==='student'){rest.year=yearOf(u);rest.programme_years=PROGRAMME[u.department]||0;}return rest;};
 function data(){
  const s=db.session;if(!s)return {user:null};
  const admin=s.role==='admin';
  return {
   user:s,
   courses:admin?courses.map(c=>({...c,active:isOn(c.id)})):deptCourses(s.department),
   programmes:PROGRAMME,
   passed:admin?[]:db.grades.filter(g=>g.student_id===s.id&&g.published&&(Number(g.coursework)+Number(g.final_exam))>=50&&isOn(g.course_id)).map(g=>Number(g.course_id)),
   students:admin?db.students.map(publicUser):[],
   registrations:db.registrations.filter(r=>(admin||r.student_id===s.id)&&isOn(r.course_id)),
   grades:db.grades.filter(g=>(admin||(g.student_id===s.id&&g.published))&&isOn(g.course_id)),
   sheets:db.sheets.filter(sh=>{const c=courses.find(c=>c.id===sh.course_id);return c&&isOn(c.id)&&(admin||c.department===s.department);}),
   submissions:db.submissions.filter(sb=>admin||sb.student_id===s.id)
  };
 }
 async function request(action,body={}){
  if(action==='state')return data();
  if(action==='signup'){
   const name=String(body.name||'').trim(),email=String(body.email||'').trim().toLowerCase(),dept=String(body.department||'');
   if(name.length<3)throw Error('اكتب الاسم بالكامل');
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('البريد الإلكتروني غير صحيح');
   if(!labels[dept])throw Error('اختر الشعبة');
   if(db.students.some(s=>s.email===email))throw Error('البريد مستخدم بالفعل');
   const prefix=String(CURRENT_ACADEMIC_YEAR),base=Number(prefix)*1000000;const last=db.students.filter(s=>String(s.student_number).startsWith(prefix)).reduce((m,s)=>Math.max(m,Number(s.student_number)),base);
   const number=String(last+1),username=makeUser(name,number);
   db.students.push({id:Math.max(0,...db.students.map(s=>s.id))+1,role:'student',username,student_number:number,name,email,department:dept,fees:'unpaid',password:number});
   save();
   return {student_number:number,username,password:number,department:dept};
  }
  if(action==='login'){
   const identity=String(body.identity||'').trim(),pass=String(body.password||'');
   let u=null;
   if(identity.toLowerCase()===db.admin.username)u=db.admin;
   else u=db.students.find(s=>s.username.toLowerCase()===identity.toLowerCase()||s.student_number===identity||s.email.toLowerCase()===identity.toLowerCase());
   if(!u||u.password!==pass)throw Error('بيانات الدخول غير صحيحة');
   db.session=publicUser(u);save();return data();
  }
  if(action==='logout'){db.session=null;save();return {user:null};}
  if(!db.session)throw Error('سجّل الدخول أولاً');
  const admin=db.session.role==='admin',sid=db.session.id;
  if(action==='activate_account'){
   if(admin)throw Error('هذه العملية للطالب فقط');
   const me=db.students.find(s=>s.id===sid);
   if(!me)throw Error('الطالب غير موجود');
   if(me.fees!=='paid')throw Error('لم يتم تأكيد دفع المصاريف بعد');
   me.fees='active';db.session=publicUser(me);save();return data();
  }
  if(action==='register'||action==='drop'){
   if(admin)throw Error('هذه العملية للطالب فقط');
   const me=db.students.find(s=>s.id===sid);
   if(!me||me.fees!=='active')throw Error('أكمل دفع المصاريف أولاً');
   const cid=Number(body.course_id),c=courses.find(c=>c.id===cid);
   if(!c)throw Error('مقرر غير موجود');
   if(c.department!==db.session.department)throw Error('هذا المقرر ليس من مقررات شعبتك');
   if(!isOn(cid))throw Error('هذا المقرر موقوف حالياً ولا يمكن تسجيله');
   const match=r=>r.student_id===sid&&r.course_id===cid;
   if(action==='register'){
    const passed=new Set(db.grades.filter(g=>g.student_id===sid&&g.published&&(Number(g.coursework)+Number(g.final_exam))>=50).map(g=>Number(g.course_id)));
    const missing=(c.prereqs||[]).filter(id=>!passed.has(Number(id))).map(id=>courses.find(x=>x.id===id)).filter(Boolean);
    if(missing.length)throw Error('ممنوع التسجيل: لازم تنجح في '+missing.map(x=>x.arabic+' ('+x.code+')').join(' و ')+' الأول');
    if(db.registrations.some(match))throw Error('المقرر مسجل بالفعل');
    const current=db.registrations.filter(r=>r.student_id===sid&&!db.grades.some(g=>g.student_id===sid&&g.course_id===r.course_id&&g.published)).length;
    if(current>=5)throw Error('ممنوع التسجيل: وصلت للحد الأقصى ٥ مقررات في نفس الوقت. احذف مقرراً قبل تسجيل غيره');
    db.registrations.push({student_id:sid,course_id:cid});
   }
   else{if(db.grades.some(g=>g.student_id===sid&&g.course_id===cid&&g.published))throw Error('لا يمكن حذف مقرر له نتيجة منشورة');db.registrations=db.registrations.filter(r=>!match(r));}
  }else if(action==='add_student'){
   if(!admin)throw Error('غير مصرح');
   const n=String(body.student_number||'').trim(),name=String(body.name||'').trim(),email=String(body.email||'').trim().toLowerCase(),dept=String(body.department||'');
   if(!labels[dept])throw Error('اختر الشعبة');
   if(!/^\d{10}$/.test(n)||name.length<3||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('راجع الاسم والرقم والبريد');
   if(db.students.some(s=>s.student_number===n||s.email===email))throw Error('الرقم أو البريد موجود بالفعل');
   db.students.push({id:Math.max(0,...db.students.map(s=>s.id))+1,role:'student',username:makeUser(name,n),student_number:n,name,email,department:dept,fees:'active',password:String(body.password||'').trim()||n});
  }else if(action==='confirm_fees'){
   if(!admin)throw Error('غير مصرح');
   const target=db.students.find(s=>s.id===Number(body.student_id));
   if(!target)throw Error('الطالب غير موجود');
   target.fees='paid';
  }else if(action==='set_password'){
   if(!admin)throw Error('غير مصرح');
   const target=db.students.find(s=>s.id===Number(body.student_id)),pass=String(body.password||'');
   if(!target)throw Error('الطالب غير موجود');
   if(pass.length<6)throw Error('كلمة المرور ٦ أحرف على الأقل');
   target.password=pass;
  }else if(action==='delete_student'){
   if(!admin)throw Error('غير مصرح');
   const target=Number(body.student_id);
   if(!db.students.some(s=>s.id===target))throw Error('الطالب غير موجود');
   db.students=db.students.filter(s=>s.id!==target);
   db.registrations=db.registrations.filter(r=>r.student_id!==target);
   db.grades=db.grades.filter(g=>g.student_id!==target);
   db.submissions=db.submissions.filter(sb=>sb.student_id!==target);
  }else if(action==='assign_course'){
   if(!admin)throw Error('غير مصرح');
   const target=Number(body.student_id),cid=Number(body.course_id);
   if(!db.students.some(s=>s.id===target))throw Error('الطالب غير موجود');
   const cc=courses.find(c=>c.id===cid);if(!cc)throw Error('المقرر غير موجود');
   if(!isOn(cid))throw Error('هذا المقرر موقوف حالياً');
   const tst=db.students.find(s=>s.id===target);if(tst&&tst.department!==cc.department)throw Error('المقرر ليس من شعبة الطالب');
   const okp=new Set(db.grades.filter(g=>g.student_id===target&&g.published&&(Number(g.coursework)+Number(g.final_exam))>=50).map(g=>Number(g.course_id)));
   const missp=(cc.prereqs||[]).filter(p=>!okp.has(p));if(missp.length)throw Error('الطالب لم ينجح في متطلب المقرر');
   if(!db.registrations.some(r=>r.student_id===target&&r.course_id===cid))db.registrations.push({student_id:target,course_id:cid});
  }else if(action==='remove_registration'){
   if(!admin)throw Error('غير مصرح');
   const target=Number(body.student_id),cid=Number(body.course_id);
   if(!db.registrations.some(r=>r.student_id===target&&r.course_id===cid))throw Error('الطالب غير مسجل بهذا المقرر');
   if(hasGrade(target,cid))throw Error('للطالب نتيجة مسجلة في هذا المقرر، لا يمكن إزالة تسجيله');
   db.registrations=db.registrations.filter(r=>!(r.student_id===target&&r.course_id===cid));
  }else if(action==='set_course_active'){
   if(!admin)throw Error('غير مصرح');
   const cid=Number(body.course_id),c=courses.find(c=>c.id===cid);
   if(!c)throw Error('المقرر غير موجود');
   if(body.active){
    const off=(c.prereqs||[]).map(id=>courses.find(x=>x.id===id)).filter(x=>x&&!isOn(x.id));
    if(off.length)throw Error('فعّل المتطلب السابق أولاً: '+off.map(x=>x.arabic).join(' و '));
    db.inactive=db.inactive.filter(id=>id!==cid);
   }else{
    const deps=courses.filter(x=>isOn(x.id)&&(x.prereqs||[]).includes(cid));
    if(deps.length)throw Error('لا يمكن إيقاف المقرر لأن مقررات تعتمد عليه: '+deps.map(x=>x.arabic).join(' و ')+'. أوقفها أو غيّر متطلباتها أولاً');
    if(isOn(cid))db.inactive.push(cid);
    db.registrations=db.registrations.filter(r=>r.course_id!==cid||hasGrade(r.student_id,cid));
   }
  }else if(action==='delete_course'){
   if(!admin)throw Error('غير مصرح');
   const cid=Number(body.course_id),c=courses.find(c=>c.id===cid);
   if(!c)throw Error('المقرر غير موجود');
   const deps=courses.filter(x=>(x.prereqs||[]).includes(cid));
   if(deps.length)throw Error('لا يمكن حذف المقرر لأن مقررات تعتمد عليه: '+deps.map(x=>x.arabic).join(' و '));
   if(db.grades.some(g=>g.course_id===cid))throw Error('للمقرر نتائج مسجلة. استخدم الإيقاف بدل الحذف حتى لا تضيع النتائج');
   db.registrations=db.registrations.filter(r=>r.course_id!==cid);
   const gone=db.sheets.filter(x=>x.course_id===cid).map(x=>x.id);
   db.sheets=db.sheets.filter(x=>x.course_id!==cid);
   db.submissions=db.submissions.filter(x=>!gone.includes(x.sheet_id));
   db.inactive=db.inactive.filter(id=>id!==cid);
   db.removed.push(cid);
   courses.splice(courses.indexOf(c),1);
  }else if(action==='save_grade'){
   if(!admin)throw Error('غير مصرح');
   const target=Number(body.student_id),cid=Number(body.course_id),cw=Number(body.coursework),fe=Number(body.final_exam);
   if(!db.registrations.some(r=>r.student_id===target&&r.course_id===cid))throw Error('الطالب غير مسجل بالمقرر');
   if(!Number.isFinite(cw)||!Number.isFinite(fe)||cw<0||cw>30||fe<0||fe>70)throw Error('أعمال السنة من 0 إلى 30 والنهائي من 0 إلى 70');
   db.grades=db.grades.filter(g=>g.student_id!==target||g.course_id!==cid);
   db.grades.push({student_id:target,course_id:cid,coursework:cw,final_exam:fe,published:Boolean(body.published)});
  }else if(action==='create_sheet'){
   if(!admin)throw Error('غير مصرح');
   const cid=Number(body.course_id),title=String(body.title||'').trim(),desc=String(body.description||'').trim(),link=String(body.link||'').trim(),due=String(body.due_date||'').trim();
   if(title.length<3)throw Error('اكتب عنوان الشيت');
   if(!courses.some(c=>c.id===cid))throw Error('المقرر غير موجود');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(due))throw Error('تاريخ التسليم غير صحيح');
   if(link&&!/^https?:\/\//.test(link))throw Error('رابط المرفق غير صحيح');
   db.sheets.push({id:Math.max(0,...db.sheets.map(s=>s.id))+1,course_id:cid,title,description:desc,link,file_path:'',due_date:due});
  }else if(action==='delete_sheet'){
   if(!admin)throw Error('غير مصرح');
   const sheet=Number(body.sheet_id);
   db.sheets=db.sheets.filter(s=>s.id!==sheet);
   db.submissions=db.submissions.filter(sb=>sb.sheet_id!==sheet);
  }else if(action==='submit_sheet'){
   if(admin)throw Error('هذه العملية للطالب فقط');
   const me=db.students.find(s=>s.id===sid);
   if(!me||me.fees!=='active')throw Error('أكمل دفع المصاريف أولاً');
   const sheet=Number(body.sheet_id),sh=db.sheets.find(s=>s.id===sheet);
   if(!sh)throw Error('الشيت غير موجود');
   const c=courses.find(c=>c.id===sh.course_id);
   if(!c||c.department!==db.session.department)throw Error('هذا الشيت ليس من شعبك');
   const link=String(body.link||'').trim(),note=String(body.note||'').trim();
   if(!link&&!note)throw Error('أضف رابط الحل أو وصفه');
   if(link&&!/^https?:\/\//.test(link))throw Error('رابط الحل غير صحيح');
   if(sh.due_date<new Date().toISOString().slice(0,10))throw Error('انتهى موعد التسليم');
   const existing=db.submissions.find(sb=>sb.sheet_id===sheet&&sb.student_id===sid);
   if(existing){existing.link=link;existing.note=note;existing.submitted_at=new Date().toISOString();}
   else db.submissions.push({id:Math.max(0,...db.submissions.map(sb=>sb.id))+1,sheet_id:sheet,student_id:sid,link,note,file_path:'',submitted_at:new Date().toISOString()});
  }else throw Error('عملية غير متاحة');
  save();return data();
 }
 return {request};
})();
