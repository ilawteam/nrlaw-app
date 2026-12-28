(function(){try{
 const TXT=t=>t&&t.tagName==='INPUT'&&(t.type==='text'||t.type==='search')&&!t.readOnly&&!t.disabled;
 const D=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
 if(D&&D.set&&D.get)Object.defineProperty(HTMLInputElement.prototype,'value',{configurable:true,enumerable:D.enumerable,get(){return D.get.call(this);},set(v){D.set.call(this,v);try{this.__lastV=D.get.call(this);}catch(e){}}});
 const lastOf=t=>t.__lastV==null?'':t.__lastV;
 window.addEventListener('input',e=>{const t=e.target;if(!TXT(t))return;const v=t.value||'',p=lastOf(t);
   if(!e.__deb)t.__jump=!!(e.__poll||e.inputType==='insertReplacementText'||e.inputType==='insertFromDictation'||e.inputType==='insertFromPaste'||(e.data&&e.data.length>1)||Math.abs(v.length-p.length)>1);
   t.__lastV=v;},true);
 const kick=t=>{if(!TXT(t)||!t.isConnected)return;if((t.value||'')===lastOf(t))return;const ev=new Event('input',{bubbles:true});ev.__poll=true;t.dispatchEvent(ev);};
 let cur=null,iv=0;
 document.addEventListener('focusin',e=>{const t=e.target;if(!TXT(t))return;if(t.__lastV==null)t.__lastV=t.value||'';cur=t;clearInterval(iv);iv=setInterval(()=>{if(!cur||!cur.isConnected||document.activeElement!==cur){clearInterval(iv);return;}kick(cur);},250);},true);
 document.addEventListener('focusout',e=>{if(e.target===cur){const t=cur;setTimeout(()=>kick(t),0);cur=null;clearInterval(iv);}},true);
 document.addEventListener('compositionend',e=>{const t=e.target;setTimeout(()=>kick(t),0);},true);
 document.addEventListener('keyup',e=>{kick(e.target);},true);
 document.addEventListener('change',e=>{kick(e.target);},true);
}catch(e){}})();
function srchNorm(s){s=String(s==null?'':s);try{s=s.normalize('NFKC');}catch(e){}try{s=s.replace(/\p{Cf}/gu,'');}catch(e){}return s.replace(/[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFC]/g,'').replace(/[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g,' ').toLowerCase().replace(/[\u064B-\u0655\u0670\u0640]/g,'').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0629/g,'\u0647').replace(/\u0649/g,'\u064A').replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A').replace(/[\u0660-\u0669]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x630)).replace(/[\u06F0-\u06F9]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x6C0));}
function srchHasN(nh,nq){nq=String(nq==null?'':nq).replace(/\s+/g,' ').trim();if(!nq)return true;nh=String(nh==null?'':nh);if(nh.includes(nq))return true;const ws=nq.split(' ').filter(w=>/[0-9a-z\u0621-\u064A]/.test(w));if(ws.length>1&&ws.every(w=>nh.includes(w)))return true;const a=nq.replace(/\s+/g,'');return ws.length>1&&a.length>2&&nh.replace(/\s+/g,'').includes(a);}
function srchDbg(raw){raw=String(raw==null?'':raw);const cp=s=>[...s].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' ');const n=srchNorm(raw).replace(/\s+/g,' ').trim();return 'المكتوب ('+[...raw].length+'): '+cp(raw)+' | بعد التوحيد: «'+n+'» '+cp(n);}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.gs-nores');if(!b)return;const d=b.nextElementSibling;if(d&&d.classList.contains('gs-dbg'))d.style.display=d.style.display==='none'?'block':'none';});
function srchHas(h,q){return srchHasN(srchNorm(h),srchNorm(q));}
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
let DEG_FULL=false,DEG_FULL_P=null,DEG_SYNCED=false;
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
  const m=(full&&col!=='degrees')?{}:(cache[col]||{});
  rows.forEach(r=>{m[r.id]=r.data;if(!syncedAt[col]||r.updated_at>syncedAt[col])syncedAt[col]=r.updated_at;});
  cache[col]=m; if(col==='degrees'&&full)DEG_SYNCED=true; return rows.length;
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
    set:async obj=>{const body={id,data:JSON.parse(JSON.stringify(obj))};if(col==='audit'){await rest('audit',{method:'POST',headers:{'Prefer':'return=minimal'},body});return;}
      await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},body});
      (cache[col]=cache[col]||{})[id]=body.data;fire(col);},
    update:async obj=>{const cur=await docRef(col,id).get();if(!cur.exists)throw Object.assign(new Error('missing'),{code:'invalid_argument'});return docRef(col,id).set(Object.assign({},cur.data(),obj));},
    delete:async()=>{await rest(tbl(col)+'?id=eq.'+encodeURIComponent(id),{method:'DELETE'});if(cache[col])delete cache[col][id];fire(col);},
    acquire:async({holder,ttlMilli})=>{const key=(col+'/'+id).replace(/[^A-Za-z0-9_.:-]/g,'_');const {data}=await rest('rpc/acquire_lease',{method:'POST',body:{lease_key:key,holder:String(holder),ttl_ms:ttlMilli||5000}});return {acquired:!!data};}
  };
}
const SBDB={bulkSet:async(col,arr)=>{const body=arr.map(x=>({id:String(x.id),data:JSON.parse(JSON.stringify(x))}));await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},body});},collection:col=>makeQuery(col),doc:path=>{const p=path.split('/');return docRef(p[0],p[1]);}};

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
}
async function doUnlock(){
  try{await bioUnlock();auditRaw(appStarted?'فتح بعد القفل':'تسجيل دخول','بالبصمة');if(!AUTH.profile){const p=await loadProfile();if(!p||!p.active){await signOut();showGate('login','هذا الحساب غير مفعّل');return;}}finishLogin();}
  catch(e){if(e&&e.name==='NotAllowedError'){showGate('unlock','لم تتم المصادقة. حاول مرة أخرى.');return;}showGate('login',e.message||'سجّل الدخول بكلمة السر');}
}
let appStarted=false;
function finishLogin(){
  try{window.dropFocus&&window.dropFocus();}catch(e){}LOCK.locked=false;LOCK.lastAct=Date.now();const g=document.getElementById('gateWrap');if(g){g.style.display='none';g.innerHTML='';}document.body.classList.remove('locked');
  if(!appStarted){try{document.querySelectorAll('input[type=password]').forEach(x=>{x.value='';});}catch(e){}appStarted=true;authResolve();setTimeout(()=>checkUpdate('resume'),4000);try{initPush();}catch(e){}try{ensureAck().then(()=>{try{renderQueued='force';render();}catch(e){}});}catch(e){}}else{resyncAll();ensureRealtime();try{renderQueued='force';render();}catch(e){}restoreDraft();checkUpdate('resume');}
}
function lockNow(reason){if(LOCK.locked||!appStarted)return;try{window.dropFocus&&window.dropFocus();stashDraft();document.getElementById('overlay').classList.remove('show');document.getElementById('panel').innerHTML='';document.getElementById('view').innerHTML='';}catch(e){}
  if(lsGet(LS_CRED)){AUTH.access='';AUTH.exp=0;showGate('unlock',reason||'');}else{showGate('login',reason||'انتهت مدة الجلسة، سجّل الدخول من جديد');AUTH.access='';AUTH.refresh='';}}
['click','keydown','touchstart','scroll','input'].forEach(ev=>document.addEventListener(ev,()=>{LOCK.lastAct=Date.now();},{passive:true,capture:true}));
setInterval(()=>{if(!LOCK.locked&&Date.now()-LOCK.lastAct>IDLE_MIN*60000)lockNow('قُفل التطبيق تلقائياً بعد '+IDLE_MIN+' دقيقة من عدم الاستخدام');},15000);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){LOCK.hiddenAt=Date.now();document.body.classList.add('blur');}
  else{document.body.classList.remove('blur');if(!LOCK.locked&&LOCK.hiddenAt&&Date.now()-LOCK.hiddenAt>BG_LOCK_SEC*1000)lockNow('قُفل التطبيق لأنه كان في الخلفية');}
});
// ---------- المسودة: تُحفظ في الذاكرة عند القفل وتعود بعد الفتح ----------
let DRAFT=null;
function stashDraft(){const ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p||!ov.classList.contains('show')||!p.firstChild)return;
  const f=document.createDocumentFragment();while(p.firstChild)f.appendChild(p.firstChild);DRAFT={frag:f,scroll:ov.scrollTop||0};}
function restoreDraft(){if(!DRAFT)return;const ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p){DRAFT=null;return;}
  p.innerHTML='';p.appendChild(DRAFT.frag);ov.classList.add('show');const sc=DRAFT.scroll;DRAFT=null;setTimeout(()=>{ov.scrollTop=sc;},30);
  try{flash('أُعيدت الشاشة التي كنت تعمل عليها كما تركتها');}catch(e){}}

// ---------- التحديث التلقائي: كل مستخدم ينتقل للإصدار الجديد دون تدخل ----------
var APP_V='',APP_NUM_S='';const HANDOFF='nrlaw.handoff';let NEW_V='';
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
    if(h.tab&&typeof tab!=='undefined')tab=h.tab;try{WELCOME=false;}catch(e){}finishLogin();return true;}catch(e){HANDOFF_ERR=(e&&e.message)||'خطأ';return false;}
}
var HANDOFF_ERR='';
setInterval(()=>{checkUpdate();},3*60000);
let UPD_HID=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){UPD_HID=Date.now();return;}const away=UPD_HID&&Date.now()-UPD_HID>=60000;UPD_HID=0;checkUpdate(away?'resume':'');});

function bootAuth(){
  // رابط تغيير كلمة السر القادم من البريد
  const h=new URLSearchParams(location.hash.slice(1));
  if(['recovery','invite','signup','magiclink'].includes(h.get('type'))&&h.get('access_token')){AUTH.access=h.get('access_token');AUTH.refresh=h.get('refresh_token')||'';AUTH.exp=Date.now()+50*60000;history.replaceState(null,'',location.pathname);
    let g=document.createElement('div');g.id='gateWrap';document.body.appendChild(g);document.body.classList.add('locked');
    g.innerHTML=`<div class="gate"><h1>${h.get('type')==='invite'?'أهلاً بك — اختر كلمة السر لحسابك':'كلمة سر جديدة'}</h1><form id="gNew"><label>كلمة السر الجديدة (10 أحرف على الأقل)<input name="p" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><button class="primary big">حفظ</button></form></div>`;g.style.display='flex';
    document.getElementById('gNew').onsubmit=async ev=>{ev.preventDefault();try{await authFetch('user',{password:ev.target.p.value},'PUT');await signOut();showGate('login','تم تغيير كلمة السر، سجّل الدخول');}catch(e){alert(e.message);}};return;}
  takeHandoff().then(ok=>{if(ok)return;const hm=HANDOFF_ERR?'تعذّر الإبقاء على الدخول بعد التحديث ('+HANDOFF_ERR+')':'';if(lsGet(LS_CRED)&&lsGet(LS_KEY))showGate('unlock',hm);else showGate('login',hm);setTimeout(checkUpdate,1500);});
}


const KD='د.ك';
const LOCAL_KEY='office-app-v1';
const MIGRATED_KEY='office-app-migrated-v1';
const COLS=['clients','cases','staff','tasks','tx','hidden','degrees','contracts','invoices','custody','transfers','meta','staffPrivate','links'];
let base={clients:[],cases:[]};
let live={}; COLS.forEach(c=>live[c]={});
let data={staff:[],clients:[],tasks:[],tx:[],cases:[],contracts:[],invoices:[],custody:[],transfers:[]};
let HEAR_FILE=[];
let HEAR={}, hearLoaded=false;
let db=null, userApi=null, myId=null, canWrite=true, dbState='loading', names={}, isOwner=false, isAdmin=false, seeding=null;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN=n=>{let x=Math.round(Number(n||0)*1000)/1000;if(!isFinite(x)||x===0)x=0;return x.toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});};
const fmt=n=>'\u2066'+fmtN(n)+'\u2069 '+KD;
// كل التواريخ والأوقات بتوقيت الكويت (UTC+3 ثابت، بلا توقيت صيفي) أياً كان توقيت جهاز المستخدم
const KW_OFF=3*3600*1000;
const kwNow=()=>new Date(Date.now()+KW_OFF).toISOString().slice(0,19)+'+03:00';
const kwOf=iso=>{if(!iso)return '';const t=Date.parse(iso);return isNaN(t)?String(iso):new Date(t+KW_OFF).toISOString().slice(0,19);};
const fmtAt=iso=>kwOf(iso).slice(0,16).replace('T',' ');
const kwDateOf=iso=>kwOf(iso).slice(0,10);
const today=()=>kwNow().slice(0,10);
// تحويل وقت مثل "01:30 PM" إلى "13:30" للترتيب الصحيح
const timeKey=t=>{const m=String(t||'').trim().match(/^(\d{1,2}):(\d{1,2})\s*([AaPp][Mm])?/);if(!m)return '99:99';let h=Number(m[1]);const ap=(m[3]||'').toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0;return String(h).padStart(2,'0')+':'+m[2].padStart(2,'0');};
const fmtTime=t=>{const v=String(t||'').trim();const m=v.match(/^(\d{1,2}):(\d{2})\s*([AaPp])\.?\s*[Mm]\.?$/);if(!m)return v;const h=Number(m[1]);if(h<1||h>12)return v;return String(h).padStart(2,'0')+':'+m[2]+' '+m[3].toUpperCase()+'M';};
function timeSel(cur){cur=fmtTime(cur||'09:00 AM');const L=[];for(let m=450;m<=840;m+=15){const h=Math.floor(m/60),mi=m%60,h12=((h+11)%12)+1;L.push(String(h12).padStart(2,'0')+':'+String(mi).padStart(2,'0')+' '+(h<12?'AM':'PM'));}if(!L.includes(cur))L.unshift(cur);return `<select name="time">${L.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('')}</select>`;}
const sesKey=s=>(s.date||'')+' '+timeKey(s.time);
const $=s=>document.querySelector(s);
let tab='home', q='';
function srchExtra(x){const o=[];try{const cl=id=>{const c=clientMap[id];if(c)o.push(c.name||'',clientCode(c)||'');};
  if(x.clientId)cl(x.clientId);(x.coClients||[]).forEach(cl);
  const k=x.caseId?data.cases.find(z=>z.id===x.caseId):(x.code&&HEAR[x.code]?x:null);
  if(k&&k!==x){o.push(k.code||'',k.fileNo||'',k.opponent||'');if(k.clientId)cl(k.clientId);}
  const code=(k&&k.code)||x.code;(HEAR[code]||[]).forEach(d=>{const i=d.info||{};o.push(i.no||'',i.auto||'',i.court||'');});
  if(x.staffId)o.push(staffName(x.staffId));if(x.lawyerId)o.push(staffName(x.lawyerId));}catch(e){}return o.join(' ');}
const filt=arr=>{if(!q)return arr;const nq=srchNorm(q);return arr.filter(x=>srchHasN(srchNorm(JSON.stringify(x)+' '+srchExtra(x)),nq));};
let clientMap={};
const clientName=id=>(clientMap[id]||{}).name||'—';
const staffName=id=>id==='office'?'المكتب':((data.staff.find(s=>s.id===id)||{}).name||'—');
const byName=id=>{if(!id)return '';const l=(live.links||{})[id];if(l&&l.staffId){const s=data.staff.find(x=>x.id===l.staffId);if(s)return staffFull(s);}const n=names[id]||'';return /@nrlaw\.app$/.test(n)?n.replace('@nrlaw.app',''):n;};
const opts=(arr,sel)=>arr.map(o=>`<option value="${esc(o.id)}"${o.id===sel?' selected':''}>${esc(o.name)}</option>`).join('');
const empty=cols=>`<tr><td colspan="${cols}" class="empty">لا توجد سجلات بعد</td></tr>`;
function flash(m,bad){const el=$('#msg');el.textContent=m;el.style.color=bad?'var(--red)':'';clearTimeout(flash.t);flash.t=setTimeout(()=>{el.textContent='';},4000);}

function rebuild(){
  const H=live.hidden;
  const merge=(baseArr,col)=>{
    const out=[];const seen=new Set();
    for(const b of baseArr){if(H[b.id])continue;seen.add(b.id);out.push(live[col][b.id]?Object.assign({},b,live[col][b.id]):b);}
    for(const id in live[col]){if(!seen.has(id)&&!H[id])out.push(live[col][id]);}
    return out;
  };
  data.clients=merge(base.clients,'clients');
  data.cases=merge(base.cases,'cases');
  data.staff=Object.values(live.staff).map(s=>Object.assign({},s,(live.staffPrivate||{})[s.id]||{}));
  data.tasks=Object.values(live.tasks);
  data.tx=Object.values(live.tx);
  data.contracts=Object.values(live.contracts||{});
  data.invoices=Object.values(live.invoices||{});
  data.custody=Object.values(live.custody||{});
  data.transfers=Object.values(live.transfers||{});
  const H2={};
  (HEAR_FILE||[]).forEach(d=>{(H2[d.case]=H2[d.case]||[]).push(d);});
  for(const id in (live.degrees||{})){const d=live.degrees[id];if(!d||!d.case)continue;const arr=H2[d.case]=H2[d.case]||[];const i=arr.findIndex(x=>x.deg===d.deg);if(d.deleted){if(i>=0)arr.splice(i,1);continue;}if(i>=0)arr[i]=d;else arr.push(d);}
  for(const c in H2) H2[c].sort((a,b)=>(a.deg||0)-(b.deg||0));
  HEAR=H2;
  clientMap={}; data.clients.forEach(c=>clientMap[c.id]=c);
}

function loadBase(raw){
  const cl=[],ks=[];
  (raw.clients||[]).forEach(r=>{const code=String(r.code||'');if(!code)return;cl.push({id:'nadia-'+code.replace(/^CLI-/,''),name:String(r.name||''),ctype:r.ctype||'فرد',civilId:'',phone:String(r.phone||''),email:'',address:'',notes:String(r.notes||''),code});});
  (raw.cases||[]).forEach(r=>{const code=String(r.code||'');if(!code)return;ks.push({id:'nadia-'+code,clientId:'nadia-'+String(r.clientCode||'').replace(/^CLI-/,''),code,fileNo:String(r.fileNo||''),opponent:String(r.opponent||''),role:String(r.role||''),subject:String(r.subject||''),status:String(r.status||''),start:String(r.start||''),end:String(r.end||'')});});
  base={clients:cl,cases:ks};
}

function banner(){
  if(dbState==='ok') return (()=>{try{return tackBanner();}catch(e){return '';}})()+backupReminder()+degSeedCard()+(canWrite?'':'<div class="note">حسابك للعرض فقط. لطلب صلاحية الإدخال تواصل مع مدير النظام.</div>');
  if(dbState==='loading') return '<div class="note">جارٍ الاتصال بالقاعدة المشتركة...</div>';
  if(dbState==='slow') return '<div class="note">القاعدة المشتركة لا تستجيب بعد؛ قد تكون البيانات المعروضة غير محدثة.</div>';
  return '<div class="note bad">تعذر الاتصال بخادم المكتب. تأكد من الإنترنت ثم أعد فتح التطبيق.</div>';
}
const dis=()=>canWrite&&db?'':' disabled';


let homeDay='today', homeFollow='unrolled', homeTasks='open';
let homeAp='all';
function apCirc(i){let c=String(i.circuit||'').trim();if(!c){const m=String(i.type||'').match(/\/\s*([^\/]*)$/);c=m?m[1].trim():'';}return /^(-|0|—)?$/.test(c)?'':c;}
function apFollowData(){const t0=today();const out=[];
 for(const code in HEAR){const k=caseOfCode(code);if(!k||k.status==='منتهية')continue;
  for(const d of (HEAR[code]||[])){const i=d&&d.info;if(!i)continue;const lv=String(i.level||''),ty=String(i.type||'');
   const cass=/تمييز/.test(lv)||/^\s*تمييز/.test(ty);const app=!cass&&(/استئناف/.test(lv)||/^\s*استئناف/.test(ty)||/مستأنف/.test(ty));
   if(!cass&&!app)continue;if(i.status==='منتهية'||(d.verdict&&d.verdict.date))continue;
   const ses=(d.sessions||[]).filter(z=>z&&z.date);
   const up=ses.filter(z=>z.date>=t0).sort((a,b)=>a.date.localeCompare(b.date)||timeKey(a.time).localeCompare(timeKey(b.time)));
   const past=ses.filter(z=>z.date<t0).sort((a,b)=>b.date.localeCompare(a.date));
   if(app&&up.length)continue; // طلبه (21-12-2026): الاستئناف الذي له جلسة قادمة لا يظهر، والتمييز يظهر كله
   out.push({k,d,kind:cass?'تمييز':'استئناف',next:up[0]||null,last:past[0]||null,filed:String(i.date||'').slice(0,10)});}}
 out.sort((a,b)=>(a.next?0:1)-(b.next?0:1)||(a.next&&b.next?(a.next.date.localeCompare(b.next.date)||timeKey(a.next.time).localeCompare(timeKey(b.next.time))):(a.filed||'9999').localeCompare(b.filed||'9999')));
 return out;}
function apFollowCard(seg){const L=apFollowData();const t0=today();
 const n={all:L.length,app:L.filter(x=>x.kind==='استئناف').length,cass:L.filter(x=>x.kind==='تمييز').length,none:L.filter(x=>!x.next).length};
 const f=L.filter(x=>homeAp==='all'||(homeAp==='app'&&x.kind==='استئناف')||(homeAp==='cass'&&x.kind==='تمييز')||(homeAp==='none'&&!x.next));
 const rows=f.map(x=>{const i=x.d.info||{};const nx=x.next;
  return `<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d)}</b><span class="subj">${esc(x.k.subject)}</span><small><span class="tag">${x.kind}</span> ${esc(circTxt(i))}</small><br><small>${numLine(i)}</small>${nx?'':(()=>{const c=apCirc(i);return `<br><small>تاريخ الرفع: ${x.filed?esc(x.filed):'<span class="muted">غير مسجل</span>'} — ${c?'الدائرة '+esc(c):'<span style="color:var(--red)">لم تُحدد الدائرة</span>'}</small>`;})()}${x.last&&x.last.decision?`<br><small class="muted">آخر قرار: ${esc(x.last.decision)}</small>`:''}</div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br>${nx?`<small>${nx.date===t0?'<span class="tag">اليوم</span> ':''}${esc(nx.date)}${nx.time?' '+esc(fmtTime(nx.time)):''}</small>`:`<small style="color:var(--red)">بلا جلسة بعد</small>${x.filed?`<br><small>منذ ${Math.max(0,Math.round((Date.parse(t0)-Date.parse(x.filed))/86400000))} يوم</small>`:''}${x.last?`<br><small>آخر جلسة ${esc(x.last.date)}</small>`:''}`}</div></div>`;}).join('')||'<div class="empty">لا توجد سجلات</div>';
 return `<div class="card homeApCard"><h2>متابعة جلسات استئناف وتمييز (${n.all})</h2>${seg('ap',homeAp,[['all','الكل'],['app','استئناف ('+n.app+')'],['cass','تمييز ('+n.cass+')'],['none','بلا جلسة قادمة ('+n.none+')']])}<div class="scroll">${rows}</div></div>`;}
function dayStr(off){return new Date(Date.now()+KW_OFF+off*86400000).toISOString().slice(0,10);}
// v0.0323: انتهاء مرحلة الخبراء: آخر قرار «حجزت للتقرير» ولم تأتِ بعده جلسة خبراء
function expRsvNorm(s){return String(s==null?'':s).replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/\s+/g,' ');}
function expReserved(dec){return /حجز\S*\s*(الدعو[يه]\s*)?(لل|ل)?\s*(ال)?تقرير/.test(expRsvNorm(dec));}
function expDone(ses){let r='';for(const z of (ses||[])){if(expReserved(z&&z.decision)&&(z.date||'')>r)r=z.date||'';}
 if(!r)return false;return !(ses||[]).some(z=>z&&(z.date||'')>r&&/خبر/.test(z.type||''));}
function homeData(){
  const t0=today();
  const unrolled=[], appeal=[], experts=[];
  for(const code in HEAR){
    const degs=HEAR[code]; const k=caseOfCode(code); if(!k) continue;
    const last=degs[degs.length-1]; if(!last||!last.info) continue;
    const ses=(last.sessions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date));
    const st=last.info.status||'';
    if(k.status==='متداولة'&&st!=='منتهية'&&ses.length&&ses[0].date<=t0) unrolled.push({k,d:last,s:ses[0]});
    {const ld=effVerdictDeg(last);if(ld.verdict&&k.status!=='منتهية'&&!noApOn(ld)) appeal.push({k,d:ld,v:ld.verdict});}
    // متابعة خبراء - وقف - شطب (تلقائياً): قضايا غير منتهية آخر جلسة فيها وقف أو شطب، أو فيها مرحلة خبراء لم تنتهِ (جلسات خبراء/قرار خبير أو تقرير/إدارة الخبراء) ولم تُحجز للحكم أو للتقرير
    if(k.status!=='منتهية'&&st!=='منتهية'&&!last.verdict&&!last.info.end){const s0=ses[0]||{};const txt=(s0.decision||'')+' '+(s0.type||'');const expert=ses.some(z=>/خبراء/.test(z.type||'')||/خبير|خبراء|تقرير/.test(z.decision||''))||/خبراء/.test(last.info.level||'');const judging=/للحكم|حجز(ت)?\s*(لل|ل)?(حكم|تقرير)|حجز|النطق|بالحكم/.test(s0.decision||'');const m=judging?'':/شطب/.test(txt)?'شطب':/وقف|موقوف/.test(txt)?'وقف':(expert&&!expDone(ses))?'خبراء':'';if(m)experts.push({k,d:last,s:s0,m});}
  }
  unrolled.sort((a,b)=>b.s.date.localeCompare(a.s.date));
  appeal.sort((a,b)=>(a.v.date||'').localeCompare(b.v.date||''));
  experts.sort((a,b)=>(b.s.date||'').localeCompare(a.s.date||''));
  const noDeg=data.cases.filter(k=>k.status==='متداولة').filter(k=>!HEAR[k.code]||!(HEAR[k.code]||[]).some(d=>d.info));
  const openT=data.tasks.filter(t=>t.status!=='منجز');
  return {unrolled,appeal,noDeg,openT,experts};
}
function homeView(){
  if(!hearLoaded) return `<div class="card"><div class="empty">جارٍ التحميل...</div></div>`;
  const H=homeData(); const t0=today();
  const KTIP={'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها ولم تُسجَّل بعدها جلسة تالية أو حكم في القضايا المتداولة، وجلسات الخبراء التي لم تُسجَّل بعدها جلسة خبراء تالية أو «حجزت للتقرير»، والاستئنافات المقررة التي لم تُحدد لها جلسة بعد','f-appeal':'كل قضية غير منتهية صدر فيها حكم في آخر درجة، وتبقى في القائمة حتى بعد فوات ميعاد الطعن (لأن الخصم قد يطعن متأخراً)، ولا تخرج إلا بقيد طعن جديد أو بزر «لم يتم الطعن» مع ذكر السبب. تكون البطاقة حمراء إذا كان فيها حكم ضدنا ينتهي ميعاده خلال 7 أيام','f-nodeg':'قضايا لم تُضف لها أي درجة تقاضٍ','t-open':'إجراءات حالتها ليست «منجز»','k-ap':'درجات الاستئناف والتمييز غير المنتهية (بلا حكم) في القضايا غير المنتهية، ومنها ما ليس له جلسة قادمة'};
  const kpi=(cls,n,label,act)=>`<button class="kpi ${cls}" data-act="${act}" title="${KTIP[act]||''}"><span>${label}</span><b>${n}</b></button>`;
  const days={yesterday:dayStr(-1),today:t0,tomorrow:dayStr(1)};
  const daySes0=allSessions();
  const sesCard=x=>{const k=caseOfCode(x.code);const i=x.d.info||{};return `<div class="item"><div><b>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}</b>${endMark(x.d)}<small style="display:block">${esc(i.court||'')} — ${esc(x.s.type)}</small><small style="display:block">الحضور: ${whoH(x.s)}</small><small style="display:block">${numLine(i)}</small></div><div style="text-align:left;flex-shrink:0"><div style="display:flex;flex-wrap:nowrap;gap:6px;align-items:center;justify-content:flex-end;white-space:nowrap">${noteBtn(x.code,x.d,x.s)}<button class="sec" data-act="hear" data-code="${esc(x.code)}">${esc(x.code)}</button></div><small>${esc(fmtTime(x.s.time))}</small></div></div>`;};
  const W=homeWeekDays(homeDay,t0);const sesOn=d=>daySes0.filter(x=>x.s.date===d).sort((a,b)=>timeKey(a.s.time).localeCompare(timeKey(b.s.time)));
  const daySes=W?W.flatMap(sesOn):sesOn(days[homeDay]);
  const sesList=W?W.map(d=>{const L=sesOn(d);return `<div class="wkday${d===t0?' wktoday':''}"><b>${esc(wday(d))} ${esc(d)}</b>${d===t0?' <span class="tag">اليوم</span>':''}<span>${L.length?L.length+' جلسة':'لا جلسات'}</span></div>`+L.map(sesCard).join('');}).join(''):(daySes.map(sesCard).join('')||'<div class="empty">لا توجد جلسات</div>');
  const courts={}; for(const code in HEAR){const d=HEAR[code][HEAR[code].length-1];const c=d&&d.info&&d.info.court;if(c)courts[c]=(courts[c]||0)+1;}
  const cs=Object.entries(courts).sort((a,b)=>b[1]-a[1]).slice(0,10); const cmax=cs.length?cs[0][1]:1;
  const stats={}; data.cases.forEach(k=>{const s=k.status||'غير محدد';stats[s]=(stats[s]||0)+1;});
  const ss=Object.entries(stats).sort((a,b)=>b[1]-a[1]); const smax=ss.length?ss[0][1]:1;
  const top={}; data.cases.forEach(k=>{top[k.clientId]=(top[k.clientId]||0)+1;});
  const ts=Object.entries(top).filter(e=>clientMap[e[0]]).sort((a,b)=>b[1]-a[1]).slice(0,8); const tmax=ts.length?ts[0][1]:1;
  const bars=(arr,max,lab,cls)=>arr.map(([k,v])=>`<div class="bar ${cls||''}"><span title="${esc(lab(k))}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(lab(k))}</span><i style="width:${Math.max(4,Math.round(v/max*100))}%"></i><span>${v}</span></div>`).join('')||'<div class="empty">لا توجد بيانات</div>';
  let follow='';
  if(homeFollow==='unrolled') follow=H.unrolled.map(x=>x.ap?apNoSesItem(x):`<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d)}</b><span class="subj">${esc(x.k.subject)}</span><small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')}</small><br><small>${numLine(x.d.info)}</small></div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br><small>آخر جلسة ${esc(x.s.date)}</small>${x.exp?'<br><span class="tag">جلسة خبراء</span>':''}${ro()?'':`<br><button class="primary" style="padding:3px 10px;font-size:12px;margin-top:3px" data-act="roll" data-code="${esc(x.k.code)}" data-deg="${x.d.deg}" data-sid="${esc(x.s.sid||'')}" data-date="${esc(x.s.date)}" data-time="${esc(fmtTime(x.s.time))}">ترحيل</button>`}</div></div>`).join('');
  if(homeFollow==='appeal') follow=H.appeal.slice().sort((a,b)=>{const x=appealInfo(a.d),y=appealInfo(b.d);const xa=x&&x.left>=0,ya=y&&y.left>=0;if(xa&&ya)return x.due.localeCompare(y.due);if(xa!==ya)return xa?-1:1;return (b.v.date||'').localeCompare(a.v.date||'');}).map(x=>`<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d)}</b><span class="subj">${esc(x.k.subject)}</span><small>${esc(x.d.info.level||'')} — الحكم: ${esc(x.v.result)} — ${esc((x.v.text||'').slice(0,90))}</small><br><small>${numLine(x.d.info)}</small>${(()=>{const a=appealInfo(x.d);return a&&a.left>=0?'<br>'+dlBadge(a):'<br>'+noApLate(x.d,a);})()}</div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br><small>${esc(x.v.date)}</small>${ro()?'':`<br><button class="sec noapbtn" data-act="noappeal" data-code="${esc(x.k.code)}" data-deg="${x.d.deg}">لم يتم الطعن</button>${crrBtn(x.k.code,x.d,1)}`}</div></div>`).join('');
  if(homeFollow==='experts'||homeFollow==='stops') follow=H.experts.filter(x=>(homeFollow==='stops')===(x.m!=='خبراء')).map(x=>`<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d)}</b><span class="subj">${esc(x.k.subject)}</span> <span class="tag">${esc(x.m)}</span><br><small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')}</small><br><small>${numLine(x.d.info)}</small><br><small class="muted">آخر قرار: ${esc(x.s.decision||'—')}</small></div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br><small>${x.s.date?'آخر جلسة '+esc(x.s.date):''}</small></div></div>`).join('')||'<div class="empty">لا توجد قضايا</div>';
  if(homeFollow==='nodeg') follow=H.noDeg.map(k=>`<div class="item"><div><b>${esc(caseClientName(k))}${crTag(k)}</b><span class="subj">${esc(k.subject)}</span><small>${esc(k.fileNo)}</small></div><div style="text-align:left"><button class="sec" data-act="opencase" data-id="${esc(k.id)}">${esc(k.code)}</button><br><small>${esc(k.start)}</small></div></div>`).join('');
  follow=follow||'<div class="empty">لا توجد سجلات</div>';
  const doneToday=data.tasks.filter(t=>t.status==='منجز'&&kwDateOf(t.doneAt)===t0);
  const lateT=H.openT.filter(t=>t.due&&t.due<t0);
  const tl={open:H.openT,done:doneToday,late:lateT}[homeTasks];
  const taskList=tl.map(t=>`<div class="item"><div><b>${esc(t.title)}</b><br><small>${esc(caseClientName(t))}${crTag(t)} — <span class="whon">${esc(staffName(t.staffId))}</span></small></div><div><small class="${t.due&&t.due<t0&&t.status!=='منجز'?'overdue':''}">${esc(t.due||'')}</small></div></div>`).join('')||'<div class="empty">لا توجد إجراءات</div>';
  const seg=(name,cur,opts)=>`<div class="seg">${opts.map(([v,l])=>`<button class="${cur===v?'on':''}" data-act="seg" data-k="${name}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<div class="kpis">
    ${kpi('red',H.unrolled.length,'جلسات غير مرحّلة','f-unrolled')}
    ${(()=>{const u=deadlines().filter(x=>!x.ours&&x.a.left<=7).length;return kpi(u?'red':'blue',H.appeal.length,'الطعون'+(u?' — '+u+' تنتهي خلال 7 أيام':''),'f-appeal');})()}
    ${(()=>{const L=apFollowData();const n0=L.filter(x=>!x.next).length;return kpi('blue',L.length,'متابعة استئناف وتمييز'+(n0?' — '+n0+' بلا جلسة قادمة':''),'k-ap');})()}
    ${kpi('',H.noDeg.length,'قضايا بدون درجات تقاضٍ','f-nodeg')}
    ${kpi('red',H.openT.length,'إجراءات غير منجزة','t-open')}
  </div>
  <div class="cols">
    <div class="card"><h2>ملخص الجلسات</h2>${seg('day',homeDay,[['week','هذا الأسبوع'],['yesterday','الأمس'],['today','اليوم'],['tomorrow','غداً'],['nextweek','الأسبوع القادم']])}<div class="muted" style="margin-bottom:6px">${W?'من '+esc(wday(W[0]))+' '+esc(W[0])+' إلى '+esc(wday(W[4]))+' '+esc(W[4])+' — مجموع الأسبوع: '+daySes.length+' جلسة':esc(days[homeDay])+' — '+daySes.length+' جلسة'}</div><div class="scroll">${sesList}</div></div>
    <div class="card homeFollowCard"><h2>متابعة الأعمال غير المنجزة${ro()?'':' <button class="sec" style="padding:2px 10px;font-size:12px" data-act="rollday">ترحيل جلسات اليوم دفعة واحدة</button>'}</h2>${seg('follow',homeFollow,[['unrolled','جلسات غير مرحّلة'],['appeal','الطعون'],['nodeg','بدون درجات تقاضٍ'],['experts','متابعة خبراء ('+H.experts.filter(x=>x.m==='خبراء').length+')'],['stops','وقف - شطب ('+H.experts.filter(x=>x.m!=='خبراء').length+')']])}<div class="scroll">${follow}</div></div>
  </div>
  ${(window.__ANALYTICS=`<div class="cols">
    <div class="card"><div class="toolbar"><h2>عدد القضايا لكل محكمة</h2><button class="sec" data-act="cardprint" style="font-size:13px;padding:4px 10px">🖨 طباعة</button></div>${bars(cs,cmax,x=>x)}</div>
    <div class="card"><div class="toolbar"><h2>حالة القضايا</h2><button class="sec" data-act="cardprint" style="font-size:13px;padding:4px 10px">🖨 طباعة</button></div>${bars(ss,smax,x=>x,'r')}<h3 style="margin-top:18px">أهم الموكلين (بعدد القضايا)</h3>${bars(ts,tmax,id=>clientName(id))}</div>
  </div>`,'')}
  <div class="cols homeBottom"><div class="card homeTasksCard"><h2>إجراءات وإنجازات الموظفين</h2>${seg('tasks',homeTasks,[['done','إنجازات اليوم'],['open','غير منجزة'],['late','متأخرة']])}<div class="scroll">${taskList}</div></div>${apFollowCard(seg)}</div>`;
}


const PROF=['محامي','مستشار','معقب قضايا','مندوب محكمة','سكرتير','محاسب','إداري','متدرب'];
const SEL={gender:['ذكر','أنثى'],marital:['أعزب','متزوج','مطلق','أرمل'],blood:['A+','A-','B+','B-','AB+','AB-','O+','O-'],passport:['متوفر','غير متوفر','لدى المكتب'],passType:['عادي','دبلوماسي','خاص'],visa:['مادة 18 (قطاع خاص)','مادة 22 (التحاق بعائل)','مادة 17 (حكومي)','مواطن','أخرى'],religion:['مسلم','مسيحي','أخرى'],residency:['المكتب','الكفيل','العائل','لا ينطبق']};
const LISTS=[
 ['docs','المستندات والوثائق',[['name','اسم المستند','text'],['no','الرقم','text'],['issue','تاريخ الإصدار','date'],['expiry','تاريخ الانتهاء','date']]],
 ['bank','الحساب البنكي',[['bank','البنك','text'],['iban','IBAN','text'],['note','ملاحظات','text']]],
 ['contacts','جهات الاتصال',[['name','الاسم','text'],['relation','الصلة','text'],['phone','الهاتف','text']]],
 ['family','البيانات العائلية',[['name','الاسم','text'],['relation','القرابة','text'],['birth','تاريخ الميلاد','date']]],
 ['edu','التعليم',[['degree','المؤهل','text'],['inst','الجهة','text'],['year','سنة التخرج','text']]],
 ['exp','الخبرات',[['employer','جهة العمل','text'],['role','المسمى','text'],['from','من','date'],['to','إلى','date']]],
 ['skills','المهارات',[['skill','المهارة','text'],['level','المستوى','text']]]
];
let staffFilter={code:'',name:'',role:'',phone:'',email:''};
const staffFull=s=>[s.fn1,s.fn2,s.fn3,s.fn4,s.fam].filter(Boolean).join(' ')||s.name||'';
function staffMatch(s){
  const f=staffFilter, low=x=>srchNorm(x);
  return (!f.code||srchHas(s.code,f.code))&&(!f.name||srchHas(staffFull(s)+' '+[s.en1,s.en2,s.enFam].join(' '),f.name))&&(!f.role||s.role===f.role)&&(!f.phone||srchHas(s.phone,f.phone))&&(!f.email||srchHas(s.email,f.email));
}
function staffRows(){
  const list=filt(data.staff).filter(staffMatch).sort((a,b)=>String(a.code||'').localeCompare(String(b.code||'')));
  const docsSoon=s=>(s.docs||[]).some(d=>d.expiry&&d.expiry<=dayStr(30));
  return (list.map(s=>`<tr><td>${canWrite&&db&&isAdmin?`<button class="sec ebtn" data-act="editstaff" data-id="${esc(s.id)}" title="تعديل">✎</button>`:`<button class="sec" data-act="editstaff" data-id="${esc(s.id)}" title="عرض">عرض</button>`}</td><td>${esc(s.code)}</td><td>${s.photo?`<img src="${esc(s.photo)}" alt="" style="width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-left:6px">`:''}${esc(staffFull(s))}${docsSoon(s)?' <span class="tag" style="background:var(--red-soft);color:var(--red)">مستند ينتهي قريباً</span>':''}</td><td>${esc(s.role)}</td><td dir="ltr" style="text-align:right">${esc(s.phone)}</td><td>${esc(s.email)}</td><td>${staffAccTag(s)}</td><td>${staffAccBtn(s)}${delBtn('staff',s.id)}</td></tr>`).join(''))||empty(8);
}
function staffView(){
  const fi=(k,ph)=>`<input class="sf" data-k="${k}" value="${esc(staffFilter[k])}" placeholder="${ph}" style="width:100%;padding:5px 8px;font-size:13px">`;
  return `<div class="card"><div class="toolbar"><h2>إدارة الأفراد (${data.staff.length})</h2>${canWrite&&db&&isAdmin?'<button class="primary" data-act="newstaff">+ إضافة فرد</button>':''}</div>
  <div class="tablewrap"><table><thead><tr><th></th><th>#</th><th>الاسم</th><th>المهنة</th><th>الهاتف</th><th>البريد الإلكتروني</th><th>الحالة</th><th></th></tr>
  <tr><th></th><th>${fi('code','بحث')}</th><th>${fi('name','بحث')}</th><th><select class="sf" data-k="role" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${PROF.map(p=>`<option${staffFilter.role===p?' selected':''}>${p}</option>`).join('')}</select></th><th>${fi('phone','بحث')}</th><th>${fi('email','بحث')}</th><th></th><th></th></tr></thead><tbody id="staffBody">${staffRows()}</tbody></table></div></div>`;
}
function nextStaffCode(){let m=999;data.staff.forEach(s=>{const n=Number(String(s.code||'').replace(/\D/g,''));if(n>m)m=n;});return 'EMP-'+(m+1);}
let staffTab='main';
function listRows(key,fields,rows){
  return (rows||[]).map(r=>`<div class="lrow" style="display:grid;grid-template-columns:repeat(${fields.length},1fr) auto;gap:6px;margin-bottom:6px">${fields.map(([n,l,t])=>`<input data-f="${n}" type="${t}" placeholder="${l}" value="${esc(r[n]||'')}">`).join('')}<button type="button" class="del" data-act="lrowdel">✕</button></div>`).join('');
}
function editStaff(id){
  const s=id?(data.staff.find(x=>x.id===id)||{}):{code:nextStaffCode(),status:'نشط',joined:today()};
  const ro=!(canWrite&&db&&isAdmin);
  const inp=(n,l,t='text',req)=>`<label>${l}${req?' *':''}<input name="${n}" type="${t}" value="${esc(s[n]||'')}"${req?' required':''}${t==='tel'?' dir="ltr"':''}></label>`;
  const sel=(n,l,opts,req)=>`<label>${l}${req?' *':''}<select name="${n}"${req?' required':''}><option value="">اختر</option>${opts.map(o=>`<option${s[n]===o?' selected':''}>${o}</option>`).join('')}</select></label>`;
  const tabs=[['main','البيانات الأساسية'],['personal','البيانات الشخصية'],['contact','بيانات الاتصال'],...LISTS.map(l=>[l[0],l[1]])];
  const listPane=([key,title,fields])=>`<div class="spane" data-pane="${key}"><div class="muted" style="margin-bottom:8px">${title}</div><div class="lwrap" data-list="${key}">${listRows(key,fields,s[key])}</div><button type="button" class="sec" data-act="lrowadd" data-list="${key}">+ إضافة سطر</button></div>`;
  $('#panel').innerHTML=`<div class="toolbar"><h2>بيانات الأفراد — ${esc(s.code||'')}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="seg">${tabs.map(([k,l])=>`<button type="button" data-act="stab" data-v="${k}">${l}</button>`).join('')}</div>
  <form data-form="staffdetail" data-id="${esc(id||'')}"><fieldset${ro?' disabled':''} style="display:block;border:0;padding:0;margin:0">
   <div class="spane" data-pane="main">
    <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
     <div style="flex:1;min-width:280px">
      ${isSusp(s)?`<div class="tag" style="display:block;background:var(--red-soft);color:var(--red);margin-bottom:8px">${esc(suspTxt(s))}</div>`:''}<div class="grid2">${inp('code','كود الموظف')}${inp('civil','الرقم المدني (يُفضّل إدخاله)')}${sel('role','المهنة',PROF,true)}${sel('status','الحالة',['نشط','غير نشط'])}</div>
      <h3>الاسم باللغة العربية</h3><div class="grid2">${inp('fn1','الاسم الأول','text',true)}${inp('fn2','الاسم الثاني')}${inp('fn3','الاسم الثالث')}${inp('fn4','الاسم الرابع')}${inp('fam','اسم العائلة','text',true)}</div>
      <h3>الاسم باللغة الإنجليزية</h3><div class="grid2">${inp('en1','First name')}${inp('en2','Second name')}${inp('en3','Third name')}${inp('en4','Fourth name')}${inp('enFam','Family name')}</div>
      <h3>بيانات الاتصال</h3><div class="grid2">${inp('phone','الهاتف','tel',true)}${inp('work1','تليفون العمل 1','tel')}${inp('work2','تليفون العمل 2','tel')}${inp('fax','الفاكس','tel')}${inp('email','البريد الإلكتروني','email')}</div>
     </div>
     <div style="width:170px;text-align:center"><div id="photoBox" style="width:150px;height:150px;border-radius:12px;background:var(--gray);margin:0 auto 8px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--muted)">${s.photo?`<img src="${esc(s.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">`:'الصورة'}</div><input type="hidden" name="photo" value="${esc(s.photo||'')}"><label class="sec" style="display:inline-block;cursor:pointer;padding:6px 12px;border:1px solid var(--line);border-radius:8px;color:var(--text)">تصفح وتحميل<input id="photoIn" type="file" accept="image/*" style="display:none"></label></div>
    </div>
    <div class="note" style="margin-top:14px">«الدخول إلى التطبيق»: أنشئ له اسم مستخدم وكلمة سر من «السجلات ← المستخدمون» واختر بطاقته وصلاحيته هناك. بعد دخوله أول مرة يفعّل البصمة على جواله ويختار اسمه من «أعمالي».</div>
   </div>
   <div class="spane" data-pane="personal"><div class="grid2">${inp('birth','تاريخ الميلاد','date')}${inp('visaDate','تاريخ الفيزا','date')}${inp('joined','تاريخ الانضمام','date')}${sel('gender','النوع',SEL.gender)}${sel('marital','الحالة الاجتماعية',SEL.marital)}${sel('blood','فصيلة الدم',SEL.blood)}${sel('passport','جواز السفر',SEL.passport)}${sel('passType','نوع الجواز',SEL.passType)}${sel('visa','الفيزا',SEL.visa)}${inp('nationality','الجنسية')}${sel('religion','الديانة',SEL.religion)}${sel('residency','الإقامة على',SEL.residency)}${inp('mosal','رقم الشؤون (MOSAL)')}</div></div>
   <div class="spane" data-pane="contact"><div class="grid2">${inp('area','المنطقة')}${inp('block','القطعة')}${inp('street','الشارع')}${inp('house','المنزل / الشقة')}${inp('homeCountry','العنوان في البلد الأصلي')}${inp('emergency','هاتف الطوارئ','tel')}</div></div>
   ${LISTS.map(listPane).join('')}
   ${ro?'':'<div style="margin-top:16px"><button class="primary" type="submit">حفظ</button></div>'}
  </fieldset></form>`;
  $('#overlay').classList.add('show');
  showStaffTab('main');
}
function showStaffTab(k){staffTab=k;document.querySelectorAll('#panel .spane').forEach(p=>p.style.display=p.dataset.pane===k?'':'none');document.querySelectorAll('#panel [data-act="stab"]').forEach(b=>b.classList.toggle('on',b.dataset.v===k));}
document.addEventListener('change',e=>{
  if(e.target.id!=='photoIn')return; const f=e.target.files[0]; if(!f)return;
  const img=new Image(); const url=URL.createObjectURL(f);
  img.onload=()=>{const c=document.createElement('canvas');const S=180;const r=Math.min(S/img.width,S/img.height,1);c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',0.8);document.querySelector('#panel input[name=photo]').value=d;$('#photoBox').innerHTML=`<img src="${d}" alt="" style="width:100%;height:100%;object-fit:cover">`;URL.revokeObjectURL(url);};
  img.onerror=()=>flash('تعذر قراءة الصورة',true); img.src=url;
});
document.addEventListener('input',e=>{
  if(!e.target.classList||!e.target.classList.contains('sf'))return;
  staffFilter[e.target.dataset.k]=e.target.value; const b=$('#staffBody'); if(b) b.innerHTML=staffRows();
});
document.addEventListener('change',e=>{
  if(!e.target.classList||!e.target.classList.contains('sf')||e.target.tagName!=='SELECT')return;
  staffFilter[e.target.dataset.k]=e.target.value; const b=$('#staffBody'); if(b) b.innerHTML=staffRows();
});
const delBtn=()=>'';
const delBtnOld=(c,id)=>canWrite&&db&&isAdmin?`<button class="del" data-act="del" data-c="${c}" data-id="${esc(id)}">حذف</button>`:'';


function seedPending(){
  const c=base.clients.filter(x=>!live.clients[x.id]&&!live.hidden[x.id]);
  const k=base.cases.filter(x=>!live.cases[x.id]&&!live.hidden[x.id]);
  return {c,k};
}
function seedCard(){
  if(!db||dbState!=='ok'||!canWrite||!base.clients.length) return '';
  const {c,k}=seedPending();
  if(seeding) return `<div class="card"><h2>نقل البيانات إلى القاعدة المشتركة</h2><div>جارٍ النقل: ${seeding.done} من ${seeding.total}${seeding.note?' — '+esc(seeding.note):''}. لا تغلق الصفحة.</div></div>`;
  if(!c.length&&!k.length) return '';
  if(!isOwner) return '';
  return `<div class="card"><h2>نقل البيانات إلى القاعدة المشتركة</h2><div class="muted" style="margin-bottom:10px">${c.length} موكل و${k.length} قضية ما زالت تُقرأ من الملف. انقلها لتصبح سجلات في القاعدة المشتركة.</div><button class="primary" data-act="seed">نقل الآن</button></div>`;
}
async function seed(){
  const {c,k}=seedPending();
  const jobs=[...c.map(x=>['clients',x]),...k.map(x=>['cases',x])];
  seeding={done:0,total:jobs.length,note:''}; renderQueued='force'; render();
  const meta={by:myId||'',at:kwNow(),src:'import'};
  for(const [col,x] of jobs){
    let tries=0;
    while(true){
      try{await db.collection(col).doc(x.id).set(Object.assign({},x,meta));break;}
      catch(e){
        tries++;
        if(e&&(e.code==='resource_exhausted'||e.code==='unavailable')&&tries<8){seeding.note='انتظار بسبب حد السرعة';renderQueued='force';render();await new Promise(r=>setTimeout(r,2000*tries));continue;}
        seeding.note='توقف: '+((e&&e.code)||'خطأ');renderQueued='force';render();
        flash('توقف النقل بعد '+seeding.done+' سجل، اضغط «نقل الآن» للمتابعة',true); seeding=null; renderQueued='force'; render(); return;
      }
    }
    seeding.done++; seeding.note='';
    if(seeding.done%100===0){renderQueued="force";render();}
    
  }
  const n=seeding.done; seeding=null; flash('تم نقل '+n+' سجل إلى القاعدة المشتركة'); renderQueued='force'; render();
}

function migrateCard(){return '';}

const TITLES=['السيد','السيدة','الشيخ','الشيخة','الدكتور','الدكتورة','المحامي','المحامية','المهندس','المهندسة'];
const GOVS=['العاصمة','حولي','الفروانية','الأحمدي','الجهراء','مبارك الكبير'];
const POA_TYPES=['عام','خاص','عام قضايا','خاص بقضية'];
let clientFilter={code:'',cat:'',name:'',phone:'',email:''};
const isCo=c=>c.ctype==='شركة'||c.ctype==='جهة حكومية';
const clientCode=c=>c.code||'';
function clientMatch(c){
  const f=clientFilter,low=x=>srchNorm(x);
  return (!f.code||srchHas(clientCode(c),f.code))&&(!f.cat||(f.cat==='شركة'?isCo(c):!isCo(c)))&&(!f.name||srchHas(c.name+' '+(c.enName||''),f.name))&&(!f.phone||srchHas(c.phone,f.phone))&&(!f.email||srchHas(c.email,f.email));
}
function clientRows(){
  const cnt={}; data.cases.forEach(k=>{[k.clientId].concat(k.coClients||[]).forEach(id=>{cnt[id]=(cnt[id]||0)+1;});});
  const list=filt(data.clients).filter(clientMatch).sort((a,b)=>clientCode(a).localeCompare(clientCode(b)));
  const t0=today();
  const rows=list.slice(0,400).map(c=>{
    const n=cnt[c.id]||0; const poa=c.poa||[];
    const poaActive=poa.filter(p=>p.status!=='ملغي'&&(!p.expiry||p.expiry>=t0)).length;
    const who=[c.by?('آخر تعديل: '+(byName(c.by)||'مستخدم')):'',c.at?('بتاريخ '+fmtAt(c.at)):'',''].filter(Boolean).join(' — ');
    return `<tr><td><button class="sec${canWrite&&db?' ebtn':''}" data-act="editclient" data-id="${esc(c.id)}" title="${canWrite&&db?'تعديل':'عرض'}">${canWrite&&db?'✎':'عرض'}</button></td><td title="${esc(who)}">${esc(clientCode(c))}</td><td><span class="tag">${isCo(c)?'شركة':'أفراد'}</span></td><td>${c.photo?`<img src="${esc(c.photo)}" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-left:6px">`:''}${c.title?esc(c.title)+' ':''}${esc(c.name)} <span class="tag" title="عدد القضايا">${n}</span></td><td dir="ltr" style="text-align:right">${esc(c.phone)}</td><td>${clientNextSes(c.id)}</td><td><button class="sec" data-act="poa" data-id="${esc(c.id)}">التوكيل${poa.length?` (${poaActive}/${poa.length})`:''}</button></td><td>${n?`<button class="sec" data-act="showcases" data-id="${esc(c.id)}">قضايا الموكل</button>`:'<span class="muted">—</span>'}</td><td>${delBtn('clients',c.id)}</td></tr>`;
  }).join('');
  return (rows||empty(9))+(list.length>400?`<tr><td colspan="9" class="muted">يُعرض أول 400 من ${list.length}، استخدم البحث لتضييق القائمة.</td></tr>`:'');
}
function clientsView(){
  const fi=(k)=>`<input class="cf" data-k="${k}" value="${esc(clientFilter[k])}" placeholder="بحث" style="width:100%;padding:5px 8px;font-size:13px">`;
  return `${seedCard()}${migrateCard()}<div class="card"><div class="toolbar"><h2>قائمة الموكلين (${data.clients.length})</h2>${canWrite&&db?'<button class="primary" data-act="newclient">+ إضافة موكل</button>':''}</div>
  <div class="tablewrap"><table><thead><tr><th></th><th>#</th><th>التصنيف</th><th>الاسم</th><th>الهاتف</th><th>الجلسة القادمة</th><th>التوكيل</th><th>قضايا الموكل</th><th></th></tr>
  <tr><th></th><th>${fi('code')}</th><th><select class="cf" data-k="cat" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option><option${clientFilter.cat==='أفراد'?' selected':''}>أفراد</option><option${clientFilter.cat==='شركة'?' selected':''}>شركة</option></select></th><th>${fi('name')}</th><th>${fi('phone')}</th><th></th><th></th><th></th><th></th></tr></thead><tbody id="clientBody">${clientRows()}</tbody></table></div></div>`;
}
function nextClientCode(){let m=999;data.clients.forEach(c=>{const n=Number(String(clientCode(c)).replace(/\D/g,''));if(n>m)m=n;});return 'CLI-'+(m+1);}
function splitName(c){
  if(c.fn1||isCo(c)) return Object.assign({},c,isCo(c)&&!c.coName?{coName:c.name}:{});
  const t=String(c.name||'').trim().split(/\s+/); const o=Object.assign({},c);
  o.fn1=t[0]||''; o.fam=t.length>1?t[t.length-1]:''; const mid=t.slice(1,-1);
  o.fn2=mid[0]||''; o.fn3=mid[1]||''; o.fn4=mid.slice(2).join(' '); return o;
}
let clientKind='ind';
const CLIENT_BASE={};
function editClient(id){try{if(id)CLIENT_BASE[id]=JSON.parse(JSON.stringify(live.clients[id]||clientMap[id]||{}));}catch(e){}
  const base0=id?(clientMap[id]||{}):{ctype:'فرد'};
  const c=splitName(base0); const ro=!(canWrite&&db);
  clientKind=isCo(c)?'co':'ind';
  const code=id?clientCode(c):nextClientCode();
  const inp=(n,l,t='text',req)=>`<label>${l}${req?' *':''}<input name="${n}" type="${t}" value="${esc(c[n]||'')}"${req?` data-req="${req}"`:''}${t==='tel'?' dir="ltr"':''}></label>`;
  const sel=(n,l,opts)=>`<label>${l}<select name="${n}"><option value="">اختر</option>${opts.map(o=>`<option${c[n]===o?' selected':''}>${o}</option>`).join('')}</select></label>`;
  $('#panel').innerHTML=`<div class="toolbar"><h2>موكل — ${esc(code)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="seg"><button type="button" data-act="ckind" data-v="ind">الأفراد</button><button type="button" data-act="ckind" data-v="co">الشركات</button></div>
  <form data-form="clientdetail" data-id="${esc(id||'')}" data-code="${esc(code)}"><fieldset${ro?' disabled':''} style="display:block;border:0;padding:0;margin:0">
   <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start">
    <div style="flex:1;min-width:280px">
     <div class="kp" data-k="ind">
      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('civilId','الرقم المدني (يُفضّل إدخاله)')}</div>
      <h3>الاسم</h3><div class="grid2">${inp('fn1','الاسم الأول','text','ind')}${inp('fn2','الاسم الثاني')}${inp('fn3','الاسم الثالث')}${inp('fn4','الاسم الرابع')}${inp('fam','اسم العائلة','text','ind')}</div>
     </div>
     <div class="kp" data-k="co">
      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('coName','الاسم باللغة العربية','text','co')}</div>
     </div>
     <div class="grid2">${inp('phone','الهاتف','tel','ind')}</div>
     <details style="margin-top:12px"${c.gov||c.area||c.block||c.title||c.en1||c.enFam||c.enName||c.cr||c.email||c.street||c.homePhone||c.notes?' open':''}><summary style="cursor:pointer;color:var(--navy)">المزيد: اللقب، الاسم بالإنجليزية، البريد، العنوان، الملاحظات</summary>
      <div class="kp" data-k="ind"><div class="grid2" style="margin-top:10px">${sel('title','اللقب',TITLES)}</div><h3>الاسم باللغة الإنجليزية</h3><div class="grid2">${inp('en1','First name')}${inp('en2','Second name')}${inp('en3','Third name')}${inp('en4','Fourth name')}${inp('enFam','Family name')}</div></div>
      <div class="kp" data-k="co"><div class="grid2" style="margin-top:10px">${inp('enName','الاسم باللغة الإنجليزية')}${inp('cr','رقم السجل التجاري')}</div></div>
      <div class="grid2" style="margin-top:10px">${inp('email','البريد الإلكتروني','email')}${sel('gov','المحافظة',GOVS)}${inp('area','المنطقة')}${inp('block','القطعة')}${inp('street','الشارع')}${inp('bldName','اسم المبنى')}${inp('bldNo','رقم المبنى')}${inp('zip','الرمز البريدي')}${inp('homePhone','هاتف المنزل','tel')}${inp('web','صفحة الويب','url')}</div>
      <label style="margin-top:10px">ملاحظات<textarea name="notes" rows="2">${esc(c.notes||'')}</textarea></label>
     </details>
    </div>
    <div style="width:170px;text-align:center"><div id="photoBox" style="width:150px;height:150px;border-radius:12px;background:var(--gray);margin:0 auto 8px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:var(--muted)">${c.photo?`<img src="${esc(c.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">`:'الصورة'}</div><input type="hidden" name="photo" value="${esc(c.photo||'')}"><label style="display:inline-block;cursor:pointer;padding:6px 12px;border:1px solid var(--line);border-radius:8px;color:var(--text)">تصفح وتحميل<input id="photoIn" type="file" accept="image/*" style="display:none"></label>
     ${id?`<div style="margin-top:14px;display:grid;gap:8px"><button type="button" class="sec" data-act="addcasefor" data-id="${esc(id)}">إضافة قضية</button><button type="button" class="sec" data-act="poa" data-id="${esc(id)}">التوكيل</button>${data.cases.some(k=>caseHasClient(k,id))?`<button type="button" class="sec" data-act="showcases" data-id="${esc(id)}">قضايا الموكل</button>`:''}</div>`:''}
    </div>
   </div>
   <div class="note" style="margin-top:14px">«استحداث اسم مستخدم وكلمة مرور» للموكل غير متاح هنا، لأن من يدخل النظام يرى بيانات كل الموكلين.</div>
   ${ro?'':'<div style="margin-top:12px"><button class="primary" type="submit">حفظ</button></div>'}
  </fieldset></form>`;
  $('#overlay').classList.add('show'); showClientKind(clientKind);
}
function showClientKind(k){clientKind=k;document.querySelectorAll('#panel .kp').forEach(p=>p.style.display=p.dataset.k===k?'':'none');document.querySelectorAll('#panel [data-act="ckind"]').forEach(b=>b.classList.toggle('on',b.dataset.v===k));
  document.querySelectorAll('#panel [data-req]').forEach(i=>{i.required=(i.dataset.req===k);});}
function showPoa(id){
  const c=clientMap[id]; if(!c) return; const ro=!(canWrite&&db); const t0=today();
  const rows=(c.poa||[]).map((p,i)=>{const exp=p.expiry&&p.expiry<t0; return `<tr><td>${esc(p.no)}</td><td>${esc(p.doc)}</td><td>${esc(p.date)}</td><td class="${exp?'overdue':''}">${esc(p.expiry)}</td><td>${esc(p.type)}</td><td>${esc(p.cancel)}</td><td><span class="tag">${esc(p.status||(exp?'منتهي':'ساري'))}</span></td><td>${esc(p.notes)}</td><td>${poaFileBtns(id,i,p,ro)} ${ro||!isAdmin?'':`<button class="del" data-act="poadel" data-id="${esc(id)}" data-i="${i}">حذف</button>`}</td></tr>`;}).join('')||'<tr><td colspan="9" class="empty">لا توجد بيانات</td></tr>';
  $('#panel').innerHTML=`<div class="toolbar"><h2>التوكيل — ${esc(c.name)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="tablewrap"><table><thead><tr><th>رقم التوكيل</th><th>اسم المستند</th><th>تاريخ التوكيل</th><th>تاريخ الانتهاء</th><th>نوع التوكيل</th><th>تاريخ الإلغاء</th><th>الحالة</th><th>الملاحظات</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="muted" style="margin:6px 0 12px">[ عدد التوكيلات - ${(c.poa||[]).length} ]</div>
  ${ro?'':`<form class="grid" data-form="poa" data-id="${esc(id)}"><label>رقم التوكيل<input name="no" required></label><label>اسم المستند<input name="doc"></label><label>تاريخ التوكيل<input name="date" type="date"></label><label>تاريخ الانتهاء<input name="expiry" type="date"></label><label>نوع التوكيل<select name="type"><option value="">اختر</option>${POA_TYPES.map(o=>`<option>${o}</option>`).join('')}</select></label><label>تاريخ الإلغاء<input name="cancel" type="date"></label><label>الحالة<select name="status"><option>ساري</option><option>منتهي</option><option>ملغي</option></select></label><label class="wide">الملاحظات<input name="notes"></label><label class="wide">ملف التوكيل (PDF أو صورة — اختياري)<input type="file" class="poafile" accept="application/pdf,image/jpeg,image/png,image/webp"><input type="hidden" name="filePath"><input type="hidden" name="fileName"><input type="hidden" name="fileType"><small class="muted poastat"></small></label><button class="primary" type="submit">إضافة توكيل</button></form>`}`;
  $('#overlay').classList.add('show');
}
async function saveClient(id,obj){return write('clients',id,obj);}
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('cf'))return;clientFilter[e.target.dataset.k]=e.target.value;const b=$('#clientBody');if(b)b.innerHTML=clientRows();});
document.addEventListener('change',e=>{if(!e.target.classList||!e.target.classList.contains('cf')||e.target.tagName!=='SELECT')return;clientFilter[e.target.dataset.k]=e.target.value;const b=$('#clientBody');if(b)b.innerHTML=clientRows();});

const FORM_H={}, ACT_H={};
const CASE_STATUS=['متداولة','الحفظ','الرفع','التنفيذ','تحقيقات','منتهية'];
const DEG_STATUS=['متداولة','منتهية','موقوفة','مشطوبة'];
const PARTY_ROLES=['محامي','مستشار','معقب قضايا','مندوب محكمة','متدرب'];
const EXEC_TYPES=['تنفيذ حكم','حجز تحفظي','حجز تنفيذي','منع سفر','ضبط وإحضار','حبس مدين','تنفيذ نفقة','أخرى'];
const DOC_TYPES=['صحيفة دعوى','مذكرة دفاع','حافظة مستندات','حكم','تقرير خبير','توكيل','عقد','إعلان','أخرى'];
const SES_TYPES=['جلسة محكمة','جلسة خبراء','جلسة تحقيق','جلسة تنفيذ'];
let caseClient='', caseFilter={code:'',file:'',opp:'',subj:'',status:''};
let caseByCode={};
function caseOfCode(code){return caseByCode[code];}
function endMark(d,plain){const v=(d&&d.verdict)||{};const st=((d&&d.info)||{}).status;if(!v.date&&st!=='منتهية')return '';const t=v.date?('صدر الحكم'+(v.result?': '+v.result:'')):'الدرجة منتهية';return plain?t:' <span class="tag vmark">'+esc(t)+'</span>';}
function allSessions(){
  const out=[];
  for(const code in HEAR){for(const d of HEAR[code]){for(const s of (d.sessions||[])){out.push({code,s,d});}}}
  return out;
}
function optList(vals,cur){return vals.map(o=>`<option${o===cur?' selected':''}>${esc(o)}</option>`).join('');}
function hearOpts(field){const set=new Set();for(const c in HEAR)for(const d of HEAR[c]){const v=d.info&&d.info[field];if(v)set.add(v);}return [...set].sort();}
function caseRowsHtml(){if(caseFilter.cno==null)caseFilter.cno='';
  let list=data.cases; if(caseClient) list=list.filter(k=>caseHasClient(k,caseClient));
  const f=caseFilter, low=x=>srchNorm(x);
  list=filt(list).filter(k=>(!f.code||srchHas(k.code,f.code))&&(!f.file||srchHas(k.fileNo+' '+k.code,f.file))&&(!f.opp||srchHas(caseClientName(k)+' '+k.opponent+' '+(k.opponents||[]).map(o=>o.name).join(' '),f.opp))&&(!f.subj||srchHas(k.subject+' '+caseClientName(k),f.subj))&&(!f.status||k.status===f.status)&&(!f.cno||(HEAR[k.code]||[]).some(d=>srchHas(((d.info||{}).no||'')+' '+((d.info||{}).auto||''),f.cno))));
  const _sr=k=>k.status==='متداولة'?0:k.status==='منتهية'?2:1;const _t0=today();const _sk={};list.forEach(k=>{let nx='',ls='';(HEAR[k.code]||[]).forEach(d=>(d.sessions||[]).forEach(x=>{const dt=x.date||'';if(!dt)return;if(dt>=_t0){if(!nx||dt<nx)nx=dt;}else if(dt>ls)ls=dt;}));_sk[k.id]={nx,ls};});list=list.slice().sort((a,b)=>{const A=_sk[a.id],B=_sk[b.id];return _sr(a)-_sr(b)||(!!B.nx-!!A.nx)||(A.nx&&B.nx?A.nx.localeCompare(B.nx):0)||(B.ls||b.start||'').localeCompare(A.ls||a.start||'')||String(b.code).localeCompare(String(a.code),undefined,{numeric:true});});
  const rows=list.map((k,_i)=>{
    const degs=HEAR[k.code]||[];
    return `<tr><td><button class="sec ebtn" data-act="opencase" data-id="${esc(k.id)}" title="فتح">✎</button></td><td class="kno">${_i+1}</td><td class="cfile">${esc(k.fileNo||'—')}<div class="kcode">${esc(k.code)}</div></td><td class="kcl"><b>${esc(caseClientName(k))}</b>${(R0=>`${R0.c?` <span class="muted">(${esc(R0.c)})</span>`:''}<br><small><span class="muted">الخصم:</span> ${esc(k.opponent)}${R0.o?` <span class="muted">(${esc(R0.o)})</span>`:''}</small>`)(degRoles(k))}</td><td class="ccno">${caseNo3(k)}</td><td class="ksubj" title="${esc(k.subject)}"><div class="ksd">${esc(k.subject)}</div></td><td><span class="tag">${esc(k.status)}</span></td><td>${esc(k.start)}</td><td>${esc(k.end)}</td><td><button class="sec kdeg" data-act="opencase" data-id="${esc(k.id)}">${degs.length} درجة</button></td><td class="knext">${caseSesDecCell(k.code)}</td></tr>`;
  }).join('');
  return (rows||empty(11));
}
function casesView(){
  const fi=k=>`<input class="kf" data-k="${k}" value="${esc(caseFilter[k])}" placeholder="بحث" style="width:100%;padding:5px 8px;font-size:13px">`;
  const c=caseClient?clientMap[caseClient]:null;
  return `<div class="card"><div class="toolbar"><h2>${c?`قضايا الموكل — ${esc(clientCode(c))} ${esc(c.name)}`:`القضايا (${data.cases.length})`}</h2><div>${c?'<button class="sec" data-act="goback">✕ إغلاق</button> <button class="sec" data-act="allcases">كل القضايا</button> ':''}${canWrite&&db?`<button class="primary" data-act="newcase">+ إضافة قضية</button>`:''}</div></div>
  <div class="tablewrap"><table class="ktab"><thead><tr><th></th><th class="kno">م</th><th>رقم الملف / الكود</th><th>الموكل / الخصم</th><th>رقم القضية / الآلي</th><th>موضوع القضية</th><th>حالة القضية</th><th>تاريخ البدء</th><th>تاريخ الانتهاء</th><th>درجات التقاضي</th><th>الجلسة القادمة / القرار</th></tr>
  <tr><th></th><th></th><th>${fi('file')}</th><th>${fi('opp')}</th><th>${fi('cno')}</th><th>${fi('subj')}</th><th><select class="kf" data-k="status" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${optList(CASE_STATUS,caseFilter.status)}</select></th><th></th><th></th><th></th><th></th></tr></thead><tbody id="caseBody">${caseRowsHtml()}</tbody></table></div></div>`;
}
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('kf'))return;caseFilter[e.target.dataset.k]=e.target.value;const b=$('#caseBody');if(b)b.innerHTML=caseRowsHtml();});
document.addEventListener('change',e=>{if(!e.target.classList||!e.target.classList.contains('kf')||e.target.tagName!=='SELECT')return;caseFilter[e.target.dataset.k]=e.target.value;const b=$('#caseBody');if(b)b.innerHTML=caseRowsHtml();});

function nextCaseCode(clientId){
  const c=clientMap[clientId]; const num=String(clientCode(c||{})).replace(/\D/g,'')||'0';
  let m=0; data.cases.forEach(k=>{const p=String(k.code||'').split('-'); if(p[0]===num){const n=Number(p[1]);if(n>m)m=n;}});
  return num+'-'+(m+1);
}
function nextFileNo(){let m=0;data.cases.forEach(k=>{const n=Number(String(k.fileNo||'').replace(/\D/g,''));if(n>m)m=n;});return 'المكتب '+(m+1);}
const ro=()=>!(canWrite&&db);
let caseTab='details', openCaseId='';
function caseHeader(k){
  const c=clientMap[k.clientId]||{};
  return `<div class="kv" style="margin-bottom:12px"><div><span>الموكل: </span><b>${esc(c.name||'—')}</b>${coClientsHtml(k)}${degRoles(k).c?' <span class="muted">('+esc(degRoles(k).c)+')</span>':''} ${c.phone?`<span class="muted" dir="ltr">${esc(c.phone)}</span>`:''}</div><div><span>الخصم: </span>${esc(k.opponent||'')}${degRoles(k).o?' <span class="muted">('+esc(degRoles(k).o)+')</span>':''}${(k.opponents||[]).length?' + '+(k.opponents.length)+' آخرين':''}</div><div><span>رقم الملف: </span><b>${esc(k.fileNo||'')}</b></div><div><span>موضوع القضية: </span>${esc(k.subject||'')}</div><div><span>تاريخ البدء: </span>${esc(k.start||'')}</div><div><span>نوع القضية: </span>${esc(circTxt(((HEAR[k.code]||[])[0]||{}).info||{})||k.ctype||'')}</div><div><span>حالة القضية: </span><span class="tag">${esc(k.status||'')}</span></div><div><span>المحامي: </span>${esc(staffName(k.lawyerId))}</div></div>`;
}
function openCase(id,tabName){
  const k=data.cases.find(x=>x.id===id); if(!k){flash('القضية غير موجودة',true);return;}
  openCaseId=id; if(tabName) caseTab=tabName;
  const tabs=[['details','تفاصيل القضية'],['info','بيانات القضية والخصوم'],['parties','أطراف القضية'],['docs','المستندات'],['tasks','الإجراءات والمهام'],['exec','ملف التنفيذ'],['moves','حركة الملف']];
  $('#panel').innerHTML=`<div class="toolbar"><h2>القضية ${esc(k.code)} — ${esc(caseClientName(k))}${crTag(k).replace(/ <span class="oppn">.*$/,'')}</h2><div><button class="sec" data-act="copycase">نسخ بيانات القضية</button> <button class="sec" data-act="showcases" data-id="${esc(k.clientId)}">إلى قضايا الموكل</button> <button class="sec" data-act="close">إغلاق</button></div></div>
  ${caseHeader(k)}
  <div class="seg">${tabs.map(([v,l])=>`<button type="button" class="${caseTab===v?'on':''}" data-act="ctab" data-v="${v}">${l}</button>`).join('')}</div>
  <div id="casePane">${casePane(k)}</div>`;
  $('#overlay').classList.add('show');
}
function subTable(head,rows,cols){return `<div class="tablewrap"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${cols||head.length}" class="empty">لا توجد بيانات</td></tr>`}</tbody></table></div>`;}
function listDel(key,i){return ro()||!isAdmin?'':`<button class="del" data-act="clistdel" data-key="${key}" data-i="${i}">حذف</button>`;}
function staffOpts(sel){return `<option value="">اختر</option>`+data.staff.map(s=>`<option value="${esc(s.id)}"${s.id===sel?' selected':''}>${esc(staffFull(s))}</option>`).join('');}
function casePane(k){
  const t0=today();
  if(caseTab==='details'){
    const degs=degsNewest(HEAR[k.code]);
    const rows=degs.map(d=>{const i=d.info||{};return `<tr><td>${esc(i.level||'')}</td><td>${esc(degRoles(k,d).c)}</td><td>${esc(degRoles(k,d).o)}</td><td>${cnoH(i.no)}</td><td>${autoLink(i.auto)}</td><td>${esc(i.status||'')}</td><td>${esc(i.date||'')}</td><td>${esc(i.end||'')}</td><td>${d.verdict?`<span class="tag">${esc(d.verdict.result||'حكم')}</span>`:'—'}</td><td><button class="sec" data-act="hear" data-code="${esc(k.code)}" data-deg="${d.deg}">الجلسات (${(d.sessions||[]).length})</button></td></tr>`;}).join('');
    return subTable(['درجة التقاضي','صفة الموكل','صفة الخصم','رقم القضية','الرقم الآلي','حالة الدرجة','تاريخ البدء','تاريخ الانتهاء','الحكم','الجلسات'],rows)+(ro()?'':`<div style="margin-top:10px"><button class="primary" data-act="newdeg" data-code="${esc(k.code)}">+ إضافة درجة تقاضٍ</button></div>`);
  }
  if(caseTab==='info'){
    const opp=(k.opponents||[]).map((o,i)=>`<tr><td>${esc(o.cat)}</td><td>${esc(o.civil)}</td><td>${esc(o.name)}</td><td>${esc(o.role)}</td><td dir="ltr">${esc(o.phone)}</td><td>${esc(o.notes)}</td><td>${listDel('opponents',i)}</td></tr>`).join('');
    return `<form data-form="caseinfo"><fieldset${ro()?' disabled':''} style="display:block;border:0;padding:0;margin:0"><div class="grid2">
      <label>موضوع القضية *<input name="subject" required value="${esc(k.subject)}"></label>
      <label>تاريخ البدء *<input name="start" type="date" required value="${esc(k.start)}"></label>
      <label>تاريخ الانتهاء<input name="end" type="date" value="${esc(k.end)}"></label>
      <label>حالة القضية *<select name="status" required>${optList(CASE_STATUS,k.status).replace('>منتهية</option>',' value="منتهية">منتهية نهائياً</option>')}</select></label>
      <label>المحامي<select name="lawyerId">${staffOpts(k.lawyerId)}</select></label>
      <label>رقم الملف<input name="fileNo" value="${esc(k.fileNo)}"></label>
      <label>الخصم الرئيسي *<input name="opponent" required value="${esc(k.opponent)}"></label>
      <label>صفة الخصم${roleSel('role',k.role)}</label>
      <label class="wide">ملاحظات<textarea name="notes" rows="2">${esc(k.notes||'')}</textarea></label>
      <label class="wide">ملاحظة متابعة (من يتابع وماذا)<input name="follow" value="${esc(k.follow||'')}" placeholder="مثال: يتابع المندوب استلام الصيغة التنفيذية"></label>
    </div>${ro()?'':'<div style="margin-top:10px"><button class="primary" type="submit">حفظ بيانات القضية</button></div>'}</fieldset></form>
    <h3>الخصوم الآخرون</h3>${subTable(['التصنيف','الرقم المدني','الخصم','الصفة','الجوال','ملاحظات',''],opp)}
    ${ro()?'':`<form class="grid" data-form="clist" data-key="opponents"><label>التصنيف<select name="cat"><option>أفراد</option><option>شركة</option><option>جهة حكومية</option></select></label><label>الرقم المدني<input name="civil"></label><label>الخصم *<input name="name" required></label><label>الصفة<input name="role"></label><label>الجوال<input name="phone" dir="ltr"></label><label>ملاحظات<input name="notes"></label><button class="primary" type="submit">إضافة خصم</button></form>`}`;
  }
  if(caseTab==='parties'){
    const rows=(k.parties||[]).map((p,i)=>`<tr><td>${esc(p.type)}</td><td>${esc(staffName(p.staffId))}</td><td>${esc(p.start)}</td><td>${esc(p.end)}</td><td>${listDel('parties',i)}</td></tr>`).join('');
    return subTable(['نوع الأفراد','الاسم','تاريخ البدء','تاريخ الانتهاء',''],rows)+(ro()?'':`<form class="grid" data-form="clist" data-key="parties" style="margin-top:10px"><label>نوع الأفراد<select name="type">${optList(PARTY_ROLES)}</select></label><label>الاسم *<select name="staffId" required>${staffOpts('')}</select></label><label>تاريخ البدء<input name="start" type="date" value="${t0}"></label><label>تاريخ الانتهاء<input name="end" type="date"></label><button class="primary" type="submit">إضافة</button></form>`);
  }
  if(caseTab==='docs'){
    const rows=(k.docs||[]).map((d,i)=>`<tr><td>${esc(d.name)}</td><td>${esc(d.type)}</td><td>${esc(d.date)}</td><td class="${d.expiry&&d.expiry<t0?'overdue':''}">${esc(d.expiry)}</td><td>${esc(d.level)}</td><td>${esc(d.belongs)}</td><td>${esc(d.pages)}</td><td>${esc(d.place)}</td><td>${listDel('docs',i)}</td></tr>`).join('');
    return subTable(['اسم المستند','نوع المستند','التاريخ','تاريخ الانتهاء','درجة التقاضي','يعود المستند إلى','عدد الصفحات','مكان الحفظ',''],rows)+(ro()?'':`<form class="grid" data-form="clist" data-key="docs" style="margin-top:10px"><label>اسم المستند *<input name="name" required></label><label>نوع المستند<select name="type">${optList(DOC_TYPES)}</select></label><label>التاريخ<input name="date" type="date"></label><label>تاريخ الانتهاء<input name="expiry" type="date"></label><label>درجة التقاضي<select name="level"><option value="">—</option>${optList((HEAR[k.code]||[]).map(d=>(d.info||{}).level).filter(Boolean))}</select></label><label>يعود المستند إلى<select name="belongs"><option>الموكل</option><option>الخصم</option><option>المحكمة</option><option>المكتب</option></select></label><label>عدد الصفحات<input name="pages" type="number" min="0"></label><label>مكان الحفظ<input name="place" placeholder="ملف ورقي / مجلد على الجهاز"></label><button class="primary" type="submit">إضافة مستند</button></form><div class="muted" style="margin-top:6px">يُسجَّل هنا بيان المستند فقط، والملف نفسه يبقى في مجلد المكتب.</div>`);
  }
  if(caseTab==='tasks'){
    const list=data.tasks.filter(t=>t.caseId===k.id);
    const rows=list.map((t,i)=>taskRowHtml(t,true,i+1)).join('');
    return taskTableHead(true,rows)+(ro()?'':`<div style="margin-top:10px"><button class="primary" data-act="newtask" data-case="${esc(k.id)}">+ إضافة إجراء لهذه القضية</button></div>`);
  }
  if(caseTab==='exec'){
    const rows=(k.exec||[]).map((x,i)=>`<tr><td>${esc(x.type)}</td><td>${esc(x.req)}</td><td>${esc(x.end)}</td><td>${esc(x.place)}</td><td>${esc(x.belongs)}</td><td>${esc(x.notes)}</td><td>${listDel('exec',i)}</td></tr>`).join('');
    return subTable(['نوع التنفيذ','تاريخ الطلب','تاريخ الانتهاء','مكان التنفيذ','يعود إلى','ملاحظات',''],rows)+(ro()?'':`<form class="grid" data-form="clist" data-key="exec" style="margin-top:10px"><label>نوع التنفيذ *<select name="type" required>${optList(EXEC_TYPES)}</select></label><label>تاريخ الطلب *<input name="req" type="date" required></label><label>تاريخ الانتهاء<input name="end" type="date"></label><label>مكان التنفيذ<input name="place" placeholder="إدارة التنفيذ - ..."></label><label>يعود إلى<select name="belongs"><option>الموكل</option><option>الخصم</option></select></label><label>ملاحظات<input name="notes"></label><button class="primary" type="submit">إضافة</button></form>`);
  }
  if(caseTab==='moves'){
    const mv=k.moves||[];
    const rows=mv.map((m,i)=>`<tr><td>${esc(staffName(m.staffId))}</td><td>${esc(m.start)}</td><td>${esc(m.end)}</td><td>${esc(m.notes)}</td><td>${m.end?'<span class="tag">سُلِّم</span>':m.staffId==='office'?'<span class="tag">في المكتب</span>':'<span class="tag" style="background:#e3f6ea;color:var(--green)">لديه الآن</span>'}</td><td>${listDel('moves',i)}</td></tr>`).join('');
    const cur=mv.find(m=>!m.end);
    return `<div class="muted" style="margin-bottom:8px">${cur?`الملف الآن لدى: <b>${esc(staffName(cur.staffId))}</b> منذ ${esc(cur.start)}`:'لم تُسجَّل حركة للملف بعد، فهو لدى المكتب.'}</div>`+subTable(['الاسم','تاريخ الاستلام','تاريخ التسليم','ملاحظات','الحالة',''],rows)+(ro()?'':`<form class="grid" data-form="move" style="margin-top:10px"><label>تسليم الملف إلى *<select name="staffId" required>${staffOpts('').replace('</option>','</option><option value="office">لدى المكتب</option>')}</select></label><label>التاريخ<input name="start" type="date" value="${t0}"></label><label class="wide">ملاحظات<input name="notes"></label><button class="primary" type="submit">تسجيل استلام</button></form>`);
  }
  return '';
}
// قراءة أحدث نسخة من القاعدة قبل تعديل القوائم الداخلية حتى لا يمحو مستخدمٌ تعديل غيره
async function getFresh(col,id,fallback){try{if(db){const sn=await db.collection(col).doc(id).get();if(sn.exists)return JSON.parse(JSON.stringify(sn.data()));}}catch(e){}return JSON.parse(JSON.stringify(fallback||{}));}
const sameItem=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function saveCase(k,patch,meta){
  const m=meta||{by:myId||'',at:kwNow()};
  if(typeof patch==='function'){return withLock('cases',async()=>{const cur=await getFresh('cases',k.id,live.cases[k.id]||k);const next=patch(cur);if(next===false){flash('تغيّرت البيانات، أعد المحاولة',true);return false;}return write('cases',k.id,Object.assign(next,m));});}
  const obj=Object.assign({},live.cases[k.id]||k,patch,m);
  return write('cases',k.id,obj);
}
const curCase=()=>data.cases.find(x=>x.id===openCaseId);
ACT_H.opencase=t=>{caseTab='details';openCase(t.dataset.id);};
ACT_H.ctab=t=>{caseTab=t.dataset.v;const k=curCase();if(k)openCase(k.id);};
ACT_H.clistdel=async t=>{if(!isAdmin){flash('الحذف للمدير فقط',true);return;}if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}const k=curCase();const key=t.dataset.key;const item=(k[key]||[])[Number(t.dataset.i)];if(await saveCase(k,cur=>{const arr=cur[key]||[];const ix=arr.findIndex(x=>sameItem(x,item));if(ix<0)return false;arr.splice(ix,1);cur[key]=arr;return cur;}))setTimeout(()=>openCase(k.id),350);};
ACT_H.copycase=()=>{const k=curCase();if(!k)return;const degs=HEAR[k.code]||[];const txt=[`القضية ${k.code} — ${k.fileNo||''}`,`الموكل: ${caseClientName(k)+crTxt(k)}`,`الخصم: ${k.opponent||''} (${degRoles(k).o})`,`الموضوع: ${k.subject||''}`,`الحالة: ${k.status||''} — البدء: ${k.start||''}`,...degs.map(d=>{const i=d.info||{};const last=(d.sessions||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0];return `- ${i.level||''}: ${i.court||''} — رقم ${cnoT(i.no)} — آلي ${i.auto||''} — ${i.status||''}${last?` — آخر جلسة ${last.date}: ${last.decision}`:''}${d.verdict?` — الحكم: ${d.verdict.result} ${d.verdict.text||''}`:''}`;})].join('\n');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash('تم نسخ بيانات القضية'),()=>flash('تعذر النسخ',true));};
ACT_H.newcase=()=>{
  const cid=caseClient||'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>بيانات القضية — قضية جديدة</h2><button class="sec" data-act="close">إغلاق</button></div>
  <form data-form="newcase"><div class="grid2">
   <label>الموكل *<select name="clientId" required><option value="">اختر</option>${data.clients.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')).map(c=>`<option value="${esc(c.id)}"${c.id===cid?' selected':''}>${esc(c.name)} — ${esc(clientCode(c))}</option>`).join('')}</select></label>
   <label>موضوع القضية *<input name="subject" required></label>
   <label>تاريخ البدء *<input name="start" type="date" required value="${today()}"></label>
   <label>حالة القضية *<select name="status" required>${optList(CASE_STATUS,'متداولة')}</select></label>
   <label>المحامي *<select name="lawyerId" required>${staffOpts(data.staff.some(x=>x.id==='emp-1000')?'emp-1000':'')}</select></label>
   <label>رقم الملف<input name="fileNo" value="${esc(nextFileNo())}"></label>
   <label>الخصم *<input name="opponent" required></label>
   <label>صفة الخصم${roleSel('role','')}</label>
   <label class="wide">ملاحظات<textarea name="notes" rows="2"></textarea></label>
  </div>
  <h3>تفاصيل القضية (درجة التقاضي الأولى) — اختياري</h3>
  ${degFields({})}
  <div style="margin-top:12px"><button class="primary" type="submit">حفظ القضية</button></div></form>`;
  $('#overlay').classList.add('show');
};
ACT_H.addcasefor=t=>{caseClient=t.dataset.id;ACT_H.newcase();};
function degFields(i){
  const lv=['المحكمة الكلية','محكمة الاستئناف','محكمة التمييز','النيابة العامة','الشؤون','إدارة الخبراء','إدارة التنفيذ'];
  const levels=[...new Set([...lv,...hearOpts('level')])];
  const courts=hearOpts('court'), types=hearOpts('type').map(x=>x.split(' / ')[0]);
  return `<div class="grid2">
   <label>درجة التقاضي<select name="d_level"><option value="">اختر</option>${optList(levels,i.level)}</select></label>
   <label>تاريخ الدرجة<input name="d_date" type="date" value="${esc(i.date||'')}"></label>
   <label>نوع القضية<input name="d_type" list="dl_types" value="${esc(i.type||'')}"></label>
   <label>رقم الدائرة<input name="d_circuit" value="${esc(i.circuit||'')}"></label>
   <label>حالة الدرجة<select name="d_status">${optList(DEG_STATUS,i.status||'متداولة')}</select></label>
   <label>اسم المحكمة<input name="d_court" list="dl_courts" value="${esc(i.court||'')}"></label>
   <label>صفة الموكل${roleSel('d_clientRole',i.clientRole||OPP_ROLE[i.oppRole||((caseOfCode(window.__degCode)||{}).role)]||'')}</label>
   <label>صفة الخصم${roleSel('d_oppRole',i.oppRole||((caseOfCode(window.__degCode)||{}).role)||'')}</label>
   ${noField(i.no)}
   <label>الرقم الآلي<input name="d_auto" value="${esc(i.auto||'')}"></label>
   <label>الدور<input name="d_floor" value="${esc((i.hall||'').split(' / ')[1]||'')}"></label>
   <label>القاعة<input name="d_hall" value="${esc((i.hall||'').split(' / ')[0]||'')}"></label>
   <label>تاريخ الانتهاء<input name="d_end" type="date" value="${esc(i.end||'')}"></label>
  </div><datalist id="dl_courts">${courts.map(c=>`<option value="${esc(c)}">`).join('')}</datalist><datalist id="dl_types">${[...new Set(types)].map(c=>`<option value="${esc(c)}">`).join('')}</datalist>`;
}
function cnoParse(v){const s=String(v==null?'':v).trim();const m=s.match(/^(\d+)\s*[-\/]\s*(\d+)$/);if(!m)return null;const isY=x=>x.length===4&&+x>=1990&&+x<=2100;let n=m[1],y=m[2];if(isY(n)&&!isY(y)){n=m[2];y=m[1];}else if(!isY(y))return null;return {n,y};}
function cnoT(v){const _m=String(v==null?'':v).trim().split(/\s+و\s+/);if(_m.length>1&&_m.every(x=>cnoParse(x)))return _m.map(x=>cnoT(x)).join(' و ');const p=cnoParse(v);return p?'\u200F'+p.n+' - '+p.y:String(v==null?'':v);}
function noOk(v){const s=String(v==null?'':v).trim();return !!s&&!/^[-\u2013\u2014\/\s]+$/.test(s);}
function noUnit(no){return `<span class="nwu">${noOk(no)?'رقم\u00A0'+cnoH(no):'<span class="miss">بلا رقم قضية</span>'}</span>`;}
function autoUnit(a){return `<span class="nwu">${noOk(a)?'آلي\u00A0'+autoLink(a):'<span class="miss">بلا رقم آلي</span>'}</span>`;}
function numLine(i){i=i||{};return `<span class="numln">${noUnit(i.no)} <span class="nwu"><span class="nsep">—</span>\u00A0${autoUnit(i.auto)}</span></span>`;}
function typeTxt(t){return String(t||'').replace(/\s*\/\s*[-\u2013\u2014]?\s*$/,'').trim();}
function cnoH(v){const _m=String(v==null?'':v).trim().split(/\s+و\s+/);if(_m.length>1&&_m.every(x=>cnoParse(x)))return _m.map(x=>cnoH(x)).join(' و ');const p=cnoParse(v);return p?'<span class="cno" dir="rtl">'+p.n+' - '+p.y+'</span>':esc(v==null?'':v);}
function noField(no){no=String(no||'').trim();const _p=cnoParse(no);const m=_p?[no,_p.n,_p.y]:null;const cy=Number(today().slice(0,4));if(!no||m)return `<label>رقم القضية<input name="d_no_n" inputmode="numeric" pattern="[0-9]*" value="${esc(m?m[1]:'')}"></label><label>سنة القضية<input name="d_no_y" type="number" inputmode="numeric" min="1990" max="${cy+1}" value="${esc(m?m[2]:String(cy))}"></label>`;return `<label>رقم القضية (صيغة قديمة)<input name="d_no" value="${esc(no)}"></label>`;}
function degFromForm(v){
  const hall=[v.d_hall,v.d_floor].filter(Boolean).join(' / ');
  return {level:v.d_level||'',date:v.d_date||'',type:v.d_type||'',circuit:v.d_circuit||'',status:v.d_status||'',court:v.d_court||'',clientRole:v.d_clientRole||'',oppRole:v.d_oppRole||'',no:v.d_no||'',auto:v.d_auto||'',hall,end:v.d_end||''};
}
function degDocId(code,n){return 'deg-'+code+'-'+n;}
async function saveDeg(code,n,patch){return withLock('degrees',async()=>{
  const base0=(HEAR_FILE||[]).find(d=>d.case===code&&d.deg===n)||(HEAR[code]||[]).find(d=>d.deg===n)||{case:code,deg:n,info:{},sessions:[],verdict:null};
  const cur=await getFresh('degrees',degDocId(code,n),(HEAR[code]||[]).find(d=>d.deg===n)||base0);
  if(typeof patch==='function'){patch=patch(cur);if(patch===false){flash('تغيّرت الجلسات، أعد المحاولة',true);return false;}}
  const obj=Object.assign({},cur,patch,{case:code,deg:n,by:myId||'',at:kwNow()});
  return write('degrees',degDocId(code,n),JSON.parse(JSON.stringify(obj)));
});
}
FORM_H.newcase=async(f,v,meta)=>{
  if(v.d_level&&!dupOk(v.clientId,v.d_court,v.d_no,'',0))return;
  const id=uid(); const cnum=String(clientCode(clientMap[v.clientId]||{})).replace(/\D/g,'')||'0'; const lm=Number(nextCaseCode(v.clientId).split('-')[1])-1; const code=cnum+'-'+(await allocNo('case-'+cnum,lm));
  if(!v.fileNo||v.fileNo===nextFileNo()){v.fileNo='المكتب '+(await allocNo('file',Number(nextFileNo().replace(/\D/g,''))-1));}
  const obj=Object.assign({id,clientId:v.clientId,code,fileNo:v.fileNo,opponent:v.opponent.trim(),role:v.role,subject:v.subject.trim(),status:v.status,start:v.start,end:'',lawyerId:v.lawyerId,notes:v.notes,parties:v.lawyerId?[{type:'محامي',staffId:v.lawyerId,start:v.start,end:''}]:[]},meta);
  if(!(await write('cases',id,obj)))return;
  if(v.d_level){await saveDeg(code,1,{info:degFromForm(v),sessions:[],verdict:null});}
  flash('تم حفظ القضية '+code); caseTab='details'; setTimeout(()=>openCase(id),400);
};
FORM_H.caseinfo=async(f,v,meta)=>{const k=curCase();if(await saveCase(k,{subject:v.subject.trim(),start:v.start,end:v.end,status:v.status,lawyerId:v.lawyerId,fileNo:v.fileNo,opponent:v.opponent,role:v.role,notes:v.notes,follow:(v.follow||'').trim()},meta)){flash('تم الحفظ');setTimeout(()=>openCase(k.id),350);}};
FORM_H.clist=async(f,v,meta)=>{const k=curCase();const key=f.dataset.key;if(await saveCase(k,cur=>{cur[key]=(cur[key]||[]).concat([v]);return cur;},meta)){flash('تمت الإضافة');setTimeout(()=>openCase(k.id),350);}};
FORM_H.move=async(f,v,meta)=>{const k=curCase();if(await saveCase(k,cur=>{const mv=(cur.moves||[]).map(m=>m.end?m:Object.assign({},m,{end:v.start||today()}));mv.push({staffId:v.staffId,start:v.start||today(),end:'',notes:v.notes});cur.moves=mv;return cur;},meta)){flash(v.staffId==='office'?'أُعيد الملف إلى المكتب':'تم تسجيل الاستلام');setTimeout(()=>openCase(k.id),350);}};
ACT_H.newdeg=t=>{window.__degCode=t.dataset.code;
  const code=t.dataset.code; const n=Math.max(0,...(HEAR[code]||[]).map(d=>d.deg||0))+1;
  $('#panel').innerHTML=`<div class="toolbar"><h2>درجة تقاضٍ جديدة — ${esc(code)}</h2><button class="sec" data-act="backcase">رجوع للقضية</button></div><form data-form="deg" data-code="${esc(code)}" data-n="${n}">${degFields({status:'متداولة',date:today(),auto:crrAuto(code)})}${crrAuto(code)?'<div class="muted" style="margin-top:6px">الرقم الآلي منقول من الدرجة السابقة لأنه لا يتغير بين الدرجات. غيّره فقط إن أُحيلت القضية إلى دائرة أخرى.</div>':''}<div style="margin-top:12px"><button class="primary" type="submit">حفظ الدرجة</button></div></form>`;
};
ACT_H.editdeg=t=>{
  window.__degCode=t.dataset.code;const code=t.dataset.code,n=Number(t.dataset.deg); const d=(HEAR[code]||[]).find(x=>x.deg===n)||{info:{}};
  $('#panel').innerHTML=`<div class="toolbar"><h2>تعديل درجة التقاضي — ${esc(code)}</h2><button class="sec" data-act="hear" data-code="${esc(code)}" data-deg="${n}">رجوع</button></div><form data-form="deg" data-code="${esc(code)}" data-n="${n}">${degFields(d.info||{})}<div style="margin-top:12px"><button class="primary" type="submit">حفظ</button></div></form>`;
};
ACT_H.backcase=()=>{const k=curCase();if(k)openCase(k.id,'details');};
FORM_H.deg=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.n);{const k0=caseOfCode(code);if(k0&&!dupOk(k0.clientId,v.d_court,v.d_no,code,n))return;}if(await saveDeg(code,n,{info:degFromForm(v)})){flash('تم حفظ الدرجة');setTimeout(()=>showHear(code,n),400);askCloseCase(code);}};


// ===== حذف ذاتي خلال ساعتين =====
const SD_MS=2*3600*1000;
function sdOn(){return !isAdmin&&!ro()&&!!(AUTH.profile&&AUTH.profile.self_delete_2h);}
function sdLeft(at){const t=Date.parse(at||'');return isNaN(t)?0:t+SD_MS-Date.now();}
function sdMine(by,at){return sdOn()&&!!myId&&by===myId&&sdLeft(at)>0;}
function sdBtn(act,attrs,label,at){const exp=Date.parse(at)+SD_MS;const m=Math.max(1,Math.ceil(sdLeft(at)/60000));return `<button class="del sdbtn" data-act="${act}" ${attrs} data-exp="${exp}" title="يختفي بعد ${m} دقيقة">${label}</button>`;}
function sdSesBtn(code,d,s){if(!sdOn())return '';const a=`data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-ix="${s.ix}"`;
 if(s.sid&&sdMine(s.cby,s.cat))return sdBtn('sdses',a,'حذف',s.cat);
 if(String(s.decision||'').trim()&&sdMine(s.decBy,s.decAt))return sdBtn('sddec',a,'حذف القرار',s.decAt);return '';}
function sdVerdBtn(code,d){const v=d&&d.verdict;if(!v||!sdMine(v.vby,v.vat))return '';return ' '+sdBtn('sdverd',`data-code="${esc(code)}" data-deg="${d.deg}"`,'حذف الحكم',v.vat);}
const SD_FAIL='لم يُحذف: الحذف متاح لما أضفته أنت خلال ساعتين فقط';
function sdDeg(code,n){return (HEAR[code]||[]).find(x=>x.deg===n);}
ACT_H.sdses=async t=>{const code=t.dataset.code,n=Number(t.dataset.deg),sid=t.dataset.sid;const d=sdDeg(code,n);const s0=d&&(d.sessions||[]).find(x=>x.sid===sid);
 if(!s0||!sdMine(s0.cby,s0.cat)){flash(SD_FAIL,true);showHear(code,n);return;}
 if(!confirm('حذف الجلسة '+s0.date+(s0.decision?' — '+s0.decision:'')+'؟'))return;let gone=null;
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).slice();const ix=arr.findIndex(x=>x.sid===sid);if(ix<0)return false;gone=arr[ix];arr.splice(ix,1);return {sessions:arr};});
 if(ok){logAudit('حذف جلسة','degrees',degDocId(code,n),d,{details:'حذف جلسة '+[gone.date,gone.time,gone.type,gone.decision].filter(Boolean).join(' — ')});flash('حُذفت الجلسة');}else flash(SD_FAIL,true);
 setTimeout(()=>showHear(code,n),400);};
ACT_H.sddec=async t=>{const code=t.dataset.code,n=Number(t.dataset.deg);const d=sdDeg(code,n);const arr0=(d&&d.sessions)||[];const s0=arr0[findSesIx(arr0,t.dataset.sid,t.dataset.ix)];
 if(!s0||!sdMine(s0.decBy,s0.decAt)){flash(SD_FAIL,true);showHear(code,n);return;}
 if(!confirm('حذف القرار «'+s0.decision+'» من جلسة '+s0.date+'؟'))return;let old='';
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const i=t.dataset.sid?arr.findIndex(x=>x.sid===t.dataset.sid):arr.findIndex(x=>x.date===s0.date&&String(x.time||'')===String(s0.time||'')&&x.decision===s0.decision);if(i<0||!arr[i])return false;old=arr[i].decision;arr[i].decision='';delete arr[i].decBy;delete arr[i].decAt;return {sessions:arr};});
 if(ok){logAudit('حذف قرار','degrees',degDocId(code,n),d,{details:'حذف قرار جلسة '+s0.date+': '+old});flash('حُذف القرار');}else flash(SD_FAIL,true);
 setTimeout(()=>showHear(code,n),400);};
ACT_H.sdverd=async t=>{const code=t.dataset.code,n=Number(t.dataset.deg);const d=sdDeg(code,n);const v=d&&d.verdict;
 if(!v||!sdMine(v.vby,v.vat)){flash(SD_FAIL,true);showHear(code,n);return;}
 if(!confirm('حذف الحكم ('+(v.date||'')+' — '+(v.result||'')+')؟'))return;
 const ok=await saveDeg(code,n,cur=>{const info=Object.assign({},cur.info||{});const p=(cur.verdict||{}).vprev;if(p&&typeof p==='object'){info.status=p.status||'';info.end=p.end||'';}return {verdict:null,info};});
 if(!ok){flash(SD_FAIL,true);setTimeout(()=>showHear(code,n),400);return;}
 logAudit('حذف حكم','degrees',degDocId(code,n),d,{details:'حذف حكم '+[v.date,v.result,v.text].filter(Boolean).join(' — ')});flash('حُذف الحكم');
 const k=caseOfCode(code);if(k&&k.status==='منتهية'&&k.end===v.date&&confirm('أُغلقت القضية '+code+' بعد هذا الحكم. هل تعيدها «متداولة»؟')){if(await saveCase(k,cur=>{cur.status='متداولة';cur.end='';return cur;}))flash('أُعيدت القضية متداولة');}
 setTimeout(()=>showHear(code,n),400);};
function sdVStamp(d,nv){const ov=d&&d.verdict;if(!ov)return Object.assign(nv,{vby:myId||'',vat:kwNow(),vprev:{status:(d&&d.info||{}).status||'',end:(d&&d.info||{}).end||''}});if(ov.vby===myId&&ov.vat)return Object.assign(nv,{vby:ov.vby,vat:ov.vat},ov.vprev?{vprev:ov.vprev}:{});return nv;}
setInterval(()=>{const now=Date.now();document.querySelectorAll('.sdbtn').forEach(b=>{if(Number(b.dataset.exp)<=now)b.remove();});},30000);

ACT_H.hear=t=>showHear(t.dataset.code,t.dataset.deg?Number(t.dataset.deg):null);
function showHear(code,onlyDeg){
  const k=caseOfCode(code); if(k) openCaseId=k.id;
  const degs=degsNewest(HEAR[code]).filter(d=>onlyDeg==null||d.deg===onlyDeg);
  const body=degs.map(d=>{const i=d.info||{};
    const ses=(d.sessions||[]).map((s,ix)=>Object.assign({ix},s)).sort((a,b)=>sesKey(b).localeCompare(sesKey(a))).map(s=>`<tr><td>${esc(s.date)}</td><td>${esc(fmtTime(s.time))}</td><td>${whoH((s))}</td><td>${esc(s.type)}</td><td>${esc(s.decision)}</td><td>${esc(s.notes||'')}</td><td>${noteBtn(code,d,(d.sessions||[])[s.ix]||s)} ${waBtn(code,s,d)} ${ro()||s.date>today()||(d.info||{}).status==='منتهية'?'':`<button class="sec" data-act="roll" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}" data-time="${esc(fmtTime(s.time))}">ترحيل</button>`} ${sesEditBtn(code,d,s)} ${ro()||!isAdmin?sdSesBtn(code,d,s):`<button class="del" data-act="sesdel" data-code="${esc(code)}" data-deg="${d.deg}" data-ix="${s.ix}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}">حذف</button>`}</td></tr>`).join('')||empty(7);
    return `<div class="deg"><div class="toolbar"><h3 style="margin:0">${esc(i.level||('درجة '+d.deg))}</h3>${ro()?'':`<div><button class="sec" data-act="editdeg" data-code="${esc(code)}" data-deg="${d.deg}">تعديل الدرجة</button>${crrBtn(code,d)} <span class="reqwrap"><button class="sec" data-act="reqmenu" data-code="${esc(code)}" data-deg="${d.deg}">طلب جديد ▾</button></span> <button class="sec" data-act="verdict" data-code="${esc(code)}" data-deg="${d.deg}">${d.verdict?'تعديل الحكم':'تسجيل الحكم'}</button></div>`}</div>
    <div class="kv"><div><span>المحكمة: </span>${esc(i.court||'')}</div><div><span>صفة الموكل: </span>${esc(degRoles(k,d).c)}</div><div><span>صفة الخصم: </span>${esc(degRoles(k,d).o)}</div><div><span>نوع القضية: </span>${esc(circTxt(i))}</div><div><span>رقم القضية: </span>${cnoH(i.no)}</div><div><span>الرقم الآلي: </span>${autoLink(i.auto)}</div><div><span>الدور / القاعة: </span>${esc(i.hall||'')}</div><div><span>الحالة: </span>${esc(i.status||'')}</div><div><span>تاريخ الدرجة: </span>${esc(i.date||'')}</div><div><span>الانتهاء: </span>${esc(i.end||'')}</div></div>
    ${d.verdict?`<div class="verdict"><b>الحكم (${esc(d.verdict.date)}) — ${esc(d.verdict.result)}:</b> ${esc(d.verdict.text)}${sdVerdBtn(code,d)}</div>`:''}${noApRec(code,effVerdictDeg(d))}${crrRec(code,d)}
    <div class="tablewrap"><table><thead><tr><th>تاريخ الجلسة</th><th>الوقت</th><th>الحضور</th><th>نوع الجلسة</th><th>القرار</th><th>ملاحظات</th><th></th></tr></thead><tbody>${ses}</tbody></table></div>
    ${ro()?'':`<form class="grid" data-form="ses" data-code="${esc(code)}" data-deg="${d.deg}" style="margin-top:10px"><label>تاريخ الجلسة *<input name="date" type="date" required></label><label>الوقت${timeSel('09:00 AM')}</label><label>الحضور من قبل *<select name="who" required><option value="">اختر</option>${data.staff.map(s=>`<option>${esc(staffFull(s))}</option>`).join('')}</select></label><label>نوع الجلسة<select name="type">${optList(SES_TYPES)}</select></label><label>القرار<input name="decision"></label><label>ملاحظات<input name="notes"></label><button class="primary" type="submit">إضافة جلسة</button></form>`}</div>`;}).join('')||'<div class="empty">لا توجد درجات تقاضٍ مسجلة لهذه القضية.</div>';
  $('#panel').innerHTML=`<div class="toolbar"><h2>الجلسات — القضية ${esc(code)}${k?' — '+esc(caseClientName(k))+crTxt(k,degs[0]):''}</h2><div>${k?`<button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح القضية</button> `:''}${isAdmin&&!ro()?`<button class="sec" data-act="undolast" data-code="${esc(code)}">↶ تراجع عن آخر تعديل</button> `:''}<button class="sec" data-act="close">إغلاق</button></div></div>${k?`<div class="muted" style="margin-bottom:10px">${esc(k.subject)} — الخصم: ${esc(k.opponent)}${(R0=>R0.o?' ('+esc(R0.o)+')':'')(degRoles(k,degs[0]))}</div>`:''}${k&&k.follow?`<div style="margin-bottom:10px">🔔 <b>متابعة:</b> ${esc(k.follow)}</div>`:''}${body}`;
  $('#overlay').classList.add('show');
}
FORM_H.ses=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const nw={cby:myId||'',cat:kwNow(),sid:uid(),date:v.date,time:fmtTime(v.time),who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:v.decision,notes:v.notes};let clash=false;const ok=await saveDeg(code,n,cur=>{if(sesClash(cur.sessions||[],-1,v.date,v.type)){clash=true;return false;}return {sessions:(cur.sessions||[]).concat([nw])};});if(clash){flash('توجد جلسة بنفس التاريخ والنوع في هذه الدرجة، لم تُضف الجلسة',true);return;}if(ok){flash('تمت إضافة الجلسة');setTimeout(()=>showHear(code,n),400);}};
ACT_H.sesdel=async t=>{if(!isAdmin){flash('الحذف للمدير فقط',true);return;}if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n);const target=t.dataset.sid?null:(d.sessions||[])[Number(t.dataset.ix)];if(await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).slice();const ix=t.dataset.sid?arr.findIndex(s=>s.sid===t.dataset.sid):arr.findIndex(s=>sameItem(s,target));if(ix<0)return false;arr.splice(ix,1);return {sessions:arr};}))setTimeout(()=>showHear(code,n),400);};
ACT_H.verdict=t=>{const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n)||{};const vv=d.verdict||{};
  $('#panel').innerHTML=`<div class="toolbar"><h2>الحكم — ${esc(code)} — ${esc((d.info||{}).level||'')}</h2><button class="sec" data-act="hear" data-code="${esc(code)}" data-deg="${n}">رجوع</button></div><form class="grid" data-form="verdict" data-code="${esc(code)}" data-deg="${n}"><label>تاريخ الحكم *<input name="date" type="date" required value="${esc(vv.date||today())}"></label><label>النتيجة<select name="result">${optList(['لصالحنا','ضدنا','لصالحنا جزئياً','شطب','وقف','أخرى'],vv.result)}</select></label><label class="wide">منطوق الحكم<textarea name="text" rows="4">${esc(vv.text||'')}</textarea></label><label>إنهاء الدرجة<select name="close"><option value="1">نعم، اجعل حالة الدرجة «منتهية»</option><option value="">لا</option></select></label><button class="primary" type="submit">حفظ الحكم</button></form>`;};
FORM_H.verdict=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n)||{info:{}};if(!verdictOk(d,v))return;const info=Object.assign({},d.info||{});if(v.close){info.status='منتهية';info.end=info.end||v.date;}if(await saveDeg(code,n,{verdict:sdVStamp(d,{date:v.date,result:v.result,text:v.text}),info})){flash('تم حفظ الحكم');setTimeout(()=>showHear(code,n),400);if(info.status==='منتهية')askCloseCase(code);}};

function hearView(){
  if(!hearLoaded) return `<div class="card"><div class="empty">جارٍ تحميل الجلسات...</div></div>`;
  const t0=today();
  const list=allSessions();
  const up=list.filter(x=>(x.s.date||'')>=t0).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s)));
  const todayN=up.filter(x=>x.s.date===t0).length;
  const rowsOf=arr=>arr.map(x=>{const k=caseOfCode(x.code);const info=x.d.info||{};return `<tr><td>${esc(x.s.date)}${x.s.date===t0?' <span class="tag">اليوم</span>':''}</td><td>${esc(fmtTime(x.s.time))}</td><td>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}${endMark(x.d)}</td><td><button class="sec" data-act="hear" data-code="${esc(x.code)}" data-deg="${x.d.deg}">${esc(x.code)}</button></td><td>${esc(info.court||'')}${info.hall?` <span class="muted">(${esc(info.hall)})</span>`:''}</td><td>${cnoH(info.no)}</td><td>${autoLink(info.auto)}</td><td>${esc(x.s.type)}</td><td>${whoH((x.s))}</td>${sesDecTd(x)}<td>${waBtn(x.code,x.s,x.d)}</td></tr>`;}).join('')||empty(11);
  const head='<thead><tr><th>التاريخ</th><th>الوقت</th><th>الموكل</th><th>القضية</th><th>المحكمة</th><th>رقم القضية</th><th>الرقم الآلي</th><th>النوع</th><th>الحضور</th><th>القرار</th><th></th></tr></thead>';
  let main,past='';
  if(q){
    const qq=srchNorm(q);
    const hit=x=>{const k=caseOfCode(x.code);return srchHasN(srchNorm(JSON.stringify(x)+' '+(k?caseClientName(k)+' '+(k.opponent||'')+' '+(k.fileNo||''):'')),qq);};
    const upF=up.filter(hit);
    const pF=list.filter(x=>!((x.s.date||'')>=t0)&&hit(x)).sort((a,b)=>sesKey(b.s).localeCompare(sesKey(a.s)));
    main=`<div class="card hearMainCard"><h2>الجلسات الحالية والقادمة — نتائج البحث (${upF.length})</h2><div class="tablewrap"><table>${head}<tbody>${rowsOf(upF)}</tbody></table></div></div>`;
    past=`<div class="card"><h2>الجلسات السابقة — نتائج البحث (${pF.length})</h2>${pF.length>300?'<div class="muted" style="margin-bottom:8px">تظهر أحدث 300 جلسة؛ ضيّق البحث لرؤية الأقدم.</div>':''}<div class="tablewrap"><table>${head}<tbody>${rowsOf(pF.slice(0,300))}</tbody></table></div></div>`;
  }else{
    main=`<div class="card hearMainCard"><h2>الجلسات الحالية والقادمة (${up.length})</h2><div class="tablewrap"><table>${head}<tbody>${rowsOf(up)}</tbody></table></div></div>`;
  }
  return `<div class="card noprint" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>رول ${esc(wday(nextWorkDay()))} ${esc(nextWorkDay())} للمندوب (${rollRows(nextWorkDay()).length} جلسة):</b><button class="primary" data-act="rollprint">🖨 طباعة الرول مرتباً حسب المحكمة والقاعة</button><button class="sec" data-act="rollcopy">نسخ الرول لإرساله في واتساب</button>${ro()?'':'<button class="sec" data-act="rollday">ترحيل جلسات اليوم دفعة واحدة</button>'}<label style="flex-direction:row;align-items:center;gap:6px">أو يوم<input type="date" id="rollDate" style="width:auto"></label></div><div class="stats"><button class="stat" data-tab="cases">قضايا لها درجات تقاضٍ<b>${Object.keys(HEAR).length}</b></button><button class="stat" data-act="kjump" data-to="hearMainCard">جلسات اليوم<b>${todayN}</b></button><button class="stat" data-act="kjump" data-to="hearMainCard">الجلسات القادمة<b>${up.length}</b></button></div>
  <div class="muted noprint" style="margin:10px 0">تعرض القائمة جلسات اليوم والقادمة فقط. للجلسات السابقة اكتب في البحث أعلى الصفحة اسم الموكل أو رقم القضية. اضغط الرقم الآلي لنسخه وفتح استعلام وزارة العدل.</div>
  ${main}${past}`;
}

const TASK_STATUS=['جاري العمل','لم يبدأ','منجز','متوقف'];
const TASK_PRI=['مهم','عادي','عاجل'];
const taskStatus=t=>t.status==='مفتوح'?'جاري العمل':(t.status||'جاري العمل');
let taskFilter={title:'',party:'',staff:'',start:'',end:'',pri:'',status:''};
function staffRole(id){const s=data.staff.find(x=>x.id===id);return s?s.role:'';}
function taskRowHtml(t,inCase,num){
  const t0=today(); const st=taskStatus(t); const late=st!=='منجز'&&(t.due||t.end)&&(t.due||t.end)<t0;
  const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;
  const who=[(t.cby||t.by)?('أضافه: '+(byName(t.cby||t.by)||'مستخدم')):'',(t.cat||t.at)?fmtAt(t.cat||t.at):''].filter(Boolean).join(' — ');
  return `<tr><td class="tno"><span class="tnum">${num||''}</span>${ro()?'':` <button class="sec ebtn" data-act="edittask" data-id="${esc(t.id)}">✎</button>`}</td><td class="tcl">${(k||t.clientId)?(()=>{const R0=k?degRoles(k):{c:'',o:''};const orole=R0.o;const crole=R0.c;return `<div>${esc(clientName(t.clientId||(k&&k.clientId)))}${crole?` <span class="trole">(${esc(crole)})</span>`:''}</div>${k&&k.opponent?`<div class="muted">ضد / ${esc(k.opponent)}${orole?` <span class="trole">(${esc(orole)})</span>`:''}</div>`:''}`;})():'<span class="muted">—</span>'}</td><td class="ttl">${esc(t.title)}</td><td class="tcno">${k?caseNo3(k):'<span class="muted">—</span>'}</td><td class="tstaff">${esc(staffName(t.staffId))}</td><td>${esc(t.start||'')}</td><td class="${late?'overdue':''}">${esc(t.due||t.end||'')}</td><td>${esc(t.priority||'')}</td><td class="tst">${ro()?`<span class="tag">${esc(st)}</span>`:(taskStCell(t)||`<select data-act-change="taskstatus" data-id="${esc(t.id)}" style="padding:4px 6px;font-size:13px">${optList(TASK_STATUS,st)}</select>`)}${(()=>{try{const x=tackState(t);return x?' '+x:'';}catch(e){return '';}})()}</td><td class="trep">${taskRepCell(t)}</td><td class="muted tby" title="${esc(who)}">${esc(byName(t.cby||t.by))}</td><td>${delBtn('tasks',t.id)}</td></tr>`;
}
function taskTableHead(inCase,rows){
  const fi=k=>`<input class="tkf" data-k="${k}" value="${esc(taskFilter[k])}" placeholder="بحث" style="width:100%;padding:5px 8px;font-size:13px">`;
  const filterRow=inCase?'':`<tr><th></th><th>${fi('party')}</th><th>${fi('title')}</th><th><select class="tkf" data-k="court" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${[...allBldgs(),TASK_NOCOURT].map(b=>`<option${taskFilter.court===b?' selected':''}>${esc(b)}</option>`).join('')}</select></th><th><select class="tkf" data-k="staff" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${data.staff.map(s=>`<option value="${esc(s.id)}"${taskFilter.staff===s.id?' selected':''}>${esc(staffFull(s))}</option>`).join('')}</select></th><th><input class="tkf" data-k="start" type="date" value="${esc(taskFilter.start)}" style="width:100%;padding:5px;font-size:12px"></th><th><input class="tkf" data-k="end" type="date" value="${esc(taskFilter.end)}" style="width:100%;padding:5px;font-size:12px"></th><th><select class="tkf" data-k="pri" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${optList(TASK_PRI,taskFilter.pri)}</select></th><th><select class="tkf" data-k="status" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${optList(TASK_ACTIVE_ST,taskFilter.status)}</select></th><th></th><th></th><th></th></tr>`;
  return `<div class="tablewrap"><table class="ttab"><thead><tr><th>م</th><th>الموكل / الخصم</th><th>الإجراء</th><th>رقم القضية / الآلي<br>المحكمة / الدائرة</th><th>أوكل إلى</th><th>تاريخ البدء</th><th>تاريخ الانتهاء</th><th>الأهمية</th><th>الحالة</th><th>الإفادة</th><th>إضافات</th><th></th></tr>${filterRow}</thead><tbody id="${inCase?'caseTaskBody':'taskBody'}">${rows||empty(12)}</tbody></table></div>`;
}
function taskRows(){
  const f=taskFilter,low=x=>srchNorm(x);
  const list=filt(data.tasks).filter(t=>(!f.title||srchHas(t.title,f.title))&&partyHit(t,f.party)&&(!f.staff||t.staffId===f.staff)&&(!f.start||(t.start||'')>=f.start)&&(!f.end||(t.due||t.end||'')<=f.end)&&(!f.pri||t.priority===f.pri)&&!isDoneT(t)&&(!f.status||(f.status==='بانتظار الاعتماد'?isPendingT(t):(taskStatus(t)===f.status&&!isPendingT(t))))).sort((a,b)=>(b.start||b.at||'').localeCompare(a.start||a.at||''));
  return taskRenderList(list.filter(t=>!f.court||taskGroup(t)===f.court))||empty(12);
}
function tasksView(){
  const open=data.tasks.filter(t=>taskStatus(t)!=='منجز').length;
  return `<div class="muted" style="margin:0 2px 10px;font-weight:600">[ عدد الإجراءات - ${data.tasks.length} ] — غير منجزة: ${open} — بانتظار الاعتماد: ${data.tasks.filter(isPendingT).length}</div><div class="card"><div class="toolbar"><h2 class="tkh2">إجراءات المكتب</h2>${ro()?'':'<button class="primary" data-act="newtask">+ إضافة إجراء</button>'}<span>${taskToolBtns()}</span></div>
  ${taskTableHead(false,taskRows())}</div>${doneSection()}`;
}
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('tkf')||e.target.tagName==='SELECT')return;taskFilter[e.target.dataset.k]=e.target.value;const b=$('#taskBody');if(b)b.innerHTML=taskRows();});
document.addEventListener('change',e=>{
  if(e.target.classList&&e.target.classList.contains('tkf')){taskFilter[e.target.dataset.k]=e.target.value;const b=$('#taskBody');if(b)b.innerHTML=taskRows();return;}
  if(e.target.dataset&&e.target.dataset.actChange==='taskstatus'){const x=data.tasks.find(t=>t.id===e.target.dataset.id);if(!x)return;const st=e.target.value;if(st==='منجز'){e.target.value=taskStatus(x);ACT_H.taskdone({dataset:{id:x.id}});return;}write('tasks',x.id,Object.assign({},x,{status:st,doneAt:st==='منجز'?kwNow():'',editedBy:myId||'',editedAt:kwNow()})).then(ok=>{if(ok)flash('تم تحديث الحالة');});}
});
function taskForm(t,caseId){
  const k=caseId?data.cases.find(x=>x.id===caseId):(t.caseId?data.cases.find(x=>x.id===t.caseId):null);
  const cid=t.clientId||(k&&k.clientId)||'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>${t.id?'تعديل إجراء':'إضافة إجراء'}${k?' — القضية '+esc(k.code):''}</h2><button class="sec" data-act="${k&&openCaseId===k.id?'backcasetasks':'close'}">${k&&openCaseId===k.id?'رجوع للقضية':'إغلاق'}</button></div>
  <form data-form="task" data-id="${esc(t.id||'')}" data-case="${esc(k?k.id:'')}"><div class="grid2">
   <label class="wide">الإجراء *<input name="title" required value="${esc(t.title||'')}"></label>
   <label>أوكل إلى *<select name="staffId" required>${staffOpts(t.staffId)}</select></label>
   <label>تاريخ البدء<input name="start" type="date" value="${esc(t.start||today())}"></label>
   <label>تاريخ الانتهاء<input name="due" type="date" value="${esc(t.due||t.end||'')}"></label>
   <label>أهمية الإجراء<select name="priority">${optList(TASK_PRI,t.priority||'مهم')}</select></label>
   <label>الحالة<select name="status">${optList(TASK_STATUS.filter(x=>x!=='منجز'||taskStatus(t)==='منجز'),taskStatus(t))}</select></label>
   ${k?'':`<label>الموكل<select name="clientId"><option value="">—</option>${data.clients.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')).map(c=>`<option value="${esc(c.id)}"${c.id===cid?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label><label>رقم القضية / الرقم الآلي<select name="caseSel">${taskCaseOpts(cid,t.caseId||'')}</select></label><label>المحكمة (إن لم يرتبط بقضية)<select name="court"><option value="">—</option>${allCourts().map(c=>`<option${t.court===c?' selected':''}>${esc(c)}</option>`).join('')}</select></label>`}
  </div><div style="margin-top:12px"><button class="primary" type="submit">حفظ</button></div></form>`;
  $('#overlay').classList.add('show');
}
function taskCaseOpts(cid,sel){if(!cid)return '<option value="">اختر الموكل أولاً</option>';
  const ks=data.cases.filter(k=>(typeof caseHasClient==='function'?caseHasClient(k,cid):k.clientId===cid)).sort((a,b)=>String(b.code||'').localeCompare(String(a.code||''),undefined,{numeric:true}));
  if(!ks.length)return '<option value="">لا توجد قضايا لهذا الموكل</option>';
  return '<option value="">— بدون قضية —</option>'+ks.map(k=>{const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
    const lab=[k.code,i.no?'رقم '+i.no:'',i.auto?'آلي '+i.auto:'',k.subject||'',k.opponent?'ضد '+k.opponent:'',k.status&&k.status!=='متداولة'?'('+k.status+')':''].filter(Boolean).join(' — ');
    return `<option value="${esc(k.id)}"${k.id===sel?' selected':''}>${esc(lab)}</option>`;}).join('');}
document.addEventListener('change',e=>{const s=e.target;if(!s||s.name!=='clientId')return;const f=s.closest('form[data-form="task"]');if(!f)return;const c=f.querySelector('select[name="caseSel"]');if(c)c.innerHTML=taskCaseOpts(s.value,'');});
function degLastDate(d){let m=String((d.info||{}).date||'');(d.sessions||[]).forEach(s=>{if((s.date||'')>m)m=s.date;});if(d.verdict&&(d.verdict.date||'')>m)m=d.verdict.date;return m;}
function degsNewest(arr){return (arr||[]).slice().sort((a,b)=>(b.deg||0)-(a.deg||0)||degLastDate(b).localeCompare(degLastDate(a)));}
function homeJump(id){const go=()=>{const el=[...document.querySelectorAll('#view .'+id)].find(x=>x.offsetParent);if(!el)return;const hd=document.querySelector('header');const off=(hd&&getComputedStyle(hd).position!=='static'?hd.offsetHeight:0)+10;window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+window.scrollY-off));};setTimeout(go,60);setTimeout(go,400);}
function caseNo3(k){const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
  const ct=[[i.court,i.level?String(i.level).replace(/^(المحكمة|محكمة)\s*/,''):''].filter(Boolean).join(' / '),circTxt(i)].filter(Boolean).join(' — ');
  return `<div class="cn1">${noOk(i.no)?cnoH(i.no):'<span class="miss">بلا رقم قضية</span>'}</div>${i.auto?`<div class="cn2 muted">${autoLink(i.auto)}</div>`:''}${ct?`<div class="cn3 muted">${esc(ct)}</div>`:''}`;}
function taskCaseNo(k){if(!k)return '<span class="muted">—</span>';const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
  const ct=[[i.court,i.level?String(i.level).replace(/^(المحكمة|محكمة)\s*/,''):''].filter(Boolean).join(' / '),circTxt(i)].filter(Boolean).join(' — ');return `<span class="tcn">${noOk(i.no)?cnoH(i.no):'<span class="miss">بلا رقم قضية</span>'}${i.auto?` <span class="muted nwu">/\u00A0${autoLink(i.auto)}</span>`:''}</span>${ct?`<div class="muted tct">${esc(ct)}</div>`:''}`;}
const taskReps=t=>Array.isArray(t.reports)?t.reports:[];
const canRep=t=>canWrite&&db&&(isAdmin||t.staffId===myStaffId());
function taskRepCell(t){const r=taskReps(t);const last=r[r.length-1];
  return `<button class="sec trbtn" data-act="taskrep" data-id="${esc(t.id)}">${canRep(t)?'+ إفادة':'عرض'}</button><div class="trline">`+(last?`<span class="trtxt" title="${esc(last.text)} — ${esc(byName(last.by)||'')} ${esc(fmtAt(last.at))}">${esc(last.text)}</span>${r.length>1?` <small class="muted">(${r.length})</small>`:''}`:'<span class="muted">لا توجد</span>')+'</div>';}
ACT_H.taskrep=b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;const r=taskReps(t);const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;
  $('#panel').innerHTML=`<div class="toolbar"><h2>إفادة الإجراء</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="trhead"><b>${esc(t.title||'')}</b><br><small class="muted">أوكل إلى ${esc(staffName(t.staffId))}${k?' — القضية '+esc(k.code):''}</small></div>
  <div class="trlist">${r.length?r.slice().reverse().map(x=>`<div class="tritem"><div>${esc(x.text).replace(/\n/g,'<br>')}</div><small class="muted">${esc(byName(x.by)||'')} — ${esc(fmtAt(x.at))}</small></div>`).join(''):'<div class="muted">لا توجد إفادة بعد</div>'}</div>
  ${canRep(t)?`<form data-form="taskrep" data-id="${esc(t.id)}"><label class="wide">إفادة جديدة *<textarea name="text" rows="4" required placeholder="اكتب ما تم في الإجراء"></textarea></label><div style="margin-top:10px"><button class="primary" type="submit">حفظ الإفادة</button></div></form>`:''}`;
  $('#overlay').classList.add('show');};
FORM_H.taskrep=async(f,v)=>{const id=f.dataset.id;const cur=live.tasks[id];if(!cur)return;const txt=String(v.text||'').trim();if(!txt)return;
  const obj=Object.assign({},cur,{reports:[...taskReps(cur),{at:kwNow(),by:myId||'',text:txt}],lastRep:txt.slice(0,200)});
  if(cur.ackReq&&cur.staffId===myStaffId()&&cur.ackStaff!==cur.staffId){const n=kwNow();Object.assign(obj,{ackAt:n,ackBy:myId||'',ackStaff:cur.staffId,seenAt:cur.seenStaff===cur.staffId?cur.seenAt:n,seenStaff:cur.staffId});if(taskStatus(cur)==='لم يبدأ')obj.status='جاري العمل';}
  if(!(await write('tasks',id,obj)))return;flash('تم حفظ الإفادة');$('#overlay').classList.remove('show');renderQueued='force';render();};
setTimeout(()=>{try{SKIP_F.add('reports');F_AR.lastRep='الإفادة';}catch(e){}},0);
ACT_H.newtask=t=>taskForm({},t.dataset.case||'');
ACT_H.edittask=t=>{const x=data.tasks.find(y=>y.id===t.dataset.id);if(x)taskForm(x,'');};
ACT_H.backcasetasks=()=>{const k=curCase();if(k)openCase(k.id,'tasks');};
FORM_H.task=async(f,v,meta)=>{
  const id=f.dataset.id||uid(); const prev=live.tasks[id]||{};
  const caseId=f.dataset.case||(v.caseSel!==undefined?v.caseSel:prev.caseId)||''; const k=caseId?data.cases.find(x=>x.id===caseId):null;
  const obj=Object.assign({},prev,{id,title:v.title.trim(),staffId:v.staffId,start:v.start,due:v.due,priority:v.priority,status:v.status,cost:v.cost!=null?(Number(v.cost)||0):(prev.cost||0),hours:v.hours!=null?v.hours:(prev.hours||''),desc:v.desc!=null?v.desc:(prev.desc||''),caseId,court:v.court!=null?v.court:(prev.court||''),clientId:k?k.clientId:(v.clientId||prev.clientId||''),doneAt:v.status==='منجز'?(prev.doneAt||kwNow()):''},prev.by?{by:prev.by,at:prev.at,editedBy:myId||'',editedAt:kwNow()}:meta);
  if(obj.staffId&&prev.staffId!==obj.staffId){['seenAt','seenStaff','ackAt','ackBy','ackStaff','ackSelf'].forEach(x=>delete obj[x]);obj.ackReq=1;obj.assignAt=kwNow();obj.assignBy=myId||'';if(obj.staffId===myStaffId()){obj.ackAt=obj.assignAt;obj.ackBy=myId||'';obj.ackStaff=obj.staffId;obj.ackSelf=1;}}
  if(!(await write('tasks',id,obj)))return;
  flash('تم حفظ الإجراء');
  if(k&&openCaseId===k.id){setTimeout(()=>openCase(k.id,'tasks'),350);} else {$('#overlay').classList.remove('show');renderQueued='force';render();}
};

const CONTRACT_TYPES=['أتعاب مقطوعة','أتعاب بالدفعات','نسبة من المحكوم به','أتعاب سنوية (استشارات)','أتعاب بالساعة'];
const CONTRACT_STATUS=['ساري','منتهي','ملغي','معلق'];
const PAY_METHODS=['نقدي','شيك','تحويل بنكي','كي نت','رابط دفع'];
const EXP_CATS=['رسوم قضائية','رسوم خبراء','إعلانات','تصوير ومستندات','مواصلات','إيجار','رواتب','كهرباء وماء','اتصالات','قرطاسية','صيانة','أخرى'];
const ACCOUNTS=['الصندوق','البنك'];
let finTab='dash', finPeriod='month', finStatTab='type', finFollow='pay', finClientFilter='';
const amt=x=>Number(x||0);
const voucherKind=v=>v.kind==='صرف'?'صرف':'قبض';
function finAccounts(){const s=new Set(ACCOUNTS);data.tx.forEach(t=>{if(t.account)s.add(t.account);});data.transfers.forEach(t=>{if(t.from)s.add(t.from);if(t.to)s.add(t.to);});return [...s];}
function periodStart(p){if(p==='yesterday')return dayStr(-1);if(p==='today')return today();if(p==='week')return dayStr(-6);return today().slice(0,8)+'01';}
function inPeriod(date,p){if(!date)return false;if(p==='yesterday')return date===periodStart('yesterday');return date>=periodStart(p)&&date<=today();}
function contractPaid(c){return data.tx.filter(t=>t.contractId===c.id&&voucherKind(t)==='قبض').reduce((s,t)=>s+amt(t.amount),0);}
function dueInstallments(){const t0=today();const out=[];data.contracts.filter(c=>c.status==='ساري').forEach(c=>{let paid=contractPaid(c);(c.inst||[]).slice().sort((a,b)=>(a.due||'').localeCompare(b.due||'')).forEach(i=>{const a=amt(i.amount);if(paid>=a){paid-=a;return;}const rem=a-paid;paid=0;out.push({c,i,rem,late:i.due&&i.due<t0});});});return out;}
function pendingCheques(){return data.tx.filter(t=>t.method==='شيك'&&(t.chqStatus||'غير محصل')==='غير محصل');}
function finNav(){const tabs=[['dash','الرئيسية'],['clients','محاسبة الموكلين'],['office','محاسبة المكتب'],['custody','محاسبة العهد'],['staff','محاسبة الموظفين'],['expenses','قائمة المصروفات'],['transfer','التحويل بين الحسابات'],['frep','التقارير المالية']];return `<div class="seg" style="margin-bottom:16px">${tabs.map(([v,l])=>`<button class="${finTab===v?'on':''}" data-act="fintab" data-v="${v}">${l}</button>`).join('')}</div>`;}
function accView(){if(!isAdmin)return '<div class="card"><div class="empty">قسم المحاسبة متاح للمدير فقط.</div></div>';return finNav()+({dash:finDash,clients:finClients,office:finOffice,custody:finCustody,staff:finStaff,expenses:finExpenses,transfer:finTransfer,frep:finReports}[finTab]||finDash)();}
ACT_H.fintab=t=>{finTab=t.dataset.v;renderQueued='force';render();};
ACT_H.finseg=t=>{const k=t.dataset.k,v=t.dataset.v;if(k==='period')finPeriod=v;if(k==='stat')finStatTab=v;if(k==='follow')finFollow=v;renderQueued='force';render();};
function segBtns(k,cur,opts){return `<div class="seg">${opts.map(([v,l])=>`<button class="${cur===v?'on':''}" data-act="finseg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;}
function finDash(){
  const active=data.contracts.filter(c=>c.status==='ساري');
  const withC=new Set(data.contracts.map(c=>c.clientId));
  const noC=data.clients.filter(c=>!withC.has(c.id)).length;
  const dues=dueInstallments(); const chq=pendingCheques();
  const rev=data.tx.filter(t=>voucherKind(t)==='قبض'&&inPeriod(t.date,finPeriod));
  const exp=data.tx.filter(t=>voucherKind(t)==='صرف'&&inPeriod(t.date,finPeriod));
  const vrow=t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.no||'')}</td><td>${esc(t.clientId?caseClientName(t):(t.staffId?staffName(t.staffId):(t.party||'المكتب')))}</td><td>${esc(t.category||t.description||'')}</td><td>${esc(t.method||'نقدي')}</td><td>${esc(t.account||'')}</td><td>${fmt(t.amount)}</td></tr>`;
  const vt=(arr)=>subTable(['التاريخ','رقم السند','الجهة','البيان','طريقة الدفع','الحساب','المبلغ'],arr.slice(0,30).map(vrow).join(''))+`<div class="muted" style="margin-top:6px">الإجمالي: <b>${fmt(arr.reduce((s,t)=>s+amt(t.amount),0))}</b></div>`;
  let stat='';
  if(finStatTab==='type'){const m={};data.contracts.forEach(c=>{m[c.type||'—']=(m[c.type||'—']||0)+1;});const e=Object.entries(m).sort((a,b)=>b[1]-a[1]);const mx=e.length?e[0][1]:1;stat=e.map(([k,v])=>`<div class="bar"><span>${esc(k)}</span><i style="width:${Math.max(4,v/mx*100)}%"></i><span>${v}</span></div>`).join('')||'<div class="empty">لا توجد عقود</div>';}
  if(finStatTab==='status'){const m={};data.contracts.forEach(c=>{m[c.status||'—']=(m[c.status||'—']||0)+1;});const e=Object.entries(m).sort((a,b)=>b[1]-a[1]);const mx=e.length?e[0][1]:1;stat=e.map(([k,v])=>`<div class="bar r"><span>${esc(k)}</span><i style="width:${Math.max(4,v/mx*100)}%"></i><span>${v}</span></div>`).join('')||'<div class="empty">لا توجد عقود</div>';}
  if(finStatTab==='top'){const m={};data.tx.filter(t=>voucherKind(t)==='قبض'&&t.clientId).forEach(t=>{m[t.clientId]=(m[t.clientId]||0)+amt(t.amount);});const e=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,8);const mx=e.length?e[0][1]:1;stat=e.map(([k,v])=>`<div class="bar"><span>${esc(clientName(k))}</span><i style="width:${Math.max(4,v/mx*100)}%"></i><span>${fmt(v)}</span></div>`).join('')||'<div class="empty">لا توجد مقبوضات</div>';}
  let follow='';
  if(finFollow==='pay') follow=dues.map(x=>`<div class="item"><div><b>${esc(caseClientName(x.c))}</b> — عقد ${esc(x.c.no||'')}<br><small>${esc(x.i.note||'دفعة')}</small></div><div style="text-align:left"><b class="${x.late?'neg':''}">${fmt(x.rem)}</b><br><small class="${x.late?'overdue':''}">${esc(x.i.due||'')}</small></div></div>`).join('');
  if(finFollow==='nocase') follow=data.contracts.filter(c=>!(c.caseIds||[]).length).map(c=>`<div class="item"><div><b>${esc(caseClientName(c))}</b> — عقد ${esc(c.no||'')}</div><div><small>${esc(c.type||'')}</small></div></div>`).join('');
  if(finFollow==='chq') follow=chq.map(t=>`<div class="item"><div><b>${esc(t.clientId?caseClientName(t):(t.party||''))}</b> — شيك ${esc(t.chqNo||'')} ${esc(t.bank||'')}<br><small>استحقاق ${esc(t.chqDate||'')}</small></div><div><b>${fmt(t.amount)}</b> ${ro()?'':`<button class="sec" data-act="chqok" data-id="${esc(t.id)}">تم التحصيل</button>`}</div></div>`).join('');
  return `<div class="kpis">
   <button class="kpi" data-act="fintab" data-v="clients"><span>عقود سارية</span><b>${active.length}</b></button>
   <button class="kpi blue" data-act="fintab" data-v="clients"><span>موكلون بلا عقود</span><b>${noC}</b></button>
   <button class="kpi red" data-act="finseg" data-k="follow" data-v="pay"><span>دفعات غير محصلة</span><b>${dues.length}</b></button>
   <button class="kpi red" data-act="finseg" data-k="follow" data-v="chq"><span>شيكات غير محصلة</span><b>${chq.length}</b></button>
  </div>
  ${segBtns('period',finPeriod,[['yesterday','بالأمس'],['today','اليوم'],['week','أسبوعي'],['month','شهري']])}
  <div class="cols"><div class="card"><h2>الإيرادات</h2>${vt(rev)}</div><div class="card"><h2>المصروفات</h2>${vt(exp)}</div></div>
  <div class="cols"><div class="card"><h2>الإحصائيات</h2>${segBtns('stat',finStatTab,[['type','نوع العقد'],['status','حالة العقد'],['top','أهم الموكلين']])}${stat}</div>
  <div class="card homeFollowCard"><h2>متابعة الأعمال غير المنجزة</h2>${segBtns('follow',finFollow,[['pay','دفعات غير محصلة'],['nocase','عقود بدون قضايا'],['chq','شيكات غير محصلة']])}<div class="scroll">${follow||'<div class="empty">لا توجد سجلات</div>'}</div></div></div>`;
}
ACT_H.chqok=async t=>{const x=data.tx.find(y=>y.id===t.dataset.id);if(x&&await write('tx',x.id,Object.assign({},x,{chqStatus:'محصل',chqCollected:today()})))flash('تم تسجيل تحصيل الشيك');};
function finClientRows(){
  const low=x=>srchNorm(x); const f=low(finClientFilter);
  const cc={}; data.contracts.forEach(c=>{cc[c.clientId]=(cc[c.clientId]||0)+1;});
  const bal={}; data.tx.forEach(t=>{if(t.clientId)bal[t.clientId]=(bal[t.clientId]||0)+(voucherKind(t)==='قبض'?amt(t.amount):-amt(t.amount));});
  const list=data.clients.filter(c=>!f||srchHasN(low(c.name+' '+clientCode(c)+' '+c.phone),f)).sort((a,b)=>(cc[b.id]||0)-(cc[a.id]||0)||clientCode(a).localeCompare(clientCode(b)));
  return list.slice(0,300).map(c=>`<tr><td>${esc(clientCode(c))}</td><td>${isCo(c)?'شركة':'أفراد'}</td><td>${esc(c.name)}</td><td><span class="tag">${cc[c.id]||0}</span></td><td dir="ltr" style="text-align:right">${esc(c.phone)}</td><td class="${(bal[c.id]||0)>=0?'pos':'neg'}">${fmt(bal[c.id]||0)}</td><td><button class="sec" data-act="finclient" data-id="${esc(c.id)}" data-v="contracts">العقود</button> <button class="sec" data-act="finclient" data-id="${esc(c.id)}" data-v="rcpt">سندات القبض</button> <button class="sec" data-act="finclient" data-id="${esc(c.id)}" data-v="pay">سندات الصرف</button> <button class="sec" data-act="finclient" data-id="${esc(c.id)}" data-v="inv">الفواتير</button> <button class="sec" data-act="finclient" data-id="${esc(c.id)}" data-v="stmt">كشف حساب</button></td></tr>`).join('')||empty(7);
}
function finClients(){return `<div class="card"><div class="toolbar"><h2>محاسبة الموكلين</h2><input id="finClientQ" value="${esc(finClientFilter)}" placeholder="بحث بالاسم أو الرقم أو الهاتف" style="min-width:260px"></div>${subTable(['# الموكل','نوع الموكل','الاسم','عدد العقود','الجوال','الرصيد (قبض − صرف)',''],'').replace(/<tbody>.*<\/tbody>/s,`<tbody id="finClientBody">${finClientRows()}</tbody>`)}</div>`;}
document.addEventListener('input',e=>{if(e.target.id!=='finClientQ')return;finClientFilter=e.target.value;const b=$('#finClientBody');if(b)b.innerHTML=finClientRows();});
let finClientId='', finClientTab='contracts';
ACT_H.finclient=t=>{finClientId=t.dataset.id;finClientTab=t.dataset.v||'contracts';showFinClient();};
function nextNo(prefix,arr){let m=0;arr.forEach(x=>{const n=Number(String(x.no||'').replace(/\D/g,''));if(n>m)m=n;});return prefix+(m+1);}
function caseOptsFor(clientId,sel){return data.cases.filter(k=>k.clientId===clientId).map(k=>`<option value="${esc(k.id)}"${(sel||[]).includes(k.id)?' selected':''}>${esc(k.code)} — ${esc(k.subject)}</option>`).join('');}
function voucherForm(kind,o){
  o=o||{}; const accs=finAccounts();
  return `<form class="grid" data-form="voucher" data-kind="${kind}" data-id="${esc(o.id||'')}" data-client="${esc(o.clientId||'')}" data-staff="${esc(o.staffId||'')}" data-scope="${esc(o.scope||'')}">
   <label>رقم السند<input name="no" value="${esc(o.no||nextNo(kind==='قبض'?'R-':'P-',data.tx.filter(t=>voucherKind(t)===kind)))}"></label>
   <label>التاريخ *<input name="date" type="date" required value="${esc(o.date||today())}"></label>
   <label>المبلغ (${KD}) *<input name="amount" type="number" step="0.001" min="0" required value="${esc(o.amount||'')}"></label>
   ${o.clientId?`<label>العقد<select name="contractId"><option value="">—</option>${data.contracts.filter(c=>c.clientId===o.clientId).map(c=>`<option value="${esc(c.id)}"${c.id===o.contractId?' selected':''}>${esc(c.no)} — ${esc(c.type)}</option>`).join('')}</select></label><label>القضية<select name="caseId"><option value="">—</option>${caseOptsFor(o.clientId,[o.caseId])}</select></label>`:''}
   ${o.scope==='office'?`<label>الجهة<input name="party" value="${esc(o.party||'')}" placeholder="اسم الجهة أو الشخص"></label>`:''}
   <label>البند<select name="category">${optList(kind==='قبض'?['أتعاب','دفعة من عقد','رسوم مستردة','أخرى']:EXP_CATS,o.category)}</select></label>
   <label>طريقة الدفع<select name="method">${optList(PAY_METHODS,o.method||'نقدي')}</select></label>
   <label>الحساب<input name="account" list="dl_acc" value="${esc(o.account||'الصندوق')}"></label>
   <label>رقم الشيك<input name="chqNo" value="${esc(o.chqNo||'')}"></label>
   <label>تاريخ الشيك<input name="chqDate" type="date" value="${esc(o.chqDate||'')}"></label>
   <label>البنك<input name="bank" value="${esc(o.bank||'')}"></label>
   <label class="wide">البيان<input name="description" value="${esc(o.description||'')}"></label>
   ${recFileField('tx',o)}<button class="primary" type="submit">${o.id?'حفظ':'إضافة سند '+kind}</button>
  </form><datalist id="dl_acc">${accs.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`;
}
function vTable(list){return subTable(['رقم السند','التاريخ','البيان','العقد/القضية','طريقة الدفع','الحساب','المبلغ',''],list.sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(t=>`<tr><td>${esc(t.no||'')}</td><td>${esc(t.date)}</td><td>${esc(t.category||'')}${t.description?' — '+esc(t.description):''}${t.party?' — '+esc(t.party):''}${t.staffId?' — '+esc(staffName(t.staffId)):''}</td><td>${esc((data.contracts.find(c=>c.id===t.contractId)||{}).no||'')} ${esc((data.cases.find(k=>k.id===t.caseId)||{}).code||'')}</td><td>${esc(t.method||'نقدي')}${t.method==='شيك'?` <span class="tag">${esc(t.chqStatus||'غير محصل')}</span>`:''}</td><td>${esc(t.account||'')}</td><td>${fmt(t.amount)}</td><td>${recFileBtns('tx',t)} <button class="sec" data-act="printvoucher" data-id="${esc(t.id)}">طباعة</button> ${ro()?'':`<button class="sec" data-act="copyvoucher" data-id="${esc(t.id)}">نسخ</button> `}${delBtn('tx',t.id)}</td></tr>`).join(''))+`<div class="muted" style="margin-top:6px">الإجمالي: <b>${fmt(list.reduce((s,t)=>s+amt(t.amount),0))}</b></div>`;}
function showFinClient(){
  const c=clientMap[finClientId]; if(!c) return;
  const tabs=[['contracts','العقود'],['rcpt','سندات القبض'],['pay','سندات الصرف'],['inv','الفواتير'],['stmt','كشف حساب']];
  let body='';
  const mine=data.tx.filter(t=>t.clientId===c.id);
  if(finClientTab==='contracts'){
    const rows=data.contracts.filter(k=>k.clientId===c.id).map(k=>{const paid=contractPaid(k);const tot=amt(k.total);return `<tr><td>${esc(k.no)}</td><td>${esc(k.type)}</td><td>${esc(k.date)}</td><td>${esc(k.start)} ← ${esc(k.end)}</td><td>${fmt(tot)}</td><td class="pos">${fmt(paid)}</td><td class="${tot-paid>0?'neg':''}">${fmt(tot-paid)}</td><td><span class="tag">${esc(k.status)}</span></td><td>${(k.caseIds||[]).map(id=>esc((data.cases.find(x=>x.id===id)||{}).code||'')).join('، ')}</td><td>${recFileBtns('contracts',k)} ${ro()?'':`<button class="sec ebtn" data-act="editcontract" data-id="${esc(k.id)}">✎</button> `}${delBtn('contracts',k.id)}</td></tr>`;}).join('');
    body=subTable(['رقم العقد','النوع','التاريخ','المدة','قيمة العقد','المحصل','المتبقي','الحالة','القضايا',''],rows)+(ro()?'':`<div style="margin-top:10px"><button class="primary" data-act="editcontract" data-id="">+ عقد جديد</button></div>`);
  }
  if(finClientTab==='rcpt') body=vTable(mine.filter(t=>voucherKind(t)==='قبض'))+(ro()?'':'<h3>سند قبض جديد</h3>'+voucherForm('قبض',{clientId:c.id}));
  if(finClientTab==='pay') body=vTable(mine.filter(t=>voucherKind(t)==='صرف'))+(ro()?'':'<h3>سند صرف جديد (مصروفات على الموكل)</h3>'+voucherForm('صرف',{clientId:c.id}));
  if(finClientTab==='inv'){
    const rows=data.invoices.filter(i=>i.clientId===c.id).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(i=>`<tr><td>${esc(i.no)}</td><td>${esc(i.date)}</td><td>${esc((i.items||[]).map(x=>x.desc).join('، '))}</td><td>${fmt(i.total)}</td><td><span class="tag">${esc(i.status)}</span></td><td>${recFileBtns('invoices',i)} <button class="sec" data-act="printinv" data-id="${esc(i.id)}">طباعة</button> <button class="sec" data-act="copyinv" data-id="${esc(i.id)}">نسخ نص الفاتورة</button> ${delBtn('invoices',i.id)}</td></tr>`).join('');
    body=subTable(['رقم الفاتورة','التاريخ','البنود','الإجمالي','الحالة',''],rows)+(ro()?'':`<h3>فاتورة جديدة</h3><form data-form="invoice"><div class="grid2"><label>رقم الفاتورة<input name="no" value="${esc(nextNo('INV-',data.invoices))}"></label><label>التاريخ<input name="date" type="date" value="${today()}"></label><label>الحالة<select name="status">${optList(['غير مدفوعة','مدفوعة جزئياً','مدفوعة'])}</select></label></div><div class="lwrap" data-list="items" style="margin-top:8px">${invItemRow()}</div><button type="button" class="sec" data-act="invadd">+ بند</button> ${recFileField('invoices',{})}<button class="primary" type="submit">حفظ الفاتورة</button></form>`);
  }
  if(finClientTab==='stmt'){
    let bal=0; const rows=mine.slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(t=>{const isIn=voucherKind(t)==='قبض';bal+=isIn?amt(t.amount):-amt(t.amount);return `<tr><td>${esc(t.date)}</td><td>${esc(t.no||'')}</td><td>${esc(t.category||'')} ${esc(t.description||'')}</td><td class="pos">${isIn?fmt(t.amount):''}</td><td class="neg">${isIn?'':fmt(t.amount)}</td><td>${fmt(bal)}</td></tr>`;}).join('');
    const totC=data.contracts.filter(k=>k.clientId===c.id&&k.status!=='ملغي').reduce((s,k)=>s+amt(k.total),0);
    body=`<div class="kv"><div><span>إجمالي قيمة العقود: </span><b>${fmt(totC)}</b></div><div><span>إجمالي المقبوض: </span><b class="pos">${fmt(mine.filter(t=>voucherKind(t)==='قبض').reduce((s,t)=>s+amt(t.amount),0))}</b></div><div><span>المتبقي من العقود: </span><b class="neg">${fmt(totC-data.contracts.filter(k=>k.clientId===c.id&&k.status!=='ملغي').reduce((s,k)=>s+contractPaid(k),0))}</b></div></div>`+subTable(['التاريخ','رقم السند','البيان','قبض','صرف','الرصيد'],rows)+`<button class="sec" data-act="exportstmt" style="margin-top:8px">تنزيل كشف الحساب (CSV)</button>`;
  }
  $('#panel').innerHTML=`<div class="toolbar"><h2>محاسبة الموكل — ${esc(clientCode(c))} ${esc(c.name)}</h2><button class="sec" data-act="close">إغلاق</button></div><div class="seg">${tabs.map(([v,l])=>`<button class="${finClientTab===v?'on':''}" data-act="finclient" data-id="${esc(c.id)}" data-v="${v}">${l}</button>`).join('')}</div>${body}`;
  $('#overlay').classList.add('show');
}
function invItemRow(){return `<div class="lrow" style="display:grid;grid-template-columns:3fr 1fr auto;gap:6px;margin-bottom:6px"><input data-f="desc" placeholder="البند"><input data-f="amount" type="number" step="0.001" placeholder="المبلغ"><button type="button" class="del" data-act="lrowdel">✕</button></div>`;}
ACT_H.invadd=()=>{document.querySelector('#panel [data-list="items"]').insertAdjacentHTML('beforeend',invItemRow());};
FORM_H.invoice=async(f,v,meta)=>{const items=[...f.querySelectorAll('.lrow')].map(r=>({desc:r.querySelector('[data-f=desc]').value.trim(),amount:amt(r.querySelector('[data-f=amount]').value)})).filter(x=>x.desc||x.amount);if(!items.length){flash('أضف بنداً واحداً على الأقل',true);return;}const id=uid();v.no=await finalNo('inv','INV-',v.no,maxNum(data.invoices,x=>x.no));if(await write('invoices',id,Object.assign({id,clientId:finClientId,no:v.no,date:v.date,status:v.status,items,total:items.reduce((s,x)=>s+x.amount,0)},meta))){flash('تم حفظ الفاتورة');setTimeout(showFinClient,350);}};
ACT_H.copyinv=t=>{const i=data.invoices.find(x=>x.id===t.dataset.id);if(!i)return;const txt=[`فاتورة رقم ${i.no} — التاريخ ${i.date}`,`السادة/ ${caseClientName(i)}`,...(i.items||[]).map(x=>`- ${x.desc}: ${fmt(x.amount)}`),`الإجمالي: ${fmt(i.total)}`,`الحالة: ${i.status}`].join('\n');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash('تم نسخ نص الفاتورة'),()=>flash('تعذر النسخ',true));};
ACT_H.copyvoucher=t=>{const x=data.tx.find(y=>y.id===t.dataset.id);if(!x)return;const txt=[`سند ${voucherKind(x)} رقم ${x.no||''} — التاريخ ${x.date}`,`${voucherKind(x)==='قبض'?'استلمنا من':'صرفنا إلى'}: ${x.clientId?caseClientName(x):(x.staffId?staffName(x.staffId):(x.party||''))}`,`مبلغ: ${fmt(x.amount)}`,`وذلك عن: ${x.category||''} ${x.description||''}`,`طريقة الدفع: ${x.method||'نقدي'}${x.chqNo?' — شيك رقم '+x.chqNo+' '+(x.bank||''):''}`].join('\n');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash('تم نسخ نص السند'),()=>flash('تعذر النسخ',true));};
ACT_H.editcontract=t=>{
  const k=t.dataset.id?data.contracts.find(x=>x.id===t.dataset.id):{status:'ساري',date:today(),start:today()};
  const c=clientMap[finClientId];
  const instRows=(k.inst||[]).map(i=>instRow(i)).join('');
  $('#panel').innerHTML=`<div class="toolbar"><h2>${k.id?'تعديل عقد':'عقد جديد'} — ${esc(c?c.name:'')}</h2><button class="sec" data-act="finclient" data-id="${esc(finClientId)}" data-v="contracts">رجوع</button></div>
  <form data-form="contract" data-id="${esc(k.id||'')}"><div class="grid2">
   <label>رقم العقد<input name="no" value="${esc(k.no||nextNo('C-',data.contracts))}"></label>
   <label>نوع العقد *<select name="type" required>${optList(CONTRACT_TYPES,k.type)}</select></label>
   <label>تاريخ العقد<input name="date" type="date" value="${esc(k.date||'')}"></label>
   <label>تاريخ البدء<input name="start" type="date" value="${esc(k.start||'')}"></label>
   <label>تاريخ الانتهاء<input name="end" type="date" value="${esc(k.end||'')}"></label>
   <label>قيمة العقد (${KD}) *<input name="total" type="number" step="0.001" min="0" required value="${esc(k.total||'')}"></label>
   <label>النسبة % (إن وجدت)<input name="pct" type="number" step="0.01" value="${esc(k.pct||'')}"></label>
   <label>حالة العقد<select name="status">${optList(CONTRACT_STATUS,k.status)}</select></label>
   <label class="wide">القضايا المشمولة<select name="caseIds" multiple size="4">${caseOptsFor(finClientId,k.caseIds||[])}</select></label>
   <label class="wide">ملاحظات<textarea name="notes" rows="2">${esc(k.notes||'')}</textarea></label>
  </div><h3>الدفعات</h3><div class="lwrap" data-list="inst">${instRows}</div><button type="button" class="sec" data-act="instadd">+ دفعة</button>
  ${recFileField('contracts',k)}<div style="margin-top:12px"><button class="primary" type="submit">حفظ العقد</button></div></form>`;
};
function instRow(i){i=i||{};return `<div class="lrow" style="display:grid;grid-template-columns:1fr 1fr 2fr auto;gap:6px;margin-bottom:6px"><input data-f="due" type="date" value="${esc(i.due||'')}"><input data-f="amount" type="number" step="0.001" placeholder="المبلغ" value="${esc(i.amount||'')}"><input data-f="note" placeholder="ملاحظة (الدفعة الأولى...)" value="${esc(i.note||'')}"><button type="button" class="del" data-act="lrowdel">✕</button></div>`;}
ACT_H.instadd=()=>{document.querySelector('#panel [data-list="inst"]').insertAdjacentHTML('beforeend',instRow());};
FORM_H.contract=async(f,v,meta)=>{const id=f.dataset.id||uid();const prev=live.contracts[id]||{};const caseIds=[...f.querySelector('[name=caseIds]').selectedOptions].map(o=>o.value);const inst=[...f.querySelectorAll('[data-list=inst] .lrow')].map(r=>({due:r.querySelector('[data-f=due]').value,amount:amt(r.querySelector('[data-f=amount]').value),note:r.querySelector('[data-f=note]').value.trim()})).filter(x=>x.amount);
  if(!prev.no) v.no=await finalNo('contract','C-',v.no,maxNum(data.contracts,x=>x.no));
  const obj=Object.assign({},prev,{id,clientId:finClientId,no:v.no,type:v.type,date:v.date,start:v.start,end:v.end,total:amt(v.total),pct:v.pct,status:v.status,caseIds,notes:v.notes,inst},meta);
  if(await write('contracts',id,obj)){flash('تم حفظ العقد');finClientTab='contracts';setTimeout(showFinClient,350);}};
FORM_H.voucher=async(f,v,meta)=>{
  const id=f.dataset.id||uid(); const kind=f.dataset.kind;
  if(!f.dataset.id){const pre=kind==='قبض'?'R-':'P-';v.no=await finalNo('v'+pre,pre,v.no,maxNum(data.tx.filter(t=>voucherKind(t)===kind),x=>x.no));}
  const obj=Object.assign({id,kind,no:v.no,date:v.date,amount:amt(v.amount),clientId:f.dataset.client||'',staffId:f.dataset.staff||v.staffId||'',scope:f.dataset.scope||(f.dataset.client?'client':''),contractId:v.contractId||'',caseId:v.caseId||'',party:v.party||'',category:v.category,method:v.method,account:v.account,chqNo:v.chqNo,chqDate:v.chqDate,bank:v.bank,chqStatus:v.method==='شيك'?'غير محصل':'',description:v.description},meta);
  if(await write('tx',id,obj)){flash('تم حفظ السند '+(v.no||''));if(finClientId&&f.dataset.client)setTimeout(showFinClient,350);else{f.reset();renderQueued='force';render();}}
};
function finOffice(){
  const office=data.tx.filter(t=>!t.clientId&&!t.staffId);
  return `<div class="cols"><div class="card"><h2>سندات القبض (المكتب)</h2>${vTable(office.filter(t=>voucherKind(t)==='قبض'))}${ro()?'':'<h3>سند قبض جديد</h3>'+voucherForm('قبض',{scope:'office'})}</div>
  <div class="card"><h2>سندات الصرف (المكتب)</h2>${vTable(office.filter(t=>voucherKind(t)==='صرف'))}${ro()?'':'<h3>سند صرف جديد</h3>'+voucherForm('صرف',{scope:'office'})}</div></div>`;
}
function custodyBal(sid){return data.custody.filter(x=>x.staffId===sid).reduce((s,x)=>s+(x.kind==='تسوية'||x.kind==='إرجاع'?-amt(x.amount):amt(x.amount)),0);}
function finCustody(){
  const ids=[...new Set(data.custody.map(x=>x.staffId))];
  const rows=ids.map(id=>`<tr><td>${esc(staffName(id))}</td><td class="${custodyBal(id)>0?'neg':''}">${fmt(custodyBal(id))}</td></tr>`).join('');
  const hist=data.custody.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(staffName(x.staffId))}</td><td>${esc(x.kind)}</td><td>${esc(x.desc||'')}</td><td>${fmt(x.amount)}</td><td>${delBtn('custody',x.id)}</td></tr>`).join('');
  return `<div class="card"><h2>عهد الموظفين</h2>${subTable(['اسم الموظف','قيمة العهدة الحالية'],rows)}</div>
  <div class="card"><h2>حركات العهد</h2>${subTable(['التاريخ','الموظف','النوع','البيان','المبلغ',''],hist)}
  ${ro()?'':`<form class="grid" data-form="custody" style="margin-top:10px"><label>الموظف *<select name="staffId" required>${staffOpts('')}</select></label><label>النوع<select name="kind"><option>صرف عهدة</option><option>تسوية</option><option>إرجاع</option></select></label><label>التاريخ<input name="date" type="date" value="${today()}"></label><label>المبلغ *<input name="amount" type="number" step="0.001" min="0" required></label><label class="wide">البيان<input name="desc" placeholder="رسوم قضائية لقضية... / تسوية بفواتير"></label><button class="primary" type="submit">تسجيل</button></form>`}</div>`;
}
FORM_H.custody=async(f,v,meta)=>{const id=uid();if(await write('custody',id,Object.assign({id,staffId:v.staffId,kind:v.kind,date:v.date,amount:amt(v.amount),desc:v.desc},meta))){flash('تم التسجيل');f.reset();renderQueued='force';render();}};
function finStaff(){
  const rows=data.staff.map(s=>{const paid=data.tx.filter(t=>t.staffId===s.id&&voucherKind(t)==='صرف');const tot=paid.reduce((a,t)=>a+amt(t.amount),0);return `<tr><td>${esc(s.code||'')}</td><td>${esc(staffFull(s))}</td><td>${esc(s.role)}</td><td>${fmt(tot)}</td><td>${fmt(custodyBal(s.id))}</td><td><button class="sec" data-act="finstaff" data-id="${esc(s.id)}">السندات</button></td></tr>`;}).join('');
  return `<div class="card"><h2>محاسبة الموظفين والمحامين</h2>${subTable(['الكود','الاسم','المهنة','إجمالي المصروف له','العهدة',''],rows)}<div class="muted" style="margin-top:6px">رواتب، سلف، مكافآت، عمولات: تُسجَّل كسندات صرف للموظف.</div></div>`;
}
ACT_H.finstaff=t=>{const s=data.staff.find(x=>x.id===t.dataset.id);if(!s)return;const list=data.tx.filter(x=>x.staffId===s.id);
  $('#panel').innerHTML=`<div class="toolbar"><h2>محاسبة — ${esc(staffFull(s))}</h2><button class="sec" data-act="close">إغلاق</button></div>${vTable(list)}${ro()?'':'<h3>سند صرف للموظف</h3>'+voucherForm('صرف',{staffId:s.id,scope:'staff'}).replace(optList(EXP_CATS,undefined),optList(['راتب','سلفة','مكافأة','عمولة','بدل','أخرى']))}`;$('#overlay').classList.add('show');};
function finExpenses(){
  const exp=data.tx.filter(t=>voucherKind(t)==='صرف');
  const m={}; exp.forEach(t=>{const k=t.category||'أخرى';m[k]=(m[k]||0)+amt(t.amount);});
  const e=Object.entries(m).sort((a,b)=>b[1]-a[1]); const mx=e.length?e[0][1]:1;
  return `<div class="card"><h2>قائمة المصروفات حسب البند</h2>${e.map(([k,v])=>`<div class="bar r"><span>${esc(k)}</span><i style="width:${Math.max(4,v/mx*100)}%"></i><span>${fmt(v)}</span></div>`).join('')||'<div class="empty">لا توجد مصروفات</div>'}</div><div class="card"><h2>كل سندات الصرف</h2>${vTable(exp)}</div>`;
}
function accBalance(a){let b=0;data.tx.forEach(t=>{if((t.account||'الصندوق')===a&&!(t.method==='شيك'&&(t.chqStatus||'غير محصل')==='غير محصل'))b+=voucherKind(t)==='قبض'?amt(t.amount):-amt(t.amount);});data.transfers.forEach(t=>{if(t.from===a)b-=amt(t.amount);if(t.to===a)b+=amt(t.amount);});return b;}
function finTransfer(){
  const accs=finAccounts();
  const rows=data.transfers.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(t=>`<tr><td>${esc(t.date)}</td><td>${esc(t.from)}</td><td>${esc(t.to)}</td><td>${fmt(t.amount)}</td><td>${esc(t.note||'')}</td><td>${delBtn('transfers',t.id)}</td></tr>`).join('');
  return `<div class="kpis">${accs.map(a=>`<div class="kpi blue"><span>${esc(a)}</span><b>${fmt(accBalance(a))}</b></div>`).join('')}</div>
  <div class="card"><h2>التحويل بين الحسابات</h2>${subTable(['التاريخ','من حساب','إلى حساب','المبلغ','ملاحظات',''],rows)}
  ${ro()?'':`<form class="grid" data-form="transfer" style="margin-top:10px"><label>من حساب *<input name="from" list="dl_acc2" required value="الصندوق"></label><label>إلى حساب *<input name="to" list="dl_acc2" required value="البنك"></label><label>التاريخ<input name="date" type="date" value="${today()}"></label><label>المبلغ *<input name="amount" type="number" step="0.001" min="0" required></label><label class="wide">ملاحظات<input name="note"></label><button class="primary" type="submit">تحويل</button></form><datalist id="dl_acc2">${accs.map(a=>`<option value="${esc(a)}">`).join('')}</datalist>`}
  <div class="muted" style="margin-top:6px">الشيكات غير المحصلة لا تدخل في رصيد الحساب حتى تُسجَّل «تم التحصيل».</div></div>`;
}
FORM_H.transfer=async(f,v,meta)=>{if(v.from===v.to){flash('اختر حسابين مختلفين',true);return;}const id=uid();if(await write('transfers',id,Object.assign({id,from:v.from.trim(),to:v.to.trim(),date:v.date,amount:amt(v.amount),note:v.note},meta))){flash('تم التحويل');f.reset();renderQueued='force';render();}};
let frepFrom='', frepTo='';
function finReports(){
  const from=frepFrom||periodStart('month'), to=frepTo||today();
  const tx=data.tx.filter(t=>(t.date||'')>=from&&(t.date||'')<=to);
  const inc=tx.filter(t=>voucherKind(t)==='قبض').reduce((s,t)=>s+amt(t.amount),0), exp=tx.filter(t=>voucherKind(t)==='صرف').reduce((s,t)=>s+amt(t.amount),0);
  const byCat={}; tx.forEach(t=>{const k=voucherKind(t)+' — '+(t.category||'أخرى');byCat[k]=(byCat[k]||0)+amt(t.amount);});
  return `<div class="card"><h2>التقارير المالية</h2><div class="grid2" style="max-width:520px"><label>من<input type="date" id="frepFrom" value="${esc(from)}"></label><label>إلى<input type="date" id="frepTo" value="${esc(to)}"></label></div>
  <div class="kpis" style="margin-top:14px"><div class="kpi"><span>إجمالي القبض</span><b class="pos">${fmt(inc)}</b></div><div class="kpi red"><span>إجمالي الصرف</span><b>${fmt(exp)}</b></div><div class="kpi blue"><span>الصافي</span><b>${fmt(inc-exp)}</b></div></div>
  ${subTable(['البند','المبلغ'],Object.entries(byCat).sort().map(([k,v])=>`<tr><td>${esc(k)}</td><td>${fmt(v)}</td></tr>`).join(''))}
  <button class="sec" data-act="exportfin" style="margin-top:10px">تنزيل الحركات (CSV)</button></div>`;
}
document.addEventListener('change',e=>{if(e.target.id==='frepFrom'){frepFrom=e.target.value;renderQueued='force';render();}if(e.target.id==='frepTo'){frepTo=e.target.value;renderQueued='force';render();}});
async function saveCsv(name,rows){
  const csv='﻿'+rows.map(r=>r.map(x=>{const s=String(x??'').replace(/[\u2066-\u2069]/g,'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(',')).join('\n');
  try{const d=await window.claude.use('downloads');if(!d){flash('التنزيل غير متاح هنا',true);return;}await d.save({filename:name,data:csv});}catch(e){flash('لم يتم التنزيل',true);}
}
ACT_H.exportfin=()=>{const from=frepFrom||periodStart('month'),to=frepTo||today();saveCsv('حركات_مالية_'+from+'_'+to+'.csv',[['التاريخ','النوع','رقم السند','الجهة','البند','البيان','طريقة الدفع','الحساب','المبلغ (د.ك)']].concat(data.tx.filter(t=>(t.date||'')>=from&&(t.date||'')<=to).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(t=>[t.date,voucherKind(t),t.no,t.clientId?caseClientName(t):(t.staffId?staffName(t.staffId):(t.party||'المكتب')),t.category,t.description,t.method,t.account,amt(t.amount).toFixed(3)])));};
ACT_H.exportstmt=()=>{const c=clientMap[finClientId];let bal=0;saveCsv('كشف_حساب_'+(clientCode(c)||'')+'.csv',[['التاريخ','رقم السند','البيان','قبض (د.ك)','صرف (د.ك)','الرصيد (د.ك)']].concat(data.tx.filter(t=>t.clientId===finClientId).sort((a,b)=>(a.date||'').localeCompare(b.date||'')).map(t=>{const i=voucherKind(t)==='قبض';bal+=i?amt(t.amount):-amt(t.amount);return [t.date,t.no,(t.category||'')+' '+(t.description||''),i?amt(t.amount).toFixed(3):'',i?'':amt(t.amount).toFixed(3),bal.toFixed(3)];})));};

let repTab='roll', repFrom='', repTo='', repCourt='', repStaff='', repClient='', repStatus='';
const REPORTS=[['roll','رول الجلسات','رول جلسات المحكمة والخبراء'],['tasksr','الإجراءات','الإجراءات الإدارية الخاصة بالمكتب والقضايا'],['casesr','القضايا','تقرير حالة ونوع القضايا'],['verdicts','الأحكام','الأحكام الصادرة بجميع المحاكم'],['clientr','الموكل','إجراءات وجلسات وقضايا الموكل'],['courts','المحاكم','الجلسات وتوزيعها على المحاكم'],['moves','حركة الملف','حركة ملف القضية بالمكتب'],['attend','الإنابات','الحضور والتمثيل القانوني للجلسات'],['exec','التنفيذ','إجراءات التنفيذ'],['dist','توزيع القضايا','توزيع القضايا على المحامين'],['summary','ملخص المكتب','الأرقام الأساسية للمكتب']].filter(r=>!['casesr','verdicts','clientr','courts','attend','dist','summary'].includes(r[0]));
function repFilters(opts){
  const from=repFrom||today(), to=repTo||dayStr(7);
  return `<div class="grid2" style="margin-bottom:12px">${opts.includes('date')?`<label>من<input type="date" class="rf" data-k="from" value="${esc(from)}"></label><label>إلى<input type="date" class="rf" data-k="to" value="${esc(to)}"></label>`:''}${opts.includes('court')?`<label>المحكمة<select class="rf" data-k="court"><option value="">الكل</option>${optList(hearOpts('court'),repCourt)}</select></label>`:''}${opts.includes('staff')?`<label>الموظف<select class="rf" data-k="staff"><option value="">الكل</option>${data.staff.map(s=>`<option value="${esc(s.id)}"${repStaff===s.id?' selected':''}>${esc(staffFull(s))}</option>`).join('')}</select></label>`:''}${opts.includes('status')?`<label>الحالة<select class="rf" data-k="status"><option value="">الكل</option>${optList(CASE_STATUS,repStatus)}</select></label>`:''}${opts.includes('client')?`<label>الموكل<select class="rf" data-k="client"><option value="">اختر</option>${data.clients.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')).map(c=>`<option value="${esc(c.id)}"${repClient===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`:''}</div>`;
}
document.addEventListener('change',e=>{if(!e.target.classList||!e.target.classList.contains('rf'))return;const k=e.target.dataset.k,v=e.target.value;if(k==='from')repFrom=v;if(k==='to')repTo=v;if(k==='court')repCourt=v;if(k==='staff')repStaff=v;if(k==='client')repClient=v;if(k==='status')repStatus=v;renderQueued='force';render();});
let REP_ROWS=null, REP_NAME='';
function repTable(name,head,rows){REP_ROWS=[head].concat(rows);REP_NAME=name;return `<div class="toolbar" style="margin-bottom:6px"><div class="muted">${rows.length} سجل</div><div><button class="primary" data-act="repprint">🖨 طباعة التقرير</button> <button class="sec" data-act="repcopy">نسخ</button> <button class="sec" data-act="repcsv">تنزيل CSV (يفتح في Excel)</button></div></div>`+subTable(head,rows.slice(0,500).map(r=>`<tr>${r.map((x,ci)=>`<td>${head[ci]==='الرقم الآلي'?autoLink(x):esc(x)}</td>`).join('')}</tr>`).join(''));}
ACT_H.repcopy=()=>{if(!REP_ROWS)return;const txt=REP_ROWS.map(r=>r.join('\t')).join('\n').replace(/[\u2066-\u2069]/g,'');(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash('تم النسخ، يمكنك لصقه في Word أو Excel'),()=>flash('تعذر النسخ',true));};
ACT_H.repcsv=()=>{if(REP_ROWS)saveCsv(REP_NAME+'.csv',REP_ROWS);};
ACT_H.repprint=()=>{
  if(!REP_ROWS){flash('لا يوجد تقرير للطباعة',true);return;}
  const title=((REPORTS.find(r=>r[0]===repTab)||[])[1])||'تقرير';
  const f=[];
  if(['roll','verdicts','courts','attend'].includes(repTab)) f.push('الفترة: من '+(repFrom||today())+' إلى '+(repTo||dayStr(7)));
  if(repTab==='roll'&&repCourt) f.push('المحكمة: '+repCourt);
  if(repTab==='tasksr'&&repStaff) f.push('الموظف: '+staffName(repStaff));
  if(repTab==='casesr'&&repStatus) f.push('الحالة: '+repStatus);
  if(repTab==='clientr'&&repClient) f.push('الموكل: '+clientName(repClient));
  const [head,...rows]=REP_ROWS;
  const inner=(f.length?`<div class="pfil">${f.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'')+`<table><thead><tr><th>#</th>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${i+1}</td>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${head.length+1}">لا توجد بيانات</td></tr>`}</tbody></table>`;
  savePrint(title,inner,{count:rows.length});
};
ACT_H.reptab=t=>{repTab=t.dataset.v;renderQueued='force';render();if(window.matchMedia&&matchMedia('(max-width:700px)').matches)setTimeout(()=>{const b=document.querySelector('[data-act="reptab"]');const c=b&&b.closest('.card');const n=c&&c.nextElementSibling;if(n)window.scrollTo(0,Math.max(0,n.getBoundingClientRect().top+window.scrollY-70));},120);};
function repBody(){
  const from=repFrom||today(), to=repTo||dayStr(7);
  const ses=allSessions();
  if(repTab==='roll'){const r=ses.filter(x=>x.s.date>=from&&x.s.date<=to&&(!repCourt||(x.d.info||{}).court===repCourt)).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s))).map(x=>{const k=caseOfCode(x.code)||{};const i=x.d.info||{};return [x.s.date,fmtTime(x.s.time),i.court||'',i.hall||'',i.level||'',cnoT(i.no),i.auto||'',caseClientName(k)+crTxt(k,x.d),k.opponent||'',x.s.type,whoLabel(x.s),x.s.decision];});
    return repFilters(['date','court'])+repTable('رول_الجلسات_'+from+'_'+to,['التاريخ','الوقت','المحكمة','الدور/القاعة','الدرجة','رقم القضية','الرقم الآلي','الموكل','الخصم','النوع','الحضور','القرار السابق'],r);}
  if(repTab==='tasksr'){const r=data.tasks.filter(t=>(!repStaff||t.staffId===repStaff)&&(!repStatus||true)).sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map(t=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;return [t.title,staffName(t.staffId),k?k.code:'',caseClientName(t),t.start||'',t.due||'',t.priority||'',taskStatus(t),fmt(t.cost||0)];});
    return repFilters(['staff'])+repTable('تقرير_الإجراءات',['الإجراء','أوكل إلى','القضية','الموكل','البدء','الانتهاء','الأهمية','الحالة','التكلفة'],r);}
  if(repTab==='casesr'){const r=data.cases.filter(k=>!repStatus||k.status===repStatus).map(k=>{const d=(HEAR[k.code]||[]);const last=d[d.length-1]||{};return [k.code,k.fileNo||'',caseClientName(k)+crTxt(k),k.opponent||'',k.subject||'',k.status||'',k.start||'',(last.info||{}).level||'',(last.info||{}).court||'',(last.info||{}).type||''];});
    const by={};data.cases.forEach(k=>{by[k.status||'—']=(by[k.status||'—']||0)+1;});
    return repFilters(['status'])+`<div class="kpis">${Object.entries(by).map(([k,v])=>`<div class="kpi"><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>`+repTable('تقرير_القضايا',['كود القضية','رقم الملف','الموكل','الخصم','الموضوع','الحالة','البدء','آخر درجة','المحكمة','النوع'],r);}
  if(repTab==='verdicts'){const r=[];for(const code in HEAR)for(const d of HEAR[code]){if(!d.verdict)continue;if(d.verdict.date<from||d.verdict.date>to)continue;const k=caseOfCode(code)||{};r.push([d.verdict.date,code,caseClientName(k)+crTxt(k,d),(d.info||{}).level||'',(d.info||{}).court||'',cnoT((d.info||{}).no),d.verdict.result||'',d.verdict.text||'']);}r.sort((a,b)=>b[0].localeCompare(a[0]));
    return repFilters(['date'])+repTable('تقرير_الأحكام_'+from+'_'+to,['تاريخ الحكم','القضية','الموكل','الدرجة','المحكمة','رقم القضية','النتيجة','المنطوق'],r);}
  if(repTab==='clientr'){if(!repClient)return repFilters(['client'])+'<div class="empty">اختر موكلاً</div>';const cs=data.cases.filter(k=>caseHasClient(k,repClient));const r=[];cs.forEach(k=>{(HEAR[k.code]||[]).forEach(d=>{(d.sessions||[]).forEach(s=>r.push([k.code,k.subject||'',(d.info||{}).level||'',(d.info||{}).court||'',s.date,s.type,whoLabel(s),s.decision]));});});r.sort((a,b)=>b[4].localeCompare(a[4]));const tk=data.tasks.filter(t=>t.clientId===repClient);
    return repFilters(['client'])+`<div class="kv"><div><span>عدد القضايا: </span><b>${cs.length}</b></div><div><span>المتداولة: </span><b>${cs.filter(k=>k.status==='متداولة').length}</b></div><div><span>الإجراءات: </span><b>${tk.length}</b></div></div>`+repTable('تقرير_الموكل_'+clientName(repClient),['القضية','الموضوع','الدرجة','المحكمة','تاريخ الجلسة','النوع','الحضور','القرار'],r);}
  if(repTab==='courts'){const m={};ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const c=(x.d.info||{}).court||'—';m[c]=(m[c]||0)+1;});const r=Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v]);
    return repFilters(['date'])+repTable('الجلسات_حسب_المحكمة',['المحكمة','عدد الجلسات'],r);}
  if(repTab==='moves'){const r=[];data.cases.forEach(k=>(k.moves||[]).forEach(m=>r.push([k.code,caseClientName(k)+crTxt(k),staffName(m.staffId),m.start||'',m.end||'',m.end?'سُلِّم':m.staffId==='office'?'في المكتب':'لديه الآن',m.notes||''])));r.sort((a,b)=>b[3].localeCompare(a[3]));
    return repTable('حركة_الملفات',['القضية','الموكل','الموظف','الاستلام','التسليم','الحالة','ملاحظات'],r);}
  if(repTab==='attend'){const m={};ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const id=whoStaffId(x.s);const st=id?data.staff.find(z=>z.id===id):null;const w=st?staffFull(st):whoLabel(x.s);m[w]=(m[w]||0)+1;});const r=Object.entries(m).sort((a,b)=>b[1]-a[1]);
    return repFilters(['date'])+repTable('الإنابات_والحضور',['الحاضر','عدد الجلسات'],r);}
  if(repTab==='exec'){const r=[];data.cases.forEach(k=>(k.exec||[]).forEach(x=>r.push([k.code,caseClientName(k)+crTxt(k),x.type||'',x.req||'',x.end||'',x.place||'',x.belongs||'',x.notes||''])));
    return repTable('إجراءات_التنفيذ',['القضية','الموكل','نوع التنفيذ','تاريخ الطلب','الانتهاء','المكان','يعود إلى','ملاحظات'],r);}
  if(repTab==='dist'){const m={};data.cases.forEach(k=>{const ids=new Set([k.lawyerId,...(k.parties||[]).map(p=>p.staffId)].filter(Boolean));if(!ids.size)ids.add('');ids.forEach(id=>{m[id]=m[id]||{all:0,open:0};m[id].all++;if(k.status==='متداولة')m[id].open++;});});const r=Object.entries(m).map(([id,v])=>[id?staffName(id):'غير موزعة',v.all,v.open]).sort((a,b)=>b[1]-a[1]);
    return repTable('توزيع_القضايا',['المحامي','كل القضايا','المتداولة'],r);}
  if(repTab==='summary'){const t0=today();const up=ses.filter(x=>x.s.date>=t0).length;const open=data.tasks.filter(t=>taskStatus(t)!=='منجز');const inc=data.tx.filter(t=>voucherKind(t)==='قبض').reduce((s,t)=>s+amt(t.amount),0),exp=data.tx.filter(t=>voucherKind(t)==='صرف').reduce((s,t)=>s+amt(t.amount),0);
    const r=[['الأفراد',data.staff.length],['الموكلون',data.clients.length],['القضايا',data.cases.length],['القضايا المتداولة',data.cases.filter(k=>k.status==='متداولة').length],['الجلسات القادمة',up],['الإجراءات غير المنجزة',open.length],['الإجراءات المتأخرة',open.filter(t=>t.due&&t.due<t0).length],['العقود السارية',data.contracts.filter(c=>c.status==='ساري').length],['إجمالي القبض',fmt(inc)],['إجمالي الصرف',fmt(exp)],['الصافي',fmt(inc-exp)]];
    return repTable('ملخص_المكتب_'+t0,['البند','القيمة'],r);}
  return '';
}
function repView(){
  return `<div><div class="card" style="padding:10px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px">${REPORTS.map(([v,l,d])=>`<button class="kpi${repTab===v?' blue':''}" style="flex:0 1 240px;min-width:180px;margin:0;display:block;text-align:right" data-act="reptab" data-v="${v}"><b style="font-size:15px;display:block">${l}</b><span style="font-size:12px">${d}</span></button>`).join('')}</div>
  <div class="card"><h2>${esc((REPORTS.find(r=>r[0]===repTab)||[])[1]||'')}</h2>${repBody()}</div></div>`;
}

const OFFICE_NAME='مكتب المحامية نادية الرويعي للمحاماة والاستشارات القانونية';
function printDoc(title,inner){
  const stamp=fmtAt(kwNow())+' (توقيت الكويت)';
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  @page{size:A4;margin:14mm}
  body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;color:#222;font-size:12.5px;margin:0}
  .hdr{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #4a9be0;padding-bottom:8px;margin-bottom:14px}
  .hdr h1{font-size:17px;margin:0;color:#2b6cb0}.hdr .o{font-size:13px;font-weight:600}.hdr .d{color:#666;font-size:11px}
  h2{font-size:15px;color:#2b6cb0;margin:14px 0 8px}h3{font-size:13.5px;margin:12px 0 6px}
  table{width:100%;border-collapse:collapse;margin-bottom:10px;page-break-inside:auto}tr{page-break-inside:avoid}
  th,td{border:1px solid #cfd8e3;padding:5px 6px;text-align:right;vertical-align:top}th{background:#eef4fb}
  .kv,.grid2{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 14px;margin-bottom:10px}.kv span,.muted{color:#666}
  .tag{border:1px solid #cfd8e3;border-radius:10px;padding:0 6px}.verdict{background:#f3f7f1;border:1px solid #d4e5cf;padding:6px;margin:6px 0}
  .deg{border:1px solid #cfd8e3;border-radius:8px;padding:8px;margin-bottom:10px;page-break-inside:avoid}
  .kpis{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.kpi{border:1px solid #cfd8e3;border-radius:8px;padding:6px 10px;display:flex;gap:10px}
  .bar{display:grid;grid-template-columns:140px 1fr 60px;gap:6px;align-items:center;margin:3px 0}.bar i{display:block;height:9px;background:#4a9be0;border-radius:4px}
  .item{display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding:5px 0}
  .sign{display:flex;justify-content:space-between;margin-top:40px}.sign div{width:30%;border-top:1px solid #999;text-align:center;padding-top:4px}
  .ftr{margin-top:16px;border-top:1px solid #ddd;padding-top:6px;color:#888;font-size:10.5px;text-align:center}
  .noprint{margin:10px 0;text-align:center}@media print{.noprint{display:none}}
  </style></head><body>
  <div class="noprint"><button onclick="window.print()" style="font-size:15px;padding:8px 22px">طباعة</button></div>
  <div class="hdr"><div style="display:flex;align-items:center;gap:12px"><img src="${new URL('icons/logo.png',location.href).href}" alt="" style="height:60px;width:auto"><div><div class="o">${esc(OFFICE_NAME)}</div><h1>${esc(title)}</h1></div></div><div class="d">تاريخ الطباعة: ${esc(stamp)}</div></div>
  ${inner}
  <div class="ftr">نظام إدارة المكتب القانوني</div>
  <script>window.addEventListener('load',function(){setTimeout(function(){window.print()},400)})<\/script>
  </body></html>`;
}
function cleanForPrint(el){
  try{el.querySelectorAll('.dttxt').forEach(t=>t.setAttribute('value',t.value));}catch(e){}
  const c=el.cloneNode(true);c.querySelectorAll('.dthid,.dtbtn').forEach(x=>x.remove());
  // أزرار تحمل بيانات (كود القضية...) تتحول إلى نص بدل حذفها، وروابط واتساب والتذكير تُحذف
  c.querySelectorAll('a.walink,[data-act=remind],[data-act=wa]').forEach(x=>x.remove());
  c.querySelectorAll('button').forEach(b=>{const t=b.textContent.trim();if(/^[\d٠-٩][\d٠-٩\-\/ ]*$/.test(t)||['opencase','hear','openclient','opentask'].includes(b.dataset.act)){const sp=document.createElement('span');sp.textContent=t;b.replaceWith(sp);}});
  c.querySelectorAll('a').forEach(a=>{a.textContent=a.textContent.replace(/\s*↗/g,'');});
  c.querySelectorAll('th,td').forEach(x=>{x.style.width='';x.style.minWidth='';x.style.maxWidth='';x.removeAttribute('width');const t=x.textContent.trim();if(t.length<=24&&/^[\d\s:\/\-().APMapm]+$/.test(t))x.style.whiteSpace='nowrap';});
  c.querySelectorAll('button,form,input,textarea,.seg,.noprint,datalist,script,.note').forEach(x=>{if(x.tagName==='INPUT'&&x.type!=='hidden'&&x.closest('label')&&!x.closest('thead')&&!x.closest('form')){const s=document.createElement('span');s.textContent=x.value;x.replaceWith(s);}else x.remove();});
  c.querySelectorAll('select').forEach(sel=>{if(sel.closest('thead')){sel.remove();return;}const s=document.createElement('span');s.textContent=sel.selectedOptions[0]?sel.selectedOptions[0].text:'';sel.replaceWith(s);});
  c.querySelectorAll('thead tr').forEach(tr=>{if(!tr.textContent.trim())tr.remove();});
  c.querySelectorAll('.scroll').forEach(x=>{x.style.maxHeight='none';x.style.overflow='visible';});
  c.querySelectorAll('img').forEach(x=>{if(!String(x.src).startsWith('data:'))x.remove();});
  c.querySelectorAll('table').forEach(tb=>{const rows=[...tb.rows].filter(r=>!(r.cells.length===1&&r.cells[0].colSpan>1));if(!rows.length)return;const n=Math.max(...rows.map(r=>r.cells.length));if(!rows.every(r=>r.cells.length===n))return;for(let i=n-1;i>=0;i--){if(rows.every(r=>!r.cells[i].textContent.trim()&&!r.cells[i].querySelector('img')))[...tb.rows].forEach(r=>{if(r.cells.length===n)r.deleteCell(i);});}});
  return c.innerHTML;
}
async function savePrint(title,inner,opt){
  let a=document.getElementById('printArea');if(!a){a=document.createElement('div');a.id='printArea';document.body.appendChild(a);}
  const stamp=fmtAt(kwNow())+' (توقيت الكويت)';
  opt=opt||{};
  // تنسيق موحّد لكل صفحات الطباعة: ترويسة المكتب (الاسم يميناً، الشعار والعنوان في الوسط، التاريخ يساراً)
  // والصفحات المتعددة تُلف بجدول يكرر هامشاً علوياً وسفلياً في كل صفحة (بدل ترويسة المتصفح)
  const head=opt.bare?'':`<div class="phdr"><div class="pr"><div class="po1">مكتب المحامية نادية الرويعي</div><div class="po2">للمحاماة والاستشارات القانونية</div>${opt.sub?`<div class="psub">${esc(opt.sub)}</div>`:''}</div><div class="pc"><img src="icons/logo.png?v=2" alt=""><div class="pt">${esc(title)}</div></div><div class="pl"><div>${esc(fmtAt(kwNow()))}</div>${opt.count!=null?`<div class="pn">العدد : ${esc(String(opt.count))}</div>`:''}</div></div>`;
  const single=!!opt.noFtr;
  a.innerHTML=`<div class="pdoc">${head}${inner}</div>`;
  a.querySelectorAll('.pdoc table:not(.pwrap) td').forEach(x=>{const t=x.textContent.trim();if((t.length<=24&&/^[\d\s:\/\-().APMapm]+$/.test(t))||(t.length<=18&&!x.querySelector('div')))x.style.whiteSpace='nowrap';});a.querySelectorAll('.pdoc table:not(.pwrap) th').forEach(x=>{const t=x.textContent.trim();if(t.length<=12&&!x.querySelector('br'))x.style.whiteSpace='nowrap';});
  // اختيار اتجاه الورقة قبل الطباعة: الاقتراح «أفقي» للجداول العريضة (7 أعمدة فأكثر) و«عمودي» لغيرها
  const cols=Math.max(0,...Array.from(a.querySelectorAll('table tr:first-child')).map(r=>r.children.length));
  const suggest=cols>=7?'landscape':'portrait';
  const orient=opt.orient||await pickOrient(title,suggest,cols);if(!orient){a.innerHTML='';return;}
  setPageOrient(orient,{margin:opt.margin,run:single?'':title});
  document.body.classList.add('printing');try{logAudit('طباعة','meta','print',{name:title+' — '+(orient==='landscape'?'أفقي':'عمودي')});}catch(e){}
  // التنظيف بعد إغلاق نافذة الطباعة (afterprint)؛ مهم للآيفون لأن الطباعة فيه لا توقف الصفحة
  const done=()=>{document.body.classList.remove('printing');setPageOrient('portrait');};
  window.addEventListener('afterprint',done,{once:true});
  setTimeout(()=>{window.print();setTimeout(done,20000);},150);
}
function setPageOrient(o,cfg){document.body.classList.toggle('p-land',o==='landscape');let st=document.getElementById('pgSize');if(!st){st=document.createElement('style');st.id='pgSize';document.head.appendChild(st);}
  // ترقيم الصفحات (1 / 6) أسفل كل صفحة، واسم المكتب والتقرير أعلى كل صفحة، عبر هوامش @page (تُلغي ترويسة المتصفح)
  cfg=cfg||{};const m=cfg.margin||(o==='landscape'?'16mm 10mm 14mm':'17mm 12mm 14mm');const q=x=>'"'+String(x).replace(/["\\]/g,'')+'"';
  const num='@bottom-left{content:counter(page) " / " counter(pages);text-align:left;direction:ltr;unicode-bidi:isolate;font-size:9pt;color:#555;font-family:Tahoma,Arial,sans-serif;vertical-align:top;padding-top:2mm}';
  const run=cfg.run?'@top-right{content:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 xmlns:xlink=%27http://www.w3.org/1999/xlink%27 width=%278.65mm%27 height=%277mm%27 viewBox=%270 0 136 110%27%3E%3Cimage width=%27136%27 height=%27110%27 xlink:href=%27data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIgAAABuCAMAAADLeav/AAAAwFBMVEXWzKjc493atGK8m1bmp1/esqO4sXWzrqP/AAB9fQbTw5i2izaqWALGr3vOuIW4c3L9f320sibyz3my5fa8omn/fwB8CAD42oS8pXTWxJR4//+vu+zWnBTCr4LPuoQA//9yrP/BlDrMzGY/f/9/f/++rIH/AP/b2MQAAADMplf8/v7WtWrJqmbGqWmqqlXGq27LuIrEnEvoxXLNs3a9fz3KuZDFq3LMt4XSx6nLsnjPs3L//39/f3/Ksnv//wDFrHQTVbY7AAAAQHRSTlMhE/ntBxUHFAECT/0DVJIDAgP/B6YCAv9WjwIKBE3QAQT+BQQCRwFPAPwE9+/QA65P/P6uBDSQbCqOzwICcwFxIcP9PAAAEipJREFUeNrdWwd720iSRWQSk6LTeDbc7l2jAxo5EuD//1f3qgEmSbYlS97xt5ixAkU0Hiq8elUNWuw3Oaz/OiC8/z2A7Mz/v4NFbPt3sMiOdaLJ2favBrJlVpAkd2z5VwPZscpNnDsW/uWu2bC9UP5y+xsEK5fFXx+s/i5XjhDqzvb5fwgIb5++5C8fWBfESRK4gLEMnxBb6/fvDeTp/XKKT27VsZsksbuwiEzC2cVbZr/CIpZ1gaUHDB5p142vYgISu66O8I7z7OlZjpdm7wlky3IZ6LOaQjD2KoivcBAQ8z1QK/sMSsiiIND2/D2BZOwuiIOqHeKEewaGwEswxGARmCaOA6lWMEE2lB4vLPCS9eNC9AogHlsFsWLsPsNxDxgflRBBIHVZlUGAH10775QMAkeojxQc8ywD10YAas/7dwTizyLEgq6G36Z7dfMhEaozK1j5dJKbn/IicBy8/nE6GG7lxHHxAs61XkOfhXBdeLxb7fepTG4+iCEevHZMqO02ozoMhxFGXez3OghwBvKavx8QziwppGvpQDgO3bQo6KYzTk7rlB0ObNYOmSRFkiSOE6j9Wgj5kWXvByRje6VrN2f2qihwtx+/UFKYi89ZmkTHa3FjlsnHoij2SHe9bvQdu38/IHPmlnp1V5wy8frkeZVoNj+juZMgyJWlcvfHaWO9hkVsvYpcvtlk4XWWheduR62pWHtBuZRbmccKzSW/2//QNy8GMsGSTO05fPNMCiCRO7zluaq8siVfue8XrD1Tq17tGfy9eQ5I+lyOTlkkuSUtC/Db9wEyhWcsWITRzT2uHA9Mi+qZyox00gWSLadv2fsAycgzBORWRTP/0R+XAPLcLXNmA4QlQYWKv49raMnIAGG1fuID3Ljw+5bxR1rR7wmAJXxz9vQ9gOCeJJ8bILmwHvMkcuNR0hy4OK1xCZzA6hTvegcgIUvXWAlArnlTziZP/AbXWMyKLuiCDxjgmgF+/3Yg8AyuZIB4bL1+7JsByAREfxHHk1nZ4K0EZM7/jGbW24FMWNlw6DEAmZjb5I+AdA7o5bNCNOzOObApARzpi8us0++XYOuF9N6Ar5YsBZDh58dAUGuYL5LVWZbuDGSfVYKAPBNarweyM3e1RaAAAlnnUZc7YSvHALlJ2fVZqNaKzbfGNbt7ss7krUDQyCnUzyXZYsNxQesSyYZFzgqkJ27E9HTb4OJuttkZIPwZ+D8BpKfgyEYgcDV48voyp0YgQkTHSGgNF/MRyM4QbPs2IC3zXHLwCGTTIzv6SyB50g1ADJXzIxeHbASCMPs+zVsvovc7U+nA5AQE9OB6FzfXIiw7Yi6xoEAoBxa13VXvG2FHX7N+7/LZm4DwHceSG5JjKQHBbQLY5FKrCFDorRAT/JFLssQGtd9mfGQ1DsvYbs79NwDp71mkzNuuKWtgXW9GJbi/yCoAuf7cJPluAlAS14X5NE1uZgZIb+xZsPlbLHLL7zTdGv/MVfe3/zFGciP+iHhTCiGwyYTtE/AaznIXFCzkGpv9DS8wqDv+00AQh41CC6fMgS5ONQ1+cF1HnQiKwysNDKZBaB6AJMUMreh4jjmrGc5ylP5WnFg/DNQuCf4xdLVo59DMfEDLErhX/whO2dgzDiB/sDr5SOQmEsXuHNMK01nO8ayrqwDW6X8KiMcitJUuHYQEnaWgPjN2A3lR+BvBl6y46XCCB5z8js66Gs8aT6JmS/GfBGI6lFWNXhu9NPoqgf8AY+Gt8rP33LNU3M5Yd1PDl1Mp3JW1+hhpJzA4qB8j8CqKIuttRc+qNR3pcGj98dHfCQhWihKqNb5sbIMyTy/P+npZwPhrgYTh0/o98Sy/bdvdmAYeq1FlDJCQ3Ur5GX1NGz630o6x5+XAC4WRt1wur8PM8yaT7PqCDGZhtgkBJMFKedIgAm6VtA3AXWjOCj0v9EL8vL3I+GrIuv61fc3OPwHgtlVVeW7l0+mXsfs0gmQqmlswGIBcSI/55UTaj0zfnl4qpRcBQf84fLeistZKor+nPEjoS5PWqykaqQ9RFqLq3YLXCMhlq5ufOIeKMnBCZDWglJAKU/syIHwIEXtRa1zeEeA0XRf7/b6u06YBR9zcJCLVScnYF4FIAa9d6BWImVSqIzJuRFY74R0FNjr7sS3+ERATcgChpONIlXaRf7Ed8tnP9zXQfACYOgebTHcw+kVvEbJCrlfnokihOkM9NkC1OYqD7wLpaWTKo1oKgCiOHDBHpz8xEXg98PV0VdBcRjQSVWayLWCRi8mAzY7o+TQkMeExe52kFYAUatjU+A6QnjqiqlaEoquMj5dZuOW89bOzMOszUms+xQyChkZsxaP+E0qyPmkiEHDB2KIRTZLee9v92IJY3yl3MEYqnUDVZn7n+eTmnTdi+DKdTn2kzfTv9Nsfvmj8woRw7a9FtAsvarNy0ahDLiJAFpztNeqGWNiLBf66ksOA7VtA2hnjpQqcwIySWdZSvu/MbfEqQpgaC5ANkDZfK+gAuNzWiGZHSijXCT/bVZIisOaAdj3nGmleKq6GhNN6VclhmmR9IzhAkwMMsk07MBfNwaYRxWbiYBlziKGw6rUQX65Ba6lGaRFpxY6t7pzdxTKoTaggbiFccoGb+USQA7Hio6a2nlfLzNKoVgMMfpz+2525TFOv4JRbevnvUz/ap8hhmAYX75Ka5Rrri/o4B+/ZXaDTQBcyKOhPJSRb2qVCpGVl2zRSMm+0ntUgdi2DAFnG5uHjgCmip9uZ/ldN7NZZZaLhvZpKvkQwHMZsiBI3EMoJgqqKIIFTWLS2Rnup6BtA+iWrFBbCPc3OYCBghKpzTlsUDCq6GioFb6cmhfwGSKSC4SdZJKDKgqBZHP0zZ3yx4NyyRlgL2uWY+zu+69nw4lMg4N0Sq5BcHlcBHQPGIWyXthLrwknQwYTtoWJ50NWO0T80zokczTuYNEgtNmvNpbkZcCHctwcd77Xfr74t40UQB4VtRspjwOSQODo3yTNhkUwcF+Sy314fd3Hwrjop96TDZJovHIV4omVkyUYC6aESjhWo989mo7tngQCHxgLdSTR4tKRDMGbm7KkVrYXFoxJx5tNcb8I6ofN5gWJT6QCZGkAt2x7Bx0pEcK25XFQCVvhCFd+Ce4IY5j2YA/czhVdK2qw7U48DsTcJKcMN9Q8SCdP9E4wRKBKHWMGDJUqJxTqOm+l77someimQEUd1auNoA8oBKxzClrO8LCtSaOwjkraBRXbgBVB76tRsaUlp5drkjFnaTmEUVbE571mev3iGxuf8EY4l2wfkJzbf8MGfvsTtI4JYiQxcN9S6AYkkcUzxrYIFbRXh8mu0u1gnkoiU/eDp2UuBoGEPaNvrgGO2IRwRJJV1NkmGIEhU1CWobOvavBckrik2pFrLIF8uOWVM0JDhrkdmROxvw5daxKPt2yA62SNjBXUvM1vKpjQai4Asphr1WDRTdA9juccl/NRcPaBw4m6wwC1JMgp69prYwGfzlw58Q7ZAA1SexqEZ7AEcnrVeNwthxrxwDbVIEVxRIDSOqpNfM6BVBgnIw5UVXw/RsZw+kKvIsEv+IiC7uS2v4rNR0JQWsIArl41MZWcueo/+NrV1IkWCalH1B921axGnvKI0AVIaiLOFism+bJoxiyAW7Lv7AtbJIDqOFT/C3rKKbmPSmntF+dsc9gYCmTQVkdeBFlCraUQOTQznwkO8EFFvpZ/EwIz+BvoABKORx9RbeL4fHjuiJ0DIMVcwwCGiZltkUAFZ0XKVVqeT/gn9JRqaQxCQQzj1IHEAabO9s15IXjglKxOxNtFRsQ2A4ixHXZbLuTcJd4+BUOZexfVpKwY6HzZ+QPUv7kzBzylcueE3IYpKCvCnTyOqntUl6SiFeEKZSRvJCmfPvjbwD1Ut6I0MPqGtYWp+V6tVFE39qX87Xsjj50B8FsVXEnCO8g4GQeL+L/PXpMnKRqF+k1wSSa3RU4iaa6exadppk8b4g7ZsWIiwAog9/jGbZuYmOlZs2S4htBwIqmQ4hoao+/eUP7LIjAxyljEbY5A5vL9SHQRgU3J0kMbCyE+8AOrkykm5iQ7Ulp62bKhwI84ApKD2gSPyER2G0Chk61QXNR0pKU00RCT8iyj/fALiUYSok0EMt5VIYPRlLgrqYiCLXDmoIte3MImAxUGo9drLHlBhKpJDUKMyhgRlK0RXZsZWOIk0VoFf/riYdUxzCF9ozpsbBPFJPOO6ZJDsJLw5LW6Ss6JQnSMsLVRhENMEcZiWMim4DUeQQGRraiIL8clUFiwWBRrGqGg4tJuBdUCtzz5rU610k0ZnMdIyK76Kzzpnyt2z2Y4Hl0E9Cllz4LCp1c4FSO7TGllRrxWu61E0xnGD01Df8MKcS8XpXiE8tYROpmkaye00resuyqf25bMx1jgoi6/Od8iALND/AilzHlrUiFUFolCBplrwnMjv0UOnRZIs6sBUfethKLQdDwJcAHcBQguCtQk6CvEUOSbH5p38MbQhUTVh9+EZEOOZxdk26g6poE5VOaLCFdTG5ShAKdnHifJG2isQmASpU3RQ3eZExjg5gECVZFQ+ajBuc37Lb29v/SqPunRs3pV9nBtZg5oFmV080QBxHaxtTpOQ0qAwUiscKpDougZr0EaMJdb0kGJF5oA/MpwGncodA0eqw5rh40cDbquvdUOVdHbuGrAqeea8PHp9RGVdqbGmUmsxqLbQ6CCQPNuB5hdKonVM6R2fAs0fmEZagVOClMj3bBegh0YbjjYcW+enMzSEiBt3p6cdhm/Ezwg/CgG9GMjm/poTnWtB9plMCuGUlqDqEqDkkzNpJzoygevSnNfuv/VoQr/1Acbjl0CuhxDxx8YMvM0X9owtKMIcdFRDq3d2Eqk+uqkI0WFYnLolK3ZgkcLpsD4pTpKL7Sse6BpGJ1fuabYCn9fDUxjcRpgwe1XrYZat68MI6n7OrDIygVh13ScfTR0PJIDUAAK72bWuq9fgICDo+50r1x47N542C0umGsXdDFCiQe4Mh7M3BZceuKoHDcQpsrSkc5EkS0hZCgw+stHrgCC03UPSbGhyIdZ6XGrKK5I6sVxUf9IQeejcQ1ZZpWNiGI1sm00RmzZfkGoYSZVx7yF8jT1GIPYRCEdpWktRzsLpZhjEiTFt6Atk2o72NC1poUlZpHFAkiQjrSvBJ7Srugg0m7OfOB4BMcdeRH42qpKujqJ6dEzt0z4EiojoKpJj9p+46j26Za5il2RhGIKR1UufTnzeNe6h0vAwo/kji/QhMKv1IIppTAuxxUBi1FXUZCR1qN2xWgC2KQ1vsAgF6ynGW399C6IyTyW2RJrEJCCLzuCyOyjFaztwBr41t7/jCiS6NTVKFt/dZ/5h+sbRyCM0GqrShKh0hoVLmtig4aaRiSq6EoVU0RbmXkpdLqQ2ZW0zPDRgcIvDQj8BBHXsyq0HiyIYrTQRJT90FLEaHgwlqQUzOA66NgtajEpMJIy4R2cmLb4b5tuN9dMxAiAQrMOzNwjGQsrydmxWIVzXfOy2+N4lX6xQg8tBv5OanM0gqCNUlc04345+8hMD1rBb6l7FFgyw61G8qcU2PTcMjdoOQt1HFS3PdWpVNEVe08Mi6OXQcbfbBwCS9vxtH1gYY2SJYmOEUcY09fTZgRmtI6fuWTihubkSpVyv87lxVcSmsMyafjiIqr59CxBK/ytoVHoE5zQLNI8JdwXqDLgVPDPp7zRNbRyiLgpi1FmUnJSUWMjYe1gEdtcUJQ9DwD3ZXrQW9CSoh5rCOoXMlgtqEiw2DIWC+h1wHIDM0IG7KZu3j7b8wgmNoHgRuCTkQbkUkf9HVKbpTBp+yPJNn5l41GCZ1hcpfDZDP24acbrrKvQmUOeytKLCieP4E+1nUUan1XvY49SEE2VcxalNw+bdOMo1is5GnY2VmX9lfJQEAKKKgsZ2qmQ/eL7stUCITEiIl6PwOUQHFTx3/eeClx1A+kbCFvSwtTmI9bfsfYFQn5rSbne9sI0gsCvS706gO546iQycJgLh7PdGORJop7beyxyXMzQqMto8ACAVbWFIEcTaPORdNolUSXJo0mlv2c5pLO9x9guAMA6H2FEB4euaKOjMRyFm2RbxWrEIZD/bjU/2mvj0doz9EiDgkOWwGTi1R9E+z7bP76HzsOWM/TIgYJTN6WMPkyPH8smW+R77lcdzG0emIevZf/b47/sI5VuP/wcBnNjcf9AA1QAAAABJRU5ErkJggg==%27/%3E%3C/svg%3E") "  " '+q('مكتب المحامية نادية الرويعي')+';direction:rtl;text-align:right;font-size:9pt;font-weight:700;color:#000;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2mm}@top-left{content:'+q(cfg.run)+';font-size:8pt;color:#666;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2.5mm}':'';
  st.textContent='@media print{@page{size:A4 '+o+';margin:'+m+';'+num+run+'}'+(run?'@page :first{@top-right{content:""}@top-left{content:""}}':'')+'body.printing #printArea{padding:0}}';}
function pickOrient(title,suggest,cols){return new Promise(res=>{
  const w=document.createElement('div');w.id='orientWrap';
  const btn=(o,ic,l,d)=>`<button class="ob${o===suggest?' on':''}" data-o="${o}"><span class="oi ${o}">${ic}</span><b>${l}</b><small>${d}</small>${o===suggest?'<em>مقترح</em>':''}</button>`;
  w.innerHTML=`<div class="obox"><h3>اتجاه الطباعة</h3><div class="muted">${esc(title)}</div><div class="orow">${btn('portrait','','عمودي','للتقارير والنصوص')}${btn('landscape','','أفقي','للجداول العريضة')}</div>${cols>=7?`<div class="muted" style="font-size:12px">الجدول فيه ${cols} أعمدة، والأفقي يجعله أوضح</div>`:''}<button class="sec" data-o="">إلغاء</button></div>`;
  document.body.appendChild(w);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b&&e.target!==w)return;const o=b?b.dataset.o:'';w.remove();res(o||null);});
});}

ACT_H.print=t=>{
  const scope=t.closest('#panel')?$('#panel'):(t.closest('.card')||$('#view'));
  const h=scope.querySelector('h2'); const title=t.dataset.title||(h?h.textContent.trim():'طباعة');
  savePrint(title,cleanForPrint(scope));
};
ACT_H.printview=()=>{const titles={home:'الصفحة الرئيسية',staff:'إدارة الأفراد',clients:'قائمة الموكلين',cases:'القضايا',hear:'الجلسات',tasks:'إجراءات المكتب',acc:'المحاسبة',rep:'التقارير'};savePrint(titles[tab]||'طباعة',cleanForPrint($('#view')));};
function addPrintButtons(root){
  root.querySelectorAll('.card').forEach(card=>{
    if(card.querySelector(':scope > .pbtn, :scope > .toolbar .pbtn'))return;
    const h=card.querySelector(':scope > h2, :scope > .toolbar > h2'); if(!h)return;
    if(!card.querySelector('table,.item,.bar,.kv'))return;
    if(card.querySelector('[data-act="repprint"]'))return;
    const b=document.createElement('button'); b.className='sec pbtn'; b.dataset.act='print'; b.textContent='🖨 طباعة'; b.style.cssText='font-size:13px;padding:4px 10px';
    const tb=card.querySelector(':scope > .toolbar');
    if(tb){const right=tb.lastElementChild&&tb.lastElementChild!==h?tb.lastElementChild:null;if(right&&right.tagName==='DIV')right.prepend(b,document.createTextNode(' '));else tb.appendChild(b);}
    else{const w=document.createElement('div');w.className='toolbar';h.replaceWith(w);w.append(h,b);}
  });
}
function addPanelPrint(){const tb=$('#panel .toolbar');if(!tb||tb.querySelector('.pbtn'))return;const b=document.createElement('button');b.className='sec pbtn';b.dataset.act='print';b.textContent='🖨 طباعة';const last=tb.lastElementChild;if(last&&last.tagName==='DIV')last.prepend(b,document.createTextNode(' '));else tb.insertBefore(b,last);}
new MutationObserver(()=>addPanelPrint()).observe(document.getElementById('panel'),{childList:true});
ACT_H.printvoucher=t=>{const x=data.tx.find(y=>y.id===t.dataset.id);if(!x)return;const k=voucherKind(x);const party=x.clientId?caseClientName(x):(x.staffId?staffName(x.staffId):(x.party||''));
  const inner=`<table><tr><th style="width:25%">رقم السند</th><td>${esc(x.no||'')}</td><th style="width:25%">التاريخ</th><td>${esc(x.date)}</td></tr>
  <tr><th>${k==='قبض'?'استلمنا من السيد/ السادة':'صرفنا إلى السيد/ السادة'}</th><td colspan="3">${esc(party)}</td></tr>
  <tr><th>مبلغ وقدره</th><td colspan="3"><b>${fmt(x.amount)}</b></td></tr>
  <tr><th>وذلك عن</th><td colspan="3">${esc(x.category||'')} ${esc(x.description||'')}${x.contractId?' — عقد '+esc((data.contracts.find(c=>c.id===x.contractId)||{}).no||''):''}${x.caseId?' — القضية '+esc((data.cases.find(c=>c.id===x.caseId)||{}).code||''):''}</td></tr>
  <tr><th>طريقة الدفع</th><td>${esc(x.method||'نقدي')}</td><th>الحساب</th><td>${esc(x.account||'')}</td></tr>
  ${x.method==='شيك'?`<tr><th>رقم الشيك</th><td>${esc(x.chqNo||'')}</td><th>البنك / التاريخ</th><td>${esc(x.bank||'')} ${esc(x.chqDate||'')}</td></tr>`:''}</table>
  <div class="sign"><div>المستلم</div><div>المحاسب</div><div>المدير</div></div>`;
  savePrint('سند '+k+' رقم '+(x.no||''),inner);};
ACT_H.printinv=t=>{const i=data.invoices.find(x=>x.id===t.dataset.id);if(!i)return;
  const inner=`<div class="kv"><div><span>رقم الفاتورة: </span><b>${esc(i.no)}</b></div><div><span>التاريخ: </span>${esc(i.date)}</div><div><span>الحالة: </span>${esc(i.status)}</div></div><p>السادة/ <b>${esc(caseClientName(i))}</b> — ${esc(clientCode(clientMap[i.clientId]||{}))}</p>
  <table><thead><tr><th style="width:8%">#</th><th>البيان</th><th style="width:22%">المبلغ</th></tr></thead><tbody>${(i.items||[]).map((x,n)=>`<tr><td>${n+1}</td><td>${esc(x.desc)}</td><td>${fmt(x.amount)}</td></tr>`).join('')}<tr><th colspan="2">الإجمالي</th><th>${fmt(i.total)}</th></tr></tbody></table>
  <div class="sign"><div>المحاسب</div><div></div><div>الختم والتوقيع</div></div>`;
  savePrint('فاتورة رقم '+i.no,inner);};

const COL_AR={clients:'موكل',cases:'قضية',staff:'فرد',tasks:'إجراء',tx:'سند مالي',degrees:'درجة تقاضٍ',contracts:'عقد',invoices:'فاتورة',custody:'عهدة',transfers:'تحويل',hidden:'إخفاء',session:'الدخول',meta:'إعدادات',acks:'إقرار',staffPrivate:'بيانات خاصة لفرد',links:'ربط حساب'};
const NO_AUDIT=new Set(['audit','trash','meta']);
function recLabel(col,o){if(!o)return '';if(col==='degrees')return (o.case||'')+' — '+((o.info||{}).level||'درجة '+(o.deg||''));if(col==='tx')return (o.kind||'')+' '+(o.no||'')+' — '+fmt(o.amount);return String(o.name||o.title||o.subject||o.no||o.code||'').slice(0,80)+(col==='cases'&&o.code?' — '+o.code:'');}
async function logAudit(action,col,id,obj,extra){
  if(!db||NO_AUDIT.has(col))return;
  try{await db.collection('audit').doc(Date.now().toString(36)+'-'+uid()).set(Object.assign({at:kwNow(),by:myId||'',action,col,docId:id,label:recLabel(col,obj)},extra||{}));}catch(e){}
}
async function write(col,id,obj){
  if(!db){flash('لا يمكن الحفظ: القاعدة المشتركة غير متاحة الآن',true);return false;}
  const existed=!!(live[col]&&live[col][id]);if(obj&&typeof obj==='object'&&col!=='audit'){if(!existed&&!obj.cby){obj.cby=myId||'';obj.cat=kwNow();}else if(existed&&live[col][id].cby&&!obj.cby){obj.cby=live[col][id].cby;obj.cat=live[col][id].cat;}}const PREV_SNAP=existed?JSON.parse(JSON.stringify(live[col][id])):null;
  try{await db.collection(col).doc(id).set(obj);}
  catch(e){
    if(e&&e.code==='invalid_argument'){canWrite=false;flash('ليس لديك صلاحية التعديل في هذا النظام',true);render();}
    else if(e&&e.code==='quota_exceeded'){flash('امتلأت مساحة القاعدة المشتركة، احذف بعض السجلات',true);}
    else flash('تعذر الحفظ، حاول مرة أخرى',true);
    return false;
  }
  logAudit(existed?'تعديل':'إضافة',col,id,obj,Object.assign({details:auditDiff(col,existed?PREV_SNAP:null,obj)},(existed&&(col==='cases'||col==='degrees'))?{prev:PREV_SNAP}:{}));
  return true;
}
async function remove(col,id){
  if(!db){flash('لا يمكن الحذف: القاعدة المشتركة غير متاحة الآن',true);return false;}
  try{
    const isBase=(col==='clients'||col==='cases')&&id.startsWith('nadia-');
    const cur=(live[col]&&live[col][id])||(col==='clients'?clientMap[id]:null)||(col==='cases'?data.cases.find(k=>k.id===id):null)||null;
    await db.collection('trash').doc(col+'~'+id).set({col,docId:id,data:cur?JSON.parse(JSON.stringify(cur)):null,isBase,at:kwNow(),by:myId||'',label:recLabel(col,cur)});
    if(isBase) await db.collection('hidden').doc(id).set({col,at:kwNow(),by:myId||''});
    if(live[col]&&live[col][id]) await db.collection(col).doc(id).delete();
    logAudit('حذف',col,id,cur);
    return true;
  }catch(e){flash('تعذر الحذف',true);return false;}
}
let adminTab='audit', auditRows=null, trashRows=null, auditFilter='', auditUser='', auditDay='';
function adminView(){
  if(!isAdmin) return '<div class="card"><div class="empty">السجلات والنسخ الاحتياطي متاحة للمدير فقط.</div></div>';
  const tabs=[['users','المستخدمون'],['acks','الإقرارات'],['audit','سجل الحركات'],['trash','سلة المحذوفات'],['backup','النسخ الاحتياطي'],['dq','جودة البيانات'],['links','الحسابات']];
  let body='';
  if(adminTab==='dq') body=dqView();
  if(adminTab==='users') body=usersView();
  if(adminTab==='acks') body=acksView();
  if(adminTab==='links') body=linksView();
  if(adminTab==='audit'){
    if(auditRows===null){loadAudit();body='<div class="empty">جارٍ التحميل...</div>';}
    else{const f=auditFilter.toLowerCase();const rows=auditRows.filter(a=>(!auditUser||a.by===auditUser)&&(!auditDay||String(kwOf(a.at)).slice(0,10)===auditDay)&&(!f||srchHas(JSON.stringify(a),f)||srchHas(byName(a.by)||'',f))).map(a=>`<tr><td style="white-space:nowrap">${esc(fmtAt(a.at))}</td><td>${esc(byName(a.by)||'مستخدم')}</td><td><span class="tag"${a.action==='حذف'?' style="background:var(--red-soft);color:var(--red)"':''}>${esc(a.action)}</span></td><td>${esc(COL_AR[a.col]||a.col)}</td><td>${esc(a.label||'')}</td><td class="adet">${esc(a.details||'')}</td></tr>`).join('');
      body=`<div class="toolbar"><input id="auditQ" value="${esc(auditFilter)}" placeholder="بحث في السجل" style="min-width:200px"><select id="auditUser"><option value="">كل المستخدمين</option>${[...new Set(auditRows.map(a=>a.by).filter(Boolean))].map(u=>`<option value="${esc(u)}"${auditUser===u?' selected':''}>${esc(byName(u)||u.slice(0,6))}</option>`).join('')}</select><input type="date" id="auditDay" value="${esc(auditDay)}" style="width:auto"><button class="sec" data-act="auditreload">تحديث</button></div>`+subTable(['الوقت (الكويت)','المستخدم','العملية','النوع','السجل','التفاصيل'],rows)+`<div class="muted" style="margin-top:6px">يُعرض آخر 500 حركة.</div>`;}
  }
  if(adminTab==='trash'){
    if(trashRows===null){loadTrash();body='<div class="empty">جارٍ التحميل...</div>';}
    else body=subTable(['وقت الحذف','حذفه','النوع','السجل',''],trashRows.map(r=>`<tr><td>${esc(fmtAt(r.at))}</td><td>${esc(byName(r.by)||'مستخدم')}</td><td>${esc(COL_AR[r.col]||r.col)}</td><td>${esc(r.label||r.docId)}</td><td>${ro()?'':`<button class="sec" data-act="restore" data-id="${esc(r.id)}">استرجاع</button> ${isOwner?`<button class="del" data-act="purge" data-id="${esc(r.id)}">حذف نهائي</button>`:''}`}</td></tr>`).join(''))+`<div class="muted" style="margin-top:6px">أي سجل يُحذف من النظام ينتقل إلى هنا ويمكن استرجاعه. الحذف النهائي لصاحب النظام فقط.</div>`;
  }
  if(adminTab==='backup'){
    const m=(live.meta||{}).backup||{};
    const days=m.at?Math.floor((Date.parse(today())-Date.parse(kwDateOf(m.at)))/86400000):null;
    body=`<div class="kv"><div><span>آخر نسخة احتياطية: </span><b>${m.at?esc(fmtAt(m.at)):'لم تُؤخذ بعد'}</b></div><div><span>بواسطة: </span>${esc(byName(m.by)||'—')}</div><div><span>منذ: </span>${days==null?'—':days+' يوم'}</div></div>
    <p>تنزّل النسخة الاحتياطية كل بيانات النظام المشتركة (الموكلين، القضايا، الدرجات والجلسات المضافة، الأفراد، الإجراءات، المحاسبة) ومعها سجل الحركات كاملاً وإقرارات السرية، في ملف JSON واحد. السجل والإقرارات للأرشفة فقط ولا يغيّرهما الاسترجاع. احفظه في مجلد آمن خارج الجهاز (مثل OneDrive) مرة كل ثلاثة أيام على الأقل (يظهر تنبيه في أعلى النظام إذا مرّت 3 أيام دون نسخة).</p>
    <button class="primary" data-act="backup">تنزيل نسخة احتياطية الآن</button>${restoreBlock()}
<hr style="margin:16px 0"><h3>مواعيد الطعن (بالأيام، يبدأ العدّ من اليوم التالي لتاريخ الحكم)</h3><p class="muted">تُستخدم لحساب «آخر موعد للطعن» في الصفحة الرئيسية. يبدأ العدّ من اليوم التالي لصدور الحكم، فاليوم التالي هو اليوم الأول (مثال: حكم صادر في 1 ديسمبر والمدة 30 يوماً ← آخر يوم للطعن 31 ديسمبر). القيم الافتراضية: الاستئناف المدني والتجاري والأسرة 30 يوماً (م 141 مرافعات)، والمستعجل 15 يوماً، والتمييز 30 يوماً (م 153 مرافعات)، والاستئناف الجزائي 20 يوماً. راجعها وعدّلها حسب ما تعتمده في المكتب. الحساب تقريبي: لا يراعي بدء الميعاد من الإعلان في الأحكام الغيابية ولا امتداده بسبب العطلات.</p>
<form class="grid" data-form="settings" style="max-width:720px">${(()=>{const S=dlSettings();return `<label>استئناف مدني/تجاري/أسرة<input type="number" name="dl_civil" value="${S.civil}"></label><label>استئناف مستعجل<input type="number" name="dl_urgent" value="${S.urgent}"></label><label>استئناف جزائي<input type="number" name="dl_crim" value="${S.crim}"></label><label>تمييز مدني/تجاري/أسرة<input type="number" name="dl_cass" value="${S.cass}"></label><label>تمييز جزائي<input type="number" name="dl_casscrim" value="${S.cassCrim}"></label>`;})()}<button class="primary" type="submit">حفظ المواعيد</button></form>${isOwner?`<hr style="margin:16px 0"><h3>تنظيف سجل الحركات</h3><p class="muted">يحذف حركات السجل الأقدم من 6 أشهر (500 في كل ضغطة) حتى لا تمتلئ القاعدة. خذ نسخة احتياطية قبلها.</p><button class="sec" data-act="pruneaudit">حذف الحركات الأقدم من 6 أشهر</button>`:''}`;
  }
  return `<div class="card"><div class="toolbar"><h2>السجلات والنسخ الاحتياطي</h2></div><div class="seg">${tabs.map(([v,l])=>`<button class="${adminTab===v?'on':''}" data-act="admintab" data-v="${v}">${l}</button>`).join('')}</div>${body}</div>`;
}
async function loadAudit(){if(!db){auditRows=[];return;}try{const q=await db.collection('audit').orderBy('at','desc').limit(500).get();auditRows=q.docs.map(d=>Object.assign({id:d.id},d.data()));}catch(e){auditRows=[];flash('تعذر تحميل السجل',true);}renderQueued='force';render();}
async function loadTrash(){if(!db){trashRows=[];return;}try{const q=await db.collection('trash').orderBy('at','desc').limit(500).get();trashRows=q.docs.map(d=>Object.assign({id:d.id},d.data()));}catch(e){trashRows=[];flash('تعذر تحميل سلة المحذوفات',true);}renderQueued='force';render();}
ACT_H.admintab=t=>{adminTab=t.dataset.v;if(adminTab==='audit')auditRows=null;if(adminTab==='trash')trashRows=null;renderQueued='force';render();};
ACT_H.auditreload=()=>{auditRows=null;renderQueued='force';render();};
document.addEventListener('input',e=>{if(e.target.id!=='auditQ')return;auditFilter=e.target.value;clearTimeout(window.__aq);window.__aq=setTimeout(()=>{renderQueued='force';render();const i=$('#auditQ');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},300);});
ACT_H.restore=async t=>{const r=(trashRows||[]).find(x=>x.id===t.dataset.id);if(!r)return;
  try{if(r.isBase){await db.collection('hidden').doc(r.docId).delete();if(r.data&&r.data.by)await db.collection(r.col).doc(r.docId).set(r.data);}else if(r.data){await db.collection(r.col).doc(r.docId).set(r.data);}
    await db.collection('trash').doc(r.id).delete();logAudit('استرجاع',r.col,r.docId,r.data);flash('تم استرجاع السجل');trashRows=null;renderQueued='force';render();}catch(e){flash('تعذر الاسترجاع',true);}};
ACT_H.purge=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد الحذف النهائي';return;}try{await db.collection('trash').doc(t.dataset.id).delete();flash('حُذف نهائياً');trashRows=null;renderQueued='force';render();}catch(e){flash('تعذر الحذف',true);}};
// قراءة كل صفوف جدول على دفعات (للأرشفة في النسخة الاحتياطية)
async function fetchAllRows(t){const all=[];for(let off=0;off<200000;off+=1000){const {data}=await rest(t+'?select=id,data,updated_at&order=updated_at.asc,id.asc&limit=1000&offset='+off);const a=data||[];a.forEach(r=>all.push({id:r.id,at:r.updated_at,data:r.data}));if(a.length<1000)break;}return all;}
ACT_H.backup=async()=>{
  const out={system:'نظام إدارة المكتب القانوني',exportedAt:kwNow(),timezone:'Asia/Kuwait (UTC+3)',collections:{}};
  COLS.forEach(c=>{if(c==='meta')return;out.collections[c]=Object.values(live[c]||{});});
  try{const tq=await db.collection('trash').limit(1000).get();out.collections.trash=tq.docs.map(d=>Object.assign({id:d.id},d.data()));}catch(e){}
  flash('جارٍ تجهيز النسخة (مع سجل الحركات والإقرارات)...');
  try{out.collections.audit=await fetchAllRows('audit');}catch(e){flash('تعذر إضافة سجل الحركات إلى النسخة',true);}
  try{out.collections.acks=await fetchAllRows('acks');}catch(e){flash('تعذر إضافة الإقرارات إلى النسخة',true);}
  const n=Object.values(out.collections).reduce((s,a)=>s+a.length,0);
  try{const d=await window.claude.use('downloads');if(!d){flash('التنزيل غير متاح هنا',true);return;}await d.save({filename:'نسخة_احتياطية_'+today()+'.json',data:JSON.stringify(out)});
    await db.collection('meta').doc('backup').set({at:kwNow(),by:myId||'',records:n});flash('تم تنزيل النسخة الاحتياطية ('+n+' سجل)');}catch(e){flash('لم يتم تنزيل النسخة الاحتياطية',true);}
};
function backupReminder(){const m=(live.meta||{}).backup;if(dbState!=='ok'||!canWrite||!isAdmin)return '';if(!m||!m.at)return '<div class="note">لم تُؤخذ أي نسخة احتياطية للنظام بعد. <button class="sec" data-act="gobackup">خذ نسخة الآن</button></div>';const days=Math.floor((Date.parse(today())-Date.parse(kwDateOf(m.at)))/86400000);return days>=3?`<div class="note">آخر نسخة احتياطية منذ ${days} يوماً. <button class="sec" data-act="gobackup">خذ نسخة الآن</button></div>`:'';}
ACT_H.gobackup=()=>{tab='admin';adminTab='backup';renderQueued='force';render();};

// ===== ترقيم مركزي محمي بقفل حتى لا يأخذ مستخدمان الرقم نفسه =====
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SESSION_ID=Math.random().toString(36).slice(2,10);
// قفل قصير مشترك (لا يوجد فكّ يدوي للقفل؛ ينتهي تلقائياً بعد ثانيتين). نفس المستخدم يجدده فوراً
const LOCAL_Q={};
function withLock(name,fn){const prev=LOCAL_Q[name]||Promise.resolve();const run=prev.catch(()=>{}).then(()=>lockRun(name,fn));LOCAL_Q[name]=run.catch(()=>{});return run;}
async function lockRun(name,fn){
  if(db){const ref=db.collection('meta').doc('lk-'+name);const holder=(myId||'anon')+'-'+SESSION_ID;let ok=false;
    for(let i=0;i<30&&!ok;i++){try{const r=await ref.acquire({holder,ttlMilli:2000});ok=!!(r&&r.acquired);}catch(e){break;}if(!ok)await sleep(150+Math.random()*250);}
  }
  return fn();
}
async function allocNo(key,localMax){
  if(!db) return localMax+1;
  const ref=db.collection('meta').doc('ctr-'+key.replace(/[^A-Za-z0-9_\-.~:@+]/g,'_'));
  return withLock('ctr',async()=>{const sn=await ref.get();const last=Math.max(Number(sn.exists&&sn.data().last)||0,localMax);const n=last+1;await ref.set({last:n,at:kwNow()});return n;});
}
// إذا ترك المستخدم الرقم المقترح كما هو، يُحجز رقم جديد من العدّاد؛ وإن كتب رقماً بنفسه يُستخدم كما هو
async function finalNo(key,prefix,typed,localMax){
  const sug=prefix+(localMax+1);
  if(typed&&String(typed).trim()&&String(typed).trim()!==sug) return String(typed).trim();
  return prefix+(await allocNo(key,localMax));
}
const maxNum=(arr,get,re)=>{let m=0;arr.forEach(x=>{const v=String(get(x)||'');if(re&&!re.test(v))return;const n=Number(v.replace(/\D/g,''));if(n>m)m=n;});return m;};

// ===== تنظيف سجل الحركات الأقدم من 6 أشهر =====
ACT_H.pruneaudit=async t=>{
  if(!isOwner){flash('لصاحب النظام فقط',true);return;}
  if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد حذف الحركات الأقدم من 6 أشهر';return;}
  const cutoff=dayStr(-182); let n=0;
  try{const q=await db.collection('audit').where('at','<',cutoff).limit(500).get();for(const d of q.docs){await db.collection('audit').doc(d.id).delete();n++;}flash('حُذفت '+n+' حركة قديمة');}catch(e){flash('تعذر التنظيف',true);}
  auditRows=null;renderQueued='force';render();
};

// ===== بحث شامل من أعلى الصفحة =====
const normAr=s=>srchNorm(s).replace(/\s+/g,' ').trim();
var GS_IDX=null;
function gsIdx(){const n=Date.now();if(GS_IDX&&GS_IDX.c===data.clients&&GS_IDX.k===data.cases&&GS_IDX.s===data.staff&&GS_IDX.cl===data.clients.length&&GS_IDX.kl===data.cases.length&&GS_IDX.h===HEAR&&n-GS_IDX.t<60000)return GS_IDX;
  const ix={c:data.clients,k:data.cases,s:data.staff,cl:data.clients.length,kl:data.cases.length,h:HEAR,t:n};
  ix.C=data.clients.map(c=>[c,normAr([c.name,clientCode(c),c.phone,c.civilId,c.enName].join(' '))]);
  ix.K=data.cases.map(k=>{const degs=HEAR[k.code]||[];const extra=degs.map(d=>{const i=d.info||{};return [i.no,i.auto].join(' ');}).join(' ');return [k,normAr([k.code,k.fileNo,k.subject,k.opponent,caseClientName(k)+crTxt(k),extra].join(' '))];});
  ix.S=data.staff.map(s=>[s,normAr([staffFull(s),s.code,s.phone].join(' '))]);
  GS_IDX=ix;return ix;}
function globalSearch(term){
  const t=normAr(term); if(t.length<2) return null;
  const out={clients:[],cases:[],staff:[]};const ix=gsIdx();
  for(const [c,x] of ix.C){if(srchHasN(x,t)){out.clients.push(c);if(out.clients.length>=8)break;}}
  for(const [k,x] of ix.K){if(srchHasN(x,t)){out.cases.push(k);if(out.cases.length>=10)break;}}
  for(const [s,x] of ix.S){if(srchHasN(x,t)){out.staff.push(s);if(out.staff.length>=5)break;}}
  return out;
}
function renderSearch(term){
  const box=$('#gsr'); if(!box) return;
  const r=globalSearch(term);
  if(!r){box.style.display='none';return;}
  const sec=(title,items)=>items.length?`<div class="gs-h">${title}</div>${items.join('')}`:'';
  const html=sec('الموكلون',r.clients.map(c=>`<button class="gs-i" data-act="gsclient" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${esc(clientCode(c))} — ${esc(c.phone||'')}</small></button>`))
    +sec('القضايا',r.cases.map(k=>{const d=(HEAR[k.code]||[]).slice(-1)[0];const i=(d&&d.info)||{};return `<button class="gs-i" data-act="opencase" data-id="${esc(k.id)}"><b>${esc(k.code)} — ${esc(k.subject||'')}</b><small>${esc(caseClientName(k))}${crTag(k).replace(/ <span class="oppn">.*$/,'')} ضد ${esc(k.opponent||'')}<br>${numLine(i)}</small></button>`;}))
    +sec('الأفراد',(isAdmin?r.staff:[]).map(s=>`<button class="gs-i" data-act="${isAdmin?'editstaff':'gsstaff'}" data-id="${esc(s.id)}"><b>${esc(staffFull(s))}</b><small>${esc(s.role||'')} — ${esc(s.phone||'')}</small></button>`));
  box.innerHTML=html||('<div class="gs-h gs-nores" title="انقر لعرض تفاصيل النص المكتوب">لا توجد نتائج</div><div class="gs-dbg muted" dir="ltr" style="display:none;font-size:11px;padding:4px 10px 8px;word-break:break-all">'+esc(srchDbg(term))+'</div>'); box.style.display='block';
}
ACT_H.gsclient=t=>{$('#gsr').style.display='none';editClient(t.dataset.id);};
ACT_H.gsstaff=()=>{if(!isAdmin)return;$('#gsr').style.display='none';tab='staff';renderQueued='force';render();};
document.addEventListener('click',e=>{const b=$('#gsr');if(b&&!e.target.closest('#gsr')&&e.target.id!=='q')b.style.display='none';if(e.target.closest('.gs-i'))b.style.display='none';},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=$('#gsr');if(b)b.style.display='none';}if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes((document.activeElement||{}).tagName)){e.preventDefault();const q=$('#q');if(q)q.focus();}});

// ===== زر «+ جديد» =====
ACT_H.quickadd=t=>{const m=$('#qaMenu');m.style.display=m.style.display==='block'?'none':'block';};
document.addEventListener('click',e=>{const m=$('#qaMenu');if(m&&!e.target.closest('#qaWrap'))m.style.display='none';},true);
ACT_H.qa=t=>{$('#qaMenu').style.display='none';const v=t.dataset.v;
  if(v==='client'){editClient('');}
  if(v==='case'){caseClient='';ACT_H.newcase();}
  if(v==='task'){taskForm({},'');}
  if(v==='hearing'){pickCaseFor('hearing');}
  if(v==='contract'){if(!isAdmin){flash('للمدير فقط',true);return;}pickClientFor();}
  if(v==='voucher'){if(!isAdmin){flash('للمدير فقط',true);return;}tab='acc';finTab='office';renderQueued='force';render();}
};
function pickCaseFor(what){
  $('#panel').innerHTML=`<div class="toolbar"><h2>إضافة جلسة — اختر القضية</h2><button class="sec" data-act="close">إغلاق</button></div><input id="pickQ" placeholder="اكتب اسم الموكل أو رقم القضية أو الرقم الآلي" style="width:100%;margin-bottom:10px"><div id="pickRes"></div>`;
  $('#overlay').classList.add('show'); setTimeout(()=>{const i=$('#pickQ');if(i)i.focus();},50);
}
document.addEventListener('input',e=>{if(e.target.id!=='pickQ')return;const r=globalSearch(e.target.value);$('#pickRes').innerHTML=r?(r.cases.map(k=>`<button class="gs-i" data-act="hear" data-code="${esc(k.code)}"><b>${esc(k.code)} — ${esc(k.subject||'')}</b><small>${esc(caseClientName(k))}${crTag(k)}</small></button>`).join('')||'<div class="muted">لا توجد قضايا مطابقة</div>'):'';});

// ===== أعمالي =====
function myStaffId(){if(!myId)return '';const l=linkOf(myId);if(l&&data.staff.some(x=>x.id===l))return l;const s=data.staff.find(x=>x.userId===myId);return s?s.id:'';}

// ===== أين الملفات؟ + «لدى المكتب» في حركة الملف =====
// الملف الذي لا حركة مفتوحة له، أو آخر حركة مفتوحة له إلى «office»، يُعد «لدى المكتب» (عرض فقط، لا يُكتب شيء في القاعدة)
const FILE_OFFICE='office';
let whereQ='', whereWho='';
function fileHolder(k){const m=(k.moves||[]).find(x=>!x.end);return m&&m.staffId&&m.staffId!==FILE_OFFICE?{id:m.staffId,since:m.start||''}:{id:FILE_OFFICE,since:m?(m.start||''):''};}
function whereNo(k){const d=degsNewest(HEAR[k.code]||[]).find(x=>(x.info||{}).no);return d?cnoH(d.info.no):'';}
function whereRows(){const nq=srchNorm(whereQ.trim());
 const list=data.cases.map(k=>({k,h:fileHolder(k)})).filter(x=>{
  if(whereWho&&x.h.id!==whereWho)return false;if(!nq)return true;const k=x.k;
  const t=[k.code,k.fileNo,caseClientName(k),k.opponent,(k.opponents||[]).map(o=>o&&o.name).join(' '),x.h.id===FILE_OFFICE?'لدى المكتب':staffName(x.h.id),(HEAR[k.code]||[]).map(d=>{const i=d.info||{};const p=cnoParse(i.no);return [i.no,i.auto,p?p.n+' - '+p.y:'',p?p.n+'/'+p.y:''].join(' ');}).join(' ')].join(' ');
  return srchHasN(srchNorm(t),nq);});
 list.sort((a,b)=>(a.h.id===FILE_OFFICE)-(b.h.id===FILE_OFFICE)||(a.h.id===FILE_OFFICE?0:staffName(a.h.id).localeCompare(staffName(b.h.id),'ar'))||(b.h.since||'').localeCompare(a.h.since||'')||String(a.k.code).localeCompare(String(b.k.code),undefined,{numeric:true}));
 return list.map(({k,h})=>{const no=whereNo(k);return `<tr><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">${esc(k.code)}</button>${no?`<div class="muted wno">${no}</div>`:''}</td><td>${esc(caseClientName(k))}${crTag(k)}</td><td>${h.id===FILE_OFFICE?'<span class="tag">لدى المكتب</span>':`<span class="tag" style="background:#e3f6ea;color:var(--green)">${esc(staffName(h.id))}</span>`}</td><td>${esc(h.since||'—')}</td></tr>`;}).join('')||'<tr><td colspan="4" class="empty">لا توجد نتائج</td></tr>';}
function whereCard(){const cnt={};data.cases.forEach(k=>{const id=fileHolder(k).id;cnt[id]=(cnt[id]||0)+1;});const off=cnt[FILE_OFFICE]||0;
 const who=Object.keys(cnt).filter(id=>id!==FILE_OFFICE).sort((a,b)=>staffName(a).localeCompare(staffName(b),'ar'));
 if(whereWho&&!cnt[whereWho])whereWho='';
 return `<div class="card"><div class="toolbar"><h2>أين الملفات؟</h2></div><div class="muted" style="margin-bottom:8px">لدى الموظفين: <b>${data.cases.length-off}</b> — لدى المكتب: <b>${off}</b></div><div class="wfbar noprint"><input id="whereQ" value="${esc(whereQ)}" placeholder="بحث باسم الموكل أو رقم القضية" autocomplete="off"><select id="whereWho"><option value="">الكل</option><option value="${FILE_OFFICE}"${whereWho===FILE_OFFICE?' selected':''}>لدى المكتب (${off})</option>${who.map(id=>`<option value="${esc(id)}"${whereWho===id?' selected':''}>${esc(staffName(id))} (${cnt[id]})</option>`).join('')}</select></div><div class="tablewrap"><table class="wtab"><thead><tr><th>القضية</th><th>الموكل</th><th>الملف لدى</th><th>منذ</th></tr></thead><tbody id="whereBody">${whereRows()}</tbody></table></div></div>`;}
document.addEventListener('input',e=>{if(e.target.id!=='whereQ')return;whereQ=e.target.value;const b=$('#whereBody');if(b)b.innerHTML=whereRows();});
document.addEventListener('change',e=>{if(e.target.id!=='whereWho')return;whereWho=e.target.value;const b=$('#whereBody');if(b)b.innerHTML=whereRows();});
(()=>{const st=document.createElement('style');st.id='whereCss';st.textContent='.wfbar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}.wfbar input{flex:1;min-width:200px}.wfbar select{width:auto;min-width:150px}.wno{font-size:12px;margin-top:3px}';document.head.appendChild(st);})();

function mineView(){
  const sid=myStaffId(); const t0=today(), wk=dayStr(7);
  if(!sid){return `<div class="card"><h2>أعمالي</h2><p>اختر اسمك لتظهر لك إجراءاتك وجلساتك (يربطه المالك تلقائياً عند إنشاء حسابك):</p><div class="grid2" style="max-width:520px"><label>أنا<select id="linkMe"><option value="">اختر اسمك</option>${data.staff.map(s=>`<option value="${esc(s.id)}">${esc(staffFull(s))}</option>`).join('')}</select></label></div><button class="primary" data-act="linkme" style="margin-top:10px">ربط</button><div class="muted" style="margin-top:6px">تُجرى هذه الخطوة مرة واحدة فقط، ويراجعها المدير من «السجلات ← الحسابات».</div></div>`+whereCard();}
  const me=data.staff.find(s=>s.id===sid); const nm=staffFull(me);
  const tasks=data.tasks.filter(t=>t.staffId===sid&&taskStatus(t)!=='منجز').sort((a,b)=>(a.due||'9').localeCompare(b.due||'9'));
  const ses=allSessions().filter(x=>x.s.date>=t0&&x.s.date<=wk&&sesIsMine(x.s,sid,nm)).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s)));
  const files=data.cases.filter(k=>(k.moves||[]).some(m=>!m.end&&m.staffId===sid));
  return `<div class="kpis"><button class="kpi red" data-act="kjump" data-to="mineTasksCard"><span>إجراءاتي غير المنجزة</span><b>${tasks.length}</b></button><button class="kpi blue" data-act="kjump" data-to="mineSesCard"><span>جلساتي هذا الأسبوع</span><b>${ses.length}</b></button><button class="kpi" data-act="kjump" data-to="mineFilesCard"><span>ملفات لديّ الآن</span><b>${files.length}</b></button></div>
  <div class="cols"><div class="card mineSesCard"><h2>جلساتي (7 أيام)</h2><div class="scroll">${ses.map(x=>{const k=caseOfCode(x.code);const i=x.d.info||{};return `<div class="item"><div><b>${esc(k?caseClientName(k):'')}${k?crTag(k,x.d):''}</b><small style="display:block">${esc(i.court||'')} ${i.hall?'('+esc(i.hall)+')':''} — ${esc(x.s.type)}</small><small style="display:block">${numLine(i)}</small></div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.code)}" data-deg="${x.d.deg}">${esc(x.code)}</button><br><small>${esc(x.s.date)} ${esc(fmtTime(x.s.time))}</small></div></div>`;}).join('')||'<div class="empty">لا توجد جلسات</div>'}</div></div>
  <div class="card mineTasksCard"><h2>إجراءاتي</h2><div class="scroll">${tasks.map(t=>`<div class="item"><div><b>${esc(t.title)}</b><br><small>${esc(caseClientName(t))}${crTag(t)}</small></div><div style="text-align:left"><small class="${t.due&&t.due<t0?'overdue':''}">${esc(t.due||'')}</small><br><button class="sec" data-act="taskdone" data-id="${esc(t.id)}">تم الإنجاز</button></div></div>`).join('')||'<div class="empty">لا توجد إجراءات</div>'}</div></div></div>
  <div class="card mineFilesCard"><h2>ملفات لديّ</h2>${subTable(['القضية','الموكل','منذ'],files.map(k=>`<tr><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">${esc(k.code)}</button></td><td>${esc(caseClientName(k))}${crTag(k)}</td><td>${esc(((k.moves||[]).find(m=>!m.end&&m.staffId===sid)||{}).start||'')}</td></tr>`).join(''))}</div>`+whereCard();
}
ACT_H.taskdone=async t=>{const x=data.tasks.find(y=>y.id===t.dataset.id);if(x&&await write('tasks',x.id,Object.assign({},x,{status:'منجز',doneAt:kwNow()})))flash('أحسنت! تم تسجيل الإنجاز');};

// ===== جودة البيانات =====
function dqView(){
  if(!isAdmin) return '<div class="empty">للمدير فقط</div>';
  const groups={}; data.clients.forEach(c=>{const k=normAr(c.name).split(' ').filter(w=>w.length>1).slice(0,2).join(' ')+'|'+normAr(c.name).split(' ').slice(-1)[0];(groups[k]=groups[k]||[]).push(c);});
  const dups=Object.values(groups).filter(g=>g.length>1);
  const fake=data.clients.filter(c=>{const p=String(c.phone||'').replace(/\D/g,'');return !p||/^0+$/.test(p)||/^(\d)\1{6,}$/.test(p)||placeholderPhone(p);});
  const noLaw=data.cases.filter(k=>k.status==='متداولة'&&!k.lawyerId);
  const staleOpen=data.cases.filter(k=>{if(k.status!=='متداولة')return false;const d=HEAR[k.code]||[];if(!d.length)return false;const last=d[d.length-1];return last.verdict&&(last.info||{}).status==='منتهية';});
  return `<div class="kpis"><button class="kpi" data-act="kjump" data-to="dqDups"><span>موكلون مكررون محتملون</span><b>${dups.length}</b></button><button class="kpi red" data-act="kjump" data-to="dqPhones"><span>هواتف ناقصة أو وهمية</span><b>${fake.length}</b></button><button class="kpi blue" data-act="kjump" data-to="dqNoLaw"><span>قضايا متداولة بلا محامٍ</span><b>${noLaw.length}</b></button><button class="kpi red" data-act="kjump" data-to="dqStale"><span>«متداولة» لكن آخر درجة انتهت بحكم</span><b>${staleOpen.length}</b></button></div>
  <h3 class="dqDups">موكلون مكررون محتملون (نفس الاسم الأول والعائلة)</h3>${subTable(['الأسماء','الأرقام','عدد القضايا'],dups.slice(0,60).map(g=>`<tr><td>${g.map(c=>`<button class="sec" data-act="editclient" data-id="${esc(c.id)}">${esc(c.name)}</button>`).join(' ')}</td><td>${g.map(c=>esc(clientCode(c))).join('، ')}</td><td>${g.map(c=>data.cases.filter(k=>caseHasClient(k,c.id)).length).join(' / ')}</td></tr>`).join(''))}
  <h3 class="dqStale">قضايا «متداولة» آخر درجة فيها منتهية بحكم (${staleOpen.length})</h3>${subTable(['القضية','الموكل','الحكم',''],staleOpen.slice(0,200).map(k=>{const d=HEAR[k.code].slice(-1)[0];return `<tr><td>${esc(k.code)}</td><td>${esc(caseClientName(k))}${crTag(k)}</td><td>${esc(d.verdict.date)} — ${esc(d.verdict.result)}</td><td><button class="sec" data-act="setstatus" data-id="${esc(k.id)}" data-v="منتهية">منتهية نهائياً</button> <button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح</button></td></tr>`;}).join(''))}
  ${(()=>{const o=staleOld().length,ac=lastCloseOpen().length;return (o?`<div class="muted" style="margin-top:8px">الإغلاق الجماعي يشمل فقط القضايا التي صدر حكم آخر درجة فيها قبل أكثر من 60 يوماً (${o} قضية). القضايا ذات الأحكام الأحدث تبقى «متداولة» حتى تقرر الطعن عليها أو إنهاءها.</div><button class="primary" data-act="bulkclose" style="margin-top:6px">اجعل القضايا الأقدم من 60 يوماً «منتهية» (${o})</button>`:'')+(ac?` <button class="sec" data-act="undoclose" style="margin-top:6px">تراجع عن الإغلاق الجماعي (${ac})</button>`:'');})()}
  ${dqLastClose()}${dqNoPoa()}<h3 class="dqPhones">هواتف ناقصة أو وهمية (${fake.length})</h3>${subTable(['رقم الموكل','الموكل','الهاتف المسجل','عدد القضايا',''],fake.map(c=>`<tr><td>${esc(clientCode(c))}</td><td>${esc(c.name)}</td><td>${esc(c.phone||'—')}</td><td>${data.cases.filter(k=>caseHasClient(k,c.id)).length}</td><td><button class="sec" data-act="editclient" data-id="${esc(c.id)}">تعديل</button></td></tr>`).join(''))}
  ${(()=>{const n=[];data.cases.forEach(k=>(HEAR[k.code]||[]).forEach(d=>{if(!String((d.info||{}).auto||'').trim())n.push([k,d]);}));return `<h3>درجات تقاضٍ بلا رقم آلي (${n.length})</h3>`+subTable(['القضية','الموكل','الدرجة',''],n.map(([k,d])=>`<tr><td>${esc(k.code)}</td><td>${esc(caseClientName(k))}${crTag(k,d)}</td><td>${esc((d.info||{}).level||('درجة '+d.deg))}</td><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح</button></td></tr>`).join(''));})()}
  <h3 class="dqNoLaw">قضايا متداولة بلا محامٍ (${noLaw.length}) — وكل القضايا بلا محامٍ (${data.cases.filter(k=>!k.lawyerId).length})</h3>
  <div class="grid2" style="max-width:640px"><label>تعيين محامٍ لكل القضايا المتداولة التي بلا محامٍ<select id="bulkLaw">${staffOpts('')}</select></label><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="bulkLawAll" style="width:auto"> كل الحالات (متداولة ومنتهية)</label></div><button class="sec" data-act="bulklaw" style="margin-top:6px">تعيين</button>`;
}
async function askCloseCase(code){await sleep(700);if(ro())return;const k=caseOfCode(code);if(!k||k.status!=='متداولة')return;const ds=HEAR[code]||[];if(!ds.length||!ds.every(d=>(d.info||{}).status==='منتهية'))return;const last=ds[ds.length-1];if(!last.verdict||!last.verdict.date)return;if(!closeGate(k).ok)return;
 const a=appealInfo(last);const note=a&&a.left>=0?'\n\nميعاد '+a.kind+' ينتهي '+a.due+'، والقضية المنتهية لا تظهر في قائمة «الطعون».':'';
 if(!confirm('انتهت كل درجات القضية '+code+' بحكم وفات ميعاد الطعن. هل تجعلها «منتهية نهائياً»؟'+note))return;
 if(await saveCase(k,cur=>{if(cur.status!=='متداولة')return cur;cur.status='منتهية';if(!cur.end)cur.end=last.verdict.date;return cur;}))flash('أُغلقت القضية '+code);}
function staleOld(){const lim=dayStr(-60);return data.cases.filter(k=>{if(k.status!=='متداولة')return false;const d=HEAR[k.code]||[];if(!d.length)return false;const last=d[d.length-1];return last.verdict&&(last.info||{}).status==='منتهية'&&(last.verdict.date||'')<lim&&closeGate(k).ok;});}
ACT_H.setstatus=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);if(k&&await saveCase(k,cur=>Object.assign(cur,{status:t.dataset.v})))flash('تم');};
ACT_H.bulkclose=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}t.disabled=true;const list=staleOld();let n=0;for(const k of list){if(await saveCase(k,cur=>{if(cur.status!=='متداولة')return cur;const ve=(HEAR[k.code].slice(-1)[0].verdict||{}).date||'';const o=Object.assign(cur,{prevStatus:cur.status,autoClosed:true,status:'منتهية'});if(!cur.end&&ve){o.end=ve;o.autoEnd=true;}return o;})){n++;}if(n%20===0)await sleep(300);}try{await write('meta','lastBulkClose',{id:'lastBulkClose',ids:list.map(k=>k.id),at:kwNow(),by:myId||''});}catch(e){}flash('حُدّثت '+n+' قضية');};
ACT_H.bulklaw=async t=>{const sid=$('#bulkLaw').value;if(!sid){flash('اختر المحامي',true);return;}const all=!!($('#bulkLawAll')||{}).checked;if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}t.disabled=true;const list=data.cases.filter(k=>!k.lawyerId&&(all||k.status==='متداولة'));let n=0;for(const k of list){if(await saveCase(k,cur=>{if(cur.lawyerId)return cur;cur.lawyerId=sid;const ps=cur.parties||[];if(!ps.some(p=>p.staffId===sid&&!p.end))cur.parties=ps.concat([{type:'محامي',staffId:sid,start:cur.start||today(),end:''}]);return cur;}))n++;if(n%20===0)await sleep(300);}flash('عُيّن المحامي في '+n+' قضية');};

// ===== نقل الجلسات ودرجات التقاضي من الملف الثابت إلى القاعدة المشتركة =====
function degSeedPending(){return (HEAR_FILE||[]).filter(d=>!live.degrees[degDocId(d.case,d.deg)]);}
let degSeeding=null;
function degSeedCard(){
  if(!db||dbState!=='ok'||!isOwner) return '';
  const p=degSeedPending(); if(!p.length&&!degSeeding) return '';
  if(degSeeding) return `<div class="card"><h2>نقل الجلسات إلى القاعدة المشتركة</h2><div>جارٍ النقل: ${degSeeding.done} من ${degSeeding.total}${degSeeding.note?' — '+esc(degSeeding.note):''}. لا تغلق الصفحة.</div></div>`;
  return `<div class="card"><h2>نقل الجلسات إلى القاعدة المشتركة</h2><div class="muted" style="margin-bottom:10px">${p.length} درجة تقاضٍ (بجلساتها وأحكامها) ما زالت تُقرأ من ملف ثابت. بعد نقلها تصبح كلها قابلة للتعديل وتُحفظ في النسخ الاحتياطية.</div><button class="primary" data-act="degseed">نقل الآن</button></div>`;
}
ACT_H.degseed=async()=>{
  const jobs=degSeedPending(); degSeeding={done:0,total:jobs.length,note:''}; renderQueued='force'; render();
  for(const d of jobs){
    let tries=0;
    while(true){
      try{await db.collection('degrees').doc(degDocId(d.case,d.deg)).set(JSON.parse(JSON.stringify(Object.assign({},d,{src:'import',by:myId||'',at:kwNow()}))));break;}
      catch(e){tries++;if(e&&(e.code==='resource_exhausted'||e.code==='unavailable')&&tries<8){degSeeding.note='انتظار بسبب حد السرعة';renderQueued='force';render();await sleep(2000*tries);continue;}
        flash('توقف النقل بعد '+degSeeding.done+' درجة، اضغط «نقل الآن» للمتابعة',true);degSeeding=null;renderQueued='force';render();return;}
    }
    degSeeding.done++; degSeeding.note=''; if(degSeeding.done%100===0){renderQueued='force';render();}
  }
  const n=degSeeding.done; degSeeding=null; flash('تم نقل '+n+' درجة تقاضٍ إلى القاعدة'); renderQueued='force'; render();
};

// ===== ربط كل حساب باسم صاحبه (يربط الموظف نفسه، والمدير يراجع ويعدّل) =====
function linkOf(uid){const l=(live.links||{})[uid];return l&&l.staffId?l.staffId:'';}
ACT_H.linkme=async()=>{
  const id=$('#linkMe').value; if(!id){flash('اختر اسمك',true);return;}
  if(!myId){flash('تعذر التعرف على حسابك',true);return;}
  const taken=Object.entries(live.links||{}).find(([u,l])=>u!==myId&&l.staffId===id);
  if(taken){flash('هذا الاسم مربوط بحساب آخر؛ اطلب من المدير مراجعته',true);return;}
  try{await db.collection('links').doc(myId).set({staffId:id,at:kwNow()});logAudit('ربط حساب','links',myId,{name:staffName(id)});flash('تم ربط حسابك باسم '+staffName(id));}catch(e){flash('تعذر الربط',true);}
};
ACT_H.unlink=async t=>{if(!isAdmin)return;if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}try{await db.collection('links').doc(t.dataset.id).delete();flash('تم فك الربط');loadLinkNames();}catch(e){flash('تعذر فك الربط',true);}};
let linkNames={};
async function loadLinkNames(){const ids=Object.keys(live.links||{}).filter(i=>!(i in linkNames));if(!ids.length||!userApi||!userApi.profiles)return;try{const ps=await userApi.profiles(ids);ids.forEach(i=>{linkNames[i]=(ps&&ps[i]&&ps[i].name)||'';});renderQueued='force';render();}catch(e){}}
function linksView(){
  const rows=Object.entries(live.links||{});
  if(rows.some(([u])=>!(u in linkNames))) loadLinkNames();
  const linked=new Set(rows.map(([,l])=>l.staffId));
  const notLinked=data.staff.filter(s=>s.status!=='غير نشط'&&!linked.has(s.id));
  return `<p class="muted">كل موظف يفتح النظام لأول مرة يختار اسمه من صفحة «أعمالي» فيُربط حسابه به. راجع هنا أن كل حساب مربوط بالاسم الصحيح.</p>`+
  subTable(['الحساب','مربوط بـ','تاريخ الربط',''],rows.map(([u,l])=>`<tr><td>${esc(linkNames[u]||'حساب '+u.slice(0,6))}${u===myId?' (أنت)':''}</td><td>${esc(staffName(l.staffId)||'—')}</td><td>${esc(l.at?fmtAt(l.at):'')}</td><td><button class="del" data-act="unlink" data-id="${esc(u)}">فك الربط</button></td></tr>`).join(''))+
  (notLinked.length?`<h3>أفراد لم يُربطوا بحساب بعد (${notLinked.length})</h3><div>${notLinked.map(s=>esc(staffFull(s))).join('، ')}</div>`:'');
}

// ===== التراجع عن الإغلاق الجماعي =====
ACT_H.undoclose=async t=>{
  if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد التراجع';return;}
  t.disabled=true; const list=lastCloseOpen();let n=0;
  for(const k of list){if(await saveCase(k,cur=>{if(!cur.autoClosed||cur.status!=='منتهية')return cur;cur.status=cur.prevStatus||'متداولة';if(cur.autoEnd)cur.end='';delete cur.autoClosed;delete cur.prevStatus;delete cur.autoEnd;return cur;}))n++;if(n%20===0)await sleep(300);}
  try{const m=((live.meta||{}).lastBulkClose)||{};await write('meta','lastBulkClose',Object.assign({},m,{id:'lastBulkClose',ids:[],undoneIds:m.ids||[],undoneAt:kwNow(),undoneBy:myId||''}));}catch(e){}
  flash('أُعيدت '+n+' قضية إلى حالتها السابقة');
};
// التراجع يشمل فقط قضايا آخر إغلاق جماعي التي ما زالت مغلقة بالإغلاق الجماعي
function lastCloseOpen(){const m=((live.meta||{}).lastBulkClose)||{};const ids=new Set(m.ids||[]);return data.cases.filter(k=>ids.has(k.id)&&k.autoClosed&&k.status==='منتهية');}

FORM_H.settings=async(f,v)=>{if(!isAdmin)return;const cur=Object.assign({},(live.meta||{}).settings||{},{by:myId||'',at:kwNow()});if(v.dl_civil){cur.deadlines={civil:Number(v.dl_civil)||30,urgent:Number(v.dl_urgent)||15,crim:Number(v.dl_crim)||20,cass:Number(v.dl_cass)||30,cassCrim:Number(v.dl_casscrim)||Number(v.dl_cass)||30};}try{await db.collection('meta').doc('settings').set(cur);flash('تم حفظ الإعداد');}catch(e){flash('تعذر الحفظ',true);}};

// ===== الاسترجاع من نسخة احتياطية =====
let restoreData=null, restoring=null;
const RESTORE_COLS=['clients','cases','staff','staffPrivate','tasks','tx','hidden','degrees','contracts','invoices','custody','transfers','links'];
function restoreBlock(){
  if(!isOwner) return '';
  if(restoring) return `<div class="note">جارٍ الاسترجاع: ${restoring.done} من ${restoring.total}. لا تغلق الصفحة.</div>`;
  if(restoreData){
    const cols=restoreData.collections||{};
    const rows=RESTORE_COLS.filter(c=>Array.isArray(cols[c])&&cols[c].length).map(c=>`<tr><td>${esc(COL_AR[c]||c)}</td><td>${cols[c].length}</td><td>${Object.keys(live[c]||{}).length}</td></tr>`).join('');
    return `<h3>استرجاع النسخة: ${esc(restoreData.exportedAt?fmtAt(restoreData.exportedAt):'')}</h3>${subTable(['النوع','في النسخة','في النظام الآن'],rows)}
    <div class="note bad">سيعيد الاسترجاع كل سجل في النسخة إلى ما كان عليه وقت أخذها، فتضيع التعديلات التي تمت على هذه السجلات بعد ذلك. السجلات التي أُضيفت بعد النسخة تبقى كما هي.</div>
    <button class="del" data-act="restorego">استرجاع الآن</button> <button class="sec" data-act="restorecancel">إلغاء</button>`;
  }
  return `<hr style="margin:16px 0"><h3>الاسترجاع من نسخة احتياطية</h3><p class="muted">اختر ملف النسخة الاحتياطية (JSON) الذي نزّلته سابقاً. سيظهر لك ملخص قبل أي تغيير.</p><input type="file" id="restoreFile" accept=".json,application/json">`;
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='restoreFile'||!e.target.files||!e.target.files[0]) return;
  try{const txt=await e.target.files[0].text();const j=JSON.parse(txt);if(!j||!j.collections||j.system!=='نظام إدارة المكتب القانوني'){flash('هذا الملف ليس نسخة احتياطية من النظام',true);return;}if(!(Date.parse(j.exportedAt||'')>=Date.parse('2026-12-21T14:14:00+03:00'))){flash('هذه النسخة أقدم من تغيير أرقام السجلات في 21-12-2026 ولا تصلح للاسترجاع. نزّل نسخة أحدث.',true);return;}restoreData=j;renderQueued='force';render();}catch(err){flash('تعذرت قراءة الملف',true);}
});
ACT_H.restorecancel=()=>{restoreData=null;renderQueued='force';render();};
ACT_H.restorego=async t=>{
  if(!isOwner||!restoreData)return;
  if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد نهائي: استرجاع';return;}
  const cols=restoreData.collections; const jobs=[];
  RESTORE_COLS.forEach(c=>(cols[c]||[]).forEach(x=>{if(x&&x.id&&/^[A-Za-z0-9_\-.~:@+]+$/.test(String(x.id)))jobs.push([c,x]);}));
  restoring={done:0,total:jobs.length}; restoreData=null; renderQueued='force'; render();
  let fail=0;
  if(db.bulkSet){const by={};jobs.forEach(([c,x])=>{(by[c]=by[c]||[]).push(x);});for(const c in by){for(let i=0;i<by[c].length;i+=200){const chunk=by[c].slice(i,i+200);try{await db.bulkSet(c,chunk);}catch(e){fail+=chunk.length;}restoring.done+=chunk.length;renderQueued='force';render();}}jobs.length=0;}
  for(const [c,x] of jobs){
    let tries=0;
    while(true){try{await db.collection(c).doc(String(x.id)).set(JSON.parse(JSON.stringify(x)));break;}catch(e){tries++;if(e&&(e.code==='resource_exhausted'||e.code==='unavailable')&&tries<8){await sleep(2000*tries);continue;}fail++;break;}}
    restoring.done++; if(restoring.done%100===0){renderQueued='force';render();}
  }
  logAudit('استرجاع نسخة','meta','restore',{name:'استرجاع '+(restoring.total-fail)+' سجل'});
  flash('تم استرجاع '+(restoring.total-fail)+' سجل'+(fail?(' وتعذّر '+fail):''),!!fail); restoring=null; renderQueued='force'; render();
};

// ===== الرقم الآلي: نسخ الرقم وفتح صفحة الاستعلام في وزارة العدل =====
const MOJ_URL='https://eservices.moj.gov.kw/searchPages/searchCases.jsp';
function autoLink(v){v=String(v||'').trim();if(!v)return '';return `<a class="autolink" href="${MOJ_URL}" target="_blank" rel="noopener noreferrer" data-auto="${esc(v)}" title="انسخ الرقم الآلي وافتح صفحة الاستعلام في وزارة العدل">${esc(v)}<span class="aarr"> ↗</span></a>`;}
function copyText(t){
  const fallback=()=>{try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}};
  if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(()=>true,()=>fallback());
  return Promise.resolve(fallback());
}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.autolink');if(!a)return;e.stopPropagation();const v=a.dataset.auto;copyText(v).then(ok=>flash(ok?('تم نسخ الرقم الآلي '+v+' — الصق الرقم في صفحة وزارة العدل (Ctrl+V)'):('افتح الصفحة واكتب الرقم: '+v),!ok));},true);

// ===== مواعيد الطعن =====
function dlSettings(){const S=Object.assign({civil:30,urgent:15,crim:20,cass:30},(((live.meta||{}).settings||{}).deadlines)||{});if(S.cassCrim==null)S.cassCrim=S.cass;return S;}
function addDays(date,n){const t=Date.parse(date+'T00:00:00Z');if(isNaN(t))return '';return new Date(t+n*86400000).toISOString().slice(0,10);}
function appealInfo(d){
  if(!d||!d.verdict||!d.verdict.date) return null;
  const i=d.info||{}, lv=i.level||'', ty=i.type||'', S=dlSettings();
  if(/تمييز/.test(lv)) return null;
  if(/نياب/.test(lv)) return null; // v0.0328: قرار النيابة لا ميعاد طعن له
  let kind,days;
  if(/استئناف/.test(lv)||/مستأنف/.test(ty)||/^استئناف/.test(ty)){if(/جنح|جناي|مخالف|جزائ/.test(ty)){kind='تمييز جزائي';days=S.cassCrim;}else{kind='تمييز';days=S.cass;}}
  else if(/مستعجل/.test(ty)){kind='استئناف (مستعجل)';days=S.urgent;}
  else if(/جنح|جناي|مخالف|جزائ/.test(ty)){kind='استئناف جزائي';days=S.crim;}
  else {kind='استئناف';days=S.civil;}
  const n=Number(days)||30;
  const start=addDays(d.verdict.date,1);   // اليوم الأول للميعاد = اليوم التالي لتاريخ الحكم
  const due=addDays(start,n-1);            // آخر يوم = اليوم رقم n بدءاً من اليوم التالي للحكم
  const left=Math.round((Date.parse(due)-Date.parse(today()))/86400000);
  return {kind,days,start,due,left};
}
function effVerdictDeg(d){if(!d)return d;if(d.verdict&&d.verdict.date)return d;const i=d.info||{};if(!d.verdict&&i.end&&(i.status==='منتهية'))return Object.assign({},d,{verdict:{date:i.end,result:'',text:'انتهت الدرجة ولم يُسجَّل الحكم في التطبيق',missing:true}});return d;}
function deadlines(){
  const out=[];
  for(const code in HEAR){const degs=HEAR[code];const k=caseOfCode(code);if(!k||k.status==='منتهية')continue;const last=effVerdictDeg(degs[degs.length-1]);if(noApOn(last))continue;const a=appealInfo(last);if(!a||a.left<0)continue;out.push({k,d:last,a,ours:['لصالحنا','Win'].includes((last.verdict||{}).result)});}
  return out.sort((x,y)=>x.a.due.localeCompare(y.a.due));
}
const dlBadge=a=>`<span class="tag" style="background:${a.left<=3?'#fde2e2':a.left<=7?'#fff3d6':'#e6f2fd'};color:${a.left<=3?'#b42318':'#334'}" title="يبدأ العدّ من اليوم التالي لتاريخ الحكم (${esc(a.start)}) والمدة ${a.days} يوماً. تحقّق من تاريخ بدء الميعاد (النطق أو الإعلان) ومن العطلات.">آخر موعد ${esc(a.kind)}: ${esc(a.due)} (${a.left===0?'اليوم':'باقي '+a.left+' يوم'})</span>`;

// ===== ترحيل الجلسة =====
ACT_H.roll=t=>{
  const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n);if(!d)return;
  const s=(d.sessions||[]).find(x=>(t.dataset.sid&&x.sid===t.dataset.sid)||(x.date===t.dataset.date&&String(x.time||'')===String(t.dataset.time||'')))||{};
  const k=caseOfCode(code);const i=d.info||{};
  $('#panel').innerHTML=`<div class="toolbar"><h2>ترحيل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k,d):''}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="muted" style="margin-bottom:8px">${esc(i.level||'')} — ${esc(i.court||'')} ${i.hall?'('+esc(i.hall)+')':''} — آخر جلسة ${esc(s.date||'')} ${esc(fmtTime(s.time))}</div>
  <form class="grid" data-form="roll" data-code="${esc(code)}" data-deg="${n}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(fmtTime(s.time))}">
   <label class="wide">قرار الجلسة الماضية<input name="decision" value="${esc(s.decision||'')}" placeholder="مثال: تأجيل للاطلاع والرد">${decChips()}</label>
   <label>تاريخ الجلسة القادمة *<input name="date" type="date" required>${dayChips(s.date)}</label>
   <label>الوقت${timeSel(s.time||'09:00 AM')}</label>
   <label>الحضور من قبل${whoSelect(s.who)}</label>
   <label>نوع الجلسة<select name="type">${optList(SES_TYPES,s.type||'جلسة محكمة')}</select></label>
   <button class="primary" type="submit">حفظ الترحيل</button>
   <button class="sec" type="button" data-act="verdict" data-code="${esc(code)}" data-deg="${n}">صدر حكم بدلاً من ذلك</button>
  </form>`;
  $('#overlay').classList.add('show');
};
FORM_H.roll=async(f,v)=>{
  const code=f.dataset.code,n=Number(f.dataset.deg),sid=f.dataset.sid,dt=f.dataset.date,tm=f.dataset.time;
  const ok=await doRoll(code,n,sid,dt,tm,v);
  if(ok){flash('تم ترحيل الجلسة إلى '+v.date);$('#overlay').classList.remove('show');renderQueued='force';setTimeout(render,300);}
};

// ===== رول الغد للمندوب =====
function rollRows(date){return allSessions().filter(x=>x.s.date===date).map(x=>{const k=caseOfCode(x.code);const i=x.d.info||{};return {x,k,i};}).sort((a,b)=>((a.i.court||'')+(a.i.hall||'')+timeKey(a.x.s.time)).localeCompare((b.i.court||'')+(b.i.hall||'')+timeKey(b.x.s.time)));}
const WDAY=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const wday=d=>{const t=Date.parse(d+'T00:00:00Z');return isNaN(t)?'':WDAY[new Date(t).getUTCDay()];};
function nextWorkDay(){let d=dayStr(1);for(let i=0;i<3;i++){const w=new Date(Date.parse(d+'T00:00:00Z')).getUTCDay();if(w===5||w===6)d=addDays(d,1);else break;}return d;}
ACT_H.rollprint=async t=>{
  const date=t.dataset.date||nextWorkDay(); const rows=rollRows(date);
  if(!rows.length){flash('لا توجد جلسات يوم '+date,true);return;}
  let html='',cur='';
  rows.forEach(r=>{const c=r.i.court||'غير محدد';if(c!==cur){if(cur)html+='</tbody></table>';cur=c;html+=`<h2 style="font-size:14px;margin:14px 0 6px">${esc(c)}</h2><table><thead><tr><th>القاعة/الدور</th><th>الوقت</th><th>القضية</th><th>الموكل</th><th>الخصم</th><th>الدرجة</th><th>رقم القضية</th><th>الرقم الآلي</th><th>الحضور</th><th>القرار السابق</th><th>القرار</th></tr></thead><tbody>`;}
    const prev=(r.x.d.sessions||[]).filter(s=>s.date<date).sort((a,b)=>sesKey(b).localeCompare(sesKey(a)))[0];
    html+=`<tr><td>${esc(r.i.hall||'')}</td><td>${esc(fmtTime(r.x.s.time))}</td><td>${esc(r.x.code)}</td><td>${esc(r.k?caseClientName(r.k):'')}${r.k?crTag(r.k,r.x.d):''}</td><td>${esc(r.k?r.k.opponent:'')}</td><td>${esc(r.i.level||'')}</td><td>${cnoH(r.i.no)}</td><td>${esc(r.i.auto||'')}</td><td>${whoH((r.x.s))}</td><td>${esc(prev?prev.decision:'')}</td><td style="min-width:120px"></td></tr>`;});
  html+='</tbody></table>';
  await savePrint('رول جلسات '+wday(date)+' '+date+' ('+rows.length+' جلسة)',html);
};
ACT_H.rollcopy=t=>{
  const date=t.dataset.date||nextWorkDay(); const rows=rollRows(date);
  if(!rows.length){flash('لا توجد جلسات يوم '+date,true);return;}
  let txt=`رول جلسات ${wday(date)} ${date} (${rows.length} جلسة)\n`,cur='';
  rows.forEach(r=>{const c=r.i.court||'غير محدد';if(c!==cur){cur=c;txt+=`\n*${c}*\n`;}txt+=`- ${r.i.hall?'قاعة '+r.i.hall+' — ':''}${fmtTime(r.x.s.time)} — ${r.k?caseClientName(r.k):''} ضد ${r.k?r.k.opponent:''} — رقم ${r.i.no||''} — آلي ${r.i.auto||''}\n`;});
  copyText(txt).then(ok=>flash(ok?'تم نسخ الرول؛ الصقه في واتساب للمندوب':'تعذر النسخ',!ok));
};

document.addEventListener('change',e=>{if(e.target.id!=='rollDate')return;document.querySelectorAll('[data-act=rollprint],[data-act=rollcopy]').forEach(b=>{b.dataset.date=e.target.value;});const n=rollRows(e.target.value).length;flash('يوم '+e.target.value+': '+n+' جلسة — اضغط طباعة أو نسخ');});
// ===== تذكير الموكل عبر واتساب =====
function placeholderPhone(p){const d=String(p||'').replace(/\D/g,'');if(!d)return false;const L=(((live.meta||{}).settings||{}).placeholderPhones)||[];return L.some(x=>{x=String(x).replace(/\D/g,'');return x&&(d===x||d==='965'+x);});}
function waPhone(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===8)d='965'+d;if(!/^965[569]\d{7}$/.test(d))return '';if(placeholderPhone(d))return '';return d;}
function waMsg(code,s,d){const k=caseOfCode(code);const i=(d&&d.info)||{};const c=k?clientMap[k.clientId]:null;
  return `${c?('السيد/ة '+c.name+' المحترم/ة،\n'):''}نذكّركم بموعد جلسة قضيتكم${k&&k.subject?(' ('+k.subject+')'):''} يوم ${wday(s.date)} ${s.date}${s.time?(' الساعة '+fmtTime(s.time)):''} أمام ${i.court||'المحكمة'}${i.hall?(' — '+i.hall):''}${i.no?(' — رقم القضية '+cnoT(i.no)):''}.\nمكتب المحامية نادية الرويعي`;}
function waBtn(code,s,d){if(!s||!s.date||s.date<today())return '';const k=caseOfCode(code);const c=k?clientMap[k.clientId]:null;const ph=waPhone(c&&c.phone);const msg=waMsg(code,s,d);
  return `<a class="walink" href="${ph?('https://wa.me/'+ph+'?text='+encodeURIComponent(msg)):'https://web.whatsapp.com/'}" target="_blank" rel="noopener noreferrer" data-msg="${esc(msg)}" title="${ph?'افتح واتساب برسالة تذكير للموكل':'لا يوجد رقم هاتف صحيح للموكل؛ سيُنسخ نص الرسالة فقط'}">📱 تذكير</a>`;}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a.walink');if(!a)return;copyText(a.dataset.msg).then(ok=>{if(ok)flash('تم نسخ رسالة التذكير'+(a.href.includes('wa.me/')?'':' — لا يوجد رقم صحيح للموكل، الصق الرسالة يدوياً'));});},true);

// ===== الجلسة القادمة لكل قضية =====
let _nsCache=null,_nsAt=0;
function nextSesMap(){if(_nsCache&&Date.now()-_nsAt<2000)return _nsCache;const t0=today(),m={};allSessions().forEach(x=>{if(x.s.date>=t0){const c=m[x.code];if(!c||sesKey(x.s)<sesKey(c.s))m[x.code]=x;}});_nsCache=m;_nsAt=Date.now();return m;}
function caseDecision(code){const t0=today();let ls=null,lv=null;(HEAR[code]||[]).forEach(d=>{(d.sessions||[]).forEach(s=>{if(s.date&&s.date<=t0&&String(s.decision||'').trim()&&(!ls||sesKey(s)>sesKey(ls.s)))ls={s,d};});if(d.verdict&&(d.verdict.result||d.verdict.text)&&(!lv||String(d.verdict.date||'')>String(lv.v.date||'')))lv={v:d.verdict,d};});
  if(lv&&(!ls||String(lv.v.date||'')>=ls.s.date)){const t=[lv.v.result,lv.v.text].filter(Boolean).join(' — ');return `<div class="kdec kver" title="${esc(t)}"><b>الحكم${lv.v.date?' ('+esc(lv.v.date)+')':''}:</b> ${esc(t)}</div>`;}
  if(ls)return `<div class="kdec" title="${esc(ls.s.decision)}"><b>القرار (${esc(ls.s.date)}):</b> ${esc(ls.s.decision)}</div>`;return '';}
function caseSesDecCell(code){return nextSesCell(code)+caseDecision(code);}
function nextSesCell(code){const x=nextSesMap()[code];if(!x)return '<span class="muted">—</span>';return `<button class="sec" data-act="hear" data-code="${esc(code)}" data-deg="${x.d.deg}" title="${esc((x.d.info||{}).court||'')}">${esc(x.s.date)}</button>`;}
function clientNextSes(cid){const m=nextSesMap();let best=null;data.cases.forEach(k=>{if(k.clientId!==cid)return;const x=m[k.code];if(x&&(!best||sesKey(x.s)<sesKey(best.s)))best=x;});return best?`<button class="sec" data-act="hear" data-code="${esc(best.code)}" data-deg="${best.d.deg}">${esc(best.s.date)} — ${esc(best.code)}</button>`:'<span class="muted">—</span>';}

// ===== زر الحذف داخل شاشة التعديل بدلاً من القوائم =====
function addPanelDel(c,id){if(!(canWrite&&db&&isAdmin)||!id)return;const tb=document.querySelector('#panel .toolbar');if(!tb||tb.querySelector('[data-act=del]'))return;const b=document.createElement('button');b.className='del';b.dataset.act='del';b.dataset.c=c;b.dataset.id=id;b.textContent='حذف';b.style.marginInlineStart='6px';const box=tb.lastElementChild&&tb.lastElementChild.tagName==='DIV'?tb.lastElementChild:tb;box.appendChild(b);}
{const _es=editStaff;editStaff=function(id){const r=_es.apply(this,arguments);addPanelDel('staff',id);return r;};}
{const _ec=editClient;editClient=function(id){const r=_ec.apply(this,arguments);addPanelDel('clients',id);return r;};}
{const _oc=openCase;openCase=function(id){const r=_oc.apply(this,arguments);addPanelDel('cases',id);return r;};}
{const _tf=taskForm;taskForm=function(t){const r=_tf.apply(this,arguments);if(t&&t.id)addPanelDel('tasks',t.id);return r;};}

// ===== عدادات على التبويبات =====
function navBadges(){
  const t0=today(); const late=data.tasks.filter(t=>taskStatus(t)!=='منجز'&&t.due&&t.due<t0).length;
  const todayS=allSessions().filter(x=>x.s.date===t0).length;
  const sid=myStaffId(); const mine=sid?data.tasks.filter(t=>t.staffId===sid&&taskStatus(t)!=='منجز').length:0;
  const set=(tab,n,red)=>{const b=document.querySelector('nav [data-tab="'+tab+'"]');if(!b)return;let s=b.querySelector('.nb');if(!n){if(s)s.remove();return;}if(!s){s=document.createElement('span');s.className='nb';b.appendChild(s);}s.textContent=n;s.classList.toggle('red',!!red);};
  {const op=data.tasks.filter(t=>!isDoneT(t)).length;set('tasks',op,late>0);const tb=document.querySelector('nav [data-tab="tasks"]');if(tb)tb.title=op?('غير منجزة: '+op+(late?' — متأخرة: '+late:'')):'';} set('hear',todayS,false); set('mine',mine,false);
}

// ===== عقد أتعاب سريع =====
function pickClientFor(){
  $('#panel').innerHTML=`<div class="toolbar"><h2>عقد أتعاب جديد — اختر الموكل</h2><button class="sec" data-act="close">إغلاق</button></div><input id="pickC" placeholder="اكتب اسم الموكل أو رقمه أو هاتفه" style="width:100%;margin-bottom:10px"><div id="pickCRes"></div>`;
  $('#overlay').classList.add('show'); setTimeout(()=>{const i=$('#pickC');if(i)i.focus();},50);
}
document.addEventListener('input',e=>{if(e.target.id!=='pickC')return;const r=globalSearch(e.target.value);$('#pickCRes').innerHTML=r?(r.clients.map(c=>`<button class="gs-i" data-act="finclient" data-id="${esc(c.id)}" data-v="contracts"><b>${esc(c.name)}</b><small>${esc(clientCode(c))}</small></button>`).join('')||'<div class="muted">لا يوجد موكل مطابق</div>'):'';});


// ===== إقرار السرية: إلزامي عند أول دخول، يُحفظ ولا يُعدّل، ويُطبع ليُسلَّم لمدير المكتب =====
const ACK_VER='v1';
const ACK_TEXT="<h2 class=\"ack-t\">إقرار وتعهد بالمحافظة على سرية المعلومات</h2>\n<div class=\"ack-o\">مكتب المحامية نادية الرويعي للمحاماة والاستشارات القانونية</div>\n<p>أنا الموقِّع أدناه:<br><b>الاسم:</b> {NAME}<br><b>اسم المستخدم في النظام:</b> <span dir=\"ltr\">{LOGIN}</span><br><b>الصفة / الوظيفة:</b> {ROLE}</p>\n<p>أقرّ بأنني اطلعت على هذا الإقرار وفهمت مضمونه، وأتعهد بما يلي:</p>\n<h3>أولاً: المعلومات السرية</h3>\n<p>يُقصد بالمعلومات السرية في هذا الإقرار كل ما أطّلع عليه أو أصل إليه بسبب عملي في المكتب أو من خلال نظام إدارة المكتب، أياً كانت صورته (مكتوباً أو إلكترونياً أو شفهياً)، ويشمل على وجه الخصوص:</p>\n<ol><li>بيانات الموكلين الشخصية وبيانات الاتصال بهم ووكالاتهم.</li><li>القضايا وأطرافها ووقائعها ومستنداتها وجلساتها وأحكامها، وما يدور بين المكتب والموكلين.</li><li>البيانات المالية للمكتب والموكلين، من عقود وأتعاب وسندات وفواتير.</li><li>بيانات موظفي المكتب الشخصية.</li><li>بيانات الدخول إلى النظام، وكيفية عمله وتصميمه.</li></ol>\n<h3>ثانياً: التزاماتي</h3>\n<ol><li>أن أحافظ على سرية المعلومات السرية، وألا أفشيها أو أنقلها أو أسمح بالاطلاع عليها لأي شخص من داخل المكتب أو خارجه إلا بالقدر الذي يقتضيه العمل، وبإذن من إدارة المكتب.</li><li>أن أستخدم المعلومات السرية لأغراض عمل المكتب فقط، وألا أستعملها لمصلحتي الشخصية أو لمصلحة الغير.</li><li>ألا أنسخ أي بيانات من النظام أو أصوّرها أو أنزّلها أو أطبعها أو أرسلها إلى أي جهة أو تطبيق أو بريد خارج المكتب إلا لأغراض العمل وبإذن من إدارة المكتب.</li><li>ألا أطلع على بيانات لا يتطلبها عملي، حتى لو أتاحها لي النظام.</li><li>أن أحافظ على سرية اسم المستخدم وكلمة السر الخاصة بي، وألا أمكّن أي شخص آخر من الدخول بحسابي، وأن أقفل جهازي وألا أتركه مفتوحاً دون رقابة.</li><li>أن أبلّغ إدارة المكتب فوراً عند فقدان جهازي، أو الاشتباه في وصول أي شخص غير مخوّل إلى حسابي أو إلى أي معلومات سرية.</li><li>أن أعيد للمكتب كل ما في حوزتي من مستندات ومعلومات تخص المكتب أو موكليه عند انتهاء علاقتي بالمكتب لأي سبب، وأن أحذف كل ما لديّ منها من أي جهاز أو حساب خاص بي.</li></ol>\n<h3>ثالثاً: مدة الالتزام</h3>\n<p>يسري هذا الالتزام من تاريخ موافقتي عليه، ويستمر أثناء علاقتي بالمكتب وبعد انتهائها لأي سبب كان، دون تحديد مدة.</p>\n<h3>رابعاً: المتابعة والمساءلة</h3>\n<ol><li>أعلم أن النظام يسجّل عمليات الدخول والإضافة والتعديل والحذف والتنزيل والطباعة باسم المستخدم ووقتها، وأوافق على ذلك.</li><li>أقرّ بأن الإخلال بأي من هذه الالتزامات يعرّضني للمساءلة التأديبية، وقد يصل الأمر إلى إنهاء علاقة العمل وفقاً لقانون العمل في القطاع الأهلي رقم 6 لسنة 2010، وللمطالبة بالتعويض عن كل ما يلحق المكتب أو موكليه من ضرر، وللمسؤولية الجزائية وفقاً للقوانين المعمول بها في دولة الكويت، ومنها قانون تنظيم مهنة المحاماة رقم 42 لسنة 1964، وقانون الجزاء، وقانون مكافحة جرائم تقنية المعلومات رقم 63 لسنة 2015.</li></ol>\n<h3>خامساً: أحكام عامة</h3>\n<ol><li>تُعدّ موافقتي الإلكترونية على هذا الإقرار، وكتابة اسمي الكامل في النظام، توقيعاً مني عليه، وفقاً لقانون المعاملات الإلكترونية رقم 20 لسنة 2014.</li><li>يخضع هذا الإقرار لقوانين دولة الكويت، وتختص محاكمها بنظر أي نزاع ينشأ عنه.</li></ol>\n";
let ACK_STATE='unknown', ACK_REC=null;
function ackLogin(email){email=String(email||'');return email.endsWith('@nrlaw.app')?email.replace('@nrlaw.app',''):email;}
function ackRole(){const sid=myStaffId();const s=sid&&data.staff.find(x=>x.id===sid);const r=(AUTH.profile||{}).role;return (s&&s.role)||({owner:'المالك',admin:'مدير',staff:'موظف',viewer:'عرض فقط'}[r]||'');}
function ackDevice(){const u=navigator.userAgent||'';const dev=/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'جهاز آخر';const br=/CriOS|Chrome/.test(u)?'Chrome':/Safari/.test(u)?'Safari':/Firefox/.test(u)?'Firefox':'';return dev+(br?' — '+br:'')+(window.matchMedia&&matchMedia('(display-mode: standalone)').matches?' (التطبيق المثبّت)':'');}
function ackBody(d){return ACK_TEXT.replace('{NAME}',esc(d.name||'................')).replace('{LOGIN}',esc(d.login||'')).replace('{ROLE}',esc(d.role||'................'));}
async function ensureAck(){
  if(!AUTH.user)return;
  try{const {data:rows}=await rest('acks?select=id,data,updated_at&id=eq.'+encodeURIComponent(AUTH.user.id+':'+ACK_VER));
    if(rows&&rows[0]){ACK_REC=Object.assign({},rows[0].data,{serverAt:rows[0].updated_at});ACK_STATE='done';return;}
    ACK_STATE='needed';showAck();}
  catch(e){ACK_STATE='needed';showAck(/acks|relation|exist/i.test(e.message)?'جدول الإقرارات غير مُنشأ بعد في قاعدة البيانات. أبلغ مالك النظام.':'');}
}
function showAck(err){
  let w=document.getElementById('ackWrap');if(!w){w=document.createElement('div');w.id='ackWrap';document.body.appendChild(w);}
  const d={login:ackLogin(AUTH.user&&AUTH.user.email),role:ackRole()};
  w.innerHTML=`<div class="ackbox"><div class="ackdoc">${ackBody(d)}</div>
   ${err?`<div class="gerr">${esc(err)}</div>`:''}
   <form id="ackForm" class="ackform"><label>اكتب اسمك الكامل (يُعدّ توقيعاً منك)<input name="fullname" required minlength="6" autocomplete="name"></label>
   <label class="ackchk"><input type="checkbox" name="ok" required> قرأت الإقرار وفهمته، وأوافق على جميع ما ورد فيه.</label>
   <button class="primary big" type="submit">أوافق وأوقّع</button>
   <button class="link" type="button" id="ackOut">لا أوافق — تسجيل الخروج</button></form></div>`;
  w.style.display='flex';
  (document.getElementById('ackOut')||{}).onclick=async()=>{await signOut();bioForget();location.reload();};
  (document.getElementById('ackForm')||{}).onsubmit=async ev=>{ev.preventDefault();const f=ev.target;const nm=f.fullname.value.trim().replace(/\s+/g,' ');
    if(nm.split(' ').length<2){alert('اكتب اسمك الكامل (الاسم الأول واسم العائلة على الأقل)');return;}
    const b=f.querySelector('button[type=submit]');b.disabled=true;b.textContent='جارٍ الحفظ...';
    const rec={name:nm,login:d.login,role:ackRole()||d.role,at:kwNow(),device:ackDevice(),ver:ACK_VER,userId:AUTH.user.id};
    try{await rest('acks',{method:'POST',headers:{'Prefer':'return=minimal'},body:{id:AUTH.user.id+':'+ACK_VER,data:rec}});
      ACK_REC=rec;ACK_STATE='done';try{logAudit('موافقة على إقرار السرية','meta',AUTH.user.id,{name:nm});}catch(e){}
      w.innerHTML=`<div class="ackbox" style="text-align:center"><img src="icons/logo.png?v=2" alt="" class="wlogo"><h2 style="color:#1d1d1f">تم حفظ موافقتك على الإقرار</h2>
        <p>اطبع الإقرار ووقّعه، ثم سلّمه إلى <b>مدير المكتب</b>.</p>
        <button class="primary big" id="ackPrint">🖨 طباعة الإقرار</button><button class="sec big" id="ackGo" style="margin-top:8px">متابعة إلى النظام</button></div>`;
      (document.getElementById('ackPrint')||{}).onclick=()=>printAck(ACK_REC);
      (document.getElementById('ackGo')||{}).onclick=()=>{w.remove();renderQueued='force';render();};}
    catch(e){b.disabled=false;b.textContent='أوافق وأوقّع';alert('تعذر حفظ الموافقة: '+e.message);}};
}
function printAck(rec){
  let a=document.getElementById('printArea');if(!a){a=document.createElement('div');a.id='printArea';document.body.appendChild(a);}
  a.innerHTML=`<div class="ackprint"><img src="icons/logo.png?v=2" alt="" class="acklogo"><div class="ackdoc">${ackBody(rec)}</div>
   <div class="acksigs"><table class="acksig"><caption>المقِرّ</caption><tr><td>الاسم</td><td>${esc(rec.name)}</td></tr><tr><td>الموافقة الإلكترونية</td><td>${esc(fmtAt(rec.serverAt||rec.at))} (الكويت)</td></tr><tr><td>الجهاز</td><td>${esc(rec.device||'')}</td></tr><tr><td>التوقيع</td><td class="line"></td></tr></table>
   <table class="acksig"><caption>استلام مدير المكتب</caption><tr><td>الاسم</td><td class="line"></td></tr><tr><td>التوقيع</td><td class="line"></td></tr><tr><td>تاريخ الاستلام</td><td class="line"></td></tr></table></div><div style="font-size:8pt;color:#555;margin-top:1mm">إصدار الإقرار: ${esc(rec.ver||ACK_VER)}</div></div>`;
  setPageOrient('portrait',{margin:'9mm 11mm'});
  document.body.classList.add('printing');try{logAudit('طباعة إقرار السرية','meta',rec.userId||'',{name:rec.name});}catch(e){}
  setTimeout(()=>{window.print();setTimeout(()=>document.body.classList.remove('printing'),500);},100);
}
window.addEventListener('afterprint',()=>document.body.classList.remove('printing'));
// تبويب الإقرارات للمدير
let acksRows=null;
async function loadAcks(){try{const {data:a}=await rest('acks?select=id,data,updated_at&order=updated_at.desc');acksRows=a||[];if(usersRows===null)await loadUsers();}catch(e){acksRows=[];flash('تعذر تحميل الإقرارات',true);}renderQueued='force';render();}
function acksView(){
  if(acksRows===null){loadAcks();return '<div class="empty">جارٍ التحميل...</div>';}
  const by={};acksRows.forEach(r=>{const u=r.id.split(':')[0];if(r.id.endsWith(':'+ACK_VER))by[u]=Object.assign({},r.data,{serverAt:r.updated_at});});
  const users=usersRows||[];
  return `<p class="muted">يوافق كل مستخدم على إقرار السرية إلكترونياً عند أول دخول، ولا يمكن تعديل الموافقة أو حذفها. اطبع الإقرار ليوقّعه الموظف ويسلّمه لمدير المكتب.</p>`+
   subTable(['المستخدم','الاسم الموقَّع','تاريخ الموافقة','الجهاز',''],users.map(u=>{const a=by[u.id];return `<tr><td dir="ltr" style="text-align:right">${esc(ackLogin(u.email))}</td><td>${a?esc(a.name):'<span class="tag" style="background:#fde2e2">لم يوافق بعد</span>'}</td><td>${a?esc(fmtAt(a.serverAt)):''}</td><td>${a?esc(a.device||''):''}</td><td>${a?`<button class="sec" data-act="ackprint" data-u="${esc(u.id)}">🖨 طباعة</button>`:''}</td></tr>`;}).join(''));
}
ACT_H.ackprint=t=>{const r=(acksRows||[]).find(x=>x.id===t.dataset.u+':'+ACK_VER);if(r)printAck(Object.assign({},r.data,{serverAt:r.updated_at}));};
ACT_H.myack=()=>{if(ACK_REC)printAck(ACK_REC);else flash('لا توجد موافقة محفوظة',true);};

// ===== فتح الصفحة المطلوبة عند الضغط على الإشعار =====
let PENDING_LINK=(location.hash||'').length>1?location.hash.slice(1):'';
function takeLink(url){try{const h=new URL(url,location.href).hash.slice(1);if(h){PENDING_LINK=h;tryDeepLink();}}catch(e){}}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='open')takeLink(e.data.url);});
window.addEventListener('hashchange',()=>{if(location.hash.length>1){PENDING_LINK=location.hash.slice(1);tryDeepLink();}});
function tryDeepLink(){
  if(!PENDING_LINK||LOCK.locked||ACK_STATE!=='done'||dbState!=='ok'||!data.cases.length)return;
  const q=new URLSearchParams(PENDING_LINK);PENDING_LINK='';try{history.replaceState(null,'',location.pathname);}catch(e){}
  WELCOME=false;const w=document.getElementById('welcome');if(w)w.remove();clearTableFilters();
  if(q.get('case')){const k=data.cases.find(x=>x.id===q.get('case'));if(k){tab='cases';renderQueued='force';render();setTimeout(()=>openCase(k.id),50);}else flash('لم يُعثر على القضية',true);}
  else if(q.get('hear')){const code=q.get('hear'),n=Number(q.get('deg')||1);tab='hear';renderQueued='force';render();setTimeout(()=>{try{showHear(code,n);}catch(e){}},50);}
  else if(q.get('client')){tab='clients';renderQueued='force';render();setTimeout(()=>{try{editClient(q.get('client'));}catch(e){}},50);}
  else if(q.get('task')){const t=data.tasks.find(x=>x.id===q.get('task'));tab='tasks';renderQueued='force';render();if(t)setTimeout(()=>{try{taskForm(t);}catch(e){}},50);}
  else if(q.get('fin')){tab='acc';renderQueued='force';render();}
}

// ===== الإشعارات على الجوال =====
const VAPID_PUBLIC='BPL8EKnHleJHQZgMQVYTQ5QvlEEG1XlPK-1y7D5tW3pwhBHbM8_1R-OVVn584FPptwogsrMOojhj_XeJl16BvXE';
const pushSupported=()=>('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
const isStandalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
let SW_REG=null, PUSH_ON=false;
async function initPush(){if(!('serviceWorker' in navigator))return;try{SW_REG=await navigator.serviceWorker.register('sw.js',{scope:'./'});const sub=SW_REG.pushManager&&await SW_REG.pushManager.getSubscription();PUSH_ON=!!sub&&Notification.permission==='granted';if(sub&&PUSH_ON)savePushSub(sub);}catch(e){}paintPushBtn();}
function b64uToU8(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
async function subHash(ep){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ep));return Array.from(new Uint8Array(h)).slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('');}
async function savePushSub(sub){try{const j=sub.toJSON();await rest('push_subs?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},body:{id:await subHash(j.endpoint),user_id:AUTH.user.id,data:j}});}catch(e){}}
async function enablePush(){
  if(!pushSupported()){flash(isStandalone()?'جهازك لا يدعم الإشعارات (يحتاج iOS 16.4 أو أحدث)':'افتح التطبيق من أيقونته على الشاشة الرئيسية ثم فعّل الإشعارات',true);return false;}
  if(!isStandalone()&&/iPhone|iPad/.test(navigator.userAgent)){flash('على iPhone: افتح التطبيق من أيقونته على الشاشة الرئيسية ثم فعّل الإشعارات',true);return false;}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){flash('لم تُمنح صلاحية الإشعارات. يمكنك تفعيلها من إعدادات الجوال ← الإشعارات',true);return false;}
  try{const reg=SW_REG||await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToU8(VAPID_PUBLIC)});await savePushSub(sub);PUSH_ON=true;paintPushBtn();flash('تم تفعيل الإشعارات على هذا الجهاز');try{logAudit('تفعيل الإشعارات','meta',AUTH.user.id,{name:ackDevice()});}catch(e){}return true;}
  catch(e){flash('تعذر تفعيل الإشعارات: '+(e.message||e),true);return false;}
}
async function disablePush(){try{const reg=SW_REG||await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub){const id=await subHash(sub.endpoint);await sub.unsubscribe();try{await rest('push_subs?id=eq.'+id,{method:'DELETE'});}catch(e){}}PUSH_ON=false;paintPushBtn();flash('تم إيقاف الإشعارات على هذا الجهاز');}catch(e){flash('تعذر الإيقاف',true);}}
function paintPushBtn(){const b=document.getElementById('pushBtn');if(b)b.textContent=PUSH_ON?'🔕 إيقاف الإشعارات على هذا الجهاز':'🔔 تفعيل الإشعارات';}
ACT_H.pushtoggle=()=>{PUSH_ON?disablePush():enablePush();};
ACT_H.pushwelcome=async()=>{if(await enablePush()){renderQueued='force';render();}};

// ===== تفاصيل التعديل في سجل الحركات =====
const F_AR={follow:'ملاحظة متابعة',name:'الاسم',fn1:'الاسم الأول',fn2:'الاسم الثاني',fn3:'الاسم الثالث',fn4:'الاسم الرابع',fam:'اسم العائلة',phone:'الهاتف',email:'البريد',civilId:'الرقم المدني',status:'الحالة',lawyerId:'المحامي',subject:'الموضوع',opponent:'الخصم',fileNo:'رقم الملف',code:'الكود',start:'تاريخ البدء',end:'تاريخ الانتهاء',due:'تاريخ الانتهاء',title:'الإجراء',staffId:'أوكل إلى',priority:'الأهمية',cost:'التكلفة',notes:'ملاحظات',desc:'الوصف',decision:'القرار',date:'التاريخ',time:'الوقت',who:'الحضور',type:'النوع',amount:'المبلغ',kind:'النوع',no:'الرقم',clientId:'الموكل',role:'الوظيفة',ctype:'التصنيف',nationality:'الجنسية',court:'المحكمة',hall:'القاعة/الدور',auto:'الرقم الآلي',level:'الدرجة',sessions:'الجلسات',verdict:'الحكم',poa:'التوكيلات',docs:'المستندات',moves:'حركة الملف',parties:'الأطراف',exec:'التنفيذ',items:'البنود',installments:'الدفعات',result:'النتيجة',text:'المنطوق',info:'بيانات الدرجة',photo:'الصورة',userId:'حساب الدخول'};
const SKIP_F=new Set(['by','at','id','updated_at','src','autoClosed','prevStatus','autoEnd','doneAt']);
function fv(k,v){if(v==null||v==='')return '—';if(k==='lawyerId'||k==='staffId')return staffName(v);if(k==='clientId')return clientName(v);if(k==='photo')return 'صورة';if((k==='amount'||k==='cost'||k==='total')&&v!==''&&isFinite(Number(v)))return fmt(v);if(typeof v==='object')return Array.isArray(v)?(v.length+' عنصر'):'…';const t=String(v);return t.length>40?t.slice(0,40)+'…':t;}
function itemSum(k,x){if(!x||typeof x!=='object')return String(x);if(k==='sessions')return [x.date,x.time,x.type,x.decision].filter(Boolean).join(' ');if(k==='poa')return 'توكيل '+(x.no||'');if(k==='moves')return 'إلى '+staffName(x.staffId)+' '+(x.start||'');return String(x.name||x.title||x.desc||x.no||x.date||x.type||'').slice(0,40);}
function auditDiff(col,a,b){const F_AR2=Object.assign({},F_AR,(col==='cases'||col==='degrees')?{role:'صفة الخصم',oppRole:'صفة الخصم',clientRole:'صفة الموكل'}:{});
  if(!b)return '';
  if(!a){const keys=Object.keys(b).filter(k=>!SKIP_F.has(k)&&b[k]!==''&&b[k]!=null&&!(Array.isArray(b[k])&&!b[k].length)&&typeof b[k]!=='object').slice(0,6);return keys.map(k=>(F_AR2[k]||k)+': '+fv(k,b[k])).join(' | ');}
  const out=[];
  const walk=(x,y,pre)=>{const keys=new Set([...Object.keys(x||{}),...Object.keys(y||{})]);
    keys.forEach(k=>{if(SKIP_F.has(k))return;const o=(x||{})[k],n=(y||{})[k];if(JSON.stringify(o)===JSON.stringify(n))return;const lab=(pre?pre+' / ':'')+(F_AR2[k]||k);
      if(Array.isArray(o)||Array.isArray(n)){const A=o||[],B=n||[];const as=new Set(A.map(z=>JSON.stringify(z))),bs=new Set(B.map(z=>JSON.stringify(z)));
        const add=B.filter(z=>!as.has(JSON.stringify(z))),del=A.filter(z=>!bs.has(JSON.stringify(z)));
        if(add.length&&del.length&&add.length===del.length&&add.length===1)out.push(lab+': تعديل «'+itemSum(k,del[0])+'» إلى «'+itemSum(k,add[0])+'»');
        else{add.forEach(z=>out.push(lab+': إضافة «'+itemSum(k,z)+'»'));del.forEach(z=>out.push(lab+': حذف «'+itemSum(k,z)+'»'));}}
      else if((o&&typeof o==='object')||(n&&typeof n==='object')){if(k==='photo'){out.push('تغيير الصورة');return;}walk(o||{},n||{},F_AR2[k]||k);}
      else out.push(lab+': من «'+fv(k,o)+'» إلى «'+fv(k,n)+'»');});};
  walk(a,b,'');
  const t=out.join(' | ');return t.length>600?t.slice(0,600)+'…':t;
}
document.addEventListener('change',e=>{if(e.target.id==='auditUser'){auditUser=e.target.value;renderQueued='force';render();}if(e.target.id==='auditDay'){auditDay=e.target.value;renderQueued='force';render();}});

// ===== صفحة الترحيب بعد الدخول =====
let WELCOME=true;
function kwHour(){return Number(kwNow().slice(11,13));}
function paintWelcome(){
  if(!WELCOME||LOCK.locked||ACK_STATE!=='done') return;
  let w=document.getElementById('welcome');
  if(!w){w=document.createElement('div');w.id='welcome';document.body.appendChild(w);
    w.addEventListener('click',e=>{if(e.target.closest('[data-wgo]')||e.target===w){WELCOME=false;w.remove();const t=e.target.closest('[data-wgo]');if(t&&t.dataset.wgo==='home-appeal'){tab='home';homeFollow='appeal';renderQueued='force';render();homeJump('homeFollowCard');}else if(t&&t.dataset.wgo&&t.dataset.wgo!=='home'){tab=t.dataset.wgo;renderQueued='force';render();}}});}
  const ready=dbState==='ok'&&hearLoaded;
  const name=helloName(); const t0=today(); const h=kwHour();
  const greet=h<12?'صباح الخير':(h<17?'نهارك سعيد':'مساء الخير');
  const sid=myStaffId(); const me=sid?data.staff.find(x=>x.id===sid):null; const myName=me?staffFull(me):'';
  const todayS=ready?allSessions().filter(x=>x.s.date===t0).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s))):[];
  const mineS=myName?todayS.filter(x=>sesIsMine(x.s,sid,myName)):[];
  const myTasks=ready&&sid?data.tasks.filter(t=>t.staffId===sid&&taskStatus(t)!=='منجز'):[];
  const late=ready?data.tasks.filter(t=>taskStatus(t)!=='منجز'&&t.due&&t.due<t0&&(!sid||t.staffId===sid)).length:0;
  const dl=ready?deadlines().filter(x=>!x.ours&&x.a.left<=7).length:0;
  const list=(myName&&mineS.length?mineS:todayS).slice(0,5);
  const card=(n,l,cls,go)=>`<button class="wcard ${cls}" data-wgo="${go}"><b>${ready?n:'…'}</b><span>${l}</span></button>`;
  w.innerHTML=`<div class="wbox">
    <img src="icons/logo.png?v=2" alt="" class="wlogo">
    <div class="wgreet">${greet}</div>
    <h1>أهلاً، ${esc(name||'بك')}</h1>
    <div class="wdate">${esc(wday(t0))} ${esc(t0)} — مكتب المحامية نادية الرويعي</div>
    <div class="wcards">
      ${card(myName?mineS.length:todayS.length,myName?'جلساتي اليوم':'جلسات المكتب اليوم','blue','hear')}
      ${sid?card(myTasks.length,'إجراءاتي غير المنجزة','','mine'):card(data.tasks.filter(t=>taskStatus(t)!=='منجز').length,'إجراءات غير منجزة','','tasks')}
      ${card(late,'إجراءات متأخرة','red','tasks')}
      ${card(dl,'طعون تنتهي خلال 7 أيام','red','home-appeal')}
    </div>
    ${ready&&list.length?`<div class="wlist"><div class="wlh">${myName&&mineS.length?'جلساتك اليوم':'جلسات اليوم'}</div>${list.map(x=>{const k=caseOfCode(x.code);const i=x.d.info||{};return `<div class="witem"><span>${esc(fmtTime(x.s.time))}</span><b>${esc(k?caseClientName(k):x.code)}</b><small>${esc(i.court||'')}${i.hall?' — '+esc(i.hall):''}</small></div>`;}).join('')}${(myName&&mineS.length?mineS:todayS).length>5?`<div class="muted" style="text-align:center">و${(myName&&mineS.length?mineS:todayS).length-5} جلسات أخرى</div>`:''}</div>`:(ready?'<div class="muted" style="margin:6px 0 2px">لا توجد جلسات اليوم</div>':'<div class="muted">جارٍ تحميل البيانات…</div>')}
    ${pushSupported()&&!PUSH_ON&&(typeof Notification==='undefined'||Notification.permission!=='denied')?`<button class="sec big" data-act="pushwelcome" style="font-size:16px;padding:12px;border-radius:12px">🔔 فعّل الإشعارات لتصلك الإضافات والتعديلات</button>`:''}
    <button class="primary big" data-wgo="home">ابدأ العمل</button>
    ${APP_NUM_S?`<div class="wver"><span>نظام إدارة المكتب</span><i></i><span>الإصدار <bdi>${esc(APP_NUM_S)}</bdi></span></div>`:''}
    ${!sid&&ready?'<div class="muted" style="font-size:12px">لتظهر لك جلساتك وإجراءاتك الخاصة، اربط حسابك باسمك من «أعمالي».</div>':''}
  </div>`;
}

// ===== إدارة المستخدمين (المالك فقط يغيّر الصلاحيات) =====
let usersRows=null;
const ROLE_AR={owner:'المالك',admin:'مدير',staff:'موظف (إدخال وتعديل)',staff_lim:'موظف (إدخال فقط)',viewer:'عرض فقط'};
const uRole=u=>u&&u.role==='staff'&&limIds().includes(u.id)?'staff_lim':(u&&u.role);
async function setLim(uidv,on){let ids=limIds().slice();const has=ids.includes(uidv);if(on===has)return true;ids=on?ids.concat([uidv]):ids.filter(x=>x!==uidv);return await write('meta','limited',{id:'limited',ids});}
// المالك يدير كل الحسابات عدا حسابه، والمدير يدير حسابات الموظفين و«عرض فقط» فقط
const canMng=u=>!!u&&u.id!==myId&&(isOwner?u.role!=='owner':(isAdmin&&['staff','viewer'].includes(u.role)));
const roleOpts=()=>Object.entries(ROLE_AR).filter(([k])=>isOwner?k!=='owner':['staff','staff_lim','viewer'].includes(k));
async function loadUsers(){try{const {data}=await rest('profiles?select=id,email,name,role,active,created_at&order=created_at.asc');usersRows=data||[];}catch(e){usersRows=[];flash('تعذر تحميل المستخدمين',true);}renderQueued='force';render();}
function usersView(){
  if(usersRows===null){loadUsers();return '<div class="empty">جارٍ التحميل...</div>';}
  const linked={};Object.entries(live.links||{}).forEach(([u,l])=>{linked[u]=l.staffId;});
  const shown=e=>String(e||'').endsWith('@nrlaw.app')?String(e).replace('@nrlaw.app',''):e;
  const form=isAdmin?`<h3>إنشاء حساب دخول لموظف</h3><form class="grid" data-form="newuser" autocomplete="off">
    <label>البريد الإلكتروني (للدخول)<input name="login" id="nuEmail" type="email" required dir="ltr" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="name@example.com"></label>
    <label>الاسم<input name="name" id="nuName" placeholder="الاسم كما يظهر في النظام"></label>
    <label>كلمة سر مؤقتة (10 أحرف على الأقل)<input name="password" id="nuPass" type="text" minlength="10" required dir="ltr" autocomplete="new-password" placeholder="اكتب كلمة السر"></label><button type="button" class="sec" data-act="suggestpass" data-target="nuPass">اقترح كلمة سر</button>
    <label>الصلاحية<select name="role">${roleOpts().map(([k,l])=>`<option value="${k}"${k==='staff'?' selected':''}>${l}</option>`).join('')}</select></label>
    <label>الوظيفة<input name="job" id="nuJob" list="jobList" placeholder="محامي، مستشار، معقب قضايا..."><datalist id="jobList">${['محامي','مستشار قانوني','معقب قضايا','مندوب محكمة','سكرتير','محاسب','مدير المكتب'].map(j=>`<option value="${j}">`).join('')}</datalist></label>
    <label>الهاتف<input name="phone" id="nuPhone" dir="ltr" inputmode="tel"></label>
    <label>شخص موجود في الأفراد (اختياري)<select name="staffId" id="nuStaff"><option value="">— شخص جديد (يُضاف للأفراد) —</option>${data.staff.filter(x=>!Object.values(linked).includes(x.id)).map(x=>`<option value="${esc(x.id)}">${esc(staffFull(x))}${x.role?' — '+esc(x.role):''}</option>`).join('')}</select></label>
    <button class="primary" type="submit">إنشاء الحساب</button></form>
    <p class="muted">سلّم البريد وكلمة السر للموظف شخصياً. عند أول دخول يفعّل البصمة ثم يغيّر كلمة السر من 👤 ← تغيير كلمة السر.</p><hr style="margin:14px 0">`:'';
  return form+`<h3>الحسابات (${usersRows.length})</h3>`+
  subTable(['البريد','الشخص في الأفراد','الوظيفة','الصلاحية','الحالة',''],usersRows.map(u=>`<tr><td dir="ltr" style="text-align:right">${esc(shown(u.email))}</td><td>${isAdmin&&(isOwner||u.role!=='owner')?`<select class="linkSel" data-uid="${esc(u.id)}"><option value="">— غير مربوط —</option>${data.staff.map(x=>`<option value="${esc(x.id)}"${linked[u.id]===x.id?' selected':''}${Object.entries(linked).some(([uu,ss])=>ss===x.id&&uu!==u.id)?' disabled':''}>${esc(staffFull(x))}</option>`).join('')}</select>`:esc(linked[u.id]?staffName(linked[u.id]):(u.name||''))}</td><td>${esc(linked[u.id]?((data.staff.find(x=>x.id===linked[u.id])||{}).role||''):'—')}</td><td>${canMng(u)?`<select data-uid="${esc(u.id)}" class="roleSel">${roleOpts().map(([k,l])=>`<option value="${k}"${uRole(u)===k?' selected':''}>${l}</option>`).join('')}</select>`:esc(ROLE_AR[uRole(u)]||u.role)}</td><td>${u.active?'<span class="tag">نشط</span>':'<span class="tag" style="background:#fde2e2">موقوف</span>'}</td><td>${canMng(u)?`<button class="sec" data-act="userpass" data-id="${esc(u.id)}" data-n="${esc(shown(u.email))}">تغيير كلمة السر</button> <button class="${u.active?'del':'sec'}" data-act="useractive" data-id="${esc(u.id)}" data-v="${u.active?'0':'1'}">${u.active?'إيقاف':'تفعيل'}</button> <button class="del" data-act="userdel" data-id="${esc(u.id)}">حذف</button>`:''}</td></tr>`).join(''))+
  `<p class="muted" style="margin-top:10px">موظف (إدخال وتعديل): يضيف ويعدّل كل البيانات. موظف (إدخال فقط): يضيف البيانات ويرحّل الجلسات ويعدّلها، ولا يعدّل القضايا ودرجات التقاضي والأحكام والإجراءات إلا ما أدخله هو. الحذف للمالك والمدير فقط.</p>`+(()=>{const no=data.staff.filter(x=>!Object.values(linked).includes(x.id));return no.length?`<h3 style="margin-top:16px">أشخاص في الأفراد بدون حساب دخول (${no.length})</h3><p class="muted">هؤلاء يظهرون في القضايا والجلسات والإجراءات لكن لا يدخلون التطبيق. اضغط «إنشاء حساب» بجانب الشخص فتُملأ بياناته في النموذج أعلاه، ثم أكمل البريد وكلمة السر.</p>`+subTable(['الاسم','الوظيفة','البريد','الهاتف',''],no.map(x=>`<tr><td>${esc(staffFull(x))}</td><td>${esc(x.role||'')}</td><td dir="ltr" style="text-align:right">${esc(x.email||'')}</td><td dir="ltr" style="text-align:right">${esc(x.phone||'')}</td><td>${isAdmin?`<button class="sec" data-act="mkacct" data-sid="${esc(x.id)}">إنشاء حساب</button>`:''}</td></tr>`).join('')):'';})();
}
function genPass(){const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';const r=crypto.getRandomValues(new Uint8Array(12));return Array.from(r,x=>a[x%a.length]).join('');}
FORM_H.newuser=async(f,v)=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v.login||'').trim())){flash('اكتب بريداً إلكترونياً صحيحاً',true);return;}try{
  let sid=v.staffId;
  if(!sid){const nm=String(v.name||v.login).trim().replace(/\s+/g,' ');const parts=nm.split(' ');sid='emp-'+uid();
    const code=await finalNo('staff','EMP-','',Math.max(999,maxNum(data.staff,x=>x.code)));
    await write('staff',sid,{id:sid,code,fn1:parts[0]||nm,fn2:parts.length>2?parts.slice(1,-1).join(' '):'',fam:parts.length>1?parts[parts.length-1]:'',name:nm,role:v.job||'',phone:v.phone||'',status:'نشط',joined:today()});}
  else if(v.job||v.phone){const cur=live.staff[sid];if(cur)await write('staff',sid,Object.assign({},cur,v.job?{role:v.job}:{},v.phone?{phone:v.phone}:{}));}
  const r=await adminFn({action:'create',login:v.login,password:v.password,name:v.name,role:v.role==='staff_lim'?'staff':v.role,staffId:sid});if(v.role==='staff_lim'&&r&&r.id)await setLim(r.id,true);logAudit('إنشاء حساب','meta',r.id,{name:v.login});
  $('#panel').innerHTML=`<div class="toolbar"><h2>تم إنشاء الحساب</h2><button class="sec" data-act="close">إغلاق</button></div><div class="kv"><div><span>البريد: </span><b dir="ltr">${esc(v.login.trim().toLowerCase())}</b></div><div><span>كلمة السر المؤقتة: </span><b dir="ltr">${esc(v.password)}</b></div></div><p class="muted">انسخها الآن وسلّمها للموظف شخصياً؛ لن تظهر مرة أخرى. رابط التطبيق: https://ilawteam.github.io/nrlaw-app/</p>`;$('#overlay').classList.add('show');usersRows=null;renderQueued='force';render();}
  catch(e){flash(/Failed to fetch|404/.test(e.message)?'دالة إدارة الحسابات غير مثبتة بعد في Supabase':e.message,true);}};
function fillFromStaff(sid){const x=data.staff.find(y=>y.id===sid);if(!x)return;const set=(id,v)=>{const el=document.getElementById(id);if(el&&v!=null&&v!=='')el.value=v;};set('nuName',staffFull(x));set('nuJob',x.role||'');set('nuPhone',x.phone||'');set('nuEmail',x.email||'');}
document.addEventListener('change',async e=>{
  if(e.target.id==='nuStaff'){fillFromStaff(e.target.value);return;}
  const s=e.target.closest&&e.target.closest('.linkSel');if(!s)return;
  try{if(s.value){await db.collection('links').doc(s.dataset.uid).set({staffId:s.value,at:kwNow()});logAudit('ربط حساب بشخص','links',s.dataset.uid,{name:staffName(s.value)});flash('تم الربط بـ '+staffName(s.value));}
      else{await db.collection('links').doc(s.dataset.uid).delete();flash('تم فك الربط');}}catch(err){flash('تعذر الربط: '+err.message,true);}
  renderQueued='force';render();});
ACT_H.mkacct=t=>{const sel=document.getElementById('nuStaff');if(sel){sel.value=t.dataset.sid;fillFromStaff(t.dataset.sid);}const f=document.querySelector('[data-form=newuser]');if(f){f.scrollIntoView({behavior:'smooth',block:'start'});const em=document.getElementById('nuEmail');setTimeout(()=>{if(em&&!em.value)em.focus();else{const p=document.getElementById('nuPass');if(p)p.focus();}},350);}};
ACT_H.suggestpass=t=>{const el=document.getElementById(t.dataset.target);if(el){el.value=genPass();el.focus();}};
ACT_H.userpass=t=>{
  $('#panel').innerHTML=`<div class="toolbar"><h2>تغيير كلمة سر المستخدم: <span dir="ltr">${esc(t.dataset.n)}</span></h2><button class="sec" data-act="close">إغلاق</button></div>
  <form class="grid" data-form="userpass" data-id="${esc(t.dataset.id)}" data-n="${esc(t.dataset.n)}" autocomplete="off">
   <label>كلمة السر الجديدة (10 أحرف على الأقل)<input name="p1" id="upP1" type="text" minlength="10" required dir="ltr" autocomplete="new-password"></label>
   <label>تأكيد كلمة السر<input name="p2" type="text" minlength="10" required dir="ltr" autocomplete="new-password"></label>
   <button type="button" class="sec" data-act="suggestpass2">اقترح كلمة سر</button>
   <button class="primary" type="submit">حفظ كلمة السر</button>
  </form><p class="muted">سلّم كلمة السر للموظف شخصياً، وسيُطلب منه الدخول بها من جديد على أجهزته.</p>`;
  $('#overlay').classList.add('show');setTimeout(()=>{const i=$('#upP1');if(i)i.focus();},50);
};
ACT_H.suggestpass2=()=>{const p=genPass();const f=document.querySelector('[data-form=userpass]');if(f){f.p1.value=p;f.p2.value=p;}};
FORM_H.userpass=async(f,v)=>{if(v.p1!==v.p2){flash('كلمتا السر غير متطابقتين',true);return;}if(String(v.p1).length<10){flash('كلمة السر يجب أن تكون 10 أحرف على الأقل',true);return;}
  try{await adminFn({action:'set_password',id:f.dataset.id,password:v.p1});logAudit('تغيير كلمة سر','meta',f.dataset.id,{name:f.dataset.n});flash('تم تغيير كلمة سر '+f.dataset.n);$('#overlay').classList.remove('show');}catch(e){flash(e.message,true);}};
ACT_H.userdel=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد الحذف';return;}try{await adminFn({action:'delete',id:t.dataset.id});logAudit('حذف حساب','meta',t.dataset.id,{name:t.dataset.id});flash('حُذف الحساب');usersRows=null;renderQueued='force';render();}catch(e){flash(e.message,true);}};
document.addEventListener('change',async e=>{const s=e.target.closest&&e.target.closest('.roleSel');if(!s)return;try{await rest('profiles?id=eq.'+s.dataset.uid,{method:'PATCH',body:{role:s.value==='staff_lim'?'staff':s.value}});await setLim(s.dataset.uid,s.value==='staff_lim');logAudit('تغيير صلاحية','meta',s.dataset.uid,{name:ROLE_AR[s.value]||s.value});flash('تم تغيير الصلاحية');}catch(err){flash('تعذر التغيير',true);}usersRows=null;renderQueued='force';render();});
ACT_H.useractive=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}try{await rest('profiles?id=eq.'+t.dataset.id,{method:'PATCH',body:{active:t.dataset.v==='1'}});logAudit(t.dataset.v==='1'?'تفعيل حساب':'إيقاف حساب','meta',t.dataset.id,{name:t.dataset.id});flash('تم');}catch(err){flash('تعذر التنفيذ',true);}usersRows=null;renderQueued='force';render();};
ACT_H.logout=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد الخروج';return;}await signOut();bioForget();location.reload();};
ACT_H.lock=()=>lockNow('');
ACT_H.chpass=()=>{$('#panel').innerHTML=`<div class="toolbar"><h2>تغيير كلمة السر</h2><button class="sec" data-act="close">إغلاق</button></div><form class="grid" data-form="chpass"><label>كلمة السر الجديدة (10 أحرف على الأقل)<input name="p1" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><label>تأكيدها<input name="p2" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><button class="primary" type="submit">حفظ</button></form>`;$('#overlay').classList.add('show');};
FORM_H.chpass=async(f,v)=>{if(v.p1!==v.p2){flash('كلمتا السر غير متطابقتين',true);return;}try{await authFetch('user',{password:v.p1},'PUT');flash('تم تغيير كلمة السر');$('#overlay').classList.remove('show');}catch(e){flash('تعذر التغيير: '+e.message,true);}};
ACT_H.bioreset=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}try{bioForget();await bioRegister();flash('تم تفعيل البصمة على هذا الجهاز');}catch(e){flash('تعذر تفعيل البصمة: '+(e.message||e),true);}};

// ===== طباعة رول الجلسات بشكل الورقة المعتمدة في المكتب =====
// كل قضية في ثلاثة أسطر: الجلسة التالية / جلسة الرول (عريضة) / الجلسة السابقة، والجلسات مجمّعة حسب اليوم
const OPP_ROLE=new Proxy({'مدعى عليهم':'مدعي','مستأنف ضدهم':'مستأنف','شاكية':'مشكو ضده','مشكو ضدها':'شاكي','معارضة':'معارض ضده','معارض ضدها':'معارض','متهم معارض':'سلطة الاتهام','متهمة معارضة':'سلطة الاتهام','متهم مستأنف':'سلطة الاتهام','متهمة مستأنفة':'سلطة الاتهام','سلطة الاتهام':'متهم','طاعنة':'مطعون ضده','مطعون ضدها':'طاعن','مستشكلة':'مستشكل ضده','مستشكل ضدها':'مستشكل','مقدم ضدها':'طالب','ملتمس ضدها':'ملتمس','مدعي عليها':'مدعي','مستانف':'مستأنف ضده','جاني':'مجني عليه','شاكي':'مشكو ضده','مشكو ضده':'شاكي','مشكو في حقه':'شاكي','متظلمه':'متظلم ضده','متظلمة':'متظلم ضده','مقدم ضده':'مقدم الطلب','مقدم الطلب':'مقدم ضده','طالبة':'مطلوب ضده','طالب':'مطلوب ضده','ملتمس / ملتمسة':'ملتمس ضده','ملتمسة':'ملتمس ضده','مدعي':'مدعى عليه','مدعية':'مدعى عليه','مدعي عليه':'مدعي','مدعى عليه':'مدعي','مدعى عليها':'مدعي','مدعي عليهم':'مدعي','مستأنف':'مستأنف ضده','مستأنفة':'مستأنف ضده','مستانفة':'مستأنف ضده','مستأنف ضده':'مستأنف','مستأنف ضدها':'مستأنف','متظلم':'متظلم ضده','متظلم ضده':'متظلم','متظلم ضدها':'متظلم','معارض':'معارض ضده','معارض ضده':'معارض','مستشكل':'مستشكل ضده','مستشكل ضده':'مستشكل','ملتمس':'ملتمس ضده','ملتمس ضده':'ملتمس','طاعن':'مطعون ضده','مطعون ضده':'طاعن','متهم':'سلطة الاتهام','متهمة':'سلطة الاتهام','سلطة إتهام':'متهم','مجني عليه':'متهم','مجني عليها':'متهم'},{get:(o,k)=>typeof k==='string'?o[k.trim()]:o[k]});
function rollPrintHtml(list,from,to,extra){
  list=list.slice().sort((a,b)=>sesKey(a.x.s).localeCompare(sesKey(b.x.s))||((a.i.court||'')+(a.i.hall||'')).localeCompare((b.i.court||'')+(b.i.hall||'')));
  const sl=s=>s?`<td class="nw">${esc(s.who||'')}</td><td class="nw">${esc(s.type||'')}</td><td class="nw">${esc(String(s.date||'').split('-').reverse().join('-'))}</td><td class="nw">${esc(fmtTime(s.time))}</td><td>${esc(s.decision||'')}</td>`:'<td>-</td><td>-</td><td>-</td><td>-</td><td>-</td>';
  let rows='',day='',n=0,dn=0;
  list.forEach(r=>{const s=r.x.s,k=r.k||{},i=r.i||{};
    if(s.date!==day){if(day)rows+='<tr class="rsep"><td colspan="9"></td></tr>';day=s.date;dn=0;rows+=`<tr class="rday"><td colspan="9">${esc(wday(day))} ${esc(day)}</td></tr>`;}else rows+='<tr class="rsep"><td colspan="9"></td></tr>';
    n++;dn++;const ss=(r.x.d.sessions||[]).slice().sort((a,b)=>sesKey(a).localeCompare(sesKey(b)));const ix=ss.findIndex(z=>z===s||(z.date===s.date&&String(z.time||'')===String(s.time||'')));
    const nx=ix>=0?ss[ix+1]:null,pv=ix>0?ss[ix-1]:null;const orole=i.oppRole||k.role||'';const role=i.clientRole||OPP_ROLE[orole]||'';   // الحقل role في القضية = صفة الخصم
    const band=dn%2?'rb':'';
    rows+=`<tr class="${band} rt"><td rowspan="3" class="rno"><div>${esc(String(k.fileNo||'').replace(/^المكتب\s*/,'')||r.x.code)}</div><small>${dn}</small></td><td rowspan="3" class="rpart"><div><b>${esc(caseClientName(k))}</b>${role?` (${esc(role)})`:''}</div><div>${esc(k.opponent||'')}${orole&&k.opponent?` (${esc(orole)})`:''}</div>${endMark(r.x.d)?`<div><b>${esc(endMark(r.x.d,1))}</b></div>`:''}</td><td rowspan="3"><div>${esc(i.court||'')}${i.level?' / '+esc(String(i.level).replace(/^(المحكمة|محكمة)\s*/,'')):''}</div><div>${esc(k.subject||'')}</div><div class="nw">${(()=>{const hp=String(i.hall||'').split('/').map(x=>x.trim()).filter(Boolean);return hp.length>1?'الدور '+esc(hp[1])+' / القاعة '+esc(hp[0]):hp.length?'القاعة '+esc(hp[0]):'';})()}</div></td><td rowspan="3"><div class="nw">${esc(circTxt(i))}</div><div class="nw">${cnoH(i.no)}</div><div class="nw">${esc(i.auto||'')}</div></td>${sl(nx)}</tr>`;
    rows+=`<tr class="${band} rcur">${sl(s)}</tr><tr class="${band} rbt">${sl(pv)}</tr>`;});
  return `<div class="rhdr"><div class="rr"><div class="ro">مكتب المحامية نادية الرويعي</div><div>للمحاماة والاستشارات القانونية</div><div>من ${esc(from)} إلى ${esc(to)}${extra?' — '+esc(extra):''}</div></div><div class="rc"><img src="icons/logo.png?v=2" alt=""><div class="rt1">رول الجلسات</div></div><div class="rl"><div>العدد : ${n}</div><div class="rdt">${esc(fmtAt(kwNow()))}</div></div></div>
  <table class="rtab"><thead><tr><th>المكتب</th><th>الموكل / الخصم</th><th>المحكمة / الموضوع / الدائرة</th><th>القضية / الرقم الآلي</th><th>الحضور</th><th>النوع</th><th>التاريخ</th><th>الوقت</th><th>القرار</th></tr></thead><tbody>${rows||'<tr><td colspan="9">لا توجد جلسات</td></tr>'}</tbody></table>`;
}
{const _rp=ACT_H.repprint;ACT_H.repprint=()=>{if(repTab!=='roll')return _rp();
  const from=repFrom||today(),to=repTo||dayStr(7);
  const list=allSessions().filter(x=>x.s.date>=from&&x.s.date<=to&&(!repCourt||(x.d.info||{}).court===repCourt)).map(x=>({x,k:caseOfCode(x.code),i:x.d.info||{}}));
  savePrint('رول الجلسات من '+from+' إلى '+to,rollPrintHtml(list,from,to,repCourt?('المحكمة: '+repCourt):''),{bare:true});};}
ACT_H.rollprint=async t=>{const date=t.dataset.date||nextWorkDay();const rows=rollRows(date);if(!rows.length){flash('لا توجد جلسات يوم '+date,true);return;}
  await savePrint('رول جلسات '+wday(date)+' '+date,rollPrintHtml(rows,date,date),{bare:true});};

// ===== نوتة الحضور (الإنابة) لكل جلسة: تُحفظ مع الجلسة وتُطبع في صفحة A4 واحدة =====
function findSes(code,deg,sid,date,time){const d=(HEAR[code]||[]).find(x=>x.deg===deg);if(!d)return {};const s=(d.sessions||[]).find(z=>(sid&&z.sid===sid)||(!sid&&z.date===date&&String(z.time||'')===String(time||'')));return {d,s};}
function noteBtn(code,d,s){return noteBtn1(code,d,s)+' '+updBtn(code,d,s);}
function updBtn(code,d,s){const has=!!(s&&(s.upd||s.updNext||s.updAt||s.updPrintAt));return `<button class="sec nbtn${has?' has':''}" data-act="sesupd" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(fmtTime(s.time))}" title="${has?'المستجدات (تم فيها إجراء)':'المستجدات'}">📋</button>`;}
function noteBtn1(code,d,s){const has=!!(s&&(s.note||s.noteLawyer||s.noteNews||s.noteAt));return `<button class="sec nbtn${has?' has':''}" data-act="sesnote" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(fmtTime(s.time))}" title="${has?'نوتة الحضور (تم فيها إجراء)':'نوتة الحضور'}">📝</button>`;}
function noteData(code,d,s){const k=caseOfCode(code)||{};const i=d.info||{};const ss=(d.sessions||[]).slice().sort((a,b)=>sesKey(a).localeCompare(sesKey(b)));const ix=ss.indexOf(s);const pv=ix>0?ss[ix-1]:null;
  const hp=String(i.hall||'').split('/').map(x=>x.trim());const orole=i.oppRole||k.role||'';const crole=i.clientRole||OPP_ROLE[orole]||'';
  return {k,i,client:caseClientName(k),crole,opp:k.opponent||'',orole,hallNo:hp[0]||'',floor:hp[1]||'',prevDec:(pv&&pv.decision)||s.decision||'',pvDate:(pv&&pv.date)||'',pvDec:(pv&&pv.decision)||''};}
ACT_H.sesnote=t=>{const code=t.dataset.code,deg=Number(t.dataset.deg);const {d,s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s){flash('لم أجد الجلسة',true);return;}
  const n=noteData(code,d,s);const rd=ro();
  $('#panel').innerHTML=`<div class="toolbar"><h2>نوتة الحضور — ${esc(n.client)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="kv"><div><span>الرقم الآلي: </span>${autoLink(n.i.auto)}</div><div><span>القضية: </span>${cnoH(n.i.no)} — ${esc(circTxt(n.i))} — ${esc(n.i.court||'')}</div><div><span>الموكل: </span>${esc(n.client)}${n.crole?' ('+esc(n.crole)+')':''}</div><div><span>الخصم: </span>${esc(n.opp)}${n.orole?' ('+esc(n.orole)+')':''}</div><div><span>الجلسة: </span>${esc(s.date)} ${esc(fmtTime(s.time))} — ${esc(s.type||'')} — الدور ${esc(n.floor)} القاعة ${esc(n.hallNo)}</div></div>
  <form class="grid" data-form="sesnote" data-code="${esc(code)}" data-deg="${deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}" data-time="${esc(fmtTime(s.time))}">
   <label style="grid-column:1/-1">الطلبات المطلوب إبداؤها في الجلسة<textarea name="note" rows="5"${rd?' disabled':''}>${esc(s.note||'')}</textarea></label>
   <label style="grid-column:1/-1">مستجدات جلسة اليوم (اختياري — تُترك أسطر فارغة في الطباعة إن لم تُكتب)<textarea name="noteNews" rows="2"${rd?' disabled':''}>${esc(s.noteNews||'')}</textarea></label>
   <div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap">${rd?'<button class="primary" type="button" data-act="noteprint">🖨 طباعة</button>':'<button class="primary" type="submit" name="act" value="print">🖨 طباعة</button>'}</div>
  </form>${s.noteAt?`<div class="muted" style="font-size:12px;margin-top:6px">آخر تعديل للنوتة: ${esc(fmtAt(s.noteAt))} — ${esc(byName(s.noteBy)||'')}</div>`:''}`;
  $('#overlay').classList.add('show');};
async function saveNote(f,v){const code=f.dataset.code,deg=Number(f.dataset.deg),sid=f.dataset.sid,date=f.dataset.date,time=f.dataset.time;
  const patch={note:String(v.note||'').trim(),noteNews:String(v.noteNews||'').trim(),noteAt:kwNow(),noteBy:myId||''};
  return saveDeg(code,deg,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(z=>(sid&&z.sid===sid)||(!sid&&z.date===date&&String(z.time||'')===String(time||'')));if(ix<0)return false;Object.assign(arr[ix],patch);return {sessions:arr};});}
let NOTE_ACT='print';document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-form=sesnote] button[type=submit]');if(b)NOTE_ACT=b.value;},true);
FORM_H.sesnote=async(f,v)=>{const act=NOTE_ACT;NOTE_ACT='print';
  const vals={note:f.note.value,noteNews:f.noteNews.value};
  if(!(await saveNote(f,vals)))return;flash('تم حفظ نوتة الحضور');
  if(act==='print')printNote(f.dataset.code,Number(f.dataset.deg),f.dataset.sid,f.dataset.date,f.dataset.time,vals);
  else{$('#overlay').classList.remove('show');renderQueued='force';setTimeout(render,300);}};
ACT_H.noteprint=t=>{const f=t.closest('form');printNote(f.dataset.code,Number(f.dataset.deg),f.dataset.sid,f.dataset.date,f.dataset.time,{note:f.note.value,noteNews:f.noteNews.value});};
function printNote(code,deg,sid,date,time,v){const {d,s}=findSes(code,deg,sid,date,time);if(!s){flash('لم أجد الجلسة',true);return;}const n=noteData(code,d,s);
  const dmy=String(s.date||'').split('-').reverse().join('-');const lines=(txt,cnt)=>txt?`<div class="nval nml">${esc(txt)}</div>`:`<div class="nlines">${'<div></div>'.repeat(cnt)}</div>`;
  const html=`<div class="nprint"><div class="nleft"><div class="ndate">${esc(fmtAt(kwNow()))}</div><img src="icons/logo.png?v=2" alt=""></div><div class="nhdr"><div class="nhr"><div class="no1">مكتب المحامية نادية الرويعي</div><div class="no2">للمحاماة والاستشارات القانونية</div></div></div>
  <div class="ntitle">نوتة إنابة</div>
  <div class="nline nlaw"><span>أنبنا عنا الأستاذ المحامي المناب المحترم</span></div>
  <div class="nline"><span>للحضور في الدعوى الآتي بيانها :</span></div>
  <table class="ntab">
   <tr><th>القضية رقم :</th><td class="nval">${cnoH(n.i.no)}${circTxt(n.i)?' - '+esc(circTxt(n.i)):''}${n.i.court?`<span class="ncourt">${/^محكمة/.test(n.i.court)?'':'محكمة '}${esc(n.i.court)}</span>`:''}</td></tr>
   <tr><th>الرقم الآلي :</th><td class="nval nauto">${esc(n.i.auto||'')}</td></tr>
   <tr><th>اسم الموكل :</th><td class="nval">${esc(n.client)}${n.crole?' ( '+esc(n.crole)+' )':''}</td></tr>
   <tr><th>اسم الخصم :</th><td class="nval">${esc(n.opp)}${n.orole?' ( '+esc(n.orole)+' )':''}</td></tr>
   <tr><th>الجلسة السابقة :</th><td class="nval">${n.pvDate?`<span dir="ltr">${esc(String(n.pvDate).split('-').reverse().join('-'))}</span>&nbsp;&nbsp; `:''}${esc(n.pvDec||(n.pvDate?'':'لا توجد جلسة سابقة'))}</td></tr>
   <tr><th>جلسة يوم :</th><td class="nval"><span dir="ltr">${esc(dmy)}</span>&nbsp;&nbsp; <span dir="ltr">${esc(fmtTime(s.time))}</span>&nbsp;&nbsp; ${esc(s.type||'')}&nbsp;&nbsp; الدور : ${esc(n.floor)}&nbsp;&nbsp; القاعة : ${esc(n.hallNo)}</td></tr>
  </table>
  <div class="nsec">للتفضل بإبداء الطلبات الآتية</div><div class="nreq">${lines(v.note,4)}</div>
  <div class="nsec2">مستجدات جلسة اليوم :</div>${lines(v.noteNews,2)}
  <div class="nthanks">وتفضلوا بقبول فائق الاحترام والتقدير</div>
  <div class="nsign">المحامية نادية الرويعي</div></div>`;
  savePrint('نوتة إنابة — '+n.client+' — '+s.date,html,{bare:true,orient:'portrait',margin:'8mm 14mm 10mm',noFtr:true});}

// ===== المستجدات: نافذة وورقة بنفس تنسيق نوتة الحضور (النموذج النهائي يُستكمل لاحقاً) =====
ACT_H.sesupd=t=>{const code=t.dataset.code,deg=Number(t.dataset.deg);const {d,s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s){flash('لم أجد الجلسة',true);return;}
  const n=noteData(code,d,s);const rd=ro();
  $('#panel').innerHTML=`<div class="toolbar"><h2>مستجدات — ${esc(n.client)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="kv kvbig"><div><span>الرقم الآلي: </span>${autoLink(n.i.auto)}</div><div><span>القضية: </span>${cnoH(n.i.no)} — ${esc(circTxt(n.i))} — ${esc(n.i.court||'')}</div><div><span>الموكل: </span>${esc(n.client)}${n.crole?' ('+esc(n.crole)+')':''}</div><div><span>الخصم: </span>${esc(n.opp)}${n.orole?' ('+esc(n.orole)+')':''}</div><div><span>الجلسة: </span>${esc(s.date)} ${esc(fmtTime(s.time))} — ${esc(s.type||'')} — الدور ${esc(n.floor)} القاعة ${esc(n.hallNo)}</div></div>
  <form class="grid" data-form="sesupd" data-code="${esc(code)}" data-deg="${deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}" data-time="${esc(fmtTime(s.time))}">
   <label style="grid-column:1/-1">المستجدات والطلبات المطروحة<textarea name="upd" rows="5"${rd?' disabled':''}>${esc(s.upd||'')}</textarea></label>
   <label style="grid-column:1/-1">مستجدات الجلسة القادمة<textarea name="updNext" rows="3"${rd?' disabled':''}>${esc(s.updNext||'')}</textarea></label>
   <div style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap">${rd?'<button class="primary" type="button" data-act="updprint">🖨 طباعة</button>':'<button class="primary" type="submit" value="print">🖨 طباعة</button>'}</div>
  </form>${s.updAt?`<div class="muted" style="font-size:12px;margin-top:6px">آخر تعديل للمستجدات: ${esc(fmtAt(s.updAt))} — ${esc(byName(s.updBy)||'')}</div>`:''}`;
  $('#overlay').classList.add('show');};
let UPD_ACT='print';document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-form=sesupd] button[type=submit]');if(b)UPD_ACT=b.value;},true);
FORM_H.sesupd=async(f,v)=>{const act=UPD_ACT;UPD_ACT='print';const code=f.dataset.code,deg=Number(f.dataset.deg),sid=f.dataset.sid,date=f.dataset.date,time=f.dataset.time;const txt=String(f.upd.value||'').trim(),nxt=String(f.updNext.value||'').trim();
  const ok=await saveDeg(code,deg,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(z=>(sid&&z.sid===sid)||(!sid&&z.date===date&&String(z.time||'')===String(time||'')));if(ix<0)return false;Object.assign(arr[ix],{upd:txt,updNext:nxt,updAt:kwNow(),updBy:myId||''});return {sessions:arr};});
  if(!ok)return;flash('تم حفظ المستجدات');if(act==='print')printUpd(code,deg,sid,date,time,txt,nxt);else{$('#overlay').classList.remove('show');renderQueued='force';setTimeout(render,300);}};
ACT_H.updprint=t=>{const f=t.closest('form');if(!ro()){const sid=f.dataset.sid,date=f.dataset.date,time=f.dataset.time;saveDeg(f.dataset.code,Number(f.dataset.deg),cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(z=>(sid&&z.sid===sid)||(!sid&&z.date===date&&String(z.time||'')===String(time||'')));if(ix<0)return false;Object.assign(arr[ix],{updPrintAt:kwNow(),updPrintBy:myId||''});return {sessions:arr};});}printUpd(f.dataset.code,Number(f.dataset.deg),f.dataset.sid,f.dataset.date,f.dataset.time,f.upd.value,f.updNext.value);};
function printUpd(code,deg,sid,date,time,txt,nxt){const {d,s}=findSes(code,deg,sid,date,time);if(!s){flash('لم أجد الجلسة',true);return;}const n=noteData(code,d,s);const dmy=String(s.date||'').split('-').reverse().join('-');
  const blk=(t,c)=>t?`<div class="nval nml">${esc(t)}</div>`:`<div class="nlines">${'<div></div>'.repeat(c)}</div>`;
  const html=`<div class="nprint uprint"><div class="nleft"><div class="ndate">${esc(fmtAt(kwNow()))}</div><img src="icons/logo.png?v=2" alt=""></div><div class="nhdr"><div class="nhr"><div class="no1">مكتب المحامية نادية الرويعي</div><div class="no2">للمحاماة والاستشارات القانونية</div></div></div>
  <div class="ntitle">مستجدات</div>
  <table class="ntab">
   <tr><th>القضية رقم :</th><td class="nval">${cnoH(n.i.no)}${circTxt(n.i)?' - '+esc(circTxt(n.i)):''}${n.i.court?`<span class="ncourt">${/^محكمة/.test(n.i.court)?'':'محكمة '}${esc(n.i.court)}</span>`:''}</td></tr>
   <tr><th>الرقم الآلي :</th><td class="nval nauto">${esc(n.i.auto||'')}</td></tr>
   <tr><th>اسم الموكل :</th><td class="nval">${esc(n.client)}${n.crole?' ( '+esc(n.crole)+' )':''}</td></tr>
   <tr><th>اسم الخصم :</th><td class="nval">${esc(n.opp)}${n.orole?' ( '+esc(n.orole)+' )':''}</td></tr>
   <tr><th>جلسة يوم :</th><td class="nval"><span dir="ltr">${esc(dmy)}</span>&nbsp;&nbsp; <span dir="ltr">${esc(fmtTime(s.time))}</span></td></tr>
  </table>
  <div class="nsec">المستجدات والطلبات المطروحة :</div>${blk(txt,4)}
  <div class="nsec2">مستجدات الجلسة القادمة :</div>${blk(nxt,2)}
  <div class="nsign" style="margin-top:6mm">المحامية نادية الرويعي</div></div>`;
  savePrint('المستجدات — '+n.client+' — '+s.date,html,{bare:true,orient:'portrait',margin:'8mm 14mm 10mm',noFtr:true});}

// ===== زر «إغلاق» للرجوع إلى الصفحة السابقة كما كانت (مع النافذة المفتوحة إن وُجدت) =====
function clearTableFilters(){[caseFilter,clientFilter,staffFilter,taskFilter,doneFilter].forEach(o=>{for(const k in o)o[k]='';});finClientFilter='';auditFilter='';auditUser='';auditDay='';}
function snapFilters(){return {c:Object.assign({},caseFilter),cl:Object.assign({},clientFilter),s:Object.assign({},staffFilter),t:Object.assign({},taskFilter),d:Object.assign({},doneFilter),f:finClientFilter,a:auditFilter,au:auditUser,ad:auditDay,q,qv:(document.getElementById('q')||{}).value||''};}
function restoreFilters(x){if(!x)return;clearTableFilters();Object.assign(caseFilter,x.c);Object.assign(clientFilter,x.cl);Object.assign(staffFilter,x.s);Object.assign(taskFilter,x.t);Object.assign(doneFilter,x.d);finClientFilter=x.f||'';auditFilter=x.a||'';auditUser=x.au||'';auditDay=x.ad||'';q=x.q||'';const i=document.getElementById('q');if(i)i.value=x.qv||'';}
function clearTopSearch(){q='';const i=document.getElementById('q');if(i)i.value='';const b=document.getElementById('gsr');if(b)b.style.display='none';}
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('#gsr .gs-i');if(!b)return;clearTableFilters();clearTopSearch();setTimeout(()=>{renderQueued='force';render();},0);},true);
let BACK=null;
function saveBack(){const ov=document.getElementById('overlay'),p=document.getElementById('panel');let frag=null;
  if(ov&&ov.classList.contains('show')&&p.firstChild){frag=document.createDocumentFragment();while(p.firstChild)frag.appendChild(p.firstChild);}
  BACK={tab,caseClient,scroll:window.scrollY,frag,pscroll:ov?ov.scrollTop:0,flt:snapFilters()};}
ACT_H.goback=()=>{const b=BACK;BACK=null;if(!b){caseClient='';renderQueued='force';render();return;}
  tab=b.tab;caseClient=b.caseClient;restoreFilters(b.flt);renderQueued='force';render();setTimeout(()=>window.scrollTo(0,b.scroll||0),30);
  if(b.frag){const ov=$('#overlay'),p=$('#panel');p.innerHTML='';p.appendChild(b.frag);ov.classList.add('show');setTimeout(()=>{ov.scrollTop=b.pscroll||0;},30);}};
// التواريخ والأوقات والأرقام في الجداول (والأزرار التي تحملها) تبقى في سطر واحد في كل الصفحات
const NUM_RE=/^[\d\s:\/\-().APMapm]+$/;
function keepNumsOneLine(root){if(!root)return;root.querySelectorAll('td,th,td button,td span').forEach(x=>{const t=x.textContent.trim();if(t&&t.length<=24&&NUM_RE.test(t))x.style.whiteSpace='nowrap';});}
['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(()=>keepNumsOneLine(el)).observe(el,{childList:true});});
// كل نافذة منبثقة لها زر إغلاق: إن لم يكن فيها زر، يُضاف تلقائياً في أعلاها
function tidyToolbars(root){root.querySelectorAll('.toolbar').forEach(tb=>{const kids=[...tb.children];if(kids.length<=2)return;const h=kids.find(x=>/^H[1-4]$/.test(x.tagName));if(!h)return;const g=document.createElement('div');g.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center';kids.filter(x=>x!==h).forEach(x=>g.appendChild(x));tb.appendChild(g);});}
new MutationObserver(()=>{const p=document.getElementById('panel');if(p)tidyToolbars(p);}).observe(document.getElementById('panel')||document.body,{childList:true});
new MutationObserver(()=>{const p=document.getElementById('panel');if(!p||!p.firstElementChild||p.querySelector('[data-act=close]'))return;
  const b=document.createElement('button');b.className='sec';b.dataset.act='close';b.textContent='✕ إغلاق';
  const tb=p.querySelector('.toolbar');if(tb){const d=tb.querySelector(':scope > div:last-child');(d&&d!==tb.firstElementChild?d:tb).appendChild(b);}else{const w=document.createElement('div');w.className='toolbar';w.style.justifyContent='flex-end';w.appendChild(b);p.prepend(w);}
}).observe(document.getElementById('panel')||document.body,{childList:true});

// ===== ملفات المستندات (التوكيل): رفع إلى حاوية خاصة في Supabase، عرض داخل التطبيق، وطباعة =====
const DOC_BUCKET='docs', DOC_MAX=20*1024*1024, POA_FTYPES=['application/pdf','image/jpeg','image/png','image/webp'];
async function storageUp(path,file){const r=await fetch(SB_URL+'/storage/v1/object/'+DOC_BUCKET+'/'+path,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+(await token()),'Content-Type':file.type,'x-upsert':'false'},body:file});if(!r.ok){let m='';try{m=(await r.json()).message||'';}catch(e){}throw new Error(m||('خطأ '+r.status));}return path;}
// الملف يُنزَّل مرة واحدة في الجلسة ويبقى في ذاكرة التطبيق فقط (لا يُحفظ على الجهاز)، بحد أقصى 60 م.ب
const DOC_MEM=new Map();let DOC_MEM_SZ=0;
async function storageGet(path){const hit=DOC_MEM.get(path);if(hit){DOC_MEM.delete(path);DOC_MEM.set(path,hit);return hit;}
  const r=await fetch(SB_URL+'/storage/v1/object/authenticated/'+DOC_BUCKET+'/'+path,{cache:'no-store',headers:{apikey:SB_KEY,Authorization:'Bearer '+(await token())}});if(!r.ok)throw new Error('تعذر تحميل الملف ('+r.status+')');
  const b=await r.blob();DOC_MEM.set(path,b);DOC_MEM_SZ+=b.size;while(DOC_MEM_SZ>60*1024*1024&&DOC_MEM.size>1){const k=DOC_MEM.keys().next().value;DOC_MEM_SZ-=DOC_MEM.get(k).size;DOC_MEM.delete(k);}return b;}
async function storageDel(path){const c=DOC_MEM.get(path);if(c){DOC_MEM_SZ-=c.size;DOC_MEM.delete(path);}try{await fetch(SB_URL+'/storage/v1/object/'+DOC_BUCKET+'/'+path,{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+(await token())}});}catch(e){}}
const docExt=t=>t==='application/pdf'?'pdf':t==='image/png'?'png':t==='image/webp'?'webp':'jpg';
async function uploadDoc(file,prefix){if(!file)return null;if(!POA_FTYPES.includes(file.type))throw new Error('الملف يجب أن يكون PDF أو صورة (JPG / PNG)');if(file.size>DOC_MAX)throw new Error('حجم الملف أكبر من 20 ميجابايت');
  const path=prefix+'/'+Date.now()+'-'+uid()+'.'+docExt(file.type);await storageUp(path,file);return {path,name:file.name,type:file.type};}
function poaFileBtns(cid,i,p,ro){if(p.file)return `<button class="sec" data-act="poaview" data-id="${esc(cid)}" data-i="${i}" title="عرض ملف التوكيل">📄 عرض</button>`;return ro?'':`<button class="sec" data-act="poaattach" data-id="${esc(cid)}" data-i="${i}" title="إرفاق ملف التوكيل">📎 إرفاق</button>`;}
// الرفع فور اختيار الملف في نموذج التوكيل الجديد
document.addEventListener('change',async e=>{const inp=e.target;if(!inp.classList||!inp.classList.contains('poafile')||!inp.files||!inp.files[0])return;const f=inp.closest('form');const st=f.querySelector('.poastat');const btn=f.querySelector('button[type=submit]');
  btn.disabled=true;st.textContent='جارٍ رفع الملف...';try{const r=await uploadDoc(inp.files[0],'poa/'+f.dataset.id);f.filePath.value=r.path;f.fileName.value=r.name;f.fileType.value=r.type;st.textContent='✔ تم رفع الملف: '+r.name;logAudit('رفع ملف توكيل','clients',f.dataset.id,{name:r.name});}catch(err){st.textContent='';inp.value='';flash('تعذر رفع الملف: '+err.message,true);}btn.disabled=false;});
// إرفاق ملف لتوكيل موجود
ACT_H.poaattach=t=>{const inp=document.createElement('input');inp.type='file';inp.accept=POA_FTYPES.join(',');inp.onchange=async()=>{const file=inp.files&&inp.files[0];if(!file)return;const cid=t.dataset.id,i=Number(t.dataset.i);const c=clientMap[cid];const item=(c.poa||[])[i];
  flash('جارٍ رفع الملف...');try{const r=await uploadDoc(file,'poa/'+cid);const ok=await withLock('clients',async()=>{const cur=await getFresh('clients',cid,live.clients[cid]||c);const ix=(cur.poa||[]).findIndex(x=>sameItem(x,item));if(ix<0)return false;cur.poa[ix]=Object.assign({},cur.poa[ix],{file:r.path,fileName:r.name,fileType:r.type});return saveClient(cid,Object.assign(cur,{by:myId||'',at:kwNow()}));});
    if(ok){flash('تم إرفاق ملف التوكيل');logAudit('رفع ملف توكيل','clients',cid,{name:r.name});setTimeout(()=>showPoa(cid),400);}else{storageDel(r.path);flash('تغيّرت البيانات، أعد المحاولة',true);}}catch(err){flash('تعذر رفع الملف: '+err.message,true);}};inp.click();};
// عرض الملف مع زر طباعة في الأعلى
let DOC_URL='';
ACT_H.poaview=async t=>{const cid=t.dataset.id,i=Number(t.dataset.i);const c=clientMap[cid];const p=(c.poa||[])[i];if(!p||!p.file)return;
  $('#panel').innerHTML=`<div class="toolbar"><h2>ملف التوكيل — ${esc(c.name)}${p.no?' — رقم '+esc(p.no):''}</h2><div><button class="primary" data-act="docprint">🖨 طباعة</button> <button class="sec" data-act="docopen">فتح في نافذة</button> <button class="sec" data-act="docdown" data-n="${esc(p.fileName||'توكيل')}">⬇ تنزيل</button> <button class="sec" data-act="poa" data-id="${esc(cid)}">رجوع للتوكيلات</button> <button class="sec" data-act="close">إغلاق</button></div></div><div id="docBox" class="docbox"><div class="empty">جارٍ تحميل الملف...</div></div>`;$('#overlay').classList.add('show');
  try{const blob=await storageGet(p.file);if(DOC_URL)URL.revokeObjectURL(DOC_URL);DOC_URL=URL.createObjectURL(blob);const box=document.getElementById('docBox');if(!box)return;box.dataset.type=blob.type||p.fileType||'';
    if(/pdf/.test(box.dataset.type)&&window.pdfView&&pdfView.ok())pdfView(box,blob,DOC_URL);else box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="ملف التوكيل"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="ملف التوكيل">`;logAudit('عرض ملف توكيل','clients',cid,{name:p.fileName||''});}
  catch(err){const box=document.getElementById('docBox');if(box)box.innerHTML=`<div class="empty">${esc(err.message)}</div>`;}};
ACT_H.docprint=t=>{const DT=(t&&t.dataset&&t.dataset.t)||'ملف التوكيل';const box=document.getElementById('docBox');if(!box||!DOC_URL){flash('الملف لم يُحمّل بعد',true);return;}
  if(/pdf/.test(box.dataset.type)){const fr=document.getElementById('docFrame');try{fr.contentWindow.focus();fr.contentWindow.print();}catch(e){window.open(DOC_URL,'_blank');flash('افتح الملف واطبعه من النافذة الجديدة');}}
  else savePrint(DT,`<div style="text-align:center"><img src="${DOC_URL}" style="max-width:100%;max-height:255mm"></div>`,{bare:true,noFtr:true,orient:'portrait',margin:'8mm'});
  try{logAudit(DT==='ملف التوكيل'?'طباعة ملف توكيل':'طباعة '+DT,'meta','print',{name:DT});}catch(e){}};
ACT_H.docopen=()=>{if(DOC_URL)window.open(DOC_URL,'_blank');};

// ===== هوية المحاماة: «الهوية» و«اعتماد التوقيع» و«توكيل» لكل محامٍ — العرض والطباعة للجميع، والتعديل للمالك والمدير =====
// الملفات في الحاوية الخاصة نفسها (docs) داخل مجلد lawyer-docs/ الذي لا يقرؤه أو يرفع إليه إلا المالك والمدير (صلاحيات Supabase)
// بيانات الملفات في سجل واحد بجدول staff_private (للمالك والمدير فقط)
const LD_KINDS=[['idcard','الهوية'],['sign','اعتماد التوقيع'],['poa','التوكيلات']],LD_DOC='lawdocs';
// لغير المحامين (حسب «الصفة» في قائمة الموظفين) تُسمّى الصفوف: البطاقة المدنية، هوية المحاماة، التوكيلات
const LD_ALT={idcard:'البطاقة المدنية',sign:'هوية المحاماة',poa:'التوكيلات'};
const ldIsLawyer=s=>{const r=String((s&&s.role)||'').trim();return !r||/محام/.test(r);};
const ldLab=(k,sid)=>{const s=sid&&data.staff.find(x=>x.id===sid);if(s&&!ldIsLawyer(s)&&LD_ALT[k])return LD_ALT[k];return (LD_KINDS.find(x=>x[0]===k)||[k,k])[1];};
function ldAll(){return (((live.staffPrivate||{})[LD_DOC])||{}).items||{};}
// الملفات الثلاثة يراها ويطبعها كل المستخدمين: بياناتها في سجل الفرد (staff.lawPub) وملفاتها في lawyer-docs/، والتعديل للمالك والمدير فقط
const LD_PUB=new Set(['idcard','sign','poa']);
const ldPath=k=>'lawyer-docs/';
function ldGet(sid,k){if(LD_PUB.has(k)){const s=(live.staff||{})[sid]||data.staff.find(x=>x.id===sid)||{};const v=(s.lawPub||{})[k];if(v)return v;}return (ldAll()[sid]||{})[k]||null;}
const ldKinds=()=>LD_KINDS.filter(([k])=>isAdmin||LD_PUB.has(k));
function ldPeople(){return data.staff.slice().sort((a,b)=>String(a.code||'').localeCompare(String(b.code||''),'en',{numeric:true}));}
function showLawDocs(){
  const ro=!db||!isAdmin;
  const cards=ldPeople().map(s=>{const nm=staffFull(s)||s.name||'';
    const rows=ldKinds().map(([k])=>{const lab=ldLab(k,s.id);const d=ldGet(s.id,k);const a=`data-id="${esc(s.id)}" data-k="${k}"`;
      const info=d?`<span class="muted">${esc(d.fileName||'ملف')}${d.at?' — '+esc(String(d.at).slice(0,10)):''}</span>`:'<span class="muted">لم يُرفع بعد</span>';
      const btns=d?`<button class="sec" data-act="ldview" ${a}>📄 عرض</button> ${ro?'':`<button class="sec" data-act="ldattach" ${a}>🔄 استبدال</button> <button class="del" data-act="lddel" ${a}>حذف</button>`}`:(ro?'':`<button class="sec" data-act="ldattach" ${a}>📎 إرفاق</button>`);
      return `<div class="ldrow"><b class="ldk">${lab}</b><div class="ldi">${info}</div><div class="ldb">${btns}</div></div>`;}).join('');
    return `<div class="card ldcard"><h3>${esc(nm)}</h3>${rows}</div>`;}).join('');
  $('#panel').innerHTML=`<div class="toolbar"><h2>🪪 هوية المحاماة</h2><button class="sec" data-act="close">إغلاق</button></div><div class="muted" style="margin-bottom:12px">${isAdmin?'الهوية واعتماد التوقيع والتوكيل يراها ويطبعها كل المستخدمين. الرفع والاستبدال والحذف للمالك والمدير فقط.':'الهوية واعتماد التوقيع والتوكيل لكل محامٍ للعرض والطباعة والتنزيل.'}</div>${cards||'<div class="empty">لا يوجد أفراد في قائمة الموظفين</div>'}`;$('#overlay').classList.add('show');}
ACT_H.lawdocs=showLawDocs;
async function ldSave(sid,k,val){if(LD_PUB.has(k))return withLock('staff-'+sid,async()=>{const cur=await getFresh('staff',sid,(live.staff||{})[sid]||{});if(!cur.id)return {ok:false,old:null};
  const pub=Object.assign({},cur.lawPub||{});const old=pub[k]||null;if(val)pub[k]=val;else delete pub[k];cur.lawPub=pub;const ok=await write('staff',sid,cur);return {ok,old};});
  return withLock('lawdocs',async()=>{const cur=await getFresh('staffPrivate',LD_DOC,(live.staffPrivate||{})[LD_DOC]||{});cur.id=LD_DOC;cur.items=cur.items||{};
  const one=Object.assign({},cur.items[sid]||{});const old=one[k]||null;if(val)one[k]=val;else delete one[k];cur.items[sid]=one;
  const ok=await write('staffPrivate',LD_DOC,cur);return {ok,old};});}
ACT_H.ldattach=t=>{if(!isAdmin){flash('هذه الخانة للمالك والمدير فقط',true);return;}const sid=t.dataset.id,k=t.dataset.k;const s=data.staff.find(x=>x.id===sid);
  const inp=document.createElement('input');inp.type='file';inp.accept=POA_FTYPES.join(',');inp.onchange=async()=>{const file=inp.files&&inp.files[0];if(!file)return;
    flash('جارٍ رفع الملف...');try{const r=await uploadDoc(file,ldPath(k)+sid);const res=await ldSave(sid,k,{file:r.path,fileName:r.name,fileType:r.type,at:kwNow(),by:myId||''});
      if(res.ok){if(res.old&&res.old.file&&res.old.file!==r.path)storageDel(res.old.file);flash('تم رفع '+ldLab(k,sid));logAudit('رفع '+ldLab(k,sid),'staff',sid,{name:(s&&s.name)||''});setTimeout(showLawDocs,400);}
      else{storageDel(r.path);}}catch(err){flash('تعذر رفع الملف: '+err.message,true);}};inp.click();};
ACT_H.ldview=async t=>{const sid=t.dataset.id,k=t.dataset.k;if(!isAdmin&&!LD_PUB.has(k))return;const d=ldGet(sid,k);if(!d||!d.file)return;const s=data.staff.find(x=>x.id===sid)||{};const lab=ldLab(k,sid);const nm=staffFull(s)||s.name||'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>${esc(lab)} — ${esc(nm)}</h2><div><button class="primary" data-act="docprint" data-t="${esc(lab+' — '+nm)}">🖨 طباعة</button> <button class="sec" data-act="docopen">فتح في نافذة</button> <button class="sec" data-act="docdown" data-n="${esc(d.fileName||lab)}">⬇ تنزيل</button> <button class="sec" data-act="lawdocs">رجوع لهوية المحاماة</button> <button class="sec" data-act="close">إغلاق</button></div></div><div id="docBox" class="docbox"><div class="empty">جارٍ تحميل الملف...</div></div>`;$('#overlay').classList.add('show');
  try{const blob=await storageGet(d.file);if(DOC_URL)URL.revokeObjectURL(DOC_URL);DOC_URL=URL.createObjectURL(blob);const box=document.getElementById('docBox');if(!box)return;box.dataset.type=blob.type||d.fileType||'';
    if(/pdf/.test(box.dataset.type)&&window.pdfView&&pdfView.ok())pdfView(box,blob,DOC_URL);else box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="${esc(lab)}"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="${esc(lab)}">`;logAudit('عرض '+lab,'staff',sid,{name:nm});}
  catch(err){const box=document.getElementById('docBox');if(box)box.innerHTML=`<div class="empty">${esc(err.message)}</div>`;}};
ACT_H.lddel=async t=>{if(!isAdmin){flash('الحذف للمدير فقط',true);return;}if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}const sid=t.dataset.id,k=t.dataset.k;
  const res=await ldSave(sid,k,null);if(res.ok){if(res.old&&res.old.file)storageDel(res.old.file);flash('تم حذف '+ldLab(k,sid));logAudit('حذف '+ldLab(k,sid),'staff',sid,{});setTimeout(showLawDocs,400);}};
ACT_H.docdown=t=>{if(!DOC_URL)return;const a=document.createElement('a');a.href=DOC_URL;a.download=t.dataset.n||'توكيل';document.body.appendChild(a);a.click();a.remove();};

// ===== تحليل المكتب: نافذة بإحصاءات المحاكم وحالة القضايا وأهم الموكلين، لكل بطاقة زر طباعة =====
ACT_H.analytics=()=>{if(!window.__ANALYTICS){try{views.home();}catch(e){}}
  $('#panel').innerHTML=`<div class="toolbar"><h2>📊 تحليل المكتب</h2><button class="sec" data-act="close">إغلاق</button></div><div class="muted" style="margin-bottom:10px">حتى تاريخ ${esc(today())} — ${data.cases.length} قضية، ${data.clients.length} موكل</div>${window.__ANALYTICS||'<div class="empty">لا توجد بيانات</div>'}`;$('#overlay').classList.add('show');};
ACT_H.cardprint=t=>{const card=t.closest('.card');if(!card)return;const h=card.querySelector('h2');savePrint((h?h.textContent.trim():'تحليل المكتب'),cleanForPrint(card),{});};

var MCF_OPEN={};function mcFT(t){try{const th=t.tHead;if(!th)return;const fr=[...th.rows].find(r=>r.querySelector('input,select'));if(!fr)return;const host=t.closest('.tablewrap,.scroll')||t;const pv=host.previousElementSibling;if(pv&&pv.classList&&pv.classList.contains('mfbtn'))return;const key=(typeof tab!=='undefined'?tab:'')+'|'+([...th.rows[0].cells].map(c=>c.textContent.trim()).join(',').slice(0,60));const act=[...fr.querySelectorAll('input,select')].some(e=>e.type!=='checkbox'&&e.type!=='radio'&&String(e.value||'').trim()!=='');const open=!!(MCF_OPEN[key]||act);t.classList.toggle('mfopen',open);const b=document.createElement('button');b.type='button';b.className='mfbtn'+(open?' open':'')+(act?' on':'');b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>بحث وتصفية</span>'+(act?'<i class="mfdot" aria-label="تصفية مفعّلة"></i>':'')+'<span class="mfchev" aria-hidden="true">⌄</span>';b.onclick=()=>{const o=!t.classList.contains('mfopen');t.classList.toggle('mfopen',o);MCF_OPEN[key]=o;b.classList.toggle('open',o);};host.parentNode.insertBefore(b,host);}catch(e){}}
function mcTables(root){if(!root)return;root.querySelectorAll('table').forEach(t=>{if(t.closest('.nprint,.rtab,.phdr,#printArea'))return;const thead=t.tHead;if(!thead)return;const rows=[...thead.rows];const lab=rows.find(r=>!r.querySelector('input,select'))||rows[0];if(!lab)return;const ht=c=>[...c.childNodes].map(n=>n.nodeName==='BR'?' ':n.textContent).join('').replace(/\s+/g,' ').trim();const heads=[...lab.cells].map(ht);if(heads.length<3)return;t.classList.add('mc');mcFT(t);rows.forEach(r=>{const f=!!r.querySelector('input,select');r.classList.toggle('mfilter',f);r.classList.toggle('mhead',!f);if(f)[...r.cells].forEach((c,i)=>{c.dataset.label=heads[i]||'';if(!c.querySelector('input,select'))c.classList.add('mempty');});});[...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{let i=0;[...r.cells].forEach(c=>{const sp=c.colSpan||1;if(!c.hasAttribute('data-label'))c.dataset.label=sp>1?'':(heads[i]||'');{const tx=c.textContent.trim();if((!tx||tx==='—'||tx==='-')&&!c.querySelector('button,a,img,input,select'))c.classList.add('mempty');const lb=(c.dataset.label||'').trim(),ch=[...c.children];if(lb&&ch.length&&ch.every(e=>e.tagName==='BUTTON'&&!e.classList.contains('ebtn'))&&[...c.childNodes].every(n=>n.nodeType!==3||!n.textContent.trim())&&ch[0].textContent.trim().startsWith(lb))c.classList.add('mact');}i+=sp;});}));});}
['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el){mcTables(el);let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;mcTables(el);});}).observe(el,{childList:true,subtree:true});}});

function limIds(){return ((live.meta||{}).limited||{}).ids||[];}
function isLim(){return !isAdmin&&!!myId&&limIds().includes(myId);}
function ownRec(o){return !!o&&!!myId&&(o.cby===myId);}
function limBlock(){if(!isAdmin)return '';const st=(usersRows||[]).filter(u=>u.role==='staff');if(!st.length)return '';const ids=limIds();return `<h3 style="margin-top:16px">تعديل ما أدخله فقط</h3><p class="muted">الحساب المقيّد يُدخل البيانات ويرحّل الجلسات ويعدّل أي جلسة وأي موكل، أما القضايا ودرجات التقاضي والإجراءات فلا يعدّل منها إلا ما أدخله هو. الحذف للمدير فقط.</p>`+subTable(['الحساب','الحالة',''],st.map(u=>{const on=ids.includes(u.id);return `<tr><td>${esc(u.name||u.email||'')}</td><td>${on?'<span class="chip">مقيّد</span>':'—'}</td><td><button class="${on?'sec':'primary'}" data-act="limtoggle" data-uid="${esc(u.id)}">${on?'إلغاء التقييد':'تقييد'}</button></td></tr>`;}).join(''));}
ACT_H.limtoggle=async t=>{if(!isAdmin)return;const id=t.dataset.uid;let ids=limIds().slice();ids=ids.includes(id)?ids.filter(x=>x!==id):ids.concat([id]);if(await write('meta','limited',{id:'limited',ids})){logAudit(ids.includes(id)?'تقييد حساب: تعديل ما يدخله فقط':'إلغاء تقييد حساب','meta','limited',{uid:id});flash('تم');renderQueued='force';setTimeout(render,300);}};
function limBlock_msg(){flash('مسموح لك بتعديل ما أدخلته أنت فقط — اطلب من المدير تعديل هذا السجل',true);}
(function(){
 const degOf=(code,n)=>(HEAR[code]||[]).find(x=>x.deg===Number(n));
 const wrapA=(name,get)=>{const f=ACT_H[name];if(!f)return;ACT_H[name]=function(t){if(isLim()&&!ownRec(get(t))){limBlock_msg();return;}return f.apply(this,arguments);};};
 const wrapF=(name,get)=>{const f=FORM_H[name];if(!f)return;FORM_H[name]=function(fm,v){const o=get(fm,v);if(isLim()&&o!==null&&!ownRec(o)){limBlock_msg();return;}return f.apply(this,arguments);};};
 wrapA('editdeg',t=>degOf(t.dataset.code,t.dataset.deg));
 wrapA('verdict',t=>degOf(t.dataset.code,t.dataset.deg));
 wrapA('edittask',t=>live.tasks[t.dataset.id]);
 wrapA('setstatus',t=>live.cases[t.dataset.id]);
 wrapF('caseinfo',()=>{const k=curCase();return k?live.cases[k.id]||k:null;});
 wrapF('deg',fm=>{const d=degOf(fm.dataset.code,fm.dataset.n);return d||null;});
 wrapF('verdict',fm=>degOf(fm.dataset.code,fm.dataset.deg)||null);
 wrapF('task',fm=>fm.dataset.id&&live.tasks[fm.dataset.id]?live.tasks[fm.dataset.id]:null);
})();
function sesEditBtn(code,d,s){if(ro())return '';return `<button class="sec" data-act="sesedit" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-ix="${s.ix}">تعديل</button>`;}
function findSesIx(arr,sid,ix){if(sid){const i=arr.findIndex(x=>x.sid===sid);if(i>=0)return i;}return Number(ix);}
ACT_H.sesedit=t=>{const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n);if(!d)return;const arr=d.sessions||[];const i=findSesIx(arr,t.dataset.sid,t.dataset.ix);const s=arr[i];if(!s)return;
 const k=caseOfCode(code);
 $('#panel').innerHTML=`<div class="toolbar"><h2>تعديل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k,d):''}</h2><button class="sec" data-act="hear" data-code="${esc(code)}" data-deg="${n}">رجوع</button></div><form class="grid" data-form="sesedit" data-code="${esc(code)}" data-deg="${n}" data-sid="${esc(s.sid||'')}" data-ix="${i}">
 <label>التاريخ<input type="date" name="date" value="${esc(s.date||'')}" required></label>
 <label>الوقت${timeSel(s.time)}</label>
 <label>الحاضر${whoSelect(s.who)}</label>
 <label>نوع الجلسة<select name="type">${['جلسة محكمة','جلسة خبراء','شئون','تحقيق','أخرى'].concat(s.type&&!['جلسة محكمة','جلسة خبراء','شئون','تحقيق','أخرى'].includes(s.type)?[s.type]:[]).map(x=>`<option${x===s.type?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
 <label style="grid-column:1/-1">القرار<textarea name="decision" rows="2">${esc(s.decision||'')}</textarea></label>
 <label style="grid-column:1/-1">ملاحظات<textarea name="notes" rows="2">${esc(s.notes||'')}</textarea></label>
 <div style="grid-column:1/-1"><button class="primary">حفظ التعديل</button></div></form>`;
 $('#overlay').classList.add('show');};
FORM_H.sesedit=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);let old=null,blocked=false;
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const i=findSesIx(arr,f.dataset.sid,f.dataset.ix);if(!arr[i])return false;if(sesClash(arr,i,v.date,v.type)){blocked='clash';return false;}old=Object.assign({},arr[i]);arr[i]=Object.assign(arr[i],{date:v.date,time:fmtTime(v.time),who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:v.decision,notes:v.notes,editBy:myId||'',editAt:kwNow()});return {sessions:arr};});
 if(blocked==='clash'){flash('توجد جلسة أخرى بنفس التاريخ والنوع في هذه الدرجة، لم يُحفظ التعديل',true);return;}
 if(blocked){limBlock_msg();return;}
 if(ok){logAudit('تعديل جلسة '+(old?old.date:''),'degrees',degDocId(code,n),{old:old&&{date:old.date,time:old.time,type:old.type,decision:old.decision},new:{date:v.date,time:fmtTime(v.time),type:v.type,decision:v.decision}});flash('تم حفظ التعديل');setTimeout(()=>showHear(code,n),400);}};


// ===== تحسينات الاستخدام اليومي =====
const QUICK_DEC=['للاطلاع','للإعلان','للحكم','تأجيل إداري'];
const QUICK_DAYS=[[7,'+أسبوع'],[14,'+أسبوعان'],[30,'+شهر']];
const QC_ST='padding:2px 8px;font-size:12px;margin:3px 0 0 4px';
function decChips(){return '<div class="qchips">'+QUICK_DEC.map(x=>`<button type="button" class="sec" style="${QC_ST}" data-qdec="${esc(x)}">${esc(x)}</button>`).join('')+'</div>';}
function dayChips(base){return '<div class="qchips">'+QUICK_DAYS.map(([n,l])=>`<button type="button" class="sec" style="${QC_ST}" data-qdays="${n}" data-qbase="${esc(base||'')}">${esc(l)}</button>`).join('')+'</div>';}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qdec],[data-qdays]');if(!b)return;const box=b.closest('form')||b.closest('.rdrow');if(!box)return;
 if(b.dataset.qdec){const i=box.querySelector('[name=decision]');if(i){i.value=b.dataset.qdec;i.dispatchEvent(new Event('input',{bubbles:true}));}}
 else{const i=box.querySelector('input[name=date]');if(i){const base=b.dataset.qbase||today();i.value=addDays(base,Number(b.dataset.qdays));i.dispatchEvent(new Event('change',{bubbles:true}));}}});
// بند 5: الحضور مربوط بالموظف
const whoKey=s=>normAr(String(s||'').replace(/^\s*(الأستاذة|الأستاذ|الاستاذة|الاستاذ|المحامية|المحامي|أ\.|ا\.|د\.|م\.)\s*/,'')).replace(/^(ا|د|م)\.?\s+/,'');
function staffIdByName(nm){const k=whoKey(nm);if(!k)return '';const m=data.staff.filter(s=>whoKey(staffFull(s))===k);return m.length===1?m[0].id:'';}
function whoStaffId(s){if(s.whoId&&data.staff.some(x=>x.id===s.whoId))return s.whoId;const k=whoKey(s.who);if(!k)return '';let best=null,bl=0,tie=false;data.staff.forEach(x=>{const sk=whoKey(staffFull(x));if(!sk)return;if(k===sk||k.startsWith(sk+' ')){if(sk.length>bl){best=x;bl=sk.length;tie=false;}else if(sk.length===bl)tie=true;}});return best&&!tie?best.id:'';}
function sesIsMine(s,sid,nm){if(s.whoId)return s.whoId===sid;if(!nm)return false;if(whoKey(s.who)===whoKey(nm))return true;return !!sid&&whoStaffId(s)===sid;}
function whoH(s){return '<span class="whon">'+esc(whoLabel(s))+'</span>';}
function whoLabel(s){if(s.whoId){const st=data.staff.find(x=>x.id===s.whoId);if(st)return staffFull(st);}const id=staffIdByName(s.who);if(id){const st=data.staff.find(x=>x.id===id);if(st)return staffFull(st);}return s.who||'—';}
function whoSelect(cur){const names=data.staff.map(x=>staffFull(x));const curId=staffIdByName(cur);const sel=curId?staffFull(data.staff.find(x=>x.id===curId)):cur;const extra=cur&&!names.includes(sel)?[cur]:[];return `<select name="who">${extra.concat(names).map(x=>`<option${x===sel?' selected':''}>${esc(x)}</option>`).join('')}</select>`;}
// بند 1: حماية الحكم
function verdictOk(d,v){
 const t0=today();const ds=(d.sessions||[]).map(s=>s.date).filter(Boolean).sort();
 if(!v.date){flash('أدخل تاريخ الحكم',true);return false;}
 if(v.date>t0){flash('تاريخ الحكم لا يمكن أن يكون بعد اليوم',true);return false;}
 const past=ds.filter(x=>x<=t0);const lastPast=past[past.length-1];
 if(lastPast&&v.date<lastPast){flash('تاريخ الحكم '+v.date+' أقدم من آخر جلسة في هذه الدرجة ('+lastPast+'). راجع التاريخ، وإن كانت الجلسة مسجلة خطأ فعدّلها أولاً',true);return false;}
 const fut=ds.filter(x=>x>t0);if(fut.length&&!confirm('في هذه الدرجة جلسة قادمة بتاريخ '+fut[0]+'. هل تريد تسجيل الحكم رغم ذلك؟'))return false;
 const txt=String(v.text||'').trim();if(/^(تابع|متابعة|يتابع)/.test(txt)&&!confirm('منطوق الحكم يبدأ بـ«'+txt.split(/\s+/)[0]+'». إن كانت هذه ملاحظة متابعة فمكانها «ملاحظة متابعة» في بيانات القضية. هل تحفظها حكماً رغم ذلك؟'))return false;
 if(v.close&&!confirm('سيتم إنهاء الدرجة وتخرج القضية من «الجلسات غير المرحّلة». هل أنت متأكد؟'))return false;
 return true;
}
// بند 8: منع جلستين بنفس التاريخ والنوع في الدرجة
function sesClash(arr,skipIx,date,type){return arr.find((s,i)=>i!==skipIx&&s.date===date&&String(s.type||'جلسة محكمة')===String(type||'جلسة محكمة'));}
// بند 7: رقم قضية مكرر لنفس الموكل
function caseNoKey(no){const n=String(no||'').match(/\d+/g)||[];return n.filter(t=>!/^(19|20)\d\d$/.test(t))[0]||'';}
function dupCaseNo(clientId,court,no,code,n){const key=caseNoKey(no);if(!key||!clientId)return null;
 for(const k of data.cases.filter(c=>c.clientId===clientId)){for(const d of (HEAR[k.code]||[])){if(k.code===code&&d.deg===n)continue;const i=d.info||{};if(caseNoKey(i.no)===key&&(!court||!i.court||i.court===court))return {k,d};}}return null;}
function dupOk(clientId,court,no,code,n){const x=dupCaseNo(clientId,court,no,code,n);if(!x)return true;return confirm('رقم القضية '+no+' مسجل لنفس الموكل في الملف '+(x.k.fileNo||x.k.code)+' ('+((x.d.info||{}).level||'')+'). قد تكون القضية مكررة. هل تريد الحفظ رغم ذلك؟');}
// بند 3: ترحيل جلسات يوم كامل
async function doRoll(code,n,sid,dt,tm,v){
 if(!v.date){flash('أدخل تاريخ الجلسة القادمة',true);return false;}
 if(v.date<=dt){flash('تاريخ الجلسة القادمة يجب أن يكون بعد الجلسة الماضية',true);return false;}
 {const d0=(HEAR[code]||[]).find(x=>x.deg===n);if(d0&&sesClash(d0.sessions||[],-1,v.date,v.type)){flash('توجد جلسة بنفس التاريخ والنوع في هذه الدرجة، لم يُضف شيء',true);return false;}}
 let clash=false;
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(x=>(sid&&x.sid===sid)||(!sid&&x.date===dt&&String(x.time||'')===tm));if(ix>=0){const _od=String(arr[ix].decision||'').trim();arr[ix].decision=v.decision;arr[ix].decBy=myId||'';if(!_od)arr[ix].decAt=kwNow();else delete arr[ix].decAt;}if(sesClash(arr,-1,v.date,v.type)){clash=true;return false;}arr.push({cby:myId||'',cat:kwNow(),sid:uid(),date:v.date,time:fmtTime(v.time),who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:'',notes:''});return {sessions:arr};});
 if(clash){flash('توجد جلسة بنفس التاريخ والنوع في هذه الدرجة، لم يُضف شيء',true);return false;}
 return ok;
}
function rollDayRows(date){return allSessions().filter(x=>x.s.date===date&&(x.d.info||{}).status!=='منتهية'&&(!(x.d.sessions||[]).some(z=>z.date>x.s.date)||(typeof expOpenSes==='function'&&expOpenSes(x.d,x.s,today())))).map(x=>{const k=caseOfCode(x.code);return {x,k,i:x.d.info||{}};}).filter(r=>!r.k||r.k.status!=='منتهية').sort((a,b)=>((a.i.court||'')+(a.i.hall||'')+timeKey(a.x.s.time)).localeCompare((b.i.court||'')+(b.i.hall||'')+timeKey(b.x.s.time)));}
ACT_H.rollday=t=>{if(ro())return;const date=t.dataset.date||today();const rows=rollDayRows(date);
 const body=rows.map(r=>{const s=r.x.s,n=r.x.d.deg;const prev=(r.x.d.sessions||[]).filter(z=>z.date<s.date).sort((a,b)=>sesKey(b).localeCompare(sesKey(a)))[0];
  return `<div class="item rdrow" style="display:block"><div><b>${esc(r.k?caseClientName(r.k):'')}${r.k?crTag(r.k,r.x.d):''}</b> <small>${esc(r.x.code)} — ${esc(r.i.level||'')} — ${esc(r.i.court||'')} ${r.i.hall?'('+esc(r.i.hall)+')':''} — ${esc(fmtTime(s.time))}</small><br><small>الحضور: ${whoH(s)}</small><br><small>${numLine(r.i)}</small>${prev&&prev.decision?`<br><small class="muted">القرار السابق: ${esc(String(prev.decision).slice(0,100))}</small>`:''}</div>
  <form class="grid" data-form="rollrow" data-code="${esc(r.x.code)}" data-deg="${n}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(fmtTime(s.time))}" style="margin-top:6px">
   <label class="wide">قرار الجلسة<input name="decision" value="${esc(s.decision||'')}">${decChips()}</label>
   <label>الجلسة القادمة<input name="date" type="date">${dayChips(s.date)}</label>
   <label>الحضور${whoSelect(s.who)}</label>
   <input type="hidden" name="time" value="${esc(s.time||'09:00 AM')}"><input type="hidden" name="type" value="${esc(s.type||'جلسة محكمة')}">
   <div><button class="primary" type="submit">ترحيل</button> <button class="sec" type="button" data-act="verdict" data-code="${esc(r.x.code)}" data-deg="${n}">صدر حكم</button></div>
  </form></div>`;}).join('')||'<div class="empty">لا توجد جلسات غير مرحّلة في هذا اليوم.</div>';
 $('#panel').innerHTML=`<div class="toolbar"><h2>ترحيل جلسات يوم ${esc(wday(date))} ${esc(date)} (${rows.length})</h2><div><label style="flex-direction:row;align-items:center;gap:6px;display:inline-flex">يوم<input type="date" id="rdDate" value="${esc(date)}" style="width:auto"></label> <button class="sec" data-act="close">إغلاق</button></div></div><div class="muted" style="margin-bottom:8px">اكتب قرار كل جلسة وتاريخ القادمة ثم اضغط «ترحيل» في سطرها. الجلسات التي رُحّلت تبقى ظاهرة بعلامة ✓.</div>${body}`;
 $('#overlay').classList.add('show');};
document.addEventListener('change',e=>{if(e.target&&e.target.id==='rdDate'&&e.target.value)ACT_H.rollday({dataset:{date:e.target.value}});});
FORM_H.rollrow=async(f,v)=>{const ok=await doRoll(f.dataset.code,Number(f.dataset.deg),f.dataset.sid,f.dataset.date,f.dataset.time,v);if(ok){f.outerHTML=`<div class="muted" style="margin-top:6px">✓ رُحّلت إلى ${esc(v.date)}${v.decision?' — '+esc(v.decision):''}</div>`;flash('تم ترحيل الجلسة إلى '+v.date);renderQueued='force';}};
// بند 2: التراجع عن آخر تعديل
ACT_H.undolast=async t=>{if(!isAdmin){flash('التراجع للمدير فقط',true);return;}
 const code=t.dataset.code;const k=caseOfCode(code);const ids=(HEAR[code]||[]).map(d=>degDocId(code,d.deg));if(k)ids.push(k.id);
 let all=[];for(const id of ids){try{const r=await db.collection('audit').where('docId','==',id).orderBy('at','desc').limit(5).get();all=all.concat(r.docs.map(x=>x.data()));}catch(e){}}
 all=all.filter(a=>a&&(a.prev||a.action==='تعديل'||a.action==='إضافة'||a.action==='حذف')).sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
 const a=all[0];
 if(!a||!a.prev){flash(a?'آخر تعديل على هذه القضية تم قبل إضافة خاصية التراجع، فلا يمكن التراجع عنه من هنا':'لا يوجد تعديل يمكن التراجع عنه',true);return;}
 if(!confirm('سيُعاد «'+(a.label||a.docId)+'» إلى ما كان عليه قبل آخر تعديل:\n'+String(a.details||a.action).slice(0,300)+'\n\nالتعديل قام به '+(byName(a.by)||'—')+' في '+fmtAt(a.at)+'. هل تريد التراجع؟'))return;
 let ok=false;
 if(a.col==='degrees'){const d=(HEAR[code]||[]).find(x=>degDocId(code,x.deg)===a.docId);if(!d){flash('تعذر العثور على الدرجة',true);return;}
  ok=await saveDeg(code,d.deg,cur=>{const p=JSON.parse(JSON.stringify(a.prev));Object.keys(cur).forEach(key=>{if(!(key in p))p[key]=null;});return p;});}
 else if(a.col==='cases'&&k){ok=await saveCase(k,()=>JSON.parse(JSON.stringify(a.prev)));}
 if(ok){flash('تم التراجع عن آخر تعديل');renderQueued='force';setTimeout(()=>showHear(code,null),400);}
};
// ===== طلب جديد: طلب تجديد من الوقف / من الشطب (ملف وورد يُملأ من بيانات الدرجة) =====
const REQ_DEF={"CIRCUIT": "(الدائرة وفقا لدرجة القضية المتداولة)", "NO": "(رقم القضية)", "AUTO": "( الرقم الالي للقضية)", "PLAINTIFF": "(الصفة / اسم المدعي – المستأنف)", "DEFENDANT": "(الصفة / اسم المدعي عليه – المستأنف ضده)", "DATE": "(تاريخ الحكم بالوقف)", "CROLE": "(صفة الموكل)", "OPP": "( صفة الخصم / اسم الخصم )", "CLIENT": "(صفة الموكل / اسم الموكل)"};
const REQ_KIND={waqf:{file:'templates/renew_waqf.docx',title:'طلب تجديد من الوقف',rx:/وقف|موقوف/},shatb:{file:'templates/renew_shatb.docx',title:'طلب تجديد من الشطب',rx:/شطب/}};
const PLAINT_RX=/^(مدع(ي|ية|ٍ)?|المدعي(ة)?|مستأنف(ة)?|مستانف(ة)?|طاعن(ة)?|متظلم(ة|ه)?|شاكي(ة)?|مستشكل(ة)?|ملتمس(ة)?|معارض(ة)?|طالب(ة)?|مقدم الطلب)$/;
function reqCrc(u8){let c,t=reqCrc.t;if(!t){t=reqCrc.t=new Uint32Array(256);for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}}c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=t[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function reqZip(buf,docXml){// يعيد بناء ملف الوورد مع استبدال word/document.xml فقط، وتُنسخ باقي الأجزاء كما هي
  const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('قالب تالف');
  const cnt=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const td=new TextDecoder(),ents=[];
  for(let i=0;i<cnt;i++){const m=dv.getUint16(p+10,true),crc=dv.getUint32(p+16,true),cs=dv.getUint32(p+20,true),us=dv.getUint32(p+24,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);const nb=u.slice(p+46,p+46+nl),name=td.decode(nb);const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true);ents.push({m,crc,cs,us,nb,name,data:u.slice(ds,ds+cs)});p+=46+nl+xl+cl;}
  const doc=new TextEncoder().encode(docXml),out=[],cen=[];let off=0;
  for(const x of ents){if(x.name==='word/document.xml'){x.m=0;x.data=doc;x.cs=x.us=doc.length;x.crc=reqCrc(doc);}
    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,x.m,true);h.setUint16(12,0x5C21,true);h.setUint32(14,x.crc,true);h.setUint32(18,x.cs,true);h.setUint32(22,x.us,true);h.setUint16(26,x.nb.length,true);
    out.push(new Uint8Array(h.buffer),x.nb,x.data);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,x.m,true);c.setUint16(14,0x5C21,true);c.setUint32(16,x.crc,true);c.setUint32(20,x.cs,true);c.setUint32(24,x.us,true);c.setUint16(28,x.nb.length,true);c.setUint32(42,off,true);cen.push(new Uint8Array(c.buffer),x.nb);
    off+=30+x.nb.length+x.data.length;}
  const cl=cen.reduce((a,b)=>a+b.length,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,ents.length,true);z.setUint16(10,ents.length,true);z.setUint32(12,cl,true);z.setUint32(16,off,true);
  return new Blob([...out,...cen,new Uint8Array(z.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});}
function reqDmy(s){const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(s||'');}
function reqValues(kind,code,n){
  const k=caseOfCode(code)||{},deg=(HEAR[code]||[]).find(x=>String(x.deg)===String(n))||{},i=deg.info||{};
  const oppRole=String(i.oppRole||k.role||'').trim(),cliRole=String(i.clientRole||OPP_ROLE[oppRole]||'').trim();
  const cli=caseClientName(k)||'',opp=String(k.opponent||'').trim();
  const side=(r,nm)=>r&&nm?r+' / '+nm:(nm||'');
  const cliPl=PLAINT_RX.test(cliRole),oppPl=PLAINT_RX.test(oppRole);
  const pl=cliPl||!oppPl?side(cliRole,cli):side(oppRole,opp),df=cliPl||!oppPl?side(oppRole,opp):side(cliRole,cli);
  const ses=(deg.sessions||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const hit=ses.find(s=>REQ_KIND[kind].rx.test(String(s.decision||'')));
  return {CIRCUIT:circTxt(i),NO:i.no||'',AUTO:i.auto||'',PLAINTIFF:pl,DEFENDANT:df,DATE:hit?reqDmy(hit.date):'',CROLE:cliRole,OPP:side(oppRole,opp),CLIENT:side(cliRole,cli)};
}
async function reqMake(kind,code,n){
  const K=REQ_KIND[kind];if(!K)return;
  try{const buf=await fetch(K.file+'?v='+(typeof APP_V!=='undefined'?APP_V:'')).then(r=>{if(!r.ok)throw new Error('تعذّر تحميل القالب');return r.arrayBuffer();});
    const u=new Uint8Array(buf),dv=new DataView(buf);let p=0,xml=null;
    while(p<u.length-30&&dv.getUint32(p,true)===0x04034b50){const cs=dv.getUint32(p+18,true),nl=dv.getUint16(p+26,true),xl=dv.getUint16(p+28,true),nm=new TextDecoder().decode(u.slice(p+30,p+30+nl));const ds=p+30+nl+xl;if(nm==='word/document.xml'){xml=new TextDecoder().decode(u.slice(ds,ds+cs));break;}p=ds+cs;}
    if(!xml)throw new Error('قالب تالف');
    const v=reqValues(kind,code,n),xesc=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    xml=xml.replace(/\{\{(\w+)\}\}/g,(m,t)=>xesc(v[t]?v[t]:(t==='DATE'?REQ_DEF[t].replace(/الوقف/,kind==='shatb'?'الشطب':'الوقف'):(REQ_DEF[t]||''))));
    const blob=reqZip(buf,xml),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=K.title+' - '+code+'.docx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);
    const miss=Object.keys(v).filter(t=>xml.includes(REQ_DEF[t]||'@@')||(!v[t]&&t!=='CROLE'&&t!=='OPP'));
    flash(miss.length?'تم تنزيل '+K.title+' — أكمل في الملف الخانات الفارغة بين القوسين':'تم تنزيل '+K.title);
    try{logAudit('إنشاء '+K.title,'cases',(caseOfCode(code)||{}).id||code,caseOfCode(code)||{});}catch(e){}
  }catch(e){flash(e.message||'تعذّر إنشاء الطلب',true);}
}
ACT_H.reqmenu=t=>{const w=t.parentElement.querySelector('.reqmenu');document.querySelectorAll('.reqmenu').forEach(m=>{if(m!==w)m.remove();});if(w){w.remove();return;}
  const m=document.createElement('div');m.className='reqmenu';m.innerHTML=`<button data-act="reqdoc" data-kind="waqf" data-code="${esc(t.dataset.code)}" data-deg="${esc(t.dataset.deg)}">وقف — طلب تجديد من الوقف</button><button data-act="reqdoc" data-kind="shatb" data-code="${esc(t.dataset.code)}" data-deg="${esc(t.dataset.deg)}">شطب — طلب تجديد من الشطب</button>`;t.parentElement.appendChild(m);};
ACT_H.reqdoc=t=>{document.querySelectorAll('.reqmenu').forEach(m=>m.remove());reqMake(t.dataset.kind,t.dataset.code,t.dataset.deg);};
document.addEventListener('click',e=>{if(!e.target.closest||e.target.closest('.reqwrap'))return;document.querySelectorAll('.reqmenu').forEach(m=>m.remove());},true);

// ===== عرض النوتة/المستجدات التي تم الإجراء عليها داخل النافذة (بنفس شكل الطباعة) =====
function npvCss(){if(npvCss.c!=null)return npvCss.c;let out='';try{for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules;}catch(e){continue;}for(const r of rs){if(r.media&&/print/.test(r.media.mediaText||'')&&r.cssRules){for(const x of r.cssRules){if(x.selectorText&&/\.nprint|\.uprint/.test(x.selectorText))out+=x.cssText+'\n';}}}}}catch(e){}return npvCss.c=out;}
function npvCapture(fn){const o=savePrint;let html='';savePrint=function(t,h){html=h;return Promise.resolve();};try{fn();}catch(e){}finally{savePrint=o;}return html;}
function npvShow(t,kind){try{const code=t.dataset.code,deg=Number(t.dataset.deg);const {s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s)return;
  const done=kind==='note'?(s.noteAt||s.note||s.noteNews||s.noteLawyer):(s.updAt||s.upd||s.updNext||s.updPrintAt);if(!done)return;
  const html=npvCapture(()=>kind==='note'?printNote(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time,{note:s.note||'',noteNews:s.noteNews||''}):printUpd(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time,s.upd||'',s.updNext||''));if(!html)return;
  const p=$('#panel');const at=kind==='note'?s.noteAt:(s.updPrintAt&&(!s.updAt||s.updPrintAt>s.updAt)?s.updPrintAt:s.updAt);const by=kind==='note'?s.noteBy:(s.updPrintBy||s.updBy);
  const w=document.createElement('div');w.className='npvwrap';w.innerHTML=`<h3 style="margin:14px 0 6px">${kind==='note'?'النوتة التي تم الإجراء عليها':'المستجدات التي تم الإجراء عليها'}</h3><div class="muted" style="font-size:12px;margin-bottom:6px">${at?'بتاريخ '+esc(fmtAt(at)):''}${by?' — '+esc(byName(by)||''):''}</div><div class="npvbox"></div>`;
  p.appendChild(w);const box=w.querySelector('.npvbox');const sr=box.attachShadow({mode:'open'});sr.innerHTML=`<style>:host{display:block}.pg{background:#fff;width:182mm;max-width:100%;margin:0 auto;padding:8mm 10mm;box-sizing:border-box}img{max-width:100%}${npvCss()}</style><div class="pg">${html}</div>`;
}catch(e){}}
{const _n=ACT_H.sesnote;ACT_H.sesnote=function(t){const r=_n.apply(this,arguments);npvShow(t,'note');return r;};}
{const _u=ACT_H.sesupd;ACT_H.sesupd=function(t){const r=_u.apply(this,arguments);npvShow(t,'upd');return r;};}

// ===== قائمة ثابتة لصفة الموكل وصفة الخصم (مع اقتراح الصفة المقابلة تلقائياً) =====
const ROLE_GROUPS=[['مدعي','مدعية','مدعى عليه','مدعى عليها','مدعى عليهم'],['مستأنف','مستأنفة','مستأنف ضده','مستأنف ضدها','مستأنف ضدهم'],['طاعن','طاعنة','مطعون ضده','مطعون ضدها'],['مستشكل','مستشكلة','مستشكل ضده','مستشكل ضدها'],['طالب','طالبة','مقدم ضده','مقدم ضدها'],['متظلم','متظلمة','متظلم ضده','متظلم ضدها'],['ملتمس','ملتمسة','ملتمس ضده','ملتمس ضدها'],['شاكي','شاكية','مشكو ضده','مشكو ضدها'],['معارض','معارضة','معارض ضده','معارض ضدها']];
const ROLE_CRIM=['متهم','متهمة','متهم معارض','متهمة معارضة','متهم مستأنف','متهمة مستأنفة','مجني عليه','مجني عليها','سلطة الاتهام'];
const CRIM_COUNTER={'مجني عليه':'متهم','مجني عليها':'متهم','سلطة الاتهام':'متهم'};
const ROLE_OF={};ROLE_CRIM.forEach(r=>{ROLE_OF[r]={g:'c',side:/^متهم/.test(r)?'a':'b'};});ROLE_GROUPS.forEach((g,gi)=>g.forEach((r,ri)=>{ROLE_OF[r]={g:gi,side:ri<2?'a':'b'};}));
const roleNorm=v=>String(v||'').trim().replace(/^مدعي عليه$/,'مدعى عليه').replace(/^مدعي عليها$/,'مدعى عليها').replace(/^مدعي عليهم$/,'مدعى عليهم').replace(/^سلطة إتهام$/,'سلطة الاتهام');
function roleSel(name,val){val=String(val||'').trim();const nv=roleNorm(val);const known=!!ROLE_OF[nv];
  const og=(t,list)=>`<optgroup label="${t}">${list.map(r=>`<option${r===nv?' selected':''}>${r}</option>`).join('')}</optgroup>`;
  return `<select name="${name}" data-role="1"><option value="">— اختر —</option>${!known&&val?`<option selected value="${esc(val)}">${esc(val)} (قيمة سابقة)</option>`:''}${og('رافع الدعوى / الطعن',ROLE_GROUPS.flatMap(g=>g.slice(0,2)))}${og('المرفوع ضده',ROLE_GROUPS.flatMap(g=>g.slice(2)))}${og('الدعاوى الجزائية',ROLE_CRIM)}</select>`;}
function roleCounter(v){v=roleNorm(v);const o=ROLE_OF[v];if(!o)return '';if(o.g==='c')return /^متهم/.test(v)?'سلطة الاتهام':CRIM_COUNTER[v]||'';const g=ROLE_GROUPS[o.g];return o.side==='a'?g[2]:g[0];}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.role!=='1'||!t.form)return;const f=t.form;
  const pairs={d_clientRole:'d_oppRole',d_oppRole:'d_clientRole'};const other=f.elements[pairs[t.name]];if(!other)return;
  const me=ROLE_OF[roleNorm(t.value)],cur=ROLE_OF[roleNorm(other.value)];if(!me)return;
  if(cur&&cur.g===me.g&&cur.side!==me.side){const oe=f.elements.d_oppRole;if(oe&&f.elements.role&&!f.elements.role.value&&oe.value)f.elements.role.value=oe.value;return;} // المقابل صحيح أصلاً
  const want=roleCounter(t.value);if(want){other.value=want;}
  const oppEl=f.elements.d_oppRole;if(oppEl&&f.elements.role&&!f.elements.role.value&&oppEl.value)f.elements.role.value=oppEl.value;},true);

// ===== تحميل ملف العقد / السند (PDF أو صورة) وعرضه =====
const REC_LBL={contracts:'العقد',tx:'السند',invoices:'الفاتورة'};
function recFileBtns(col,o,inForm){const lb=REC_LBL[col]||'الملف';let h='';
  if(o&&o.file)h+=`<button type="button" class="sec" data-act="recview" data-col="${col}" data-id="${esc(o.id)}" title="عرض ملف ${lb}">📄 عرض ${lb}</button> `;
  if(!ro())h+=`<label class="primary recup" title="تحميل ملف ${lb} (PDF أو صورة)">📎 ${o&&o.file?'استبدال الملف':'تحميل '+lb}<input type="file" class="recfile" accept="application/pdf,image/jpeg,image/png,image/webp" data-col="${col}" data-id="${inForm?'':esc((o&&o.id)||'')}" hidden></label>`;
  return h;}
function recFileField(col,o){return `<div class="wide recfield"><span class="recbtns">${recFileBtns(col,o||{},true)}</span> <span class="recstat muted"></span></div>`;}
document.addEventListener('change',async e=>{const inp=e.target;if(!inp.classList||!inp.classList.contains('recfile')||!inp.files||!inp.files[0])return;
  const col=inp.dataset.col,lb=REC_LBL[col]||'الملف',form=inp.closest('form');const id=inp.dataset.id||(form&&form.dataset.id)||'';
  const st=(form&&form.querySelector('.recstat'))||null;const say=(m,bad)=>{if(st)st.textContent=m;else flash(m,bad);};
  const sb=form&&form.querySelector('button[type=submit]');if(sb)sb.disabled=true;say('جارٍ تحميل الملف...');
  try{const r=await uploadDoc(inp.files[0],col+'/'+(id||'new'));
    if(id&&live[col]&&live[col][id]){const o=Object.assign({},live[col][id],{file:r.path,fileName:r.name,fileType:r.type});if(await write(col,id,o)){say('تم حفظ ملف '+lb);logAudit('تحميل ملف '+lb,col,id,{name:r.name});if(!form){renderQueued='force';try{showFinClient();}catch(e){try{render();}catch(_){}}}}}
    else if(form){form._recFile={file:r.path,fileName:r.name,fileType:r.type};say('تم تحميل الملف: '+r.name+' — سيُحفظ مع '+lb);}
  }catch(err){say(err.message||'تعذر تحميل الملف',true);}finally{if(sb)sb.disabled=false;inp.value='';}},true);
{const _c=FORM_H.contract;FORM_H.contract=(f,v,meta)=>_c(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}
{const _i=FORM_H.invoice;FORM_H.invoice=(f,v,meta)=>_i(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}
{const _v=FORM_H.voucher;FORM_H.voucher=(f,v,meta)=>_v(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}
ACT_H.recview=async t=>{const col=t.dataset.col,id=t.dataset.id,o=(live[col]||{})[id];if(!o||!o.file)return;const lb=REC_LBL[col]||'الملف';
  $('#panel').innerHTML=`<div class="toolbar"><h2>ملف ${lb}${o.no?' — رقم '+esc(o.no):''}</h2><div><button class="primary" data-act="docprint">🖨 طباعة</button> <button class="sec" data-act="docopen">فتح في نافذة</button> <button class="sec" data-act="docdown" data-n="${esc(o.fileName||lb)}">⬇ تنزيل</button> <button class="sec" data-act="close">إغلاق</button></div></div><div id="docBox" class="docbox"><div class="empty">جارٍ تحميل الملف...</div></div>`;$('#overlay').classList.add('show');
  try{const blob=await storageGet(o.file);if(DOC_URL)URL.revokeObjectURL(DOC_URL);DOC_URL=URL.createObjectURL(blob);const box=document.getElementById('docBox');if(!box)return;box.dataset.type=blob.type||o.fileType||'';
    if(/pdf/.test(box.dataset.type)&&window.pdfView&&pdfView.ok())pdfView(box,blob,DOC_URL);else box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="ملف ${lb}"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="ملف ${lb}">`;logAudit('عرض ملف '+lb,col,id,{name:o.fileName||''});}
  catch(err){const box=document.getElementById('docBox');if(box)box.innerHTML=`<div class="empty">${esc(err.message)}</div>`;}};

// ===== جودة البيانات: آخر إغلاق جماعي (مع تراجع لكل قضية) + موكلون بلا توكيل =====
function dqLastClose(){const m=((live.meta||{}).lastBulkClose)||{};const ids=new Set(m.ids||[]);const list=data.cases.filter(k=>ids.has(k.id)).sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true}));
  if(!list.length)return '';const rows=list.map(k=>{const ds=HEAR[k.code]||[];const last=ds[ds.length-1]||{};const v=last.verdict||{};const closed=k.status==='منتهية'&&k.autoClosed;
   return `<tr><td>${esc(k.code)}</td><td>${esc(caseClientName(k))}${crTag(k)}</td><td>${esc(k.opponent||'')}</td><td>${esc((last.info||{}).level||'')}</td><td>${esc(v.date||'')}</td><td>${esc(v.result||'')}</td><td>${esc(String(v.text||'').slice(0,70))}</td><td>${closed?(ro()?'منتهية':`<button class="sec" data-act="undoone" data-id="${esc(k.id)}">إعادة إلى متداولة</button>`):esc(k.status||'')}</td><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح</button></td></tr>`;}).join('');
  return `<h3>قضايا أُغلقت في الإغلاق الجماعي الأخير (${list.length}) — ${esc(fmtAt(m.at||''))}</h3><div class="muted" style="margin-bottom:6px">أُغلقت لأن حكم آخر درجة صدر قبل أكثر من 60 يوماً ولا جلسة قادمة. لإعادة قضية بعينها اضغط «إعادة إلى متداولة».</div>`+subTable(['القضية','الموكل','الخصم','آخر درجة','تاريخ الحكم','النتيجة','الحكم','الحالة',''],rows);}
function dqNoPoa(){const cc={};data.cases.forEach(k=>{[k.clientId].concat(k.coClients||[]).forEach(id=>{(cc[id]=cc[id]||[]).push(k);});});
  const list=data.clients.filter(c=>cc[c.id]&&!(c.poa||[]).length).map(c=>({c,all:cc[c.id],act:cc[c.id].filter(k=>k.status==='متداولة').length})).sort((a,b)=>b.act-a.act||String(clientCode(a.c)).localeCompare(String(clientCode(b.c))));
  return `<h3>موكلون لهم قضايا وليس لهم توكيل (${list.length}) — منهم ${list.filter(x=>x.act).length} لهم قضايا متداولة</h3>`+subTable(['رقم الموكل','الموكل','القضايا','المتداولة','أرقام القضايا',''],list.map(x=>`<tr><td>${esc(clientCode(x.c))}</td><td>${esc(x.c.name)}</td><td>${x.all.length}</td><td>${x.act?'<b>'+x.act+'</b>':'0'}</td><td>${esc(x.all.map(k=>k.code).join('، '))}</td><td><button class="sec" data-act="editclient" data-id="${esc(x.c.id)}">فتح البطاقة</button></td></tr>`).join(''));}
ACT_H.undoone=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);if(!k)return;t.disabled=true;if(await saveCase(k,cur=>{cur.status=cur.prevStatus||'متداولة';if(cur.autoEnd)cur.end='';delete cur.autoClosed;delete cur.prevStatus;delete cur.autoEnd;return cur;})){flash('أُعيدت القضية '+k.code+' إلى متداولة');setTimeout(()=>{renderQueued='force';render();},400);}else t.disabled=false;};

// ===== القوائم الطويلة: عرض أول 100 صف مع زر «عرض الكل» (أسرع في الرسم) =====
const PG_N=100,PG_ALL=new Set();
function pgTables(root){if(!root)return;root.querySelectorAll('table').forEach((t,ix)=>{if(t.dataset.pg||t.closest('.nprint,#printArea,.phdr'))return;const tb=t.tBodies[0];if(!tb)return;const rows=[...tb.rows];if(rows.length<=PG_N+20||t.querySelector('td[rowspan],th[rowspan]'))return;
  t.dataset.pg='1';const key=(typeof tab!=='undefined'?tab:'')+':'+ix;if(PG_ALL.has(key))return;
  rows.slice(PG_N).forEach(r=>r.classList.add('pghid'));const b=document.createElement('button');b.type='button';b.className='sec pgmore';b.textContent='عرض الكل ('+rows.length+' صفاً) — المعروض الآن أول '+PG_N;
  b.onclick=()=>{PG_ALL.add(key);rows.forEach(r=>r.classList.remove('pghid'));b.remove();};(t.closest('.tablewrap,.scroll')||t).after(b);});}
(()=>{const v=document.getElementById('view');if(!v)return;new MutationObserver(()=>pgTables(v)).observe(v,{childList:true,subtree:true});})();

// ===== أكثر من موكل في القضية الواحدة: الحقل coClients (قائمة أرقام موكلين إضافيين) =====
function caseHasClient(k,id){return !!k&&(k.clientId===id||(k.coClients||[]).includes(id));}
function caseClientName(o){if(!o)return '—';const ex=(o.coClients||[]).filter(x=>x&&x!==o.clientId);const nm=id=>(clientMap[id]||{}).name||'—';return ex.length?[nm(o.clientId)].concat(ex.map(nm)).join(' و '):nm(o.clientId);}
function coClientsHtml(k){const ex=(k.coClients||[]).filter(x=>x&&x!==k.clientId);let h=ex.map(id=>` <span class="tag">و ${esc(clientName(id))}${ro()?'':` <button type="button" class="sec" style="padding:0 6px" data-act="codel" data-id="${esc(k.id)}" data-c="${esc(id)}" title="إزالة من القضية">×</button>`}</span>`).join('');
  if(!ro())h+=` <span class="coaddwrap"><button type="button" class="sec" style="padding:2px 8px" data-act="coadd" data-id="${esc(k.id)}" title="إضافة موكل آخر إلى هذه القضية">+ موكل</button></span>`;return h;}
ACT_H.coadd=t=>{const w=t.closest('.coaddwrap');const dl=document.getElementById('dl_coclients')||(()=>{const d=document.createElement('datalist');d.id='dl_coclients';document.body.appendChild(d);return d;})();
  dl.innerHTML=data.clients.map(c=>`<option value="${esc(clientCode(c)+' — '+c.name)}"></option>`).join('');
  w.innerHTML=`<input class="coin" list="dl_coclients" placeholder="رقم الموكل أو اسمه" style="width:240px;padding:4px 8px"> <button type="button" class="primary" style="padding:4px 12px" data-act="cosave" data-id="${esc(t.dataset.id)}">إضافة</button>`;w.querySelector('.coin').focus();};
ACT_H.cosave=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);const v=String((t.closest('.coaddwrap').querySelector('.coin')||{}).value||'').trim();if(!k||!v)return;
  const code=v.split(' — ')[0].trim();const c=data.clients.find(c=>clientCode(c)===code)||data.clients.find(c=>srchNorm(c.name)===srchNorm(v.split(' — ').pop()));
  if(!c){flash('لم أجد الموكل — اختره من القائمة',true);return;}if(caseHasClient(k,c.id)){flash('الموكل موجود في القضية',true);return;}
  if(await saveCase(k,cur=>{cur.coClients=(cur.coClients||[]).concat(c.id);return cur;})){flash('أُضيف '+c.name+' إلى القضية '+k.code);setTimeout(()=>openCase(k.id),400);}};
ACT_H.codel=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);if(!k)return;if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد الإزالة';return;}
  if(await saveCase(k,cur=>{cur.coClients=(cur.coClients||[]).filter(x=>x!==t.dataset.c);return cur;})){flash('أُزيل الموكل من القضية');setTimeout(()=>openCase(k.id),400);}};

// جلسة خبراء ← الحضور «محمود بركات» تلقائياً عند اختيار النوع
document.addEventListener('change',e=>{const t=e.target;if(!t||t.name!=='type'||!t.form)return;const w=t.form.elements.who;if(!w||!/خبر/.test(t.value||''))return;
  const opt=[...(w.options||[])].find(o=>/محمود بركات/.test(o.value||o.textContent));if(opt)w.value=opt.value;else if(w.tagName==='INPUT')w.value='محمود بركات';},true);

// ===== اختيار الموكل بالبحث: تكتب جزءاً من الاسم ثم تختار من القائمة =====
function csEnhance(sel){if(sel.dataset.cs)return;sel.dataset.cs='1';
  const w=document.createElement('div');w.className='cswrap';sel.parentNode.insertBefore(w,sel);w.appendChild(sel);sel.classList.add('cshid');sel.tabIndex=-1;
  const inp=document.createElement('input');inp.type='text';inp.className='csin';inp.autocomplete='off';inp.placeholder='اكتب جزءاً من الاسم…';
  const box=document.createElement('div');box.className='csbox';w.insertBefore(inp,sel);w.appendChild(box);
  const cur=()=>{const o=sel.options[sel.selectedIndex];return o&&o.value?o.text:'';};
  inp.value=cur();let hi=-1,items=[];
  const close=()=>{box.style.display='none';hi=-1;};
  const paint=()=>{const q=srchNorm(inp.value.trim());items=[...sel.options].filter(o=>o.value&&(!q||srchHasN(o.__n||(o.__n=srchNorm(o.text)),q))).slice(0,60);
    box.innerHTML='';if(!items.length){box.innerHTML='<div class="csno">لا يوجد اسم مطابق</div>';box.style.display='block';return;}
    items.forEach((o,i)=>{const d=document.createElement('div');d.className='csit'+(i===hi?' on':'');d.textContent=o.text;d.addEventListener('mousedown',e=>{e.preventDefault();pick(o);});box.appendChild(d);});box.style.display='block';};
  const pick=o=>{sel.value=o.value;inp.value=o.text;close();sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));};
  inp.addEventListener('focus',()=>{inp.select();hi=-1;paint();});
  let _pt=0;inp.addEventListener('input',()=>{hi=-1;clearTimeout(_pt);_pt=setTimeout(paint,(inp.value.trim()&&!inp.__jump)?120:0);});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(box.style.display!=='block')paint();hi=Math.max(0,Math.min(items.length-1,hi+(e.key==='ArrowDown'?1:-1)));paint();const el=box.children[hi];el&&el.scrollIntoView({block:'nearest'});}
    else if(e.key==='Enter'){if(box.style.display==='block'){e.preventDefault();const o=items[hi>=0?hi:0];if(o)pick(o);}}
    else if(e.key==='Escape'){inp.value=cur();close();}});
  inp.addEventListener('blur',()=>{setTimeout(()=>{if(!inp.value.trim()&&!sel.required){sel.value='';sel.dispatchEvent(new Event('change',{bubbles:true}));}inp.value=cur();close();},120);});
  sel.addEventListener('change',()=>{if(document.activeElement!==inp)inp.value=cur();});
  sel.addEventListener('invalid',()=>{inp.focus();});
}
function csScan(root){(root||document).querySelectorAll('select[name="clientId"]:not([data-cs])').forEach(csEnhance);}
new MutationObserver(()=>csScan()).observe(document.documentElement,{childList:true,subtree:true});

// ===== تأكيد استلام الإجراء: الموظف الموكل إليه يرى شريطاً ثابتاً حتى يضغط «استلمت وبدأت العمل» =====
const TACK_LIMIT=t=>(t.priority==='عاجل'?2:24)*3600*1000;   // عاجل: ساعتان، غيره: يوم
setTimeout(()=>{try{['ackBy','ackStaff','seenStaff','ackReq','ackSelf','assignAt','assignBy'].forEach(k=>SKIP_F.add(k));Object.assign(F_AR,{ackAt:'بدأ العمل (تأكيد الاستلام)',seenAt:'اطلع على الإجراء'});}catch(e){}},0);
const tackPending=t=>!!(t&&t.ackReq&&t.staffId&&t.ackStaff!==t.staffId&&taskStatus(t)!=='منجز');
const tackAge=t=>{const a=Date.parse(t.assignAt||t.at||'');return isNaN(a)?0:Date.now()-a;};
function tackAgeTxt(ms){const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60;return h>=24?('منذ '+Math.floor(h/24)+' يوم'):h?('منذ '+(h===1?'ساعة':h===2?'ساعتين':h+(h<=10?' ساعات':' ساعة'))+(m?' و'+m+' دقيقة':'')):('منذ '+Math.max(1,m)+' دقيقة');}
function tackDT(at){const v=String(fmtAt(at||'')).trim();if(!v)return '';const i=v.lastIndexOf(' ');return i>0?`<span class="tk tkd">${esc(v.slice(0,i))}</span><span class="tk tkd">${esc(v.slice(i+1))}</span>`:`<span class="tk tkd">${esc(v)}</span>`;}
function tackState(t){
  if(!t||!t.ackReq||!t.staffId)return '';
  if(t.ackStaff===t.staffId)return `<small class="tack ok"><span class="tk">✅ ${t.ackSelf?'أوكله لنفسه':'بدأ العمل'}</span>${tackDT(t.ackAt)}</small>`;
  if(taskStatus(t)==='منجز')return '';
  const late=tackAge(t)>TACK_LIMIT(t);
  if(t.seenStaff===t.staffId)return `<small class="tack seen${late?' late':''}"><span class="tk">👁 اطلع ولم يؤكد</span>${tackDT(t.seenAt)}</small>`;
  return `<small class="tack wait${late?' late':''}">⏳ لم يطّلع بعد (${esc(tackAgeTxt(tackAge(t)))})</small>`;
}
const TACK_BUSY=new Set();
async function tackWrite(t,extra,msg){if(TACK_BUSY.has(t.id)||(typeof LOCK!=='undefined'&&LOCK.locked))return false;TACK_BUSY.add(t.id);
  try{const cur=live.tasks[t.id]||t;const ok=await write('tasks',t.id,Object.assign({},cur,extra));if(ok&&msg)flash(msg);return ok;}finally{TACK_BUSY.delete(t.id);}}
function tackSeen(t){if(!t||!tackPending(t)||t.staffId!==myStaffId()||t.seenStaff===t.staffId||document.visibilityState!=='visible')return;
  tackWrite(t,{seenAt:kwNow(),seenStaff:t.staffId});}
function tackBanner(){
  if(typeof dbState!=='undefined'&&dbState!=='ok')return '';
  const sid=myStaffId();let h='';
  const mine=sid?data.tasks.filter(t=>tackPending(t)&&t.staffId===sid):[];
  if(mine.length){
    h+=`<div class="tackbar"><div class="tackh">📌 لديك ${mine.length} ${mine.length===1?'إجراء جديد':'إجراءات جديدة'} لم تؤكد استلامه — اضغط «استلمت وبدأت العمل»</div>${mine.map(t=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;
      return `<div class="tackrow"><div><b>${esc(t.title||'')}</b>${t.priority?` <span class="tag${t.priority==='عاجل'?' bad':''}">${esc(t.priority)}</span>`:''}<br><small>${k?'القضية '+esc(k.code)+' — ':''}${t.due?'ينتهي '+esc(t.due)+' — ':''}أضافه ${esc(byName(t.assignBy||t.by)||'')} ${esc(tackAgeTxt(tackAge(t)))}</small></div><div class="tackbtns"><button class="sec" data-act="edittask" data-id="${esc(t.id)}">عرض</button><button class="primary" data-act="taskack" data-id="${esc(t.id)}">استلمت وبدأت العمل</button></div></div>`;}).join('')}</div>`;
    setTimeout(()=>mine.forEach(tackSeen),800);
  }
  if(isAdmin){const others=data.tasks.filter(t=>tackPending(t)&&t.staffId!==sid);
    if(others.length){const late=others.filter(t=>tackAge(t)>TACK_LIMIT(t)).length;
      h+=`<details class="tackadm${late?' late':''}"><summary>⏳ ${others.length} ${others.length===1?'إجراء لم يؤكد':'إجراءات لم يؤكد'} الموظفون استلامها${late?` — منها ${late} تجاوزت المهلة`:''}</summary>${others.sort((a,b)=>tackAge(b)-tackAge(a)).map(t=>`<div class="tackrow"><div><b>${esc(t.title||'')}</b> — ${esc(staffName(t.staffId))}<br>${tackState(t)}</div><div class="tackbtns"><button class="sec" data-act="edittask" data-id="${esc(t.id)}">عرض</button></div></div>`).join('')}</details>`;}}
  return h;
}
ACT_H.taskack=async b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;
  if(t.staffId!==myStaffId()){flash('هذا الإجراء ليس موكلاً إليك',true);return;}
  const n=kwNow();const ok=await tackWrite(t,{ackAt:n,ackBy:myId||'',ackStaff:t.staffId,seenAt:t.seenStaff===t.staffId?t.seenAt:n,seenStaff:t.staffId,status:taskStatus(t)==='منجز'?t.status:'جاري العمل'},'تم تسجيل بدء العمل على الإجراء');
  if(ok){renderQueued='force';render();}};
{const _tf=taskForm;taskForm=function(t,caseId){const r=_tf.apply(this,arguments);try{if(t&&t.id)tackSeen(data.tasks.find(x=>x.id===t.id));
  const tt=t&&t.id&&data.tasks.find(x=>x.id===t.id);const st=tt&&tackState(tt);const h=document.querySelector('#panel .toolbar');
  if(h&&tt&&tt.ackReq){const d=document.createElement('div');d.className='tackinfo';d.innerHTML=(st||'')+(tackPending(tt)&&tt.staffId===myStaffId()?` <button type="button" class="primary" data-act="taskack" data-id="${esc(tt.id)}">استلمت وبدأت العمل</button>`:'');h.after(d);}}catch(e){}return r;};}
setInterval(()=>{try{if(document.visibilityState==='visible'&&data.tasks.some(t=>tackPending(t))&&!document.activeElement.closest('#view form,#panel form')){const b=$('#banner');if(b)b.innerHTML=banner();}}catch(e){}},5*60000);

// ===== خانات التاريخ بصيغة يوم/شهر/سنة (dd/mm/yyyy) مع بقاء القيمة الأصلية كما هي =====
const dtFmt=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?`${m[3]}/${m[2]}/${m[1]}`:'';};
function dtParse(t){const m=/^\s*(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})\s*$/.exec(t||'');if(!m)return null;let y=+m[3];if(m[3].length===2)y+=2000;const d=+m[1],mo=+m[2];
  const dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;}
function dtEnhance(o){if(o.dataset.dt)return;o.dataset.dt='1';
  const w=document.createElement('span');w.className='dtwrap';o.parentNode.insertBefore(w,o);w.appendChild(o);
  const t=document.createElement('input');t.type='text';t.className='dttxt';t.placeholder=o.closest('thead,.filters,.tkf')||o.classList.contains('tkf')?'ي/ش/س':'يوم/شهر/سنة';t.inputMode='numeric';t.autocomplete='off';t.dir='ltr';
  if(o.getAttribute('style'))t.setAttribute('style',o.getAttribute('style'));if(o.disabled)t.disabled=true;
  const b=document.createElement('button');b.type='button';b.className='dtbtn';b.tabIndex=-1;b.textContent='📅';b.title='اختر من التقويم';
  w.insertBefore(t,o);w.appendChild(b);o.classList.add('dthid');o.tabIndex=-1;
  t.value=dtFmt(o.value);
  const push=v=>{if(o.value===v)return;o.value=v;o.dispatchEvent(new Event('input',{bubbles:true}));o.dispatchEvent(new Event('change',{bubbles:true}));};
  t.addEventListener('input',()=>{let v=t.value.replace(/[^\d\/]/g,'');if(/^\d{3}$/.test(v))v=v.slice(0,2)+'/'+v.slice(2);else if(/^\d{2}\/\d{3}$/.test(v))v=v.slice(0,5)+'/'+v.slice(5);if(v!==t.value)t.value=v;
    if(!v){push('');t.classList.remove('bad');return;}const iso=dtParse(v);if(iso){t.classList.remove('bad');push(iso);}});
  t.addEventListener('blur',()=>{const v=t.value.trim();if(!v){t.classList.remove('bad');return;}const iso=dtParse(v);if(iso){t.value=dtFmt(iso);t.classList.remove('bad');}else t.classList.add('bad');});
  t.addEventListener('focus',()=>{if(!t.value)t.value=dtFmt(o.value);});
  o.addEventListener('change',()=>{if(document.activeElement!==t)t.value=dtFmt(o.value);t.classList.remove('bad');});
  o.addEventListener('invalid',()=>{t.focus();});
  b.addEventListener('click',()=>{if(o.disabled)return;try{o.showPicker();}catch(e){o.style.pointerEvents='auto';o.focus();o.click();}});
  o.classList.add('dtpick');o.title='اختر من التقويم';o.setAttribute('aria-label','اختر من التقويم');o.addEventListener('click',()=>{if(o.disabled||/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform||'')))return;try{o.showPicker();}catch(e){}});
  // متابعة أي تغيير برمجي للقيمة
  const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
  Object.defineProperty(o,'value',{configurable:true,get(){return d.get.call(o);},set(v){d.set.call(o,v);if(document.activeElement!==t)t.value=dtFmt(v);}});
}
function dtScan(){document.querySelectorAll('input[type="date"]:not([data-dt])').forEach(dtEnhance);}
new MutationObserver(()=>dtScan()).observe(document.documentElement,{childList:true,subtree:true});
setTimeout(dtScan,0);

// ===== تقسيم الإجراءات حسب المحكمة (المبنى) =====
const COURT_BLDG_DEF={'اسرة العاصمة':'قصر العدل','اسرة الفروانية':'الفروانية','اسرة الجهراء':'الجهراء','شئون العاصمة':'قصر العدل','شؤون العاصمة':'قصر العدل','شئون مبارك الكبير':'مبارك الكبير','شؤون مبارك الكبير':'مبارك الكبير','شئون ابو فطيره':'مبارك الكبير'};
const courtMap=()=>Object.assign({},COURT_BLDG_DEF,((live.meta||{}).courtBldg||{}).map||{});
const courtBldg=c=>{c=String(c||'').trim();return c?(courtMap()[c]||c):'';};
function taskCourt(t){const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;if(k){const ds=HEAR[k.code]||[];const c=((ds[ds.length-1]||{}).info||{}).court;if(c)return c;}return t.court||'';}
const TASK_NOCOURT='إجراءات عامة / بدون محكمة';
const taskGroup=t=>courtBldg(taskCourt(t))||TASK_NOCOURT;
function allCourts(){const s=new Set();for(const code in HEAR)for(const d of HEAR[code]){const c=((d.info||{}).court||'').trim();if(c)s.add(c);}data.tasks.forEach(t=>{if(t.court)s.add(t.court);});return [...s].sort((a,b)=>a.localeCompare(b,'ar'));}
function allBldgs(){return [...new Set(allCourts().map(courtBldg))].sort((a,b)=>a.localeCompare(b,'ar'));}
let TASK_GROUP=(()=>{try{return localStorage.getItem('taskGroup')!=='0';}catch(e){return true;}})();
if(typeof taskFilter==='object'&&!('court' in taskFilter))taskFilter.court='';
const PRI_ORD={'عاجل':0,'مهم':1,'عادي':2};
function taskRenderList(list){
  if(!TASK_GROUP)return list.map((t,i)=>taskRowHtml(t,false,i+1)).join('');
  const g=new Map();list.forEach(t=>{const k=taskGroup(t);if(!g.has(k))g.set(k,[]);g.get(k).push(t);});
  const keys=[...g.keys()].sort((a,b)=>(a===TASK_NOCOURT)-(b===TASK_NOCOURT)||a.localeCompare(b,'ar'));
  return keys.map((k,gi)=>{const ts=g.get(k).sort((a,b)=>(PRI_ORD[a.priority]??3)-(PRI_ORD[b.priority]??3)||String(a.due||'9999').localeCompare(String(b.due||'9999')));
    return `<tr class="tgrp${gi?' pb':''}"><td colspan="12">${esc(k)} — ${ts.length} ${ts.length===1?'إجراء':ts.length===2?'إجراءان':'إجراءات'}</td></tr>`+ts.map((t,i)=>taskRowHtml(t,false,i+1)).join('');}).join('');
}
function taskToolBtns(){return ` <button class="sec" data-act="taskgroup">${TASK_GROUP?'☰ قائمة عادية':'🏛 حسب المحكمة'}</button>${isAdmin&&canWrite?' <button class="sec" data-act="courtbldg">مباني المحاكم</button>':''}`;}
ACT_H.taskgroup=()=>{TASK_GROUP=!TASK_GROUP;try{localStorage.setItem('taskGroup',TASK_GROUP?'1':'0');}catch(e){}renderQueued='force';render();};
ACT_H.courtbldg=()=>{const cs=allCourts(),m=courtMap();
  $('#panel').innerHTML=`<div class="toolbar"><h2>مباني المحاكم</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="muted" style="margin-bottom:8px">اكتب بجوار كل محكمة اسم المبنى الذي تقع فيه، فتُجمع إجراءات المبنى الواحد معاً. اتركها كما هي إن كانت المحكمة مبنى مستقلاً.</div>
  <form data-form="courtbldg"><datalist id="bldgList">${allBldgs().map(b=>`<option value="${esc(b)}">`).join('')}</datalist>
  <div class="tablewrap"><table><thead><tr><th>المحكمة</th><th>المبنى</th></tr></thead><tbody>${cs.map(c=>`<tr><td>${esc(c)}</td><td><input class="cbin" data-court="${esc(c)}" list="bldgList" value="${esc(m[c]||c)}" style="width:100%"></td></tr>`).join('')}</tbody></table></div>
  <div style="margin-top:12px"><button class="primary" type="submit">حفظ</button></div></form>`;
  $('#overlay').classList.add('show');};
FORM_H.courtbldg=async f=>{const map={};f.querySelectorAll('.cbin').forEach(i=>{const c=i.dataset.court,b=i.value.trim();if(b&&b!==c)map[c]=b;});
  if(!(await write('meta','courtBldg',{map})))return;flash('تم حفظ مباني المحاكم');$('#overlay').classList.remove('show');renderQueued='force';render();};

// ===== التنقل بين النوافذ المنبثقة: زر رجوع، ومسار في الأعلى، ودعم زر الرجوع في الجوال والمتصفح =====
const NAV={stack:[],cur:null,click:null,going:false,dirty:false,pushed:0,ignorePop:false};
const navTitle=()=>{const h=document.querySelector('#panel .toolbar h2,#panel h2');return h?h.textContent.replace(/\s+/g,' ').trim():'';};
const navOpen=()=>document.getElementById('overlay').classList.contains('show');
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;if(['navback','navjump','close'].includes(a))return;
  NAV.click={ds:Object.assign({},t.dataset),tag:t.tagName,inPanel:!!t.closest('#panel'),at:Date.now(),wasOpen:navOpen(),title:navTitle()};},true);
function navReplay(op){if(!op)return false;const b=document.createElement(op.tag==='A'?'a':'button');Object.entries(op.ds).forEach(([k,v])=>b.dataset[k]=v);b.style.display='none';(op.inPanel?document.getElementById('panel'):document.body).appendChild(b);b.click();setTimeout(()=>b.remove(),50);return true;}
function navPushHist(){try{history.pushState({nav:NAV.pushed+1},'');NAV.pushed++;}catch(e){}}
function navChanged(){const title=navTitle();if(!title||!navOpen())return;
  const c=NAV.click&&Date.now()-NAV.click.at<4000?NAV.click:null;
  if(NAV.going&&NAV.cur&&title===NAV.cur.title){NAV.going=false;NAV.click=null;NAV.dirty=false;navDecorate();return;}
  NAV.going=false;
  if(NAV.cur&&title===NAV.cur.title){navDecorate();return;}
  {const idx=NAV.stack.findIndex(x=>x.title===title);if(idx>=0){const steps=NAV.stack.length-idx;const it=NAV.stack[idx];NAV.stack.length=idx;NAV.cur=it;NAV.click=null;NAV.dirty=false;if(NAV.pushed>steps){NAV.ignorePop=true;NAV.pushed-=steps;history.go(-steps);}navDecorate();return;}}
  if(c){NAV.click=null;
    if(c.wasOpen&&NAV.cur){NAV.stack.push(NAV.cur);navPushHist();}
    else if(!c.wasOpen){NAV.stack=[];if(!NAV.pushed)navPushHist();}
    NAV.cur={title,op:{ds:c.ds,tag:c.tag,inPanel:c.inPanel}};}
  else{const top=NAV.stack[NAV.stack.length-1];
    if(top&&top.title===title){NAV.stack.pop();NAV.cur=top;}
    else NAV.cur={title,op:NAV.cur?NAV.cur.op:null};}
  NAV.dirty=false;navDecorate();}
function navDecorate(){const p=document.getElementById('panel');if(!p||!p.firstElementChild)return;
  const old=p.querySelector(':scope > .navtop');
  // أعد الأزرار التي نقلناها سابقاً إلى مكانها قبل إعادة البناء (حتى لا تضيع)
  if(old){old.querySelectorAll('.navmv').forEach(b=>{b.classList.remove('navmv');});old.remove();}
  p.querySelectorAll('.navbk').forEach(x=>x.remove());
  const short=s=>s.length>34?s.slice(0,32)+'…':s;
  const top=document.createElement('div');top.className='navtop';
  const cr=document.createElement('div');cr.className='navcrumb';
  if(NAV.stack.length)cr.innerHTML=NAV.stack.map((x,i)=>`<a href="#" data-act="navjump" data-i="${i}">${esc(short(x.title))}</a><span>›</span>`).join('')+`<b>${esc(short(NAV.cur?NAV.cur.title:navTitle()))}</b>`;
  const bx=document.createElement('div');bx.className='navbtns';
  const tb=p.querySelector('.toolbar');
  const own=tb?[...tb.querySelectorAll('button')].filter(b=>/رجوع/.test(b.textContent)):[];
  const cl=p.querySelector('[data-act=close]');
  if(own.length){own.forEach(b=>{b.classList.add('navmv');bx.appendChild(b);});}
  else if(NAV.stack.length){const bk=document.createElement('button');bk.className='primary navbk';bk.dataset.act='navback';bk.textContent='→ رجوع';bx.appendChild(bk);}
  if(cl){cl.classList.add('navmv');cl.textContent=NAV.stack.length||own.length?'✕':'✕ إغلاق';cl.title='إغلاق';bx.appendChild(cl);}
  top.append(cr,bx);p.prepend(top);}
function navGo(i){if(NAV.dirty&&!confirm('لم تحفظ التعديلات، هل تريد الرجوع؟'))return false;
  const prev=NAV.stack[i];if(!prev)return false;NAV.stack.length=i;NAV.cur=prev;NAV.going=true;NAV.dirty=false;
  if(!navReplay(prev.op)){NAV.going=false;return false;}setTimeout(()=>{NAV.going=false;},3000);return true;}
ACT_H.navback=()=>{if(!NAV.stack.length)return;if(NAV.pushed>0){NAV.backReq=true;history.back();}else navGo(NAV.stack.length-1);};
ACT_H.navjump=(t,e)=>{if(e)e.preventDefault();const i=Number(t.dataset.i);const steps=NAV.stack.length-i;if(steps<=0)return;
  if(NAV.dirty&&!confirm('لم تحفظ التعديلات، هل تريد الرجوع؟'))return;NAV.dirty=false;
  if(NAV.pushed>=steps){NAV.ignorePop=true;NAV.pushed-=steps;history.go(-steps);}navGo(i);};
window.addEventListener('popstate',()=>{if(NAV.ignorePop){NAV.ignorePop=false;return;}if(NAV.pushed>0)NAV.pushed--;
  if(!navOpen())return;
  if(NAV.stack.length){if(!navGo(NAV.stack.length-1)){NAV.pushed++;try{history.pushState({nav:NAV.pushed},'');}catch(e){}}}
  else{if(NAV.dirty&&!confirm('لم تحفظ التعديلات، هل تريد الإغلاق؟')){NAV.pushed++;try{history.pushState({nav:NAV.pushed},'');}catch(e){}return;}document.getElementById('overlay').classList.remove('show');}});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#panel form'))NAV.dirty=true;},true);
document.addEventListener('submit',e=>{if(e.target.closest&&e.target.closest('#panel'))NAV.dirty=false;},true);
setTimeout(()=>{const p=document.getElementById('panel'),o=document.getElementById('overlay');if(!p||!o)return;
  let tmr=null;new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const t=navTitle();if(NAV.going||!NAV.cur||t!==NAV.cur.title)navChanged();else if(!p.querySelector(':scope > .navtop'))navDecorate();},30);}).observe(p,{childList:true});
  new MutationObserver(()=>{if(!navOpen()){NAV.stack=[];NAV.cur=null;NAV.dirty=false;if(NAV.pushed>0){const n=NAV.pushed;NAV.pushed=0;NAV.ignorePop=true;history.go(-n);}}}).observe(o,{attributes:true,attributeFilter:['class']});},0);

// ===== قوائم الفلاتر في رؤوس الجداول: عرضها يتسع دائماً للنص المختار كاملاً =====
const FIT_CTX=document.createElement('canvas').getContext('2d');
function fitSel(s){const o=s.options[s.selectedIndex];if(!o)return;const cs=getComputedStyle(s);FIT_CTX.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const need=Math.ceil(FIT_CTX.measureText(o.text).width+(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0)+30);if(s.offsetWidth<need)s.style.minWidth=need+'px';}
function fitAll(root){if(innerWidth<=700)return;(root||document).querySelectorAll('table thead select, .toolbar select, main select, #panel select').forEach(fitSel);}
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('table thead select, .toolbar select'))fitSel(e.target);},true);
setTimeout(()=>{let t=null;const run=()=>{clearTimeout(t);t=setTimeout(()=>{try{fitAll(document);}catch(e){}},40);};
  ['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(run).observe(el,{childList:true,subtree:true});});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);run();},0);

// ===== إنجاز الإجراءات: طلب إنجاز من الموظف ← اعتماد المالك أو المدير، وقسم «الإجراءات المنجزة» للعرض فقط =====
const isPendingT=t=>!!t&&taskStatus(t)==='منجز'&&!!t.pendingApproval;
const isDoneT=t=>!!t&&taskStatus(t)==='منجز'&&!t.pendingApproval;
const TASK_ACTIVE_ST=['لم يبدأ','جاري العمل','متوقف','بانتظار الاعتماد'];
const canReqDone=t=>canWrite&&db&&(isAdmin||t.staffId===myStaffId());
let doneOpen=false;const doneFilter={q:'',party:'',staff:'',from:'',to:''};
function taskStCell(t){const st=taskStatus(t);
  if(isPendingT(t))return `<span class="bd2 y">⏳ بانتظار اعتماد الإنجاز</span><div class="s2">طلبه ${esc(byName(t.doneReqBy)||'')} ${esc(fmtAt(t.doneReqAt||''))}</div>${isAdmin?`<div class="dbtns"><button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض</button><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div>`:''}`;
  if(isDoneT(t))return `<span class="bd2 g">✓ منجز</span>${isAdmin?`<div class="dbtns"><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div>`:''}`;
  return null;}
ACT_H.taskdone=b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;
  if(!canReqDone(t)){flash('إنجاز الإجراء للموظف الموكل إليه أو للمالك والمدير',true);renderQueued='force';render();return;}
  const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;
  $('#panel').innerHTML=`<div class="toolbar"><h2>تأكيد إنجاز الإجراء</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="trhead"><b>${esc(t.title||'')}</b><br><small class="muted">أوكل إلى ${esc(staffName(t.staffId))}${k?' — القضية '+esc(k.code)+' — '+esc(caseClientName(k)):''}</small></div>
  <form data-form="taskdone" data-id="${esc(t.id)}"><label class="wide">إفادة الإنجاز * <span class="muted">(ما الذي تم؟)</span><textarea name="note" rows="4" required placeholder="مثال: تم استلام الحكم وتسليمه للأستاذة"></textarea></label>
  <p class="muted" style="margin:8px 0">${isAdmin?'بصفتك مالكاً أو مديراً يُعتمد الإنجاز مباشرة.':'سيُرسل طلب الإنجاز للمالك والمدير للموافقة عليه، ويظهر الإجراء «بانتظار اعتماد الإنجاز» حتى يوافقا.'}</p>
  <button class="primary" type="submit">${isAdmin?'إنجاز واعتماد':'إرسال طلب الإنجاز'}</button></form>`;
  $('#overlay').classList.add('show');};
FORM_H.taskdone=async(f,v)=>{const id=f.dataset.id;const cur=live.tasks[id];if(!cur)return;const note=String(v.note||'').trim();if(!note){flash('اكتب إفادة الإنجاز',true);return;}
  const n=kwNow();const reps=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:n,by:myId||'',text:'إفادة الإنجاز: '+note}];
  const obj=Object.assign({},cur,{status:'منجز',doneNote:note,doneReqAt:n,doneReqBy:myId||'',reports:reps,lastRep:('إفادة الإنجاز: '+note).slice(0,200),editedBy:myId||'',editedAt:n});
  if(isAdmin)Object.assign(obj,{pendingApproval:false,doneAt:n,approvedBy:myId||'',approvedAt:n});else Object.assign(obj,{pendingApproval:true,doneAt:''});
  if(!(await write('tasks',id,obj)))return;flash(isAdmin?'تم إنجاز الإجراء واعتماده':'أُرسل طلب الإنجاز للاعتماد');$('#overlay').classList.remove('show');renderQueued='force';render();};
ACT_H.doneok=async b=>{if(!isAdmin)return;const cur=live.tasks[b.dataset.id];if(!cur)return;const n=kwNow();
  if(await write('tasks',cur.id,Object.assign({},cur,{status:'منجز',pendingApproval:false,doneAt:n,approvedBy:myId||'',approvedAt:n}))){flash('تم اعتماد الإنجاز');if(b.closest&&b.closest('#panel'))$('#overlay').classList.remove('show');renderQueued='force';render();}};
ACT_H.taskreturn=b=>{if(!isAdmin)return;const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;
  $('#panel').innerHTML=`<div class="toolbar"><h2>إرجاع الإجراء إلى الجارية</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="trhead"><b>${esc(t.title||'')}</b><br><small class="muted">أوكل إلى ${esc(staffName(t.staffId))}${t.doneNote?' — إفادة الإنجاز: '+esc(t.doneNote):''}</small></div>
  <form data-form="taskreturn" data-id="${esc(t.id)}"><label class="wide">سبب الإرجاع *<textarea name="reason" rows="3" required placeholder="مثال: لم يُستلم الحكم فعلاً"></textarea></label><div style="margin-top:10px"><button class="primary" type="submit">إرجاع الإجراء</button></div></form>`;
  $('#overlay').classList.add('show');};
FORM_H.taskreturn=async(f,v)=>{if(!isAdmin)return;const id=f.dataset.id;const cur=live.tasks[id];if(!cur)return;const r=String(v.reason||'').trim();if(!r)return;const n=kwNow();
  const reps=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:n,by:myId||'',text:'أُعيد الإجراء: '+r}];
  const obj=Object.assign({},cur,{status:'جاري العمل',pendingApproval:false,doneAt:'',approvedBy:'',approvedAt:'',returnedAt:n,returnedBy:myId||'',reports:reps,lastRep:('أُعيد الإجراء: '+r).slice(0,200),assignAt:n});
  if(!(await write('tasks',id,obj)))return;flash('أُعيد الإجراء إلى الجارية');$('#overlay').classList.remove('show');renderQueued='force';render();};
ACT_H.taskview=b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;const r=Array.isArray(t.reports)?t.reports:[];
  const row=(l,v)=>v?`<div><span class="muted">${l}: </span><b>${v}</b></div>`:'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>${isPendingT(t)?'إجراء بانتظار اعتماد الإنجاز':isDoneT(t)?'إجراء منجز':'الإجراء'} — ${esc(t.title||'')}</h2><div>${isAdmin&&isPendingT(t)?`<button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button> <button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button> `:''}<button class="sec" data-act="close">إغلاق</button></div></div>
  <div class="kv">${row('الإجراء',esc(t.title||''))}${row('الحالة',esc(isPendingT(t)?'بانتظار اعتماد الإنجاز':taskStatus(t)))}${row('إفادة الإنجاز',esc(t.doneNote||''))}${row('أوكل إلى',esc(staffName(t.staffId)))}${row('الأهمية',esc(t.priority||''))}${row('تاريخ البدء',esc(t.start||''))}${row('تاريخ الانتهاء',esc(t.due||''))}${t.doneReqBy?row('طلب الإنجاز',esc((byName(t.doneReqBy)||'')+' '+fmtAt(t.doneReqAt||''))):''}${t.approvedBy?row('اعتمده',esc((byName(t.approvedBy)||'')+' '+fmtAt(t.approvedAt||t.doneAt||''))):''}${row('أضافه',esc(byName(t.cby||t.by)||''))}</div>
  <h3 style="margin-top:12px">الإفادات</h3><div class="trlist">${r.length?r.slice().reverse().map(x=>`<div class="tritem"><div>${esc(x.text).replace(/\n/g,'<br>')}</div><small class="muted">${esc(byName(x.by)||'')} — ${esc(fmtAt(x.at))}</small></div>`).join(''):'<div class="muted">لا توجد إفادات</div>'}</div>`;
  $('#overlay').classList.add('show');};
function doneDays(t){const a=Date.parse((t.start||String(t.at||'').slice(0,10))+'T00:00:00'),b=Date.parse(String(t.doneAt||t.approvedAt||'').slice(0,10)+'T00:00:00');if(isNaN(a)||isNaN(b))return '';const d=Math.max(0,Math.round((b-a)/864e5));return d===0?'نفس اليوم':d===1?'يوم':d===2?'يومان':d+(d<=10?' أيام':' يوماً');}
function doneRows(){const f=doneFilter,low=x=>srchNorm(x||'');const list=data.tasks.filter(isDoneT).filter(t=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;const dd=String(t.doneAt||t.approvedAt||'').slice(0,10);
    return partyHit(t,f.party)&&(!f.q||srchHas(t.title+' '+(k?caseClientName(k)+' '+k.opponent+' '+k.code:caseClientName(t))+' '+(t.doneNote||''),f.q))&&(!f.staff||t.staffId===f.staff)&&(!f.from||dd>=f.from)&&(!f.to||dd<=f.to);})
  .sort((a,b)=>String(b.doneAt||b.approvedAt||'').localeCompare(String(a.doneAt||a.approvedAt||'')));
  return {n:list.length,html:list.map((t,i)=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;
    return `<tr><td class="tno">${i+1}</td><td class="tcl">${(k||t.clientId)?`<div>${esc(clientName(t.clientId||(k&&k.clientId)))}</div>${k&&k.opponent?`<div class="muted">ضد / ${esc(k.opponent)}</div>`:''}`:'<span class="muted">—</span>'}</td><td class="ttl">${esc(t.title||'')}</td><td class="tcno">${k?caseNo3(k):'<span class="muted">—</span>'}</td><td>${esc(staffName(t.staffId))}</td><td>${esc(t.start||'')}</td><td>${esc(String(t.doneAt||t.approvedAt||'').slice(0,10))}</td><td>${esc(doneDays(t))}</td><td class="trep"><span class="trtxt" title="${esc(t.doneNote||'')}">${esc(t.doneNote||'—')}</span></td><td>${esc(byName(t.approvedBy)||'')}</td><td class="dbtns"><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض</button>${isAdmin?`<button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button>`:''}</td></tr>`;}).join('')||empty(11)};}
function doneSection(){const r=doneRows();const di=k=>`<input class="dnf" data-k="${k}" type="${k==='q'||k==='party'?'text':'date'}" value="${esc(doneFilter[k])}" ${k==='q'||k==='party'?'placeholder="بحث"':''} style="width:100%;padding:5px 8px;font-size:13px">`;
  return `<details class="card donesec" ${doneOpen?'open':''}><summary><h2 style="display:inline">الإجراءات المنجزة (${data.tasks.filter(isDoneT).length})</h2> <span class="muted">— للعرض فقط</span></summary>
  <div class="tablewrap"><table class="ttab dtab"><thead><tr><th>م</th> <th>الموكل / الخصم</th> <th>الإجراء</th> <th>رقم القضية / الآلي</th> <th>أوكل إلى</th><th>تاريخ البدء</th><th>تاريخ الإنجاز</th><th>المدة</th><th>إفادة الإنجاز</th><th>اعتمده</th><th></th></tr>
  <tr><th></th><th>${di('party')}</th><th>${di('q')}</th><th></th><th><select class="dnf" data-k="staff" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${data.staff.map(s=>`<option value="${esc(s.id)}"${doneFilter.staff===s.id?' selected':''}>${esc(staffFull(s))}</option>`).join('')}</select></th><th class="muted" style="font-size:12px;text-align:center">أُنجز من ← إلى</th><th>${di('from')}</th><th colspan="2">${di('to')}</th><th></th><th></th></tr></thead><tbody id="doneBody">${r.html}</tbody></table></div></details>`;}
document.addEventListener('toggle',e=>{if(e.target.classList&&e.target.classList.contains('donesec'))doneOpen=e.target.open;},true);
document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('dnf'))return;doneFilter[e.target.dataset.k]=e.target.value;const b=$('#doneBody');if(b)b.innerHTML=doneRows().html;});
document.addEventListener('change',e=>{if(!e.target.classList||!e.target.classList.contains('dnf'))return;doneFilter[e.target.dataset.k]=e.target.value;const b=$('#doneBody');if(b)b.innerHTML=doneRows().html;});
function doneBanner(){if(!isAdmin)return '';const p=data.tasks.filter(isPendingT);if(!p.length)return '';
  return `<div class="tackadm" style="background:#FFFBEB;border-color:#E0B100"><b>⏳ ${p.length} ${p.length===1?'إجراء ينتظر':'إجراءات تنتظر'} اعتماد الإنجاز</b>${p.map(t=>`<div class="tackrow"><div><b>${esc(t.title||'')}</b> — ${esc(staffName(t.staffId))}<br><small class="muted">إفادة الإنجاز: ${esc(t.doneNote||'')}</small></div><div class="tackbtns"><button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض الإجراء</button><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div></div>`).join('')}</div>`;}
{const _tb=tackBanner;tackBanner=function(){let a='';try{a=_tb();}catch(e){}let b='';try{b=doneBanner();}catch(e){}return a+b;};}

// ===== منع شريط التمرير الأفقي في كل الجداول: تضييق تدريجي ثم تصغير الجدول ليتسع للعرض =====
function fitTables(){if(innerWidth<=760)return;document.querySelectorAll('.tablewrap').forEach(w=>{const t=w.querySelector(':scope>table');if(!t||!w.clientWidth)return;
  t.style.zoom='';t.classList.remove('tfit1','tfit2');
  if(w.scrollWidth<=w.clientWidth+1)return;if(!t.matches('.ttab,.ktab,.dtab')){t.classList.add('tfit1');
  if(w.scrollWidth<=w.clientWidth+1)return;t.classList.add('tfit2');}
  if(w.scrollWidth<=w.clientWidth+1)return;const z=Math.max(.5,Math.floor((w.clientWidth-2)/w.scrollWidth*100)/100);t.style.zoom=z;});}
{let ft=null;const run=()=>{clearTimeout(ft);ft=setTimeout(()=>{try{fitTables();}catch(e){}},80);};
 setTimeout(()=>{['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(run).observe(el,{childList:true,subtree:true});});run();},500);
 addEventListener('resize',run);document.addEventListener('toggle',run,true);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);}

function helloName(){const sid=(typeof myStaffId==='function')?myStaffId():'';const s=sid&&data.staff.find(x=>x.id===sid);if(s)return staffFull(s);const p=AUTH.profile||{};let n=p.name||'';if(!n||/@/.test(n))n=String(p.email||'').split('@')[0];return n;}
function paintHello(){const el=document.getElementById('hello');if(!el)return;const n=helloName();el.textContent=n?('أهلاً، '+n):'';}
ACT_H.acmenu=()=>{const m=$('#acMenu');if(m.style.display==='block'){m.style.display='none';return;}  m.style.left='0';m.style.right='auto';m.style.display='block'; const r=m.getBoundingClientRect(),W=document.documentElement.clientWidth;let dx=0; if(r.right>W-8)dx=(W-8)-r.right; if(r.left+dx<8)dx=8-r.left; m.style.left=dx+'px';};
document.addEventListener('click',e=>{const m=$('#acMenu');if(m&&!e.target.closest('#acWrap'))m.style.display='none';},true);
const views={mine:mineView,admin:adminView,home:homeView,staff:staffView,clients:clientsView,cases:casesView,hear:hearView,tasks:tasksView,acc:accView,rep:repView};
let renderQueued=false, rTimer=null;
function scheduleRender(){if(rTimer)return;rTimer=setTimeout(()=>{rTimer=null;render();},seeding?3000:300);}
function render(){
  rebuild();
  caseByCode={}; data.cases.forEach(k=>{if(k.code)caseByCode[k.code]=k;});
  document.querySelectorAll('nav [data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);if(b.dataset.tab==='acc'||b.dataset.tab==='admin'||b.dataset.tab==='staff')b.style.display=isAdmin?'':'none';});document.querySelectorAll('[data-act="lawdocs"].ldbtn,[data-act="lawdocs"].ldsheet').forEach(b=>{b.style.display='';});
  if(!isAdmin&&(tab==='acc'||tab==='admin'||tab==='staff'))tab='home';
  const active=document.activeElement; const inForm=active&&active.closest&&active.closest('#view form');
  if(inForm&&renderQueued!=='force'){renderQueued=true;return;}
  renderQueued=false;
  $('#banner').innerHTML=banner();
  $('#view').innerHTML=views[tab]();
  try{addPrintButtons($('#view'));}catch(e){}
  try{navBadges();}catch(e){}
  try{paintHello();}catch(e){}
  try{paintWelcome();}catch(e){}
  try{tryDeepLink();}catch(e){}
  resolveNames();
}
document.addEventListener('focusout',()=>{setTimeout(()=>{if(renderQueued===true&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#view form'))){render();}},50);});

async function resolveNames(){
  if(!userApi||!userApi.profiles) return;
  const ids=[...new Set([...data.tasks,...data.tx].map(x=>x.by).filter(id=>id&&!(id in names)))];
  if(!ids.length) return;
  try{const ps=await userApi.profiles(ids);let ch=false;ids.forEach(id=>{const n=(ps&&ps[id]&&ps[id].name)||'';names[id]=n;if(n)ch=true;});if(ch)render();}catch(e){}
}

document.addEventListener('click',async e=>{
  if(e.target.id==='overlay'){$('#overlay').classList.remove('show');return;}
  const t=e.target.closest('[data-tab],[data-act]');
  if(!t) return;
  if(t.dataset.tab){tab=t.dataset.tab;if(tab==='cases')caseClient='';clearTableFilters();renderQueued='force';render();try{window.scrollTo(0,0);}catch(e){}return;}
  const a=t.dataset.act;
  if(a&&ACT_H[a]){await ACT_H[a](t,e);return;}
  if(a==='del'){if(!isAdmin){flash('الحذف للمدير فقط',true);return;}
    if(t.dataset.armed){t.disabled=true;const inPanel=!!t.closest('#panel');if(await remove(t.dataset.c,t.dataset.id)){flash('تم الحذف');if(inPanel)$('#overlay').classList.remove('show');}}
    else{t.dataset.armed='1';t.textContent='تأكيد الحذف';}
    return;
  }
  if(a==='close'){$('#overlay').classList.remove('show');return;}
  if(a==='seg'){const k=t.dataset.k,v=t.dataset.v;if(k==='day')homeDay=v;if(k==='follow')homeFollow=v;if(k==='tasks')homeTasks=v;if(k==='ap')homeAp=v;renderQueued='force';render();return;}
  if(a==='k-ap'){homeAp='all';renderQueued='force';render();homeJump('homeApCard');return;}
  if(a&&a.startsWith('f-')){homeFollow=a.slice(2);renderQueued='force';render();homeJump('homeFollowCard');return;}
  if(a==='t-open'){homeTasks='open';renderQueued='force';render();homeJump('homeTasksCard');return;}
  if(a==='hear'){showHear(t.dataset.code);return;}
  if(a==='editclient'){editClient(t.dataset.id);return;}
  if(a==='newstaff'){editStaff('');return;}
  if(a==='newclient'){editClient('');return;}
  if(a==='ckind'){showClientKind(t.dataset.v);return;}
  if(a==='poa'){showPoa(t.dataset.id);return;}
  if(a==='poadel'){if(!isAdmin){flash('الحذف للمدير فقط',true);return;}if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}const c=clientMap[t.dataset.id];const item=(c.poa||[])[Number(t.dataset.i)];const res=await withLock('clients',async()=>{const cur=await getFresh('clients',c.id,live.clients[c.id]||c);const ix=(cur.poa||[]).findIndex(x=>sameItem(x,item));if(ix<0)return 'gone';window.__poaDelFile=cur.poa[ix]&&cur.poa[ix].file;cur.poa.splice(ix,1);return saveClient(c.id,Object.assign(cur,{by:myId||'',at:kwNow()}));});if(res==='gone'){flash('تغيّرت البيانات، أعد المحاولة',true);showPoa(c.id);return;}if(res){if(window.__poaDelFile)storageDel(window.__poaDelFile);window.__poaDelFile=null;setTimeout(()=>showPoa(c.id),400);}else window.__poaDelFile=null;return;}
  if(a==='addcasefor'){saveBack();clearTableFilters();clearTopSearch();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';renderQueued='force';render();window.scrollTo(0,0);return;}
  if(a==='editstaff'){editStaff(t.dataset.id);return;}
  if(a==='stab'){showStaffTab(t.dataset.v);return;}
  if(a==='lrowadd'){const key=t.dataset.list;const L=LISTS.find(l=>l[0]===key);const w=document.querySelector('#panel [data-list="'+key+'"]');w.insertAdjacentHTML('beforeend',listRows(key,L[2],[{}]));return;}
  if(a==='lrowdel'){t.closest('.lrow').remove();return;}
  if(a==='showcases'){saveBack();clearTableFilters();clearTopSearch();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';renderQueued='force';render();return;}
  if(a==='allcases'){caseClient='';renderQueued='force';render();return;}
  if(a==='toggle'){const x=data.tasks.find(x=>x.id===t.dataset.id);if(x){t.disabled=true;await write('tasks',x.id,Object.assign({},x,{status:x.status==='منجز'?'مفتوح':'منجز',doneAt:x.status==='منجز'?'':kwNow()}));}return;}
  if(a==='skipmig'){try{localStorage.setItem(MIGRATED_KEY,'skip');}catch(e){}renderQueued='force';render();return;}
  if(a==='migrate'){t.disabled=true;await migrate();return;}
  if(a==='seed'){t.disabled=true;await seed();return;}
  if(a==='copy'){
    const txt=$('#summary').textContent;
    (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>flash('تم نسخ الملخص'),()=>flash('تعذر النسخ، انسخ النص يدوياً',true));
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#overlay').classList.remove('show');});

document.addEventListener('submit',async e=>{
  const f=e.target.closest('form[data-form]');
  if(!f) return;
  e.preventDefault();
  const kind=f.dataset.form;
  const v=Object.fromEntries(new FormData(f).entries());
  if('d_no_n' in v){const n=String(v.d_no_n||'').replace(/\D/g,''),y=String(v.d_no_y||'').trim();if(n){const cy=Number(today().slice(0,4));if(!/^\d{4}$/.test(y)||Number(y)<1990||Number(y)>cy+1){flash('اكتب سنة القضية بأربعة أرقام من 1990 إلى '+(cy+1),true);return;}v.d_no=n+'-'+y;}else v.d_no='';delete v.d_no_n;delete v.d_no_y;}
  const meta={by:myId||'',at:kwNow()};
  let ok=false;
  const btn=f.querySelector('button[type=submit]'); if(btn) btn.disabled=true;
  if(FORM_H[kind]){try{await FORM_H[kind](f,v,meta,btn);}catch(err){flash('حدث خطأ أثناء الحفظ',true);}finally{if(btn)btn.disabled=false;}return;}
  if(kind==='staffdetail'){
    const id=f.dataset.id||uid(); const prev=data.staff.find(x=>x.id===id)||{};
    const obj=Object.assign({},prev,v,{id});
    LISTS.forEach(([key,,fields])=>{obj[key]=[...f.querySelectorAll('[data-list="'+key+'"] .lrow')].map(r=>{const o={};fields.forEach(([n])=>{o[n]=r.querySelector('[data-f="'+n+'"]').value.trim();});return o;}).filter(o=>Object.values(o).some(Boolean));});
    obj.name=staffFull(obj); if(!obj.status) obj.status='نشط';
    if(!prev.code) obj.code=await finalNo('staff','EMP-',obj.code===nextStaffCode()?'':obj.code,Math.max(999,maxNum(data.staff,x=>x.code)));
    if(data.staff.some(x=>x.id!==id&&x.code===obj.code)){flash('كود الموظف مستخدم لفرد آخر',true);if(btn)btn.disabled=false;return;}
    Object.assign(obj,meta);
    const PRIV=['civil','birth','visaDate','gender','marital','blood','passport','passType','visa','nationality','religion','residency','mosal','area','block','street','house','homeCountry','emergency','docs','bank','contacts','family'];
    const pub={},priv={id};Object.keys(obj).forEach(k=>{if(PRIV.includes(k))priv[k]=obj[k];else pub[k]=obj[k];});
    ok=await write('staff',id,pub);
    if(ok) ok=await write('staffPrivate',id,priv);
    if(ok){$('#overlay').classList.remove('show');flash('تم الحفظ');renderQueued='force';render();}
    if(btn) btn.disabled=false; return;
  }
  if(kind==='clientdetail'){
    const id=f.dataset.id||uid(); const prev=live.clients[id]||clientMap[id]||{};
    const obj=Object.assign({},prev,v,{id});
    if(clientKind==='co'){obj.ctype=(prev.ctype==='جهة حكومية')?'جهة حكومية':'شركة';obj.name=(v.coName||'').trim();}
    else{obj.ctype='فرد';obj.name=[v.fn1,v.fn2,v.fn3,v.fn4,v.fam].map(x=>(x||'').trim()).filter(Boolean).join(' ');}
    if(!obj.name){flash('اكتب اسم الموكل',true);if(btn)btn.disabled=false;return;}
    if(!prev.code) obj.code=await finalNo('client','CLI-',f.dataset.code===nextClientCode()?'':f.dataset.code,Math.max(999,maxNum(data.clients,c=>clientCode(c))));
    Object.assign(obj,meta);
    const base=CLIENT_BASE[id];
    if(base&&live.clients[id]){ok=await withLock('clients',async()=>{const cur=await getFresh('clients',id,live.clients[id]);const same=(a,b)=>JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b);Object.keys(obj).forEach(k=>{if(!same(obj[k],base[k]))cur[k]=obj[k];});Object.assign(cur,meta,{id});return saveClient(id,cur);});if(ok)CLIENT_BASE[id]=null;}
    else ok=await saveClient(id,obj);
    if(ok){$('#overlay').classList.remove('show');flash('تم الحفظ');renderQueued='force';render();}
    if(btn) btn.disabled=false; return;
  }
  if(kind==='poa'){
    const id=f.dataset.id; const c=clientMap[id];
    ok=await withLock('clients',async()=>{const cur=await getFresh('clients',id,live.clients[id]||c);
    cur.poa=(cur.poa||[]).concat([{no:v.no.trim(),doc:v.doc,date:v.date,expiry:v.expiry,type:v.type,cancel:v.cancel,status:v.status,notes:v.notes,file:v.filePath||'',fileName:v.fileName||'',fileType:v.fileType||''}]);
    return saveClient(id,Object.assign(cur,meta));});
    if(btn) btn.disabled=false; if(ok){flash('تمت إضافة التوكيل');setTimeout(()=>showPoa(id),400);} return;
  }
  const id=uid();
  if(btn) btn.disabled=false;
  if(ok){f.reset();flash('تمت الإضافة');renderQueued='force';if(document.activeElement)document.activeElement.blur();render();}
});

async function migrate(){flash('لا توجد بيانات للنقل',true);}

let qTimer;
document.addEventListener('input',e=>{
  if(e.target.id==='q'){const v=e.target.value;clearTimeout(window.__gsT);window.__gsT=setTimeout(()=>renderSearch(v),(v.trim().length<2||e.target.__jump)?0:180);clearTimeout(qTimer);if(!v.trim()&&q){qTimer=setTimeout(()=>{q='';renderQueued='force';render();},0);}}
});

renderQueued='force'; render();
hearLoaded=true;

(async()=>{
  try{
    if(!window.claude||!window.claude.use){dbState='none';render();return;}
    userApi=await window.claude.use('user');
    if(userApi){try{myId=await userApi.id();}catch(e){} try{isOwner=!!(await userApi.isOwner());}catch(e){} try{isAdmin=isOwner||!!(await userApi.canEdit());}catch(e){isAdmin=isOwner;} try{const w=await userApi.can('data.write'); if(w===false) canWrite=false;}catch(e){}}
    db=await window.claude.use('db');
    if(!db){dbState='none';render();return;}
    const timer=setTimeout(()=>{if(dbState==='loading'){dbState='slow';render();}},10000);
    let pending=new Set(COLS);
    COLS.forEach(col=>{
      db.collection(col).onSnapshot(snap=>{
        const m={}; snap.docs.forEach(d=>{const x=d.data(); if(x) m[d.id]=Object.assign({},x,{id:d.id});});
        live[col]=m;
        if(!snap.metadata.fromCache){pending.delete(col); if(!pending.size){clearTimeout(timer); dbState='ok';}}
        scheduleRender();
      },err=>{clearTimeout(timer); dbState='none'; render();});
    });
  }catch(e){dbState='none';render();}
})();

function degRoles(k,d){k=k||{};if(d===undefined)d=degsNewest(HEAR[k.code]||[])[0];const i=(d&&d.info)||{};
  let o=String(i.oppRole||'').trim(),c=String(i.clientRole||'').trim();
  if(!o&&!c)o=String(k.role||'').trim();else if(!o)o=OPP_ROLE[c]||'';
  if(!c)c=OPP_ROLE[o]||'';return {c,o};}
function crTxt(k,d){const r=k&&k.code?degRoles(k,d).c:(k&&k.role?OPP_ROLE[k.role]:'');return r?' ('+r+')':'';}
function crTag(o,d){try{let k=o;if(!(o&&o.role!==undefined&&o.code))k=o&&o.caseId?data.cases.find(x=>x.id===o.caseId):(o&&o.caseCode?caseOfCode(o.caseCode):null);if(!k)return '';const R=degRoles(k,d);return (R.c?' <span class="muted crole">('+esc(R.c)+')</span>':'')+(k.opponent?' <span class="oppn">الخصم: '+esc(k.opponent)+(R.o?' <span class="muted">('+esc(R.o)+')</span>':'')+'</span>':'');}catch(e){return '';}}

(function(){try{
 const F='input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),select,textarea,[contenteditable="true"]';
 const isF=e=>!!(e&&e.matches&&e.matches(F));
 const drop=()=>{try{const a=document.activeElement;if(isF(a))a.blur();}catch(e){}};
 window.dropFocus=drop;
 const touch=()=>{try{return matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:700px)').matches;}catch(e){return false;}};
 let lastUser=0;
 ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,()=>{lastUser=Date.now();},true));
 // a field may take focus only right after the user touches or types
 document.addEventListener('focusin',e=>{if(!touch()||!isF(e.target))return;if(Date.now()-lastUser>1500)setTimeout(()=>{if(document.activeElement===e.target&&Date.now()-lastUser>1500)e.target.blur();},0);},true);
 // tapping anything that is not a field closes the keyboard and the bar, like a native app
 document.addEventListener('click',e=>{if(!touch())return;const t=e.target;if(t&&t.closest&&t.closest('input,select,textarea,label,[contenteditable="true"],.csbox,.gs-box,.dtwrap,.cswrap'))return;setTimeout(()=>{const a=document.activeElement;if(isF(a))a.blur();},0);});
 // a field that was hidden or removed must not keep the bar
 setInterval(()=>{const a=document.activeElement;if(isF(a)&&(!a.isConnected||!a.getClientRects().length))a.blur();},700);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&touch())drop();});
 window.addEventListener('pageshow',()=>{if(touch())drop();});
}catch(e){}})();

(function(){try{
 const SEL='input.sf,input.cf,input.kf,input.tkf,input.dnf[type=text],#finClientQ,#auditQ';
 const N=x=>{try{if(typeof normAr==='function')return normAr(String(x||''));}catch(e){}return String(x||'').toLowerCase();};
 const esc2=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let box=null,cur=null,items=[],hi=-1,busy=false,tm=0;
 function ensure(){if(box)return box;box=document.createElement('div');box.className='sgbox';box.setAttribute('role','listbox');box.style.display='none';document.body.appendChild(box);
  box.addEventListener('pointerdown',e=>{e.preventDefault();});box.addEventListener('mousedown',e=>{e.preventDefault();});
  box.addEventListener('click',e=>{const b=e.target.closest('.sgi');if(!b)return;e.preventDefault();pick(items[Number(b.dataset.i)]);});return box;}
 function hide(){if(box)box.style.display='none';items=[];hi=-1;}
 function clean(t){t=String(t||'').replace(/\([^)]*\)/g,' ').replace(/^\s*[^:\d]{1,14}:\s*/,'').replace(/\s+/g,' ').trim();return t.length>=2&&/[\p{L}\p{N}]/u.test(t)?t:'';}
 function pieces(cell,out){let run='';const flush=()=>{const c=clean(run);if(c)out.push(c);run='';};
  cell.childNodes.forEach(n=>{if(n.nodeType===3){run+=n.textContent;}else if(n.nodeType===1){if(n.tagName==='BR'){flush();return;}if(n.tagName==='BUTTON'||n.tagName==='SELECT'||n.tagName==='INPUT'||n.classList.contains('tack'))return;
   if(n.tagName==='SPAN'&&/^\s*\(/.test(n.textContent)){return;}
   if(n.tagName==='SPAN'&&/:\s*$/.test(n.textContent)){return;}
   if(n.children.length&&n.tagName!=='B'){flush();pieces(n,out);}else if(/^(B|SPAN|A|STRONG|EM|I|BDI)$/.test(n.tagName)){run+=' '+n.textContent+' ';}else{flush();const c=clean(n.textContent);if(c)out.push(c);}}});flush();}
 function source(inp){const out=[];const th=inp.closest('th,td');const tb=inp.closest('table');
  if(th&&tb&&tb.tHead&&tb.tHead.contains(th)){const i=[...th.parentNode.children].indexOf(th);
   [...tb.tBodies].forEach(b=>{const rs=b.rows;for(let r=0;r<rs.length&&r<1500;r++){const c=rs[r].cells[i];if(c&&!(c.colSpan>1))pieces(c,out);}});return out;}
  const card=inp.closest('.card')||document.getElementById('view');const t=card&&card.querySelector('table');
  if(t)[...t.tBodies].forEach(b=>{const rs=b.rows;for(let r=0;r<rs.length&&r<1500;r++)[...rs[r].cells].forEach(c=>{if(!(c.colSpan>1))pieces(c,out);});});
  return out;}
 let lifted=false;
 function place(){if(!box||!cur||!cur.isConnected){hide();return;}let r=cur.getBoundingClientRect();if(!r.width){hide();return;}
  const vv=window.visualViewport;const vTop=vv?vv.offsetTop:0;const vBot=vv?vv.offsetTop+vv.height:innerHeight;const vw=document.documentElement.clientWidth;
  // the list always opens UNDER the field: when the keyboard leaves little room, the page moves up once so the field sits near the top
  if(vBot-r.bottom<200&&!lifted){lifted=true;window.scrollBy(0,r.top-vTop-110);r=cur.getBoundingClientRect();}
  const w=Math.min(vw-16,Math.max(r.width,240));const left=Math.min(Math.max(8,r.right-w),vw-w-8);
  box.style.width=w+'px';box.style.left=(left+window.scrollX)+'px';box.style.top=(r.bottom+window.scrollY+4)+'px';box.style.bottom='';
  box.style.maxHeight=Math.max(140,Math.min(300,vBot-r.bottom-12))+'px';}
 function show(inp){cur=inp;const q=N(inp.value).trim();if(q.length<1){hide();return;}
  const seen=new Set(),a=[],b=[];for(const p of source(inp)){const k=N(p);if(seen.has(k)||!srchHasN(k,q)||k===q)continue;seen.add(k);(k.startsWith(q)||k.includes(' '+q)?a:b).push(p);if(a.length>=12)break;}
  items=a.concat(b).slice(0,10);hi=-1;if(!items.length){hide();return;}ensure();
  box.innerHTML=items.map((t,i)=>`<button type="button" class="sgi" data-i="${i}">${esc2(t)}</button>`).join('');box.style.display='block';place();}
 function pick(v){if(!cur||v==null)return;const inp=cur;busy=true;inp.value=v;try{const ev=new Event('input',{bubbles:true});ev.__deb=true;inp.dispatchEvent(ev);}catch(e){}busy=false;hide();
  setTimeout(()=>{const x=inp.id?document.getElementById(inp.id):inp;try{(x||inp).blur();}catch(e){}},inp.id==='auditQ'?380:0);}
 document.addEventListener('input',e=>{const t=e.target;if(busy||!t.matches||!t.matches(SEL))return;clearTimeout(tm);const id=t.id;
  tm=setTimeout(()=>{const x=id?document.getElementById(id):t;if(x&&x.isConnected&&document.activeElement===x)show(x);else hide();},id==='auditQ'?380:60);});
 document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches(SEL))lifted=false;if(e.target.matches&&e.target.matches(SEL)&&e.target.value.trim())setTimeout(()=>{if(document.activeElement===e.target)show(e.target);},60);});
 document.addEventListener('focusout',e=>{if(e.target===cur)setTimeout(()=>{if(document.activeElement!==cur)hide();},150);});
 document.addEventListener('keydown',e=>{if(!box||box.style.display==='none'||e.target!==cur)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hi=Math.max(0,Math.min(items.length-1,hi+(e.key==='ArrowDown'?1:-1)));[...box.children].forEach((c,i)=>c.classList.toggle('on',i===hi));const el=box.children[hi];el&&el.scrollIntoView({block:'nearest'});}
  else if(e.key==='Enter'&&hi>=0){e.preventDefault();pick(items[hi]);}else if(e.key==='Escape'){hide();}},true);
 window.addEventListener('scroll',()=>{if(box&&box.style.display!=='none')place();},true);window.addEventListener('resize',()=>{if(box&&box.style.display!=='none')place();});
 if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(box&&box.style.display!=='none')place();});
}catch(e){}})();

(function(){try{
 // the list under the top search applies on Enter or when leaving the field, never while typing
 const applyQ=el=>{const v=el.value.trim().toLowerCase();if(v===q)return;q=v;clearTableFilters();renderQueued='force';render();};
 document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='q'&&e.key==='Enter'&&!e.isComposing){applyQ(e.target);}});
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='q')applyQ(e.target);});
 document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='q')GS_IDX=null;});
 // table filters: the letter shows at once, the table is filtered after a short pause in typing
 const FSEL='input.sf,input.cf,input.kf,input.tkf,input.dnf[type=text],#finClientQ,#pickQ,#pickC,#auditQ';
 window.addEventListener('input',e=>{const t=e.target;if(e.__deb||!t||!t.matches||!t.matches(FSEL))return;e.stopImmediatePropagation();clearTimeout(t.__dt);
  t.__dt=setTimeout(()=>{if(!t.isConnected)return;const ev=new Event('input',{bubbles:true});ev.__deb=true;t.dispatchEvent(ev);},(!t.value||t.__jump)?0:(t.id==='pickQ'||t.id==='pickC')?150:t.id==='auditQ'?200:230);},true);
}catch(e){}})();

(function(){try{
 const NEED=new Set(['cases','clients','rep','admin','acc','staff']);
 const done=()=>{try{GS_IDX=null;rebuild();renderQueued='force';render();}catch(e){}};
 const go=()=>{try{if(!DEG_FULL)ensureAllDeg().then(done).catch(()=>{});}catch(e){}};
 document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-tab]');if(b&&NEED.has(b.dataset.tab))go();},true);
 document.addEventListener('focusin',e=>{const t=e.target;if(t&&(t.id==='q'||(t.matches&&t.matches('input.sf,input.cf,input.kf,#pickQ,#pickC,#finClientQ'))))go();});
 const needHear=t=>{const c=t&&t.dataset&&t.dataset.code;if(!c)return false;const k=caseOfCode(c);return !HEAR[c]||!k||k.status==='منتهية';};
 ['opencase','showcases','editclient','addcasefor','analytics','backup','hear','poa'].forEach(n=>{const f=ACT_H[n];if(!f)return;ACT_H[n]=async function(t){if(!DEG_FULL&&(n!=='hear'||needHear(t))){flash('جارٍ تحميل القضايا المنتهية...');try{await ensureAllDeg();rebuild();GS_IDX=null;}catch(e){}}return f.apply(this,arguments);};});
 (function chk(){if(DEG_FULL)return;if(appStarted&&typeof tab!=='undefined'&&NEED.has(tab))go();setTimeout(chk,1500);})();
}catch(e){}})();
// ===== إضافة إجراء بالصوت (الهاتف فقط) =====
// يقول المستخدم الإجراء بجملة واحدة بإملاء لوحة المفاتيح، فيفهمها التطبيق محلياً (بلا أي خدمة خارجية)
// ويملأ خانات «إضافة إجراء». لا يُحفظ شيء إلا بضغط «حفظ».
// الجزء الأول (vtParse وما قبله) دالة صافية تُختبر بـ node source/tests/voice_task_test.js
const VT=(function(){
const norm=s=>srchNorm(String(s==null?'':s));
const NUMW={'واحد':1,'واحده':1,'اثنين':2,'اثنان':2,'اثنتين':2,'ثلاث':3,'ثلاثه':3,'اربع':4,'اربعه':4,'خمس':5,'خمسه':5,'ست':6,'سته':6,'سبع':7,'سبعه':7,'ثمان':8,'ثماني':8,'ثمانيه':8,'تسع':9,'تسعه':9,'عشر':10,'عشره':10,'عشرين':20,'ثلاثين':30};
const MONTHS={'يناير':1,'فبراير':2,'مارس':3,'ابريل':4,'مايو':5,'يونيو':6,'يوليو':7,'اغسطس':8,'سبتمبر':9,'اكتوبر':10,'نوفمبر':11,'ديسمبر':12,'شباط':2,'اذار':3,'نيسان':4,'ايار':5,'حزيران':6,'تموز':7,'ايلول':9};
const WDAYS={'الاحد':0,'احد':0,'الاثنين':1,'اثنين':1,'الثلاثاء':2,'ثلاثاء':2,'الاربعاء':3,'اربعاء':3,'الخميس':4,'خميس':4,'الجمعه':5,'جمعه':5,'السبت':6,'سبت':6};
const WD_AR=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const NEXTW=new Set(['القادم','القادمه','الجاي','الجايه','المقبل','المقبله','الياي','الجاي']);
const set=a=>new Set(a);
// كلمات تبدأ بها أجزاء الجملة
const T_CLIENT=set(['قضيه','القضيه','بقضيه','لقضيه','قضيه','دعوي','الدعوي','بدعوي','لدعوي','الموكل','الموكله','للموكل','للموكله','موكل','موكله','لموكل','لموكله','لصالح','موكلنا','موكلتنا','الموكلين']);
const T_STAFF=set(['اوكله','اوكلها','اوكلوه','اوكلوها','اوكل','اوكلت','وكل','وكله','وكلها','اسنده','اسندها','اسند','كلف','كلفه','كلفها','المكلف','المكلفه','يتابعه','يتابعها','يتولاه','يتولاها','يقوم','الي','لدي','للاستاذ','للاستاذه','للموظف']);
const T_DUE=set(['ينتهي','تنتهي','الانتهاء','انتهاء','انتهاوه','موعده','موعدها','موعد','قبل','حتي','لغايه','غايه','خلال','اخر','نهايه','بحد','يسلم','تسلم','تسليمه']);
const T_START=set(['يبدا','يبدء','تبدا','تبدء','البدء','البدايه','بدايه','ابتداء','من']);
const T_OPP=set(['ضد','بمواجهه']);
const FILL_NAME=set(['ل','لل','الي','الاستاذ','الاستاذه','استاذ','استاذه','للاستاذ','للاستاذه','ا','الموظف','للموظف','الموظفه','المحامي','للمحامي','المحاميه','للمحاميه','السيد','السيده','المواطن','المواطنه','الدكتور','الدكتوره','د','رقم','الموكل','الموكله','للموكل','للموكله','موكلنا','موكلتنا','به','بها','العمل','عليه','عليها','الشيخ','الشيخه','شركه','الشركه','مع','في']);
const FILL_DATE=set(['من','اعتبارا','ابتداء','يوم','في','بتاريخ','تاريخ','ب','علي','الي','يكون','هو','وهو','وهي','بعد','ل']);
const LEAD=set(['اضف','اضافه','ضيف','سجل','اكتب','اجراء','الاجراء','اجرا','جديد','جديده','اريد','ابغي','ابي','نبي','نريد','عمل','اعمل','اعمل','لو','سمحت','الرجاء','رجاء','من','فضلك','و']);
const TRAIL=set(['في','و','عن','ل','الي','مع','بخصوص','علي','من','ثم','و','هو','وهو','وهي','يكون','بتاريخ','تاريخ','يوم','الاجراء','اجراء','الاهميه','اهميه','اهميته','اهميتها','بدرجه','الحاله','حالته','حالتها','وحالته','و','الذي','التي']);
const P_FILL=set(['الاهميه','اهميه','اهميته','اهميتها','الاولويه','اولويه','بدرجه','درجه','اهميه','وهو','وهي','واهميته','واهميتها']);
const pad=n=>String(n).padStart(2,'0');
const isoOf=(y,m,d)=>{const dt=new Date(Date.UTC(y,m-1,d));if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==m-1||dt.getUTCDate()!==d)return null;return y+'-'+pad(m)+'-'+pad(d);};
const parts=iso=>iso.split('-').map(Number);
const addDays=(iso,n)=>{const [y,m,d]=parts(iso);const dt=new Date(Date.UTC(y,m-1,d+n));return dt.toISOString().slice(0,10);};
const addMonths=(iso,n)=>{const [y,m,d]=parts(iso);const t=new Date(Date.UTC(y,m-1+n,1));const last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();return t.getUTCFullYear()+'-'+pad(t.getUTCMonth()+1)+'-'+pad(Math.min(d,last));};
const wdayOf=iso=>{const [y,m,d]=parts(iso);return new Date(Date.UTC(y,m-1,d)).getUTCDay();};
const nextW=(iso,w,allowToday)=>{let k=(w-wdayOf(iso)+7)%7;if(k===0&&!allowToday)k=7;return addDays(iso,k);};
const strip=n=>n.replace(/^و(?=..)/,'');            // «وينتهي» ← «ينتهي»
const numOf=n=>{if(/^\d+$/.test(n))return +n;if(NUMW[n]!=null)return NUMW[n];return null;};

// تحويل الجملة إلى كلمات (الأصل + الموحّد)
function tokenize(raw){
  let s=String(raw==null?'':raw);try{s=s.normalize('NFKC');}catch(e){}try{s=s.replace(/\p{Cf}/gu,'');}catch(e){}
  s=s.replace(/[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFFC]/g,'').replace(/[\u00A0\u2000-\u200A\u202F\u3000]/g,' ').replace(/\u0640/g,'');
  s=s.replace(/([\u0660-\u0669\d])\s*([\/\-\.])\s*(?=[\u0660-\u0669\d])/g,'$1$2');   // 15 / 1 / 2027 ← 15/1/2027
  s=s.replace(/(^|\s)لـ\s*/g,'$1ل ');
  const out=[];let br=false;
  s.split(/(\s+|[،,؛;!؟?:«»"()\[\]]+|\.(?=\s|$))/).forEach(w=>{
    if(w==null)return;if(/^\s*$/.test(w)){return;}
    if(/^[،,؛;!؟?:«»"()\[\]\.]+$/.test(w)){br=true;return;}
    let n=norm(w).replace(/[^\u0600-\u06FFa-z0-9\/\-\.]/g,'').replace(/^[\.\-\/]+|[\.\-\/]+$/g,'');
    if(!n){if(/[+&]/.test(w))out.push({o:w.trim(),n:'+',br});return;}
    out.push({o:w,n,br});br=false;});
  // «عبد الله» ← «عبدالله»، «أبو نار» ← «أبونار»
  for(let i=0;i<out.length-1;i++){const a=out[i],b=out[i+1];
    if(!b.br&&((a.n==='عبد'&&/^ال/.test(b.n))||((a.n==='ابو'||a.n==='بو'||a.n==='ابن'||a.n==='بن')&&b.n.length>1&&!T_STAFF.has(b.n)))){a.o=a.o+' '+b.o;a.n=a.n+b.n;out.splice(i+1,1);}}
  return out;
}
const nameToks=s=>tokenize(String(s||'').replace(/(^|\s)[اأإ]\s*\.\s*/g,' ').replace(/(^|\s)(الأستاذة?|الاستاذة?|المحامية?|د\.)\s+/g,' ')).map(t=>t.n).filter(Boolean);
const deAl=x=>x.replace(/^ال(?=..)/,'');
function tokEq(t,n){if(t===n)return true;if(t.length<2||n.length<2)return false;
  if(deAl(t)===deAl(n))return true;
  if(t==='ل'+n||t==='لل'+deAl(n)||t==='و'+n||t==='ب'+n||t==='ول'+n)return true;
  return false;}
// أفضل تطابق اسم يبدأ عند الموضع i
function bestPeople(toks,i,people){
  let best=0,cands=[];
  for(const p of people){const pt=p.toks;if(!pt.length)continue;
    let j=0,k=i,first=-1,last=-1;
    while(k<toks.length&&!(k>i&&toks[k].br)){let f=-1;for(let q=j;q<pt.length;q++){if(tokEq(toks[k].n,pt[q])){f=q;break;}}if(f<0)break;if(first<0)first=f;last=f;j=f+1;k++;}
    const m=k-i;if(!m)continue;
    const sc=m*10+(first===0?3:0)+(last===pt.length-1?2:0)+(m===pt.length?2:0);
    if(sc>best){best=sc;cands=[{p,m}];}else if(sc===best)cands.push({p,m});}
  return {score:best,m:cands.length?cands[0].m:0,cands:cands.map(c=>c.p)};
}
// قراءة تاريخ من الكلمات بدءاً من i. bare=قبول «أسبوع» وحدها (بعد «خلال»/«ينتهي»)
function parseDate(toks,i,today,bare,numericOk){
  const N=k=>(toks[k]&&!(k>i&&toks[k].br))?strip(toks[k].n):null;
  let k=i;while(N(k)&&FILL_DATE.has(N(k))&&N(k)!=='بعد')k++;
  const s=k;const a=N(k),b=N(k+1),c=N(k+2),d=N(k+3);if(!a)return null;
  const r=(iso,used)=>iso?{iso,n:used-i}:null;
  if(a==='اليوم'||a==='النهارده'||a==='الحين')return r(today,k+1);
  if(['غدا','بكره','بكرا','باكر','الغد','باجر','غد'].includes(a))return r(addDays(today,1),k+1);
  if(a==='بعد'){
    if(['غد','غدا','بكره','بكرا','باكر','باجر'].includes(b))return r(addDays(today,2),k+2);
    const u=unit(k+1);if(u)return r(u.iso,u.end);
    return null;}
  if(a==='نهايه'||a==='اخر'){if(b==='الاسبوع')return r(nextW(today,4,true),k+2);if(b==='الشهر'){const [y,m]=parts(today);return r(isoOf(y,m,new Date(Date.UTC(y,m,0)).getUTCDate()),k+2);}}
  if(a==='الاسبوع'&&NEXTW.has(b))return r(addDays(today,7),k+2);
  if(a==='الشهر'&&NEXTW.has(b))return r(addMonths(today,1),k+2);
  if(WDAYS[a]!=null){let e=k+1;if(NEXTW.has(b))e++;return r(nextW(today,WDAYS[a],false),e);}
  if(bare){const u=unit(k);if(u)return r(u.iso,u.end);}
  // تاريخ بالأرقام
  let m;
  if((m=/^(\d{1,2})[\/\-\.](\d{1,2})(?:[\/\-\.](\d{2}|\d{4}))?$/.exec(a))){if(!numericOk)return null;
    let y=m[3]?+m[3]:null;if(y!=null&&y<100)y+=2000;const dd=+m[1],mm=+m[2];
    if(y==null){y=+today.slice(0,4);let iso=isoOf(y,mm,dd);if(iso&&iso<today)iso=isoOf(y+1,mm,dd);return r(iso,k+1);}
    return r(isoOf(y,mm,dd),k+1);}
  if(/^\d{1,2}$/.test(a)){const dd=+a;let mm=null,e=k+1;
    if(MONTHS[b]){mm=MONTHS[b];e=k+2;}else if((b==='شهر'||b==='الشهر')&&/^\d{1,2}$/.test(c||'')){mm=+c;e=k+3;}
    if(mm){let y=null;const yy=N(e);if(yy&&/^\d{4}$/.test(yy)){y=+yy;e++;}
      if(y==null){y=+today.slice(0,4);let iso=isoOf(y,mm,dd);if(iso&&iso<today)iso=isoOf(y+1,mm,dd);return r(iso,e);}return r(isoOf(y,mm,dd),e);}
    if(s>i&&toks[s-1]&&strip(toks[s-1].n)==='يوم'&&dd>=1&&dd<=31){const [y,mo]=parts(today);let iso=isoOf(y,mo,dd);if(!iso||iso<today)iso=isoOf(...parts(addMonths(today.slice(0,8)+'01',1)).slice(0,2),dd);return r(iso,k+1);}
  }
  return null;
  function unit(j){const x=N(j),y=N(j+1);
    if(['يوم','يوما'].includes(x))return {iso:addDays(today,1),end:j+1};
    if(['يومين','يومان'].includes(x))return {iso:addDays(today,2),end:j+1};
    if(['اسبوع','اسبوعا','جمعه'].includes(x)&&!WDAYS[x+'x'])return {iso:addDays(today,7),end:j+1};
    if(['اسبوعين','اسبوعان'].includes(x))return {iso:addDays(today,14),end:j+1};
    if(['شهر','شهرا'].includes(x))return {iso:addMonths(today,1),end:j+1};
    if(['شهرين','شهران'].includes(x))return {iso:addMonths(today,2),end:j+1};
    const n=x!=null?numOf(x):null;
    if(n){if(['ايام','يوم','يوما'].includes(y))return {iso:addDays(today,n),end:j+2};
      if(['اسابيع','اسبوع','اسبوعا'].includes(y))return {iso:addDays(today,7*n),end:j+2};
      if(['اشهر','شهور','شهر','شهرا'].includes(y))return {iso:addMonths(today,n),end:j+2};}
    return null;}
}
// رقم قضية / رقم آلي / كود داخل الكلمات
function caseRefs(toks){const refs=[];
  for(let i=0;i<toks.length;i++){const n=toks[i].n;let m;
    if((m=/^(\d{3,6})[\/\-](\d{4})$/.exec(n)))refs.push({no:+m[1],y:+m[2],i,len:1});
    else if((m=/^(\d{4})[\/\-](\d{1,2})$/.exec(n)))refs.push({code:n.replace('/','-'),i,len:1});
    else if(/^\d{9}$/.test(n))refs.push({auto:n,i,len:1});
    else if(/^\d{3,6}$/.test(n)){const nx=toks[i+1]&&toks[i+1].n,nx2=toks[i+2]&&toks[i+2].n;
      if((nx==='لسنه'||nx==='سنه'||nx==='لعام'||nx==='عام')&&/^\d{4}$/.test(nx2||''))refs.push({no:+n,y:+nx2,i,len:3});
      else if(/^\d{4}$/.test(nx||'')&&+nx>=1990&&+nx<=2100)refs.push({no:+n,y:+nx,i,len:2});
      else refs.push({no:+n,i,len:1});}}
  return refs;}

// ===== الدالة الرئيسية =====
// ctx: {today, staff:[{id,label,toks}], clients:[{id,label,toks,active}], cases:[{id,clientIds,opponent,oppToks,active,nos:[{no,y,auto}],code}], courts:[{name,n}], inCase}
function vtParse(raw,ctx){
  const toks=tokenize(raw);const used=new Array(toks.length).fill(false);
  const R={title:'',staff:null,staffCands:[],client:null,clientCands:[],kase:null,caseCands:[],start:null,due:null,priority:null,status:null,court:null,notes:[]};
  if(!toks.length)return R;
  const N=i=>strip(toks[i].n);
  // (1) الأهمية والحالة في أي موضع
  for(let i=0;i<toks.length;i++){if(used[i])continue;const a=N(i),b=toks[i+1]?N(i+1):'';
    let p=null,len=1;
    if(a==='غير'&&(b==='مهم'||b==='مهمه'||b==='عاجل'||b==='مستعجل')){p='عادي';len=2;}
    else if((a==='مهم'||a==='مهمه')&&(b==='جدا'||b==='للغايه')){p='عاجل';len=2;}
    else if(['عاجل','عاجله','مستعجل','مستعجله','فوري','فورا','طارئ','طاريء','ضروري'].includes(a)){p='عاجل';if(b==='جدا')len=2;}
    else if(a==='مهم'||a==='مهمه')p='مهم';
    else if(a==='عادي'||a==='عاديه')p='عادي';
    if(p){R.priority=p;for(let q=i;q<i+len;q++)used[q]=true;let q=i-1;while(q>=0&&!used[q]&&P_FILL.has(N(q))){used[q]=true;q--;}continue;}
    let st=null;
    if(a==='لم'&&(b==='يبدا'||b==='يبدء'||b==='تبدا')){st='لم يبدأ';len=2;if(toks[i+2]&&N(i+2)==='بعد')len=3;}
    else if(a==='متوقف'||a==='موقوف'||a==='متوقفه'){st='متوقف';}
    else if((a==='جاري'||a==='جار')&&b==='العمل'){st='جاري العمل';len=2;}
    if(st){R.status=st;for(let q=i;q<i+len;q++)used[q]=true;let q=i-1;while(q>=0&&!used[q]&&['الحاله','حالته','حالتها','وحالته','وحالتها'].includes(N(q))){used[q]=true;q--;}}
  }
  // (2) التقسيم إلى أجزاء حسب الكلمات المفتاحية
  const segs=[];let cur={type:'title',from:0,idx:[]};segs.push(cur);
  for(let i=0;i<toks.length;i++){
    if(used[i]){continue;}
    const a=N(i);let ty=null;
    if(T_CLIENT.has(a))ty='client';else if(T_OPP.has(a))ty='opp';else if(T_STAFF.has(a))ty='staff';else if(T_DUE.has(a))ty='due';else if(T_START.has(a))ty='start';
    else if(a==='تاريخ'&&toks[i+1]&&/انتهاء|الانتهاء/.test(N(i+1)))ty='due';
    else if(a==='تاريخ'&&toks[i+1]&&/البدء|البدايه/.test(N(i+1)))ty='start';
    // كلمتان مفتاحيتان متتاليتان من النوع نفسه («أوكله للأستاذ»، «تاريخ الانتهاء»، «قضية الموكل») جزء واحد
    if(ty&&cur.type===ty&&cur.idx.length===0){cur.trigs.push(i);continue;}
    if(ty==='staff'&&(a==='الي'||a==='لدي'||a==='يقوم'||a==='للاستاذ'||a==='للاستاذه'||a==='للموظف')&&cur.type==='staff')ty=null;
    if(ty){cur={type:ty,from:i,trigs:[i],idx:[]};segs.push(cur);continue;}
    if(toks[i].br&&cur.type!=='title'){cur={type:'rest',from:i,idx:[]};segs.push(cur);}
    cur.idx.push(i);
  }
  const giveBack=[];        // كلمات ترجع إلى نص الإجراء
  const segToks=sg=>sg.idx.map(i=>toks[i]);
  let oppToks=null;let refs=[];
  for(const sg of segs){
    if(sg.type==='title'||sg.type==='rest')continue;
    const L=segToks(sg);
    const ok=()=>{sg.trigs.forEach(q=>used[q]=true);};
    const back=()=>{giveBack.push(...sg.trigs,...sg.idx);};
    if(sg.type==='staff'){
      let s=0;while(s<L.length&&FILL_NAME.has(strip(L[s].n)))s++;
      const m=s<L.length?bestPeople(L,s,ctx.staff):{score:0};
      if(m.score>=13||(m.score>=10&&m.cands.length<=3)){ok();for(let q=0;q<s+m.m;q++)used[sg.idx[q]]=true;
        if(m.cands.length===1)R.staff=m.cands[0].id;else R.staffCands=m.cands.map(p=>p.id);
        const rest=sg.idx.slice(s+m.m);if(rest.length)giveBack.push(...rest);}
      else back();
    }else if(sg.type==='due'||sg.type==='start'){
      const d=parseDate(L,0,ctx.today,true,true);
      if(d&&d.iso){ok();for(let q=0;q<d.n;q++)used[sg.idx[q]]=true;
        // «من اليوم حتى الخميس» يبقى صحيحاً؛ «قبل» لتاريخ مضى لا يُقبل
        if(sg.type==='due')R.due=d.iso;else R.start=d.iso;
        const rest=sg.idx.slice(d.n);if(rest.length)giveBack.push(...rest);}
      else back();
    }else if(sg.type==='client'||sg.type==='opp'){
      // رقم القضية داخل الجزء
      const rf=caseRefs(L);rf.forEach(x=>{for(let q=x.i;q<x.i+x.len;q++)used[sg.idx[q]]=true;});refs.push(...rf);
      let s=0;while(s<L.length&&(FILL_NAME.has(strip(L[s].n))||used[sg.idx[s]]))s++;
      if(sg.type==='opp'){
        // اسم الخصم ينتهي عند أول تاريخ («ضد فلان بعد يومين»)
        let e=s;while(e<L.length&&!used[sg.idx[e]]&&!parseDate(L,e,ctx.today,false,false))e++;
        const ot=L.slice(s,e);const hit=ot.length&&ctx.cases.some(k=>k.oppToks.length&&bestPeople(ot,0,[{toks:k.oppToks}]).m>0);
        if(hit){ok();oppToks=ot;for(let q=0;q<e;q++)used[sg.idx[q]]=true;const rest=sg.idx.slice(e).filter(q=>!used[q]);if(rest.length)giveBack.push(...rest);}
        else if(rf.length){ok();const rest=sg.idx.filter(q=>!used[q]);giveBack.push(...rest);}
        else back();continue;}
      const m=s<L.length?bestPeople(L,s,ctx.clients):{score:0};
      if(m.score>=10){ok();for(let q=0;q<s+m.m;q++)used[sg.idx[q]]=true;
        R.clientCands=m.cands.map(p=>p.id);R._clientScore=m.score;
        const rest=sg.idx.slice(s+m.m).filter(q=>!used[q]);if(rest.length)giveBack.push(...rest);}
      else if(rf.length){ok();for(let q=0;q<s;q++)used[sg.idx[q]]=true;const rest=sg.idx.filter(q=>!used[q]);giveBack.push(...rest);}
      else back();
    }
  }
  // (3) احتياط: أسماء وتواريخ داخل نص الإجراء نفسه
  const titleIdx=()=>{const s=new Set();segs.forEach(sg=>{if(sg.type==='title'||sg.type==='rest')sg.idx.forEach(i=>s.add(i));});giveBack.forEach(i=>s.add(i));return [...s].filter(i=>!used[i]).sort((a,b)=>a-b);};
  const scanPeople=(people,min,keep)=>{const ix=titleIdx();if(!ix.length)return null;const sub=ix.map(i=>toks[i]);let best=null;
    for(let s=0;s<sub.length;s++){const m=bestPeople(sub,s,people);
      // كلمة واحدة تكفي إن كانت مميزة: 4 أحرف فأكثر وتطابق شخصاً واحداً فقط، أول اسمه أو آخره
      const one=m.m===1&&m.cands.length===1&&min>1&&deAl(sub[s].n.replace(/^(لل|ل|و|ب)(?=....)/,'')).length>=4&&(m.score%10)>=2;
      if((m.m>=min||one)&&(!best||m.score>best.m.score))best={s,m};}
    if(!best)return null;if(keep)return best.m;let st=best.s;while(st>0&&['ل','الي','مع','لدي','للاستاذ','الاستاذ','للموكل','الموكل','قضيه','في'].includes(strip(sub[st-1].n)))st--;
    for(let q=st;q<best.s+best.m.m;q++)used[ix[q]]=true;return best.m;};
  if(!R.staff&&!R.staffCands.length){const m=scanPeople(ctx.staff,2);if(m){if(m.cands.length===1)R.staff=m.cands[0].id;else R.staffCands=m.cands.map(p=>p.id);}}
  if(!ctx.inCase&&!R.clientCands.length&&!refs.length){const m=scanPeople(ctx.clients,2,true);if(m){R.clientCands=m.cands.map(p=>p.id);R._clientScore=m.score;}}
  if(!R.due){const ix=titleIdx();
    // تاريخ نسبي في آخر الجملة («... غداً»، «... يوم الخميس»، «... بعد أسبوع»)
    for(let s=Math.max(0,ix.length-4);s<ix.length;s++){const sub=ix.slice(s).map(i=>toks[i]);const d=parseDate(sub,0,ctx.today,false,false);
      if(d&&d.iso&&d.n===sub.length){R.due=d.iso;ix.slice(s).forEach(i=>used[i]=true);break;}}}
  if(!refs.length&&!ctx.inCase){const ix=titleIdx();const sub=ix.map(i=>toks[i]);caseRefs(sub).forEach(x=>{
    // رقم داخل نص الإجراء يُستعمل فقط إن طابق قضية فعلاً، ولا يُحذف من النص
    if(x.no||x.auto||x.code)refs.push(Object.assign({soft:true},x));});}
  // (4) الموكل والقضية
  if(!ctx.inCase){
    const byRef=k=>refs.some(x=>(x.code&&k.code===x.code)||(x.auto&&k.nos.some(o=>o.auto===x.auto))||(x.no&&k.nos.some(o=>o.no===x.no&&(!x.y||o.y===x.y))));
    const oppHit=k=>{if(!oppToks||!oppToks.length)return 0;const m=bestPeople(oppToks,0,[{toks:k.oppToks}]);return m.m;};
    let pool=null;
    if(R.clientCands.length){pool=ctx.cases.filter(k=>k.clientIds.some(c=>R.clientCands.includes(c)));}
    if(refs.length){const hit=(pool||ctx.cases).filter(byRef);if(hit.length||!refs.every(x=>x.soft))pool=hit.length?hit:pool;}
    if(oppToks&&oppToks.length){const src=pool||ctx.cases;let bm=0;src.forEach(k=>{bm=Math.max(bm,oppHit(k));});if(bm)pool=src.filter(k=>oppHit(k)===bm);}
    // الموكل: من القضايا المطابقة إن ضاقت
    if(pool&&(refs.some(x=>!x.soft)||oppToks||refs.length&&pool.length&&pool.length<(R.clientCands.length?1e9:0))){
      const ids=[...new Set(pool.flatMap(k=>k.clientIds))];const inter=R.clientCands.length?ids.filter(c=>R.clientCands.includes(c)):ids;
      if(inter.length&&(R.clientCands.length?true:pool.length<=12))R.clientCands=inter.length?inter:R.clientCands;}
    if(R.clientCands.length>1){
      // تفضيل من له قضايا متداولة عند تساوي التطابق
      const act=R.clientCands.filter(id=>(ctx.clients.find(c=>c.id===id)||{}).active);
      R.clientCands.sort((a,b)=>((ctx.clients.find(c=>c.id===b)||{}).active?1:0)-((ctx.clients.find(c=>c.id===a)||{}).active?1:0));
      void act;}
    if(R.clientCands.length===1){R.client=R.clientCands[0];R.clientCands=[];}
    if(R.client){let ks=(pool||ctx.cases).filter(k=>k.clientIds.includes(R.client));
      if(!ks.length)ks=ctx.cases.filter(k=>k.clientIds.includes(R.client));
      const narrowed=refs.some(x=>!x.soft||ks.some(byRef))||!!(oppToks&&oppToks.length);
      if(ks.length===1&&(narrowed||ctx.cases.filter(k=>k.clientIds.includes(R.client)).length===1))R.kase=ks[0].id;
      else if(ks.length)R.caseCands=ks.slice().sort((a,b)=>(b.active?1:0)-(a.active?1:0)).map(k=>k.id);}
    else if(!R.clientCands.length&&pool&&pool.length&&pool.length<=8&&(refs.some(x=>!x.soft)||(refs.length&&pool.length===1)||oppToks)){
      if(pool.length===1){R.kase=pool[0].id;R.client=pool[0].clientIds[0];}else R.caseCands=pool.map(k=>k.id);}
    // المحكمة (إن لم يرتبط بقضية)
    if(!R.kase&&ctx.courts&&ctx.courts.length){const all=' '+toks.map(t=>t.n).join(' ')+' ';let bc=null;ctx.courts.forEach(c=>{if(c.n&&all.includes(' '+c.n+' ')&&(!bc||c.n.length>bc.n.length))bc=c;});if(bc)R.court=bc.name;}
  }
  // (5) نص الإجراء: ما بقي بالترتيب، بلا كلمات الأمر في أوله ولا حروف الربط في آخره
  let ix=titleIdx();
  while(ix.length&&LEAD.has(strip(toks[ix[0]].n)))ix.shift();
  while(ix.length&&TRAIL.has(strip(toks[ix[ix.length-1]].n)))ix.pop();
  R.title=ix.map(i=>toks[i].o).join(' ').replace(/\s+([،,.])/g,'$1').trim();
  if(R.start&&R.due&&R.due<R.start){const t=R.due;R.due=R.start;R.start=t;}
  return R;
}
return {tokenize,nameToks,bestPeople,parseDate,vtParse,addDays,wdayOf,WD_AR,norm};
})();

// ===== الواجهة: زر «🎤 إجراء بالصوت» في نافذة «إضافة إجراء» (الهاتف فقط) =====
(function(){
if(typeof document==='undefined'||typeof taskForm!=='function')return;
const isPhone=()=>{try{return matchMedia('(max-width:700px)').matches&&(('ontouchstart' in window)||(navigator.maxTouchPoints||0)>0);}catch(e){return false;}};
const TKC=new Map();   // ذاكرة مؤقتة لكلمات الأسماء (لا تُكتب على السجلات نفسها)
const tk=(key,s)=>{const c=TKC.get(key);if(c&&c.s===s)return c.t;const t=VT.nameToks(s);TKC.set(key,{s,t});return t;};
function caseNos(k){const out=[];(HEAR[k.code]||[]).forEach(d=>{const i=d.info||{};let any=false;
  String(i.no||'').split(/\s+و\s+/).forEach(x=>{const p=cnoParse(x);if(p){out.push({no:+p.n,y:+p.y,auto:String(i.auto||'')});any=true;}});
  if(!any&&i.auto)out.push({no:null,y:null,auto:String(i.auto)});});return out;}
function vtCtx(inCase){
  const act=new Set();data.cases.forEach(k=>{if(k.status==='متداولة'){act.add(k.clientId);(k.coClients||[]).forEach(c=>act.add(c));}});
  return {today:today(),inCase,
    staff:data.staff.filter(s=>!isSusp(s)).map(s=>{const l=staffFull(s)||s.name||'';return {id:s.id,label:l,toks:tk('s'+s.id,l)};}),
    clients:inCase?[]:data.clients.map(c=>({id:c.id,label:c.name||'',toks:tk('c'+c.id,c.name||''),active:act.has(c.id)})),
    cases:inCase?[]:data.cases.map(k=>({id:k.id,code:k.code,clientIds:[k.clientId,...(k.coClients||[])].filter(Boolean),oppToks:tk('o'+k.id,k.opponent||''),active:k.status==='متداولة',nos:caseNos(k)})),
    courts:inCase?[]:allCourts().map(c=>({name:c,n:VT.tokenize(c).map(t=>t.n).join(' ')}))};
}
const casesOf=cid=>data.cases.filter(k=>caseHasClient(k,cid)).sort((a,b)=>((b.status==='متداولة')-(a.status==='متداولة'))||String(b.code||'').localeCompare(String(a.code||''),undefined,{numeric:true}));
function caseLab(k,withClient){const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
  return [withClient?cNm(k.clientId):'',noOk(i.no)?cnoT(i.no):'بلا رقم قضية',k.subject||'',k.opponent?'ضد '+k.opponent:'',k.status&&k.status!=='متداولة'?'('+k.status+')':''].filter(Boolean).join(' — ');}
const sNm=id=>{const s=data.staff.find(x=>x.id===id);return s?(staffFull(s)||s.name||''):'';};
const cNm=id=>{const c=data.clients.find(x=>x.id===id);return c?(c.name||''):'';};
const dLab=iso=>iso?dtFmt(iso)+' ('+VT.WD_AR[VT.wdayOf(iso)]+')':'';
function vtMount(){
  const f=document.querySelector('#panel form[data-form="task"]');if(!f||f.dataset.id||f.querySelector('.vtwrap'))return;
  const inCase=!!f.dataset.case;
  const w=document.createElement('div');w.className='vtwrap';
  w.innerHTML=`<button type="button" class="vtbtn">🎤 إجراء بالصوت</button>
   <div class="vtbox" hidden>
    <div class="vthint">اضغط زر الميكروفون 🎙️ في لوحة المفاتيح، وقل الإجراء في جملة واحدة.<br><span class="muted">مثال: «صورة حكم في قضية (اسم الموكل)، أوكله لـ(اسم الموظف)، ينتهي الخميس، عاجل»${inCase?' — القضية محددة مسبقاً':''}</span></div>
    <textarea class="vtin" rows="3" dir="rtl" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="يظهر كلامك هنا…"></textarea>
    <div class="vtprev"></div>
    <div class="vtbtns"><button type="button" class="primary vtfill">✓ املأ الخانات</button><button type="button" class="sec vtclr">مسح</button></div>
   </div>`;
  f.insertBefore(w,f.firstChild);
  const box=w.querySelector('.vtbox'),ta=w.querySelector('.vtin'),pv=w.querySelector('.vtprev'),btn=w.querySelector('.vtbtn');
  const st={last:null,r:null,pick:{},filled:'',ctx:null};
  const ctx=()=>st.ctx||(st.ctx=vtCtx(inCase));
  // القيم النهائية بعد اختيار المستخدم من البدائل
  function res(){const r=st.r||{};const p=st.pick;const o={};
    o.staff=r.staff||(p.staff&&(r.staffCands||[]).includes(p.staff)?p.staff:null);
    o.client=inCase?null:(r.client||(p.client&&(r.clientCands||[]).includes(p.client)?p.client:null));
    o.caseList=[];o.kase=null;
    if(o.client){if(r.client&&r.kase)o.kase=r.kase;else{o.caseList=r.client&&r.caseCands&&r.caseCands.length?r.caseCands.map(id=>data.cases.find(k=>k.id===id)).filter(Boolean):casesOf(o.client);
        if(!r.client&&o.caseList.length===1)o.kase=o.caseList[0].id;}}
    else if(!inCase&&r.kase){o.kase=r.kase;const k=data.cases.find(x=>x.id===r.kase);if(k)o.client=k.clientId;}
    else if(!inCase&&r.caseCands&&r.caseCands.length&&!(r.clientCands||[]).length){o.caseList=r.caseCands.map(id=>data.cases.find(k=>k.id===id)).filter(Boolean);o.anyClient=true;}
    if(!o.kase&&p.kase&&(p.kase==='-'||o.caseList.some(k=>k.id===p.kase)))o.kase=p.kase;
    if(o.kase&&o.kase!=='-'&&!o.client){const k=data.cases.find(x=>x.id===o.kase);if(k)o.client=k.clientId;}
    return o;}
  const chip=(kind,id,label,on)=>`<button type="button" class="vtch${on?' on':''}" data-k="${kind}" data-v="${esc(id)}">${esc(label)}</button>`;
  function render(){const r=st.r;if(!r||!ta.value.trim()){pv.innerHTML='';return;}const o=res();const rows=[];
    const row=(lab,val,ok,extra)=>rows.push(`<div class="vtrow ${ok?'ok':'no'}"><span class="vtl">${ok?'✓':'؟'} ${lab}</span><span class="vtv">${val}</span>${extra?`<div class="vtchs">${extra}</div>`:''}</div>`);
    row('الإجراء',r.title?esc(r.title):'<span class="muted">لم يُفهم</span>',!!r.title);
    if(o.staff)row('أوكل إلى',esc(sNm(o.staff)),true);
    else if((r.staffCands||[]).length)row('أوكل إلى','<span class="muted">أكثر من موظف بهذا الاسم، اختر:</span>',false,r.staffCands.map(id=>chip('staff',id,sNm(id))).join(''));
    else row('أوكل إلى','<span class="muted">لم يُذكر</span>',false);
    if(!inCase){
      if(o.client)row('الموكل',esc(cNm(o.client)),true);
      else if((r.clientCands||[]).length){const n=r.clientCands.length;row('الموكل',`<span class="muted">${n>8?n+' أسماء مطابقة، أظهرت أقربها. قل الاسم كاملاً أو اختر:':'أكثر من موكل بهذا الاسم، اختر:'}</span>`,false,r.clientCands.slice(0,8).map(id=>chip('client',id,cNm(id))).join(''));}
      else if(!o.anyClient)row('الموكل','<span class="muted">لم يُذكر</span>',false);
      if(o.kase&&o.kase!=='-'){const k=data.cases.find(x=>x.id===o.kase);row('القضية',k?esc(caseLab(k,!o.client||o.anyClient)):'',true);}
      else if(o.kase==='-')row('القضية','بدون قضية',true);
      else if(o.caseList.length){const L=o.caseList,more=L.length>6;
        row('القضية',`<span class="muted">${L.length} ${L.length<=10?'قضايا':'قضية'}${o.anyClient?' مطابقة':' لهذا الموكل'}، اختر:</span>`,false,L.slice(0,6).map(k=>chip('kase',k.id,caseLab(k,o.anyClient))).join('')+(more?`<span class="muted vtmore">والباقي في خانة «رقم القضية» أدناه</span>`:'')+chip('kase','-','بدون قضية'));}
      if(!o.kase&&r.court)row('المحكمة',esc(r.court),true);}
    if(r.start)row('تاريخ البدء',esc(dLab(r.start)),true);
    row('تاريخ الانتهاء',r.due?esc(dLab(r.due)):'<span class="muted">لم يُذكر</span>',!!r.due);
    if(r.priority)row('الأهمية',esc(r.priority),true);
    if(r.status)row('الحالة',esc(r.status),true);
    pv.innerHTML=(st.filled===ta.value?'<div class="vtdone">✓ مُلئت الخانات. ما عليه علامة صفراء أكمله بيدك، ثم اضغط «حفظ».</div>':'')+rows.join('');}
  function parse(){const v=ta.value;if(v===st.last)return;st.last=v;
    try{st.r=v.trim()?VT.vtParse(v,ctx()):null;}catch(e){st.r=null;}
    // يبقى اختيار المستخدم ما دام صالحاً
    render();}
  const fld=n=>f.querySelector(`[name="${n}"]`);
  function setF(n,val){const el=fld(n);if(!el||val==null||val==='')return false;
    if(el.tagName==='SELECT'&&![...el.options].some(x=>x.value===val))return false;
    el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true;}
  function need(n,on){const el=fld(n);if(!el)return;const lb=el.closest('label');if(!lb)return;
    if(on&&!el.value){lb.classList.add('vtneed');}else lb.classList.remove('vtneed');}
  function fill(){parse();const r=st.r;if(!r)return;const o=res();
    if(r.title)setF('title',r.title);
    if(o.staff)setF('staffId',o.staff);
    if(r.start)setF('start',r.start);
    if(r.due)setF('due',r.due);
    if(r.priority)setF('priority',r.priority);
    if(r.status)setF('status',r.status);
    if(!inCase){
      if(o.client&&fld('clientId')&&fld('clientId').value!==o.client)setF('clientId',o.client);
      if(o.kase&&o.kase!=='-')setF('caseSel',o.kase);else if(o.kase==='-'&&fld('caseSel'))setF('caseSel','');
      if(!o.kase&&r.court)setF('court',r.court);}
    need('title',!r.title);need('staffId',!o.staff);need('due',!r.due);
    if(!inCase){need('clientId',!o.client);need('caseSel',!!o.client&&!o.kase&&casesOf(o.client).length>0);}
    st.filled=ta.value;render();flash('تم ملء الخانات من كلامك — راجعها ثم اضغط «حفظ»');}
  btn.addEventListener('click',()=>{const open=box.hidden;box.hidden=!open;btn.classList.toggle('on',open);btn.textContent=open?'🎤 إخفاء الإجراء بالصوت':'🎤 إجراء بالصوت';if(open){try{ta.focus({preventScroll:false});}catch(e){ta.focus();}}});
  let iv=0;
  ta.addEventListener('focus',()=>{clearInterval(iv);iv=setInterval(()=>{if(!ta.isConnected||document.activeElement!==ta){clearInterval(iv);return;}parse();},300);});
  ['input','keyup','compositionend','change'].forEach(ev=>ta.addEventListener(ev,()=>setTimeout(parse,0)));
  // عند إغلاق لوحة المفاتيح بعد الكلام تُملأ الخانات تلقائياً
  ta.addEventListener('blur',()=>{setTimeout(()=>{parse();if(ta.isConnected&&ta.value.trim()&&st.filled!==ta.value&&!box.hidden)fill();},150);});
  w.querySelector('.vtfill').addEventListener('click',()=>{if(!ta.value.trim()){flash('قل الإجراء أولاً بزر الميكروفون في لوحة المفاتيح',true);ta.focus();return;}fill();});
  w.querySelector('.vtclr').addEventListener('click',()=>{ta.value='';st.last=null;st.r=null;st.pick={};st.filled='';pv.innerHTML='';ta.focus();});
  pv.addEventListener('mousedown',e=>{if(e.target.closest('.vtch'))e.preventDefault();});
  pv.addEventListener('click',e=>{const b=e.target.closest('.vtch');if(!b)return;const k=b.dataset.k,v=b.dataset.v;st.pick[k]=v;if(k==='client')delete st.pick.kase;
    if(st.filled){const o=res();if(k==='staff'){setF('staffId',v);need('staffId',false);}
      if(k==='client'){setF('clientId',v);need('clientId',false);if(o.kase&&o.kase!=='-')setF('caseSel',o.kase);need('caseSel',!o.kase&&casesOf(v).length>0);}
      if(k==='kase'){if(v==='-')setF('caseSel','');else{const kk=data.cases.find(x=>x.id===v);if(kk&&!inCase&&fld('clientId')&&fld('clientId').value!==kk.clientId&&!caseHasClient(kk,fld('clientId').value))setF('clientId',kk.clientId);setF('caseSel',v);}need('caseSel',false);need('clientId',false);}}
    render();});
  // إزالة العلامة الصفراء عند تعديل الخانة باليد
  f.addEventListener('change',e=>{const lb=e.target.closest&&e.target.closest('label.vtneed');if(lb&&e.target.value)lb.classList.remove('vtneed');});
  f.addEventListener('input',e=>{const lb=e.target.closest&&e.target.closest('label.vtneed');if(lb&&e.target.value)lb.classList.remove('vtneed');});
}
{const _tf=taskForm;taskForm=function(t,caseId){const r=_tf.apply(this,arguments);try{if(!(t&&t.id)&&isPhone())vtMount();}catch(e){}return r;};}
const css=document.createElement('style');css.id='vtCss';css.textContent=
 '.vtwrap{display:none;margin:0 0 12px}'
+'@media (max-width:700px){.vtwrap{display:block}}'
+'.vtbtn{width:100%;font-size:17px!important;font-weight:700;padding:13px 10px!important;border-radius:12px!important;border:1.5px dashed var(--blue,#4a9be0)!important;background:var(--blue-soft,#e8f2fc)!important;color:var(--navy,#2b6cb0)!important;cursor:pointer}'
+'.vtbtn.on{border-style:solid!important}'
+'.vtbox{margin-top:10px;padding:10px;border:1px solid var(--blue-line,#c9e0f6);border-radius:12px;background:var(--card,#fff)}'
+'.vtbox[hidden]{display:none!important}'
+'.vthint{font-size:14px;line-height:1.7;margin-bottom:8px}'
+'.vtin{width:100%;box-sizing:border-box;font-size:16px!important;line-height:1.6;min-height:84px;padding:10px;border-radius:10px;border:1px solid var(--line,#e2e8f0);resize:vertical;font-family:inherit}'
+'.vtprev{margin-top:8px}'
+'.vtrow{display:flex;flex-wrap:wrap;gap:4px 8px;padding:6px 2px;border-bottom:1px dashed var(--line,#e2e8f0);font-size:15px;line-height:1.6}'
+'.vtrow .vtl{min-width:105px;font-weight:700}.vtrow.ok .vtl{color:var(--green,#2f855a)}.vtrow.no .vtl{color:#b7791f}'
+'.vtrow .vtv{flex:1 1 150px;min-width:0;word-break:break-word}'
+'.vtchs{flex:1 1 100%;display:flex;flex-direction:column;gap:6px;margin-top:4px}'
+'.vtch{text-align:right;font-size:15px!important;padding:9px 10px!important;border-radius:10px!important;border:1px solid var(--blue-line,#c9e0f6)!important;background:var(--blue-soft,#e8f2fc)!important;color:var(--text,#2d3748)!important;white-space:normal!important;line-height:1.5;cursor:pointer}'
+'.vtch.on{border-color:var(--navy,#2b6cb0)!important}'
+'.vtmore{font-size:13px}'
+'.vtbtns{display:flex;gap:8px;margin-top:10px}.vtbtns .vtfill{flex:1;font-size:16px!important;padding:11px!important}'
+'.vtdone{font-size:14px;padding:6px 8px;border-radius:8px;background:#f0fff4;color:var(--green,#2f855a);margin-bottom:4px}'
+'label.vtneed>input,label.vtneed>select,label.vtneed .dttxt,label.vtneed .csin{border-color:#d69e2e!important;box-shadow:0 0 0 2px rgba(214,158,46,.35)!important;background:#fffbeb!important}'
+'label.vtneed{color:#b7791f}'
+'@media print{.vtwrap{display:none!important}}';
document.head.appendChild(css);
})();

// ===== v0.0325 (27-12-2026): زر «منتهية نهائياً» =====
// قاعدة المدير: لا تُجعل القضية «منتهية» إلا بعد فوات ميعاد الطعن على حكم آخر درجة، أو بعد حكم التمييز.
// قبل ذلك (لا حكم مسجل، أو الميعاد مفتوح) لا تُغلق إلا بتأكيد مكتوب يذكر السبب (صلح، ترك، دفع الغرامة...)، ويُحفظ السبب في القضية.
// يشمل كل طرق الإغلاق: نموذج تعديل القضية، زر «منتهية نهائياً»، سؤال الإغلاق بعد الحكم، الإغلاق الجماعي.
function closeGate(k){
  const ds=(k&&HEAR[k.code])||[];
  if(!ds.length)return {ok:false,why:'لا توجد درجة تقاضٍ مسجلة للقضية'};
  const last=effVerdictDeg(ds[ds.length-1]);const v=(last&&last.verdict)||{};
  if(!v.date)return {ok:false,why:'لم يُسجَّل حكم آخر درجة'};
  if(/تمييز/.test(((last.info||{}).level)||''))return {ok:true};
  const a=appealInfo(last);
  if(!a||a.left<0)return {ok:true};
  return {ok:false,why:'ميعاد '+a.kind+' مفتوح حتى '+a.due+(v.result?' والحكم «'+v.result+'»':''),due:a.due};
}
function closeAsk(k,g){
  const r=prompt('لا يمكن جعل القضية '+k.code+' «منتهية نهائياً» الآن: '+g.why+'.\n\nالقضية «منتهية نهائياً» بعد فوات ميعاد الطعن على آخر حكم أو بعد حكم التمييز. إن كان لا بد من إغلاقها الآن (صلح، ترك، تنازل، دفع الغرامة...) فاكتب سبب الإغلاق ثم اضغط موافق:','');
  const t=String(r==null?'':r).trim();
  if(t.length<3){flash('لم تُغلق القضية '+k.code+': يلزم ذكر السبب',true);return null;}
  return t;
}
const _saveCase0=saveCase;
saveCase=async function(k,patch,meta){
  try{
    const now=(live.cases&&live.cases[k.id])||k;
    if(now&&now.status!=='منتهية'){
      const prev=typeof patch==='function'?patch(JSON.parse(JSON.stringify(now))):Object.assign({},now,patch||{});
      if(prev&&prev.status==='منتهية'){
        const g=closeGate(k);
        if(!g.ok){
          const why=closeAsk(k,g);if(!why)return false;
          const stamp={closeReason:why,closeForcedBy:myId||'',closeForcedAt:kwNow()};
          if(typeof patch==='function'){const p0=patch;patch=cur=>{const r=p0(cur);return (r&&r.status==='منتهية')?Object.assign(r,stamp):r;};}
          else patch=Object.assign({},patch,stamp);
        }
      }
    }
  }catch(e){}
  return _saveCase0(k,patch,meta);
};
// حكم يُسجَّل على قضية مغلقة وميعاد الطعن فيه مفتوح: يُقترح إعادتها «متداولة» لتظهر في «الطعون»
const _fvClose=FORM_H.verdict;
FORM_H.verdict=async function(f,v){
  const r=await _fvClose.apply(this,arguments);
  try{
    const code=f.dataset.code,n=Number(f.dataset.deg);const k=caseOfCode(code);const ds=HEAR[code]||[];const d=ds.find(x=>x.deg===n);
    if(k&&k.status==='منتهية'&&!ro()&&d&&d===ds[ds.length-1]&&v.date&&(v.result==='ضدنا'||v.result==='لصالحنا جزئياً')){
      const a=appealInfo({info:d.info||{},verdict:{date:v.date}});
      if(a&&a.left>=0){await sleep(800);
        if(confirm('القضية '+code+' مغلقة «منتهية»، والحكم «'+v.result+'» وميعاد '+a.kind+' مفتوح حتى '+a.due+'.\n\nهل تعيدها «متداولة» لتظهر في قائمة «الطعون»؟')){
          if(await _saveCase0(k,cur=>{cur.status='متداولة';cur.end='';delete cur.closeReason;delete cur.closeForcedBy;delete cur.closeForcedAt;return cur;}))flash('أُعيدت القضية '+code+' متداولة');}}
    }
  }catch(e){}
  return r;
};

// ===== v0.0327 (27-12-2026): زر «لم يتم الطعن» في قائمة «الطعون» =====
// قاعدة المدير: القضية التي صدر فيها حكم في آخر درجة تبقى في «الطعون» حتى بعد فوات الميعاد (قد يطعن الخصم متأخراً)،
// ولا تخرج إلا بقيد طعن (درجة جديدة) أو بزر «لم يتم الطعن» مع سبب إجباري. يُحفظ السبب ومن ضغط والتاريخ في الدرجة (noAppeal)،
// ويظهر في القضية وسجل الحركات، ويمكن التراجع عنه. القضايا «المنتهية نهائياً» لا تظهر في «الطعون» كما في 0.0325.
const NOAP_REASONS=['الحكم لصالحنا ولم يطعن الخصم','قرر الموكل عدم الطعن','صلح','أخرى'];
// القيد يخص حكماً بعينه: إن عُدّل تاريخ الحكم بعد القيد تعود القضية إلى القائمة
function noApOn(d){const na=d&&d.noAppeal;if(!na||!na.reason)return false;const vd=((d.verdict||{}).date)||'';return !na.vdate||na.vdate===vd;}
function noApLate(d,a){
  if(!a){const lv=((d&&d.info)||{}).level||'';return /تمييز/.test(lv)?'<span class="tag noaplate">حكم تمييز</span>':/نياب/.test(lv)?'<span class="tag">قرار نيابة — لا ميعاد طعن</span>':'';}
  const n=-a.left;return `<span class="tag noaplate" title="آخر موعد ${esc(a.kind)} كان ${esc(a.due)}">فات ميعاد ${esc(a.kind)} منذ ${n} ${n===1?'يوم':n===2?'يومين':n<=10?'أيام':'يوماً'}</span>`;
}
function noApRec(code,d){
  const na=d&&d.noAppeal;if(!na||!na.reason)return '';
  const on=noApOn(d);
  return `<div class="verdict noaprec"><b>لم يتم الطعن${on?'':' (على حكم سابق)'}:</b> ${esc(na.reason)}<br><small class="muted">سجّله ${esc(staffName(na.by)||'—')} في ${esc(String(na.at||'').slice(0,10))}${na.vdate?' — على حكم '+esc(na.vdate):''}</small>${ro()?'':` <button class="sec" style="padding:2px 10px;font-size:12px" data-act="noappealundo" data-code="${esc(code)}" data-deg="${d.deg}">تراجع وإعادتها إلى «الطعون»</button>`}</div>`;
}
ACT_H.noappeal=t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);const k=caseOfCode(code);
  const d0=(HEAR[code]||[]).find(x=>x.deg===n);if(!k||!d0)return;
  const d=effVerdictDeg(d0);const v=d.verdict||{};const a=appealInfo(d);
  const note=a&&a.left>=0?`<div class="note">ميعاد ${esc(a.kind)} ما زال مفتوحاً حتى ${esc(a.due)}. تأكد قبل الحفظ.</div>`:(a?`<div class="muted" style="margin-bottom:8px">${noApLate(d,a)}</div>`:'');
  $('#panel').innerHTML=`<div class="toolbar"><h2>لم يتم الطعن — ${esc(code)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div style="margin-bottom:8px"><b>${esc(caseClientName(k))}${crTag(k,d)}</b><span class="subj">${esc(k.subject)}</span><small class="muted">${esc((d.info||{}).level||'')} — الحكم ${esc(v.date||'')}${v.result?' — '+esc(v.result):''}</small><br><small>${numLine(d.info)}</small></div>${note}
  <form data-form="noappeal" data-code="${esc(code)}" data-deg="${n}">
   <div class="noapopts"><div style="font-weight:600;margin-bottom:6px">السبب *</div>${NOAP_REASONS.map((r,i)=>`<label class="noapopt"><input type="radio" name="why" value="${esc(r)}"${i===0&&/لصالحنا/.test(v.result||'')?' checked':''}> ${esc(r)}</label>`).join('')}</div>
   <label class="wide" style="margin-top:8px">تفاصيل السبب <span class="noapreq">(إجباري عند «أخرى»)</span><textarea name="note" rows="3" placeholder="مثال: فات الميعاد ولم يُعلن أي طعن من الخصم"></textarea></label>
   <div style="margin-top:12px"><button class="primary" type="submit">حفظ وإخراجها من «الطعون»</button></div>
  </form>`;
  $('#overlay').classList.add('show');
};
FORM_H.noappeal=async(f,v)=>{
  const code=f.dataset.code,n=Number(f.dataset.deg);
  const why=String(v.why||'').trim(),note=String(v.note||'').trim();
  if(!why){flash('اختر سبب عدم الطعن',true);return;}
  if(why==='أخرى'&&note.length<3){flash('اكتب السبب في خانة التفاصيل',true);return;}
  const reason=why==='أخرى'?note:(note?why+' — '+note:why);
  const d0=(HEAR[code]||[]).find(x=>x.deg===n);const vdate=((effVerdictDeg(d0)||{}).verdict||{}).date||'';
  if(await saveDeg(code,n,{noAppeal:{reason,vdate,by:myId||'',at:kwNow()}})){
    $('#overlay').classList.remove('show');flash('أُخرجت القضية '+code+' من «الطعون»: '+reason);renderQueued='force';render();
  }
};
ACT_H.noappealundo=async t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);
  if(!confirm('إعادة القضية '+code+' إلى قائمة «الطعون» وإلغاء قيد «لم يتم الطعن»؟'))return;
  if(await saveDeg(code,n,{noAppeal:null})){flash('أُعيدت القضية '+code+' إلى «الطعون»');setTimeout(()=>showHear(code,n),400);}
};
try{F_AR.noAppeal='لم يتم الطعن';F_AR.reason='السبب';F_AR.vdate='تاريخ الحكم';}catch(e){}
(function(){try{var st=document.createElement('style');st.textContent='.tag.noaplate{background:#fde2e2;color:#b42318;font-weight:600;white-space:nowrap}.noapbtn{margin-top:4px;padding:3px 10px!important;font-size:12px;border-color:#c9a24a!important;color:#5a4410}.noapopts{display:flex;flex-direction:column;gap:6px}.noapopt{flex-direction:row!important;align-items:center;gap:8px!important;font-size:15px;color:var(--text)!important;background:var(--gray);border-radius:8px;padding:8px 10px;cursor:pointer}.noapopt input{width:20px;height:20px;margin:0}.noapreq{color:var(--red)}.noaprec{background:#fff7e6;border-color:#f0d9a8}';document.head.appendChild(st);}catch(e){}})();

ACT_H.kjump=t=>{const to=t.dataset.to;if(to)homeJump(to);};
(()=>{const st=document.createElement('style');st.id='kjumpCss';st.textContent='div.kpi{cursor:default}button.stat{font:inherit;text-align:right;cursor:pointer;width:100%;display:block}button.kpi:hover,button.stat:hover{filter:brightness(.97)}';document.head.appendChild(st);})();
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

// ===== v0.0331 (28-12-2026): زر «إيقاف الحساب» / «إعادة التفعيل» =====
// طلب المالك: إيقاف موظف دون حذف أي شيء. الإيقاف يجعل الحساب «موقوف» ويحظر الدخول على الخادم،
// فتنتهي جلساته المفتوحة ولا يستطيع الدخول ولا تصله الإشعارات. إعادة التفعيل ترجعه كما كان بضغطة.
// الزر للمالك والمدير فقط، في «الأفراد» بجانب الشخص المربوط بحساب، وفي «الإدارة ← المستخدمون».
// ومعه (اختيار المالك): 1) سبب الإيقاف وتاريخه يظهران في بطاقة الموظف  2) من أوقفه في سجل الحركات
// 3) الموقوف لا يظهر في قوائم اختيار المحامي والحاضر والمكلف  4) تنبيه قبل الإيقاف إن بقيت باسمه قضايا أو إجراءات أو ملفات.
function staffOfUser(uid){const l=((live.links||{})[uid]||{}).staffId;return l?(data.staff.find(x=>x.id===l)||null):null;}
function staffAcc(s){
  if(!isAdmin||!s)return null;
  if(usersRows===null){if(!staffAcc._l){staffAcc._l=1;loadUsers().finally(()=>{staffAcc._l=0;});}return null;}
  const uid=Object.keys(live.links||{}).find(u=>((live.links||{})[u]||{}).staffId===s.id);
  if(!uid)return null;
  return (usersRows||[]).find(u=>u.id===uid)||null;
}
const isSusp=s=>!!(s&&s.suspended&&s.suspended.at);
function suspTxt(s){if(!isSusp(s))return '';const x=s.suspended;return 'الحساب موقوف منذ '+String(typeof kwOf==='function'?kwOf(x.at):x.at).slice(0,10)+(x.reason?' — السبب: '+x.reason:'');}
function staffAccTag(s){
  const t=`<span class="tag">${esc(s.status||'نشط')}</span>`;
  const u=staffAcc(s);
  if(isSusp(s)||(u&&!u.active))return t+` <span class="tag" style="background:var(--red-soft);color:var(--red)" title="${esc(suspTxt(s))}">الحساب موقوف</span>`+(isSusp(s)?`<div class="muted" style="font-size:12px">${esc(suspTxt(s).replace('الحساب موقوف ',''))}</div>`:'');
  return t;
}
function staffAccBtn(s){
  const u=staffAcc(s);
  if(!u||!canMng(u)||ro())return '';
  return `<button class="${u.active?'del':'sec'}" data-act="useractive" data-id="${esc(u.id)}" data-v="${u.active?'0':'1'}">${u.active?'إيقاف الحساب':'إعادة التفعيل'}</button> `;
}
// ما بقي باسم الموظف: قضايا متداولة هو محاميها، إجراءات غير منجزة مكلف بها، ملفات ورقية لديه الآن
function staffOpenWork(sid){
  const out={cases:[],tasks:[],files:[]};if(!sid)return out;
  data.cases.forEach(k=>{
    if(k.status!=='منتهية'&&(k.lawyerId===sid||(k.parties||[]).some(p=>p.staffId===sid&&!p.end)))out.cases.push(k);
    const mv=(k.moves||[]).find(m=>!m.end);if(mv&&mv.staffId===sid)out.files.push(k);
  });
  data.tasks.forEach(t=>{if(t.staffId===sid&&!isDoneT(t)&&taskStatus(t)!=='ملغي')out.tasks.push(t);});
  return out;
}
async function setStaffSusp(s,info){
  if(!s)return true;
  const cur=JSON.parse(JSON.stringify(((live.staff||{})[s.id])||s));
  if(info){cur.suspended=info;if(cur.status!=='غير نشط'){cur.prevStatus=cur.status||'نشط';cur.status='غير نشط';}}
  else{if(cur.suspended)cur.lastSuspended=Object.assign({},cur.suspended,{endAt:kwNow(),endBy:myId||''});delete cur.suspended;cur.status=cur.prevStatus||'نشط';delete cur.prevStatus;}
  return write('staff',s.id,cur);
}
ACT_H.useractive=async t=>{
  const uid=t.dataset.id,on=t.dataset.v==='1';
  const s=staffOfUser(uid);const u=(usersRows||[]).find(x=>x.id===uid)||{};
  const who=(s&&staffFull(s))||u.name||u.email||'';
  let reason='';
  if(!on){
    const w=staffOpenWork(s&&s.id);const n=w.cases.length+w.tasks.length+w.files.length;
    const lines=[];
    if(w.cases.length)lines.push('• '+w.cases.length+' قضية متداولة هو محاميها: '+w.cases.slice(0,5).map(k=>k.code+' ('+caseClientName(k)+' ضد '+(k.opponent||'')+')').join('، ')+(w.cases.length>5?' ...':''));
    if(w.tasks.length)lines.push('• '+w.tasks.length+' إجراء غير منجز مكلف به: '+w.tasks.slice(0,5).map(x=>x.title||'').join('، ')+(w.tasks.length>5?' ...':''));
    if(w.files.length)lines.push('• '+w.files.length+' ملف ورقي لديه الآن: '+w.files.slice(0,5).map(k=>k.code+' ('+caseClientName(k)+')').join('، ')+(w.files.length>5?' ...':''));
    const r=await suspAsk(who,lines);
    if(r==null){flash('لم يُوقف الحساب');return;}
    reason=String(r).trim().slice(0,300);
  }else if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد التفعيل';return;}
  try{
    await adminFn({action:on?'activate':'suspend',id:uid});
    let ok=true;
    try{ok=await setStaffSusp(s,on?null:{at:kwNow(),by:myId||'',reason});}catch(e){ok=false;}
    logAudit(on?'إعادة تفعيل حساب':'إيقاف حساب','session',uid,{name:who},{details:on?('أُعيد تفعيل حساب '+who):('أُوقف حساب '+who+': لا يستطيع الدخول ولا تصله الإشعارات، ولم يُحذف شيء'+(reason?' — السبب: '+reason:''))});
    flash((on?'أُعيد تفعيل الحساب':'أُوقف الحساب، ولن يستطيع الدخول')+(ok?'':' (تعذر تحديث بطاقة الموظف)'),!ok);
  }catch(err){flash('تعذر التنفيذ: '+(err&&err.message||''),true);}
  usersRows=null;renderQueued='force';render();
};
// الموقوف لا يظهر في قوائم الاختيار (يبقى ظاهراً إن كان هو المختار سابقاً، وفي الفلاتر والتقارير)
const _staffOpts0=staffOpts;
staffOpts=function(sel){const all=data.staff;try{data.staff=all.filter(x=>!isSusp(x)||x.id===sel);return _staffOpts0(sel);}finally{data.staff=all;}};
const _whoSelect0=whoSelect;
whoSelect=function(cur){const all=data.staff;try{const k=whoKey(cur);data.staff=all.filter(x=>!isSusp(x)||(k&&whoKey(staffFull(x))===k));return _whoSelect0(cur);}finally{data.staff=all;}};

// ===== v0.0332 (28-12-2026): أسباب الإيقاف قائمة اختيار جاهزة، و«أخرى» تفتح خانة نص. السبب اختياري. =====
const SUSP_REASONS=[['استقالة'],['إنهاء خدمة'],['إنهاء تعاقد'],['انتهاء مدة العقد'],['انتهاء فترة التجربة'],['إيقاف عن العمل'],['تحقيق إداري'],
 ['إجازة طويلة','مثل إجازة بدون راتب أو إجازة مرضية'],['انتقال أو ندب لجهة أخرى'],['انتهاء تدريب','للمتدربين والمحامين تحت التمرين'],
 ['إخلال بالسرية أو بلوائح المكتب'],['اشتباه في اختراق الحساب','إيقاف احترازي حتى تُغيَّر كلمة المرور'],['تقاعد'],['وفاة'],['أخرى']];
// نافذة الإيقاف: التنبيه بما بقي باسمه + قائمة السبب. تعيد السبب ('' بلا سبب) أو null عند الإلغاء.
let suspAsk=(who,lines)=>new Promise(res=>{
  const box=document.createElement('div');
  box.setAttribute('role','dialog');
  box.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  box.innerHTML=`<div class="card" style="max-width:560px;width:100%;max-height:90vh;overflow:auto;direction:rtl">
   <h3 style="margin-top:0">إيقاف حساب ${esc(who)}</h3>
   <p>لن يستطيع الدخول ولن تصله الإشعارات، ولا يُحذف شيء، ويمكن إعادة تفعيله بضغطة.</p>
   ${lines.length?`<div class="tag" style="display:block;background:var(--red-soft);color:var(--red);white-space:normal;text-align:right;margin-bottom:10px"><b>تنبيه: ما زال باسمه:</b><br>${lines.map(esc).join('<br>')}<br>انقلها إلى موظف آخر قبل الإيقاف أو بعده.</div>`:'<p class="muted">لا قضايا ولا إجراءات ولا ملفات باسمه.</p>'}
   <label>سبب الإيقاف (اختياري)<select id="suspR"><option value="">— بلا سبب —</option>${SUSP_REASONS.map(([n,h])=>`<option value="${esc(n)}">${esc(n)}${h?' ('+esc(h)+')':''}</option>`).join('')}</select></label>
   <label id="suspOW" style="display:none">اكتب السبب<input id="suspO" maxlength="300"></label>
   <div style="display:flex;gap:8px;margin-top:12px"><button class="del" id="suspOk">إيقاف الحساب</button><button class="sec" id="suspNo">إلغاء</button></div></div>`;
  document.body.appendChild(box);
  const sel=box.querySelector('#suspR'),ow=box.querySelector('#suspOW'),oi=box.querySelector('#suspO');
  const done=v=>{box.remove();res(v);};
  sel.addEventListener('change',()=>{const o=sel.value==='أخرى';ow.style.display=o?'':'none';if(o)oi.focus();});
  box.querySelector('#suspNo').addEventListener('click',()=>done(null));
  box.addEventListener('click',e=>{if(e.target===box)done(null);});
  box.querySelector('#suspOk').addEventListener('click',()=>{const v=sel.value;done(v==='أخرى'?(String(oi.value||'').trim()||'أخرى'):v);});
});

// ===== v0.0333 (28-12-2026): زر «تقرير بالاستئناف / التمييز» في القضايا الجزائية (جنح، جنايات، مخالفات) =====
// في القضايا الجزائية يُقرَّر بالطعن في قلم الكتاب ولا تُحدَّد جلسة في الحال. الزر يظهر على آخر درجة جزائية صدر فيها حكم:
// من حكم أول درجة يُنشئ درجة «محكمة الاستئناف»، ومن حكم الاستئناف يُنشئ درجة «محكمة التمييز»، بلا جلسات وحالتها «متداولة»
// مع قيد reported (تاريخ التقرير، ومن قرر، ورقم الطعن، وملاحظة). الدرجة تظهر في «الجلسات غير المرحّلة» بوسم «بانتظار جلسة»
// (قاعدة 0.0314) حتى تُضاف أول جلسة لها. وبما أن آخر درجة صارت بلا حكم، يختفي تنبيه الميعاد وتخرج القضية من «الطعون».
// القضية المنتهية تعود «متداولة» عند الحفظ. الإجراءات المفتوحة المطابقة في القضية تُعلَّم منجزة (باختيار المستخدم في النافذة).
const CRR_CRIM_RE=/جنح|جناي|جنائ|مخالف|جزائ|جزاي/;
function crrTxt(x){return (typeof srchNorm==='function'?srchNorm(x||''):String(x||'')).replace(/\s+/g,' ');}
function crrIsCrim(d){const i=(d&&d.info)||{};return CRR_CRIM_RE.test(crrTxt(i.type)+' '+crrTxt(i.level));}
// نوع الطعن التالي للدرجة: «استئناف» من أول درجة، و«تمييز» من الاستئناف، ولا شيء من التمييز أو النيابة
function crrKind(d){const i=(d&&d.info)||{};const lv=crrTxt(i.level),ty=crrTxt(i.type);
  if(/تمييز|نياب/.test(lv)||/^تمييز/.test(ty))return '';
  if(/استيناف|استئناف/.test(lv)||/مستانف|مستأنف|^استيناف|^استئناف/.test(ty))return 'تمييز';
  return 'استئناف';}
function crrLast(code){const a=(HEAR[code]||[]);return a.reduce((m,x)=>(!m||(x.deg||0)>(m.deg||0))?x:m,null);}
// يظهر الزر على آخر درجة فقط، إن كانت جزائية وفيها حكم (أو انتهت بلا حكم مسجل) ولم يُقيَّد «لم يتم الطعن»
function crrCan(code,d){if(!d||(typeof ro==='function'&&ro()))return false;const L=crrLast(code);if(!L||L.deg!==d.deg)return false;
  const e=effVerdictDeg(L);if(!e||!e.verdict||!e.verdict.date)return false;if(typeof noApOn==='function'&&noApOn(e))return false;
  return crrIsCrim(L)&&!!crrKind(L);}
// small: في قائمة «الطعون» (زر صغير تحت «لم يتم الطعن»)، وبدونه: بجوار «تعديل الدرجة» في شاشة الجلسات (v0.0334)
function crrBtn(code,d,small){if(!crrCan(code,d))return '';const kd=crrKind(crrLast(code));
  return `${small?'<br>':' '}<button class="sec${small?' crrbtn':' crrtop'}" data-act="crreport" data-code="${esc(code)}" data-deg="${d.deg}">تقرير ب${kd==='تمييز'?'التمييز':'الاستئناف'}</button>`;}
// v0.0335 (قاعدة المدير): الرقم الآلي لا يتغير في جميع الدرجات إلا إذا أُحيلت القضية إلى دائرة أخرى،
// فيُنقل من آخر درجة فيها رقم آلي (فيأخذ الرقم بعد الإحالة إن وُجدت)، وتبقى الخانة قابلة للتعديل
function crrAuto(code){const a=(HEAR[code]||[]).slice().sort((x,y)=>(y.deg||0)-(x.deg||0));for(const d of a){const v=String(((d&&d.info)||{}).auto||'').trim();if(/\d/.test(v))return v;}return '';}
function crrNewInfo(p,kd,date,no,auto){const i=(p&&p.info)||{};const ty=crrTxt(i.type);
  const type=kd==='تمييز'?'تمييز جزائي':(/جناي|جنائ/.test(ty)?'جنايات مستأنفة':/مخالف/.test(ty)?'مخالفات مستأنفة':'جنح مستأنفة');
  return {level:kd==='تمييز'?'محكمة التمييز':'محكمة الاستئناف',date:date||'',type,circuit:'',status:'متداولة',
    court:kd==='تمييز'?'قصر العدل':(i.court||''),clientRole:i.clientRole||'',oppRole:i.oppRole||'',no:no||'',auto:auto!=null?auto:String(i.auto||''),hall:'',end:''};}
const CRR_TASK_RE=/تقرير|استيناف|استئناف|تمييز|طعن/;
// الإجراءات التي قد تخص هذا التقرير: مفتوحة في القضية (تُختار تلقائياً)، أو غير مربوطة بقضية وفيها اسم الموكل الأول (لا تُختار تلقائياً)
function crrTasks(k){const ws=crrTxt(caseClientName(k)).split(' ').filter(Boolean);const first=/^(عبد|ابو|بو|ام)$/.test(ws[0]||'')?ws.slice(0,2).join(' '):(ws[0]||'');
  return (data.tasks||[]).filter(t=>t&&CRR_TASK_RE.test(crrTxt(t.title))&&!/عدم/.test(crrTxt(t.title))).map(t=>{
    const open=taskStatus(t)!=='منجز';
    if(t.caseId===k.id)return open?{t,open,linked:true,pre:true}:null;
    if(t.caseId)return null;
    const mine=(t.clientId&&t.clientId===k.clientId)||(first.length>=3&&crrTxt(t.title).includes(first));
    return mine?{t,open,linked:false,pre:false}:null;}).filter(Boolean);}
function crrRec(code,d){const r=d&&d.reported;if(!r||!r.date)return '';const kd=r.kind==='تمييز'?'التمييز':'الاستئناف';const wait=!degHasSes(d)&&!d.verdict;
  return `<div class="verdict crrrec"><b>تم التقرير ب${kd} في ${esc(r.date)}</b>${wait?' <span class="tag crrwait">بانتظار تحديد جلسة</span>':''}<br><small class="muted">قرّر به ${esc(r.staff?staffName(r.staff):'—')}${r.vdate?' — على حكم '+esc(r.vdate):''}${r.note?' — '+esc(r.note):''}</small>${wait&&!ro()&&isAdmin?` <button class="sec" style="padding:2px 10px;font-size:12px" data-act="crreportundo" data-code="${esc(code)}" data-deg="${d.deg}">إلغاء التقرير</button>`:''}</div>`;}
ACT_H.crreport=t=>{
  if(ro())return;
  const code=t.dataset.code,n=Number(t.dataset.deg);const k=caseOfCode(code);const d0=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!k||!d0||!crrCan(code,d0)){flash('لا يمكن التقرير بالطعن على هذه الدرجة',true);return;}
  const d=effVerdictDeg(d0);const v=d.verdict||{};const kd=crrKind(d0);const a=appealInfo(d);const i=d0.info||{};
  const dl=a?(a.left>=0?`<div class="note">ميعاد ${esc(a.kind)} مفتوح حتى ${esc(a.due)}.</div>`:`<div class="note">ميعاد ${esc(a.kind)} كان حتى ${esc(a.due)}. اكتب تاريخ التقرير الفعلي.</div>`):'';
  const closed=k.status==='منتهية'?`<div class="note">القضية مسجلة «منتهية»، وستعود «متداولة» عند الحفظ.</div>`:'';
  const tl=crrTasks(k);
  const tasksH=tl.length?`<div style="margin-top:10px"><div style="font-weight:600;margin-bottom:6px">إجراءات تخص هذا التقرير</div>${tl.map(x=>`<label class="noapopt"><input type="checkbox" name="crt" value="${esc(x.t.id)}"${x.pre?' checked':''}> <span>${esc(x.t.title||'')}<br><small class="muted">${x.open?'سيُعلَّم منجزاً':'منجز'}${x.linked?'':' — غير مربوط بقضية، وسيُربط بهذه القضية'}</small></span></label>`).join('')}</div>`:'';
  const cy=Number(today().slice(0,4));const myS=typeof myStaffId==='function'?myStaffId():'';
  $('#panel').innerHTML=`<div class="toolbar"><h2>تقرير ب${kd==='تمييز'?'التمييز':'الاستئناف'} — ${esc(code)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div style="margin-bottom:8px"><b>${esc(caseClientName(k))}${crTag(k,d0)}</b><span class="subj">${esc(k.subject||'')}</span><small class="muted">${esc(i.level||'')} — ${esc(circTxt(i))} — الحكم ${esc(v.date||'')}${v.result?' — '+esc(v.result):''}</small><br><small>${numLine(i)}</small></div>${dl}${closed}
  <form data-form="crreport" data-code="${esc(code)}" data-deg="${n}" data-kind="${esc(kd)}"><div class="grid2">
   <label>تاريخ التقرير *<input name="rdate" type="date" required max="${esc(today())}" value="${esc(today())}"></label>
   <label>قرّر به من المكتب *<select name="staff" required>${staffOpts(myS)}</select></label>
   <label>رقم ${kd==='تمييز'?'الطعن':'الاستئناف'} (إن وُجد)<input name="d_no_n" inputmode="numeric" pattern="[0-9]*"></label>
   <label>السنة<input name="d_no_y" type="number" inputmode="numeric" min="1990" max="${cy+1}" value="${cy}"></label>
   <label class="wide">ملاحظة<textarea name="note" rows="2" placeholder="مثال: قُرر في قلم كتاب الجنح المستأنفة"></textarea></label></div>
   ${tasksH}
   <div class="muted" style="margin-top:8px">تُنشأ درجة «${kd==='تمييز'?'محكمة التمييز':'محكمة الاستئناف'}» بلا جلسة، وتظهر في «الجلسات غير المرحّلة» حتى تُضاف أول جلسة لها.</div>
   <div style="margin-top:12px"><button class="primary" type="submit">حفظ التقرير</button></div>
  </form>`;
  $('#overlay').classList.add('show');
};
FORM_H.crreport=async(f,v)=>{
  const code=f.dataset.code,n=Number(f.dataset.deg);const k=caseOfCode(code);const d0=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!k||!d0||!crrCan(code,d0)){flash('تغيّرت بيانات القضية، أعد فتحها',true);return;}
  const kd=crrKind(d0);const rdate=String(v.rdate||'').trim();const staff=String(v.staff||'').trim();
  const vd=((effVerdictDeg(d0)||{}).verdict||{}).date||'';
  if(!/^\d{4}-\d\d-\d\d$/.test(rdate)){flash('اكتب تاريخ التقرير',true);return;}
  if(rdate>today()){flash('تاريخ التقرير لا يكون بعد اليوم',true);return;}
  if(vd&&rdate<vd){flash('تاريخ التقرير قبل تاريخ الحكم ('+vd+')',true);return;}
  if(!staff){flash('اختر من قرّر به من المكتب',true);return;}
  const a=appealInfo(effVerdictDeg(d0));
  if(a&&rdate>a.due&&!confirm('تاريخ التقرير '+rdate+' بعد آخر ميعاد '+a.kind+' ('+a.due+'). الحفظ مع ذلك؟'))return;
  const nn=Math.max(0,...(HEAR[code]||[]).map(x=>x.deg||0))+1;
  const rep={kind:kd,date:rdate,staff,no:v.d_no||'',note:String(v.note||'').trim(),fromDeg:n,vdate:vd,by:myId||'',at:kwNow()};
  if(!(await saveDeg(code,nn,{info:crrNewInfo(d0,kd,rdate,v.d_no||'',crrAuto(code)),sessions:[],verdict:null,reported:rep})))return;
  if(k.status==='منتهية'){await saveCase(k,cur=>Object.assign({},cur,{status:'متداولة',end:''}));}
  // الإجراءات المختارة: المفتوح يُعلَّم منجزاً (يُعتمد مباشرة للمدير، وطلب اعتماد لغيره)، وغير المربوط يُربط بالقضية
  const ids=[...f.querySelectorAll('input[name="crt"]:checked')].map(x=>x.value);let nt=0;
  for(const id of ids){const cur=(live.tasks||{})[id]||(data.tasks||[]).find(x=>x.id===id);if(!cur)continue;const now=kwNow();
    const obj=Object.assign({},cur);if(!obj.caseId){obj.caseId=k.id;if(!obj.clientId)obj.clientId=k.clientId;}
    if(taskStatus(cur)!=='منجز'){const note='تم التقرير ب'+(kd==='تمييز'?'التمييز':'الاستئناف')+' في '+rdate;
      obj.reports=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:now,by:myId||'',text:'إفادة الإنجاز: '+note}];
      Object.assign(obj,{status:'منجز',doneNote:note,doneReqAt:now,doneReqBy:myId||'',lastRep:'إفادة الإنجاز: '+note});
      if(isAdmin)Object.assign(obj,{pendingApproval:false,doneAt:now,approvedBy:myId||'',approvedAt:now});else Object.assign(obj,{pendingApproval:true,doneAt:''});}
    Object.assign(obj,{editedBy:myId||'',editedAt:now});if(await write('tasks',id,obj))nt++;}
  $('#overlay').classList.remove('show');
  flash('تم التقرير ب'+(kd==='تمييز'?'التمييز':'الاستئناف')+' في القضية '+code+'، وهي بانتظار تحديد جلسة'+(nt?' — حُدّث '+nt+' إجراء':''));
  renderQueued='force';render();setTimeout(()=>showHear(code,nn),400);
};
ACT_H.crreportundo=async t=>{
  if(ro()||!isAdmin){flash('الإلغاء للمدير فقط',true);return;}
  const code=t.dataset.code,n=Number(t.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n);
  if(!d||!d.reported||degHasSes(d)||d.verdict){flash('لا يمكن الإلغاء بعد إضافة جلسة أو حكم',true);return;}
  if(!confirm('إلغاء التقرير وحذف درجة «'+((d.info||{}).level||'')+'» من القضية '+code+'؟ (تذهب إلى سلة المحذوفات)'))return;
  const id=degDocId(code,n);
  if(await remove('degrees',id)){try{if(cache.degrees)delete cache.degrees[id];if(live.degrees)delete live.degrees[id];fire('degrees');}catch(e){}
    flash('أُلغي التقرير. الإجراءات التي عُلّمت منجزة بقيت كما هي');setTimeout(()=>showHear(code),400);}
};
// «الجلسات غير المرحّلة»: درجة تمييز مقرر بها بلا جلسة تظهر أيضاً (قاعدة 0.0314 تغطي الاستئناف فقط)، ووسم «بانتظار جلسة»
apNoSesList=(function(f){return function(){const r=f.apply(this,arguments);const seen=new Set(r.map(x=>x.k.id));
  for(const code in HEAR){const k=caseOfCode(code);if(!k||seen.has(k.id))continue;
    (HEAR[code]||[]).forEach(d=>{if(seen.has(k.id)||!d||!d.reported||degHasSes(d)||d.verdict||(d.info&&(d.info.end||d.info.status==='منتهية')))return;
      seen.add(k.id);r.push({k,d,ap:'deg',since:String(d.reported.date||(d.info||{}).date||'').slice(0,10)});});}
  r.sort((a,b)=>(a.since||'9999').localeCompare(b.since||'9999'));return r;};})(apNoSesList);
apNoSesItem=(function(f){return function(x){let h=f.apply(this,arguments);const r=x&&x.d&&x.d.reported;
  if(r){h=h.replace('>استئناف مقرر بلا جلسة</span>','>'+(r.kind==='تمييز'?'تمييز':'استئناف')+' مقرر — بانتظار جلسة</span>');}return h;};})(apNoSesItem);
try{F_AR.reported='التقرير بالطعن';F_AR.rdate='تاريخ التقرير';}catch(e){}
(function(){try{var st=document.createElement('style');st.textContent='.crrbtn{margin-top:4px;padding:3px 10px!important;font-size:12px;border-color:#1f6f43!important;color:#1f6f43}.crrtop{border-color:#1f6f43!important;color:#1f6f43}.crrrec{background:#eef7f1;border-color:#bfe0cb}.tag.crrwait{background:#fde2e2;color:#b42318;font-weight:600;white-space:nowrap}';document.head.appendChild(st);}catch(e){}})();

// ===== v0.0336 (28-12-2026، طلب المدير): «القرار السابق» في شاشة الجلسات =====
// إذا لم يُكتب قرار الجلسة بعد، تعرض البطاقة قرار آخر جلسة سابقة في نفس الدرجة فيها قرار، بعنوان «القرار السابق».
// العرض فقط، لا تغيير في البيانات. الاختبار: node source/tests/prev_dec_test.js
function sesPrevDec(d,s){const k=sesKey(s);let best=null;(d&&d.sessions||[]).forEach(z=>{if(!z||z===s||!String(z.decision||'').trim())return;const zk=sesKey(z);if(zk<k&&(!best||zk>sesKey(best)))best=z;});return best;}
function sesDecTd(x){const own=String(x.s.decision||'').trim();if(own)return `<td>${esc(own)}</td>`;const p=sesPrevDec(x.d,x.s);if(!p)return '<td></td>';return `<td data-label="القرار السابق" title="القرار السابق"><span class="pdlab muted">القرار السابق: </span>${esc(String(p.decision).trim())} <small class="muted pddate">(${esc(p.date||'')})</small></td>`;}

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

APP_V='8fef9f90d2';APP_NUM_S='0.0337';try{document.getElementById('appVer').textContent='الإصدار: 0.0337';}catch(e){}
bootAuth();

// تحديث تقني

(function(){let q=false;const run=()=>{q=false;document.querySelectorAll('.tablewrap td:not([data-nwc])').forEach(x=>{x.setAttribute('data-nwc','');const t=x.textContent.trim();if(t&&t.length<=24&&/^[\d\s:\/\-().APMapm]+$/.test(t))x.classList.add('dnw');});};
new MutationObserver(()=>{if(!q){q=true;requestAnimationFrame(run);}}).observe(document.documentElement,{childList:true,subtree:true});})();

;(function(){try{
  const hn=document.querySelector('header nav'); if(!hn||document.getElementById('bnav'))return;
  const IC={home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    hear:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    tasks:'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5"/>',
    cases:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    mine:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 11.5l2 2 4-4"/>',
    staff:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.6a6.5 6.5 0 0 1 3.5 5.4"/>',
    clients:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17a3.5 3.5 0 0 1 7 0M15 9.5h3M15 13.5h3"/>',
    acc:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M15.5 15h2.5"/>',
    rep:'<path d="M6 20V11M12 20V5M18 20v-6M3 20h18"/>',
    admin:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    analytics:'<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
    idcard:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8.5" cy="11" r="2.3"/><path d="M5 16.5a3.5 3.5 0 0 1 7 0M14.5 10h4M14.5 13.5h4"/>',
    dot:'<circle cx="12" cy="12" r="3"/>'};
  const svg=k=>'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>';
  const MAIN=['home','hear','tasks','cases'];
  const lab=t=>{const b=hn.querySelector('[data-tab="'+t+'"]');return b?String((b.firstChild&&b.firstChild.textContent)||b.textContent).trim():t;};
  const OTHER=[...hn.querySelectorAll('[data-tab]')].map(b=>b.dataset.tab).filter(t=>!MAIN.includes(t));
  const bn=document.createElement('nav');bn.id='bnav';bn.setAttribute('aria-label','التنقل');
  bn.innerHTML=MAIN.map(t=>'<button data-tab="'+t+'">'+svg(t)+'<span class="bl">'+lab(t)+'</span></button>').join('')
    +'<button data-act="bmore" class="bmore" aria-label="المزيد">'+svg('more')+'<span class="bl">المزيد</span><i class="bdot"></i></button>';
  const sh=document.createElement('div');sh.id='bsheet';
  sh.innerHTML='<div class="bsback" data-act="bmoreclose"></div><nav class="bspanel" aria-label="المزيد"><div class="bsgrab"></div>'
    +OTHER.map(t=>'<button data-tab="'+t+'"><span class="bic">'+svg(IC[t]?t:'dot')+'</span><span class="bl">'+lab(t)+'</span><span class="bchev">‹</span></button>').join('')
    +'<button data-act="analytics" style="display:none"><span class="bic">'+svg('analytics')+'</span><span class="bl">تحليل المكتب</span><span class="bchev">‹</span></button>'
    +'<button data-act="lawdocs" class="ldsheet" style="display:none"><span class="bic">'+svg('idcard')+'</span><span class="bl">هوية المحاماة</span><span class="bchev">‹</span></button></nav>';
  document.body.appendChild(sh);document.body.appendChild(bn);
  const pnl=sh.querySelector('.bspanel'),bk=sh.querySelector('.bsback');
  const reset=()=>{pnl.style.transition='';pnl.style.transform='';bk.style.transition='';bk.style.opacity='';};
  const close=()=>{sh.classList.remove('show');reset();};
  // 22-12-2026: القائمة تُغلق بالسحب للأسفل، وبلمس الخلفية المعتمة، وباختيار أي تبويب في الشريط السفلي
  bk.addEventListener('click',close);
  bk.addEventListener('touchend',e=>{if(e.changedTouches.length===1&&(!e.touches||!e.touches.length)){e.preventDefault();close();}},{passive:false});
  bn.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tab]');if(b&&sh.classList.contains('show'))setTimeout(close,0);});
  let dg=null;
  pnl.addEventListener('touchstart',e=>{if(e.touches.length!==1){dg=null;return;}dg={y0:e.touches[0].clientY,t0:Date.now(),on:false,dy:0};},{passive:true});
  pnl.addEventListener('touchmove',e=>{if(!dg)return;if(e.touches.length!==1){dg=null;reset();return;}
    const dy=e.touches[0].clientY-dg.y0;
    if(!dg.on){if(dy>6&&pnl.scrollTop<=0)dg.on=true;else if(Math.abs(dy)>6){dg=null;return;}else return;}
    e.preventDefault();dg.dy=Math.max(0,dy);
    pnl.style.transition='none';pnl.style.transform='translateY('+dg.dy+'px)';
    bk.style.transition='none';bk.style.opacity=String(Math.max(0.15,1-dg.dy/(pnl.offsetHeight||400)));
  },{passive:false});
  const dEnd=()=>{if(!dg)return;const d=dg;dg=null;if(!d.on)return;
    const v=d.dy/Math.max(1,Date.now()-d.t0);
    pnl.style.transition='transform .2s ease-out';bk.style.transition='opacity .2s ease-out';
    if(d.dy>70||v>0.5){pnl.style.transform='translateY(110%)';bk.style.opacity='0';setTimeout(close,200);}
    else{pnl.style.transform='translateY(0px)';bk.style.opacity='';setTimeout(()=>{if(sh.classList.contains('show'))reset();},220);}
  };
  pnl.addEventListener('touchend',dEnd);pnl.addEventListener('touchcancel',dEnd);
  ACT_H.bmore=()=>{reset();sh.classList.toggle('show');};
  ACT_H.bmoreclose=close;
  sh.querySelector('.bspanel').addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(close,0);});
  let q=0;const sync=()=>{q=0;
    [...bn.querySelectorAll('[data-tab]'),...sh.querySelectorAll('[data-tab]')].forEach(b=>{
      const o=hn.querySelector('[data-tab="'+b.dataset.tab+'"]');if(!o)return;
      const on=o.querySelector('.nb');let s=b.querySelector('.nb');
      if(!on){if(s)s.remove();}else{if(!s){s=document.createElement('span');s.className='nb';b.insertBefore(s,b.querySelector('.bchev'));}s.textContent=on.textContent;s.classList.toggle('red',on.classList.contains('red'));}
    });
    const act=hn.querySelector('[data-tab].active');const t=act&&act.dataset.tab;
    bn.querySelector('.bmore').classList.toggle('active',!!t&&!MAIN.includes(t));
    bn.querySelector('.bdot').classList.toggle('on',!!sh.querySelector('.nb'));
  };
  new MutationObserver(()=>{if(!q)q=requestAnimationFrame(sync);}).observe(hn,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style']});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  sync();
}catch(e){}})();

;(function(){try{
  var touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
  if(!touch||!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))return;
  var st=document.createElement('style');
  st.textContent='html{touch-action:pan-x pan-y}@media print{.pzA{transform:none!important;transition:none!important}}';
  document.head.appendChild(st);
  var MAX=5,on=false,d0=0,m0=null,s=1,tx=0,ty=0,els=[],raf=0,lastEnd=0;
  function dist(t){var a=t[0],b=t[1];return Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY);}
  function mid(t){return{x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2};}
  function layers(){var out=[];Array.prototype.forEach.call(document.body.children,function(el){
    if(/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(el.tagName)||el.id==='printArea')return;
    var cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return;
    var r=el.getBoundingClientRect();if(!r.width&&!r.height)return;
    out.push({el:el,ox:m0.x-r.left,oy:m0.y-r.top,sv:[el.style.transform,el.style.transformOrigin,el.style.transition,el.style.willChange]});
  });return out;}
  function paint(){raf=0;var v='translate('+tx+'px,'+ty+'px) scale('+s+')';
    els.forEach(function(o){o.el.style.transform=v;});}
  function start(t){
    if(els.length)restore(true);
    on=true;d0=dist(t)||1;m0=mid(t);s=1;tx=0;ty=0;els=layers();
    els.forEach(function(o){var e=o.el;e.classList.add('pzA');e.style.transition='none';e.style.willChange='transform';e.style.transformOrigin=o.ox+'px '+o.oy+'px';});
  }
  function restore(now){var list=els;els=[];
    list.forEach(function(o){var e=o.el;
      var fin=function(){e.classList.remove('pzA');e.style.transform=o.sv[0];e.style.transformOrigin=o.sv[1];e.style.transition=o.sv[2];e.style.willChange=o.sv[3];};
      if(now||(s<=1.01&&!tx&&!ty)){fin();return;}
      e.style.transition='transform .22s ease-out';e.style.transform='translate(0px,0px) scale(1)';
      var done=false,f=function(){if(done)return;done=true;e.removeEventListener('transitionend',f);fin();};
      e.addEventListener('transitionend',f);setTimeout(f,350);
    });}
  function end(){if(!on)return;on=false;if(raf){cancelAnimationFrame(raf);raf=0;}lastEnd=Date.now();restore(false);}
  document.addEventListener('touchstart',function(e){if(e.touches.length===2){e.preventDefault();start(e.touches);}else if(e.touches.length>2&&on){e.preventDefault();}},{passive:false,capture:true});
  document.addEventListener('touchmove',function(e){
    if(e.touches.length<2){return;}
    e.preventDefault();if(!on){start(e.touches);return;}
    var m=mid(e.touches);s=Math.min(MAX,Math.max(1,dist(e.touches)/d0));
    tx=s>1.01?m.x-m0.x:0;ty=s>1.01?m.y-m0.y:0;
    if(!raf)raf=requestAnimationFrame(paint);
  },{passive:false,capture:true});
  document.addEventListener('touchend',function(e){if(on&&e.touches.length<2)end();},{capture:true});
  document.addEventListener('touchcancel',function(e){if(on&&e.touches.length<2)end();},{capture:true});
  // منع تكبير سفاري الأصلي (يبقى عالقاً) — الآيفون والآيباد
  ['gesturestart','gesturechange','gestureend'].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault();},{passive:false});});
  // لا تُفتح نافذة أو زر بالخطأ عند رفع الأصابع بعد التكبير
  document.addEventListener('click',function(e){if(on||Date.now()-lastEnd<400){e.preventDefault();e.stopPropagation();}},true);
  window.addEventListener('blur',function(){if(on)end();});
  document.addEventListener('visibilitychange',function(){if(on)end();});
  window.addEventListener('beforeprint',function(){if(on||els.length){on=false;restore(true);}});
  // 22-12-2026: الآيفون لا يرسل «اللمس» عند الضغط على مساحة فارغة (خلفية معتمة، فراغ في الصفحة)، فتبقى القوائم المنبثقة مفتوحة.
  // كل طبقة في الصفحة تُعلَّم قابلة للضغط، فتُغلق القوائم عند لمس أي مكان خارجها في كل التطبيق
  var noop=function(){},seen=new WeakSet();
  function mark(){Array.prototype.forEach.call(document.body.children,function(el){if(seen.has(el)||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName))return;seen.add(el);el.addEventListener('click',noop);});}
  st.textContent+='html{-webkit-tap-highlight-color:transparent}';
  mark();new MutationObserver(mark).observe(document.body,{childList:true});
}catch(e){}})();

(function(){try{
  var SEL='input[type=number][step="0.001"]';
  var st=document.createElement('style');
  st.textContent='.kdw{position:relative;display:block;min-width:0}.kdw>input{width:100%;box-sizing:border-box}.kdw.kdon>input{color:transparent!important;-webkit-text-fill-color:transparent!important}.kdo{position:absolute;display:none;align-items:center;pointer-events:none;white-space:nowrap;overflow:hidden;box-sizing:border-box;direction:rtl}.kdw.kdon>.kdo{display:flex}';
  document.head.appendChild(st);
  function txt(v){if(v==null||String(v).trim()==='')return null;var n=Number(v);if(!isFinite(n))return null;n=Math.round(n*1000)/1000;if(n===0)n=0;return n.toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});}
  function wrap(inp){if(inp.parentNode&&inp.parentNode.classList&&inp.parentNode.classList.contains('kdw'))return;var w=document.createElement('span');w.className='kdw';var o=document.createElement('span');o.className='kdo';o.appendChild(document.createElement('span'));inp.parentNode.insertBefore(w,inp);w.appendChild(inp);w.appendChild(o);}
  function sync(inp){var w=inp.parentNode;if(!w||!w.classList||!w.classList.contains('kdw'))return;var o=w.lastChild;var t=txt(inp.value);var on=t!==null&&document.activeElement!==inp;
    if(on){w.classList.remove('kdon');var cs=getComputedStyle(inp);
      o.style.top=inp.offsetTop+'px';o.style.left=inp.offsetLeft+'px';o.style.width=inp.offsetWidth+'px';o.style.height=inp.offsetHeight+'px';
      o.style.paddingLeft=(parseFloat(cs.paddingLeft)+parseFloat(cs.borderLeftWidth))+'px';o.style.paddingRight=(parseFloat(cs.paddingRight)+parseFloat(cs.borderRightWidth))+'px';
      o.style.fontFamily=cs.fontFamily;o.style.fontSize=cs.fontSize;o.style.fontWeight=cs.fontWeight;o.style.color=cs.color;
      var a=cs.textAlign;o.style.justifyContent=(a==='left'||(a==='end'&&cs.direction==='rtl')||(a==='start'&&cs.direction==='ltr'))?'flex-end':(a==='center'?'center':'flex-start');
      var s2='\u2066'+t+'\u2069 د.ك';if(o.firstChild.textContent!==s2)o.firstChild.textContent=s2;}
    w.classList.toggle('kdon',on);}
  function all(){document.querySelectorAll(SEL).forEach(function(i){wrap(i);sync(i);});}
  var q=0;function later(){if(q)return;q=requestAnimationFrame(function(){q=0;all();});}
  ['input','change','focusin','focusout'].forEach(function(n){document.addEventListener(n,function(e){var t=e.target;if(t&&t.matches&&t.matches(SEL)){if(n==='focusout')setTimeout(function(){sync(t);},0);else sync(t);}},true);});
  document.addEventListener('reset',function(){setTimeout(all,0);},true);
  window.addEventListener('resize',later);
  new MutationObserver(later).observe(document.body,{childList:true,subtree:true});
  all();
}catch(e){}})();

;(function(){try{
  var coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  var st=document.createElement('style');
  st.textContent='#docBox{position:relative}#docBox.pdfmode{display:block;min-height:0;padding:8px;overflow:visible}'
   +'#docBox .pdfpages canvas{display:block;width:100%;height:auto;background:#fff;margin:0 auto 10px;box-shadow:0 1px 4px rgba(0,0,0,.18)}'
   +'#docBox .pdfpages canvas:last-child{margin-bottom:0}#docBox iframe.pdfprint{position:absolute!important;left:0;top:0;width:2px!important;height:2px!important;opacity:0;pointer-events:none;border:0}'
   +(coarse?'#docBox:has(>img){display:block;min-height:0;padding:8px}#docBox>img{width:100%;max-width:100%;height:auto}':'');
  document.head.appendChild(st);
  var lib=null,U=function(p){return new URL(p,location.href).href;};
  function load(){return lib||(lib=import(U('pdfjs/pdf.min.mjs')).then(function(m){m.GlobalWorkerOptions.workerSrc=U('pdfjs/pdf.worker.min.mjs');return m;},function(e){lib=null;throw e;}));}
  function fallback(box,url){box.classList.remove('pdfmode');box.innerHTML='<iframe id="docFrame" src="'+url+'" title="الملف"></iframe>';}
  // 23-12-2026: خطوط الملف المضمّنة تُرسم أشكالاً من الملف نفسه (disableFontFace) لا عبر خطوط الآيفون، لأن سفاري كان يعرض حروف توكيلات «توثيق» منفصلة
  // 22-12-2026: ملفات كثيرة (مثل توكيلات «توثيق») لا تضمّ خطوطها العربية، فترسم المكتبة الحروف منفصلة ومتداخلة.
  // نص هذه الخطوط يُخفى من الرسم ويُكتب من جديد كلمات كاملة بخط الجهاز (موصولة ومشكّلة) في مكانه وبعرضه ولونه نفسه
  var AR=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  async function drawPage(m,pg,c,vp){
    var ctx=c.getContext('2d');
    var tc=null,miss={},nMiss=0;
    try{
      await pg.getOperatorList();
      tc=await pg.getTextContent();
      var seen={};tc.items.forEach(function(it){if(it.fontName)seen[it.fontName]=1;});
      Object.keys(seen).forEach(function(n){try{if(pg.commonObjs.has(n)){var f=pg.commonObjs.get(n);if(f&&f.missingFile&&!f.isType3Font){var keys=[];if(f.systemFontInfo&&f.systemFontInfo.loadedName)keys.push(f.systemFontInfo.loadedName);if(f.loadedName)keys.push(String(f.loadedName));if(!keys.length)return;f.disableFontFace=false;miss[n]={keys:keys,bold:/bold|black|heavy|semibold/i.test(String(f.name||''))||!!f.bold,italic:!!f.italic,fam:String(f.name||'').replace(/^[A-Z]{6}\+/,'').replace(/[-,].*$/,'').replace(/MT$|PS$/,'')};nMiss++;}}}catch(e){}});
      // نصلح فقط الخطوط غير المضمّنة التي فيها عربي
      Object.keys(miss).forEach(function(n){if(!tc.items.some(function(it){return it.fontName===n&&AR.test(it.str||'');}))delete miss[n];});
    }catch(e){miss={};}
    var names=Object.keys(miss),rec=[],KEYS=[];names.forEach(function(n){KEYS=KEYS.concat(miss[n].keys);});
    if(names.length){
      var hit=function(font){for(var k=0;k<KEYS.length;k++){var i=font.indexOf(KEYS[k]);if(i>=0){var e=font.charAt(i+KEYS[k].length);if(!/[0-9A-Za-z_]/.test(e))return true;}}return false;};
      var fT=ctx.fillText,sT=ctx.strokeText;
      ctx.fillText=function(t,x,y,w){if(hit(this.font)){try{var mm=this.getTransform();rec.push([mm.a*x+mm.c*y+mm.e,mm.b*x+mm.d*y+mm.f,typeof this.fillStyle==='string'?this.fillStyle:'#000']);}catch(e){}return;}return fT.apply(this,arguments);};
      ctx.strokeText=function(t,x,y,w){if(hit(this.font))return;return sT.apply(this,arguments);};
    }
    await pg.render({canvasContext:ctx,viewport:vp}).promise;
    if(!names.length)return;
    delete ctx.fillText;delete ctx.strokeText;
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    tc.items.forEach(function(it){
      var f=miss[it.fontName];if(!f||!it.str||!it.str.trim())return;
      var tx=m.Util.transform(vp.transform,it.transform),x=tx[4],y=tx[5],fs=Math.hypot(tx[2],tx[3]),ang=Math.atan2(tx[1],tx[0]);
      if(!(fs>0))return;
      var wd=it.width*vp.scale,col='#000',best=1e9;
      for(var r=0;r<rec.length;r++){var p=rec[r],dx=p[0]-x,dy=p[1]-y;if(dx>-fs&&dx<wd+fs&&Math.abs(dy)<fs*0.6){var d=Math.abs(dy)+Math.abs(dx)*0.001;if(d<best){best=d;col=p[2];}}}
      ctx.save();ctx.translate(x,y);if(ang)ctx.rotate(ang);
      ctx.font=(f.italic?'italic ':'')+(f.bold?'bold ':'')+fs.toFixed(2)+'px '+(f.fam?'"'+f.fam+'",':'')+'"Arial","Geeza Pro","Al Nile","Noto Naskh Arabic","DejaVu Sans",sans-serif';
      ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=col;
      // اتجاه السطر نفسه الذي استخرجته المكتبة، فيظهر ترتيب الكلمات والأرقام كما في الملف
      var runs=[[it.str,it.dir==='rtl'?'rtl':'ltr']];
      var w0=0;runs.forEach(function(r){ctx.direction=r[1];r.push(ctx.measureText(r[0]).width);w0+=r[2];});
      if(w0>0&&wd>0){var k=Math.max(0.35,Math.min(2.5,wd/w0));ctx.scale(k,1);}
      var cx=0;runs.forEach(function(r){ctx.direction=r[1];ctx.fillText(r[0],cx,0);cx+=r[2];});
      ctx.restore();
    });
    ctx.restore();
  }
  window.pdfView=async function(box,blob,url){
    box.classList.add('pdfmode');
    // إطار مخفي يبقى للطباعة فقط (زر «طباعة»)
    box.innerHTML='<div class="empty">جارٍ عرض الملف...</div><iframe id="docFrame" class="pdfprint" src="'+url+'" title="" aria-hidden="true" tabindex="-1"></iframe>';
    try{
      var m=await load();
      var doc=await m.getDocument({data:new Uint8Array(await blob.arrayBuffer()),cMapUrl:U('pdfjs/cmaps/'),cMapPacked:true,standardFontDataUrl:U('pdfjs/standard_fonts/'),isEvalSupported:false,disableFontFace:true,useSystemFonts:true}).promise;
      if(!box.isConnected)return;
      var wrap=document.createElement('div');wrap.className='pdfpages';
      var em=box.querySelector('.empty');if(em)em.remove();box.insertBefore(wrap,box.firstChild);
      var W=Math.max(200,wrap.clientWidth||box.clientWidth-16);
      for(var i=1;i<=doc.numPages;i++){
        if(!box.isConnected||!document.body.contains(wrap))break;
        var pg=await doc.getPage(i),v1=pg.getViewport({scale:1}),css=W/v1.width,dpr=Math.min(3,window.devicePixelRatio||1);
        var MAXPX=Math.min(4e6,24e6/doc.numPages),px=v1.width*css*dpr*v1.height*css*dpr;if(px>MAXPX)dpr=dpr*Math.sqrt(MAXPX/px);
        var vp=pg.getViewport({scale:css*dpr}),c=document.createElement('canvas');
        c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);c.setAttribute('aria-label','صفحة '+i+' من '+doc.numPages);
        wrap.appendChild(c);
        await drawPage(m,pg,c,vp);
        pg.cleanup();
      }
      if(!wrap.children.length)fallback(box,url);
    }catch(e){try{console.warn('pdfView',e);}catch(_){}if(box.isConnected)fallback(box,url);}
  };
  window.pdfView.ok=function(){return coarse;};
}catch(e){}})();

;(function(){try{
  var ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p)return;
  var shown=ov.classList.contains('show'),last='';
  function key(){var h=p.querySelector('h2,h3');return h?h.textContent.replace(/\s+/g,' ').trim():'';}
  function top(){ov.scrollTop=0;p.scrollTop=0;}
  new MutationObserver(function(){var s=ov.classList.contains('show');if(s&&!shown){last=key();top();}shown=s;}).observe(ov,{attributes:true,attributeFilter:['class']});
  new MutationObserver(function(){if(!ov.classList.contains('show'))return;var k=key();if(k!==last){last=k;top();}}).observe(p,{childList:true});
}catch(e){}})();

;(function(){try{
  var RE=/(^|[^\d\-\/.])(\d{3,5}(?:-\d{1,3}){1,2})(?![\d\-\/])/g,QUICK=/\d-\d/;
  var SKIP={INPUT:1,TEXTAREA:1,SELECT:1,OPTION:1,SCRIPT:1,STYLE:1,BDI:1,TITLE:1,NOSCRIPT:1};
  function bad(n){for(var a=n.parentNode;a&&a!==document.body;a=a.parentNode){if(a.nodeType!==1)return true;if(SKIP[a.tagName]||a.isContentEditable)return true;}return false;}
  function fix(t){var s=t.data;if(!QUICK.test(s)||bad(t))return;RE.lastIndex=0;var m,last=0,frag=null;
    while((m=RE.exec(s))){var st=m.index+m[1].length,en=st+m[2].length;if(/^\d{4}-\d{2}-\d{2}$/.test(m[2]))continue;
      // التواريخ (2026-12-23) تبقى كما هي
      if(!frag)frag=document.createDocumentFragment();
      if(st>last)frag.appendChild(document.createTextNode(s.slice(last,st)));
      var b=document.createElement('bdi');b.setAttribute('dir','ltr');b.textContent=m[2];frag.appendChild(b);last=en;}
    if(!frag)return;if(last<s.length)frag.appendChild(document.createTextNode(s.slice(last)));t.parentNode.replaceChild(frag,t);}
  function scan(root){if(!root)return;if(root.nodeType===3){fix(root);return;}if(root.nodeType!==1||SKIP[root.tagName])return;
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),l=[],n;while((n=w.nextNode()))if(QUICK.test(n.data))l.push(n);l.forEach(fix);}
  var pend=[],q=0;function run(){q=0;var a=pend;pend=[];a.forEach(function(n){if(n.isConnected)scan(n);});}
  new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='characterData')pend.push(m.target);else m.addedNodes.forEach(function(n){pend.push(n);});});if(!q){q=1;Promise.resolve().then(run);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
  scan(document.body);
  var st=document.createElement('style');st.textContent='bdi[dir=ltr]{unicode-bidi:isolate}@media (max-width:700px){#panel .toolbar label{max-width:100%;min-width:0;box-sizing:border-box}#panel .toolbar label .dtwrap{min-width:0!important;flex:1 1 auto;max-width:100%}html body .reqmenu{width:max-content!important;min-width:200px!important;max-width:calc(100vw - 24px)!important}html body .reqmenu button{white-space:normal}}';document.head.appendChild(st);
}catch(e){}})();

;(function(){try{var st=document.createElement('style');st.textContent='.whon{display:inline-block;max-width:100%;vertical-align:top}@media (max-width:700px){.item .numln>.nwu:last-child{display:block}.item .numln>.nwu:last-child>.nsep{display:none}}';document.head.appendChild(st);}catch(e){}})();

;(function(){try{var st=document.createElement('style');st.textContent='.tag.vmark{background:var(--red-soft);color:var(--red);font-weight:600;margin-inline-start:4px;white-space:nowrap}';document.head.appendChild(st);}catch(e){}})();

// ===== بطاقة بيانات القضية في نوافذ الإجراء =====
function tccData(t,k){
  const out=[];const add=(l,h,w)=>{if(h&&String(h).replace(/<[^>]*>/g,'').trim())out.push({l,h,w:!!w});};
  if(!k){const cid=t&&t.clientId;add('الموكل',cid?esc(clientName(cid)):'');add('المحكمة',t&&t.court?esc(t.court):'');return out;}
  const d=degsNewest(HEAR[k.code]||[])[0];const i=(d&&d.info)||{};const R=degRoles(k,d);
  add('الموكل',esc(caseClientName(k))+(R.c?' <span class="muted">('+esc(R.c)+')</span>':''),1);
  const opp=[];[k.opponent].concat((k.opponents||[]).map(o=>o&&(o.name||o))).forEach(n=>{n=String(n||'').trim();if(n&&!opp.includes(n))opp.push(n);});
  add('الخصم',opp.length?esc(opp.join(' و '))+(R.o?' <span class="muted">('+esc(R.o)+')</span>':''):'',1);
  add('رقم الملف',[k.fileNo,k.code].filter(Boolean).map(x=>esc(x)).join(' / '));
  add('رقم القضية',noOk(i.no)?cnoH(i.no):(i.no?esc(i.no):''));
  add('الرقم الآلي',i.auto?autoLink(i.auto):'');
  add('المحكمة',esc([i.court,i.level?String(i.level).replace(/^(المحكمة|محكمة)\s*/,''):''].filter(Boolean).join(' / ')));
  add('نوع القضية',esc(circTxt(i)||k.ctype||''));
  
  add('الدور / القاعة',esc(i.hall||''));
  add('موضوع القضية',esc(k.subject||''),1);
  const nx=(nextSesMap()||{})[k.code];
  if(nx){const s=nx.s;add('الجلسة القادمة',esc([wday(s.date),s.date].filter(Boolean).join(' '))+(s.time?' — '+esc(fmtTime(s.time)):'')+(s.type&&s.type!=='جلسة محكمة'?' — '+esc(s.type):''),1);}
  if(k.status&&k.status!=='متداولة')add('حالة القضية',esc(k.status));
  return out;
}
function tccHtml(t,k){const rows=tccData(t,k);if(!rows.length)return '';
  return `<div class="tcc"><div class="tcc-h"><b>${k?'بيانات القضية':'بيانات الموكل'}</b>${k?`<span class="noprint"><button type="button" class="sec tcc-open" data-act="opencase" data-id="${esc(k.id)}">📂 فتح القضية</button></span>`:''}</div><div class="tcc-g">${rows.map(r=>`<div class="tcc-r${r.w?' w':''}"><span class="tcc-l">${r.l}:</span><span class="tcc-v">${r.h}</span></div>`).join('')}</div></div>`;}
function tccCase(t,caseId){const id=caseId||(t&&t.caseId)||'';return id?data.cases.find(x=>x.id===id)||null:null;}
function tccPut(t,k){try{const p=$('#panel');if(!p)return;p.querySelectorAll('.tcc,.tcc-mark').forEach(x=>x.remove());
  const at=p.querySelector('.tackinfo')||p.querySelector('.trhead')||p.querySelector('.toolbar');if(!at)return;
  const h=tccHtml(t,k);if(h)at.insertAdjacentHTML('afterend',h);
  if(t&&t.id){const m=document.createElement('span');m.className='tcc-mark';m.hidden=true;m.dataset.task=t.id;p.appendChild(m);}}catch(e){}}
{const _tf=taskForm;taskForm=function(t,caseId){const r=_tf.apply(this,arguments);tccPut(t,tccCase(t,caseId));return r;};}
['taskview','taskrep','taskdone','taskreturn'].forEach(n=>{const f=ACT_H[n];if(typeof f!=='function')return;ACT_H[n]=function(b){const p0=$('#panel'),before=p0?p0.innerHTML:'';const r=f.apply(this,arguments);try{const t=data.tasks.find(x=>x.id===(b&&b.dataset&&b.dataset.id));if(t&&p0&&p0.innerHTML!==before&&$('#overlay').classList.contains('show'))tccPut(t,tccCase(t));}catch(e){}return r;};});
// في نموذج إجراء جديد: تتحدث البطاقة عند اختيار الموكل أو القضية
document.addEventListener('change',e=>{const s=e.target;if(!s||(s.name!=='caseSel'&&s.name!=='clientId'))return;const f=s.closest('form[data-form="task"]');if(!f||f.dataset.case)return;
  setTimeout(()=>{const cs=f.querySelector('select[name="caseSel"]'),cl=f.querySelector('select[name="clientId"]');const k=cs&&cs.value?data.cases.find(x=>x.id===cs.value):null;const id=f.dataset.id;const t=Object.assign({},id?data.tasks.find(x=>x.id===id)||{}:{},{clientId:cl?cl.value:'',caseId:k?k.id:''});const p=$('#panel');const old=p.querySelector('.tcc');if(old)old.remove();const h=tccHtml(t,k);const at=p.querySelector('.tackinfo')||p.querySelector('.toolbar');if(h&&at)at.insertAdjacentHTML('afterend',h);},0);});
// طباعة الإجراء: بيانات القضية + بيانات الإجراء + الإفادات
function taskPrintHtml(t){const k=tccCase(t);const f=$('#panel form[data-form="task"]');
  const fv=n=>{const el=f&&f.elements[n];if(!el)return null;if(el.tagName==='SELECT')return el.selectedOptions[0]?el.selectedOptions[0].text:'';return el.value;};
  const pick=(n,v)=>{const x=fv(n);return x!=null?x:v;};
  const tr=(l,v)=>v&&String(v).trim()?`<tr><th style="width:24%">${l}</th><td>${v}</td></tr>`:'';
  const cr=tccData(t,k).map(r=>tr(r.l,r.h.replace(/<span class="aarr">[^<]*<\/span>/g,''))).join('');
  const st=isPendingT(t)?'بانتظار اعتماد الإنجاز':pick('status',taskStatus(t));
  const ack=t.ackReq&&typeof tackState==='function'?String(tackState(t)||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim():'';
  const act=[tr('الإجراء',esc(pick('title',t.title||''))),tr('أوكل إلى',esc(pick('staffId',staffName(t.staffId)))),tr('تاريخ البدء',esc(pick('start',t.start||''))),tr('تاريخ الانتهاء',esc(pick('due',t.due||t.end||''))),tr('أهمية الإجراء',esc(pick('priority',t.priority||''))),tr('الحالة',esc(st)),tr('الاستلام',esc(ack)),tr('إفادة الإنجاز',esc(t.doneNote||'')),tr('أضافه',esc(byName(t.cby||t.by)||''))].join('');
  const reps=(Array.isArray(t.reports)?t.reports:[]).slice().reverse();
  return (cr?`<h3 style="margin:0 0 2mm">${k?'بيانات القضية':'بيانات الموكل'}</h3><table class="tcc-pt">${cr}</table>`:'')+`<h3 style="margin:4mm 0 2mm">بيانات الإجراء</h3><table class="tcc-pt">${act}</table>`+(reps.length?`<h3 style="margin:4mm 0 2mm">الإفادات</h3><table class="tcc-pt"><tr><th style="width:24%">التاريخ / بواسطة</th><th>الإفادة</th></tr>${reps.map(x=>`<tr><td>${esc(fmtAt(x.at))}<br>${esc(byName(x.by)||'')}</td><td>${esc(x.text||'').replace(/\n/g,'<br>')}</td></tr>`).join('')}</table>`:'');}
{const _pr=ACT_H.print;ACT_H.print=function(b){try{const m=b&&b.closest&&b.closest('#panel')&&$('#panel .tcc-mark[data-task]');const t=m&&data.tasks.find(x=>x.id===m.dataset.task);
  if(t){const k=tccCase(t);savePrint('إجراء'+(k?' — القضية '+k.code:''),taskPrintHtml(t));return;}}catch(e){}return _pr.apply(this,arguments);};}
;(function(){try{var st=document.createElement('style');st.textContent='.tcc{background:var(--blue-soft,#e8f2fc);border:1px solid var(--blue-line,#c9e0f6);border-radius:14px;padding:10px 14px;margin:0 0 12px}.tcc-h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}.tcc-h>b{font-size:15px;color:var(--navy,#2b6cb0)}.tcc-open{padding:5px 12px;white-space:nowrap}.tcc-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 18px;font-size:14px;line-height:1.55}.tcc-r{display:flex;gap:6px;min-width:0;align-items:baseline}.tcc-r.w{grid-column:1/-1}.tcc-l{color:var(--muted);white-space:nowrap;flex:0 0 auto}.tcc-v{font-weight:600;min-width:0;overflow-wrap:anywhere}@media (max-width:700px){.tcc{padding:10px 12px}.tcc-g{grid-template-columns:1fr;font-size:14.5px}}table.tcc-pt{width:100%;border-collapse:collapse;margin-bottom:2mm}table.tcc-pt th,table.tcc-pt td{text-align:right;vertical-align:top}';document.head.appendChild(st);}catch(e){}})();

// ===== ملخص الجلسات: هذا الأسبوع / الأسبوع القادم (الأحد إلى الخميس) =====
function homeWeekDays(mode,t0){if(mode!=='week'&&mode!=='nextweek')return null;
  const add=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const dow=new Date(Date.parse(t0+'T00:00:00Z')).getUTCDay();   // 0 الأحد ... 5 الجمعة، 6 السبت
  let sun=dow>=5?add(t0,7-dow):add(t0,-dow);   // الجمعة والسبت: انتهى الأسبوع الحالي فيُعرض الذي يبدأ الأحد التالي
  if(mode==='nextweek')sun=add(sun,7);
  return [0,1,2,3,4].map(n=>add(sun,n));}
;(function(){try{var st=document.createElement('style');st.textContent='.wkday{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--gray,#f3efe6);border:1px solid #E5DCCB;border-radius:10px;padding:7px 12px;margin:12px 0 6px;font-size:14.5px}.wkday:first-child{margin-top:2px}.wkday>span:last-child{margin-inline-start:auto;color:var(--muted,#6b6b6b);font-size:13.5px;white-space:nowrap}.wkday.wktoday{background:#F3E7CF;border-color:#D9C29A}';document.head.appendChild(st);}catch(e){}})();

// ===== v0.0312: نوع القضية مع رقم الدائرة ملاصقاً لآخر كلمة: «تجاري كلي/23» =====
function circTxt(i){i=i||{};let t=String(i.type||'').trim();const c=String(i.circuit||'').trim();
  t=t.replace(/\s*\/[\s\-\u2013\u2014\u0640._]*$/,'').trim();          // «/ -» و«/ .» و«/» الفارغة تُحذف
  t=t.replace(/\s*\/\s*(?=[0-9\u0660-\u0669])/g,'/');                    // «جنح بلدية / 6» ← «جنح بلدية/6»
  t=t.replace(/\/[0\u0660]+$/,'').trim();                                  // v0.0313: الدائرة «0» تعني غير محددة
  if(c&&!/^[\s\-\u2013\u2014\u0640._0\u0660]*$/.test(c)&&!/\/[0-9\u0660-\u0669]/.test(t))t=t?t+'/'+c:c;
  return t;}
// ===== v0.0312: درجات القضايا المربوطة بالإجراءات تُنزَّل حتى لو كانت القضية منتهية =====
const TDEG_AT={};let TDEG_BUSY=false;
async function ensureTaskDeg(){
  if(DEG_FULL||TDEG_BUSY||!DEG_SYNCED||!data||!(data.tasks||[]).length)return;
  const byId={};(data.cases||[]).forEach(k=>{if(k)byId[k.id]=k;});const now=Date.now();
  const need=[];(data.tasks||[]).forEach(t=>{const k=t&&t.caseId&&byId[t.caseId];const c=k&&k.code?String(k.code):'';
    if(!c||need.includes(c)||(HEAR[c]&&HEAR[c].length)||(TDEG_AT[c]&&now-TDEG_AT[c]<300000))return;need.push(c);});
  if(!need.length)return;TDEG_BUSY=true;need.forEach(c=>TDEG_AT[c]=now);
  try{const all=[];let got=0;
    for(let x=0;x<need.length;x+=80){const part=need.slice(x,x+80);
      const rows=await fetchAll('degrees',null,'&data->>case=in.('+part.map(c=>encodeURIComponent('"'+c.replace(/"/g,'')+'"')).join(',')+')');
      rows.forEach(r=>all.push(r));}
    const m=cache.degrees=cache.degrees||{};all.forEach(r=>{if(!m[r.id]){m[r.id]=r.data;got++;}});if(got){try{GS_IDX=null;}catch(e){}fire('degrees');}
  }catch(e){need.forEach(c=>{TDEG_AT[c]=now-240000;});}   // يعاد المحاولة بعد دقيقة
  finally{TDEG_BUSY=false;}
}
rebuild=(function(f){return function(){const r=f.apply(this,arguments);setTimeout(()=>{try{ensureTaskDeg();}catch(e){}},0);return r;};})(rebuild);

// ===== v0.0314: خانة «الموكل / الخصم» في تصفية الإجراءات (جزئي، يتجاهل الهمزات والتاء المربوطة والتشكيل) =====
function partyHit(t,qv){qv=srchNorm(qv||'').replace(/\s+/g,' ').trim();if(!qv)return true;
  const k=t&&t.caseId?data.cases.find(x=>x.id===t.caseId):null;
  const txt=srchNorm([k?caseClientName(k):'',k&&k.opponent||'',t&&t.clientId?clientName(t.clientId):''].join(' ')).replace(/\s+/g,' ');
  return srchHasN(txt,qv);}   // «عطا الله» تطابق «عطاالله»
// ===== v0.0314: الاستئناف المقرر بلا جلسة يظهر في «الجلسات غير المرحلة» لمراجعته يومياً حتى تُدخل أول جلسة له =====
const AP_FILED_RE=/التقرير\s*بالاستيناف|تقرير\s*(ال)?استيناف|(تم|قمنا\s*ب)\s*(رفع|قيد|تسجيل)\s*(صحيفه\s*)?(ال)?استيناف|قرر(نا)?\s*بالاستيناف/;
function apTxt(x){return srchNorm(x||'').replace(/\s+/g,' ');}
function isApDeg(d){return !!(d&&d.info&&/استيناف/.test(apTxt(d.info.level)));}
function degHasSes(d){return (d&&d.sessions||[]).some(s=>s&&s.date);}
function apTaskFiled(t){if(!t||taskStatus(t)!=='منجز')return false;
  return [t.title,t.doneNote,t.lastRep].concat((t.reports||[]).map(r=>r&&r.text)).some(x=>{const s=apTxt(x);return s&&!/عدم/.test(s)&&AP_FILED_RE.test(s);});}
function apNoSesList(){const out=[],seen={};
  // 1) درجة استئناف مسجلة بلا أي جلسة، ولم يصدر فيها حكم ولم تنتهِ
  for(const code in HEAR){const k=caseOfCode(code);if(!k)continue;
    (HEAR[code]||[]).forEach(d=>{if(!isApDeg(d)||degHasSes(d)||d.verdict||(d.info&&(d.info.end||d.info.status==='منتهية')))return;
      if(seen[k.id])return;seen[k.id]=1;out.push({k,d,ap:'deg',since:String(d.info.date||'').slice(0,10)});});}
  // 2) إجراء منجز «التقرير بالاستئناف» ولم تُسجل بعده درجة استئناف في القضية
  (data.tasks||[]).filter(apTaskFiled).sort((a,b)=>String(b.doneAt||b.start||'').localeCompare(String(a.doneAt||a.start||''))).forEach(t=>{
    const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;if(!k||seen[k.id])return;
    const degs=HEAR[k.code]||[];if(degs.some(isApDeg))return;
    seen[k.id]=1;out.push({k,d:degs[degs.length-1]||null,ap:'task',t,since:t.doneAt?kwDateOf(t.doneAt):String(t.start||'')});});
  out.sort((a,b)=>(a.since||'9999').localeCompare(b.since||'9999'));
  return out;}
function apNoSesItem(x){const i=(x.d&&x.d.info)||{};const t0=today();
  const dd=x.since&&/^\d{4}-\d\d-\d\d$/.test(x.since)?Math.max(0,Math.round((Date.parse(t0)-Date.parse(x.since))/86400000)):null;
  const what=x.ap==='deg'?esc(circTxt(i)||i.level||'محكمة الاستئناف'):'الإجراء: '+esc((x.t&&x.t.title)||'')+(x.t&&x.t.doneNote?' — '+esc(x.t.doneNote):'');
  return `<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d||undefined)}</b><span class="subj">${esc(x.k.subject||'')}</span> <span class="tag" style="background:var(--red-soft);color:var(--red)">استئناف مقرر بلا جلسة</span><br><small>${what}</small>${x.d?`<br><small>${numLine(i)}</small>`:''}</div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br><small>${x.since?'قُرر '+esc(x.since):'<span class="muted">تاريخ التقرير غير مسجل</span>'}</small>${dd!=null?`<br><small style="color:var(--red)">منذ ${dd} يوم</small>`:''}</div></div>`;}
homeData=(function(f){return function(){const r=f.apply(this,arguments);try{const L=apNoSesList();if(L.length)r.unrolled=L.concat(r.unrolled);}catch(e){}return r;};})(homeData);
