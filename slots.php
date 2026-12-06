<?php
declare(strict_types=1);
// Builds a weekly timetable with no clashes: Sunday to Thursday, 09:00-17:00.
// Every course gets one two-hour lecture held by its doctor and one one-hour
// section held by its TA, never on the same day, and no student who is
// registered in two courses gets two overlapping slots.
// Returns rows ready for: INSERT INTO schedules(course_id,kind,day_of_week,start_time,end_time,place,holder_id)
function seedSlots(PDO $db, array $courses, array $owner): array {
 $DAYS=5;$PERIODS=8; // periods start on the hour, 09:00 through 16:00
 $clock=static fn(int $p): string => sprintf('%02d:00:00',9+$p);
 $studentsOf=[];$coursesOf=[];
 foreach($db->query('SELECT student_id,course_id FROM registrations') as $r){
  $studentsOf[(int)$r['course_id']][]= (int)$r['student_id'];
  $coursesOf[(int)$r['student_id']][]= (int)$r['course_id'];
 }
 $conflict=[];
 foreach($coursesOf as $sid=>$list){
  $u=array_values(array_unique($list));
  foreach($u as $a)foreach($u as $b)if($a!==$b)$conflict[$a][$b]=true;
 }
 $order=$courses;
 usort($order,static function($a,$b) use($conflict){
  $da=count($conflict[(int)$a['id']]??[]);$db2=count($conflict[(int)$b['id']]??[]);
  return $da===$db2?strcmp((string)$a['code'],(string)$b['code']):$db2<=>$da;
 });
 $busy=[];$taken=[];$rows=[];$skipped=[];
 $fits=static function(int $cid,int $day,int $p,int $len,int $holder) use (&$busy,&$taken,$conflict): bool {
  for($t=$p;$t<$p+$len;$t++) if(!empty($busy[$holder][$day][$t])) return false;
  foreach($conflict[$cid]??[] as $o=>$_){foreach($taken[$o]??[] as $s){
   if($s[0]!==$day)continue;
   if($p<$s[1]+$s[2]&&$s[1]<$p+$len)return false;
  }}
  return true;
 };
 $put=static function(int $cid,int $day,int $p,int $len,int $holder) use (&$busy,&$taken): void {
  for($t=$p;$t<$p+$len;$t++)$busy[$holder][$day][$t]=true;
  $taken[$cid][]=[$day,$p,$len];
 };
 foreach($order as $c){
  $cid=(int)$c['id'];$o=$owner[$cid]??[null,null];$doc=$o[0]??null;$ta=$o[1]??null;
  if(empty($doc)){$skipped[]=$c['code'].' (no doctor)';continue;}
  $seed=(int)(crc32((string)$c['code'])%($DAYS*$PERIODS));
  $lec=null;
  for($i=0;$i<$DAYS*$PERIODS&&$lec===null;$i++){
   $idx=($seed+$i)%($DAYS*$PERIODS);$day=intdiv($idx,$PERIODS);$p=$idx%$PERIODS;
   if($p>6)continue;
   if($fits($cid,$day,$p,2,(int)$doc))$lec=[$day,$p,2];
  }
  if($lec===null){$skipped[]=$c['code'].' (no free lecture slot)';continue;}
  $put($cid,$lec[0],$lec[1],$lec[2],(int)$doc);
  $rows[]=[$cid,'lecture',$lec[0],$clock($lec[1]),$clock($lec[1]+$lec[2]),'قاعة '.$c['code'],(int)$doc];
  if(empty($ta)){$skipped[]=$c['code'].' (no TA for the section)';continue;}
  $sec=null;
  for($i=0;$i<$DAYS*$PERIODS&&$sec===null;$i++){
   $idx=($seed*7+3+$i)%($DAYS*$PERIODS);$day=intdiv($idx,$PERIODS);$p=$idx%$PERIODS;
   if($day===$lec[0])continue;
   if($fits($cid,$day,$p,1,(int)$ta))$sec=[$day,$p,1];
  }
  if($sec===null){$skipped[]=$c['code'].' (no free section slot)';continue;}
  $put($cid,$sec[0],$sec[1],$sec[2],(int)$ta);
  $rows[]=[$cid,'section',$sec[0],$clock($sec[1]),$clock($sec[1]+$sec[2]),'معمل '.$c['code'],(int)$ta];
 }
 if($skipped)error_log('seedSlots skipped: '.implode(' | ',$skipped));
 return $rows;
}
