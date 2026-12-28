// اختبارات «إجراء بالصوت»: node source/tests/voice_task_test.js  (من جذر المستودع)
// الأسماء كلها وهمية؛ لا بيانات موكلين في المستودع. «اليوم» في الاختبار: الأحد 27-12-2026.
const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'..','..','app.js'),'utf8');
const norm=app.slice(app.indexOf('function srchNorm'),app.indexOf('\n',app.indexOf('function srchNorm')));
const vt=fs.readFileSync(path.join(__dirname,'..','voice_task.js'),'utf8');
const VT=new Function(norm+'\n'+vt+'\nreturn VT;')();
const staff=[['s1','أ. محمود المختبر'],['s2','أ. سامي التجريبي'],['s3','أ. سامي الوهمي'],['s4','أ. فاتن أبو صخر']].map(([id,l])=>({id,label:l,toks:VT.nameToks(l)}));
const clients=[['c1','أمجد رائف سلوان التجريبي',1],['c2','هنادى وسيم التجريبي',1],['c3','ريمة صالح عبدالله',0],['c4','أمجد خالد الوهمي',0],['c5','زبيدة نعمان القرطاسي',1]].map(([id,l,a])=>({id,label:l,toks:VT.nameToks(l),active:!!a}));
const cases=[
 {id:'k1',code:'9001-1',clientIds:['c1'],oppToks:VT.nameToks('غادة مروان التجريبي'),active:true,nos:[{no:4321,y:2026,auto:'111222333'}]},
 {id:'k2',code:'9001-2',clientIds:['c1'],oppToks:VT.nameToks('شركة وهمية للتجارة'),active:false,nos:[{no:55,y:2025,auto:''}]},
 {id:'k3',code:'9002-1',clientIds:['c2'],oppToks:VT.nameToks('سالم المجرب'),active:true,nos:[{no:777,y:2026,auto:''}]},
 {id:'k5',code:'9005-1',clientIds:['c5'],oppToks:VT.nameToks('وزارة وهمية'),active:true,nos:[]}];
const ctx={today:'2026-12-27',staff,clients,cases,courts:[{name:'محكمة الأسرة',n:'محكمه الاسره'}],inCase:false};
let bad=0;const T=(s,exp,c)=>{const r=VT.vtParse(s,c||ctx);const fails=Object.keys(exp).filter(k=>JSON.stringify(r[k])!==JSON.stringify(exp[k]));
  if(fails.length){bad++;console.log('FAIL «'+s+'»',fails.map(k=>k+': '+JSON.stringify(r[k])+' ≠ '+JSON.stringify(exp[k])).join(' | '));}else console.log('ok   «'+s+'»');};
T('صورة طبق الأصل في قضية أمجد التجريبي، أوكله لمحمود، ينتهي الخميس، عاجل',{title:'صورة طبق الأصل',staff:'s1',client:'c1',due:'2026-12-31',priority:'عاجل',caseCands:['k1','k2']});
T('\u200Fصورة حكم\uFFFC للموكل هنادي، أوكله لسامي غداً',{title:'صورة حكم',client:'c2',kase:'k3',staff:null,staffCands:['s2','s3'],due:'2026-12-28'});
T('صورة حكم في القضية رقم 4321 لسنة 2026 اوكل الى الاستاذ سامي الوهمي خلال اسبوع',{title:'صورة حكم',client:'c1',kase:'k1',staff:'s3',due:'2027-01-03'});
T('تصوير الملف في قضية أمجد التجريبي ضد غادة بعد يومين',{title:'تصوير الملف',client:'c1',kase:'k1',due:'2026-12-29'});
T('مراجعة السكرتير للموكل أمجد',{title:'مراجعة السكرتير',client:null,clientCands:['c1','c4']});
T('شهادة بعدم حصول استئناف بتاريخ 2/1/2027 للموكلة زبيدة القرطاسي',{title:'شهادة بعدم حصول استئناف بتاريخ 2/1/2027',client:'c5',kase:'k5',due:null});
T('منطوق حكم + صيغة تنفيذية صادر 23/12/2026، تاريخ الانتهاء 5 يناير، أهميته عادية',{title:'منطوق حكم + صيغة تنفيذية صادر 23/12/2026',due:'2027-01-05',priority:'عادي'});
T('تسديد رسوم يبدأ من بكرة وينتهي بعد 10 أيام لم يبدأ بعد',{title:'تسديد رسوم',start:'2026-12-28',due:'2027-01-06',status:'لم يبدأ'});
T('تقديم طلب الى ادارة التنفيذ',{title:'تقديم طلب الى ادارة التنفيذ',staff:null,staffCands:[]});
T('صورة من الحكم المعلن الى فاتن أبو صخر نهاية الأسبوع مهم',{title:'صورة من الحكم المعلن',staff:'s4',due:'2026-12-31',priority:'مهم'});
T('اضف اجراء استلام ملف زبيدة القرطاسي',{title:'استلام ملف زبيدة القرطاسي',client:'c5'});
T('صورة حكم يوم الأحد القادم مهم جدا',{title:'صورة حكم',due:'2027-01-03',priority:'عاجل'});
T('مراجعة إدارة التنفيذ ينتهي 15/1',{title:'مراجعة إدارة التنفيذ',due:'2027-01-15'});
T('سحب الصيغة التنفيذية بعد أسبوعين متوقف',{title:'سحب الصيغة التنفيذية',due:'2027-01-10',status:'متوقف'});
T('إعلان الخصم في محكمة الأسرة',{title:'إعلان الخصم في محكمة الأسرة',court:'محكمة الأسرة'});
T('تصوير المستندات أوكله لسامي التجريبي ينتهي اليوم',{title:'تصوير المستندات',staff:'s2',due:'2026-12-27'},Object.assign({},ctx,{inCase:true,clients:[],cases:[],courts:[]}));
console.log(bad?bad+' فشل':'كل الاختبارات ناجحة');process.exit(bad?1:0);
