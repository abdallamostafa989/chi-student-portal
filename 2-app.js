'use strict';
const app=document.querySelector('#app');
let state={user:null},page='overview',filter='',bookFilter='all',mode='server',authTab='login';
const DEPT={cs:'علوم الحاسب',mgmt:'الإدارة',eng:'الهندسة'};
const deptName=d=>DEPT[d]||'غير محددة';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ar=n=>Number(n).toLocaleString('ar-EG');
const course=id=>state.courses.find(c=>Number(c.id)===Number(id));
const registered=id=>state.registrations.some(r=>Number(r.course_id)===Number(id)&&Number(r.student_id)===Number(state.user.id));
const todayISO=()=>new Date().toISOString().slice(0,10);
const dateAr=iso=>{if(!iso)return '';return new Date(iso+'T00:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'});};
const FEE={unpaid:'لم يتم تأكيد الدفع',paid:'بانتظار التفعيل',active:'مدفوع ومُفعّل'};
function toast(text){const t=document.querySelector('#toast');t.textContent=text;t.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.style.display='none',4500);}
async function api(action,body={}){
 if(mode==='demo')return Demo.request(action,body);
 const res=await fetch('api.php?action='+encodeURIComponent(action),{method:action==='state'?'GET':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':state.csrf||''},...(action==='state'?{}:{body:JSON.stringify(body)})});
 const result=await res.json();if(!res.ok)throw Error(result.error||'تعذّر تنفيذ العملية');return result;
}
async function uploadFile(kind,file){
 const fd=new FormData();fd.append('kind',kind);fd.append('csrf',state.csrf||'');fd.append('file',file);
 const res=await fetch('upload.php',{method:'POST',body:fd,credentials:'same-origin'});
 const result=await res.json();if(!res.ok)throw Error(result.error||'تعذّر رفع الملف');return result;
}
function login(){
 const demo=mode==='demo';
 const tabs=`<div class="tabs"><button class="${authTab==='login'?'active':''}" data-auth="login">تسجيل الدخول</button><button class="${authTab==='signup'?'active':''}" data-auth="signup">حساب جديد</button></div>`;
 const loginPanel=`<form class="form" id="login-form"><label>اسم المستخدم أو الرقم الجامعي<input name="identity" required autocomplete="username" placeholder="A.2024030001" dir="ltr"></label><label>كلمة المرور<input name="password" type="password" required autocomplete="current-password" minlength="6"></label><p class="error" id="login-error" role="alert"></p><button class="btn" type="submit">تسجيل الدخول ←</button></form>${demo?'<div class="form two"><button class="btn secondary" type="button" data-action="fill-admin">بيانات الأدمن</button><button class="btn secondary" type="button" data-action="fill-student">بيانات طالب</button></div>':''}`;
 const signupPanel=`<form class="form" id="signup-form"><label>الاسم بالكامل<input name="name" required minlength="3" maxlength="100" placeholder="Ahmed Hassan" dir="ltr"></label><label>البريد الإلكتروني<input name="email" type="email" required maxlength="150" placeholder="you@example.test" dir="ltr"></label><label>الشعبة<select name="department">${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label><p class="muted">هيتولد لك رقم جامعي واسم مستخدم، والباسورد الأولي هو رقمك الجامعي. الحساب يفضل موقوف لحد ما الإدارة تأكد دفع المصاريف.</p><p class="error" id="signup-error" role="alert"></p><div id="signup-done"></div><button class="btn" type="submit">إنشاء الحساب +</button></form>`;
 app.innerHTML=`<main class="login"><section class="login-story"><img src="emblem.png" alt="شعار معهد القاهرة العالي"><span class="eyebrow" style="color:#d6bd88">CAIRO HIGHER INSTITUTE</span><h1>رحلتك الدراسية،<br>في مكان واحد.</h1><p>بوابة طلاب المعهد: سجّل مقررات شعبتك، تابع الشيتات، افتح مراجعك وشوف نتائجك.</p><p style="font-size:12px">معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة<br>التجمع الأول، القاهرة الجديدة</p></section><section class="login-form"><span class="eyebrow">STUDENT PORTAL / بوابة الطالب</span><h2>أهلاً بعودتك</h2>${demo?`<div class="callout">عرض تجريبي على هذا المتصفح فقط. لا توجد حسابات أو درجات حقيقية.<br>الأدمن: <b dir="ltr">admin / admin123</b><br>طالب: <b dir="ltr">A.2024030001 / 2024030001</b></div>`:''}${tabs}${authTab==='login'?loginPanel:signupPanel}<p class="mode-note">مشروع Software Engineering. اسم المعهد وشعاره مستخدمان للعرض الدراسي، ولا يعني ذلك اعتماد المنصة من المعهد.</p></section></main>`;
}
const navStudent=[['overview','◈','الرئيسية'],['courses','▦','تسجيل المواد'],['sheets','▣','الشيتات'],['books','▤','مكتبة الكتب'],['grades','▥','الدرجات']];
const navAdmin=[['overview','◈','لوحة المتابعة'],['students','♙','إدارة الطلاب'],['fees-admin','₪','طلبات ومصاريف'],['sheets-admin','▣','الشيتات'],['grade-admin','▥','إدارة الدرجات'],['books','▤','مكتبة الكتب']];
function shell(admin,nav,body,title){
 return `<div class="shell"><aside class="sidebar"><div class="brand"><img src="logo.png" alt="معهد القاهرة العالي"></div><div><div class="side-label">${admin?'ADMIN WORKSPACE':'STUDENT WORKSPACE'}</div><nav class="nav" aria-label="التنقل الرئيسي">${nav.map(([id,icon,label])=>`<button data-page="${id}" class="${page===id?'active':''}" ${page===id?'aria-current="page"':''}><span class="nav-icon">${icon}</span>${label}</button>`).join('')}</nav></div><footer>${admin?'كل الشعب • مشروع دراسي':esc(deptName(state.user.department))+' • مشروع دراسي'}<br>تسجيل وشيتات ونتائج<br><button class="btn secondary" data-action="logout" style="margin-top:18px">تسجيل الخروج</button></footer></aside><main class="content"><header class="topbar"><div><div class="eyebrow">CHI / ${admin?'ADMINISTRATION':esc(deptName(state.user.department))}</div><h1>${esc(title)}</h1></div><div class="user"><div class="user-name">${esc(state.user.name)}<br><span class="muted" dir="ltr">${esc(state.user.username||state.user.student_number||'')}</span></div><div class="avatar">${admin?'إ':'ط'}</div><button class="btn secondary" data-action="logout" aria-label="تسجيل الخروج">خروج</button></div></header>${mode==='demo'?'<div class="demo-bar">وضع العرض: التغييرات محفوظة على هذا المتصفح فقط. جرّب الطالب والأدمن من شاشة الدخول.</div>':''}<div id="view">${body}</div><footer class="muted" style="font-size:11px;margin-top:28px">نموذج تعليمي غير رسمي. أكواد المقررات والساعات وقواعد الدرجات أمثلة للمشروع وليست لائحة المعهد.</footer></main></div>`;
}
function render(){
 if(!state.user){login();return;}
 const admin=state.user.role==='admin';
 if(!admin&&state.user.fees!=='active'){app.innerHTML=feesGate();return;}
 const nav=admin?navAdmin:navStudent;
 app.innerHTML=shell(admin,nav,view(admin),nav.find(x=>x[0]===page)?.[2]||'بوابة الطالب');
}
function feesGate(){
 const u=state.user,fees=u.fees;
 const state_=fees==='paid'?`<div class="callout">الإدارة أكدت استلام المصاريف. اضغط الزر لتفعيل حسابك والبدء في استخدام المنصة.</div><button class="btn" data-action="activate">دفع المصاريف وتفعيل الحساب</button>`:`<div class="callout">حسابك مسجّل لكن المصاريف لسه ما اتأكدتش من الإدارة. بعد ما الإدارة تراجع الطلب، هتقدر تدفع وتفعّل حسابك.</div><button class="btn secondary" data-action="refresh">تحديث الحالة</button>`;
 return `<main class="content" style="max-width:720px;margin:0 auto;padding:32px 20px"><div class="eyebrow">CHI / STUDENT ACCOUNT</div><h1 style="margin:6px 0 18px">حسابك في انتظار المصاريف</h1><section class="card"><h3>${esc(u.name)}</h3><p class="muted" dir="ltr">${esc(u.username||'')} · ${esc(u.student_number||'')}</p><p class="muted">الشعبة: ${esc(deptName(u.department))} • الحالة: <span class="tag ${fees==='paid'?'gold':'gold'}">${esc(FEE[fees]||fees)}</span></p>${state_}<div style="margin-top:20px"><button class="btn secondary" data-action="logout">تسجيل الخروج</button></div></section></main>`;
}
function view(admin){
 if(page==='overview')return overview(admin);
 if(page==='courses')return `<div class="callout">اختَر المقررات التي تريد تسجيلها. لا يوجد شراء كتب أو دفع مصروفات في هذا المشروع. لا يمكن حذف مقرر بعد نشر نتيجته.</div><div class="section-title"><h2>مقررات ${esc(deptName(state.user.department))}</h2><p>${ar(state.courses.length)} مقررات • ٣ ساعات لكل مقرر (بيانات نموذجية)</p></div><div class="grid">${state.courses.map(c=>courseCard(c,true)).join('')}</div>`;
 if(page==='sheets')return sheets();
 if(page==='sheets-admin')return adminSheets();
 if(page==='fees-admin')return adminFees();
 if(page==='books')return books();
 if(page==='grades')return grades();
 if(page==='students')return students();
 if(page==='grade-admin')return gradeAdmin();
 return '';
}
function overview(admin){
 const pending=admin?state.students.filter(s=>s.fees!=='active').length:0;
 const depts=admin?['cs','mgmt','eng'].map(d=>`${deptName(d)}: ${ar(state.students.filter(s=>s.department===d).length)}`).join(' • '):'';
 return `<section class="hero"><div><div class="eyebrow">${admin?'إدارة أكاديمية أبسط':esc(deptName(state.user.department))}</div><h2>${admin?'كل التفاصيل، بنظرة واحدة.':'جاهز للخطوة الجاية؟'}</h2><p>${admin?'أضف الطلاب، راجع طلبات المصاريف والشيتات، وأدخل النتائج. التغييرات في نسخة PHP تحفظ في قاعدة بيانات مشتركة.':`تابع مقررات شعبة ${esc(deptName(state.user.department))}، سلّم الشيتات، وافتح مراجعك من مكتبة واحدة.`}</p>${depts?`<p class="muted">${depts}</p>`:''}</div><img src="emblem.png" alt="شعار المعهد"></section><div class="stats"><div class="stat"><strong>${ar(admin?state.students.length:state.registrations.length)}</strong><span>${admin?'طالب في قاعدة البيانات':'مقررات مسجلة'}</span></div><div class="stat"><strong>${ar(admin?pending:state.registrations.length*3)}</strong><span>${admin?'حسابات غير مفعّلة':'ساعات مسجلة (نموذجية)'}</span></div><div class="stat"><strong>${ar(state.sheets.length)}</strong><span>شيتات ${admin?'على المنصة':'لشعبتك'}</span></div></div><div class="section-title"><h2>${admin?'إدارة المنصة':'مقرراتك الحالية'}</h2><button class="btn secondary" data-page="${admin?'students':'courses'}">${admin?'إضافة طالب +':'إدارة التسجيل ←'}</button></div>${admin?`<div class="grid"><article class="card"><h3>الطلاب والحسابات</h3><p class="muted">أضف طالباً بشعبته، عدّل مواده أو احذف حسابه. جميع بيانات العينة وهمية.</p><button class="btn" style="margin-top:20px" data-page="students">إدارة الطلاب</button></article><article class="card"><h3>طلبات التسجيل والمصاريف</h3><p class="muted">${ar(pending)} حساب في انتظار تأكيد المصاريف.</p><button class="btn" style="margin-top:20px" data-page="fees-admin">مراجعة الطلبات</button></article><article class="card"><h3>الشيتات والتسليمات</h3><p class="muted">أنشئ شيتاً بميعاد، وشوف مين سلّم ومين لسه.</p><button class="btn" style="margin-top:20px" data-page="sheets-admin">إدارة الشيتات</button></article><article class="card"><h3>إدخال النتائج ونشرها</h3><p class="muted">أعمال سنة من ٣٠ ونهائي من ٧٠. النتيجة لا تظهر للطالب قبل نشرها.</p><button class="btn" style="margin-top:20px" data-page="grade-admin">إدارة الدرجات</button></article></div>`:state.registrations.length?`<div class="grid">${state.courses.filter(c=>registered(c.id)).map(c=>courseCard(c,false)).join('')}</div>`:'<div class="card empty">لم تسجّل مقررات بعد. افتح تسجيل المواد للبدء.</div>'}`;
}
function courseCard(c,interactive){const reg=registered(c.id);return `<article class="card"><div class="course-head"><span class="course-icon">${esc(c.icon)}</span><span class="tag ${reg?'green':''}">${reg?'مسجل':'متاح للتسجيل'}</span></div><div class="eyebrow">${esc(c.code)}</div><h3 class="course-name">${esc(c.name)}</h3><p class="muted">${esc(c.arabic)}</p><div class="card-bottom"><span class="muted">٣ ساعات معتمدة • نموذج</span>${interactive?`<button class="btn ${reg?'danger':''}" data-action="${reg?'drop':'register'}" data-id="${c.id}">${reg?'حذف التسجيل':'تسجيل المقرر +'}</button>`:'<button class="btn secondary" data-page="books">عرض المرجع ←</button>'}</div></article>`;}
const NOTES=['network','database','logic','software','web'];
function books(){const avail=state.courses.filter(c=>NOTES.includes(c.book));const list=avail.filter(c=>bookFilter==='all'||String(c.id)===bookFilter);
 if(!avail.length)return '<div class="card empty">مراجع الشعبة دي لسه بتتجهز. المراجع المتاحة حاليًا لمقررات علوم الحاسب.</div>';
 return `<p class="muted">مراجع قصيرة أُعدّت للمشروع، وليست كتب المعهد الرسمية. لا يوجد شراء أو دفع.</p><div class="toolbar filters"><button data-book="all" class="${bookFilter==='all'?'active':''}">كل المواد</button>${avail.map(c=>`<button data-book="${c.id}" class="${bookFilter===String(c.id)?'active':''}">${esc(c.name)}</button>`).join('')}</div><div class="grid books">${list.map(c=>`<article class="card"><div class="book-cover"><small>CHI · STUDY NOTES</small><strong>${esc(c.name)}</strong><span>PROJECT EDITION / ${esc(c.code)}</span></div><h3>${esc(c.arabic)}</h3><p class="muted">ملخص تعليمي تجريبي • PDF • باللغة الإنجليزية</p><div class="card-bottom"><span class="tag">بدون شراء</span><a class="btn" href="books/${esc(c.book)}.pdf" target="_blank" rel="noopener">عرض المرجع ↗</a></div></article>`).join('')}</div>`;}
function grades(){const gs=state.grades.filter(g=>g.published);return `<div class="callout">النتائج المعروضة بيانات نموذجية للمشروع، وليست نتائج حقيقية. التقسيم المستخدم: أعمال السنة ٣٠ + النهائي ٧٠.</div><section class="card"><h2>النتائج المنشورة</h2>${gs.length?gs.map(g=>{const c=course(g.course_id),total=Number(g.coursework)+Number(g.final_exam);return `<article class="row"><div><h3>${esc(c?.name)}</h3><p class="muted">${esc(c?.code)} • أعمال السنة ${ar(g.coursework)}/٣٠ • النهائي ${ar(g.final_exam)}/٧٠</p><div class="progress"><span style="width:${total}%"></span></div></div><div><div class="score">${ar(total)}<small class="muted"> / ١٠٠</small></div><span class="tag ${total>=50?'green':'gold'}">${total>=50?'ناجح (نموذج)':'أقل من ٥٠ (نموذج)'}</span></div></article>`;}).join(''):'<p class="empty">لا توجد نتائج منشورة حتى الآن.</p>'}</section>`;}
function submissionOf(sheetId){return state.submissions.find(s=>Number(s.sheet_id)===Number(sheetId));}
function sheetCard(sh){
 const c=course(sh.course_id),sub=submissionOf(sh.id),late=!sub&&sh.due_date<todayISO(),open=!sub&&sh.due_date>=todayISO();
 const att=sh.link?`<a class="btn secondary" href="${esc(sh.link)}" target="_blank" rel="noopener">مرفق الشيت ↗</a>`:(sh.file_path?`<a class="btn secondary" href="${esc(sh.file_path)}" target="_blank" rel="noopener">ملف الشيت ↗</a>`:'');
 return `<article class="card"><div class="course-head"><span class="course-icon">${esc(c?.icon||'—')}</span><span class="tag ${sub?'green':late?'gold':''}">${sub?'تم التسليم':late?'متأخر':'متاح للتسليم'}</span></div><div class="eyebrow">${esc(c?.code)} • ${esc(c?.name)}</div><h3 class="course-name">${esc(sh.title)}</h3><p class="muted">${esc(sh.description||'')}</p><div class="card-bottom"><span class="muted">التسليم قبل ${esc(dateAr(sh.due_date))}</span>${att}</div>${sub?`<div class="callout" style="margin-top:16px">سلّمت ${esc(new Date(sub.submitted_at).toLocaleDateString('ar-EG'))}${sub.link?` • <a href="${esc(sub.link)}" target="_blank" rel="noopener">رابط الحل</a>`:''}${sub.file_path?` • <a href="${esc(sub.file_path)}" target="_blank" rel="noopener">الملف</a>`:''}${sub.note?`<br>${esc(sub.note)}`:''}</div>${sh.due_date>=todayISO()?submitForm(sh,sub):''}`:(open?submitForm(sh,null):'<p class="empty" style="margin-top:14px">انتهى ميعاد التسليم.</p>')}</article>`;
}
function submitForm(sh,sub){return `<form class="form two" id="submit-form-${sh.id}" data-sheet="${sh.id}" style="margin-top:16px"><label>رابط الحل (اختياري)<input name="link" type="url" dir="ltr" placeholder="https://" value="${esc(sub?.link||'')}"></label>${mode==='server'?'<label>ملف الحل (اختياري، حتى ٥ ميجا)<input name="file" type="file"></label>':''}<label class="full">ملاحظة للدكتور (اختياري)<textarea name="note" rows="2" maxlength="1000">${esc(sub?.note||'')}</textarea></label><div class="full actions"><button class="btn" type="submit">${sub?'تحديث التسليم':'تسليم الشيت'}</button><span class="error" role="alert"></span></div></form>`;}
function sheets(){const list=state.sheets.slice().sort((a,b)=>a.due_date<b.due_date?-1:1);
 return `<div class="callout">الشيتات هنا لمقررات شعبتك فقط. التسليم برابط أو ملف قبل الميعاد، ويمكن تعديل التسليم قبل انتهاء الميعاد.</div><div class="section-title"><h2>شيتات ${esc(deptName(state.user.department))}</h2><p>${ar(list.length)} شيت • ${ar(state.submissions.length)} تم تسليمها</p></div>${list.length?`<div class="grid">${list.map(sheetCard).join('')}</div>`:'<div class="card empty">لا توجد شيتات لشعبتك حتى الآن.</div>'}`;
}
function adminSheets(){
 const sheets=state.sheets.slice().sort((a,b)=>a.due_date<b.due_date?-1:1);
 const form=`<section class="card"><h2>شيت جديد</h2><p class="muted">اختر المقرر والميعاد، وأضف وصفاً أو رابط مرفق.</p><form class="form two" id="sheet-form" style="margin-top:18px"><label>عنوان الشيت<input name="title" required minlength="3" maxlength="120" placeholder="شيت ١: ..."></label><label>المقرر<select name="course_id">${['cs','mgmt','eng'].map(d=>`<optgroup label="${esc(deptName(d))}">${state.courses.filter(c=>c.department===d).map(c=>`<option value="${c.id}">${esc(c.name)} · ${esc(c.code)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>ميعاد التسليم<input name="due_date" type="date" required value="${todayISO()}"></label><label>رابط مرفق (اختياري)<input name="link" type="url" dir="ltr" placeholder="https://"></label>${mode==='server'?'<label class="full">ملف الشيت (اختياري، حتى ٥ ميجا)<input name="file" type="file"></label>':''}<label class="full">وصف الشيت<textarea name="description" rows="2" maxlength="1000"></textarea></label><div class="full actions"><button class="btn" type="submit">إنشاء الشيت +</button><span class="error" role="alert"></span></div></form></section>`;
 const cards=sheets.map(sh=>{
  const c=course(sh.course_id),dept=c?.department,cohort=state.students.filter(s=>s.department===dept);
  const subs=state.submissions.filter(s=>Number(s.sheet_id)===Number(sh.id));
  const rows=cohort.map(s=>{const sub=subs.find(x=>Number(x.student_id)===Number(s.id));return `<div class="row"><div><h3>${esc(s.name)}</h3><p class="muted" dir="ltr">${esc(s.username||'')}</p>${sub?`${sub.link?`<a href="${esc(sub.link)}" target="_blank" rel="noopener">رابط الحل ↗</a> `:''}${sub.file_path?`<a href="${esc(sub.file_path)}" target="_blank" rel="noopener">ملف الحل ↗</a>`:''}${sub.note?`<p class="muted">${esc(sub.note)}</p>`:''}`:''}</div><span class="tag ${sub?'green':'gold'}">${sub?'سلّم':'لم يسلّم'}</span></div>`;}).join('')||'<p class="empty">لا يوجد طلاب في هذه الشعبة.</p>';
  return `<section class="card" style="margin-top:20px"><div class="course-head"><span class="course-icon">${esc(c?.icon||'—')}</span><span class="tag">${esc(deptName(dept))}</span></div><div class="eyebrow">${esc(c?.name)} • ${esc(c?.code)}</div><h2>${esc(sh.title)}</h2><p class="muted">${esc(sh.description||'')}</p><div class="card-bottom"><span class="muted">التسليم قبل ${esc(dateAr(sh.due_date))} • ${ar(subs.length)}/${ar(cohort.length)} سلّموا</span><div class="actions"><button class="btn danger" data-action="delete-sheet" data-sheet="${sh.id}">حذف الشيت</button></div></div>${rows}</section>`;
 }).join('');
 return `${form}<div class="section-title"><h2>الشيتات والتسليمات</h2><p>${ar(sheets.length)} شيت</p></div>${cards||'<div class="card empty">لا توجد شيتات بعد.</div>'}`;
}
function adminFees(){
 const pending=state.students.filter(s=>s.fees!=='active');
 return `<div class="callout">كل حساب جديد يبدأ «لم يتم تأكيد الدفع». أكّد الدفع بعد مراجعة الإيصال، وبعدها الطالب بيفعّل حسابه من عنده.</div><div class="section-title"><h2>طلبات التسجيل / المصاريف</h2><p>${ar(pending.length)} حساب في انتظار الإجراء</p></div><section class="card">${pending.length?pending.map(s=>`<article class="row"><div><h3>${esc(s.name)}</h3><div class="student-meta"><span dir="ltr">${esc(s.username||'')}</span><span dir="ltr">${esc(s.student_number)}</span></div><p class="muted">${esc(deptName(s.department))} • ${esc(FEE[s.fees]||s.fees)}</p></div><div class="actions">${s.fees==='unpaid'?`<button class="btn" data-action="confirm-fees" data-student="${s.id}">تأكيد دفع المصاريف</button>`:'<span class="tag gold">بانتظار تفعيل الطالب</span>'}</div></article>`).join(''):'<p class="empty">لا توجد طلبات معلقة. كل الحسابات مفعّلة.</p>'}</section>`;
}
function students(){
 const list=state.students.filter(s=>(s.name+' '+s.student_number+' '+s.email+' '+deptName(s.department)).toLowerCase().includes(filter.toLowerCase()));
 return `<section class="card"><h2>إضافة طالب جديد</h2><p class="muted">اختر شعبة الطالب. استخدم بيانات وهمية فقط في نسخة العرض.</p><form class="form two" id="student-form" style="margin-top:18px"><label>اسم الطالب<input name="name" required minlength="3" maxlength="100" placeholder="Ahmed Hassan"></label><label>الرقم الجامعي (١٠ أرقام)<input name="student_number" required pattern="[0-9]{10}" maxlength="10" inputmode="numeric" placeholder="2024030011"></label><label>البريد الإلكتروني<input name="email" type="email" required maxlength="150" placeholder="student11@example.test" dir="ltr"></label><label>الشعبة<select name="department">${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label>${mode==='server'?'<label class="full">كلمة مرور (اتركها فارغة = الرقم الجامعي)<input name="password" type="text" minlength="6" autocomplete="off" dir="ltr"><span class="muted">الباسورد الافتراضي هو الرقم الجامعي، والحساب يبدأ مفعّلاً لأنه أُضيف من الإدارة.</span></label>':''}<div class="full"><button class="btn" type="submit">إضافة الطالب +</button><span class="error" id="student-error" role="alert"></span></div></form></section><div class="section-title"><h2>سجل الطلاب <span class="tag">${ar(state.students.length)}</span></h2></div><div class="toolbar"><input id="student-search" type="search" aria-label="ابحث في الطلاب" placeholder="بحث بالاسم أو الرقم أو اسم المستخدم" value="${esc(filter)}"></div><section class="card" id="student-list">${studentRows(list)}</section>`;
}
function studentRows(list){
 return list.length?list.map(s=>{
  const regs=state.registrations.filter(r=>Number(r.student_id)===Number(s.id));
  const free=state.courses.filter(c=>!regs.some(r=>Number(r.course_id)===Number(c.id)));
  return `<article class="row"><div><h3>${esc(s.name)}</h3><div class="student-meta"><span dir="ltr">${esc(s.username||'')}</span><span dir="ltr">${esc(s.student_number)}</span><span dir="ltr" style="overflow-wrap:anywhere">${esc(s.email)}</span></div><p class="muted">${esc(deptName(s.department))} • ${ar(regs.length)} مقررات • <span class="tag ${s.fees==='active'?'green':'gold'}">${esc(FEE[s.fees]||s.fees)}</span></p></div><div class="actions"><span class="tag">${esc(deptName(s.department))}</span><select data-assign-course="${s.id}" aria-label="إضافة مادة للطالب"><option value="">إضافة مادة…</option>${free.map(c=>`<option value="${c.id}">${esc(c.name)} · ${esc(deptName(c.department))}</option>`).join('')}</select><button class="btn secondary" data-action="assign" data-student="${s.id}">إضافة</button><input data-pass-input="${s.id}" type="text" placeholder="كلمة مرور جديدة" aria-label="كلمة مرور جديدة" dir="ltr" style="max-width:150px"><button class="btn secondary" data-action="set-pass" data-student="${s.id}">تعيين</button><button class="btn danger" data-action="delete-student" data-student="${s.id}">حذف</button></div></article>`;
 }).join(''):'<p class="empty">لا توجد نتائج مطابقة.</p>';
}
function gradeAdmin(){return `<div class="callout">اختر طالباً مسجلاً في المقرر. الحفظ دون تفعيل النشر يحفظ مسودة لا تظهر في حساب الطالب.</div><section class="card"><h2>إدخال أو تعديل نتيجة</h2><form class="form two" id="grade-form" style="margin-top:20px"><label>الطالب<select name="student_id" id="grade-student">${state.students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.username||s.student_number)}</option>`).join('')}</select></label><label>المقرر المسجل<select name="course_id" id="grade-course"></select></label><label>أعمال السنة (٠ إلى ٣٠)<input name="coursework" type="number" min="0" max="30" step="0.5" required></label><label>الامتحان النهائي (٠ إلى ٧٠)<input name="final_exam" type="number" min="0" max="70" step="0.5" required></label><label class="full" style="display:flex;align-items:center"><input name="published" type="checkbox" style="width:20px;min-height:20px">نشر النتيجة للطالب</label><div class="full actions"><button class="btn" type="submit">حفظ النتيجة</button><span class="error" id="grade-error" role="alert"></span></div></form></section><section class="card" style="margin-top:20px"><h2>سجل النتائج</h2>${state.grades.map(g=>{const s=state.students.find(s=>Number(s.id)===Number(g.student_id));return `<div class="row"><div><h3>${esc(s?.name)}</h3><p class="muted">${esc(course(g.course_id)?.name)} • ${ar(Number(g.coursework)+Number(g.final_exam))}/١٠٠</p></div><span class="tag ${g.published?'green':''}">${g.published?'منشورة':'مسودة'}</span></div>`;}).join('')||'<p class="empty">لا توجد نتائج.</p>'}</section>`;}
function syncGradeCourses(){const f=document.querySelector('#grade-form');if(!f)return;const sid=Number(f.student_id.value),cs=state.courses.filter(c=>state.registrations.some(r=>Number(r.student_id)===sid&&Number(r.course_id)===Number(c.id)));f.course_id.innerHTML=cs.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')||'<option value="">لا توجد مقررات مسجلة</option>';f.querySelector('button').disabled=!cs.length;syncGradeFields();}
function syncGradeFields(){const f=document.querySelector('#grade-form');if(!f)return;const g=state.grades.find(g=>Number(g.student_id)===Number(f.student_id.value)&&Number(g.course_id)===Number(f.course_id.value));f.coursework.value=g?.coursework??'';f.final_exam.value=g?.final_exam??'';f.published.checked=Boolean(g?.published);}
function paint(){render();syncGradeCourses();}
app.addEventListener('click',async e=>{
 const b=e.target.closest('button,a');if(!b)return;
 if(b.dataset.auth){authTab=b.dataset.auth;login();return;}
 if(b.dataset.page){page=b.dataset.page;paint();return;}
 if(b.dataset.book){bookFilter=b.dataset.book;paint();return;}
 const a=b.dataset.action;if(!a)return;
 if(a==='fill-admin'||a==='fill-student'){const f=document.querySelector('#login-form');if(!f)return;f.identity.value=a==='fill-admin'?'admin':'A.2024030001';f.password.value=a==='fill-admin'?'admin123':'2024030001';return;}
 if(a==='refresh'){try{state=await api('state');paint();toast('تم تحديث الحالة');}catch(err){toast(err.message);}return;}
 b.disabled=true;
 try{
  if(a==='logout'){state=await api('logout');page='overview';authTab='login';paint();}
  else if(a==='activate'){state=await api('activate_account',{});page='overview';paint();toast('تم تفعيل حسابك');}
  else if(a==='register'||a==='drop'){state=await api(a,{course_id:Number(b.dataset.id)});paint();toast(a==='register'?'تم تسجيل المقرر':'تم حذف التسجيل');}
  else if(a==='confirm-fees'){state=await api('confirm_fees',{student_id:Number(b.dataset.student)});paint();toast('تم تأكيد دفع المصاريف');}
  else if(a==='delete-student'){if(!confirm('حذف الطالب وكل تسجيلاته ونتائجه؟')){b.disabled=false;return;}state=await api('delete_student',{student_id:Number(b.dataset.student)});paint();toast('تم حذف الطالب');}
  else if(a==='assign'){const sel=document.querySelector(`[data-assign-course="${b.dataset.student}"]`);const cid=Number(sel?.value||0);if(!cid){toast('اختر مادة أولاً');b.disabled=false;return;}state=await api('assign_course',{student_id:Number(b.dataset.student),course_id:cid});paint();toast('تمت إضافة المادة للطالب');}
  else if(a==='set-pass'){const inp=document.querySelector(`[data-pass-input="${b.dataset.student}"]`);const pass=(inp?.value||'').trim();if(pass.length<6){toast('كلمة المرور ٦ أحرف على الأقل');b.disabled=false;return;}state=await api('set_password',{student_id:Number(b.dataset.student),password:pass});paint();toast('تم تغيير كلمة المرور');}
  else if(a==='delete-sheet'){if(!confirm('حذف الشيت وكل تسليماته؟')){b.disabled=false;return;}state=await api('delete_sheet',{sheet_id:Number(b.dataset.sheet)});paint();toast('تم حذف الشيت');}
 }catch(err){toast(err.message);b.disabled=false;}
});
app.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,b=f.querySelector('button[type=submit]'),values=Object.fromEntries(new FormData(f));b.disabled=true;
 try{
  if(f.id==='login-form'){state=await api('login',values);page='overview';paint();return;}
  if(f.id==='signup-form'){
   const res=await api('signup',values);
   document.querySelector('#signup-done').innerHTML=`<div class="callout">تم إنشاء الحساب.<br>رقمك الجامعي: <b dir="ltr">${esc(res.student_number)}</b><br>اسم المستخدم: <b dir="ltr">${esc(res.username)}</b><br>كلمة المرور: <b dir="ltr">${esc(res.password)}</b><br>الحساب بانتظار تأكيد المصاريف من الإدارة.</div>`;
   authTab='login';const id=document.querySelector('#login-form');if(id){id.identity.value=res.username;id.password.value=res.password;}
   b.disabled=false;return;
  }
  if(f.id==='student-form'){state=await api('add_student',values);paint();toast('تمت إضافة الطالب');return;}
  if(f.id==='grade-form'){state=await api('save_grade',{...values,published:f.published.checked});paint();toast('تم حفظ النتيجة');return;}
  if(f.id==='sheet-form'){const body={course_id:Number(values.course_id),title:values.title,description:values.description||'',link:values.link||'',due_date:values.due_date};if(mode==='server'&&f.file&&f.file.files[0]){const up=await uploadFile('sheet',f.file.files[0]);body.file_path=up.path;}state=await api('create_sheet',body);paint();toast('تم إنشاء الشيت');return;}
  if(f.id&&f.id.indexOf('submit-form-')===0){const sheetId=Number(f.dataset.sheet);const body={sheet_id:sheetId,link:values.link||'',note:values.note||''};if(mode==='server'&&f.file&&f.file.files[0]){const up=await uploadFile('submission',f.file.files[0]);body.file_path=up.path;}state=await api('submit_sheet',body);paint();toast('تم تسليم الشيت');return;}
 }catch(err){const target=f.querySelector('.error');if(target)target.textContent=err.message;else toast(err.message);b.disabled=false;}
});
app.addEventListener('change',e=>{if(e.target.id==='grade-student')syncGradeCourses();if(e.target.id==='grade-course')syncGradeFields();});
app.addEventListener('input',e=>{if(e.target.id==='student-search'){filter=e.target.value;const box=document.querySelector('#student-list');if(box)box.innerHTML=studentRows(state.students.filter(s=>(s.name+' '+s.student_number+' '+s.email+' '+deptName(s.department)).toLowerCase().includes(filter.toLowerCase())));}});
(async()=>{
 try{
  const r=await fetch('api.php?action=state',{credentials:'same-origin'});
  const type=r.headers.get('content-type')||'';
  if(!type.includes('application/json'))throw Error('static');
  const data=await r.json();
  if(!r.ok){app.innerHTML='<main class="content"><h1>إعداد قاعدة البيانات مطلوب</h1><p>راجع README وافتح setup.php محلياً قبل تسجيل الدخول.</p></main>';return;}
  state=data;mode='server';
 }catch{mode='demo';state=await Demo.request('state');}
 document.querySelector('#notice').textContent=mode==='demo'?'مشروع دراسي غير رسمي • بيانات وهمية • الحفظ على هذا المتصفح فقط':'مشروع دراسي غير رسمي • بيانات وهمية • نسخة PHP + MySQL';
 paint();
})();
