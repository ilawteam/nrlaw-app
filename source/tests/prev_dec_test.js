// اختبار v0.0336: node source/tests/prev_dec_test.js (بيانات وهمية فقط)
const fs=require('fs'),path=require('path'),assert=require('assert');
const pd=fs.readFileSync(path.join(__dirname,'../prev_dec.js'),'utf8');
const app=fs.readFileSync(path.join(__dirname,'../../app.js'),'utf8');
const timeKey=t=>String(t||'');const sesKey=s=>(s.date||'')+' '+timeKey(s.time);const esc=s=>String(s);
eval(pd.replace(/^\/\/.*$/mg,''));
const a={date:'2026-11-01',time:'09:00',decision:'للاطلاع'},b={date:'2026-12-22',time:'09:00',decision:'مد اجل'},c={date:'2026-12-29',time:'09:00',decision:''},e={date:'2026-12-25',time:'09:00',decision:'  '};
const d={sessions:[c,a,e,b]};
assert.strictEqual(sesPrevDec(d,c),b,'آخر قرار سابق');
let h=sesDecTd({d,s:c});assert(h.includes('data-label="القرار السابق"')&&h.includes('مد اجل')&&h.includes('2026-12-22'),h);
h=sesDecTd({d,s:{date:'2026-12-29',decision:'حجزت للحكم'}});assert.strictEqual(h,'<td>حجزت للحكم</td>');
assert.strictEqual(sesDecTd({d:{sessions:[c]},s:c}),'<td></td>');
assert.strictEqual(sesPrevDec(d,a),null,'لا قرار قبل أول جلسة');
assert(app.includes('${sesDecTd(x)}<td>${waBtn(x.code,x.s,x.d)}</td>'),'شاشة الجلسات تستخدم sesDecTd');
assert(fs.readFileSync(path.join(__dirname,'../../index.html'),'utf8').includes('table.mc .pdlab{display:none}'),'إخفاء التسمية المكررة في بطاقات الجوال');
console.log('prev_dec ok');
