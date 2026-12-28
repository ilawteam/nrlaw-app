// ===== v0.0327 (27-12-2026): زر «لم يتم الطعن» في قائمة «الطعون» =====
// قاعدة المدير: القضية التي صدر فيها حكم في آخر درجة تبقى في «الطعون» حتى بعد فوات الميعاد (قد يطعن الخصم متأخراً)،
// ولا تخرج إلا بقيد طعن (درجة جديدة) أو بزر «لم يتم الطعن» مع سبب إجباري. يُحفظ السبب ومن ضغط والتاريخ في الدرجة (noAppeal)،
// ويظهر في القضية وسجل الحركات، ويمكن التراجع عنه. القضايا «المنتهية نهائياً» لا تظهر في «الطعون» كما في 0.0325.
const NOAP_REASONS=['الحكم لصالحنا ولم يطعن الخصم','قرر الموكل عدم الطعن','صلح','أخرى'];
// القيد يخص حكماً بعينه: إن عُدّل تاريخ الحكم بعد القيد تعود القضية إلى القائمة
function noApOn(d){const na=d&&d.noAppeal;if(!na||!na.reason)return false;const vd=((d.verdict||{}).date)||'';return !na.vdate||na.vdate===vd;}
function noApLate(d,a){
  if(!a){const lv=((d&&d.info)||{}).level||'';return /تمييز/.test(lv)?'<span class="tag noaplate">حكم تمييز</span>':'';}
  const n=-a.left;return `<span class="tag noaplate" title="آخر موعد ${esc(a.kind)} كان ${esc(a.due)}">فات ميعاد ${esc(a.kind)} منذ ${n} ${n===1?'يوم':n===2?'يومين':n<=10?'أيام':'يوماً'}</span>`;
}
function noApRec(code,d){
  const na=d&&d.noAppeal;if(!na||!na.reason)return '';
  const on=noApOn(d);
  return `<div class="verdict noaprec"><b>لم يتم الطعن${on?'':' (على حكم سابق)'}:</b> ${esc(na.reason)}<br><small class="muted">سجّله ${esc(staffName(na.by)||'—')} في ${esc(String(na.at||'').slice(0,10))}${na.vdate?' — على حكم '+esc(na.vdate):''}</small>${ro()?'':` <button class="sec" style="padding:2px 10px;font-size:12px" data-act="noappealundo" data-code="${esc(code)}" data-deg="${d.deg}">تراجع وإعادتها إلى «الطعون»</button>`}</div>`;
}
ACT_H.noappeal=t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);const k=caseOfCode(code);
  const d0=(HEAR[code]||[]).find(x=>x.deg===n);if(!k||!d0)return;
  const d=effVerdictDeg(d0);const v=d.verdict||{};const a=appealInfo(d);
  const note=a&&a.left>=0?`<div class="note">ميعاد ${esc(a.kind)} ما زال مفتوحاً حتى ${esc(a.due)}. تأكد قبل الحفظ.</div>`:(a?`<div class="muted" style="margin-bottom:8px">${noApLate(d,a)}</div>`:'');
  $('#panel').innerHTML=`<div class="toolbar"><h2>لم يتم الطعن — ${esc(code)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div style="margin-bottom:8px"><b>${esc(caseClientName(k))}${crTag(k,d)}</b><span class="subj">${esc(k.subject)}</span><small class="muted">${esc((d.info||{}).level||'')} — الحكم ${esc(v.date||'')}${v.result?' — '+esc(v.result):''}</small><br><small>${numLine(d.info)}</small></div>${note}
  <form data-form="noappeal" data-code="${esc(code)}" data-deg="${n}">
   <div class="noapopts"><div style="font-weight:600;margin-bottom:6px">السبب *</div>${NOAP_REASONS.map((r,i)=>`<label class="noapopt"><input type="radio" name="why" value="${esc(r)}"${i===0&&/لصالحنا/.test(v.result||'')?' checked':''}> ${esc(r)}</label>`).join('')}</div>
   <label class="wide" style="margin-top:8px">تفاصيل السبب <span class="noapreq">(إجباري عند «أخرى»)</span><textarea name="note" rows="3" placeholder="مثال: فات الميعاد ولم يُعلن أي طعن من الخصم"></textarea></label>
   <div style="margin-top:12px"><button class="primary" type="submit">حفظ وإخراجها من «الطعون»</button></div>
  </form>`;
  $('#overlay').classList.add('show');
};
FORM_H.noappeal=async(f,v)=>{
  const code=f.dataset.code,n=Number(f.dataset.deg);
  const why=String(v.why||'').trim(),note=String(v.note||'').trim();
  if(!why){flash('اختر سبب عدم الطعن',true);return;}
  if(why==='أخرى'&&note.length<3){flash('اكتب السبب في خانة التفاصيل',true);return;}
  const reason=why==='أخرى'?note:(note?why+' — '+note:why);
  const d0=(HEAR[code]||[]).find(x=>x.deg===n);const vdate=((effVerdictDeg(d0)||{}).verdict||{}).date||'';
  if(await saveDeg(code,n,{noAppeal:{reason,vdate,by:myId||'',at:kwNow()}})){
    $('#overlay').classList.remove('show');flash('أُخرجت القضية '+code+' من «الطعون»: '+reason);renderQueued='force';render();
  }
};
ACT_H.noappealundo=async t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);
  if(!confirm('إعادة القضية '+code+' إلى قائمة «الطعون» وإلغاء قيد «لم يتم الطعن»؟'))return;
  if(await saveDeg(code,n,{noAppeal:null})){flash('أُعيدت القضية '+code+' إلى «الطعون»');setTimeout(()=>showHear(code,n),400);}
};
try{F_AR.noAppeal='لم يتم الطعن';F_AR.reason='السبب';F_AR.vdate='تاريخ الحكم';}catch(e){}
(function(){try{var st=document.createElement('style');st.textContent='.tag.noaplate{background:#fde2e2;color:#b42318;font-weight:600;white-space:nowrap}.noapbtn{margin-top:4px;padding:3px 10px!important;font-size:12px;border-color:#c9a24a!important;color:#5a4410}.noapopts{display:flex;flex-direction:column;gap:6px}.noapopt{flex-direction:row!important;align-items:center;gap:8px!important;font-size:15px;color:var(--text)!important;background:var(--gray);border-radius:8px;padding:8px 10px;cursor:pointer}.noapopt input{width:20px;height:20px;margin:0}.noapreq{color:var(--red)}.noaprec{background:#fff7e6;border-color:#f0d9a8}';document.head.appendChild(st);}catch(e){}})();
