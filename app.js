'use strict';
const app=document.querySelector('#app');
let state={user:null},page='overview',filter='',bookFilter='all',authTab='login';
const DEMO_KEY=(()=>{let p='';
 try{p=(new URLSearchParams(location.search).get('demo')||'').trim();}catch(e){}
 try{if(p){localStorage.setItem('chi_demo_key',p);return p}return localStorage.getItem('chi_demo_key')||''}catch(e){return p}})();
let lang=(()=>{try{return localStorage.getItem('chi_lang')==='en'?'en':'ar'}catch(e){return 'ar'}})();
const ARD='٠١٢٣٤٥٦٧٨٩';
const LAT=v=>String(v).replace(/[٠-٩]/g,d=>String(ARD.indexOf(d))).replace(/٫/g,'.').replace(/٬/g,',');
const normKey=v=>String(v).replace(/[٠-٩]+/g,'{N}').replace(/(?<![A-Za-z\d])\d+(?![A-Za-z\d])/g,'{N}').replace(/\s+/g,' ').trim();
function tr(v,pre){
 if(lang!=='en')return null;
 const core=String(v).replace(/\s+/g,' ').trim();if(!core)return null;
 const I=window.CHI_I18N||{EN:{},FRAG:[]};
 const nk=normKey(core);
 let tpl=(pre&&I.EN['@'+pre+':'+nk])||I.EN[nk];
 const nums=core.match(/[٠-٩]+|\d+/g)||[];
 if(tpl){let i=0;return tpl.replace(/\{N\}/g,()=>{const x=nums[i++];return x===undefined?'':LAT(x)});}
 const hasAr=x=>/[\u0600-\u06FF]/.test(String(x).replace(/[٠-٩٫٬]/g,''));
 if(!hasAr(core))return null;
 let out=core;
 for(const pair of I.FRAG){if(out.indexOf(pair[0])>=0)out=out.split(pair[0]).join(pair[1]);}
 if(hasAr(out))return null;
 return LAT(out);
}
function localizeTree(root){
 if(lang!=='en'||!root)return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];let n;
 while(n=w.nextNode()){if(n.nodeValue&&/[\u0600-\u06FF]/.test(n.nodeValue)&&!(n.parentElement&&n.parentElement.closest('[data-i18n-skip]')))nodes.push(n);}
 for(const nd of nodes){const raw=nd.nodeValue;const core=raw.trim();const t=tr(core);if(t!==null&&t!==undefined)nd.nodeValue=raw.replace(core,t);}
 root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e=>{['placeholder','aria-label','title'].forEach(a=>{const v=e.getAttribute(a);if(!v||!/[\u0600-\u06FF]/.test(v))return;const t=tr(v,a);if(t!==null&&t!==undefined)e.setAttribute(a,t);});});
 if(root===app)document.title=lang==='en'?'CHI | Student portal':'CHI | بوابة الطالب';
}
function applyLang(){document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';}
const langBtn=()=>`<button class="btn secondary lang-btn" type="button" data-action="lang" aria-label="${lang==='en'?'التبديل إلى العربية':'Switch to English'}">${lang==='en'?'العربية':'English'}</button>`;
const appQuery=(extra='')=>'applications.php?action='+extra+(DEMO_KEY?'&demo='+encodeURIComponent(DEMO_KEY):'');
const appsPublic=()=>state.applications_enabled===true||DEMO_KEY!=='';
const storedApp=()=>{try{const v=JSON.parse(localStorage.getItem('chi_app_code')||'null');return v&&v.code?v:null;}catch(e){return null;}};
const DEPT={cs:'علوم الحاسب',mgmt:'الإدارة',eng:'الهندسة'};
const deptName=d=>DEPT[d]||'غير محددة';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fileLink=(p,t)=>`<a href="${esc(p)}" target="_blank" rel="noopener">${/\.pdf$/i.test(p)?'📄 '+t+' (PDF)':t}</a>`;
const ar=n=>Number(n).toLocaleString('ar-EG');
const gpaTxt=g=>g==null||g===''||isNaN(Number(g))?'—':Number(g).toFixed(2);
const gpaAr=g=>g==null||g===''||isNaN(Number(g))?'—':ar(Number(g).toFixed(2));
const course=id=>state.courses.find(c=>Number(c.id)===Number(id));
const maxCourses=()=>Number(state.max_courses)||5;
const activeCount=()=>state.registrations.filter(r=>Number(r.student_id)===Number(state.user.id)&&r.current).length;
const registered=id=>state.registrations.some(r=>Number(r.course_id)===Number(id)&&Number(r.student_id)===Number(state.user.id)&&r.current);
const todayISO=()=>new Date().toISOString().slice(0,10);
const dateAr=iso=>{if(!iso)return '';return new Date(iso+'T00:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'});};
const FEE={unpaid:'لم يتم تأكيد الدفع',paid:'بانتظار التفعيل',active:'مدفوع ومُفعّل'};
const PASS=50;
const ORD=['','الأولى','الثانية','الثالثة','الرابعة','الخامسة'];
const WCOUNT=['','واحدة','اثنين','ثلاث','أربع','خمس'];
const yearLabel=(y,total)=>y?('السنة '+(ORD[y]||y)+' من '+(WCOUNT[total]||total)):'';
const programmeOf=d=>((state.programmes||{})[d]||0);
const passedSet=()=>new Set((state.passed||[]).map(Number));
const failedSet=()=>new Set((state.failed||[]).map(Number));
const isDoctor=()=>!!(state.user&&state.user.role==='admin'&&state.user.admin_role==='doctor');
const roleLabel=()=>state.user&&state.user.role==='admin'?(state.user.admin_role==='doctor'?'الدكتور':'المعيد'):'';
const roleAr=r=>r==='doctor'?'الدكتور':r==='ta'?'المعيد':'';
const byLine=o=>{const parts=[];if(o.uploader)parts.push('أضافه: '+esc(o.uploader)+(o.uploader_role?' ('+roleAr(o.uploader_role)+')':''));if(o.uploaded_at)parts.push(esc(new Date(o.uploaded_at).toLocaleDateString('ar-EG')));return parts.length?'<p class="muted small">'+parts.join(' • ')+'</p>':'';};
const missingFor=c=>{const p=passedSet();return (c.prereqs||[]).filter(id=>!p.has(Number(id))).map(id=>course(id)).filter(Boolean);};
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const schedOf=id=>(state.schedules||[]).filter(s=>Number(s.course_id)===Number(id)).sort((a,b)=>a.day_of_week-b.day_of_week||String(a.start_time).localeCompare(String(b.start_time)));
function schedList(c){
 const list=schedOf(c.id);
 if(!list.length)return '<span class="muted small">لا توجد مواعيد مسجلة بعد.</span>';
 return list.map(s=>`<span class="tag" style="margin:2px 0">${s.kind==='lecture'?'محاضرة':'سكشن'} · ${DAYS[s.day_of_week]||''} ${esc(s.start_time)}-${esc(s.end_time)} · ${esc(s.place)}${s.holder_name?' · '+esc(s.holder_name):''} <button class="link" data-action="del-sched" data-sched="${s.id}" aria-label="حذف الموعد" title="حذف الموعد">✕</button></span>`).join(' ');
}
function schedForm(c){
 const doc=isDoctor();
 return `<form class="form two" id="sched-form-${c.id}" data-course="${c.id}" style="margin-top:10px"><label>النوع<select name="kind">${doc?'<option value="lecture">محاضرة</option>':''}<option value="section">سكشن</option></select></label><label>اليوم<select name="day_of_week">${DAYS.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></label><label>من<input name="start_time" type="time" required value="09:00"></label><label>إلى<input name="end_time" type="time" required value="10:00"></label><label>المكان<input name="place" required maxlength="80" placeholder="قاعة ${esc(c.code)}"></label><div class="actions"><button class="btn secondary" type="submit">إضافة موعد</button></div></form>`;
}
function taForm(c){
 if(!isDoctor())return '';
 return `<form class="form two" id="ta-form-${c.id}" data-course="${c.id}" style="margin-top:10px"><label>المعيد المسؤول عن السكشن<select name="ta_id"><option value="">بدون</option>${(state.tas||[]).map(t=>`<option value="${t.id}" ${Number(c.ta_id)===Number(t.id)?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><div class="actions"><button class="btn secondary" type="submit">حفظ المعيد</button></div></form>`;
}
function schedPrintHtml(){
 const list=(state.schedules||[]).slice().sort((a,b)=>a.day_of_week-b.day_of_week||String(a.start_time).localeCompare(String(b.start_time)));
 const u=state.user||{};
 const cell='padding:6px 8px;border-bottom:1px solid #e3eaf0;vertical-align:top';
 const head='padding:7px 8px;text-align:right;font-size:11px;color:#174f70;border-bottom:1.5px solid #174f70;background:#eef3f7';
 let body='';
 DAYS.forEach((d,i)=>{
  const rows=list.filter(s=>s.day_of_week===i);
  if(!rows.length)return;
  body+=`<tr><td colspan="6" style="padding:7px 8px;background:#f7fafc;border-bottom:1px solid #e3eaf0;font-weight:700;font-size:12px;color:#174f70">${esc(d)}</td></tr>`;
  rows.forEach(s=>{
   body+=`<tr>`
    +`<td style="${cell};direction:ltr;text-align:right;white-space:nowrap">${esc(s.start_time)} - ${esc(s.end_time)}</td>`
    +`<td style="${cell};width:30%">${esc(s.course_arabic||'')}</td>`
    +`<td style="${cell};direction:ltr">${esc(s.course_code||'')}</td>`
    +`<td style="${cell}">${esc(s.place||'')}</td>`
    +`<td style="${cell}">${s.kind==='lecture'?'محاضرة':'سكشن'}</td>`
    +`<td style="${cell}">${esc(s.holder_name||'')}</td>`
    +`</tr>`;
  });
 });
 const info=(k,v)=>`<td style="padding:3px 0;color:#5b6b78;font-size:11px;white-space:nowrap">${k}</td><td style="padding:3px 12px 3px 0;font-size:12px;font-weight:600">${v}</td>`;
 return `<div style="direction:${lang==='en'?'ltr':'rtl'};color:#142c40;font-family:'Noto Sans Arabic','Segoe UI',Arial,sans-serif">
  <div style="display:flex;align-items:center;gap:14px;border-bottom:3px solid #174f70;padding-bottom:10px">
   <img src="emblem.png" alt="" style="width:60px;height:auto">
   <div style="flex:1">
    <div style="font-size:12.5px;font-weight:700;color:#174f70">معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة</div>
    <div style="font-size:19px;font-weight:800;margin-top:3px">الجدول الدراسي</div>
    <div style="font-size:11px;color:#5b6b78;margin-top:2px">الفصل الأول ٢٠٢٦/٢٠٢٧</div>
   </div>
  </div>
  <table style="width:100%;border-collapse:collapse;margin-top:10px">
   <tr>${info('الطالب',esc(u.name||''))}${info('الرقم الجامعي',esc(u.student_number||''))}</tr>
   <tr>${info('الشعبة والسنة',esc(deptName(u.department))+' • '+esc(yearLabel(u.year,programmeOf(u.department))))}<td></td><td></td></tr>
  </table>
  <table style="width:100%;border-collapse:collapse;margin-top:14px">
   <thead><tr>
    <th style="${head}">الوقت</th><th style="${head}">المقرر</th><th style="${head}">الكود</th>
    <th style="${head}">المكان</th><th style="${head}">النوع</th><th style="${head}">المسؤول</th>
   </tr></thead>
   <tbody>${body}</tbody>
  </table>
  <div style="margin-top:14px;font-size:10px;color:#5b6b78">طُبع من بوابة الطالب · بيانات تجريبية للمشروع</div>
  <div style="margin-top:34px;display:flex;gap:48px;font-size:11px;color:#5b6b78">
   <div style="flex:1">توقيع المرشد الأكاديمي: <span style="display:inline-block;width:46%;border-bottom:1px solid #9aa9b4">&nbsp;</span></div>
   <div style="flex:1">اعتماد: <span style="display:inline-block;width:46%;border-bottom:1px solid #9aa9b4">&nbsp;</span></div>
  </div>
 </div>`;
}
function openSchedulePrint(){
 const old=document.getElementById('print-area');if(old)old.remove();
 const el=document.createElement('div');el.id='print-area';el.className='print-area';
 el.innerHTML=schedPrintHtml();
 document.body.appendChild(el);
 localizeTree(el);
 const prev=document.title;
 document.title=(lang==='en'?'Schedule-':'جدول-')+(state.user?.student_number||'');
 const done=()=>{document.body.classList.remove('printing');document.title=prev;window.removeEventListener('afterprint',done);};
 document.body.classList.add('printing');
 window.addEventListener('afterprint',done);
 setTimeout(()=>window.print(),60);
 setTimeout(()=>{if(document.body.classList.contains('printing'))done();},20000);
}
function studentSchedule(){
 const list=(state.schedules||[]).slice().sort((a,b)=>a.day_of_week-b.day_of_week||String(a.start_time).localeCompare(String(b.start_time)));
 if(!list.length)return '<div class="callout">لا توجد مواعيد مسجلة لمقرراتك حتى الآن.</div>';
 return `<div class="sched-tools"><button class="btn" data-action="sched-pdf">تحميل الجدول PDF</button><span class="muted">اطبع الجدول أو احفظه PDF بجودة عالية</span></div>`+`<div class="callout">مواعيد مقرراتك المسجّلة: المحاضرة مع الدكتور والسكشن مع المعيد.</div>`+DAYS.map((d,i)=>{
  const rows=list.filter(s=>s.day_of_week===i);if(!rows.length)return '';
  return `<div class="section-title"><h2>${d}</h2></div><section class="card">`+rows.map(s=>`<div class="row"><div><h3>${esc(s.course_arabic||'')} <span class="muted" dir="ltr">${esc(s.course_code||'')}</span></h3><p class="muted">${s.kind==='lecture'?'محاضرة':'سكشن'} • ${esc(s.start_time)} - ${esc(s.end_time)} • ${esc(s.place)}</p></div><span class="tag">${esc(s.holder_name||'')}</span></div>`).join('')+'</section>';
 }).join('');
}
function toast(text){const t=document.querySelector('#toast');const tt=tr(text);t.textContent=(tt!==null&&tt!==undefined)?tt:text;t.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.style.display='none',4500);}
async function api(action,body={}){
 for(let attempt=0;attempt<2;attempt++){
  const res=await fetch('api.php?action='+encodeURIComponent(action),{method:action==='state'?'GET':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':state.csrf||''},...(action==='state'?{}:{body:JSON.stringify(body)})});
  const raw=await res.text();
  let result;
  try{result=JSON.parse(raw);}catch(e){
   if(attempt===0){await new Promise(r=>setTimeout(r,250));continue;}
   throw Error('السيرفر رد بتحقق أمني من الاستضافة. اعمل تحديث للصفحة (F5) وحاول تاني.');
  }
  if(!res.ok)throw Error(result.error||'تعذّر تنفيذ العملية');return result;
 }
}
async function uploadFile(kind,file){
 const fd=new FormData();fd.append('kind',kind);fd.append('csrf',state.csrf||'');fd.append('file',file);
 const res=await fetch('upload.php',{method:'POST',body:fd,credentials:'same-origin'});
 const result=await res.json();if(!res.ok)throw Error(result.error||'تعذّر رفع الملف');return result;
}
const DEMO_NOTICE=`<div class="demo-notice" data-i18n-skip role="note">
  <div class="dn-ar" lang="ar" dir="rtl"><b>موقع تجريبي لمشروع طالب</b> — دي مش صفحة تقديم رسمية للمعهد. لو هتجرب التقديم، اكتب بيانات من اختراعك وارفع ملف PDF تجريبي. ممنوع ترفع بطاقة أو رقم قومي أو ورقة ترشيح حقيقية.</div>
  <div class="dn-en" lang="en" dir="ltr"><b>Student project demo</b> — this is not the institute's official admissions page. If you try the form, use invented details and a sample PDF. Do not upload a real ID, national number or nomination letter.</div>
 </div>`;
const DEMO_NOTICE_SHORT=`<p class="demo-notice-mini" data-i18n-skip><span lang="ar" dir="rtl">ملف تجريبي فقط — ممنوع رفع ورقة ترشيح أو بطاقة حقيقية.</span> <span lang="en" dir="ltr">Sample PDF only — never a real nomination letter or ID.</span></p>`;
function backLink(){return `<button type="button" class="back-link" data-auth="login"><span class="bl-arrow" aria-hidden="true">→</span>رجوع لتسجيل الدخول</button>`;}
function backRow(extra=''){return `<div class="back-row${extra}">${backLink()}</div>`;}
function login(){
 const tab=authTab;
 const enabled=appsPublic();
 const loginPanel=`<form class="form" id="login-form">
   <label>الرقم الجامعي أو اسم المستخدم<input name="identity" required autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="A.2024030001" dir="ltr"></label>
   <label>كلمة المرور<input name="password" type="password" required autocomplete="current-password" minlength="6"></label>
   <p class="error" id="login-error" role="alert"></p>
   <button class="btn" type="submit">تسجيل الدخول ←</button>
   ${enabled?'<p class="alt">معندكش حساب؟ <button type="button" class="link" data-auth="apply">قدّم طلب التحاق</button></p><p class="alt"><button type="button" class="link" data-auth="track">تابع طلب التحاقك بالكود</button></p>':''}
 </form>`;
 const applyPanel=`<form class="form" id="apply-form">
   ${DEMO_NOTICE}
   <label>الاسم بالكامل<input name="name" required minlength="3" maxlength="100" placeholder="Ahmed Hassan"></label>
   <label>البريد الإلكتروني<input name="email" type="email" required maxlength="150" placeholder="you@example.test" dir="ltr"></label>
   <label>رقم الموبايل (اختياري)<input name="phone" maxlength="20" inputmode="tel" placeholder="01000000000" dir="ltr"></label>
   <label>الشعبة<select name="department">${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label>
   <label>ورقة الترشيح (PDF فقط، حتى ٥ ميجا)<input name="letter" type="file" accept=".pdf,application/pdf" required></label>
   ${DEMO_NOTICE_SHORT}
   <p class="muted">ارفع ورقة الترشيح بصيغة PDF. الدكتور بيراجع الطلب وورقة الترشيح، وبعد الموافقة بتحدد اسم المستخدم وكلمة المرور بنفسك.</p>
   <p class="error" id="apply-error" role="alert"></p>
   <div id="apply-done"></div>
   <button class="btn" type="submit">إرسال الطلب +</button>
   <p class="alt">عندك طلب؟ <button type="button" class="link" data-auth="track">تابع طلبك</button></p>
 </form>`;
 const trackPanel=`<form class="form" id="track-form">
   <label>كود الطلب<input name="code" required maxlength="8" dir="ltr" autocomplete="off" spellcheck="false" placeholder="ABCD2345" style="text-transform:uppercase;letter-spacing:2px"></label>
   <label>البريد الإلكتروني اللي قدمت بيه<input name="email" type="email" required maxlength="150" dir="ltr" autocomplete="email" placeholder="you@example.test"></label>
   <p class="error" id="track-error" role="alert"></p>
   <button class="btn" type="submit">عرض حالة الطلب</button>
   <p class="alt">لسه ما قدمتش؟ <button type="button" class="link" data-auth="apply">قدّم طلب التحاق</button></p>
 </form><div id="track-result"></div>`;
 const back=tab!=='login'?`<div class="auth-top">${backLink()}</div>`:'';
 const panel=tab==='apply'&&enabled?applyPanel:tab==='track'?trackPanel:loginPanel;
 const title=tab==='apply'&&enabled?'تقديم طلب التحاق':tab==='track'?'متابعة طلب الالتحاق':'تسجيل الدخول';
 const hint=tab==='apply'&&enabled?'املأ بياناتك وارفع ورقة الترشيح، وبعد الموافقة تحدد اسم المستخدم وكلمة المرور.':tab==='track'?'اكتب كود الطلب اللي ظهر لك بعد التقديم.':'اكتب رقمك الجامعي أو اسم المستخدم، والباسورد، وهندخلك على حسابك.';
 app.innerHTML=`<main class="auth"><div class="auth-bg"><span></span><span></span><span></span><img class="wm" src="emblem.png" alt=""></div>
  <section class="auth-card">
   ${back}
   <div class="auth-brand"><img src="logo.png" alt="معهد القاهرة العالي"><span>CHI · بوابة الطالب</span>${langBtn()}</div>
   <span class="eyebrow">STUDENT PORTAL / بوابة الطالب</span>
   <h2>${esc(title)}</h2>
   <p class="muted auth-hint">${esc(hint)}</p>
   ${panel}
   <p class="auth-note">مشروع Software Engineering. اسم المعهد وشعاره مستخدمان للعرض الدراسي، ولا يعني ذلك اعتماد المنصة من المعهد.</p>
  </section>
  <footer class="auth-foot"><a class="wa-link" href="https://wa.me/201031834750" target="_blank" rel="noopener">تواصل مع فريق المشروع على واتساب · +20 103 183 4750 ↗</a><span>معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة — التجمع الأول، القاهرة الجديدة</span></footer>
 </main>`;
 if(tab==='track'){const saved=storedApp();if(saved){const i=document.querySelector('#track-form [name=code]');if(i)i.value=saved.code;const e=document.querySelector('#track-form [name=email]');if(e)e.value=saved.email||'';trackLookup(saved.code,saved.email||'');}}
}
async function appToken(){if(state.appCsrf)return state.appCsrf;const r=await fetch(appQuery('token'),{credentials:'same-origin'});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'تعذّر الاتصال بالخادم');state.appCsrf=d.csrf;return d.csrf;}
async function appStatus(code,email){const r=await fetch(appQuery('status'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,email})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'تعذّر قراءة حالة الطلب');return d;}
async function appSetPassword(code,email,password){const r=await fetch(appQuery('set_password'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,email,password})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'تعذّر إنشاء الحساب');return d;}
function renderTrack(st,code,email){
 const box=document.querySelector('#track-result');if(!box)return;
 if(st.status==='pending'){box.innerHTML=`<div class="callout">طلبك (${esc(st.name)}) قيد المراجعة عند الإدارة. لسه محتاج موافقة الدكتور على ورقة الترشيح، وبعدها هتقدر تحدد اسم المستخدم وكلمة المرور.${backRow()}</div>`;localizeTree(box);return;}
 if(st.status==='rejected'){box.innerHTML=`<div class="callout">تم رفض الطلب. راجع شؤون الطلاب في المعهد لو محتاج توضيح.${backRow()}</div>`;localizeTree(box);localStorage.removeItem('chi_app_code');return;}
 if(st.status==='activated'){box.innerHTML=`<div class="callout">تم إنشاء حسابك.<br>اسم المستخدم: <b dir="ltr">${esc(st.username)}</b><br>الرقم الجامعي: <b dir="ltr">${esc(st.student_number)}</b><br>سجّل الدخول بكلمة المرور اللي حددتها.${backRow()}</div>`;localizeTree(box);return;}
 box.innerHTML=`<div class="callout">تمت الموافقة على طلبك.<br>اسم المستخدم: <b dir="ltr">${esc(st.username)}</b><br>الرقم الجامعي: <b dir="ltr">${esc(st.student_number)}</b></div><form class="form" id="setpass-form" data-code="${esc(code)}" data-email="${esc(email)}"><label>كلمة المرور اللي تحبها<input name="password" type="password" required minlength="6" autocomplete="new-password"></label><label>تأكيد كلمة المرور<input name="confirm" type="password" required minlength="6" autocomplete="new-password"></label><p class="muted">٦ أحرف على الأقل. الحساب يبدأ «لم يتم تأكيد المصاريف» لحد ما الإدارة تراجع الدفع.</p><p class="error" role="alert"></p><button class="btn" type="submit">إنشاء الحساب +</button></form>${backRow()}`;
 localizeTree(box);
}
async function trackLookup(code,email){
 try{const st=await appStatus(code,email);renderTrack(st,code,email);}catch(err){const e=document.querySelector('#track-error');if(e)e.textContent=err.message;else toast(err.message);}
}
async function checkStoredApplication(){
 if(!appsPublic())return;
 const saved=storedApp();if(!saved)return;
 try{const st=await appStatus(saved.code,saved.email||'');if(st.status==='approved'){authTab='track';login();}}catch(e){}
}
const navStudent=[['overview','◈','الرئيسية'],['plan','◈','الخطة الدراسية'],['courses','▦','تسجيل المواد'],['sheets','▣','الشيتات'],['books','▤','مكتبة الكتب'],['schedule','🕘','المواعيد'],['grades','▥','الدرجات']];
const navAdminAll=[['overview','◈','لوحة المتابعة'],['applications','⎙','طلبات الالتحاق'],['students','♙','إدارة الطلاب'],['fees-admin','₪','طلبات ومصاريف'],['sheets-admin','▣','الشيتات'],['grade-admin','▥','إدارة الدرجات'],['courses-admin','▦','إدارة المقررات'],['admins','♜','حسابات الإدارة'],['books','▤','مكتبة الكتب']];
const reviewerOnly=()=>state.applications_reviewer===true;
const adminNav=()=>navAdminAll.filter(x=>((x[0]!=='applications'||(reviewerOnly()&&appsPublic()))&&(x[0]!=='fees-admin'||reviewerOnly()))&&(isDoctor()||(x[0]!=='fees-admin'&&x[0]!=='admins'&&x[0]!=='applications')));
function shell(admin,nav,body,title){
 return `<div class="shell"><aside class="sidebar"><div class="brand"><img src="logo.png" alt="معهد القاهرة العالي"></div><div><div class="side-label">${admin?'ADMIN WORKSPACE':'STUDENT WORKSPACE'}</div><nav class="nav" id="mainnav" aria-label="التنقل الرئيسي"><button class="nav-toggle" type="button" data-navtoggle aria-expanded="false" aria-controls="navlinks"><span class="nav-burger" aria-hidden="true"><i></i><i></i><i></i></span><span class="nav-toggle-label">${esc(nav.find(x=>x[0]===page)?.[2]||'القائمة')}</span><span class="nav-caret" aria-hidden="true">▾</span></button><div class="nav-links" id="navlinks">${nav.map(([id,icon,label])=>`<button data-page="${id}" class="${page===id?'active':''}" ${page===id?'aria-current="page"':''}><span class="nav-icon">${icon}</span>${label}</button>`).join('')}</div></nav></div><footer>${admin?'كل الشعب • مشروع دراسي':esc(deptName(state.user.department))+' • مشروع دراسي'}<br>تسجيل وشيتات ونتائج<br><button class="btn secondary" data-action="logout" style="margin-top:18px">تسجيل الخروج</button><br></footer></aside><main class="content"><header class="topbar"><div><div class="eyebrow">CHI / ${admin?esc(roleLabel()):esc(deptName(state.user.department))}</div><h1>${esc(title)}</h1></div><div class="user"><div class="user-name">${esc(state.user.name)}${admin?` <span class="tag">${esc(roleLabel())}</span>`:''}<br><span class="muted" dir="ltr">${esc(state.user.username||state.user.student_number||'')}</span></div><div class="avatar">${admin?'إ':'ط'}</div>${langBtn()}<button class="btn secondary" data-action="logout" aria-label="تسجيل الخروج">خروج</button></div></header><div id="view">${body}</div><footer class="muted" style="font-size:11px;margin-top:28px">نموذج تعليمي غير رسمي. أكواد المقررات والساعات وقواعد الدرجات أمثلة للمشروع وليست لائحة المعهد.</footer></main></div>`;
}
function render(){
 if(!state.user){login();return;}
 const admin=state.user.role==='admin';
 if(!admin&&state.user.fees!=='active'){app.innerHTML=feesGate();return;}
 const nav=admin?adminNav():navStudent;
 app.innerHTML=shell(admin,nav,view(admin),nav.find(x=>x[0]===page)?.[2]||'بوابة الطالب');
}
function feesGate(){
 const u=state.user,fees=u.fees;
 const state_=fees==='paid'?`<div class="callout">الإدارة أكدت استلام المصاريف. اضغط الزر لتفعيل حسابك والبدء في استخدام المنصة.</div><button class="btn" data-action="activate">دفع المصاريف وتفعيل الحساب</button>`:`<div class="callout">حسابك مسجّل لكن المصاريف لسه ما اتأكدتش من الإدارة. بعد ما الإدارة تراجع الطلب، هتقدر تدفع وتفعّل حسابك.</div><button class="btn secondary" data-action="refresh">تحديث الحالة</button>`;
 return `<main class="content" style="max-width:720px;margin:0 auto;padding:32px 20px"><div class="eyebrow">CHI / STUDENT ACCOUNT</div><h1 style="margin:6px 0 18px">حسابك في انتظار المصاريف</h1><section class="card"><h3>${esc(u.name)}</h3><p class="muted" dir="ltr">${esc(u.username||'')} · ${esc(u.student_number||'')}</p><p class="muted">الشعبة: ${esc(deptName(u.department))} • ${esc(yearLabel(u.year,programmeOf(u.department)))} • الحالة: <span class="tag ${fees==='paid'?'gold':'gold'}">${esc(FEE[fees]||fees)}</span></p>${state_}<div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap">${langBtn()}<button class="btn secondary" data-action="logout">تسجيل الخروج</button></div></section></main>`;
}
function view(admin){
 if(page==='overview')return overview(admin);
 if(page==='courses'){
  const list=state.courses.filter(c=>!passedSet().has(Number(c.id))).sort((a,b)=>a.year-b.year||String(a.code).localeCompare(String(b.code)));
  const years=[...new Set(list.map(c=>c.year))].sort((a,b)=>a-b);
  const blocked=list.filter(c=>missingFor(c).length).length;
  return `<div class="callout">اختَر مقرراتك. المقررات اللي نجحت فيها مش بتظهر هنا، واللي رسبت فيها بتظهر للإعادة. المقرر موقوف لحد ما تنجح في متطلبه السابق، والمتطلب مكتوب على كل مقرر.</div><div class="section-title"><h2>مقررات ${esc(deptName(state.user.department))}</h2><p>${ar(list.length)} مقرر على ${ar(years.length)} سنوات • ${esc(yearLabel(state.user.year,programmeOf(state.user.department)))} • ${ar(blocked)} مقرر موقوف</p></div>`+years.map(y=>`<div class="section-title"><h2>${esc(yearLabel(y,programmeOf(state.user.department)))}</h2></div><div class="grid">${list.filter(c=>c.year===y).map(c=>courseCard(c,true)).join('')}</div>`).join('');
 }
 if(page==='plan')return curriculumMap();
 if(page==='schedule')return studentSchedule();
 if(page==='courses-admin')return courseAdmin();
 if(page==='sheets')return sheets();
 if(page==='sheets-admin')return adminSheets();
 if(page==='fees-admin')return adminFees();
 if(page==='books')return books();
 if(page==='grades')return grades();
 if(page==='students')return students();
 if(page==='applications')return applicationsPage();
 if(page==='grade-admin')return gradeAdmin();
 if(page==='admins')return adminsPage();
 return '';
}
function overview(admin){
 const pending=admin?((state.fees_pending||[]).length):0;
 const appsPending=admin&&(state.applications_reviewer===true&&appsPublic())?(state.applications||[]).filter(a=>a.status==='pending').length:0;
 const depts=admin?['cs','mgmt','eng'].map(d=>`${deptName(d)}: ${ar(state.students.filter(s=>s.department===d).length)}`).join(' • '):'';
 return `<section class="hero"><div><div class="eyebrow">${admin?'إدارة أكاديمية أبسط':esc(deptName(state.user.department))}</div>${admin?'':`<p class="muted" style="margin:2px 0 6px">${esc(yearLabel(state.user.year,programmeOf(state.user.department)))} • الفصل ٢٠٢٦/٢٠٢٧${state.user.gpa!=null?` • المعدل التراكمي <b>${esc(gpaAr(state.user.gpa))}</b>`:''}</p>`}<h2>${admin?'كل التفاصيل، بنظرة واحدة.':'جاهز للخطوة الجاية؟'}</h2><p>${admin?(reviewerOnly()?'أضف الطلاب، راجع طلبات المصاريف والشيتات، وأدخل النتائج.':'أضف الطلاب، أنشئ الشيتات، وأدخل النتائج.'):`تابع مقررات شعبة ${esc(deptName(state.user.department))}، سلّم الشيتات، وافتح مراجعك من مكتبة واحدة.`}</p>${depts?`<p class="muted">${depts}</p>`:''}</div><img src="emblem.png" alt="شعار المعهد"></section><div class="stats"><div class="stat"><strong>${ar(admin?((state.stats||{}).students??state.students.length):activeCount())}</strong><span>${admin?'طالب في قاعدة البيانات':'مقررات مسجلة'}</span></div><div class="stat"><strong>${ar(admin?((state.stats||{}).inactive??pending):activeCount()*3)}</strong><span>${admin?'حسابات غير مفعّلة':'ساعات مسجلة (نموذجية)'}</span></div><div class="stat"><strong>${ar(admin?((state.stats||{}).sheets??state.sheets.length):state.sheets.length)}</strong><span>شيتات ${admin?'على المنصة':'لشعبتك'}</span></div></div><div class="section-title"><h2>${admin?'إدارة المنصة':'مقرراتك الحالية'}</h2><button class="btn secondary" data-page="${admin?'students':'courses'}">${admin?'إضافة طالب +':'إدارة التسجيل ←'}</button></div>${admin?`<div class="grid"><article class="card"><h3>الطلاب والحسابات</h3><p class="muted">أضف طالباً بشعبته، عدّل مواده أو احذف حسابه. جميع بيانات العينة وهمية.</p><button class="btn" style="margin-top:20px" data-page="students">إدارة الطلاب</button></article>${(state.applications_reviewer===true&&appsPublic())?`<article class="card"><h3>طلبات الالتحاق</h3><p class="muted">${ar(appsPending)} طلب جديد في انتظار المراجعة، مع ورقة الترشيح PDF.</p><button class="btn" style="margin-top:20px" data-page="applications">مراجعة طلبات الالتحاق</button></article>`:''}${reviewerOnly()?`<article class="card"><h3>طلبات التسجيل والمصاريف</h3><p class="muted">${ar(pending)} حساب في انتظار تأكيد المصاريف.</p><button class="btn" style="margin-top:20px" data-page="fees-admin">مراجعة الطلبات</button></article>`:''}<article class="card"><h3>الشيتات والتسليمات</h3><p class="muted">أنشئ شيتاً بميعاد، وشوف مين سلّم ومين لسه.</p><button class="btn" style="margin-top:20px" data-page="sheets-admin">إدارة الشيتات</button></article><article class="card"><h3>إدخال النتائج ونشرها</h3><p class="muted">أعمال سنة من ٣٠ ونهائي من ٧٠. النتيجة لا تظهر للطالب قبل نشرها.</p><button class="btn" style="margin-top:20px" data-page="grade-admin">إدارة الدرجات</button></article></div>`:activeCount()?`<div class="grid">${state.courses.filter(c=>registered(c.id)).map(c=>courseCard(c,false)).join('')}</div>`:'<div class="card empty">لم تسجّل مقررات بعد. افتح تسجيل المواد للبدء.</div>'}`;
}
function courseCard(c,interactive){
 const reg=registered(c.id),miss=interactive?missingFor(c):[];
 const pre=(c.prereqs||[]).map(id=>course(id)).filter(Boolean);
 const blocked=interactive&&miss.length>0;
 const retake=interactive&&!reg&&failedSet().has(Number(c.id));
 const full=interactive&&!reg&&!blocked&&state.user.role==='student'&&activeCount()>=maxCourses();
 return `<article class="card${blocked?' blocked':''}"><div class="course-head"><span class="course-icon">${esc(c.icon)}</span><span class="tag ${reg?'green':blocked?'gold':''}">${reg?'مسجل':blocked?'موقوف':retake?'إعادة':'متاح'}</span></div><div class="eyebrow">${esc(c.code)}${c.year?' · '+esc(yearLabel(c.year,programmeOf(c.department))):''}</div><h3 class="course-name">${esc(c.arabic||c.name)}</h3><p class="muted">${esc(c.arabic)}</p><p class="muted small">الدكتور: ${esc(c.doctor_name||'—')}${c.ta_name?' • المعيد: '+esc(c.ta_name):''}</p>${pre.length?`<p class="muted small">المتطلب السابق: ${pre.map(x=>esc(x.arabic)+' ('+esc(x.code)+')').join(' • ')}</p>`:'<p class="muted small">بدون متطلب سابق</p>'}${retake?'<p class="muted small">رسبت في المقرر ده قبل كده. تقدر تسجّله إعادة، وبيتحسب ضمن حد الخمس مقررات.</p>':''}${full?`<p class="error small">ممنوع التسجيل: وصلت للحد الأقصى ${ar(maxCourses())} مقررات في نفس الوقت. احذف مقرراً قبل تسجيل غيره.</p>`:''}${blocked?`<p class="error small">ممنوع التسجيل: لازم تنجح في ${miss.map(x=>esc(x.arabic)).join(' و ')} الأول.</p>`:''}<div class="card-bottom"><span class="muted">${ar(c.hours)} ساعات • ٢٠٢٦/٢٠٢٧</span>${interactive?(blocked?'<button class="btn secondary" disabled>موقوف لحين النجاح</button>':full?'<button class="btn secondary" disabled>وصلت للحد الأقصى</button>':`<button class="btn ${reg?'danger':''}" data-action="${reg?'drop':'register'}" data-id="${c.id}">${reg?'حذف التسجيل':retake?'تسجيل إعادة +':'تسجيل المقرر +'}</button>`):'<button class="btn secondary" data-page="books">عرض المرجع ←</button>'}</div></article>`;
}
const NOTES=['network','database','logic','software','web'];
function books(){const avail=state.courses.filter(c=>c.book_file||NOTES.includes(c.book));const list=avail.filter(c=>bookFilter==='all'||String(c.id)===bookFilter);
 if(!avail.length)return '<div class="card empty">مراجع الشعبة دي لسه بتتجهز. المراجع المتاحة حاليًا لمقررات علوم الحاسب.</div>';
 return `<p class="muted">كتب المقررات اللي رفعتها الإدارة، ومراجع قصيرة أُعدّت للمشروع. لا يوجد شراء أو دفع.</p><div class="toolbar filters"><button data-book="all" class="${bookFilter==='all'?'active':''}">كل المواد</button>${avail.map(c=>`<button data-book="${c.id}" class="${bookFilter===String(c.id)?'active':''}">${esc(c.arabic||c.name)}</button>`).join('')}</div><div class="grid books">${list.map(c=>`<article class="card"><div class="book-cover"><small>CHI · COURSE BOOK</small><strong>${esc(c.arabic||c.name)}</strong><span>${esc(c.code)}</span></div><h3>${esc(c.arabic)}</h3><p class="muted">${c.book_file?(c.book_name?esc(c.book_name):'كتاب المقرر')+' • PDF':'ملخص تعليمي تجريبي • PDF'}</p><p class="muted small">الدكتور: ${esc(c.doctor_name||'—')}</p>${c.book_file?byLine({uploader:c.book_uploader,uploader_role:c.book_uploader_role,uploaded_at:c.book_uploaded_at}):''}<div class="card-bottom"><span class="tag">بدون شراء</span>${c.book_file?`<a class="btn" href="${esc(c.book_file)}" target="_blank" rel="noopener">عرض الكتاب (PDF) ↗</a>`:`<a class="btn secondary" href="books/${esc(c.book)}.pdf" target="_blank" rel="noopener">عرض المرجع ↗</a>`}</div></article>`).join('')}</div>`;}
function grades(){const gs=state.grades.filter(g=>g.published);
 const gpa=state.user.gpa;
 const gpaCard=`<section class="card" style="margin-bottom:18px"><div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap"><div><div class="eyebrow">GPA</div><h2 style="margin:4px 0">المعدل التراكمي</h2><p class="muted">محسوب من نتائجك المنشورة فقط، ومرجّح بالساعات المعتمدة لكل مقرر.</p></div><div style="text-align:center;min-width:120px"><div class="score" style="font-size:32px">${gpa==null?'—':ar(gpaTxt(gpa))}<small class="muted"> / ${ar('4.00')}</small></div><span class="tag ${gpa==null?'':'green'}">${gpa==null?'لا توجد درجات منشورة بعد':'من ٤٫٠٠'}</span></div></div></section>`;
 return gpaCard+`<div class="callout">النتائج المعروضة بيانات نموذجية للمشروع، وليست نتائج حقيقية. التقسيم المستخدم: أعمال السنة ٣٠ + النهائي ٧٠.</div><section class="card"><h2>النتائج المنشورة</h2>${gs.length?gs.map(g=>{const c=course(g.course_id),total=Number(g.coursework)+Number(g.final_exam);return `<article class="row"><div><h3>${esc(c?.arabic||c?.name)}</h3><p class="muted">${esc(c?.code)} • أعمال السنة ${ar(g.coursework)}/٣٠ • النهائي ${ar(g.final_exam)}/٧٠</p><div class="progress"><span style="width:${total}%"></span></div></div><div><div class="score">${ar(total)}<small class="muted"> / ١٠٠</small></div><span class="tag ${total>=50?'green':'gold'}">${total>=50?'ناجح (نموذج)':'أقل من ٥٠ (نموذج)'}</span></div></article>`;}).join(''):'<p class="empty">لا توجد نتائج منشورة حتى الآن.</p>'}</section>`;}
function submissionOf(sheetId){return state.submissions.find(s=>Number(s.sheet_id)===Number(sheetId));}
function sheetCard(sh){
 const c=course(sh.course_id),sub=submissionOf(sh.id),late=!sub&&sh.due_date<todayISO(),open=!sub&&sh.due_date>=todayISO();
  const att=sh.file_path?`<a class="btn secondary" href="${esc(sh.file_path)}" target="_blank" rel="noopener">${/\.pdf$/i.test(sh.file_path)?'📄 ملف الشيت (PDF) ↗':'ملف الشيت ↗'}</a>`:'';
 return `<article class="card"><div class="course-head"><span class="course-icon">${esc(c?.icon||'—')}</span><span class="tag ${sub?'green':late?'gold':''}">${sub?'تم التسليم':late?'متأخر':'متاح للتسليم'}</span></div><div class="eyebrow">${esc(c?.code)} • ${esc(c?.arabic||c?.name)}</div><h3 class="course-name">${esc(sh.title)}</h3><p class="muted small">الدكتور: ${esc(c?.doctor_name||'—')}${c?.ta_name?' • المعيد: '+esc(c.ta_name):''}</p><p class="muted">${esc(sh.description||'')}</p><div class="card-bottom"><span class="muted">التسليم قبل ${esc(dateAr(sh.due_date))}</span>${att}</div>${sub?`<div class="callout" style="margin-top:16px">سلّمت ${esc(new Date(sub.submitted_at).toLocaleDateString('ar-EG'))}${sub.file_path?` • ${fileLink(sub.file_path,'الملف')}`:''}${sub.note?`<br>${esc(sub.note)}`:''}</div>${sh.due_date>=todayISO()?submitForm(sh,sub):''}`:(open?submitForm(sh,null):'<p class="empty" style="margin-top:14px">انتهى ميعاد التسليم.</p>')}</article>`;
}
function submitForm(sh,sub){return `<form class="form two" id="submit-form-${sh.id}" data-sheet="${sh.id}" style="margin-top:16px"><label class="full">ملف الحل (PDF فقط، حتى ٥ ميجا)<input name="file" type="file" accept=".pdf,application/pdf" ${sub?'':'required'}></label><label class="full">ملاحظة للدكتور (اختياري)<textarea name="note" rows="2" maxlength="1000">${esc(sub?.note||'')}</textarea></label>${sub?.file_path?`<p class="muted small full">ملفك الحالي: ${fileLink(sub.file_path,'عرض ملف الحل')}</p>`:''}<div class="full actions"><button class="btn" type="submit">${sub?'تحديث التسليم':'تسليم الشيت'}</button><span class="error" role="alert"></span></div></form>`;}
function curriculumMap(){
 const total=programmeOf(state.user.department),passed=passedSet();
 const mine=state.courses.filter(c=>c.department===state.user.department);
 let html=`<div class="callout">الخطة الدراسية لشعبة ${esc(deptName(state.user.department))}: ${esc(WCOUNT[total]||total)} سنوات، ${ar(mine.length)} مقرر. تحت كل مقرر متطلبه السابق.</div>`;
 for(let y=1;y<=total;y++){
  const list=mine.filter(c=>c.year===y);
  if(!list.length)continue;
  html+=`<div class="section-title"><h2>${esc(yearLabel(y,total))}</h2><p>${ar(list.length)} مقرر</p></div><div class="card map">${list.map(c=>{
   const pre=(c.prereqs||[]).map(id=>course(id)).filter(Boolean),done=passed.has(Number(c.id));
   return `<div class="map-row"><div><b>${esc(c.arabic)}</b> <span class="muted" dir="ltr">${esc(c.code)}</span>${pre.length?`<div class="muted small">بعد: ${pre.map(x=>esc(x.arabic)).join(' و ')}</div>`:'<div class="muted small">بدون متطلب سابق</div>'}</div><span class="tag ${done?'green':''}">${done?'نجحت':'لم تُدرس'}</span></div>`;}).join('')}</div>`;
 }
 return html;
}

function sheets(){const list=state.sheets.slice().sort((a,b)=>a.due_date<b.due_date?-1:1);
 return `<div class="callout">الشيتات هنا لمقررات شعبتك فقط. التسليم بملف PDF قبل الميعاد، ويمكن تعديل التسليم قبل انتهاء الميعاد.</div><div class="section-title"><h2>شيتات ${esc(deptName(state.user.department))}</h2><p>${ar(list.length)} شيت • ${ar(state.submissions.length)} تم تسليمها</p></div>${list.length?`<div class="grid">${list.map(sheetCard).join('')}</div>`:'<div class="card empty">لا توجد شيتات لشعبتك حتى الآن.</div>'}`;
}
function adminSheets(){
 const sheets=state.sheets.slice().sort((a,b)=>a.due_date<b.due_date?-1:1);
 const form=`<section class="card"><h2>شيت جديد</h2><p class="muted">اختر المقرر والميعاد، وارفع ملف الشيت PDF. مفيش حقل رابط.</p><form class="form two" id="sheet-form" style="margin-top:18px"><label>عنوان الشيت<input name="title" required minlength="3" maxlength="120" placeholder="شيت ١: ..."></label><label>المقرر<select name="course_id">${['cs','mgmt','eng'].map(d=>`<optgroup label="${esc(deptName(d))}">${state.courses.filter(c=>c.department===d).map(c=>`<option value="${c.id}">${esc(c.arabic||c.name)} · ${esc(c.code)}</option>`).join('')}</optgroup>`).join('')}</select></label><label>ميعاد التسليم<input name="due_date" type="date" required value="${todayISO()}"></label><label>ملف الشيت (PDF، حتى ٥ ميجا)<input name="file" type="file" accept=".pdf,application/pdf"></label><label class="full">وصف الشيت<textarea name="description" rows="2" maxlength="1000"></textarea></label><div class="full actions"><button class="btn" type="submit">إنشاء الشيت +</button><span class="error" role="alert"></span></div></form></section>`;
 const cards=sheets.map(sh=>{
  const c=course(sh.course_id),dept=c?.department,cohort=state.students.filter(s=>s.department===dept);
  const subs=state.submissions.filter(s=>Number(s.sheet_id)===Number(sh.id));
  const rows=cohort.map(s=>{const sub=subs.find(x=>Number(x.student_id)===Number(s.id));return `<div class="row"><div><h3>${esc(s.name)}</h3><p class="muted" dir="ltr">${esc(s.username||'')}</p>${sub?`${sub.file_path?`${fileLink(sub.file_path,'ملف الحل')} `:''}${sub.note?`<p class="muted">${esc(sub.note)}</p>`:''}`:''}</div><span class="tag ${sub?'green':'gold'}">${sub?'سلّم':'لم يسلّم'}</span></div>`;}).join('')||'<p class="empty">لا يوجد طلاب في هذه الشعبة.</p>';
  return `<section class="card" style="margin-top:20px"><div class="course-head"><span class="course-icon">${esc(c?.icon||'—')}</span><span class="tag">${esc(deptName(dept))}</span></div><div class="eyebrow">${esc(c?.arabic||c?.name)} • ${esc(c?.code)}</div><h2>${esc(sh.title)}</h2><p class="muted">${esc(sh.description||'')}</p>${byLine({uploader:sh.uploader,uploader_role:sh.uploader_role,uploaded_at:sh.created_at})}<p class="muted small">الدكتور المسؤول: ${esc(course(sh.course_id)?.doctor_name||'—')}${course(sh.course_id)?.ta_name?' • المعيد: '+esc(course(sh.course_id)?.ta_name):''}</p>${sh.file_path?`<p class="muted small">ملف الشيت: ${fileLink(sh.file_path,'عرض ملف الشيت')}</p>`:''}<div class="card-bottom"><span class="muted">التسليم قبل ${esc(dateAr(sh.due_date))} • ${ar(subs.length)}/${ar(cohort.length)} سلّموا</span><div class="actions"><button class="btn danger" data-action="delete-sheet" data-sheet="${sh.id}">حذف الشيت</button></div></div>${rows}</section>`;
 }).join('');
 return `${form}<div class="section-title"><h2>الشيتات والتسليمات</h2><p>${ar(sheets.length)} شيت</p></div>${cards||'<div class="card empty">لا توجد شيتات بعد.</div>'}`;
}
function adminFees(){
 if(state.applications_reviewer!==true)return '<div class="card empty">تأكيد المصاريف لحساب admin.d فقط.</div>';
 const pending=state.fees_pending||[];
 return `<div class="callout">كل حساب جديد يبدأ «لم يتم تأكيد الدفع». أكّد الدفع بعد مراجعة الإيصال، وبعدها الطالب بيفعّل حسابه من عنده.</div><div class="section-title"><h2>طلبات التسجيل / المصاريف</h2><p>${ar(pending.length)} حساب في انتظار الإجراء</p></div><section class="card">${pending.length?pending.map(s=>`<article class="row"><div><h3>${esc(s.name)}</h3><div class="student-meta"><span dir="ltr">${esc(s.username||'')}</span><span dir="ltr">${esc(s.student_number)}</span></div><p class="muted">${esc(deptName(s.department))} • ${esc(FEE[s.fees]||s.fees)}</p></div><div class="actions">${s.fees==='unpaid'?`<button class="btn" data-action="confirm-fees" data-student="${s.id}">تأكيد دفع المصاريف</button>`:'<span class="tag gold">بانتظار تفعيل الطالب</span>'}</div></article>`).join(''):'<p class="empty">لا توجد طلبات معلقة. كل الحسابات مفعّلة.</p>'}</section>`;
}
function applicationsPage(){
 if(state.applications_reviewer!==true||!appsPublic())return '<div class="card empty">صفحة طلبات الالتحاق لحساب admin.d فقط.</div>';
 const list=state.applications||[];
 const pending=list.filter(a=>a.status==='pending'),done=list.filter(a=>a.status!=='pending');
 const APP={pending:'قيد المراجعة',approved:'تمت الموافقة',rejected:'مرفوض',activated:'تم إنشاء الحساب'};
 const row=a=>`<article class="row"><div><h3>${esc(a.name)}</h3><div class="student-meta"><span dir="ltr" style="overflow-wrap:anywhere">${esc(a.email)}</span>${a.phone?`<span dir="ltr">${esc(a.phone)}</span>`:''}</div><p class="muted">${esc(deptName(a.department))} • ${esc(new Date(a.created_at).toLocaleDateString('ar-EG'))} • <span class="tag ${a.status==='pending'?'gold':a.status==='rejected'?'':'green'}">${esc(APP[a.status]||a.status)}</span></p>${a.username?`<p class="muted small">اسم المستخدم: <b dir="ltr">${esc(a.username)}</b> • الرقم الجامعي: <b dir="ltr">${esc(a.student_number||'')}</b></p>`:''}<p class="muted small"><a href="letter.php?id=${a.id}" target="_blank" rel="noopener">📄 ورقة الترشيح (PDF) ↗</a></p></div><div class="actions">${a.status==='pending'?`<button class="btn" data-action="app-approve" data-app="${a.id}">قبول الطلب</button><button class="btn danger" data-action="app-reject" data-app="${a.id}">رفض</button>`:''}</div></article>`;
 return `<div class="callout">كل طلب التحاق بييجي مع ورقة الترشيح PDF. القبول بيحدد رقم جامعي واسم مستخدم، وبعدها الطالب نفسه بيحدد كلمة المرور، والحساب ما بيتعملش غير في اللحظة دي.</div><div class="section-title"><h2>طلبات في انتظار المراجعة</h2><p>${ar(pending.length)} طلب</p></div><section class="card">${pending.length?pending.map(row).join(''):'<p class="empty">لا توجد طلبات جديدة.</p>'}</section><div class="section-title"><h2>طلبات تم البت فيها</h2><p>${ar(done.length)} طلب</p></div><section class="card">${done.length?done.map(row).join(''):'<p class="empty">لا يوجد سجل بعد.</p>'}</section>`;
}
function students(){
 const list=state.students.filter(s=>(s.name+' '+s.student_number+' '+s.email+' '+deptName(s.department)).toLowerCase().includes(filter.toLowerCase()));
 return `<section class="card"><h2>إضافة طالب جديد</h2><p class="muted">اختر شعبة الطالب.</p><form class="form two" id="student-form" style="margin-top:18px"><label>اسم الطالب<input name="name" required minlength="3" maxlength="100" placeholder="Ahmed Hassan"></label><label>الرقم الجامعي (١٠ أرقام)<input name="student_number" required pattern="[0-9]{10}" maxlength="10" inputmode="numeric" placeholder="2024030011"></label><label>البريد الإلكتروني<input name="email" type="email" required maxlength="150" placeholder="student11@example.test" dir="ltr"></label><label>الشعبة<select name="department">${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label>${'<label class="full">كلمة مرور (اتركها فارغة = الرقم الجامعي)<input name="password" type="text" minlength="6" autocomplete="off" dir="ltr"><span class="muted">الباسورد الافتراضي هو الرقم الجامعي، والحساب يبدأ مفعّلاً لأنه أُضيف من الإدارة.</span></label>'}<div class="full"><button class="btn" type="submit">إضافة الطالب +</button><span class="error" id="student-error" role="alert"></span></div></form></section><div class="section-title"><h2>سجل الطلاب <span class="tag">${ar(state.students.length)}</span></h2></div><div class="toolbar"><input id="student-search" type="search" aria-label="ابحث في الطلاب" placeholder="بحث بالاسم أو الرقم أو اسم المستخدم" value="${esc(filter)}"></div><section class="card" id="student-list">${studentRows(list)}</section>`;
}
function studentRows(list){
 return list.length?list.map(s=>{
  const regs=state.registrations.filter(r=>Number(r.student_id)===Number(s.id));
  const cur=regs.filter(r=>r.current);
  const free=state.courses.filter(c=>c.active!==false&&c.department===s.department&&!cur.some(r=>Number(r.course_id)===Number(c.id)));
  return `<article class="row"><div><h3>${esc(s.name)}</h3><div class="student-meta"><span dir="ltr">${esc(s.username||'')}</span><span dir="ltr">${esc(s.student_number)}</span><span dir="ltr" style="overflow-wrap:anywhere">${esc(s.email)}</span></div><p class="muted">${esc(deptName(s.department))} • ${esc(yearLabel(s.year,s.programme_years))} • المعدل <b>${esc(gpaAr(s.gpa))}</b> • ${ar(cur.length)} مقررات حالية • <span class="tag ${s.fees==='active'?'green':'gold'}">${esc(FEE[s.fees]||s.fees)}</span></p></div><div class="actions"><select data-assign-course="${s.id}" aria-label="إضافة مادة للطالب"><option value="">إضافة مادة…</option>${free.map(c=>`<option value="${c.id}">${esc(c.arabic)} · ${esc(c.code)}</option>`).join('')}</select><button class="btn secondary" data-action="assign" data-student="${s.id}">إضافة</button><select data-remove-course="${s.id}" aria-label="إزالة مادة من تسجيل الطالب"><option value="">إزالة مادة…</option>${cur.map(r=>course(r.course_id)).filter(Boolean).map(c=>`<option value="${c.id}">${esc(c.arabic)} · ${esc(c.code)}</option>`).join('')}</select><button class="btn secondary" data-action="remove-reg" data-student="${s.id}">إزالة</button><input data-pass-input="${s.id}" type="password" placeholder="كلمة مرور جديدة" aria-label="كلمة مرور جديدة" autocomplete="new-password" dir="ltr" style="max-width:160px"><button class="btn secondary" data-action="set-pass" data-student="${s.id}">تعيين</button>${isDoctor()?`<button class="btn danger" data-action="delete-student" data-student="${s.id}">حذف</button>`:''}</div></article>`;
 }).join(''):'<p class="empty">لا توجد نتائج مطابقة.</p>';
}
function courseAdmin(){
 const all=state.courses.slice().sort((a,b)=>a.year-b.year||String(a.code).localeCompare(String(b.code)));
 const live=all.filter(c=>c.active!==false).length;
 const doc=isDoctor();
 const opts=d=>state.courses.filter(c=>c.department===d).map(c=>`<option value="${c.id}">${esc(c.arabic)} · ${esc(c.code)}</option>`).join('');
 const form=`<section class="card"><h2>مقرر جديد</h2><p class="muted">أضف مقرراً لأي سنة وأي شعبة. المتطلبات السابقة اختيارية، ولازم تكون من نفس الشعبة.</p><form class="form two" id="course-form" style="margin-top:18px"><label>الكود<input name="code" required pattern="[A-Za-z]{2}[0-9]{3}" maxlength="5" dir="ltr" placeholder="CS306"></label><label>الاسم بالإنجليزي<input name="name" required minlength="3" maxlength="60" dir="ltr" placeholder="Web Security"></label><label>الاسم بالعربي<input name="arabic" required minlength="2" maxlength="100" placeholder="أمن الويب"></label><label>الساعات<input name="hours" type="number" min="1" max="6" value="3" required></label><label>الشعبة<select name="department">${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label><label>السنة<input name="year" type="number" min="1" max="5" value="1" required></label>${isDoctor()?'':`<label>الدكتور المسؤول<select name="doctor_id" required>${['cs','mgmt','eng'].map(d=>{const ds=(state.doctors||[]).filter(x=>x.department===d);return ds.length?`<optgroup label="${esc(deptName(d))}">${ds.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</optgroup>`:'';}).join('')}</select></label>`}<label class="full">المتطلبات السابقة (اختياري)<select name="prereqs" id="course-prereqs" multiple size="4">${['cs','mgmt','eng'].map(d=>`<optgroup label="${esc(deptName(d))}">${opts(d)}</optgroup>`).join('')}</select></label><div class="full actions"><button class="btn" type="submit">إضافة المقرر +</button><span class="error" role="alert"></span></div></form></section>`;
 let html=`<div class="callout">${doc?'من هنا تضيف مقرراً، ترفع كتابه، وتوقف أو تحذف المقررات.':'من هنا تضيف مقرراً وترفع كتابه. الإيقاف والحذف للدكتور فقط.'}</div><div class="section-title"><h2>إدارة المقررات</h2><p>${ar(all.length)} مقرر • ${ar(live)} فعّال • ${ar(all.length-live)} موقوف</p></div>`+form;
 ['cs','mgmt','eng'].forEach(d=>{
  const mine=all.filter(c=>c.department===d);if(!mine.length)return;
  html+=`<div class="section-title"><h2>${esc(deptName(d))}</h2></div><section class="card">`+mine.map(c=>{
   const on=c.active!==false,pre=(c.prereqs||[]).map(id=>course(id)).filter(Boolean);
   const book=c.book_file?`<p class="muted small">الكتاب: ${c.book_name?esc(c.book_name):'ملف PDF'} • أضافه: ${esc(c.book_uploader||'—')}${c.book_uploader_role?' ('+roleAr(c.book_uploader_role)+')':''}${c.book_uploaded_at?' • '+esc(new Date(c.book_uploaded_at).toLocaleDateString('ar-EG')):''} • <a href="${esc(c.book_file)}" target="_blank" rel="noopener">عرض ↗</a></p>`:'<p class="muted small">لا يوجد كتاب مرفوع للمقرر.</p>';
   return `<article class="row"><div><h3>${esc(c.arabic)} <span class="muted" dir="ltr">${esc(c.code)}</span></h3><p class="muted">${esc(yearLabel(c.year,programmeOf(d)))} • ${pre.length?'بعد: '+pre.map(x=>esc(x.arabic)).join(' و '):'بدون متطلب سابق'}</p><p class="muted small">الدكتور: ${esc(c.doctor_name||'—')}${c.ta_name?' • المعيد: '+esc(c.ta_name):''}</p><p class="muted small">المواعيد: ${schedList(c)}</p>${taForm(c)}${schedForm(c)}${book}<form class="form two" id="book-form-${c.id}" data-course="${c.id}" style="margin-top:10px"><label class="full">كتاب المقرر (PDF، حتى ٥ ميجا)<input name="file" type="file" accept=".pdf,application/pdf"></label><label>اسم الكتاب (اختياري)<input name="book_name" maxlength="120" value="${esc(c.book_name||'')}"></label><div class="actions"><button class="btn secondary" type="submit">رفع الكتاب</button>${c.book_file?`<button class="btn secondary" type="button" data-action="clear-book" data-id="${c.id}">حذف الكتاب</button>`:''}</div></form></div><div class="actions"><span class="tag ${on?'green':'gold'}">${on?'فعّال':'موقوف'}</span>${doc?`${isDoctor()?`<button class="btn secondary" data-action="toggle-course" data-id="${c.id}" data-on="${on?1:0}">${on?'إيقاف':'تفعيل'}</button><button class="btn secondary" data-action="delete-course" data-id="${c.id}">حذف</button>`:''}`:''}</div></article>`;}).join('')+'</section>';
 });
 return html;
}
const TITLES=[['','بدون لقب'],['د.','دكتور'],['أ.د.','أستاذ دكتور'],['أ.م.د.','أستاذ مساعد دكتور'],['م.م.','مدرس مساعد'],['م.','معيد']];
const titleOpts=sel=>TITLES.map(([v,l])=>`<option value="${esc(v)}"${sel===v?' selected':''}>${esc(l)}</option>`).join('');
const staffName=a=>a.title?esc(a.title)+' '+esc(a.name):esc(a.name);
function coursePick(selIds,nameAttr){
 const all=state.all_courses||[];
 const sel=new Set((selIds||[]).map(Number));
 const groups=['cs','mgmt','eng'].map(d=>{const rows=all.filter(c=>c.department===d);if(!rows.length)return '';
  return `<optgroup label="${esc(deptName(d))}">${rows.map(c=>`<option value="${c.id}"${sel.has(Number(c.id))?' selected':''}>${esc(c.code)} — ${esc(c.arabic)}${c.doctor_name?' · '+esc(c.doctor_name):''}</option>`).join('')}</optgroup>`;}).join('');
 return `<select ${nameAttr} multiple size="6">${groups}</select>`;
}
function adminsPage(){
 if(!isDoctor())return '<div class="card empty">هذه الصفحة للدكتور فقط.</div>';
 const list=state.admins||[];
 const form=`<section class="card"><h2>إضافة حساب إدارة</h2><p class="muted">الدكتور يشرف على كل شيء، والمعيد على الطلاب والشيتات والكتب والدرجات. الكلمة هنا مؤقتة ويمكن تغييرها.</p><form class="form two" id="admin-form" style="margin-top:18px"><label>اسم المستخدم<input name="username" required pattern="admin\.[a-z0-9]{1,12}" maxlength="18" dir="ltr" placeholder="admin.x"></label><label>اللقب<select name="title">${titleOpts('د.')}</select></label><label>الاسم المعروض<input name="name" required minlength="3" maxlength="100" placeholder="محمد علي"></label><label>النوع<select name="admin_role"><option value="doctor">دكتور</option><option value="ta">معيد</option></select></label><label>الشعبة<select name="department"><option value="">بدون</option>${['cs','mgmt','eng'].map(d=>`<option value="${d}">${esc(deptName(d))}</option>`).join('')}</select></label><label>كلمة المرور (٦ أحرف على الأقل)<input name="password" type="password" minlength="6" autocomplete="new-password" required></label><label class="full">المواد اللي بيدرّسها (للدكتور)<span class="muted small">اختار المواد اللي هيدرّسها. بتظهر في حسابه على طول، وبيبقى هو المسؤول عنها في الشيتات والدرجات والمواعيد.</span>${coursePick([],'id="admin-courses"')}</label><div class="full actions"><button class="btn" type="submit">إضافة الحساب +</button><span class="error" role="alert"></span></div></form></section>`;
 const rows=list.map(a=>{
  const mine=a.admin_role==='doctor'?(state.all_courses||[]).filter(c=>Number(c.doctor_id)===Number(a.id)):[];
  const mineTxt=a.admin_role==='doctor'?(mine.length?mine.map(c=>esc(c.code)).join(' · '):'من غير مواد'):'';
  const courses=a.admin_role==='doctor'?`<form class="form" id="doc-courses-${a.id}" data-user="${a.id}" style="margin-top:10px"><label>المواد اللي بيدرّسها${coursePick(mine.map(c=>c.id),'name="course_ids"')}</label><div class="actions"><button class="btn secondary" type="submit">حفظ المواد</button></div></form>`:'';
  return `<article class="row"><div><h3>${staffName(a)} <span class="tag ${a.admin_role==='doctor'?'green':'gold'}">${roleAr(a.admin_role)}</span></h3><p class="muted" dir="ltr">${esc(a.username)}</p><p class="muted">${a.department?esc(deptName(a.department)):'كل الشعب'} • ${a.active?'نشط':'موقوف'}${mineTxt?' • '+mineTxt:''}</p>${courses}<form class="form two" id="admin-pass-${a.id}" data-user="${a.id}" style="margin-top:8px"><label>كلمة مرور جديدة<input name="password" type="password" minlength="6" autocomplete="new-password"></label><div class="actions"><button class="btn secondary" type="submit">تغيير كلمة المرور</button></div></form></div><div class="actions"><button class="btn secondary" data-action="toggle-admin" data-user="${a.id}" data-active="${a.active?1:0}" data-name="${esc(a.name)}" data-role="${esc(a.admin_role)}" data-dept="${esc(a.department||'')}" data-title="${esc(a.title||'')}">${a.active?'إيقاف':'تفعيل'}</button></div></article>`;}).join('');
 return form+`<div class="section-title"><h2>حسابات الإدارة</h2><p>${ar(list.length)} حساب</p></div><section class="card">${rows||'<p class="empty">لا توجد حسابات.</p>'}</section>`;
}
function gradeAdmin(){return `<div class="callout">اختر طالباً مسجلاً في المقرر. الحفظ دون تفعيل النشر يحفظ مسودة لا تظهر في حساب الطالب.</div><section class="card"><h2>إدخال أو تعديل نتيجة</h2><form class="form two" id="grade-form" style="margin-top:20px"><label>الطالب<select name="student_id" id="grade-student">${state.students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.username||s.student_number)} · المعدل ${gpaAr(s.gpa)}</option>`).join('')}</select></label><label>المقرر المسجل<select name="course_id" id="grade-course"></select></label><label>أعمال السنة (٠ إلى ٣٠)<input name="coursework" type="number" min="0" max="30" step="0.5" required></label><label>الامتحان النهائي (٠ إلى ٧٠)<input name="final_exam" type="number" min="0" max="70" step="0.5" required></label><label class="full" style="display:flex;align-items:center"><input name="published" type="checkbox" style="width:20px;min-height:20px">نشر النتيجة للطالب</label><div class="full actions"><button class="btn" type="submit">حفظ النتيجة</button><span class="error" id="grade-error" role="alert"></span></div></form></section><section class="card" style="margin-top:20px"><h2>سجل النتائج</h2>${state.grades.map(g=>{const s=state.students.find(s=>Number(s.id)===Number(g.student_id));return `<div class="row"><div><h3>${esc(s?.name)}</h3><p class="muted">${esc(course(g.course_id)?.arabic||course(g.course_id)?.name)} • ${ar(Number(g.coursework)+Number(g.final_exam))}/١٠٠ • المعدل <b>${esc(gpaAr(s?.gpa))}</b> • ${esc(course(g.course_id)?.doctor_name||'')}</p></div><span class="tag ${g.published?'green':''}">${g.published?'منشورة':'مسودة'}</span></div>`;}).join('')||'<p class="empty">لا توجد نتائج.</p>'}</section>`;}
function syncGradeCourses(){const f=document.querySelector('#grade-form');if(!f)return;const sid=Number(f.student_id.value),cs=state.courses.filter(c=>state.registrations.some(r=>Number(r.student_id)===sid&&Number(r.course_id)===Number(c.id)));f.course_id.innerHTML=cs.map(c=>`<option value="${c.id}">${esc(c.arabic||c.name)}</option>`).join('')||'<option value="">لا توجد مقررات مسجلة</option>';f.querySelector('button').disabled=!cs.length;syncGradeFields();}
function syncGradeFields(){const f=document.querySelector('#grade-form');if(!f)return;const g=state.grades.find(g=>Number(g.student_id)===Number(f.student_id.value)&&Number(g.course_id)===Number(f.course_id.value));f.coursework.value=g?.coursework??'';f.final_exam.value=g?.final_exam??'';f.published.checked=Boolean(g?.published);}
function reduceMotion(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}
function skeleton(){return `<div class="skel" aria-hidden="true"><div class="skel-bar"></div><div class="skel-hero"></div><div class="skel-row"><div class="skel-box"></div><div class="skel-box"></div><div class="skel-box"></div></div><div class="skel-card"></div><div class="skel-card"></div></div>`;}
function paint(){render();syncGradeCourses();localizeTree(app);}
app.addEventListener('click',async e=>{
 const nv=document.querySelector('#mainnav');
 const closeNav=()=>{if(nv&&nv.classList.contains('open')){nv.classList.remove('open');const t=nv.querySelector('[data-navtoggle]');if(t)t.setAttribute('aria-expanded','false');}};
 const b=e.target.closest('button,a');
 if(!b){if(!e.target.closest('#mainnav'))closeNav();return;}
 if(b.hasAttribute('data-navtoggle')){const open=nv?nv.classList.toggle('open'):false;b.setAttribute('aria-expanded',open?'true':'false');return;}
 closeNav();
 if(b.dataset.auth){authTab=b.dataset.auth;login();localizeTree(app);return;}
 if(b.getAttribute('data-action')==='lang'){lang=lang==='en'?'ar':'en';try{localStorage.setItem('chi_lang',lang)}catch(e){}applyLang();paint();return;}
 if(b.dataset.page){page=b.dataset.page;paint();return;}
 if(b.dataset.book){bookFilter=b.dataset.book;paint();return;}
 const a=b.dataset.action;if(!a)return;
 if(a==='refresh'){try{state=await api('state');paint();toast('تم تحديث الحالة');}catch(err){toast(err.message);}return;}
 if(a==='sched-pdf'){openSchedulePrint();return;}
 b.disabled=true;
 try{
  if(a==='logout'){state=await api('logout');page='overview';authTab='login';filter='';paint();}
  else if(a==='activate'){state=await api('activate_account',{});page='overview';paint();toast('تم تفعيل حسابك');}
  else if(a==='register'||a==='drop'){state=await api(a,{course_id:Number(b.dataset.id)});paint();toast(a==='register'?'تم تسجيل المقرر':'تم حذف التسجيل');}
  else if(a==='confirm-fees'){state=await api('confirm_fees',{student_id:Number(b.dataset.student)});paint();toast('تم تأكيد دفع المصاريف');}
  else if(a==='app-approve'){state=await api('application_decide',{id:Number(b.dataset.app),decision:'approve'});paint();toast('تمت الموافقة على الطلب');}
  else if(a==='app-reject'){if(!confirm('رفض طلب الالتحاق؟')){b.disabled=false;return;}state=await api('application_decide',{id:Number(b.dataset.app),decision:'reject'});paint();toast('تم رفض الطلب');}
  else if(a==='delete-student'){if(!confirm('حذف الطالب وكل تسجيلاته ونتائجه؟')){b.disabled=false;return;}state=await api('delete_student',{student_id:Number(b.dataset.student)});paint();toast('تم حذف الطالب');}
  else if(a==='assign'){const sel=document.querySelector(`[data-assign-course="${b.dataset.student}"]`);const cid=Number(sel?.value||0);if(!cid){toast('اختر مادة أولاً');b.disabled=false;return;}state=await api('assign_course',{student_id:Number(b.dataset.student),course_id:cid});paint();toast('تمت إضافة المادة للطالب');}
  else if(a==='set-pass'){const inp=document.querySelector(`[data-pass-input="${b.dataset.student}"]`);const pass=(inp?.value||'').trim();if(pass.length<6){toast('كلمة المرور ٦ أحرف على الأقل');b.disabled=false;return;}state=await api('set_password',{student_id:Number(b.dataset.student),password:pass});paint();toast('تم تغيير كلمة المرور');}
  else if(a==='toggle-course'){const on=b.dataset.on==='1';if(on&&!confirm('إيقاف المقرر؟ سيختفي من التسجيل ومن الخطة، وتُزال تسجيلات الطلاب غير المقيّمة.')){b.disabled=false;return;}state=await api('set_course_active',{course_id:Number(b.dataset.id),active:!on});paint();toast(on?'تم إيقاف المقرر':'تم تفعيل المقرر');}
  else if(a==='delete-course'){if(!confirm('حذف المقرر نهائياً مع شيتاته وتسجيلاته؟')){b.disabled=false;return;}state=await api('delete_course',{course_id:Number(b.dataset.id)});paint();toast('تم حذف المقرر');}
  else if(a==='remove-reg'){const sel=document.querySelector(`[data-remove-course="${b.dataset.student}"]`);const cid=Number(sel?.value||0);if(!cid){toast('اختر مادة أولاً');b.disabled=false;return;}state=await api('remove_registration',{student_id:Number(b.dataset.student),course_id:cid});paint();toast('تمت إزالة المادة من تسجيل الطالب');}
  else if(a==='toggle-admin'){const on=b.dataset.active==='1';state=await api('update_admin',{user_id:Number(b.dataset.user),name:b.dataset.name,title:b.dataset.title||'',admin_role:b.dataset.role,department:b.dataset.dept||'',active:!on});paint();toast(on?'تم إيقاف الحساب':'تم تفعيل الحساب');}
  else if(a==='clear-book'){if(!confirm('حذف كتاب المقرر؟')){b.disabled=false;return;}state=await api('clear_course_book',{course_id:Number(b.dataset.id)});paint();toast('تم حذف الكتاب');}
  else if(a==='del-sched'){if(!confirm('حذف الموعد؟')){b.disabled=false;return;}state=await api('delete_schedule',{schedule_id:Number(b.dataset.sched)});paint();toast('تم حذف الموعد');}
  else if(a==='delete-sheet'){if(!confirm('حذف الشيت وكل تسليماته؟')){b.disabled=false;return;}state=await api('delete_sheet',{sheet_id:Number(b.dataset.sheet)});paint();toast('تم حذف الشيت');}
 }catch(err){const msg=err.message||'تعذّر تنفيذ العملية';paint();toast(msg);b.disabled=false;}
});
app.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,b=f.querySelector('button[type=submit]'),values=Object.fromEntries(new FormData(f));b.disabled=true;
 try{
  if(f.id==='login-form'){state=await api('login',values);page='overview';filter='';paint();return;}
  if(f.id==='signup-form'){
   const res=await api('signup',values);
   document.querySelector('#signup-done').innerHTML=`<div class="callout">تم إنشاء الحساب.<br>رقمك الجامعي: <b dir="ltr">${esc(res.student_number)}</b><br>اسم المستخدم: <b dir="ltr">${esc(res.username)}</b><br>كلمة المرور: <b dir="ltr">${esc(res.password)}</b><br>الحساب بانتظار تأكيد المصاريف من الإدارة.</div>`;
   authTab='login';login();const id=document.querySelector('#login-form');if(id){id.identity.value=res.username;id.password.value=res.password;}
   b.disabled=false;return;
  }
  if(f.id==='apply-form'){
   const file=f.querySelector('input[type=file]');
   if(!file||!file.files[0]){const e=f.querySelector('.error');if(e)e.textContent='ارفع ورقة الترشيح بصيغة PDF';b.disabled=false;return;}
   const fd=new FormData();fd.append('csrf',await appToken());fd.append('name',values.name||'');fd.append('email',values.email||'');fd.append('phone',values.phone||'');fd.append('department',values.department||'cs');fd.append('letter',file.files[0]);
   const res=await fetch(appQuery('submit'),{method:'POST',body:fd,credentials:'same-origin'});
   const data=await res.json().catch(()=>({}));
   if(!res.ok)throw Error(data.error||'تعذّر إرسال الطلب');
   localStorage.setItem('chi_app_code',JSON.stringify({code:data.code,email:(values.email||'').trim().toLowerCase()}));
   document.querySelector('#apply-done').innerHTML=`<div class="callout">تم إرسال طلبك.<br>كود الطلب: <b dir="ltr" style="font-size:18px">${esc(data.code)}</b><br>احتفظ بالكود ده عشان تتابع الطلب وتحدد اسم المستخدم وكلمة المرور بعد الموافقة.${backRow()}</div>`;
   localizeTree(document.querySelector('#apply-done'));
   b.disabled=true;toast('تم إرسال الطلب');return;
  }
  if(f.id==='track-form'){const code=String(values.code||'').trim().toUpperCase(),mail=String(values.email||'').trim().toLowerCase();localStorage.setItem('chi_app_code',JSON.stringify({code,email:mail}));await trackLookup(code,mail);b.disabled=false;return;}
  if(f.id==='setpass-form'){
   const pass=String(values.password||'').trim(),conf=String(values.confirm||'').trim(),errBox=f.querySelector('.error');
   if(pass.length<6){if(errBox)errBox.textContent='كلمة المرور ٦ أحرف على الأقل';b.disabled=false;return;}
   if(pass!==conf){if(errBox)errBox.textContent='كلمتا المرور غير متطابقتين';b.disabled=false;return;}
   const res=await appSetPassword(f.dataset.code,f.dataset.email||'',pass);
   localStorage.removeItem('chi_app_code');
   document.querySelector('#track-result').innerHTML=`<div class="callout">تم إنشاء حسابك.<br>اسم المستخدم: <b dir="ltr">${esc(res.username)}</b><br>الرقم الجامعي: <b dir="ltr">${esc(res.student_number)}</b><br>سجّل الدخول بكلمة المرور اللي حددتها.</div>`;
   b.disabled=false;toast('تم إنشاء الحساب');return;
  }
  if(f.id==='student-form'){state=await api('add_student',values);paint();toast('تمت إضافة الطالب');return;}
  if(f.id==='grade-form'){state=await api('save_grade',{...values,published:f.published.checked});paint();toast('تم حفظ النتيجة');return;}
  if(f.id==='sheet-form'){const body={course_id:Number(values.course_id),title:values.title,description:values.description||'',due_date:values.due_date};if(f.file&&f.file.files[0]){const up=await uploadFile('sheet',f.file.files[0]);body.file_path=up.path;}state=await api('create_sheet',body);paint();toast('تم إنشاء الشيت');return;}
  if(f.id&&f.id.indexOf('sched-form-')===0){state=await api('add_schedule',{course_id:Number(f.dataset.course),kind:values.kind,day_of_week:Number(values.day_of_week),start_time:values.start_time,end_time:values.end_time,place:values.place});paint();toast('تمت إضافة الموعد');return;}
  if(f.id&&f.id.indexOf('ta-form-')===0){state=await api('set_course_ta',{course_id:Number(f.dataset.course),ta_id:values.ta_id?Number(values.ta_id):null});paint();toast('تم حفظ المعيد');return;}
  if(f.id==='course-form'){const pre=[...f.querySelectorAll('#course-prereqs option:checked')].map(o=>Number(o.value));state=await api('add_course',{code:values.code,name:values.name,arabic:values.arabic,hours:Number(values.hours),department:values.department,year:Number(values.year),prereqs:pre,doctor_id:values.doctor_id?Number(values.doctor_id):undefined});paint();toast('تمت إضافة المقرر');return;}
  if(f.id==='admin-form'){const cids=[...f.querySelectorAll('#admin-courses option:checked')].map(o=>Number(o.value));state=await api('add_admin',{username:values.username,name:values.name,title:values.title||'',admin_role:values.admin_role,department:values.department||'',password:values.password,course_ids:cids});paint();toast('تمت إضافة الحساب');return;}
  if(f.id&&f.id.indexOf('doc-courses-')===0){const cids=[...f.querySelectorAll('select[name=course_ids] option:checked')].map(o=>Number(o.value));state=await api('set_doctor_courses',{user_id:Number(f.dataset.user),course_ids:cids});paint();toast('تم حفظ مواد الدكتور');return;}
  if(f.id&&f.id.indexOf('admin-pass-')===0){if((values.password||'').length<8){toast('كلمة المرور ٨ أحرف على الأقل');b.disabled=false;return;}state=await api('set_admin_password',{user_id:Number(f.dataset.user),password:values.password});paint();toast('تم تغيير كلمة المرور');return;}
  if(f.id&&f.id.indexOf('book-form-')===0){const fl=f.querySelector('input[type=file]');if(!fl||!fl.files[0]){toast('اختر ملف PDF أولاً');b.disabled=false;return;}const up=await uploadFile('book',fl.files[0]);state=await api('set_course_book',{course_id:Number(f.dataset.course),file_path:up.path,book_name:values.book_name||''});paint();toast('تم رفع كتاب المقرر');return;}
  if(f.id&&f.id.indexOf('submit-form-')===0){const fl=f.querySelector('input[type=file]');if(!fl||!fl.files[0]){toast('ارفع ملف الحل بصيغة PDF');b.disabled=false;return;}const up=await uploadFile('submission',fl.files[0]);state=await api('submit_sheet',{sheet_id:Number(f.dataset.sheet),note:values.note||'',file_path:up.path});paint();toast('تم تسليم الشيت');return;}
 }catch(err){const msg=err.message||'تعذّر تنفيذ العملية';const inline=f.querySelector('.error');
  if(inline&&document.contains(f)){inline.textContent=msg;b.disabled=false;}
  else{paint();toast(msg);}
  if(f.id==='login-form'){const lf=document.querySelector('#login-form');if(lf){lf.classList.remove('shake');void lf.offsetWidth;lf.classList.add('shake');setTimeout(()=>lf.classList.remove('shake'),700);}}}
});
app.addEventListener('change',e=>{if(e.target.id==='grade-student')syncGradeCourses();if(e.target.id==='grade-course')syncGradeFields();});
app.addEventListener('input',e=>{const t=e.target;if(t.matches&&t.matches('input,textarea')){if(t.value){t.dataset.had='1';}else if(t.dataset.had==='1'&&!reduceMotion()){t.dataset.had='0';t.classList.remove('dissolve');void t.offsetWidth;t.classList.add('dissolve');setTimeout(()=>t.classList.remove('dissolve'),480);}}if(e.target.id==='student-search'){filter=e.target.value;const box=document.querySelector('#student-list');if(box)box.innerHTML=studentRows(state.students.filter(s=>(s.name+' '+s.student_number+' '+s.email+' '+deptName(s.department)).toLowerCase().includes(filter.toLowerCase())));}});
(async()=>{
 applyLang();
 if(!reduceMotion())app.innerHTML='<main class="content">'+skeleton()+'</main>';
 try{
  const r=await fetch('api.php?action=state',{credentials:'same-origin'});
  const type=r.headers.get('content-type')||'';
  if(!type.includes('application/json'))throw Error('static');
  const data=await r.json();
  if(!r.ok){app.innerHTML='<main class="content"><h1>إعداد قاعدة البيانات مطلوب</h1><p>راجع README وافتح setup.php محلياً قبل تسجيل الدخول.</p></main>';return;}
  state=data;
 }catch{app.innerHTML='<main class="content"><h1>تعذّر الاتصال بالخادم</h1><p>تأكد من تشغيل Apache وMySQL ثم حدّث الصفحة.</p></main>';return;}
 try{performance.mark('chi-ready')}catch(e){}
 paint();
 if(!state.user)checkStoredApplication();
})();
