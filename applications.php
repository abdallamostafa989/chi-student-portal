<?php
declare(strict_types=1);
date_default_timezone_set('Africa/Cairo');
// Public application flow: an applicant submits their details and a nomination letter (PDF),
// tracks the request with a code plus the email used, and after the reviewer approves it
// sets their own password, which is when the student account is created.
// Enabled only by config, or by the demo key so the production demo stays closed.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off','samesite'=>'Strict']);
session_start();
$cfg=require __DIR__.'/config.php';
function out(array $data,int $status=200): never { http_response_code($status); echo json_encode($data,JSON_UNESCAPED_UNICODE); exit; }
function fail(string $message,int $status=400): never { out(['error'=>$message],$status); }
function appCode(): string {
    $alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code='';
    for($i=0;$i<8;$i++)$code.=$alphabet[random_int(0,strlen($alphabet)-1)];
    return $code;
}
$demoKey=(string)($_GET['demo']??'');
$enabled=!empty($cfg['applications'])||(isset($cfg['applications_demo_key'])&&$cfg['applications_demo_key']!==''&&hash_equals((string)$cfg['applications_demo_key'],$demoKey));
if(!$enabled)fail('التقديم غير متاح حالياً',503);
$action=(string)($_GET['action']??'');
try{
    $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC,PDO::ATTR_EMULATE_PREPARES=>false]);
    $db->exec("SET time_zone='".date('P')."'");
    if($action==='token'){
        if(empty($_SESSION['csrf']))$_SESSION['csrf']=bin2hex(random_bytes(32));
        out(['csrf'=>$_SESSION['csrf']]);
    }
    if(($_SERVER['REQUEST_METHOD']??'GET')!=='POST')fail('استخدم POST',405);
    $ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'local');
    // Count attempts per address per action family so neither submissions nor code lookups can be brute forced.
    $bucket=function(string $kind,int $limit,int $window) use ($db,$ip): void {
        $key=hash('sha256',$kind.':'.$ip);$now=time();
        $db->prepare('INSERT IGNORE INTO apply_attempts(address_hash,window_start) VALUES (?,?)')->execute([$key,$now]);
        $db->prepare('UPDATE apply_attempts SET attempts=0,window_start=? WHERE address_hash=? AND window_start<?')->execute([$now,$key,$now-$window]);
        $q=$db->prepare('SELECT attempts FROM apply_attempts WHERE address_hash=?');$q->execute([$key]);
        if((int)$q->fetchColumn()>=$limit)fail('محاولات كثيرة. جرّب تاني بعد شوية',429);
        $db->prepare('UPDATE apply_attempts SET attempts=attempts+1 WHERE address_hash=?')->execute([$key]);
    };
    $body=[];
    if($action!=='submit'){
        try{$body=json_decode((string)file_get_contents('php://input'),true,8,JSON_THROW_ON_ERROR);}catch(JsonException $e){fail('صيغة طلب غير صحيحة');}
        if(!is_array($body))fail('صيغة طلب غير صحيحة');
    }
    if($action==='submit'){
        if(!hash_equals($_SESSION['csrf']??'',(string)($_POST['csrf']??'')))fail('انتهت صلاحية الصفحة. حدّث الصفحة وحاول تاني',403);
        $bucket('submit',5,3600);
        $name=trim((string)($_POST['name']??''));
        $email=strtolower(trim((string)($_POST['email']??'')));
        $phone=trim((string)($_POST['phone']??''));
        $dept=(string)($_POST['department']??'');
        if(mb_strlen($name)<3||mb_strlen($name)>100)fail('اكتب الاسم بالكامل');
        if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>150)fail('البريد الإلكتروني غير صحيح');
        if($phone!==''&&!preg_match('/^[0-9+ ]{8,20}$/D',$phone))fail('رقم الموبايل غير صحيح');
        if(!in_array($dept,['cs','mgmt','eng'],true))fail('اختر الشعبة');
        $q=$db->prepare("SELECT COUNT(*) FROM applications WHERE email=? AND status IN ('pending','approved')");$q->execute([$email]);
        if((int)$q->fetchColumn()>0)fail('في طلب بنفس البريد قيد المراجعة بالفعل',409);
        if(empty($_FILES['letter'])||!is_array($_FILES['letter']))fail('ارفع ورقة الترشيح بصيغة PDF');
        $file=$_FILES['letter'];
        if(($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)fail('تعذّر رفع الملف');
        if((int)$file['size']>5*1024*1024)fail('حجم الملف أكبر من ٥ ميجابايت');
        $ext=strtolower(pathinfo((string)$file['name'],PATHINFO_EXTENSION));
        if($ext!=='pdf')fail('مسموح بملفات PDF فقط');
        $head=(string)file_get_contents((string)$file['tmp_name'],false,null,0,1024);
        if(strpos($head,'%PDF-')===false)fail('الملف ليس PDF صالحاً');
        if(function_exists('finfo_open')){
            $info=finfo_open(FILEINFO_MIME_TYPE);
            $mime=$info?(string)finfo_file($info,(string)$file['tmp_name']):'';
            if($mime!==''&&$mime!=='application/pdf')fail('محتوى الملف لا يطابق امتداده');
        }
        $dir=__DIR__.'/uploads';
        if(!is_dir($dir)&&!mkdir($dir,0755,true))fail('تعذّر تجهيز مجلد الرفع',500);
        if(!is_file($dir.'/.htaccess'))@file_put_contents($dir.'/.htaccess',"Options -Indexes\n<FilesMatch \"\.(php|phtml|phar)$\">\nRequire all denied\n</FilesMatch>\n");
        $stored=bin2hex(random_bytes(16)).'.pdf';
        if(!move_uploaded_file((string)$file['tmp_name'],$dir.'/'.$stored))fail('تعذّر حفظ الملف',500);
        $code='';
        for($try=0;$try<5;$try++){
            $candidate=appCode();
            $q=$db->prepare('SELECT COUNT(*) FROM applications WHERE code_hash=?');$q->execute([hash('sha256',$candidate)]);
            if((int)$q->fetchColumn()===0){$code=$candidate;break;}
        }
        if($code==='')fail('تعذّر إصدار كود الطلب. حاول تاني',500);
        $db->prepare('INSERT INTO applications(code_hash,name,email,phone,department,letter_path,letter_name) VALUES (?,?,?,?,?,?,?)')
           ->execute([hash('sha256',$code),$name,$email,$phone!==''?$phone:null,$dept,'uploads/'.$stored,mb_substr(basename((string)$file['name']),0,120)]);
        out(['code'=>$code],201);
    }
    // The short code alone is not enough: the applicant also has to give the email used on the request.
    if($action==='status'||$action==='set_password'){
        $bucket('lookup',30,3600);
        $code=strtoupper(trim((string)($body['code']??'')));
        $email=strtolower(trim((string)($body['email']??'')));
        if(!preg_match('/^[A-Z0-9]{8}$/D',$code))fail('كود الطلب غير صحيح');
        if(!filter_var($email,FILTER_VALIDATE_EMAIL))fail('اكتب البريد اللي قدمت بيه');
        $q=$db->prepare('SELECT * FROM applications WHERE code_hash=?');
        $q->execute([hash('sha256',$code)]);$app=$q->fetch();
        if(!$app||!hash_equals((string)$app['email'],$email))fail('الكود أو البريد غير مطابق لطلب موجود',404);
    }
    if($action==='status'){
        out(['status'=>$app['status'],'name'=>$app['name'],'department'=>$app['department'],'username'=>$app['username'],'student_number'=>$app['student_number']]);
    }
    if($action==='set_password'){
        $password=(string)($body['password']??'');
        if(strlen($password)<6||strlen($password)>256)fail('كلمة المرور من ٦ إلى ٢٥٦ حرفاً');
        $db->beginTransaction();
        $q=$db->prepare('SELECT * FROM applications WHERE id=? FOR UPDATE');
        $q->execute([(int)$app['id']]);$locked=$q->fetch();
        if(!$locked){$db->rollBack();fail('مفيش طلب بالكود ده',404);}
        if($locked['status']==='activated'){$db->rollBack();fail('تم إنشاء الحساب بالفعل. سجّل الدخول باسم المستخدم',409);}
        if($locked['status']!=='approved'){$db->rollBack();fail('الطلب لسه ما اتوافقش عليه',409);}
        if(empty($locked['username'])||empty($locked['student_number'])){$db->rollBack();fail('بيانات الحساب غير مكتملة. راجع الإدارة',409);}
        try{
            $db->prepare("INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES (?,?,?,?,?,'student',?,'unpaid')")
               ->execute([$locked['username'],$locked['student_number'],$locked['name'],$locked['email'],password_hash($password,PASSWORD_DEFAULT),$locked['department']]);
        }catch(PDOException $e){
            $db->rollBack();
            fail($e->getCode()==='23000'?'البريد أو اسم المستخدم مستخدم بالفعل. راجع الإدارة':'تعذّر إنشاء الحساب. حاول تاني',409);
        }
        $db->prepare("UPDATE applications SET status='activated' WHERE id=?")->execute([(int)$locked['id']]);
        $db->commit();
        out(['username'=>$locked['username'],'student_number'=>$locked['student_number'],'ok'=>true]);
    }
    fail('عملية غير موجودة',404);
} catch (PDOException $e) {
    if(isset($db)&&$db->inTransaction())$db->rollBack();
    error_log('CHI applications database error: '.$e->getCode());
    fail('تعذّر الاتصال بقاعدة البيانات. حاول تاني',503);
} catch (Throwable $e) {
    if(isset($db)&&$db->inTransaction())$db->rollBack();
    error_log('CHI applications error');
    fail('حدث خطأ في الخادم',500);
}
