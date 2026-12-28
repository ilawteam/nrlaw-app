// اختبار v0.0327: node source/tests/no_appeal_test.js
const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
const grab=n=>{const i=app.indexOf('function '+n+'(');let j=app.indexOf('\n}',i);return app.slice(i,j+2);};
const grab1=n=>{const i=app.indexOf('function '+n+'(');return app.slice(i,app.indexOf('\n',i));};
const nap=fs.readFileSync(path.join(__dirname,'../no_appeal.js'),'utf8');
const pick=n=>{const i=nap.indexOf('function '+n+'(');return nap.slice(i,nap.indexOf('\n',i));};
let TODAY='2026-12-27';
const src=`
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
const today=()=>TODAY;const dlSettings=()=>({civil:30,urgent:15,crim:20,cass:60,cassCrim:30});
const esc=s=>String(s);
${grab('appealInfo')}
${grab1('effVerdictDeg')}
${pick('noApOn')}
let HEAR={},cases={};const caseOfCode=c=>cases[c];
${grab('deadlines')}
function appealList(){const out=[];for(const code in HEAR){const degs=HEAR[code];const k=caseOfCode(code);if(!k)continue;const last=degs[degs.length-1];if(!last||!last.info)continue;
 ${(()=>{const i=app.indexOf("{const ld=effVerdictDeg(last);");return app.slice(i,app.indexOf('\n',i)).replace(/appeal\.push/,'out.push');})()}}return out;}
return {HEAR,cases,appealList,deadlines,noApOn};`;
const M=new Function('TODAY',src)(TODAY);
let ok=0,bad=0;const t=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n);}};
const mk=(code,deg,st)=>{M.cases[code]={code,status:st||'متداولة'};M.HEAR[code]=[deg];};
const has=c=>M.appealList().some(x=>x.k.code===c);
// حكم مستعجل لصالحنا فات ميعاده (مثل الحالة في الصورة): يبقى في الطعون
mk('A',{deg:1,info:{level:'المحكمة الكلية',type:'مستعجل / 10',status:'منتهية',end:'2026-12-10'},verdict:{date:'2026-12-10',result:'لصالحنا'}});
t('late stays',has('A'));
t('late not in deadlines',!M.deadlines().some(x=>x.k.code==='A'));
// حكم قديم جداً يبقى أيضاً
mk('B',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري كلي / 1'},verdict:{date:'2026-01-05',result:'ضدنا'}});
t('old stays',has('B'));
// بعد قيد «لم يتم الطعن» يخرج
M.HEAR.A[0].noAppeal={reason:'الحكم لصالحنا ولم يطعن الخصم',vdate:'2026-12-10',by:'u',at:'x'};
t('noAppeal removes',!has('A'));
// تعديل تاريخ الحكم بعد القيد يعيدها
M.HEAR.A[0].verdict.date='2026-12-12';t('new verdict date returns',has('A'));
// التراجع
M.HEAR.A[0].verdict.date='2026-12-10';M.HEAR.A[0].noAppeal=null;t('undo returns',has('A'));
// قيد على حكم ميعاده مفتوح يخرجه من المواعيد أيضاً
mk('C',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري مدني جزئي / 2'},verdict:{date:'2026-12-20',result:'لصالحنا'}});
t('open in deadlines',M.deadlines().some(x=>x.k.code==='C'));
M.HEAR.C[0].noAppeal={reason:'صلح',vdate:'2026-12-20'};
t('noAppeal open out of list',!has('C'));t('noAppeal open out of deadlines',!M.deadlines().some(x=>x.k.code==='C'));
// قضية منتهية نهائياً لا تظهر
mk('D',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري'},verdict:{date:'2026-12-01',result:'ضدنا'}},'منتهية');t('closed excluded',!has('D'));
// درجة جديدة (طعن مقيد) بلا حكم تُخرجها
mk('E',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري'},verdict:{date:'2026-11-01',result:'ضدنا'}});M.HEAR.E.push({deg:2,info:{level:'محكمة الاستئناف',type:'استئناف'},sessions:[]});
t('new degree removes',!has('E'));
// درجة منتهية بلا حكم مسجل (تاريخ انتهاء فقط) تظهر، والقيد عليها يعمل
mk('F',{deg:1,info:{level:'المحكمة الكلية',type:'عمالي',status:'منتهية',end:'2026-11-26'}});t('missing verdict shows',has('F'));
M.HEAR.F[0].noAppeal={reason:'قرر الموكل عدم الطعن',vdate:'2026-11-26'};t('missing verdict noAppeal',!has('F'));
// v0.0328: درجة النيابة لا ميعاد طعن لها، وتبقى في القائمة حتى الزر
mk('G',{deg:1,info:{level:'النيابة',type:'نيابه عامه / -',status:'منتهية',end:'2026-12-21'},verdict:{date:'2026-12-21',result:'لصالحنا'}});
t('nyaba no deadline',!M.deadlines().some(x=>x.k.code==='G'));t('nyaba in list',has('G'));
M.HEAR.G[0].noAppeal={reason:'صلح',vdate:'2026-12-21'};t('nyaba noAppeal',!has('G'));
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
