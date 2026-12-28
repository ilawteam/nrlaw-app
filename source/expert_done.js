// v0.0323: انتهاء مرحلة الخبراء: آخر قرار «حجزت للتقرير» ولم تأتِ بعده جلسة خبراء
function expRsvNorm(s){return String(s==null?'':s).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/\s+/g,' ');}
function expReserved(dec){return /حجز\S*\s*(الدعو[يه]\s*)?(لل|ل)?\s*(ال)?تقرير/.test(expRsvNorm(dec));}
function expDone(ses){let r='';for(const z of (ses||[])){if(expReserved(z&&z.decision)&&(z.date||'')>r)r=z.date||'';}
 if(!r)return false;return !(ses||[]).some(z=>z&&(z.date||'')>r&&/خبر/.test(z.type||''));}
