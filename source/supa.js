// =====================================================================
// طبقة الاتصال بـ Supabase + تسجيل الدخول + القفل بالبصمة (Face ID / Touch ID)
// بدون مكتبات خارجية: كل الاتصال مباشر مع خادم المكتب في Supabase فقط.
// =====================================================================
const SB_URL='https://bgzqendvisvuynbtgyuc.supabase.co';
const SB_KEY='sb_publishable_sXTbse6_o0-Y9giIJiEkkQ_8DAyQWZ6';
const OFFICE_TITLE='مكتب المحامية نادية الرويعي';
const IDLE_MIN=15;           // القفل التلقائي بعد 15 دقيقة من عدم الاستخدام
const BG_LOCK_SEC=15*60;     // القفل إذا بقي التطبيق في الخلفية أكثر من 15 دقيقة
const TABLE={staffPrivate:'staff_private'};
const tbl=c=>TABLE[c]||c;

// ---------- الجلسة ----------
const AUTH={access:'',refresh:'',exp:0,user:null,profile:null};
const LS_KEY='nrlaw.s1';                 // رمز التجديد (مشفّر بالبصمة إن أمكن)
const LS_CRED='nrlaw.cred1';             // معرّف مفتاح المرور على هذا الجهاز
const b64u={
  enc:buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),
  dec:s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;}
};
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lsSet(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

async function authFetch(path,body,method){
  const r=await fetch(SB_URL+'/auth/v1/'+path,{method:method||'POST',headers:Object.assign({'apikey':SB_KEY,'Content-Type':'application/json'},AUTH.access?{'Authorization':'Bearer '+AUTH.access}:{}),body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const e=new Error(j.msg||j.error_description||j.message||('خطأ '+r.status));e.status=r.status;throw e;}
  return j;
}
function takeSession(j){AUTH.access=j.access_token;AUTH.refresh=j.refresh_token;AUTH.exp=Date.now()+((j.expires_in||3600)-60)*1000;AUTH.user=j.user||AUTH.user;}
const LOGIN_DOMAIN='nrlaw.app';
async function signIn(email,password){email=String(email).trim().toLowerCase();if(!email.includes('@'))email=email+'@'+LOGIN_DOMAIN;const j=await authFetch('token?grant_type=password',{email,password});takeSession(j);await storeRefresh();return j;}
async function refreshSession(tok){const j=await authFetch('token?grant_type=refresh_token',{refresh_token:tok||AUTH.refresh});takeSession(j);await storeRefresh();return j;}
async function signOut(){await auditRaw('تسجيل خروج','');try{await authFetch('logout',null);}catch(e){}AUTH.access='';AUTH.refresh='';AUTH.user=null;AUTH.profile=null;lsSet(LS_KEY,null);}
async function token(){if(AUTH.access&&Date.now()<AUTH.exp)return AUTH.access;if(!AUTH.refresh)throw Object.assign(new Error('انتهت الجلسة'),{code:'revoked'});await refreshSession();return AUTH.access;}

// ---------- البصمة: مفتاح مرور على الجهاز يشفّر رمز الجلسة ----------
const PRF_SALT=new TextEncoder().encode('nrlaw-office-prf-salt-v1');
let PRF_KEY=null;   // مفتاح AES في الذاكرة فقط
let PRF_RAW='';     // ناتج البصمة (في الذاكرة فقط) لتسليم الجلسة عند التحديث التلقائي
async function aesKeyFrom(prfOut){const base=await crypto.subtle.importKey('raw',prfOut,'HKDF',false,['deriveKey']);return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:PRF_SALT,info:new TextEncoder().encode('session')},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function storeRefresh(){
  const cred=lsGet(LS_CRED);
  if(cred&&cred.prf&&PRF_KEY){const iv=rnd(12);const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},PRF_KEY,new TextEncoder().encode(AUTH.refresh));lsSet(LS_KEY,{v:2,iv:b64u.enc(iv),ct:b64u.enc(ct)});}
  else if(cred){lsSet(LS_KEY,{v:1,t:AUTH.refresh});}   // جهاز لا يدعم التشفير بالبصمة: القفل يبقى بالبصمة
  else lsSet(LS_KEY,null);                              // بدون بصمة: لا نحفظ الجلسة على الجهاز إطلاقاً
}
const bioSupported=()=>!!(window.PublicKeyCredential&&navigator.credentials&&window.isSecureContext);
async function bioRegister(){
  const email=(AUTH.user&&AUTH.user.email)||'user';
  const cred=await navigator.credentials.create({publicKey:{
    rp:{name:OFFICE_TITLE,id:location.hostname},
    user:{id:rnd(16),name:email,displayName:email},
    challenge:rnd(32),
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
    timeout:60000, extensions:{prf:{eval:{first:PRF_SALT}}}
  }});
  const ext=cred.getClientExtensionResults?cred.getClientExtensionResults():{};
  const rec={id:b64u.enc(cred.rawId),prf:!!(ext.prf&&ext.prf.enabled),email};
  lsSet(LS_CRED,rec);
  if(rec.prf){await bioUnlock(true);}   // نحصل على مفتاح التشفير فوراً
  await storeRefresh();
  return rec;
}
async function bioUnlock(silentStore){
  const rec=lsGet(LS_CRED); if(!rec) throw new Error('لا توجد بصمة مسجلة على هذا الجهاز');
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id:b64u.dec(rec.id),transports:['internal']}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:PRF_SALT}}}}});
  const ext=a.getClientExtensionResults?a.getClientExtensionResults():{};
  if(ext.prf&&ext.prf.results&&ext.prf.results.first){PRF_RAW=b64u.enc(ext.prf.results.first);PRF_KEY=await aesKeyFrom(ext.prf.results.first);if(!rec.prf){rec.prf=true;lsSet(LS_CRED,rec);}}
  if(silentStore) return true;
  if(!AUTH.refresh){
    const s=lsGet(LS_KEY); if(!s) throw new Error('انتهت الجلسة، سجّل الدخول بكلمة السر');
    let tok='';
    if(s.v===2){if(!PRF_KEY)throw new Error('تعذر فك تشفير الجلسة');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b64u.dec(s.iv))},PRF_KEY,b64u.dec(s.ct));tok=new TextDecoder().decode(pt);}
    else tok=s.t;
    await refreshSession(tok);
  }
  return true;
}
function bioForget(){lsSet(LS_CRED,null);lsSet(LS_KEY,null);PRF_KEY=null;}

async function adminFn(body){const r=await fetch(SB_URL+'/functions/v1/admin-users',{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+(await token()),'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('خطأ '+r.status));return j;}
async function auditRaw(action,label){try{if(!AUTH.user)return;const at=(typeof kwNow==='function')?kwNow():new Date().toISOString();await rest('audit',{method:'POST',headers:{'Prefer':'return=minimal'},body:{id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),data:{at,by:AUTH.user.id,action,col:'session',docId:AUTH.user.id,label:label||'',details:(typeof ackDevice==='function')?ackDevice():''}}});}catch(e){}}
// ---------- الملف الشخصي والصلاحيات ----------
async function rest(path,opt){
  opt=opt||{};
  const r=await fetch(SB_URL+'/rest/v1/'+path,{method:opt.method||'GET',headers:Object.assign({'apikey':SB_KEY,'Authorization':'Bearer '+(await token()),'Content-Type':'application/json'},opt.headers||{}),body:opt.body!==undefined?JSON.stringify(opt.body):undefined});
  if(r.status===401){AUTH.exp=0;}
  const txt=await r.text(); let j=null; try{j=txt?JSON.parse(txt):null;}catch(e){}
  if(!r.ok){const e=new Error((j&&(j.message||j.hint))||('خطأ '+r.status));e.code=r.status===401||r.status===403?'invalid_argument':(r.status===429?'resource_exhausted':(r.status>=500?'unavailable':'invalid_argument'));e.status=r.status;throw e;}
  return {data:j,headers:r.headers};
}
async function loadProfile(){const {data}=await rest('profiles?select=id,email,name,role,active,self_delete_2h&id=eq.'+AUTH.user.id);AUTH.profile=data&&data[0]||null;return AUTH.profile;}

// ---------- محوّل قاعدة البيانات (نفس واجهة النظام الحالي) ----------
const SNAP=(id,d)=>({id,exists:!!d,data:()=>d||undefined,metadata:{fromCache:false,hasPendingWrites:false}});
const listeners={};     // col -> [cb]
const cache={};         // col -> {id:data}
const syncedAt={};      // col -> آخر وقت تحديث
function fire(col){const m=cache[col]||{};const docs=Object.keys(m).map(id=>SNAP(id,m[id]));(listeners[col]||[]).forEach(f=>{try{f({docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]});}catch(e){console.error(e);}});}
// سجلات داخلية في meta تكتبها دوال الإشعارات والتذكير على الخادم (ntf- و rmd- و ntfburst-) ولا يستخدمها التطبيق: لا تُنزَّل
const SKIP_Q=col=>col==='meta'?'&id=not.like.ntf*&id=not.like.rmd-*':'';
const SKIP_ID=(col,id)=>col==='meta'&&/^(ntf|rmd-)/.test(String(id||''));
async function fetchAll(col,since,extra){
  let out=[],from=0;const step=1000;
  while(true){
    const q='select=id,data,updated_at&order=updated_at.asc'+(since?'&updated_at=gt.'+encodeURIComponent(since):'')+SKIP_Q(col)+(extra||'');
    const {data}=await rest(tbl(col)+'?'+q,{headers:{'Range-Unit':'items','Range':from+'-'+(from+step-1)}});
    out=out.concat(data||[]); if(!data||data.length<step)break; from+=step;
  }
  return out;
}
// البند 23 (20-12-2026): عند الفتح تُنزَّل درجات القضايا غير المنتهية فقط، وتُنزَّل درجات القضايا المنتهية عند الحاجة (ensureAllDeg)
let DEG_FULL=false,DEG_FULL_P=null;
async function activeCaseFilter(){
  const codes=[];let from=0;
  while(true){const {data}=await rest('cases?select=code:data->>code&data->>status=neq.'+encodeURIComponent('منتهية'),{headers:{'Range-Unit':'items','Range':from+'-'+(from+999)}});(data||[]).forEach(r=>{if(r&&r.code)codes.push(String(r.code));});if(!data||data.length<1000)break;from+=1000;}
  // v0.0305: وتُنزَّل معها درجات القضايا التي أُغلقت حديثاً (تاريخ انتهائها خلال آخر 7 أيام)،
  // حتى لا تختفي من ملخص الجلسات والرول جلسات أمس واليوم وغداً لقضية صدر فيها الحكم وأُغلقت
  {const d7=new Date(Date.now()+3*3600000-7*86400000).toISOString().slice(0,10);const ST='&data->>status=eq.'+encodeURIComponent('منتهية');
   const {data}=await rest('cases?select=code:data->>code'+ST+'&data->>end=gte.'+d7,{headers:{'Range-Unit':'items','Range':'0-399'}});(data||[]).forEach(r=>{if(r&&r.code&&!codes.includes(String(r.code)))codes.push(String(r.code));});}
  if(!codes.length||codes.length>400)return null;   // كثيرة جداً: تُنزَّل كلها كما كان
  return '&data->>case=in.('+codes.map(c=>encodeURIComponent('"'+c.replace(/"/g,'')+'"')).join(',')+')';
}
async function ensureAllDeg(){
  if(DEG_FULL)return;
  if(!DEG_FULL_P)DEG_FULL_P=(async()=>{const rows=await fetchAll('degrees',null);const m=cache.degrees||{};rows.forEach(r=>{m[r.id]=r.data;if(!syncedAt.degrees||r.updated_at>syncedAt.degrees)syncedAt.degrees=r.updated_at;});cache.degrees=m;DEG_FULL=true;fire('degrees');})().catch(e=>{DEG_FULL_P=null;throw e;});
  return DEG_FULL_P;
}
async function syncCol(col,full){
  let extra='';
  if(col==='degrees'&&full&&!DEG_FULL){try{extra=await activeCaseFilter();}catch(e){extra=null;}if(!extra){extra='';DEG_FULL=true;}}
  const rows=await fetchAll(col,full?null:syncedAt[col],extra);
  const m=full?{}:(cache[col]||{});
  rows.forEach(r=>{m[r.id]=r.data;if(!syncedAt[col]||r.updated_at>syncedAt[col])syncedAt[col]=r.updated_at;});
  cache[col]=m; return rows.length;
}
async function pruneDeleted(col){
  let ids=[],from=0;const step=1000;
  while(true){const {data}=await rest(tbl(col)+'?select=id'+SKIP_Q(col),{headers:{'Range-Unit':'items','Range':from+'-'+(from+step-1)}});ids=ids.concat((data||[]).map(r=>r.id));if(!data||data.length<step)break;from+=step;}
  const set=new Set(ids);const m=cache[col]||{};let ch=false;Object.keys(m).forEach(id=>{if(!set.has(id)){delete m[id];ch=true;}});return ch;
}
function makeQuery(col,st){
  st=st||{w:[],o:null,l:null};
  const qs=()=>{let q='select=id,data,updated_at';st.w.forEach(([f,op,v])=>{const o={'<':'lt','<=':'lte','>':'gt','>=':'gte','==':'eq','!=':'neq'}[op]||'eq';q+='&data->>'+f+'='+o+'.'+encodeURIComponent(v);});if(st.o)q+='&order=data->>'+st.o[0]+'.'+(st.o[1]==='desc'?'desc':'asc');if(st.l)q+='&limit='+st.l;return q;};
  const api={
    where:(f,op,v)=>makeQuery(col,{w:st.w.concat([[f,op,v]]),o:st.o,l:st.l}),
    orderBy:(f,dir)=>makeQuery(col,{w:st.w,o:[f,dir],l:st.l}),
    limit:n=>makeQuery(col,{w:st.w,o:st.o,l:n}),
    get:async()=>{const {data}=await rest(tbl(col)+'?'+qs());const docs=(data||[]).map(r=>SNAP(r.id,r.data));return {docs,size:docs.length,empty:!docs.length};},
    onSnapshot:(next,err)=>{(listeners[col]=listeners[col]||[]).push(next);startSync(col).catch(e=>err&&err({code:e.code||'unavailable',message:e.message}));return ()=>{listeners[col]=(listeners[col]||[]).filter(f=>f!==next);};},
    doc:id=>docRef(col,id)
  };
  return api;
}
function docRef(col,id){
  return {id,path:col+'/'+id,
    get:async()=>{const {data}=await rest(tbl(col)+'?select=id,data&id=eq.'+encodeURIComponent(id));const r=data&&data[0];return SNAP(id,r?r.data:null);},
    set:async obj=>{const body={id,data:JSON.parse(JSON.stringify(obj))};const {data}=await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=representation'},body});
      (cache[col]=cache[col]||{})[id]=body.data;if(data&&data[0]&&data[0].updated_at&&(!syncedAt[col]||data[0].updated_at>syncedAt[col]))syncedAt[col]=data[0].updated_at;fire(col);},
    update:async obj=>{const cur=await docRef(col,id).get();if(!cur.exists)throw Object.assign(new Error('missing'),{code:'invalid_argument'});return docRef(col,id).set(Object.assign({},cur.data(),obj));},
    delete:async()=>{await rest(tbl(col)+'?id=eq.'+encodeURIComponent(id),{method:'DELETE'});if(cache[col])delete cache[col][id];fire(col);},
    acquire:async({holder,ttlMilli})=>{const key=(col+'/'+id).replace(/[^A-Za-z0-9_.:-]/g,'_');const {data}=await rest('rpc/acquire_lease',{method:'POST',body:{lease_key:key,holder:String(holder),ttl_ms:ttlMilli||5000}});return {acquired:!!data};}
  };
}
const SBDB={collection:col=>makeQuery(col),doc:path=>{const p=path.split('/');return docRef(p[0],p[1]);}};

// ---------- التحديث اللحظي (Realtime) مع مزامنة احتياطية ----------
const started={};let ws=null,wsRef=0,hb=null,pollT=null;
async function startSync(col){if(started[col]){fire(col);return;}started[col]=true;await syncCol(col,true);fire(col);ensureRealtime();ensurePoll();}
// المزامنة الاحتياطية: كل 20 ثانية فقط إذا انقطع التحديث اللحظي، وكل دقيقتين إذا كان يعمل (التغييرات تصل لحظياً أصلاً)
let RT_OK=false,lastPoll=0,lastPrune=0,hiddenSince=0;
function ensurePoll(){if(pollT)return;pollT=setInterval(async()=>{if(document.hidden||LOCK.locked)return;const now=Date.now();
    if(now-lastPoll>=(RT_OK?120000:19000)){lastPoll=now;for(const col of Object.keys(started)){try{if(await syncCol(col))fire(col);}catch(e){}}}
    if(now-lastPrune>=(RT_OK?900000:180000)){lastPrune=now;for(const col of Object.keys(started)){try{if(await pruneDeleted(col))fire(col);}catch(e){}}}
  },20000);lastPoll=lastPrune=Date.now();
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenSince=Date.now();return;}if(hiddenSince&&Date.now()-hiddenSince>20000&&!LOCK.locked){lastPoll=Date.now();resyncAll();}hiddenSince=0;});}
async function ensureRealtime(){
  if(ws&&ws.readyState<=1)return;
  try{
    const tok=await token();
    ws=new WebSocket(SB_URL.replace('https','wss')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SB_KEY)+'&vsn=1.0.0');
    ws.onopen=()=>{wsRef++;ws.send(JSON.stringify({topic:'realtime:office',event:'phx_join',ref:String(wsRef),join_ref:String(wsRef),payload:{config:{broadcast:{self:false},presence:{key:''},postgres_changes:[{event:'*',schema:'public'}]},access_token:tok}}));
      clearInterval(hb);hb=setInterval(async()=>{if(ws.readyState!==1)return;wsRef++;ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(wsRef)}));try{const t=await token();ws.send(JSON.stringify({topic:'realtime:office',event:'access_token',payload:{access_token:t},ref:String(++wsRef)}));}catch(e){}},25000);};
    // 20-12-2026: التحديث اللحظي لا يقدّم وقت آخر مزامنة، حتى لا تضيع تغييرات فاتت أثناء انقطاع الاتصال (تلتقطها المزامنة الدورية)
    ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data);}catch(e){return;}if(m.event==='phx_reply'&&m.topic==='realtime:office'&&m.payload&&m.payload.status==='ok'){RT_OK=true;return;}if(m.event==='phx_error'||m.event==='phx_close'||(m.event==='system'&&m.payload&&m.payload.status==='error')){RT_OK=false;return;}if(m.event!=='postgres_changes')return;RT_OK=true;const d=(m.payload&&m.payload.data)||{};
      const col=Object.keys(TABLE).find(k=>TABLE[k]===d.table)||d.table;if(!started[col])return;const c=cache[col]=cache[col]||{};
      if(d.record&&SKIP_ID(col,d.record.id))return;if(d.type==='DELETE'){const id=(d.old_record||{}).id;if(id){delete c[id];fire(col);}}else if(d.record){c[d.record.id]=d.record.data;fire(col);}};
    ws.onclose=()=>{RT_OK=false;clearInterval(hb);setTimeout(()=>{if(AUTH.refresh&&!LOCK.locked)ensureRealtime();},5000);};
  }catch(e){}
}
async function resyncAll(){for(const col of Object.keys(started)){try{await syncCol(col);fire(col);}catch(e){}}}

// ---------- واجهة المستخدم والتنزيلات ----------
const SBUSER={
  id:async()=>AUTH.user?AUTH.user.id:null,
  isOwner:async()=>!!(AUTH.profile&&AUTH.profile.role==='owner'),
  canEdit:async()=>!!(AUTH.profile&&['owner','admin'].includes(AUTH.profile.role)),
  can:async p=>p==='data.write'?!!(AUTH.profile&&AUTH.profile.role!=='viewer'):null,
  profiles:async ids=>{if(!ids||!ids.length)return {};const {data}=await rest('profiles?select=id,name,email&id=in.('+ids.map(encodeURIComponent).join(',')+')');const o={};(data||[]).forEach(p=>{o[p.id]={name:p.name||p.email};});return o;}
};
const SBDOWN={save:async({filename,data,mimeType})=>{const blob=new Blob([data],{type:mimeType||(/\.json$/.test(filename)?'application/json':/\.csv$/.test(filename)?'text/csv;charset=utf-8':'text/html;charset=utf-8')});const url=URL.createObjectURL(blob);
  if(/\.html?$/i.test(filename)){const w=window.open(url,'_blank');if(!w){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();}}
  else{const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();}
  setTimeout(()=>URL.revokeObjectURL(url),60000);logAudit&&logAudit('تنزيل','meta','download',{name:filename});return true;}};
window.claude={use:async n=>{await AUTH_READY;if(n==='db')return SBDB;if(n==='user')return SBUSER;if(n==='downloads')return SBDOWN;return null;}};

// ---------- شاشة الدخول والقفل ----------
const LOCK={locked:true,lastAct:Date.now(),hiddenAt:0};
let authResolve; const AUTH_READY=new Promise(r=>authResolve=r);
function gateHtml(mode,msg){
  const rec=lsGet(LS_CRED); const canBio=bioSupported();
  const logo='<img src="icons/logo.png?v=2" alt="" style="width:min(230px,62vw);height:auto;align-self:center">';
  if(mode==='unlock') return `<div class="gate">${logo}<h1>${OFFICE_TITLE}</h1><p class="muted">التطبيق مقفل لحماية بيانات الموكلين</p>${msg?`<div class="gerr">${esc(msg)}</div>`:''}
    <button class="primary big" id="gBio">افتح بالبصمة / Face ID</button><button class="link" id="gPwd">الدخول بكلمة السر بدلاً من ذلك</button></div>`;
  if(mode==='enroll') return `<div class="gate">${logo}<h1>تفعيل الدخول بالبصمة</h1><p class="muted">فعّل Face ID أو Touch ID على هذا الجوال: يُقفل التطبيق تلقائياً بعد ${IDLE_MIN} دقيقة من عدم الاستخدام، ويُفتح ببصمتك فقط.</p>${msg?`<div class="gerr">${esc(msg)}</div>`:''}
    ${canBio?'<button class="primary big" id="gEnroll">تفعيل البصمة الآن</button>':'<div class="gerr">هذا المتصفح لا يدعم البصمة. افتح التطبيق من Safari وأضِفه إلى الشاشة الرئيسية.</div>'}<button class="link" id="gSkip">ليس الآن (ستُطلب كلمة السر في كل مرة)</button></div>`;
  return `<div class="gate">${logo}<h1>${OFFICE_TITLE}</h1><p class="muted">نظام إدارة المكتب</p>${msg?`<div class="gerr">${esc(msg)}</div>`:''}
    <form id="gForm" autocomplete="on"><label>البريد الإلكتروني<input name="email" type="email" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="username" required dir="ltr"></label><label>كلمة السر<input name="password" type="password" autocomplete="current-password" required dir="ltr"></label><button class="primary big" type="submit">دخول</button></form>
    ${rec?'<button class="link" id="gBio2">أو افتح بالبصمة</button>':''}<button class="link" id="gForgot">نسيت كلمة السر؟</button></div>`;
}
function showGate(mode,msg){
  LOCK.locked=true; let g=document.getElementById('gateWrap');
  if(!g){g=document.createElement('div');g.id='gateWrap';document.body.appendChild(g);}
  g.innerHTML=gateHtml(mode,msg); g.style.display='flex'; document.body.classList.add('locked');
  const on=(id,f)=>{const el=document.getElementById(id);if(el)el.onclick=f;};
  on('gBio',()=>doUnlock()); on('gBio2',()=>doUnlock()); on('gPwd',()=>showGate('login'));
  if(mode==='enroll')lsSet('nrlaw.bioAsked',1);
  on('gEnroll',async()=>{try{await bioRegister();finishLogin();}catch(e){showGate('enroll','تعذر تفعيل البصمة: '+(e.message||e));}});
  on('gSkip',()=>{finishLogin();});
  on('gForgot',async()=>{const em=(document.querySelector('#gForm [name=email]')||{}).value;if(!em){showGate('login','اكتب بريدك أولاً ثم اضغط «نسيت كلمة السر»');return;}try{await authFetch('recover',{email:em,redirect_to:location.origin+location.pathname});showGate('login','أرسلنا رابط تغيير كلمة السر إلى بريدك');}catch(e){showGate('login','تعذر الإرسال: '+e.message);}});
  const f=document.getElementById('gForm');
  if(f) f.onsubmit=async ev=>{ev.preventDefault();const b=f.querySelector('button');b.disabled=true;b.textContent='جارٍ الدخول...';
    try{await signIn(f.email.value.trim(),f.password.value);const p=await loadProfile();if(!p||!p.active){await signOut();showGate('login','هذا الحساب غير مفعّل في المكتب');return;}
      auditRaw('تسجيل دخول','بكلمة السر');
      if(!lsGet(LS_CRED)&&bioSupported()&&!lsGet('nrlaw.bioAsked'))showGate('enroll');else{if(lsGet(LS_CRED))await storeRefresh();finishLogin();}}
    catch(e){showGate('login',/Invalid login/i.test(e.message)?'البريد أو كلمة السر غير صحيحة':e.message);}};
  if(mode==='unlock'&&msg===undefined) setTimeout(()=>doUnlock(),300);
}
async function doUnlock(){
  try{await bioUnlock();auditRaw(appStarted?'فتح بعد القفل':'تسجيل دخول','بالبصمة');if(!AUTH.profile){const p=await loadProfile();if(!p||!p.active){await signOut();showGate('login','هذا الحساب غير مفعّل');return;}}finishLogin();}
  catch(e){if(e&&e.name==='NotAllowedError'){showGate('unlock','لم تتم المصادقة. حاول مرة أخرى.');return;}showGate('login',e.message||'سجّل الدخول بكلمة السر');}
}
let appStarted=false;
function finishLogin(){
  LOCK.locked=false;LOCK.lastAct=Date.now();const g=document.getElementById('gateWrap');if(g){g.style.display='none';g.innerHTML='';}document.body.classList.remove('locked');
  if(!appStarted){appStarted=true;authResolve();try{initPush();}catch(e){}try{ensureAck().then(()=>{try{renderQueued='force';render();}catch(e){}});}catch(e){}}else{resyncAll();ensureRealtime();}
}
function lockNow(reason){if(LOCK.locked||!appStarted)return;try{document.getElementById('overlay').classList.remove('show');}catch(e){}
  if(lsGet(LS_CRED)){AUTH.access='';AUTH.exp=0;showGate('unlock',reason||'');}else{showGate('login',reason||'انتهت مدة الجلسة، سجّل الدخول من جديد');AUTH.access='';AUTH.refresh='';}}
['click','keydown','touchstart','scroll','input'].forEach(ev=>document.addEventListener(ev,()=>{LOCK.lastAct=Date.now();},{passive:true,capture:true}));
setInterval(()=>{if(!LOCK.locked&&Date.now()-LOCK.lastAct>IDLE_MIN*60000)lockNow('قُفل التطبيق تلقائياً بعد '+IDLE_MIN+' دقيقة من عدم الاستخدام');},15000);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){LOCK.hiddenAt=Date.now();document.body.classList.add('blur');}
  else{document.body.classList.remove('blur');if(!LOCK.locked&&LOCK.hiddenAt&&Date.now()-LOCK.hiddenAt>BG_LOCK_SEC*1000)lockNow('قُفل التطبيق لأنه كان في الخلفية');}
});
ACT_H_LATE=window.ACT_H_LATE||[];
// ---------- المسودة: تُحفظ في الذاكرة عند القفل وتعود بعد الفتح ----------
let DRAFT=null;
function stashDraft(){const ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p||!ov.classList.contains('show')||!p.firstChild)return;
  const f=document.createDocumentFragment();while(p.firstChild)f.appendChild(p.firstChild);DRAFT={frag:f,scroll:ov.scrollTop||0};}
function restoreDraft(){if(!DRAFT)return;const ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p){DRAFT=null;return;}
  p.innerHTML='';p.appendChild(DRAFT.frag);ov.classList.add('show');const sc=DRAFT.scroll;DRAFT=null;setTimeout(()=>{ov.scrollTop=sc;},30);
  try{flash('أُعيدت الشاشة التي كنت تعمل عليها كما تركتها');}catch(e){}}

// ---------- التحديث التلقائي: كل مستخدم ينتقل للإصدار الجديد دون تدخل ----------
var APP_V='';const HANDOFF='nrlaw.handoff';let NEW_V='';
// البند 7 (20-12-2026): لا يُعاد تحميل التطبيق أثناء العمل. التحديث يُطبَّق عند فتح التطبيق من جديد
// (العودة إليه بعد دقيقة أو أكثر في الخلفية)، أو وهو مقفل، أو قبل الدخول.
async function checkUpdate(mode){
  if(!APP_V)return;
  try{if(!NEW_V){const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();if(j&&j.v&&j.v!==APP_V)NEW_V=j.v;}}catch(e){return;}
  if(!NEW_V)return;
  if(appStarted&&LOCK.locked)return;     // التطبيق مقفل: ينتظر حتى يُفتح ثم ينتقل بالجلسة
  if(appStarted&&mode!=='resume')return; // أثناء العمل: يُحفظ التحديث للفتح التالي دون مقاطعة
  const ov=document.getElementById('overlay');const busy=(ov&&ov.classList.contains('show'))||DRAFT||(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('form'));
  if(busy)return;                        // نافذة أو نموذج مفتوح: ينتظر الفتح التالي
  applyUpdate();
}
function showUpdBar(){if(document.getElementById('updBar'))return;const b=document.createElement('div');b.id='updBar';b.textContent='يوجد تحديث جديد للتطبيق، وسيُطبَّق تلقائياً بعد إغلاق النافذة المفتوحة';b.style.cssText='position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:900;background:#1d1d1f;color:#fff;padding:9px 14px;border-radius:10px;font-size:13px;max-width:92vw;text-align:center';document.body.appendChild(b);}
function applyUpdate(){
  try{if(!LOCK.locked&&AUTH.refresh){sessionStorage.setItem(HANDOFF,JSON.stringify({r:AUTH.refresh,k:PRF_RAW,tab:(typeof tab!=='undefined'?tab:''),t:Date.now()}));}}catch(e){}
  location.replace(location.pathname+'?v='+encodeURIComponent(NEW_V)+location.hash);
}
async function takeHandoff(){
  let h=null;try{h=JSON.parse(sessionStorage.getItem(HANDOFF)||'null');}catch(e){}
  try{sessionStorage.removeItem(HANDOFF);}catch(e){}
  if(!h||!h.r||Date.now()-h.t>120000)return false;
  try{if(h.k)PRF_KEY=await aesKeyFrom(b64u.dec(h.k)),PRF_RAW=h.k;await refreshSession(h.r);const p=await loadProfile();if(!p||!p.active)return false;
    if(h.tab&&typeof tab!=='undefined')tab=h.tab;try{WELCOME=false;}catch(e){}finishLogin();return true;}catch(e){return false;}
}
setInterval(()=>{checkUpdate();},3*60000);
let UPD_HID=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){UPD_HID=Date.now();return;}const away=UPD_HID&&Date.now()-UPD_HID>=60000;UPD_HID=0;checkUpdate(away?'resume':'');});

function bootAuth(){
  // رابط تغيير كلمة السر القادم من البريد
  const h=new URLSearchParams(location.hash.slice(1));
  if(['recovery','invite','signup','magiclink'].includes(h.get('type'))&&h.get('access_token')){AUTH.access=h.get('access_token');AUTH.refresh=h.get('refresh_token')||'';AUTH.exp=Date.now()+50*60000;history.replaceState(null,'',location.pathname);
    let g=document.createElement('div');g.id='gateWrap';document.body.appendChild(g);document.body.classList.add('locked');
    g.innerHTML=`<div class="gate"><h1>${h.get('type')==='invite'?'أهلاً بك — اختر كلمة السر لحسابك':'كلمة سر جديدة'}</h1><form id="gNew"><label>كلمة السر الجديدة (10 أحرف على الأقل)<input name="p" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><button class="primary big">حفظ</button></form></div>`;g.style.display='flex';
    document.getElementById('gNew').onsubmit=async ev=>{ev.preventDefault();try{await authFetch('user',{password:ev.target.p.value},'PUT');await signOut();showGate('login','تم تغيير كلمة السر، سجّل الدخول');}catch(e){alert(e.message);}};return;}
  takeHandoff().then(ok=>{if(ok)return;if(lsGet(LS_CRED)&&lsGet(LS_KEY))showGate('unlock');else showGate('login');setTimeout(checkUpdate,1500);});
}
