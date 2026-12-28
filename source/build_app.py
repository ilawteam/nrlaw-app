import re, sys, os, json
import os
HERE=os.path.dirname(os.path.abspath(__file__))
SRC=os.path.join(HERE,'base_index.html')
OUT=os.path.dirname(HERE)
s=open(SRC,encoding='utf-8').read()
css=re.search(r'<style>(.*?)</style>',s,re.S).group(1)
body=re.search(r'<body[^>]*>(.*?)<script>',s,re.S).group(1)
js=re.search(r'<script>(.*)</script>',s,re.S).group(1)

def rep(a,b,cnt=1):
    global js
    assert a in js, 'MISSING: '+a[:90]
    js=js.replace(a,b,cnt)

# 1) لا ملفات بيانات ثابتة في المستودع العام: كل البيانات من القاعدة بعد الدخول
i=js.index("fetch('data/base.json')"); j=js.index("}).catch(()=>{hearLoaded=true;render();});")+len("}).catch(()=>{hearLoaded=true;render();});")
js=js[:i]+"hearLoaded=true;"+js[j:]

rep('<div class="hdr"><div><div class="o">${esc(OFFICE_NAME)}</div><h1>${esc(title)}</h1></div>','<div class="hdr"><div style="display:flex;align-items:center;gap:12px"><img src="${new URL(\'icons/logo.png\',location.href).href}" alt="" style="height:60px;width:auto"><div><div class="o">${esc(OFFICE_NAME)}</div><h1>${esc(title)}</h1></div></div>')
js=js.replace('اربط حسابك بأحد الأفراد لتظهر لك إجراءاتك وجلساتك:','اختر اسمك لتظهر لك إجراءاتك وجلساتك (يربطه المالك تلقائياً عند إنشاء حسابك):')
rep("hidden:'إخفاء',","hidden:'إخفاء',session:'الدخول',meta:'إعدادات',acks:'إقرار',")
# سجل حركات تفصيلي: اسم المستخدم الحقيقي + تفاصيل التغيير
rep("const byName=id=>id?(names[id]||''):'';","const byName=id=>{if(!id)return '';const l=(live.links||{})[id];if(l&&l.staffId){const s=data.staff.find(x=>x.id===l.staffId);if(s)return staffFull(s);}const n=names[id]||'';return /@nrlaw\\.app$/.test(n)?n.replace('@nrlaw.app',''):n;};")
rep("logAudit(existed?'تعديل':'إضافة',col,id,obj);","logAudit(existed?'تعديل':'إضافة',col,id,obj,{details:auditDiff(col,existed?PREV_SNAP:null,obj)});")
rep("  const existed=!!(live[col]&&live[col][id]);","  const existed=!!(live[col]&&live[col][id]);const PREV_SNAP=existed?JSON.parse(JSON.stringify(live[col][id])):null;")
rep("const rows=auditRows.filter(a=>!f||JSON.stringify(a).toLowerCase().includes(f)||(byName(a.by)||'').toLowerCase().includes(f)).map(a=>`<tr><td>${esc(fmtAt(a.at))}</td><td>${esc(byName(a.by)||'مستخدم')}</td><td><span class=\"tag\"${a.action==='حذف'?' style=\"background:var(--red-soft);color:var(--red)\"':''}>${esc(a.action)}</span></td><td>${esc(COL_AR[a.col]||a.col)}</td><td>${esc(a.label||'')}</td></tr>`).join('');",
    "const rows=auditRows.filter(a=>(!auditUser||a.by===auditUser)&&(!auditDay||String(kwOf(a.at)).slice(0,10)===auditDay)&&(!f||JSON.stringify(a).toLowerCase().includes(f)||(byName(a.by)||'').toLowerCase().includes(f))).map(a=>`<tr><td style=\"white-space:nowrap\">${esc(fmtAt(a.at))}</td><td>${esc(byName(a.by)||'مستخدم')}</td><td><span class=\"tag\"${a.action==='حذف'?' style=\"background:var(--red-soft);color:var(--red)\"':''}>${esc(a.action)}</span></td><td>${esc(COL_AR[a.col]||a.col)}</td><td>${esc(a.label||'')}</td><td class=\"adet\">${esc(a.details||'')}</td></tr>`).join('');")
rep("body=`<div class=\"toolbar\"><input id=\"auditQ\" value=\"${esc(auditFilter)}\" placeholder=\"بحث في السجل\" style=\"min-width:240px\"><button class=\"sec\" data-act=\"auditreload\">تحديث</button></div>`+subTable(['الوقت (الكويت)','المستخدم','العملية','النوع','السجل'],rows)",
    "body=`<div class=\"toolbar\"><input id=\"auditQ\" value=\"${esc(auditFilter)}\" placeholder=\"بحث في السجل\" style=\"min-width:200px\"><select id=\"auditUser\"><option value=\"\">كل المستخدمين</option>${[...new Set(auditRows.map(a=>a.by).filter(Boolean))].map(u=>`<option value=\"${esc(u)}\"${auditUser===u?' selected':''}>${esc(byName(u)||u.slice(0,6))}</option>`).join('')}</select><input type=\"date\" id=\"auditDay\" value=\"${esc(auditDay)}\" style=\"width:auto\"><button class=\"sec\" data-act=\"auditreload\">تحديث</button></div>`+subTable(['الوقت (الكويت)','المستخدم','العملية','النوع','السجل','التفاصيل'],rows)")
rep("let adminTab='audit', auditRows=null, trashRows=null, auditFilter='';","let adminTab='audit', auditRows=null, trashRows=null, auditFilter='', auditUser='', auditDay='';")
rep("const noDeg=data.cases.filter(k=>!HEAR[k.code]||","const noDeg=data.cases.filter(k=>k.status==='متداولة').filter(k=>!HEAR[k.code]||")
rep("<div><small>${esc(k.code)} — ${esc(k.start)}</small></div></div>`).join('');","<div style=\"text-align:left\"><button class=\"sec\" data-act=\"opencase\" data-id=\"${esc(k.id)}\">${esc(k.code)}</button><br><small>${esc(k.start)}</small></div></div>`).join('');")
# الطباعة داخل الصفحة (الطباعة عبر ملف منفصل كانت تُمنع بسياسة الأمان)
i=js.index("async function savePrint(title,inner){"); j=js.index("\n}",i)+2
js=js[:i]+"""async function savePrint(title,inner,opt){
  let a=document.getElementById('printArea');if(!a){a=document.createElement('div');a.id='printArea';document.body.appendChild(a);}
  const stamp=fmtAt(kwNow())+' (توقيت الكويت)';
  opt=opt||{};
  // تنسيق موحّد لكل صفحات الطباعة: ترويسة المكتب (الاسم يميناً، الشعار والعنوان في الوسط، التاريخ يساراً)
  // والصفحات المتعددة تُلف بجدول يكرر هامشاً علوياً وسفلياً في كل صفحة (بدل ترويسة المتصفح)
  const head=opt.bare?'':`<div class="phdr"><div class="pr"><div class="po1">مكتب المحامية نادية الرويعي</div><div class="po2">للمحاماة والاستشارات القانونية</div>${opt.sub?`<div class="psub">${esc(opt.sub)}</div>`:''}</div><div class="pc"><img src="icons/logo.png?v=2" alt=""><div class="pt">${esc(title)}</div></div><div class="pl"><div>${esc(fmtAt(kwNow()))}</div>${opt.count!=null?`<div class="pn">العدد : ${esc(String(opt.count))}</div>`:''}</div></div>`;
  const single=!!opt.noFtr;
  a.innerHTML=`<div class="pdoc">${head}${inner}</div>`;
  a.querySelectorAll('.pdoc table:not(.pwrap) td').forEach(x=>{const t=x.textContent.trim();if(t.length<=24&&/^[\\d\\s:\\/\\-().APMapm]+$/.test(t))x.style.whiteSpace='nowrap';});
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
  cfg=cfg||{};const m=cfg.margin||(o==='landscape'?'10mm 10mm 12mm':'12mm 12mm 13mm');const q=x=>'"'+String(x).replace(/["\\\\]/g,'')+'"';
  const num='@bottom-left{content:counter(page) " / " counter(pages);text-align:left;direction:ltr;unicode-bidi:isolate;font-size:9pt;color:#555;font-family:Tahoma,Arial,sans-serif}';
  const run=cfg.run?'@top-right{content:'+q('مكتب المحامية نادية الرويعي')+';font-size:7.5pt;color:#999;font-family:Tahoma,Arial,sans-serif}@top-left{content:'+q(cfg.run)+';font-size:7.5pt;color:#999;font-family:Tahoma,Arial,sans-serif}':'';
  st.textContent='@media print{@page{size:A4 '+o+';margin:'+m+';'+num+run+'}body.printing #printArea{padding:0}}';}
function pickOrient(title,suggest,cols){return new Promise(res=>{
  const w=document.createElement('div');w.id='orientWrap';
  const btn=(o,ic,l,d)=>`<button class="ob${o===suggest?' on':''}" data-o="${o}"><span class="oi ${o}">${ic}</span><b>${l}</b><small>${d}</small>${o===suggest?'<em>مقترح</em>':''}</button>`;
  w.innerHTML=`<div class="obox"><h3>اتجاه الطباعة</h3><div class="muted">${esc(title)}</div><div class="orow">${btn('portrait','','عمودي','للتقارير والنصوص')}${btn('landscape','','أفقي','للجداول العريضة')}</div>${cols>=7?`<div class="muted" style="font-size:12px">الجدول فيه ${cols} أعمدة، والأفقي يجعله أوضح</div>`:''}<button class="sec" data-o="">إلغاء</button></div>`;
  document.body.appendChild(w);
  w.addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b&&e.target!==w)return;const o=b?b.dataset.o:'';w.remove();res(o||null);});
});}
"""+js[j:]
js=js.replace("تلفون المنزل","هاتف المنزل").replace("'الشئون'","'الشؤون'")
# 2) نصوص مرتبطة بـ Claude
rep("القاعدة المشتركة غير متاحة في هذا العرض. افتح النظام من claude.ai وأنت مسجل الدخول. العرض فقط.","تعذر الاتصال بخادم المكتب. تأكد من الإنترنت ثم أعد فتح التطبيق.")
rep("يمكنك العرض فقط. لطلب صلاحية الإدخال اطلب من صاحب النظام منحك صلاحية «مساهم» (Contributor).","حسابك للعرض فقط. لطلب صلاحية الإدخال تواصل مع مدير النظام.")
js=re.sub(r"«اسم المستخدم وكلمة المرور»: الدخول إلى هذا النظام يكون بحساب Claude\.[^<]*",
          "«الدخول إلى التطبيق»: أنشئ له اسم مستخدم وكلمة سر من «السجلات ← المستخدمون» واختر بطاقته وصلاحيته هناك. بعد دخوله أول مرة يفعّل البصمة على جواله ويختار اسمه من «أعمالي».",js,count=1)

# 3) الاسترجاع بدفعات كبيرة (أسرع بكثير على Supabase)
rep("  let fail=0;\n  for(const [c,x] of jobs){","  let fail=0;\n  if(db.bulkSet){const by={};jobs.forEach(([c,x])=>{(by[c]=by[c]||[]).push(x);});for(const c in by){for(let i=0;i<by[c].length;i+=200){const chunk=by[c].slice(i,i+200);try{await db.bulkSet(c,chunk);}catch(e){fail+=chunk.length;}restoring.done+=chunk.length;renderQueued='force';render();}}jobs.length=0;}\n  for(const [c,x] of jobs){")

# 4) زر الخروج وتغيير كلمة السر في الأعلى + تبويب المستخدمين
rep("  try{const tq=await db.collection('trash').limit(1000).get();out.collections.trash=tq.docs.map(d=>Object.assign({id:d.id},d.data()));}catch(e){}",
    "  try{const tq=await db.collection('trash').limit(1000).get();out.collections.trash=tq.docs.map(d=>Object.assign({id:d.id},d.data()));}catch(e){}\n  flash('جارٍ تجهيز النسخة (مع سجل الحركات والإقرارات)...');\n  try{out.collections.audit=await fetchAllRows('audit');}catch(e){flash('تعذر إضافة سجل الحركات إلى النسخة',true);}\n  try{out.collections.acks=await fetchAllRows('acks');}catch(e){flash('تعذر إضافة الإقرارات إلى النسخة',true);}")
rep("ACT_H.backup=async()=>{","// قراءة كل صفوف جدول على دفعات (للأرشفة في النسخة الاحتياطية)\nasync function fetchAllRows(t){const all=[];for(let off=0;off<200000;off+=1000){const {data}=await rest(t+'?select=id,data,updated_at&order=updated_at.asc,id.asc&limit=1000&offset='+off);const a=data||[];a.forEach(r=>all.push({id:r.id,at:r.updated_at,data:r.data}));if(a.length<1000)break;}return all;}\nACT_H.backup=async()=>{")
rep("<p>تنزّل النسخة الاحتياطية كل بيانات النظام المشتركة (الموكلين، القضايا، الدرجات والجلسات المضافة، الأفراد، الإجراءات، المحاسبة) في ملف JSON واحد.","<p>تنزّل النسخة الاحتياطية كل بيانات النظام المشتركة (الموكلين، القضايا، الدرجات والجلسات المضافة، الأفراد، الإجراءات، المحاسبة) ومعها سجل الحركات كاملاً وإقرارات السرية، في ملف JSON واحد. السجل والإقرارات للأرشفة فقط ولا يغيّرهما الاسترجاع.")
rep('<button class="sec" data-act="hear" data-code="${esc(x.code)}">${esc(x.code)}</button><br><small>${esc(x.s.time)}</small>','${noteBtn(x.code,x.d,x.s)} <button class="sec" data-act="hear" data-code="${esc(x.code)}">${esc(x.code)}</button><br><small>${esc(x.s.time)}</small>')
rep('<td>${waBtn(code,s,d)} ${ro()','<td>${noteBtn(code,d,(d.sessions||[])[s.ix]||s)} ${waBtn(code,s,d)} ${ro()')
rep("function cleanForPrint(el){\n  const c=el.cloneNode(true);",
 "function cleanForPrint(el){\n  const c=el.cloneNode(true);\n"
 "  // أزرار تحمل بيانات (كود القضية...) تتحول إلى نص بدل حذفها، وروابط واتساب والتذكير تُحذف\n"
 "  c.querySelectorAll('a.walink,[data-act=remind],[data-act=wa]').forEach(x=>x.remove());\n"
 "  c.querySelectorAll('button').forEach(b=>{const t=b.textContent.trim();if(/^[\\d٠-٩][\\d٠-٩\\-\\/ ]*$/.test(t)||['opencase','hear','openclient','opentask'].includes(b.dataset.act)){const sp=document.createElement('span');sp.textContent=t;b.replaceWith(sp);}});\n"
 "  c.querySelectorAll('a').forEach(a=>{a.textContent=a.textContent.replace(/\\s*↗/g,'');});\n"
 "  c.querySelectorAll('th,td').forEach(x=>{x.style.width='';x.style.minWidth='';x.style.maxWidth='';x.removeAttribute('width');const t=x.textContent.trim();if(t.length<=24&&/^[\\d\\s:\\/\\-().APMapm]+$/.test(t))x.style.whiteSpace='nowrap';});")
rep("const inner=(f.length?`<div class=\"kv\">${f.map(x=>`<div>${esc(x)}</div>`).join('')}</div>`:'')+`<div class=\"muted\" style=\"margin-bottom:6px\">عدد السجلات: ${rows.length}</div><table>",
    "const inner=(f.length?`<div class=\"pfil\">${f.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'')+`<table>")
rep("savePrint(title+(f.length?' — '+f[0].replace('الفترة: ',''):''),inner);","savePrint(title,inner,{count:rows.length});")
rep('  <div class="muted" style="margin:10px 0">كل الجلسات محفوظة في القاعدة المشتركة','  <div class="muted noprint" style="margin:10px 0">كل الجلسات محفوظة في القاعدة المشتركة')
rep('  return `<div class="card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>رول ${esc(wday(nextWorkDay()))}','  return `<div class="card noprint" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>رول ${esc(wday(nextWorkDay()))}')
rep("  if(a==='addcasefor'){$('#overlay').classList.remove('show');","  if(a==='addcasefor'){saveBack();$('#overlay').classList.remove('show');")
rep("  if(a==='showcases'){$('#overlay').classList.remove('show');","  if(a==='showcases'){saveBack();$('#overlay').classList.remove('show');")
rep("${c?'<button class=\"sec\" data-act=\"allcases\">كل القضايا</button> ':''}","${c?'<button class=\"sec\" data-act=\"goback\">✕ إغلاق</button> <button class=\"sec\" data-act=\"allcases\">كل القضايا</button> ':''}")
rep("<td>${esc(k.opponent)}${k.role?` <span class=\"muted\">(${esc(k.role)})</span>`:''}${!caseClient?`<br><small class=\"muted\">الموكل: ${esc(clientName(k.clientId))}</small>`:''}</td>",
    "<td><b>${esc(clientName(k.clientId))}</b>${k.role&&OPP_ROLE[k.role]?` <span class=\"muted\">(${esc(OPP_ROLE[k.role])})</span>`:''}<br><small><span class=\"muted\">الخصم:</span> ${esc(k.opponent)}${k.role?` <span class=\"muted\">(${esc(k.role)})</span>`:''}</small></td>")
rep("(!f.opp||low(k.opponent+' '+(k.opponents||[]).map(o=>o.name).join(' ')).includes(low(f.opp)))","(!f.opp||low(clientName(k.clientId)+' '+k.opponent+' '+(k.opponents||[]).map(o=>o.name).join(' ')).includes(low(f.opp)))")
rep("<th>الخصوم</th>","<th>الموكل / الخصم</th>")
rep("ACT_H.finclient=t=>{finClientId=t.dataset.id;finClientTab=t.dataset.v;","ACT_H.finclient=t=>{finClientId=t.dataset.id;finClientTab=t.dataset.v||'contracts';")
rep("<label class=\"wide\">الملاحظات<input name=\"notes\"></label><button class=\"primary\" type=\"submit\">إضافة توكيل</button></form>",
    "<label class=\"wide\">الملاحظات<input name=\"notes\"></label><label class=\"wide\">ملف التوكيل (PDF أو صورة — اختياري)<input type=\"file\" class=\"poafile\" accept=\"application/pdf,image/jpeg,image/png,image/webp\"><input type=\"hidden\" name=\"filePath\"><input type=\"hidden\" name=\"fileName\"><input type=\"hidden\" name=\"fileType\"><small class=\"muted poastat\"></small></label><button class=\"primary\" type=\"submit\">إضافة توكيل</button></form>")
rep("notes:v.notes}]);\n    return saveClient(id,Object.assign(cur,meta));});","notes:v.notes,file:v.filePath||'',fileName:v.fileName||'',fileType:v.fileType||''}]);\n    return saveClient(id,Object.assign(cur,meta));});")
rep("<td>${esc(p.notes)}</td><td>${ro||!isAdmin?'':`<button class=\"del\" data-act=\"poadel\"","<td>${esc(p.notes)}</td><td>${poaFileBtns(id,i,p,ro)} ${ro||!isAdmin?'':`<button class=\"del\" data-act=\"poadel\"")
rep("cur.poa.splice(ix,1);return saveClient(","window.__poaDelFile=cur.poa[ix]&&cur.poa[ix].file;cur.poa.splice(ix,1);return saveClient(")
rep("if(res){setTimeout(()=>showPoa(c.id),400);}return;}","if(res){if(window.__poaDelFile)storageDel(window.__poaDelFile);window.__poaDelFile=null;setTimeout(()=>showPoa(c.id),400);}else window.__poaDelFile=null;return;}")
rep("<td>${esc(i.clientRole||'')}</td><td>${esc(i.oppRole||'')}</td>","<td>${esc(i.clientRole||OPP_ROLE[i.oppRole||k.role]||'')}</td><td>${esc(i.oppRole||k.role||'')}</td>")
rep('<input name="d_clientRole" value="${esc(i.clientRole||\'\')}">','<input name="d_clientRole" value="${esc(i.clientRole||OPP_ROLE[i.oppRole||((caseOfCode(window.__degCode)||{}).role)]||\'\')}">')
rep('<input name="d_oppRole" value="${esc(i.oppRole||\'\')}">','<input name="d_oppRole" value="${esc(i.oppRole||((caseOfCode(window.__degCode)||{}).role)||\'\')}">')
rep("ACT_H.editdeg=t=>{\n  const code=t.dataset.code,","ACT_H.editdeg=t=>{\n  window.__degCode=t.dataset.code;const code=t.dataset.code,")
rep("ACT_H.newdeg=t=>{","ACT_H.newdeg=t=>{window.__degCode=t.dataset.code;")
rep('<div class="kv"><div><span>المحكمة: </span>${esc(i.court||\'\')}</div><div><span>نوع القضية: </span>','<div class="kv"><div><span>المحكمة: </span>${esc(i.court||\'\')}</div><div><span>صفة الموكل: </span>${esc(i.clientRole||OPP_ROLE[i.oppRole||(k||{}).role]||\'\')}</div><div><span>صفة الخصم: </span>${esc(i.oppRole||(k||{}).role||\'\')}</div><div><span>نوع القضية: </span>')
rep("<div><span>الموكل: </span><b>${esc(c.name||'—')}</b> ${c.phone?","<div><span>الموكل: </span><b>${esc(c.name||'—')}</b>${OPP_ROLE[k.role]?' <span class=\"muted\">('+esc(OPP_ROLE[k.role])+')</span>':''} ${c.phone?")
rep("<div><span>الخصم: </span>${esc(k.opponent||'')}","<div><span>الخصم: </span>${esc(k.opponent||'')}${k.role?' <span class=\"muted\">('+esc(k.role)+')</span>':''}")
rep("<h2>الجلسات — القضية ${esc(code)}${k?' — '+esc(clientName(k.clientId)):''}</h2>","<h2>الجلسات — القضية ${esc(code)}${k?' — '+esc(clientName(k.clientId))+(OPP_ROLE[k.role]?' ('+esc(OPP_ROLE[k.role])+')':''):''}</h2>")
rep("${esc(k.subject)} — الخصم: ${esc(k.opponent)}</div>","${esc(k.subject)} — الخصم: ${esc(k.opponent)}${k.role?' ('+esc(k.role)+')':''}</div>")
rep("""  <div class="cols">
    <div class="card"><h2>عدد القضايا لكل محكمة</h2>${bars(cs,cmax,x=>x)}</div>
    <div class="card"><h2>حالة القضايا</h2>${bars(ss,smax,x=>x,'r')}<h3 style="margin-top:18px">أهم الموكلين (بعدد القضايا)</h3>${bars(ts,tmax,id=>clientName(id))}</div>
  </div>
""","""  ${(window.__ANALYTICS=`<div class="cols">
    <div class="card"><div class="toolbar"><h2>عدد القضايا لكل محكمة</h2><button class="sec" data-act="cardprint" style="font-size:13px;padding:4px 10px">🖨 طباعة</button></div>${bars(cs,cmax,x=>x)}</div>
    <div class="card"><div class="toolbar"><h2>حالة القضايا</h2><button class="sec" data-act="cardprint" style="font-size:13px;padding:4px 10px">🖨 طباعة</button></div>${bars(ss,smax,x=>x,'r')}<h3 style="margin-top:18px">أهم الموكلين (بعدد القضايا)</h3>${bars(ts,tmax,id=>clientName(id))}</div>
  </div>`,'')}
""")
rep("  const unrolled=[], appeal=[];","  const unrolled=[], appeal=[], experts=[];")
rep("    if(last.verdict&&k.status==='متداولة'&&(last.verdict.date||'')>=dayStr(-30)) appeal.push({k,d:last,v:last.verdict});",
    "    if(last.verdict&&k.status==='متداولة'&&(last.verdict.date||'')>=dayStr(-30)) appeal.push({k,d:last,v:last.verdict});\n    // متابعة خبراء - وقف - شطب (تلقائياً): قضايا غير منتهية آخر جلسة فيها وقف أو شطب، أو فيها مرحلة خبراء لم تنتهِ (جلسات خبراء/قرار خبير أو تقرير/إدارة الخبراء) ولم تُحجز للحكم أو للتقرير\n    if(k.status!=='منتهية'&&st!=='منتهية'&&!last.verdict&&!last.info.end){const s0=ses[0]||{};const txt=(s0.decision||'')+' '+(s0.type||'');const expert=ses.some(z=>/خبراء/.test(z.type||'')||/خبير|خبراء|تقرير/.test(z.decision||''))||/خبراء/.test(last.info.level||'');const judging=/للحكم|حجز(ت)?\s*(لل|ل)?(حكم|تقرير)|حجز/.test(s0.decision||'');const m=judging?'':/شطب/.test(txt)?'شطب':/وقف|موقوف/.test(txt)?'وقف':expert?'خبراء':'';if(m)experts.push({k,d:last,s:s0,m});}")
rep("  appeal.sort((a,b)=>(b.v.date||'').localeCompare(a.v.date||''));","  appeal.sort((a,b)=>(a.v.date||'').localeCompare(b.v.date||''));\n  experts.sort((a,b)=>(b.s.date||'').localeCompare(a.s.date||''));")
rep("  return {unrolled,appeal,noDeg,openT};","  return {unrolled,appeal,noDeg,openT,experts};")
rep("  if(homeFollow==='nodeg') follow=","  if(homeFollow==='experts') follow=H.experts.map(x=>`<div class=\"item\"><div><b>${esc(clientName(x.k.clientId))}</b> — ${esc(x.k.subject)} <span class=\"tag\">${esc(x.m)}</span><br><small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')} — آلي ${autoLink(x.d.info.auto)}</small><br><small class=\"muted\">آخر قرار: ${esc(x.s.decision||'—')}</small></div><div style=\"text-align:left\"><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.k.code)}\">${esc(x.k.code)}</button><br><small>${x.s.date?'آخر جلسة '+esc(x.s.date):''}</small></div></div>`).join('');\n  if(homeFollow==='nodeg') follow=")
rep("['nodeg','بدون درجات تقاضٍ']])}<div class=\"scroll\">${follow}</div></div>","['nodeg','بدون درجات تقاضٍ'],['experts','متابعة خبراء - وقف - شطب ('+H.experts.length+')']])}<div class=\"scroll\">${follow}</div></div>")
rep('<label>الدور<input name="d_floor" value="${esc((i.hall||\'\').split(\' / \')[0]||\'\')}"></label>','<label>الدور<input name="d_floor" value="${esc((i.hall||\'\').split(\' / \')[1]||\'\')}"></label>')
rep('<label>القاعة<input name="d_hall" value="${esc((i.hall||\'\').split(\' / \')[1]||\'\')}">','<label>القاعة<input name="d_hall" value="${esc((i.hall||\'\').split(\' / \')[0]||\'\')}">')
rep("const hall=[v.d_floor,v.d_hall].filter(Boolean).join(' / ');","const hall=[v.d_hall,v.d_floor].filter(Boolean).join(' / ');")
rep("const tabs=[['audit','سجل الحركات'],","const tabs=[['users','المستخدمون'],['acks','الإقرارات'],['audit','سجل الحركات'],")
rep("  if(adminTab==='dq') body=dqView();","  if(adminTab==='dq') body=dqView();\n  if(adminTab==='users') body=usersView();\n  if(adminTab==='acks') body=acksView();")

DOCS_JS=r'''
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
    box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="ملف التوكيل"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="ملف التوكيل">`;logAudit('عرض ملف توكيل','clients',cid,{name:p.fileName||''});}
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
    box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="${esc(lab)}"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="${esc(lab)}">`;logAudit('عرض '+lab,'staff',sid,{name:nm});}
  catch(err){const box=document.getElementById('docBox');if(box)box.innerHTML=`<div class="empty">${esc(err.message)}</div>`;}};
ACT_H.lddel=async t=>{if(!isAdmin){flash('الحذف للمدير فقط',true);return;}if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}const sid=t.dataset.id,k=t.dataset.k;
  const res=await ldSave(sid,k,null);if(res.ok){if(res.old&&res.old.file)storageDel(res.old.file);flash('تم حذف '+ldLab(k,sid));logAudit('حذف '+ldLab(k,sid),'staff',sid,{});setTimeout(showLawDocs,400);}};
ACT_H.docdown=t=>{if(!DOC_URL)return;const a=document.createElement('a');a.href=DOC_URL;a.download=t.dataset.n||'توكيل';document.body.appendChild(a);a.click();a.remove();};
'''
MC_JS=r"""
function mcTables(root){if(!root)return;root.querySelectorAll('table').forEach(t=>{if(t.closest('.nprint,.rtab,.phdr,#printArea'))return;const thead=t.tHead;if(!thead)return;const rows=[...thead.rows];const lab=rows.find(r=>!r.querySelector('input,select'))||rows[0];if(!lab)return;const ht=c=>[...c.childNodes].map(n=>n.nodeName==='BR'?' ':n.textContent).join('').replace(/\s+/g,' ').trim();const heads=[...lab.cells].map(ht);if(heads.length<3)return;t.classList.add('mc');rows.forEach(r=>{const f=!!r.querySelector('input,select');r.classList.toggle('mfilter',f);r.classList.toggle('mhead',!f);if(f)[...r.cells].forEach((c,i)=>{c.dataset.label=heads[i]||'';if(!c.querySelector('input,select'))c.classList.add('mempty');});});[...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{let i=0;[...r.cells].forEach(c=>{const sp=c.colSpan||1;if(!c.hasAttribute('data-label'))c.dataset.label=sp>1?'':(heads[i]||'');{const tx=c.textContent.trim();if((!tx||tx==='—'||tx==='-')&&!c.querySelector('button,a,img,input,select'))c.classList.add('mempty');const lb=(c.dataset.label||'').trim(),ch=[...c.children];if(lb&&ch.length&&ch.every(e=>e.tagName==='BUTTON'&&!e.classList.contains('ebtn'))&&[...c.childNodes].every(n=>n.nodeType!==3||!n.textContent.trim())&&ch[0].textContent.trim().startsWith(lb))c.classList.add('mact');}i+=sp;});}));});}
['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el){mcTables(el);let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;mcTables(el);});}).observe(el,{childList:true,subtree:true});}});
"""
MC_CSS=r"""
@media (max-width:700px){
 table.mc,table.mc tbody,table.mc tfoot{display:block;width:100%!important;min-width:0!important}
 table.mc thead{display:block}
 table.mc thead tr.mhead{display:none}
 table.mc thead tr.mfilter{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px}
 table.mc thead tr.mfilter th{display:block;padding:0!important;border:0!important;background:none!important}
 table.mc thead tr.mfilter th.mempty{display:none}
 table.mc thead tr.mfilter th::before{content:attr(data-label);display:block;font-size:11px;color:var(--muted);margin-bottom:2px}
 table.mc thead tr.mfilter input,table.mc thead tr.mfilter select{width:100%!important;min-width:0!important}
 table.mc tr{display:block;border:1px solid var(--line);border-radius:12px;margin:0 0 10px;padding:8px 12px;background:var(--card);box-shadow:0 1px 2px rgba(0,0,0,.04)}
 table.mc tbody tr:nth-child(even){background:var(--card)}
 table.mc td{display:block;position:relative;padding-inline-start:32%!important;min-height:26px;direction:rtl;width:auto!important;min-width:0!important;border:0!important;border-bottom:1px dashed var(--line)!important;padding-top:6px!important;padding-bottom:6px!important;padding-inline-end:0!important;text-align:start!important;white-space:normal!important;word-break:break-word}
 table.mc td:last-child{border-bottom:0!important}
 table.mc td::before{content:attr(data-label);position:absolute;inset-inline-start:0;top:6px;width:30%;font-size:12px;font-weight:600;color:var(--muted)}
 table.mc td[data-label=""]::before{display:none}
 table.mc td[data-label=""]{padding-inline-start:0!important}
 table.mc td.mempty{display:none}
 table.mc td>*{max-width:100%}
 .scroll,.tablewrap{overflow-x:visible!important}
 .card,.grid2>*,.cols>*,.grid>*{min-width:0!important}
 #view,main{overflow-x:hidden}
 header>div:last-of-type{flex-wrap:wrap;width:100%}
 header>div:last-of-type>div:last-child{flex:1 1 100%;order:9}
 header #q{width:100%!important;box-sizing:border-box}
 .anbtn{white-space:nowrap;padding:8px 12px!important;font-size:14px!important}
 #qaWrap>button{white-space:nowrap}
}
"""
LIM_JS=r"""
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
 $('#panel').innerHTML=`<div class="toolbar"><h2>تعديل جلسة — ${esc(code)} — ${esc(k?clientName(k.clientId):'')}</h2><button class="sec" data-act="hear" data-code="${esc(code)}" data-deg="${n}">رجوع</button></div><form class="grid" data-form="sesedit" data-code="${esc(code)}" data-deg="${n}" data-sid="${esc(s.sid||'')}" data-ix="${i}">
 <label>التاريخ<input type="date" name="date" value="${esc(s.date||'')}" required></label>
 <label>الوقت<input name="time" value="${esc(s.time||'')}"></label>
 <label>الحاضر<input name="who" value="${esc(s.who||'')}"></label>
 <label>نوع الجلسة<select name="type">${['جلسة محكمة','جلسة خبراء','شئون','تحقيق','أخرى'].concat(s.type&&!['جلسة محكمة','جلسة خبراء','شئون','تحقيق','أخرى'].includes(s.type)?[s.type]:[]).map(x=>`<option${x===s.type?' selected':''}>${esc(x)}</option>`).join('')}</select></label>
 <label style="grid-column:1/-1">القرار<textarea name="decision" rows="2">${esc(s.decision||'')}</textarea></label>
 <label style="grid-column:1/-1">ملاحظات<textarea name="notes" rows="2">${esc(s.notes||'')}</textarea></label>
 <div style="grid-column:1/-1"><button class="primary">حفظ التعديل</button></div></form>`;
 $('#overlay').classList.add('show');};
FORM_H.sesedit=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);let old=null,blocked=false;
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const i=findSesIx(arr,f.dataset.sid,f.dataset.ix);if(!arr[i])return false;old=Object.assign({},arr[i]);arr[i]=Object.assign(arr[i],{date:v.date,time:v.time,who:v.who,type:v.type,decision:v.decision,notes:v.notes,editBy:myId||'',editAt:kwNow()});return {sessions:arr};});
 if(blocked){limBlock_msg();return;}
 if(ok){logAudit('تعديل جلسة '+(old?old.date:''),'degrees',degDocId(code,n),{old:old&&{date:old.date,time:old.time,type:old.type,decision:old.decision},new:{date:v.date,time:v.time,type:v.type,decision:v.decision}});flash('تم حفظ التعديل');setTimeout(()=>showHear(code,n),400);}};
"""
AN_JS=r'''
// ===== تحليل المكتب: نافذة بإحصاءات المحاكم وحالة القضايا وأهم الموكلين، لكل بطاقة زر طباعة =====
ACT_H.analytics=()=>{if(!window.__ANALYTICS){try{views.home();}catch(e){}}
  $('#panel').innerHTML=`<div class="toolbar"><h2>📊 تحليل المكتب</h2><button class="sec" data-act="close">إغلاق</button></div><div class="muted" style="margin-bottom:10px">حتى تاريخ ${esc(today())} — ${data.cases.length} قضية، ${data.clients.length} موكل</div>${window.__ANALYTICS||'<div class="empty">لا توجد بيانات</div>'}`;$('#overlay').classList.add('show');};
ACT_H.cardprint=t=>{const card=t.closest('.card');if(!card)return;const h=card.querySelector('h2');savePrint((h?h.textContent.trim():'تحليل المكتب'),cleanForPrint(card),{});};
'''
BACK_JS=r'''
// ===== زر «إغلاق» للرجوع إلى الصفحة السابقة كما كانت (مع النافذة المفتوحة إن وُجدت) =====
let BACK=null;
function saveBack(){const ov=document.getElementById('overlay'),p=document.getElementById('panel');let frag=null;
  if(ov&&ov.classList.contains('show')&&p.firstChild){frag=document.createDocumentFragment();while(p.firstChild)frag.appendChild(p.firstChild);}
  BACK={tab,caseClient,scroll:window.scrollY,frag,pscroll:ov?ov.scrollTop:0};}
ACT_H.goback=()=>{const b=BACK;BACK=null;if(!b){caseClient='';renderQueued='force';render();return;}
  tab=b.tab;caseClient=b.caseClient;renderQueued='force';render();setTimeout(()=>window.scrollTo(0,b.scroll||0),30);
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
'''
NOTE_JS=r'''
// ===== نوتة الحضور (الإنابة) لكل جلسة: تُحفظ مع الجلسة وتُطبع في صفحة A4 واحدة =====
function findSes(code,deg,sid,date,time){const d=(HEAR[code]||[]).find(x=>x.deg===deg);if(!d)return {};const s=(d.sessions||[]).find(z=>(sid&&z.sid===sid)||(!sid&&z.date===date&&String(z.time||'')===String(time||'')));return {d,s};}
function noteBtn(code,d,s){return noteBtn1(code,d,s)+' '+updBtn(code,d,s);}
function updBtn(code,d,s){const has=!!(s&&(s.upd||s.updNext||s.updAt||s.updPrintAt));return `<button class="sec nbtn${has?' has':''}" data-act="sesupd" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(s.time||'')}" title="${has?'المستجدات (تم فيها إجراء)':'المستجدات'}">📋</button>`;}
function noteBtn1(code,d,s){const has=!!(s&&(s.note||s.noteLawyer||s.noteNews||s.noteAt));return `<button class="sec nbtn${has?' has':''}" data-act="sesnote" data-code="${esc(code)}" data-deg="${d.deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(s.time||'')}" title="${has?'نوتة الحضور (تم فيها إجراء)':'نوتة الحضور'}">📝</button>`;}
function noteData(code,d,s){const k=caseOfCode(code)||{};const i=d.info||{};const ss=(d.sessions||[]).slice().sort((a,b)=>sesKey(a).localeCompare(sesKey(b)));const ix=ss.indexOf(s);const pv=ix>0?ss[ix-1]:null;
  const hp=String(i.hall||'').split('/').map(x=>x.trim());const orole=i.oppRole||k.role||'';const crole=i.clientRole||OPP_ROLE[orole]||'';
  return {k,i,client:clientName(k.clientId),crole,opp:k.opponent||'',orole,hallNo:hp[0]||'',floor:hp[1]||'',prevDec:(pv&&pv.decision)||s.decision||'',pvDate:(pv&&pv.date)||'',pvDec:(pv&&pv.decision)||''};}
ACT_H.sesnote=t=>{const code=t.dataset.code,deg=Number(t.dataset.deg);const {d,s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s){flash('لم أجد الجلسة',true);return;}
  const n=noteData(code,d,s);const rd=ro();
  $('#panel').innerHTML=`<div class="toolbar"><h2>نوتة الحضور — ${esc(n.client)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="kv"><div><span>الرقم الآلي: </span>${autoLink(n.i.auto)}</div><div><span>القضية: </span>${esc(n.i.no||'')} — ${esc(n.i.type||'')} — ${esc(n.i.court||'')}</div><div><span>الموكل: </span>${esc(n.client)}${n.crole?' ('+esc(n.crole)+')':''}</div><div><span>الخصم: </span>${esc(n.opp)}${n.orole?' ('+esc(n.orole)+')':''}</div><div><span>الجلسة: </span>${esc(s.date)} ${esc(s.time||'')} — ${esc(s.type||'')} — الدور ${esc(n.floor)} القاعة ${esc(n.hallNo)}</div></div>
  <form class="grid" data-form="sesnote" data-code="${esc(code)}" data-deg="${deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}" data-time="${esc(s.time||'')}">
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
   <tr><th>القضية رقم :</th><td class="nval">${esc(n.i.no||'')}${n.i.type?' - '+esc(n.i.type):''}${n.i.court?`<span class="ncourt">${/^محكمة/.test(n.i.court)?'':'محكمة '}${esc(n.i.court)}</span>`:''}</td></tr>
   <tr><th>الرقم الآلي :</th><td class="nval nauto">${esc(n.i.auto||'')}</td></tr>
   <tr><th>اسم الموكل :</th><td class="nval">${esc(n.client)}${n.crole?' ( '+esc(n.crole)+' )':''}</td></tr>
   <tr><th>اسم الخصم :</th><td class="nval">${esc(n.opp)}${n.orole?' ( '+esc(n.orole)+' )':''}</td></tr>
   <tr><th>الجلسة السابقة :</th><td class="nval">${n.pvDate?`<span dir="ltr">${esc(String(n.pvDate).split('-').reverse().join('-'))}</span>&nbsp;&nbsp; `:''}${esc(n.pvDec||(n.pvDate?'':'لا توجد جلسة سابقة'))}</td></tr>
   <tr><th>جلسة يوم :</th><td class="nval"><span dir="ltr">${esc(dmy)}</span>&nbsp;&nbsp; <span dir="ltr">${esc(s.time||'')}</span>&nbsp;&nbsp; ${esc(s.type||'')}&nbsp;&nbsp; الدور : ${esc(n.floor)}&nbsp;&nbsp; القاعة : ${esc(n.hallNo)}</td></tr>
  </table>
  <div class="nsec">للتفضل بإبداء الطلبات الآتية</div><div class="nreq">${lines(v.note,4)}</div>
  <div class="nsec2">مستجدات جلسة اليوم :</div>${lines(v.noteNews,2)}
  <div class="nthanks">وتفضلوا بقبول فائق الاحترام والتقدير</div>
  <div class="nsign">المحامية نادية الرويعي</div></div>`;
  savePrint('نوتة إنابة — '+n.client+' — '+s.date,html,{bare:true,orient:'portrait',margin:'8mm 14mm 10mm',noFtr:true});}
'''
UPD_JS=r'''
// ===== المستجدات: نافذة وورقة بنفس تنسيق نوتة الحضور (النموذج النهائي يُستكمل لاحقاً) =====
ACT_H.sesupd=t=>{const code=t.dataset.code,deg=Number(t.dataset.deg);const {d,s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s){flash('لم أجد الجلسة',true);return;}
  const n=noteData(code,d,s);const rd=ro();
  $('#panel').innerHTML=`<div class="toolbar"><h2>مستجدات — ${esc(n.client)}</h2><button class="sec" data-act="close">إغلاق</button></div>
  <div class="kv kvbig"><div><span>الرقم الآلي: </span>${autoLink(n.i.auto)}</div><div><span>القضية: </span>${esc(n.i.no||'')} — ${esc(n.i.type||'')} — ${esc(n.i.court||'')}</div><div><span>الموكل: </span>${esc(n.client)}${n.crole?' ('+esc(n.crole)+')':''}</div><div><span>الخصم: </span>${esc(n.opp)}${n.orole?' ('+esc(n.orole)+')':''}</div><div><span>الجلسة: </span>${esc(s.date)} ${esc(s.time||'')} — ${esc(s.type||'')} — الدور ${esc(n.floor)} القاعة ${esc(n.hallNo)}</div></div>
  <form class="grid" data-form="sesupd" data-code="${esc(code)}" data-deg="${deg}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date)}" data-time="${esc(s.time||'')}">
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
   <tr><th>القضية رقم :</th><td class="nval">${esc(n.i.no||'')}${n.i.type?' - '+esc(n.i.type):''}${n.i.court?`<span class="ncourt">${/^محكمة/.test(n.i.court)?'':'محكمة '}${esc(n.i.court)}</span>`:''}</td></tr>
   <tr><th>الرقم الآلي :</th><td class="nval nauto">${esc(n.i.auto||'')}</td></tr>
   <tr><th>اسم الموكل :</th><td class="nval">${esc(n.client)}${n.crole?' ( '+esc(n.crole)+' )':''}</td></tr>
   <tr><th>اسم الخصم :</th><td class="nval">${esc(n.opp)}${n.orole?' ( '+esc(n.orole)+' )':''}</td></tr>
   <tr><th>جلسة يوم :</th><td class="nval"><span dir="ltr">${esc(dmy)}</span>&nbsp;&nbsp; <span dir="ltr">${esc(s.time||'')}</span></td></tr>
  </table>
  <div class="nsec">المستجدات والطلبات المطروحة :</div>${blk(txt,4)}
  <div class="nsec2">مستجدات الجلسة القادمة :</div>${blk(nxt,2)}
  <div class="nsign" style="margin-top:6mm">المحامية نادية الرويعي</div></div>`;
  savePrint('المستجدات — '+n.client+' — '+s.date,html,{bare:true,orient:'portrait',margin:'8mm 14mm 10mm',noFtr:true});}
'''
ROLL_JS=r'''
// ===== طباعة رول الجلسات بشكل الورقة المعتمدة في المكتب =====
// كل قضية في ثلاثة أسطر: الجلسة التالية / جلسة الرول (عريضة) / الجلسة السابقة، والجلسات مجمّعة حسب اليوم
const OPP_ROLE=new Proxy({'مدعى عليهم':'مدعي','مستأنف ضدهم':'مستأنف','شاكية':'مشكو ضده','مشكو ضدها':'شاكي','معارضة':'معارض ضده','معارض ضدها':'معارض','متهم معارض':'سلطة الاتهام','متهمة معارضة':'سلطة الاتهام','متهم مستأنف':'سلطة الاتهام','متهمة مستأنفة':'سلطة الاتهام','سلطة الاتهام':'متهم','طاعنة':'مطعون ضده','مطعون ضدها':'طاعن','مستشكلة':'مستشكل ضده','مستشكل ضدها':'مستشكل','مقدم ضدها':'طالب','ملتمس ضدها':'ملتمس','مدعي عليها':'مدعي','مستانف':'مستأنف ضده','جاني':'مجني عليه','شاكي':'مشكو ضده','مشكو ضده':'شاكي','مشكو في حقه':'شاكي','متظلمه':'متظلم ضده','متظلمة':'متظلم ضده','مقدم ضده':'مقدم الطلب','مقدم الطلب':'مقدم ضده','طالبة':'مطلوب ضده','طالب':'مطلوب ضده','ملتمس / ملتمسة':'ملتمس ضده','ملتمسة':'ملتمس ضده','مدعي':'مدعى عليه','مدعية':'مدعى عليه','مدعي عليه':'مدعي','مدعى عليه':'مدعي','مدعى عليها':'مدعي','مدعي عليهم':'مدعي','مستأنف':'مستأنف ضده','مستأنفة':'مستأنف ضده','مستانفة':'مستأنف ضده','مستأنف ضده':'مستأنف','مستأنف ضدها':'مستأنف','متظلم':'متظلم ضده','متظلم ضده':'متظلم','متظلم ضدها':'متظلم','معارض':'معارض ضده','معارض ضده':'معارض','مستشكل':'مستشكل ضده','مستشكل ضده':'مستشكل','ملتمس':'ملتمس ضده','ملتمس ضده':'ملتمس','طاعن':'مطعون ضده','مطعون ضده':'طاعن','متهم':'سلطة الاتهام','متهمة':'سلطة الاتهام','سلطة إتهام':'متهم','مجني عليه':'متهم','مجني عليها':'متهم'},{get:(o,k)=>typeof k==='string'?o[k.trim()]:o[k]});
function rollPrintHtml(list,from,to,extra){
  list=list.slice().sort((a,b)=>sesKey(a.x.s).localeCompare(sesKey(b.x.s))||((a.i.court||'')+(a.i.hall||'')).localeCompare((b.i.court||'')+(b.i.hall||'')));
  const sl=s=>s?`<td class="nw">${esc(s.who||'')}</td><td class="nw">${esc(s.type||'')}</td><td class="nw">${esc(String(s.date||'').split('-').reverse().join('-'))}</td><td class="nw">${esc(s.time||'')}</td><td>${esc(s.decision||'')}</td>`:'<td>-</td><td>-</td><td>-</td><td>-</td><td>-</td>';
  let rows='',day='',n=0,dn=0;
  list.forEach(r=>{const s=r.x.s,k=r.k||{},i=r.i||{};
    if(s.date!==day){day=s.date;dn=0;rows+=`<tr class="rday"><td colspan="9">${esc(wday(day))} ${esc(day)}</td></tr>`;}
    n++;dn++;const ss=(r.x.d.sessions||[]).slice().sort((a,b)=>sesKey(a).localeCompare(sesKey(b)));const ix=ss.findIndex(z=>z===s||(z.date===s.date&&String(z.time||'')===String(s.time||'')));
    const nx=ix>=0?ss[ix+1]:null,pv=ix>0?ss[ix-1]:null;const orole=i.oppRole||k.role||'';const role=i.clientRole||OPP_ROLE[orole]||'';   // الحقل role في القضية = صفة الخصم
    const band=dn%2?'rb':'';
    rows+=`<tr class="${band} rt"><td rowspan="3" class="rno"><div>${esc(String(k.fileNo||'').replace(/^المكتب\s*/,'')||r.x.code)}</div><small>${dn}</small></td><td rowspan="3" class="rpart"><div><b>${esc(clientName(k.clientId))}</b>${role?` (${esc(role)})`:''}</div><div>${esc(k.opponent||'')}${orole&&k.opponent?` (${esc(orole)})`:''}</div></td><td rowspan="3"><div>${esc(i.court||'')}${i.level?' / '+esc(String(i.level).replace(/^(المحكمة|محكمة)\s*/,'')):''}</div><div>${esc(k.subject||'')}</div><div class="nw">${esc(i.hall||'')}</div></td><td rowspan="3"><div>${esc(i.type||'')}</div><div class="nw">${esc(i.no||'')}</div><div class="nw">${esc(i.auto||'')}</div></td>${sl(nx)}</tr>`;
    rows+=`<tr class="${band} rcur">${sl(s)}</tr><tr class="${band} rbt">${sl(pv)}</tr>`;});
  return `<div class="rhdr"><div class="rr"><div class="ro">مكتب المحامية نادية الرويعي</div><div>المحاماة والاستشارات القانونية</div><div>من ${esc(from)} إلى ${esc(to)}${extra?' — '+esc(extra):''}</div></div><div class="rc"><img src="icons/logo.png?v=2" alt=""><div class="rt1">رول الجلسات</div></div><div class="rl"><div>العدد : ${n}</div><div class="rdt">${esc(fmtAt(kwNow()))}</div></div></div>
  <table class="rtab"><thead><tr><th>المكتب</th><th>الموكل / الخصم</th><th>المحكمة / الموضوع / الدائرة</th><th>القضية / الرقم الآلي</th><th>الحضور</th><th>النوع</th><th>التاريخ</th><th>الوقت</th><th>القرار</th></tr></thead><tbody>${rows||'<tr><td colspan="9">لا توجد جلسات</td></tr>'}</tbody></table>`;
}
{const _rp=ACT_H.repprint;ACT_H.repprint=()=>{if(repTab!=='roll')return _rp();
  const from=repFrom||today(),to=repTo||dayStr(7);
  const list=allSessions().filter(x=>x.s.date>=from&&x.s.date<=to&&(!repCourt||(x.d.info||{}).court===repCourt)).map(x=>({x,k:caseOfCode(x.code),i:x.d.info||{}}));
  savePrint('رول الجلسات من '+from+' إلى '+to,rollPrintHtml(list,from,to,repCourt?('المحكمة: '+repCourt):''),{bare:true});};}
ACT_H.rollprint=async t=>{const date=t.dataset.date||nextWorkDay();const rows=rollRows(date);if(!rows.length){flash('لا توجد جلسات يوم '+date,true);return;}
  await savePrint('رول جلسات '+wday(date)+' '+date,rollPrintHtml(rows,date,date),{bare:true});};
'''
ACK_JS=r'''
// ===== إقرار السرية: إلزامي عند أول دخول، يُحفظ ولا يُعدّل، ويُطبع ليُسلَّم لمدير المكتب =====
const ACK_VER='v1';
const ACK_TEXT=__ACK_TEXT__;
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
'''.replace('__ACK_TEXT__',json.dumps(open(os.path.join(HERE,'ack_text.html'),encoding='utf-8').read(),ensure_ascii=False))
app_extra=r'''
// ===== فتح الصفحة المطلوبة عند الضغط على الإشعار =====
let PENDING_LINK=(location.hash||'').length>1?location.hash.slice(1):'';
function takeLink(url){try{const h=new URL(url,location.href).hash.slice(1);if(h){PENDING_LINK=h;tryDeepLink();}}catch(e){}}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='open')takeLink(e.data.url);});
window.addEventListener('hashchange',()=>{if(location.hash.length>1){PENDING_LINK=location.hash.slice(1);tryDeepLink();}});
function tryDeepLink(){
  if(!PENDING_LINK||LOCK.locked||ACK_STATE!=='done'||dbState!=='ok'||!data.cases.length)return;
  const q=new URLSearchParams(PENDING_LINK);PENDING_LINK='';try{history.replaceState(null,'',location.pathname);}catch(e){}
  WELCOME=false;const w=document.getElementById('welcome');if(w)w.remove();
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
const F_AR={name:'الاسم',fn1:'الاسم الأول',fn2:'الاسم الثاني',fn3:'الاسم الثالث',fn4:'الاسم الرابع',fam:'اسم العائلة',phone:'الهاتف',email:'البريد',civilId:'الرقم المدني',status:'الحالة',lawyerId:'المحامي',subject:'الموضوع',opponent:'الخصم',fileNo:'رقم الملف',code:'الكود',start:'تاريخ البدء',end:'تاريخ الانتهاء',due:'تاريخ الانتهاء',title:'الإجراء',staffId:'أوكل إلى',priority:'الأهمية',cost:'التكلفة',notes:'ملاحظات',desc:'الوصف',decision:'القرار',date:'التاريخ',time:'الوقت',who:'الحضور',type:'النوع',amount:'المبلغ',kind:'النوع',no:'الرقم',clientId:'الموكل',role:'الوظيفة',ctype:'التصنيف',nationality:'الجنسية',court:'المحكمة',hall:'القاعة/الدور',auto:'الرقم الآلي',level:'الدرجة',sessions:'الجلسات',verdict:'الحكم',poa:'التوكيلات',docs:'المستندات',moves:'حركة الملف',parties:'الأطراف',exec:'التنفيذ',items:'البنود',installments:'الدفعات',result:'النتيجة',text:'المنطوق',info:'بيانات الدرجة',photo:'الصورة',userId:'حساب الدخول'};
const SKIP_F=new Set(['by','at','id','updated_at','src','autoClosed','prevStatus','autoEnd','doneAt']);
function fv(k,v){if(v==null||v==='')return '—';if(k==='lawyerId'||k==='staffId')return staffName(v);if(k==='clientId')return clientName(v);if(k==='photo')return 'صورة';if(typeof v==='object')return Array.isArray(v)?(v.length+' عنصر'):'…';const t=String(v);return t.length>40?t.slice(0,40)+'…':t;}
function itemSum(k,x){if(!x||typeof x!=='object')return String(x);if(k==='sessions')return [x.date,x.time,x.type,x.decision].filter(Boolean).join(' ');if(k==='poa')return 'توكيل '+(x.no||'');if(k==='moves')return 'إلى '+staffName(x.staffId)+' '+(x.start||'');return String(x.name||x.title||x.desc||x.no||x.date||x.type||'').slice(0,40);}
function auditDiff(col,a,b){
  if(!b)return '';
  if(!a){const keys=Object.keys(b).filter(k=>!SKIP_F.has(k)&&b[k]!==''&&b[k]!=null&&!(Array.isArray(b[k])&&!b[k].length)&&typeof b[k]!=='object').slice(0,6);return keys.map(k=>(F_AR[k]||k)+': '+fv(k,b[k])).join(' | ');}
  const out=[];
  const walk=(x,y,pre)=>{const keys=new Set([...Object.keys(x||{}),...Object.keys(y||{})]);
    keys.forEach(k=>{if(SKIP_F.has(k))return;const o=(x||{})[k],n=(y||{})[k];if(JSON.stringify(o)===JSON.stringify(n))return;const lab=(pre?pre+' / ':'')+(F_AR[k]||k);
      if(Array.isArray(o)||Array.isArray(n)){const A=o||[],B=n||[];const as=new Set(A.map(z=>JSON.stringify(z))),bs=new Set(B.map(z=>JSON.stringify(z)));
        const add=B.filter(z=>!as.has(JSON.stringify(z))),del=A.filter(z=>!bs.has(JSON.stringify(z)));
        if(add.length&&del.length&&add.length===del.length&&add.length===1)out.push(lab+': تعديل «'+itemSum(k,del[0])+'» إلى «'+itemSum(k,add[0])+'»');
        else{add.forEach(z=>out.push(lab+': إضافة «'+itemSum(k,z)+'»'));del.forEach(z=>out.push(lab+': حذف «'+itemSum(k,z)+'»'));}}
      else if((o&&typeof o==='object')||(n&&typeof n==='object')){if(k==='photo'){out.push('تغيير الصورة');return;}walk(o||{},n||{},F_AR[k]||k);}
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
    w.addEventListener('click',e=>{if(e.target.closest('[data-wgo]')||e.target===w){WELCOME=false;w.remove();const t=e.target.closest('[data-wgo]');if(t&&t.dataset.wgo&&t.dataset.wgo!=='home'){tab=t.dataset.wgo;renderQueued='force';render();}}});}
  const ready=dbState==='ok'&&hearLoaded;
  const name=helloName(); const t0=today(); const h=kwHour();
  const greet=h<12?'صباح الخير':(h<17?'نهارك سعيد':'مساء الخير');
  const sid=myStaffId(); const me=sid?data.staff.find(x=>x.id===sid):null; const myName=me?staffFull(me):'';
  const todayS=ready?allSessions().filter(x=>x.s.date===t0).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s))):[];
  const mineS=myName?todayS.filter(x=>normAr(x.s.who)===normAr(myName)):[];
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
      ${card(dl,'طعون تنتهي خلال 7 أيام','red','home')}
    </div>
    ${ready&&list.length?`<div class="wlist"><div class="wlh">${myName&&mineS.length?'جلساتك اليوم':'جلسات اليوم'}</div>${list.map(x=>{const k=caseOfCode(x.code);const i=x.d.info||{};return `<div class="witem"><span>${esc(x.s.time||'')}</span><b>${esc(k?clientName(k.clientId):x.code)}</b><small>${esc(i.court||'')}${i.hall?' — '+esc(i.hall):''}</small></div>`;}).join('')}${(myName&&mineS.length?mineS:todayS).length>5?`<div class="muted" style="text-align:center">و${(myName&&mineS.length?mineS:todayS).length-5} جلسات أخرى</div>`:''}</div>`:(ready?'<div class="muted" style="margin:6px 0 2px">لا توجد جلسات اليوم</div>':'<div class="muted">جارٍ تحميل البيانات…</div>')}
    ${pushSupported()&&!PUSH_ON&&(typeof Notification==='undefined'||Notification.permission!=='denied')?`<button class="sec big" data-act="pushwelcome" style="font-size:16px;padding:12px;border-radius:12px">🔔 فعّل الإشعارات لتصلك الإضافات والتعديلات</button>`:''}
    <button class="primary big" data-wgo="home">ابدأ العمل</button>
    ${!sid&&ready?'<div class="muted" style="font-size:12px">لتظهر لك جلساتك وإجراءاتك الخاصة، اربط حسابك باسمك من «أعمالي».</div>':''}
  </div>`;
}

// ===== إدارة المستخدمين (المالك فقط يغيّر الصلاحيات) =====
let usersRows=null;
const ROLE_AR={owner:'المالك',admin:'مدير',staff:'موظف (إدخال)',viewer:'عرض فقط'};
// المالك يدير كل الحسابات عدا حسابه، والمدير يدير حسابات الموظفين و«عرض فقط» فقط
const canMng=u=>!!u&&u.id!==myId&&(isOwner?u.role!=='owner':(isAdmin&&['staff','viewer'].includes(u.role)));
const roleOpts=()=>Object.entries(ROLE_AR).filter(([k])=>isOwner?k!=='owner':['staff','viewer'].includes(k));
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
  subTable(['البريد','الشخص في الأفراد','الوظيفة','الصلاحية','الحالة',''],usersRows.map(u=>`<tr><td dir="ltr" style="text-align:right">${esc(shown(u.email))}</td><td>${isAdmin&&(isOwner||u.role!=='owner')?`<select class="linkSel" data-uid="${esc(u.id)}"><option value="">— غير مربوط —</option>${data.staff.map(x=>`<option value="${esc(x.id)}"${linked[u.id]===x.id?' selected':''}${Object.entries(linked).some(([uu,ss])=>ss===x.id&&uu!==u.id)?' disabled':''}>${esc(staffFull(x))}</option>`).join('')}</select>`:esc(linked[u.id]?staffName(linked[u.id]):(u.name||''))}</td><td>${esc(linked[u.id]?((data.staff.find(x=>x.id===linked[u.id])||{}).role||''):'—')}</td><td>${canMng(u)?`<select data-uid="${esc(u.id)}" class="roleSel">${roleOpts().map(([k,l])=>`<option value="${k}"${u.role===k?' selected':''}>${l}</option>`).join('')}</select>`:esc(ROLE_AR[u.role]||u.role)}</td><td>${u.active?'<span class="tag">نشط</span>':'<span class="tag" style="background:#fde2e2">موقوف</span>'}</td><td>${canMng(u)?`<button class="sec" data-act="userpass" data-id="${esc(u.id)}" data-n="${esc(shown(u.email))}">تغيير كلمة السر</button> <button class="${u.active?'del':'sec'}" data-act="useractive" data-id="${esc(u.id)}" data-v="${u.active?'0':'1'}">${u.active?'إيقاف':'تفعيل'}</button> <button class="del" data-act="userdel" data-id="${esc(u.id)}">حذف</button>`:''}</td></tr>`).join(''))+
  limBlock()+(()=>{const no=data.staff.filter(x=>!Object.values(linked).includes(x.id));return no.length?`<h3 style="margin-top:16px">أشخاص في الأفراد بدون حساب دخول (${no.length})</h3><p class="muted">هؤلاء يظهرون في القضايا والجلسات والإجراءات لكن لا يدخلون التطبيق. اضغط «إنشاء حساب» بجانب الشخص فتُملأ بياناته في النموذج أعلاه، ثم أكمل البريد وكلمة السر.</p>`+subTable(['الاسم','الوظيفة','البريد','الهاتف',''],no.map(x=>`<tr><td>${esc(staffFull(x))}</td><td>${esc(x.role||'')}</td><td dir="ltr" style="text-align:right">${esc(x.email||'')}</td><td dir="ltr" style="text-align:right">${esc(x.phone||'')}</td><td>${isAdmin?`<button class="sec" data-act="mkacct" data-sid="${esc(x.id)}">إنشاء حساب</button>`:''}</td></tr>`).join('')):'';})();
}
function genPass(){const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';const r=crypto.getRandomValues(new Uint8Array(12));return Array.from(r,x=>a[x%a.length]).join('');}
FORM_H.newuser=async(f,v)=>{if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v.login||'').trim())){flash('اكتب بريداً إلكترونياً صحيحاً',true);return;}try{
  let sid=v.staffId;
  if(!sid){const nm=String(v.name||v.login).trim().replace(/\s+/g,' ');const parts=nm.split(' ');sid='emp-'+uid();
    const code=await finalNo('staff','EMP-','',Math.max(999,maxNum(data.staff,x=>x.code)));
    await write('staff',sid,{id:sid,code,fn1:parts[0]||nm,fn2:parts.length>2?parts.slice(1,-1).join(' '):'',fam:parts.length>1?parts[parts.length-1]:'',name:nm,role:v.job||'',phone:v.phone||'',status:'نشط',joined:today()});}
  else if(v.job||v.phone){const cur=live.staff[sid];if(cur)await write('staff',sid,Object.assign({},cur,v.job?{role:v.job}:{},v.phone?{phone:v.phone}:{}));}
  const r=await adminFn({action:'create',login:v.login,password:v.password,name:v.name,role:v.role,staffId:sid});logAudit('إنشاء حساب','meta',r.id,{name:v.login});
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
document.addEventListener('change',async e=>{const s=e.target.closest&&e.target.closest('.roleSel');if(!s)return;try{await rest('profiles?id=eq.'+s.dataset.uid,{method:'PATCH',body:{role:s.value}});logAudit('تغيير صلاحية','meta',s.dataset.uid,{name:s.value});flash('تم تغيير الصلاحية');}catch(err){flash('تعذر التغيير',true);}usersRows=null;renderQueued='force';render();});
ACT_H.useractive=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}try{await rest('profiles?id=eq.'+t.dataset.id,{method:'PATCH',body:{active:t.dataset.v==='1'}});logAudit(t.dataset.v==='1'?'تفعيل حساب':'إيقاف حساب','meta',t.dataset.id,{name:t.dataset.id});flash('تم');}catch(err){flash('تعذر التنفيذ',true);}usersRows=null;renderQueued='force';render();};
ACT_H.logout=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد الخروج';return;}await signOut();bioForget();location.reload();};
ACT_H.lock=()=>lockNow('');
ACT_H.chpass=()=>{$('#panel').innerHTML=`<div class="toolbar"><h2>تغيير كلمة السر</h2><button class="sec" data-act="close">إغلاق</button></div><form class="grid" data-form="chpass"><label>كلمة السر الجديدة (10 أحرف على الأقل)<input name="p1" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><label>تأكيدها<input name="p2" type="password" minlength="10" required autocomplete="new-password" dir="ltr"></label><button class="primary" type="submit">حفظ</button></form>`;$('#overlay').classList.add('show');};
FORM_H.chpass=async(f,v)=>{if(v.p1!==v.p2){flash('كلمتا السر غير متطابقتين',true);return;}try{await authFetch('user',{password:v.p1},'PUT');flash('تم تغيير كلمة السر');$('#overlay').classList.remove('show');}catch(e){flash('تعذر التغيير: '+e.message,true);}};
ACT_H.bioreset=async t=>{if(!t.dataset.armed){t.dataset.armed='1';t.textContent='تأكيد';return;}try{bioForget();await bioRegister();flash('تم تفعيل البصمة على هذا الجهاز');}catch(e){flash('تعذر تفعيل البصمة: '+(e.message||e),true);}};
'''
rep("  <h3>قضايا متداولة بلا محامٍ (${noLaw.length})","  <h3>هواتف ناقصة أو وهمية (${fake.length})</h3>${subTable(['رقم الموكل','الموكل','الهاتف المسجل','عدد القضايا',''],fake.map(c=>`<tr><td>${esc(clientCode(c))}</td><td>${esc(c.name)}</td><td>${esc(c.phone||'—')}</td><td>${data.cases.filter(k=>k.clientId===c.id).length}</td><td><button class=\"sec\" data-act=\"editclient\" data-id=\"${esc(c.id)}\">تعديل</button></td></tr>`).join(''))}\n  ${(()=>{const n=[];data.cases.forEach(k=>(HEAR[k.code]||[]).forEach(d=>{if(!String((d.info||{}).auto||'').trim())n.push([k,d]);}));return `<h3>درجات تقاضٍ بلا رقم آلي (${n.length})</h3>`+subTable(['القضية','الموكل','الدرجة',''],n.map(([k,d])=>`<tr><td>${esc(k.code)}</td><td>${esc(clientName(k.clientId))}</td><td>${esc((d.info||{}).level||('درجة '+d.deg))}</td><td><button class=\"sec\" data-act=\"opencase\" data-id=\"${esc(k.id)}\">فتح</button></td></tr>`).join(''));})()}\n  <h3>قضايا متداولة بلا محامٍ (${noLaw.length})")
rep("if(b.dataset.tab==='acc'||b.dataset.tab==='admin')b.style.display","if(b.dataset.tab==='acc'||b.dataset.tab==='admin'||b.dataset.tab==='staff')b.style.display")
rep("if(!isAdmin&&(tab==='acc'||tab==='admin'))tab='home';","if(!isAdmin&&(tab==='acc'||tab==='admin'||tab==='staff'))tab='home';")
rep("+sec('الأفراد',r.staff.map(","+sec('الأفراد',(isAdmin?r.staff:[]).map(")
rep("ACT_H.gsstaff=()=>{","ACT_H.gsstaff=()=>{if(!isAdmin)return;")
rep("ses[0].date<t0) unrolled.push","ses[0].date<=t0) unrolled.push")
rep("'f-unrolled':'جلسات مضى تاريخها","'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها")
rep("${ro()||s.date>=today()||(d.info||{}).status==='منتهية'?'':","${ro()||s.date>today()||(d.info||{}).status==='منتهية'?'':")
rep("${ro()||!isAdmin?'':`<button class=\"del\" data-act=\"sesdel\"","${sesEditBtn(code,d,s)} ${ro()||!isAdmin?'':`<button class=\"del\" data-act=\"sesdel\"")
rep("const nw={sid:uid(),date:v.date","const nw={cby:myId||'',sid:uid(),date:v.date")
rep("if(ix>=0)arr[ix].decision=v.decision;arr.push({sid:uid(),date:v.date","if(ix>=0){arr[ix].decision=v.decision;arr[ix].decBy=myId||'';}arr.push({cby:myId||'',sid:uid(),date:v.date")
rep("const existed=!!(live[col]&&live[col][id]);const PREV_SNAP=","const existed=!!(live[col]&&live[col][id]);if(obj&&typeof obj==='object'&&col!=='audit'){if(!existed&&!obj.cby){obj.cby=myId||'';obj.cat=kwNow();}else if(existed&&live[col][id].cby&&!obj.cby){obj.cby=live[col][id].cby;obj.cat=live[col][id].cat;}}const PREV_SNAP=")
# ملخص الجلسات في الرئيسية: الأزرار في سطر واحد
rep('<div style="text-align:left">${noteBtn(x.code,x.d,x.s)} <button class="sec" data-act="hear" data-code="${esc(x.code)}">${esc(x.code)}</button><br><small>${esc(x.s.time)}</small></div>','<div style="text-align:left;flex-shrink:0"><div style="display:flex;flex-wrap:nowrap;gap:6px;align-items:center;justify-content:flex-end;white-space:nowrap">${noteBtn(x.code,x.d,x.s)}<button class="sec" data-act="hear" data-code="${esc(x.code)}">${esc(x.code)}</button></div><small>${esc(x.s.time)}</small></div>')
NPV_JS='\n// ===== عرض النوتة/المستجدات التي تم الإجراء عليها داخل النافذة (بنفس شكل الطباعة) =====\nfunction npvCss(){if(npvCss.c!=null)return npvCss.c;let out=\'\';try{for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules;}catch(e){continue;}for(const r of rs){if(r.media&&/print/.test(r.media.mediaText||\'\')&&r.cssRules){for(const x of r.cssRules){if(x.selectorText&&/\\.nprint|\\.uprint/.test(x.selectorText))out+=x.cssText+\'\\n\';}}}}}catch(e){}return npvCss.c=out;}\nfunction npvCapture(fn){const o=savePrint;let html=\'\';savePrint=function(t,h){html=h;return Promise.resolve();};try{fn();}catch(e){}finally{savePrint=o;}return html;}\nfunction npvShow(t,kind){try{const code=t.dataset.code,deg=Number(t.dataset.deg);const {s}=findSes(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time);if(!s)return;\n  const done=kind===\'note\'?(s.noteAt||s.note||s.noteNews||s.noteLawyer):(s.updAt||s.upd||s.updNext||s.updPrintAt);if(!done)return;\n  const html=npvCapture(()=>kind===\'note\'?printNote(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time,{note:s.note||\'\',noteNews:s.noteNews||\'\'}):printUpd(code,deg,t.dataset.sid,t.dataset.date,t.dataset.time,s.upd||\'\',s.updNext||\'\'));if(!html)return;\n  const p=$(\'#panel\');const at=kind===\'note\'?s.noteAt:(s.updPrintAt&&(!s.updAt||s.updPrintAt>s.updAt)?s.updPrintAt:s.updAt);const by=kind===\'note\'?s.noteBy:(s.updPrintBy||s.updBy);\n  const w=document.createElement(\'div\');w.className=\'npvwrap\';w.innerHTML=`<h3 style="margin:14px 0 6px">${kind===\'note\'?\'النوتة التي تم الإجراء عليها\':\'المستجدات التي تم الإجراء عليها\'}</h3><div class="muted" style="font-size:12px;margin-bottom:6px">${at?\'بتاريخ \'+esc(fmtAt(at)):\'\'}${by?\' — \'+esc(byName(by)||\'\'):\'\'}</div><div class="npvbox"></div>`;\n  p.appendChild(w);const box=w.querySelector(\'.npvbox\');const sr=box.attachShadow({mode:\'open\'});sr.innerHTML=`<style>:host{display:block}.pg{background:#fff;width:182mm;max-width:100%;margin:0 auto;padding:8mm 10mm;box-sizing:border-box}img{max-width:100%}${npvCss()}</style><div class="pg">${html}</div>`;\n}catch(e){}}\n{const _n=ACT_H.sesnote;ACT_H.sesnote=function(t){const r=_n.apply(this,arguments);npvShow(t,\'note\');return r;};}\n{const _u=ACT_H.sesupd;ACT_H.sesupd=function(t){const r=_u.apply(this,arguments);npvShow(t,\'upd\');return r;};}\n'
# صفة الموكل وصفة الخصم: قائمة ثابتة
ROLE_JS='\n// ===== قائمة ثابتة لصفة الموكل وصفة الخصم (مع اقتراح الصفة المقابلة تلقائياً) =====\nconst ROLE_GROUPS=[[\'مدعي\',\'مدعية\',\'مدعى عليه\',\'مدعى عليها\',\'مدعى عليهم\'],[\'مستأنف\',\'مستأنفة\',\'مستأنف ضده\',\'مستأنف ضدها\',\'مستأنف ضدهم\'],[\'طاعن\',\'طاعنة\',\'مطعون ضده\',\'مطعون ضدها\'],[\'مستشكل\',\'مستشكلة\',\'مستشكل ضده\',\'مستشكل ضدها\'],[\'طالب\',\'طالبة\',\'مقدم ضده\',\'مقدم ضدها\'],[\'متظلم\',\'متظلمة\',\'متظلم ضده\',\'متظلم ضدها\'],[\'ملتمس\',\'ملتمسة\',\'ملتمس ضده\',\'ملتمس ضدها\'],[\'شاكي\',\'شاكية\',\'مشكو ضده\',\'مشكو ضدها\'],[\'معارض\',\'معارضة\',\'معارض ضده\',\'معارض ضدها\']];\nconst ROLE_CRIM=[\'متهم\',\'متهمة\',\'متهم معارض\',\'متهمة معارضة\',\'متهم مستأنف\',\'متهمة مستأنفة\',\'مجني عليه\',\'مجني عليها\',\'سلطة الاتهام\'];\nconst CRIM_COUNTER={\'مجني عليه\':\'متهم\',\'مجني عليها\':\'متهم\',\'سلطة الاتهام\':\'متهم\'};\nconst ROLE_OF={};ROLE_CRIM.forEach(r=>{ROLE_OF[r]={g:\'c\',side:/^متهم/.test(r)?\'a\':\'b\'};});ROLE_GROUPS.forEach((g,gi)=>g.forEach((r,ri)=>{ROLE_OF[r]={g:gi,side:ri<2?\'a\':\'b\'};}));\nconst roleNorm=v=>String(v||\'\').trim().replace(/^مدعي عليه$/,\'مدعى عليه\').replace(/^مدعي عليها$/,\'مدعى عليها\').replace(/^مدعي عليهم$/,\'مدعى عليهم\').replace(/^سلطة إتهام$/,\'سلطة الاتهام\');\nfunction roleSel(name,val){val=String(val||\'\').trim();const nv=roleNorm(val);const known=!!ROLE_OF[nv];\n  const og=(t,list)=>`<optgroup label="${t}">${list.map(r=>`<option${r===nv?\' selected\':\'\'}>${r}</option>`).join(\'\')}</optgroup>`;\n  return `<select name="${name}" data-role="1"><option value="">— اختر —</option>${!known&&val?`<option selected value="${esc(val)}">${esc(val)} (قيمة سابقة)</option>`:\'\'}${og(\'رافع الدعوى / الطعن\',ROLE_GROUPS.flatMap(g=>g.slice(0,2)))}${og(\'المرفوع ضده\',ROLE_GROUPS.flatMap(g=>g.slice(2)))}${og(\'الدعاوى الجزائية\',ROLE_CRIM)}</select>`;}\nfunction roleCounter(v){v=roleNorm(v);const o=ROLE_OF[v];if(!o)return \'\';if(o.g===\'c\')return /^متهم/.test(v)?\'سلطة الاتهام\':CRIM_COUNTER[v]||\'\';const g=ROLE_GROUPS[o.g];return o.side===\'a\'?g[2]:g[0];}\ndocument.addEventListener(\'change\',e=>{const t=e.target;if(!t||!t.dataset||t.dataset.role!==\'1\'||!t.form)return;const f=t.form;\n  const pairs={d_clientRole:\'d_oppRole\',d_oppRole:\'d_clientRole\'};const other=f.elements[pairs[t.name]];if(!other)return;\n  const me=ROLE_OF[roleNorm(t.value)],cur=ROLE_OF[roleNorm(other.value)];if(!me)return;\n  if(cur&&cur.g===me.g&&cur.side!==me.side){const oe=f.elements.d_oppRole;if(oe&&f.elements.role&&!f.elements.role.value&&oe.value)f.elements.role.value=oe.value;return;} // المقابل صحيح أصلاً\n  const want=roleCounter(t.value);if(want){other.value=want;}\n  const oppEl=f.elements.d_oppRole;if(oppEl&&f.elements.role&&!f.elements.role.value&&oppEl.value)f.elements.role.value=oppEl.value;},true);\n'
for _a,_b in [('<label>صفة الخصم<input name="role" value="${esc(k.role)}"></label>','<label>صفة الخصم${roleSel(\'role\',k.role)}</label>'),
  ('<label>صفة الخصم<input name="role" placeholder="مدعى عليه"></label>','<label>صفة الخصم${roleSel(\'role\',\'\')}</label>'),
  ('<label>صفة الموكل<input name="d_clientRole" value="${esc(i.clientRole||OPP_ROLE[i.oppRole||((caseOfCode(window.__degCode)||{}).role)]||\'\')}"></label>','<label>صفة الموكل${roleSel(\'d_clientRole\',i.clientRole||OPP_ROLE[i.oppRole||((caseOfCode(window.__degCode)||{}).role)]||\'\')}</label>'),
  ('<label>صفة الخصم<input name="d_oppRole" value="${esc(i.oppRole||((caseOfCode(window.__degCode)||{}).role)||\'\')}"></label>','<label>صفة الخصم${roleSel(\'d_oppRole\',i.oppRole||((caseOfCode(window.__degCode)||{}).role)||\'\')}</label>')]:
    rep(_a,_b)
# تحميل ملف العقد / السند
FILE_JS='\n// ===== تحميل ملف العقد / السند (PDF أو صورة) وعرضه =====\nconst REC_LBL={contracts:\'العقد\',tx:\'السند\',invoices:\'الفاتورة\'};\nfunction recFileBtns(col,o,inForm){const lb=REC_LBL[col]||\'الملف\';let h=\'\';\n  if(o&&o.file)h+=`<button type="button" class="sec" data-act="recview" data-col="${col}" data-id="${esc(o.id)}" title="عرض ملف ${lb}">📄 عرض ${lb}</button> `;\n  if(!ro())h+=`<label class="primary recup" title="تحميل ملف ${lb} (PDF أو صورة)">📎 ${o&&o.file?\'استبدال الملف\':\'تحميل \'+lb}<input type="file" class="recfile" accept="application/pdf,image/jpeg,image/png,image/webp" data-col="${col}" data-id="${inForm?\'\':esc((o&&o.id)||\'\')}" hidden></label>`;\n  return h;}\nfunction recFileField(col,o){return `<div class="wide recfield"><span class="recbtns">${recFileBtns(col,o||{},true)}</span> <span class="recstat muted"></span></div>`;}\ndocument.addEventListener(\'change\',async e=>{const inp=e.target;if(!inp.classList||!inp.classList.contains(\'recfile\')||!inp.files||!inp.files[0])return;\n  const col=inp.dataset.col,lb=REC_LBL[col]||\'الملف\',form=inp.closest(\'form\');const id=inp.dataset.id||(form&&form.dataset.id)||\'\';\n  const st=(form&&form.querySelector(\'.recstat\'))||null;const say=(m,bad)=>{if(st)st.textContent=m;else flash(m,bad);};\n  const sb=form&&form.querySelector(\'button[type=submit]\');if(sb)sb.disabled=true;say(\'جارٍ تحميل الملف...\');\n  try{const r=await uploadDoc(inp.files[0],col+\'/\'+(id||\'new\'));\n    if(id&&live[col]&&live[col][id]){const o=Object.assign({},live[col][id],{file:r.path,fileName:r.name,fileType:r.type});if(await write(col,id,o)){say(\'تم حفظ ملف \'+lb);logAudit(\'تحميل ملف \'+lb,col,id,{name:r.name});if(!form){renderQueued=\'force\';try{showFinClient();}catch(e){try{render();}catch(_){}}}}}\n    else if(form){form._recFile={file:r.path,fileName:r.name,fileType:r.type};say(\'تم تحميل الملف: \'+r.name+\' — سيُحفظ مع \'+lb);}\n  }catch(err){say(err.message||\'تعذر تحميل الملف\',true);}finally{if(sb)sb.disabled=false;inp.value=\'\';}},true);\n{const _c=FORM_H.contract;FORM_H.contract=(f,v,meta)=>_c(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}\n{const _i=FORM_H.invoice;FORM_H.invoice=(f,v,meta)=>_i(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}\n{const _v=FORM_H.voucher;FORM_H.voucher=(f,v,meta)=>_v(f,v,f._recFile?Object.assign({},meta,f._recFile):meta);}\nACT_H.recview=async t=>{const col=t.dataset.col,id=t.dataset.id,o=(live[col]||{})[id];if(!o||!o.file)return;const lb=REC_LBL[col]||\'الملف\';\n  $(\'#panel\').innerHTML=`<div class="toolbar"><h2>ملف ${lb}${o.no?\' — رقم \'+esc(o.no):\'\'}</h2><div><button class="primary" data-act="docprint">🖨 طباعة</button> <button class="sec" data-act="docopen">فتح في نافذة</button> <button class="sec" data-act="docdown" data-n="${esc(o.fileName||lb)}">⬇ تنزيل</button> <button class="sec" data-act="close">إغلاق</button></div></div><div id="docBox" class="docbox"><div class="empty">جارٍ تحميل الملف...</div></div>`;$(\'#overlay\').classList.add(\'show\');\n  try{const blob=await storageGet(o.file);if(DOC_URL)URL.revokeObjectURL(DOC_URL);DOC_URL=URL.createObjectURL(blob);const box=document.getElementById(\'docBox\');if(!box)return;box.dataset.type=blob.type||o.fileType||\'\';\n    box.innerHTML=/pdf/.test(box.dataset.type)?`<iframe id="docFrame" src="${DOC_URL}" title="ملف ${lb}"></iframe>`:`<img id="docImg" src="${DOC_URL}" alt="ملف ${lb}">`;logAudit(\'عرض ملف \'+lb,col,id,{name:o.fileName||\'\'});}\n  catch(err){const box=document.getElementById(\'docBox\');if(box)box.innerHTML=`<div class="empty">${esc(err.message)}</div>`;}};\n'
rep('<div style="margin-top:12px"><button class="primary" type="submit">حفظ العقد</button></div></form>`;','${recFileField(\'contracts\',k)}<div style="margin-top:12px"><button class="primary" type="submit">حفظ العقد</button></div></form>`;')
rep('''<button class="primary" type="submit">${o.id?'حفظ':'إضافة سند '+kind}</button>''','''${recFileField('tx',o)}<button class="primary" type="submit">${o.id?'حفظ':'إضافة سند '+kind}</button>''')
rep('''<td>${ro()?'':`<button class="sec" data-act="editcontract" data-id="${esc(k.id)}">✎</button> `}${delBtn('contracts',k.id)}</td></tr>`;}).join('');''','''<td>${recFileBtns('contracts',k)} ${ro()?'':`<button class="sec" data-act="editcontract" data-id="${esc(k.id)}">✎</button> `}${delBtn('contracts',k.id)}</td></tr>`;}).join('');''')
rep('''<td><button class="sec" data-act="printvoucher" data-id="${esc(t.id)}">طباعة</button> ''','''<td>${recFileBtns('tx',t)} <button class="sec" data-act="printvoucher" data-id="${esc(t.id)}">طباعة</button> ''')
rep("""<button type="button" class="sec" data-act="invadd">+ بند</button> <button class="primary" type="submit">حفظ الفاتورة</button></form>`);""","""<button type="button" class="sec" data-act="invadd">+ بند</button> ${recFileField('invoices',{})}<button class="primary" type="submit">حفظ الفاتورة</button></form>`);""")
rep("""<td><button class="sec" data-act="printinv" data-id="${esc(i.id)}">طباعة</button> ""","""<td>${recFileBtns('invoices',i)} <button class="sec" data-act="printinv" data-id="${esc(i.id)}">طباعة</button> """)
# الخصم إلزامي عند تعديل القضية أيضاً
rep('<label>الخصم الرئيسي<input name="opponent" value="${esc(k.opponent)}"></label>','<label>الخصم الرئيسي *<input name="opponent" required value="${esc(k.opponent)}"></label>')
DQ_JS='\n// ===== جودة البيانات: آخر إغلاق جماعي (مع تراجع لكل قضية) + موكلون بلا توكيل =====\nfunction dqLastClose(){const m=((live.meta||{}).lastBulkClose)||{};const ids=new Set(m.ids||[]);const list=data.cases.filter(k=>ids.has(k.id)).sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true}));\n  if(!list.length)return \'\';const rows=list.map(k=>{const ds=HEAR[k.code]||[];const last=ds[ds.length-1]||{};const v=last.verdict||{};const closed=k.status===\'منتهية\'&&k.autoClosed;\n   return `<tr><td>${esc(k.code)}</td><td>${esc(clientName(k.clientId))}</td><td>${esc(k.opponent||\'\')}</td><td>${esc((last.info||{}).level||\'\')}</td><td>${esc(v.date||\'\')}</td><td>${esc(v.result||\'\')}</td><td>${esc(String(v.text||\'\').slice(0,70))}</td><td>${closed?(ro()?\'منتهية\':`<button class="sec" data-act="undoone" data-id="${esc(k.id)}">إعادة إلى متداولة</button>`):esc(k.status||\'\')}</td><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح</button></td></tr>`;}).join(\'\');\n  return `<h3>قضايا أُغلقت في الإغلاق الجماعي الأخير (${list.length}) — ${esc(fmtAt(m.at||\'\'))}</h3><div class="muted" style="margin-bottom:6px">أُغلقت لأن حكم آخر درجة صدر قبل أكثر من 60 يوماً ولا جلسة قادمة. لإعادة قضية بعينها اضغط «إعادة إلى متداولة».</div>`+subTable([\'القضية\',\'الموكل\',\'الخصم\',\'آخر درجة\',\'تاريخ الحكم\',\'النتيجة\',\'الحكم\',\'الحالة\',\'\'],rows);}\nfunction dqNoPoa(){const cc={};data.cases.forEach(k=>{(cc[k.clientId]=cc[k.clientId]||[]).push(k);});\n  const list=data.clients.filter(c=>cc[c.id]&&!(c.poa||[]).length).map(c=>({c,all:cc[c.id],act:cc[c.id].filter(k=>k.status===\'متداولة\').length})).sort((a,b)=>b.act-a.act||String(clientCode(a.c)).localeCompare(String(clientCode(b.c))));\n  return `<h3>موكلون لهم قضايا وليس لهم توكيل (${list.length}) — منهم ${list.filter(x=>x.act).length} لهم قضايا متداولة</h3>`+subTable([\'رقم الموكل\',\'الموكل\',\'القضايا\',\'المتداولة\',\'أرقام القضايا\',\'\'],list.map(x=>`<tr><td>${esc(clientCode(x.c))}</td><td>${esc(x.c.name)}</td><td>${x.all.length}</td><td>${x.act?\'<b>\'+x.act+\'</b>\':\'0\'}</td><td>${esc(x.all.map(k=>k.code).join(\'، \'))}</td><td><button class="sec" data-act="editclient" data-id="${esc(x.c.id)}">فتح البطاقة</button></td></tr>`).join(\'\'));}\nACT_H.undoone=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);if(!k)return;t.disabled=true;if(await saveCase(k,cur=>{cur.status=cur.prevStatus||\'متداولة\';if(cur.autoEnd)cur.end=\'\';delete cur.autoClosed;delete cur.prevStatus;delete cur.autoEnd;return cur;})){flash(\'أُعيدت القضية \'+k.code+\' إلى متداولة\');setTimeout(()=>{renderQueued=\'force\';render();},400);}else t.disabled=false;};\n'
rep("  <h3>هواتف ناقصة أو وهمية (${fake.length})</h3>","  ${dqLastClose()}${dqNoPoa()}<h3>هواتف ناقصة أو وهمية (${fake.length})</h3>")
rep("if(n%20===0)await sleep(300);}flash('حُدّثت '+n+' قضية');};","if(n%20===0)await sleep(300);}try{await write('meta','lastBulkClose',{id:'lastBulkClose',ids:list.map(k=>k.id),at:kwNow(),by:myId||''});}catch(e){}flash('حُدّثت '+n+' قضية');};")
PG_JS="\n// ===== القوائم الطويلة: عرض أول 100 صف مع زر «عرض الكل» (أسرع في الرسم) =====\nconst PG_N=100,PG_ALL=new Set();\nfunction pgTables(root){if(!root)return;root.querySelectorAll('table').forEach((t,ix)=>{if(t.dataset.pg||t.closest('.nprint,#printArea,.phdr'))return;const tb=t.tBodies[0];if(!tb)return;const rows=[...tb.rows];if(rows.length<=PG_N+20||t.querySelector('td[rowspan],th[rowspan]'))return;\n  t.dataset.pg='1';const key=(typeof tab!=='undefined'?tab:'')+':'+ix;if(PG_ALL.has(key))return;\n  rows.slice(PG_N).forEach(r=>r.classList.add('pghid'));const b=document.createElement('button');b.type='button';b.className='sec pgmore';b.textContent='عرض الكل ('+rows.length+' صفاً) — المعروض الآن أول '+PG_N;\n  b.onclick=()=>{PG_ALL.add(key);rows.forEach(r=>r.classList.remove('pghid'));b.remove();};(t.closest('.tablewrap,.scroll')||t).after(b);});}\n(()=>{const v=document.getElementById('view');if(!v)return;new MutationObserver(()=>pgTables(v)).observe(v,{childList:true,subtree:true});})();\n"
CO_JS='\n// ===== أكثر من موكل في القضية الواحدة: الحقل coClients (قائمة أرقام موكلين إضافيين) =====\nfunction caseHasClient(k,id){return !!k&&(k.clientId===id||(k.coClients||[]).includes(id));}\nfunction caseClientName(o){if(!o)return \'—\';const ex=(o.coClients||[]).filter(x=>x&&x!==o.clientId);const nm=id=>(clientMap[id]||{}).name||\'—\';return ex.length?[nm(o.clientId)].concat(ex.map(nm)).join(\' و \'):nm(o.clientId);}\nfunction coClientsHtml(k){const ex=(k.coClients||[]).filter(x=>x&&x!==k.clientId);let h=ex.map(id=>` <span class="tag">و ${esc(clientName(id))}${ro()?\'\':` <button type="button" class="sec" style="padding:0 6px" data-act="codel" data-id="${esc(k.id)}" data-c="${esc(id)}" title="إزالة من القضية">×</button>`}</span>`).join(\'\');\n  if(!ro())h+=` <span class="coaddwrap"><button type="button" class="sec" style="padding:2px 8px" data-act="coadd" data-id="${esc(k.id)}" title="إضافة موكل آخر إلى هذه القضية">+ موكل</button></span>`;return h;}\nACT_H.coadd=t=>{const w=t.closest(\'.coaddwrap\');const dl=document.getElementById(\'dl_coclients\')||(()=>{const d=document.createElement(\'datalist\');d.id=\'dl_coclients\';document.body.appendChild(d);return d;})();\n  dl.innerHTML=data.clients.map(c=>`<option value="${esc(clientCode(c)+\' — \'+c.name)}"></option>`).join(\'\');\n  w.innerHTML=`<input class="coin" list="dl_coclients" placeholder="رقم الموكل أو اسمه" style="width:240px;padding:4px 8px"> <button type="button" class="primary" style="padding:4px 12px" data-act="cosave" data-id="${esc(t.dataset.id)}">إضافة</button>`;w.querySelector(\'.coin\').focus();};\nACT_H.cosave=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);const v=String((t.closest(\'.coaddwrap\').querySelector(\'.coin\')||{}).value||\'\').trim();if(!k||!v)return;\n  const code=v.split(\' — \')[0].trim();const c=data.clients.find(c=>clientCode(c)===code)||data.clients.find(c=>srchNorm(c.name)===srchNorm(v.split(\' — \').pop()));\n  if(!c){flash(\'لم أجد الموكل — اختره من القائمة\',true);return;}if(caseHasClient(k,c.id)){flash(\'الموكل موجود في القضية\',true);return;}\n  if(await saveCase(k,cur=>{cur.coClients=(cur.coClients||[]).concat(c.id);return cur;})){flash(\'أُضيف \'+c.name+\' إلى القضية \'+k.code);setTimeout(()=>openCase(k.id),400);}};\nACT_H.codel=async t=>{const k=data.cases.find(x=>x.id===t.dataset.id);if(!k)return;if(!t.dataset.armed){t.dataset.armed=\'1\';t.textContent=\'تأكيد الإزالة\';return;}\n  if(await saveCase(k,cur=>{cur.coClients=(cur.coClients||[]).filter(x=>x!==t.dataset.c);return cur;})){flash(\'أُزيل الموكل من القضية\');setTimeout(()=>openCase(k.id),400);}};\n'
EXP_JS="\n// جلسة خبراء ← الحضور «محمود بركات» تلقائياً عند اختيار النوع\ndocument.addEventListener('change',e=>{const t=e.target;if(!t||t.name!=='type'||!t.form)return;const w=t.form.elements.who;if(!w||!/خبر/.test(t.value||''))return;\n  const opt=[...(w.options||[])].find(o=>/محمود بركات/.test(o.value||o.textContent));if(opt)w.value=opt.value;else if(w.tagName==='INPUT')w.value='محمود بركات';},true);\n"
REQ_JS='\n// ===== طلب جديد: طلب تجديد من الوقف / من الشطب (ملف وورد يُملأ من بيانات الدرجة) =====\nconst REQ_DEF={"CIRCUIT": "(الدائرة وفقا لدرجة القضية المتداولة)", "NO": "(رقم القضية)", "AUTO": "( الرقم الالي للقضية)", "PLAINTIFF": "(الصفة / اسم المدعي – المستأنف)", "DEFENDANT": "(الصفة / اسم المدعي عليه – المستأنف ضده)", "DATE": "(تاريخ الحكم بالوقف)", "CROLE": "(صفة الموكل)", "OPP": "( صفة الخصم / اسم الخصم )", "CLIENT": "(صفة الموكل / اسم الموكل)"};\nconst REQ_KIND={waqf:{file:\'templates/renew_waqf.docx\',title:\'طلب تجديد من الوقف\',rx:/وقف|موقوف/},shatb:{file:\'templates/renew_shatb.docx\',title:\'طلب تجديد من الشطب\',rx:/شطب/}};\nconst PLAINT_RX=/^(مدع(ي|ية|ٍ)?|المدعي(ة)?|مستأنف(ة)?|مستانف(ة)?|طاعن(ة)?|متظلم(ة|ه)?|شاكي(ة)?|مستشكل(ة)?|ملتمس(ة)?|معارض(ة)?|طالب(ة)?|مقدم الطلب)$/;\nfunction reqCrc(u8){let c,t=reqCrc.t;if(!t){t=reqCrc.t=new Uint32Array(256);for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}}c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=t[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}\nfunction reqZip(buf,docXml){// يعيد بناء ملف الوورد مع استبدال word/document.xml فقط، وتُنسخ باقي الأجزاء كما هي\n  const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error(\'قالب تالف\');\n  const cnt=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const td=new TextDecoder(),ents=[];\n  for(let i=0;i<cnt;i++){const m=dv.getUint16(p+10,true),crc=dv.getUint32(p+16,true),cs=dv.getUint32(p+20,true),us=dv.getUint32(p+24,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);const nb=u.slice(p+46,p+46+nl),name=td.decode(nb);const ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true);ents.push({m,crc,cs,us,nb,name,data:u.slice(ds,ds+cs)});p+=46+nl+xl+cl;}\n  const doc=new TextEncoder().encode(docXml),out=[],cen=[];let off=0;\n  for(const x of ents){if(x.name===\'word/document.xml\'){x.m=0;x.data=doc;x.cs=x.us=doc.length;x.crc=reqCrc(doc);}\n    const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,x.m,true);h.setUint16(12,0x5C21,true);h.setUint32(14,x.crc,true);h.setUint32(18,x.cs,true);h.setUint32(22,x.us,true);h.setUint16(26,x.nb.length,true);\n    out.push(new Uint8Array(h.buffer),x.nb,x.data);\n    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,x.m,true);c.setUint16(14,0x5C21,true);c.setUint32(16,x.crc,true);c.setUint32(20,x.cs,true);c.setUint32(24,x.us,true);c.setUint16(28,x.nb.length,true);c.setUint32(42,off,true);cen.push(new Uint8Array(c.buffer),x.nb);\n    off+=30+x.nb.length+x.data.length;}\n  const cl=cen.reduce((a,b)=>a+b.length,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,ents.length,true);z.setUint16(10,ents.length,true);z.setUint32(12,cl,true);z.setUint32(16,off,true);\n  return new Blob([...out,...cen,new Uint8Array(z.buffer)],{type:\'application/vnd.openxmlformats-officedocument.wordprocessingml.document\'});}\nfunction reqDmy(s){const m=String(s||\'\').match(/^(\\d{4})-(\\d{2})-(\\d{2})/);return m?m[3]+\'/\'+m[2]+\'/\'+m[1]:String(s||\'\');}\nfunction reqValues(kind,code,n){\n  const k=caseOfCode(code)||{},deg=(HEAR[code]||[]).find(x=>String(x.deg)===String(n))||{},i=deg.info||{};\n  const oppRole=String(i.oppRole||k.role||\'\').trim(),cliRole=String(i.clientRole||OPP_ROLE[oppRole]||\'\').trim();\n  const cli=clientName(k.clientId)||\'\',opp=String(k.opponent||\'\').trim();\n  const side=(r,nm)=>r&&nm?r+\' / \'+nm:(nm||\'\');\n  const cliPl=PLAINT_RX.test(cliRole),oppPl=PLAINT_RX.test(oppRole);\n  const pl=cliPl||!oppPl?side(cliRole,cli):side(oppRole,opp),df=cliPl||!oppPl?side(oppRole,opp):side(cliRole,cli);\n  const ses=(deg.sessions||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));\n  const hit=ses.find(s=>REQ_KIND[kind].rx.test(String(s.decision||\'\')));\n  return {CIRCUIT:i.type||\'\',NO:i.no||\'\',AUTO:i.auto||\'\',PLAINTIFF:pl,DEFENDANT:df,DATE:hit?reqDmy(hit.date):\'\',CROLE:cliRole,OPP:side(oppRole,opp),CLIENT:side(cliRole,cli)};\n}\nasync function reqMake(kind,code,n){\n  const K=REQ_KIND[kind];if(!K)return;\n  try{const buf=await fetch(K.file+\'?v=\'+(typeof APP_V!==\'undefined\'?APP_V:\'\')).then(r=>{if(!r.ok)throw new Error(\'تعذّر تحميل القالب\');return r.arrayBuffer();});\n    const u=new Uint8Array(buf),dv=new DataView(buf);let p=0,xml=null;\n    while(p<u.length-30&&dv.getUint32(p,true)===0x04034b50){const cs=dv.getUint32(p+18,true),nl=dv.getUint16(p+26,true),xl=dv.getUint16(p+28,true),nm=new TextDecoder().decode(u.slice(p+30,p+30+nl));const ds=p+30+nl+xl;if(nm===\'word/document.xml\'){xml=new TextDecoder().decode(u.slice(ds,ds+cs));break;}p=ds+cs;}\n    if(!xml)throw new Error(\'قالب تالف\');\n    const v=reqValues(kind,code,n),xesc=t=>String(t).replace(/&/g,\'&amp;\').replace(/</g,\'&lt;\').replace(/>/g,\'&gt;\');\n    xml=xml.replace(/\\{\\{(\\w+)\\}\\}/g,(m,t)=>xesc(v[t]?v[t]:(t===\'DATE\'?REQ_DEF[t].replace(/الوقف/,kind===\'shatb\'?\'الشطب\':\'الوقف\'):(REQ_DEF[t]||\'\'))));\n    const blob=reqZip(buf,xml),a=document.createElement(\'a\');a.href=URL.createObjectURL(blob);a.download=K.title+\' - \'+code+\'.docx\';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);\n    const miss=Object.keys(v).filter(t=>xml.includes(REQ_DEF[t]||\'@@\')||(!v[t]&&t!==\'CROLE\'&&t!==\'OPP\'));\n    flash(miss.length?\'تم تنزيل \'+K.title+\' — أكمل في الملف الخانات الفارغة بين القوسين\':\'تم تنزيل \'+K.title);\n    try{logAudit(\'إنشاء \'+K.title,\'cases\',(caseOfCode(code)||{}).id||code,caseOfCode(code)||{});}catch(e){}\n  }catch(e){flash(e.message||\'تعذّر إنشاء الطلب\',true);}\n}\nACT_H.reqmenu=t=>{const w=t.parentElement.querySelector(\'.reqmenu\');document.querySelectorAll(\'.reqmenu\').forEach(m=>{if(m!==w)m.remove();});if(w){w.remove();return;}\n  const m=document.createElement(\'div\');m.className=\'reqmenu\';m.innerHTML=`<button data-act="reqdoc" data-kind="waqf" data-code="${esc(t.dataset.code)}" data-deg="${esc(t.dataset.deg)}">وقف — طلب تجديد من الوقف</button><button data-act="reqdoc" data-kind="shatb" data-code="${esc(t.dataset.code)}" data-deg="${esc(t.dataset.deg)}">شطب — طلب تجديد من الشطب</button>`;t.parentElement.appendChild(m);};\nACT_H.reqdoc=t=>{document.querySelectorAll(\'.reqmenu\').forEach(m=>m.remove());reqMake(t.dataset.kind,t.dataset.code,t.dataset.deg);};\ndocument.addEventListener(\'click\',e=>{if(!e.target.closest||e.target.closest(\'.reqwrap\'))return;document.querySelectorAll(\'.reqmenu\').forEach(m=>m.remove());},true);\n'
rep("<button class=\"sec\" data-act=\"editdeg\" data-code=\"${esc(code)}\" data-deg=\"${d.deg}\">تعديل الدرجة</button>","<button class=\"sec\" data-act=\"editdeg\" data-code=\"${esc(code)}\" data-deg=\"${d.deg}\">تعديل الدرجة</button> <span class=\"reqwrap\"><button class=\"sec\" data-act=\"reqmenu\" data-code=\"${esc(code)}\" data-deg=\"${d.deg}\">طلب جديد ▾</button></span>")
CS_JS='\n// ===== اختيار الموكل بالبحث: تكتب جزءاً من الاسم ثم تختار من القائمة =====\nfunction csEnhance(sel){if(sel.dataset.cs)return;sel.dataset.cs=\'1\';\n  const w=document.createElement(\'div\');w.className=\'cswrap\';sel.parentNode.insertBefore(w,sel);w.appendChild(sel);sel.classList.add(\'cshid\');sel.tabIndex=-1;\n  const inp=document.createElement(\'input\');inp.type=\'text\';inp.className=\'csin\';inp.autocomplete=\'off\';inp.placeholder=\'اكتب جزءاً من الاسم…\';\n  const box=document.createElement(\'div\');box.className=\'csbox\';w.insertBefore(inp,sel);w.appendChild(box);\n  const cur=()=>{const o=sel.options[sel.selectedIndex];return o&&o.value?o.text:\'\';};\n  inp.value=cur();let hi=-1,items=[];\n  const close=()=>{box.style.display=\'none\';hi=-1;};\n  const paint=()=>{const q=srchNorm(inp.value.trim());items=[...sel.options].filter(o=>o.value&&(!q||srchNorm(o.text).includes(q))).slice(0,60);\n    box.innerHTML=\'\';if(!items.length){box.innerHTML=\'<div class="csno">لا يوجد اسم مطابق</div>\';box.style.display=\'block\';return;}\n    items.forEach((o,i)=>{const d=document.createElement(\'div\');d.className=\'csit\'+(i===hi?\' on\':\'\');d.textContent=o.text;d.addEventListener(\'mousedown\',e=>{e.preventDefault();pick(o);});box.appendChild(d);});box.style.display=\'block\';};\n  const pick=o=>{sel.value=o.value;inp.value=o.text;close();sel.dispatchEvent(new Event(\'input\',{bubbles:true}));sel.dispatchEvent(new Event(\'change\',{bubbles:true}));};\n  inp.addEventListener(\'focus\',()=>{inp.select();hi=-1;paint();});\n  inp.addEventListener(\'input\',()=>{hi=-1;paint();});\n  inp.addEventListener(\'keydown\',e=>{if(e.key===\'ArrowDown\'||e.key===\'ArrowUp\'){e.preventDefault();if(box.style.display!==\'block\')paint();hi=Math.max(0,Math.min(items.length-1,hi+(e.key===\'ArrowDown\'?1:-1)));paint();const el=box.children[hi];el&&el.scrollIntoView({block:\'nearest\'});}\n    else if(e.key===\'Enter\'){if(box.style.display===\'block\'){e.preventDefault();const o=items[hi>=0?hi:0];if(o)pick(o);}}\n    else if(e.key===\'Escape\'){inp.value=cur();close();}});\n  inp.addEventListener(\'blur\',()=>{setTimeout(()=>{if(!inp.value.trim()&&!sel.required){sel.value=\'\';sel.dispatchEvent(new Event(\'change\',{bubbles:true}));}inp.value=cur();close();},120);});\n  sel.addEventListener(\'change\',()=>{if(document.activeElement!==inp)inp.value=cur();});\n  sel.addEventListener(\'invalid\',()=>{inp.focus();});\n}\nfunction csScan(root){(root||document).querySelectorAll(\'select[name="clientId"]:not([data-cs])\').forEach(csEnhance);}\nnew MutationObserver(()=>csScan()).observe(document.documentElement,{childList:true,subtree:true});\n'
TACK_JS='\n// ===== تأكيد استلام الإجراء: الموظف الموكل إليه يرى شريطاً ثابتاً حتى يضغط «استلمت وبدأت العمل» =====\nconst TACK_LIMIT=t=>(t.priority===\'عاجل\'?2:24)*3600*1000;   // عاجل: ساعتان، غيره: يوم\nsetTimeout(()=>{try{[\'ackBy\',\'ackStaff\',\'seenStaff\',\'ackReq\',\'ackSelf\',\'assignAt\',\'assignBy\'].forEach(k=>SKIP_F.add(k));Object.assign(F_AR,{ackAt:\'بدأ العمل (تأكيد الاستلام)\',seenAt:\'اطلع على الإجراء\'});}catch(e){}},0);\nconst tackPending=t=>!!(t&&t.ackReq&&t.staffId&&t.ackStaff!==t.staffId&&taskStatus(t)!==\'منجز\');\nconst tackAge=t=>{const a=Date.parse(t.assignAt||t.at||\'\');return isNaN(a)?0:Date.now()-a;};\nfunction tackAgeTxt(ms){const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60;return h>=24?(\'منذ \'+Math.floor(h/24)+\' يوم\'):h?(\'منذ \'+(h===1?\'ساعة\':h===2?\'ساعتين\':h+(h<=10?\' ساعات\':\' ساعة\'))+(m?\' و\'+m+\' دقيقة\':\'\')):(\'منذ \'+Math.max(1,m)+\' دقيقة\');}\nfunction tackState(t){\n  if(!t||!t.ackReq||!t.staffId)return \'\';\n  if(t.ackStaff===t.staffId)return `<small class="tack ok">✅ ${t.ackSelf?\'أوكله لنفسه\':\'بدأ العمل\'} ${esc(fmtAt(t.ackAt||\'\'))}</small>`;\n  if(taskStatus(t)===\'منجز\')return \'\';\n  const late=tackAge(t)>TACK_LIMIT(t);\n  if(t.seenStaff===t.staffId)return `<small class="tack seen${late?\' late\':\'\'}">👁 اطلع ${esc(fmtAt(t.seenAt||\'\'))} ولم يؤكد بدء العمل</small>`;\n  return `<small class="tack wait${late?\' late\':\'\'}">⏳ لم يطّلع بعد (${esc(tackAgeTxt(tackAge(t)))})</small>`;\n}\nconst TACK_BUSY=new Set();\nasync function tackWrite(t,extra,msg){if(TACK_BUSY.has(t.id)||(typeof LOCK!==\'undefined\'&&LOCK.locked))return false;TACK_BUSY.add(t.id);\n  try{const cur=live.tasks[t.id]||t;const ok=await write(\'tasks\',t.id,Object.assign({},cur,extra));if(ok&&msg)flash(msg);return ok;}finally{TACK_BUSY.delete(t.id);}}\nfunction tackSeen(t){if(!t||!tackPending(t)||t.staffId!==myStaffId()||t.seenStaff===t.staffId||document.visibilityState!==\'visible\')return;\n  tackWrite(t,{seenAt:kwNow(),seenStaff:t.staffId});}\nfunction tackBanner(){\n  if(typeof dbState!==\'undefined\'&&dbState!==\'ok\')return \'\';\n  const sid=myStaffId();let h=\'\';\n  const mine=sid?data.tasks.filter(t=>tackPending(t)&&t.staffId===sid):[];\n  if(mine.length){\n    h+=`<div class="tackbar"><div class="tackh">📌 لديك ${mine.length} ${mine.length===1?\'إجراء جديد\':\'إجراءات جديدة\'} لم تؤكد استلامه — اضغط «استلمت وبدأت العمل»</div>${mine.map(t=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;\n      return `<div class="tackrow"><div><b>${esc(t.title||\'\')}</b>${t.priority?` <span class="tag${t.priority===\'عاجل\'?\' bad\':\'\'}">${esc(t.priority)}</span>`:\'\'}<br><small>${k?\'القضية \'+esc(k.code)+\' — \':\'\'}${t.due?\'ينتهي \'+esc(t.due)+\' — \':\'\'}أضافه ${esc(byName(t.assignBy||t.by)||\'\')} ${esc(tackAgeTxt(tackAge(t)))}</small></div><div class="tackbtns"><button class="sec" data-act="edittask" data-id="${esc(t.id)}">عرض</button><button class="primary" data-act="taskack" data-id="${esc(t.id)}">استلمت وبدأت العمل</button></div></div>`;}).join(\'\')}</div>`;\n    setTimeout(()=>mine.forEach(tackSeen),800);\n  }\n  if(isAdmin){const others=data.tasks.filter(t=>tackPending(t)&&t.staffId!==sid);\n    if(others.length){const late=others.filter(t=>tackAge(t)>TACK_LIMIT(t)).length;\n      h+=`<details class="tackadm${late?\' late\':\'\'}"><summary>⏳ ${others.length} ${others.length===1?\'إجراء لم يؤكد\':\'إجراءات لم يؤكد\'} الموظفون استلامها${late?` — منها ${late} تجاوزت المهلة`:\'\'}</summary>${others.sort((a,b)=>tackAge(b)-tackAge(a)).map(t=>`<div class="tackrow"><div><b>${esc(t.title||\'\')}</b> — ${esc(staffName(t.staffId))}<br>${tackState(t)}</div><div class="tackbtns"><button class="sec" data-act="edittask" data-id="${esc(t.id)}">عرض</button></div></div>`).join(\'\')}</details>`;}}\n  return h;\n}\nACT_H.taskack=async b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;\n  if(t.staffId!==myStaffId()){flash(\'هذا الإجراء ليس موكلاً إليك\',true);return;}\n  const n=kwNow();const ok=await tackWrite(t,{ackAt:n,ackBy:myId||\'\',ackStaff:t.staffId,seenAt:t.seenStaff===t.staffId?t.seenAt:n,seenStaff:t.staffId,status:taskStatus(t)===\'منجز\'?t.status:\'جاري العمل\'},\'تم تسجيل بدء العمل على الإجراء\');\n  if(ok){renderQueued=\'force\';render();}};\n{const _tf=taskForm;taskForm=function(t,caseId){const r=_tf.apply(this,arguments);try{if(t&&t.id)tackSeen(data.tasks.find(x=>x.id===t.id));\n  const tt=t&&t.id&&data.tasks.find(x=>x.id===t.id);const st=tt&&tackState(tt);const h=document.querySelector(\'#panel .toolbar\');\n  if(h&&tt&&tt.ackReq){const d=document.createElement(\'div\');d.className=\'tackinfo\';d.innerHTML=(st||\'\')+(tackPending(tt)&&tt.staffId===myStaffId()?` <button type="button" class="primary" data-act="taskack" data-id="${esc(tt.id)}">استلمت وبدأت العمل</button>`:\'\');h.after(d);}}catch(e){}return r;};}\nsetInterval(()=>{try{if(document.visibilityState===\'visible\'&&data.tasks.some(t=>tackPending(t))&&!document.activeElement.closest(\'#view form,#panel form\')){const b=$(\'#banner\');if(b)b.innerHTML=banner();}}catch(e){}},5*60000);\n'
DT_JS='\n// ===== خانات التاريخ بصيغة يوم/شهر/سنة (dd/mm/yyyy) مع بقاء القيمة الأصلية كما هي =====\nconst dtFmt=v=>{const m=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(v||\'\');return m?`${m[3]}/${m[2]}/${m[1]}`:\'\';};\nfunction dtParse(t){const m=/^\\s*(\\d{1,2})[\\/\\-.](\\d{1,2})[\\/\\-.](\\d{2}|\\d{4})\\s*$/.exec(t||\'\');if(!m)return null;let y=+m[3];if(m[3].length===2)y+=2000;const d=+m[1],mo=+m[2];\n  const dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return null;return `${y}-${String(mo).padStart(2,\'0\')}-${String(d).padStart(2,\'0\')}`;}\nfunction dtEnhance(o){if(o.dataset.dt)return;o.dataset.dt=\'1\';\n  const w=document.createElement(\'span\');w.className=\'dtwrap\';o.parentNode.insertBefore(w,o);w.appendChild(o);\n  const t=document.createElement(\'input\');t.type=\'text\';t.className=\'dttxt\';t.placeholder=o.closest(\'thead,.filters,.tkf\')||o.classList.contains(\'tkf\')?\'ي/ش/س\':\'يوم/شهر/سنة\';t.inputMode=\'numeric\';t.autocomplete=\'off\';t.dir=\'ltr\';\n  if(o.getAttribute(\'style\'))t.setAttribute(\'style\',o.getAttribute(\'style\'));if(o.disabled)t.disabled=true;\n  const b=document.createElement(\'button\');b.type=\'button\';b.className=\'dtbtn\';b.tabIndex=-1;b.textContent=\'📅\';b.title=\'اختر من التقويم\';\n  w.insertBefore(t,o);w.appendChild(b);o.classList.add(\'dthid\');o.tabIndex=-1;\n  t.value=dtFmt(o.value);\n  const push=v=>{if(o.value===v)return;o.value=v;o.dispatchEvent(new Event(\'input\',{bubbles:true}));o.dispatchEvent(new Event(\'change\',{bubbles:true}));};\n  t.addEventListener(\'input\',()=>{let v=t.value.replace(/[^\\d\\/]/g,\'\');if(/^\\d{3}$/.test(v))v=v.slice(0,2)+\'/\'+v.slice(2);else if(/^\\d{2}\\/\\d{3}$/.test(v))v=v.slice(0,5)+\'/\'+v.slice(5);if(v!==t.value)t.value=v;\n    if(!v){push(\'\');t.classList.remove(\'bad\');return;}const iso=dtParse(v);if(iso){t.classList.remove(\'bad\');push(iso);}});\n  t.addEventListener(\'blur\',()=>{const v=t.value.trim();if(!v){t.classList.remove(\'bad\');return;}const iso=dtParse(v);if(iso){t.value=dtFmt(iso);t.classList.remove(\'bad\');}else t.classList.add(\'bad\');});\n  t.addEventListener(\'focus\',()=>{if(!t.value)t.value=dtFmt(o.value);});\n  o.addEventListener(\'change\',()=>{if(document.activeElement!==t)t.value=dtFmt(o.value);t.classList.remove(\'bad\');});\n  o.addEventListener(\'invalid\',()=>{t.focus();});\n  b.addEventListener(\'click\',()=>{if(o.disabled)return;try{o.showPicker();}catch(e){o.style.pointerEvents=\'auto\';o.focus();o.click();}});\n  // متابعة أي تغيير برمجي للقيمة\n  const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,\'value\');\n  Object.defineProperty(o,\'value\',{configurable:true,get(){return d.get.call(o);},set(v){d.set.call(o,v);if(document.activeElement!==t)t.value=dtFmt(v);}});\n}\nfunction dtScan(){document.querySelectorAll(\'input[type="date"]:not([data-dt])\').forEach(dtEnhance);}\nnew MutationObserver(()=>dtScan()).observe(document.documentElement,{childList:true,subtree:true});\nsetTimeout(dtScan,0);\n'
TC_JS='\n// ===== تقسيم الإجراءات حسب المحكمة (المبنى) =====\nconst COURT_BLDG_DEF={\'اسرة العاصمة\':\'قصر العدل\',\'اسرة الفروانية\':\'الفروانية\',\'اسرة الجهراء\':\'الجهراء\',\'شئون العاصمة\':\'قصر العدل\',\'شؤون العاصمة\':\'قصر العدل\',\'شئون مبارك الكبير\':\'مبارك الكبير\',\'شؤون مبارك الكبير\':\'مبارك الكبير\',\'شئون ابو فطيره\':\'مبارك الكبير\'};\nconst courtMap=()=>Object.assign({},COURT_BLDG_DEF,((live.meta||{}).courtBldg||{}).map||{});\nconst courtBldg=c=>{c=String(c||\'\').trim();return c?(courtMap()[c]||c):\'\';};\nfunction taskCourt(t){const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;if(k){const ds=HEAR[k.code]||[];const c=((ds[ds.length-1]||{}).info||{}).court;if(c)return c;}return t.court||\'\';}\nconst TASK_NOCOURT=\'إجراءات عامة / بدون محكمة\';\nconst taskGroup=t=>courtBldg(taskCourt(t))||TASK_NOCOURT;\nfunction allCourts(){const s=new Set();for(const code in HEAR)for(const d of HEAR[code]){const c=((d.info||{}).court||\'\').trim();if(c)s.add(c);}data.tasks.forEach(t=>{if(t.court)s.add(t.court);});return [...s].sort((a,b)=>a.localeCompare(b,\'ar\'));}\nfunction allBldgs(){return [...new Set(allCourts().map(courtBldg))].sort((a,b)=>a.localeCompare(b,\'ar\'));}\nlet TASK_GROUP=(()=>{try{return localStorage.getItem(\'taskGroup\')!==\'0\';}catch(e){return true;}})();\nif(typeof taskFilter===\'object\'&&!(\'court\' in taskFilter))taskFilter.court=\'\';\nconst PRI_ORD={\'عاجل\':0,\'مهم\':1,\'عادي\':2};\nfunction taskRenderList(list){\n  if(!TASK_GROUP)return list.map((t,i)=>taskRowHtml(t,false,i+1)).join(\'\');\n  const g=new Map();list.forEach(t=>{const k=taskGroup(t);if(!g.has(k))g.set(k,[]);g.get(k).push(t);});\n  const keys=[...g.keys()].sort((a,b)=>(a===TASK_NOCOURT)-(b===TASK_NOCOURT)||a.localeCompare(b,\'ar\'));\n  return keys.map((k,gi)=>{const ts=g.get(k).sort((a,b)=>(PRI_ORD[a.priority]??3)-(PRI_ORD[b.priority]??3)||String(a.due||\'9999\').localeCompare(String(b.due||\'9999\')));\n    return `<tr class="tgrp${gi?\' pb\':\'\'}"><td colspan="12">${esc(k)} — ${ts.length} ${ts.length===1?\'إجراء\':ts.length===2?\'إجراءان\':\'إجراءات\'}</td></tr>`+ts.map((t,i)=>taskRowHtml(t,false,i+1)).join(\'\');}).join(\'\');\n}\nfunction taskToolBtns(){return ` <button class="sec" data-act="taskgroup">${TASK_GROUP?\'☰ قائمة عادية\':\'🏛 حسب المحكمة\'}</button>${isAdmin&&canWrite?\' <button class="sec" data-act="courtbldg">مباني المحاكم</button>\':\'\'}`;}\nACT_H.taskgroup=()=>{TASK_GROUP=!TASK_GROUP;try{localStorage.setItem(\'taskGroup\',TASK_GROUP?\'1\':\'0\');}catch(e){}renderQueued=\'force\';render();};\nACT_H.courtbldg=()=>{const cs=allCourts(),m=courtMap();\n  $(\'#panel\').innerHTML=`<div class="toolbar"><h2>مباني المحاكم</h2><button class="sec" data-act="close">إغلاق</button></div>\n  <div class="muted" style="margin-bottom:8px">اكتب بجوار كل محكمة اسم المبنى الذي تقع فيه، فتُجمع إجراءات المبنى الواحد معاً. اتركها كما هي إن كانت المحكمة مبنى مستقلاً.</div>\n  <form data-form="courtbldg"><datalist id="bldgList">${allBldgs().map(b=>`<option value="${esc(b)}">`).join(\'\')}</datalist>\n  <div class="tablewrap"><table><thead><tr><th>المحكمة</th><th>المبنى</th></tr></thead><tbody>${cs.map(c=>`<tr><td>${esc(c)}</td><td><input class="cbin" data-court="${esc(c)}" list="bldgList" value="${esc(m[c]||c)}" style="width:100%"></td></tr>`).join(\'\')}</tbody></table></div>\n  <div style="margin-top:12px"><button class="primary" type="submit">حفظ</button></div></form>`;\n  $(\'#overlay\').classList.add(\'show\');};\nFORM_H.courtbldg=async f=>{const map={};f.querySelectorAll(\'.cbin\').forEach(i=>{const c=i.dataset.court,b=i.value.trim();if(b&&b!==c)map[c]=b;});\n  if(!(await write(\'meta\',\'courtBldg\',{map})))return;flash(\'تم حفظ مباني المحاكم\');$(\'#overlay\').classList.remove(\'show\');renderQueued=\'force\';render();};\n'
NAV_JS='\n// ===== التنقل بين النوافذ المنبثقة: زر رجوع، ومسار في الأعلى، ودعم زر الرجوع في الجوال والمتصفح =====\nconst NAV={stack:[],cur:null,click:null,going:false,dirty:false,pushed:0,ignorePop:false};\nconst navTitle=()=>{const h=document.querySelector(\'#panel .toolbar h2,#panel h2\');return h?h.textContent.replace(/\\s+/g,\' \').trim():\'\';};\nconst navOpen=()=>document.getElementById(\'overlay\').classList.contains(\'show\');\ndocument.addEventListener(\'click\',e=>{const t=e.target.closest&&e.target.closest(\'[data-act]\');if(!t)return;const a=t.dataset.act;if([\'navback\',\'navjump\',\'close\'].includes(a))return;\n  NAV.click={ds:Object.assign({},t.dataset),tag:t.tagName,inPanel:!!t.closest(\'#panel\'),at:Date.now(),wasOpen:navOpen(),title:navTitle()};},true);\nfunction navReplay(op){if(!op)return false;const b=document.createElement(op.tag===\'A\'?\'a\':\'button\');Object.entries(op.ds).forEach(([k,v])=>b.dataset[k]=v);b.style.display=\'none\';(op.inPanel?document.getElementById(\'panel\'):document.body).appendChild(b);b.click();setTimeout(()=>b.remove(),50);return true;}\nfunction navPushHist(){try{history.pushState({nav:NAV.pushed+1},\'\');NAV.pushed++;}catch(e){}}\nfunction navChanged(){const title=navTitle();if(!title||!navOpen())return;\n  const c=NAV.click&&Date.now()-NAV.click.at<4000?NAV.click:null;\n  if(NAV.going&&NAV.cur&&title===NAV.cur.title){NAV.going=false;NAV.click=null;NAV.dirty=false;navDecorate();return;}\n  NAV.going=false;\n  if(NAV.cur&&title===NAV.cur.title){navDecorate();return;}\n  {const idx=NAV.stack.findIndex(x=>x.title===title);if(idx>=0){const steps=NAV.stack.length-idx;const it=NAV.stack[idx];NAV.stack.length=idx;NAV.cur=it;NAV.click=null;NAV.dirty=false;if(NAV.pushed>steps){NAV.ignorePop=true;NAV.pushed-=steps;history.go(-steps);}navDecorate();return;}}\n  if(c){NAV.click=null;\n    if(c.wasOpen&&NAV.cur){NAV.stack.push(NAV.cur);navPushHist();}\n    else if(!c.wasOpen){NAV.stack=[];if(!NAV.pushed)navPushHist();}\n    NAV.cur={title,op:{ds:c.ds,tag:c.tag,inPanel:c.inPanel}};}\n  else{const top=NAV.stack[NAV.stack.length-1];\n    if(top&&top.title===title){NAV.stack.pop();NAV.cur=top;}\n    else NAV.cur={title,op:NAV.cur?NAV.cur.op:null};}\n  NAV.dirty=false;navDecorate();}\nfunction navDecorate(){const p=document.getElementById(\'panel\');if(!p||!p.firstElementChild)return;\n  const old=p.querySelector(\':scope > .navtop\');\n  // أعد الأزرار التي نقلناها سابقاً إلى مكانها قبل إعادة البناء (حتى لا تضيع)\n  if(old){old.querySelectorAll(\'.navmv\').forEach(b=>{b.classList.remove(\'navmv\');});old.remove();}\n  p.querySelectorAll(\'.navbk\').forEach(x=>x.remove());\n  const short=s=>s.length>34?s.slice(0,32)+\'…\':s;\n  const top=document.createElement(\'div\');top.className=\'navtop\';\n  const cr=document.createElement(\'div\');cr.className=\'navcrumb\';\n  if(NAV.stack.length)cr.innerHTML=NAV.stack.map((x,i)=>`<a href="#" data-act="navjump" data-i="${i}">${esc(short(x.title))}</a><span>›</span>`).join(\'\')+`<b>${esc(short(NAV.cur?NAV.cur.title:navTitle()))}</b>`;\n  const bx=document.createElement(\'div\');bx.className=\'navbtns\';\n  const tb=p.querySelector(\'.toolbar\');\n  const own=tb?[...tb.querySelectorAll(\'button\')].filter(b=>/رجوع/.test(b.textContent)):[];\n  const cl=p.querySelector(\'[data-act=close]\');\n  if(own.length){own.forEach(b=>{b.classList.add(\'navmv\');bx.appendChild(b);});}\n  else if(NAV.stack.length){const bk=document.createElement(\'button\');bk.className=\'primary navbk\';bk.dataset.act=\'navback\';bk.textContent=\'→ رجوع\';bx.appendChild(bk);}\n  if(cl){cl.classList.add(\'navmv\');cl.textContent=NAV.stack.length||own.length?\'✕\':\'✕ إغلاق\';cl.title=\'إغلاق\';bx.appendChild(cl);}\n  top.append(cr,bx);p.prepend(top);}\nfunction navGo(i){if(NAV.dirty&&!confirm(\'لم تحفظ التعديلات، هل تريد الرجوع؟\'))return false;\n  const prev=NAV.stack[i];if(!prev)return false;NAV.stack.length=i;NAV.cur=prev;NAV.going=true;NAV.dirty=false;\n  if(!navReplay(prev.op)){NAV.going=false;return false;}setTimeout(()=>{NAV.going=false;},3000);return true;}\nACT_H.navback=()=>{if(!NAV.stack.length)return;if(NAV.pushed>0){NAV.backReq=true;history.back();}else navGo(NAV.stack.length-1);};\nACT_H.navjump=(t,e)=>{if(e)e.preventDefault();const i=Number(t.dataset.i);const steps=NAV.stack.length-i;if(steps<=0)return;\n  if(NAV.dirty&&!confirm(\'لم تحفظ التعديلات، هل تريد الرجوع؟\'))return;NAV.dirty=false;\n  if(NAV.pushed>=steps){NAV.ignorePop=true;NAV.pushed-=steps;history.go(-steps);}navGo(i);};\nwindow.addEventListener(\'popstate\',()=>{if(NAV.ignorePop){NAV.ignorePop=false;return;}if(NAV.pushed>0)NAV.pushed--;\n  if(!navOpen())return;\n  if(NAV.stack.length){if(!navGo(NAV.stack.length-1)){NAV.pushed++;try{history.pushState({nav:NAV.pushed},\'\');}catch(e){}}}\n  else{if(NAV.dirty&&!confirm(\'لم تحفظ التعديلات، هل تريد الإغلاق؟\')){NAV.pushed++;try{history.pushState({nav:NAV.pushed},\'\');}catch(e){}return;}document.getElementById(\'overlay\').classList.remove(\'show\');}});\ndocument.addEventListener(\'input\',e=>{if(e.target.closest&&e.target.closest(\'#panel form\'))NAV.dirty=true;},true);\ndocument.addEventListener(\'submit\',e=>{if(e.target.closest&&e.target.closest(\'#panel\'))NAV.dirty=false;},true);\nsetTimeout(()=>{const p=document.getElementById(\'panel\'),o=document.getElementById(\'overlay\');if(!p||!o)return;\n  let tmr=null;new MutationObserver(()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const t=navTitle();if(NAV.going||!NAV.cur||t!==NAV.cur.title)navChanged();else if(!p.querySelector(\':scope > .navtop\'))navDecorate();},30);}).observe(p,{childList:true});\n  new MutationObserver(()=>{if(!navOpen()){NAV.stack=[];NAV.cur=null;NAV.dirty=false;if(NAV.pushed>0){const n=NAV.pushed;NAV.pushed=0;NAV.ignorePop=true;history.go(-n);}}}).observe(o,{attributes:true,attributeFilter:[\'class\']});},0);\n'
FIT_JS="\n// ===== قوائم الفلاتر في رؤوس الجداول: عرضها يتسع دائماً للنص المختار كاملاً =====\nconst FIT_CTX=document.createElement('canvas').getContext('2d');\nfunction fitSel(s){const o=s.options[s.selectedIndex];if(!o)return;const cs=getComputedStyle(s);FIT_CTX.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;\n  const need=Math.ceil(FIT_CTX.measureText(o.text).width+(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0)+30);if(s.offsetWidth<need)s.style.minWidth=need+'px';}\nfunction fitAll(root){if(innerWidth<=700)return;(root||document).querySelectorAll('table thead select, .toolbar select, main select, #panel select').forEach(fitSel);}\ndocument.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('table thead select, .toolbar select'))fitSel(e.target);},true);\nsetTimeout(()=>{let t=null;const run=()=>{clearTimeout(t);t=setTimeout(()=>{try{fitAll(document);}catch(e){}},40);};\n  ['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(run).observe(el,{childList:true,subtree:true});});\n  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);run();},0);\n"
DONE_JS='\n// ===== إنجاز الإجراءات: طلب إنجاز من الموظف ← اعتماد المالك أو المدير، وقسم «الإجراءات المنجزة» للعرض فقط =====\nconst isPendingT=t=>!!t&&taskStatus(t)===\'منجز\'&&!!t.pendingApproval;\nconst isDoneT=t=>!!t&&taskStatus(t)===\'منجز\'&&!t.pendingApproval;\nconst TASK_ACTIVE_ST=[\'لم يبدأ\',\'جاري العمل\',\'متوقف\',\'بانتظار الاعتماد\'];\nconst canReqDone=t=>canWrite&&db&&(isAdmin||t.staffId===myStaffId());\nlet doneOpen=false;const doneFilter={q:\'\',staff:\'\',from:\'\',to:\'\'};\nfunction taskStCell(t){const st=taskStatus(t);\n  if(isPendingT(t))return `<span class="bd2 y">⏳ بانتظار اعتماد الإنجاز</span><div class="s2">طلبه ${esc(byName(t.doneReqBy)||\'\')} ${esc(fmtAt(t.doneReqAt||\'\'))}</div>${isAdmin?`<div class="dbtns"><button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض</button><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div>`:\'\'}`;\n  if(isDoneT(t))return `<span class="bd2 g">✓ منجز</span>${isAdmin?`<div class="dbtns"><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div>`:\'\'}`;\n  return null;}\nACT_H.taskdone=b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;\n  if(!canReqDone(t)){flash(\'إنجاز الإجراء للموظف الموكل إليه أو للمالك والمدير\',true);renderQueued=\'force\';render();return;}\n  const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;\n  $(\'#panel\').innerHTML=`<div class="toolbar"><h2>تأكيد إنجاز الإجراء</h2><button class="sec" data-act="close">إغلاق</button></div>\n  <div class="trhead"><b>${esc(t.title||\'\')}</b><br><small class="muted">أوكل إلى ${esc(staffName(t.staffId))}${k?\' — القضية \'+esc(k.code)+\' — \'+esc(caseClientName(k)):\'\'}</small></div>\n  <form data-form="taskdone" data-id="${esc(t.id)}"><label class="wide">إفادة الإنجاز * <span class="muted">(ما الذي تم؟)</span><textarea name="note" rows="4" required placeholder="مثال: تم استلام الحكم وتسليمه للأستاذة"></textarea></label>\n  <p class="muted" style="margin:8px 0">${isAdmin?\'بصفتك مالكاً أو مديراً يُعتمد الإنجاز مباشرة.\':\'سيُرسل طلب الإنجاز للمالك والمدير للموافقة عليه، ويظهر الإجراء «بانتظار اعتماد الإنجاز» حتى يوافقا.\'}</p>\n  <button class="primary" type="submit">${isAdmin?\'إنجاز واعتماد\':\'إرسال طلب الإنجاز\'}</button></form>`;\n  $(\'#overlay\').classList.add(\'show\');};\nFORM_H.taskdone=async(f,v)=>{const id=f.dataset.id;const cur=live.tasks[id];if(!cur)return;const note=String(v.note||\'\').trim();if(!note){flash(\'اكتب إفادة الإنجاز\',true);return;}\n  const n=kwNow();const reps=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:n,by:myId||\'\',text:\'إفادة الإنجاز: \'+note}];\n  const obj=Object.assign({},cur,{status:\'منجز\',doneNote:note,doneReqAt:n,doneReqBy:myId||\'\',reports:reps,lastRep:(\'إفادة الإنجاز: \'+note).slice(0,200),editedBy:myId||\'\',editedAt:n});\n  if(isAdmin)Object.assign(obj,{pendingApproval:false,doneAt:n,approvedBy:myId||\'\',approvedAt:n});else Object.assign(obj,{pendingApproval:true,doneAt:\'\'});\n  if(!(await write(\'tasks\',id,obj)))return;flash(isAdmin?\'تم إنجاز الإجراء واعتماده\':\'أُرسل طلب الإنجاز للاعتماد\');$(\'#overlay\').classList.remove(\'show\');renderQueued=\'force\';render();};\nACT_H.doneok=async b=>{if(!isAdmin)return;const cur=live.tasks[b.dataset.id];if(!cur)return;const n=kwNow();\n  if(await write(\'tasks\',cur.id,Object.assign({},cur,{status:\'منجز\',pendingApproval:false,doneAt:n,approvedBy:myId||\'\',approvedAt:n}))){flash(\'تم اعتماد الإنجاز\');if(b.closest&&b.closest(\'#panel\'))$(\'#overlay\').classList.remove(\'show\');renderQueued=\'force\';render();}};\nACT_H.taskreturn=b=>{if(!isAdmin)return;const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;\n  $(\'#panel\').innerHTML=`<div class="toolbar"><h2>إرجاع الإجراء إلى الجارية</h2><button class="sec" data-act="close">إغلاق</button></div>\n  <div class="trhead"><b>${esc(t.title||\'\')}</b><br><small class="muted">أوكل إلى ${esc(staffName(t.staffId))}${t.doneNote?\' — إفادة الإنجاز: \'+esc(t.doneNote):\'\'}</small></div>\n  <form data-form="taskreturn" data-id="${esc(t.id)}"><label class="wide">سبب الإرجاع *<textarea name="reason" rows="3" required placeholder="مثال: لم يُستلم الحكم فعلاً"></textarea></label><div style="margin-top:10px"><button class="primary" type="submit">إرجاع الإجراء</button></div></form>`;\n  $(\'#overlay\').classList.add(\'show\');};\nFORM_H.taskreturn=async(f,v)=>{if(!isAdmin)return;const id=f.dataset.id;const cur=live.tasks[id];if(!cur)return;const r=String(v.reason||\'\').trim();if(!r)return;const n=kwNow();\n  const reps=[...(Array.isArray(cur.reports)?cur.reports:[]),{at:n,by:myId||\'\',text:\'أُعيد الإجراء: \'+r}];\n  const obj=Object.assign({},cur,{status:\'جاري العمل\',pendingApproval:false,doneAt:\'\',approvedBy:\'\',approvedAt:\'\',returnedAt:n,returnedBy:myId||\'\',reports:reps,lastRep:(\'أُعيد الإجراء: \'+r).slice(0,200),assignAt:n});\n  if(!(await write(\'tasks\',id,obj)))return;flash(\'أُعيد الإجراء إلى الجارية\');$(\'#overlay\').classList.remove(\'show\');renderQueued=\'force\';render();};\nACT_H.taskview=b=>{const t=data.tasks.find(x=>x.id===b.dataset.id);if(!t)return;const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;const r=Array.isArray(t.reports)?t.reports:[];\n  const row=(l,v)=>v?`<div><span class="muted">${l}: </span><b>${v}</b></div>`:\'\';\n  $(\'#panel\').innerHTML=`<div class="toolbar"><h2>${isPendingT(t)?\'إجراء بانتظار اعتماد الإنجاز\':isDoneT(t)?\'إجراء منجز\':\'الإجراء\'} — ${esc(t.title||\'\')}</h2><div>${isAdmin&&isPendingT(t)?`<button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button> <button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button> `:\'\'}<button class="sec" data-act="close">إغلاق</button></div></div>\n  <div class="kv">${row(\'الإجراء\',esc(t.title||\'\'))}${row(\'الموكل\',esc(k?caseClientName(k):clientName(t.clientId)||\'\'))}${row(\'الخصم\',k?esc(k.opponent||\'\'):\'\')}${row(\'رقم الملف\',k?esc(k.fileNo||\'\'):\'\')}${row(\'القضية\',k?esc(k.code)+\' — \'+taskCaseNo(k):\'\')}${row(\'المحكمة\',!k&&t.court?esc(t.court):\'\')}${row(\'الحالة\',esc(isPendingT(t)?\'بانتظار اعتماد الإنجاز\':taskStatus(t)))}${row(\'إفادة الإنجاز\',esc(t.doneNote||\'\'))}${row(\'أوكل إلى\',esc(staffName(t.staffId)))}${row(\'الأهمية\',esc(t.priority||\'\'))}${row(\'تاريخ البدء\',esc(t.start||\'\'))}${row(\'تاريخ الانتهاء\',esc(t.due||\'\'))}${t.doneReqBy?row(\'طلب الإنجاز\',esc((byName(t.doneReqBy)||\'\')+\' \'+fmtAt(t.doneReqAt||\'\'))):\'\'}${t.approvedBy?row(\'اعتمده\',esc((byName(t.approvedBy)||\'\')+\' \'+fmtAt(t.approvedAt||t.doneAt||\'\'))):\'\'}${row(\'أضافه\',esc(byName(t.cby||t.by)||\'\'))}</div>\n  <h3 style="margin-top:12px">الإفادات</h3><div class="trlist">${r.length?r.slice().reverse().map(x=>`<div class="tritem"><div>${esc(x.text).replace(/\\n/g,\'<br>\')}</div><small class="muted">${esc(byName(x.by)||\'\')} — ${esc(fmtAt(x.at))}</small></div>`).join(\'\'):\'<div class="muted">لا توجد إفادات</div>\'}</div>`;\n  $(\'#overlay\').classList.add(\'show\');};\nfunction doneDays(t){const a=Date.parse((t.start||String(t.at||\'\').slice(0,10))+\'T00:00:00\'),b=Date.parse(String(t.doneAt||t.approvedAt||\'\').slice(0,10)+\'T00:00:00\');if(isNaN(a)||isNaN(b))return \'\';const d=Math.max(0,Math.round((b-a)/864e5));return d===0?\'نفس اليوم\':d===1?\'يوم\':d===2?\'يومان\':d+(d<=10?\' أيام\':\' يوماً\');}\nfunction doneRows(){const f=doneFilter,low=x=>srchNorm(x||\'\');const list=data.tasks.filter(isDoneT).filter(t=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;const dd=String(t.doneAt||t.approvedAt||\'\').slice(0,10);\n    return (!f.q||low(t.title+\' \'+(k?caseClientName(k)+\' \'+k.opponent+\' \'+k.code:clientName(t.clientId))+\' \'+(t.doneNote||\'\')).includes(low(f.q)))&&(!f.staff||t.staffId===f.staff)&&(!f.from||dd>=f.from)&&(!f.to||dd<=f.to);})\n  .sort((a,b)=>String(b.doneAt||b.approvedAt||\'\').localeCompare(String(a.doneAt||a.approvedAt||\'\')));\n  return {n:list.length,html:list.map((t,i)=>{const k=t.caseId?data.cases.find(x=>x.id===t.caseId):null;\n    return `<tr><td class="tno">${i+1}</td><td class="tcl">${(k||t.clientId)?`<div>${esc(clientName(t.clientId||(k&&k.clientId)))}</div>${k&&k.opponent?`<div class="muted">ضد / ${esc(k.opponent)}</div>`:\'\'}`:\'<span class="muted">—</span>\'}</td><td class="ttl">${esc(t.title||\'\')}</td><td>${taskCaseNo(k)}</td><td>${esc(staffName(t.staffId))}</td><td>${esc(t.start||\'\')}</td><td>${esc(String(t.doneAt||t.approvedAt||\'\').slice(0,10))}</td><td>${esc(doneDays(t))}</td><td class="trep"><span class="trtxt" title="${esc(t.doneNote||\'\')}">${esc(t.doneNote||\'—\')}</span></td><td>${esc(byName(t.approvedBy)||\'\')}</td><td class="dbtns"><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض</button>${isAdmin?`<button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button>`:\'\'}</td></tr>`;}).join(\'\')||empty(11)};}\nfunction doneSection(){const r=doneRows();const di=k=>`<input class="dnf" data-k="${k}" type="${k===\'q\'?\'text\':\'date\'}" value="${esc(doneFilter[k])}" ${k===\'q\'?\'placeholder="بحث"\':\'\'} style="width:100%;padding:5px 8px;font-size:13px">`;\n  return `<details class="card donesec" ${doneOpen?\'open\':\'\'}><summary><h2 style="display:inline">الإجراءات المنجزة (${data.tasks.filter(isDoneT).length})</h2> <span class="muted">— للعرض فقط</span></summary>\n  <div class="tablewrap"><table class="ttab dtab"><thead><tr><th>م</th> <th>الموكل / الخصم</th> <th>الإجراء</th> <th>رقم القضية / الآلي</th> <th>أوكل إلى</th><th>تاريخ البدء</th><th>تاريخ الإنجاز</th><th>المدة</th><th>إفادة الإنجاز</th><th>اعتمده</th><th></th></tr>\n  <tr><th></th><th colspan="2">${di(\'q\')}</th><th></th><th><select class="dnf" data-k="staff" style="width:100%;padding:5px 8px;font-size:13px"><option value="">الكل</option>${data.staff.map(s=>`<option value="${esc(s.id)}"${doneFilter.staff===s.id?\' selected\':\'\'}>${esc(staffFull(s))}</option>`).join(\'\')}</select></th><th class="muted" style="font-size:12px;text-align:center">أُنجز من ← إلى</th><th>${di(\'from\')}</th><th colspan="2">${di(\'to\')}</th><th></th><th></th></tr></thead><tbody id="doneBody">${r.html}</tbody></table></div></details>`;}\ndocument.addEventListener(\'toggle\',e=>{if(e.target.classList&&e.target.classList.contains(\'donesec\'))doneOpen=e.target.open;},true);\ndocument.addEventListener(\'input\',e=>{if(!e.target.classList||!e.target.classList.contains(\'dnf\'))return;doneFilter[e.target.dataset.k]=e.target.value;const b=$(\'#doneBody\');if(b)b.innerHTML=doneRows().html;});\ndocument.addEventListener(\'change\',e=>{if(!e.target.classList||!e.target.classList.contains(\'dnf\'))return;doneFilter[e.target.dataset.k]=e.target.value;const b=$(\'#doneBody\');if(b)b.innerHTML=doneRows().html;});\nfunction doneBanner(){if(!isAdmin)return \'\';const p=data.tasks.filter(isPendingT);if(!p.length)return \'\';\n  return `<div class="tackadm" style="background:#FFFBEB;border-color:#E0B100"><b>⏳ ${p.length} ${p.length===1?\'إجراء ينتظر\':\'إجراءات تنتظر\'} اعتماد الإنجاز</b>${p.map(t=>`<div class="tackrow"><div><b>${esc(t.title||\'\')}</b> — ${esc(staffName(t.staffId))}<br><small class="muted">إفادة الإنجاز: ${esc(t.doneNote||\'\')}</small></div><div class="tackbtns"><button class="primary" data-act="doneok" data-id="${esc(t.id)}">✓ موافق</button><button class="sec" data-act="taskview" data-id="${esc(t.id)}">عرض الإجراء</button><button class="sec" data-act="taskreturn" data-id="${esc(t.id)}">إرجاع</button></div></div>`).join(\'\')}</div>`;}\n{const _tb=tackBanner;tackBanner=function(){let a=\'\';try{a=_tb();}catch(e){}let b=\'\';try{b=doneBanner();}catch(e){}return a+b;};}\n'
FITTAB_JS="\n// ===== منع شريط التمرير الأفقي في كل الجداول: تضييق تدريجي ثم تصغير الجدول ليتسع للعرض =====\nfunction fitTables(){if(innerWidth<=760)return;document.querySelectorAll('.tablewrap').forEach(w=>{const t=w.querySelector(':scope>table');if(!t||!w.clientWidth)return;\n  t.style.zoom='';t.classList.remove('tfit1','tfit2');\n  if(w.scrollWidth<=w.clientWidth+1)return;if(!t.matches('.ttab,.ktab,.dtab')){t.classList.add('tfit1');\n  if(w.scrollWidth<=w.clientWidth+1)return;t.classList.add('tfit2');}\n  if(w.scrollWidth<=w.clientWidth+1)return;const z=Math.max(.5,Math.floor((w.clientWidth-2)/w.scrollWidth*100)/100);t.style.zoom=z;});}\n{let ft=null;const run=()=>{clearTimeout(ft);ft=setTimeout(()=>{try{fitTables();}catch(e){}},80);};\n setTimeout(()=>{['view','panel'].forEach(id=>{const el=document.getElementById(id);if(el)new MutationObserver(run).observe(el,{childList:true,subtree:true});});run();},500);\n addEventListener('resize',run);document.addEventListener('toggle',run,true);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(run);}\n"
rep("\nconst views={mine:mineView,", "\n"+ACK_JS+app_extra+ROLL_JS+NOTE_JS+UPD_JS+BACK_JS+DOCS_JS+AN_JS+MC_JS+LIM_JS+REQ_JS+NPV_JS+ROLE_JS+FILE_JS+DQ_JS+PG_JS+CO_JS+EXP_JS+CS_JS+TACK_JS+DT_JS+TC_JS+NAV_JS+FIT_JS+DONE_JS+FITTAB_JS+"\nconst views={mine:mineView,")
# قفل: إفراغ الشاشة عند القفل وإعادة الرسم عند الفتح
supa=open(os.path.join(HERE,'supa.js'),encoding='utf-8').read()
supa=supa.replace("ACT_H_LATE=window.ACT_H_LATE||[];\n","")
supa=supa.replace("  if(mode==='unlock'&&msg===undefined) setTimeout(()=>doUnlock(),300);\n","")
supa=supa.replace("function lockNow(reason){if(LOCK.locked||!appStarted)return;try{document.getElementById('overlay').classList.remove('show');}catch(e){}",
                  "function lockNow(reason){if(LOCK.locked||!appStarted)return;try{stashDraft();document.getElementById('overlay').classList.remove('show');document.getElementById('panel').innerHTML='';document.getElementById('view').innerHTML='';}catch(e){}")
_a="else{resyncAll();ensureRealtime();}"
assert _a in supa
def _srep(a,b):
    global supa
    assert a in supa,'MISSING supa: '+a[:80]
    supa=supa.replace(a,b,1)
# التحديث التلقائي: لا يُطبَّق والتطبيق مقفل (كان يُخرج المستخدم)، بل بعد فتحه حتى تنتقل الجلسة معه
# (البند 7، 20-12-2026: منطق القفل صار داخل checkUpdate في supa.js)
_srep("if(!appStarted){appStarted=true;authResolve();try{initPush();}catch(e){}","if(!appStarted){appStarted=true;authResolve();setTimeout(()=>checkUpdate('resume'),4000);try{initPush();}catch(e){}")
# بعد الدخول: تُمسح كلمة السر من خانات شاشة الدخول فلا تبقى في الصفحة (v2)
_srep("if(!appStarted){appStarted=true;","if(!appStarted){try{document.querySelectorAll('input[type=password]').forEach(x=>{x.value='';});}catch(e){}appStarted=true;")
_srep("finishLogin();return true;}catch(e){return false;}\n}","finishLogin();return true;}catch(e){HANDOFF_ERR=(e&&e.message)||'خطأ';return false;}\n}\nvar HANDOFF_ERR='';")
_srep("  takeHandoff().then(ok=>{if(ok)return;if(lsGet(LS_CRED)&&lsGet(LS_KEY))showGate('unlock');else showGate('login');","  takeHandoff().then(ok=>{if(ok)return;const hm=HANDOFF_ERR?'تعذّر الإبقاء على الدخول بعد التحديث ('+HANDOFF_ERR+')':'';if(lsGet(LS_CRED)&&lsGet(LS_KEY))showGate('unlock',hm);else showGate('login',hm);")
supa=supa.replace(_a,"else{resyncAll();ensureRealtime();try{renderQueued='force';render();}catch(e){}restoreDraft();checkUpdate('resume');}",1)
supa=supa.replace("const {data}=await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=representation'},body});\n      (cache[col]=cache[col]||{})[id]=body.data;if(data&&data[0]&&data[0].updated_at&&(!syncedAt[col]||data[0].updated_at>syncedAt[col]))syncedAt[col]=data[0].updated_at;fire(col);},",
                  "if(col==='audit'){await rest('audit',{method:'POST',headers:{'Prefer':'return=minimal'},body});return;}\n      await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},body});\n      (cache[col]=cache[col]||{})[id]=body.data;fire(col);},")
assert "return=minimal'},body});\n      (cache" in supa
supa=supa.replace("const SBDB={collection:col=>makeQuery(col),","const SBDB={bulkSet:async(col,arr)=>{const body=arr.map(x=>({id:String(x.id),data:JSON.parse(JSON.stringify(x))}));await rest(tbl(col)+'?on_conflict=id',{method:'POST',headers:{'Prefer':'resolution=merge-duplicates,return=minimal'},body});},collection:col=>makeQuery(col),")
assert 'bulkSet' in supa

# قائمة الحساب في الأعلى
# زر «تحليل المكتب» مخفي بطلب المستخدم (21 ديسمبر 2026)؛ الكود باقٍ: لإرجاعه احذف style="display:none" من الزرين (هنا وفي قائمة «المزيد» بالجوال)
body=body.replace('<button class="sec" data-act="printview" title="طباعة الصفحة الحالية">🖨 طباعة الصفحة</button>',
  '<button class="sec" data-act="printview" title="طباعة الصفحة الحالية">🖨 طباعة</button><button class="sec anbtn" data-act="analytics" title="تحليل المكتب" style="display:none">📊 تحليل المكتب</button><button class="sec anbtn ldbtn" data-act="lawdocs" title="هوية المحاماة" style="display:none">🪪 هوية المحاماة</button><div id="acWrap" style="position:relative"><button class="sec" data-act="acmenu" title="حسابي">👤</button><div id="acMenu" class="gs-box" style="display:none;right:auto;left:0;width:max-content;min-width:210px;max-width:calc(100vw - 16px)"><button class="gs-i" data-act="lock">🔒 قفل الآن</button><button class="gs-i" data-act="chpass">🔑 تغيير كلمة السر</button><button class="gs-i" data-act="myack">📄 طباعة إقراري بالسرية</button><button class="gs-i" data-act="pushtoggle" id="pushBtn">🔔 تفعيل الإشعارات</button><button class="gs-i" data-act="bioreset">👆 إعادة تفعيل البصمة على هذا الجهاز</button><button class="gs-i" data-act="logout">⏏ تسجيل الخروج</button><div class="muted" id="appVer" style="font-size:11px;padding:6px 10px" dir="ltr"></div></div></div>')
assert 'acmenu' in body
body=body.replace('<h1>نظام إدارة المكتب القانوني</h1>','<div class="brandrow"><img src="icons/logo.png?v=2" alt="" class="hlogo"><div class="brand"><h1>مكـتب المحـامية نــادية الرويــعي</h1><div id="hello" class="hello"></div></div></div>',1)
assert 'id="hello"' in body
js=js.replace("\nconst views={mine:mineView,","""
function helloName(){const sid=(typeof myStaffId==='function')?myStaffId():'';const s=sid&&data.staff.find(x=>x.id===sid);if(s)return staffFull(s);const p=AUTH.profile||{};let n=p.name||'';if(!n||/@/.test(n))n=String(p.email||'').split('@')[0];return n;}
function paintHello(){const el=document.getElementById('hello');if(!el)return;const n=helloName();el.textContent=n?('أهلاً، '+n):'';}
const views={mine:mineView,""",1)
js=js.replace("  try{navBadges();}catch(e){}","  try{navBadges();}catch(e){}\n  try{paintHello();}catch(e){}\n  try{paintWelcome();}catch(e){}\n  try{tryDeepLink();}catch(e){}",1)
assert 'paintHello();}catch' in js
body=body.replace('<div class="muted" style="margin-bottom:12px">نظام مشترك: ما يضيفه أي مستخدم يظهر لكل من شاركته النظام فوراً.</div>','')
js=js.replace("\nconst views={mine:mineView,","\nACT_H.acmenu=()=>{const m=$('#acMenu');if(m.style.display==='block'){m.style.display='none';return;}  m.style.left='0';m.style.right='auto';m.style.display='block'; const r=m.getBoundingClientRect(),W=document.documentElement.clientWidth;let dx=0; if(r.right>W-8)dx=(W-8)-r.right; if(r.left+dx<8)dx=8-r.left; m.style.left=dx+'px';};\ndocument.addEventListener('click',e=>{const m=$('#acMenu');if(m&&!e.target.closest('#acWrap'))m.style.display='none';},true);\nconst views={mine:mineView,",1)

gate_css=r'''
#gateWrap{position:fixed;inset:0;z-index:999;background:linear-gradient(180deg,#f4f8fc,#fff);display:none;align-items:center;justify-content:center;padding:24px;padding-top:max(24px,env(safe-area-inset-top))}
.gate{width:min(400px,100%);text-align:center;display:flex;flex-direction:column;gap:12px;align-items:stretch}
.gate h1{font-size:21px;margin:8px 0 0;color:#1d1d1f}.gate img{align-self:center}
.gate form{display:flex;flex-direction:column;gap:10px;text-align:right}.gate label{display:flex;flex-direction:column;gap:4px;font-size:14px}
.gate input{font-size:17px;padding:12px;border:1px solid #cfd8e3;border-radius:10px}
.gate .big{font-size:17px;padding:14px;border-radius:12px}.gate .link{background:none;border:0;color:#1d1d1f;text-decoration:underline;font-size:15px;padding:8px;cursor:pointer}
.gerr{background:#fff4e5;border:1px solid #f3d29b;border-radius:10px;padding:10px;font-size:14px;color:#7a4b00}
body.locked header,body.locked main,body.locked #overlay{visibility:hidden}
body.blur header,body.blur main,body.blur #overlay{filter:blur(18px)}
header{padding-top:max(8px,env(safe-area-inset-top))}
.adet{font-size:12px;color:#44515f;max-width:520px;white-space:normal;line-height:1.6}
#ackWrap{position:fixed;inset:0;z-index:950;background:#f4f8fc;display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:max(20px,env(safe-area-inset-top)) 14px 30px}
.ackbox{width:min(760px,100%);background:#fff;border:1px solid #dbe5f0;border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:12px}
.ackdoc{line-height:1.9;font-size:15px;text-align:right}.ackdoc h2,.ack-t{text-align:center;color:#1d1d1f;margin:4px 0}.ack-o{text-align:center;color:#5b6b7f;margin-bottom:10px}
.ackdoc h3{font-size:15px;color:#1d1d1f;margin:12px 0 4px}.ackdoc ol{margin:0;padding-inline-start:22px}
.ackform{display:flex;flex-direction:column;gap:10px;border-top:1px solid #e6edf5;padding-top:12px}.ackform label{display:flex;flex-direction:column;gap:4px}
.ackform input[name=fullname]{font-size:17px;padding:12px;border:1px solid #cfd8e3;border-radius:10px}.ackchk{flex-direction:row!important;align-items:flex-start;gap:8px!important;font-weight:600}
.ackchk input{width:22px;height:22px;margin-top:3px}.ackbox .big{font-size:17px;padding:14px;border-radius:12px}.ackbox .link{background:none;border:0;color:#b42318;padding:8px;cursor:pointer}
#printArea{display:none}
.subj{display:block}.subj+small{display:block}
.oppn{display:block;font-weight:400;color:#555;font-size:.92em}
.item>div:last-child small,.item>div:last-child button{white-space:nowrap}.oppn .muted{font-weight:400}
.anbtn{background:linear-gradient(135deg,#fff8e6,#f3e2b3)!important;border:1px solid #c9a24a!important;color:#5a4410!important;font-weight:700}
.ldbtn{background:#fff!important;border:1px solid #c9a24a!important;color:#5a4410!important}
.ldcard{padding:14px 16px;margin-bottom:12px}.ldcard h3{margin:0 0 8px;font-size:17px}
.ldrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0;border-top:1px solid var(--line)}.ldrow:first-of-type{border-top:0}
.ldk{min-width:120px}.ldi{flex:1 1 160px;min-width:0;overflow-wrap:anywhere}.ldb{display:flex;gap:6px;flex-wrap:wrap}
#panel:has(.docbox) .pbtn{display:none!important}
.kvbig{font-size:16px;line-height:1.7}
.docbox{background:#f3f3f3;border:1px solid #ddd;border-radius:10px;min-height:60vh;display:flex;align-items:center;justify-content:center;overflow:auto}.docbox iframe{width:100%;height:75vh;border:0;background:#fff}.docbox img{max-width:100%;height:auto;display:block;margin:auto}
.nbtn{padding:2px 7px;font-size:15px;line-height:1.2}.nbtn.has,.nbtn.has:hover{background:#fff3b0 !important;border-color:#e0b100 !important}
#orientWrap{position:fixed;inset:0;z-index:1000;background:rgba(20,25,35,.45);display:flex;align-items:center;justify-content:center;padding:16px}
#orientWrap .obox{background:#fff;border-radius:16px;padding:18px;width:min(420px,100%);display:flex;flex-direction:column;gap:10px;text-align:center}
#orientWrap h3{margin:0;color:#1d1d1f}#orientWrap .orow{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#orientWrap .ob{border:2px solid #dbe5f0;background:#fff;border-radius:14px;padding:14px 8px;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;position:relative;font-family:inherit}
#orientWrap .ob.on{border-color:#c9a24a;background:#fffaf0}#orientWrap .ob small{color:#6b7a8c}
#orientWrap .ob em{position:absolute;top:6px;left:8px;font-style:normal;font-size:11px;color:#9a7426}
#orientWrap .oi{display:block;border:2px solid #1d1d1f;border-radius:3px;background:repeating-linear-gradient(180deg,#fff 0 5px,#e6edf5 5px 7px)}
#orientWrap .oi.portrait{width:34px;height:46px}#orientWrap .oi.landscape{width:50px;height:34px;margin:6px 0}
@media print{body.printing #printArea .pdoc{font-family:"Segoe UI",Tahoma,Arial,sans-serif;color:#111;font-size:11.5pt}
 .pdoc .hdr{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #b8963e;padding-bottom:6px;margin-bottom:10px}
 .pdoc .hl{display:flex;align-items:center;gap:10px}.pdoc .hl img{height:16mm;width:auto}
 .pdoc .hdr h1{font-size:15pt;margin:0;color:#111}.pdoc .hdr .o{font-size:11pt;font-weight:700}.pdoc .hdr .d{color:#555;font-size:9pt}
 .pdoc h2{font-size:13pt;color:#111;margin:10px 0 6px}.pdoc h3{font-size:12pt;margin:8px 0 4px}
 .pdoc table{width:100%;border-collapse:collapse;margin-bottom:8px}.pdoc tr{page-break-inside:avoid}
 .pdoc th,.pdoc td{border:1px solid #999;padding:4px 5px;text-align:right;vertical-align:top}.pdoc th{background:#f1ede2}
 .pdoc .kv,.pdoc .grid2{display:grid;grid-template-columns:repeat(3,1fr);gap:3px 12px;margin-bottom:8px}.pdoc .kv span,.pdoc .muted{color:#555}
 .pdoc .tag{border:1px solid #999;border-radius:8px;padding:0 5px}.pdoc .verdict{border:1px solid #bbb;padding:5px;margin:5px 0}
 .pdoc .deg{border:1px solid #bbb;border-radius:6px;padding:6px;margin-bottom:8px;page-break-inside:avoid}
 .pdoc .kpis{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.pdoc .kpi{border:1px solid #bbb;border-radius:6px;padding:4px 8px;display:flex;gap:8px}
 .pdoc .bar{display:grid;grid-template-columns:120px 1fr 50px;gap:5px;align-items:center;margin:2px 0}.pdoc .bar i{display:block;height:8px;background:#b8963e;border-radius:4px}
 .pdoc .item{display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding:4px 0}
 .pdoc .sign{display:flex;justify-content:space-between;margin-top:30px}.pdoc .sign div{width:30%;border-top:1px solid #777;text-align:center;padding-top:3px}
 .pdoc .ftr{margin-top:12px;border-top:1px solid #ccc;padding-top:4px;color:#777;font-size:9pt;text-align:center}
 .pdoc button,.pdoc .noprint,.pdoc a.walink,.pdoc select,.pdoc input{display:none!important}
 .pdoc a{color:#111;text-decoration:none;border:0}.pdoc table{table-layout:auto;font-size:9.5pt;word-break:normal;overflow-wrap:break-word}.pdoc table:not(.pwrap) td .muted{white-space:nowrap}
 .pdoc th:empty,.pdoc td:empty{padding:0;border-left:0;border-right:0}
 /* ===== التنسيق الموحّد لصفحات الطباعة ===== */
 .pdoc .phdr{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;border-bottom:2px solid #b8963e;padding-bottom:2mm;margin-bottom:3.5mm}
 .pdoc .phdr .po1{color:#1f4e8c;font-weight:700;font-size:12.5pt}.pdoc .phdr .po2{font-size:9.5pt;color:#444}.pdoc .phdr .psub{font-size:9.5pt;color:#333;margin-top:1mm}
 .pdoc .phdr .pc{text-align:center}.pdoc .phdr .pc img{height:17mm;width:auto;display:block;margin:0 auto}
 .pdoc .phdr .pt{display:inline-block;margin-top:1mm;border:1px solid #333;border-radius:3mm;padding:.6mm 7mm;font-size:13.5pt;font-weight:700;color:#111}
 .pdoc .phdr .pl{text-align:left;font-size:9pt;color:#333}.pdoc .phdr .pl>div:first-child{direction:ltr}.pdoc .phdr .pn{font-size:11.5pt;font-weight:700;color:#111;margin-top:2mm}
 .pdoc .pwrap{table-layout:fixed;width:100%;border-collapse:collapse;margin:0!important;font-size:inherit!important}
 .pdoc .pwrap>thead>tr>td,.pdoc .pwrap>tbody>tr>td,.pdoc .pwrap>tfoot>tr>td{border:0!important;padding:0!important;background:none!important}
 .pdoc .pwrap>tbody>tr{page-break-inside:auto!important}
 .pdoc .prun{display:flex;justify-content:space-between;padding:7mm 0 2mm;font-size:7.5pt;color:#999}
 .pdoc .pfoot{border-top:1px solid #ddd;margin-top:2mm;padding:1.5mm 0 7mm;font-size:7.5pt;color:#999;text-align:center}
 .pdoc .pfil{display:flex;flex-wrap:wrap;gap:2mm;margin:0 0 3mm}.pdoc .pfil span{background:#f3f3f3;border:1px solid #ddd;border-radius:2mm;padding:.6mm 3mm;font-size:9.5pt}
 .pdoc h2{color:#1f4e8c!important;border-right:3px solid #b8963e;padding-right:2mm;font-size:12.5pt}
 .pdoc .kv{background:#f7f7f7;border:1px solid #e2e2e2;border-radius:2mm;padding:2mm 3mm}
 .pdoc table:not(.pwrap):not(.rtab):not(.ntab):not(.acksig) th{background:#e4e4e4!important;border:1px solid #888;font-weight:700;color:#111;white-space:nowrap;padding:1.4mm 1.6mm}
 .pdoc table:not(.pwrap):not(.rtab):not(.ntab):not(.acksig) td{border:1px solid #aaa;padding:1.2mm 1.6mm}
 .pdoc table:not(.pwrap):not(.rtab):not(.ntab):not(.acksig)>tbody>tr:nth-child(even)>td{background:#f5f5f5}
 .pdoc .rhdr .rl .rdt{font-size:8.5pt;font-weight:400;color:#333;direction:ltr;margin-top:1mm}
 .pdoc .ftr{display:none}
 .pdoc .card{border:0!important;box-shadow:none!important;background:none!important;padding:0!important;margin:0 0 4mm!important;border-radius:0!important}
 .pdoc .kpis{display:flex!important;flex-wrap:wrap;gap:2mm}.pdoc .kpi,.pdoc .kpis>*{border:1px solid #ccc!important;border-radius:2mm;padding:1.5mm 3mm!important;box-shadow:none!important;background:#f7f7f7!important;min-width:0!important}
 .pdoc *{box-shadow:none!important;max-width:100%}.pdoc .cols,.pdoc .grid,.pdoc .grid2{min-width:0}}

@media print{html>*:not(body),body.printing>*{display:none!important}body.printing ~ *{display:none!important}body.printing #printArea{display:block!important}body.printing{background:#fff;margin:0}
 .ackprint{font-size:10.5pt;line-height:1.36;color:#000}
 .ackprint .ackdoc{font-size:10.5pt;line-height:1.36}
 .ackprint h2,.ackprint .ack-t{font-size:13pt;margin:0 0 1mm;color:#000}
 .ackprint .ack-o{font-size:10pt;margin:0 0 2mm;color:#000}
 .ackprint h3{font-size:10.5pt;margin:1.2mm 0 .2mm;color:#000}
 .ackprint p{margin:.6mm 0}.ackprint ol{margin:0;padding-inline-start:5mm}.ackprint li{margin:0}
 .acklogo{float:left;height:17mm;width:auto;margin:-2mm 0 0 0}
 .acksigs{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:2.5mm;page-break-inside:avoid}
 .acksig{width:100%;border-collapse:collapse;font-size:9.5pt}.acksig caption{font-weight:700;text-align:right;padding-bottom:1mm;font-size:10pt}
 .acksig td{border:1px solid #444;padding:1.2mm 2mm}.acksig td:first-child{width:40%;font-weight:700}.acksig td.line{height:7mm}
 .pdoc,.pdoc *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .rhdr{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;margin-bottom:2mm}
 .rhdr .rr{font-size:9pt;line-height:1.5}.rhdr .ro{font-size:12pt;font-weight:700}
 .rhdr .rc{text-align:center}.rhdr .rc img{height:28mm;width:auto}.rhdr .rt1{font-size:13pt;font-weight:700;border:1px solid #000;border-radius:3mm;padding:.5mm 6mm;margin-top:1mm}
 .rhdr .rl{text-align:left;font-size:11pt;font-weight:700}
 .rtab{width:100%;border-collapse:collapse;font-size:7.5pt!important;word-break:normal!important}.rtab th{background:#d9d9d9;border:1px solid #777;padding:1mm;font-size:7.5pt;white-space:nowrap}
 body.p-land .rtab,body.p-land .rtab th{font-size:8.5pt!important}
 .rtab td:last-child{min-width:25mm}.rtab td.rpart{min-width:30mm}
 .rtab td{border-left:1px solid #bbb;border-right:1px solid #bbb;padding:.4mm 1.2mm;vertical-align:top}
 .rtab td[rowspan] div{min-height:3.6mm}.rtab .rno{text-align:center;font-weight:700}.rtab .rno small{display:block;font-size:9pt}
 .rtab tr.rt td{border-top:1px solid #777}.rtab tr.rbt td{border-bottom:1px solid #777}
 .rtab tr.rb td{background:#f0f0f0}.rtab tr.rcur td{font-weight:700}
 .rtab tr.rday td{background:#bfbfbf!important;text-align:center;font-weight:700;font-size:10pt;border:1px solid #777;padding:1mm}
 .rtab tr.rt,.rtab tr.rcur,.rtab tr.rbt{page-break-inside:avoid}.rtab .nw{white-space:nowrap}
 .pdoc .rtab td:empty{padding:.4mm 1.2mm}
 .rtab,.rtab th,.rtab td,.rtab td *,.rhdr,.rhdr *{font-weight:700!important;color:#000!important}
 .rtab td.rpart>div+div{margin-top:2.5mm}
 /* نوتة الحضور مضغوطة لتأخذ نصف ورقة A4 تقريباً */
 .nprint{font-family:'Simplified Arabic','Traditional Arabic',Tahoma,sans-serif;color:#000;font-size:14pt;line-height:1.3;page-break-inside:avoid}
 .nprint .nleft{float:left;display:flex;flex-direction:column;align-items:flex-end;gap:1mm;margin:0 0 1mm 4mm}.nprint .nhdr{margin-bottom:0}
 .nprint .nleft img{height:30mm;width:auto}.nprint .no1{color:#1f4e8c;font-weight:700;font-size:11.5pt}.nprint .no2{font-size:9.5pt;color:#333}
 .nprint .ntitle{text-align:center;padding-left:30mm;font-size:17pt;font-weight:700;color:#4d7a12;text-decoration:underline;text-underline-offset:1.5mm;margin:0 0 1.5mm}
 .nprint .nline,.nprint .nsec,.nprint .nsec2{padding-right:3mm}.nprint .nline{display:flex;gap:3mm;align-items:baseline;margin:.8mm 0}
 .nprint .nlaw{font-size:14pt;font-weight:700}.nprint .nval{color:#4d7a12}.nprint .nauto{font-size:15pt;color:#1a6f80;letter-spacing:.3mm}
 .nprint .ntab{clear:both;width:100%;border-collapse:separate;border-spacing:0 1mm;margin:.5mm 0 1mm;font-size:14pt!important}
 .nprint .ntab th{border:0!important;width:36mm;background:#e8e8e8!important;border-radius:1.5mm;text-align:right;font-weight:400;padding:.9mm 3mm;white-space:nowrap}
 .nprint .ntab td{padding:.9mm 4mm;border:0!important}.nprint .ndate{text-align:left;font-size:8.5pt;color:#333;direction:ltr}.nprint .ncourt{display:inline-block;margin-right:10mm;font-weight:700}
 .nprint .nsec{font-weight:400;text-decoration:underline;color:#4d7a12;margin:2mm 0 0}.nprint .nsec2{color:#4d7a12;margin:2mm 0 0}
 .nprint .nml{white-space:pre-wrap;padding:0 4mm;min-height:8mm}
 .nprint .nreq .nml{font-size:16pt;font-weight:700;color:#000}
 .nprint .nlines div{border-bottom:1px dotted #999;height:5.8mm}
 .nprint .nthanks{text-align:center;margin:2.5mm 0 1mm;color:#4d7a12}.nprint .nsign{text-align:left;margin-left:20mm;color:#4d7a12;font-weight:700}
 .uprint .nsec,.uprint .nsec2,.uprint .nml,.uprint .nml *{font-size:15pt!important;line-height:1.5}
 @page{size:A4;margin:9mm 11mm}}

/* شريط التمرير دائماً على الجهة اليمنى: الحاوية التي تتمرر تُضبط يسار-يمين، ومحتواها يبقى عربياً من اليمين */
html{direction:ltr}body{direction:rtl}
/* شريط تمرير واحد فقط: عند فتح نافذة فوق الصفحة (الترحيب، النوافذ المنبثقة، الدخول، الإقرار، اختيار الاتجاه) تتوقف الصفحة الخلفية عن التمرير */
html:has(#welcome),html:has(#overlay.show),html:has(body.locked),html:has(#ackWrap[style*="flex"]),html:has(#orientWrap){overflow:hidden}
#welcome,#overlay,#ackWrap,#gateWrap{direction:ltr}
#welcome>*,#overlay>*,#ackWrap>*,#gateWrap>*{direction:rtl}
.scroll{direction:ltr;text-align:right}.scroll>*{direction:rtl}   /* القوائم الداخلية في الرئيسية وأعمالي والمحاسبة */
#welcome{position:fixed;inset:0;z-index:900;background:linear-gradient(180deg,#eef5fc 0%,#fff 60%);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:max(28px,env(safe-area-inset-top)) 16px 28px}
.wbox{width:min(520px,100%);display:flex;flex-direction:column;align-items:stretch;gap:12px;text-align:center}
.wlogo{width:min(220px,60vw);height:auto;align-self:center}
.wgreet{color:#5b6b7f;font-size:15px}.wbox h1{margin:0;font-size:26px;color:#1d1d1f}.wdate{color:#6b7a8c;font-size:14px}
.wcards{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px}
.wcard{background:#fff;border:1px solid #dbe5f0;border-radius:14px;padding:14px 10px;display:flex;flex-direction:column;gap:4px;align-items:center;cursor:pointer;font:inherit}
.wcard b{font-size:26px;color:#2b6cb0}.wcard span{font-size:13px;color:#5b6b7f}.wcard.red b{color:#d64545}.wcard.blue{background:#eaf3fc}
.wlist{background:#fff;border:1px solid #dbe5f0;border-radius:14px;padding:10px 12px;text-align:right}
.wlh{font-weight:700;color:#1d1d1f;margin-bottom:6px}.witem{display:grid;grid-template-columns:70px 1fr;gap:2px 8px;padding:6px 0;border-top:1px solid #eef2f7}
.witem:first-of-type{border-top:0}.witem span{grid-row:span 2;color:#2b6cb0;font-weight:600;font-size:13px}.witem small{color:#6b7a8c}
#welcome .big{font-size:17px;padding:14px;border-radius:12px;margin-top:4px}

.brandrow{display:flex;align-items:center;gap:12px}.hlogo{height:86px;width:auto;filter:brightness(.7) saturate(1.35) contrast(1.12)}.wlogo,.gate>img{filter:brightness(.7) saturate(1.35) contrast(1.12)}.brand{display:flex;flex-direction:column;gap:3px}.brand h1{margin:0;color:#8A6A2E;font-family:'AmiriB','Amiri','Traditional Arabic',serif;font-size:34px!important;font-weight:700;line-height:1.25;word-spacing:-.18em;letter-spacing:0}@font-face{font-family:'AmiriB';src:url(fonts/amiri-bold.woff) format('woff');font-weight:700;font-display:swap}@media(max-width:700px){.hlogo{height:64px}.brand h1{font-size:26px!important}}.hello{font-size:13px;color:#5b6b7f;font-weight:500}
'''
csp=("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
     "connect-src 'self' https://bgzqendvisvuynbtgyuc.supabase.co wss://bgzqendvisvuynbtgyuc.supabase.co; "
     "font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-src blob:; worker-src 'self'")
html=f'''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="{csp}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="مكتب الرويعي">
<meta name="theme-color" content="#ffffff">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png?v=4">
<link rel="icon" href="icons/icon-192.png?v=4">
<title>مكتب المحامية نادية الرويعي</title>
<style>{css}{gate_css}{MC_CSS}@media(min-width:761px){{html,body{{overflow-x:clip}}table.tfit1 td,table.tfit1 th{{white-space:normal!important;padding-left:4px!important;padding-right:4px!important}}table.tfit1 td .dnw,table.tfit1 td.dnw{{white-space:nowrap!important}}table.tfit2 td,table.tfit2 th{{font-size:12px!important;padding-left:3px!important;padding-right:3px!important}}table.tfit2 input,table.tfit2 select{{min-width:0!important}}}}table.ktab td.kcl{{min-width:205px!important}}table.ktab td.ksubj{{max-width:118px!important}}table.ktab td.ccno{{min-width:118px!important}}table.ktab td:nth-child(8),table.ktab td:nth-child(9){{font-size:13px;padding-left:3px!important;padding-right:3px!important}}table.ktab th{{padding-left:4px!important;padding-right:4px!important}}@media(max-width:1250px){{table.ktab td.kcl{{min-width:160px!important}}table.ktab td.ksubj{{max-width:90px!important}}table.ktab td.knext{{min-width:130px!important}}}}table.ktab td.kcl{{min-width:205px!important;max-width:330px!important;white-space:normal!important}}table.ktab td.kcl>b{{white-space:normal!important}}table.ktab td.kcl small{{white-space:normal!important}}table.ktab td.ccno{{min-width:118px!important;max-width:165px!important}}table.ktab td.ccno .cn3{{white-space:normal!important}}table.ktab td.ksubj{{max-width:118px!important}}table.ktab td.ksubj .ksd{{max-width:112px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}table.ktab td.cfile{{white-space:nowrap}}.ktab td.kcl{{min-width:230px;vertical-align:top}}.ktab td.kcl>b,.ktab td.kcl>span,.ktab td.kcl small span{{white-space:nowrap}}.ktab td.knext{{min-width:210px;max-width:260px!important}}.ktab td.kcl>small{{display:block;margin-top:3px;line-height:1.6}}.ktab td{{vertical-align:top}}.ktab td.ccno{{min-width:118px!important;max-width:none!important;width:1%;white-space:normal!important}}.ktab td.ccno .cn1,.ktab td.ccno .cn2{{white-space:nowrap;font-weight:700}}.ktab td.ccno .cn2{{font-size:12.5px}}.ktab td.ccno .cn3{{white-space:nowrap;font-size:11.5px;line-height:1.5;margin-top:2px}}.ktab td.ksubj{{white-space:nowrap;max-width:170px;overflow:hidden;text-overflow:ellipsis}}.ktab .kcode{{color:#6B7280;font-size:12px;font-weight:600;margin-top:3px}}.ktab .kdeg{{white-space:nowrap}}.ktab td.knext .kdec{{-webkit-line-clamp:2}}@media(max-width:1300px){{.ktab td.kcl{{min-width:160px}}.ktab td.kcl>b{{white-space:normal}}.ktab td.ccno .cn3{{white-space:normal}}}}.ktab td.cfile,.ktab td.kno{{vertical-align:top}}.ttab td.tcl>div:first-child,.dtab td.tcl>div:first-child{{white-space:nowrap}}@media(max-width:760px){{.ktab td.kcl{{min-width:0}}.ktab td.kcl>b{{white-space:normal}}}}.ktab td.knext{{min-width:150px;max-width:240px}}.kdec{{margin-top:5px;font-size:12.5px;line-height:1.5;color:#374151;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:normal}}.kdec.kver{{color:#065F46}}.kdec b{{font-weight:800}}.ktab td.kno,.ktab th.kno{{text-align:center;font-weight:800;color:#6B7280;white-space:nowrap;width:1%}}table.ktab thead select.kf{{min-width:80px!important;width:80px!important;max-width:80px!important;padding-left:20px!important;padding-right:5px!important;font-size:12.5px!important}}.ktab td:nth-child(7) .tag{{padding:2px 7px}}.ktab td:nth-child(7),.ktab th:nth-child(7){{width:1%;padding-left:4px!important;padding-right:4px!important}}.bd2{{display:inline-block;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap}}.bd2.g{{background:#ECFDF5;color:#065F46}}.bd2.y{{background:#FFFBEB;color:#92400E}}.s2{{font-size:11px;color:#4B5563;white-space:nowrap}}.dbtns{{display:flex;gap:4px;margin-top:4px;flex-wrap:nowrap}}.dbtns button{{padding:3px 8px!important;font-size:12px!important}}.donesec{{margin-top:14px}}.donesec>summary{{cursor:pointer;list-style:revert}}.donesec[open]>summary{{margin-bottom:10px}}table thead select{{min-width:74px;padding-left:24px!important;padding-right:8px!important;text-overflow:clip}}table thead input:not([type=checkbox]){{min-width:70px}}table thead .dtwrap{{min-width:98px}}table thead .dttxt{{min-width:98px!important;font-size:12px!important}}table thead th{{vertical-align:middle}}.navtop{{position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--card,#fff);margin:-8px -4px 10px;padding:6px 4px 8px;border-bottom:1px dashed #E5DFD3}}.navcrumb{{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;color:#6B7280;min-width:0}}.navbtns{{display:flex;gap:6px;flex-shrink:0;margin-inline-start:auto}}.navbtns button{{white-space:nowrap}}.pdoc .navtop{{display:none!important}}.navcrumb a{{color:#7A5A22;text-decoration:none;font-weight:600}}.navcrumb a:hover{{text-decoration:underline}}.navcrumb b{{color:#111827}}.navbk{{margin-inline-start:6px}}.ktab thead th{{white-space:nowrap;font-size:12.5px}}.ktab thead select.kf{{min-width:92px;padding-left:22px!important}}.ktab td:nth-child(7){{white-space:nowrap}}@media(max-width:760px){{.ktab thead th{{white-space:normal}}}}td.cfile{{font-weight:800;white-space:nowrap;font-size:14px}}td.ccode{{color:#6B7280;font-size:12px;white-space:nowrap}}td.ccno{{font-size:13px;max-width:200px}}td.ccno>span:first-child,td.ccno{{white-space:normal}}td.ccno .tct{{font-size:11.5px;white-space:normal}}.ktab td{{padding-left:6px!important;padding-right:6px!important}}.hello,.brand .hello,#hello{{color:#1F2937!important;font-weight:700!important;font-size:15px!important}}:root{{--bg:#F4EDE0;--card:#FFFEFB;--line:#E5DCCB}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:400;src:url(fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC,U+102E0-102FB,U+10E60-10E7E,U+10EC2-10EC4,U+10EFC-10EFF,U+1EE00-1EE03,U+1EE05-1EE1F,U+1EE21-1EE22,U+1EE24,U+1EE27,U+1EE29-1EE32,U+1EE34-1EE37,U+1EE39,U+1EE3B,U+1EE42,U+1EE47,U+1EE49,U+1EE4B,U+1EE4D-1EE4F,U+1EE51-1EE52,U+1EE54,U+1EE57,U+1EE59,U+1EE5B,U+1EE5D,U+1EE5F,U+1EE61-1EE62,U+1EE64,U+1EE67-1EE6A,U+1EE6C-1EE72,U+1EE74-1EE77,U+1EE79-1EE7C,U+1EE7E,U+1EE80-1EE89,U+1EE8B-1EE9B,U+1EEA1-1EEA3,U+1EEA5-1EEA9,U+1EEAB-1EEBB,U+1EEF0-1EEF1}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:400;src:url(fonts/ibm-plex-sans-arabic-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:600;src:url(fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC,U+102E0-102FB,U+10E60-10E7E,U+10EC2-10EC4,U+10EFC-10EFF,U+1EE00-1EE03,U+1EE05-1EE1F,U+1EE21-1EE22,U+1EE24,U+1EE27,U+1EE29-1EE32,U+1EE34-1EE37,U+1EE39,U+1EE3B,U+1EE42,U+1EE47,U+1EE49,U+1EE4B,U+1EE4D-1EE4F,U+1EE51-1EE52,U+1EE54,U+1EE57,U+1EE59,U+1EE5B,U+1EE5D,U+1EE5F,U+1EE61-1EE62,U+1EE64,U+1EE67-1EE6A,U+1EE6C-1EE72,U+1EE74-1EE77,U+1EE79-1EE7C,U+1EE7E,U+1EE80-1EE89,U+1EE8B-1EE9B,U+1EEA1-1EEA3,U+1EEA5-1EEA9,U+1EEAB-1EEBB,U+1EEF0-1EEF1}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:600;src:url(fonts/ibm-plex-sans-arabic-latin-600-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:700;src:url(fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC,U+102E0-102FB,U+10E60-10E7E,U+10EC2-10EC4,U+10EFC-10EFF,U+1EE00-1EE03,U+1EE05-1EE1F,U+1EE21-1EE22,U+1EE24,U+1EE27,U+1EE29-1EE32,U+1EE34-1EE37,U+1EE39,U+1EE3B,U+1EE42,U+1EE47,U+1EE49,U+1EE4B,U+1EE4D-1EE4F,U+1EE51-1EE52,U+1EE54,U+1EE57,U+1EE59,U+1EE5B,U+1EE5D,U+1EE5F,U+1EE61-1EE62,U+1EE64,U+1EE67-1EE6A,U+1EE6C-1EE72,U+1EE74-1EE77,U+1EE79-1EE7C,U+1EE7E,U+1EE80-1EE89,U+1EE8B-1EE9B,U+1EEA1-1EEA3,U+1EEA5-1EEA9,U+1EEAB-1EEBB,U+1EEF0-1EEF1}}@font-face{{font-family:'PlexAr';font-style:normal;font-display:swap;font-weight:700;src:url(fonts/ibm-plex-sans-arabic-latin-700-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}}body,input,select,textarea,button{{font-family:'PlexAr',system-ui,'Segoe UI',Tahoma,Arial,sans-serif}}body{{font-weight:600;color:#111827}}:root{{--text:#111827;--muted:#4B5563}}input,select,textarea,button{{font-weight:600}}.muted,small{{color:#4B5563}}header,#panel,.kpi,.wcard,.wlist{{background:var(--card)!important}}body.printing,body.printing #printArea,.pdoc{{background:#fff!important}}.ttab tr.tgrp td{{background:#d9dde3!important;font-weight:800!important;font-size:14px;text-align:right;padding:7px 10px!important;color:#1f2d3d}}.pdoc .ttab tr.tgrp td{{background:#d0d0d0!important;font-size:11pt!important;text-align:center}}.pdoc .ttab tr.tgrp.pb{{break-before:page;page-break-before:always}}.dtwrap{{position:relative;display:block;width:100%}}label .dtwrap{{margin-top:4px}}.dttxt{{width:100%;padding-left:26px!important;direction:ltr;text-align:right}}.dttxt.bad{{border-color:#d33!important;background:#fff4f4}}.dthid{{position:absolute!important;left:0;bottom:0;width:1px!important;height:1px!important;opacity:0;pointer-events:none;padding:0!important;border:0!important}}.dtbtn{{position:absolute;left:3px;top:50%;transform:translateY(-50%);border:0!important;background:transparent!important;padding:2px 4px!important;cursor:pointer;font-size:14px;line-height:1;box-shadow:none!important}}.pdoc .dtbtn{{display:none!important}}.ttab{{font-size:13px}}.ttab td,.ttab th{{white-space:nowrap;padding-left:4px!important;padding-right:4px!important}}.ttab td.tcl,.ttab td.ttl,.ttab td:nth-child(4),.ttab td.trep,.ttab th{{white-space:normal}}.ttab td.tcl{{min-width:100px;max-width:200px}}.ttab td.ttl{{min-width:110px;max-width:230px}}.ttab td:nth-child(4){{min-width:105px;max-width:200px}}.ttab .tct{{font-size:12px}}.ttab .trole{{color:#555;font-size:12px}}.ttab td.trep .trtxt{{max-width:160px}}.ttab td.tst select{{max-width:110px}}.ttab td.tst{{white-space:normal}}.ttab td.tst .tack{{display:block;font-size:11px;white-space:normal;max-width:130px}}.ttab thead input[type=date]{{font-size:11px!important;padding:4px 2px!important;max-width:112px}}.ttab td.trep{{min-width:100px}}.tnum{{font-weight:700;margin-left:4px}}.pdoc h2.tkh2{{display:none!important}}.pdoc .tablewrap{{overflow:visible!important}}.pdoc .ttab{{width:100%!important;table-layout:auto}}.pdoc .ttab td,.pdoc .ttab th{{white-space:normal!important;word-break:normal!important}}.pdoc .ttab td.tstaff,.pdoc .ttab td.tby,.pdoc .ttab td:nth-child(6),.pdoc .ttab td:nth-child(7),.pdoc .ttab td:nth-child(8),.pdoc .ttab td.tno{{white-space:nowrap!important}}.pdoc .ttab td.tno{{text-align:center;width:7mm}}.pdoc .ttab td.tst{{max-width:22mm}}.pdoc .ttab td.tst .tack{{display:block;font-size:6.5pt;white-space:normal!important;margin:.5mm 0 0;line-height:1.25}}.pdoc .ttab td.trep{{min-width:35mm}}.pdoc .ttab .trtxt{{display:inline;max-width:none;white-space:normal}}.pdoc .ttab .trbtn{{display:none!important}}.pdoc .ttab,.pdoc .ttab td,.pdoc .ttab th,.pdoc .ttab td *{{font-size:9.5pt!important}}.pdoc .ttab td.tby,.pdoc .ttab thead tr:first-child th:nth-child(11),.pdoc .ttab tr:not(.tgrp)>td:last-child,.pdoc .ttab thead tr:first-child th:last-child{{display:none!important}}.pdoc .ttab td,.pdoc .ttab th{{min-width:0!important;max-width:none!important;padding:1mm 1.2mm!important}}.pdoc .ttab td.trep{{min-width:28mm!important}}.pdoc .ttab td.tst .tack{{font-size:7.5pt!important}}.pdoc .ttab .tct{{font-size:8.5pt!important}}.pdoc .ttab td,.pdoc .ttab th{{padding:1.6mm 1.8mm!important;line-height:1.45}}.pdoc .ttab thead tr:nth-child(2){{display:none!important}}.pdoc .ttab tr{{page-break-inside:avoid}}.ttab td,.ttab td *:not(.tack){{font-weight:700!important;color:#111}}.ttab td .muted{{color:#333!important}}.ttab .tack{{font-weight:700!important}}@media(max-width:760px){{.ttab td,.ttab th{{white-space:normal}}}}.ttab td{{vertical-align:middle}}.ttab .tack{{margin:0 4px 0 0}}.trtxt{{display:inline-block;max-width:220px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;font-size:13px}}.trbtn{{padding:3px 8px!important;font-size:12px!important}}.trhead{{margin-bottom:10px}}.trlist{{max-height:300px;overflow:auto;margin-bottom:12px}}.tritem{{border:1px solid #e5e5e5;border-radius:8px;padding:8px 10px;margin-bottom:8px;background:#fafafa}}.tackbar{{background:#fdecec;border:2px solid #d33;border-radius:10px;padding:10px 12px;margin:0 0 12px}}.tackh{{font-weight:700;color:#a11;margin-bottom:6px}}.tackrow{{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #f3c4c4;flex-wrap:wrap}}.tackrow:first-of-type{{border-top:0}}.tackbtns{{display:flex;gap:6px}}.tackadm{{background:#fff8e6;border:1px solid #e0b100;border-radius:10px;padding:8px 12px;margin:0 0 12px}}.tackadm.late{{background:#fdecec;border-color:#d33}}.tackadm summary{{cursor:pointer;font-weight:700}}.tackadm .tackrow{{border-top-color:#eee}}.tack{{display:inline-block;font-size:12px;margin-top:3px;white-space:nowrap}}.tack.ok{{color:#1b7a3a}}.tack.seen{{color:#8a6a00}}.tack.wait{{color:#666}}.tack.late{{color:#c00;font-weight:700}}.tackinfo{{margin:-4px 0 10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}}.cswrap{{position:relative}}.cswrap .cshid{{position:absolute!important;opacity:0;pointer-events:none;width:1px!important;height:1px!important;bottom:0;right:0}}.csin{{width:100%}}.csbox{{display:none;position:absolute;z-index:60;top:100%;right:0;left:0;max-height:260px;overflow:auto;background:#fff;border:1px solid #c9ced6;border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.12);margin-top:2px}}.csit{{padding:7px 10px;cursor:pointer;border-bottom:1px solid #f0f0f0}}.csit:hover,.csit.on{{background:#eaf2fd}}.csno{{padding:8px 10px;color:#888}}.pghid{{display:none!important}}.pgmore{{margin:8px 0;display:block}}@media print{{.pghid{{display:table-row!important}}.pgmore{{display:none!important}}}}.recup{{display:inline-flex;align-items:center;cursor:pointer;white-space:nowrap}}label.primary.recup{{background:var(--blue);color:#fff;border:0;padding:9px 18px;border-radius:8px;font-size:inherit;margin:0}}label.primary.recup:hover{{filter:brightness(1.08)}}.recfield{{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}}.npvbox{{border:1px solid #d6dbe3;border-radius:10px;background:#f3f4f6;padding:10px;overflow:auto;max-height:70vh}}.reqwrap{{position:relative;display:inline-block}}.reqmenu{{position:absolute;top:100%;inset-inline-end:0;z-index:50;background:#fff;border:1px solid #d6dbe3;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:6px;display:flex;flex-direction:column;gap:4px;min-width:220px;margin-top:4px}}.reqmenu button{{text-align:start;background:#f5f7fa;border:0;border-radius:8px;padding:9px 12px;cursor:pointer;white-space:nowrap}}.reqmenu button:hover{{background:#e6eefb}}</style>
</head>
<body class="locked">
{body}<script src="app.js?v=__V__"></script>
</body>
</html>
'''
# esc يجب أن يكون معرّفاً قبل استخدام شاشة الدخول: supa أولاً ثم التطبيق ثم بدء المصادقة
appjs=supa+"\n"+js+"\nbootAuth();\n"
# صفة الموكل تظهر دائماً بجانب اسمه أينما ذُكر مع قضية (القوائم، النوافذ، التقارير)
import re as _re
def _cr(m):
    v=m.group(1); rest=appjs_ref[0][m.end():m.end()+40]
    if rest.startswith('</b>${k.role') or rest.startswith('</b>${role') or rest.startswith('${'): return m.group(0)
    if rest.startswith(' ضد'): return m.group(0)+'${crTag('+v+').replace(/ <span class="oppn">.*$/,\'\')}'
    return m.group(0)+'${crTag('+v+')}'
appjs_ref=[appjs]
appjs=_re.sub(r'\$\{esc\(clientName\((k|x\.k|t|r\.k)\.clientId\)\)\}',_cr,appjs)
appjs=appjs.replace("${esc(k?clientName(k.clientId):'—')}","${esc(k?clientName(k.clientId):'—')}${k?crTag(k):''}")
appjs=appjs.replace("${esc(k?clientName(k.clientId):'')}","${esc(k?clientName(k.clientId):'')}${k?crTag(k):''}")
appjs=appjs.replace("<h2>القضية ${esc(k.code)} — ${esc(clientName(k.clientId))}${crTag(k)}</h2>","<h2>القضية ${esc(k.code)} — ${esc(clientName(k.clientId))}${crTag(k).replace(/ <span class=\"oppn\">.*$/,'')}</h2>")
for _v in ['k','x.k']:
    appjs=appjs.replace("${crTag("+_v+")}</b> — ${esc("+_v+".subject)}<br><small","${crTag("+_v+")}</b><span class=\"subj\">${esc("+_v+".subject)}</span><small")
    appjs=appjs.replace("${crTag("+_v+")}</b> — ${esc("+_v+".subject)} <span c","${crTag("+_v+")}</b><span class=\"subj\">${esc("+_v+".subject)}</span> <span c")
appjs=appjs.replace("${k?crTag(k):''}</b><br><small>","${k?crTag(k):''}</b><small style=\"display:block\">")
appjs=appjs.replace(",clientName(k.clientId),",",clientName(k.clientId)+crTxt(k),")
appjs=appjs.replace("`الموكل: ${clientName(k.clientId)}`","`الموكل: ${clientName(k.clientId)+crTxt(k)}`")
appjs=appjs.replace("${esc(r.k?clientName(r.k.clientId):'')}","${esc(r.k?clientName(r.k.clientId):'')}${r.k?crTag(r.k):''}")
appjs=appjs.replace("\nbootAuth();\n","\nfunction crTxt(k){const r=k&&k.role?OPP_ROLE[k.role]:'';return r?' ('+r+')':'';}\nfunction crTag(o){try{let k=o;if(!(o&&o.role!==undefined&&o.code))k=o&&o.caseId?data.cases.find(x=>x.id===o.caseId):(o&&o.caseCode?caseOfCode(o.caseCode):null);if(!k)return '';const r=k.role?OPP_ROLE[k.role]:'';return (r?' <span class=\"muted crole\">('+esc(r)+')</span>':'')+(k.opponent?' <span class=\"oppn\">الخصم: '+esc(k.opponent)+(k.role?' <span class=\"muted\">('+esc(k.role)+')</span>':'')+'</span>':'');}catch(e){return '';}}\nbootAuth();\n",1)

appjs+='\n// تحديث تقني\n'
# البحث: «ا» تطابق «أ إ آ» (وكذلك ة/ه، ى/ي، ؤ/و، ئ/ي) في كل خانات البحث والفلاتر
_SN="function srchNorm(s){return String(s==null?'':s).toLowerCase().replace(/[\\u064B-\\u0652\\u0640]/g,'').replace(/[\\u0623\\u0625\\u0622\\u0671]/g,'\\u0627').replace(/\\u0629/g,'\\u0647').replace(/\\u0649/g,'\\u064A').replace(/\\u0624/g,'\\u0648').replace(/\\u0626/g,'\\u064A');}\n"
_n0=appjs.count("low=x=>String(x||'').toLowerCase()")
appjs=appjs.replace("low=x=>String(x||'').toLowerCase()","low=x=>srchNorm(x)")
for _a,_b in [("JSON.stringify(x).toLowerCase().includes(q)","srchNorm(JSON.stringify(x)).includes(srchNorm(q))"),
  ("clientName(k.clientId).toLowerCase().includes(q)","srchNorm(clientName(k.clientId)).includes(srchNorm(q))"),
  ("JSON.stringify(a).toLowerCase().includes(f)||(byName(a.by)||'').toLowerCase().includes(f)","srchNorm(JSON.stringify(a)).includes(srchNorm(f))||srchNorm(byName(a.by)||'').includes(srchNorm(f))"),
  ("const normAr=s=>String(s||'').toLowerCase().replace(/[إأآا]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ـ/g,'').replace(/\\s+/g,' ').trim();","const normAr=s=>srchNorm(s).replace(/\\s+/g,' ').trim();")]:
    assert _a in appjs,_a[:50]
    appjs=appjs.replace(_a,_b)
appjs=_SN+appjs
assert _n0>=5,_n0
# سجل الحركات: «صفة الخصم» بدل «الوظيفة» في القضايا ودرجات التقاضي
_i=appjs.index('function auditDiff(col,a,b){');_j=appjs.index('\n}',_i)
_seg=appjs[_i:_j]
_seg=_seg.replace("function auditDiff(col,a,b){","function auditDiff(col,a,b){const F_AR2=Object.assign({},F_AR,(col==='cases'||col==='degrees')?{role:'صفة الخصم',oppRole:'صفة الخصم',clientRole:'صفة الموكل'}:{});",1).replace('F_AR[','F_AR2[')
assert _seg.count('F_AR2[')==3,_seg.count('F_AR2[')
appjs=appjs[:_i]+_seg+appjs[_j:]
# أكثر من موكل في القضية: الأسماء تُعرض مجتمعة، وقضايا الموكل تشمل القضايا المشترك فيها
import re as _re
_n=len(_re.findall(r'clientName\(([\w.]+)\.clientId\)',appjs))
appjs=_re.sub(r'clientName\(([\w.]+)\.clientId\)',r'caseClientName(\1)',appjs)
for _a,_b in [("list=list.filter(k=>k.clientId===caseClient)","list=list.filter(k=>caseHasClient(k,caseClient))"),
  ("data.cases.some(k=>k.clientId===id)","data.cases.some(k=>caseHasClient(k,id))"),
  ("cases.filter(k=>k.clientId===repClient)","cases.filter(k=>caseHasClient(k,repClient))"),
  ("data.cases.forEach(k=>{cnt[k.clientId]=(cnt[k.clientId]||0)+1;})","data.cases.forEach(k=>{[k.clientId].concat(k.coClients||[]).forEach(id=>{cnt[id]=(cnt[id]||0)+1;});})"),
  ("data.cases.forEach(k=>{(cc[k.clientId]=cc[k.clientId]||[]).push(k);})","data.cases.forEach(k=>{[k.clientId].concat(k.coClients||[]).forEach(id=>{(cc[id]=cc[id]||[]).push(k);});})"),
  ("<div><span>الموكل: </span><b>${esc(c.name||'—')}</b>","<div><span>الموكل: </span><b>${esc(c.name||'—')}</b>${coClientsHtml(k)}")]:
    assert _a in appjs,_a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("data.cases.filter(k=>k.clientId===c.id)","data.cases.filter(k=>caseHasClient(k,c.id))")
assert _n>=40,_n
# رول الجلسات: الدور/القاعة بعناوين، ونوع القضية/الدائرة في سطر واحد
_a="""<div class="nw">${esc(i.hall||'')}</div></td><td rowspan="3"><div>${esc(i.type||'')}</div>"""
_b="""<div class="nw">${(()=>{const hp=String(i.hall||'').split('/').map(x=>x.trim()).filter(Boolean);return hp.length>1?'الدور '+esc(hp[1])+' / القاعة '+esc(hp[0]):hp.length?'القاعة '+esc(hp[0]):'';})()}</div></td><td rowspan="3"><div class="nw">${esc(i.type||'')}</div>"""
assert _a in appjs
appjs=appjs.replace(_a,_b)
# الطباعة: سطر «مكتب المحامية…» و«عنوان التقرير» أعلى الصفحة يظهر من الصفحة الثانية فقط (الأولى فيها الترويسة الكاملة)
_a="st.textContent='@media print{@page{size:A4 '+o+';margin:'+m+';'+num+run+'}body.printing #printArea{padding:0}}';"
_b="st.textContent='@media print{@page{size:A4 '+o+';margin:'+m+';'+num+run+'}'+(run?'@page :first{@top-right{content:\"\"}@top-left{content:\"\"}}':'')+'body.printing #printArea{padding:0}}';"
assert _a in appjs
appjs=appjs.replace(_a,_b)
# رول الجلسات: «للمحاماة والاستشارات القانونية» كما في بقية المطبوعات
_a='<div class="ro">مكتب المحامية نادية الرويعي</div><div>المحاماة والاستشارات القانونية</div>'
assert _a in appjs
appjs=appjs.replace(_a,'<div class="ro">مكتب المحامية نادية الرويعي</div><div>للمحاماة والاستشارات القانونية</div>')
# الطباعة: رأس الصفحة الصغير لا يُقصّ عند حافة الورقة (هامش علوي أكبر والنص ينزل قرب المحتوى)
for _a,_b in [("const m=cfg.margin||(o==='landscape'?'10mm 10mm 12mm':'12mm 12mm 13mm');","const m=cfg.margin||(o==='landscape'?'16mm 10mm 14mm':'17mm 12mm 14mm');"),
  ("text-align:left;direction:ltr;unicode-bidi:isolate;font-size:9pt;color:#555;font-family:Tahoma,Arial,sans-serif}","text-align:left;direction:ltr;unicode-bidi:isolate;font-size:9pt;color:#555;font-family:Tahoma,Arial,sans-serif;vertical-align:top;padding-top:2mm}"),
  ("';font-size:7.5pt;color:#999;font-family:Tahoma,Arial,sans-serif}@top-left{content:'+q(cfg.run)+';font-size:7.5pt;color:#999;font-family:Tahoma,Arial,sans-serif}'","';font-size:8pt;color:#666;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2.5mm}@top-left{content:'+q(cfg.run)+';font-size:8pt;color:#666;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2.5mm}'")]:
    assert _a in appjs,_a[:50]
    appjs=appjs.replace(_a,_b)
# تأكيد استلام الإجراء: علامة الطلب عند الإيكال أو تغيير الموظف، والشريط في أعلى الشاشة، والحالة تحت عمود الحالة
for _a,_b in [("  if(!(await write('tasks',id,obj)))return;\n  flash('تم حفظ الإجراء');",
   "  if(obj.staffId&&prev.staffId!==obj.staffId){['seenAt','seenStaff','ackAt','ackBy','ackStaff','ackSelf'].forEach(x=>delete obj[x]);obj.ackReq=1;obj.assignAt=kwNow();obj.assignBy=myId||'';if(obj.staffId===myStaffId()){obj.ackAt=obj.assignAt;obj.ackBy=myId||'';obj.ackStaff=obj.staffId;obj.ackSelf=1;}}\n  if(!(await write('tasks',id,obj)))return;\n  flash('تم حفظ الإجراء');"),
  ("if(dbState==='ok') return backupReminder()+","if(dbState==='ok') return (()=>{try{return tackBanner();}catch(e){return '';}})()+backupReminder()+"),
  ("<select data-act-change=\"taskstatus\" data-id=\"${esc(t.id)}\" style=\"padding:4px 6px;font-size:13px\">${optList(TASK_STATUS,st)}</select>`}</td>","<select data-act-change=\"taskstatus\" data-id=\"${esc(t.id)}\" style=\"padding:4px 6px;font-size:13px\">${optList(TASK_STATUS,st)}</select>`}${(()=>{try{const x=tackState(t);return x?'<br>'+x:'';}catch(e){return '';}})()}</td>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# نموذج الإجراء: حذف التكلفة والساعات والوصف، وإضافة اختيار القضية بعد اختيار الموكل
for _a,_b in [("""   <label>تكلفة الإجراء (${KD})<input name="cost" type="number" step="0.001" min="0" value="${esc(t.cost||0)}"></label>
   <label>عدد الساعات (hh:mm)<input name="hours" placeholder="01:30" value="${esc(t.hours||'')}"></label>
""",""),
  ("""</select></label>`}
   <label class="wide">الوصف<textarea name="desc" rows="3">${esc(t.desc||'')}</textarea></label>
""","""</select></label><label>رقم القضية / الرقم الآلي<select name="caseSel">${taskCaseOpts(cid,t.caseId||'')}</select></label>`}
"""),
  ("const caseId=f.dataset.case||prev.caseId||''; const k=caseId?data.cases.find(x=>x.id===caseId):null;",
   "const caseId=f.dataset.case||(v.caseSel!==undefined?v.caseSel:prev.caseId)||''; const k=caseId?data.cases.find(x=>x.id===caseId):null;"),
  ("cost:Number(v.cost)||0,hours:v.hours,desc:v.desc,caseId,",
   "cost:v.cost!=null?(Number(v.cost)||0):(prev.cost||0),hours:v.hours!=null?v.hours:(prev.hours||''),desc:v.desc!=null?v.desc:(prev.desc||''),caseId,")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("\nACT_H.newtask=t=>taskForm({},t.dataset.case||'');",r"""
function taskCaseOpts(cid,sel){if(!cid)return '<option value="">اختر الموكل أولاً</option>';
  const ks=data.cases.filter(k=>(typeof caseHasClient==='function'?caseHasClient(k,cid):k.clientId===cid)).sort((a,b)=>String(b.code||'').localeCompare(String(a.code||''),undefined,{numeric:true}));
  if(!ks.length)return '<option value="">لا توجد قضايا لهذا الموكل</option>';
  return '<option value="">— بدون قضية —</option>'+ks.map(k=>{const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
    const lab=[k.code,i.no?'رقم '+i.no:'',i.auto?'آلي '+i.auto:'',k.subject||'',k.opponent?'ضد '+k.opponent:'',k.status&&k.status!=='متداولة'?'('+k.status+')':''].filter(Boolean).join(' — ');
    return `<option value="${esc(k.id)}"${k.id===sel?' selected':''}>${esc(lab)}</option>`;}).join('');}
document.addEventListener('change',e=>{const s=e.target;if(!s||s.name!=='clientId')return;const f=s.closest('form[data-form="task"]');if(!f)return;const c=f.querySelector('select[name="caseSel"]');if(c)c.innerHTML=taskCaseOpts(s.value,'');});
ACT_H.newtask=t=>taskForm({},t.dataset.case||'');""",1)
assert 'function taskCaseOpts' in appjs

# قائمة الإجراءات: حذف عمود تكلفة الإجراء
for _a,_b in [("<th>الحالة</th><th>تكلفة الإجراء</th><th>إضافات</th>","<th>الحالة</th><th>إضافات</th>"),
  ("${optList(TASK_STATUS,taskFilter.status)}</select></th><th></th><th></th><th></th></tr>","${optList(TASK_STATUS,taskFilter.status)}</select></th><th></th><th></th></tr>"),
  ("<td>${fmt(t.cost||0)}</td><td class=\"muted\" title=\"${esc(who)}\">","<td class=\"muted\" title=\"${esc(who)}\">")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("${rows||empty(11)}</tbody></table></div>`;\n}\nfunction taskRows(){","${rows||empty(10)}</tbody></table></div>`;\n}\nfunction taskRows(){",1).replace("return list.map(t=>taskRowHtml(t,false)).join('')||empty(11);","return list.map(t=>taskRowHtml(t,false)).join('')||empty(10);",1)

# قائمة الإجراءات: عمود رقم القضية/الرقم الآلي، وعمود الإفادة من الموظف الموكل إليه
for _a,_b in [("<th>الإجراء</th><th>أوكل إلى</th>","<th>الإجراء</th><th>رقم القضية / الآلي</th><th>أوكل إلى</th>"),
  ("<th>الحالة</th><th>إضافات</th>","<th>الحالة</th><th>الإفادة</th><th>إضافات</th>"),
  ("<tr><th></th><th>${fi('title')}</th><th><select class=\"tkf\" data-k=\"staff\"","<tr><th></th><th>${fi('title')}</th><th></th><th><select class=\"tkf\" data-k=\"staff\""),
  ("${optList(TASK_STATUS,taskFilter.status)}</select></th><th></th><th></th></tr>","${optList(TASK_STATUS,taskFilter.status)}</select></th><th></th><th></th><th></th></tr>"),
  ("</small>`:''}</td><td>${esc(staffName(t.staffId))}</td>","</small>`:''}</td><td>${taskCaseNo(k)}</td><td>${esc(staffName(t.staffId))}</td>"),
  ("return x?'<br>'+x:'';}catch(e){return '';}})()}</td><td class=\"muted\" title=\"${esc(who)}\">","return x?'<br>'+x:'';}catch(e){return '';}})()}</td><td class=\"trep\">${taskRepCell(t)}</td><td class=\"muted\" title=\"${esc(who)}\">")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("${rows||empty(10)}</tbody></table></div>`;","${rows||empty(12)}</tbody></table></div>`;",1).replace("return list.map(t=>taskRowHtml(t,false)).join('')||empty(10);","return list.map(t=>taskRowHtml(t,false)).join('')||empty(12);",1)
appjs=appjs.replace("\nACT_H.newtask=t=>taskForm({},t.dataset.case||'');",r"""
function taskCaseNo(k){if(!k)return '<span class="muted">—</span>';const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
  return `<div class="nw">${i.no?'رقم '+esc(i.no):'<span class="muted">بلا رقم</span>'}</div>${i.auto?`<div class="nw muted">آلي ${esc(i.auto)}</div>`:''}`;}
const taskReps=t=>Array.isArray(t.reports)?t.reports:[];
const canRep=t=>canWrite&&db&&(isAdmin||t.staffId===myStaffId());
function taskRepCell(t){const r=taskReps(t);const last=r[r.length-1];
  return (last?`<div class="trtxt">${esc(last.text)}</div><small class="muted">${esc(byName(last.by)||'')} — ${esc(fmtAt(last.at))}${r.length>1?` — (${r.length} إفادات)`:''}</small>`:'<span class="muted">لا توجد إفادة</span>')
    +`<div><button class="sec trbtn" data-act="taskrep" data-id="${esc(t.id)}">${canRep(t)?'+ إفادة':'عرض'}</button></div>`;}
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
ACT_H.newtask=t=>taskForm({},t.dataset.case||'');""",1)
assert 'function taskRepCell' in appjs

# قائمة الإجراءات: كل إجراء على سطر واحد، وبدون رقم القضية تحت اسم الإجراء
for _a,_b in [("${esc(t.title)}${!inCase&&(k||t.clientId)?`<br><small class=\"muted\">${k?`القضية ${esc(k.code)} — `:''}${esc(clientName(t.clientId||(k&&k.clientId)))}</small>`:''}</td>",
   "${esc(t.title)}${!inCase&&(k||t.clientId)?` <small class=\"muted\">— ${esc(clientName(t.clientId||(k&&k.clientId)))}</small>`:''}</td>"),
  ("return x?'<br>'+x:'';}catch(e){return '';}})()}</td><td class=\"trep\">","return x?' '+x:'';}catch(e){return '';}})()}</td><td class=\"trep\">"),
  ("<div class=\"tablewrap\"><table><thead><tr><th></th><th>الإجراء</th>","<div class=\"tablewrap\"><table class=\"ttab\"><thead><tr><th></th><th>الإجراء</th>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
for _a,_b in [("return `<div class=\"nw\">${i.no?'رقم '+esc(i.no):'<span class=\"muted\">بلا رقم</span>'}</div>${i.auto?`<div class=\"nw muted\">آلي ${esc(i.auto)}</div>`:''}`;",
   "return `${i.no?esc(i.no):'<span class=\"muted\">بلا رقم</span>'}${i.auto?` <span class=\"muted\">/ ${esc(i.auto)}</span>`:''}`;"),
  ("return (last?`<div class=\"trtxt\">${esc(last.text)}</div><small class=\"muted\">${esc(byName(last.by)||'')} — ${esc(fmtAt(last.at))}${r.length>1?` — (${r.length} إفادات)`:''}</small>`:'<span class=\"muted\">لا توجد إفادة</span>')\n    +`<div><button class=\"sec trbtn\"",
   "return `<button class=\"sec trbtn\"")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
_a="data-act=\"taskrep\" data-id=\"${esc(t.id)}\">${canRep(t)?'+ إفادة':'عرض'}</button></div>`;}"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"data-act=\"taskrep\" data-id=\"${esc(t.id)}\">${canRep(t)?'+ إفادة':'عرض'}</button> `+(last?`<span class=\"trtxt\" title=\"${esc(last.text)} — ${esc(byName(last.by)||'')} ${esc(fmtAt(last.at))}\">${esc(last.text)}</span>${r.length>1?` <small class=\"muted\">(${r.length})</small>`:''}`:'<span class=\"muted\">لا توجد</span>');}")

# قائمة الإجراءات: حذف عمود المهنة، «الأهمية»، وضبط الطباعة
for _a,_b in [("<th>أوكل إلى</th><th>المهنة</th>","<th>أوكل إلى</th>"),
  ("<th>أهمية الإجراء</th><th>الحالة</th>","<th>الأهمية</th><th>الحالة</th>"),
  ("<td>${esc(staffName(t.staffId))}</td><td>${esc(staffRole(t.staffId))}</td>","<td class=\"tstaff\">${esc(staffName(t.staffId))}</td>"),
  ("</td><td>${ro()?`<span class=\"tag\">${esc(st)}</span>`","</td><td class=\"tst\">${ro()?`<span class=\"tag\">${esc(st)}</span>`"),
  ("<td class=\"muted\" title=\"${esc(who)}\">${esc(byName(t.by))}</td>","<td class=\"muted tby\" title=\"${esc(who)}\">${esc(byName(t.by))}</td>"),
  ("<div class=\"card\"><div class=\"toolbar\"><h2>إجراءات المكتب</h2>","<div class=\"card\"><div class=\"toolbar\"><h2 class=\"tkh2\">إجراءات المكتب</h2>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
_i=appjs.index('function taskTableHead');_j=appjs.index('</select></th><th></th><th><input class="tkf" data-k="start"',_i)
appjs=appjs[:_j]+'</select></th><th><input class="tkf" data-k="start"'+appjs[_j+len('</select></th><th></th><th><input class="tkf" data-k="start"'):]
appjs=appjs.replace("${rows||empty(12)}</tbody></table></div>`;","${rows||empty(11)}</tbody></table></div>`;",1).replace("return list.map(t=>taskRowHtml(t,false)).join('')||empty(12);","return list.map(t=>taskRowHtml(t,false)).join('')||empty(11);",1)

# قائمة الإجراءات: عمود الترقيم «م»، والطباعة داخل عرض الورقة
for _a,_b in [("const rows=list.map(t=>taskRowHtml(t,true)).join('');","const rows=list.map((t,i)=>taskRowHtml(t,true,i+1)).join('');"),
  ("return list.map(t=>taskRowHtml(t,false)).join('')||empty(11);","return list.map((t,i)=>taskRowHtml(t,false,i+1)).join('')||empty(11);"),
  ("function taskRowHtml(t,inCase){","function taskRowHtml(t,inCase,num){"),
  ("<tr><td>${ro()?'':`<button class=\"sec\" data-act=\"edittask\" data-id=\"${esc(t.id)}\">✎</button>`}</td>","<tr><td class=\"tno\"><span class=\"tnum\">${num||''}</span>${ro()?'':` <button class=\"sec\" data-act=\"edittask\" data-id=\"${esc(t.id)}\">✎</button>`}</td>"),
  ("<thead><tr><th></th><th>الإجراء</th>","<thead><tr><th>م</th><th>الإجراء</th>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# قائمة الإجراءات: الخصم بجوار الموكل، والمحكمة/الدائرة بجوار رقم القضية
for _a,_b in [("${esc(clientName(t.clientId||(k&&k.clientId)))}</small>`:''}</td>","${esc(clientName(t.clientId||(k&&k.clientId)))}${k&&k.opponent?' ضد '+esc(k.opponent):''}</small>`:''}</td>"),
  ("return `${i.no?esc(i.no):'<span class=\"muted\">بلا رقم</span>'}${i.auto?` <span class=\"muted\">/ ${esc(i.auto)}</span>`:''}`;",
   "const ct=[[i.court,i.level?String(i.level).replace(/^(المحكمة|محكمة)\\s*/,''):''].filter(Boolean).join(' / '),i.type||''].filter(Boolean).join(' — ');return `${i.no?esc(i.no):'<span class=\"muted\">بلا رقم</span>'}${i.auto?` <span class=\"muted\">/ ${esc(i.auto)}</span>`:''}${ct?` <span class=\"muted\">— ${esc(ct)}</span>`:''}`;"),
  ("<th>الإجراء</th><th>رقم القضية / الآلي</th>","<th>الإجراء</th><th>رقم القضية / الآلي — المحكمة / الدائرة</th>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# قائمة الإجراءات: عمود الموكل (وتحته الخصم) قبل الإجراء، والجدول بعرض الصفحة
for _a,_b in [("${esc(t.title)}${!inCase&&(k||t.clientId)?` <small class=\"muted\">— ${esc(clientName(t.clientId||(k&&k.clientId)))}${k&&k.opponent?' ضد '+esc(k.opponent):''}</small>`:''}</td>",
   "${esc(t.title)}</td>"),
  ("</button>`}</td><td>${esc(t.title)}</td>","</button>`}</td><td class=\"tcl\">${(k||t.clientId)?`<div>${esc(clientName(t.clientId||(k&&k.clientId)))}</div>${k&&k.opponent?`<div class=\"muted\">ضد ${esc(k.opponent)}</div>`:''}`:'<span class=\"muted\">—</span>'}</td><td class=\"ttl\">${esc(t.title)}</td>"),
  ("<thead><tr><th>م</th><th>الإجراء</th>","<thead><tr><th>م</th><th>الموكل / الخصم</th><th>الإجراء</th>"),
  ("<tr><th></th><th>${fi('title')}</th>","<tr><th></th><th></th><th>${fi('title')}</th>"),
  ("${ct?` <span class=\"muted\">— ${esc(ct)}</span>`:''}`;","${ct?`<div class=\"muted tct\">${esc(ct)}</div>`:''}`;"),
  ("<th>رقم القضية / الآلي — المحكمة / الدائرة</th>","<th>رقم القضية / الآلي<br>المحكمة / الدائرة</th>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("${rows||empty(11)}</tbody></table></div>`;","${rows||empty(12)}</tbody></table></div>`;",1).replace("return list.map((t,i)=>taskRowHtml(t,false,i+1)).join('')||empty(11);","return list.map((t,i)=>taskRowHtml(t,false,i+1)).join('')||empty(12);",1)

# الطباعة: خانة التاريخ تُطبع بصيغة يوم/شهر/سنة مرة واحدة
_a="function cleanForPrint(el){\n  const c=el.cloneNode(true);"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"function cleanForPrint(el){\n  try{el.querySelectorAll('.dttxt').forEach(t=>t.setAttribute('value',t.value));}catch(e){}\n  const c=el.cloneNode(true);c.querySelectorAll('.dthid,.dtbtn').forEach(x=>x.remove());")

# قائمة الإجراءات: صفة الموكل وصفة الخصم
_a="${(k||t.clientId)?`<div>${esc(clientName(t.clientId||(k&&k.clientId)))}</div>${k&&k.opponent?`<div class=\"muted\">ضد ${esc(k.opponent)}</div>`:''}`:'<span class=\"muted\">—</span>'}"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"${(k||t.clientId)?(()=>{const ds=k?(HEAR[k.code]||[]):[];const i=(ds[ds.length-1]||{}).info||{};const orole=k?(i.oppRole||k.role||''):'';const crole=k?(i.clientRole||OPP_ROLE[orole]||''):'';return `<div>${esc(clientName(t.clientId||(k&&k.clientId)))}${crole?` <span class=\"trole\">(${esc(crole)})</span>`:''}</div>${k&&k.opponent?`<div class=\"muted\">ضد / ${esc(k.opponent)}${orole?` <span class=\"trole\">(${esc(orole)})</span>`:''}</div>`:''}`;})():'<span class=\"muted\">—</span>'}")

# الإجراءات حسب المحكمة: التجميع، فلتر المحكمة، خانة المحكمة في النموذج
for _a,_b in [("return list.map((t,i)=>taskRowHtml(t,false,i+1)).join('')||empty(12);","return taskRenderList(list.filter(t=>!f.court||taskGroup(t)===f.court))||empty(12);"),
  ("<tr><th></th><th></th><th>${fi('title')}</th><th></th>","<tr><th></th><th></th><th>${fi('title')}</th><th><select class=\"tkf\" data-k=\"court\" style=\"width:100%;padding:5px 8px;font-size:13px\"><option value=\"\">الكل</option>${[...allBldgs(),TASK_NOCOURT].map(b=>`<option${taskFilter.court===b?' selected':''}>${esc(b)}</option>`).join('')}</select></th>"),
  ("${ro()?'':'<button class=\"primary\" data-act=\"newtask\">+ إضافة إجراء</button>'}</div>\n  ${taskTableHead(false,taskRows())}","${ro()?'':'<button class=\"primary\" data-act=\"newtask\">+ إضافة إجراء</button>'}<span>${taskToolBtns()}</span></div>\n  ${taskTableHead(false,taskRows())}"),
  ("<label>رقم القضية / الرقم الآلي<select name=\"caseSel\">${taskCaseOpts(cid,t.caseId||'')}</select></label>`}","<label>رقم القضية / الرقم الآلي<select name=\"caseSel\">${taskCaseOpts(cid,t.caseId||'')}</select></label><label>المحكمة (إن لم يرتبط بقضية)<select name=\"court\"><option value=\"\">—</option>${allCourts().map(c=>`<option${t.court===c?' selected':''}>${esc(c)}</option>`).join('')}</select></label>`}"),
  ("caseId,clientId:k?k.clientId:","caseId,court:v.court!=null?v.court:(prev.court||''),clientId:k?k.clientId:")]:
    assert appjs.count(_a)==1,_a[:70]
    appjs=appjs.replace(_a,_b)

# تغيير حالة الإجراء من القائمة لا يغيّر «أضافه» الأصلي
for _a,_b in [("Object.assign({},x,{status:st,doneAt:st==='منجز'?kwNow():'',by:myId||x.by||'',at:kwNow()})","Object.assign({},x,{status:st,doneAt:st==='منجز'?kwNow():'',editedBy:myId||'',editedAt:kwNow()})"),
  ("const who=[t.by?('أضافه: '+(byName(t.by)||'مستخدم')):'',t.at?fmtAt(t.at):''].filter(Boolean).join(' — ');","const who=[(t.cby||t.by)?('أضافه: '+(byName(t.cby||t.by)||'مستخدم')):'',(t.cat||t.at)?fmtAt(t.cat||t.at):''].filter(Boolean).join(' — ');"),
  ("<td class=\"muted tby\" title=\"${esc(who)}\">${esc(byName(t.by))}</td>","<td class=\"muted tby\" title=\"${esc(who)}\">${esc(byName(t.cby||t.by))}</td>")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# الصلاحيات: خمس درجات (مالك، مدير، موظف إدخال وتعديل، موظف إدخال فقط، عرض فقط)
for _a,_b in [("ROLE_AR={owner:'المالك',admin:'مدير',staff:'موظف (إدخال)',viewer:'عرض فقط'};","ROLE_AR={owner:'المالك',admin:'مدير',staff:'موظف (إدخال وتعديل)',staff_lim:'موظف (إدخال فقط)',viewer:'عرض فقط'};\nconst uRole=u=>u&&u.role==='staff'&&limIds().includes(u.id)?'staff_lim':(u&&u.role);\nasync function setLim(uidv,on){let ids=limIds().slice();const has=ids.includes(uidv);if(on===has)return true;ids=on?ids.concat([uidv]):ids.filter(x=>x!==uidv);return await write('meta','limited',{id:'limited',ids});}"),
  ("const roleOpts=()=>Object.entries(ROLE_AR).filter(([k])=>isOwner?k!=='owner':['staff','viewer'].includes(k));","const roleOpts=()=>Object.entries(ROLE_AR).filter(([k])=>isOwner?k!=='owner':['staff','staff_lim','viewer'].includes(k));"),
  ("${roleOpts().map(([k,l])=>`<option value=\"${k}\"${u.role===k?' selected':''}>${l}</option>`).join('')}</select>`:esc(ROLE_AR[u.role]||u.role)}","${roleOpts().map(([k,l])=>`<option value=\"${k}\"${uRole(u)===k?' selected':''}>${l}</option>`).join('')}</select>`:esc(ROLE_AR[uRole(u)]||u.role)}"),
  ("try{await rest('profiles?id=eq.'+s.dataset.uid,{method:'PATCH',body:{role:s.value}});logAudit('تغيير صلاحية','meta',s.dataset.uid,{name:s.value});","try{await rest('profiles?id=eq.'+s.dataset.uid,{method:'PATCH',body:{role:s.value==='staff_lim'?'staff':s.value}});await setLim(s.dataset.uid,s.value==='staff_lim');logAudit('تغيير صلاحية','meta',s.dataset.uid,{name:ROLE_AR[s.value]||s.value});"),
  ("const r=await adminFn({action:'create',login:v.login,password:v.password,name:v.name,role:v.role,staffId:sid});","const r=await adminFn({action:'create',login:v.login,password:v.password,name:v.name,role:v.role==='staff_lim'?'staff':v.role,staffId:sid});if(v.role==='staff_lim'&&r&&r.id)await setLim(r.id,true);"),
  ("limBlock()+(()=>{const no=data.staff","`<p class=\"muted\" style=\"margin-top:10px\">موظف (إدخال وتعديل): يضيف ويعدّل كل البيانات. موظف (إدخال فقط): يضيف البيانات ويرحّل الجلسات ويعدّلها، ولا يعدّل القضايا ودرجات التقاضي والأحكام والإجراءات إلا ما أدخله هو. الحذف للمالك والمدير فقط.</p>`+(()=>{const no=data.staff")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# القضايا: المتداولة أولاً ثم المنتهية، والأحدث أولاً داخل كل مجموعة
_a="list=list.slice().sort((a,b)=>(b.start||'').localeCompare(a.start||''));\n  const rows=list.slice(0,400)"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"const _sr=k=>k.status==='متداولة'?0:k.status==='منتهية'?2:1;const _t0=today();const _sk={};list.forEach(k=>{let nx='',ls='';(HEAR[k.code]||[]).forEach(d=>(d.sessions||[]).forEach(x=>{const dt=x.date||'';if(!dt)return;if(dt>=_t0){if(!nx||dt<nx)nx=dt;}else if(dt>ls)ls=dt;}));_sk[k.id]={nx,ls};});list=list.slice().sort((a,b)=>{const A=_sk[a.id],B=_sk[b.id];return _sr(a)-_sr(b)||(!!B.nx-!!A.nx)||(A.nx&&B.nx?A.nx.localeCompare(B.nx):0)||(B.ls||b.start||'').localeCompare(A.ls||a.start||'')||String(b.code).localeCompare(String(a.code),undefined,{numeric:true});});\n  const rows=list.slice(0,400)")

# القضايا: عرض كل القضايا (التقسيم إلى 100 صف مع «عرض الكل» يتولاه نظام الصفحات)
for _a,_b in [("const rows=list.slice(0,400).map(k=>{\n    const degs=HEAR[k.code]||[];","const rows=list.map(k=>{\n    const degs=HEAR[k.code]||[];"),
  ("return (rows||empty(10))+(list.length>400?`<tr><td colspan=\"10\" class=\"muted\">يُعرض أحدث 400 من ${list.length}، استخدم البحث.</td></tr>`:'');","return (rows||empty(10));")]:
    assert appjs.count(_a)==1,_a[:50]
    appjs=appjs.replace(_a,_b)

# قائمة القضايا: رقم الملف أولاً، ورقم القضية/الآلي، وكود القضية في آخر الجدول
for _a,_b in [("<td><button class=\"sec\" data-act=\"opencase\" data-id=\"${esc(k.id)}\" title=\"فتح\">✎</button></td><td>${esc(k.code)}</td><td>${esc(k.fileNo)}</td><td><b>${esc(caseClientName(k))}</b>",
   "<td><button class=\"sec\" data-act=\"opencase\" data-id=\"${esc(k.id)}\" title=\"فتح\">✎</button></td><td class=\"cfile\">${esc(k.fileNo||'—')}</td><td><b>${esc(caseClientName(k))}</b>"),
  ("${k.role?` <span class=\"muted\">(${esc(k.role)})</span>`:''}</small></td><td>${esc(k.subject)}</td>",
   "${k.role?` <span class=\"muted\">(${esc(k.role)})</span>`:''}</small></td><td class=\"ccno\">${taskCaseNo(k)}</td><td>${esc(k.subject)}</td>"),
  ("<td>${nextSesCell(k.code)}</td></tr>`;\n  }).join('');\n  return (rows||empty(10));",
   "<td>${nextSesCell(k.code)}</td><td class=\"ccode\">${esc(k.code)}</td></tr>`;\n  }).join('');\n  return (rows||empty(11));"),
  ("<th></th><th>كود القضية</th><th>رقم الملف</th><th>الموكل / الخصم</th><th>موضوع القضية</th>","<th></th><th>رقم الملف</th><th>الموكل / الخصم</th><th>رقم القضية / الآلي</th><th>موضوع القضية</th>"),
  ("<th>درجات التقاضي</th><th>الجلسة القادمة</th></tr>\n  <tr><th></th><th>${fi('code')}</th><th>${fi('file')}</th><th>${fi('opp')}</th><th>${fi('subj')}</th>","<th>درجات التقاضي</th><th>الجلسة القادمة</th><th>كود القضية</th></tr>\n  <tr><th></th><th>${fi('file')}</th><th>${fi('opp')}</th><th>${fi('cno')}</th><th>${fi('subj')}</th>"),
  ("${optList(CASE_STATUS,caseFilter.status)}</select></th><th></th><th></th><th></th><th></th></tr></thead><tbody id=\"caseBody\">","${optList(CASE_STATUS,caseFilter.status)}</select></th><th></th><th></th><th></th><th></th><th>${fi('code')}</th></tr></thead><tbody id=\"caseBody\">"),
  ("&&(!f.status||k.status===f.status));","&&(!f.status||k.status===f.status)&&(!f.cno||(HEAR[k.code]||[]).some(d=>low(((d.info||{}).no||'')+' '+((d.info||{}).auto||'')).includes(low(f.cno)))));")]:
    assert appjs.count(_a)==1,_a[:70]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("function caseRowsHtml(){","function caseRowsHtml(){if(caseFilter.cno==null)caseFilter.cno='';",1)

# قائمة القضايا: عناوين على سطر واحد وقائمة الحالة لا تُقص
_a="<div class=\"tablewrap\"><table><thead><tr><th></th><th>رقم الملف</th>"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"<div class=\"tablewrap\"><table class=\"ktab\"><thead><tr><th></th><th>رقم الملف</th>")

# الإجراءات: قسم المنجزة، وطلب الإنجاز والاعتماد
for _a,_b in [("if(e.target.dataset&&e.target.dataset.actChange==='taskstatus'){const x=data.tasks.find(t=>t.id===e.target.dataset.id);if(!x)return;const st=e.target.value;",
   "if(e.target.dataset&&e.target.dataset.actChange==='taskstatus'){const x=data.tasks.find(t=>t.id===e.target.dataset.id);if(!x)return;const st=e.target.value;if(st==='منجز'){e.target.value=taskStatus(x);ACT_H.taskdone({dataset:{id:x.id}});return;}"),
  ("<label>الحالة<select name=\"status\">${optList(TASK_STATUS,taskStatus(t))}</select></label>","<label>الحالة<select name=\"status\">${optList(TASK_STATUS.filter(x=>x!=='منجز'||taskStatus(t)==='منجز'),taskStatus(t))}</select></label>"),
  ("<span class=\"tag\">${esc(st)}</span>`:`<select data-act-change=\"taskstatus\" data-id=\"${esc(t.id)}\" style=\"padding:4px 6px;font-size:13px\">${optList(TASK_STATUS,st)}</select>`}",
   "<span class=\"tag\">${esc(st)}</span>`:(taskStCell(t)||`<select data-act-change=\"taskstatus\" data-id=\"${esc(t.id)}\" style=\"padding:4px 6px;font-size:13px\">${optList(TASK_STATUS,st)}</select>`)}"),
  ("&&(!f.status||taskStatus(t)===f.status))","&&!isDoneT(t)&&(!f.status||(f.status==='بانتظار الاعتماد'?isPendingT(t):(taskStatus(t)===f.status&&!isPendingT(t)))))"),
  ("${optList(TASK_STATUS,taskFilter.status)}</select></th>","${optList(TASK_ACTIVE_ST,taskFilter.status)}</select></th>"),
  ("<div class=\"muted\" style=\"margin-top:8px\">[ عدد الإجراءات - ${data.tasks.length} ] — غير منجزة: ${open}</div></div>`;","<div class=\"muted\" style=\"margin-top:8px\">[ عدد الإجراءات - ${data.tasks.length} ] — غير منجزة: ${open} — بانتظار الاعتماد: ${data.tasks.filter(isPendingT).length}</div></div>${doneSection()}`;")]:
    assert appjs.count(_a)==1,_a[:70]
    appjs=appjs.replace(_a,_b)


# ===== تحسينات الاستخدام اليومي (8 بنود) =====
_DAILY_HELPERS = r'''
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
function sesIsMine(s,sid,nm){if(s.whoId)return s.whoId===sid;return !!nm&&whoKey(s.who)===whoKey(nm);}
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
 const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(x=>(sid&&x.sid===sid)||(!sid&&x.date===dt&&String(x.time||'')===tm));if(ix>=0){arr[ix].decision=v.decision;arr[ix].decBy=myId||'';}if(sesClash(arr,-1,v.date,v.type)){clash=true;return false;}arr.push({cby:myId||'',sid:uid(),date:v.date,time:v.time,who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:'',notes:''});return {sessions:arr};});
 if(clash){flash('توجد جلسة بنفس التاريخ والنوع في هذه الدرجة، لم يُضف شيء',true);return false;}
 return ok;
}
function rollDayRows(date){return allSessions().filter(x=>x.s.date===date&&(x.d.info||{}).status!=='منتهية'&&!(x.d.sessions||[]).some(z=>z.date>x.s.date)).map(x=>{const k=caseOfCode(x.code);return {x,k,i:x.d.info||{}};}).filter(r=>!r.k||r.k.status!=='منتهية').sort((a,b)=>((a.i.court||'')+(a.i.hall||'')+timeKey(a.x.s.time)).localeCompare((b.i.court||'')+(b.i.hall||'')+timeKey(b.x.s.time)));}
ACT_H.rollday=t=>{if(ro())return;const date=t.dataset.date||today();const rows=rollDayRows(date);
 const body=rows.map(r=>{const s=r.x.s,n=r.x.d.deg;const prev=(r.x.d.sessions||[]).filter(z=>z.date<s.date).sort((a,b)=>sesKey(b).localeCompare(sesKey(a)))[0];
  return `<div class="item rdrow" style="display:block"><div><b>${esc(r.k?caseClientName(r.k):'')}${r.k?crTag(r.k):''}</b> <small>${esc(r.x.code)} — ${esc(r.i.level||'')} — ${esc(r.i.court||'')} ${r.i.hall?'('+esc(r.i.hall)+')':''} — ${esc(s.time||'')} — ${esc(whoLabel(s))}</small>${prev&&prev.decision?`<br><small class="muted">القرار السابق: ${esc(String(prev.decision).slice(0,100))}</small>`:''}</div>
  <form class="grid" data-form="rollrow" data-code="${esc(r.x.code)}" data-deg="${n}" data-sid="${esc(s.sid||'')}" data-date="${esc(s.date||'')}" data-time="${esc(s.time||'')}" style="margin-top:6px">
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
'''
_DAILY_PATCHES = [
 # 0) helpers after FORM_H.sesedit definition area: insert before the REQ_DEF marker
 (r'''// ===== طلب جديد: طلب تجديد من الوقف''', _DAILY_HELPERS + r'''// ===== طلب جديد: طلب تجديد من الوقف'''),
 # 1) verdict guard
 (r'''FORM_H.verdict=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n)||{info:{}};''',
  r'''FORM_H.verdict=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const d=(HEAR[code]||[]).find(x=>x.deg===n)||{info:{}};if(!verdictOk(d,v))return;'''),
 # 2) keep previous version in the audit log for cases and degrees
 (r'''logAudit(existed?'تعديل':'إضافة',col,id,obj,{details:auditDiff(col,existed?PREV_SNAP:null,obj)});''',
  r'''logAudit(existed?'تعديل':'إضافة',col,id,obj,Object.assign({details:auditDiff(col,existed?PREV_SNAP:null,obj)},(existed&&(col==='cases'||col==='degrees'))?{prev:PREV_SNAP}:{}));'''),
 # 2) undo button + 6) follow note in hearings panel
 (r'''${k?`<button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح القضية</button> `:''}<button class="sec" data-act="close">إغلاق</button></div></div>${k?`<div class="muted" style="margin-bottom:10px">${esc(k.subject)} — الخصم: ${esc(k.opponent)}${k.role?' ('+esc(k.role)+')':''}</div>`:''}''',
  r'''${k?`<button class="sec" data-act="opencase" data-id="${esc(k.id)}">فتح القضية</button> `:''}${isAdmin&&!ro()?`<button class="sec" data-act="undolast" data-code="${esc(code)}">↶ تراجع عن آخر تعديل</button> `:''}<button class="sec" data-act="close">إغلاق</button></div></div>${k?`<div class="muted" style="margin-bottom:10px">${esc(k.subject)} — الخصم: ${esc(k.opponent)}${k.role?' ('+esc(k.role)+')':''}</div>`:''}${k&&k.follow?`<div style="margin-bottom:10px">🔔 <b>متابعة:</b> ${esc(k.follow)}</div>`:''}'''),
 # 3+4+5) single roll form uses chips, shared roll logic, staff link
 (r'''<label class="wide">قرار الجلسة الماضية<input name="decision" value="${esc(s.decision||'')}" placeholder="مثال: تأجيل للاطلاع والرد"></label>
   <label>تاريخ الجلسة القادمة *<input name="date" type="date" required></label>''',
  r'''<label class="wide">قرار الجلسة الماضية<input name="decision" value="${esc(s.decision||'')}" placeholder="مثال: تأجيل للاطلاع والرد">${decChips()}</label>
   <label>تاريخ الجلسة القادمة *<input name="date" type="date" required>${dayChips(s.date)}</label>'''),
 (r'''<label>الحضور من قبل<select name="who">${data.staff.map(x=>`<option${staffFull(x)===s.who?' selected':''}>${esc(staffFull(x))}</option>`).join('')}</select></label>''',
  r'''<label>الحضور من قبل${whoSelect(s.who)}</label>'''),
 (r'''  if(v.date<=dt){flash('تاريخ الجلسة القادمة يجب أن يكون بعد الجلسة الماضية',true);return;}
  const ok=await saveDeg(code,n,cur=>{const arr=(cur.sessions||[]).map(x=>Object.assign({},x));const ix=arr.findIndex(x=>(sid&&x.sid===sid)||(!sid&&x.date===dt&&String(x.time||'')===tm));if(ix>=0){arr[ix].decision=v.decision;arr[ix].decBy=myId||'';}arr.push({cby:myId||'',sid:uid(),date:v.date,time:v.time,who:v.who,type:v.type,decision:'',notes:''});return {sessions:arr};});''',
  r'''  const ok=await doRoll(code,n,sid,dt,tm,v);'''),
 # 3) entry points for the day roll
 (r'''<button class="sec" data-act="rollcopy">نسخ الرول لإرساله في واتساب</button>''',
  r'''<button class="sec" data-act="rollcopy">نسخ الرول لإرساله في واتساب</button>${ro()?'':'<button class="sec" data-act="rollday">ترحيل جلسات اليوم دفعة واحدة</button>'}'''),
 (r'''<div class="card"><h2>متابعة الأعمال غير المنجزة</h2>${seg('follow',homeFollow,''',
  r'''<div class="card"><h2>متابعة الأعمال غير المنجزة${ro()?'':' <button class="sec" style="padding:2px 10px;font-size:12px" data-act="rollday">ترحيل جلسات اليوم دفعة واحدة</button>'}</h2>${seg('follow',homeFollow,'''),
 # 5) add-session form: staff link + clash check (8)
 (r'''FORM_H.ses=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const nw={cby:myId||'',sid:uid(),date:v.date,time:v.time,who:v.who,type:v.type,decision:v.decision,notes:v.notes};if(await saveDeg(code,n,cur=>({sessions:(cur.sessions||[]).concat([nw])}))){''',
  r'''FORM_H.ses=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.deg);const nw={cby:myId||'',sid:uid(),date:v.date,time:v.time,who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:v.decision,notes:v.notes};let clash=false;const ok=await saveDeg(code,n,cur=>{if(sesClash(cur.sessions||[],-1,v.date,v.type)){clash=true;return false;}return {sessions:(cur.sessions||[]).concat([nw])};});if(clash){flash('توجد جلسة بنفس التاريخ والنوع في هذه الدرجة، لم تُضف الجلسة',true);return;}if(ok){'''),
 # 5) session edit: staff select
 (r''' <label>الحاضر<input name="who" value="${esc(s.who||'')}"></label>''',
  r''' <label>الحاضر${whoSelect(s.who)}</label>'''),
 # 8) session edit clash check + 5) staff link
 (r'''old=Object.assign({},arr[i]);arr[i]=Object.assign(arr[i],{date:v.date,time:v.time,who:v.who,type:v.type,decision:v.decision,notes:v.notes,editBy:myId||'',editAt:kwNow()});return {sessions:arr};});
 if(blocked){limBlock_msg();return;}''',
  r'''if(sesClash(arr,i,v.date,v.type)){blocked='clash';return false;}old=Object.assign({},arr[i]);arr[i]=Object.assign(arr[i],{date:v.date,time:v.time,who:v.who,whoId:staffIdByName(v.who),type:v.type,decision:v.decision,notes:v.notes,editBy:myId||'',editAt:kwNow()});return {sessions:arr};});
 if(blocked==='clash'){flash('توجد جلسة أخرى بنفس التاريخ والنوع في هذه الدرجة، لم يُحفظ التعديل',true);return;}
 if(blocked){limBlock_msg();return;}'''),
 # 5) my work + home: match by staff id, tolerant to titles
 (r'''normAr(x.s.who)===normAr(nm)''', r'''sesIsMine(x.s,sid,nm)'''),
 (r'''todayS.filter(x=>normAr(x.s.who)===normAr(myName))''', r'''todayS.filter(x=>sesIsMine(x.s,sid,myName))'''),
 # 5) attendance report groups by person
 (r'''if(repTab==='attend'){const m={};ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const w=x.s.who||'—';''',
  r'''if(repTab==='attend'){const m={};ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const w=whoLabel(x.s);'''),
 # 6) follow-up note on the case
 (r'''      <label class="wide">ملاحظات<textarea name="notes" rows="2">${esc(k.notes||'')}</textarea></label>
    </div>${ro()?'':'<div style="margin-top:10px"><button class="primary" type="submit">حفظ بيانات القضية</button></div>'}''',
  r'''      <label class="wide">ملاحظات<textarea name="notes" rows="2">${esc(k.notes||'')}</textarea></label>
      <label class="wide">ملاحظة متابعة (من يتابع وماذا)<input name="follow" value="${esc(k.follow||'')}" placeholder="مثال: يتابع المندوب استلام الصيغة التنفيذية"></label>
    </div>${ro()?'':'<div style="margin-top:10px"><button class="primary" type="submit">حفظ بيانات القضية</button></div>'}'''),
 (r'''role:v.role,notes:v.notes},meta)){flash('تم الحفظ');''', r'''role:v.role,notes:v.notes,follow:(v.follow||'').trim()},meta)){flash('تم الحفظ');'''),
 (r'''const F_AR={name:'الاسم',''', r'''const F_AR={follow:'ملاحظة متابعة',name:'الاسم','''),
 # 7) duplicate number warning
 (r'''FORM_H.deg=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.n);''',
  r'''FORM_H.deg=async(f,v)=>{const code=f.dataset.code,n=Number(f.dataset.n);{const k0=caseOfCode(code);if(k0&&!dupOk(k0.clientId,v.d_court,v.d_no,code,n))return;}'''),
 (r'''  const id=uid(); const cnum=String(clientCode(clientMap[v.clientId]||{}))''',
  r'''  if(v.d_level&&!dupOk(v.clientId,v.d_court,v.d_no,'',0))return;
  const id=uid(); const cnum=String(clientCode(clientMap[v.clientId]||{}))'''),
]
for _a,_b in _DAILY_PATCHES:
    assert appjs.count(_a)==1, ('daily patch', appjs.count(_a), _a[:80])
    appjs=appjs.replace(_a,_b)

# عدد الإجراءات غير المنجزة على تبويب الإجراءات (أحمر إذا وُجد متأخر)
_a="set('tasks',late,true);"
assert appjs.count(_a)==1, ('tasks badge', appjs.count(_a))
appjs=appjs.replace(_a,"{const op=data.tasks.filter(t=>!isDoneT(t)).length;set('tasks',op,late>0);const tb=document.querySelector('nav [data-tab=\"tasks\"]');if(tb)tb.title=op?('غير منجزة: '+op+(late?' — متأخرة: '+late:'')):'';}")

# سطر «عدد الإجراءات» في أعلى صفحة إجراءات المكتب (بين التنبيه وبطاقة الإجراءات) بدل أسفلها
_a=r'''  return `<div class="card"><div class="toolbar"><h2 class="tkh2">إجراءات المكتب</h2>'''
assert appjs.count(_a)==1, ('tasks summary top a', appjs.count(_a))
_b=r'''
  <div class="muted" style="margin-top:8px">[ عدد الإجراءات - ${data.tasks.length} ] — غير منجزة: ${open} — بانتظار الاعتماد: ${data.tasks.filter(isPendingT).length}</div></div>${doneSection()}`;'''
assert appjs.count(_b)==1, ('tasks summary top b', appjs.count(_b))
appjs=appjs.replace(_b,r'''</div>${doneSection()}`;''')
appjs=appjs.replace(_a,r'''  return `<div class="muted" style="margin:0 2px 10px;font-weight:600">[ عدد الإجراءات - ${data.tasks.length} ] — غير منجزة: ${open} — بانتظار الاعتماد: ${data.tasks.filter(isPendingT).length}</div><div class="card"><div class="toolbar"><h2 class="tkh2">إجراءات المكتب</h2>''')

# مطابقة الحاضر مع الموظف حتى لو أُضيف بعد اسمه مكان الحضور (مثل «خبراء الرقعي» أو «شئون»)
_a="function sesIsMine(s,sid,nm){if(s.whoId)return s.whoId===sid;return !!nm&&whoKey(s.who)===whoKey(nm);}"
assert appjs.count(_a)==1, ('sesIsMine', appjs.count(_a))
appjs=appjs.replace(_a,"function whoStaffId(s){if(s.whoId&&data.staff.some(x=>x.id===s.whoId))return s.whoId;const k=whoKey(s.who);if(!k)return '';let best=null,bl=0,tie=false;data.staff.forEach(x=>{const sk=whoKey(staffFull(x));if(!sk)return;if(k===sk||k.startsWith(sk+' ')){if(sk.length>bl){best=x;bl=sk.length;tie=false;}else if(sk.length===bl)tie=true;}});return best&&!tie?best.id:'';}\nfunction sesIsMine(s,sid,nm){if(s.whoId)return s.whoId===sid;if(!nm)return false;if(whoKey(s.who)===whoKey(nm))return true;return !!sid&&whoStaffId(s)===sid;}")
_a="ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const w=whoLabel(x.s);m[w]=(m[w]||0)+1;});"
assert appjs.count(_a)==1, ('attend', appjs.count(_a))
appjs=appjs.replace(_a,"ses.filter(x=>x.s.date>=from&&x.s.date<=to).forEach(x=>{const id=whoStaffId(x.s);const st=id?data.staff.find(z=>z.id===id):null;const w=st?staffFull(st):whoLabel(x.s);m[w]=(m[w]||0)+1;});")

# ترتيب الجلسات: وقت مكتوب بدقيقة من رقم واحد (مثل 9:5 AM) كان يُرتَّب في آخر اليوم
_a=r"""const timeKey=t=>{const m=String(t||'').trim().match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/);if(!m)return '99:99';let h=Number(m[1]);const ap=(m[3]||'').toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0;return String(h).padStart(2,'0')+':'+m[2];};"""
assert appjs.count(_a)==1, ('timeKey', appjs.count(_a))
appjs=appjs.replace(_a,r"""const timeKey=t=>{const m=String(t||'').trim().match(/^(\d{1,2}):(\d{1,2})\s*([AaPp][Mm])?/);if(!m)return '99:99';let h=Number(m[1]);const ap=(m[3]||'').toUpperCase();if(ap==='PM'&&h<12)h+=12;if(ap==='AM'&&h===12)h=0;return String(h).padStart(2,'0')+':'+m[2].padStart(2,'0');};""")

# الطباعة: كل جدول مطبوع يلتزم عرض الورقة، ويلتف النص بين الكلمات فقط (لا تنكسر الكلمة)،
# والقيم القصيرة (التواريخ، الأهمية، الأسماء، رقم القضية) تبقى في سطر واحد
_T='.pdoc table:not(.pwrap):not(.rtab):not(.ntab):not(.acksig)'
_PRINT_FIT=('<style id="printFit">@media print{'
 +_T+'{table-layout:auto!important;width:100%!important;max-width:100%!important;font-size:8.5pt!important}'
 +'body.p-land '+_T+'{font-size:9.5pt!important}'
 +_T+' th,'+_T+' td{white-space:normal!important;min-width:0!important;max-width:none!important;overflow-wrap:normal!important;word-break:normal!important;hyphens:none}'
 +_T+' td[style*="nowrap"],'+_T+' th[style*="nowrap"],.pdoc .tcn,.pdoc .tcn *{white-space:nowrap!important}'
 +'.pdoc td div.muted,.pdoc td .tct,.pdoc td .tack{white-space:normal!important}'
 +'.pdoc .tablewrap,.pdoc .scroll{overflow:visible!important;width:auto!important;max-width:100%!important}'
 +'}</style></head>')
assert html.count('</head>')==1, ('print fit', html.count('</head>'))
html=html.replace('</head>',_PRINT_FIT,1)
_a="""a.querySelectorAll('.pdoc table:not(.pwrap) td').forEach(x=>{const t=x.textContent.trim();if(t.length<=24&&/^[\\d\\s:\\/\\-().APMapm]+$/.test(t))x.style.whiteSpace='nowrap';});"""
assert appjs.count(_a)==1, ('savePrint nowrap', appjs.count(_a))
appjs=appjs.replace(_a,"""a.querySelectorAll('.pdoc table:not(.pwrap) td').forEach(x=>{const t=x.textContent.trim();if((t.length<=24&&/^[\\d\\s:\\/\\-().APMapm]+$/.test(t))||(t.length<=18&&!x.querySelector('div')))x.style.whiteSpace='nowrap';});a.querySelectorAll('.pdoc table:not(.pwrap) th').forEach(x=>{const t=x.textContent.trim();if(t.length<=12&&!x.querySelector('br'))x.style.whiteSpace='nowrap';});""")
_a="""return `${i.no?esc(i.no):'<span class="muted">بلا رقم</span>'}${i.auto?` <span class="muted">/ ${esc(i.auto)}</span>`:''}${ct?"""
assert appjs.count(_a)==1, ('taskCaseNo', appjs.count(_a))
appjs=appjs.replace(_a,"""return `<span class="tcn">${i.no?esc(i.no):'<span class="muted">بلا رقم</span>'}${i.auto?` <span class="muted">/ ${esc(i.auto)}</span>`:''}</span>${ct?""")

# الشاشة: الجداول تلتزم عرض الشاشة بلا شريط تحريك أفقي (التفاف بين الكلمات فقط)، وزر القلم ✎ أصغر
import re as _re
_n0=appjs.count('>✎</button>')
appjs=_re.sub(r'<button class="sec"( [^>]*)>✎</button>',r'<button class="sec ebtn"\1>✎</button>',appjs)
assert appjs.count('class="sec ebtn"')==_n0>=4, ('ebtn', _n0, appjs.count('class="sec ebtn"'))
_a="""title="${canWrite&&db?'تعديل':'عرض'}">${canWrite&&db?'✎':'عرض'}</"""
assert appjs.count(_a)==1, ('editclient pencil', appjs.count(_a))
appjs=appjs.replace("""<button class="sec" data-act="editclient" data-id="${esc(c.id)}" """+_a,"""<button class="sec${canWrite&&db?' ebtn':''}" data-act="editclient" data-id="${esc(c.id)}" """+_a)
assert appjs.count("""<button class="sec${canWrite&&db?' ebtn':''}" data-act="editclient\"""")==1, 'editclient ebtn'
_SCREEN_FIT=('<style id="screenFit">'
 +'button.ebtn{padding:2px 7px!important;font-size:12px!important;line-height:1.3;border-radius:6px}'
 +'@media screen and (min-width:701px){'
 +'.tablewrap>table:not(.mc){width:100%;table-layout:auto}'
 +'.tablewrap td,.tablewrap th,.ttab td,.ttab th,.ktab thead th{white-space:normal;overflow-wrap:normal;word-break:normal}'
 +'.ttab td.tcl,.ttab td.ttl,.ttab td:nth-child(4),.ttab td.trep{min-width:0}'
 +'.tablewrap thead input:not([type=checkbox]),.tablewrap thead .dtwrap,.tablewrap thead .dttxt{min-width:0!important;width:100%;max-width:100%!important}'
 +'.tablewrap thead select{width:100%;max-width:none!important}'
 +'.ttab td.tst select{max-width:100%}'
 +'.tablewrap td.cfile,.tablewrap td.ccode,.tablewrap td.tno,.tablewrap .tcn,.tablewrap td.dnw{white-space:nowrap}'
 +'}</style></head>')
assert html.count('</head>')==1
html=html.replace('</head>',_SCREEN_FIT,1)
# التواريخ والأرقام القصيرة في الجداول تبقى في سطر واحد (حتى لا ينكسر التاريخ عند الشرطة)
appjs+=r"""
(function(){let q=false;const run=()=>{q=false;document.querySelectorAll('.tablewrap td:not([data-nwc])').forEach(x=>{x.setAttribute('data-nwc','');const t=x.textContent.trim();if(t&&t.length<=24&&/^[\d\s:\/\-().APMapm]+$/.test(t))x.classList.add('dnw');});};
new MutationObserver(()=>{if(!q){q=true;requestAnimationFrame(run);}}).observe(document.documentElement,{childList:true,subtree:true});})();
"""


# --- Statement (إفادة) text on its own line under the button, in every actions table ---
_a="'+ إفادة':'عرض'}</button> `+(last?"
assert appjs.count(_a)==1, appjs.count(_a)
appjs=appjs.replace(_a,"'+ إفادة':'عرض'}</button><div class=\"trline\">`+(last?")
_b=":'<span class=\"muted\">لا توجد</span>');}"
assert appjs.count(_b)==1, appjs.count(_b)
appjs=appjs.replace(_b,":'<span class=\"muted\">لا توجد</span>')+'</div>';}")
html=html.replace('</head>','<style id="trLine">.trep .trbtn{display:inline-block}.trline{margin-top:4px;white-space:normal;line-height:1.35}.trline>.muted{white-space:nowrap}.trline .trtxt{max-width:100%}.pdoc .trline{margin-top:0}</style></head>',1)

# --- Phone fit: app-like layout on phones (desktop unchanged) ---
_PH=('<style id="phoneFit">#bnav,#bsheet{display:none}'
 '@media print{#bnav,#bsheet{display:none!important}}'
 '@media screen and (max-width:700px){'
 # compact header: the logo row scrolls away, the search row stays on top
 'header{position:sticky;top:-102px;z-index:30;padding:8px 10px!important;row-gap:8px!important;column-gap:8px!important}'
 '.brandrow{height:86px;width:100%;justify-content:center;gap:10px;overflow:hidden;min-width:0;max-width:100%}.hlogo{height:82px!important;flex-shrink:0}'
 '.brand{min-width:0;text-align:center}.brand h1{font-size:clamp(19px,6.6vw,30px)!important;line-height:1.3!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hello{display:none}'
 'header nav{display:none!important}.anbtn{display:none!important}'
 'header>div:last-of-type{flex-wrap:nowrap!important;width:100%;gap:6px!important}'
 'header>div:last-of-type>div:last-child{flex:1 1 0!important;order:-1!important;min-width:0}'
 'header #q{height:40px;border-radius:12px}'
 # bottom bar
 '#bnav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:40;background:var(--card);border-top:1px solid var(--line);box-shadow:0 -2px 12px rgba(60,40,10,.06);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}'
 '#bnav button{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:none!important;border:0!important;border-radius:12px;padding:6px 0 4px!important;color:#7d7462;font-size:11.5px!important;font-weight:500;min-height:54px;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}'
 '#bnav button svg{padding:3px 14px;border-radius:14px;box-sizing:content-box}'
 '#bnav button.active{color:#8A6A2E;font-weight:700}#bnav button.active svg{background:#F3E7CF}'
 '#bnav .nb{position:absolute;top:2px;left:calc(50% + 8px);margin:0;min-width:16px;padding:0 4px;font-size:10px;line-height:16px}'
 '#bnav .bdot{position:absolute;top:6px;left:calc(50% + 12px);width:8px;height:8px;border-radius:50%;background:#e05252;display:none}#bnav .bdot.on{display:block}'
 'main{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}'
 # "more" sheet
 '#bsheet.show{display:block;position:fixed;inset:0;z-index:39}'
 '#bsheet .bsback{position:absolute;inset:0;background:rgba(30,25,15,.35);cursor:pointer;-webkit-tap-highlight-color:transparent}'
 '#bsheet .bspanel{overscroll-behavior:contain}#bsheet .bsgrab{width:56px!important;height:5px!important;margin:6px auto 8px!important}'
 '#bsheet .bspanel{position:absolute;left:0;right:0;bottom:calc(62px + env(safe-area-inset-bottom));background:var(--card);border-radius:18px 18px 0 0;padding:6px 14px 8px;display:flex;flex-direction:column;box-shadow:0 -6px 24px rgba(0,0,0,.12);max-height:70vh;overflow:auto}'
 '#bsheet .bsgrab{width:40px;height:4px;border-radius:2px;background:#d9cfbd;margin:4px auto 6px}'
 '#bsheet button{display:flex;justify-content:space-between;align-items:center;width:100%;background:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;padding:14px 4px!important;font-size:15.5px!important;color:var(--text);text-align:start;cursor:pointer}'
 '#bsheet button:last-child{border-bottom:0!important}#bsheet button.active{color:#8A6A2E;font-weight:700}'
 '#bsheet .bchev{color:#b5a88f;font-size:18px}#bsheet .nb{margin-inline-start:auto;margin-inline-end:8px}'
 'body.locked #bnav,body.locked #bsheet{display:none!important}body.blur #bnav{filter:blur(18px)}'
 # calm cards, comfortable spacing, touch-friendly buttons
 'main{padding-left:10px!important;padding-right:10px!important}'
 'main .card{padding:14px;border-radius:14px;margin-bottom:12px}'
 'table.mc tr{border-radius:14px;padding:10px 14px;box-shadow:0 1px 3px rgba(60,40,10,.06)}'
 '#view button.sec:not(.ebtn):not(.trbtn),#view button.primary,#panel button.sec:not(.ebtn):not(.trbtn),#panel button.primary{min-height:38px}'
 '.dbtns,.navbtns{flex-wrap:wrap}.navtop{flex-wrap:wrap}.tack,.s2{white-space:normal}'
 '.reqmenu{max-width:calc(100vw - 24px)}.reqmenu button{white-space:normal}'
 '.gs-box{max-width:calc(100vw - 16px)}'
 '.kpi{padding:12px}.kpi b{font-size:22px}.toolbar h2{font-size:17px}'
 '}</style>')
html=html.replace('</head>',_PH+'</head>',1)
appjs+=r"""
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
"""
# --- Phone: nothing may be wider than the screen (search results, menus, windows)
_NOX=('<style id="noOverflow">@media screen and (max-width:820px){'
 '#overlay{padding:0!important}'
 '#panel{width:100%!important;max-width:100%!important;min-width:0!important;height:auto!important;max-height:none!important;min-height:100vh;min-height:100dvh;padding-top:max(12px,env(safe-area-inset-top))!important;padding-bottom:calc(24px + env(safe-area-inset-bottom))!important}'
 '#overlay{background:var(--card,#FFFEFB)!important}'
 'body:has(#overlay.show) #bnav,body:has(#overlay.show) #bsheet{display:none!important}'
 '}'
 '@media screen and (max-width:700px){'
 'html{overflow-x:clip}body{max-width:100%}'
 'header #q{width:100%!important;min-width:0}'
 'header div:has(>#gsr),#acWrap,#qaWrap{position:static!important}'
 '#gsr,#acMenu,#qaMenu{left:8px!important;right:8px!important;top:100%!important;margin-top:2px;width:auto!important;min-width:0!important;max-width:none!important;max-height:60vh}'
 '.gs-box .gs-i,.gs-box div{white-space:normal;overflow-wrap:anywhere;min-width:0}'
 '.reqmenu{max-width:calc(100vw - 24px)!important;min-width:0!important}'
 'main,#panel{overflow-wrap:break-word}'
 'main img,#panel img,main video,#panel video,main iframe,#panel iframe{max-width:100%;height:auto}'
 'main input,main select,main textarea,#panel input,#panel select,#panel textarea{max-width:100%;min-width:0}'
 'main pre,#panel pre{white-space:pre-wrap;word-break:break-word}'
 'main [style*="min-width"],#panel [style*="min-width"]{min-width:0!important}'
 'main [style*="flex:1"][style*="min-width"],#panel [style*="flex:1"][style*="min-width"]{flex:1 1 100%!important;width:100%}'
 '.toolbar{flex-wrap:wrap!important;min-width:0}.toolbar>*{min-width:0;max-width:100%}.toolbar input,.toolbar select{flex:1 1 140px}'
 'main table:not(.mc),#panel table:not(.mc){width:100%!important;min-width:0!important;max-width:100%;table-layout:auto}'
 'main table:not(.mc) th,main table:not(.mc) td,#panel table:not(.mc) th,#panel table:not(.mc) td{white-space:normal!important;overflow-wrap:anywhere;word-break:break-word}'
 'main .card,#panel .card,main section,#panel section,main form,#panel form,.grid,.grid2,.cols{min-width:0;max-width:100%}'
 '.grid>*,.grid2>*,.cols>*{min-width:0}'
 '}</style>')
assert html.count('</head>')==1
html=html.replace('</head>',_NOX+'</head>')
# --- Phone review: card values use the full width, reports picker compact, pages open at the top
_PR=('<style id="phoneReview">@media screen and (max-width:700px){'
 'table.mc td{max-width:none!important}'
 'table.mc td .tack,table.mc td .trtxt,table.mc td select,table.mc td.ccno,table.mc td .ccno{max-width:100%!important}'
 '.cols:has(button[data-act="reptab"]){grid-template-columns:1fr!important}'
 'button[data-act="reptab"]{display:inline-block!important;width:calc(50% - 4px)!important;margin:0 0 6px!important;vertical-align:top;padding:8px 6px!important;min-height:44px}'
 'button[data-act="reptab"]:nth-child(odd){margin-inline-end:8px!important}'
 'button[data-act="reptab"] b{font-size:13.5px!important}'
 'button[data-act="reptab"] span{display:none!important}'
 '}</style>')
assert html.count('</head>')==1
html=html.replace('</head>',_PR+'</head>')
_tabOld="if(t.dataset.tab){tab=t.dataset.tab;if(tab==='cases')caseClient='';renderQueued='force';render();return;}"
assert appjs.count(_tabOld)==1
appjs=appjs.replace(_tabOld,"if(t.dataset.tab){tab=t.dataset.tab;if(tab==='cases')caseClient='';renderQueued='force';render();try{window.scrollTo(0,0);}catch(e){}return;}")
_repOld="ACT_H.reptab=t=>{repTab=t.dataset.v;renderQueued='force';render();};"
assert appjs.count(_repOld)==1
appjs=appjs.replace(_repOld,"ACT_H.reptab=t=>{repTab=t.dataset.v;renderQueued='force';render();if(window.matchMedia&&matchMedia('(max-width:700px)').matches)setTimeout(()=>{const b=document.querySelector('[data-act=\"reptab\"]');const c=b&&b.closest('.card');const n=c&&c.nextElementSibling;if(n)window.scrollTo(0,Math.max(0,n.getBoundingClientRect().top+window.scrollY-70));},120);};")
# --- Phone: a polished native-app look on every page and window (phone only; desktop unchanged)
_PRO=('<style id="phonePro">.mfbtn{display:none}'
 '@media screen and (max-width:700px){'
 # type and rhythm
 'body{font-size:15px;line-height:1.55;-webkit-text-size-adjust:100%;-webkit-font-smoothing:antialiased}'
 'main{padding-top:12px!important}'
 'main h2,#panel h2{font-size:19px!important;font-weight:700!important;line-height:1.35;margin:0!important;letter-spacing:0}'
 'main h3,#panel h3{font-size:16px!important;font-weight:700;margin:14px 0 8px!important}'
 # page header: title on the right, the main action on the left
 '.toolbar{display:flex!important;align-items:center!important;justify-content:space-between;gap:8px 10px!important;margin-bottom:12px!important}'
 '.toolbar>h2{flex:1 1 auto;min-width:0}'
 '.toolbar>span:empty,.toolbar>div:empty{display:none}'
 # buttons: one size and one shape everywhere
 'main button,#panel button,.gate button{border-radius:12px!important;-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
 'button.primary{min-height:42px;padding:0 16px!important;font-weight:700!important;box-shadow:0 1px 2px rgba(43,108,176,.25)}'
 'button.primary.big,.gate button.primary{min-height:48px;font-size:16px!important}'
 'main button.sec:not(.ebtn):not(.trbtn),#panel button.sec:not(.ebtn):not(.trbtn){min-height:38px;padding:0 14px!important;background:var(--card);border:1px solid #D9CFBD!important;font-weight:600}'
 'button:active{transform:scale(.98)}'
 'button.ebtn{width:36px;height:36px;min-height:36px!important;padding:0!important;border-radius:50%!important;display:inline-flex!important;align-items:center;justify-content:center;font-size:15px!important;background:var(--card)!important;border:1px solid #D9CFBD!important}'
 # fields: tall, rounded, clear focus
 'main input:not([type=checkbox]):not([type=radio]):not(.dthid),main select,main textarea,#panel input:not([type=checkbox]):not([type=radio]):not(.dthid),#panel select,#panel textarea,.gate input{min-height:44px;font-size:16px!important;border-radius:12px!important;border:1px solid #D9CFBD!important;background:#fff!important;padding:10px 12px!important;box-sizing:border-box}'
 'main textarea,#panel textarea{min-height:96px;line-height:1.6}'
 'main input:focus,main select:focus,main textarea:focus,#panel input:focus,#panel select:focus,#panel textarea:focus,.gate input:focus{outline:none;border-color:#B8963E!important;box-shadow:0 0 0 3px rgba(184,150,62,.18)}'
 'input[type=checkbox],input[type=radio]{width:20px;height:20px;accent-color:#8A6A2E}'
 '#panel label,main label{font-size:13.5px!important;font-weight:600;color:#4B5563;gap:6px!important}'
 '.grid,.grid2{gap:12px!important}'
 # pill tabs and segmented choices
 '.seg{gap:8px!important;margin-bottom:14px!important}'
 '.seg button{min-height:36px;padding:0 14px!important;font-size:13.5px!important;border-radius:999px!important;background:var(--card)!important;border:1px solid #E5DCCB!important}'
 '#panel .seg button{border-radius:999px!important}#panel button.ebtn{border-radius:50%!important}'
 '.seg button.on{background:#F3E7CF!important;border-color:#D9C29A!important;color:#6B5222!important;font-weight:700}'
 # cards and lists: lists sit on the page, each record is one clean card
 'main .card{border-radius:16px!important;border:1px solid #EADFCC!important;box-shadow:0 1px 3px rgba(60,40,10,.05);padding:16px!important}'
 'main .card:has(table.mc){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}'
 'main .card:has(table.mc)>.toolbar{padding:0 2px}'
 'table.mc{border:0!important;background:none!important}'
 'table.mc tbody{display:block}'
 'table.mc tr{position:relative;border:1px solid #EADFCC!important;border-radius:16px!important;padding:12px 14px!important;margin:0 0 10px!important;box-shadow:0 1px 3px rgba(60,40,10,.06)!important;background:var(--card)!important}'
 'table.mc td{font-size:14.5px;line-height:1.5;padding-top:7px!important;padding-bottom:7px!important;border-bottom:1px solid #F1EADC!important;padding-inline-start:34%!important}'
 'table.mc td::before{top:8px!important;width:31%!important;font-size:12.5px!important;font-weight:600!important;color:#6B7280!important;line-height:1.4}'
 'table.mc td:last-child{border-bottom:0!important}'
 'table.mc td:has(>button:not(.ebtn)),table.mc td:has(>.dbtns){padding-top:10px!important}'
 # the edit button sits in the card corner instead of a row of its own
 'table.mc td:first-child:has(>.ebtn:only-child){position:absolute!important;top:10px;inset-inline-end:10px;padding:0!important;border:0!important;min-height:0!important;width:auto!important;z-index:2}'
 'table.mc td:first-child:has(>.ebtn:only-child)::before{display:none}'
 'table.mc tr:has(>td:first-child>.ebtn:only-child)>td:nth-child(2){padding-inline-end:46px!important}'
 # filters fold behind one button
 '.mfbtn{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:0 0 12px;padding:0 14px!important;background:var(--card)!important;border:1px solid #D9CFBD!important;border-radius:12px!important;font-size:14.5px!important;font-weight:600;color:#374151;text-align:start;cursor:pointer}'
 '.mfbtn svg{flex-shrink:0;color:#8A6A2E}.mfbtn .mfchev{margin-inline-start:auto;transition:transform .2s;color:#9CA3AF}'
 '.mfbtn.open .mfchev{transform:rotate(180deg)}.mfbtn.on{border-color:#B8963E!important;background:#FBF6EC!important}'
 '.mfbtn .mfdot{width:8px;height:8px;border-radius:50%;background:#B8963E}'
 'table.mc:not(.mfopen) thead tr.mfilter{display:none!important}'
 'table.mc thead tr.mfilter{background:var(--card);border:1px solid #EADFCC;border-radius:16px;padding:12px;margin-bottom:12px!important}'
 # KPI tiles and home lists
 '.kpi{border-radius:16px!important;border:1px solid #EADFCC!important;box-shadow:0 1px 3px rgba(60,40,10,.05);min-height:64px}'
 '.kpi b{font-size:24px!important;font-weight:700}.kpi span{font-size:13.5px;line-height:1.4}'
 '.item{padding:12px 0!important;gap:12px!important;font-size:14.5px!important;line-height:1.5}'
 '.item small{font-size:12.5px;line-height:1.5}'
 '.wcard,.wlist{border-radius:16px!important;border-color:#EADFCC!important}'
 '.tag,.chip{border-radius:999px!important;padding:2px 10px!important;font-size:12px!important}'
 '.empty{padding:32px 16px!important;font-size:14.5px;color:#6B7280}'
 '.muted{line-height:1.5}'
 # windows: a fixed title bar with the close button, like a native sheet
 '#panel{padding-left:14px!important;padding-right:14px!important;padding-top:0!important}'
 '#panel>.toolbar:first-child{position:sticky;top:0;z-index:6;background:var(--card);margin:0 -14px 14px!important;padding:max(10px,env(safe-area-inset-top)) 14px 10px!important;border-bottom:1px solid #EADFCC;box-shadow:0 2px 8px rgba(60,40,10,.04)}'
 '#panel>.toolbar:first-child>h2{font-size:17px!important}'
 '#panel>:first-child:not(.toolbar){margin-top:max(12px,env(safe-area-inset-top))}'
 '#panel fieldset{min-width:0}'
 '#panel form>button.primary,#panel form>div:last-child>button.primary{min-height:48px}'
 # sign-in screen
 '.gate{padding:0 20px;gap:14px!important}.gate form{gap:12px!important}.gate label{font-size:14px!important}'
 '}</style>')
assert html.count('</head>')==1
html=html.replace('</head>',_PRO+'</head>')
_PRO2=('<style id="phonePro2">@media screen and (max-width:700px){'
 # no visible scroll bars on the phone
 'html,body,#overlay,#panel,.bspanel{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar,#overlay::-webkit-scrollbar,#panel::-webkit-scrollbar,.bspanel::-webkit-scrollbar{display:none;width:0;height:0}'
 # a lone tile at the end of a 2-column row fills the row
 '.kpis>.kpi:last-child:nth-child(odd){grid-column:1/-1}'
 '.stats{display:grid!important;grid-template-columns:1fr 1fr;gap:10px!important;margin:0 0 12px!important}'
 '.stats>.stat{margin:0!important;background:var(--card)!important;border:1px solid #EADFCC!important;border-radius:16px!important;padding:12px 14px!important;box-shadow:0 1px 3px rgba(60,40,10,.05);min-width:0}'
 '.stats>.stat b{font-size:22px}.stats>.stat:last-child:nth-child(odd){grid-column:1/-1}'
 # hearings roll box: full-width buttons, date picker on one line
 'main .card:has(>[data-act=rollprint]){flex-direction:column!important;align-items:stretch!important;gap:10px!important}'
 'main .card:has(>[data-act=rollprint])>button{width:100%;min-height:44px}'
 'main .card:has(>[data-act=rollprint])>label{display:flex!important;flex-direction:row!important;align-items:center;gap:10px;white-space:nowrap;margin:0}'
 'main .card:has(>[data-act=rollprint])>label input{flex:1 1 auto;width:auto!important;min-width:0}'
 # window top bar: a clean solid bar, back on the right and close on the left
 '#panel>.navtop{margin:0 -14px 12px!important;padding:max(10px,env(safe-area-inset-top)) 14px 10px!important;border-bottom:1px solid #EADFCC!important;box-shadow:0 2px 8px rgba(60,40,10,.05);gap:6px 10px!important;background:var(--card)!important;z-index:6}'
 '#panel>.navtop>.navbtns{order:-1;width:100%;justify-content:space-between;margin:0!important;flex-wrap:nowrap!important}'
 '#panel>.navtop>.navbtns>[data-act=close]{margin-inline-start:auto}'
 '#panel>.navtop>.navcrumb{width:100%;font-size:12px}#panel>.navtop>.navcrumb:empty{display:none}'
 '#panel>.navtop+*{margin-top:0!important}'
 # label / value blocks read as tidy rows
 '.kv{display:block!important;font-size:14.5px!important}#panel>.kv{background:var(--card);border:1px solid #EADFCC;border-radius:16px;padding:2px 14px!important}'
 '.kv>div{position:relative;padding:9px 0 9px 0;padding-inline-start:36%;border-bottom:1px solid #F1EADC;min-height:22px;word-break:break-word}'
 '.kv>div:last-child{border-bottom:0}'
 '.kv>div>span:first-child{position:absolute;inset-inline-start:0;top:10px;width:34%;font-size:12.5px;line-height:1.4;color:#6B7280}'
 # procedures grouped by court: group name reads as a section title
 'table.mc tr.tgrp{background:transparent!important;border:0!important;box-shadow:none!important;padding:14px 4px 6px!important;margin:0!important}'
 'table.mc tr.tgrp td{background:none!important;border:0!important;padding:0!important;color:#6B5222!important;font-size:14.5px!important;font-weight:800!important;text-align:start!important}'
 # record cards: buttons that name themselves sit side by side at the bottom
 'table.mc td.mact{display:inline-block!important;width:auto!important;padding-inline-start:0!important;border-bottom:0!important;margin-inline-end:8px;padding-top:10px!important;padding-bottom:4px!important;min-height:0}'
 'table.mc td.mact::before{display:none!important}'
 # More sheet: an icon before each item
 '#bsheet button{justify-content:flex-start!important;gap:12px}#bsheet .bl{flex:1 1 auto}'
 '#bsheet .bic{width:34px;height:34px;border-radius:10px;background:#F3E7CF;color:#8A6A2E;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}'
 '#bsheet .bic svg{width:19px;height:19px}#bsheet button.active .bic{background:#E9D6AE}'
 # empty notes: lighter
 '.empty{padding:22px 14px!important}'
 # forms in windows: the save button stays in reach at the bottom
 '#panel form>div:last-child:has(>button.primary[type=submit]){position:sticky;bottom:0;z-index:4;display:flex;gap:8px;background:var(--card);margin:14px -14px 0!important;padding:10px 14px calc(10px + env(safe-area-inset-bottom))!important;border-top:1px solid #EADFCC;box-shadow:0 -2px 8px rgba(60,40,10,.05)}'
 '#panel form>div:last-child>button.primary[type=submit]{flex:1 1 auto;min-height:48px;font-size:16px!important}'
 '}</style>')
html=html.replace('</head>',_PRO2+'</head>',1)
_MCF=("var MCF_OPEN={};function mcFT(t){try{const th=t.tHead;if(!th)return;const fr=[...th.rows].find(r=>r.querySelector('input,select'));if(!fr)return;"
 "const host=t.closest('.tablewrap,.scroll')||t;const pv=host.previousElementSibling;if(pv&&pv.classList&&pv.classList.contains('mfbtn'))return;"
 "const key=(typeof tab!=='undefined'?tab:'')+'|'+([...th.rows[0].cells].map(c=>c.textContent.trim()).join(',').slice(0,60));"
 "const act=[...fr.querySelectorAll('input,select')].some(e=>e.type!=='checkbox'&&e.type!=='radio'&&String(e.value||'').trim()!=='');"
 "const open=!!(MCF_OPEN[key]||act);t.classList.toggle('mfopen',open);"
 "const b=document.createElement('button');b.type='button';b.className='mfbtn'+(open?' open':'')+(act?' on':'');"
 "b.innerHTML='<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"m20 20-3.5-3.5\"/></svg><span>بحث وتصفية</span>'+(act?'<i class=\"mfdot\" aria-label=\"تصفية مفعّلة\"></i>':'')+'<span class=\"mfchev\" aria-hidden=\"true\">⌄</span>';"
 "b.onclick=()=>{const o=!t.classList.contains('mfopen');t.classList.toggle('mfopen',o);MCF_OPEN[key]=o;b.classList.toggle('open',o);};"
 "host.parentNode.insertBefore(b,host);}catch(e){}}\n")
_mcOld="t.classList.add('mc');"
assert appjs.count(_mcOld)==1
appjs=appjs.replace(_mcOld,"t.classList.add('mc');mcFT(t);")
_fnAnchor='function mcTables('
assert appjs.count(_fnAnchor)==1
appjs=appjs.replace(_fnAnchor,_MCF+_fnAnchor)
# ترقيم القضايا في قائمة القضايا وقضايا الموكل
for _a,_b in [("<table class=\"ktab\"><thead><tr><th></th><th>رقم الملف</th>","<table class=\"ktab\"><thead><tr><th></th><th class=\"kno\">م</th><th>رقم الملف</th>"),
  ("<tr><th></th><th>${fi('file')}</th>","<tr><th></th><th></th><th>${fi('file')}</th>"),
  ("const rows=list.map(k=>{\n    const degs=HEAR[k.code]||[];\n    return `<tr><td><button class=\"sec ebtn\" data-act=\"opencase\" data-id=\"${esc(k.id)}\" title=\"فتح\">✎</button></td>",
   "const rows=list.map((k,_i)=>{\n    const degs=HEAR[k.code]||[];\n    return `<tr><td><button class=\"sec ebtn\" data-act=\"opencase\" data-id=\"${esc(k.id)}\" title=\"فتح\">✎</button></td><td class=\"kno\">${_i+1}</td>"),
  ("return (rows||empty(11));\n}\nfunction casesView(","return (rows||empty(12));\n}\nfunction casesView(")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

# القرار تحت الجلسة القادمة في قائمة القضايا
_a="function nextSesCell(code){"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"""function caseDecision(code){const t0=today();let ls=null,lv=null;(HEAR[code]||[]).forEach(d=>{(d.sessions||[]).forEach(s=>{if(s.date&&s.date<=t0&&String(s.decision||'').trim()&&(!ls||sesKey(s)>sesKey(ls.s)))ls={s,d};});if(d.verdict&&(d.verdict.result||d.verdict.text)&&(!lv||String(d.verdict.date||'')>String(lv.v.date||'')))lv={v:d.verdict,d};});
  if(lv&&(!ls||String(lv.v.date||'')>=ls.s.date)){const t=[lv.v.result,lv.v.text].filter(Boolean).join(' — ');return `<div class="kdec kver" title="${esc(t)}"><b>الحكم${lv.v.date?' ('+esc(lv.v.date)+')':''}:</b> ${esc(t)}</div>`;}
  if(ls)return `<div class="kdec" title="${esc(ls.s.decision)}"><b>القرار (${esc(ls.s.date)}):</b> ${esc(ls.s.decision)}</div>`;return '';}
function caseSesDecCell(code){return nextSesCell(code)+caseDecision(code);}
"""+_a)
for _a,_b in [("<td>${nextSesCell(k.code)}</td><td class=\"ccode\">","<td class=\"knext\">${caseSesDecCell(k.code)}</td><td class=\"ccode\">"),
  ("<th>الجلسة القادمة</th><th>كود القضية</th>","<th>الجلسة القادمة / القرار</th><th>كود القضية</th>")]:
    assert appjs.count(_a)==1,_a
    appjs=appjs.replace(_a,_b)

# البحث العام: يشمل أسماء الموكلين والخصوم وأرقام القضايا والموظفين، لا الحقول المخزنة فقط
_a="const filt=arr=>q?arr.filter(x=>srchNorm(JSON.stringify(x)).includes(srchNorm(q))):arr;"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"""function srchExtra(x){const o=[];try{const cl=id=>{const c=clientMap[id];if(c)o.push(c.name||'',clientCode(c)||'');};
  if(x.clientId)cl(x.clientId);(x.coClients||[]).forEach(cl);
  const k=x.caseId?data.cases.find(z=>z.id===x.caseId):(x.code&&HEAR[x.code]?x:null);
  if(k&&k!==x){o.push(k.code||'',k.fileNo||'',k.opponent||'');if(k.clientId)cl(k.clientId);}
  const code=(k&&k.code)||x.code;(HEAR[code]||[]).forEach(d=>{const i=d.info||{};o.push(i.no||'',i.auto||'',i.court||'');});
  if(x.staffId)o.push(staffName(x.staffId));if(x.lawyerId)o.push(staffName(x.lawyerId));}catch(e){}return o.join(' ');}
const filt=arr=>{if(!q)return arr;const nq=srchNorm(q);return arr.filter(x=>srchNorm(JSON.stringify(x)+' '+srchExtra(x)).includes(nq));};""")

# اسم الموكل في سطر واحد في قائمة القضايا
_a="<td class=\"cfile\">${esc(k.fileNo||'—')}</td><td><b>${esc(caseClientName(k))}</b>"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"<td class=\"cfile\">${esc(k.fileNo||'—')}</td><td class=\"kcl\"><b>${esc(caseClientName(k))}</b>")

# رقم القضية والآلي والمحكمة في ثلاثة أسطر بقائمة القضايا
_a="<td class=\"ccno\">${taskCaseNo(k)}</td>"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"<td class=\"ccno\">${caseNo3(k)}</td>")
_a="function taskCaseNo(k){"
appjs=appjs.replace(_a,"""function caseNo3(k){const ds=HEAR[k.code]||[];const i=(ds[ds.length-1]||{}).info||{};
  const ct=[[i.court,i.level?String(i.level).replace(/^(المحكمة|محكمة)\\s*/,''):''].filter(Boolean).join(' / '),i.type||''].filter(Boolean).join(' — ');
  return `<div class="cn1">${i.no?esc(i.no):'<span class="muted">بلا رقم</span>'}</div>${i.auto?`<div class="cn2 muted">${esc(i.auto)}</div>`:''}${ct?`<div class="cn3 muted">${esc(ct)}</div>`:''}`;}
"""+_a,1)

# قائمة القضايا: كود القضية تحت رقم الملف بدل عمود مستقل، وأسطر غير مكسورة
for _a,_b in [("<td class=\"cfile\">${esc(k.fileNo||'—')}</td>","<td class=\"cfile\">${esc(k.fileNo||'—')}<div class=\"kcode\">${esc(k.code)}</div></td>"),
  ("<td>${esc(k.subject)}</td><td><span class=\"tag\">${esc(k.status)}</span></td>","<td class=\"ksubj\" title=\"${esc(k.subject)}\">${esc(k.subject)}</td><td><span class=\"tag\">${esc(k.status)}</span></td>"),
  ("<button class=\"sec\" data-act=\"opencase\" data-id=\"${esc(k.id)}\">${degs.length} درجة</button>","<button class=\"sec kdeg\" data-act=\"opencase\" data-id=\"${esc(k.id)}\">${degs.length} درجة</button>"),
  ("</td><td class=\"ccode\">${esc(k.code)}</td></tr>","</td></tr>"),
  ("<th>الجلسة القادمة / القرار</th><th>كود القضية</th></tr>","<th>الجلسة القادمة / القرار</th></tr>"),
  ("<th></th><th></th><th></th><th></th><th>${fi('code')}</th></tr></thead><tbody id=\"caseBody\">","<th></th><th></th><th></th><th></th></tr></thead><tbody id=\"caseBody\">"),
  ("<th></th><th class=\"kno\">م</th><th>رقم الملف</th>","<th></th><th class=\"kno\">م</th><th>رقم الملف / الكود</th>"),
  ("<tr><th></th><th></th><th>${fi('file')}</th>","<tr><th></th><th></th><th>${fi('file')}</th>"),
  ("return (rows||empty(12));","return (rows||empty(11));"),
  ("(!f.file||low(k.fileNo).includes(low(f.file)))","(!f.file||low(k.fileNo+' '+k.code).includes(low(f.file)))")]:
    assert appjs.count(_a)==1,_a[:60]
    appjs=appjs.replace(_a,_b)

_a="<td class=\"ksubj\" title=\"${esc(k.subject)}\">${esc(k.subject)}</td>"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"<td class=\"ksubj\" title=\"${esc(k.subject)}\"><div class=\"ksd\">${esc(k.subject)}</div></td>")

# درجات التقاضي: الأحدث أولاً
for _a,_b in [("const degs=(HEAR[code]||[]).filter(d=>onlyDeg==null||d.deg===onlyDeg);","const degs=degsNewest(HEAR[code]).filter(d=>onlyDeg==null||d.deg===onlyDeg);"),
  ("if(caseTab==='details'){\n    const degs=HEAR[k.code]||[];","if(caseTab==='details'){\n    const degs=degsNewest(HEAR[k.code]);")]:
    assert appjs.count(_a)==1,_a[:50]
    appjs=appjs.replace(_a,_b)
_a="function caseNo3(k){"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"""function degLastDate(d){let m=String((d.info||{}).date||'');(d.sessions||[]).forEach(s=>{if((s.date||'')>m)m=s.date;});if(d.verdict&&(d.verdict.date||'')>m)m=d.verdict.date;return m;}
function degsNewest(arr){return (arr||[]).slice().sort((a,b)=>(b.deg||0)-(a.deg||0)||degLastDate(b).localeCompare(degLastDate(a)));}
"""+_a,1)

# المربعات الأساسية في الرئيسية: الانتقال مباشرة إلى القائمة المعنية
appjs=appjs.replace("<div class=\"card\"><h2>متابعة الأعمال غير المنجزة","<div class=\"card homeFollowCard\"><h2>متابعة الأعمال غير المنجزة").replace("<div class=\"card\"><h2>إجراءات وإنجازات الموظفين</h2>","<div class=\"card homeTasksCard\"><h2>إجراءات وإنجازات الموظفين</h2>")
for _a,_b in [("if(a&&a.startsWith('f-')){homeFollow=a.slice(2);renderQueued='force';render();return;}\n  if(a==='t-open'){homeTasks='open';renderQueued='force';render();return;}",
   "if(a&&a.startsWith('f-')){homeFollow=a.slice(2);renderQueued='force';render();homeJump('homeFollowCard');return;}\n  if(a==='t-open'){homeTasks='open';renderQueued='force';render();homeJump('homeTasksCard');return;}")]:
    assert appjs.count(_a)==1,_a[:50]
    appjs=appjs.replace(_a,_b)
_a="function caseNo3(k){"
appjs=appjs.replace(_a,"""function homeJump(id){const go=()=>{const el=[...document.querySelectorAll('#view .'+id)].find(x=>x.offsetParent);if(!el)return;const hd=document.querySelector('header');const off=(hd&&getComputedStyle(hd).position!=='static'?hd.offsetHeight:0)+10;window.scrollTo(0,Math.max(0,el.getBoundingClientRect().top+window.scrollY-off));};setTimeout(go,60);setTimeout(go,400);}
"""+_a,1)

# مواعيد الطعن: يبدأ العدّ من اليوم التالي لتاريخ الحكم (اليوم التالي = اليوم الأول)، وينتهي الميعاد بانتهاء آخر يوم فيه
for _a,_b in [
  ("  const due=addDays(d.verdict.date,Number(days)||30);",
   "  const n=Number(days)||30;\n  const start=addDays(d.verdict.date,1);   // اليوم الأول للميعاد = اليوم التالي لتاريخ الحكم\n  const due=addDays(start,n-1);            // آخر يوم = اليوم رقم n بدءاً من اليوم التالي للحكم"),
  ("  return {kind,days,due,left};","  return {kind,days,start,due,left};"),
  ("title=\"محسوب من تاريخ الحكم (${a.days} يوماً). تحقّق من تاريخ بدء الميعاد (النطق أو الإعلان) ومن العطلات.\"",
   "title=\"يبدأ العدّ من اليوم التالي لتاريخ الحكم (${esc(a.start)}) والمدة ${a.days} يوماً. تحقّق من تاريخ بدء الميعاد (النطق أو الإعلان) ومن العطلات.\""),
  ("<h3>مواعيد الطعن (بالأيام من تاريخ الحكم)</h3>","<h3>مواعيد الطعن (بالأيام، يبدأ العدّ من اليوم التالي لتاريخ الحكم)</h3>"),
  ("تُستخدم لحساب «آخر موعد للطعن» في الصفحة الرئيسية. ",
   "تُستخدم لحساب «آخر موعد للطعن» في الصفحة الرئيسية. يبدأ العدّ من اليوم التالي لصدور الحكم، فاليوم التالي هو اليوم الأول (مثال: حكم صادر في 1 ديسمبر والمدة 30 يوماً ← آخر يوم للطعن 31 ديسمبر). "),
]:
    assert appjs.count(_a)==1,'MISSING: '+_a[:60]
    appjs=appjs.replace(_a,_b)

# رقم الإصدار في الصفحة الترحيبية بعد الدخول: سطر صغير هادئ أسفل زر «ابدأ العمل»
for _a,_b in [
  ("var APP_V='';","var APP_V='',APP_NUM_S='';"),
  ('<button class="primary big" data-wgo="home">ابدأ العمل</button>',
   '<button class="primary big" data-wgo="home">ابدأ العمل</button>\n    ${APP_NUM_S?`<div class="wver"><span>نظام إدارة المكتب</span><i></i><span>الإصدار <bdi>${esc(APP_NUM_S)}</bdi></span></div>`:\'\'}'),
]:
    assert appjs.count(_a)==1,'MISSING: '+_a[:60]
    appjs=appjs.replace(_a,_b)
html=html.replace('</head>','<style id="wVer">#welcome .wver{align-self:center;display:inline-flex;align-items:center;gap:8px;margin-top:6px;padding:4px 14px;border:1px solid #e3e9f1;border-radius:999px;background:rgba(255,255,255,.75);color:#8a96a6;font-size:12px;line-height:1.6}#welcome .wver i{width:3px;height:3px;border-radius:50%;background:#c3ccd8;display:inline-block}#welcome .wver bdi{font-variant-numeric:tabular-nums;letter-spacing:.3px;color:#6b7a8c;font-weight:600}</style></head>',1)


# صفة الموكل وصفة الخصم تُعرض من درجة التقاضي الحالية (أحدث درجة، أو الدرجة المعروضة)، لا من بيانات القضية الأولى.
# الرجوع إلى صفة الخصم المسجلة في القضية فقط إذا لم تُسجَّل للدرجة أي صفة.
_ROLE_FN="""function degRoles(k,d){k=k||{};if(d===undefined)d=degsNewest(HEAR[k.code]||[])[0];const i=(d&&d.info)||{};
  let o=String(i.oppRole||'').trim(),c=String(i.clientRole||'').trim();
  if(!o&&!c)o=String(k.role||'').trim();else if(!o)o=OPP_ROLE[c]||'';
  if(!c)c=OPP_ROLE[o]||'';return {c,o};}
function crTxt(k,d){const r=k&&k.code?degRoles(k,d).c:(k&&k.role?OPP_ROLE[k.role]:'');return r?' ('+r+')':'';}
function crTag(o,d){try{let k=o;if(!(o&&o.role!==undefined&&o.code))k=o&&o.caseId?data.cases.find(x=>x.id===o.caseId):(o&&o.caseCode?caseOfCode(o.caseCode):null);if(!k)return '';const R=degRoles(k,d);return (R.c?' <span class="muted crole">('+esc(R.c)+')</span>':'')+(k.opponent?' <span class="oppn">الخصم: '+esc(k.opponent)+(R.o?' <span class="muted">('+esc(R.o)+')</span>':'')+'</span>':'');}catch(e){return '';}}"""
for _a,_b,_n in [
  ("""function crTxt(k){const r=k&&k.role?OPP_ROLE[k.role]:'';return r?' ('+r+')':'';}
function crTag(o){try{let k=o;if(!(o&&o.role!==undefined&&o.code))k=o&&o.caseId?data.cases.find(x=>x.id===o.caseId):(o&&o.caseCode?caseOfCode(o.caseCode):null);if(!k)return '';const r=k.role?OPP_ROLE[k.role]:'';return (r?' <span class="muted crole">('+esc(r)+')</span>':'')+(k.opponent?' <span class="oppn">الخصم: '+esc(k.opponent)+(k.role?' <span class="muted">('+esc(k.role)+')</span>':'')+'</span>':'');}catch(e){return '';}}""",_ROLE_FN,1),
  # نافذة الجلسات: السطر العلوي من الدرجة المعروضة (أو أحدث درجة)
  ("""<h2>الجلسات — القضية ${esc(code)}${k?' — '+esc(caseClientName(k))+(OPP_ROLE[k.role]?' ('+esc(OPP_ROLE[k.role])+')':''):''}</h2>""",
   """<h2>الجلسات — القضية ${esc(code)}${k?' — '+esc(caseClientName(k))+crTxt(k,degs[0]):''}</h2>""",1),
  ("""${k?`<div class="muted" style="margin-bottom:10px">${esc(k.subject)} — الخصم: ${esc(k.opponent)}${k.role?' ('+esc(k.role)+')':''}</div>`:''}""",
   """${k?`<div class="muted" style="margin-bottom:10px">${esc(k.subject)} — الخصم: ${esc(k.opponent)}${(R0=>R0.o?' ('+esc(R0.o)+')':'')(degRoles(k,degs[0]))}</div>`:''}""",1),
  # بيانات الدرجة داخل نافذة الجلسات وجدول الدرجات في القضية
  ("""<div><span>صفة الموكل: </span>${esc(i.clientRole||OPP_ROLE[i.oppRole||(k||{}).role]||'')}</div><div><span>صفة الخصم: </span>${esc(i.oppRole||(k||{}).role||'')}</div>""",
   """<div><span>صفة الموكل: </span>${esc(degRoles(k,d).c)}</div><div><span>صفة الخصم: </span>${esc(degRoles(k,d).o)}</div>""",1),
  ("""<td>${esc(i.clientRole||OPP_ROLE[i.oppRole||k.role]||'')}</td><td>${esc(i.oppRole||k.role||'')}</td>""",
   """<td>${esc(degRoles(k,d).c)}</td><td>${esc(degRoles(k,d).o)}</td>""",1),
  # قائمة القضايا وبطاقة القضية
  ("""<b>${esc(caseClientName(k))}</b>${k.role&&OPP_ROLE[k.role]?` <span class="muted">(${esc(OPP_ROLE[k.role])})</span>`:''}<br><small><span class="muted">الخصم:</span> ${esc(k.opponent)}${k.role?` <span class="muted">(${esc(k.role)})</span>`:''}</small>""",
   """<b>${esc(caseClientName(k))}</b>${(R0=>`${R0.c?` <span class="muted">(${esc(R0.c)})</span>`:''}<br><small><span class="muted">الخصم:</span> ${esc(k.opponent)}${R0.o?` <span class="muted">(${esc(R0.o)})</span>`:''}</small>`)(degRoles(k))}""",1),
  ("""${coClientsHtml(k)}${OPP_ROLE[k.role]?' <span class="muted">('+esc(OPP_ROLE[k.role])+')</span>':''}""",
   """${coClientsHtml(k)}${degRoles(k).c?' <span class="muted">('+esc(degRoles(k).c)+')</span>':''}""",1),
  ("""<div><span>الخصم: </span>${esc(k.opponent||'')}${k.role?' <span class="muted">('+esc(k.role)+')</span>':''}""",
   """<div><span>الخصم: </span>${esc(k.opponent||'')}${degRoles(k).o?' <span class="muted">('+esc(degRoles(k).o)+')</span>':''}""",1),
  # نسخ بيانات القضية
  ("""`الخصم: ${k.opponent||''} (${k.role||''})`""","""`الخصم: ${k.opponent||''} (${degRoles(k).o})`""",1),
  # جدول الإجراءات: أحدث درجة بدل آخر عنصر في القائمة
  ("""const ds=k?(HEAR[k.code]||[]):[];const i=(ds[ds.length-1]||{}).info||{};const orole=k?(i.oppRole||k.role||''):'';const crole=k?(i.clientRole||OPP_ROLE[orole]||''):'';""",
   """const R0=k?degRoles(k):{c:'',o:''};const orole=R0.o;const crole=R0.c;""",1),
  # القوائم المرتبطة بجلسة: صفة الدرجة التي فيها الجلسة
  ("""${crTag(x.k)}""","""${crTag(x.k,x.d)}""",3),
  ("""${esc(k?caseClientName(k):'—')}${k?crTag(k):''}""","""${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}""",2),
  ("""<div class="item"><div><b>${esc(k?caseClientName(k):'')}${k?crTag(k):''}</b>""","""<div class="item"><div><b>${esc(k?caseClientName(k):'')}${k?crTag(k,x.d):''}</b>""",1),
  ("""${r.k?crTag(r.k):''}""","""${r.k?crTag(r.k,r.x.d):''}""",2),
  ("""caseClientName(k)+crTxt(k),k.opponent||'',x.s.type""","""caseClientName(k)+crTxt(k,x.d),k.opponent||'',x.s.type""",1),
  ("""r.push([d.verdict.date,code,caseClientName(k)+crTxt(k),""","""r.push([d.verdict.date,code,caseClientName(k)+crTxt(k,d),""",1),
  ("""<h2>ترحيل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k):''}</h2>""","""<h2>ترحيل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k,d):''}</h2>""",1),
  ("""<h2>تعديل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k):''}</h2>""","""<h2>تعديل جلسة — ${esc(code)} — ${esc(k?caseClientName(k):'')}${k?crTag(k,d):''}</h2>""",1),
  ("""n.map(([k,d])=>`<tr><td>${esc(k.code)}</td><td>${esc(caseClientName(k))}${crTag(k)}</td>""","""n.map(([k,d])=>`<tr><td>${esc(k.code)}</td><td>${esc(caseClientName(k))}${crTag(k,d)}</td>""",1),
]:
    assert appjs.count(_a)==_n,'COUNT %d!=%d: %s'%(appjs.count(_a),_n,_a[:70])
    appjs=appjs.replace(_a,_b)

# قسم الجلسات: القائمة تعرض جلسات اليوم والقادمة فقط؛ الجلسات السابقة لا تظهر إلا عند البحث (17-12-2026)
_i=appjs.index('function hearView(){');_j=appjs.index('\n}\n',_i)+3
assert 'الجلسات القادمة' in appjs[_i:_j]
appjs=appjs[:_i]+"""function hearView(){
  if(!hearLoaded) return `<div class="card"><div class="empty">جارٍ تحميل الجلسات...</div></div>`;
  const t0=today();
  const list=allSessions();
  const up=list.filter(x=>(x.s.date||'')>=t0).sort((a,b)=>sesKey(a.s).localeCompare(sesKey(b.s)));
  const todayN=up.filter(x=>x.s.date===t0).length;
  const rowsOf=arr=>arr.map(x=>{const k=caseOfCode(x.code);const info=x.d.info||{};return `<tr><td>${esc(x.s.date)}${x.s.date===t0?' <span class="tag">اليوم</span>':''}</td><td>${esc(x.s.time)}</td><td>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}</td><td><button class="sec" data-act="hear" data-code="${esc(x.code)}" data-deg="${x.d.deg}">${esc(x.code)}</button></td><td>${esc(info.court||'')}${info.hall?` <span class="muted">(${esc(info.hall)})</span>`:''}</td><td>${esc(info.no||'')}</td><td>${autoLink(info.auto)}</td><td>${esc(x.s.type)}</td><td>${esc(x.s.who)}</td><td>${esc(x.s.decision)}</td><td>${waBtn(x.code,x.s,x.d)}</td></tr>`;}).join('')||empty(11);
  const head='<thead><tr><th>التاريخ</th><th>الوقت</th><th>الموكل</th><th>القضية</th><th>المحكمة</th><th>رقم القضية</th><th>الرقم الآلي</th><th>النوع</th><th>الحضور</th><th>القرار</th><th></th></tr></thead>';
  let main,past='';
  if(q){
    const qq=srchNorm(q);
    const hit=x=>{const k=caseOfCode(x.code);return srchNorm(JSON.stringify(x)).includes(qq)||(k&&srchNorm(caseClientName(k)).includes(qq));};
    const upF=up.filter(hit);
    const pF=list.filter(x=>!((x.s.date||'')>=t0)&&hit(x)).sort((a,b)=>sesKey(b.s).localeCompare(sesKey(a.s)));
    main=`<div class="card"><h2>الجلسات الحالية والقادمة — نتائج البحث (${upF.length})</h2><div class="tablewrap"><table>${head}<tbody>${rowsOf(upF)}</tbody></table></div></div>`;
    past=`<div class="card"><h2>الجلسات السابقة — نتائج البحث (${pF.length})</h2>${pF.length>300?'<div class="muted" style="margin-bottom:8px">تظهر أحدث 300 جلسة؛ ضيّق البحث لرؤية الأقدم.</div>':''}<div class="tablewrap"><table>${head}<tbody>${rowsOf(pF.slice(0,300))}</tbody></table></div></div>`;
  }else{
    main=`<div class="card"><h2>الجلسات الحالية والقادمة (${up.length})</h2><div class="tablewrap"><table>${head}<tbody>${rowsOf(up)}</tbody></table></div></div>`;
  }
  return `<div class="card noprint" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>رول ${esc(wday(nextWorkDay()))} ${esc(nextWorkDay())} للمندوب (${rollRows(nextWorkDay()).length} جلسة):</b><button class="primary" data-act="rollprint">🖨 طباعة الرول مرتباً حسب المحكمة والقاعة</button><button class="sec" data-act="rollcopy">نسخ الرول لإرساله في واتساب</button>${ro()?'':'<button class="sec" data-act="rollday">ترحيل جلسات اليوم دفعة واحدة</button>'}<label style="flex-direction:row;align-items:center;gap:6px">أو يوم<input type="date" id="rollDate" style="width:auto"></label></div><div class="stats"><div class="stat">قضايا لها درجات تقاضٍ<b>${Object.keys(HEAR).length}</b></div><div class="stat">جلسات اليوم<b>${todayN}</b></div><div class="stat">الجلسات القادمة<b>${up.length}</b></div></div>
  <div class="muted noprint" style="margin:10px 0">تعرض القائمة جلسات اليوم والقادمة فقط. للجلسات السابقة اكتب في البحث أعلى الصفحة اسم الموكل أو رقم القضية. اضغط الرقم الآلي لنسخه وفتح استعلام وزارة العدل.</div>
  ${main}${past}`;
}
"""+appjs[_j:]
# قائمة التقارير: إلغاء سبع خانات بطلب المكتب (17-12-2026): القضايا، الأحكام، الموكل، المحاكم، الإنابات، توزيع القضايا، ملخص المكتب
_rk=appjs.index('const REPORTS=[');_rj=appjs.index('];',_rk)+1
appjs=appjs[:_rj]+".filter(r=>!['casesr','verdicts','clientr','courts','attend','dist','summary'].includes(r[0]))"+appjs[_rj:]
# قائمة التقارير: المربعات في وسط الصفحة فوق التقرير بدل العمود الأيمن (17-12-2026)
_old='''<div class="cols" style="grid-template-columns:260px 1fr"><div class="card" style="padding:10px">${REPORTS.map(([v,l,d])=>`<button class="kpi${repTab===v?' blue':''}" style="width:100%;margin-bottom:8px;display:block;text-align:right" data-act="reptab" data-v="${v}">'''
_new='''<div><div class="card" style="padding:10px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px">${REPORTS.map(([v,l,d])=>`<button class="kpi${repTab===v?' blue':''}" style="flex:0 1 240px;min-width:180px;margin:0;display:block;text-align:right" data-act="reptab" data-v="${v}">'''
assert appjs.count(_old)==1,'MISSING reports layout'
appjs=appjs.replace(_old,_new)
# رول الجلسات المطبوع: مسافة واضحة بين كل قضية والتي تليها، وإطار أغمق حول كل قضية (17-12-2026)
_a="if(s.date!==day){day=s.date;dn=0;rows+=`<tr class=\"rday\">"
_b="if(s.date!==day){if(day)rows+='<tr class=\"rsep\"><td colspan=\"9\"></td></tr>';day=s.date;dn=0;rows+=`<tr class=\"rday\">"
assert appjs.count(_a)==1,'MISSING roll day row'
appjs=appjs.replace(_a,_b)
_a="<td colspan=\"9\">${esc(wday(day))} ${esc(day)}</td></tr>`;}"
_b="<td colspan=\"9\">${esc(wday(day))} ${esc(day)}</td></tr>`;}else rows+='<tr class=\"rsep\"><td colspan=\"9\"></td></tr>';"
assert appjs.count(_a)==1,'MISSING roll day end'
appjs=appjs.replace(_a,_b)
_a=" .rtab tr.rt td{border-top:1px solid #777}.rtab tr.rbt td{border-bottom:1px solid #777}"
_b=" .rtab tr.rt td{border-top:1.5px solid #333}.rtab tr.rbt td{border-bottom:1.5px solid #333}\n .rtab tr.rsep td,.pdoc .rtab tr.rsep td{height:3.5mm;padding:0!important;border:0!important;background:#fff!important;min-width:0}"
assert html.count(_a)==1,'MISSING roll css'
html=html.replace(_a,_b)
# رأس الصفحات بعد الأولى في كل المطبوعات: الشعار قبل «مكتب المحامية نادية الرويعي» والاسم بخط عريض أسود (17-12-2026)
import base64 as _b64, io as _io
from PIL import Image as _Img
_lg=_Img.open(os.path.join(OUT,'icons','logo.png')).convert('RGBA')
_lg=_lg.resize((round(_lg.width*110/_lg.height),110),_Img.LANCZOS)
_bf=_io.BytesIO();_lg.quantize(64,method=_Img.Quantize.FASTOCTREE).save(_bf,'PNG',optimize=True)
_lw,_lh=_lg.size
_svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="%.2fmm" height="7mm" viewBox="0 0 %d %d"><image width="%d" height="%d" xlink:href="data:image/png;base64,%s"/></svg>'%(7*_lw/_lh,_lw,_lh,_lw,_lh,_b64.b64encode(_bf.getvalue()).decode())
_logo_uri='data:image/svg+xml,'+_svg.replace('%','%25').replace('#','%23').replace('"','%27').replace('<','%3C').replace('>','%3E')
_a="const run=cfg.run?'@top-right{content:'+q('مكتب المحامية نادية الرويعي')+';font-size:8pt;color:#666;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2.5mm}"
_b="const run=cfg.run?'@top-right{content:url(\""+_logo_uri+"\") \"  \" '+q('مكتب المحامية نادية الرويعي')+';direction:rtl;text-align:right;font-size:9pt;font-weight:700;color:#000;font-family:Tahoma,Arial,sans-serif;vertical-align:bottom;padding-bottom:2mm}"
assert appjs.count(_a)==1,'MISSING running header'
appjs=appjs.replace(_a,_b)
# الهاتف (20-12-2026): لا تكبير تلقائي في الآيفون، وبطاقات وخانات بحث لا تتداخل عناوينها مع قيمها في كل الصفحات
html=html.replace('initial-scale=1,viewport-fit=cover','initial-scale=1,maximum-scale=1,viewport-fit=cover',1)
assert 'maximum-scale=1' in html,'MISSING viewport'
_MC='html body table.mc.mc.mc td:nth-child(n):not(.mempty):not(.mact):not([data-label=""]):not(:first-child:has(>.ebtn:only-child))'
_PF=('<style id="phoneFix3">@media screen and (max-width:700px){'
 # iOS zooms in when a field under 16px is tapped and stays zoomed: every field is 16px on the phone
 'input:not(#_z):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not(.dthid),select:not(#_z),textarea:not(#_z){font-size:16px!important}'
 'html,body{max-width:100%;overflow-x:clip}'
 # card rows: the value always has its own column and the row is as tall as its label (desktop column widths no longer apply)
 +_MC+'{display:flow-root!important;width:auto!important;min-width:0!important;max-width:none!important;padding-inline-start:34%!important;padding-inline-end:0!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;min-height:0!important}'
 +_MC+'::before{position:static!important;float:right;inset:auto!important;top:auto!important;width:47%!important;margin-right:-51.5%;white-space:normal;overflow-wrap:break-word}'
 +_MC+' *{max-width:100%;min-width:0}'
 +_MC+' .ksd,'+_MC+' .cn1,'+_MC+' .cn2,'+_MC+' .cn3,'+_MC+'>b,'+_MC+'>span{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:100%!important}'
 # filter boxes: every box takes its full half of the row, labels read normally
 'html body table.mc.mc thead tr.mfilter th:nth-child(n){width:auto!important;min-width:0!important;max-width:none!important;padding:0!important;white-space:normal!important}'
 'html body table.mc.mc thead tr.mfilter th:nth-child(n)::before{white-space:normal;writing-mode:horizontal-tb}'
 'html body table.mc.mc thead tr.mfilter th:nth-child(n) :is(input,select,.dtwrap,.dttxt,.cswrap){width:100%!important;min-width:0!important;max-width:100%!important}'
 '}</style>')
assert html.count('</head>')==1
html=html.replace('</head>',_PF+'</head>')
# الهاتف (20-12-2026): لا يبقى شريط الآيفون (✓ والأسهم) ظاهراً: لا تبقى أي خانة مفعّلة إلا إذا لمسها المستخدم
_FOCUS_JS=r"""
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
"""
assert appjs.count('bootAuth();\n')==1
appjs=appjs.replace('bootAuth();\n',_FOCUS_JS+'bootAuth();\n',1)
_a="LOCK.locked=false;LOCK.lastAct=Date.now();const g=document.getElementById('gateWrap');"
assert appjs.count(_a)==1,'MISSING finishLogin'
appjs=appjs.replace(_a,"try{window.dropFocus&&window.dropFocus();}catch(e){}"+_a)
_a="function lockNow(reason){if(LOCK.locked||!appStarted)return;try{"
assert appjs.count(_a)==1,'MISSING lockNow'
appjs=appjs.replace(_a,_a+"window.dropFocus&&window.dropFocus();")
# خانات البحث (20-12-2026): اقتراحات تظهر أثناء الكتابة في كل خانة بحث، من القيم المعروضة أصلاً (بلا أي طلب للخادم)
_SUG_JS=r"""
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
  const seen=new Set(),a=[],b=[];for(const p of source(inp)){const k=N(p);if(seen.has(k)||!k.includes(q)||k===q)continue;seen.add(k);(k.startsWith(q)||k.includes(' '+q)?a:b).push(p);if(a.length>=12)break;}
  items=a.concat(b).slice(0,10);hi=-1;if(!items.length){hide();return;}ensure();
  box.innerHTML=items.map((t,i)=>`<button type="button" class="sgi" data-i="${i}">${esc2(t)}</button>`).join('');box.style.display='block';place();}
 function pick(v){if(!cur||v==null)return;const inp=cur;busy=true;inp.value=v;try{inp.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}busy=false;hide();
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
"""
assert appjs.count('bootAuth();\n')==1
appjs=appjs.replace('bootAuth();\n',_SUG_JS+'bootAuth();\n',1)
_SG=('<style id="searchSuggest">.sgbox{position:absolute;z-index:90;background:var(--card,#FFFEFB);border:1px solid #D9CFBD;border-radius:12px;box-shadow:0 8px 24px rgba(60,40,10,.16);overflow:auto;-webkit-overflow-scrolling:touch;direction:rtl;padding:4px 0}'
 '.sgbox .sgi{display:block;width:100%;text-align:right;background:none;border:0;border-bottom:1px solid #F1EADC;padding:10px 14px;font:inherit;font-size:15px;font-weight:600;color:#111827;cursor:pointer;white-space:normal;line-height:1.45;border-radius:0}'
 '.sgbox .sgi:last-child{border-bottom:0}.sgbox .sgi:hover,.sgbox .sgi.on{background:#F3E7CF}'
 '@media print{.sgbox{display:none!important}}</style>')
assert html.count('</head>')==1
html=html.replace('</head>',_SG+'</head>')
# سرعة الكتابة (20-12-2026): الحرف يظهر فوراً؛ البحث والتصفية يعملان بعد توقف قصير عن الكتابة، والبحث العام يستعمل فهرساً جاهزاً
_a="if(e.target.id==='q'){renderSearch(e.target.value);clearTimeout(qTimer);qTimer=setTimeout(()=>{q=e.target.value.trim().toLowerCase();renderQueued='force';render();},700);}"
assert appjs.count(_a)==1,'MISSING q handler'
appjs=appjs.replace(_a,"if(e.target.id==='q'){const v=e.target.value;clearTimeout(window.__gsT);window.__gsT=setTimeout(()=>renderSearch(v),v.trim().length<2?0:180);clearTimeout(qTimer);if(!v.trim()&&q){qTimer=setTimeout(()=>{q='';renderQueued='force';render();},0);}}")
_a="""function globalSearch(term){
  const t=normAr(term); if(t.length<2) return null;
  const out={clients:[],cases:[],staff:[]};
  for(const c of data.clients){if(normAr([c.name,clientCode(c),c.phone,c.civilId,c.enName].join(' ')).includes(t)){out.clients.push(c);if(out.clients.length>=8)break;}}
  for(const k of data.cases){const degs=HEAR[k.code]||[];const extra=degs.map(d=>{const i=d.info||{};return [i.no,i.auto].join(' ');}).join(' ');if(normAr([k.code,k.fileNo,k.subject,k.opponent,caseClientName(k)+crTxt(k),extra].join(' ')).includes(t)){out.cases.push(k);if(out.cases.length>=10)break;}}
  for(const s of data.staff){if(normAr([staffFull(s),s.code,s.phone].join(' ')).includes(t)){out.staff.push(s);if(out.staff.length>=5)break;}}
  return out;
}"""
assert appjs.count(_a)==1,'MISSING globalSearch'
appjs=appjs.replace(_a,"""var GS_IDX=null;
function gsIdx(){const n=Date.now();if(GS_IDX&&GS_IDX.c===data.clients&&GS_IDX.k===data.cases&&GS_IDX.s===data.staff&&GS_IDX.cl===data.clients.length&&GS_IDX.kl===data.cases.length&&GS_IDX.h===HEAR&&n-GS_IDX.t<60000)return GS_IDX;
  const ix={c:data.clients,k:data.cases,s:data.staff,cl:data.clients.length,kl:data.cases.length,h:HEAR,t:n};
  ix.C=data.clients.map(c=>[c,normAr([c.name,clientCode(c),c.phone,c.civilId,c.enName].join(' '))]);
  ix.K=data.cases.map(k=>{const degs=HEAR[k.code]||[];const extra=degs.map(d=>{const i=d.info||{};return [i.no,i.auto].join(' ');}).join(' ');return [k,normAr([k.code,k.fileNo,k.subject,k.opponent,caseClientName(k)+crTxt(k),extra].join(' '))];});
  ix.S=data.staff.map(s=>[s,normAr([staffFull(s),s.code,s.phone].join(' '))]);
  GS_IDX=ix;return ix;}
function globalSearch(term){
  const t=normAr(term); if(t.length<2) return null;
  const out={clients:[],cases:[],staff:[]};const ix=gsIdx();
  for(const [c,x] of ix.C){if(x.includes(t)){out.clients.push(c);if(out.clients.length>=8)break;}}
  for(const [k,x] of ix.K){if(x.includes(t)){out.cases.push(k);if(out.cases.length>=10)break;}}
  for(const [s,x] of ix.S){if(x.includes(t)){out.staff.push(s);if(out.staff.length>=5)break;}}
  return out;
}""")
_PERF_JS=r"""
(function(){try{
 // the list under the top search applies on Enter or when leaving the field, never while typing
 const applyQ=el=>{const v=el.value.trim().toLowerCase();if(v===q)return;q=v;renderQueued='force';render();};
 document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='q'&&e.key==='Enter'&&!e.isComposing){applyQ(e.target);}});
 document.addEventListener('change',e=>{if(e.target&&e.target.id==='q')applyQ(e.target);});
 document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='q')GS_IDX=null;});
 // table filters: the letter shows at once, the table is filtered after a short pause in typing
 const FSEL='input.sf,input.cf,input.kf,input.tkf,input.dnf[type=text],#finClientQ,#pickQ,#pickC,#auditQ';
 window.addEventListener('input',e=>{const t=e.target;if(e.__deb||!t||!t.matches||!t.matches(FSEL))return;e.stopImmediatePropagation();clearTimeout(t.__dt);
  t.__dt=setTimeout(()=>{if(!t.isConnected)return;const ev=new Event('input',{bubbles:true});ev.__deb=true;t.dispatchEvent(ev);},!t.value?0:(t.id==='pickQ'||t.id==='pickC')?150:t.id==='auditQ'?200:230);},true);
}catch(e){}})();
"""
assert appjs.count('bootAuth();\n')==1
appjs=appjs.replace('bootAuth();\n',_PERF_JS+'bootAuth();\n',1)
_a="inp.value=v;try{inp.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}"
assert appjs.count(_a)==1,'MISSING sug pick'
appjs=appjs.replace(_a,"inp.value=v;try{const ev=new Event('input',{bubbles:true});ev.__deb=true;inp.dispatchEvent(ev);}catch(e){}")
# خانة اختيار الموكل في النماذج: الحرف يظهر فوراً، والقائمة تتحدث بعد توقف قصير، والأسماء مجهزة مسبقاً (20-12-2026)
_a="items=[...sel.options].filter(o=>o.value&&(!q||srchNorm(o.text).includes(q))).slice(0,60);"
assert appjs.count(_a)==1,'MISSING cs paint'
appjs=appjs.replace(_a,"items=[...sel.options].filter(o=>o.value&&(!q||(o.__n||(o.__n=srchNorm(o.text))).includes(q))).slice(0,60);")
_a="inp.addEventListener('input',()=>{hi=-1;paint();});"
assert appjs.count(_a)==1,'MISSING cs input'
appjs=appjs.replace(_a,"let _pt=0;inp.addEventListener('input',()=>{hi=-1;clearTimeout(_pt);_pt=setTimeout(paint,inp.value.trim()?120:0);});")
# قائمة «هل تود الطعن»: تبقى الأحكام فيها ما دام ميعاد الطعن قائماً حسب مدد الإعدادات، لا 30 يوماً ثابتة (20-12-2026)
_a="if(last.verdict&&k.status==='متداولة'&&(last.verdict.date||'')>=dayStr(-30)) appeal.push({k,d:last,v:last.verdict});"
assert appjs.count(_a)==1,'MISSING appeal filter'
appjs=appjs.replace(_a,"if(last.verdict&&k.status==='متداولة'&&((last.verdict.date||'')>=dayStr(-30)||(()=>{const a=appealInfo(last);return !!(a&&a.left>=0);})())) appeal.push({k,d:last,v:last.verdict});")
_a="'f-appeal':'أحكام صدرت خلال آخر 30 يوماً في قضايا ما زالت «متداولة» — قرّر الطعن أو أنهِ القضية'"
assert appjs.count(_a)==1,'MISSING appeal tip'
appjs=appjs.replace(_a,"'f-appeal':'أحكام في قضايا ما زالت «متداولة» لم ينتهِ ميعاد الطعن فيها، أو صدرت خلال آخر 30 يوماً — قرّر الطعن أو أنهِ القضية'")
# البند 12 (20-12-2026): توحيد عرض وقت الجلسة وحفظه بصيغة واحدة 09:00 AM (القيم الغامضة مثل 9:1 تبقى كما هي)
_FT="const fmtTime=t=>{const v=String(t||'').trim();const m=v.match(/^(\\d{1,2}):(\\d{2})\\s*([AaPp])\\.?\\s*[Mm]\\.?$/);if(!m)return v;const h=Number(m[1]);if(h<1||h>12)return v;return String(h).padStart(2,'0')+':'+m[2]+' '+m[3].toUpperCase()+'M';};\n"
_a="const sesKey=s=>"
assert appjs.count(_a)==1,'MISSING sesKey'
appjs=appjs.replace(_a,_FT+_a,1)
import re as _re2
appjs,_n1=_re2.subn(r"esc\(((?:[a-z]\.)*[a-z])\.time(\|\|'')?\)",lambda m:"esc(fmtTime("+m.group(1)+".time))",appjs)
appjs,_n2=_re2.subn(r"time:v\.time\b",r"time:fmtTime(v.time)",appjs)
assert _n1>=20 and _n2>=3,('time',_n1,_n2)
for _x,_y in [("${r.x.s.time||''}","${fmtTime(r.x.s.time)}"),("' الساعة '+s.time)","' الساعة '+fmtTime(s.time))"),("x.s.date,x.s.time,","x.s.date,fmtTime(x.s.time),")]:
    assert appjs.count(_x)==1,('MISSING time',_x)
    appjs=appjs.replace(_x,_y)
# ===== بنود المراجعة 22-26 (20-12-2026) =====
def _r1(a,b):
    global appjs
    assert appjs.count(a)==1,('MISSING',a[:90],appjs.count(a))
    appjs=appjs.replace(a,b,1)
# 22: بطاقة وقائمة واحدة للطعون، مرتبة حسب آخر موعد، وتصبح حمراء إذا كان فيها ما ينتهي خلال 7 أيام
_r1("""    ${kpi('blue',H.appeal.length,'أحكام صدرت: هل تود الطعن؟','f-appeal')}
    ${kpi('red',deadlines().filter(x=>!x.ours&&x.a.left<=7).length,'طعون تنتهي مواعيدها خلال 7 أيام','f-appeal')}
""","""    ${(()=>{const u=deadlines().filter(x=>!x.ours&&x.a.left<=7).length;return kpi(u?'red':'blue',H.appeal.length,'الطعون'+(u?' — '+u+' تنتهي خلال 7 أيام':''),'f-appeal');})()}
""")
_r1("if(homeFollow==='appeal') follow=H.appeal.map(","if(homeFollow==='appeal') follow=H.appeal.slice().sort((a,b)=>{const x=appealInfo(a.d),y=appealInfo(b.d);const xa=x&&x.left>=0,ya=y&&y.left>=0;if(xa&&ya)return x.due.localeCompare(y.due);if(xa!==ya)return xa?-1:1;return (b.v.date||'').localeCompare(a.v.date||'');}).map(")
_r1("'f-appeal':'أحكام في قضايا ما زالت «متداولة» لم ينتهِ ميعاد الطعن فيها، أو صدرت خلال آخر 30 يوماً — قرّر الطعن أو أنهِ القضية'","'f-appeal':'كل الأحكام في القضايا «المتداولة» التي لم ينتهِ ميعاد الطعن فيها (أو صدرت خلال آخر 30 يوماً)، مرتبة حسب آخر موعد. تكون البطاقة حمراء إذا كان فيها حكم ضدنا ينتهي ميعاده خلال 7 أيام'")
# 24: وقت الجلسة يُختار من قائمة (07:30 إلى 02:00 م كل ربع ساعة)، والقيمة القديمة غير الموجودة في القائمة تبقى أول خيار
_TS="function timeSel(cur){cur=fmtTime(cur||'09:00 AM');const L=[];for(let m=450;m<=840;m+=15){const h=Math.floor(m/60),mi=m%60,h12=((h+11)%12)+1;L.push(String(h12).padStart(2,'0')+':'+String(mi).padStart(2,'0')+' '+(h<12?'AM':'PM'));}if(!L.includes(cur))L.unshift(cur);return `<select name=\"time\">${L.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('')}</select>`;}\n"
_r1("const sesKey=s=>",_TS+"const sesKey=s=>")
_r1('<label>الوقت<input name="time" value="09:00 AM"></label>','<label>الوقت${timeSel(\'09:00 AM\')}</label>')
_r1('<label>الوقت<input name="time" value="${esc(s.time||\'09:00 AM\')}"></label>','<label>الوقت${timeSel(s.time||\'09:00 AM\')}</label>')
_r1('<label>الوقت<input name="time" value="${esc(fmtTime(s.time))}"></label>','<label>الوقت${timeSel(s.time)}</label>')
# 25: رقم القضية في خانتين (الرقم / السنة). الأرقام القديمة بصيغة أخرى تبقى كما هي في خانة واحدة
_NF="function noField(no){no=String(no||'').trim();const m=no.match(/^(\\d+)-((?:19|20)\\d\\d)$/);const cy=Number(today().slice(0,4));if(!no||m)return `<label>رقم القضية<input name=\"d_no_n\" inputmode=\"numeric\" pattern=\"[0-9]*\" value=\"${esc(m?m[1]:'')}\"></label><label>سنة القضية<input name=\"d_no_y\" type=\"number\" inputmode=\"numeric\" min=\"1990\" max=\"${cy+1}\" value=\"${esc(m?m[2]:String(cy))}\"></label>`;return `<label>رقم القضية (صيغة قديمة)<input name=\"d_no\" value=\"${esc(no)}\"></label>`;}\n"
_r1("function degFromForm(v){",_NF+"function degFromForm(v){")
_r1('<label>رقم القضية<input name="d_no" value="${esc(i.no||\'\')}"></label>','${noField(i.no)}')
_r1("  const v=Object.fromEntries(new FormData(f).entries());\n","  const v=Object.fromEntries(new FormData(f).entries());\n  if('d_no_n' in v){const n=String(v.d_no_n||'').replace(/\\D/g,''),y=String(v.d_no_y||'').trim();if(n){const cy=Number(today().slice(0,4));if(!/^\\d{4}$/.test(y)||Number(y)<1990||Number(y)>cy+1){flash('اكتب سنة القضية بأربعة أرقام من 1990 إلى '+(cy+1),true);return;}v.d_no=n+'-'+y;}else v.d_no='';delete v.d_no_n;delete v.d_no_y;}\n")
# 26: نموذج الموكل: الأساسيات ظاهرة، والباقي تحت «المزيد»
_r1("""      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('civilId','الرقم المدني (يُفضّل إدخاله)')}${sel('title','اللقب',TITLES)}</div>
      <h3>الاسم باللغة العربية</h3><div class="grid2">${inp('fn1','الاسم الأول','text','ind')}${inp('fn2','الاسم الثاني')}${inp('fn3','الاسم الثالث')}${inp('fn4','الاسم الرابع')}${inp('fam','اسم العائلة','text','ind')}</div>
      <h3>الاسم باللغة الإنجليزية</h3><div class="grid2">${inp('en1','First name')}${inp('en2','Second name')}${inp('en3','Third name')}${inp('en4','Fourth name')}${inp('enFam','Family name')}</div>
     </div>
     <div class="kp" data-k="co">
      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('coName','الاسم باللغة العربية','text','co')}${inp('enName','الاسم باللغة الإنجليزية')}${inp('cr','رقم السجل التجاري')}</div>
     </div>
     <h3>بيانات الاتصال</h3><div class="grid2">${inp('phone','الهاتف','tel','ind')}${inp('email','البريد الإلكتروني','email')}</div>
     <details style="margin-top:12px"${c.gov||c.area||c.block?' open':''}><summary style="cursor:pointer;color:var(--navy)">للاطلاع على معلومات أخرى</summary>
      <div class="grid2" style="margin-top:10px">""","""      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('civilId','الرقم المدني (يُفضّل إدخاله)')}</div>
      <h3>الاسم</h3><div class="grid2">${inp('fn1','الاسم الأول','text','ind')}${inp('fn2','الاسم الثاني')}${inp('fn3','الاسم الثالث')}${inp('fn4','الاسم الرابع')}${inp('fam','اسم العائلة','text','ind')}</div>
     </div>
     <div class="kp" data-k="co">
      <div class="grid2"><label># الموكل<input value="${esc(code)}" disabled></label>${inp('coName','الاسم باللغة العربية','text','co')}</div>
     </div>
     <div class="grid2">${inp('phone','الهاتف','tel','ind')}</div>
     <details style="margin-top:12px"${c.gov||c.area||c.block||c.title||c.en1||c.enFam||c.enName||c.cr||c.email||c.street||c.homePhone||c.notes?' open':''}><summary style="cursor:pointer;color:var(--navy)">المزيد: اللقب، الاسم بالإنجليزية، البريد، العنوان، الملاحظات</summary>
      <div class="kp" data-k="ind"><div class="grid2" style="margin-top:10px">${sel('title','اللقب',TITLES)}</div><h3>الاسم باللغة الإنجليزية</h3><div class="grid2">${inp('en1','First name')}${inp('en2','Second name')}${inp('en3','Third name')}${inp('en4','Fourth name')}${inp('enFam','Family name')}</div></div>
      <div class="kp" data-k="co"><div class="grid2" style="margin-top:10px">${inp('enName','الاسم باللغة الإنجليزية')}${inp('cr','رقم السجل التجاري')}</div></div>
      <div class="grid2" style="margin-top:10px">${inp('email','البريد الإلكتروني','email')}""")
# 23: تحميل درجات القضايا المنتهية عند الحاجة فقط
_LZ=r"""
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
"""
assert appjs.count('bootAuth();\n')==1
appjs=appjs.replace('bootAuth();\n',_LZ+'bootAuth();\n',1)
# قائمة الطعون تشمل كل القضايا غير المنتهية، والدرجة المنتهية التي لم يُسجَّل حكمها (يُحسب الميعاد من تاريخ انتهائها) (20-12-2026)
_EV="function effVerdictDeg(d){if(!d)return d;if(d.verdict&&d.verdict.date)return d;const i=d.info||{};if(!d.verdict&&i.end&&(i.status==='منتهية'))return Object.assign({},d,{verdict:{date:i.end,result:'',text:'انتهت الدرجة ولم يُسجَّل الحكم في التطبيق',missing:true}});return d;}\n"
_r1("function deadlines(){",_EV+"function deadlines(){")
_r1("for(const code in HEAR){const degs=HEAR[code];const k=caseOfCode(code);if(!k||k.status!=='متداولة')continue;const last=degs[degs.length-1];const a=appealInfo(last);",
    "for(const code in HEAR){const degs=HEAR[code];const k=caseOfCode(code);if(!k||k.status==='منتهية')continue;const last=effVerdictDeg(degs[degs.length-1]);const a=appealInfo(last);")
_r1("if(last.verdict&&k.status==='متداولة'&&((last.verdict.date||'')>=dayStr(-30)||(()=>{const a=appealInfo(last);return !!(a&&a.left>=0);})())) appeal.push({k,d:last,v:last.verdict});",
    "{const ld=effVerdictDeg(last);if(ld.verdict&&k.status!=='منتهية'&&((ld.verdict.date||'')>=dayStr(-30)||(()=>{const a=appealInfo(ld);return !!(a&&a.left>=0);})())) appeal.push({k,d:ld,v:ld.verdict});}")
# 20-12-2026: رقم القضية يُعرض دائماً «الرقم - السنة»: الرقم على اليمين والسنة على اليسار، في كل الصفحات والنوافذ والطباعة
# (عرض فقط، لا يغيّر البيانات). الصيغ القديمة: 4281-2026 و 4281/2026 و 2026-4281 (السنة أولاً) تُعرض كلها 4281 - 2026
_CNO=r"""function cnoParse(v){const s=String(v==null?'':v).trim();const m=s.match(/^(\d+)\s*[-\/]\s*(\d+)$/);if(!m)return null;const isY=x=>x.length===4&&+x>=1990&&+x<=2100;let n=m[1],y=m[2];if(isY(n)&&!isY(y)){n=m[2];y=m[1];}else if(!isY(y))return null;return {n,y};}
function cnoT(v){const p=cnoParse(v);return p?'\u200F'+p.n+' - '+p.y:String(v==null?'':v);}
function cnoH(v){const p=cnoParse(v);return p?'<span class="cno" dir="rtl">'+p.n+' - '+p.y+'</span>':esc(v==null?'':v);}
"""
_r1("function noField(no){",_CNO+"function noField(no){")
_r1("function noField(no){no=String(no||'').trim();const m=no.match(/^(\d+)-((?:19|20)\d\d)$/);",
    "function noField(no){no=String(no||'').trim();const _p=cnoParse(no);const m=_p?[no,_p.n,_p.y]:null;")
for _a,_b,_n in [("${esc(n.i.no||'')}","${cnoH(n.i.no)}",4),("${esc(r.i.no||'')}","${cnoH(r.i.no)}",1),("${esc(i.no||'')}","${cnoH(i.no)}",3),
    ("${esc(info.no||'')}","${cnoH(info.no)}",1),("${i.no?esc(i.no):","${i.no?cnoH(i.no):",2),("${i.no?` — رقم ${esc(i.no)}`:''}","${i.no?` — رقم ${cnoH(i.no)}`:''}",1),
    ("رقم ${i.no||''} — آلي","رقم ${cnoT(i.no)} — آلي",1),("${i.no?(' — رقم القضية '+i.no):''}","${i.no?(' — رقم القضية '+cnoT(i.no)):''}",1),
    ("i.level||'',i.no||'',i.auto||''","i.level||'',cnoT(i.no),i.auto||''",1),("(d.info||{}).no||'',","cnoT((d.info||{}).no),",1)]:
    assert appjs.count(_a)==_n,('CNO',_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b)

# 20-12-2026: اسم الموكل/الخصم في جداول الإجراءات كان سطره الأول لا يلتف (nowrap)، فإذا ضاق العمود أو صُغِّر الجدول ليتسع للشاشة
# خرج الاسم الطويل فوق عمود «الإجراء». الآن يلتف الاسم، وتبقى الصفة (مدعي/متهم...) كتلة واحدة لا تنقسم
_TCLW="<style>.ttab td.tcl>div:first-child,.dtab td.tcl>div:first-child,.tcl>div:first-child{white-space:normal!important}.trole{white-space:nowrap}.ttab td.tcl,.dtab td.tcl{overflow-wrap:break-word}</style>"
assert html.count('</head>')==1
html=html.replace('</head>',_TCLW+'</head>',1)

# 20-12-2026: جدول الإجراءات — خانات صغيرة بقدر محتواها، أسطر لا تنكسر، وخانتا الموكل والإجراء أعرض
_TTW=("<style>@media screen and (min-width:701px){"
 "table.ttab thead tr:nth-child(2) select{width:100%!important;max-width:none!important}table.ttab thead tr:nth-child(2) select[data-k=pri]{min-width:64px!important;width:64px!important;padding-left:18px!important;padding-right:4px!important;font-size:12px!important;background-position:left 4px center!important}"
 "table.ttab thead tr:nth-child(2) .dtwrap{width:96px!important;min-width:96px!important;max-width:96px!important}table.ttab thead tr:nth-child(2) .dtwrap .dttxt{width:100%!important;min-width:0!important}table.ttab thead tr:nth-child(2) input.tkf[data-k=title]{width:100%!important}"
 "table.ttab td,table.ttab th{white-space:nowrap!important;padding-left:5px!important;padding-right:5px!important}"
 "table.ttab td.tcl{min-width:225px!important;max-width:none!important}table.ttab td.tcl>div:first-child{white-space:nowrap!important;font-weight:700}"
 "table.ttab td.tcl>div.muted{white-space:normal!important;max-width:280px;font-size:12.5px}"
 "table.ttab td.ttl{min-width:215px!important;max-width:320px!important;white-space:normal!important}"
 "table.ttab td.tcno .cn1,table.ttab td.tcno .cn2,table.dtab td.tcno .cn1,table.dtab td.tcno .cn2{white-space:nowrap!important;font-weight:700}table.ttab td.tcno .cn2,table.dtab td.tcno .cn2{font-size:12.5px}table.ttab td.tcno .cn3,table.dtab td.tcno .cn3{white-space:nowrap!important;font-size:11.5px;line-height:1.45}table.ttab td.tcno{min-width:125px!important}"
 "table.ttab td.trep{white-space:normal!important;min-width:110px!important;max-width:170px!important}"
 "table.ttab td.tst select{width:auto!important;max-width:none!important;min-width:0!important}table.ttab td.tst{min-width:0!important;width:1%;max-width:none!important}table.ttab td.tst .tack{display:block;font-size:11px;white-space:nowrap!important;max-width:none;line-height:1.45;margin-top:3px}table.ttab td.tst .tack .tk{display:block}"
 "table.ttab th{white-space:normal!important}"
 "table.ttab td.tno{text-align:center!important;width:1%}table.ttab td.tno .tnum{display:block;font-weight:800;margin-bottom:4px}table.ttab td.tno .ebtn{display:inline-block;margin:0!important}"
 "table.ttab,table.dtab{font-size:14.5px!important;line-height:1.55}table.ttab tbody td,table.dtab tbody td{padding-top:9px!important;padding-bottom:9px!important}"
 "table.ttab td.tcl>div.muted,table.dtab td.tcl>div.muted{font-size:13.5px!important}table.ttab .trole,table.dtab .trole{font-size:13px!important}"
 "table.ttab td.tcno .cn2,table.dtab td.tcno .cn2{font-size:13.5px!important}table.ttab td.tcno .cn3,table.dtab td.tcno .cn3{font-size:12.5px!important}"
 "table.ttab td.tst .tack{font-size:12px!important}table.ttab td.tst select{font-size:14px!important}table.ttab thead th{font-size:13.5px}"
 "}</style>")
html=html.replace('</head>',_TTW+'</head>',1)

_TKS="<style>.tack .tk{display:block!important;white-space:nowrap!important}.tack .tkd{direction:ltr;text-align:right;unicode-bidi:isolate}td.tst select,td.tst>.tag{display:block;margin-bottom:2px}</style>"
html=html.replace('</head>',_TKS+'</head>',1)

# البند 8 (20-12-2026): كل طبقات التنسيق تُدمج في ورقة واحدة #appCss بنفس الترتيب، وتُحذف القواعد التي تلغيها قاعدة لاحقة
# مطابقة دائماً (نفس المحدِّد ونفس @media ونفس الخاصية). لا تغيير في الشكل. التفاصيل في source/cssmerge.py
import sys as _sys
_sys.dont_write_bytecode=True
_sys.path.insert(0,HERE)
import cssmerge as _cm
html,_css_removed,_css_a,_css_b,_=_cm.merge_html(html)
print('css merged: removed',_css_removed,'declarations',_css_a,'->',_css_b)
# حالة الإجراء: سطر التأكيد في ثلاثة أسطر (الحالة، ثم التاريخ، ثم الوقت)
_a="if(t.ackStaff===t.staffId)return `<small class=\"tack ok\">✅ ${t.ackSelf?'أوكله لنفسه':'بدأ العمل'} ${esc(fmtAt(t.ackAt||''))}</small>`;"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"if(t.ackStaff===t.staffId)return `<small class=\"tack ok\"><span class=\"tk\">✅ ${t.ackSelf?'أوكله لنفسه':'بدأ العمل'}</span>${tackDT(t.ackAt)}</small>`;")
_a="if(t.seenStaff===t.staffId)return `<small class=\"tack seen${late?' late':''}\">👁 اطلع ${esc(fmtAt(t.seenAt||''))} ولم يؤكد بدء العمل</small>`;"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"if(t.seenStaff===t.staffId)return `<small class=\"tack seen${late?' late':''}\"><span class=\"tk\">👁 اطلع ولم يؤكد</span>${tackDT(t.seenAt)}</small>`;")
_a="function tackState(t){"
appjs=appjs.replace(_a,"function tackDT(at){const v=String(fmtAt(at||'')).trim();if(!v)return '';const i=v.lastIndexOf(' ');return i>0?`<span class=\"tk tkd\">${esc(v.slice(0,i))}</span><span class=\"tk tkd\">${esc(v.slice(i+1))}</span>`:`<span class=\"tk tkd\">${esc(v)}</span>`;}\n"+_a,1)

# رقم القضية في جداول الإجراءات: ثلاثة أسطر (الرقم، الآلي، المحكمة)
assert appjs.count("<td>${taskCaseNo(k)}</td>")==2
appjs=appjs.replace("<td>${taskCaseNo(k)}</td>","<td class=\"tcno\">${k?caseNo3(k):'<span class=\"muted\">—</span>'}</td>")

# «هل تود الطعن» تصبح «الطعون» في تبويب متابعة الأعمال غير المنجزة (21-12-2026)
assert appjs.count("['appeal','هل تود الطعن']")==1
appjs=appjs.replace("['appeal','هل تود الطعن']","['appeal','الطعون']")
assert 'تود الطعن' not in appjs

# اسم الحاضر يُعرض بصيغة واحدة من قائمة الأفراد في كل الجداول والتصدير (21-12-2026)
for _a,_b,_n in [("${esc(x.s.who)}","${esc(whoLabel(x.s))}",2),("${esc(s.who)}","${esc(whoLabel(s))}",1),
                 ("x.s.type,x.s.who,x.s.decision","x.s.type,whoLabel(x.s),x.s.decision",1),
                 ("s.date,s.type,s.who,s.decision","s.date,s.type,whoLabel(s),s.decision",1),
                 ("${esc(r.x.s.who||'')}","${esc(whoLabel(r.x.s))}",1)]:
    assert appjs.count(_a)==_n,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b)


# كل بحث جديد أو انتقال جديد يبدأ بجداول نظيفة بلا فلاتر خانات قديمة (21-12-2026)
# المشكلة: البحث عن موكل ثم «قضايا الموكل» كان يُبقي ما كُتب سابقاً في خانات الجدول (مثل «الموكل / الخصم») فتظهر «لا توجد سجلات».
# تُمسح فلاتر كل الجداول (القضايا، الموكلين، الأفراد، الإجراءات، المنجزة، محاسبة الموكلين، سجل الحركات) عند:
# الانتقال من القائمة العلوية أو السفلية، بحث جديد بالمربع العلوي (Enter)، اختيار نتيجة من قائمة البحث،
# فتح «قضايا الموكل» أو إضافة قضية له، وفتح رابط إشعار. لا تُمسح أثناء العمل داخل الصفحة نفسها،
# وزر «إغلاق» (الرجوع) يعيد الصفحة السابقة بفلاترها كما كانت.
_CLR=("function clearTableFilters(){[caseFilter,clientFilter,staffFilter,taskFilter,doneFilter].forEach(o=>{for(const k in o)o[k]='';});finClientFilter='';auditFilter='';auditUser='';auditDay='';}\n"
 "function snapFilters(){return {c:Object.assign({},caseFilter),cl:Object.assign({},clientFilter),s:Object.assign({},staffFilter),t:Object.assign({},taskFilter),d:Object.assign({},doneFilter),f:finClientFilter,a:auditFilter,au:auditUser,ad:auditDay,q,qv:(document.getElementById('q')||{}).value||''};}\n"
 "function restoreFilters(x){if(!x)return;clearTableFilters();Object.assign(caseFilter,x.c);Object.assign(clientFilter,x.cl);Object.assign(staffFilter,x.s);Object.assign(taskFilter,x.t);Object.assign(doneFilter,x.d);finClientFilter=x.f||'';auditFilter=x.a||'';auditUser=x.au||'';auditDay=x.ad||'';q=x.q||'';const i=document.getElementById('q');if(i)i.value=x.qv||'';}\n"
 "function clearTopSearch(){q='';const i=document.getElementById('q');if(i)i.value='';const b=document.getElementById('gsr');if(b)b.style.display='none';}\n"
 # اختيار نتيجة من قائمة البحث العلوية: البحث أدى غرضه، فتبدأ الصفحة نظيفة
 "document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('#gsr .gs-i');if(!b)return;clearTableFilters();clearTopSearch();setTimeout(()=>{renderQueued='force';render();},0);},true);\n")
_a="let BACK=null;\n"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,_CLR+_a,1)
for _a,_b in [
 ("if(t.dataset.tab){tab=t.dataset.tab;if(tab==='cases')caseClient='';","if(t.dataset.tab){tab=t.dataset.tab;if(tab==='cases')caseClient='';clearTableFilters();"),
 ("if(a==='showcases'){saveBack();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';","if(a==='showcases'){saveBack();clearTableFilters();clearTopSearch();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';"),
 ("if(a==='addcasefor'){saveBack();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';","if(a==='addcasefor'){saveBack();clearTableFilters();clearTopSearch();$('#overlay').classList.remove('show');caseClient=t.dataset.id;tab='cases';"),
 ("  BACK={tab,caseClient,scroll:window.scrollY,frag,pscroll:ov?ov.scrollTop:0};}","  BACK={tab,caseClient,scroll:window.scrollY,frag,pscroll:ov?ov.scrollTop:0,flt:snapFilters()};}"),
 ("  tab=b.tab;caseClient=b.caseClient;renderQueued='force';render();","  tab=b.tab;caseClient=b.caseClient;restoreFilters(b.flt);renderQueued='force';render();"),
 ("const applyQ=el=>{const v=el.value.trim().toLowerCase();if(v===q)return;q=v;renderQueued='force';render();};","const applyQ=el=>{const v=el.value.trim().toLowerCase();if(v===q)return;q=v;clearTableFilters();renderQueued='force';render();};"),
 ("  WELCOME=false;const w=document.getElementById('welcome');if(w)w.remove();\n  if(q.get('case'))","  WELCOME=false;const w=document.getElementById('welcome');if(w)w.remove();clearTableFilters();\n  if(q.get('case'))"),
]:
    assert appjs.count(_a)==1,_a
    appjs=appjs.replace(_a,_b,1)

# عند انتهاء آخر درجة بحكم: سؤال «هل تريد إغلاق القضية؟» بدل بقائها «متداولة» (21-12-2026)
_a="if(await saveDeg(code,n,{verdict:{date:v.date,result:v.result,text:v.text},info})){flash('تم حفظ الحكم');setTimeout(()=>showHear(code,n),400);}};"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"if(await saveDeg(code,n,{verdict:{date:v.date,result:v.result,text:v.text},info})){flash('تم حفظ الحكم');setTimeout(()=>showHear(code,n),400);if(info.status==='منتهية')askCloseCase(code);}};")
_a="if(await saveDeg(code,n,{info:degFromForm(v)})){flash('تم حفظ الدرجة');setTimeout(()=>showHear(code,n),400);}};"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"if(await saveDeg(code,n,{info:degFromForm(v)})){flash('تم حفظ الدرجة');setTimeout(()=>showHear(code,n),400);askCloseCase(code);}};")
_a="function staleOld(){"
assert appjs.count(_a)==1
appjs=appjs.replace(_a,"""async function askCloseCase(code){await sleep(700);if(ro())return;const k=caseOfCode(code);if(!k||k.status!=='متداولة')return;const ds=HEAR[code]||[];if(!ds.length||!ds.every(d=>(d.info||{}).status==='منتهية'))return;const last=ds[ds.length-1];if(!last.verdict||!last.verdict.date)return;
 const a=appealInfo(last);const note=a&&a.left>=0?'\\n\\nميعاد '+a.kind+' ينتهي '+a.due+'، والقضية المنتهية لا تظهر في قائمة «الطعون».':'';
 if(!confirm('انتهت كل درجات القضية '+code+' بحكم. هل تريد إغلاق القضية؟ (تصبح حالتها «منتهية»)'+note))return;
 if(await saveCase(k,cur=>{if(cur.status!=='متداولة')return cur;cur.status='منتهية';if(!cur.end)cur.end=last.verdict.date;return cur;}))flash('أُغلقت القضية '+code);}
function staleOld(){""")


# خانة «متابعة جلسات استئناف وتمييز» في الرئيسية (21-12-2026): بجوار «إجراءات وإنجازات الموظفين» أسفل اليسار،
# فتصبح الرئيسية أربعة أقسام (2×2، وتتراص عمودياً على الجوال). تعرض كل درجة استئناف أو تمييز غير منتهية
# (بلا حكم) في قضية غير منتهية: الأقرب جلسة أولاً، ثم التي بلا جلسة قادمة. للعرض فقط، لا تغيير في البيانات.
_AP_JS=r"""let homeAp='all';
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
  return `<div class="item"><div><b>${esc(caseClientName(x.k))}${crTag(x.k,x.d)}</b><span class="subj">${esc(x.k.subject)}</span><small><span class="tag">${x.kind}</span> ${esc(i.type||'')} — رقم ${i.no?cnoH(i.no):'<span class="muted">بلا رقم</span>'} — آلي ${i.auto?autoLink(i.auto):'<span class="muted">غير مسجل</span>'}</small>${nx?'':(()=>{const c=apCirc(i);return `<br><small>تاريخ الرفع: ${x.filed?esc(x.filed):'<span class="muted">غير مسجل</span>'} — ${c?'الدائرة '+esc(c):'<span style="color:var(--red)">لم تُحدد الدائرة</span>'}</small>`;})()}${x.last&&x.last.decision?`<br><small class="muted">آخر قرار: ${esc(x.last.decision)}</small>`:''}</div><div style="text-align:left"><button class="sec" data-act="hear" data-code="${esc(x.k.code)}">${esc(x.k.code)}</button><br>${nx?`<small>${nx.date===t0?'<span class="tag">اليوم</span> ':''}${esc(nx.date)}${nx.time?' '+esc(fmtTime(nx.time)):''}</small>`:`<small style="color:var(--red)">بلا جلسة بعد</small>${x.filed?`<br><small>منذ ${Math.max(0,Math.round((Date.parse(t0)-Date.parse(x.filed))/86400000))} يوم</small>`:''}${x.last?`<br><small>آخر جلسة ${esc(x.last.date)}</small>`:''}`}</div></div>`;}).join('')||'<div class="empty">لا توجد سجلات</div>';
 return `<div class="card homeApCard"><h2>متابعة جلسات استئناف وتمييز (${n.all})</h2>${seg('ap',homeAp,[['all','الكل'],['app','استئناف ('+n.app+')'],['cass','تمييز ('+n.cass+')'],['none','بلا جلسة قادمة ('+n.none+')']])}<div class="scroll">${rows}</div></div>`;}
"""
for _a,_b in [
 ("let homeDay='today', homeFollow='unrolled', homeTasks='open';\n","let homeDay='today', homeFollow='unrolled', homeTasks='open';\n"+_AP_JS),
 ("if(k==='tasks')homeTasks=v;","if(k==='tasks')homeTasks=v;if(k==='ap')homeAp=v;"),
 ('<div class="card homeTasksCard">','<div class="cols homeBottom"><div class="card homeTasksCard">'),
 ('<div class="scroll">${taskList}</div></div>`;','<div class="scroll">${taskList}</div></div>${apFollowCard(seg)}</div>`;'),
]:
    assert appjs.count(_a)==1,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)

# مربع «متابعة استئناف وتمييز» في وسط صف الأرقام أعلى الرئيسية، بعد «الطعون» (21-12-2026).
# الرقم الكبير = كل درجات الخانة، والنص يذكر ما ليس له جلسة قادمة. الضغط يفتح الخانة على «الكل».
_K_AP="${(()=>{const L=apFollowData();const n0=L.filter(x=>!x.next).length;return kpi('blue',L.length,'متابعة استئناف وتمييز'+(n0?' — '+n0+' بلا جلسة قادمة':''),'k-ap');})()}"
for _a,_b in [
 ("'f-appeal');})()}\n","'f-appeal');})()}\n    "+_K_AP+"\n"),
 ("'t-open':'إجراءات حالتها ليست «منجز»'}","'t-open':'إجراءات حالتها ليست «منجز»','k-ap':'درجات الاستئناف والتمييز غير المنتهية (بلا حكم) في القضايا غير المنتهية، ومنها ما ليس له جلسة قادمة'}"),
 ("  if(a&&a.startsWith('f-')){","  if(a==='k-ap'){homeAp='all';renderQueued='force';render();homeJump('homeApCard');return;}\n  if(a&&a.startsWith('f-')){"),
]:
    assert appjs.count(_a)==1,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)
# خمسة مربعات تتسع في صف واحد على الشاشة العريضة
html=html.replace('</head>','<style>@media(min-width:821px){.kpis{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}}</style></head>',1)


# حذف ذاتي محدود بساعتين (21-12-2026): الحساب المُعلَّم في profiles.self_delete_2h (أحمد أبونار) يرى زر «حذف»
# بجوار الجلسة أو القرار أو الحكم الذي أضافه هو، خلال ساعتين من إضافته فقط، ثم يختفي الزر.
# من أضاف ومتى يُختمان في الخادم (cby/cat للجلسة، decBy/decAt للقرار، vby/vat للحكم)، والقاعدة ترفض أي حذف خارج ذلك
# (supabase/self_delete_2h.sql). المالك والمدير كما هما.
_SD_JS=r"""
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
"""
for _a,_b in [
 ("${ro()||!isAdmin?'':`<button class=\"del\" data-act=\"sesdel\"","${ro()||!isAdmin?sdSesBtn(code,d,s):`<button class=\"del\" data-act=\"sesdel\""),
 ('${esc(d.verdict.text)}</div>`','${esc(d.verdict.text)}${sdVerdBtn(code,d)}</div>`'),
 ("ACT_H.hear=t=>showHear(","\n"+_SD_JS+"\nACT_H.hear=t=>showHear("),
 # ختم مؤقت في الجهاز ليظهر الزر فوراً؛ الخادم يضع الوقت الصحيح ويُرجعه مع المزامنة
 ("{verdict:{date:v.date,result:v.result,text:v.text},info}","{verdict:sdVStamp(d,{date:v.date,result:v.result,text:v.text}),info}"),
 ("if(ix>=0){arr[ix].decision=v.decision;arr[ix].decBy=myId||'';}","if(ix>=0){const _od=String(arr[ix].decision||'').trim();arr[ix].decision=v.decision;arr[ix].decBy=myId||'';if(!_od)arr[ix].decAt=kwNow();else delete arr[ix].decAt;}"),
]:
    assert appjs.count(_a)==1,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)
assert appjs.count("cby:myId||'',sid:uid()")==2
appjs=appjs.replace("cby:myId||'',sid:uid()","cby:myId||'',cat:kwNow(),sid:uid()")
for _a,_b in [
 ("ACT_H.hear=t=>showHear(","ACT_H.hear=t=>showHear("),
]:
    assert appjs.count(_a)==1,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)

_WF_JS = r"""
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
  return srchNorm(t).includes(nq);});
 list.sort((a,b)=>(a.h.id===FILE_OFFICE)-(b.h.id===FILE_OFFICE)||(a.h.id===FILE_OFFICE?0:staffName(a.h.id).localeCompare(staffName(b.h.id),'ar'))||(b.h.since||'').localeCompare(a.h.since||'')||String(a.k.code).localeCompare(String(b.k.code),undefined,{numeric:true}));
 return list.map(({k,h})=>{const no=whereNo(k);return `<tr><td><button class="sec" data-act="opencase" data-id="${esc(k.id)}">${esc(k.code)}</button>${no?`<div class="muted wno">${no}</div>`:''}</td><td>${esc(caseClientName(k))}${crTag(k)}</td><td>${h.id===FILE_OFFICE?'<span class="tag">لدى المكتب</span>':`<span class="tag" style="background:#e3f6ea;color:var(--green)">${esc(staffName(h.id))}</span>`}</td><td>${esc(h.since||'—')}</td></tr>`;}).join('')||'<tr><td colspan="4" class="empty">لا توجد نتائج</td></tr>';}
function whereCard(){const cnt={};data.cases.forEach(k=>{const id=fileHolder(k).id;cnt[id]=(cnt[id]||0)+1;});const off=cnt[FILE_OFFICE]||0;
 const who=Object.keys(cnt).filter(id=>id!==FILE_OFFICE).sort((a,b)=>staffName(a).localeCompare(staffName(b),'ar'));
 if(whereWho&&!cnt[whereWho])whereWho='';
 return `<div class="card"><div class="toolbar"><h2>أين الملفات؟</h2></div><div class="muted" style="margin-bottom:8px">لدى الموظفين: <b>${data.cases.length-off}</b> — لدى المكتب: <b>${off}</b></div><div class="wfbar noprint"><input id="whereQ" value="${esc(whereQ)}" placeholder="بحث باسم الموكل أو رقم القضية" autocomplete="off"><select id="whereWho"><option value="">الكل</option><option value="${FILE_OFFICE}"${whereWho===FILE_OFFICE?' selected':''}>لدى المكتب (${off})</option>${who.map(id=>`<option value="${esc(id)}"${whereWho===id?' selected':''}>${esc(staffName(id))} (${cnt[id]})</option>`).join('')}</select></div><div class="tablewrap"><table class="wtab"><thead><tr><th>القضية</th><th>الموكل</th><th>الملف لدى</th><th>منذ</th></tr></thead><tbody id="whereBody">${whereRows()}</tbody></table></div></div>`;}
document.addEventListener('input',e=>{if(e.target.id!=='whereQ')return;whereQ=e.target.value;const b=$('#whereBody');if(b)b.innerHTML=whereRows();});
document.addEventListener('change',e=>{if(e.target.id!=='whereWho')return;whereWho=e.target.value;const b=$('#whereBody');if(b)b.innerHTML=whereRows();});
(()=>{const st=document.createElement('style');st.id='whereCss';st.textContent='.wfbar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}.wfbar input{flex:1;min-width:200px}.wfbar select{width:auto;min-width:150px}.wno{font-size:12px;margin-top:3px}';document.head.appendChild(st);})();
"""
for _a,_b in [
 # اسم «المكتب» حين يكون الملف قد أُعيد إلى المكتب (التقارير، سجل الحركات، نافذة القضية)
 ("const staffName=id=>(data.staff.find(s=>s.id===id)||{}).name||'—';","const staffName=id=>id==='office'?'المكتب':((data.staff.find(s=>s.id===id)||{}).name||'—');"),
 # «لدى المكتب» أول خيار في «تسليم الملف إلى»
 ('data-form="move" style="margin-top:10px"><label>تسليم الملف إلى *<select name="staffId" required>${staffOpts(\'\')}</select>',
  'data-form="move" style="margin-top:10px"><label>تسليم الملف إلى *<select name="staffId" required>${staffOpts(\'\').replace(\'</option>\',\'</option><option value="office">لدى المكتب</option>\')}</select>'),
 ("${m.end?'<span class=\"tag\">سُلِّم</span>':'<span class=\"tag\" style=\"background:#e3f6ea;color:var(--green)\">لديه الآن</span>'}",
  "${m.end?'<span class=\"tag\">سُلِّم</span>':m.staffId==='office'?'<span class=\"tag\">في المكتب</span>':'<span class=\"tag\" style=\"background:#e3f6ea;color:var(--green)\">لديه الآن</span>'}"),
 ("'لم تُسجَّل حركة للملف بعد.'","'لم تُسجَّل حركة للملف بعد، فهو لدى المكتب.'"),
 ("flash('تم تسجيل الاستلام')","flash(v.staffId==='office'?'أُعيد الملف إلى المكتب':'تم تسجيل الاستلام')"),
 ("m.end?'سُلِّم':'لديه الآن'","m.end?'سُلِّم':m.staffId==='office'?'في المكتب':'لديه الآن'"),
 # القائمة لكل الموظفين في «أعمالي» تحت «ملفات لديّ» (وتظهر أيضاً لمن لم يربط اسمه بعد)
 ("ويراجعها المدير من «السجلات ← الحسابات».</div></div>`;}","ويراجعها المدير من «السجلات ← الحسابات».</div></div>`+whereCard();}"),
 ("<td>${esc(((k.moves||[]).find(m=>!m.end&&m.staffId===sid)||{}).start||'')}</td></tr>`).join(''))}</div>`;","<td>${esc(((k.moves||[]).find(m=>!m.end&&m.staffId===sid)||{}).start||'')}</td></tr>`).join(''))}</div>`+whereCard();"),
 ("function mineView(){",_WF_JS+"\nfunction mineView(){"),
]:
    assert appjs.count(_a)==1,(_a,appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)
# ===== v0.0294: رقم القضية والرقم الآلي في كل البطاقات، ولا ينكسر السطر داخل الرقم/السنة أو بين «آلي» ورقمه =====
_NUM_JS=r"""function noOk(v){const s=String(v==null?'':v).trim();return !!s&&!/^[-\u2013\u2014\/\s]+$/.test(s);}
function noUnit(no){return `<span class="nwu">${noOk(no)?'رقم\u00A0'+cnoH(no):'<span class="miss">بلا رقم قضية</span>'}</span>`;}
function autoUnit(a){return `<span class="nwu">${noOk(a)?'آلي\u00A0'+autoLink(a):'<span class="miss">بلا رقم آلي</span>'}</span>`;}
function numLine(i){i=i||{};return `<span class="numln">${noUnit(i.no)} <span class="nsep">—</span> ${autoUnit(i.auto)}</span>`;}
function typeTxt(t){return String(t||'').replace(/\s*\/\s*[-\u2013\u2014]?\s*$/,'').trim();}
"""
for _a,_b in [
 # رقمان في درجة واحدة (مثل استئنافين متقابلين «947 - 2026 و 954 - 2026»): كل رقم وحدة مستقلة
 ("function cnoT(v){const p=cnoParse(v);",
  "function cnoT(v){const _m=String(v==null?'':v).trim().split(/\\s+و\\s+/);if(_m.length>1&&_m.every(x=>cnoParse(x)))return _m.map(x=>cnoT(x)).join(' و ');const p=cnoParse(v);"),
 ("function cnoH(v){const p=cnoParse(v);",
  _NUM_JS+"function cnoH(v){const _m=String(v==null?'':v).trim().split(/\\s+و\\s+/);if(_m.length>1&&_m.every(x=>cnoParse(x)))return _m.map(x=>cnoH(x)).join(' و ');const p=cnoParse(v);"),
 # متابعة جلسات استئناف وتمييز
 ("${esc(i.type||'')} — رقم ${i.no?cnoH(i.no):'<span class=\"muted\">بلا رقم</span>'} — آلي ${i.auto?autoLink(i.auto):'<span class=\"muted\">غير مسجل</span>'}</small>",
  "${esc(typeTxt(i.type))}</small><br><small>${numLine(i)}</small>"),
 # متابعة الأعمال غير المنجزة: جلسات غير مرحّلة
 ("<small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')} — آلي ${autoLink(x.d.info.auto)}</small></div><div style=\"text-align:left\"><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.k.code)}\">${esc(x.k.code)}</button><br><small>آخر جلسة",
  "<small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')}</small><br><small>${numLine(x.d.info)}</small></div><div style=\"text-align:left\"><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.k.code)}\">${esc(x.k.code)}</button><br><small>آخر جلسة"),
 # متابعة خبراء - وقف - شطب
 ("<br><small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')} — آلي ${autoLink(x.d.info.auto)}</small><br><small class=\"muted\">آخر قرار:",
  "<br><small>${esc(x.d.info.level||'')} — ${esc(x.d.info.court||'')}</small><br><small>${numLine(x.d.info)}</small><br><small class=\"muted\">آخر قرار:"),
 # الطعون
 ("<small>${esc(x.d.info.level||'')} — الحكم: ${esc(x.v.result)} — ${esc((x.v.text||'').slice(0,90))}</small>",
  "<small>${esc(x.d.info.level||'')} — الحكم: ${esc(x.v.result)} — ${esc((x.v.text||'').slice(0,90))}</small><br><small>${numLine(x.d.info)}</small>"),
 # ملخص الجلسات (الرئيسية)
 ("<small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)} — ${esc(whoLabel(x.s))}</small>",
  "<small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)} — ${esc(whoLabel(x.s))}</small><small style=\"display:block\">${numLine(i)}</small>"),
 # جلساتي (أعمالي)
 ("<small style=\"display:block\">${esc(i.court||'')} ${i.hall?'('+esc(i.hall)+')':''} — ${esc(x.s.type)}</small>",
  "<small style=\"display:block\">${esc(i.court||'')} ${i.hall?'('+esc(i.hall)+')':''} — ${esc(x.s.type)}</small><small style=\"display:block\">${numLine(i)}</small>"),
 # ترحيل جلسات اليوم دفعة واحدة
 ("— ${esc(fmtTime(s.time))} — ${esc(whoLabel(s))}</small>${prev&&prev.decision?",
  "— ${esc(fmtTime(s.time))} — ${esc(whoLabel(s))}</small><br><small>${numLine(r.i)}</small>${prev&&prev.decision?"),
 # نتائج البحث العام
 ("${i.no?` — رقم ${cnoH(i.no)}`:''}${i.auto?` — آلي ${esc(i.auto)}`:''}</small>",
  "<br>${numLine(i)}</small>"),
 # عمود «رقم القضية / الآلي» في الإجراءات
 ("return `<span class=\"tcn\">${i.no?cnoH(i.no):'<span class=\"muted\">بلا رقم</span>'}${i.auto?` <span class=\"muted\">/ ${esc(i.auto)}</span>`:''}</span>",
  "return `<span class=\"tcn\">${noOk(i.no)?cnoH(i.no):'<span class=\"miss\">بلا رقم قضية</span>'}${i.auto?` <span class=\"muted nwu\">/\\u00A0${esc(i.auto)}</span>`:''}</span>"),
 ("return `<div class=\"cn1\">${i.no?cnoH(i.no):'<span class=\"muted\">بلا رقم</span>'}</div>",
  "return `<div class=\"cn1\">${noOk(i.no)?cnoH(i.no):'<span class=\"miss\">بلا رقم قضية</span>'}</div>"),
]:
    assert appjs.count(_a)==1,(_a[:80],appjs.count(_a))
    appjs=appjs.replace(_a,_b,1)
_css='.cno{white-space:nowrap;unicode-bidi:isolate}.nwu{white-space:nowrap;display:inline-block}.numln{display:inline}.numln .nsep{color:var(--muted)}.miss{color:var(--red);font-weight:600;white-space:nowrap}'
assert html.count('</head>')==1
html=html.replace('</head>','<style>'+_css+'</style></head>',1)
# الهاتف (22-12-2026): تكبير مؤقت بإصبعين في كل صفحات التطبيق ونوافذه، ويعود العرض وحده إلى حجمه الطبيعي فور رفع الأصابع
# تكبير الآيفون الأصلي يبقى عالقاً بعد رفع الأصابع، فيُمنع، ويُكبَّر بدلاً منه كل ما يظهر على الشاشة (الصفحة والشريط السفلي والنوافذ) حول نقطة الأصابع
_PZ=r"""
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
"""
appjs=appjs.rstrip('\n')+'\n'+_PZ
# ===== المبالغ: الرقم ثم «د.ك» في كل التطبيق (22-12-2026) =====
def _kr(a,b,cnt=1):
    global appjs
    assert appjs.count(a)==cnt, 'KD MISSING/COUNT: '+a[:80]+' '+str(appjs.count(a))
    appjs=appjs.replace(a,b)
# كل عرض لمبلغ: الرقم بثلاث خانات ثم «د.ك». الرقم معزول باتجاه يسار-يمين فتبقى إشارة السالب ملاصقة له من اليسار في الصفحة العربية
_kr("const fmt=n=>Number(n||0).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});",
    "const fmtN=n=>{let x=Math.round(Number(n||0)*1000)/1000;if(!isFinite(x)||x===0)x=0;return x.toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3});};\nconst fmt=n=>'\\u2066'+fmtN(n)+'\\u2069 '+KD;")
# «د.ك» صار جزءاً من fmt، فلا تكرار بعده
_kr(")} ${KD}",")}",6)
_kr("المبلغ (${KD})</th>","المبلغ</th>")
# ملفات CSV تبقى أرقاماً (تُحسب في Excel)، والعملة في عنوان العمود
_kr("'المبلغ']].concat(data.tx.filter","'المبلغ (د.ك)']].concat(data.tx.filter")
_kr("[['التاريخ','رقم السند','البيان','قبض','صرف','الرصيد']]","[['التاريخ','رقم السند','البيان','قبض (د.ك)','صرف (د.ك)','الرصيد (د.ك)']]")
_kr("const s=String(x??'');","const s=String(x??'').replace(/[\\u2066-\\u2069]/g,'');")
_kr("const txt=REP_ROWS.map(r=>r.join('\\t')).join('\\n');","const txt=REP_ROWS.map(r=>r.join('\\t')).join('\\n').replace(/[\\u2066-\\u2069]/g,'');")
# سجل الحركات: المبالغ المعدلة تظهر بالرقم ثم د.ك
_kr("if(typeof v==='object')return Array.isArray(v)","if((k==='amount'||k==='cost'||k==='total')&&v!==''&&isFinite(Number(v)))return fmt(v);if(typeof v==='object')return Array.isArray(v)")
# خانات إدخال المبلغ: بعد الخروج من الخانة يظهر «45.500 د.ك»، وعند الكتابة الرقم وحده. القيمة المحفوظة رقم كما هي (طبقة عرض فوق الخانة فقط)
appjs=appjs.rstrip('\n')+'\n'+r"""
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
"""
# الهاتف (22-12-2026): الآيفون يعرض ملف PDF داخل النافذة بحجمه الأصلي مقصوصاً ولا يتمرر، فلا يُقرأ.
# على الهاتف والآيباد تُرسم صفحات PDF بمكتبة PDF.js (في مجلد pdfjs) بعرض الشاشة وتتمرر صفحة بعد صفحة، في كل نوافذ الملفات
# (ملفات التوكيلات، هوية المحاماة، ملفات العقود والسندات والفواتير). الحاسوب يبقى على عارض المتصفح كما هو.
import re as _re
_pat=_re.compile(r"box\.innerHTML=(/pdf/\.test\(box\.dataset\.type\)\?`<iframe id=\"docFrame\" src=\"\$\{DOC_URL\}\" title=\"[^\"`]*\"></iframe>`:`<img id=\"docImg\" src=\"\$\{DOC_URL\}\" alt=\"[^\"`]*\">`);")
_n=len(_pat.findall(appjs))
assert _n==3,('pdf viewers',_n)
appjs=_pat.sub(lambda m:"if(/pdf/.test(box.dataset.type)&&window.pdfView&&pdfView.ok())pdfView(box,blob,DOC_URL);else box.innerHTML="+m.group(1)+";",appjs)
appjs=appjs.rstrip('\n')+'\n'+r"""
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
"""
# 23-12-2026: كل نافذة تُفتح من أولها (لا من منتصفها)، في الهاتف والحاسوب.
# كانت النافذة تحتفظ بموضع التمرير من النافذة السابقة. تُعاد إلى الأعلى عند ظهور النوافذ وعند الانتقال إلى نافذة أخرى (عنوان مختلف)،
# ويبقى موضعها كما هو عند تحديث النافذة نفسها بعد الحفظ، وعند الرجوع إلى نافذة سابقة يُعاد موضعها المحفوظ كما كان.
appjs=appjs.rstrip('\n')+'\n'+r"""
;(function(){try{
  var ov=document.getElementById('overlay'),p=document.getElementById('panel');if(!ov||!p)return;
  var shown=ov.classList.contains('show'),last='';
  function key(){var h=p.querySelector('h2,h3');return h?h.textContent.replace(/\s+/g,' ').trim():'';}
  function top(){ov.scrollTop=0;p.scrollTop=0;}
  new MutationObserver(function(){var s=ov.classList.contains('show');if(s&&!shown){last=key();top();}shown=s;}).observe(ov,{attributes:true,attributeFilter:['class']});
  new MutationObserver(function(){if(!ov.classList.contains('show'))return;var k=key();if(k!==last){last=k;top();}}).observe(p,{childList:true});
}catch(e){}})();
"""
# 23-12-2026: أرقام الملفات (مثل 1135-1) كانت تنقلب بعد الكلام العربي فتظهر «1-1135» في عناوين النوافذ والأسطر (قاعدة اتجاه النص في المتصفح).
# كل رقم ملف في نص الصفحة يُعزل في <bdi dir="ltr"> فيظهر كما في الأزرار «1135-1»، دون تغيير النص نفسه (النسخ والبحث كما هما).
# وخانة التاريخ في رأس النوافذ (مثل «يوم» في ترحيل جلسات اليوم) لا تخرج عن حافة الشاشة في الهاتف.
appjs=appjs.rstrip('\n')+'\n'+r"""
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
"""

# v0.0304: الحضور في سطر منفصل في بطاقات الجلسات، ولا يُكسر اسم شخص بين سطرين
for _a,_b in [
 ("<small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)} — ${esc(whoLabel(x.s))}</small>",
  "<small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)}</small><small style=\"display:block\">الحضور: ${whoH(x.s)}</small>"),
 (" — ${esc(fmtTime(s.time))} — ${esc(whoLabel(s))}</small><br><small>${numLine(r.i)}</small>",
  " — ${esc(fmtTime(s.time))}</small><br><small>الحضور: ${whoH(s)}</small><br><small>${numLine(r.i)}</small>"),
 ("${esc(caseClientName(t))}${crTag(t)} — ${esc(staffName(t.staffId))}</small>",
  "${esc(caseClientName(t))}${crTag(t)} — <span class=\"whon\">${esc(staffName(t.staffId))}</span></small>"),
 ("<span class=\"nsep\">—</span> ${autoUnit(i.auto)}</span>",
  "<span class=\"nwu\"><span class=\"nsep\">—</span>\\u00A0${autoUnit(i.auto)}</span></span>"),
]:
    assert _a in appjs, _a[:60]
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("esc(whoLabel(","whoH((")
appjs=appjs.replace("function whoLabel(s){","function whoH(s){return '<span class=\"whon\">'+esc(whoLabel(s))+'</span>';}\nfunction whoLabel(s){",1)
appjs+=r"""
;(function(){try{var st=document.createElement('style');st.textContent='.whon{display:inline-block;max-width:100%;vertical-align:top}@media (max-width:700px){.item .numln>.nwu:last-child{display:block}.item .numln>.nwu:last-child>.nsep{display:none}}';document.head.appendChild(st);}catch(e){}})();
"""

# v0.0305: جلسات الدرجة التي صدر فيها الحكم أو انتهت تبقى ظاهرة في ملخص الجلسات وقسم الجلسات والرول المطبوع، مع علامة «صدر الحكم»
appjs=appjs.replace("function allSessions(){","function endMark(d,plain){const v=(d&&d.verdict)||{};const st=((d&&d.info)||{}).status;if(!v.date&&st!=='منتهية')return '';const t=v.date?('صدر الحكم'+(v.result?': '+v.result:'')):'الدرجة منتهية';return plain?t:' <span class=\"tag vmark\">'+esc(t)+'</span>';}\nfunction allSessions(){",1)
for _a,_b in [
 ("<b>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}</b><small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)}</small>",
  "<b>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}</b>${endMark(x.d)}<small style=\"display:block\">${esc(i.court||'')} — ${esc(x.s.type)}</small>"),
 ("<td>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}</td><td><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.code)}\" data-deg=\"${x.d.deg}\">",
  "<td>${esc(k?caseClientName(k):'—')}${k?crTag(k,x.d):''}${endMark(x.d)}</td><td><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.code)}\" data-deg=\"${x.d.deg}\">"),
 ("<div>${esc(k.opponent||'')}${orole&&k.opponent?` (${esc(orole)})`:''}</div></td>",
  "<div>${esc(k.opponent||'')}${orole&&k.opponent?` (${esc(orole)})`:''}</div>${endMark(r.x.d)?`<div><b>${esc(endMark(r.x.d,1))}</b></div>`:''}</td>"),
]:
    assert appjs.count(_a)==1, _a[:60]
    appjs=appjs.replace(_a,_b)
appjs+=r"""
;(function(){try{var st=document.createElement('style');st.textContent='.tag.vmark{background:var(--red-soft);color:var(--red);font-weight:600;margin-inline-start:4px;white-space:nowrap}';document.head.appendChild(st);}catch(e){}})();
"""

# v0.0307 (24-12-2026): الرقم الآلي قابل للضغط — كان التعديل في app.js مباشرة، فأُضيف هنا حتى لا يضيع عند إعادة البناء
for _a,_b in [
 ('uto?`<div class="cn2 muted">${esc(i.auto)}</div>`:\'\'}${ct?`<div','uto?`<div class="cn2 muted">${autoLink(i.auto)}</div>`:\'\'}${ct?`<div'),
 ('an class="muted nwu">/\\u00A0${esc(i.auto)}</span>`:\'\'}</span>${','an class="muted nwu">/\\u00A0${autoLink(i.auto)}</span>`:\'\'}</span>${'),
 ("ce(0,500).map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`","ce(0,500).map(r=>`<tr>${r.map((x,ci)=>`<td>${head[ci]==='الرقم الآلي'?autoLink(x):esc(x)}</td>`).join('')}</tr>`"),
 ('علام في وزارة العدل">${esc(v)} ↗</a>`;}','علام في وزارة العدل">${esc(v)}<span class="aarr"> ↗</span></a>`;}'),
 ("st('a.autolink');if(!a)return;const v=a.dataset.auto;copyTex","st('a.autolink');if(!a)return;e.stopPropagation();const v=a.dataset.auto;copyTex"),
]:
    assert appjs.count(_a)==1, 'SYNC0307: '+_a[:60]
    appjs=appjs.replace(_a,_b)

# v0.0308 (24-12-2026): بطاقة «بيانات القضية» أعلى كل نوافذ الإجراء (تعديل، عرض، إفادة، إنجاز، إرجاع) مع زر «فتح القضية»،
# وطباعة الإجراء تطبع بيانات القضية وبيانات الإجراء والإفادات (كانت الطباعة تحذف حقول النموذج فلا يظهر شيء)
# عرض فقط، لا تغيير في البيانات. الحقول الفارغة لا تظهر.
_old_tv="${row('الموكل',esc(k?caseClientName(k):caseClientName(t)||''))}${row('الخصم',k?esc(k.opponent||''):'')}${row('رقم الملف',k?esc(k.fileNo||''):'')}${row('القضية',k?esc(k.code)+' — '+taskCaseNo(k):'')}${row('المحكمة',!k&&t.court?esc(t.court):'')}"
assert appjs.count(_old_tv)==1, 'TASKVIEW rows'
appjs=appjs.replace(_old_tv,'')
appjs+=r"""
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
  add('نوع القضية',esc(i.type||k.ctype||''));
  add('الدائرة',esc(i.circuit||''));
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
"""

# 24-12-2026: جدول الإجراءات (كل جداول الإجراءات: المكتب، المنجزة، وداخل القضية) — خط أكبر مريح للعين، مسافة واضحة بين كل إجراء والذي يليه،
# والسطور تبدأ من أعلى الخانة لتصطف أفقياً مثل جدول القضايا. الصفحة أعرض حتى لا يُصغَّر الجدول ليتسع. للشاشة من 761px فقط (لا تتأثر الطباعة ولا بطاقات الهاتف)
# ملاحظة: الصنف mc يُضاف لكل الجداول على كل الشاشات، فلا يُستثنى به
_TT24="<style>@media screen and (min-width:761px){main:has(table.ttab){max-width:1520px}html body :is(main,#panel) table.ttab{font-size:15.5px!important;line-height:1.65!important}html body :is(main,#panel) table.ttab thead th{font-size:14px!important;font-weight:700!important;padding:10px 8px!important;white-space:normal!important}html body :is(main,#panel) table.ttab tbody td{vertical-align:top!important;padding:15px 8px!important;border-bottom:1px solid #ddd5c5!important;white-space:normal!important;color:#1d2430!important}html body :is(main,#panel) table.ttab tbody td,html body :is(main,#panel) table.ttab tbody td *{font-weight:600!important}html body :is(main,#panel) table.ttab tbody tr:not(.tgrp):hover>td{background:#faf6ee!important}html body :is(main,#panel) table.ttab td.tno{text-align:center!important;width:1%}html body :is(main,#panel) table.ttab td.tno .tnum{font-size:15.5px!important;font-weight:800!important;margin-bottom:8px!important}html body :is(main,#panel) table.ttab td.tcl{min-width:190px!important;max-width:270px!important}html body :is(main,#panel) table.ttab td.tcl>div:first-child{font-size:16px!important;font-weight:700!important;white-space:normal!important;line-height:1.55}html body :is(main,#panel) table.ttab td.tcl>div:first-child *{font-weight:600!important}html body :is(main,#panel) table.ttab .trole{font-size:13.5px!important;color:#5b6472!important;white-space:nowrap!important}html body :is(main,#panel) table.ttab td.tcl>div.muted{font-size:14px!important;color:#4a5260!important;margin-top:5px;line-height:1.6;white-space:normal!important;max-width:none!important}html body :is(main,#panel) table.ttab td.ttl{min-width:150px!important;max-width:240px!important;font-size:15.5px!important;line-height:1.6}html body :is(main,#panel) table.ttab td.ttl,html body :is(main,#panel) table.ttab td.ttl *{font-weight:700!important}html body :is(main,#panel) table.ttab td.tcno{min-width:140px!important;max-width:210px!important}html body :is(main,#panel) table.ttab td.tcno .cn1{font-size:16px!important;white-space:nowrap!important}html body :is(main,#panel) table.ttab td.tcno .cn1,html body :is(main,#panel) table.ttab td.tcno .cn1 *{font-weight:700!important}html body :is(main,#panel) table.ttab td.tcno .cn2{font-size:14px!important;white-space:nowrap!important;margin-top:3px}html body :is(main,#panel) table.ttab td.tcno .cn3{font-size:13.5px!important;white-space:normal!important;line-height:1.55;margin-top:4px;color:#4a5260!important}html body :is(main,#panel) table.ttab td:nth-child(6),html body :is(main,#panel) table.ttab td:nth-child(7),html body :is(main,#panel) table.ttab td:nth-child(8){white-space:nowrap!important}html body :is(main,#panel) table.ttab td.tstaff,html body :is(main,#panel) table.ttab td.tby{white-space:normal!important;min-width:70px!important;max-width:115px!important}html body :is(main,#panel) table.ttab td.tst{min-width:118px!important;white-space:normal!important}html body :is(main,#panel) table.ttab td.tst select{font-size:14.5px!important;padding-top:5px!important;padding-bottom:5px!important}html body :is(main,#panel) table.ttab td.tst .tack{font-size:13px!important;margin-top:7px!important;line-height:1.55!important}html body :is(main,#panel) table.ttab td.trep{min-width:120px!important;max-width:180px!important;white-space:normal!important}html body :is(main,#panel) table.ttab td.trep .trline{margin-top:7px;line-height:1.55}html body :is(main,#panel) table.ttab td.trep .trtxt{font-size:14px!important;max-width:none!important;white-space:normal!important}html body :is(main,#panel) table.ttab tr.tgrp td{font-size:16px!important;font-weight:800!important;padding:12px 14px!important;background:#e3e7ec!important;color:#1f2d3d!important;border-top:18px solid var(--card,#fff)!important;border-bottom:2px solid #c5ccd6!important}html body :is(main,#panel) table.ttab tbody tr.tgrp:first-child td{border-top:0!important}}</style>"
html=html.replace('</head>',_TT24+'</head>',1)


# v0.0311 (24-12-2026): ملخص الجلسات في الرئيسية: زرا «هذا الأسبوع» و«الأسبوع القادم» بالترتيب من اليمين:
# هذا الأسبوع، الأمس، اليوم، غداً، الأسبوع القادم. أسبوع المكتب من الأحد إلى الخميس (الجمعة والسبت عطلة لا تُعرض).
# يوم الجمعة والسبت يعرض «هذا الأسبوع» الأسبوع الذي يبدأ الأحد التالي. الجلسات مجمّعة تحت عنوان لكل يوم مع عددها، ومجموع الأسبوع في الأعلى.
# عرض فقط، لا تغيير في البيانات. التواريخ بتوقيت الكويت.
_HS_MAP="  const sesList=daySes.map(x=>{const k=caseOfCode(x.code);"
assert appjs.count(_HS_MAP)==1, 'HOMESES map'
_i=appjs.index(_HS_MAP)
_HS_END=".join('')||'<div class=\"empty\">لا توجد جلسات</div>';"
_j=appjs.index(_HS_END,_i)
_card=appjs[_i+len("  const sesList=daySes.map("):_j]
assert _card.startswith('x=>{') and _card.endswith('})'), 'HOMESES card'
_card=_card[:-1]
appjs=appjs[:_i]+"  const sesCard="+_card+";\n  const W=homeWeekDays(homeDay,t0);const sesOn=d=>daySes0.filter(x=>x.s.date===d).sort((a,b)=>timeKey(a.s.time).localeCompare(timeKey(b.s.time)));\n  const daySes=W?W.flatMap(sesOn):sesOn(days[homeDay]);\n  const sesList=W?W.map(d=>{const L=sesOn(d);return `<div class=\"wkday${d===t0?' wktoday':''}\"><b>${esc(wday(d))} ${esc(d)}</b>${d===t0?' <span class=\"tag\">اليوم</span>':''}<span>${L.length?L.length+' جلسة':'لا جلسات'}</span></div>`+L.map(sesCard).join('');}).join(''):(daySes.map(sesCard).join('')||'<div class=\"empty\">لا توجد جلسات</div>');"+appjs[_j+len(_HS_END):]
_HS_DS="  const daySes=allSessions().filter(x=>x.s.date===days[homeDay]).sort((a,b)=>timeKey(a.s.time).localeCompare(timeKey(b.s.time)));\n"
assert appjs.count(_HS_DS)==1, 'HOMESES daySes'
appjs=appjs.replace(_HS_DS,"  const daySes0=allSessions();\n")
_HS_H="${seg('day',homeDay,[['yesterday','الأمس'],['today','اليوم'],['tomorrow','غداً']])}<div class=\"muted\" style=\"margin-bottom:6px\">${esc(days[homeDay])} — ${daySes.length} جلسة</div>"
assert appjs.count(_HS_H)==1, 'HOMESES head'
appjs=appjs.replace(_HS_H,"${seg('day',homeDay,[['week','هذا الأسبوع'],['yesterday','الأمس'],['today','اليوم'],['tomorrow','غداً'],['nextweek','الأسبوع القادم']])}<div class=\"muted\" style=\"margin-bottom:6px\">${W?'من '+esc(wday(W[0]))+' '+esc(W[0])+' إلى '+esc(wday(W[4]))+' '+esc(W[4])+' — مجموع الأسبوع: '+daySes.length+' جلسة':esc(days[homeDay])+' — '+daySes.length+' جلسة'}</div>")
appjs+=r"""
// ===== ملخص الجلسات: هذا الأسبوع / الأسبوع القادم (الأحد إلى الخميس) =====
function homeWeekDays(mode,t0){if(mode!=='week'&&mode!=='nextweek')return null;
  const add=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const dow=new Date(Date.parse(t0+'T00:00:00Z')).getUTCDay();   // 0 الأحد ... 5 الجمعة، 6 السبت
  let sun=dow>=5?add(t0,7-dow):add(t0,-dow);   // الجمعة والسبت: انتهى الأسبوع الحالي فيُعرض الذي يبدأ الأحد التالي
  if(mode==='nextweek')sun=add(sun,7);
  return [0,1,2,3,4].map(n=>add(sun,n));}
;(function(){try{var st=document.createElement('style');st.textContent='.wkday{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--gray,#f3efe6);border:1px solid #E5DCCB;border-radius:10px;padding:7px 12px;margin:12px 0 6px;font-size:14.5px}.wkday:first-child{margin-top:2px}.wkday>span:last-child{margin-inline-start:auto;color:var(--muted,#6b6b6b);font-size:13.5px;white-space:nowrap}.wkday.wktoday{background:#F3E7CF;border-color:#D9C29A}';document.head.appendChild(st);}catch(e){}})();
"""

# v0.0312 (25-12-2026): (1) رقم القضية في كل الإجراءات: عند الفتح تُنزَّل درجات القضايا غير المنتهية فقط (البند 23)،
# فالإجراء المربوط بقضية منتهية كان يعرض «بلا رقم قضية». الآن تُنزَّل درجات كل قضية مربوطة بإجراء (حالي أو جديد) عند الحاجة.
# (2) رقم الدائرة ملاصق لآخر كلمة في اسمها بلا مسافة، مثل «تجاري كلي/23»، في كل مكان يُعرض فيه نوع القضية. عرض فقط، لا تغيير في البيانات.
for _a,_b in [
 ("esc(typeTxt(i.type))","esc(circTxt(i))"),
 ("esc(((HEAR[k.code]||[])[0]||{}).info?.type||k.ctype||'')","esc(circTxt(((HEAR[k.code]||[])[0]||{}).info||{})||k.ctype||'')"),
 ("<span>نوع القضية: </span>${esc(i.type||'')}","<span>نوع القضية: </span>${esc(circTxt(i))}"),
 ("<div class=\"nw\">${esc(i.type||'')}</div>","<div class=\"nw\">${esc(circTxt(i))}</div>"),
 ("CIRCUIT:i.type||''","CIRCUIT:circTxt(i)"),
 ("add('نوع القضية',esc(i.type||k.ctype||''));","add('نوع القضية',esc(circTxt(i)||k.ctype||''));"),
 ("add('الدائرة',esc(i.circuit||''));",""),
]:
    assert appjs.count(_a)==1, 'CIRC0312: '+_a[:50]
    appjs=appjs.replace(_a,_b)
for _a,_b,_n in [
 (".join(' / '),i.type||''].filter(Boolean).join(' — ')",".join(' / '),circTxt(i)].filter(Boolean).join(' — ')",2),
 ("${esc(n.i.type||'')}","${esc(circTxt(n.i))}",2),
 ("${n.i.type?' - '+esc(n.i.type):''}","${circTxt(n.i)?' - '+esc(circTxt(n.i)):''}",2),
]:
    assert appjs.count(_a)==_n, ('CIRC0312n', _a[:50], appjs.count(_a))
    appjs=appjs.replace(_a,_b)
appjs+=r"""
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
  if(DEG_FULL||TDEG_BUSY||!data||!(data.tasks||[]).length)return;
  const byId={};(data.cases||[]).forEach(k=>{if(k)byId[k.id]=k;});const now=Date.now();
  const need=[];(data.tasks||[]).forEach(t=>{const k=t&&t.caseId&&byId[t.caseId];const c=k&&k.code?String(k.code):'';
    if(!c||need.includes(c)||(HEAR[c]&&HEAR[c].length)||(TDEG_AT[c]&&now-TDEG_AT[c]<300000))return;need.push(c);});
  if(!need.length)return;TDEG_BUSY=true;need.forEach(c=>TDEG_AT[c]=now);
  try{const m=cache.degrees||{};let got=0;
    for(let x=0;x<need.length;x+=80){const part=need.slice(x,x+80);
      const rows=await fetchAll('degrees',null,'&data->>case=in.('+part.map(c=>encodeURIComponent('"'+c.replace(/"/g,'')+'"')).join(',')+')');
      rows.forEach(r=>{if(!m[r.id]){m[r.id]=r.data;got++;}});}
    cache.degrees=m;if(got){try{GS_IDX=null;}catch(e){}fire('degrees');}
  }catch(e){need.forEach(c=>{TDEG_AT[c]=now-240000;});}   // يعاد المحاولة بعد دقيقة
  finally{TDEG_BUSY=false;}
}
rebuild=(function(f){return function(){const r=f.apply(this,arguments);setTimeout(()=>{try{ensureTaskDeg();}catch(e){}},0);return r;};})(rebuild);
"""

# ===== v0.0314: الاستئناف المقرر بلا جلسة في «الجلسات غير المرحلة» + خانة «الموكل / الخصم» في تصفية الإجراءات =====
for _a,_b in [
 ("'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها ولم تُسجَّل بعدها جلسة تالية أو حكم في القضايا المتداولة'",
  "'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها ولم تُسجَّل بعدها جلسة تالية أو حكم في القضايا المتداولة، والاستئنافات المقررة التي لم تُحدد لها جلسة بعد'"),
 ("if(homeFollow==='unrolled') follow=H.unrolled.map(x=>","if(homeFollow==='unrolled') follow=H.unrolled.map(x=>x.ap?apNoSesItem(x):"),
 ("const filterRow=inCase?'':`<tr><th></th><th></th><th>${fi('title')}</th>","const filterRow=inCase?'':`<tr><th></th><th>${fi('party')}</th><th>${fi('title')}</th>"),
 ("const list=filt(data.tasks).filter(t=>(!f.title||low(t.title).includes(low(f.title)))&&","const list=filt(data.tasks).filter(t=>(!f.title||low(t.title).includes(low(f.title)))&&partyHit(t,f.party)&&"),
 ("const doneFilter={q:'',staff:'',from:'',to:''};","const doneFilter={q:'',party:'',staff:'',from:'',to:''};"),
 ("type=\"${k==='q'?'text':'date'}\" value=\"${esc(doneFilter[k])}\" ${k==='q'?'placeholder=\"بحث\"':''}","type=\"${k==='q'||k==='party'?'text':'date'}\" value=\"${esc(doneFilter[k])}\" ${k==='q'||k==='party'?'placeholder=\"بحث\"':''}"),
 ('<tr><th></th><th colspan="2">${di(\'q\')}</th>','<tr><th></th><th>${di(\'party\')}</th><th>${di(\'q\')}</th>'),
 ("return (!f.q||low(t.title+","return partyHit(t,f.party)&&(!f.q||low(t.title+"),
 ("let taskFilter={title:'',staff:'',start:'',end:'',pri:'',status:''};","let taskFilter={title:'',party:'',staff:'',start:'',end:'',pri:'',status:''};"),
]:
    assert appjs.count(_a)==1, 'V0314: '+_a[:60]
    appjs=appjs.replace(_a,_b)
appjs+=r"""
// ===== v0.0314: خانة «الموكل / الخصم» في تصفية الإجراءات (جزئي، يتجاهل الهمزات والتاء المربوطة والتشكيل) =====
function partyHit(t,qv){qv=srchNorm(qv||'').replace(/\s+/g,' ').trim();if(!qv)return true;
  const k=t&&t.caseId?data.cases.find(x=>x.id===t.caseId):null;
  const txt=srchNorm([k?caseClientName(k):'',k&&k.opponent||'',t&&t.clientId?clientName(t.clientId):''].join(' ')).replace(/\s+/g,' ');
  return qv.split(' ').every(w=>txt.includes(w))||txt.replace(/ /g,'').includes(qv.replace(/ /g,''));}   // «عطا الله» تطابق «عطاالله»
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
"""

# ===== v0.0316 (25-12-2026): إصلاح اختفاء الجلسات من ملخص الجلسات والجلسات والرول =====
# السبب: ensureTaskDeg (0.0312) كانت تأخذ نسخة من ذاكرة الدرجات قبل التنزيل ثم تكتبها فوقها بعده،
# فإذا جرى ذلك أثناء التنزيل الأول عند فتح التطبيق مُسحت درجات القضايا المتداولة وبقيت درجات القضايا المربوطة بإجراءات فقط.
# الإصلاح: (1) لا تعمل إلا بعد اكتمال التنزيل الأول للدرجات، (2) تدمج ما نزّلته في الذاكرة الحالية بعد التنزيل لا قبله،
# (3) التنزيل الأول للدرجات يدمج ولا يمسح ما نُزّل قبله (درجات المنتهية أو المربوطة بإجراءات).
for _a,_b in [
 ("let DEG_FULL=false,DEG_FULL_P=null;","let DEG_FULL=false,DEG_FULL_P=null,DEG_SYNCED=false;"),
 ("  const m=full?{}:(cache[col]||{});\n  rows.forEach(r=>{m[r.id]=r.data;if(!syncedAt[col]||r.updated_at>syncedAt[col])syncedAt[col]=r.updated_at;});\n  cache[col]=m; return rows.length;",
  "  const m=(full&&col!=='degrees')?{}:(cache[col]||{});\n  rows.forEach(r=>{m[r.id]=r.data;if(!syncedAt[col]||r.updated_at>syncedAt[col])syncedAt[col]=r.updated_at;});\n  cache[col]=m; if(col==='degrees'&&full)DEG_SYNCED=true; return rows.length;"),
 ("  if(DEG_FULL||TDEG_BUSY||!data||!(data.tasks||[]).length)return;","  if(DEG_FULL||TDEG_BUSY||!DEG_SYNCED||!data||!(data.tasks||[]).length)return;"),
 ("  try{const m=cache.degrees||{};let got=0;","  try{const all=[];let got=0;"),
 ("      rows.forEach(r=>{if(!m[r.id]){m[r.id]=r.data;got++;}});}\n    cache.degrees=m;if(got)",
  "      rows.forEach(r=>all.push(r));}\n    const m=cache.degrees=cache.degrees||{};all.forEach(r=>{if(!m[r.id]){m[r.id]=r.data;got++;}});if(got)"),
]:
    assert appjs.count(_a)==1, ('V0316', _a[:60], appjs.count(_a))
    appjs=appjs.replace(_a,_b)

# ===== v0.0317 (26-12-2026): البحث يطابق الكلمات في أي ترتيب ويتجاهل الهمزات في كل خانات البحث =====
# كان البحث يطلب العبارة كما هي حرفاً بحرف، فـ«امجد التجريبي» لا تجد «أمجد رائف سلوان التجريبي».
# الآن: دالة واحدة srchHas للمقارنة في كل مكان: توحيد الحروف (أ إ آ ٱ←ا، ة←ه، ى←ي، ؤ←و، ئ←ي، بلا تشكيل ولا تطويل،
# والأرقام العربية ←لاتينية)، ثم تُقبل النتيجة إذا وُجدت كل كلمات البحث في النص بأي ترتيب، أو العبارة بلا مسافات («عبد الله»=«عبدالله»).
_SN_OLD=_SN.strip()
assert appjs.count(_SN_OLD)==1,'srchNorm'
appjs=appjs.replace(_SN_OLD,"function srchNorm(s){s=String(s==null?'':s);try{s=s.normalize('NFKC');}catch(e){}return s.replace(/[\\u00AD\\u061C\\u180E\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u206F\\uFEFF\\uFFF9-\\uFFFC]/g,'').replace(/[\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000]/g,' ').toLowerCase().replace(/[\\u064B-\\u0655\\u0670\\u0640]/g,'').replace(/[\\u0623\\u0625\\u0622\\u0671]/g,'\\u0627').replace(/\\u0629/g,'\\u0647').replace(/\\u0649/g,'\\u064A').replace(/\\u0624/g,'\\u0648').replace(/\\u0626/g,'\\u064A').replace(/[\\u0660-\\u0669]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x630)).replace(/[\\u06F0-\\u06F9]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x6C0));}\n"
 "function srchHasN(nh,nq){nq=String(nq==null?'':nq).replace(/\\s+/g,' ').trim();if(!nq)return true;nh=String(nh==null?'':nh);if(nh.includes(nq))return true;"
 "const ws=nq.split(' ').filter(w=>/[0-9a-z\\u0621-\\u064A]/.test(w));if(ws.length>1&&ws.every(w=>nh.includes(w)))return true;const a=nq.replace(/\\s+/g,'');return ws.length>1&&a.length>2&&nh.replace(/\\s+/g,'').includes(a);}\n"
 "function srchHas(h,q){return srchHasN(srchNorm(h),srchNorm(q));}",1)

def _skip_str(t,i):
    q=t[i];i+=1
    while i<len(t):
        if t[i]=='\\':i+=2;continue
        if t[i]==q:return i+1
        i+=1
    raise Exception('str')
def _close(t,i):
    # t[i]=='(' -> index after matching ')'
    d=0
    while i<len(t):
        c=t[i]
        if c in "'\"`":i=_skip_str(t,i);continue
        if c=='(':d+=1
        elif c==')':
            d-=1
            if d==0:return i+1
        i+=1
    raise Exception('paren')
def _conv(t,fn):
    out=[];i=0;n=0;L=len(fn)+1
    while True:
        j=t.find(fn+'(',i)
        if j<0:out.append(t[i:]);break
        if j>0 and (t[j-1].isalnum() or t[j-1] in '_$.'):
            out.append(t[i:j+L]);i=j+L;continue
        e=_close(t,j+L-1);A=t[j+L:e-1]
        if t.startswith('.includes(',e) and t.startswith(fn+'(',e+10):
            e2=_close(t,e+10+L-1);B=t[e+10+L:e2-1]
            if t[e2]==')':
                out.append(t[i:j]+'srchHas('+A+','+B+')');i=e2+1;n+=1;continue
        out.append(t[i:j+L]);i=j+L
    return ''.join(out),n
appjs,_n1=_conv(appjs,'low')
appjs,_n2=_conv(appjs,'srchNorm')
assert _n1>=14 and _n2>=2,(_n1,_n2)
for _a,_b in [
 # البحث العام في القوائم (مربع البحث أعلى كل قائمة)
 ("const filt=arr=>{if(!q)return arr;const nq=srchNorm(q);return arr.filter(x=>srchNorm(JSON.stringify(x)+' '+srchExtra(x)).includes(nq));};",
  "const filt=arr=>{if(!q)return arr;const nq=srchNorm(q);return arr.filter(x=>srchHasN(srchNorm(JSON.stringify(x)+' '+srchExtra(x)),nq));};"),
 # الجلسات
 ("const hit=x=>{const k=caseOfCode(x.code);return srchNorm(JSON.stringify(x)).includes(qq)||(k&&srchNorm(caseClientName(k)).includes(qq));};",
  "const hit=x=>{const k=caseOfCode(x.code);return srchHasN(srchNorm(JSON.stringify(x)+' '+(k?caseClientName(k)+' '+(k.opponent||'')+' '+(k.fileNo||''):'')),qq);};"),
 # محاسبة الموكلين
 ("const list=data.clients.filter(c=>!f||low(c.name+' '+clientCode(c)+' '+c.phone).includes(f))",
  "const list=data.clients.filter(c=>!f||srchHasN(low(c.name+' '+clientCode(c)+' '+c.phone),f))"),
 # البحث الشامل أعلى الصفحة الرئيسية
 ("for(const [c,x] of ix.C){if(x.includes(t)){","for(const [c,x] of ix.C){if(srchHasN(x,t)){"),
 ("for(const [k,x] of ix.K){if(x.includes(t)){","for(const [k,x] of ix.K){if(srchHasN(x,t)){"),
 ("for(const [s,x] of ix.S){if(x.includes(t)){","for(const [s,x] of ix.S){if(srchHasN(x,t)){"),
 # أين الملفات؟
 ("  return srchNorm(t).includes(nq);});\n list.sort(","  return srchHasN(srchNorm(t),nq);});\n list.sort("),
 # خانات الاختيار ذات البحث (الموكل، القضية، الموظف...)
 ("(!q||(o.__n||(o.__n=srchNorm(o.text))).includes(q))","(!q||srchHasN(o.__n||(o.__n=srchNorm(o.text)),q))"),
 # اقتراحات الكتابة تحت خانات تصفية الجداول
 ("if(seen.has(k)||!k.includes(q)||k===q)continue;","if(seen.has(k)||!srchHasN(k,q)||k===q)continue;"),
 # خانة «الموكل / الخصم» في الإجراءات
 ("  return qv.split(' ').every(w=>txt.includes(w))||txt.replace(/ /g,'').includes(qv.replace(/ /g,''));}","  return srchHasN(txt,qv);}"),
]:
    assert appjs.count(_a)==1,('V0317',_a[:70],appjs.count(_a))
    appjs=appjs.replace(_a,_b)

# v0.0319: srchNorm أعلاه صار يحذف الحروف الخفية التي يضيفها الإملاء الصوتي (اتجاه النص RLM/LRM، العرض الصفري، علامة الكائن U+FFFC أثناء الإملاء)
# ويحوّل المسافات الخاصة إلى مسافة عادية، ويوحّد الحروف بـ NFKC (الأشكال المركبة وأشكال العرض العربية).
# ===== v0.0318 (26-12-2026): البحث بالصوت (إملاء الآيفون) يُظهر النتائج فوراً في كل خانات البحث =====
# الإملاء الصوتي قد يضع النص في الخانة دون حدث «input» كامل (أو ينهيه بـ compositionend/استبدال النص)، فلا تتحدث النتائج.
# الحل: (1) كل تغيير في خانة نصية لم يصحبه حدث input يُرسل له حدث input (بمراقبة الخانة أثناء التركيز، وعند compositionend وchange)،
# والتغيير الذي يكتبه الكود نفسه لا يُحتسب (اعتراض value)، (2) النص الذي يصل دفعة واحدة (إملاء أو لصق) يُبحث فيه بلا انتظار.
_VW=r"""(function(){try{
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
 document.addEventListener('change',e=>{kick(e.target);},true);
}catch(e){}})();
"""
appjs=_VW+appjs
for _a,_b in [
 ("window.__gsT=setTimeout(()=>renderSearch(v),v.trim().length<2?0:180);","window.__gsT=setTimeout(()=>renderSearch(v),(v.trim().length<2||e.target.__jump)?0:180);"),
 ("},!t.value?0:(t.id==='pickQ'||t.id==='pickC')?150:","},(!t.value||t.__jump)?0:(t.id==='pickQ'||t.id==='pickC')?150:"),
 ("let _pt=0;inp.addEventListener('input',()=>{hi=-1;clearTimeout(_pt);_pt=setTimeout(paint,inp.value.trim()?120:0);});","let _pt=0;inp.addEventListener('input',()=>{hi=-1;clearTimeout(_pt);_pt=setTimeout(paint,(inp.value.trim()&&!inp.__jump)?120:0);});"),
]:
    assert appjs.count(_a)==1,('V0318',_a[:70],appjs.count(_a))
    appjs=appjs.replace(_a,_b)

# ===== v0.0320 (26-12-2026): البحث بالصوت باحترافية: توحيد شامل + فحص بالنقر عند «لا توجد نتائج» + اختبارات =====
# (1) srchNorm هو المرجع الوحيد للنص المبحوث عنه والنص المفهرس، ويحذف الآن كل حروف التنسيق الخفية (Unicode Cf) لا قائمة محددة فقط.
# (2) عند «لا توجد نتائج» في البحث العلوي: النقر على العبارة يُظهر رموز النص كما وصل من لوحة المفاتيح وبعد التوحيد (لتشخيص أي إملاء غريب).
# (3) خانات البحث تُحدَّث أيضاً عند رفع الإصبع عن المفتاح (keyup) إضافة لمراقبة الخانة أثناء التركيز.
# الاختبارات: node source/tests/search_test.js
_a="return s.replace(/[\\u00AD\\u061C\\u180E\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u206F\\uFEFF\\uFFF9-\\uFFFC]/g,'')"
assert appjs.count(_a)==1,'V0320 srchNorm'
appjs=appjs.replace(_a,"try{s=s.replace(/\\p{Cf}/gu,'');}catch(e){}"+_a,1)
for _a,_b in [
 ("box.innerHTML=html||'<div class=\"gs-h\">لا توجد نتائج</div>'; box.style.display='block';",
  "box.innerHTML=html||('<div class=\"gs-h gs-nores\" title=\"انقر لعرض تفاصيل النص المكتوب\">لا توجد نتائج</div><div class=\"gs-dbg muted\" dir=\"ltr\" style=\"display:none;font-size:11px;padding:4px 10px 8px;word-break:break-all\">'+esc(srchDbg(term))+'</div>'); box.style.display='block';"),
 (" document.addEventListener('compositionend',e=>{const t=e.target;setTimeout(()=>kick(t),0);},true);",
  " document.addEventListener('compositionend',e=>{const t=e.target;setTimeout(()=>kick(t),0);},true);\n document.addEventListener('keyup',e=>{kick(e.target);},true);"),
]:
    assert appjs.count(_a)==1,('V0320',_a[:60],appjs.count(_a))
    appjs=appjs.replace(_a,_b)
appjs=appjs.replace("function srchHas(h,q){","function srchDbg(raw){raw=String(raw==null?'':raw);const cp=s=>[...s].map(c=>'U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' ');const n=srchNorm(raw).replace(/\\s+/g,' ').trim();return 'المكتوب ('+[...raw].length+'): '+cp(raw)+' | بعد التوحيد: «'+n+'» '+cp(n);}\n"
 "document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.gs-nores');if(!b)return;const d=b.nextElementSibling;if(d&&d.classList.contains('gs-dbg'))d.style.display=d.style.display==='none'?'block':'none';});\n"
 "function srchHas(h,q){",1)
assert 'function srchDbg' in appjs

# ===== v0.0321 (27-12-2026): أيقونة التقويم تفتح التقويم فعلاً على الآيفون، في كل خانات التاريخ =====
# على Safari في الآيفون لا يفتح showPicker() تقويم خانة مخفية (1px)، فكان الضغط على الأيقونة يُظهر لوحة الأرقام فقط.
# الحل: خانة التاريخ الأصلية (غير المرئية) تُوضع فوق الأيقونة تماماً، فالضغط على الأيقونة ضغطٌ على خانة التاريخ نفسها،
# فيفتح النظام تقويمه (عجلة التاريخ في الآيفون، والتقويم في المتصفحات الأخرى). الكتابة في الخانة النصية تبقى كما هي.
_a="b.addEventListener('click',()=>{if(o.disabled)return;try{o.showPicker();}catch(e){o.style.pointerEvents='auto';o.focus();o.click();}});"
assert appjs.count(_a)==1,'V0321 dtbtn'
appjs=appjs.replace(_a,_a+"\n  o.classList.add('dtpick');o.title='اختر من التقويم';o.setAttribute('aria-label','اختر من التقويم');"
 "o.addEventListener('click',()=>{if(o.disabled||/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform||'')))return;try{o.showPicker();}catch(e){}});",1)
_DTP=('<style id="dtPick">'
 '.dtwrap>input.dthid.dtpick:not(#_z):not(#_y){position:absolute!important;left:0!important;right:auto!important;top:0!important;bottom:0!important;width:36px!important;max-width:36px!important;min-width:0!important;height:100%!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:auto!important;z-index:3;cursor:pointer;font-size:16px!important;background:transparent!important;color:transparent!important;-webkit-appearance:none;appearance:none;box-shadow:none!important;overflow:hidden}'
 '.dtwrap>input.dthid.dtpick:not(#_z)::-webkit-calendar-picker-indicator{position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}'
 '.dtwrap>input.dtpick:disabled:not(#_z):not(#_y):not(#_x){pointer-events:none!important}'
 '.dtwrap .dtbtn{pointer-events:none;z-index:2}'
 '@media print{.dtwrap>input.dtpick:not(#_z):not(#_y){display:none!important}}'
 '</style>')
html=html.replace('</head>',_DTP+'</head>',1)

# ===== v0.0322 (27-12-2026): إضافة إجراء بالصوت من الهاتف =====
# زر «🎤 إجراء بالصوت» أعلى نافذة «إضافة إجراء» على الهاتف فقط. الإملاء من لوحة مفاتيح الآيفون، والفهم داخل التطبيق
# (مطابقة الموكلين والموظفين والقضايا وفهم التواريخ والأهمية)، بلا أي خدمة خارجية. لا يُحفظ شيء إلا بضغط «حفظ».
# الكود في source/voice_task.js، والاختبارات: node source/tests/voice_task_test.js
_VTJS=open(os.path.join(HERE,'voice_task.js'),encoding='utf-8').read()
assert appjs.count('bootAuth();\n')==1,'V0322 boot'
appjs=appjs.replace('bootAuth();\n',_VTJS+'\nbootAuth();\n',1)

# ===== v0.0323 (27-12-2026): «حجزت للتقرير» تُخرج القضية من «متابعة خبراء - وقف - شطب» =====
# قاعدة المدير: إذا حجز الخبير الدعوى للتقرير انتهى عمل المكتب أمام الخبراء، فلا تبقى القضية في قائمة الخبراء.
# تُقرأ كل صيغ القرار (حجزت/حجز/انحجزت/الحجز، «للتقرير» أو «التقرير» أو «الدعوى للتقرير»، مع «مناقشة -» أو «+» قبلها، والهمزات والمسافات).
# إذا جاءت بعد ذلك جلسة خبراء جديدة (إعادة المأمورية أو فتح باب المناقشة) تعود القضية للقائمة. لا تغيير في البيانات.
# الوقف والشطب لا يتأثران. الاختبار: node source/tests/expert_done_test.js
_a="const m=judging?'':/شطب/.test(txt)?'شطب':/وقف|موقوف/.test(txt)?'وقف':expert?'خبراء':'';"
assert appjs.count(_a)==1,('V0323 experts',appjs.count(_a))
appjs=appjs.replace(_a,_a.replace("expert?'خبراء'","(expert&&!expDone(ses))?'خبراء'"),1)
_a='function homeData(){'
assert appjs.count(_a)==1,'V0323 homeData'
appjs=appjs.replace(_a,open(os.path.join(HERE,'expert_done.js'),encoding='utf-8').read()+_a,1)

# ===== v0.0324 (27-12-2026): جلسة «للنطق بالحكم» تُخرج القضية من «متابعة خبراء - وقف - شطب» =====
# كانت القائمة تستثني «للحكم» و«حجز» فقط، فبقيت القضية المؤجلة للنطق بالحكم فيها.
_a="const judging=/للحكم|حجز(ت)?\\s*(لل|ل)?(حكم|تقرير)|حجز/.test(s0.decision||'');"
assert appjs.count(_a)==1,('V0324 judging',appjs.count(_a))
appjs=appjs.replace(_a,"const judging=/للحكم|حجز(ت)?\\s*(لل|ل)?(حكم|تقرير)|حجز|النطق|بالحكم/.test(s0.decision||'');",1)

# ===== v0.0325 (27-12-2026): زر «منتهية نهائياً» — لا إغلاق قبل فوات ميعاد الطعن إلا بسبب مكتوب =====
# قاعدة المدير (اختار الخيار الأول): تُجعل القضية «منتهية نهائياً» بعد فوات ميعاد الطعن على حكم آخر درجة أو بعد حكم التمييز.
# قبل ذلك لا تُغلق إلا بتأكيد مكتوب يذكر السبب، ويُحفظ في القضية (closeReason). قيمة الحالة في البيانات تبقى «منتهية».
# وإذا سُجّل حكم «ضدنا» أو «لصالحنا جزئياً» في آخر درجة لقضية مغلقة وميعاده مفتوح، يُقترح إعادتها «متداولة».
# الكود في source/close_gate.js، والاختبار: node source/tests/close_gate_test.js
# يُضاف قبل bootAuth() (آخر الملف) بعد تعريف FORM_H.verdict وsaveCase
assert appjs.count('bootAuth();\n')==1,'V0325 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'close_gate.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
_a="if(!last.verdict||!last.verdict.date)return;\n const a=appealInfo(last);"
assert appjs.count(_a)==1,('V0325 askClose',appjs.count(_a))
appjs=appjs.replace(_a,"if(!last.verdict||!last.verdict.date)return;if(!closeGate(k).ok)return;\n const a=appealInfo(last);",1)
_a="انتهت كل درجات القضية '+code+' بحكم. هل تريد إغلاق القضية؟ (تصبح حالتها «منتهية»)'"
assert appjs.count(_a)==1,'V0325 askClose text'
appjs=appjs.replace(_a,"انتهت كل درجات القضية '+code+' بحكم وفات ميعاد الطعن. هل تجعلها «منتهية نهائياً»؟'",1)
_a="return last.verdict&&(last.info||{}).status==='منتهية'&&(last.verdict.date||'')<lim;"
assert appjs.count(_a)==1,'V0325 staleOld'
appjs=appjs.replace(_a,"return last.verdict&&(last.info||{}).status==='منتهية'&&(last.verdict.date||'')<lim&&closeGate(k).ok;",1)
_a='<select name="status" required>${optList(CASE_STATUS,k.status)}</select>'
assert appjs.count(_a)==1,'V0325 caseinfo select'
appjs=appjs.replace(_a,'<select name="status" required>${optList(CASE_STATUS,k.status).replace(\'>منتهية</option>\',\' value="منتهية">منتهية نهائياً</option>\')}</select>',1)
_a='data-v="منتهية">اجعلها منتهية</button>'
assert appjs.count(_a)==1,'V0325 setstatus btn'
appjs=appjs.replace(_a,'data-v="منتهية">منتهية نهائياً</button>',1)

# ===== v0.0326 (27-12-2026): تقسيم «متابعة خبراء - وقف - شطب» إلى زرين: «متابعة خبراء» و«وقف - شطب» =====
# كل زر بعدده، بنفس الشكل، على الكمبيوتر والهاتف. القضايا نفسها، والتقسيم بحسب نوعها (خبراء / وقف / شطب).
_a="if(homeFollow==='experts') follow=H.experts.map("
assert appjs.count(_a)==1,'V0326 list'
_i=appjs.index(_a);_e=appjs.index(".join('');",_i)
appjs=appjs[:_i]+"if(homeFollow==='experts'||homeFollow==='stops') follow=H.experts.filter(x=>(homeFollow==='stops')===(x.m!=='خبراء')).map("+appjs[_i+len(_a):_e]+".join('')||'<div class=\"empty\">لا توجد قضايا</div>';"+appjs[_e+len(".join('');"):]
_a="['experts','متابعة خبراء - وقف - شطب ('+H.experts.length+')']"
assert appjs.count(_a)==1,'V0326 seg'
appjs=appjs.replace(_a,"['experts','متابعة خبراء ('+H.experts.filter(x=>x.m==='خبراء').length+')'],['stops','وقف - شطب ('+H.experts.filter(x=>x.m!=='خبراء').length+')']",1)


# ===== v0.0327 (27-12-2026): زر «لم يتم الطعن» في قائمة «الطعون» =====
# قاعدة المدير: القضية التي صدر فيها حكم في آخر درجة تبقى في «الطعون» حتى بعد فوات الميعاد (قد يطعن الخصم متأخراً)،
# ولا تخرج إلا بقيد طعن (درجة جديدة) أو بزر «لم يتم الطعن» مع سبب إجباري يُحفظ في الدرجة (noAppeal) مع من سجّله والتاريخ.
# الكود في source/no_appeal.js، والاختبار: node source/tests/no_appeal_test.js
assert appjs.count('bootAuth();\n')==1,'V0327 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'no_appeal.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
def _v27(a,b,tag):
    global appjs
    assert appjs.count(a)==1,(tag,appjs.count(a))
    appjs=appjs.replace(a,b,1)
_v27("if(ld.verdict&&k.status!=='منتهية'&&((ld.verdict.date||'')>=dayStr(-30)||(()=>{const a=appealInfo(ld);return !!(a&&a.left>=0);})())) appeal.push({k,d:ld,v:ld.verdict});",
     "if(ld.verdict&&k.status!=='منتهية'&&!noApOn(ld)) appeal.push({k,d:ld,v:ld.verdict});",'V0327 homeData')
_v27("${(()=>{const a=appealInfo(x.d);return a&&a.left>=0?'<br>'+dlBadge(a):'';})()}</div><div style=\"text-align:left\"><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.k.code)}\">${esc(x.k.code)}</button><br><small>${esc(x.v.date)}</small></div></div>`).join('');",
     "${(()=>{const a=appealInfo(x.d);return a&&a.left>=0?'<br>'+dlBadge(a):'<br>'+noApLate(x.d,a);})()}</div><div style=\"text-align:left\"><button class=\"sec\" data-act=\"hear\" data-code=\"${esc(x.k.code)}\">${esc(x.k.code)}</button><br><small>${esc(x.v.date)}</small>${ro()?'':`<br><button class=\"sec noapbtn\" data-act=\"noappeal\" data-code=\"${esc(x.k.code)}\" data-deg=\"${x.d.deg}\">لم يتم الطعن</button>`}</div></div>`).join('');",'V0327 list')
_v27("'f-appeal':'كل الأحكام في القضايا «المتداولة» التي لم ينتهِ ميعاد الطعن فيها (أو صدرت خلال آخر 30 يوماً)، مرتبة حسب آخر موعد. تكون البطاقة حمراء إذا كان فيها حكم ضدنا ينتهي ميعاده خلال 7 أيام'",
     "'f-appeal':'كل قضية غير منتهية صدر فيها حكم في آخر درجة، وتبقى في القائمة حتى بعد فوات ميعاد الطعن (لأن الخصم قد يطعن متأخراً)، ولا تخرج إلا بقيد طعن جديد أو بزر «لم يتم الطعن» مع ذكر السبب. تكون البطاقة حمراء إذا كان فيها حكم ضدنا ينتهي ميعاده خلال 7 أيام'",'V0327 tip')
_v27("const last=effVerdictDeg(degs[degs.length-1]);const a=appealInfo(last);if(!a||a.left<0)continue;",
     "const last=effVerdictDeg(degs[degs.length-1]);if(noApOn(last))continue;const a=appealInfo(last);if(!a||a.left<0)continue;",'V0327 deadlines')
_v27("${d.verdict?`<div class=\"verdict\"><b>الحكم (${esc(d.verdict.date)}) — ${esc(d.verdict.result)}:</b> ${esc(d.verdict.text)}${sdVerdBtn(code,d)}</div>`:''}",
     "${d.verdict?`<div class=\"verdict\"><b>الحكم (${esc(d.verdict.date)}) — ${esc(d.verdict.result)}:</b> ${esc(d.verdict.text)}${sdVerdBtn(code,d)}</div>`:''}${noApRec(code,effVerdictDeg(d))}",'V0327 hear rec')


# ===== v0.0328 (27-12-2026): لا ميعاد طعن لأي درجة في النيابة =====
# طلب المدير: درجة مستواها «النيابة» لا يُحسب لها ميعاد طعن (لا في «الطعون» ولا الشارات ولا شرط «منتهية نهائياً»). لا تتغير البيانات.
_v27("if(/تمييز/.test(lv)) return null;\n  let kind,days;","if(/تمييز/.test(lv)) return null;\n  if(/نياب/.test(lv)) return null; // v0.0328: قرار النيابة لا ميعاد طعن له\n  let kind,days;",'V0328 appealInfo')
_v27("return /تمييز/.test(lv)?'<span class=\"tag noaplate\">حكم تمييز</span>':'';","return /تمييز/.test(lv)?'<span class=\"tag noaplate\">حكم تمييز</span>':/نياب/.test(lv)?'<span class=\"tag\">قرار نيابة — لا ميعاد طعن</span>':'';",'V0328 tag')


# ===== v0.0329 (28-12-2026): كل مربعات الأرقام تنقل إلى قسمها عند الضغط (كما في الرئيسية) =====
# طلب المدير: مربعات «أعمالي» تنقله إلى قسمها، ونفس الإصلاح في كل مربعات الأرقام الأخرى. لا تتغير البيانات.
_KJ="ACT_H.kjump=t=>{const to=t.dataset.to;if(to)homeJump(to);};\n(()=>{const st=document.createElement('style');st.id='kjumpCss';st.textContent='div.kpi{cursor:default}button.stat{font:inherit;text-align:right;cursor:pointer;width:100%;display:block}button.kpi:hover,button.stat:hover{filter:brightness(.97)}';document.head.appendChild(st);})();\n"
assert appjs.count('bootAuth();\n')==1,'V0329 boot'
appjs=appjs.replace('bootAuth();\n',_KJ+'bootAuth();\n',1)
# 1) أعمالي
_v27('<div class="kpis"><div class="kpi red"><span>إجراءاتي غير المنجزة</span><b>${tasks.length}</b></div><div class="kpi blue"><span>جلساتي هذا الأسبوع</span><b>${ses.length}</b></div><div class="kpi"><span>ملفات لديّ الآن</span><b>${files.length}</b></div></div>',
     '<div class="kpis"><button class="kpi red" data-act="kjump" data-to="mineTasksCard"><span>إجراءاتي غير المنجزة</span><b>${tasks.length}</b></button><button class="kpi blue" data-act="kjump" data-to="mineSesCard"><span>جلساتي هذا الأسبوع</span><b>${ses.length}</b></button><button class="kpi" data-act="kjump" data-to="mineFilesCard"><span>ملفات لديّ الآن</span><b>${files.length}</b></button></div>','V0329 mine kpis')
_v27('<div class="card"><h2>جلساتي (7 أيام)</h2>','<div class="card mineSesCard"><h2>جلساتي (7 أيام)</h2>','V0329 mine ses')
_v27('<div class="card"><h2>إجراءاتي</h2>','<div class="card mineTasksCard"><h2>إجراءاتي</h2>','V0329 mine tasks')
_v27('<div class="card"><h2>ملفات لديّ</h2>','<div class="card mineFilesCard"><h2>ملفات لديّ</h2>','V0329 mine files')
# 2) جودة البيانات
_v27('<div class="kpis"><div class="kpi"><span>موكلون مكررون محتملون</span><b>${dups.length}</b></div><div class="kpi red"><span>هواتف ناقصة أو وهمية</span><b>${fake.length}</b></div><div class="kpi blue"><span>قضايا متداولة بلا محامٍ</span><b>${noLaw.length}</b></div><div class="kpi red"><span>«متداولة» لكن آخر درجة انتهت بحكم</span><b>${staleOpen.length}</b></div></div>',
     '<div class="kpis"><button class="kpi" data-act="kjump" data-to="dqDups"><span>موكلون مكررون محتملون</span><b>${dups.length}</b></button><button class="kpi red" data-act="kjump" data-to="dqPhones"><span>هواتف ناقصة أو وهمية</span><b>${fake.length}</b></button><button class="kpi blue" data-act="kjump" data-to="dqNoLaw"><span>قضايا متداولة بلا محامٍ</span><b>${noLaw.length}</b></button><button class="kpi red" data-act="kjump" data-to="dqStale"><span>«متداولة» لكن آخر درجة انتهت بحكم</span><b>${staleOpen.length}</b></button></div>','V0329 dq kpis')
_v27('<h3>موكلون مكررون محتملون (نفس الاسم الأول والعائلة)</h3>','<h3 class="dqDups">موكلون مكررون محتملون (نفس الاسم الأول والعائلة)</h3>','V0329 dq dups')
_v27('<h3>قضايا «متداولة» آخر درجة فيها منتهية بحكم (','<h3 class="dqStale">قضايا «متداولة» آخر درجة فيها منتهية بحكم (','V0329 dq stale')
_v27('<h3>هواتف ناقصة أو وهمية (${fake.length})</h3>','<h3 class="dqPhones">هواتف ناقصة أو وهمية (${fake.length})</h3>','V0329 dq phones')
_v27('<h3>قضايا متداولة بلا محامٍ (${noLaw.length})','<h3 class="dqNoLaw">قضايا متداولة بلا محامٍ (${noLaw.length})','V0329 dq nolaw')
# 3) صفحة الجلسات
_v27('<div class="stats"><div class="stat">قضايا لها درجات تقاضٍ<b>${Object.keys(HEAR).length}</b></div><div class="stat">جلسات اليوم<b>${todayN}</b></div><div class="stat">الجلسات القادمة<b>${up.length}</b></div></div>',
     '<div class="stats"><button class="stat" data-tab="cases">قضايا لها درجات تقاضٍ<b>${Object.keys(HEAR).length}</b></button><button class="stat" data-act="kjump" data-to="hearMainCard">جلسات اليوم<b>${todayN}</b></button><button class="stat" data-act="kjump" data-to="hearMainCard">الجلسات القادمة<b>${up.length}</b></button></div>','V0329 hear stats')
_v27('main=`<div class="card"><h2>الجلسات الحالية والقادمة — نتائج البحث','main=`<div class="card hearMainCard"><h2>الجلسات الحالية والقادمة — نتائج البحث','V0329 hear main q')
_v27('main=`<div class="card"><h2>الجلسات الحالية والقادمة (${up.length})</h2>','main=`<div class="card hearMainCard"><h2>الجلسات الحالية والقادمة (${up.length})</h2>','V0329 hear main')
# 4) صفحة الترحيب: مربع «طعون تنتهي خلال 7 أيام» يفتح قسم الطعون في الرئيسية
_v27("${card(dl,'طعون تنتهي خلال 7 أيام','red','home')}","${card(dl,'طعون تنتهي خلال 7 أيام','red','home-appeal')}",'V0329 welcome card')
_v27("const t=e.target.closest('[data-wgo]');if(t&&t.dataset.wgo&&t.dataset.wgo!=='home'){tab=t.dataset.wgo;renderQueued='force';render();}",
     "const t=e.target.closest('[data-wgo]');if(t&&t.dataset.wgo==='home-appeal'){tab='home';homeFollow='appeal';renderQueued='force';render();homeJump('homeFollowCard');}else if(t&&t.dataset.wgo&&t.dataset.wgo!=='home'){tab=t.dataset.wgo;renderQueued='force';render();}",'V0329 welcome click')


# ===== v0.0330 (28-12-2026): جلسة الخبراء تبقى في «الجلسات غير المرحّلة» حتى جلسة الخبراء التالية أو «حجزت للتقرير» =====
assert appjs.count('bootAuth();\n')==1,'V0330 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'expert_roll.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
_v27("allSessions().filter(x=>x.s.date===date&&(x.d.info||{}).status!=='منتهية'&&!(x.d.sessions||[]).some(z=>z.date>x.s.date))",
     "allSessions().filter(x=>x.s.date===date&&(x.d.info||{}).status!=='منتهية'&&(!(x.d.sessions||[]).some(z=>z.date>x.s.date)||(typeof expOpenSes==='function'&&expOpenSes(x.d,x.s,today()))))",'V0330 rollday')
_v27("'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها ولم تُسجَّل بعدها جلسة تالية أو حكم في القضايا المتداولة،",
     "'f-unrolled':'جلسات اليوم وجلسات مضى تاريخها ولم تُسجَّل بعدها جلسة تالية أو حكم في القضايا المتداولة، وجلسات الخبراء التي لم تُسجَّل بعدها جلسة خبراء تالية أو «حجزت للتقرير»،",'V0330 tip')
_v27("<small>آخر جلسة ${esc(x.s.date)}</small>${ro()?'':`<br><button class=\"primary\" style=\"padding:3px 10px;font-size:12px;margin-top:3px\" data-act=\"roll\"",
     "<small>آخر جلسة ${esc(x.s.date)}</small>${x.exp?'<br><span class=\"tag\">جلسة خبراء</span>':''}${ro()?'':`<br><button class=\"primary\" style=\"padding:3px 10px;font-size:12px;margin-top:3px\" data-act=\"roll\"",'V0330 item tag')

# ===== v0.0331 (28-12-2026): زر «إيقاف الحساب» / «إعادة التفعيل» =====
# الكود في source/suspend.js، والخادم: إجراءا suspend و activate في supabase/functions/admin-users. الاختبار: node source/tests/suspend_test.js
assert appjs.count('bootAuth();\n')==1,'V0331 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'suspend.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
_v27("<td><span class=\"tag\">${esc(s.status||'نشط')}</span></td><td>${delBtn('staff',s.id)}</td>",
     "<td>${staffAccTag(s)}</td><td>${staffAccBtn(s)}${delBtn('staff',s.id)}</td>",'V0331 staff row')
_v27("staff:data.staff.map(s=>{const l=staffFull(s)||s.name||'';","staff:data.staff.filter(s=>!isSusp(s)).map(s=>{const l=staffFull(s)||s.name||'';",'V0331 voice staff')
_v27("<div class=\"grid2\">${inp('code','كود الموظف')}","${isSusp(s)?`<div class=\"tag\" style=\"display:block;background:var(--red-soft);color:var(--red);margin-bottom:8px\">${esc(suspTxt(s))}</div>`:''}<div class=\"grid2\">${inp('code','كود الموظف')}",'V0331 staff card')

# ===== v0.0332 (28-12-2026): أسباب الإيقاف قائمة اختيار (15 سبباً، و«أخرى» بخانة نص) في نافذة الإيقاف. الكود في source/suspend.js =====

# ===== v0.0333 (28-12-2026): زر «تقرير بالاستئناف / التمييز» في القضايا الجزائية (جنح، جنايات، مخالفات) =====
# يُنشئ درجة الطعن التالية بلا جلسة (قيد reported) فتظهر في «الجلسات غير المرحّلة» بوسم «بانتظار جلسة» حتى تُضاف أول جلسة.
# الكود في source/crim_report.js، والاختبار: node source/tests/crim_report_test.js
assert appjs.count('bootAuth();\n')==1,'V0333 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'crim_report.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
_v27("${noApRec(code,effVerdictDeg(d))}","${noApRec(code,effVerdictDeg(d))}${crrRec(code,d)}",'V0333 hear')
# v0.0334 (28-12-2026): الزر بجوار «تعديل الدرجة» في شريط أزرار الدرجة (طلب المدير)، ويبقى في قائمة «الطعون»
_v27('data-act="editdeg" data-code="${esc(code)}" data-deg="${d.deg}">تعديل الدرجة</button>','data-act="editdeg" data-code="${esc(code)}" data-deg="${d.deg}">تعديل الدرجة</button>${crrBtn(code,d)}','V0334 next to edit')
_v27('data-act="noappeal" data-code="${esc(x.k.code)}" data-deg="${x.d.deg}">لم يتم الطعن</button>`}',
     'data-act="noappeal" data-code="${esc(x.k.code)}" data-deg="${x.d.deg}">لم يتم الطعن</button>${crrBtn(x.k.code,x.d,1)}`}','V0333 appeal list')
# v0.0335 (28-12-2026، قاعدة المدير): الرقم الآلي لا يتغير في جميع الدرجات: إلا عند الإحالة لدائرة أخرى: «+ إضافة درجة تقاضٍ» وزر التقرير ينقلانه من آخر درجة، والخانة قابلة للتعديل
_v27("${degFields({status:'متداولة',date:today()})}","${degFields({status:'متداولة',date:today(),auto:crrAuto(code)})}${crrAuto(code)?'<div class=\"muted\" style=\"margin-top:6px\">الرقم الآلي منقول من الدرجة السابقة لأنه لا يتغير بين الدرجات. غيّره فقط إن أُحيلت القضية إلى دائرة أخرى.</div>':''}",'V0335 newdeg auto')
# المخالفات جزائية أيضاً: ميعاد الاستئناف والتمييز الجزائي لها (لا الميعاد المدني)
assert appjs.count("/جنح|جناي|جزائ/.test(ty)")==2,'V0333 crim re'
appjs=appjs.replace("/جنح|جناي|جزائ/.test(ty)","/جنح|جناي|مخالف|جزائ/.test(ty)")

# ===== v0.0336 (28-12-2026): «القرار السابق» في شاشة الجلسات إذا لم يُكتب قرار الجلسة. الكود في source/prev_dec.js =====
assert appjs.count('bootAuth();\n')==1,'V0336 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'prev_dec.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)
_v27("<td>${esc(x.s.decision)}</td><td>${waBtn(x.code,x.s,x.d)}</td>","${sesDecTd(x)}<td>${waBtn(x.code,x.s,x.d)}</td>",'V0336 hear row')
html=html.replace('</head>','<style id="prevDec">table.mc .pdlab{display:none}.pddate{white-space:nowrap}</style></head>',1)

# ===== v0.0337-0.0338 (28-12-2026): تنبيه عند إدخال جلسة يوم جمعة أو سبت (أُلغي تنبيه «بعد أكثر من سنة» في 0.0338). الكود في source/ses_date_warn.js =====
assert appjs.count('bootAuth();\n')==1,'V0337 boot'
appjs=appjs.replace('bootAuth();\n',open(os.path.join(HERE,'ses_date_warn.js'),encoding='utf-8').read()+'\nbootAuth();\n',1)

import hashlib as _h
# رقم الإصدار يزيد 0.0001 تلقائياً مع كل تغيير في الكود (يُحفظ في source/VERSION و source/VERSION_HASH)
_ch=_h.sha256((appjs+html).encode()).hexdigest()[:16]   # الكود + الشكل (CSS) معاً
_vf=os.path.join(HERE,'VERSION');_hf=os.path.join(HERE,'VERSION_HASH')
_num=open(_vf,encoding='utf-8').read().strip() if os.path.exists(_vf) else '0.0000'
_last=open(_hf,encoding='utf-8').read().strip() if os.path.exists(_hf) else None
if _last is not None and _last!=_ch:
    _num='%.4f'%(round(float(_num)+0.0001,4))
    open(_vf,'w',encoding='utf-8').write(_num+'\n')
if _last!=_ch: open(_hf,'w',encoding='utf-8').write(_ch+'\n')
_v=_h.sha256((appjs+html+_num).encode()).hexdigest()[:10]
# رقم الإصدار الظاهر للمستخدم (يُرفع يدوياً في source/VERSION مع كل تحديث: 0.0001 ثم 0.0002 ...)
APP_NUM=_num
# البصمة الداخلية _v تبقى لاكتشاف التحديث تلقائياً حتى لو نُسي رفع الرقم
appjs=appjs.replace('bootAuth();\n',"APP_V='"+_v+"';APP_NUM_S='"+APP_NUM+"';try{document.getElementById('appVer').textContent='الإصدار: "+APP_NUM+"';}catch(e){}\nbootAuth();\n",1)
open(OUT+'/version.json','w',encoding='utf-8').write('{"v":"'+_v+'","n":"'+APP_NUM+'"}\n')
import hashlib
v=hashlib.sha256(appjs.encode()).hexdigest()[:10]
open(OUT+'/index.html','w',encoding='utf-8').write(html.replace('__V__',v))
open(OUT+'/app.js','w',encoding='utf-8').write(appjs)
print('built',len(appjs),v)
