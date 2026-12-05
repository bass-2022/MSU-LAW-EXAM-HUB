const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const categories=['กฎหมายแพ่ง','กฎหมายอาญา','กฎหมายมหาชน','กฎหมายวิธีพิจารณา','กฎหมายพาณิชย์','กฎหมายระหว่างประเทศ'];
let subjects=[],docs=[],questions=[],isAdmin=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(tag,content,cls)=>{let x=document.createElement(tag);if(content!==undefined)x.textContent=content;if(cls)x.className=cls;return x};
const subject=id=>subjects.find(s=>s.id==id)||{name:'ไม่พบรายวิชา',code:'',category:''};
async function api(path,opts={}){const r=await fetch('/api'+path,{credentials:'same-origin',...opts});let d=await r.json().catch(()=>({error:'ไม่สามารถอ่านข้อมูลตอบกลับ'}));if(!r.ok)throw Error(d.error||'เกิดข้อผิดพลาด');return d}
const json=(method,body)=>({method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
function tab(name){if(name==='admin'&&!isAdmin){loginModal();return}$$('.panel').forEach(p=>p.classList.toggle('active',p.id===name));$$('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));window.scrollTo(0,0);if(name==='admin')renderAdmin();if(name==='contact')loadDeveloper()}
$$('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));$('#heroGo').onclick=()=>{$('#docSearch').value=$('#heroSearch').value;tab('library');renderDocs()};$('#heroSearch').onkeydown=e=>{if(e.key==='Enter')$('#heroGo').click()};
function docCard(d){const card=el('article',undefined,'card');card.innerHTML=`<span class="tag">${esc(d.type)}</span><h3>${esc(d.title)}</h3><p class="muted">${esc(subject(d.subjectId).name)} • ชั้นปี ${esc(d.year)}</p><p>${esc(d.description)}</p>`;const a=el('a','เปิด PDF','primary');a.href='/api/documents/'+encodeURIComponent(d.id)+'/file';a.target='_blank';a.rel='noopener';a.style.cssText='display:inline-block;text-decoration:none;margin-top:12px';card.append(a);return card}
function renderHome(){$('#statSubjects').textContent=subjects.length;$('#statDocs').textContent=docs.length;$('#statQuestions').textContent=questions.length;$('#categoryGrid').replaceChildren();categories.forEach(c=>{const card=el('div',undefined,'card');card.innerHTML=`<div style="font-size:27px">⚖️</div><h3>${esc(c)}</h3><p class="muted">${subjects.filter(s=>s.category===c).length} รายวิชา</p>`;const b=el('button','ดูรายวิชา →','outline');b.onclick=()=>{$('#categoryFilter').value=c;tab('library');renderDocs()};card.append(b);$('#categoryGrid').append(card)});$('#recentDocs').replaceChildren();if(!docs.length)$('#recentDocs').append(el('div','ยังไม่มีเอกสารเผยแพร่','empty'));docs.slice(0,3).forEach(d=>$('#recentDocs').append(docCard(d)))}
function renderDocs(){const q=$('#docSearch').value.toLowerCase(),cat=$('#categoryFilter').value,year=$('#yearFilter').value;const found=docs.filter(d=>(!cat||subject(d.subjectId).category===cat)&&(!year||String(d.year)===year)&&[d.title,d.description,subject(d.subjectId).name,subject(d.subjectId).code].join(' ').toLowerCase().includes(q));$('#docsGrid').replaceChildren();if(!found.length)$('#docsGrid').append(el('div','ไม่พบเอกสารตามเงื่อนไขที่เลือก','empty'));found.forEach(d=>$('#docsGrid').append(docCard(d)))}
['docSearch','categoryFilter','yearFilter'].forEach(id=>$('#'+id).addEventListener(id==='docSearch'?'input':'change',renderDocs));
function refreshSelects(){let cat=$('#categoryFilter'),old=cat.value;cat.innerHTML='<option value="">ทุกหมวดหมู่</option>'+categories.map(c=>`<option>${esc(c)}</option>`).join('');cat.value=old;$('#newSubjectCategory').innerHTML=categories.map(c=>`<option>${esc(c)}</option>`).join('');let options=subjects.map(s=>`<option value="${s.id}">${esc(s.code+' • '+s.name)}</option>`).join('');$('#submitSubject').innerHTML=options;$('#practiceSubject').innerHTML='<option value="">ทุกวิชา</option>'+options;$('#questionSubject').innerHTML=options;const mockSel=$('#mockSubject');if(mockSel){const prior=mockSel.value;mockSel.innerHTML=options;if([...mockSel.options].some(o=>o.value===prior))mockSel.value=prior}}
$('#startPractice').onclick=()=>{const sid=$('#practiceSubject').value,qs=questions.filter(q=>!sid||q.subjectId==sid),area=$('#practiceArea');area.replaceChildren();if(!qs.length){area.append(el('p','ยังไม่มีข้อฝึกหัดในวิชานี้'));return}const form=el('form');qs.forEach((q,i)=>{let block=el('div',undefined,'question');block.innerHTML=`<strong>ข้อ ${i+1}. ${esc(q.text)}</strong><p class="muted">${esc(subject(q.subjectId).name)}</p>`;q.options.forEach((o,j)=>{let label=el('label',undefined,'option'),radio=el('input');radio.type='radio';radio.name='q'+i;radio.value=j;label.append(radio,document.createTextNode(' '+o));block.append(label)});form.append(block)});let b=el('button','ตรวจคำตอบ','primary');b.type='submit';form.append(b);form.onsubmit=async e=>{e.preventDefault();const answers={};qs.forEach((q,i)=>{let checked=form.querySelector(`input[name="q${i}"]:checked`);if(checked)answers[q.id]=Number(checked.value)});try{let result=await api('/quiz/grade',json('POST',{answers}));
        // Persist only authenticated members' answers, grouped by subject.
        // The backend calculates and stores the score independently.
        let savedMessage='';
        const selected=Object.entries(answers);
        if(selected.length){
          try{
            const me=await api('/members/me');
            if(me && me.id){
              const groups={};
              for(const [qid,answer] of selected){
                const question=qs.find(q=>String(q.id)===qid);
                if(!question)continue;
                const sid=String(question.subjectId);
                (groups[sid]??={})[qid]=answer;
              }
              let saved=0;
              for(const [sid,group] of Object.entries(groups)){
                await api('/members/exams/submit',json('POST',{subjectId:Number(sid),answers:group}));
                saved++;
              }
              savedMessage=saved?'บันทึกผลการฝึกลงประวัติสมาชิกแล้ว ('+saved+' รายวิชา)':'';
            }
          }catch(saveError){
            if(!saveError.message.includes('กรุณาเข้าสู่ระบบสมาชิก')){
              savedMessage='ตรวจคำตอบได้แล้ว แต่ยังบันทึกประวัติสมาชิกไม่ได้: '+saveError.message;
            }else{
              savedMessage='เข้าสู่ระบบสมาชิกเพื่อบันทึกคะแนนย้อนหลัง';
            }
          }
        }
        $('#feedback')?.remove();let fb=el('div',undefined,'card');fb.id='feedback';fb.style.marginTop='16px';fb.append(el('h3',`คะแนน ${result.score} / ${qs.length}`));if(savedMessage)fb.append(el('p',savedMessage,'muted'));result.results.forEach(x=>fb.append(el('p',`${x.correct?'✅':'❌'} ข้อ ${qs.findIndex(q=>q.id===x.id)+1}: ${x.explain}`)));area.append(fb)}catch(err){alert(err.message)}};area.append(form)};
async function refresh(){const [s,d,q,a]=await Promise.all([api('/subjects'),api('/documents'),api('/questions'),api('/session')]);subjects=s;docs=d;questions=q;isAdmin=a.admin;$('#accountBtn').textContent=isAdmin?'ออกจากระบบผู้ดูแล':'เข้าสู่ระบบ';refreshSelects();renderHome();renderDocs();if(isAdmin)await renderAdmin();$('#developerEditor')?.classList.toggle('hidden',!isAdmin)}
async function renderAdmin(){
    const v37Link = document.getElementById('questionsV37Link');
    if (v37Link) {
        v37Link.style.display = isAdmin ? 'inline-flex' : 'none';
    }
    if(!isAdmin)return;;$('#adminLocked').classList.add('hidden');$('#adminContent').classList.remove('hidden');try{const pending=await api('/documents?status=pending');$('#pendingList').replaceChildren();if(!pending.length)$('#pendingList').append(el('div','ไม่มีเอกสารรออนุมัติ','empty'));pending.forEach(d=>{const card=el('div',undefined,'card');card.style.marginBottom='10px';card.innerHTML=`<strong>${esc(d.title)}</strong><p class="muted">${esc(subject(d.subjectId).name)} • ${esc(d.description)}</p>`;const row=el('div',undefined,'actions');let link=el('a','ดูไฟล์','outline');link.href='/api/documents/'+d.id+'/file';link.target='_blank';row.append(link);[['อนุมัติ','approved'],['ปฏิเสธ','rejected']].forEach(([label,status])=>{let b=el('button',label,status==='approved'?'primary':'outline');b.onclick=async()=>{try{await api('/documents/'+d.id+'/status',json('POST',{status}));await refresh()}catch(e){alert(e.message)}};row.append(b)});card.append(row);$('#pendingList').append(card)});$('#adminDocs').replaceChildren();docs.forEach(d=>{let row=el('div',undefined,'card');row.style.marginBottom='8px';row.append(el('strong',d.title+' — '+subject(d.subjectId).name));let b=el('button','ถอนเผยแพร่','outline');b.style.marginLeft='12px';b.onclick=async()=>{if(confirm('ถอนเผยแพร่เอกสารนี้?')){await api('/documents/'+d.id+'/status',json('POST',{status:'rejected'}));await refresh()}};row.append(b);$('#adminDocs').append(row)});await renderAdminQuestions()}catch(e){alert(e.message)}}
$('#subjectForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);try{await api('/subjects',json('POST',Object.fromEntries(f)));e.target.reset();await refresh()}catch(err){alert(err.message)}};
$('#submissionForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const file=f.get('file');if(!file||file.size>10*1024*1024){alert('กรุณาเลือก PDF ไม่เกิน 10 MB');return}f.set('rights','yes');try{await api('/submissions',{method:'POST',body:f});e.target.reset();$('#submissionMessage').textContent='ส่งเอกสารสำเร็จ รอผู้ดูแลอนุมัติ';await refresh()}catch(err){alert(err.message)}};
async function logout(){await api('/logout',{method:'POST'});window.SSBAuthNotice?.show('adminLogout');isAdmin=false;$('#adminLocked').classList.remove('hidden');$('#adminContent').classList.add('hidden');await refresh();tab('home')}
function loginModal(){if(isAdmin){if(confirm('ออกจากระบบผู้ดูแล?'))logout();return}let bg=el('div',undefined,'modalbg'),modal=el('div',undefined,'modal');modal.innerHTML='<div class="modal-head"><h2>เข้าสู่ระบบผู้ดูแล</h2><button class="close">×</button></div><form id="authForm"><label class="field">ชื่อผู้ใช้<input name="username" autocomplete="username" required></label><label class="field">รหัสผ่าน<input name="password" type="password" autocomplete="current-password" required></label><p id="authError" style="color:#c62828"></p><button class="primary">เข้าสู่ระบบ</button></form>';bg.append(modal);$('#modalRoot').replaceChildren(bg);modal.querySelector('.close').onclick=()=>bg.remove();bg.onclick=e=>{if(e.target===bg)bg.remove()};modal.querySelector('form').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);try{await api('/login',json('POST',Object.fromEntries(f)));window.SSBAuthNotice?.show('adminLogin');bg.remove();await refresh();tab('admin')}catch(err){$('#authError').textContent=err.message}};modal.querySelector('input').focus()}
$('#accountBtn').onclick=loginModal;$('#adminLogin').onclick=loginModal;
refresh().catch(err=>alert('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ: '+err.message));


// V2.3: Admin-only question editor. Server validates permissions and answers.
let adminQuestionRows=[];
function resetQuestionForm(){
  $('#questionForm').reset();$('#editingQuestionId').value='';
  $('#questionSave').textContent='บันทึกข้อสอบ';$('#questionMessage').textContent='';
}
$('#questionCancel').onclick=resetQuestionForm;
async function renderAdminQuestions(){
  adminQuestionRows=await api('/admin/questions');
  const root=$('#adminQuestions');root.replaceChildren();
  if(!adminQuestionRows.length){root.append(el('div','ยังไม่มีข้อสอบ','empty'));return}
  for(const q of adminQuestionRows){
    const card=el('div',undefined,'card');card.style.marginBottom='10px';
    const heading=el('strong',`ข้อ ${q.id}: ${q.text}`);card.append(heading);
    card.append(el('p',`${subject(q.subjectId).name} • ${q.active?'เผยแพร่':'ถอนเผยแพร่'}`,'muted'));
    card.append(el('p',`เฉลย: ${['ก','ข','ค','ง'][q.answer]} — ${q.options[q.answer]}`,'muted'));
    const row=el('div',undefined,'actions');
    const edit=el('button','แก้ไข','outline');edit.onclick=()=>{
      $('#editingQuestionId').value=q.id;$('#questionSubject').value=q.subjectId;
      $('#questionText').value=q.text;
      q.options.forEach((o,i)=>$('#questionOption'+i).value=o);
      $('#questionAnswer').value=q.answer;$('#questionExplain').value=q.explain;
      $('#questionSave').textContent='บันทึกการแก้ไข';$('#questionForm').scrollIntoView({behavior:'smooth'});
    };
    const toggle=el('button',q.active?'ถอนเผยแพร่':'เผยแพร่อีกครั้ง','outline');
    toggle.onclick=async()=>{
      if(!confirm(q.active?'ถอนข้อสอบออกจากชุดฝึก? ประวัติคะแนนเดิมจะยังอยู่':'นำข้อสอบกลับมาเผยแพร่?'))return;
      try{await api('/admin/questions/'+q.id+'/active',json('PATCH',{active:!q.active}));await refresh()}catch(err){alert(err.message)}
    };
    row.append(edit,toggle);card.append(row);root.append(card);
  }
}
$('#questionForm').onsubmit=async e=>{
  e.preventDefault();const id=$('#editingQuestionId').value;
  const body={subjectId:Number($('#questionSubject').value),text:$('#questionText').value,
    options:[0,1,2,3].map(i=>$('#questionOption'+i).value),
    answer:Number($('#questionAnswer').value),explain:$('#questionExplain').value};
  const save=$('#questionSave');save.disabled=true;
  try{
    await api(id?'/admin/questions/'+id:'/admin/questions',json(id?'PUT':'POST',body));
    resetQuestionForm();await refresh();$('#questionMessage').textContent='บันทึกข้อสอบเรียบร้อยแล้ว';
  }catch(err){$('#questionMessage').textContent='เกิดข้อผิดพลาด: '+err.message}
  finally{save.disabled=false}
};


// V2.4.1: Format the existing biography without changing the API or stored text.
function renderDeveloperBio(bio){
  const raw=String(bio||'').trim();
  const intro=$('#developerIntro'), section=$('#developerExperienceSection'), list=$('#developerExperience');
  list.replaceChildren();
  // The admin's original biography uses hyphens before each position.
  // Keep the original editable text intact in the admin form.
  const chunks=raw.split(/\s*[-–—]\s*(?=อดีต|ประธาน|รองประธาน)/u).map(s=>s.trim()).filter(Boolean);
  const first=chunks.shift()||'';
  const cleanIntro=first.replace(/^ประวัติการทำงาน\s*[-–—:]?\s*/u,'').trim();
  const introText=cleanIntro && !/^ประวัติการทำงาน$/u.test(cleanIntro)?cleanIntro:'';
  intro.textContent=introText || 'ผู้พัฒนาเว็บไซต์ MSU LAW EXAM HUB เพื่อสนับสนุนการเรียนรู้และการเตรียมสอบกฎหมาย';
  for(const [i,chunk] of chunks.entries()){
    const item=el('article',undefined,'dev-experience-item');
    const icon=el('span',i<2?'🎓':'🏅','dev-experience-icon');icon.setAttribute('aria-hidden','true');
    const copy=el('div',undefined,'dev-experience-copy');
    const name=el('p',chunk.replace(/\s*ปีการศึกษา\s*\d{4}/u,'').trim(),'dev-experience-name');
    const year=chunk.match(/ปีการศึกษา\s*\d{4}/u);
    copy.append(name);
    if(year)copy.append(el('p',year[0],'dev-experience-meta'));
    item.append(icon,copy);list.append(item);
  }
  section.classList.toggle('hidden',chunks.length===0);
}

// V2.4 developer profile, no changes to existing quiz/member workflows.
let developerData=null;
async function loadDeveloper(){
  try{
    const d=await api('/developer');developerData=d;
    $('#developerName').textContent=d.displayName||'';
    $('#developerRole').textContent=d.role||'';
    renderDeveloperBio(d.bio);
    $('#developerPhoto').src=(d.photoUrl||'/static/developer.jpg')+'?v='+Date.now();
    const links=$('#developerLinks');links.replaceChildren();
    for(const [label,url] of [['Facebook',d.facebook],['Instagram',d.instagram],['GitHub',d.github]]){
      if(!url||!/^https:\/\//i.test(url))continue;
      const a=el('a',label,'dev-link');a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
    }
    if(d.email){const a=el('a','✉ Email','dev-link');a.href='mailto:'+encodeURIComponent(d.email);links.append(a)}
    for(const [id,key] of [['devName','displayName'],['devRole','role'],['devBio','bio'],['devFacebook','facebook'],['devInstagram','instagram'],['devGithub','github'],['devEmail','email']])$('#'+id).value=d[key]||'';
    $('#developerEditor').classList.toggle('hidden',!isAdmin);
  }catch(err){$('#developerMessage').textContent='โหลดข้อมูลผู้พัฒนาไม่สำเร็จ: '+err.message}
}
$('#developerForm').onsubmit=async e=>{
  e.preventDefault();const body={};
  for(const [id,key] of [['devName','displayName'],['devRole','role'],['devBio','bio'],['devFacebook','facebook'],['devInstagram','instagram'],['devGithub','github'],['devEmail','email']])body[key]=$('#'+id).value.trim();
  try{await api('/admin/developer',json('PUT',body));await loadDeveloper();$('#developerMessage').textContent='บันทึกข้อมูลเรียบร้อยแล้ว'}
  catch(err){$('#developerMessage').textContent=err.message}
};
$('#developerPhotoForm').onsubmit=async e=>{
  e.preventDefault();const file=$('#devPhotoInput').files[0];if(!file)return;
  if(file.size>4*1024*1024){$('#developerMessage').textContent='รูปภาพต้องไม่เกิน 4 MB';return}
  const f=new FormData();f.append('photo',file);
  try{await api('/admin/developer/photo',{method:'POST',body:f});await loadDeveloper();e.target.reset();$('#developerMessage').textContent='เปลี่ยนรูปภาพเรียบร้อยแล้ว'}
  catch(err){$('#developerMessage').textContent=err.message}
};


// V2.5 Mock Examination — isolated from the existing practice and admin workflows.
const mockState={active:false,submitting:false,items:[],answers:{},deadline:0,timer:null};
function mockShuffle(items){const a=items.slice();for(let i=a.length-1;i>0;i--){let n;if(window.crypto?.getRandomValues){const v=new Uint32Array(1);crypto.getRandomValues(v);n=v[0]%(i+1)}else n=Math.floor(Math.random()*(i+1));[a[i],a[n]]=[a[n],a[i]]}return a}
function mockRemaining(){return Math.max(0,Math.ceil((mockState.deadline-Date.now())/1000))}
function mockTick(){if(!mockState.active)return;const seconds=mockRemaining();const clock=$('#mockClock');clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');clock.classList.toggle('urgent',seconds<=60);if(seconds===0)mockFinish(true)}
function mockStart(){if(mockState.active){$('#mockSetupMessage').textContent='มีการสอบที่กำลังดำเนินอยู่';return}const sid=$('#mockSubject').value,available=questions.filter(q=>String(q.subjectId)===String(sid));if(!sid||!available.length){$('#mockSetupMessage').textContent='ยังไม่มีข้อสอบในวิชานี้ กรุณาเลือกวิชาอื่น';return}const requested=Number($('#mockCount').value),minutes=Number($('#mockMinutes').value);const items=mockShuffle(available).slice(0,Math.min(requested,available.length));mockState.items=items;mockState.answers={};mockState.deadline=Date.now()+minutes*60000;mockState.active=true;mockState.submitting=false;$('#mockSetup').classList.add('hidden');$('#mockResult').classList.add('hidden');$('#mockRunning').classList.remove('hidden');$('#mockTitle').textContent=subject(sid).name+' • '+items.length+' ข้อ';$('#mockQuestions').replaceChildren();items.forEach((q,i)=>{const card=el('div',undefined,'question mock-question');card.append(el('strong','ข้อ '+(i+1)+'. '+q.text));const opts=mockShuffle(q.options.map((label,index)=>({label,index})));opts.forEach(({label,index})=>{const line=el('label',undefined,'option');const radio=el('input');radio.type='radio';radio.name='mock-q-'+i;radio.value=String(index);radio.addEventListener('change',()=>{if(!mockState.active||mockState.submitting)return;mockState.answers[String(q.id)]=index;$('#mockProgress').textContent='ตอบแล้ว '+Object.keys(mockState.answers).length+' / '+items.length+' ข้อ'});line.append(radio,document.createTextNode(' '+label));card.append(line)});$('#mockQuestions').append(card)});$('#mockProgress').textContent='ตอบแล้ว 0 / '+items.length+' ข้อ';mockTick();mockState.timer=setInterval(mockTick,500);$('#mockRunning').scrollIntoView({behavior:'smooth',block:'start'})}
async function mockFinish(expired=false){if(!mockState.active||mockState.submitting)return;if(!expired&&mockRemaining()>0&&!confirm('ต้องการส่งข้อสอบตอนนี้หรือไม่?'))return;mockState.submitting=true;clearInterval(mockState.timer);$('#mockSubmit').disabled=true;$('#mockSubmit').textContent='กำลังตรวจคะแนน...';const items=mockState.items,answers={...mockState.answers},total=items.length;const resultBox=$('#mockResult');try{const grade=Object.keys(answers).length?await api('/quiz/grade',json('POST',{answers})):{score:0,results:[]};const gradeById=new Map((grade.results||[]).map(x=>[String(x.id),x]));const score=items.reduce((sum,q)=>sum+(gradeById.get(String(q.id))?.correct?1:0),0);let saveMsg='';if(Object.keys(answers).length){try{const me=await api('/members/me');if(me&&me.id){const sid=Number(items[0].subjectId);await api('/members/exams/submit',json('POST',{subjectId:sid,answers}));saveMsg='บันทึกผลคำตอบที่เลือกไว้ในประวัติสมาชิกแล้ว'}else saveMsg='เข้าสู่ระบบสมาชิกเพื่อบันทึกประวัติคะแนน'}catch(err){saveMsg='ยังไม่สามารถบันทึกประวัติสมาชิก: '+err.message}}else saveMsg='ไม่มีคำตอบที่เลือก จึงยังไม่มีรายการบันทึกประวัติสมาชิก';resultBox.replaceChildren();resultBox.append(el('h2',expired?'หมดเวลาสอบ — ส่งคำตอบแล้ว':'ผลการสอบเสมือนจริง'));resultBox.append(el('h3','คะแนน '+score+' / '+total+' ('+Math.round(score/total*100)+'%)'));resultBox.append(el('p','ตอบ '+Object.keys(answers).length+' ข้อ • ไม่ตอบ '+(total-Object.keys(answers).length)+' ข้อ','muted'));resultBox.append(el('p',saveMsg,'muted'));items.forEach((q,i)=>{const r=gradeById.get(String(q.id));const p=el('div',undefined,'mock-result-row');p.append(el('strong','ข้อ '+(i+1)+' '+(r?(r.correct?'✓ ถูกต้อง':'✗ ไม่ถูกต้อง'):'— ไม่ได้ตอบ')));if(r){p.append(el('p','คำตอบที่ถูกต้อง: '+(q.options[r.answer]??'ไม่ทราบ')));if(r.explain)p.append(el('p','คำอธิบาย: '+r.explain))}resultBox.append(p)});mockState.active=false;$('#mockRunning').classList.add('hidden');resultBox.classList.remove('hidden');$('#mockSetup').classList.remove('hidden');$('#mockSetupMessage').textContent='สามารถเริ่มสอบชุดใหม่ได้';resultBox.scrollIntoView({behavior:'smooth',block:'start'})}catch(err){resultBox.replaceChildren(el('p','ตรวจคะแนนไม่สำเร็จ: '+err.message+' กรุณากดส่งอีกครั้ง'));resultBox.classList.remove('hidden');$('#mockSubmit').disabled=false;$('#mockSubmit').textContent='ลองส่งข้อสอบอีกครั้ง';mockState.submitting=false;mockState.timer=setInterval(mockTick,500)}}
$('#mockStart').addEventListener('click',mockStart);$('#mockSubmit').addEventListener('click',()=>mockFinish(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)mockTick()});window.addEventListener('beforeunload',e=>{if(mockState.active){e.preventDefault();e.returnValue=''}});
