-- 006: صاحب محل يطلب ينضم للمول من صفحة «للأعمال»، والطلب يوصل لصاحب السوق بس
create table public.join_requests(
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 2 and 50),
  area text not null check (length(area) between 2 and 40),
  phone text not null check (phone ~ '^07[0-9]{9}$'),
  -- مفاتيح أقسام المول: base, surface, water...
  sells text[] not null check (cardinality(sells) between 1 and 12 and array_to_string(sells, ',', '-') ~ '^[a-z]{2,12}(,[a-z]{2,12})*$'),
  status text not null default 'new' check (status in ('new','call','open','no')),
  shop_id text references public.shops(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table public.join_requests is 'أرقام أصحاب المحلات: تنقرا من صاحب السوق بس، والكتابة من join_mall بس';
create index join_time on public.join_requests(created_at desc);
create index join_shop on public.join_requests(shop_id) where shop_id is not null;

alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join'));

-- الجواب نفسه دائماً، حتى محد يعرف إذا رقم معيّن مقدّم طلب لو لا
create function public.join_mall(r jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare nm text; ar text; ph text; sl text[]; ip text; jid bigint;
  junk constant text := '[\u0001-\u001f\u007f<>\u200e\u200f\u202a-\u202e\u2066-\u2069]';
begin
  if jsonb_typeof(r) is distinct from 'object' or octet_length(r::text) > 2000 or jsonb_typeof(r->'sells') is distinct from 'array' then raise exception 'bad'; end if;
  nm := trim(regexp_replace(regexp_replace(coalesce(r->>'name',''), junk, ' ', 'g'), '\s+', ' ', 'g'));
  ar := trim(regexp_replace(regexp_replace(coalesce(r->>'area',''), junk, ' ', 'g'), '\s+', ' ', 'g'));
  ph := regexp_replace(coalesce(r->>'phone',''), '\D', '', 'g');
  select array_agg(distinct x order by x) into sl from jsonb_array_elements_text(r->'sells') x where x ~ '^[a-z]{2,12}$';
  if length(nm) not between 2 and 50 or length(ar) not between 2 and 40 or ph !~ '^07[0-9]{9}$' or coalesce(cardinality(sl),0) not between 1 and 12 then raise exception 'bad'; end if;

  perform pg_advisory_xact_lock(hashtext('join_mall'));
  -- نفس الطلب انرسل مرتين بسبب انقطاع: واحد يكفي
  if exists (select 1 from public.join_requests where phone = ph and name = nm and area = ar and sells = sl and created_at > now() - interval '1 day') then return; end if;

  -- حد للإغراق: الموبايل، الشبكة، والكل
  ip := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits where k = 'jp'||private.hash(ph)) >= 3
    or (ip <> '' and (select count(*) from private.hits where k = 'ji'||private.hash(ip) and at > now() - interval '1 hour') >= 6)
    or (select count(*) from public.join_requests where created_at > now() - interval '1 day') >= 300 then raise exception 'many'; end if;
  insert into private.hits(k) values ('jp'||private.hash(ph));
  if ip <> '' then insert into private.hits(k) values ('ji'||private.hash(ip)); end if;

  insert into public.join_requests(name, area, phone, sells) values (nm, ar, ph, sl) returning id into jid;
  perform private.tell(null, null, 'join', jid::text, 'محل يريد ينضم: ' || nm, ar || '، ' || ph);
end $$;

alter table public.join_requests enable row level security;
revoke all on public.join_requests from anon, authenticated;
grant all on public.join_requests to service_role;
grant select, delete, update(status, shop_id) on public.join_requests to authenticated;
create policy "join read" on public.join_requests for select to authenticated using ((select private.is_owner()));
create policy "join edit" on public.join_requests for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "join drop" on public.join_requests for delete to authenticated using ((select private.is_owner()));
revoke all on function public.join_mall(jsonb) from public, anon, authenticated;
grant execute on function public.join_mall(jsonb) to anon, authenticated;

-- النسخة الاحتياطية تاخذ طلبات الانضمام وياها
create or replace function public.export_all() returns jsonb language plpgsql stable security definer set search_path = ''
as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return jsonb_build_object('at', now(),
    'shops', (select coalesce(jsonb_agg(to_jsonb(s)),'[]') from public.shops s),
    'products', (select coalesce(jsonb_agg(to_jsonb(p)),'[]') from public.products p),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) - 'buyer' - 'user_id'),'[]') from public.orders o),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(r)),'[]') from public.reviews r),
    'joins', (select coalesce(jsonb_agg(to_jsonb(j)),'[]') from public.join_requests j),
    'site', (select coalesce(jsonb_object_agg(key, val),'{}') from public.site));
end $$;
