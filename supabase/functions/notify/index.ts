// يرسل إشعاراً مختصراً لأجهزة المكتب عند كل إضافة أو تعديل أو حذف.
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

    // مرجع مختصر بدون أسماء الموكلين
    let type = TYPE_AR[a.col] || "سجل";
    let ref = "";
    const docId = String(a.docId || "");
    if (a.col === "degrees") {
      ref = docId.startsWith("deg-") ? docId.slice(4, docId.lastIndexOf("-")) : "";
      const m = String(a.details || "").match(/الجلسات: (إضافة|تعديل) «(\d{4}-\d{2}-\d{2})/);
      if (m) { type = "جلسة"; ref = ref + " — " + m[2]; }
      else if (/الحكم/.test(String(a.details || ""))) type = "حكم";
    } else if (a.col === "cases") {
      const { data: c } = await db.from("cases").select("data").eq("id", docId).maybeSingle();
      ref = c?.data?.code || "";
    } else if (a.col === "clients") {
      const { data: c } = await db.from("clients").select("data").eq("id", docId).maybeSingle();
      ref = c?.data?.lmsCode || c?.data?.code || "";
    } else if (a.col === "tasks") {
      const { data: t } = await db.from("tasks").select("data").eq("id", docId).maybeSingle();
      const caseId = t?.data?.caseId;
      if (caseId) { const { data: c } = await db.from("cases").select("data").eq("id", caseId).maybeSingle(); ref = c?.data?.code ? "قضية " + c.data.code : ""; }
    }
    const verb = VERB[a.action] || a.action || "عدّل";
    const body = burst ? `${actor} يقوم بعدة تعديلات الآن` : `${actor} ${verb} ${type}${ref ? " — " + ref : ""}`;

    // المستقبلون: كل الأعضاء النشطين ما عدا الفاعل، والمحاسبة للمالك والمدير فقط
    const { data: subs } = await db.from("push_subs").select("id,user_id,data");
    const { data: profs } = await db.from("profiles").select("id,role,active");
    const roleOf = new Map((profs || []).map((p) => [p.id, p.active ? p.role : null]));
    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:ilawteam@gmail.com", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
    const payload = JSON.stringify({ title: "مكتب المحامية نادية الرويعي", body, tag: burst ? "burst-" + a.by : (a.col + "-" + docId), url: "./" });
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
