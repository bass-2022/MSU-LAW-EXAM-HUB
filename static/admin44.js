(() => {
"use strict";
const $=id=>document.getElementById(id);
const metrics=[["members","สมาชิกทั้งหมด"],["subjects","รายวิชาทั้งหมด"],["documents","เอกสารเผยแพร่"],["pending_documents","เอกสารรออนุมัติ"],["questions","ข้อสอบที่เปิดใช้งาน"],["inactive_questions","ข้อสอบที่ปิดใช้งาน"],["practice_attempts","ครั้งที่ส่งแบบฝึกหัด"],["full_exam_attempts","ครั้งที่ส่งสอบครบวงจร"],["essay_approved","ข้อสอบอัตนัยเผยแพร่"],["essay_pending","ข้อสอบอัตนัยรออนุมัติ"],["rejected_documents","เอกสารไม่อนุมัติ"],["essay_rejected","ข้อสอบอัตนัยไม่อนุมัติ"]];
const fmt=new Intl.NumberFormat("th-TH");
function renderMetrics(stats){
 const frag=document.createDocumentFragment();
 for(const [key,label] of metrics){
  const card=document.createElement("div");card.className="metric";
  const value=document.createElement("strong");value.textContent=Number.isSafeInteger(stats[key])?fmt.format(stats[key]):"—";
  const caption=document.createElement("span");caption.textContent=label;
  card.append(value,caption);frag.append(card);
 }
 $("metrics").replaceChildren(frag);
}
function renderTrend(trend){
 const max=Math.max(1,...trend.map(x=>x.count));
 const frag=document.createDocumentFragment();
 for(const day of trend){
  const row=document.createElement("div");row.className="barrow";
  const label=document.createElement("span");label.textContent=day.date.slice(8)+"/"+day.date.slice(5,7);
  const track=document.createElement("div");track.className="track";track.setAttribute("aria-hidden","true");
  const fill=document.createElement("div");fill.className="fill";fill.style.width=Math.max(0,Math.min(100,100*day.count/max))+"%";track.append(fill);
  const value=document.createElement("strong");value.textContent=fmt.format(day.count);row.append(label,track,value);frag.append(row);
 }
 $("trend").replaceChildren(frag);
}
async function load(){
 $("reload").disabled=true;$("message").textContent="กำลังโหลดข้อมูล...";$("db").textContent="กำลังตรวจสอบ";$("web").textContent="กำลังตรวจสอบ";
 try{
  const response=await fetch("/api/admin/dashboard-v44",{cache:"no-store",credentials:"same-origin"});
  $("web").textContent="ตอบสนอง";
  if(response.status===403){throw Error("กรุณาเข้าสู่ระบบผู้ดูแลอีกครั้ง");}
  const data=await response.json();
  if(!response.ok){if(data.database==="unavailable")$("db").textContent="ไม่สามารถอ่านข้อมูล";throw Error(data.error||"ไม่สามารถโหลดข้อมูล");}
  renderMetrics(data.stats);renderTrend(data.trend);
  $("db").textContent="เชื่อมต่อได้";
  $("message").textContent="อัปเดตข้อมูล: "+new Date(data.checked_at).toLocaleString("th-TH",{timeZone:"Asia/Bangkok"});
 }catch(error){
  $("metrics").replaceChildren();$("trend").replaceChildren();
  if($("db").textContent==="กำลังตรวจสอบ")$("db").textContent="ยังไม่ยืนยัน";
  if($("web").textContent==="กำลังตรวจสอบ")$("web").textContent="ยังไม่ยืนยัน";
  $("message").textContent=error.message;
 }finally{$("reload").disabled=false;}
}
$("reload").addEventListener("click",load);load();
})();