<?php
declare(strict_types=1);
$cfg=require __DIR__.'/config.php';
$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true);
if(!$local&&!$cfg['allow_setup']){http_response_code(403);exit('Setup is available on localhost only.');}
header('Cache-Control: no-store');
session_start();
$_SESSION['setup_csrf']??=bin2hex(random_bytes(32));
$message='';$error='';
try {
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 $ready=(int)$db->query("SELECT COUNT(*) FROM users WHERE role='admin'")->fetchColumn()>0;
 if($ready){http_response_code(409);exit('Setup is already complete. Existing accounts have not been changed. Delete setup.php before hosting.');}
 if($_SERVER['REQUEST_METHOD']==='POST'){
  if(!hash_equals($_SESSION['setup_csrf'],$_POST['csrf']??''))throw new RuntimeException('Refresh this page and retry.');
  $admin=(string)($_POST['admin_password']??'');$student=(string)($_POST['student_password']??'');
  if(strlen($admin)<10||strlen($student)<10||strlen($admin)>256||strlen($student)>256)throw new RuntimeException('Use passwords between 10 and 256 characters.');
  if($admin===$student)throw new RuntimeException('Choose different admin and sample-student passwords.');
  $db->beginTransaction();
  $q=$db->prepare("INSERT INTO users(student_number,name,email,password_hash,role) VALUES(?,?,?,?,?)");
  $q->execute([null,'مسؤول تجريبي','admin@example.test',password_hash($admin,PASSWORD_DEFAULT),'admin']);
  $hash=password_hash($student,PASSWORD_DEFAULT);$first=0;
  for($i=1;$i<=10;$i++){$q->execute([(string)(2024030000+$i),'طالب تجريبي '.$i,'student'.$i.'@example.test',$hash,'student']);if($i===1)$first=(int)$db->lastInsertId();}
  $q=$db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)');$q->execute([$first,1]);$q->execute([$first,2]);
  $q=$db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,1)');$q->execute([$first,1,25,52]);$q->execute([$first,2,28,57]);$db->commit();
  $message='Setup complete. Sign in as admin@example.test or student1@example.test using the passwords you just chose. Delete setup.php before hosting.';
 }
} catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();$error=$e instanceof RuntimeException?$e->getMessage():'Import database.sql and check config.php first.';}
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CHI | Local setup</title><link rel="stylesheet" href="style.css"></head><body><main class="login-form" dir="ltr"><h1>Local project setup</h1><p class="muted">Import database.sql first. This creates 10 fictional students and one admin. No real credentials are included in the project.</p><?php if($message):?><div class="callout"><?=htmlspecialchars($message)?></div><a class="btn" href="index.html">Open portal</a><?php else:?><p class="error"><?=htmlspecialchars($error)?></p><form method="post" class="form"><input type="hidden" name="csrf" value="<?=htmlspecialchars($_SESSION['setup_csrf'])?>"><label>Admin password<input type="password" name="admin_password" required minlength="10" autocomplete="new-password"></label><label>Shared sample-student password<input type="password" name="student_password" required minlength="10" autocomplete="new-password"></label><button type="submit" class="btn">Create fictional accounts</button></form><?php endif;?></main></body></html>
