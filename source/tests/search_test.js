// اختبارات البحث: node source/tests/search_test.js  (من جذر المستودع، بعد بناء app.js)
// أسماء الاختبار وهمية؛ لا بيانات موكلين في المستودع.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','..','app.js'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error('missing '+a);return src.slice(i,j);};
const lib=src.slice(src.indexOf('function srchNorm'),src.indexOf('\n',src.indexOf('function srchHas(h,q)'))+1).replace(/^document\.addEventListener.*$/m,'');
const gs=cut('const normAr=s=>','function renderSearch(');
const ctx={};
const data={clients:[{id:'c1',name:'أمجد رائف سلوان التجريبي'},{id:'c2',name:'هنادى وسيم التجريبي'},{id:'c3',name:'ريمة صالح عبدالله'}],
  cases:[{code:'1-1',clientId:'c1',opponent:'غادة مروان التجريبي',subject:'نفقة'},{code:'2-1',clientId:'c3',opponent:'شركة أ',subject:'إيجار'}],staff:[]};
const HEAR={'1-1':[{info:{no:'12345/2026',auto:'987654'}}]};
const cm={};data.clients.forEach(c=>cm[c.id]=c);
const clientCode=c=>c.code||'',caseClientName=k=>(cm[k.clientId]||{}).name||'',crTxt=()=>'',staffFull=s=>s.name||'';
eval(lib+gs+';ctx.srchNorm=srchNorm;ctx.srchHas=srchHas;ctx.globalSearch=globalSearch;');
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}else console.log('ok  ',m);};
const H='أمجد رائف سلوان التجريبي';
const yes=[['امجد التجريبي','بلا همزة وكلمات متفرقة'],['التجريبي امجد','ترتيب معكوس'],['\u200Fالتجريبي','RLM من الإملاء'],['التجريبي\u200E','LRM'],['\u2067التجريبي\u2069','عزل الاتجاه'],
 ['التجريبي\uFFFC','علامة الإملاء U+FFFC'],['التجر\u200Bيبي','عرض صفري'],['التجريبي\u00A0','مسافة غير منكسرة'],['التجريبى','ى بدل ي'],['أَمْجَد','تشكيل'],['امـــجد','تطويل'],
 ['\uFE8D\uFEE3\uFEA0\uFEAA','أشكال العرض العربية (NFKC)'],['\u0627\u0654\u0645\u062C\u062F','همزة مركبة'],['\u061Cامجد','ALM'],['  امجد   التجريبي  ','مسافات زائدة']];
for(const [q,m] of yes)ok(ctx.srchHas(H,q),m);
ok(ctx.srchHas('ريمة صالح عبدالله','ريمه عبد الله'),'ة/ه و«عبد الله»=«عبدالله»');
ok(ctx.srchHas('12345/2026','١٢٣٤٥'),'أرقام عربية');
ok(ctx.srchHas('12345/2026','12345 - 2026'),'رقم القضية والسنة');
ok(!ctx.srchHas(H,'امجد خالد'),'كلمة غير موجودة لا تطابق');
ok(!ctx.srchHas('5673/2026','5674'),'رقم مختلف لا يطابق');
const r=ctx.globalSearch('\u200Fهنادي\uFFFC');ok(r&&r.clients.length===1,'البحث العلوي: «هنادي» بالإملاء يجد «هنادى»');
const r2=ctx.globalSearch('سلوان امجد');ok(r2&&r2.clients.length===1&&r2.cases.length===1,'البحث العلوي: موكل وقضيته');
const r3=ctx.globalSearch('987654');ok(r3&&r3.cases.length===1,'البحث العلوي: الرقم الآلي');
console.log(bad?bad+' فشل':'كل الاختبارات ناجحة');process.exit(bad?1:0);
