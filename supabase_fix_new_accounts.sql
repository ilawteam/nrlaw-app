-- =====================================================================
-- إصلاح: الحساب الجديد لا يُفعّل تلقائياً (يُشغَّل مرة واحدة في SQL Editor)
-- قبله: أي حساب يُنشأ في Supabase يصبح «موظف» مفعّلاً ويقرأ ويعدّل الموكلين والقضايا.
-- بعده: أي حساب يُنشأ خارج التطبيق يصبح «عرض فقط» وغير مفعّل، فلا يرى شيئاً حتى يفعّله المالك أو المدير.
-- لا يغيّر الحسابات الموجودة، ولا الحسابات التي تُنشأ من صفحة المستخدمين في التطبيق.
-- =====================================================================
alter table public.profiles alter column role set default 'viewer';
alter table public.profiles alter column active set default false;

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

-- للمراجعة: قائمة كل الحسابات وصلاحياتها وتاريخ إنشائها، للتأكد من عدم وجود حساب غريب
select p.email, p.name, p.role, p.active, u.created_at, u.last_sign_in_at
from public.profiles p join auth.users u on u.id = p.id
order by u.created_at;
