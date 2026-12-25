-- القاعدة الكاملة: المنتجات والمخزون، بنود الطلب، المحفوظات، التقييمات، التصاميم، السلة، الإشعارات، التقارير

/* ---------- المحل: كل معلومة بعمودها، والمنتجات جدول لوحدها ---------- */
alter table public.shops
  add column name text, add column area text not null default '', add column phone text not null default '',
  add column hours text not null default '', add column color text not null default '#17191c',
  add column fee numeric(12,0) not null default 0, add column min numeric(12,0) not null default 0,
  add column style jsonb, add column created_at timestamptz not null default now();
create table public.products(
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  shop_id text not null references public.shops(id) on delete cascade,
  pos int not null default 0,
  name text not null check (length(name) between 1 and 70),
  dept text not null check (dept ~ '^[a-z0-9]{2,16}$'),
  price numeric(12,0) not null check (price between 0 and 1000000000),
  unit text not null default 'قطعة' check (length(unit) between 1 and 14),
  img text check (img ~ '^[a-z0-9_]{1,30}$'),
  photo text,
  height int check (height between 1 and 600),
  stock numeric(12,3) check (stock >= 0),
  stars numeric(3,2), stars_n int not null default 0,
  updated_at timestamptz not null default now(),
  check (photo is null or photo ~ ('^shops/' || shop_id || '/[A-Za-z0-9-]{1,60}$'))
);
create index products_shop on public.products(shop_id, pos);

update public.shops set name = data->>'name', area = left(coalesce(data->>'area',''),40), phone = left(coalesce(data->>'phone',''),24), hours = left(coalesce(data->>'hours',''),30),
  color = case when data->>'color' ~* '^#[0-9a-f]{6}$' then lower(data->>'color') else '#17191c' end,
  fee = round((data->>'fee')::numeric), min = greatest(0, round(coalesce((data->>'min')::numeric,0))),
  created_at = case when coalesce((data->>'created')::numeric,0) > 0 then to_timestamp((data->>'created')::numeric/1000) else updated_at end;
insert into public.products(id, shop_id, pos, name, dept, price, unit, img, photo, height)
  select e->>'id', s.id, n, left(e->>'n',70), e->>'d', round((e->>'p')::numeric), left(coalesce(nullif(e->>'u',''),'قطعة'),14), e->>'im', substring(e->>'ph' from 'shops/.*$'), (e->>'h')::numeric::int
  from public.shops s, jsonb_array_elements(s.data->'items') with ordinality t(e, n) where coalesce(e->>'n','') <> '';
alter table public.shops drop constraint shop_shape, drop column data;
alter table public.shops alter column name set not null,
  add constraint shop_name check (length(name) between 1 and 50), add constraint shop_area check (length(area) <= 40), add constraint shop_phone check (length(phone) <= 24),
  add constraint shop_hours check (length(hours) <= 30), add constraint shop_color check (color ~ '^#[0-9a-f]{6}$'),
  add constraint shop_fee check (fee between 0 and 1000000000), add constraint shop_min check (min between 0 and 1000000000),
  add constraint shop_style check (style is null or (jsonb_typeof(style) = 'object' and octet_length(style::text) < 600));

/* ---------- بنود الطلب: للمخزون والتقارير. الوصل نفسه يبقى بالطلب مثل ما انطلب ---------- */
create table public.order_items(
  order_id text not null references public.orders(id) on delete cascade,
  n int not null,
  product_id text not null,
  name text not null, dept text not null, unit text not null,
  price numeric(12,0) not null, qty numeric(12,3) not null check (qty > 0),
  primary key (order_id, n)
);
create index order_items_product on public.order_items(product_id);
insert into public.order_items select o.id, n, e->>'i', e->>'n', e->>'d', e->>'u', round((e->>'p')::numeric), (e->>'q')::numeric
  from public.orders o, jsonb_array_elements(o.data->'items') with ordinality t(e, n);

/* ---------- الزبون: محفوظات، تصاميم، سلة ---------- */
alter table public.customers add column cart jsonb check (cart is null or (jsonb_typeof(cart) = 'object' and octet_length(cart::text) < 60000));
create table public.favorites(
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null check (product_id ~ '^[A-Za-z0-9_-]{1,40}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create table public.designs(
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 60000),
  thumb text not null default '' check (thumb = '' or (length(thumb) < 120000 and thumb ~ '^(data:image/jpeg;base64,[A-Za-z0-9+/=]+|img/e/[a-z]+_s\.webp)$')),
  photo boolean not null default false,
  mask boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create function private.cap() returns trigger language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  perform pg_advisory_xact_lock(hashtext(tg_table_name || new.user_id::text));
  execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using new.user_id;
  if n > tg_argv[0]::int then raise exception 'full'; end if;
  return null;
end $$;
create trigger favorites_cap after insert on public.favorites for each row execute function private.cap('300');
create trigger designs_cap after insert on public.designs for each row execute function private.cap('30');

/* ---------- التقييم: بس اللي وصله الطلب، ومرة وحدة لكل منتج بالطلب ---------- */
create table public.reviews(
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  shop_id text not null references public.shops(id) on delete cascade,
  name text not null,
  stars smallint not null check (stars between 1 and 5),
  body text not null default '' check (length(body) <= 300),
  reply text not null default '' check (length(reply) <= 300),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);
create index reviews_product on public.reviews(product_id, created_at desc);
create index reviews_shop on public.reviews(shop_id, created_at desc);

/* ---------- الإشعارات: لزبون، أو لمحل، أو لصاحب السوق ---------- */
create table public.notifications(
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  shop_id text references public.shops(id) on delete cascade,
  kind text not null check (kind in ('order','status','cancel','review','reply','stock')),
  ref text not null default '',
  title text not null check (length(title) between 1 and 120),
  body text not null default '' check (length(body) <= 300),
  read boolean not null default false,
  created_at timestamptz not null default now(),
  check (user_id is null or shop_id is null)
);
comment on table public.notifications is 'بلا user_id وبلا shop_id = لصاحب السوق';
create index notifications_user on public.notifications(user_id, id desc) where user_id is not null;
create index notifications_shop on public.notifications(shop_id, id desc) where shop_id is not null;

create function private.tell(u uuid, s text, k text, r text, t text, b text default '') returns void language sql security definer set search_path = ''
as $$
  delete from public.notifications where created_at < now() - interval '90 days';
  insert into public.notifications(user_id, shop_id, kind, ref, title, body) values (u, s, k, r, left(t,120), left(b,300));
$$;
create index notifications_time on public.notifications(created_at);

/* ---------- نسخة الكتالوج: الموقع ينزّل المحلات بس إذا تغيّر شي ---------- */
create table private.ver(one boolean primary key default true check (one), n bigint not null default 1);
insert into private.ver default values;
create function private.bump() returns trigger language plpgsql security definer set search_path = ''
as $$ begin update private.ver set n = n + 1; return null; end $$;
create trigger shops_ver after insert or update or delete on public.shops for each statement execute function private.bump();
create trigger products_ver after insert or update or delete on public.products for each statement execute function private.bump();
create trigger site_ver after insert or update or delete on public.site for each statement execute function private.bump();

create function public.catalog(v bigint default 0) returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when r.n = v then jsonb_build_object('v', r.n) else jsonb_build_object('v', r.n,
    'site', coalesce((select jsonb_object_agg(key, val) from public.site), '{}'),
    'shops', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',s.id,'name',s.name,'area',s.area,'phone',s.phone,'hours',s.hours,'color',s.color,'fee',s.fee,'min',s.min,'style',s.style,
      'created',floor(extract(epoch from s.created_at)*1000),
      'items',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'n',p.name,'d',p.dept,'p',p.price,'u',p.unit,'im',p.img,'ph',p.photo,'h',p.height,'st',p.stock,'r',p.stars,'rn',nullif(p.stars_n,0)) order by p.pos, p.id) from public.products p where p.shop_id = s.id),'[]'))) order by s.created_at desc) from public.shops s), '[]')) end
  from private.ver r
$$;

/* ---------- حفظ المحل ومنتجاته بعملية وحدة ---------- */
create function public.save_shop(s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare sid text := s->>'id'; k int;
begin
  if not (private.is_owner() or (sid is not null and sid = private.my_shop())) then raise exception 'denied'; end if;
  if jsonb_typeof(s->'items') is distinct from 'array' or jsonb_array_length(s->'items') not between 1 and 500 then raise exception 'items'; end if;
  insert into public.shops as t(id, name, area, phone, hours, color, fee, min)
    values (sid, trim(s->>'name'), coalesce(s->>'area',''), coalesce(s->>'phone',''), coalesce(s->>'hours',''), lower(coalesce(s->>'color','#17191c')), coalesce((s->>'fee')::numeric,0), coalesce((s->>'min')::numeric,0))
    on conflict (id) do update set name = excluded.name, area = excluded.area, phone = excluded.phone, hours = excluded.hours, color = excluded.color, fee = excluded.fee, min = excluded.min, updated_at = now();
  delete from public.products p where p.shop_id = sid and not exists (select 1 from jsonb_array_elements(s->'items') e where e->>'id' = p.id);
  -- المخزون ينكتب بس إذا المحل غيّره (st0 = اللي شافه)، حتى طلب وصل بهالوقت ما يضيع
  insert into public.products as p(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock)
    select e->>'id', sid, n, trim(e->>'n'), e->>'d', (e->>'p')::numeric, coalesce(nullif(trim(e->>'u'),''),'قطعة'), e->>'im', e->>'ph', (e->>'h')::int, (e->>'st')::numeric
    from jsonb_array_elements(s->'items') with ordinality t(e, n) order by e->>'id'
    on conflict (id) do update set pos = excluded.pos, name = excluded.name, dept = excluded.dept, price = excluded.price, unit = excluded.unit, img = excluded.img, photo = excluded.photo, height = excluded.height,
      stock = case when (select (e->>'st') is not distinct from (e->>'st0') from jsonb_array_elements(s->'items') e where e->>'id' = excluded.id limit 1) then p.stock else excluded.stock end, updated_at = now()
    where p.shop_id = sid;
  get diagnostics k = row_count;
  -- رقم منتج يعود لمحل ثاني: كل العملية تنلغي
  if k <> jsonb_array_length(s->'items') then raise exception 'taken'; end if;
end $$;
-- للخادم بس (دالة accounts تتأكد إنه صاحب السوق): يرجّع حساب المحل حتى ينحذف هو هم
create function public.srv_drop_shop(sid text) returns uuid language plpgsql security definer set search_path = ''
as $$
declare u uuid;
begin
  if exists (select 1 from public.orders where shop_id = sid and status not in ('done','cancel')) then raise exception 'open'; end if;
  select user_id into u from public.members where shop_id = sid;
  delete from public.shops where id = sid;
  return u;
end $$;
create function public.set_style(sid text, t jsonb) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not (private.is_owner() or sid = private.my_shop()) then raise exception 'denied'; end if;
  if t is not null and not (coalesce(t->>'c','') ~* '^#[0-9a-f]{6}$' and coalesce(t->>'sign','') ~ '^[a-z]{2,12}$' and coalesce(t->>'lay','') ~ '^[a-z]{2,12}$' and length(coalesce(t->>'say','')) <= 60) then raise exception 'bad'; end if;
  update public.shops set style = case when t is null then null else jsonb_build_object('c',lower(t->>'c'),'sign',t->>'sign','lay',t->>'lay','say',coalesce(t->>'say','')) end, updated_at = now() where id = sid;
  if not found then raise exception 'shop'; end if;
end $$;

/* ---------- الطلب ---------- */
create or replace function private.order_json(o public.orders) returns jsonb language sql stable set search_path = ''
as $$ select o.data || jsonb_build_object('id',o.id,'shopId',o.shop_id,'status',o.status,'hist',o.hist,'created',floor(extract(epoch from o.created_at)*1000),
  'rv',coalesce((select jsonb_object_agg(r.product_id, r.stars) from public.reviews r where r.order_id = o.id),'{}')) $$;

create or replace function public.place_order(o jsonb, secret text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare s public.shops; it jsonb; x public.products; its jsonb := '[]'; tot numeric := 0; q numeric; c jsonb := o->'cust'; ph text; ip text; who text; r public.orders; oid text := o->>'id'; sid text := o->>'shopId'; g record;
begin
  if secret is null or length(secret) not between 32 and 200 or oid is null or oid !~ '^[A-Z0-9]{8}$' then raise exception 'bad'; end if;
  who := private.hash(secret);
  -- نفس الطلب انرسل مرتين بسبب انقطاع: يرجع الأول. القفل يمنع نسختين بنفس اللحظة
  perform pg_advisory_xact_lock(hashtext(oid));
  select * into r from public.orders where id = oid;
  if found then if r.buyer = who then return private.order_json(r); end if; raise exception 'taken'; end if;
  select * into s from public.shops where id = sid;
  if not found then raise exception 'shop'; end if;
  if jsonb_typeof(o->'items') is distinct from 'array' or jsonb_array_length(o->'items') not between 1 and 100 then raise exception 'items'; end if;

  ph := regexp_replace(coalesce(c->>'phone',''), '\D', '', 'g');
  if ph !~ '^07[0-9]{9}$' or length(trim(coalesce(c->>'name',''))) not between 2 and 60 or length(coalesce(c->>'addr','')) not between 3 and 190
    or length(coalesce(c->>'floor','')) > 20 or length(coalesce(c->>'note','')) > 200 or coalesce(c->>'slot','') not in ('','am','pm','ev')
    or coalesce(jsonb_typeof(c->'day'),'number') <> 'number' then raise exception 'cust'; end if;

  for it in select * from jsonb_array_elements(o->'items') loop
    select * into x from public.products where id = it->>'i' and shop_id = sid;
    if not found or jsonb_typeof(it->'p') is distinct from 'number' or x.price <> (it->>'p')::numeric then raise exception 'price'; end if;
    if jsonb_typeof(it->'q') is distinct from 'number' then raise exception 'items'; end if;
    q := round((it->>'q')::numeric, 3);
    if q <= 0 or q > 99999 then raise exception 'items'; end if;
    tot := tot + q * x.price;
    its := its || jsonb_build_object('i',x.id,'n',x.name,'u',x.unit,'d',x.dept,'p',x.price,'q',q,'r',left(coalesce(it->>'r',''),24));
  end loop;

  -- حد للإغراق: الموبايل، الجهاز، والشبكة
  ip := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits where k = 'p'||private.hash(ph) and at > now() - interval '1 hour') >= 20
    or (select count(*) from private.hits where k = 'b'||who and at > now() - interval '1 hour') >= 20
    or (ip <> '' and (select count(*) from private.hits where k = 'i'||private.hash(ip) and at > now() - interval '1 hour') >= 60) then raise exception 'many'; end if;
  insert into private.hits(k) values ('p'||private.hash(ph)),('b'||who);
  if ip <> '' then insert into private.hits(k) values ('i'||private.hash(ip)); end if;

  -- المخزون ينحجز مع الطلب، بترتيب ثابت حتى طلبين ما يقفلون بعض
  for g in select e->>'i' id, sum((e->>'q')::numeric) q from jsonb_array_elements(its) e group by 1 order by 1 loop
    update public.products set stock = stock - g.q where id = g.id and stock is not null and stock >= g.q;
    if not found and exists (select 1 from public.products where id = g.id and stock is not null) then raise exception 'stock'; end if;
  end loop;

  insert into public.orders(id, shop_id, buyer, user_id, hist, data) values (oid, sid, who, (select user_id from public.customers where user_id = (select auth.uid())),
    jsonb_build_array(jsonb_build_object('s','new','t',floor(extract(epoch from now())*1000))),
    jsonb_build_object('shopName',s.name,'items',its,'fee',s.fee,'total',tot + s.fee,'pay','cash',
      'cust',jsonb_build_object('name',trim(c->>'name'),'phone',ph,'addr',c->>'addr','floor',coalesce(c->>'floor',''),'day',coalesce(c->'day','0'),'slot',coalesce(c->>'slot',''),'note',coalesce(c->>'note',''))))
  returning * into r;
  insert into public.order_items select oid, n, e->>'i', e->>'n', e->>'d', e->>'u', (e->>'p')::numeric, (e->>'q')::numeric from jsonb_array_elements(its) with ordinality t(e, n);
  return private.order_json(r);
end $$;

create function private.on_order() returns trigger language plpgsql security definer set search_path = ''
as $$
declare g record; staff boolean; w text := case new.status when 'ok' then 'انقبل طلبك' when 'prep' then 'طلبك يتجهّز' when 'ship' then 'طلبك بالطريق' when 'done' then 'وصل طلبك' when 'cancel' then 'انلغى طلبك' end;
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from public.shops where id = new.shop_id) then perform private.tell(null, new.shop_id, 'order', new.id, 'طلب جديد من ' || (new.data->'cust'->>'name'), to_char((new.data->>'total')::numeric,'FM999,999,999,999') || ' د.ع'); end if;
    return null;
  end if;
  if new.status = old.status then return null; end if;
  staff := private.is_owner() or new.shop_id = private.my_shop();
  if new.status = 'cancel' then
    for g in select product_id, sum(qty) q from public.order_items where order_id = new.id group by 1 order by 1 loop
      update public.products set stock = stock + g.q where id = g.product_id and stock is not null;
    end loop;
    if not coalesce(staff,false) and exists (select 1 from public.shops where id = new.shop_id) then perform private.tell(null, new.shop_id, 'cancel', new.id, 'الزبون ألغى الطلب ' || new.id); end if;
    if private.my_shop() = new.shop_id then perform private.tell(null, null, 'cancel', new.id, (new.data->>'shopName') || ' ألغى طلب', new.id); end if;
  end if;
  if coalesce(staff,false) and new.user_id is not null then perform private.tell(new.user_id, null, 'status', new.id, w, new.data->>'shopName'); end if;
  return null;
end $$;
create trigger orders_tell after insert or update of status on public.orders for each row execute function private.on_order();

create function private.on_stock() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  if new.stock = 0 then perform private.tell(null, new.shop_id, 'stock', new.id, 'خلص: ' || new.name);
  else perform private.tell(null, new.shop_id, 'stock', new.id, 'باقي قليل: ' || new.name, 'باقي ' || trim_scale(new.stock) || ' ' || new.unit); end if;
  return null;
end $$;
create trigger products_low after update of stock on public.products for each row when (new.stock < old.stock and ((new.stock = 0 and old.stock > 0) or (new.stock <= 3 and old.stock > 3))) execute function private.on_stock();

/* ---------- التقييم ---------- */
create function public.add_review(oid text, pid text, n int, txt text, secret text) returns void language plpgsql security definer set search_path = ''
as $$
declare r public.orders; t text := trim(regexp_replace(coalesce(txt,''), '[\u0000-\u001f<>]', ' ', 'g')); nm text;
begin
  select * into r from public.orders where id = oid and status = 'done' and ((length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid()));
  if not found or not exists (select 1 from public.order_items where order_id = oid and product_id = pid) then raise exception 'denied'; end if;
  if not exists (select 1 from public.products where id = pid and shop_id = r.shop_id) then raise exception 'gone'; end if;
  if n is null or n not between 1 and 5 or length(t) > 300 then raise exception 'bad'; end if;
  nm := left(split_part(trim(r.data->'cust'->>'name'),' ',1),20);
  insert into public.reviews(order_id, product_id, shop_id, name, stars, body) values (oid, pid, r.shop_id, nm, n, t);
  perform private.tell(null, r.shop_id, 'review', pid, nm || ' قيّم ' || (select name from public.products where id = pid) || ': ' || n || ' من 5', t);
  if n <= 2 then perform private.tell(null, null, 'review', pid, 'تقييم ضعيف لـ' || (r.data->>'shopName') || ': ' || n || ' من 5', t); end if;
exception when unique_violation then raise exception 'twice';
end $$;
create function public.reply_review(rid bigint, txt text) returns void language plpgsql security definer set search_path = ''
as $$
declare r public.reviews; t text := trim(regexp_replace(coalesce(txt,''), '[\u0000-\u001f<>]', ' ', 'g')); was text; u uuid;
begin
  if length(t) > 300 then raise exception 'bad'; end if;
  select reply into was from public.reviews where id = rid;
  update public.reviews set reply = t where id = rid and (private.is_owner() or shop_id = private.my_shop()) returning * into r;
  if not found then raise exception 'denied'; end if;
  select user_id into u from public.orders where id = r.order_id;
  if u is not null and was = '' and t <> '' then perform private.tell(u, null, 'reply', r.product_id, 'المحل رد على تقييمك', t); end if;
end $$;
-- الإخفاء لصاحب السوق بس، حتى المحل ما يخفي التقييم الضعيف
create function public.hide_review(rid bigint, h boolean) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  update public.reviews set hidden = coalesce(h,false) where id = rid;
end $$;
create function private.on_review() returns trigger language plpgsql security definer set search_path = ''
as $$
declare pid text := coalesce(new.product_id, old.product_id);
begin
  update public.products p set stars = a.s, stars_n = a.n from (select round(avg(stars),2) s, count(*)::int n from public.reviews where product_id = pid and not hidden) a where p.id = pid;
  return null;
end $$;
create trigger reviews_avg after insert or delete or update of stars, hidden on public.reviews for each row execute function private.on_review();

/* ---------- التقارير: من كل الطلبات، بتوقيت بغداد. صاحب السوق للكل والمحل لنفسه ---------- */
create function public.report(days int default 14) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare own boolean := private.is_owner(); mine text := private.my_shop(); d int := least(greatest(coalesce(days,14),1),90); today date := (now() at time zone 'Asia/Baghdad')::date; res jsonb;
begin
  if not own and mine is null then raise exception 'denied'; end if;
  with o as materialized (select id, shop_id, status, created_at, (data->>'total')::numeric v, data->>'shopName' sn, (created_at at time zone 'Asia/Baghdad')::date dt from public.orders where own or shop_id = mine),
  ok as (select * from o where status <> 'cancel' and dt > today - d),
  it as (select i.* from public.order_items i join ok on ok.id = i.order_id)
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('t', floor(extract(epoch from (g::date + time '12:00') at time zone 'Asia/Baghdad')*1000), 'n', (select count(*) from ok where dt = g::date), 'v', (select coalesce(sum(v),0) from ok where dt = g::date)) order by g) from generate_series(today - d + 1, today, interval '1 day') g),
    'open', (select count(*) from o where status not in ('done','cancel')),
    'late', (select count(*) from o where status = 'new' and created_at < now() - interval '1 hour'),
    'depts', (select coalesce(jsonb_agg(jsonb_build_array(k, v) order by v desc),'[]') from (select dept k, round(sum(price*qty)) v from it group by 1 order by 2 desc limit 6) a),
    'shops', (select coalesce(jsonb_agg(jsonb_build_array(k, v) order by v desc),'[]') from (select sn k, sum(v) v from ok group by 1 order by 2 desc limit 6) a),
    'items', (select coalesce(jsonb_agg(jsonb_build_array(k, v) order by v desc),'[]') from (select name k, round(sum(price*qty)) v from it group by 1 order by 2 desc limit 6) a),
    'customers', case when own then (select count(*) from public.customers) end,
    'orders', (select count(*) from o)) into res;
  return res;
end $$;

/* نسخة احتياطية ينزّلها صاحب السوق من اللوحة. حسابات الزبائن مو ضمنها */
create function public.export_all() returns jsonb language plpgsql stable security definer set search_path = ''
as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return jsonb_build_object('at', now(),
    'shops', (select coalesce(jsonb_agg(to_jsonb(s)),'[]') from public.shops s),
    'products', (select coalesce(jsonb_agg(to_jsonb(p)),'[]') from public.products p),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) - 'buyer' - 'user_id'),'[]') from public.orders o),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(r)),'[]') from public.reviews r),
    'site', (select coalesce(jsonb_object_agg(key, val),'{}') from public.site));
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.products enable row level security;
alter table public.order_items enable row level security;
alter table public.favorites enable row level security;
alter table public.designs enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table private.ver enable row level security;
revoke all on public.products, public.order_items, public.favorites, public.designs, public.reviews, public.notifications, private.ver from anon, authenticated;
grant all on public.products, public.order_items, public.favorites, public.designs, public.reviews, public.notifications to service_role;

-- الكتابة على المحلات والمنتجات بس من save_shop وsrv_drop_shop وset_style
revoke insert, update, delete on public.shops from authenticated;
drop policy "shops add" on public.shops; drop policy "shops edit" on public.shops; drop policy "shops drop" on public.shops;
grant select on public.products to anon, authenticated;
create policy "products read" on public.products for select using (true);

grant select on public.order_items to authenticated;
create policy "items read" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));

grant select, insert, delete on public.favorites to authenticated;
create policy "favorites own" on public.favorites for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.designs to authenticated;
create policy "designs own" on public.designs for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant update(cart) on public.customers to authenticated;

-- رقم الطلب ما يطلع مع التقييم
grant select(id, product_id, shop_id, name, stars, body, reply, hidden, created_at) on public.reviews to anon, authenticated;
create policy "reviews read" on public.reviews for select using (not hidden or (select private.is_owner()) or shop_id = (select private.my_shop()));

grant select, update(read) on public.notifications to authenticated;
create policy "notifications read" on public.notifications for select to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and (select private.is_owner())));
create policy "notifications seen" on public.notifications for update to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and (select private.is_owner()))) with check (true);

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_owner(), private.my_shop() to anon, authenticated;
revoke all on function public.catalog(bigint), public.save_shop(jsonb), public.srv_drop_shop(text), public.set_style(text,jsonb), public.add_review(text,text,int,text,text), public.reply_review(bigint,text), public.hide_review(bigint,boolean), public.report(int), public.export_all() from public, anon, authenticated;
grant execute on function public.catalog(bigint), public.add_review(text,text,int,text,text) to anon, authenticated;
grant execute on function public.srv_drop_shop(text) to service_role;
grant execute on function public.save_shop(jsonb), public.set_style(text,jsonb), public.reply_review(bigint,text), public.hide_review(bigint,boolean), public.report(int), public.export_all() to authenticated;

alter publication supabase_realtime add table public.notifications;

/* ---------- صور غرف الزبائن: خاصة، وكل زبون يشوف ملفاته بس ---------- */
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('rooms','rooms',false,3145728,array['image/jpeg','image/png','image/webp']);
-- المسار بالضبط: رقم الزبون / رقم التصميم / photo أو mask، والتصميم لازم يكون موجود. فالعدد محدود بعدد التصاميم
create policy "rooms own see" on storage.objects for select to authenticated using (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "rooms own add" on storage.objects for insert to authenticated with check (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text and array_length(storage.foldername(name),1) = 2 and storage.filename(name) in ('photo','mask')
  and exists (select 1 from public.designs d where d.user_id = (select auth.uid()) and d.id = (storage.foldername(name))[2]));
create policy "rooms own edit" on storage.objects for update to authenticated using (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text and array_length(storage.foldername(name),1) = 2 and storage.filename(name) in ('photo','mask')
  and exists (select 1 from public.designs d where d.user_id = (select auth.uid()) and d.id = (storage.foldername(name))[2]));
create policy "rooms own drop" on storage.objects for delete to authenticated using (bucket_id = 'rooms' and (storage.foldername(name))[1] = (select auth.uid())::text);
