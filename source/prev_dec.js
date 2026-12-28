// ===== v0.0336 (28-12-2026، طلب المدير): «القرار السابق» في شاشة الجلسات =====
// إذا لم يُكتب قرار الجلسة بعد، تعرض البطاقة قرار آخر جلسة سابقة في نفس الدرجة فيها قرار، بعنوان «القرار السابق».
// العرض فقط، لا تغيير في البيانات. الاختبار: node source/tests/prev_dec_test.js
function sesPrevDec(d,s){const k=sesKey(s);let best=null;(d&&d.sessions||[]).forEach(z=>{if(!z||z===s||!String(z.decision||'').trim())return;const zk=sesKey(z);if(zk<k&&(!best||zk>sesKey(best)))best=z;});return best;}
function sesDecTd(x){const own=String(x.s.decision||'').trim();if(own)return `<td>${esc(own)}</td>`;const p=sesPrevDec(x.d,x.s);if(!p)return '<td></td>';return `<td data-label="القرار السابق" title="القرار السابق"><span class="pdlab muted">القرار السابق: </span>${esc(String(p.decision).trim())} <small class="muted pddate">(${esc(p.date||'')})</small></td>`;}
