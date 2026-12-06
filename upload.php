<?php
declare(strict_types=1);
date_default_timezone_set('Africa/Cairo');
// Handles a student submission file, an admin sheet attachment or a course book. PDF only.
// Same session and CSRF rules as api.php; returns the stored path.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
session_set_cookie_params(['httponly'=>true,'secure'=>!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off','samesite'=>'Strict']);
session_start();
function out(array $data,int $status=200): never { http_response_code($status); echo json_encode($data,JSON_UNESCAPED_UNICODE); exit; }
function fail(string $message,int $status=400): never { out(['error'=>$message],$status); }
if(($_SERVER['REQUEST_METHOD']??'GET')!=='POST')fail('استخدم POST',405);
if(empty($_SESSION['user']))fail('سجّل الدخول أولاً',401);
if(!hash_equals($_SESSION['csrf']??'',(string)($_POST['csrf']??'')))fail('انتهت صلاحية الطلب. حدّث الصفحة',403);
$kind=(string)($_POST['kind']??'');
if(!in_array($kind,['sheet','submission','book'],true))fail('نوع المرفق غير صحيح');
if(($kind==='sheet'||$kind==='book')&&($_SESSION['user']['role']??'')!=='admin')fail('غير مصرح بهذه العملية',403);
if($kind==='submission'&&($_SESSION['user']['role']??'')!=='student')fail('غير مصرح بهذه العملية',403);
if(empty($_FILES['file'])||!is_array($_FILES['file']))fail('لم يتم اختيار ملف');
$file=$_FILES['file'];
if(($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)fail('تعذّر رفع الملف');
if((int)$file['size']>5*1024*1024)fail('حجم الملف أكبر من ٥ ميجابايت');
$allowed=['pdf'=>['application/pdf']];
$ext=strtolower(pathinfo((string)$file['name'],PATHINFO_EXTENSION));
if(!isset($allowed[$ext]))fail('مسموح بملفات PDF فقط');
{
    $head=(string)file_get_contents($file['tmp_name'],false,null,0,1024);
    if(strpos($head,'%PDF-')===false)fail('الملف ليس PDF صالحاً');
}
if(function_exists('finfo_open')){
    $info=finfo_open(FILEINFO_MIME_TYPE);
    $mime=$info?(string)finfo_file($info,$file['tmp_name']):'';
    if($mime!==''&&!in_array($mime,$allowed[$ext],true))fail('محتوى الملف لا يطابق امتداده');
}
$dir=__DIR__.'/uploads';
if(!is_dir($dir)&&!mkdir($dir,0755,true))fail('تعذّر تجهيز مجلد الرفع',500);
if(!is_file($dir.'/.htaccess'))@file_put_contents($dir.'/.htaccess',"Options -Indexes\n<FilesMatch \"\.(php|phtml|phar)$\">\nRequire all denied\n</FilesMatch>\n");
$stored=bin2hex(random_bytes(16)).'.'.$ext;
if(!move_uploaded_file($file['tmp_name'],$dir.'/'.$stored))fail('تعذّر حفظ الملف',500);
out(['path'=>'uploads/'.$stored,'name'=>mb_substr(basename((string)$file['name']),0,120)]);
