<?php
declare(strict_types=1);
date_default_timezone_set('Africa/Cairo');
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
function needAdmin(): void { if (($_SESSION['user']['role']??'')!=='admin') fail('غير مصرح بهذه العملية',403); }
function isDoctor(): bool { return ($_SESSION['user']['role']??'')==='admin' && ($_SESSION['user']['admin_role']??'')==='doctor'; }
// Set which courses a doctor holds: every course in $ids points at him, and any course
// he held before that is not in the list goes back to unassigned. One transaction, so a
// doctor never loses his courses because half the update failed.
function assignCourses(PDO $db, int $doctorId, array $ids): void {
 $ids=array_values(array_unique(array_filter(array_map('intval',$ids),fn($v)=>$v>0)));
 $db->beginTransaction();
 $db->prepare('UPDATE courses SET doctor_id=NULL WHERE doctor_id=?')->execute([$doctorId]);
 if($ids){$in=implode(',',array_fill(0,count($ids),'?'));$db->prepare("UPDATE courses SET doctor_id=? WHERE id IN ($in)")->execute(array_merge([$doctorId],$ids));}
 $db->commit();
}
function needDoctor(): void { needAdmin(); if(!isDoctor())fail('هذه العملية للدكتور فقط',403); }
// Reviewing admission requests is limited to one named account (config: applications_reviewer),
// across all departments, because that account is the central reviewer.
function isApplicationsReviewer(): bool { global $cfg; $u=$_SESSION['user']??null; return is_array($u)&&($u['role']??'')==='admin'&&($u['username']??'')===(string)($cfg['applications_reviewer']??'admin.d'); }
function needApplicationsReviewer(): void { if(!isApplicationsReviewer())fail('مراجعة طلبات الالتحاق لحساب '.($GLOBALS['cfg']['applications_reviewer']??'admin.d').' فقط',403); }
function adminDept(): ?string { $d=$_SESSION['user']['department']??null; return ($d===null||$d==='')?null:$d; }
function myCourseIds(PDO $db): array {
 static $cache=null; if($cache!==null)return $cache;
 $u=$_SESSION['user']??[]; $cache=[];
 if(($u['role']??'')!=='admin')return $cache;
 if(($u['admin_role']??'')==='doctor'){$q=$db->prepare('SELECT id FROM courses WHERE doctor_id=?');$q->execute([(int)$u['id']]);}
 else{$q=$db->prepare('SELECT id FROM courses WHERE ta_id=?');$q->execute([(int)$u['id']]);}
 $cache=array_map('intval',$q->fetchAll(PDO::FETCH_COLUMN));return $cache;
}
function requireCourseAccess(PDO $db,int $cid): void { if(!in_array($cid,myCourseIds($db),true))fail('هذا المقرر ليس من مقرراتك',403); }
function inMyDept(array $row): bool { $d=adminDept(); return $d===null||($row['department']??null)===$d; }
function myTas(PDO $db): array { $d=adminDept(); if($d===null)return []; $q=$db->prepare("SELECT id,name FROM users WHERE role='admin' AND admin_role='ta' AND active=1 AND department=? ORDER BY name");$q->execute([$d]);return $q->fetchAll(); }
function pdfPath(mixed $v): string { $p=trim((string)$v); if($p==='')return ''; if(!preg_match('~^uploads/[0-9a-f]{32}\.pdf$~',$p))fail('مسار الملف غير صحيح'); return $p; }
function integer(mixed $v): int { if (filter_var($v,FILTER_VALIDATE_INT)===false || (int)$v<1) fail('معرّف غير صالح'); return (int)$v; }
function department(mixed $v): string { $d=(string)$v; if(!in_array($d,['cs','mgmt','eng'],true)) fail('اختر الشعبة'); return $d; }
function makeUsername(string $name,string $number): string { return mb_strtoupper(mb_substr(trim($name),0,1,'UTF-8'),'UTF-8').'.'.$number; }
const PROGRAMME=['cs'=>4,'mgmt'=>4,'eng'=>5];
const PASS_MARK=50;
const MAX_ACTIVE_COURSES=5;
function studentYear(array $u,int $academic): int { $y=$academic-(int)substr((string)($u['student_number']??'0000'),0,4)+1; return max(0,$y); }
function passedCourses(PDO $db,int $sid): array { $q=$db->prepare('SELECT g.course_id FROM grades g JOIN courses c ON c.id=g.course_id AND c.active=1 WHERE g.student_id=? AND g.published=1 AND g.coursework+g.final_exam>=?');$q->execute([$sid,PASS_MARK]);return array_map('intval',$q->fetchAll(PDO::FETCH_COLUMN)); }
function activeLoad(PDO $db,int $sid): int { $q=$db->prepare('SELECT COUNT(*) FROM registrations r JOIN courses c ON c.id=r.course_id AND c.active=1 LEFT JOIN grades g ON g.student_id=r.student_id AND g.course_id=r.course_id AND g.published=1 AND g.updated_at>=r.registered_at WHERE r.student_id=? AND g.student_id IS NULL');$q->execute([$sid]);return (int)$q->fetchColumn(); }
function currentReg(PDO $db,int $sid,int $cid): ?bool { $q=$db->prepare('SELECT NOT EXISTS (SELECT 1 FROM grades g WHERE g.student_id=r.student_id AND g.course_id=r.course_id AND g.published=1 AND g.updated_at>=r.registered_at) FROM registrations r WHERE r.student_id=? AND r.course_id=?');$q->execute([$sid,$cid]);$v=$q->fetchColumn();return $v===false?null:(bool)(int)$v; }
function rejectIfPassed(PDO $db,int $sid,int $cid,bool $admin=false): void { if(in_array($cid,passedCourses($db,$sid),true))fail($admin?'الطالب ناجح في هذا المقرر بالفعل ولا يمكن تسجيله مرة ثانية':'أنت ناجح في هذا المقرر بالفعل ولا يمكن تسجيله مرة ثانية',409); }
function enrol(PDO $db,int $sid,int $cid,bool $admin=false): void { $cur=currentReg($db,$sid,$cid);if($cur===true)fail($admin?'الطالب مسجل في هذا المقرر بالفعل':'أنت مسجل في هذا المقرر بالفعل',409);if($cur===false)$db->prepare('UPDATE registrations SET registered_at=NOW() WHERE student_id=? AND course_id=?')->execute([$sid,$cid]);else $db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)')->execute([$sid,$cid]); }
function limitMessage(): string { return 'ممنوع التسجيل: وصلت للحد الأقصى '.MAX_ACTIVE_COURSES.' مقررات في نفس الوقت. احذف مقرراً قبل تسجيل غيره'; }
function missingPrereqs(PDO $db,int $cid,array $passed): array { $q=$db->prepare('SELECT c.id,c.code,c.arabic FROM prerequisites p JOIN courses c ON c.id=p.prereq_id WHERE p.course_id=?');$q->execute([$cid]);return array_values(array_filter($q->fetchAll(),fn($r)=>!in_array((int)$r['id'],$passed,true))); }
function missingMessage(array $missing): string { return 'ممنوع التسجيل: لازم تنجح في '.implode(' و ',array_map(fn($m)=>$m['arabic'].' ('.$m['code'].')',$missing)).' الأول'; }
// GPA: the 4.00 scale, weighted by each course's credit hours, over published grades only.
// A student with no published grade has no GPA at all (null), never a zero.
function gradePoints(float $total): float {
 if($total>=90)return 4.0; if($total>=85)return 3.7; if($total>=80)return 3.3;
 if($total>=75)return 3.0; if($total>=70)return 2.7; if($total>=65)return 2.3;
 if($total>=60)return 2.0; if($total>=55)return 1.5; if($total>=50)return 1.0; return 0.0;
}
function gpaMap(PDO $db,array $ids): array {
 $ids=array_values(array_unique(array_filter(array_map('intval',$ids),fn($v)=>$v>0)));
 if(!$ids)return [];
 $rows=$db->query("SELECT g.student_id,g.coursework,g.final_exam,c.hours FROM grades g JOIN courses c ON c.id=g.course_id WHERE g.published=1 AND g.student_id IN (".implode(',',$ids).")")->fetchAll();
 $weighted=[];$hours=[];
 foreach($rows as $r){
  $sid=(int)$r['student_id'];$h=(float)$r['hours'];if($h<=0)continue;
  $total=(float)$r['coursework']+(float)$r['final_exam'];
  $weighted[$sid]=($weighted[$sid]??0)+gradePoints($total)*$h;
  $hours[$sid]=($hours[$sid]??0)+$h;
 }
 $out=[];
 foreach($weighted as $sid=>$w){$out[$sid]=$hours[$sid]>0?round($w/$hours[$sid],2):null;}
 return $out;
}
function userRow(PDO $db,int $id): array { $q=$db->prepare('SELECT id,username,student_number,name,email,role,admin_role,department,fees,active FROM users WHERE id=?');$q->execute([$id]);$r=$q->fetch();if(!$r)fail('الحساب غير موجود',404);$r['id']=(int)$r['id'];return $r; }
try {
 $cfg=require __DIR__.'/config.php';
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
 $db->exec("SET time_zone='".date('P')."'");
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
  $q=$db->prepare('SELECT id,username,student_number,name,email,password_hash,role,admin_role,department,fees,active FROM users WHERE username=? OR student_number=? OR email=? LIMIT 1');
  $q->execute([$identity,$identity,strtolower($identity)]);$u=$q->fetch();
  if (!$u || !password_verify($password,$u['password_hash'])) { usleep(200000); fail('بيانات الدخول غير صحيحة',401); }
  if (!(int)($u['active']??1)) fail('هذا الحساب موقوف. راجع الدكتور',403);
  unset($u['password_hash']);$u['id']=(int)$u['id'];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));$_SESSION['user']=$u;
  $db->prepare('DELETE FROM login_attempts WHERE address_hash=?')->execute([$ip]);
 } elseif ($action==='signup') {
  // Public self-signup is closed. A student account is only created from an approved application,
  // after the university issues the number and the applicant sets their own password.
  fail('إنشاء الحساب الذاتي متوقف. التقديم من خلال طلب التحاق معتمد فقط',403);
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
    rejectIfPassed($db,$sid,$cid);
    if(activeLoad($db,$sid)>=MAX_ACTIVE_COURSES)fail(limitMessage(),409);
    $missing=missingPrereqs($db,$cid,passedCourses($db,$sid));
    if($missing)fail(missingMessage($missing),409);
    enrol($db,$sid,$cid);}
   else{$cur=currentReg($db,$sid,$cid);if($cur===null)fail('أنت غير مسجل في هذا المقرر',404);if($cur===false)fail('لا يمكن حذف مقرر له نتيجة منشورة',409);$db->prepare('DELETE FROM registrations WHERE student_id=? AND course_id=?')->execute([$sid,$cid]);}
   $db->commit();
  } elseif ($action==='submit_sheet') {
   needRole('student');$sheet=integer($body['sheet_id']??null);
   $me=userRow($db,$sid);
   if($me['fees']!=='active')fail('أكمل دفع المصاريف أولاً',403);
   $note=trim((string)($body['note']??''));$file=pdfPath($body['file_path']??'');
   if($file==='')fail('ارفع ملف الحل بصيغة PDF');
   if(mb_strlen($note)>1000)fail('البيانات أطول من المسموح');
   $q=$db->prepare('SELECT s.id,c.department,s.due_date FROM sheets s JOIN courses c ON c.id=s.course_id WHERE s.id=?');$q->execute([$sheet]);$row=$q->fetch();
   if(!$row)fail('الشيت غير موجود',404);
   if($row['department']!==($me['department']??''))fail('هذا الشيت ليس من شعبك',403);
   if($row['due_date']<date('Y-m-d'))fail('انتهى موعد التسليم',409);
   $db->prepare('INSERT INTO submissions(sheet_id,student_id,note,file_path) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE note=VALUES(note),file_path=VALUES(file_path),submitted_at=CURRENT_TIMESTAMP')
      ->execute([$sheet,$sid,$note!==''?$note:null,$file]);
  } elseif ($action==='add_student') {
   needRole('admin');$name=trim((string)($body['name']??''));$number=trim((string)($body['student_number']??''));$email=strtolower(trim((string)($body['email']??'')));$password=(string)($body['password']??'');$dept=department($body['department']??'');
   if(mb_strlen($name)<3||mb_strlen($name)>100||!preg_match('/^[0-9]{10}$/D',$number)||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>150)fail('راجع الاسم والرقم الجامعي والبريد');
   if($password==='')$password=$number;
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور من ٦ إلى ٢٥٦ حرفاً');
   if(!inMyDept(['department'=>$dept]))fail('يمكنك إضافة طلاب شعبتك فقط',403);
   $db->prepare("INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES (?,?,?,?,?,'student',?,'active')")
      ->execute([makeUsername($name,$number),$number,$name,$email,password_hash($password,PASSWORD_DEFAULT),$dept]);
  } elseif ($action==='confirm_fees') {
   // Fee confirmation belongs to the named reviewer account only; no other admin may touch it.
   needApplicationsReviewer();$student=integer($body['student_id']??null);
   $q=$db->prepare("SELECT fees,department FROM users WHERE id=? AND role='student'");$q->execute([$student]);$srow=$q->fetch();
   if(!$srow)fail('الطالب غير موجود',404);
   $db->prepare("UPDATE users SET fees='paid' WHERE id=? AND role='student'")->execute([$student]);
  } elseif ($action==='set_password') {
   needRole('admin');$student=integer($body['student_id']??null);$password=(string)($body['password']??'');
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور من ٦ إلى ٢٥٦ حرفاً');
   $q=$db->prepare("SELECT role,department FROM users WHERE id=?");$q->execute([$student]);$srow=$q->fetch();if(!$srow||$srow['role']!=='student')fail('الطالب غير موجود',404);
   if(!inMyDept($srow))fail('هذا الطالب ليس من شعبتك',403);
   $db->prepare("UPDATE users SET password_hash=? WHERE id=? AND role='student'")->execute([password_hash($password,PASSWORD_DEFAULT),$student]);
  } elseif ($action==='delete_student') {
   needDoctor();$student=integer($body['student_id']??null);
   $q=$db->prepare("SELECT role,department FROM users WHERE id=?");$q->execute([$student]);$srow=$q->fetch();
   if(!$srow||$srow['role']!=='student')fail('لا يمكن حذف هذا الحساب',404);
   if(!inMyDept($srow))fail('هذا الطالب ليس من شعبتك',403);
   $db->prepare("DELETE FROM users WHERE id=? AND role='student'")->execute([$student]);
  } elseif ($action==='assign_course') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   $q=$db->prepare("SELECT role FROM users WHERE id=?");$q->execute([$student]);if($q->fetchColumn()!=='student')fail('الطالب غير موجود',404);
   $q=$db->prepare('SELECT department,active FROM courses WHERE id=?');$q->execute([$cid]);$cr=$q->fetch();if(!$cr)fail('المقرر غير موجود',404);
   $q=$db->prepare('SELECT department FROM users WHERE id=?');$q->execute([$student]);if($q->fetchColumn()!==$cr['department'])fail('المقرر ليس من شعبة الطالب',409);
   if(!(int)$cr['active'])fail('هذا المقرر موقوف حالياً',409);
   rejectIfPassed($db,$student,$cid,true);
   if(activeLoad($db,$student)>=MAX_ACTIVE_COURSES)fail('الطالب مسجل بالفعل في '.MAX_ACTIVE_COURSES.' مقررات، وهذا هو الحد الأقصى',409);
   $missing=missingPrereqs($db,$cid,passedCourses($db,$student));if($missing)fail('الطالب لم ينجح في متطلب المقرر: '.implode(' و ',array_map(fn($m)=>$m['arabic'],$missing)),409);
   enrol($db,$student,$cid,true);
  } elseif ($action==='remove_registration') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$student]);
   $q=$db->prepare('SELECT 1 FROM registrations WHERE student_id=? AND course_id=?');$q->execute([$student,$cid]);if(!$q->fetch())fail('الطالب غير مسجل بهذا المقرر',404);
   if(currentReg($db,$student,$cid)===false)fail('للطالب نتيجة منشورة في هذا المقرر، لا يمكن إزالة تسجيله',409);
   $db->prepare('DELETE FROM registrations WHERE student_id=? AND course_id=?')->execute([$student,$cid]);$db->commit();
  } elseif ($action==='set_course_active') {
   needDoctor();$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);$on=($body['active']??false)===true;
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
   needDoctor();$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM courses WHERE id=? FOR UPDATE');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   $q=$db->prepare('SELECT c.arabic FROM prerequisites p JOIN courses c ON c.id=p.course_id WHERE p.prereq_id=?');$q->execute([$cid]);$deps=$q->fetchAll(PDO::FETCH_COLUMN);
   if($deps)fail('لا يمكن حذف المقرر لأن مقررات تعتمد عليه: '.implode(' و ',$deps),409);
   $q=$db->prepare('SELECT 1 FROM grades WHERE course_id=? LIMIT 1');$q->execute([$cid]);if($q->fetch())fail('للمقرر نتائج مسجلة. استخدم الإيقاف بدل الحذف حتى لا تضيع النتائج',409);
   $db->prepare('DELETE FROM courses WHERE id=?')->execute([$cid]);$db->commit();
  } elseif ($action==='set_course_ta') {
   needDoctor();$cid=integer($body['course_id']??null);requireCourseAccess($db,$cid);
   $ta=($body['ta_id']??null)===null||$body['ta_id']===''?0:integer($body['ta_id']);
   if($ta){$q=$db->prepare("SELECT department FROM users WHERE id=? AND role='admin' AND admin_role='ta'");$q->execute([$ta]);$td=$q->fetchColumn();if($td===false)fail('المعيد غير موجود',404);if($td!==adminDept())fail('المعيد لازم يكون من نفس الشعبة',409);}
   $db->prepare('UPDATE courses SET ta_id=? WHERE id=?')->execute([$ta?:null,$cid]);
  } elseif ($action==='add_schedule') {
   needAdmin();$cid=integer($body['course_id']??null);requireCourseAccess($db,$cid);
   $kind=(string)($body['kind']??'');if(!in_array($kind,['lecture','section'],true))fail('اختر نوع الموعد');
   if($kind==='lecture'&&!isDoctor())fail('محاضرات المقرر يضيفها الدكتور',403);
   $day=(int)($body['day_of_week']??-1);if($day<0||$day>6)fail('اختر اليوم');
   $st=trim((string)($body['start_time']??''));$en=trim((string)($body['end_time']??''));
   foreach([$st,$en] as $t){if(!preg_match('/^([01][0-9]|2[0-3]):[0-5][0-9]$/',$t))fail('الوقت بصيغة ٢٤ ساعة مثل 10:30');}
   if($en<=$st)fail('وقت النهاية لازم يكون بعد البداية');
   $place=trim((string)($body['place']??''));if(mb_strlen($place)<2||mb_strlen($place)>80)fail('اكتب مكان الموعد');
   if($kind==='lecture'){$holder=(int)$sid;}
   else{if(!isDoctor()){$holder=(int)$sid;}else{$q=$db->prepare('SELECT ta_id FROM courses WHERE id=?');$q->execute([$cid]);$holder=(int)$q->fetchColumn();}}
   if(!$holder)fail('حدّد معيد المقرر أولاً',409);
   $q=$db->prepare('SELECT 1 FROM schedules WHERE holder_id=? AND day_of_week=? AND kind=? AND start_time<? AND end_time>?');
   $q->execute([$holder,$day,$kind,$en.':00',$st.':00']);if($q->fetch())fail('عند صاحب الموعد تعارض في نفس اليوم والوقت',409);
   $db->prepare('INSERT INTO schedules(course_id,kind,day_of_week,start_time,end_time,place,holder_id) VALUES (?,?,?,?,?,?,?)')->execute([$cid,$kind,$day,$st.':00',$en.':00',$place,$holder]);
  } elseif ($action==='update_schedule') {
   needAdmin();$schedId=integer($body['schedule_id']??null);
   $q=$db->prepare('SELECT course_id,kind,holder_id FROM schedules WHERE id=?');$q->execute([$schedId]);$row=$q->fetch();if(!$row)fail('الموعد غير موجود',404);
   requireCourseAccess($db,(int)$row['course_id']);
   if(!isDoctor()&&((int)$row['holder_id']!==(int)$sid||$row['kind']!=='section'))fail('تقدر تعدّل مواعيد السكشن بتاعتك فقط',403);
   $day=(int)($body['day_of_week']??-1);if($day<0||$day>6)fail('اختر اليوم');
   $st=trim((string)($body['start_time']??''));$en=trim((string)($body['end_time']??''));
   foreach([$st,$en] as $t){if(!preg_match('/^([01][0-9]|2[0-3]):[0-5][0-9]$/',$t))fail('الوقت بصيغة ٢٤ ساعة مثل 10:30');}
   if($en<=$st)fail('وقت النهاية لازم يكون بعد البداية');
   $place=trim((string)($body['place']??''));if(mb_strlen($place)<2||mb_strlen($place)>80)fail('اكتب مكان الموعد');
   $q=$db->prepare('SELECT 1 FROM schedules WHERE holder_id=? AND day_of_week=? AND kind=? AND start_time<? AND end_time>? AND id<>?');
   $q->execute([(int)$row['holder_id'],$day,$row['kind'],$en.':00',$st.':00',$schedId]);if($q->fetch())fail('عند صاحب الموعد تعارض في نفس اليوم والوقت',409);
   $db->prepare('UPDATE schedules SET day_of_week=?,start_time=?,end_time=?,place=? WHERE id=?')->execute([$day,$st.':00',$en.':00',$place,$schedId]);
  } elseif ($action==='delete_schedule') {
   needAdmin();$schedId=integer($body['schedule_id']??null);
   $q=$db->prepare('SELECT course_id,kind,holder_id FROM schedules WHERE id=?');$q->execute([$schedId]);$row=$q->fetch();if(!$row)fail('الموعد غير موجود',404);
   requireCourseAccess($db,(int)$row['course_id']);
   if(!isDoctor()&&((int)$row['holder_id']!==(int)$sid||$row['kind']!=='section'))fail('تقدر تحذف مواعيد السكشن بتاعتك فقط',403);
   $db->prepare('DELETE FROM schedules WHERE id=?')->execute([$schedId]);
  } elseif ($action==='create_sheet') {
   needAdmin();$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   $title=trim((string)($body['title']??''));$desc=trim((string)($body['description']??''));$due=trim((string)($body['due_date']??''));$file=pdfPath($body['file_path']??'');
   if(mb_strlen($title)<3||mb_strlen($title)>120)fail('عنوان الشيت من ٣ إلى ١٢٠ حرفاً');
   if(mb_strlen($desc)>1000)fail('الوصف أطول من المسموح');
   $d=DateTime::createFromFormat('Y-m-d',$due);if(!$d||$d->format('Y-m-d')!==$due)fail('تاريخ التسليم غير صحيح');
   $q=$db->prepare('SELECT id FROM courses WHERE id=?');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   $db->prepare('INSERT INTO sheets(course_id,title,description,file_path,due_date,uploaded_by) VALUES (?,?,?,?,?,?)')
      ->execute([$cid,$title,$desc!==''?$desc:null,$file!==''?$file:null,$due,$sid]);
  } elseif ($action==='delete_sheet') {
   needRole('admin');$sheet=integer($body['sheet_id']??null);
   $q=$db->prepare('SELECT course_id FROM sheets WHERE id=?');$q->execute([$sheet]);$sc=$q->fetchColumn();if($sc===false)fail('الشيت غير موجود',404);requireCourseAccess($db,(int)$sc);
   $db->prepare('DELETE FROM sheets WHERE id=?')->execute([$sheet]);
  } elseif ($action==='save_grade') {
   needRole('admin');$student=integer($body['student_id']??null);$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   if (!isset($body['coursework'],$body['final_exam'])||!is_numeric($body['coursework'])||!is_numeric($body['final_exam']))fail('أدخل الدرجات كأرقام');
   $cw=(float)$body['coursework'];$fe=(float)$body['final_exam'];
   if($cw<0||$cw>30||$fe<0||$fe>70||round($cw*10)!=$cw*10||round($fe*10)!=$fe*10)fail('أعمال السنة من ٠ إلى ٣٠ والنهائي من ٠ إلى ٧٠، بمنزلة عشرية واحدة');
   $db->beginTransaction();$q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$student]);
   $q=$db->prepare('SELECT student_id FROM registrations WHERE student_id=? AND course_id=?');$q->execute([$student,$cid]);if(!$q->fetch())fail('الطالب غير مسجل بالمقرر',409);
   $db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE coursework=VALUES(coursework),final_exam=VALUES(final_exam),published=VALUES(published)')->execute([$student,$cid,$cw,$fe,($body['published']??false)===true?1:0]);$db->commit();
  } elseif ($action==='add_course') {
   needAdmin();
   $code=strtoupper(trim((string)($body['code']??'')));$name=trim((string)($body['name']??''));$arabic=trim((string)($body['arabic']??''));
   $hours=integer($body['hours']??null);$year=integer($body['year']??null);$dept=department($body['department']??'');
   $prereqs=is_array($body['prereqs']??null)?array_values(array_unique(array_map('intval',$body['prereqs']))):[];
   if(!preg_match('/^[A-Z]{2}[0-9]{3}$/D',$code))fail('كود المقرر مثل CS101');
   if(mb_strlen($name)<3||mb_strlen($name)>60)fail('اسم المقرر بالإنجليزي من ٣ إلى ٦٠ حرفاً');
   if(mb_strlen($arabic)<2||mb_strlen($arabic)>100)fail('اسم المقرر بالعربي من ٢ إلى ١٠٠ حرف');
   if($hours<1||$hours>6)fail('الساعات من ١ إلى ٦');
   $max=PROGRAMME[$dept]??4;if($year<1||$year>$max)fail('سنة المقرر خارج مدة الشعبة');
   $db->beginTransaction();
   $q=$db->prepare('SELECT id FROM courses WHERE code=?');$q->execute([$code]);if($q->fetch())fail('كود المقرر مستخدم بالفعل',409);
   $next=(int)$db->query('SELECT COALESCE(MAX(id),0)+1 FROM courses')->fetchColumn();
   $icon=mb_substr($code,0,2);
   $owner=isDoctor()?(int)$sid:(isset($body['doctor_id'])?integer($body['doctor_id']):0);
   if($owner<1)fail('اختر الدكتور المسؤول عن المقرر');
   $q=$db->prepare("SELECT department FROM users WHERE id=? AND role='admin' AND admin_role='doctor'");$q->execute([$owner]);$od=$q->fetchColumn();
   if($od===false)fail('الدكتور غير موجود',404);if($od!==$dept)fail('الدكتور لازم يكون من نفس الشعبة',409);
   $db->prepare("INSERT INTO courses(id,code,name,arabic,hours,icon,book,department,year,active,doctor_id) VALUES (?,?,?,?,?,?,'',?,?,1,?)")->execute([$next,$code,$name,$arabic,$hours,$icon,$dept,$year,$owner]);
   $ins=$db->prepare('INSERT INTO prerequisites(course_id,prereq_id) VALUES (?,?)');
   foreach($prereqs as $pid){if($pid<1)continue;$q=$db->prepare('SELECT department FROM courses WHERE id=?');$q->execute([$pid]);$pd=$q->fetchColumn();if($pd===false)fail('المتطلب السابق غير موجود',404);if($pd!==$dept)fail('المتطلب السابق لازم يكون من نفس الشعبة',409);if($pid===$next)fail('لا يمكن أن يكون المقرر متطلباً لنفسه',409);$ins->execute([$next,$pid]);}
   $db->commit();
  } elseif ($action==='set_course_book') {
   needAdmin();$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);$file=pdfPath($body['file_path']??'');$bname=trim((string)($body['book_name']??''));
   if($file==='')fail('ارفع كتاب المقرر بصيغة PDF');
   if(mb_strlen($bname)>120)fail('اسم الكتاب أطول من المسموح');
   $q=$db->prepare('SELECT id FROM courses WHERE id=?');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   $db->prepare('UPDATE courses SET book_file=?,book_name=?,book_uploaded_by=?,book_uploaded_at=NOW() WHERE id=?')->execute([$file,$bname!==''?$bname:null,$sid,$cid]);
  } elseif ($action==='clear_course_book') {
   needAdmin();$cid=integer($body['course_id']??null);
   requireCourseAccess($db,$cid);
   $db->prepare('UPDATE courses SET book_file=NULL,book_name=NULL,book_uploaded_by=NULL,book_uploaded_at=NULL WHERE id=?')->execute([$cid]);
  } elseif ($action==='add_admin') {
   needDoctor();
   $username=strtolower(trim((string)($body['username']??'')));$name=trim((string)($body['name']??''));$ar=(string)($body['admin_role']??'');$password=(string)($body['password']??'');
   $dept=trim((string)($body['department']??''))===''?null:department($body['department']);
   $title=trim((string)($body['title']??''));
   if(!preg_match('/^admin\.[a-z0-9]{1,12}$/D',$username))fail('اسم المستخدم يبدأ بـ admin. ثم حروف إنجليزية أو أرقام');
   if(mb_strlen($name)<3||mb_strlen($name)>100)fail('اسم المسؤول من ٣ إلى ١٠٠ حرف');
   if(!in_array($ar,['doctor','ta'],true))fail('اختر نوع الحساب');
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور ٦ أحرف على الأقل');
   if(mb_strlen($title)>20)fail('اللقب أطول من اللازم');
   $db->prepare("INSERT INTO users(username,student_number,name,email,password_hash,role,admin_role,department,title,fees) VALUES (?,NULL,?,?,?,'admin',?,?,?,'active')")->execute([$username,$name,$username.'@chi.local',password_hash($password,PASSWORD_DEFAULT),$ar,$dept,$title]);
   // A new doctor starts with the courses the administration picked for him.
   $newId=(int)$db->lastInsertId();
   if($ar==='doctor'&&isset($body['course_ids'])&&is_array($body['course_ids'])){assignCourses($db,$newId,$body['course_ids']);}
  } elseif ($action==='update_admin') {
   needDoctor();$uid=integer($body['user_id']??null);$name=trim((string)($body['name']??''));$ar=(string)($body['admin_role']??'');$active=($body['active']??true)===true;
   $dept=trim((string)($body['department']??''))===''?null:department($body['department']);
   if(mb_strlen($name)<3||mb_strlen($name)>100)fail('اسم المسؤول من ٣ إلى ١٠٠ حرف');
   if(!in_array($ar,['doctor','ta'],true))fail('اختر نوع الحساب');
   $q=$db->prepare("SELECT id FROM users WHERE id=? AND role='admin'");$q->execute([$uid]);if(!$q->fetch())fail('الحساب غير موجود',404);
   if($uid===$sid&&(!$active||$ar!=='doctor'))fail('لا يمكنك إيقاف حسابك أو تغيير نوعه',409);
   $title=trim((string)($body['title']??''));if(mb_strlen($title)>20)fail('اللقب أطول من اللازم');
   $db->prepare('UPDATE users SET name=?,title=?,admin_role=?,department=?,active=? WHERE id=?')->execute([$name,$title,$ar,$dept,$active?1:0,$uid]);
  } elseif ($action==='set_doctor_courses') {
   needDoctor();$uid=integer($body['user_id']??null);
   $q=$db->prepare("SELECT id,admin_role FROM users WHERE id=? AND role='admin'");$q->execute([$uid]);$row=$q->fetch();
   if(!$row)fail('الحساب غير موجود',404);
   if($row['admin_role']!=='doctor')fail('المواد بتتحفظ للدكتور بس',409);
   assignCourses($db,$uid,is_array($body['course_ids']??null)?$body['course_ids']:[]);
  } elseif ($action==='set_admin_password') {
   needDoctor();$uid=integer($body['user_id']??null);$password=(string)($body['password']??'');
   if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور ٦ أحرف على الأقل');
   $q=$db->prepare("SELECT id FROM users WHERE id=? AND role='admin'");$q->execute([$uid]);if(!$q->fetch())fail('الحساب غير موجود',404);
   $db->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($password,PASSWORD_DEFAULT),$uid]);
  } elseif ($action==='application_decide') {
   needApplicationsReviewer();$aid=integer($body['id']??null);$decision=(string)($body['decision']??'');
   if(!in_array($decision,['approve','reject'],true))fail('قرار غير صحيح');
   $db->beginTransaction();
   $q=$db->prepare('SELECT id,name,department,status FROM applications WHERE id=? FOR UPDATE');$q->execute([$aid]);$app=$q->fetch();
   if(!$app){$db->rollBack();fail('الطلب غير موجود',404);}
   if($app['status']!=='pending'){$db->rollBack();fail('تم البت في هذا الطلب بالفعل',409);}
   if($decision==='reject'){
    $db->prepare("UPDATE applications SET status='rejected',decided_by=?,decided_at=NOW() WHERE id=?")->execute([$sid,$aid]);
   } else {
    // Student number = current academic year + "9" + the department's code + a running number.
    // The department comes from the applicant's nomination letter, so the new student lands in
    // that department as a first-year student.
    // New admissions get their own series: academic year + "9" + the department code + a 3-digit
    // running number (CS 2026903001, Management 2026904001, Engineering 2026905001). The leading
    // academic year keeps the first-year calculation working, and the "9" keeps these numbers
    // clear of the seeded student numbers.
    $prefix=(string)(int)$cfg['academic_year'];
    $deptCodes=['cs'=>'03','mgmt'=>'04','eng'=>'05'];
    $block=$prefix.'9'.($deptCodes[$app['department']]??'03');
    $q=$db->prepare("SELECT MAX(x) FROM (SELECT MAX(student_number) AS x FROM users WHERE role='student' AND student_number LIKE ? UNION ALL SELECT MAX(student_number) FROM applications WHERE student_number LIKE ?) t");
    $q->execute([$block.'%',$block.'%']);$last=(string)$q->fetchColumn();
    $next=$last!==''?(string)((int)$last+1):$block.'001';
    if(strlen($next)!==10){$db->rollBack();fail('تعذّر إصدار رقم جامعي',409);}
    $username=makeUsername($app['name'],$next);
    $db->prepare("UPDATE applications SET status='approved',student_number=?,username=?,decided_by=?,decided_at=NOW() WHERE id=?")->execute([$next,$username,$sid,$aid]);
   }
   $db->commit();
  } else fail('عملية غير موجودة',404);
 }
 $user=$_SESSION['user']??null;
 if(!$user)out(['user'=>null,'csrf'=>$_SESSION['csrf'],'applications_enabled'=>(bool)($cfg['applications']??false)]);
 $id=(int)$user['id'];
 $chk=$db->prepare('SELECT 1 FROM users WHERE id=?');$chk->execute([$id]);
 if(!$chk->fetchColumn()){
  // The session pointed at an account that no longer exists (for example a deleted test account):
  // drop it and answer as a signed-out visitor instead of erroring out.
  $_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));
  out(['user'=>null,'csrf'=>$_SESSION['csrf'],'applications_enabled'=>(bool)($cfg['applications']??false)]);
 }
 $user=userRow($db,$id);$_SESSION['user']=$user;
 if(($user['role']??'')==='student'){$ownGpa=gpaMap($db,[(int)$user['id']]);$user['gpa']=$ownGpa[(int)$user['id']]??null;}
 $admin=$user['role']==='admin';
 $academic=(int)$cfg['academic_year'];
 $myIds=$admin?myCourseIds($db):[];$myList=$myIds?implode(',',$myIds):'0';
 if($admin){$courses=$db->query("SELECT * FROM courses WHERE id IN ($myList) ORDER BY department,year,code")->fetchAll();}
 else{$q=$db->prepare('SELECT * FROM courses WHERE department=? AND active=1 ORDER BY id');$q->execute([$user['department']]);$courses=$q->fetchAll();}
 $adminNames=[];$adminRoles=[];foreach($db->query("SELECT id,name,admin_role FROM users WHERE role='admin'") as $a){$adminNames[(int)$a['id']]=$a['name'];$adminRoles[(int)$a['id']]=$a['admin_role'] ?? null;}
 $preMap=[];foreach($db->query('SELECT course_id,prereq_id FROM prerequisites ORDER BY prereq_id') as $pr)$preMap[(int)$pr['course_id']][]=(int)$pr['prereq_id'];
 foreach($courses as &$c){$c['id']=(int)$c['id'];$c['hours']=(int)$c['hours'];$c['year']=(int)$c['year'];$c['active']=(bool)$c['active'];$c['prereqs']=$preMap[$c['id']]??[];$c['book_uploaded_by']=isset($c['book_uploaded_by'])?(int)$c['book_uploaded_by']:null;$c['book_uploader']=$c['book_uploaded_by']?($adminNames[$c['book_uploaded_by']]??null):null;$c['book_uploader_role']=$c['book_uploaded_by']?($adminRoles[$c['book_uploaded_by']]??null):null;$c['doctor_id']=isset($c['doctor_id'])?(int)$c['doctor_id']:null;$c['doctor_name']=$c['doctor_id']?($adminNames[$c['doctor_id']]??null):null;$c['ta_id']=isset($c['ta_id'])?(int)$c['ta_id']:null;$c['ta_name']=$c['ta_id']?($adminNames[$c['ta_id']]??null):null;}unset($c);
 if(!$admin){$user['year']=studentYear($user,$academic);$user['programme_years']=PROGRAMME[$user['department']]??0;}
 $passedIds=$admin?[]:passedCourses($db,$id);
 $failedIds=[];if(!$admin){$fq=$db->prepare('SELECT g.course_id FROM grades g JOIN courses c ON c.id=g.course_id AND c.active=1 WHERE g.student_id=? AND g.published=1 AND g.coursework+g.final_exam<?');$fq->execute([$id,PASS_MARK]);$failedIds=array_values(array_diff(array_map('intval',$fq->fetchAll(PDO::FETCH_COLUMN)),$passedIds));}
 $regs=$db->prepare('SELECT r.student_id,r.course_id,NOT EXISTS (SELECT 1 FROM grades g WHERE g.student_id=r.student_id AND g.course_id=r.course_id AND g.published=1 AND g.updated_at>=r.registered_at) AS cur FROM registrations r JOIN courses c ON c.id=r.course_id AND c.active=1'.($admin?' WHERE r.course_id IN ('.$myList.')':' WHERE r.student_id=?'));$regs->execute($admin?[]:[$id]);$regRows=$regs->fetchAll();
 foreach($regRows as &$r){$r['student_id']=(int)$r['student_id'];$r['course_id']=(int)$r['course_id'];$r['current']=(bool)(int)$r['cur'];unset($r['cur']);}unset($r);
 $grades=$db->prepare('SELECT g.student_id,g.course_id,g.coursework,g.final_exam,g.published FROM grades g JOIN courses c ON c.id=g.course_id AND c.active=1'.($admin?' WHERE g.course_id IN ('.$myList.')':' WHERE g.student_id=? AND g.published=1'));$grades->execute($admin?[]:[$id]);$gs=$grades->fetchAll();
 foreach($gs as &$g){$g['published']=(bool)$g['published'];$g['student_id']=(int)$g['student_id'];$g['course_id']=(int)$g['course_id'];}unset($g);
 $students=$admin?$db->query("SELECT DISTINCT u.id,u.username,u.student_number,u.name,u.email,u.department,u.fees FROM users u JOIN registrations r ON r.student_id=u.id WHERE u.role='student' AND r.course_id IN ($myList) ORDER BY u.student_number")->fetchAll():[];
 foreach($students as &$s){$s['id']=(int)$s['id'];$s['year']=studentYear($s,$academic);$s['programme_years']=PROGRAMME[$s['department']]??0;}unset($s);
 if($admin){
  $sheets=$db->query("SELECT s.id,s.course_id,s.title,s.description,s.file_path,s.due_date,s.uploaded_by,s.created_at FROM sheets s JOIN courses c ON c.id=s.course_id WHERE c.active=1 AND s.course_id IN ($myList) ORDER BY s.due_date,s.id")->fetchAll();
  $subs=$db->query("SELECT sb.id,sb.sheet_id,sb.student_id,sb.link,sb.note,sb.file_path,sb.submitted_at FROM submissions sb JOIN sheets s ON s.id=sb.sheet_id WHERE s.course_id IN ($myList) ORDER BY sb.submitted_at DESC")->fetchAll();
 }else{
  $shq=$db->prepare('SELECT s.id,s.course_id,s.title,s.description,s.file_path,s.due_date,s.uploaded_by,s.created_at FROM sheets s JOIN courses c ON c.id=s.course_id WHERE c.department=? AND c.active=1 ORDER BY s.due_date,s.id');
  $shq->execute([$user['department']]);$sheets=$shq->fetchAll();
  $sbq=$db->prepare('SELECT id,sheet_id,student_id,link,note,file_path,submitted_at FROM submissions WHERE student_id=?');$sbq->execute([$id]);$subs=$sbq->fetchAll();
 }
 foreach($sheets as &$sh){$sh['id']=(int)$sh['id'];$sh['course_id']=(int)$sh['course_id'];$sh['uploaded_by']=isset($sh['uploaded_by'])?(int)$sh['uploaded_by']:null;$sh['uploader']=$sh['uploaded_by']?($adminNames[$sh['uploaded_by']]??null):null;$sh['uploader_role']=$sh['uploaded_by']?($adminRoles[$sh['uploaded_by']]??null):null;}unset($sh);
 foreach($subs as &$sb){$sb['id']=(int)$sb['id'];$sb['sheet_id']=(int)$sb['sheet_id'];$sb['student_id']=(int)$sb['student_id'];}unset($sb);
 if($admin){$sched=$db->query("SELECT sc.*,c.arabic AS course_arabic,c.code AS course_code FROM schedules sc JOIN courses c ON c.id=sc.course_id WHERE sc.course_id IN ($myList) ORDER BY sc.day_of_week,sc.start_time,sc.id")->fetchAll();}
 else{$sq=$db->prepare('SELECT sc.*,c.arabic AS course_arabic,c.code AS course_code FROM schedules sc JOIN courses c ON c.id=sc.course_id WHERE sc.course_id IN (SELECT course_id FROM registrations WHERE student_id=?) ORDER BY sc.day_of_week,sc.start_time,sc.id');$sq->execute([$id]);$sched=$sq->fetchAll();}
 foreach($sched as &$sc2){$sc2['id']=(int)$sc2['id'];$sc2['course_id']=(int)$sc2['course_id'];$sc2['day_of_week']=(int)$sc2['day_of_week'];$sc2['holder_id']=(int)$sc2['holder_id'];$sc2['holder_name']=$adminNames[$sc2['holder_id']]??null;$sc2['start_time']=substr((string)$sc2['start_time'],0,5);$sc2['end_time']=substr((string)$sc2['end_time'],0,5);}unset($sc2);
 $tas=($admin&&isDoctor())?myTas($db):[];
 $doctors=($admin&&!isDoctor())?$db->query("SELECT id,name,department,title FROM users WHERE role='admin' AND admin_role='doctor' AND active=1 ORDER BY department,id")->fetchAll():[];
 foreach($doctors as &$dr){$dr['id']=(int)$dr['id'];}unset($dr);
 $admins=isDoctor()?$db->query("SELECT id,username,name,admin_role,department,title,active FROM users WHERE role='admin' ORDER BY admin_role DESC,id")->fetchAll():[];
 // Every active course, for the staff screen: a doctor only sees his own courses in $courses,
 // so the screen needs the full list to assign courses to a doctor.
 $allCourses=($admin&&isDoctor())?$db->query("SELECT c.id,c.code,c.arabic,c.department,c.doctor_id,c.active,u.name AS doctor_name FROM courses c LEFT JOIN users u ON u.id=c.doctor_id WHERE c.active=1 ORDER BY c.department,c.year,c.code")->fetchAll():[];
 foreach($allCourses as &$ac){$ac['id']=(int)$ac['id'];$ac['doctor_id']=$ac['doctor_id']===null?null:(int)$ac['doctor_id'];$ac['active']=(bool)$ac['active'];}unset($ac);
 if($students){$gpaAll=gpaMap($db,array_column($students,'id'));foreach($students as &$stRow){$stRow['gpa']=$gpaAll[(int)$stRow['id']]??null;}unset($stRow);}
 $feesPending=[];
 if($admin&&isApplicationsReviewer()){
  foreach($db->query("SELECT id,username,student_number,name,department,fees FROM users WHERE role='student' AND fees<>'active' ORDER BY created_at DESC, id DESC") as $fp){$fp['id']=(int)$fp['id'];$feesPending[]=$fp;}
 }
 $stats=[];
 if($admin){
  $stats['students']=(int)$db->query("SELECT COUNT(*) FROM users WHERE role='student'")->fetchColumn();
  $stats['inactive']=(int)$db->query("SELECT COUNT(*) FROM users WHERE role='student' AND fees<>'active'")->fetchColumn();
  $stats['sheets']=(int)$db->query("SELECT COUNT(*) FROM sheets s JOIN courses c ON c.id=s.course_id WHERE c.active=1")->fetchColumn();
 }
 $apps=[];
 $reviewer=$admin&&isApplicationsReviewer();
 if($reviewer){
  $aq=$db->query("SELECT id,name,email,phone,department,letter_name,status,student_number,username,created_at FROM applications ORDER BY (status='pending') DESC,created_at DESC");
  foreach($aq as $ar){$ar['id']=(int)$ar['id'];$apps[]=$ar;}
 }
 foreach($admins as &$ad){$ad['id']=(int)$ad['id'];$ad['active']=(bool)$ad['active'];}unset($ad);
 out(['user'=>$user,'csrf'=>$_SESSION['csrf'],'admins'=>$admins,'programmes'=>PROGRAMME,'max_courses'=>MAX_ACTIVE_COURSES,'passed'=>$passedIds,'failed'=>$failedIds,'courses'=>$courses,'students'=>$students,'registrations'=>$regRows,'grades'=>$gs,'sheets'=>$sheets,'submissions'=>$subs,'schedules'=>$sched,'tas'=>$tas,'doctors'=>$doctors,'stats'=>$stats,'fees_pending'=>$feesPending,'applications'=>$apps,'applications_reviewer'=>$reviewer,'applications_enabled'=>(bool)($cfg['applications']??false),'all_courses'=>$allCourses,'my_courses'=>array_map('intval',$myIds)]);
} catch (PDOException $e) {
 if(isset($db)&&$db->inTransaction())$db->rollBack();
 if($e->getCode()==='23000')fail('الرقم أو البريد أو التسجيل موجود بالفعل',409);
 error_log('CHI database error: '.$e->getCode());fail('تعذّر الاتصال بقاعدة البيانات أو إكمال العملية. راجع الإعداد المحلي',503);
} catch (Throwable $e) { error_log('CHI application error');fail('حدث خطأ في الخادم',500); }
