-- =====================================================================
-- نظام إدارة المكتب القانوني — إعداد قاعدة البيانات في Supabase
-- يُشغَّل مرة واحدة من SQL Editor ← New query ← لصق ← Run
-- =====================================================================

-- 1) ملفات المستخدمين والصلاحيات
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  role text not null default 'viewer' check (role in ('owner','admin','staff','viewer')),
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- أول مستخدم يُنشأ يصبح «owner» مفعّلاً، ومن بعده أي حساب جديد «عرض فقط» وغير مفعّل
-- حتى يفعّله المالك أو المدير من صفحة المستخدمين (الحسابات التي تُنشأ من داخل التطبيق تُفعّل فوراً بالصلاحية المختارة)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first boolean := not exists (select 1 from public.profiles);
begin
  insert into public.profiles(id,email,name,role,active)
  values (new.id, new.email, split_part(new.email,'@',1),
          case when first then 'owner' else 'viewer' end, first)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
-- المستخدم الذي أُنشئ قبل تشغيل هذا الملف
insert into public.profiles(id,email,name,role,active)
  select id,email,split_part(email,'@',1),'owner',true from auth.users
  where not exists (select 1 from public.profiles) order by created_at limit 1
on conflict (id) do nothing;
insert into public.profiles(id,email,name,role,active)
  select id,email,split_part(email,'@',1),'viewer',false from auth.users
on conflict (id) do nothing;

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;
create or replace function public.is_member() returns boolean
language sql stable as $$ select public.my_role() in ('owner','admin','staff','viewer') $$;
create or replace function public.can_write() returns boolean
language sql stable as $$ select public.my_role() in ('owner','admin','staff') $$;
create or replace function public.is_admin() returns boolean
language sql stable as $$ select public.my_role() in ('owner','admin') $$;
create or replace function public.is_owner() returns boolean
language sql stable as $$ select public.my_role() = 'owner' $$;

drop policy if exists p_read on public.profiles;
drop policy if exists p_admin on public.profiles;
create policy p_read on public.profiles for select using (public.is_member());
create policy p_admin on public.profiles for update using (public.is_owner()) with check (public.is_owner());
-- المدير يغيّر صلاحية/حالة حسابات «موظف» و«عرض فقط» فقط، ولا يرفع أحداً إلى مدير أو مالك
drop policy if exists p_mgr on public.profiles;
create policy p_mgr on public.profiles for update using (public.my_role() = 'admin' and role in ('staff','viewer')) with check (public.my_role() = 'admin' and role in ('staff','viewer'));

-- دالة ختم وقت التعديل ومن عدّل
create or replace function public.stamp_row() returns trigger
language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;

-- 2) جداول البيانات: كل سجل = مستند JSON (نفس بنية النظام الحالي)
do $$
declare
  t text;
  normal text[] := array['clients','cases','degrees','staff','tasks','hidden','meta','links','audit','trash'];
  adminonly text[] := array['tx','contracts','invoices','custody','transfers','staff_private'];
begin
  foreach t in array normal || adminonly loop
    execute format($f$
      create table if not exists public.%1$I (
        id text primary key,
        data jsonb not null,
        updated_at timestamptz not null default now(),
        updated_by uuid default auth.uid()
      );
      alter table public.%1$I enable row level security;
      alter table public.%1$I replica identity full;
      drop policy if exists r on public.%1$I;
      drop policy if exists i on public.%1$I;
      drop policy if exists u on public.%1$I;
      drop policy if exists d on public.%1$I;
    $f$, t);
    if t = any(adminonly) then
      execute format('create policy r on public.%1$I for select using (public.is_admin())', t);
      execute format('create policy i on public.%1$I for insert with check (public.is_admin())', t);
      execute format('create policy u on public.%1$I for update using (public.is_admin()) with check (public.is_admin())', t);
      execute format('create policy d on public.%1$I for delete using (public.is_admin())', t);
    elsif t in ('staff') then
      execute format('create policy r on public.%1$I for select using (public.is_member())', t);
      execute format('create policy i on public.%1$I for insert with check (public.is_admin())', t);
      execute format('create policy u on public.%1$I for update using (public.is_admin()) with check (public.is_admin())', t);
      execute format('create policy d on public.%1$I for delete using (public.is_admin())', t);
    elsif t in ('audit') then
      -- السجل: الكل يضيف، لا أحد يعدّل، المدير يقرأ، المالك فقط يحذف القديم
      execute format('create policy r on public.%1$I for select using (public.is_admin())', t);
      execute format('create policy i on public.%1$I for insert with check (public.is_member())', t);
      execute format('create policy d on public.%1$I for delete using (public.is_owner())', t);
    elsif t in ('trash') then
      execute format('create policy r on public.%1$I for select using (public.is_admin())', t);
      execute format('create policy i on public.%1$I for insert with check (public.is_admin())', t);
      execute format('create policy u on public.%1$I for update using (public.is_admin()) with check (public.is_admin())', t);
      execute format('create policy d on public.%1$I for delete using (public.is_admin())', t);
    elsif t in ('links') then
      execute format('create policy r on public.%1$I for select using (public.is_member())', t);
      execute format('create policy i on public.%1$I for insert with check (public.is_admin() or (public.is_member() and id = auth.uid()::text))', t);
      execute format('create policy u on public.%1$I for update using (public.is_admin() or id = auth.uid()::text) with check (public.is_admin() or id = auth.uid()::text)', t);
      execute format('create policy d on public.%1$I for delete using (public.is_admin())', t);
    else
      -- الموكلون، القضايا، الدرجات، الإجراءات...: الكل يقرأ، الموظف يضيف ويعدّل، المدير فقط يحذف
      execute format('create policy r on public.%1$I for select using (public.is_member())', t);
      execute format('create policy i on public.%1$I for insert with check (public.can_write())', t);
      execute format('create policy u on public.%1$I for update using (public.can_write()) with check (public.can_write())', t);
      execute format('create policy d on public.%1$I for delete using (public.is_admin())', t);
    end if;
    -- تحديث وقت التعديل ومن عدّل تلقائياً على الخادم
    execute format($f$
      create or replace trigger stamp_%1$s before insert or update on public.%1$I
      for each row execute function public.stamp_row();
    $f$, t);
  end loop;
end $$;


-- 3) قفل الترقيم المركزي (بديل acquire)
create or replace function public.next_number(counter_key text, local_max int)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.can_write() then raise exception 'not allowed'; end if;
  perform pg_advisory_xact_lock(hashtext('ctr:'||counter_key));
  select greatest(coalesce((data->>'last')::int,0), local_max) + 1 into n
    from public.meta where id = 'ctr-'||counter_key;
  if n is null then n := local_max + 1; end if;
  insert into public.meta(id,data) values ('ctr-'||counter_key, jsonb_build_object('last',n))
    on conflict (id) do update set data = jsonb_build_object('last',n);
  return n;
end $$;
grant execute on function public.next_number(text,int) to authenticated;

-- 4) التحديث اللحظي بين الأجهزة
do $$
declare t text;
begin
  foreach t in array array['clients','cases','degrees','staff','tasks','hidden','meta','links','tx','contracts','invoices','custody','transfers','staff_private'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- 5) منع أي وصول بدون تسجيل دخول
revoke all on all tables in schema public from anon;

-- 6) قفل قصير مشترك لتنسيق التعديلات المتزامنة (بديل acquire)
create or replace function public.acquire_lease(lease_key text, holder text, ttl_ms int)
returns boolean language plpgsql security definer set search_path = public as $$
declare cur jsonb; ok boolean;
begin
  if not public.can_write() then return false; end if;
  perform pg_advisory_xact_lock(hashtext('lk:'||lease_key));
  select data into cur from public.meta where id = 'lk-'||lease_key;
  ok := cur is null or (cur->>'holder') = holder or (cur->>'exp')::bigint < (extract(epoch from now())*1000)::bigint;
  if ok then
    insert into public.meta(id,data) values ('lk-'||lease_key, jsonb_build_object('holder',holder,'exp',(extract(epoch from now())*1000)::bigint + least(greatest(ttl_ms,1000),60000)))
      on conflict (id) do update set data = excluded.data;
  end if;
  return ok;
end $$;
grant execute on function public.acquire_lease(text,text,int) to authenticated;

-- 7) صلاحيات الوصول للمستخدمين المسجلين (قواعد RLS أعلاه هي التي تحدد ما يراه كل شخص)
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
revoke all on all tables in schema public from anon;

-- 8) صلاحيات حساب الخادم (تستخدمه دالة admin-users على الخادم فقط)
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all functions in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on functions to service_role;

-- 9) إقرارات السرية: كل مستخدم يضيف إقراره فقط، لا تعديل ولا حذف لأي أحد، المدير يقرأ الكل
create table if not exists public.acks (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
alter table public.acks enable row level security;
drop policy if exists r on public.acks;
drop policy if exists i on public.acks;
create policy r on public.acks for select using (split_part(id,':',1) = auth.uid()::text or public.is_admin());
create policy i on public.acks for insert with check (split_part(id,':',1) = auth.uid()::text and public.is_member());
create or replace trigger stamp_acks before insert or update on public.acks for each row execute function public.stamp_row();
revoke all on public.acks from anon;
grant select, insert on public.acks to authenticated;
revoke update, delete on public.acks from authenticated;
grant all on public.acks to service_role;

-- 10) الإشعارات
-- أجهزة الإشعارات: كل مستخدم يدير أجهزته فقط
create table if not exists public.push_subs (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists r on public.push_subs;
drop policy if exists i on public.push_subs;
drop policy if exists u on public.push_subs;
drop policy if exists d on public.push_subs;
create policy r on public.push_subs for select using (user_id = auth.uid());
create policy i on public.push_subs for insert with check (user_id = auth.uid() and public.is_member());
create policy u on public.push_subs for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy d on public.push_subs for delete using (user_id = auth.uid());
revoke all on public.push_subs from anon;
grant select, insert, update, delete on public.push_subs to authenticated;
grant all on public.push_subs to service_role;

-- عند كل حركة في السجل تُستدعى دالة الإشعارات على الخادم
create extension if not exists pg_net with schema extensions;
create or replace function public.notify_audit() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  if (new.data->>'col') in ('clients','cases','degrees','tasks','tx','contracts','invoices','custody','transfers') then
    perform net.http_post(
      url := 'https://bgzqendvisvuynbtgyuc.supabase.co/functions/v1/notify',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  end if;
  return new;
end $$;
drop trigger if exists audit_notify on public.audit;
create trigger audit_notify after insert on public.audit for each row execute function public.notify_audit();

-- =====================================================================
-- 11) ملفات المستندات (التوكيلات...): حاوية خاصة غير عامة
--     القراءة لأعضاء المكتب، الرفع لمن يملك صلاحية الإدخال، الحذف للمدير والمالك
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('docs', 'docs', false, 20971520, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists docs_read on storage.objects;
drop policy if exists docs_ins on storage.objects;
drop policy if exists docs_del on storage.objects;
-- مجلد lawyer-docs/ (هوية المحاماة: الهوية واعتماد التوقيع) للمالك والمدير فقط
create policy docs_read on storage.objects for select to authenticated using (bucket_id = 'docs' and public.is_member() and (name not like 'lawyer-docs/%' or public.is_admin()));
-- مجلد lawyer-poa/ (توكيل المحامين): القراءة للجميع، والرفع للمالك والمدير فقط
create policy docs_ins on storage.objects for insert to authenticated with check (bucket_id = 'docs' and public.can_write() and ((name not like 'lawyer-docs/%' and name not like 'lawyer-poa/%') or public.is_admin()));
create policy docs_del on storage.objects for delete to authenticated using (bucket_id = 'docs' and public.is_admin());

-- =====================================================================
-- 12) سجل الحركات لا يقبل انتحال مستخدم آخر: الحقل by يُفرض من الخادم = المستخدم الحالي
-- =====================================================================
create or replace function public.audit_force_by() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    new.data := jsonb_set(coalesce(new.data,'{}'::jsonb), '{by}', to_jsonb(auth.uid()::text), true);
  end if;
  return new;
end $$;
drop trigger if exists audit_force_by on public.audit;
create trigger audit_force_by before insert on public.audit for each row execute function public.audit_force_by();

-- =====================================================================
-- 13) ربط الحساب بالفرد: الموظف يربط نفسه مرة واحدة فقط وبشخص غير مربوط بحساب آخر
--     التعديل والتغيير بعد ذلك للمالك والمدير فقط
-- =====================================================================
drop policy if exists i on public.links;
drop policy if exists u on public.links;
create policy i on public.links for insert with check (
  public.is_admin()
  or (public.is_member() and id = auth.uid()::text
      and not exists (select 1 from public.links l where l.data->>'staffId' = links.data->>'staffId'))
);
create policy u on public.links for update using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
-- 12) تذكير الإجراءات: كل 15 دقيقة تُستدعى دالة task-remind على الخادم
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.unschedule(jobid) from cron.job where jobname = 'task-remind';
select cron.schedule('task-remind', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://bgzqendvisvuynbtgyuc.supabase.co/functions/v1/task-remind',
    body := '{}'::jsonb,
    headers := '{"Content-Type":"application/json"}'::jsonb
  );
$$);
