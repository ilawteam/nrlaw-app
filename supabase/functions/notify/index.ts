// يرسل إشعاراً تفصيلياً لأجهزة المكتب عند كل إضافة أو تعديل أو حذف.
// يُستدعى من قاعدة البيانات (عند كل حركة في سجل الحركات) ولا يقبل إلا معرّف حركة حديثة موجودة فعلاً.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const FIN = new Set(["tx", "contracts", "invoices", "custody", "transfers"]);
const ALLOWED = new Set(["clients", "cases", "degrees", "tasks", ...FIN]);
const TYPE_AR: Record<string, string> = {
  clients: "موكل", cases: "قضية", degrees: "درجة تقاضٍ", tasks: "إجراء",
  tx: "سند مالي", contracts: "عقد أتعاب", invoices: "فاتورة", custody: "عهدة", transfers: "تحويل مالي",
};
const VERB: Record<string, string> = { "إضافة": "أضاف", "تعديل": "عدّل", "حذف": "حذف" };

function serverKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"); if (legacy) return legacy;
  const single = Deno.env.get("SUPABASE_SECRET_KEY"); if (single) return single;
  const many = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  try { const o = JSON.parse(many); const v = o.default || Object.values(o)[0]; if (v) return String(v); } catch (_) { /* */ }
  if (many.startsWith("sb_secret_")) return many;
  throw new Error("no server key");
}
const ok = (b: unknown = { ok: true }) => new Response(JSON.stringify(b), { headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return ok({ skip: "method" });
    const { id } = await req.json().catch(() => ({}));
    if (!id || typeof id !== "string") return ok({ skip: "id" });
    const db = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), { auth: { persistSession: false } });

    const { data: row } = await db.from("audit").select("id,data,updated_at").eq("id", id).maybeSingle();
    if (!row) return ok({ skip: "missing" });
    if (Date.now() - new Date(row.updated_at).getTime() > 3 * 60 * 1000) return ok({ skip: "old" });
    const a = row.data || {};
    if (!ALLOWED.has(a.col)) return ok({ skip: "col" });

    // منع التكرار: كل حركة تُرسل مرة واحدة فقط
    const { error: dup } = await db.from("meta").insert({ id: "ntf-" + id, data: { at: new Date().toISOString() } });
    if (dup) return ok({ skip: "dup" });

    // منع سيل الإشعارات عند التعديلات الجماعية: أكثر من 6 حركات للشخص نفسه خلال دقيقة = إشعار ملخّص واحد
    const since = new Date(Date.now() - 60 * 1000).toISOString();
    const { count } = await db.from("audit").select("id", { count: "exact", head: true }).eq("updated_by", a.by).gte("updated_at", since);
    let burst = false;
    if ((count || 0) > 6) {
      const key = "ntfburst-" + a.by;
      const { data: b } = await db.from("meta").select("data").eq("id", key).maybeSingle();
      if (b && Date.now() - new Date(b.data.at).getTime() < 10 * 60 * 1000) return ok({ skip: "burst" });
      await db.from("meta").upsert({ id: key, data: { at: new Date().toISOString() } });
      burst = true;
    }

    // اسم الفاعل
    let actor = "أحد المستخدمين";
    const { data: link } = await db.from("links").select("data").eq("id", a.by).maybeSingle();
    if (link?.data?.staffId) {
      const { data: s } = await db.from("staff").select("data").eq("id", link.data.staffId).maybeSingle();
      const d = s?.data || {};
      actor = [d.fn1, d.fn2, d.fn3, d.fn4, d.fam].filter(Boolean).join(" ") || d.name || actor;
    } else {
      const { data: p } = await db.from("profiles").select("name,email").eq("id", a.by).maybeSingle();
      if (p) actor = (p.name && !p.name.includes("@")) ? p.name : String(p.email || "").split("@")[0];
    }

    // بيانات كاملة للإشعار + رابط يفتح الصفحة مباشرة
    const name = (d: Record<string, unknown> | undefined) => d ? String(d.name || [d.fn1, d.fn2, d.fn3, d.fn4, d.fam].filter(Boolean).join(" ") || "") : "";
    const getDoc = async (t: string, id: string) => id ? (await db.from(t).select("id,data").eq("id", id).maybeSingle()).data : null;
    const caseByCode = async (code: string) => code ? (await db.from("cases").select("id,data").eq("data->>code", code).limit(1).maybeSingle()).data : null;
    const caseLines = async (c: { id: string; data: Record<string, unknown> } | null, deg?: Record<string, unknown> | null) => {
      if (!c) return { head: "", line: "", url: "./" };
      const k = c.data || {};
      const cl = await getDoc("clients", String(k.clientId || ""));
      let degInfo = deg?.info as Record<string, unknown> | undefined;
      if (!degInfo) {
        const { data: ds } = await db.from("degrees").select("data").eq("data->>case", String(k.code || ""));
        const last = (ds || []).map((x) => x.data).sort((a, b) => Number(a.deg) - Number(b.deg)).pop();
        degInfo = last?.info;
      }
      const di = degInfo || {};
      const parts = [k.subject, [di.level, di.court, di.hall ? "(" + di.hall + ")" : ""].filter(Boolean).join(" "), di.no ? "رقم " + di.no : "", di.auto ? "آلي " + di.auto : ""].filter(Boolean);
      return {
        head: `القضية ${k.code || ""} — ${name(cl?.data) || ""}${k.opponent ? " ضد " + k.opponent : ""}`,
        line: parts.join(" | "),
        url: "./#case=" + encodeURIComponent(c.id),
      };
    };
    let type = TYPE_AR[a.col] || "سجل";
    let head = "", line = "", url = "./", ref = "";
    const docId = String(a.docId || "");
    const details = String(a.details || "");
    if (a.col === "degrees") {
      const code = docId.startsWith("deg-") ? docId.slice(4, docId.lastIndexOf("-")) : "";
      const n = docId.slice(docId.lastIndexOf("-") + 1);
      const deg = await getDoc("degrees", docId);
      if (/الجلسات:/.test(details)) type = "جلسة"; else if (/الحكم/.test(details)) type = "حكم";
      const r = await caseLines(await caseByCode(code), deg?.data);
      head = r.head; line = r.line; ref = code;
      url = "./#hear=" + encodeURIComponent(code) + "&deg=" + encodeURIComponent(n);
    } else if (a.col === "cases") {
      const r = await caseLines(await getDoc("cases", docId));
      head = r.head; line = r.line; url = r.url; ref = (await getDoc("cases", docId))?.data?.code || "";
    } else if (a.col === "clients") {
      const c = await getDoc("clients", docId);
      ref = c?.data?.lmsCode || c?.data?.code || "";
      head = `الموكل ${name(c?.data) || a.label || ""}${ref ? " (" + ref + ")" : ""}`;
      line = [c?.data?.phone ? "هاتف " + c.data.phone : ""].filter(Boolean).join(" | ");
      url = "./#client=" + encodeURIComponent(docId);
    } else if (a.col === "tasks") {
      const t = await getDoc("tasks", docId);
      const td = t?.data || {};
      const st = await getDoc("staff", String(td.staffId || ""));
      head = `الإجراء: ${td.title || a.label || ""}`;
      line = [st ? "أوكل إلى " + name(st.data) : "", td.due ? "ينتهي " + td.due : "", td.status ? "الحالة " + td.status : ""].filter(Boolean).join(" | ");
      if (td.caseId) { const r = await caseLines(await getDoc("cases", String(td.caseId))); if (r.head) line = r.head + (line ? "\n" + line : ""); }
      url = "./#task=" + encodeURIComponent(docId);
    } else {
      head = String(a.label || "");
      url = "./#fin=1";
    }
    const verb = VERB[a.action] || a.action || "عدّل";
    const fem = ["جلسة", "قضية", "درجة تقاضٍ", "فاتورة", "عهدة"].includes(type);
    const title = burst ? "تعديلات متعددة" : (a.action === "إضافة" ? `${type} ${fem ? "جديدة" : "جديد"}` : `${a.action || "تعديل"} ${type}`) + (ref ? " — " + ref : "");
    const bodyLines = burst ? [`${actor} يقوم بعدة تعديلات الآن`] : [`${actor} ${verb} ${type}`, head, line, details ? (details.length > 300 ? details.slice(0, 300) + "…" : details) : ""];
    const body = bodyLines.filter(Boolean).join("\n");

    // المستقبلون: كل الأعضاء النشطين ما عدا الفاعل، والمحاسبة للمالك والمدير فقط
    const { data: subs } = await db.from("push_subs").select("id,user_id,data");
    const { data: profs } = await db.from("profiles").select("id,role,active");
    const roleOf = new Map((profs || []).map((p) => [p.id, p.active ? p.role : null]));
    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:ilawteam@gmail.com", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
    const payload = JSON.stringify({ title, body, tag: burst ? "burst-" + a.by : (a.col + "-" + docId + "-" + Date.now()), url: burst ? "./" : url });
    let sent = 0;
    for (const s of subs || []) {
      if (s.user_id === a.by) continue;
      const role = roleOf.get(s.user_id);
      if (!role) continue;
      if (FIN.has(a.col) && !["owner", "admin"].includes(role)) continue;
      try { await webpush.sendNotification(s.data, payload, { TTL: 3600, urgency: "normal" }); sent++; }
      catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await db.from("push_subs").delete().eq("id", s.id); }
    }
    return ok({ sent });
  } catch (e) {
    return ok({ error: String((e as Error)?.message || e) });
  }
});
