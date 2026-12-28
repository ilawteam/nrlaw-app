// اختبار v0.0331 (زر إيقاف الحساب): node source/tests/suspend_test.js
// بيانات وهمية فقط
const fs=require('fs'),path=require('path');
const src=`
let isAdmin=true,myId='me',usersRows=[{id:'u1',name:'X',active:true,role:'staff'}];
const live={links:{u1:{staffId:'s1'}},staff:{}};
const data={staff:[{id:'s1',code:'EMP-1',status:'نشط'},{id:'s2',code:'EMP-2',status:'نشط',suspended:{at:'2026-12-28T10:00:00Z',by:'me',reason:'تجربة'}}],
 cases:[{id:'c1',code:'1-1',status:'متداولة',lawyerId:'s1',clientId:'k1',opponent:'خصم أ'},{id:'c2',code:'1-2',status:'منتهية',lawyerId:'s1'},
        {id:'c3',code:'1-3',status:'منتهية',moves:[{staffId:'s1',start:'2026-12-01'}],clientId:'k1'}],
 tasks:[{id:'t1',staffId:'s1',title:'إجراء أ'},{id:'t2',staffId:'s1',title:'منجز',done:1}]};
data.staff.forEach(s=>live.staff[s.id]=s);
const esc=x=>String(x==null?'':x),kwOf=x=>x,kwNow=()=>'NOW',ro=()=>false,staffFull=s=>'اسم '+s.id,caseClientName=()=>'موكل',
 canMng=u=>!!u&&u.id!==myId,isDoneT=t=>!!t.done,taskStatus=t=>t.done?'منجز':'جاري',whoKey=n=>String(n||'').trim();
let calls=[],writes=[],audits=[],flashes=[],ans='سبب';
global.prompt=()=>ans;
const adminFn=async b=>{calls.push(b);return {ok:true};},write=async(c,id,o)=>{writes.push([c,id,o]);live.staff[id]=o;return true;},
 logAudit=(...a)=>audits.push(a),flash=m=>flashes.push(m),loadUsers=async()=>{},render=()=>{};let renderQueued='';
const ACT_H={};
function staffOpts(sel){return data.staff.map(s=>s.id).join(',');}
function whoSelect(cur){return data.staff.map(s=>staffFull(s)).join(',');}
${fs.readFileSync(path.join(__dirname,'../suspend.js'),'utf8')}
suspAsk=async()=>ans;
module.exports={REASONS:SUSP_REASONS,ACT_H,staffOpenWork,staffOpts:(...a)=>staffOpts(...a),whoSelect:(...a)=>whoSelect(...a),staffAccTag,staffAccBtn,data,live,get:()=>({calls,writes,audits,flashes}),setAns:a=>ans=a,setUsers:u=>usersRows=u};`;
const M=new Function('module','require',src+';return module.exports;')({exports:{}},require);
let ok=0,bad=0;const t=(n,c)=>{if(c)ok++;else{bad++;console.log('FAIL',n);}};
(async()=>{
 const S=M.get();
 t('15 reasons, other last',M.REASONS.length===15&&M.REASONS[14][0]==='أخرى'&&M.REASONS[0][0]==='استقالة');
 const w=M.staffOpenWork('s1');
 t('open work counts',w.cases.length===1&&w.tasks.length===1&&w.files.length===1);
 t('hidden in lists',M.staffOpts('')==='s1'&&M.staffOpts('s2')==='s1,s2');
 t('who list hides suspended',M.whoSelect('')==='اسم s1'&&M.whoSelect('اسم s2')==='اسم s1,اسم s2');
 t('button shows suspend',/إيقاف الحساب/.test(M.staffAccBtn(M.data.staff[0])));
 t('tag for suspended staff',/الحساب موقوف/.test(M.staffAccTag(M.data.staff[1]))&&/تجربة/.test(M.staffAccTag(M.data.staff[1])));
 // إلغاء من نافذة السبب: لا شيء يحدث
 M.setAns(null);await M.ACT_H.useractive({dataset:{id:'u1',v:'0'}});t('cancel does nothing',S.calls.length===0&&S.writes.length===0);
 // إيقاف بسبب
 M.setAns(' انتهاء التعاقد ');await M.ACT_H.useractive({dataset:{id:'u1',v:'0'}});
 const st=M.live.staff.s1;
 t('server suspend called',S.calls.length===1&&S.calls[0].action==='suspend'&&S.calls[0].id==='u1');
 t('staff card marked',st.suspended&&st.suspended.reason==='انتهاء التعاقد'&&st.suspended.by==='me'&&st.status==='غير نشط'&&st.prevStatus==='نشط');
 t('audit with reason',S.audits.length===1&&S.audits[0][0]==='إيقاف حساب'&&/انتهاء التعاقد/.test(S.audits[0][4].details));
 // إعادة التفعيل: ضغطتان
 const d={dataset:{id:'u1',v:'1'},textContent:''};await M.ACT_H.useractive(d);t('activate needs confirm',S.calls.length===1);
 await M.ACT_H.useractive(d);const st2=M.live.staff.s1;
 t('server activate called',S.calls.length===2&&S.calls[1].action==='activate');
 t('staff card restored',!st2.suspended&&st2.status==='نشط'&&!st2.prevStatus&&st2.lastSuspended&&st2.lastSuspended.endAt==='NOW');
 console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
})();
