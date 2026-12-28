// ===== v0.0333 (28-12-2026): زر «تقرير بالاستئناف / التمييز» في القضايا الجزائية (جنح، جنايات، مخالفات) =====
// في القضايا الجزائية يُقرَّر بالطعن في قلم الكتاب ولا تُحدَّد جلسة في الحال. الزر يظهر على آخر درجة جزائية صدر فيها حكم:
// من حكم أول درجة يُنشئ درجة «محكمة الاستئناف»، ومن حكم الاستئناف يُنشئ درجة «محكمة التمييز»، بلا جلسات وحالتها «متداولة»
// مع قيد reported (تاريخ التقرير، ومن قرر، ورقم الطعن، وملاحظة). الدرجة تظهر في «الجلسات غير المرحّلة» بوسم «بانتظار جلسة»
// (قاعدة 0.0314) حتى تُضاف أول جلسة لها. وبما أن آخر درجة صارت بلا حكم، يختفي تنبيه الميعاد وتخرج القضية من «الطعون».
// القضية المنتهية تعود «متداولة» عند الحفظ. الإجراءات المفتوحة المطابقة في القضية تُعلَّم منجزة (باختيار المستخدم في النافذة).
const CRR_CRIM_RE=/جنح|جناي|جنائ|مخالف|جزائ|جزاي/;
function crrTxt(x){return (typeof srchNorm==='function'?srchNorm(x||''):String(x||'')).replace(/\s+/g,' ');}
function crrIsCrim(d){const i=(d&&d.info)||{};return CRR_CRIM_RE.test(crrTxt(i.type)+' '+crrTxt(i.level));}
// نوع الطعن التالي للدرجة: «استئناف» من أول درجة، و«تمييز» من الاستئناف، ولا شيء من التمييز أو النيابة
function crrKind(d){const i=(d&&d.info)||{};const lv=crrTxt(i.level),ty=crrTxt(i.type);
  if(/تمييز|نياب/.test(lv)||/^تمييز/.test(ty))return '';
  if(/استيناف|استئناف/.test(lv)||/مستانف|مستأنف|^استيناف|^استئناف/.test(ty))return 'تمييز';
  return 'استئناف';}
function crrLast(code){const a=(HEAR[code]||[]);return a.reduce((m,x)=>(!m||(x.deg||0)>(m.deg||0))?x:m,null);}
// يظهر الزر على آخر درجة فقط، إن كانت جزائية وفيها حكم (أو انتهت بلا حكم مسجل) ولم يُقيَّد «لم يتم الطعن»
function crrCan(code,d){if(!d||(typeof ro==='function'&&ro()))return false;const L=crrLast(code);if(!L||L.deg!==d.deg)return false;
  const e=effVerdictDeg(L);if(!e||!e.verdict||!e.verdict.date)return false;if(typeof noApOn==='function'&&noApOn(e))return false;
  return crrIsCrim(L)&&!!crrKind(L);}
// small: في قائمة «الطعون» (زر صغير تحت «لم يتم الطعن»)، وبدونه: بجوار «تعديل الدرجة» في شاشة الجلسات (v0.0334)
function crrBtn(code,d,small){if(!crrCan(code,d))return '';const kd=crrKind(crrLast(code));
  return `${small?'<br>':' '}<button class="sec${small?' crrbtn':' crrtop'}" data-act="crreport" data-code="${esc(code)}" data-deg="${d.deg}">تقرير ب${kd==='تمييز'?'التمييز':'الاستئناف'}</button>`;}
// v0.0335 (قاعدة المدير): الرقم الآلي لا يتغير في جميع الدرجات إلا إذا أُحيلت القضية إلى دائرة أخرى،
// فيُنقل من آخر درجة فيها رقم آلي (فيأخذ الرقم بعد الإحالة إن وُجدت)، وتبقى الخانة قابلة للتعديل
function crrAuto(code){const a=(HEAR[code]||[]).slice().sort((x,y)=>(y.deg||0)-(x.deg||0));for(const d of a){const v=String(((d&&d.info)||{}).auto||'').trim();if(/\d/.test(v))return v;}return '';}
function crrNewInfo(p,kd,date,no,auto){const i=(p&&p.info)||{};const ty=crrTxt(i.type);
  const type=kd==='تمييز'?'تمييز جزائي':(/جناي|جنائ/.test(ty)?'جنايات مستأنفة':/مخالف/.test(ty)?'مخالفات مستأنفة':'جنح مستأنفة');
  return {level:kd==='تمييز'?'محكمة التمييز':'محكمة الاستئناف',date:date||'',type,circuit:'',status:'متداولة',
    court:kd==='تمييز'?'قصر العدل':(i.court||''),clientRole:i.clientRole||'',oppRole:i.oppRole||'',no:no||'',auto:auto!=null?auto:String(i.auto||''),hall:'',end:''};}
const CRR_TASK_RE=/تقرير|استيناف|استئناف|تمييز|طعن/;
// الإجراءات التي قد تخص هذا التقرير: مفتوحة في القضية (تُختار تلقائياً)، أو غير مربوطة بقضية وفيها اسم الموكل الأول (لا تُختار تلقائياً)
function crrTasks(k){const ws=crrTxt(caseClientName(k)).split(' ').filter(Boolean);const first=/^(عبد|ابو|بو|ام)$/.test(ws[0]||'')?ws.slice(0,2).join(' '):(ws[0]||'');
  return (data.tasks||[]).filter(t=>t&&CRR_TASK_RE.test(crrTxt(t.title))&&!/عدم/.test(crrTxt(t.title))).map(t=>{
    const open=taskStatus(t)!=='منجز';
    if(t.caseId===k.id)return open?{t,open,linked:true,pre:true}:null;
    if(t.caseId)return null;
    const mine=(t.clientId&&t.clientId===k.clientId)||(first.length>=3&&crrTxt(t.title).includes(first));
    return mine?{t,open,linked:false,pre:false}:null;}).filter(Boolean);}
function crrRec(code,d){const r=d&&d.reported;if(!r||!r.date)return '';const kd=r.kind==='تمييز'?'التمييز':'الاستئناف';const wait=!degHasSes(d)&&!d.verdict;
  return `<div class="verdict crrrec"><b>تم التقرير ب${kd} في ${esc(r.date)}</b>${wait?' <span class="tag crrwait">بانتظار تحديد جلسة</span>':''}<br><small class="muted">قرّر به ${esc(r.staff?staffName(r.staff):'—')}${r.vdate?' — على حكم '+esc(r.vdate):''}${r.note?' — '+esc(r.note):''}</small>${wait&&!ro()&&isAdmin?` <button class="sec" style="padding:2px 10px;font-size:12px" data-act="crreportundo" data-code="${esc(code)}" data-deg="${d.deg}">إلغاء التقرير</button>`:''}</div>`;}
ACT_H.crreport=t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);const k=caseOfCode(code);const d0=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!k||!d0||!crrCan(code,d0)){flash('لا يمكن التقرير بالطعن على هذه الدرجة',true);return;}
  const d=effVerdictDeg(d0);const v=d.verdict||{};const kd=crrKind(d0);const a=appealInfo(d);const i=d0.info||{};
  const dl=a?(a.left>=0?`<div class="note">ميعاد ${esc(a.kind)} مفتوح حتى ${esc(a.due)}.</div>`:`<div class="note">ميعاد ${esc(a.kind)} كان حتى ${esc(a.due)}. اكتب تاريخ التقرير الفعلي.</div>`):'';
  const closed=k.status==='منتهية'?`<div class="note">القضية مسجلة «منتهية»، وستعود «متداولة» عند الحفظ.</div>`:'';
  const tl=crrTasks(k);
  const tasksH=tl.length?`<div style="margin-top:10px"><div style="font-weight:600;margin-bottom:6px">إجراءات تخص هذا التقرير</div>${tl.map(x=>`<label class="noapopt"><input type="checkbox" name="crt" value="${esc(x.t.id)}"${x.pre?' checked':''}> <span>${esc(x.t.title||'')}<br><small class="muted">${x.open?'سيُعلَّم منجزاً':'منجز'}${x.linked?'':' — غير مربوط بقضية، وسيُربط بهذه القضية'}</small></span></label>`).join('')}</div>`:'';
  const cy=Number(today().slice(0,4));const myS=typeof myStaffId==='function'?myStaffId():'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>تقرير ب${kd==='تمييز'?'التمييز':'الاستئناف'} — ${esc(code)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div style="margin-bottom:8px"><b>${esc(caseClientName(k))}${crTag(k,d0)}</b><span class="subj">${esc(k.subject||'')}</span><small class="muted">${esc(i.level||'')} — ${esc(circTxt(i))} — الحكم ${esc(v.date||'')}${v.result?' — '+esc(v.result):''}</small><br><small>${numLine(i)}</small></div>${dl}${closed}
  <form data-form="crreport" data-code="${esc(code)}" data-deg="${n}" data-kind="${esc(kd)}"><div class="grid2">
   <label>تاريخ التقرير *<input name="rdate" type="date" required max="${esc(today())}" value="${esc(today())}"></label>
   <label>قرّر به من المكتب *<select name="staff" required>${staffOpts(myS)}</select></label>
   <label>رقم ${kd==='تمييز'?'الطعن':'الاستئناف'} (إن وُجد)<input name="d_no_n" inputmode="numeric" pattern="[0-9]*"></label>
   <label>السنة<input name="d_no_y" type="number" inputmode="numeric" min="1990" max="${cy+1}" value="${cy}"></label>
   <label class="wide">ملاحظة<textarea name="note" rows="2" placeholder="مثال: قُرر في قلم كتاب الجنح المستأنفة"></textarea></label></div>
   ${tasksH}
   <div class="muted" style="margin-top:8px">تُنشأ درجة «${kd==='تمييز'?'محكمة التمييز':'محكمة الاستئناف'}» بلا جلسة، وتظهر في «الجلسات غير المرحّلة» حتى تُضاف أول جلسة لها.</div>
   <div style="margin-top:12px"><button class="primary" type="submit">حفظ التقرير</button></div>
  </form>`;
  $('#overlay').classList.add('show');
};
FORM_H.crreport=async(f,v)=>{
  const code=f.dataset.code,n=Number(f.dataset.deg);const k=caseOfCode(code);const d0=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!k||!d0||!crrCan(code,d0)){flash('تغيّرت بيانات القضية، أعد فتحها',true);return;}
  const kd=crrKind(d0);const rdate=String(v.rdate||'').trim();const staff=String(v.staff||'').trim();
  const vd=((effVerdictDeg(d0)||{}).verdict||{}).date||'';
  if(!/^\d{4}-\d\d-\d\d$/.test(rdate)){flash('اكتب تاريخ التقرير',true);return;}
  if(rdate>today()){flash('تاريخ التقرير لا يكون بعد اليوم',true);return;}
  if(vd&&rdate<vd){flash('تاريخ التقرير قبل تاريخ الحكم ('+vd+')',true);return;}
  if(!staff){flash('اختر من قرّر به من المكتب',true);return;}
  const a=appealInfo(effVerdictDeg(d0));
  if(a&&rdate>a.due&&!confirm('تاريخ التقرير '+rdate+' بعد آخر ميعاد '+a.kind+' ('+a.due+'). الحفظ مع ذلك؟'))return;
  const nn=Math.max(0,...(HEAR[code]||[]).map(x=>x.deg||0))+1;
  const rep={kind:kd,date:rdate,staff,no:v.d_no||'',note:String(v.note||'').trim(),fromDeg:n,vdate:vd,by:myId||'',at:kwNow()};
  if(!(await saveDeg(code,nn,{info:crrNewInfo(d0,kd,rdate,v.d_no||'',crrAuto(code)),sessions:[],verdict:null,reported:rep})))return;
  if(k.status==='منتهية'){await saveCase(k,cur=>Object.assign({},cur,{status:'متداولة',end:''}));}
  // الإجراءات المختارة: المفتوح يُعلَّم منجزاً (يُعتمد مباشرة للمدير، وطلب اعتماد لغيره)، وغير المربوط يُربط بالقضية
  const ids=[...f.querySelectorAll('input[name="crt"]:checked')].map(x=>x.value);let nt=0;
  for(const id of ids){const cur=(live.tasks||{})[id]||(data.tasks||[]).find(x=>x.id===id);if(!cur)continue;const now=kwNow();
    const obj=Object.assign({},cur);if(!obj.caseId){obj.caseId=k.id;if(!obj.clientId)obj.clientId=k.clientId;}
    if(taskStatus(cur)!=='منجز'){const note='تم التقرير ب'+(kd==='تمييز'?'التمييز':'الاستئناف')+' في '+rdate;
      obj.reports=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:now,by:myId||'',text:'إفادة الإنجاز: '+note}];
      Object.assign(obj,{status:'منجز',doneNote:note,doneReqAt:now,doneReqBy:myId||'',lastRep:'إفادة الإنجاز: '+note});
      if(isAdmin)Object.assign(obj,{pendingApproval:false,doneAt:now,approvedBy:myId||'',approvedAt:now});else Object.assign(obj,{pendingApproval:true,doneAt:''});}
    Object.assign(obj,{editedBy:myId||'',editedAt:now});if(await write('tasks',id,obj))nt++;}
  $('#overlay').classList.remove('show');
  flash('تم التقرير ب'+(kd==='تمييز'?'التمييز':'الاستئناف')+' في القضية '+code+'، وهي بانتظار تحديد جلسة'+(nt?' — حُدّث '+nt+' إجراء':''));
  renderQueued='force';render();setTimeout(()=>showHear(code,nn),400);
};
ACT_H.crreportundo=async t=>{
  if(ro()||!isAdmin){flash('الإلغاء للمدير فقط',true);return;}
  const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!d||!d.reported||degHasSes(d)||d.verdict){flash('لا يمكن الإلغاء بعد إضافة جلسة أو حكم',true);return;}
  if(!confirm('إلغاء التقرير وحذف درجة «'+((d.info||{}).level||'')+'» من القضية '+code+'؟ (تذهب إلى سلة المحذوفات)'))return;
  const id=degDocId(code,n);
  if(await remove('degrees',id)){try{if(cache.degrees)delete cache.degrees[id];if(live.degrees)delete live.degrees[id];fire('degrees');}catch(e){}
    flash('أُلغي التقرير. الإجراءات التي عُلّمت منجزة بقيت كما هي');setTimeout(()=>showHear(code),400);}
};
// «الجلسات غير المرحّلة»: درجة تمييز مقرر بها بلا جلسة تظهر أيضاً (قاعدة 0.0314 تغطي الاستئناف فقط)، ووسم «بانتظار جلسة»
apNoSesList=(function(f){return function(){const r=f.apply(this,arguments);const seen=new Set(r.map(x=>x.k.id));
  for(const code in HEAR){const k=caseOfCode(code);if(!k||seen.has(k.id))continue;
    (HEAR[code]||[]).forEach(d=>{if(seen.has(k.id)||!d||!d.reported||degHasSes(d)||d.verdict||(d.info&&(d.info.end||d.info.status==='منتهية')))return;
      seen.add(k.id);r.push({k,d,ap:'deg',since:String(d.reported.date||(d.info||{}).date||'').slice(0,10)});});}
  r.sort((a,b)=>(a.since||'9999').localeCompare(b.since||'9999'));return r;};})(apNoSesList);
apNoSesItem=(function(f){return function(x){let h=f.apply(this,arguments);const r=x&&x.d&&x.d.reported;
  if(r){h=h.replace('>استئناف مقرر بلا جلسة</span>','>'+(r.kind==='تمييز'?'تمييز':'استئناف')+' مقرر — بانتظار جلسة</span>');}return h;};})(apNoSesItem);
try{F_AR.reported='التقرير بالطعن';F_AR.rdate='تاريخ التقرير';}catch(e){}
(function(){try{var st=document.createElement('style');st.textContent='.crrbtn{margin-top:4px;padding:3px 10px!important;font-size:12px;border-color:#1f6f43!important;color:#1f6f43}.crrtop{border-color:#1f6f43!important;color:#1f6f43}.crrrec{background:#eef7f1;border-color:#bfe0cb}.tag.crrwait{background:#fde2e2;color:#b42318;font-weight:600;white-space:nowrap}';document.head.appendChild(st);}catch(e){}})();
