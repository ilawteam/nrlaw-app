// نص الإشعار: العنوان = اسم الموظف + ما فعله فعلاً + رقم الملف، ثم سطر النتيجة، ثم الأطراف، ثم المحكمة.
// (الصيغة التي اختارها المدير في 23-12-2026). لا يقرأ ولا يكتب في قاعدة البيانات إلا عبر الدوال الممرّرة إليه.

type Doc = { id: string; data: Record<string, any> } | null;
export type Loaders = {
  getDoc: (table: string, id: string) => Promise<Doc>;
  caseByCode: (code: string) => Promise<Doc>;
  lastDegreeInfo: (code: string) => Promise<Record<string, any> | null>;
};

const LRM = "\u200E", RLM = "\u200F";
// رقم الملف والتاريخ يُقرآن من اليسار كما في التطبيق (1014-31 و 23-12-2026) ولا ينقلبان بعد كلمة عربية
export const ltr = (s: string) => s ? LRM + String(s).replace(/[-\/]/g, (m) => LRM + m + LRM) + LRM : "";
const ISO = /^(\d{4})-(\d{2})-(\d{2})/;
export const dmy = (s: string) => { const m = ISO.exec(String(s || "")); return m ? ltr(`${m[3]}-${m[2]}-${m[1]}`) : String(s || ""); };
// رقم القضية على اليمين والسنة على اليسار: «58 - 2026»
export const caseNo = (s: string) => String(s || "").replace(/(\d+)\s*[-\/]\s*(\d{4})/g, (_, n, y) => `${n}${RLM} - ${RLM}${y}`);
const sp = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
export const clip = (s: unknown, n: number) => { const t = sp(s); return t.length > n ? t.slice(0, n - 1).trim() + "…" : t; };
const empty = (v: unknown) => { const t = sp(v); return !t || t === "—"; };
const val = (v: string) => (ISO.test(v) ? dmy(v) : v);
const personName = (d: Record<string, any> | undefined) => d ? sp(d.name || [d.fn1, d.fn2, d.fn3, d.fn4, d.fam].filter(Boolean).join(" ")) : "";
const JUDGING = /للحكم|حجز/;
const SHORT_LEVEL: Record<string, string> = { "المحكمة الكلية": "الكلية", "محكمة الاستئناف": "الاستئناف", "محكمة التمييز": "التمييز", "المحكمة الجزئية": "الجزئية" };

// ===== قراءة تفاصيل الحركة «الحقل: من «أ» إلى «ب» | ...» =====
type Seg = { label: string; kind: "change" | "add" | "del" | "edit" | "set"; from: string; to: string };
const HIDE = new Set(["vby", "vat", "editedBy", "editedAt", "cby", "cat", "decBy", "decAt", "whoId", "sid", "pendingApproval", "approvedBy", "approvedAt", "doneReqAt", "doneReqBy", "doneNote", "caseId", "hours", "scope", "at", "by", "src", "seenStaff", "seenAt", "ackStaff", "ackAt"]);
const LATIN_LABEL: Record<string, string> = {
  enName: "الاسم بالإنجليزية", en1: "الاسم بالإنجليزية", en2: "الاسم بالإنجليزية", en3: "الاسم بالإنجليزية", en4: "الاسم بالإنجليزية", enFam: "الاسم بالإنجليزية",
  area: "العنوان", street: "العنوان", block: "العنوان", bldName: "العنوان", bldNo: "العنوان", gov: "العنوان", zip: "العنوان",
  homePhone: "هاتف المنزل", cr: "السجل التجاري", coName: "اسم الشركة", coClients: "موكلون آخرون", circuit: "الدائرة", clientRole: "صفة الموكل",
};
export function parseDetails(details: string): Seg[] {
  const out: Seg[] = [];
  for (const raw of String(details || "").split(" | ")) {
    const i = raw.indexOf(": ");
    if (i < 0) continue;
    let label = raw.slice(0, i).trim();
    const rest = raw.slice(i + 2).trim();
    const last = label.split(" / ").pop() || label;
    if (label.startsWith("vprev") || HIDE.has(last)) continue;
    if (LATIN_LABEL[last]) label = label.replace(last, LATIN_LABEL[last]);
    else if (/^[A-Za-z]/.test(last)) continue;
    let m;
    if ((m = /^من «(.*)» إلى «(.*)»$/s.exec(rest))) out.push({ label, kind: "change", from: m[1], to: m[2] });
    else if ((m = /^تعديل «(.*)» إلى «(.*)»$/s.exec(rest))) out.push({ label, kind: "edit", from: m[1], to: m[2] });
    else if ((m = /^إضافة «(.*)»$/s.exec(rest))) out.push({ label, kind: "add", from: "", to: m[1] });
    else if ((m = /^حذف «(.*)»$/s.exec(rest))) out.push({ label, kind: "del", from: m[1], to: "" });
    else out.push({ label, kind: "set", from: "", to: rest });
  }
  return out;
}
const segText = (s: Seg) => {
  const lab = s.label.replace(/^بيانات الدرجة \/ /, "");
  if (s.kind === "change") return empty(s.from) ? `${lab}: ${val(s.to)}` : empty(s.to) ? `${lab}: حُذف «${val(s.from)}»` : `${lab}: من «${val(s.from)}» إلى «${val(s.to)}»`;
  if (s.kind === "add") return `${lab}: أضاف «${val(s.to)}»`;
  if (s.kind === "del") return `${lab}: حذف «${val(s.from)}»`;
  if (s.kind === "edit") return `${lab}: «${val(s.to)}»`;
  return empty(s.to) ? "" : `${lab}: ${val(s.to)}`;
};
const segsLine = (segs: Seg[], n = 3) => segs.map(segText).filter(Boolean).slice(0, n).join(" · ");

// ===== الجلسات =====
type Ses = { date: string; time: string; type: string; decision: string };
export function parseSession(s: string): Ses {
  const m = /^(\d{4}-\d{2}-\d{2})\s*(\d{1,2}:\d{2}\s*[AP]M)?\s*(جلسة\s+\S+)?\s*(.*)$/s.exec(sp(s));
  return m ? { date: m[1], time: sp(m[2]), type: sp(m[3]), decision: sp(m[4]) } : { date: "", time: "", type: "", decision: sp(s) };
}
const sesName = (s: Ses) => (/خبراء/.test(s.type) ? "جلسة خبراء" : "جلسة") + " " + dmy(s.date);
const decided = (d: string) => /^(حجز(ت)?)?(لل|ل)?حكم$/.test(sp(d).replace(/\s+/g, ""));

function sessionsChange(segs: Seg[]): { phrase: string; line: string } | null {
  const ss = segs.filter((s) => s.label === "الجلسات");
  if (!ss.length) return null;
  const added = ss.filter((s) => s.kind === "add").map((s) => parseSession(s.to));
  const removed = ss.filter((s) => s.kind === "del").map((s) => parseSession(s.from));
  const edits = ss.filter((s) => s.kind === "edit").map((s) => ({ a: parseSession(s.from), b: parseSession(s.to) }));
  // الترحيل يُحفظ: إضافة الجلسة نفسها بقرارها + حذف نسختها القديمة + إضافة الجلسة القادمة
  const dec: { s: Ses; was: string }[] = [];
  for (const r of removed.slice()) {
    const i = added.findIndex((x) => x.date === r.date && x.type === r.type && sp(x.decision) !== sp(r.decision) && !empty(x.decision));
    if (i >= 0) { dec.push({ s: added[i], was: r.decision }); added.splice(i, 1); removed.splice(removed.indexOf(r), 1); }
  }
  for (const e of edits) if (e.a.date === e.b.date && sp(e.a.decision) !== sp(e.b.decision) && !empty(e.b.decision)) dec.push({ s: e.b, was: e.a.decision });
  const restEdits = edits.filter((e) => !(e.a.date === e.b.date && sp(e.a.decision) !== sp(e.b.decision) && !empty(e.b.decision)));
  if (dec.length) {
    const d = dec[dec.length - 1].s;
    const next = added.filter((x) => x.date > d.date).sort((x, y) => x.date.localeCompare(y.date))[0];
    const judging = JUDGING.test(d.decision);
    const decTxt = decided(d.decision) ? "" : ": " + clip(d.decision, 45);
    if (next) {
      return { phrase: judging ? "رحّل الجلسة للحكم" : "رحّل الجلسة", line: `${sesName(d)}${decTxt} ← ${judging ? "الحكم" : "القادمة"} بجلسة ${dmy(next.date)}${/خبراء/.test(next.type) && !/خبراء/.test(d.type) ? " (خبراء)" : ""}` };
    }
    return { phrase: judging ? "حجز الجلسة للحكم" : "سجّل قرار الجلسة", line: `${sesName(d)}${decTxt || ": للحكم"}` };
  }
  if (added.length && !removed.length && !restEdits.length) {
    if (added.length === 1) { const s = added[0]; return { phrase: "أضاف جلسة", line: [sesName(s), empty(s.decision) ? "" : clip(s.decision, 50)].filter(Boolean).join(" · ") }; }
    const ds = added.map((s) => s.date).sort();
    return { phrase: `أضاف ${added.length} جلسات`, line: ds.slice(0, 3).map(dmy).join(" · ") + (ds.length > 3 ? " …" : "") };
  }
  if (removed.length && !added.length && !restEdits.length) {
    return { phrase: removed.length === 1 ? "حذف جلسة" : `حذف ${removed.length} جلسات`, line: removed.slice(0, 3).map(sesName).join(" · ") };
  }
  if (restEdits.length && !added.length && !removed.length) {
    const e = restEdits[0];
    if (e.a.date !== e.b.date || e.a.time !== e.b.time) return { phrase: "عدّل موعد الجلسة", line: `من ${dmy(e.a.date)}${e.a.time !== e.b.time ? " " + e.a.time : ""} إلى ${dmy(e.b.date)}${e.a.time !== e.b.time ? " " + e.b.time : ""}` };
    if (e.a.type !== e.b.type) return { phrase: "عدّل نوع الجلسة", line: `${sesName(e.b)}: ${e.b.type}` };
    return { phrase: "عدّل بيانات الجلسة", line: sesName(e.b) + (empty(e.b.decision) ? "" : " · " + clip(e.b.decision, 45)) };
  }
  // خليط (مثل نقل جلسة: حذف وإضافة بتاريخ آخر)
  if (removed.length === 1 && added.length === 1) return { phrase: "عدّل موعد الجلسة", line: `من ${dmy(removed[0].date)} إلى ${dmy(added[0].date)}` };
  return { phrase: "عدّل الجلسات", line: [...added.map((s) => "أضاف " + sesName(s)), ...removed.map((s) => "حذف " + sesName(s))].slice(0, 3).join(" · ") };
}

// ===== الحكم =====
function verdictPhrase(result: string) {
  const r = sp(result);
  if (r === "لصالحنا" || r === "ضدنا" || r === "لصالحنا جزئياً") return "حكم " + r;
  if (r === "شطب") return "حكم بالشطب";
  if (r === "وقف") return "حكم بالوقف";
  return "سجّل حكماً";
}

// ===== بيانات القضية: سطر الأطراف وسطر المحكمة =====
async function caseLines(L: Loaders, c: Doc, degInfo?: Record<string, any> | null) {
  if (!c) return { parties: "", court: "", code: "", url: "./" };
  const k = c.data || {};
  const cl = await L.getDoc("clients", String(k.clientId || ""));
  const di = degInfo || (await L.lastDegreeInfo(String(k.code || ""))) || {};
  const client = personName(cl?.data);
  const parties = clip([client, k.opponent ? "ضد " + sp(k.opponent) : ""].filter(Boolean).join(" "), 90);
  const lvl = SHORT_LEVEL[sp(di.level)] ?? sp(di.level);
  const court = [sp(k.subject), [lvl, sp(di.court), di.hall ? "(" + sp(di.hall) + ")" : ""].filter(Boolean).join(" "), di.no ? "رقم " + caseNo(sp(di.no)) : ""].filter(Boolean).join(" · ");
  return { parties, court, code: String(k.code || ""), url: "./#case=" + encodeURIComponent(c.id) };
}

const TYPE_ADD: Record<string, string> = { tx: "سنداً مالياً", contracts: "عقد أتعاب", invoices: "فاتورة", custody: "عهدة", transfers: "تحويلاً مالياً" };
const TYPE_DEF: Record<string, string> = { tx: "السند المالي", contracts: "عقد الأتعاب", invoices: "الفاتورة", custody: "العهدة", transfers: "التحويل المالي" };

export async function buildMessage(a: Record<string, any>, actor: string, L: Loaders): Promise<{ title: string; body: string; url: string; ref: string }> {
  const docId = String(a.docId || "");
  const action = sp(a.action);
  const segs = parseDetails(String(a.details || ""));
  const has = (lab: string) => segs.find((s) => s.label === lab || s.label.endsWith(" / " + lab));
  let phrase = "", line1 = "", parties = "", court = "", ref = "", url = "./";
  const customAction = action && !["إضافة", "تعديل", "حذف"].includes(action);
  const actionTxt = () => action.replace(/\d{4}-\d{2}-\d{2}/g, (d) => dmy(d));

  if (a.col === "degrees") {
    const code = docId.startsWith("deg-") ? docId.slice(4, docId.lastIndexOf("-")) : "";
    const n = docId.slice(docId.lastIndexOf("-") + 1);
    const deg = await L.getDoc("degrees", docId);
    const dd = deg?.data || a.prev || {};
    const r = await caseLines(L, await L.caseByCode(code), dd.info);
    parties = r.parties; court = r.court; ref = code;
    url = "./#hear=" + encodeURIComponent(code) + "&deg=" + encodeURIComponent(n);
    const v = dd.verdict || {};
    const vRes = has("الحكم / النتيجة"), vDate = has("الحكم / التاريخ"), vText = has("الحكم / المنطوق");
    const st = has("بيانات الدرجة / الحالة");
    const ses = sessionsChange(segs);
    if (action === "إضافة") {
      phrase = "أضاف درجة تقاضٍ";
      const i = dd.info || {};
      line1 = [sp(i.level), sp(i.type)].filter(Boolean).join(" · ");
    } else if (action === "حذف") {
      phrase = "حذف درجة تقاضٍ"; line1 = sp(a.label);
    } else if (vRes || vDate || vText) {
      const gone = (vRes && empty(vRes.to)) && (!vDate || empty(vDate.to));
      if (gone) { phrase = "حذف الحكم"; line1 = [vRes ? sp(vRes.from) : "", vDate ? dmy(vDate.from) : ""].filter((x) => !empty(x)).join(" · "); }
      else {
        const first = vRes ? empty(vRes.from) : (vDate ? empty(vDate.from) : false);
        phrase = first ? verdictPhrase(v.result) : (v.result ? "عدّل الحكم: " + sp(v.result) : "عدّل الحكم");
        line1 = [v.date ? dmy(v.date) : "", clip(v.text, 70)].filter(Boolean).join(" · ");
      }
    } else if (ses) {
      phrase = ses.phrase; line1 = ses.line;
    } else if (st && sp(st.to) === "منتهية") {
      phrase = "أنهى الدرجة"; line1 = segsLine(segs.filter((s) => s.label.startsWith("بيانات الدرجة")));
    } else if (st && sp(st.from) === "منتهية") {
      phrase = "أعاد فتح الدرجة"; line1 = segText(st);
    } else if (segs.some((s) => s.label.startsWith("بيانات الدرجة"))) {
      phrase = "عدّل بيانات الدرجة"; line1 = segsLine(segs.filter((s) => s.label.startsWith("بيانات الدرجة")));
    } else if (customAction) {
      phrase = actionTxt();
    } else {
      phrase = "عدّل الدرجة"; line1 = segsLine(segs);
    }
  } else if (a.col === "cases") {
    const c = await L.getDoc("cases", docId);
    const r = await caseLines(L, c || (a.prev ? { id: docId, data: a.prev } : null));
    parties = r.parties; court = r.court; url = c ? r.url : "./"; ref = r.code || String(a.label || "").split(" — ").pop() || "";
    const st = has("الحالة"), endD = has("تاريخ الانتهاء"), mv = has("حركة الملف"), fol = has("ملاحظة متابعة");
    if (action === "إضافة") {
      phrase = "أضاف قضية جديدة";
      line1 = [sp(c?.data?.subject), sp(c?.data?.fileNo)].filter(Boolean).join(" · ");
    } else if (action === "حذف") {
      phrase = "حذف القضية"; line1 = sp(a.label);
    } else if (customAction) {
      phrase = actionTxt(); line1 = segsLine(segs);
    } else if (st && sp(st.to) === "منتهية") {
      phrase = "أنهى القضية"; line1 = [segText(st), endD && !empty(endD.to) ? dmy(endD.to) : ""].filter(Boolean).join(" · ");
    } else if (st && sp(st.from) === "منتهية") {
      phrase = "أعاد فتح القضية"; line1 = segText(st);
    } else if (mv && mv.kind === "add" && segs.length === 1) {
      phrase = "سلّم الملف"; line1 = mv.to.replace(/\d{4}-\d{2}-\d{2}/g, (d) => "· " + dmy(d));
    } else if (fol && segs.length === 1) {
      phrase = "أضاف ملاحظة متابعة"; line1 = clip(fol.to, 80);
    } else {
      phrase = "عدّل القضية"; line1 = segsLine(segs);
    }
  } else if (a.col === "clients") {
    const c = await L.getDoc("clients", docId);
    const nm = personName(c?.data) || sp(a.label);
    ref = "";
    parties = "الموكل " + nm + (c?.data?.code ? " (" + ltr(sp(c.data.code)) + ")" : "");
    court = c?.data?.phone ? "هاتف " + ltr(sp(c.data.phone)) : "";
    url = "./#client=" + encodeURIComponent(docId);
    const poa = has("التوكيلات");
    if (action === "إضافة") { phrase = "أضاف موكلاً جديداً"; line1 = nm; parties = c?.data?.code ? "الكود " + ltr(sp(c.data.code)) : ""; }
    else if (action === "حذف") { phrase = "حذف الموكل"; line1 = sp(a.label); parties = ""; }
    else if (action === "رفع ملف توكيل") { phrase = "رفع ملف توكيل"; line1 = sp(a.label); }
    else if (action === "عرض ملف توكيل") { phrase = "فتح ملف توكيل"; line1 = sp(a.label); }
    else if (customAction) { phrase = actionTxt(); line1 = segsLine(segs); }
    else if (poa && segs.every((s) => s.label === "التوكيلات")) {
      phrase = poa.kind === "add" ? "أضاف توكيلاً" : poa.kind === "del" ? "حذف توكيلاً" : "عدّل توكيلاً";
      line1 = clip(poa.kind === "del" ? poa.from : poa.to, 60);
    } else { phrase = "عدّل بيانات الموكل"; line1 = segsLine(segs); }
  } else if (a.col === "tasks") {
    const t = await L.getDoc("tasks", docId);
    const td = t?.data || {};
    const st = await L.getDoc("staff", String(td.staffId || ""));
    const who = personName(st?.data);
    const title = clip(td.title || a.label, 60);
    url = "./#task=" + encodeURIComponent(docId);
    const info = [who ? "أوكل إلى " + who : "", td.due ? "ينتهي " + dmy(td.due) : "", td.priority === "عاجل" ? "عاجل" : ""].filter(Boolean).join(" · ");
    const status = has("الحالة"), ackd = has("بدأ العمل (تأكيد الاستلام)"), seen = has("اطلع على الإجراء"), note = has("الإفادة");
    const raw = String(a.details || "");
    if (action === "إضافة") { phrase = who ? "أوكل إجراءً إلى " + who : "أضاف إجراءً"; line1 = title; parties = info.replace(/^أوكل إلى [^·]*(· )?/, ""); }
    else if (action === "حذف") { phrase = "حذف إجراءً"; line1 = clip(a.label, 60); }
    else if (ackd) { phrase = "استلم الإجراء وبدأ العمل"; line1 = title; }
    else if (seen) { phrase = "اطّلع على الإجراء"; line1 = title; }
    else if (status && sp(status.to) === "منجز") {
      phrase = /pendingApproval: من «[^»]*» إلى «true»/.test(raw) ? "أنجز الإجراء (بانتظار الاعتماد)" : "أنجز الإجراء";
      line1 = title + (td.doneNote ? " · " + clip(td.doneNote, 50) : "");
    } else if (/pendingApproval: من «true» إلى «false»/.test(raw) && /approvedBy:/.test(raw)) { phrase = "اعتمد إنجاز الإجراء"; line1 = title; }
    else if (status) { phrase = "غيّر حالة الإجراء"; line1 = title + " · " + segText(status); }
    else if (note && segs.length === 1) { phrase = "أضاف إفادة على الإجراء"; line1 = title + " · " + clip(note.to, 50); }
    else if (has("أوكل إلى")) { phrase = "أعاد إسناد الإجراء إلى " + (who || sp(has("أوكل إلى")!.to)); line1 = title; }
    else if (!segs.length && /caseId:/.test(raw)) { phrase = "ربط الإجراء بقضية"; line1 = title; }
    else if (customAction) { phrase = actionTxt(); line1 = title; }
    else { phrase = "عدّل الإجراء"; line1 = [title, segsLine(segs.filter((s) => s.label !== "الإجراء"), 2)].filter(Boolean).join(" · "); }
    if (!parties && action !== "إضافة") parties = info;
    if (td.caseId) {
      const r = await caseLines(L, await L.getDoc("cases", String(td.caseId)));
      if (r.code) { ref = r.code; court = r.parties; }
    }
  } else {
    const col = String(a.col || "");
    phrase = action === "إضافة" ? "أضاف " + (TYPE_ADD[col] || "سجلاً") : action === "حذف" ? "حذف " + (TYPE_DEF[col] || "سجلاً") : customAction ? actionTxt() : "عدّل " + (TYPE_DEF[col] || "سجلاً");
    const amt = has("المبلغ"), cl = has("الموكل");
    line1 = [sp(a.label), amt && !empty(amt.to) ? "المبلغ " + amt.to : ""].filter(Boolean).join(" · ");
    parties = cl && !empty(cl.to) ? "الموكل " + cl.to : (action === "تعديل" ? segsLine(segs, 2) : "");
    url = "./#fin=1";
  }
  const title = clip(`${actor}: ${phrase}${ref ? " " + ltr(ref) : ""}`, 110);
  const body = [line1, parties, court].map((x) => sp(x)).filter((x) => x && x !== "—").join("\n");
  return { title, body, url, ref };
}
