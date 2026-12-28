-- حذف ذاتي محدود بساعتين (21-12-2026)
-- مستخدم مُعلَّم في profiles.self_delete_2h يستطيع حذف جلسة أو قرار أو حكم أضافه بنفسه خلال ساعتين فقط.
-- المالك والمدير كما هما. باقي الموظفين: لا يحذفون جلسة أو حكماً، ولا يُفرغون قراراً، إلا وفق هذه القاعدة.
-- وقت الإضافة ومن أضاف يُسجَّلان في الخادم (لا من جهاز المستخدم):
--   الجلسة: cby / cat ، القرار: decBy / decAt ، الحكم: vby / vat (+ vprev: حالة الدرجة وتاريخ انتهائها قبل الحكم)

alter table public.profiles add column if not exists self_delete_2h boolean not null default false;

create or replace function public.kw_now_text() returns text
language sql stable set search_path = '' as $$
  select to_char(now() at time zone 'Asia/Kuwait', 'YYYY-MM-DD"T"HH24:MI:SS') || '+03:00'
$$;

-- هل مضى على الوقت أقل من ساعتين (بتوقيت الخادم)
create or replace function public.sd_fresh(t text) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if t is null or t = '' then return false; end if;
  return t::timestamptz > now() - interval '2 hours';
exception when others then return false;
end $$;

create or replace function public.degrees_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  uid uuid := auth.uid();
  u text;
  od jsonb; nd jsonb;
  is_adm boolean := false; can_sd boolean := false;
  ts text := public.kw_now_text();
  s jsonb; os jsonb; ov jsonb; nv jsonb; strip3 jsonb;
  o_sessions jsonb; n_sessions jsonb;
  o_map jsonb := '{}'::jsonb; n_sids jsonb := '{}'::jsonb;
  o_nosid jsonb := '[]'::jsonb;
  o_nosid_count int; n_nosid_count int := 0; k int := 0;
  out_arr jsonb := '[]'::jsonb;
  od_t text; nd_t text; key text;
begin
  if uid is null then return new; end if;
  u := uid::text;
  nd := coalesce(new.data, '{}'::jsonb);
  if tg_op = 'INSERT' then
    perform 1 from public.degrees d where d.id = new.id;
    if found then return new; end if;   -- upsert على سجل موجود: يُعالج في UPDATE
    od := '{}'::jsonb;
  else
    od := coalesce(old.data, '{}'::jsonb);
  end if;

  is_adm := coalesce(public.is_admin(), false);
  select coalesce(p.self_delete_2h, false) into can_sd from public.profiles p where p.id = uid and p.active;
  can_sd := coalesce(can_sd, false);

  o_sessions := case when jsonb_typeof(od->'sessions') = 'array' then od->'sessions' else '[]'::jsonb end;
  n_sessions := case when jsonb_typeof(nd->'sessions') = 'array' then nd->'sessions' else '[]'::jsonb end;

  for s in select value from jsonb_array_elements(o_sessions) loop
    if coalesce(s->>'sid', '') <> '' then o_map := o_map || jsonb_build_object(s->>'sid', s);
    else o_nosid := o_nosid || jsonb_build_array(s); end if;
  end loop;
  o_nosid_count := jsonb_array_length(o_nosid);
  for s in select value from jsonb_array_elements(n_sessions) loop
    if coalesce(s->>'sid', '') <> '' then n_sids := n_sids || jsonb_build_object(s->>'sid', true);
    else n_nosid_count := n_nosid_count + 1; end if;
  end loop;

  -- 1) الحذف: مقيد لغير المالك والمدير
  if not is_adm then
    for key in select jsonb_object_keys(o_map) loop
      if not (n_sids ? key) then
        os := o_map->key;
        if not (can_sd and os->>'cby' = u and public.sd_fresh(os->>'cat')) then
          raise exception 'SELF_DELETE_DENIED: session' using errcode = '42501';
        end if;
      end if;
    end loop;
    if n_nosid_count < o_nosid_count then
      raise exception 'SELF_DELETE_DENIED: session' using errcode = '42501';
    end if;
    ov := od->'verdict'; nv := nd->'verdict';
    if jsonb_typeof(ov) = 'object' and coalesce(jsonb_typeof(nv), 'null') <> 'object' then
      if not (can_sd and ov->>'vby' = u and public.sd_fresh(ov->>'vat')) then
        raise exception 'SELF_DELETE_DENIED: verdict' using errcode = '42501';
      end if;
    end if;
  end if;

  -- 2) ختم من أضاف ومتى (من الخادم)، ومنع تغيير الختم القديم من الجهاز
  for s in select value from jsonb_array_elements(n_sessions) loop
    os := null;
    if coalesce(s->>'sid', '') <> '' then
      os := o_map->(s->>'sid');
      if os is null then
        s := s || jsonb_build_object('cby', u, 'cat', ts);
        if trim(coalesce(s->>'decision', '')) <> '' then
          s := s || jsonb_build_object('decBy', u, 'decAt', ts);
        else
          s := s - 'decBy' - 'decAt';
        end if;
      end if;
    else
      k := k + 1;
      if n_nosid_count = o_nosid_count then os := o_nosid->(k - 1); end if;
    end if;
    if os is not null then
      s := (s - 'cby' - 'cat') || jsonb_strip_nulls(jsonb_build_object('cby', os->'cby', 'cat', os->'cat'));
      od_t := trim(coalesce(os->>'decision', ''));
      nd_t := trim(coalesce(s->>'decision', ''));
      if nd_t = od_t then
        s := (s - 'decBy' - 'decAt') || jsonb_strip_nulls(jsonb_build_object('decBy', os->'decBy', 'decAt', os->'decAt'));
      elsif nd_t = '' then
        if not is_adm and not (can_sd and os->>'decBy' = u and public.sd_fresh(os->>'decAt')) then
          raise exception 'SELF_DELETE_DENIED: decision' using errcode = '42501';
        end if;
        s := s - 'decBy' - 'decAt';
      elsif od_t = '' then
        s := s || jsonb_build_object('decBy', u, 'decAt', ts);
      elsif os->>'decBy' = u then
        s := (s - 'decBy' - 'decAt') || jsonb_strip_nulls(jsonb_build_object('decBy', os->'decBy', 'decAt', os->'decAt'));
      else
        s := (s - 'decBy' - 'decAt') || jsonb_build_object('decBy', u);   -- عدّله غير من أضافه: لا يُحذف ذاتياً
      end if;
    end if;
    out_arr := out_arr || jsonb_build_array(s);
  end loop;
  if jsonb_typeof(nd->'sessions') = 'array' then
    nd := jsonb_set(nd, '{sessions}', out_arr);
  end if;

  ov := od->'verdict'; nv := nd->'verdict';
  if jsonb_typeof(nv) = 'object' then
    if coalesce(jsonb_typeof(ov), 'null') <> 'object' then
      nv := (nv - 'vby' - 'vat' - 'vprev') || jsonb_build_object('vby', u, 'vat', ts,
        'vprev', jsonb_build_object('status', coalesce(od->'info'->'status', '""'::jsonb), 'end', coalesce(od->'info'->'end', '""'::jsonb)));
    elsif (nv - 'vby' - 'vat' - 'vprev') = (ov - 'vby' - 'vat' - 'vprev') or ov->>'vby' = u then
      nv := (nv - 'vby' - 'vat' - 'vprev') || jsonb_strip_nulls(jsonb_build_object('vby', ov->'vby', 'vat', ov->'vat', 'vprev', ov->'vprev'));
    else
      nv := (nv - 'vby' - 'vat' - 'vprev') || jsonb_build_object('vby', u);
    end if;
    nd := jsonb_set(nd, '{verdict}', nv);
  end if;

  new.data := nd;
  return new;
end $$;

drop trigger if exists degrees_guard on public.degrees;
create trigger degrees_guard before insert or update on public.degrees
  for each row execute function public.degrees_guard();

-- تفعيل الميزة لحساب واحد (يُشغَّل بمعرّف الحساب):
-- update public.profiles set self_delete_2h = true where id = '<معرّف الحساب>';
