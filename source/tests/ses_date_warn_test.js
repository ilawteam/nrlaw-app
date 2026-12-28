// اختبار v0.0337: node source/tests/ses_date_warn_test.js (بيانات وهمية فقط)
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'../ses_date_warn.js'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
let asked=[],answer=true;const confirm=m=>{asked.push(m);return answer;};const today=()=>'2026-12-29';
let calls=[];const FORM_H={ses:async()=>calls.push('ses'),sesedit:async()=>calls.push('edit')};let doRoll=async()=>{calls.push('roll');return true;};
const HEAR={'9-1':[{deg:1,sessions:[{sid:'a',date:'2027-01-16'}]}]};const findSesIx=(ss,sid)=>ss.findIndex(x=>x.sid===sid);
eval(src.replace(/^const SDW_DAYS/m,'var SDW_DAYS'));
(async()=>{
assert.strictEqual(sesDateWarn('2027-01-04'),'','الاثنين بلا تنبيه');
assert(sesDateWarn('2027-01-08').includes('الجمعة'));
assert(sesDateWarn('2027-01-23').includes('السبت'));
assert(sesDateWarn('2028-01-17').includes('أكثر من سنة'));
assert.strictEqual(sesDateWarn('2027-12-29'),'','سنة بالضبط بلا تنبيه');
assert(sesDateWarn('2028-01-15').includes('السبت')&&sesDateWarn('2028-01-15').includes('سنة'),'الاثنان معاً');
answer=false;await FORM_H.ses({},{date:'2027-01-23'});assert.deepStrictEqual(calls,[],'إلغاء يمنع الحفظ');
answer=true;await FORM_H.ses({},{date:'2027-01-23'});assert.deepStrictEqual(calls,['ses']);
calls=[];asked=[];await FORM_H.ses({},{date:'2027-01-04'});assert.strictEqual(asked.length,0);
calls=[];answer=false;assert.strictEqual(await doRoll('9-1',1,'a','2026-12-29','',{date:'2028-03-01'}),false);assert.deepStrictEqual(calls,[]);
answer=true;await doRoll('9-1',1,'a','2026-12-29','',{date:'2028-03-01'});assert.deepStrictEqual(calls,['roll']);
calls=[];asked=[];answer=false;await FORM_H.sesedit({dataset:{code:'9-1',deg:'1',sid:'a'}},{date:'2027-01-16'});assert.deepStrictEqual(calls,['edit'],'تاريخ لم يتغير: لا سؤال');assert.strictEqual(asked.length,0);
calls=[];await FORM_H.sesedit({dataset:{code:'9-1',deg:'1',sid:'a'}},{date:'2027-01-22'});assert.deepStrictEqual(calls,[],'تعديل إلى جمعة مع إلغاء');
assert(app.includes('function sesDateWarn('),'مدمج في app.js');
assert(app.indexOf('function sesDateWarn(')>app.indexOf('FORM_H.sesedit=async'),'بعد تعريف النماذج');
console.log('ses_date_warn ok');
})().catch(e=>{console.error(e);process.exit(1);});
