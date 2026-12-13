<?php
declare(strict_types=1);
date_default_timezone_set('Africa/Cairo');
// Serves an applicant's nomination letter to an authorised doctor only. Never public.
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off','samesite'=>'Strict']);
session_start();
$cfg=require __DIR__.'/config.php';
$u=$_SESSION['user']??null;
// Only the named reviewer account may read a nomination letter; it reviews every department.
$reviewer=(string)($cfg['applications_reviewer']??'admin.d');
if(!is_array($u)||($u['role']??'')!=='admin'||($u['username']??'')!==$reviewer){http_response_code(403);header('Content-Type: text/plain; charset=utf-8');exit('غير مصرح بعرض هذا الملف');}
$id=(int)($_GET['id']??0);
if($id<1){http_response_code(400);header('Content-Type: text/plain; charset=utf-8');exit('معرّف غير صالح');}
try{
    $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
    $q=$db->prepare('SELECT department,letter_path FROM applications WHERE id=?');
    $q->execute([$id]);$row=$q->fetch();
    if(!$row){http_response_code(404);header('Content-Type: text/plain; charset=utf-8');exit('الطلب غير موجود');}
    $path=(string)$row['letter_path'];
    if(!preg_match('~^uploads/[0-9a-f]{32}\.pdf$~',$path)){http_response_code(500);header('Content-Type: text/plain; charset=utf-8');exit('ملف غير صالح');}
    $full=__DIR__.'/'.$path;
    if(!is_file($full)){http_response_code(404);header('Content-Type: text/plain; charset=utf-8');exit('الملف غير موجود');}
    header('Content-Type: application/pdf');
    header('Content-Length: '.(string)filesize($full));
    header('Content-Disposition: inline; filename="nomination-'.$id.'.pdf"');
    readfile($full);
}catch(Throwable $e){
    error_log('CHI letter error');
    http_response_code(500);header('Content-Type: text/plain; charset=utf-8');exit('تعذّر قراءة الملف');
}
