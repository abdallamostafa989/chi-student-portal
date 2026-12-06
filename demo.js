'use strict';
const Demo = (() => {
 const key='chi_portal_demo_v4';
 const courses=[
  {id:1,code:'NET301',name:'Network',arabic:'شبكات الحاسب',hours:3,icon:'NET',book:'network',department:'cs'},
  {id:2,code:'DB301',name:'Database',arabic:'قواعد البيانات',hours:3,icon:'DB',book:'database',department:'cs'},
  {id:3,code:'LOG301',name:'Logic',arabic:'التصميم المنطقي',hours:3,icon:'01',book:'logic',department:'cs'},
  {id:4,code:'SE301',name:'Software',arabic:'هندسة البرمجيات',hours:3,icon:'SE',book:'software',department:'cs'},
  {id:5,code:'WEB301',name:'Web',arabic:'تطوير الويب',hours:3,icon:'</>',book:'web',department:'cs'},
  {id:6,code:'MGT301',name:'Management',arabic:'مبادئ الإدارة',hours:3,icon:'MGT',book:'management',department:'mgmt'},
  {id:7,code:'ACC301',name:'Accounting',arabic:'المحاسبة المالية',hours:3,icon:'ACC',book:'accounting',department:'mgmt'},
  {id:8,code:'MKT301',name:'Marketing',arabic:'التسويق',hours:3,icon:'MKT',book:'marketing',department:'mgmt'},
  {id:9,code:'STA301',name:'Statistics',arabic:'الإحصاء للأعمال',hours:3,icon:'STA',book:'statistics',department:'mgmt'},
  {id:10,code:'LAW301',name:'Business Law',arabic:'القانون التجاري',hours:3,icon:'LAW',book:'law',department:'mgmt'},
  {id:11,code:'MTH201',name:'Mathematics',arabic:'الرياضيات الهندسية',hours:3,icon:'MTH',book:'mathematics',department:'eng'},
  {id:12,code:'ELE201',name:'Circuits',arabic:'الدوائر الكهربية',hours:3,icon:'ELE',book:'circuits',department:'eng'},
  {id:13,code:'MEC201',name:'Mechanics',arabic:'الميكانيكا الهندسية',hours:3,icon:'MEC',book:'mechanics',department:'eng'},
  {id:14,code:'EDG201',name:'Drawing',arabic:'الرسم الهندسي',hours:3,icon:'EDG',book:'drawing',department:'eng'},
  {id:15,code:'THM201',name:'Thermodynamics',arabic:'الديناميكا الحرارية',hours:3,icon:'THM',book:'thermodynamics',department:'eng'}
 ];
 const labels={cs:'علوم الحاسب',mgmt:'الإدارة',eng:'الهندسة'};
 const today=new Date();
 const iso=d=>new Date(today.getTime()+d*86400000).toISOString().slice(0,10);
 const makeUser=(name,number)=>String(name).trim().charAt(0).toUpperCase()+'.'+number;
 const SEED=[
  ['Ahmed Hassan','2024030001','cs','active'],
  ['Mona Adel','2024030002','cs','active'],
  ['Karim Fouad','2024030003','cs','active'],
  ['Salma Nabil','2024030004','cs','active'],
  ['Youssef Hany','2024030005','mgmt','active'],
  ['Nour El Sayed','2024030006','mgmt','active'],
  ['Omar Tarek','2024030007','mgmt','active'],
  ['Hana Mostafa','2024030008','eng','active'],
  ['Ziad Ashraf','2024030009','eng','active'],
  ['Aya Sherif','2024030010','eng','unpaid']
 ];
 function initial(){
  const students=SEED.map(([name,number,department,fees],i)=>({id:i+1,role:'student',username:makeUser(name,number),student_number:number,name,email:'student'+(i+1)+'@example.test',department,fees,password:number}));
  return {
   students,
   admin:{id:0,username:'admin',name:'مسؤول النظام',role:'admin',password:'admin123'},
   registrations:[{student_id:1,course_id:1},{student_id:1,course_id:2},{student_id:5,course_id:6},{student_id:8,course_id:11}],
   grades:[{student_id:1,course_id:1,coursework:25,final_exam:52,published:true},{student_id:1,course_id:2,coursework:28,final_exam:57,published:true},{student_id:5,course_id:6,coursework:27,final_exam:55,published:true},{student_id:8,course_id:11,coursework:24,final_exam:50,published:true}],
   sheets:[
    {id:1,course_id:1,title:'شيت ١: تحليل شبكة صغيرة',description:'ارسم مخطط الشبكة واحسب عناوين الشبكات الفرعية، وسلّم الحل كملف أو رابط.',link:'',file_path:'',due_date:iso(4)},
    {id:2,course_id:2,title:'شيت ٢: تصميم جدولين بعلاقة',description:'صمّم جدولين بعلاقة واحد لمتعدد، واكتب استعلامين عليهما.',link:'',file_path:'',due_date:iso(7)},
    {id:3,course_id:6,title:'شيت ١: خطة تنظيمية مختصرة',description:'اكتب صفحة واحدة عن هيكل تنظيمي لشركة صغيرة وحدد المسؤوليات.',link:'',file_path:'',due_date:iso(5)},
    {id:4,course_id:11,title:'شيت ١: تفاضل وتكامل',description:'حل المسائل المرفقة في المحاضرة الثالثة.',link:'',file_path:'',due_date:iso(-2)}
   ],
   submissions:[{id:1,sheet_id:1,student_id:1,link:'https://example.test/solution-1',note:'تم الحل كامل',file_path:'',submitted_at:new Date().toISOString()},{id:2,sheet_id:3,student_id:5,link:'',note:'رفعت الملف على Classroom',file_path:'',submitted_at:new Date().toISOString()}],
   session:null
  };
 }
 let db;try{db=JSON.parse(localStorage.getItem(key))||initial();}catch{db=initial();}
 if(!db||!Array.isArray(db.students)||!Array.isArray(db.courses)||!db.admin)db=initial();
 db.session=null; // every page load starts logged out
 const save=()=>localStorage.setItem(key,JSON.stringify({...db,session:null}));
 try{save();}catch{} // strip any session left by an older build
 const deptCourses=d=>courses.filter(c=>c.department===d);
 const publicUser=u=>{const {password,...rest}=u;return rest;};
 function data(){
  const s=db.session;if(!s)return {user:null};
  const admin=s.role==='admin';
  return {
   user:s,
   courses:admin?courses:deptCourses(s.department),
   students:admin?db.students.map(publicUser):[],
   registrations:db.registrations.filter(r=>admin||r.student_id===s.id),
   grades:db.grades.filter(g=>admin||(g.student_id===s.id&&g.published)),
   sheets:admin?db.sheets:db.sheets.filter(sh=>{const c=courses.find(c=>c.id===sh.course_id);return c&&c.department===s.department;}),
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
   const last=db.students.reduce((m,s)=>Math.max(m,Number(s.student_number)),2024030000);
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
   const match=r=>r.student_id===sid&&r.course_id===cid;
   if(action==='register'){if(db.registrations.some(match))throw Error('المقرر مسجل بالفعل');db.registrations.push({student_id:sid,course_id:cid});}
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
   if(!courses.some(c=>c.id===cid))throw Error('المقرر غير موجود');
   if(!db.registrations.some(r=>r.student_id===target&&r.course_id===cid))db.registrations.push({student_id:target,course_id:cid});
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
