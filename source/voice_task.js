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
    staff:data.staff.map(s=>{const l=staffFull(s)||s.name||'';return {id:s.id,label:l,toks:tk('s'+s.id,l)};}),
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
