<?php
declare(strict_types=1);
// Creates the fictional demo accounts for the CHI student portal.
// Username = first letter of the name in capitals, a dot, then the student number.
// Password = the student number itself. No real records are used.
// Run this once after importing database.sql, then delete it before hosting.
$cfg=require __DIR__.'/config.php';
$local=in_array($_SERVER['REMOTE_ADDR']??'',['127.0.0.1','::1'],true);
if(!$local&&!$cfg['allow_setup']){http_response_code(403);exit('Setup is available on localhost only.');}
header('Cache-Control: no-store');
$adminUser='admin';$adminPass='admin123';
$students=[
 ['Ahmed Hassan','2024030001','cs','active'],
 ['Mona Adel','2024030002','cs','active'],
 ['Karim Fouad','2024030003','cs','active'],
 ['Salma Nabil','2024030004','cs','active'],
 ['Youssef Hany','2024030005','mgmt','active'],
 ['Nour El Sayed','2024030006','mgmt','active'],
 ['Omar Tarek','2024030007','mgmt','active'],
 ['Hana Mostafa','2024030008','eng','active'],
 ['Ziad Ashraf','2024030009','eng','active'],
 ['Aya Sherif','2024030010','eng','unpaid'],
];
function makeUsername(string $name,string $number): string {
 return mb_strtoupper(mb_substr(trim($name),0,1,'UTF-8'),'UTF-8').'.'.$number;
}
$message='';$error='';
try {
 $db=new PDO("mysql:host={$cfg['host']};port={$cfg['port']};dbname={$cfg['name']};charset=utf8mb4",$cfg['user'],$cfg['pass'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
 if((int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn()>0){http_response_code(409);exit('Setup is already complete. Existing accounts have not been changed. Delete setup.php before hosting.');}
 $db->beginTransaction();
 $insert=$db->prepare('INSERT INTO users(username,student_number,name,email,password_hash,role,department,fees) VALUES(?,?,?,?,?,?,?,?)');
 $insert->execute([$adminUser,null,'مسؤول النظام','admin@chi.local',password_hash($adminPass,PASSWORD_DEFAULT),'admin',null,'active']);
 $ids=[];
 foreach($students as $i=>$row){
  [$name,$number,$dept,$fees]=$row;
  $insert->execute([makeUsername($name,$number),$number,$name,'student'.($i+1).'@example.test',password_hash($number,PASSWORD_DEFAULT),'student',$dept,$fees]);
  $ids[$number]=(int)$db->lastInsertId();
 }
 $reg=$db->prepare('INSERT INTO registrations(student_id,course_id) VALUES (?,?)');
 $grade=$db->prepare('INSERT INTO grades(student_id,course_id,coursework,final_exam,published) VALUES (?,?,?,?,1)');
 $seed=['2024030001'=>[1,2],'2024030005'=>[6,7],'2024030008'=>[11,12]];
 foreach($seed as $number=>$courses){
  foreach($courses as $k=>$cid){$reg->execute([$ids[$number],$cid]);$grade->execute([$ids[$number],$cid,25-$k,52+$k*3]);}
 }
 $sheet=$db->prepare('INSERT INTO sheets(course_id,title,description,link,file_path,due_date) VALUES (?,?,?,?,?,?)');
 $sheet->execute([1,'شيت ١: تحليل شبكة صغيرة','ارسم مخطط الشبكة واحسب عناوين الشبكات الفرعية، وسلّم الحل كملف أو رابط.',null,null,date('Y-m-d',strtotime('+4 days'))]);
 $sheet->execute([2,'شيت ٢: تصميم جدولين بعلاقة','صمّم جدولين بعلاقة واحد لمتعدد، واكتب استعلامين عليهما.',null,null,date('Y-m-d',strtotime('+7 days'))]);
 $sheet->execute([6,'شيت ١: خطة تنظيمية مختصرة','اكتب صفحة واحدة عن هيكل تنظيمي لشركة صغيرة وحدد المسؤوليات.',null,null,date('Y-m-d',strtotime('+5 days'))]);
 $sheet->execute([11,'شيت ١: تفاضل وتكامل','حل المسائل المرفقة في المحاضرة الثالثة.',null,null,date('Y-m-d',strtotime('-2 days'))]);
 $db->commit();
 $message='Setup complete. Admin: admin / admin123. Every student: username is the first letter of the name, a dot, then the number (for example A.2024030001), and the password is the number itself. Delete setup.php before hosting.';
} catch(Throwable $e){if(isset($db)&&$db->inTransaction())$db->rollBack();$error=$e instanceof RuntimeException?$e->getMessage():'Import database.sql and check config.php first.';}
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CHI | Local setup</title><link rel="stylesheet" href="style.css"></head><body><main class="login-form" dir="ltr"><h1>Local project setup</h1><p class="muted">Import database.sql first. This creates 10 fictional students across three departments and one administrator. No real records are included in the project.</p><?php if($message):?><div class="callout"><?=htmlspecialchars($message)?></div><a class="btn" href="index.html">Open portal</a><?php else:?><p class="error"><?=htmlspecialchars($error)?></p><?php endif;?></main></body></html>
