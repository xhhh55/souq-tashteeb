-- سوق التشطيب: كل الصلاحيات هنا، مو بالواجهة
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, anon;

create table public.shops(
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint shop_shape check (
    jsonb_typeof(data) = 'object' and coalesce(data->>'id','') = id
    and length(coalesce(data->>'name','')) between 1 and 50
    and coalesce(jsonb_typeof(data->'fee') = 'number' and (data->>'fee')::numeric between 0 and 1000000000, false)
    and coalesce(jsonb_typeof(data->'items') = 'array' and jsonb_array_length(data->'items') <= 200, false)
    and octet_length(data::text) < 400000)
);
create table public.members(
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','vendor')),
  shop_id text unique references public.shops(id) on delete cascade,
  email text not null,
  check ((role = 'vendor') = (shop_id is not null))
);
create table public.site(key text primary key check (key in ('ads','styles','settings')), val jsonb not null check (octet_length(val::text) < 2000000));
create table public.orders(
  id text primary key check (id ~ '^[A-Z0-9]{8}$'),
  shop_id text not null,
  buyer text not null,
  status text not null default 'new' check (status in ('new','ok','prep','ship','done','cancel')),
  hist jsonb not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index orders_shop on public.orders(shop_id, created_at desc);
create index orders_buyer on public.orders(buyer, created_at desc);
create index orders_time on public.orders(created_at desc);

create table private.hits(k text not null, at timestamptz not null default now());
create index hits_k on private.hits(k, at);
create table private.setup(code_hash text primary key, expires_at timestamptz not null);

create function private.is_owner() returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.members where user_id = (select auth.uid()) and role = 'owner') $$;
create function private.my_shop() returns text language sql stable security definer set search_path = ''
as $$ select shop_id from public.members where user_id = (select auth.uid()) $$;
create function private.hash(t text) returns text language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(t,'UTF8')),'hex') $$;
create function private.order_json(o public.orders) returns jsonb language sql stable set search_path = ''
as $$ select o.data || jsonb_build_object('id',o.id,'shopId',o.shop_id,'status',o.status,'hist',o.hist,'created',floor(extract(epoch from o.created_at)*1000)) $$;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_owner(), private.my_shop() to anon, authenticated;

alter table public.shops enable row level security;
alter table public.members enable row level security;
alter table public.site enable row level security;
alter table public.orders enable row level security;
alter table private.hits enable row level security;
alter table private.setup enable row level security;

revoke all on public.shops, public.members, public.site, public.orders from anon, authenticated;
grant select on public.shops, public.site to anon, authenticated;
grant insert, update, delete on public.shops, public.site to authenticated;
grant select on public.members, public.orders to authenticated;
grant all on public.shops, public.members, public.site, public.orders to service_role;

create policy "shops read" on public.shops for select using (true);
create policy "shops add" on public.shops for insert to authenticated with check ((select private.is_owner()));
create policy "shops edit" on public.shops for update to authenticated
  using ((select private.is_owner()) or id = (select private.my_shop())) with check ((select private.is_owner()) or id = (select private.my_shop()));
create policy "shops drop" on public.shops for delete to authenticated using ((select private.is_owner()));
create policy "site read" on public.site for select using (true);
create policy "site add" on public.site for insert to authenticated with check ((select private.is_owner()));
create policy "site edit" on public.site for update to authenticated using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "members read" on public.members for select to authenticated using (user_id = (select auth.uid()) or (select private.is_owner()));
create policy "orders read" on public.orders for select to authenticated using ((select private.is_owner()) or shop_id = (select private.my_shop()));

-- الزبون بلا حساب: جهازه يحمل رمز سري، والقاعدة تحفظ بصمته بس.
-- الأسماء والأسعار تنقرا من المحل، فما يكدر أحد يرسل سعر من عنده
create function public.place_order(o jsonb, secret text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare s jsonb; it jsonb; x jsonb; its jsonb := '[]'; tot numeric := 0; q numeric; c jsonb := o->'cust'; ph text; ip text; who text; r public.orders; oid text := o->>'id'; sid text := o->>'shopId';
begin
  if secret is null or length(secret) not between 32 and 200 or oid is null or oid !~ '^[A-Z0-9]{8}$' then raise exception 'bad'; end if;
  who := private.hash(secret);
  -- نفس الطلب انرسل مرتين بسبب انقطاع: يرجع الأول
  select * into r from public.orders where id = oid;
  if found then if r.buyer = who then return private.order_json(r); end if; raise exception 'taken'; end if;
  select data into s from public.shops where id = sid;
  if s is null then raise exception 'shop'; end if;
  if jsonb_typeof(o->'items') is distinct from 'array' or jsonb_array_length(o->'items') not between 1 and 100 then raise exception 'items'; end if;

  ph := regexp_replace(coalesce(c->>'phone',''), '\D', '', 'g');
  if ph !~ '^07[0-9]{9}$' or length(trim(coalesce(c->>'name',''))) not between 2 and 60 or length(coalesce(c->>'addr','')) not between 3 and 190
    or length(coalesce(c->>'floor','')) > 20 or length(coalesce(c->>'note','')) > 200 or coalesce(c->>'slot','') not in ('','am','pm','ev')
    or coalesce(jsonb_typeof(c->'day'),'number') <> 'number' then raise exception 'cust'; end if;

  for it in select * from jsonb_array_elements(o->'items') loop
    select e into x from jsonb_array_elements(s->'items') e where e->>'id' = it->>'i' limit 1;
    if x is null or jsonb_typeof(it->'p') is distinct from 'number' or (x->>'p')::numeric <> (it->>'p')::numeric then raise exception 'price'; end if;
    if jsonb_typeof(it->'q') is distinct from 'number' then raise exception 'items'; end if;
    q := round((it->>'q')::numeric, 3);
    if q <= 0 or q > 99999 then raise exception 'items'; end if;
    tot := tot + q * (x->>'p')::numeric;
    its := its || jsonb_build_object('i',x->>'id','n',x->>'n','u',x->>'u','d',x->>'d','p',x->'p','q',q,'r',left(coalesce(it->>'r',''),24));
  end loop;

  -- حد للإغراق: الموبايل، الجهاز، والشبكة
  ip := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits where k = 'p'||private.hash(ph) and at > now() - interval '1 hour') >= 20
    or (select count(*) from private.hits where k = 'b'||who and at > now() - interval '1 hour') >= 20
    or (ip <> '' and (select count(*) from private.hits where k = 'i'||private.hash(ip) and at > now() - interval '1 hour') >= 60) then raise exception 'many'; end if;
  insert into private.hits(k) values ('p'||private.hash(ph)),('b'||who);
  if ip <> '' then insert into private.hits(k) values ('i'||private.hash(ip)); end if;

  insert into public.orders(id, shop_id, buyer, hist, data) values (oid, sid, who,
    jsonb_build_array(jsonb_build_object('s','new','t',floor(extract(epoch from now())*1000))),
    jsonb_build_object('shopName',s->>'name','items',its,'fee',s->'fee','total',tot + (s->>'fee')::numeric,'pay','cash',
      'cust',jsonb_build_object('name',trim(c->>'name'),'phone',ph,'addr',c->>'addr','floor',coalesce(c->>'floor',''),'day',coalesce(c->'day','0'),'slot',coalesce(c->>'slot',''),'note',coalesce(c->>'note',''))))
  returning * into r;
  return private.order_json(r);
end $$;

create function public.my_orders(secret text) returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_agg(private.order_json(t) order by t.created_at desc),'[]') from (select * from public.orders where length(secret) >= 32 and buyer = private.hash(secret) order by created_at desc limit 100) t $$;

create function public.cancel_order(oid text, secret text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.orders;
begin
  update public.orders set status='cancel', hist = hist || jsonb_build_object('s','cancel','t',floor(extract(epoch from now())*1000))
    where id = oid and length(secret) >= 32 and buyer = private.hash(secret) and status = 'new' returning * into r;
  if not found then raise exception 'late'; end if;
  return private.order_json(r);
end $$;

-- المحل يغيّر حالة طلباته بس، والطلب المنتهي ما يرجع
create function public.set_status(oid text, st text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.orders;
begin
  if st is null or st not in ('ok','prep','ship','done','cancel') then raise exception 'bad'; end if;
  update public.orders set status = st, hist = hist || jsonb_build_object('s',st,'t',floor(extract(epoch from now())*1000))
    where id = oid and status not in ('done','cancel') and status <> st and jsonb_array_length(hist) < 20
      and (private.is_owner() or shop_id = private.my_shop()) returning * into r;
  if not found then raise exception 'denied'; end if;
  return private.order_json(r);
end $$;

-- دوال للخادم بس (إنشاء الحسابات)
create function public.srv_setup_ok(code text) returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from private.setup where code_hash = private.hash(code) and expires_at > now()) $$;
create function public.srv_setup_use(code text, uid uuid, mail text) returns boolean language plpgsql security definer set search_path = ''
as $$ begin
  delete from private.setup where code_hash = private.hash(code) and expires_at > now();
  if not found then return false; end if;
  insert into public.members(user_id, role, email) values (uid, 'owner', mail);
  return true;
end $$;
create function public.srv_user(mail text) returns uuid language sql stable security definer set search_path = ''
as $$ select id from auth.users where lower(email) = lower(mail) limit 1 $$;

revoke all on function public.place_order(jsonb,text), public.my_orders(text), public.cancel_order(text,text), public.set_status(text,text), public.srv_setup_ok(text), public.srv_setup_use(text,uuid,text), public.srv_user(text) from public, anon, authenticated;
grant execute on function public.place_order(jsonb,text), public.my_orders(text), public.cancel_order(text,text) to anon, authenticated;
grant execute on function public.set_status(text,text) to authenticated;
grant execute on function public.srv_setup_ok(text), public.srv_setup_use(text,uuid,text), public.srv_user(text) to service_role;

alter publication supabase_realtime add table public.shops, public.site, public.orders;

-- صور المنتجات والإعلانات
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('media','media',true,33554432,array['image/webp','image/jpeg','image/png','video/mp4','video/webm']);
create policy "media see" on storage.objects for select to authenticated using (bucket_id = 'media' and ((select private.is_owner()) or ((storage.foldername(name))[1] = 'shops' and (storage.foldername(name))[2] = (select private.my_shop()))));
create policy "media add" on storage.objects for insert to authenticated with check (bucket_id = 'media' and ((select private.is_owner()) or ((storage.foldername(name))[1] = 'shops' and (storage.foldername(name))[2] = (select private.my_shop()))));
create policy "media drop" on storage.objects for delete to authenticated using (bucket_id = 'media' and ((select private.is_owner()) or ((storage.foldername(name))[1] = 'shops' and (storage.foldername(name))[2] = (select private.my_shop()))));
