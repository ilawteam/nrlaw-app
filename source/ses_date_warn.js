// ===== v0.0337 (28-12-2026، طلب المدير): تنبيه عند إدخال جلسة يوم جمعة أو سبت أو بعد أكثر من سنة =====
// يظهر سؤال تأكيد في: إضافة جلسة، ترحيل الجلسة (من القضية ومن «الجلسات غير المرحّلة»)، وتعديل تاريخ جلسة.
// «موافق» يحفظ كما هو، و«إلغاء» يرجع إلى النموذج دون حفظ. الاختبار: node source/tests/ses_date_warn_test.js
const SDW_DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function sdwPlusYear(iso){const t=new Date(iso+'T00:00:00Z');t.setUTCFullYear(t.getUTCFullYear()+1);return t.toISOString().slice(0,10);}
function sesDateWarn(date,t0){date=String(date||'').trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return '';const w=[];const dow=new Date(date+'T00:00:00Z').getUTCDay();
  if(dow===5||dow===6)w.push('يوافق يوم '+SDW_DAYS[dow]+' (عطلة المحاكم)');
  if(date>sdwPlusYear(t0||today()))w.push('بعد أكثر من سنة من اليوم');
  return w.length?'تنبيه: تاريخ الجلسة '+date+' '+w.join('، و')+'.\nهل التاريخ صحيح؟ اضغط «موافق» للحفظ أو «إلغاء» للتصحيح.':'';}
function sesDateOk(date){const m=sesDateWarn(date);return !m||confirm(m);}
FORM_H.ses=(function(f0){return async function(f,v){if(!sesDateOk(v.date))return;return f0.apply(this,arguments);};})(FORM_H.ses);
doRoll=(function(f0){return async function(code,n,sid,dt,tm,v){if(v&&v.date&&v.date>dt&&!sesDateOk(v.date))return false;return f0.apply(this,arguments);};})(doRoll);
FORM_H.sesedit=(function(f0){return async function(f,v){let old='';try{const d=(HEAR[f.dataset.code]||[]).find(x=>x.deg===Number(f.dataset.deg));const ss=(d&&d.sessions)||[];old=(ss[findSesIx(ss,f.dataset.sid,f.dataset.ix)]||{}).date||'';}catch(e){}
  if(v.date&&v.date!==old&&!sesDateOk(v.date))return;return f0.apply(this,arguments);};})(FORM_H.sesedit);
