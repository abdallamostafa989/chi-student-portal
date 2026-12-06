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
  $q=$db->prepare('SELECT id,student_number,name,email,password_hash,role FROM users WHERE email=? OR student_number=? LIMIT 1');$q->execute([$identity,$identity]);$u=$q->fetch();
  if (!$u || !password_verify($password,$u['password_hash'])) { usleep(200000); fail('بيانات الدخول غير صحيحة',401); }
  unset($u['password_hash']);$u['id']=(int)$u['id'];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32));$_SESSION['user']=$u;
  $db->prepare('DELETE FROM login_attempts WHERE address_hash=?')->execute([$ip]);
 } elseif ($action==='logout') { $_SESSION=[];session_regenerate_id(true);$_SESSION['csrf']=bin2hex(random_bytes(32)); }
 elseif ($action!=='state') {
  if (empty($_SESSION['user'])) fail('سجّل الدخول أولاً',401);
  $sid=(int)$_SESSION['user']['id'];
  if ($action==='register'||$action==='drop') {
   needRole('student');$cid=integer($body['course_id']??null);
   $db->beginTransaction();
   // Serialize a student's registration and grade operations on one owner row.
   $q=$db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');$q->execute([$sid]);
   $q=$db->prepare('SELECT id FROM courses WHERE id=?');$q->execute([$cid]);if(!$q->fetch())fail('المقرر غير موجود',404);
   if($action==='register'){$db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)')->execute([$sid,$cid]);}
   else{$q=$db->prepare('SELECT published FROM grades WHERE student_id=? AND course_id=?');$q->execute([$sid,$cid]);if((int)$q->fetchColumn()===1)fail('لا يمكن حذف مقرر له نتيجة منشورة',409);$db->prepare('DELETE FROM registrations WHERE student_id=? AND course_id=?')->execute([$sid,$cid]);}
   $db->commit();
  } elseif ($action==='add_student') {
   needRole('admin');$name=trim((string)($body['name']??''));$number=trim((string)($body['student_number']??''));$email=strtolower(trim((string)($body['email']??'')));$password=(string)($body['password']??'');
   if(strlen($name)<3||strlen($name)>300||!preg_match('/^[0-9]{10}$/D',$number)||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>150)fail('راجع الاسم والرقم الجامعي والبريد');
   if(strlen($password)<10||strlen($password)>256)fail('كلمة المرور من ١٠ إلى ٢٥٦ حرفاً');
   $db->prepare('INSERT INTO users(student_number,name,email,password_hash,role) VALUES (?,?,?,?,\'student\')')->execute([$number,$name,$email,password_hash($password,PASSWORD_DEFAULT)]);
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
 $admin=$user['role']==='admin';$id=(int)$user['id'];
 $courses=$db->query('SELECT * FROM courses ORDER BY id')->fetchAll();foreach($courses as &$c){$c['id']=(int)$c['id'];$c['hours']=(int)$c['hours'];}unset($c);
 $regs=$db->prepare('SELECT student_id,course_id FROM registrations'.($admin?'':' WHERE student_id=?'));$regs->execute($admin?[]:[$id]);
 $grades=$db->prepare('SELECT student_id,course_id,coursework,final_exam,published FROM grades'.($admin?'':' WHERE student_id=? AND published=1'));$grades->execute($admin?[]:[$id]);$gs=$grades->fetchAll();foreach($gs as &$g){$g['published']=(bool)$g['published'];}unset($g);
 $students=$admin?$db->query("SELECT id,student_number,name,email FROM users WHERE role='student' ORDER BY id")->fetchAll():[];
 out(['user'=>$user,'csrf'=>$_SESSION['csrf'],'courses'=>$courses,'students'=>$students,'registrations'=>$regs->fetchAll(),'grades'=>$gs]);
} catch (PDOException $e) {
 if(isset($db)&&$db->inTransaction())$db->rollBack();
 if($e->getCode()==='23000')fail('الرقم أو البريد أو التسجيل موجود بالفعل',409);
 error_log('CHI database error: '.$e->getCode());fail('تعذّر الاتصال بقاعدة البيانات أو إكمال العملية. راجع الإعداد المحلي',503);
} catch (Throwable $e) { error_log('CHI application error');fail('حدث خطأ في الخادم',500); }
