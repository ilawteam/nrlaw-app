// دالة على خادم Supabase لإدارة حسابات الدخول.
// المالك: يدير كل الحسابات عدا حسابه. المدير: يدير حسابات «موظف» و«عرض فقط» فقط، ولا يمس حساب المالك أو مدير آخر.
// المفتاح السري (service role) موجود على الخادم فقط ولا يصل إلى أي جوال.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://ilawteam.github.io";
const DOMAIN = "nrlaw.app"; // اسم المستخدم بدون بريد يتحول إلى username@nrlaw.app
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// المفتاح السري يأتي من بيئة الخادم فقط (يدعم المفاتيح القديمة والجديدة)
function serverKey(): string {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const single = Deno.env.get("SUPABASE_SECRET_KEY");
  if (single) return single;
  const many = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  try { const o = JSON.parse(many); const v = o.default || Object.values(o)[0]; if (v) return String(v); } catch (_) { /* ليست JSON */ }
  if (many.startsWith("sb_secret_")) return many;
  throw new Error("لم يُعثر على المفتاح السري في بيئة الخادم");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method" });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serverKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json(401, { error: "يجب تسجيل الدخول" });
    const { data: who, error: werr } = await admin.auth.getUser(token);
    if (werr || !who?.user) return json(401, { error: "جلسة غير صالحة" });
    const { data: me } = await admin.from("profiles").select("role,active").eq("id", who.user.id).single();
    if (!me || !me.active || !["owner", "admin"].includes(me.role)) return json(403, { error: "هذه العملية للمالك والمدير فقط" });
    const isOwner = me.role === "owner";
    const allowedRoles = isOwner ? ["admin", "staff", "viewer"] : ["staff", "viewer"];
    // التأكد من أن الحساب المستهدف مسموح للمستخدم الحالي
    const canTouch = async (id: string) => {
      const { data: t } = await admin.from("profiles").select("role").eq("id", id).single();
      if (!t) return false;
      if (t.role === "owner") return false;
      return isOwner || ["staff", "viewer"].includes(t.role);
    };

    const b = await req.json();
    const action = String(b.action || "");
    const strong = (p: string) => typeof p === "string" && p.length >= 10;

    if (action === "create") {
      let login = String(b.login || "").trim().toLowerCase();
      if (!/^[a-z0-9._@-]{3,80}$/.test(login)) return json(400, { error: "اسم المستخدم: حروف إنجليزية وأرقام فقط (3 أحرف على الأقل)" });
      if (!strong(b.password)) return json(400, { error: "كلمة السر يجب أن تكون 10 أحرف على الأقل" });
      const role = allowedRoles.includes(b.role) ? b.role : "staff";
      const email = login.includes("@") ? login : `${login}@${DOMAIN}`;
      const { data, error } = await admin.auth.admin.createUser({
        email, password: b.password, email_confirm: true,
        user_metadata: { name: String(b.name || "").slice(0, 120) },
      });
      if (error) return json(400, { error: /already/i.test(error.message) ? "اسم المستخدم مستخدم من قبل" : error.message });
      const uid = data.user!.id;
      await admin.from("profiles").upsert({ id: uid, email, name: String(b.name || login).slice(0, 120), role, active: true });
      if (b.staffId) await admin.from("links").upsert({ id: uid, data: { staffId: String(b.staffId), at: new Date().toISOString() } });
      return json(200, { ok: true, id: uid, email });
    }
    if (action === "set_password") {
      if (!strong(b.password)) return json(400, { error: "كلمة السر يجب أن تكون 10 أحرف على الأقل" });
      if (b.id === who.user.id) return json(400, { error: "غيّر كلمة سرك من قائمة حسابي" });
      if (!(await canTouch(String(b.id)))) return json(403, { error: "لا تملك صلاحية تعديل هذا الحساب" });
      const { error } = await admin.auth.admin.updateUserById(String(b.id), { password: b.password });
      if (error) return json(400, { error: error.message });
      return json(200, { ok: true });
    }
    if (action === "delete") {
      if (b.id === who.user.id) return json(400, { error: "لا يمكنك حذف حسابك" });
      if (!(await canTouch(String(b.id)))) return json(403, { error: "لا تملك صلاحية حذف هذا الحساب" });
      const { error } = await admin.auth.admin.deleteUser(String(b.id));
      if (error) return json(400, { error: error.message });
      await admin.from("links").delete().eq("id", String(b.id));
      return json(200, { ok: true });
    }
    // v0.0331: إيقاف الحساب مؤقتاً وإعادة تفعيله (لا يُحذف شيء)
    // الإيقاف: الحساب «موقوف» في التطبيق + حظر الدخول على الخادم، فتنتهي جلساته المفتوحة ولا يستطيع الدخول ولا تصله الإشعارات.
    if (action === "suspend" || action === "activate") {
      const id = String(b.id || "");
      if (!id) return json(400, { error: "الحساب غير محدد" });
      if (id === who.user.id) return json(400, { error: "لا يمكنك إيقاف حسابك" });
      if (!(await canTouch(id))) return json(403, { error: "لا تملك صلاحية تعديل هذا الحساب" });
      const on = action === "activate";
      const { error: e1 } = await admin.from("profiles").update({ active: on }).eq("id", id);
      if (e1) return json(400, { error: e1.message });
      const { error: e2 } = await admin.auth.admin.updateUserById(id, { ban_duration: on ? "none" : "876000h" });
      if (e2) return json(400, { error: e2.message });
      return json(200, { ok: true, active: on });
    }
    return json(400, { error: "عملية غير معروفة" });
  } catch (e) {
    return json(500, { error: String((e as Error)?.message || e) });
  }
});
