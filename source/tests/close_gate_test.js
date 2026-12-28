// اختبار v0.0325: node source/tests/close_gate_test.js
const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
const grab=n=>{const i=app.indexOf('function '+n+'(');let j=app.indexOf('\n}',i);return app.slice(i,j+2);};
const grab1=n=>{const i=app.indexOf('function '+n+'(');return app.slice(i,app.indexOf('\n',i));};
let TODAY='2026-12-27';
const src=`
const addDays=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
const today=()=>TODAY;const dlSettings=()=>({civil:30,urgent:15,crim:20,cass:60,cassCrim:30});
${grab('appealInfo')}
${grab1('effVerdictDeg')}
let HEAR={},live={cases:{}},myId='u1',saved=[],prompts=[],answer=null,flashes=[];
const kwNow=()=>'now',flash=(m)=>flashes.push(m),ro=()=>false,sleep=()=>Promise.resolve(),caseOfCode=c=>Object.values(live.cases).find(k=>k.code===c);
global.prompt=m=>{prompts.push(m);return answer;};global.confirm=()=>true;
async function saveCase(k,patch){const cur=JSON.parse(JSON.stringify(live.cases[k.id]));const n=typeof patch==='function'?patch(cur):Object.assign(cur,patch);saved.push(n);live.cases[k.id]=n;return true;}
const FORM_H={verdict:async()=>{}};
${fs.readFileSync(path.join(__dirname,'../close_gate.js'),'utf8')}
module.exports={setT:t=>TODAY=t,get:()=>({HEAR,live,saved,prompts,flashes}),setAns:a=>answer=a,closeGate,saveCase:(...a)=>saveCase(...a),FORM_H,reset:()=>{saved.length=0;prompts.length=0;flashes.length=0;}};`;
const M=new Function('module','require','TODAY',src+';return module.exports;')({exports:{}},require,TODAY);
let ok=0,bad=0;const t=(n,c)=>{if(c){ok++;}else{bad++;console.log('FAIL',n);}};
(async()=>{
 const S=M.get();
 const mk=(code,deg)=>{S.live.cases[code]={id:code,code,status:'متداولة'};S.HEAR[code]=[deg];return S.live.cases[code];};
 // 1) حكم ضدنا اليوم أول درجة: مغلق
 let k=mk('A',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري مدني جزئي / 2'},verdict:{date:'2026-12-27',result:'ضدنا'}});
 t('open civil',!M.closeGate(k).ok);
 M.setAns(null);let r=await M.saveCase(k,{status:'منتهية'});t('blocked no reason',r===false&&S.live.cases.A.status==='متداولة'&&S.prompts.length===1);
 M.reset();M.setAns('صلح');r=await M.saveCase(k,cur=>{cur.status='منتهية';return cur;});t('closed with reason',r&&S.live.cases.A.status==='منتهية'&&S.live.cases.A.closeReason==='صلح');
 // 2) لا حكم مسجل
 M.reset();k=mk('B',{deg:1,info:{level:'المحكمة الكلية',type:'تجاري'},sessions:[]});t('no verdict blocked',!M.closeGate(k).ok);
 // 3) ميعاد فات
 k=mk('C',{deg:1,info:{level:'المحكمة الكلية',type:'مدني كلي'},verdict:{date:'2026-10-01',result:'ضدنا'}});t('passed ok',M.closeGate(k).ok);
 M.reset();r=await M.saveCase(k,{status:'منتهية'});t('passed closes silently',r&&S.prompts.length===0&&S.live.cases.C.status==='منتهية'&&!S.live.cases.C.closeReason);
 // 4) استئناف: ميعاد التمييز 60 يوماً
 k=mk('D',{deg:2,info:{level:'محكمة الاستئناف',type:'استئناف مدني'},verdict:{date:'2026-11-15',result:'لصالحنا'}});t('appeal cass open',!M.closeGate(k).ok);
 k=mk('E',{deg:2,info:{level:'محكمة الاستئناف',type:'استئناف مدني'},verdict:{date:'2026-10-01',result:'لصالحنا'}});t('appeal cass passed',M.closeGate(k).ok);
 // 5) تمييز
 k=mk('F',{deg:3,info:{level:'محكمة التمييز',type:'تمييز تجاري'},verdict:{date:'2026-12-27',result:'ضدنا'}});t('cassation ok',M.closeGate(k).ok);
 // 6) درجة منتهية بلا حكم: يُحسب الميعاد من تاريخ الانتهاء
 k=mk('G',{deg:1,info:{level:'المحكمة الكلية',type:'مدني',status:'منتهية',end:'2026-12-20'}});t('ended no verdict open',!M.closeGate(k).ok);
 // 7) تعديل لا يغير الحالة لا يسأل
 M.reset();k=mk('H',{deg:1,info:{level:'المحكمة الكلية'}});r=await M.saveCase(k,{subject:'x'});t('no prompt other edits',r&&S.prompts.length===0);
 // 8) القضية المغلقة أصلاً: لا سؤال
 S.live.cases.I={id:'I',code:'I',status:'منتهية'};S.HEAR.I=[];M.reset();r=await M.saveCase(S.live.cases.I,{subject:'y'});t('already closed',r&&S.prompts.length===0);
 console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
})();
