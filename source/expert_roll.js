// ===== v0.0330 (28-12-2026): جلسة الخبراء تبقى في «الجلسات غير المرحّلة» حتى تُسجَّل جلسة الخبراء التالية أو «حجزت للتقرير» =====
// طلب المدير: جلسة خبراء مضى تاريخها (أو اليوم) لا تُعد مرحّلة لمجرد وجود جلسة محكمة لاحقة مسجلة مسبقاً.
// تُعد مرحّلة إذا: سُجّلت بعدها جلسة خبراء، أو قرارها أو قرار جلسة بعدها «حجزت للتقرير»، أو مضت بعدها جلسة أخرى.
// وتُعد منتهية أيضاً بقرار إيداع التقرير أو انتهاء المأمورية أو إعادة الملف للمحكمة
function expStageEnd(dec){const t=expRsvNorm(dec);return expReserved(dec)||/(ايداع|اودع\S*)\s+(\S+\s+)?(ال)?تقرير|انتهاء\s*(ال)?ماموري|اعاد[هة]?\s*(ال)?(ملف|دعو)/.test(t);}
function expIsSes(s){return !!(s&&/خبر/.test(s.type||''));}
function expOpenSes(d,s,t0){
  if(!d||!expIsSes(s)||!s.date||s.date>t0)return false;
  const i=d.info||{};if(i.status==='منتهية'||i.end||d.verdict)return false;
  if(expStageEnd(s.decision))return false;
  for(const z of (d.sessions||[])){if(!z||z===s||!z.date||z.date<=s.date)continue;
    if(expIsSes(z)||expStageEnd(z.decision)||z.date<=t0)return false;}
  return true;}
function expUnrolled(d,t0){const L=((d&&d.sessions)||[]).filter(z=>z&&z.date&&z.date<=t0&&expIsSes(z)).sort((a,b)=>b.date.localeCompare(a.date));const e=L[0];return e&&expOpenSes(d,e,t0)?e:null;}
homeData=(function(f){return function(){const r=f.apply(this,arguments);try{const t0=today();const have=new Set(r.unrolled.map(x=>x.k&&x.k.code));
  for(const code in HEAR){if(have.has(code))continue;const k=caseOfCode(code);if(!k||k.status!=='متداولة')continue;const degs=HEAR[code];const last=degs[degs.length-1];if(!last||!last.info)continue;const e=expUnrolled(last,t0);if(e)r.unrolled.push({k,d:last,s:e,exp:true});}
  const ap=r.unrolled.filter(x=>x.ap),rest=r.unrolled.filter(x=>!x.ap).sort((a,b)=>(b.s.date||'').localeCompare(a.s.date||''));r.unrolled=ap.concat(rest);}catch(e){}return r;};})(homeData);
