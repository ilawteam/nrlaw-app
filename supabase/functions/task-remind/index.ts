// تذكير الإجراءات: تُستدعى كل 15 دقيقة من مهمة مجدولة في قاعدة البيانات (pg_cron).
// 1) الموكل إليه: تذكير كل ساعتين ما دام الإجراء لم يُنجز (من 7 صباحاً إلى 10 مساءً بتوقيت الكويت).
// 2) المالك والمدير: تنبيه إذا لم يؤكد الموظف الاستلام خلال المهلة (عاجل: ساعتان، غيره: يوم)، ويتكرر مرة كل يوم.
// لا تقبل أي مدخلات، ولا تُرسل التذكير نفسه مرتين (مفتاح في جدول meta لكل تذكير).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

function serverKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"); if (legacy) return legacy;
  const single = Deno.env.get("SUPABASE_SECRET_KEY"); if (single) return single;
  const many = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  try { const o = JSON.parse(many); const v = o.default || Object.values(o)[0]; if (v) return String(v); } catch (_) { /* */ }
  if (many.startsWith("sb_secret_")) return many;
  throw new Error("no server key");
}
const ok = (b: unknown = { ok: true }) => new Response(JSON.stringify(b), { headers: { "Content-Type": "application/json" } });
const H = 3600 * 1000;
// رقم الملف والتاريخ يُقرآن من اليسار كما في التطبيق (1014-31 و 23-12-2026) ولا ينقلبان بعد كلمة عربية
const LRM = "\u200E";
const ltr = (s: string) => s ? LRM + String(s).replace(/[-\/]/g, (m) => LRM + m + LRM) + LRM : "";
const dmy = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? ltr(`${m[3]}-${m[2]}-${m[1]}`) : String(s || ""); };
const sp = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const ageTxt = (ms: number) => { const h = Math.floor(ms / H); return h >= 24 ? `${Math.floor(h / 24)} يوم` : h === 1 ? "ساعة" : h === 2 ? "ساعتين" : h >= 3 ? `${h} ${h <= 10 ? "ساعات" : "ساعة"}` : `${Math.max(1, Math.floor(ms / 60000))} دقيقة`; };

Deno.serve(async () => {
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), { auth: { persistSession: false } });
    const now = Date.now();
    const kwHour = new Date(now + 3 * H).getUTCHours();
    const dayTime = kwHour >= 7 && kwHour < 22;

    const { data: rows } = await db.from("tasks").select("id,data");
    const tasks = (rows || []).map((r) => ({ id: r.id as string, ...(r.data || {}) }) as Record<string, any>)
      .filter((t) => t.ackReq && t.staffId && t.status !== "منجز" && !isNaN(Date.parse(t.assignAt || "")));
    if (!tasks.length) return ok({ tasks: 0 });

    const { data: staff } = await db.from("staff").select("id,data");
    const staffMap = new Map((staff || []).map((s) => [s.id, s.data || {}]));
    const sName = (id: string) => { const d = staffMap.get(id) || {}; return sp([d.fn1, d.fn2, d.fn3, d.fn4, d.fam].filter(Boolean).join(" ") || d.name || "الموظف"); };
    const caseIds = [...new Set(tasks.map((t) => String(t.caseId || "")).filter(Boolean))];
    const { data: cs } = caseIds.length ? await db.from("cases").select("id,data").in("id", caseIds) : { data: [] };
    const caseMap = new Map((cs || []).map((c) => [c.id, c.data || {}]));
    const { data: cls } = await db.from("clients").select("id,data").in("id", [...new Set((cs || []).map((c) => String(c.data?.clientId || "")).filter(Boolean))].concat([""]));
    const clientName = new Map((cls || []).map((c) => [c.id, sp(c.data?.name || [c.data?.fn1, c.data?.fn2, c.data?.fn3, c.data?.fn4, c.data?.fam].filter(Boolean).join(" "))]));
    const { data: links } = await db.from("links").select("id,data");
    const usersOfStaff = (sid: string) => {
      const u = new Set<string>((links || []).filter((l) => l.data?.staffId === sid).map((l) => l.id));
      const su = (staffMap.get(sid) || {}).userId; if (su) u.add(String(su));
      return u;
    };
    const { data: profs } = await db.from("profiles").select("id,role,active");
    const active = new Map((profs || []).map((p) => [p.id, p.active ? p.role : null]));
    const admins = new Set((profs || []).filter((p) => p.active && ["owner", "admin"].includes(p.role)).map((p) => p.id));
    const { data: subs } = await db.from("push_subs").select("id,user_id,data");
    webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") || "mailto:office@nrlaw.app", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);

    const once = async (key: string) => !(await db.from("meta").insert({ id: key, data: { at: new Date().toISOString() } })).error;
    let sent = 0;
    const push = async (users: Set<string>, title: string, body: string, tag: string, url: string) => {
      const payload = JSON.stringify({ title, body, tag, url });
      for (const s of subs || []) {
        if (!users.has(s.user_id) || !active.get(s.user_id)) continue;
        try { await webpush.sendNotification(s.data, payload, { TTL: 3600, urgency: "high" }); sent++; }
        catch (e) { const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) await db.from("push_subs").delete().eq("id", s.id); }
      }
    };

    for (const t of tasks) {
      const age = now - Date.parse(t.assignAt);
      const acked = t.ackStaff === t.staffId;
      const url = "./#task=" + encodeURIComponent(t.id);
      const k = caseMap.get(String(t.caseId || "")) || {};
      const code = k.code ? " " + ltr(String(k.code)) : "";
      const parties = [clientName.get(String(k.clientId || "")) || "", k.opponent ? "ضد " + sp(k.opponent) : ""].filter(Boolean).join(" ");
      const info = [t.due ? "ينتهي " + dmy(t.due) : "", t.priority === "عاجل" ? "عاجل" : ""].filter(Boolean).join(" · ");

      // 1) تذكير الموكل إليه كل ساعتين حتى الإنجاز
      const n = Math.floor(age / (2 * H));
      if (n >= 1 && dayTime && await once(`rmd-a-${t.id}-${n}`)) {
        await push(usersOfStaff(t.staffId), (acked ? "تذكير: إجراء لم يُنجز بعد" : "تذكير: إجراء أُوكل إليك ولم تؤكد استلامه") + code,
          [sp(t.title), [`أُوكل إليك منذ ${ageTxt(age)}`, info].filter(Boolean).join(" · "), parties, acked ? "" : "افتح التطبيق واضغط «استلمت وبدأت العمل»"].filter(Boolean).join("\n"),
          "rmd-" + t.id, url);
      }
      // 2) تنبيه المالك والمدير عند تجاوز مهلة تأكيد الاستلام
      const limit = (t.priority === "عاجل" ? 2 : 24) * H;
      if (!acked && age > limit) {
        const d = Math.floor((age - limit) / (24 * H));
        if (await once(`rmd-o-${t.id}-${d}`)) {
          await push(admins, `${sName(t.staffId)}: لم يؤكد استلام الإجراء${code}`,
            [sp(t.title), [`أُوكل إليه منذ ${ageTxt(age)}`, t.seenStaff === t.staffId ? "اطّلع عليه ولم يؤكد" : "لم يطّلع عليه بعد", info].filter(Boolean).join(" · "), parties].filter(Boolean).join("\n"),
            "rmdo-" + t.id, url);
        }
      }
    }
    return ok({ tasks: tasks.length, sent });
  } catch (e) {
    return ok({ error: String((e as Error)?.message || e) });
  }
});
