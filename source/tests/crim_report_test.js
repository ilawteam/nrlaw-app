// اختبار v0.0333: node source/tests/crim_report_test.js (بيانات وهمية فقط)
const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
const grab=n=>{const i=app.indexOf('function '+n+'(');if(i<0)throw new Error('missing '+n);let j=app.indexOf('\n}',i);return app.slice(i,j+2);};
const grab1=n=>{const i=app.indexOf('function '+n+'(');if(i<0)throw new Error('missing '+n);return app.slice(i,app.indexOf('\n',i));};
const cr=fs.readFileSync(path.join(__dirname,'../crim_report.js'),'utf8');
const crLine=n=>{const i=cr.indexOf(n);if(i<0)throw new Error('missing '+n);return cr.slice(i,cr.indexOf('\n',i));};
const crFn=n=>{const i=cr.indexOf('function '+n+'(');if(i<0)throw new Error('missing '+n);let j=cr.indexOf('\n',i);
  while(j>0&&cr[j+1]===' '){j=cr.indexOf('\n',j+1);}return cr.slice(i,j);};
const wrapAt=n=>{const i=cr.indexOf(n+'=(function(f)');let j=cr.indexOf('})('+n+');',i);return cr.slice(i,j+('})('+n+');').length);};
const src=`
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
const today=()=>TODAY;const dlSettings=()=>({civil:30,urgent:15,crim:20,cass:60,cassCrim:30});
const esc=s=>String(s);const srchNorm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ئ/g,'ي');
const ro=()=>false;const noApOn=d=>!!(d&&d.noAppeal&&d.noAppeal.reason);
let HEAR={},cases={},data={tasks:[]};const caseOfCode=c=>cases[c];const caseClientName=k=>k.cname;const taskStatus=t=>t.status||'جاري العمل';
${grab('appealInfo')}
${grab1('effVerdictDeg')}
${crLine('const CRR_CRIM_RE')}
${crLine('function crrTxt')}
${crLine('function crrIsCrim')}
${crFn('crrKind')}
${crLine('function crrLast')}
${crFn('crrCan')}
${crLine('function crrAuto')}
${crFn('crrNewInfo')}
${crLine('const CRR_TASK_RE')}
${crFn('crrTasks')}
function degHasSes(d){return (d&&d.sessions||[]).some(s=>s&&s.date);}
function isApDeg(d){return !!(d&&d.info&&/استيناف/.test(srchNorm(d.info.level)));}
let apNoSesList=function(){const out=[];for(const code in HEAR){const k=caseOfCode(code);(HEAR[code]||[]).forEach(d=>{if(!isApDeg(d)||degHasSes(d)||d.verdict||(d.info&&(d.info.end||d.info.status==='منتهية')))return;out.push({k,d,ap:'deg',since:d.info.date});});}return out;};
let apNoSesItem=x=>'<span class="tag">استئناف مقرر بلا جلسة</span>';
${wrapAt('apNoSesList')}
${wrapAt('apNoSesItem')}
return {crrAuto,HEAR,cases,data,appealInfo,crrIsCrim,crrKind,crrCan,crrNewInfo,crrTasks,apNoSesList:()=>apNoSesList(),apNoSesItem:x=>apNoSesItem(x)};`;
const M=new Function('TODAY',src)('2026-12-28');
let ok=0,bad=0;const t=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n);}};
const V={date:'2026-12-10',result:'ضدنا'};
const first=(type,extra)=>Object.assign({deg:1,info:{level:'المحكمة الكلية',type,court:'المحكمة أ',status:'منتهية',clientRole:'متهم',oppRole:'سلطة الاتهام'},sessions:[{date:'2026-11-01'}],verdict:V},extra||{});
const mk=(code,degs,st)=>{M.cases[code]={id:'id-'+code,code,clientId:'c-'+code,cname:'موكل تجريبي '+code,status:st||'متداولة'};M.HEAR[code]=degs;};
// الأنواع الجزائية
['جنح بلدية / 4','جناية / 3','جنايات','مخالفات مرور / 2','جنح تقنية المعلومات / 2','جنح مستأنفة / 1'].forEach(ty=>t('crim '+ty,M.crrIsCrim({info:{type:ty}})));
['تجاري كلي / 5','مدني جزئي / 2','اسرة حولي / 10','عمالي كلي / 1','مستعجل / 3','اداري / 1'].forEach(ty=>t('not crim '+ty,!M.crrIsCrim({info:{type:ty,level:'المحكمة الكلية'}})));
// نوع الطعن
t('kind first',M.crrKind(first('جنح بلدية / 4'))==='استئناف');
t('kind appeal',M.crrKind({info:{level:'محكمة الاستئناف',type:'جنح مستأنفة / 1'}})==='تمييز');
t('kind cass none',M.crrKind({info:{level:'محكمة التمييز',type:'تمييز جزائي'}})==='');
t('kind nyaba none',M.crrKind({info:{level:'النيابة',type:'جنح'}})==='');
// الزر: آخر درجة جزائية فيها حكم
mk('A',[first('جنح بلدية / 4')]);t('can A',M.crrCan('A',M.HEAR.A[0]));
mk('B',[first('تجاري كلي / 5')]);t('civil no button',!M.crrCan('B',M.HEAR.B[0]));
mk('C',[first('جنح عادية / 2',{verdict:null,info:{level:'المحكمة الكلية',type:'جنح عادية / 2',status:'متداولة'}})]);t('no verdict no button',!M.crrCan('C',M.HEAR.C[0]));
mk('D',[first('جنح عادية / 2'),{deg:2,info:{level:'محكمة الاستئناف',type:'جنح مستأنفة / 3',status:'متداولة'},sessions:[]}]);t('not last no button',!M.crrCan('D',M.HEAR.D[0]));
mk('E',[first('جناية / 1',{noAppeal:{reason:'صلح'}})]);t('noAppeal no button',!M.crrCan('E',M.HEAR.E[0]));
mk('F',[first('جنح عادية / 2'),{deg:2,info:{level:'محكمة الاستئناف',type:'جنح مستأنفة / 3',status:'منتهية'},sessions:[{date:'2026-12-01'}],verdict:{date:'2026-12-20',result:'ضدنا'}}]);
t('cass from appeal',M.crrCan('F',M.HEAR.F[1])&&M.crrKind(M.HEAR.F[1])==='تمييز');
mk('G',[first('جناية / حصر',{verdict:null,info:{level:'المحكمة الكلية',type:'جناية / حصر',status:'منتهية',end:'2026-10-25'}})],'منتهية');
t('ended no verdict, closed case: button',M.crrCan('G',M.HEAR.G[0]));
// الدرجة الجديدة
const ni=M.crrNewInfo(first('جنح بلدية / 4'),'استئناف','2026-12-20','');
t('new appeal info',ni.level==='محكمة الاستئناف'&&ni.type==='جنح مستأنفة'&&ni.status==='متداولة'&&ni.court==='المحكمة أ'&&ni.date==='2026-12-20'&&ni.clientRole==='متهم');
t('new jinaya',M.crrNewInfo(first('جناية / 1'),'استئناف','2026-12-20','').type==='جنايات مستأنفة');
t('new mukhalafa',M.crrNewInfo(first('مخالفات / 1'),'استئناف','2026-12-20','').type==='مخالفات مستأنفة');
const nc=M.crrNewInfo(M.HEAR.F[1],'تمييز','2026-12-27','55-2026');t('new cass',nc.level==='محكمة التمييز'&&nc.type==='تمييز جزائي'&&nc.no==='55-2026');
// «الجلسات غير المرحّلة»
mk('H',[first('جنح بلدية / 4'),{deg:2,info:ni,sessions:[],verdict:null,reported:{kind:'استئناف',date:'2026-12-20'}}]);
mk('I',[first('جنح عادية / 2'),M.HEAR.F[1],{deg:3,info:nc,sessions:[],verdict:null,reported:{kind:'تمييز',date:'2026-12-27'}}]);
let L=M.apNoSesList();t('appeal in list',L.some(x=>x.k.code==='H'));t('cass in list',L.some(x=>x.k.code==='I'&&x.since==='2026-12-27'));
t('cass tag',/تمييز مقرر — بانتظار جلسة/.test(M.apNoSesItem(L.find(x=>x.k.code==='I'))));
t('appeal tag',/استئناف مقرر — بانتظار جلسة/.test(M.apNoSesItem(L.find(x=>x.k.code==='H'))));
M.HEAR.I[2].sessions=[{date:'2027-01-20'}];M.HEAR.H[1].sessions=[{date:'2027-01-15'}];L=M.apNoSesList();
t('leaves list after hearing',!L.some(x=>x.k.code==='I'||x.k.code==='H'));
t('no button after report',!M.crrCan('H',M.HEAR.H[0])&&!M.crrCan('H',M.HEAR.H[1]));
// المخالفات ميعادها جزائي
t('mukhalafa crim deadline',M.appealInfo(first('مخالفات / 1')).kind==='استئناف جزائي');
t('jinah crim deadline',M.appealInfo(first('جنح بلدية / 4')).days===20);
// الإجراءات المطابقة
M.data.tasks=[{id:'t1',title:'التقرير بالاستئناف',caseId:'id-A',status:'جاري العمل'},{id:'t2',title:'التقرير بالاستئناف موكل',status:'منجز'},
 {id:'t3',title:'استلام الملف',caseId:'id-A',status:'جاري العمل'},{id:'t4',title:'التقرير بالاستئناف',caseId:'id-B',status:'جاري العمل'},{id:'t5',title:'عدم التقرير بالاستئناف',caseId:'id-A'}];
const tk=M.crrTasks(M.cases.A);
t('linked open preselected',tk.some(x=>x.t.id==='t1'&&x.pre));t('unlinked by name offered not preselected',tk.some(x=>x.t.id==='t2'&&!x.pre));
t('unrelated excluded',!tk.some(x=>['t3','t4','t5'].includes(x.t.id)));
// v0.0335: الرقم الآلي ينتقل من آخر درجة فيها رقم (لا يتغير إلا عند الإحالة)
mk('J',[{deg:1,info:{level:'المحكمة الكلية',type:'جنح / 1',auto:'7001'},verdict:V},{deg:2,info:{level:'محكمة الاستئناف',type:'جنح مستأنفة / 2',auto:''}}]);
t('auto falls back to first',M.crrAuto('J')==='7001');
mk('K',[{deg:1,info:{level:'المحكمة الكلية',type:'جنح / 1',auto:'-'}},{deg:2,info:{level:'محكمة الاستئناف',auto:'7002'}}]);t('auto from latest',M.crrAuto('K')==='7002');
t('new deg carries auto',M.crrNewInfo(M.HEAR.J[0],'استئناف','2026-12-20','',M.crrAuto('J')).auto==='7001');
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
