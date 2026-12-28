// ===== v0.0325 (27-12-2026): زر «منتهية نهائياً» =====
// قاعدة المدير: لا تُجعل القضية «منتهية» إلا بعد فوات ميعاد الطعن على حكم آخر درجة، أو بعد حكم التمييز.
// قبل ذلك (لا حكم مسجل، أو الميعاد مفتوح) لا تُغلق إلا بتأكيد مكتوب يذكر السبب (صلح، ترك، دفع الغرامة...)، ويُحفظ السبب في القضية.
// يشمل كل طرق الإغلاق: نموذج تعديل القضية، زر «منتهية نهائياً»، سؤال الإغلاق بعد الحكم، الإغلاق الجماعي.
function closeGate(k){
  const ds=(k&&HEAR[k.code])||[];
  if(!ds.length)return {ok:false,why:'لا توجد درجة تقاضٍ مسجلة للقضية'};
  const last=effVerdictDeg(ds[ds.length-1]);const v=(last&&last.verdict)||{};
  if(!v.date)return {ok:false,why:'لم يُسجَّل حكم آخر درجة'};
  if(/تمييز/.test(((last.info||{}).level)||''))return {ok:true};
  const a=appealInfo(last);
  if(!a||a.left<0)return {ok:true};
  return {ok:false,why:'ميعاد '+a.kind+' مفتوح حتى '+a.due+(v.result?' والحكم «'+v.result+'»':''),due:a.due};
}
function closeAsk(k,g){
  const r=prompt('لا يمكن جعل القضية '+k.code+' «منتهية نهائياً» الآن: '+g.why+'.\n\nالقضية «منتهية نهائياً» بعد فوات ميعاد الطعن على آخر حكم أو بعد حكم التمييز. إن كان لا بد من إغلاقها الآن (صلح، ترك، تنازل، دفع الغرامة...) فاكتب سبب الإغلاق ثم اضغط موافق:','');
  const t=String(r==null?'':r).trim();
  if(t.length<3){flash('لم تُغلق القضية '+k.code+': يلزم ذكر السبب',true);return null;}
  return t;
}
const _saveCase0=saveCase;
saveCase=async function(k,patch,meta){
  try{
    const now=(live.cases&&live.cases[k.id])||k;
    if(now&&now.status!=='منتهية'){
      const prev=typeof patch==='function'?patch(JSON.parse(JSON.stringify(now))):Object.assign({},now,patch||{});
      if(prev&&prev.status==='منتهية'){
        const g=closeGate(k);
        if(!g.ok){
          const why=closeAsk(k,g);if(!why)return false;
          const stamp={closeReason:why,closeForcedBy:myId||'',closeForcedAt:kwNow()};
          if(typeof patch==='function'){const p0=patch;patch=cur=>{const r=p0(cur);return (r&&r.status==='منتهية')?Object.assign(r,stamp):r;};}
          else patch=Object.assign({},patch,stamp);
        }
      }
    }
  }catch(e){}
  return _saveCase0(k,patch,meta);
};
// حكم يُسجَّل على قضية مغلقة وميعاد الطعن فيه مفتوح: يُقترح إعادتها «متداولة» لتظهر في «الطعون»
const _fvClose=FORM_H.verdict;
FORM_H.verdict=async function(f,v){
  const r=await _fvClose.apply(this,arguments);
  try{
    const code=f.dataset.code,n=Number(f.dataset.deg);const k=caseOfCode(code);const ds=HEAR[code]||[];const d=ds.find(x=>x.deg===n);
    if(k&&k.status==='منتهية'&&!ro()&&d&&d===ds[ds.length-1]&&v.date&&(v.result==='ضدنا'||v.result==='لصالحنا جزئياً')){
      const a=appealInfo({info:d.info||{},verdict:{date:v.date}});
      if(a&&a.left>=0){await sleep(800);
        if(confirm('القضية '+code+' مغلقة «منتهية»، والحكم «'+v.result+'» وميعاد '+a.kind+' مفتوح حتى '+a.due+'.\n\nهل تعيدها «متداولة» لتظهر في قائمة «الطعون»؟')){
          if(await _saveCase0(k,cur=>{cur.status='متداولة';cur.end='';delete cur.closeReason;delete cur.closeForcedBy;delete cur.closeForcedAt;return cur;}))flash('أُعيدت القضية '+code+' متداولة');}}
    }
  }catch(e){}
  return r;
};
