// ===== v0.0331 (28-12-2026): زر «إيقاف الحساب» / «إعادة التفعيل» =====
// طلب المالك: إيقاف موظف دون حذف أي شيء. الإيقاف يجعل الحساب «موقوف» ويحظر الدخول على الخادم،
// فتنتهي جلساته المفتوحة ولا يستطيع الدخول ولا تصله الإشعارات. إعادة التفعيل ترجعه كما كان بضغطة.
// الزر للمالك والمدير فقط، في «الأفراد» بجانب الشخص المربوط بحساب، وفي «الإدارة ← المستخدمون».
// ومعه (اختيار المالك): 1) سبب الإيقاف وتاريخه يظهران في بطاقة الموظف  2) من أوقفه في سجل الحركات
// 3) الموقوف لا يظهر في قوائم اختيار المحامي والحاضر والمكلف  4) تنبيه قبل الإيقاف إن بقيت باسمه قضايا أو إجراءات أو ملفات.
function staffOfUser(uid){const l=((live.links||{})[uid]||{}).staffId;return l?(data.staff.find(x=>x.id===l)||null):null;}
function staffAcc(s){
  if(!isAdmin||!s)return null;
  if(usersRows===null){if(!staffAcc._l){staffAcc._l=1;loadUsers().finally(()=>{staffAcc._l=0;});}return null;}
  const uid=Object.keys(live.links||{}).find(u=>((live.links||{})[u]||{}).staffId===s.id);
  if(!uid)return null;
  return (usersRows||[]).find(u=>u.id===uid)||null;
}
const isSusp=s=>!!(s&&s.suspended&&s.suspended.at);
function suspTxt(s){if(!isSusp(s))return '';const x=s.suspended;return 'الحساب موقوف منذ '+String(typeof kwOf==='function'?kwOf(x.at):x.at).slice(0,10)+(x.reason?' — السبب: '+x.reason:'');}
function staffAccTag(s){
  const t=`<span class="tag">${esc(s.status||'نشط')}</span>`;
  const u=staffAcc(s);
  if(isSusp(s)||(u&&!u.active))return t+` <span class="tag" style="background:var(--red-soft);color:var(--red)" title="${esc(suspTxt(s))}">الحساب موقوف</span>`+(isSusp(s)?`<div class="muted" style="font-size:12px">${esc(suspTxt(s).replace('الحساب موقوف ',''))}</div>`:'');
  return t;
}
function staffAccBtn(s){
  const u=staffAcc(s);
  if(!u||!canMng(u)||ro())return '';
  return `<button class="${u.active?'del':'sec'}" data-act="useractive" data-id="${esc(u.id)}" data-v="${u.active?'0':'1'}">${u.active?'إيقاف الحساب':'إعادة التفعيل'}</button> `;
}
// ما بقي باسم الموظف: قضايا متداولة هو محاميها، إجراءات غير منجزة مكلف بها، ملفات ورقية لديه الآن
function staffOpenWork(sid){
  const out={cases:[],tasks:[],files:[]};if(!sid)return out;
  data.cases.forEach(k=>{
    if(k.status!=='منتهية'&&(k.lawyerId===sid||(k.parties||[]).some(p=>p.staffId===sid&&!p.end)))out.cases.push(k);
    const mv=(k.moves||[]).find(m=>!m.end);if(mv&&mv.staffId===sid)out.files.push(k);
  });
  data.tasks.forEach(t=>{if(t.staffId===sid&&!isDoneT(t)&&taskStatus(t)!=='ملغي')out.tasks.push(t);});
  return out;
}
async function setStaffSusp(s,info){
  if(!s)return true;
  const cur=JSON.parse(JSON.stringify(((live.staff||{})[s.id])||s));
  if(info){cur.suspended=info;if(cur.status!=='غير نشط'){cur.prevStatus=cur.status||'نشط';cur.status='غير نشط';}}
  else{if(cur.suspended)cur.lastSuspended=Object.assign({},cur.suspended,{endAt:kwNow(),endBy:myId||''});delete cur.suspended;cur.status=cur.prevStatus||'نشط';delete cur.prevStatus;}
  return write('staff',s.id,cur);
}
ACT_H.useractive=async t=>{
  const uid=t.dataset.id,on=t.dataset.v==='1';
  const s=staffOfUser(uid);const u=(usersRows||[]).find(x=>x.id===uid)||{};
  const who=(s&&staffFull(s))||u.name||u.email||'';
  let reason='';
  if(!on){
    const w=staffOpenWork(s&&s.id);const n=w.cases.length+w.tasks.length+w.files.length;
    const lines=[];
    if(w.cases.length)lines.push('• '+w.cases.length+' قضية متداولة هو محاميها: '+w.cases.slice(0,5).map(k=>k.code+' ('+caseClientName(k)+' ضد '+(k.opponent||'')+')').join('، ')+(w.cases.length>5?' ...':''));
    if(w.tasks.length)lines.push('• '+w.tasks.length+' إجراء غير منجز مكلف به: '+w.tasks.slice(0,5).map(x=>x.title||'').join('، ')+(w.tasks.length>5?' ...':''));
    if(w.files.length)lines.push('• '+w.files.length+' ملف ورقي لديه الآن: '+w.files.slice(0,5).map(k=>k.code+' ('+caseClientName(k)+')').join('، ')+(w.files.length>5?' ...':''));
    const r=await suspAsk(who,lines);
    if(r==null){flash('لم يُوقف الحساب');return;}
    reason=String(r).trim().slice(0,300);
  }else if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد التفعيل';return;}
  try{
    await adminFn({action:on?'activate':'suspend',id:uid});
    let ok=true;
    try{ok=await setStaffSusp(s,on?null:{at:kwNow(),by:myId||'',reason});}catch(e){ok=false;}
    logAudit(on?'إعادة تفعيل حساب':'إيقاف حساب','session',uid,{name:who},{details:on?('أُعيد تفعيل حساب '+who):('أُوقف حساب '+who+': لا يستطيع الدخول ولا تصله الإشعارات، ولم يُحذف شيء'+(reason?' — السبب: '+reason:''))});
    flash((on?'أُعيد تفعيل الحساب':'أُوقف الحساب، ولن يستطيع الدخول')+(ok?'':' (تعذر تحديث بطاقة الموظف)'),!ok);
  }catch(err){flash('تعذر التنفيذ: '+(err&&err.message||''),true);}
  usersRows=null;renderQueued='force';render();
};
// الموقوف لا يظهر في قوائم الاختيار (يبقى ظاهراً إن كان هو المختار سابقاً، وفي الفلاتر والتقارير)
const _staffOpts0=staffOpts;
staffOpts=function(sel){const all=data.staff;try{data.staff=all.filter(x=>!isSusp(x)||x.id===sel);return _staffOpts0(sel);}finally{data.staff=all;}};
const _whoSelect0=whoSelect;
whoSelect=function(cur){const all=data.staff;try{const k=whoKey(cur);data.staff=all.filter(x=>!isSusp(x)||(k&&whoKey(staffFull(x))===k));return _whoSelect0(cur);}finally{data.staff=all;}};

// ===== v0.0332 (28-12-2026): أسباب الإيقاف قائمة اختيار جاهزة، و«أخرى» تفتح خانة نص. السبب اختياري. =====
const SUSP_REASONS=[['استقالة'],['إنهاء خدمة'],['إنهاء تعاقد'],['انتهاء مدة العقد'],['انتهاء فترة التجربة'],['إيقاف عن العمل'],['تحقيق إداري'],
 ['إجازة طويلة','مثل إجازة بدون راتب أو إجازة مرضية'],['انتقال أو ندب لجهة أخرى'],['انتهاء تدريب','للمتدربين والمحامين تحت التمرين'],
 ['إخلال بالسرية أو بلوائح المكتب'],['اشتباه في اختراق الحساب','إيقاف احترازي حتى تُغيَّر كلمة المرور'],['تقاعد'],['وفاة'],['أخرى']];
// نافذة الإيقاف: التنبيه بما بقي باسمه + قائمة السبب. تعيد السبب ('' بلا سبب) أو null عند الإلغاء.
let suspAsk=(who,lines)=>new Promise(res=>{
  const box=document.createElement('div');
  box.setAttribute('role','dialog');
  box.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  box.innerHTML=`<div class="card" style="max-width:560px;width:100%;max-height:90vh;overflow:auto;direction:rtl">
   <h3 style="margin-top:0">إيقاف حساب ${esc(who)}</h3>
   <p>لن يستطيع الدخول ولن تصله الإشعارات، ولا يُحذف شيء، ويمكن إعادة تفعيله بضغطة.</p>
   ${lines.length?`<div class="tag" style="display:block;background:var(--red-soft);color:var(--red);white-space:normal;text-align:right;margin-bottom:10px"><b>تنبيه: ما زال باسمه:</b><br>${lines.map(esc).join('<br>')}<br>انقلها إلى موظف آخر قبل الإيقاف أو بعده.</div>`:'<p class="muted">لا قضايا ولا إجراءات ولا ملفات باسمه.</p>'}
   <label>سبب الإيقاف (اختياري)<select id="suspR"><option value="">— بلا سبب —</option>${SUSP_REASONS.map(([n,h])=>`<option value="${esc(n)}">${esc(n)}${h?' ('+esc(h)+')':''}</option>`).join('')}</select></label>
   <label id="suspOW" style="display:none">اكتب السبب<input id="suspO" maxlength="300"></label>
   <div style="display:flex;gap:8px;margin-top:12px"><button class="del" id="suspOk">إيقاف الحساب</button><button class="sec" id="suspNo">إلغاء</button></div></div>`;
  document.body.appendChild(box);
  const sel=box.querySelector('#suspR'),ow=box.querySelector('#suspOW'),oi=box.querySelector('#suspO');
  const done=v=>{box.remove();res(v);};
  sel.addEventListener('change',()=>{const o=sel.value==='أخرى';ow.style.display=o?'':'none';if(o)oi.focus();});
  box.querySelector('#suspNo').addEventListener('click',()=>done(null));
  box.addEventListener('click',e=>{if(e.target===box)done(null);});
  box.querySelector('#suspOk').addEventListener('click',()=>{const v=sel.value;done(v==='أخرى'?(String(oi.value||'').trim()||'أخرى'):v);});
});
