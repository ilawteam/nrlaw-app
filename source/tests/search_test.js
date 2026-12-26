// اختبارات البحث: node source/tests/search_test.js  (من جذر المستودع، بعد بناء app.js)
// أسماء الاختبار وهمية؛ لا بيانات موكلين في المستودع.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','..','app.js'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error('missing '+a);return src.slice(i,j);};
const lib=src.slice(src.indexOf('function srchNorm'),src.indexOf('\n',src.indexOf('function srchHas(h,q)'))+1).replace(/^document\.addEventListener.*$/m,'');
const gs=cut('const normAr=s=>','function renderSearch(');
const ctx={};
const data={clients:[{id:'c1',name:'أحمد سعد عوض المثالي'},{id:'c2',name:'عذارى فهد المثالي'},{id:'c3',name:'نجيبة علي عبدالله'}],
  cases:[{code:'1-1',clientId:'c1',opponent:'خلود نواف المثالي',subject:'نفقة'},{code:'2-1',clientId:'c3',opponent:'شركة أ',subject:'إيجار'}],staff:[]};
const HEAR={'1-1':[{info:{no:'12345/2026',auto:'987654'}}]};
const cm={};data.clients.forEach(c=>cm[c.id]=c);
const clientCode=c=>c.code||'',caseClientName=k=>(cm[k.clientId]||{}).name||'',crTxt=()=>'',staffFull=s=>s.name||'';
eval(lib+gs+';ctx.srchNorm=srchNorm;ctx.srchHas=srchHas;ctx.globalSearch=globalSearch;');
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FAIL',m);}else console.log('ok  ',m);};
const H='أحمد سعد عوض المثالي';
const yes=[['احمد المثالي','بلا همزة وكلمات متفرقة'],['المثالي احمد','ترتيب معكوس'],['\u200Fالمثالي','RLM من الإملاء'],['المثالي\u200E','LRM'],['\u2067المثالي\u2069','عزل الاتجاه'],
 ['المثالي\uFFFC','علامة الإملاء U+FFFC'],['المث\u200Bالي','عرض صفري'],['المثالي\u00A0','مسافة غير منكسرة'],['المثالى','ى بدل ي'],['أَحْمَد','تشكيل'],['احـــمد','تطويل'],
 ['\uFE8D\uFEA3\uFEE4\uFEAA','أشكال العرض العربية (NFKC)'],['\u0627\u0654\u062D\u0645\u062F','همزة مركبة'],['\u061Cاحمد','ALM'],['  احمد   المثالي  ','مسافات زائدة']];
for(const [q,m] of yes)ok(ctx.srchHas(H,q),m);
ok(ctx.srchHas('نجيبة علي عبدالله','نجيبه عبد الله'),'ة/ه و«عبد الله»=«عبدالله»');
ok(ctx.srchHas('12345/2026','١٢٣٤٥'),'أرقام عربية');
ok(ctx.srchHas('12345/2026','12345 - 2026'),'رقم القضية والسنة');
ok(!ctx.srchHas(H,'احمد خالد'),'كلمة غير موجودة لا تطابق');
ok(!ctx.srchHas('5673/2026','5674'),'رقم مختلف لا يطابق');
const r=ctx.globalSearch('\u200Fعذاري\uFFFC');ok(r&&r.clients.length===1,'البحث العلوي: «عذاري» بالإملاء يجد «عذارى»');
const r2=ctx.globalSearch('المثالي احمد');ok(r2&&r2.clients.length===1&&r2.cases.length===1,'البحث العلوي: موكل وقضيته');
const r3=ctx.globalSearch('987654');ok(r3&&r3.cases.length===1,'البحث العلوي: الرقم الآلي');
console.log(bad?bad+' فشل':'كل الاختبارات ناجحة');process.exit(bad?1:0);
