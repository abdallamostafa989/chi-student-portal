<?php
declare(strict_types=1);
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
 page('<h1>تثبيت بوابة الطالب</h1><p class="muted">سينشئ هذا الإعداد قاعدة البيانات، والمقررات ومتطلباتها، وحساب الإدارة، و١٣٠ طالباً ببيانات عيّنة.</p>'
 .'<form method="post"><input type="hidden" name="csrf" value="'.$_SESSION['setup_csrf'].'">'
 .'<label for="p">كلمة مرور حساب الإدارة (٨ أحرف على الأقل)</label><input id="p" name="admin_password" type="password" minlength="8" autocomplete="new-password" required>'
 .'<p class="muted">اسم مستخدم الإدارة: admin. بيانات الطلاب في هذا التثبيت عيّنة للعرض فقط.</p><button type="submit">تثبيت الآن</button></form>');
}
if(!hash_equals($_SESSION['setup_csrf'],(string)($_POST['csrf']??'')))page('<h1>انتهت صلاحية الصفحة</h1><p class="err">حدّث الصفحة وحاول مرة أخرى.</p>');
$adminPass=(string)($_POST['admin_password']??'');
if(strlen($adminPass)<8||strlen($adminPass)>256)page('<h1>كلمة المرور قصيرة</h1><p class="err">استخدم ٨ أحرف على الأقل.</p>');
try {
 $sql=file_get_contents(__DIR__.'/database.sql');
 if($cfg['name']!=='chi_portal')$sql=str_replace('chi_portal',preg_replace('/[^A-Za-z0-9_]/','',$cfg['name']),$sql);
 $pdo->exec($sql);
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
 $seed=json_decode((string)file_get_contents(__DIR__.'/seed.json'),true,16,JSON_THROW_ON_ERROR);
 $courses=$db->query('SELECT id,code,department,year FROM courses ORDER BY id')->fetchAll();
 $pre=[];foreach($db->query('SELECT course_id,prereq_id FROM prerequisites') as $r)$pre[(int)$r['course_id']][]=(int)$r['prereq_id'];
 $db->beginTransaction();
 $ins=$db->prepare('INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES(?,?,?,?,?,?,?,?)');
 $ins->execute(['admin',null,'مسؤول النظام','admin@chi.local',password_hash($adminPass,PASSWORD_DEFAULT),'admin',null,'active']);
 $grade=$db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,1)');
 $reg=$db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)');
 $current=(int)$cfg['academic_year'];
 foreach($seed['students'] as $i=>$s){
  $number=(string)$s['number'];$dept=(string)$s['department'];
  $ins->execute([makeUsername($s['name'],$number),$number,$s['name'],'student'.($i+1).'@example.test',password_hash($number,PASSWORD_DEFAULT),'student',$dept,$s['fees']]);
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
page('<h1>تم التثبيت</h1><p class="ok">أُنشئت قاعدة البيانات و١٣٠ طالباً عيّنة وحساب الإدارة. اسم المستخدم: admin. احذف ملف setup.php الآن.</p><p><a href="index.html">فتح البوابة</a></p>');
