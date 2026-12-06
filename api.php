<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off','samesite'=>'Strict']);
session_start();
if (isset($_SESSION['last_seen']) && time()-(int)$_SESSION['last_seen']>1800) { $_SESSION=[]; session_regenerate_id(true); }
$_SESSION['last_seen']=time();
if (empty($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32));
function out(array $data, int $status=200): never { http_response_code($status); echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR); exit; }
function fail(string $message,int $status=400): never { out(['error'=>$message],$status); }
function needRole(string $role): void { if (($_SESSION['user']['role']??'')!==$role) fail('غير مصرح بهذه العملية',403); }
function integer(mixed $v): int { if (filter_var($v,FILTER_VALIDATE_INT)===false || (int)$v<1) fail('معرّف غير صالح'); return (int)$v; }
function department(mixed $v): string { $d=(string)$v; if(!in_array($d,['cs','mgmt','eng'],true)) fail('اختر الشعبة'); return $d; }
function makeUsername(string $name,string $number): string { return mb_strtoupper(mb_substr(trim($name),0,1,'UTF-8'),'UTF-8').'.'.$number; }
const PROGRAMME=['cs'=>4,'mgmt'=>4,'eng'=>5];
const PASS_MARK=50;
const MAX_ACTIVE_COURSES=5;
function studentYear(array $u,int $academic): int { $y=$academic-(int)substr((string)($u['student_number']??'0000'),0,4)+1; return max(0,$y); }
function passedCourses(PDO $db,int $sid): array { $q=$db->prepare('SELECT g.course_id FROM grades g JOIN courses c ON c.id=g.course_id AND c.active=1 WHERE g.student_id=? AND g.published=1 AND g.coursework+g.final_exam>=?');$q->execute([$sid,PASS_MARK]);return array_map('intval',$q->fetchAll(PDO::FETCH_COLUMN)); }
function activeLoad(PDO $db,int $sid): int { $q=$db->prepare('SELECT COUNT(*) FROM registrations r JOIN courses c ON c.id=r.course_id AND c.active=1 LEFT JOIN grades g ON g.student_id=r.student_id AND g.course_id=r.course_id AND g.published=1 WHERE r.student_id=? AND g.student_id IS NULL');$q->execute([$sid]);return (int)$q->fetchColumn(); }
function limitMessage(): string { return 'ممنوع التسجيل: وصلت للحد الأقصى '.MAX_ACTIVE_COURSES.' مقررات في نفس الوقت. احذف مقرراً قبل تسجيل غيره'; }
function missingPrereqs(PDO $db,int $cid,array $passed): array { $q=$db->prepare('SELECT c.id,c.code,c.arabic FROM prerequisites p JOIN courses c ON c.id=p.prereq_id WHERE p.course_id=?');$q->execute([$cid]);return array_values(array_filter($q->fetchAll(),fn($r)=>!in_array((int)$r['id'],$passed,true))); }
function missingMessage(array $missing): string { return 'ممنوع التسجيل: لازم تنجح في '.implode(' و ',array_map(fn($m)=>$m['arabic'].' ('.$m['code'].')',$missing)).' الأول'; }
function userRow(PDO $db,int $id): array { $q=$db->prepare('SELECT id,username,student_number,name,email,role,department,fees FROM users WHERE id=?');$q->execute([$id]);$r=$q->fetch();if(!$r)fail('الحساب غير موجود',404);$r['id']=(int)$r['id'];return $r; }
try {
 $cfg=require __DIR__.'/config.php';
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
 $action=$_GET['action']??'state';
 if ($action!=='state') {
  if (($_SERVER['REQUEST_METHOD']??'GET')!=='POST') fail('استخدم POST',405);
  if (!hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF_TOKEN']??'')) fail('انتهت صلاحية الطلب. حدّث الصفحة',403);
  if ((int)($_SERVER['CONTENT_LENGTH']??0)>16384) fail('الطلب أكبر من المسموح',413);
  try { $body=json_decode(file_get_contents('php://input'),true,16,JSON_THROW_ON_ERROR); } catch (JsonException $e) { fail('صيغة طلب غير صحيحة'); }
  if (!is_array($body)) fail('صيغة طلب غير صحيحة');
 }
 if ($action==='login') {
  $identity=trim((string)($body['identity']??''));$password=(string)($body['password']??'');
  if (strlen($identity)>150||strlen($password)>256) fail('بيانات الدخول غير صحيحة',401);
  $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'local');$now=time();
  $db->prepare('INSERT IGNORE INTO login_attempts(address_hash,window_start) VALUES (?,?)')->execute([$ip,$now]);
  $db->prepare('UPDATE login_attempts SET attempts=0,window_start=? WHERE address_hash=? AND window_start<?')->execute([$now,$ip,$now-900]);
  $q=$db->prepare('SELECT attempts FROM login_attempts WHERE address_hash=?');$q->execute([$ip]);
  if ((int)$q->fetchColumn()>=10) fail('محاولات كثيرة. انتظر ١٥ دقيقة',429);
  $db->prepare('UPDATE login_attempts SET attempts=attempts+1 WHERE address_hash=?')->execute([$ip]);
  $q=$db->prepare('SELECT id,username,student_number,name,email,password_hash,role,department,fees FROM users WHERE username=? OR student_number=? OR email=? LIMIT 1');
  $q->execute([$identity,$identity,strtolower($identity)]);$u=$q->fetch();
  if (!$u || !password_verify($password,$u['password_hash'])) { usleep(200000); fail('بيانات الدخول غير صحيحة',401); }
  unset($u['password_hash']);$u['id']=(int)$u['id'];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));$_SESSION['user']=$u;
  $db->prepare('DELETE FROM login_attempts WHERE address_hash=?')->execute([$ip]);
 } elseif ($action==='signup') {
  $name=trim((string)($body['name']??''));$email=strtolower(trim((string)($body['email']??'')));$dept=department($body['department']??'');
  if(mb_strlen($name)<3||mb_strlen($name)>100)fail('اكتب الاسم بالكامل');
  if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>150)fail('البريد الإلكتروني غير صحيح');
  $db->beginTransaction();
  $prefix=(string)(int)$cfg['academic_year'];$q=$db->prepare("SELECT MAX(student_number) FROM users WHERE role='student' AND student_number LIKE ?");$q->execute([$prefix.'%']);$last=(string)$q->fetchColumn();
  $next=$last!==''?(string)((int)$last+1):$prefix.'030001';
  if(strlen($next)!==10)fail('تعذّر إصدار رقم جامعي',409);
  $username=makeUsername($name,$next);
  try {
   $db->prepare("INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES (?,?,?,?,?,'student',?,'unpaid')")
      ->execute([$username,$next,$name,$email,password_hash($next,PASSWORD_DEFAULT),$dept]);
  } catch(PDOException $e) { $db->rollBack(); fail('البريد مستخدم بالفعل',409); }
  $db->commit();
  out(['student_number'=>$next,'username'=>$username,'password'=>$next,'department'=>$dept],201);
 } elseif ($action==='logout') { $_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32)); }
 elseif ($action!=='state') {
  if (empty($_SESSION['user'])) fail('سجّل الدخول أولاً',401);
  $sid=(int)$_SESSION['user']['id'];
  if ($action==='activate_account') {
   needRole('student');
   $me=userRow($db,$sid);
   if($me['fees']!=='paid')fail('لم يتم تأكيد دفع المصاريف بعد',409);
   $db->prepare("UPDATE users SET fees='active' WHERE id=?")->execute([$sid]);
   $_SESSION['user']=userRow($db,$sid);
  } elseif ($action==='register'||$action==='drop') {
   needRole('student');$cid=integer($body['course_id']??null);
   $me=userRow($db,$sid);
   if($me['fees']!=='active')fail('أكمل دفع المصاريف أولاً',403);
   $db->beginTransaction();
   // Serialize a student's registration and grade operations on one owner row.
   $q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$sid]);
   $q=$db->prepare('SELECT department,active FROM courses WHERE id=?');$q->execute([$cid]);$courseRow=$q->fetch();
   if(!$courseRow)fail('المقرر غير موجود',404);
   if($courseRow['department']!==($me['department']??''))fail('هذا المقرر ليس من مقررات شعبتك',403);
   if($action==='register'){
    if(!(int)$courseRow['active'])fail('هذا المقرر موقوف حالياً ولا يمكن تسجيله',409);
    if(activeLoad($db,$sid)>=MAX_ACTIVE_COURSES)fail(limitMessage(),409);
    $missing=missingPrereqs($db,$cid,passedCourses($db,$sid));
    if($missing)fail(missingMessage($missing),409);
    $db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)')->execute([$sid,$cid]);}
   else{$q=$db->prepare('SELECT published FROM grades WHERE student_id=? AND course_id=?');$q->execute([$sid,$cid]);if((int)$q->fetchColumn()===1)fail('لا يمكن حذف مقرر له نتيجة منشورة',409);$db->prepare('DELETE FROM registrations WHERE student_id=? AND course_id=?')->execute([$sid,$cid]);}
   $db->commit();
  } elseif ($action==='submit_sheet') {
   needRole('student');$sheet=integer($body['sheet_id']??null);
   $me=userRow($db,$sid);
   if($me['fees']!=='active')fail('أكمل دفع المصاريف أولاً',403);
   $link=trim((string)($body['link']??''));$note=trim((string)($body['note']??''));$file=trim((string)($body['file_path']??''));
   if($link!==''&&!filter_var($link,FILTER_VALIDATE_URL))fail('رابط الحل غير صحيح');
   if($file!==''&&!preg_match('~^uploads/[0-9a-f]{32}\.(pdf|doc|docx|ppt|pptx|zip|png|jpg|jpeg|txt)$~',$file))fail('مسار الملف غير صحيح');
   if(strlen($link)>300||mb_strlen($note)>1000)fail('البيانات أطول من المسموح');
   if($link===''&&$note===''&&$file==='')fail('أضف رابط الحل أو وصفه');
   $q=$db->prepare('SELECT s.id,c.department,s.due_date FROM sheets s JOIN courses c ON c.id=s.course_id WHERE s.id=?');$q->execute([$sheet]);$row=$q->fetch();
   if(!$row)fail('الشيت غير موجود',404);
   if($row['department']!==($me['department']??''))fail('هذا الشيت ليس من شعبك',403);
   if($row['due_date']<date('Y-m-d'))fail('انتهى موعد التسليم',409);
   $db->prepare('INSERT INTO submissions(sheet_id,student_id,link,note,file_path) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE link=VALUES(link),note=VALUES(note),file_path=VALUES(file_path),submitted_at=CURRENT_TIMESTAMP')
      ->execute([$sheet,$sid,$link!==''?$link:null,$note!==''?$note:null,$file!==''?$file:null]);
  } elseif ($action==='add_student') {
   needRole('admin');$name=trim((string)($body['name']??''));$number=trim((string)($body['student_number']??''));$email=strtolower(trim((string)($body['email']??'')));$password=(string)($body['password']??'');$dept=department($body['department']??'');
   if(mb_strlen($name)<3||mb_strlen($name)>100||!preg_match('/^[0-9]{10}$/D',$number)||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>150)fail('راجع الاسم والرقم الجامعي والبريد');
   if($password==='')$password=$number;
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور من ٦ إلى ٢٥٦ حرفاً');
   $db->prepare("INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES (?,?,?,?,?,'student',?,'active')")
      ->execute([makeUsername($name,$number),$number,$name,$email,password_hash($password,PASSWORD_DEFAULT),$dept]);
  } elseif ($action==='confirm_fees') {
   needRole('admin');$student=integer($body['student_id']??null);
   $q=$db->prepare("SELECT fees FROM users WHERE id=? AND role='student'");$q->execute([$student]);
   if($q->fetchColumn()===false)fail('الطالب غير موجود',404);
   $db->prepare("UPDATE users SET fees='paid' WHERE id=? AND role='student'")->execute([$student]);
  } elseif ($action==='set_password') {
   needRole('admin');$student=integer($body['student_id']??null);$password=(string)($body['password']??'');
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور من ٦ إلى ٢٥٦ حرفاً');
   $q=$db->prepare("SELECT role FROM users WHERE id=?");$q->execute([$student]);if($q->fetchColumn()!=='student')fail('الطالب غير موجود',404);
   $db->prepare("UPDATE users SET password_hash=? WHERE id=? AND role='student'")->execute([password_hash($password,PASSWORD_DEFAULT),$student]);
  } elseif ($action==='delete_student') {
   needRole('admin');$student=integer($body['student_id']??null);
   $q=$db->prepare("SELECT role FROM users WHERE id=?");$q->execute([$student]);$role=$q->fetchColumn();
   if($role!=='student')fail('لا يمكن حذف هذا الحساب',404);
   $db->prepare("DELETE FROM users WHERE id=? AND role='student'")->execute([$student]);
  } elseif ($action==='assign_course') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   $q=$db->prepare("SELECT role FROM users WHERE id=?");$q->execute([$student]);if($q->fetchColumn()!=='student')fail('الطالب غير موجود',404);
   $q=$db->prepare('SELECT department,active FROM courses WHERE id=?');$q->execute([$cid]);$cr=$q->fetch();if(!$cr)fail('المقرر غير موجود',404);
   $q=$db->prepare('SELECT department FROM users WHERE id=?');$q->execute([$student]);if($q->fetchColumn()!==$cr['department'])fail('المقرر ليس من شعبة الطالب',409);
   if(!(int)$cr['active'])fail('هذا المقرر موقوف حالياً',409);
   if(activeLoad($db,$student)>=MAX_ACTIVE_COURSES)fail('الطالب مسجل بالفعل في '.MAX_ACTIVE_COURSES.' مقررات، وهذا هو الحد الأقصى',409);
   $missing=missingPrereqs($db,$cid,passedCourses($db,$student));if($missing)fail('الطالب لم ينجح في متطلب المقرر: '.implode(' و ',array_map(fn($m)=>$m['arabic'],$missing)),409);
   $db->prepare('INSERT IGNORE INTO registrations(student_id,course_id) VALUES (?,?)')->execute([$student,$cid]);
  } elseif ($action==='remove_registration') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$student]);
   $q=$db->prepare('SELECT 1 FROM registrations WHERE student_id=? AND course_id=?');$q->execute([$student,$cid]);if(!$q->fetch())fail('الطالب غير مسجل بهذا المقرر',404);
   $q=$db->prepare('SELECT 1 FROM grades WHERE student_id=? AND course_id=?');$q->execute([$student,$cid]);if($q->fetch())fail('للطالب نتيجة مسجلة في هذا المقرر، لا يمكن إزالة تسجيله',409);
   $db->prepare('DELETE FROM registrations WHERE student_id=? AND course_id=?')->execute([$student,$cid]);$db->commit();
  } elseif ($action==='set_course_active') {
   needRole('admin');$cid=integer($body['course_id']??null);$on=($body['active']??false)===true;
   $db->beginTransaction();$q=$db->prepare('SELECT id,active FROM courses WHERE id=? FOR UPDATE');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   if($on){
    $q=$db->prepare('SELECT c.arabic FROM prerequisites p JOIN courses c ON c.id=p.prereq_id WHERE p.course_id=? AND c.active=0');$q->execute([$cid]);$off=$q->fetchAll(PDO::FETCH_COLUMN);
    if($off)fail('فعّل المتطلب السابق أولاً: '.implode(' و ',$off),409);
    $db->prepare('UPDATE courses SET active=1 WHERE id=?')->execute([$cid]);
   }else{
    $q=$db->prepare('SELECT c.arabic FROM prerequisites p JOIN courses c ON c.id=p.course_id WHERE p.prereq_id=? AND c.active=1');$q->execute([$cid]);$deps=$q->fetchAll(PDO::FETCH_COLUMN);
    if($deps)fail('لا يمكن إيقاف المقرر لأن مقررات تعتمد عليه: '.implode(' و ',$deps).'. أوقفها أو غيّر متطلباتها أولاً',409);
    $db->prepare('UPDATE courses SET active=0 WHERE id=?')->execute([$cid]);
    $db->prepare('DELETE r FROM registrations r WHERE r.course_id=? AND NOT EXISTS (SELECT 1 FROM grades g WHERE g.student_id=r.student_id AND g.course_id=r.course_id)')->execute([$cid]);
   }
   $db->commit();
  } elseif ($action==='delete_course') {
   needRole('admin');$cid=integer($body['course_id']??null);
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM courses WHERE id=? FOR UPDATE');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   $q=$db->prepare('SELECT c.arabic FROM prerequisites p JOIN courses c ON c.id=p.course_id WHERE p.prereq_id=?');$q->execute([$cid]);$deps=$q->fetchAll(PDO::FETCH_COLUMN);
   if($deps)fail('لا يمكن حذف المقرر لأن مقررات تعتمد عليه: '.implode(' و ',$deps),409);
   $q=$db->prepare('SELECT 1 FROM grades WHERE course_id=? LIMIT 1');$q->execute([$cid]);if($q->fetch())fail('للمقرر نتائج مسجلة. استخدم الإيقاف بدل الحذف حتى لا تضيع النتائج',409);
   $db->prepare('DELETE FROM courses WHERE id=?')->execute([$cid]);$db->commit();
  } elseif ($action==='create_sheet') {
   needRole('admin');$cid=integer($body['course_id']??null);
   $title=trim((string)($body['title']??''));$desc=trim((string)($body['description']??''));$link=trim((string)($body['link']??''));$due=trim((string)($body['due_date']??''));$file=trim((string)($body['file_path']??''));
   if(mb_strlen($title)<3||mb_strlen($title)>120)fail('عنوان الشيت من ٣ إلى ١٢٠ حرفاً');
   if(mb_strlen($desc)>1000)fail('الوصف أطول من المسموح');
   if($link!==''&&!filter_var($link,FILTER_VALIDATE_URL))fail('رابط المرفق غير صحيح');
   if($file!==''&&!preg_match('~^uploads/[0-9a-f]{32}\.(pdf|doc|docx|ppt|pptx|zip|png|jpg|jpeg|txt)$~',$file))fail('مسار الملف غير صحيح');
   if(strlen($link)>300)fail('الرابط أطول من المسموح');
   $d=DateTime::createFromFormat('Y-m-d',$due);if(!$d||$d->format('Y-m-d')!==$due)fail('تاريخ التسليم غير صحيح');
   $q=$db->prepare('SELECT id FROM courses WHERE id=?');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   $db->prepare('INSERT INTO sheets(course_id,title,description,link,file_path,due_date) VALUES (?,?,?,?,?,?)')
      ->execute([$cid,$title,$desc!==''?$desc:null,$link!==''?$link:null,$file!==''?$file:null,$due]);
  } elseif ($action==='delete_sheet') {
   needRole('admin');$sheet=integer($body['sheet_id']??null);
   $db->prepare('DELETE FROM sheets WHERE id=?')->execute([$sheet]);
  } elseif ($action==='save_grade') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   if (!isset($body['coursework'],$body['final_exam'])||!is_numeric($body['coursework'])||!is_numeric($body['final_exam']))fail('أدخل الدرجات كأرقام');
   $cw=(float)$body['coursework'];$fe=(float)$body['final_exam'];
   if($cw<0||$cw>30||$fe<0||$fe>70||round($cw*10)!=$cw*10||round($fe*10)!=$fe*10)fail('أعمال السنة من ٠ إلى ٣٠ والنهائي من ٠ إلى ٧٠، بمنزلة عشرية واحدة');
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$student]);
   $q=$db->prepare('SELECT student_id FROM registrations WHERE student_id=? AND course_id=?');$q->execute([$student,$cid]);if(!$q->fetch())fail('الطالب غير مسجل بالمقرر',409);
   $db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE coursework=VALUES(coursework),final_exam=VALUES(final_exam),published=VALUES(published)')->execute([$student,$cid,$cw,$fe,($body['published']??false)===true?1:0]);$db->commit();
  } else fail('عملية غير موجودة',404);
 }
 $user=$_SESSION['user']??null;
 if(!$user)out(['user'=>null,'csrf'=>$_SESSION['csrf']]);
 $id=(int)$user['id'];
 $user=userRow($db,$id);$_SESSION['user']=$user;
 $admin=$user['role']==='admin';
 $academic=(int)$cfg['academic_year'];
 if($admin){$courses=$db->query('SELECT * FROM courses ORDER BY department,id')->fetchAll();}
 else{$q=$db->prepare('SELECT * FROM courses WHERE department=? AND active=1 ORDER BY id');$q->execute([$user['department']]);$courses=$q->fetchAll();}
 $preMap=[];foreach($db->query('SELECT course_id,prereq_id FROM prerequisites ORDER BY prereq_id') as $pr)$preMap[(int)$pr['course_id']][]=(int)$pr['prereq_id'];
 foreach($courses as &$c){$c['id']=(int)$c['id'];$c['hours']=(int)$c['hours'];$c['year']=(int)$c['year'];$c['active']=(bool)$c['active'];$c['prereqs']=$preMap[$c['id']]??[];}unset($c);
 if(!$admin){$user['year']=studentYear($user,$academic);$user['programme_years']=PROGRAMME[$user['department']]??0;}
 $passedIds=$admin?[]:passedCourses($db,$id);
 $regs=$db->prepare('SELECT r.student_id,r.course_id FROM registrations r JOIN courses c ON c.id=r.course_id AND c.active=1'.($admin?'':' WHERE r.student_id=?'));$regs->execute($admin?[]:[$id]);$regRows=$regs->fetchAll();
 foreach($regRows as &$r){$r['student_id']=(int)$r['student_id'];$r['course_id']=(int)$r['course_id'];}unset($r);
 $grades=$db->prepare('SELECT g.student_id,g.course_id,g.coursework,g.final_exam,g.published FROM grades g JOIN courses c ON c.id=g.course_id AND c.active=1'.($admin?'':' WHERE g.student_id=? AND g.published=1'));$grades->execute($admin?[]:[$id]);$gs=$grades->fetchAll();
 foreach($gs as &$g){$g['published']=(bool)$g['published'];$g['student_id']=(int)$g['student_id'];$g['course_id']=(int)$g['course_id'];}unset($g);
 $students=$admin?$db->query("SELECT id,username,student_number,name,email,department,fees FROM users WHERE role='student' ORDER BY student_number")->fetchAll():[];
 foreach($students as &$s){$s['id']=(int)$s['id'];$s['year']=studentYear($s,$academic);$s['programme_years']=PROGRAMME[$s['department']]??0;}unset($s);
 if($admin){
  $sheets=$db->query('SELECT s.id,s.course_id,s.title,s.description,s.link,s.file_path,s.due_date FROM sheets s JOIN courses c ON c.id=s.course_id WHERE c.active=1 ORDER BY s.due_date,s.id')->fetchAll();
  $subs=$db->query('SELECT id,sheet_id,student_id,link,note,file_path,submitted_at FROM submissions ORDER BY submitted_at DESC')->fetchAll();
 }else{
  $shq=$db->prepare('SELECT s.id,s.course_id,s.title,s.description,s.link,s.file_path,s.due_date FROM sheets s JOIN courses c ON c.id=s.course_id WHERE c.department=? AND c.active=1 ORDER BY s.due_date,s.id');
  $shq->execute([$user['department']]);$sheets=$shq->fetchAll();
  $sbq=$db->prepare('SELECT id,sheet_id,student_id,link,note,file_path,submitted_at FROM submissions WHERE student_id=?');$sbq->execute([$id]);$subs=$sbq->fetchAll();
 }
 foreach($sheets as &$sh){$sh['id']=(int)$sh['id'];$sh['course_id']=(int)$sh['course_id'];}unset($sh);
 foreach($subs as &$sb){$sb['id']=(int)$sb['id'];$sb['sheet_id']=(int)$sb['sheet_id'];$sb['student_id']=(int)$sb['student_id'];}unset($sb);
 out(['user'=>$user,'csrf'=>$_SESSION['csrf'],'programmes'=>PROGRAMME,'max_courses'=>MAX_ACTIVE_COURSES,'passed'=>$passedIds,'courses'=>$courses,'students'=>$students,'registrations'=>$regRows,'grades'=>$gs,'sheets'=>$sheets,'submissions'=>$subs]);
} catch (PDOException $e) {
 if(isset($db)&&$db->inTransaction())$db->rollBack();
 if($e->getCode()==='23000')fail('الرقم أو البريد أو التسجيل موجود بالفعل',409);
 error_log('CHI database error: '.$e->getCode());fail('تعذّر الاتصال بقاعدة البيانات أو إكمال العملية. راجع الإعداد المحلي',503);
} catch (Throwable $e) { error_log('CHI application error');fail('حدث خطأ في الخادم',500); }
