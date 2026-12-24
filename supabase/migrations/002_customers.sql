-- حسابات الزبائن: دخول برقم الموبايل وكود، بلا كلمة سر
create table public.customers(
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique check (phone ~ '^07[0-9]{9}$'),
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 6000),
  created_at timestamptz not null default now()
);
alter table public.customers enable row level security;
revoke all on public.customers from anon, authenticated;
grant select on public.customers to authenticated;
grant update(data) on public.customers to authenticated;
grant all on public.customers to service_role;
-- كل زبون يشوف بياناته بس. حتى صاحب السوق ما يشوف قائمة الزبائن
create policy "customer read" on public.customers for select to authenticated using (user_id = (select auth.uid()));
create policy "customer edit" on public.customers for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.orders add column user_id uuid references auth.users(id) on delete set null;
create index orders_user on public.orders(user_id, created_at desc) where user_id is not null;

-- الأكواد: تنحفظ بصمتها بس، خمس محاولات وتنتهي بخمس دقايق
create table private.otp(phone text primary key, code_hash text not null, tries int not null default 0, expires_at timestamptz not null);
alter table private.otp enable row level security;

create function public.srv_otp_new(ph text, h text, ip text) returns text language plpgsql security definer set search_path = ''
as $$
declare p text := 'op'||private.hash(ph); a text := 'oi'||private.hash(coalesce(ip,''));
begin
  if ph !~ '^07[0-9]{9}$' then return 'phone'; end if;
  perform pg_advisory_xact_lock(hashtext('otp'));
  delete from private.hits where at < now() - interval '1 day';
  if exists(select 1 from private.hits where k = p and at > now() - interval '55 seconds') then return 'wait'; end if;
  if (select count(*) from private.hits where k = p and at > now() - interval '1 hour') >= 5
    or (select count(*) from private.hits where k = p) >= 10
    or (coalesce(ip,'') <> '' and (select count(*) from private.hits where k = a and at > now() - interval '1 hour') >= 15)
    or (select count(*) from private.hits where k = 'otp') >= 400 then return 'many'; end if;
  insert into private.hits(k) values (p),('otp');
  if coalesce(ip,'') <> '' then insert into private.hits(k) values (a); end if;
  insert into private.otp(phone, code_hash, expires_at) values (ph, h, now() + interval '5 minutes')
    on conflict (phone) do update set code_hash = excluded.code_hash, tries = 0, expires_at = excluded.expires_at;
  return 'ok';
end $$;
create function public.srv_otp_check(ph text, h text) returns text language plpgsql security definer set search_path = ''
as $$
declare r private.otp;
begin
  update private.otp set tries = tries + 1 where phone = ph and expires_at > now() and tries < 5 returning * into r;
  if not found then return 'expired'; end if;
  if r.code_hash <> h then return case when r.tries >= 5 then 'expired' else 'code' end; end if;
  delete from private.otp where phone = ph;
  return 'ok';
end $$;
create function public.srv_otp_drop(ph text) returns void language sql security definer set search_path = ''
as $$ delete from private.otp where phone = ph $$;

create or replace function public.place_order(o jsonb, secret text) returns jsonb language plpgsql security definer set search_path = ''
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

  insert into public.orders(id, shop_id, buyer, user_id, hist, data) values (oid, sid, who, (select user_id from public.customers where user_id = (select auth.uid())),
    jsonb_build_array(jsonb_build_object('s','new','t',floor(extract(epoch from now())*1000))),
    jsonb_build_object('shopName',s->>'name','items',its,'fee',s->'fee','total',tot + (s->>'fee')::numeric,'pay','cash',
      'cust',jsonb_build_object('name',trim(c->>'name'),'phone',ph,'addr',c->>'addr','floor',coalesce(c->>'floor',''),'day',coalesce(c->'day','0'),'slot',coalesce(c->>'slot',''),'note',coalesce(c->>'note',''))))
  returning * into r;
  return private.order_json(r);
end $$;

-- طلبات الجهاز + طلبات الحساب إذا الزبون داخل
create or replace function public.my_orders(secret text) returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_agg(private.order_json(t) order by t.created_at desc),'[]') from (select * from public.orders where (length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid()) order by created_at desc limit 100) t $$;

create or replace function public.cancel_order(oid text, secret text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.orders;
begin
  update public.orders set status='cancel', hist = hist || jsonb_build_object('s','cancel','t',floor(extract(epoch from now())*1000))
    where id = oid and ((length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid())) and status = 'new' returning * into r;
  if not found then raise exception 'late'; end if;
  return private.order_json(r);
end $$;

-- أول ما يدخل: طلبات هذا الجهاز بنفس رقمه تنضاف لحسابه
create function public.link_orders(secret text) returns int language plpgsql security definer set search_path = ''
as $$
declare n int; me uuid := (select auth.uid()); ph text;
begin
  select phone into ph from public.customers where user_id = me;
  if ph is null or length(coalesce(secret,'')) < 32 then return 0; end if;
  update public.orders set user_id = me where buyer = private.hash(secret) and user_id is null and data->'cust'->>'phone' = ph;
  get diagnostics n = row_count; return n;
end $$;

revoke all on function public.srv_otp_new(text,text,text), public.srv_otp_check(text,text), public.srv_otp_drop(text), public.link_orders(text) from public, anon, authenticated;
grant execute on function public.srv_otp_new(text,text,text), public.srv_otp_check(text,text), public.srv_otp_drop(text) to service_role;
grant execute on function public.link_orders(text) to authenticated;
