'use strict';
const Demo = (() => {
 const key='chi_portal_demo_v1';
 const courses=[{id:1,code:'NET301',name:'Network',arabic:'شبكات الحاسب',hours:3,icon:'NET',book:'network'},{id:2,code:'DB301',name:'Database',arabic:'قواعد البيانات',hours:3,icon:'DB',book:'database'},{id:3,code:'LOG301',name:'Logic',arabic:'التصميم المنطقي',hours:3,icon:'01',book:'logic'},{id:4,code:'SE301',name:'Software',arabic:'هندسة البرمجيات',hours:3,icon:'SE',book:'software'},{id:5,code:'WEB301',name:'Web',arabic:'تطوير الويب',hours:3,icon:'</>',book:'web'}];
 function initial(){return {students:Array.from({length:10},(_,i)=>({id:i+1,student_number:String(2024030001+i),name:'طالب تجريبي '+(i+1),email:'student'+(i+1)+'@example.test'})),registrations:[{student_id:1,course_id:1},{student_id:1,course_id:2}],grades:[{student_id:1,course_id:1,coursework:25,final_exam:52,published:true},{student_id:1,course_id:2,coursework:28,final_exam:57,published:true}],session:null};}
 let db;try{db=JSON.parse(localStorage.getItem(key))||initial();}catch{db=initial();}
 const save=()=>localStorage.setItem(key,JSON.stringify(db));
 function data(){const s=db.session;if(!s) return {user:null}; const admin=s.role==='admin';return {user:s,courses,students:admin?db.students:[],registrations:db.registrations.filter(r=>admin||r.student_id===s.id),grades:db.grades.filter(g=>admin||(g.student_id===s.id&&g.published))};}
 async function request(action,body={}){
  if(action==='state')return data();
  if(action==='demo_login'){if(body.role==='admin')db.session={id:0,name:'مسؤول تجريبي',role:'admin'};else{const s=db.students.find(s=>s.id===Number(body.student_id||1));if(!s)throw Error('الطالب غير موجود');db.session={...s,role:'student'};}save();return data();}
  if(action==='logout'){db.session=null;save();return {user:null};}
  if(!db.session)throw Error('سجّل الدخول أولاً');
  const admin=db.session.role==='admin';
  if(action==='register'||action==='drop'){
   if(admin)throw Error('هذه العملية للطالب فقط');const cid=Number(body.course_id);if(!courses.some(c=>c.id===cid))throw Error('مقرر غير موجود');
   const match=r=>r.student_id===db.session.id&&r.course_id===cid;
   if(action==='register'){if(db.registrations.some(match))throw Error('المقرر مسجل بالفعل');db.registrations.push({student_id:db.session.id,course_id:cid});}
   else{if(db.grades.some(g=>match(g)&&g.published))throw Error('لا يمكن حذف مقرر له نتيجة منشورة');db.registrations=db.registrations.filter(r=>!match(r));}
  }else if(action==='add_student'){
   if(!admin)throw Error('غير مصرح');const n=String(body.student_number).trim(),name=String(body.name).trim(),email=String(body.email).trim().toLowerCase();
   if(!/^\d{10}$/.test(n)||name.length<3||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('راجع الاسم والرقم والبريد');
   if(db.students.some(s=>s.student_number===n||s.email===email))throw Error('الرقم أو البريد موجود بالفعل');db.students.push({id:Math.max(...db.students.map(s=>s.id))+1,student_number:n,name,email});
  }else if(action==='save_grade'){
   if(!admin)throw Error('غير مصرح');const sid=Number(body.student_id),cid=Number(body.course_id),cw=Number(body.coursework),fe=Number(body.final_exam);
   if(!db.registrations.some(r=>r.student_id===sid&&r.course_id===cid))throw Error('الطالب غير مسجل بالمقرر');
   if(!Number.isFinite(cw)||!Number.isFinite(fe)||cw<0||cw>30||fe<0||fe>70)throw Error('أعمال السنة من 0 إلى 30 والنهائي من 0 إلى 70');
   db.grades=db.grades.filter(g=>g.student_id!==sid||g.course_id!==cid);db.grades.push({student_id:sid,course_id:cid,coursework:cw,final_exam:fe,published:Boolean(body.published)});
  }else throw Error('عملية غير متاحة');
  save();return data();
 }
 return {request};
})();
