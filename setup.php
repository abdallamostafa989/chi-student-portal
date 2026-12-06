<?php
declare(strict_types=1);
date_default_timezone_set('Africa/Cairo');
// One-time installer for the CHI student portal.
// 1. Creates the database and tables from database.sql (courses and prerequisites included).
// 2. Creates the admin account and the 130 sample students from seed.json, with their grades.
// It refuses to run twice and is open on localhost only unless CHI_ALLOW_SETUP=1 is set.
// Delete this file after installing.
$cfg=require __DIR__.'/config.php';
$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true);
if(!$local&&!$cfg['allow_setup']){http_response_code(403);exit('Setup is available on localhost only.');}
header('Cache-Control: no-store');
set_time_limit(300);
session_start();
if(empty($_SESSION['setup_csrf']))$_SESSION['setup_csrf']=bin2hex(random_bytes(16));
const PASS_MARK=50;
function makeUsername(string $name,string $number): string {
 return mb_strtoupper(mb_substr(trim($name),0,1,'UTF-8'),'UTF-8').'.'.$number;
}
function page(string $body): never {
 echo '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CHI | تثبيت النظام</title>'
 .'<style>body{font-family:Tahoma,Arial,sans-serif;background:#f3f6f9;color:#142c40;margin:0;padding:24px}main{max-width:560px;margin:0 auto;background:#fff;border:1px solid #dfe7ed;border-radius:14px;padding:28px}'
 .'h1{margin-top:0;font-size:22px}label{display:block;margin:14px 0 6px;font-weight:bold}input{width:100%;box-sizing:border-box;padding:11px;border:1px solid #cdd8e0;border-radius:8px;font-size:16px}'
 .'button{margin-top:18px;background:#174f70;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-size:16px;cursor:pointer}.ok{background:#e8f4ec;padding:12px;border-radius:8px}.err{background:#fdeaea;padding:12px;border-radius:8px}.muted{color:#637586;font-size:14px}</style></head><body><main>'
 .$body.'</main></body></html>';
 exit;
}
$ready=false;
try {
 $pdo=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $exists=$pdo->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=? AND table_name=?');
 $exists->execute([$cfg['name'],'users']);
 if((int)$exists->fetchColumn()>0){
  $n=(int)$pdo->query('SELECT COUNT(*) FROM `'.str_replace('`','',$cfg['name']).'`.users')->fetchColumn();
  if($n>0)page('<h1>النظام مثبّت بالفعل</h1><p class="ok">لم يتم تغيير أي حساب. احذف ملف setup.php من الخادم.</p>');
 }
} catch (PDOException $e) {
 page('<h1>تعذّر الاتصال بقاعدة البيانات</h1><p class="err">راجع بيانات الاتصال في config.php أو المتغيرات CHI_DB_HOST و CHI_DB_USER و CHI_DB_PASS.</p>');
}
if(($_SERVER['REQUEST_METHOD']??'GET')!=='POST'){
 page('<h1>تثبيت بوابة الطالب</h1><p class="muted">سينشئ هذا الإعداد قاعدة البيانات، والمقررات ومتطلباتها، وحسابَي الإدارة (دكتور ومعيد)، و١٣٠ طالباً ببيانات عيّنة.</p>'
 .'<form method="post"><input type="hidden" name="csrf" value="'.$_SESSION['setup_csrf'].'">'
 .'<label for="p">كلمة مرور حساب الدكتور admin.d (٨ أحرف على الأقل)</label><input id="p" name="admin_password" type="password" minlength="8" autocomplete="new-password" required>'
 .'<label for="q">كلمة مرور حساب المعيد admin.m (٨ أحرف على الأقل)</label><input id="q" name="ta_password" type="password" minlength="8" autocomplete="new-password" required>'
 .'<label for="s">كلمة مرور حسابات الدكاترة والمعيدين الباقية (اتركها فارغة = كلمة مرور الدكتور)</label><input id="s" name="staff_password" type="password" minlength="8" autocomplete="new-password">'
 .'<p class="muted">اسم مستخدم الدكتور admin.d واسم المعيد admin.m، ولكل حساب كلمة مرور خاصة. بيانات الطلاب في هذا التثبيت عيّنة للعرض فقط.</p><button type="submit">تثبيت الآن</button></form>');
}
if(!hash_equals($_SESSION['setup_csrf'],(string)($_POST['csrf']??'')))page('<h1>انتهت صلاحية الصفحة</h1><p class="err">حدّث الصفحة وحاول مرة أخرى.</p>');
$adminPass=(string)($_POST['admin_password']??'');
if(strlen($adminPass)<8||strlen($adminPass)>256)page('<h1>كلمة المرور قصيرة</h1><p class="err">استخدم ٨ أحرف على الأقل.</p>');
$taPass=(string)($_POST['ta_password']??'');
if(strlen($taPass)<8||strlen($taPass)>256)page('<h1>كلمة مرور المعيد قصيرة</h1><p class="err">استخدم ٨ أحرف على الأقل.</p>');
if(hash_equals($adminPass,$taPass))page('<h1>كلمتا المرور متطابقتان</h1><p class="err">استخدم كلمة مرور مختلفة لكل حساب.</p>');
try {
 $sql=file_get_contents(__DIR__.'/database.sql');
 if($cfg['name']!=='chi_portal')$sql=str_replace('chi_portal',preg_replace('/[^A-Za-z0-9_]/','',$cfg['name']),$sql);
 $pdo->exec($sql);
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
 $db->exec("SET time_zone='".date('P')."'");
 $seed=json_decode((string)file_get_contents(__DIR__.'/seed.json'),true,16,JSON_THROW_ON_ERROR);
 $courses=$db->query('SELECT id,code,department,year FROM courses ORDER BY id')->fetchAll();
 $pre=[];foreach($db->query('SELECT course_id,prereq_id FROM prerequisites') as $r)$pre[(int)$r['course_id']][]=(int)$r['prereq_id'];
 $db->beginTransaction();
 $ins=$db->prepare('INSERT INTO users(username,student_number,name,email,password_hash,role,admin_role,department,fees) VALUES(?,?,?,?,?,?,?,?,?)');
 $ins->execute(['admin.d',null,'د. أحمد سمير','admin.d@chi.local',password_hash($adminPass,PASSWORD_DEFAULT),'admin','doctor','cs','active']);
 $docIds=['cs'=>[(int)$db->lastInsertId()],'mgmt'=>[],'eng'=>[]];
 $ins->execute(['admin.m',null,'م. سارة منصور','admin.m@chi.local',password_hash($taPass,PASSWORD_DEFAULT),'admin','ta','cs','active']);
 $taIds=['cs'=>(int)$db->lastInsertId(),'mgmt'=>0,'eng'=>0];
 $staffPass=trim((string)($_POST['staff_password']??''));if(strlen($staffPass)<8)$staffPass=$adminPass;
 $moreDoctors=[['admin.farouk','د. فاروق عبد الحميد','cs'],['admin.hala','د. هالة مصطفى','cs'],['admin.mona','د. منى الشاذلي','mgmt'],['admin.tarek','د. طارق الجندي','mgmt'],['admin.sami','د. سامي عبد العال','mgmt'],['admin.khaled','د. خالد فؤاد','eng'],['admin.iman','د. إيمان صلاح','eng'],['admin.magdy','د. مجدي رشاد','eng']];
 foreach($moreDoctors as $d){$ins->execute([$d[0],null,$d[1],$d[0].'@chi.local',password_hash($staffPass,PASSWORD_DEFAULT),'admin','doctor',$d[2],'active']);$docIds[$d[2]][]=$db->lastInsertId();}
 $moreTas=[['admin.nora','م. نورا عادل','mgmt'],['admin.omar','م. عمر حسنين','eng']];
 foreach($moreTas as $t){$ins->execute([$t[0],null,$t[1],$t[0].'@chi.local',password_hash($staffPass,PASSWORD_DEFAULT),'admin','ta',$t[2],'active']);$taIds[$t[2]]=$db->lastInsertId();}
 $grade=$db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,1)');
 $reg=$db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)');
 $current=(int)$cfg['academic_year'];
 foreach($seed['students'] as $i=>$s){
  $number=(string)$s['number'];$dept=(string)$s['department'];
  $ins->execute([makeUsername($s['name'],$number),$number,$s['name'],'student'.($i+1).'@example.test',password_hash($number,PASSWORD_DEFAULT),'student',null,$dept,$s['fees']]);
  $sid=(int)$db->lastInsertId();
  $year=max(1,$current-(int)substr($number,0,4)+1);
  $passed=[];
  foreach($courses as $c){
   if($c['department']!==$dept||(int)$c['year']>=$year)continue;
   $cid=(int)$c['id'];$fail=$s['fail_code']===$c['code'];
   $cw=$fail?12:20+($cid%9);$fe=$fail?20:38+($cid%20);
   $grade->execute([$sid,$cid,$cw,$fe]);
   if($cw+$fe>=PASS_MARK)$passed[$cid]=true;
  }
  $n=0;
  foreach($courses as $c){
   if($n>=3)break;
   if($c['department']!==$dept||(int)$c['year']!==$year)continue;
   $ok=true;foreach($pre[(int)$c['id']]??[] as $p)if(empty($passed[$p]))$ok=false;
   if($ok){$reg->execute([$sid,(int)$c['id']]);$n++;}
  }
 }
 $byDeptYear=[];foreach($courses as $c)$byDeptYear[$c['department']][(int)$c['year']][]=$c;
 $upd=$db->prepare('UPDATE courses SET doctor_id=?,ta_id=? WHERE id=?');$owner=[];
 foreach($byDeptYear as $dept=>$years){ksort($years);
  foreach($years as $yy=>$list){
   usort($list,fn($a,$b)=>strcmp((string)$a['code'],(string)$b['code']));$n=count($list);
   foreach($list as $i=>$c){
    $idx=$n>=6?($i<2?0:($i<4?1:2)):($i%3);
    $doc=$docIds[$dept][$idx]??$docIds[$dept][0];
    $upd->execute([$doc,$taIds[$dept]?:null,(int)$c['id']]);
    $owner[(int)$c['id']]=[$doc,$taIds[$dept]];
   }
  }
 }
 $slotIns=$db->prepare('INSERT INTO schedules(course_id,kind,day_of_week,start_time,end_time,place,holder_id) VALUES (?,?,?,?,?,?,?)');
 $lecSlots=[['09:00:00','10:30:00'],['11:00:00','12:30:00'],['13:00:00','14:30:00']];
 $secSlots=[['09:00:00','10:00:00'],['10:00:00','11:00:00'],['11:00:00','12:00:00'],['12:00:00','13:00:00']];
 $cnt=[];
 foreach($courses as $c){
  $cid=(int)$c['id'];$o=$owner[$cid]??[null,null];
  if(!empty($o[0])){$k=$cnt['d'.$o[0]]??0;$cnt['d'.$o[0]]=$k+1;$sl=$lecSlots[intdiv($k,5)%3];$slotIns->execute([$cid,'lecture',$k%5,$sl[0],$sl[1],'قاعة '.$c['code'],$o[0]]);}
  if(!empty($o[1])){$k=$cnt['t'.$o[1]]??0;$cnt['t'.$o[1]]=$k+1;$sl=$secSlots[intdiv($k,5)%4];$slotIns->execute([$cid,'section',$k%5,$sl[0],$sl[1],'معمل '.$c['code'],$o[1]]);}
 }
 $byCode=[];foreach($courses as $c)$byCode[$c['code']]=(int)$c['id'];
 $sheet=$db->prepare('INSERT INTO sheets(course_id,title,description,link,file_path,due_date) VALUES (?,?,?,?,?,?)');
 $sheet->execute([$byCode['CS203'],'شيت ١: تحليل شبكة صغيرة','ارسم مخطط الشبكة واحسب عناوين الشبكات الفرعية، وسلّم الحل كملف أو رابط.',null,null,date('Y-m-d',strtotime('+4 days'))]);
 $sheet->execute([$byCode['CS204'],'شيت ٢: تصميم جدولين بعلاقة','صمّم جدولين بعلاقة واحد لمتعدد، واكتب استعلامين عليهما.',null,null,date('Y-m-d',strtotime('+7 days'))]);
 $sheet->execute([$byCode['MG201'],'شيت ١: خطة تنظيمية مختصرة','اكتب صفحة واحدة عن هيكل تنظيمي لشركة صغيرة وحدد المسؤوليات.',null,null,date('Y-m-d',strtotime('+5 days'))]);
 $sheet->execute([$byCode['EN201'],'شيت ١: تفاضل وتكامل','حل المسائل المرفقة في المحاضرة الثالثة.',null,null,date('Y-m-d',strtotime('-2 days'))]);
 $db->commit();
} catch (Throwable $e) {
 if(isset($db)&&$db->inTransaction())$db->rollBack();
 error_log('CHI setup error: '.$e->getMessage());
 page('<h1>تعذّر التثبيت</h1><p class="err">راجع سجل أخطاء الخادم. لم يكتمل إنشاء الحسابات.</p>');
}
$_SESSION['setup_csrf']=bin2hex(random_bytes(16));
page('<h1>تم التثبيت</h1><p class="ok">أُنشئت قاعدة البيانات و١٣٠ طالباً عيّنة، و٩ حسابات دكاترة (٣ لكل شعبة) و٣ حسابات معيدين، مع توزيع المقررات والمواعيد. احذف ملف setup.php الآن.</p><p><a href="index.html">فتح البوابة</a></p>');
