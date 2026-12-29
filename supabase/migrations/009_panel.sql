-- 009: لوحة التحكم الكاملة. فريق بصلاحيات، سواق وعهدة، فتح محل، منتج يرتبط بأكثر من محل، قطاعات، دعم، سجل، وإشعار للجهاز.
-- ترقية تضيف بس، وما تمس أي بيانات موجودة

/* ---------- الفريق ---------- */
alter table public.members drop constraint members_role_check;
alter table public.members
  add constraint members_role_check check (role in ('owner','staff','vendor','driver')),
  add column name text not null default '' check (length(name) <= 40),
  add column phone text not null default '' check (phone = '' or phone ~ '^07[0-9]{9}$'),
  -- orders: الطلبات والتوصيل. catalog: المحلات والمنتجات. site: واجهة الموقع. support: الدعم والتقييمات. reports: التقارير
  add column perms text[] not null default '{}' check (perms <@ array['orders','catalog','site','support','reports']),
  add column active boolean not null default true,
  add column created_at timestamptz not null default now();

create or replace function private.is_owner() returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.members where user_id = (select auth.uid()) and role = 'owner' and active) $$;
create or replace function private.my_shop() returns text language sql stable security definer set search_path = ''
as $$ select shop_id from public.members where user_id = (select auth.uid()) and active $$;
-- كل دالة هنا ترجع true أو false بس، وما ترجع null أبداً
create function private.can(p text) returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.members where user_id = (select auth.uid()) and active and (role = 'owner' or (role = 'staff' and p = any(perms)))) $$;
create function private.mine(sid text) returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.members where user_id = (select auth.uid()) and active and role = 'vendor' and shop_id = sid) $$;
create function private.is_driver() returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.members where user_id = (select auth.uid()) and active and role = 'driver') $$;
create function private.clean(t text, n int) returns text language sql immutable set search_path = ''
as $$ select left(btrim(regexp_replace(regexp_replace(coalesce(t,''), '[\u0001-\u0009\u000b-\u001f\u007f<>\u200e\u200f\u202a-\u202e\u2066-\u2069]', ' ', 'g'), ' {2,}', ' ', 'g'), E' \n'), n) $$;

/* ---------- السجل: منو سوى شنو. يشوفه صاحب السوق بس، وما يتعدل ---------- */
create table public.audit(
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  who text not null default '',
  act text not null check (act ~ '^[a-z_.]{3,40}$'),
  ref text not null default '',
  info text not null default ''
);
create index audit_at on public.audit(at desc);
create function private.log(a text, r text, i text default '') returns void language sql security definer set search_path = ''
as $$
  delete from public.audit where at < now() - interval '1 year';
  insert into public.audit(actor, who, act, ref, info)
    values ((select auth.uid()), coalesce((select coalesce(nullif(name,''), email) from public.members where user_id = (select auth.uid())),''), a, left(coalesce(r,''),80), left(coalesce(i,''),200));
$$;

/* ---------- المحل والمنتج ---------- */
alter table public.shops
  add column live boolean not null default true,
  add column demo boolean not null default false,
  add column pos int not null default 0;
comment on column public.shops.live is 'مخفي = ما يطلع بالموقع، وطلباته القديمة تبقى';
comment on column public.shops.demo is 'محل عرض: ينكتب عليه «نموذج» بالموقع، وينحذف بضغطة وحدة من اللوحة';
alter table public.products
  add column live boolean not null default true,
  -- سكني home، تجاري trade، خدمي serve. فارغ = حسب القسم
  add column sectors text[] check (sectors is null or (cardinality(sectors) between 1 and 3 and sectors <@ array['home','trade','serve'])),
  add column photos text[] not null default '{}' check (cardinality(photos) <= 6 and (cardinality(photos) = 0 or array_to_string(photos, ',', '-') ~ '^shops/[A-Za-z0-9_-]{1,40}/[A-Za-z0-9-]{1,60}(,shops/[A-Za-z0-9_-]{1,40}/[A-Za-z0-9-]{1,60})*$')),
  add column src text check (src is null or src ~ '^[A-Za-z0-9_-]{1,40}$');
comment on column public.products.src is 'نفس المادة مربوطة بأكثر من محل: كلها تحمل رقم الأولى';
create index products_src on public.products(src) where src is not null;
-- المادة المربوطة تستعمل نفس الصورة، فمسار الصورة ممكن يكون بمجلد محل ثاني
do $$ declare c text; begin
  select conname into strict c from pg_constraint where conrelid = 'public.products'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%photo ~%shop_id%';
  execute format('alter table public.products drop constraint %I', c);
end $$;
alter table public.products add constraint products_photo_check check (photo is null or photo ~ '^shops/[A-Za-z0-9_-]{1,40}/[A-Za-z0-9-]{1,60}$');

alter table public.site drop constraint site_key_check, add constraint site_key_check check (key in ('ads','styles','settings','home','pics','contact','sectors'));

/* ---------- الطلب: قطاعه، سواقه، وفلوسه ---------- */
alter table public.orders
  add column sector text check (sector in ('home','trade','serve')),
  add column driver uuid references auth.users(id) on delete set null,
  add column drv jsonb,
  add column given_at timestamptz,
  add column cash numeric(14,0) check (cash >= 0),
  add column cash_at timestamptz,
  add column settled_at timestamptz,
  add column issue text not null default '' check (length(issue) <= 200),
  add column memo text not null default '' check (length(memo) <= 400);
comment on column public.orders.memo is 'ملاحظة داخلية: يشوفها الفريق والمحل، والزبون ما تطلعله';
create index orders_driver on public.orders(driver, created_at desc) where driver is not null;
create index orders_status on public.orders(status, created_at desc);

create or replace function private.order_json(o public.orders) returns jsonb language sql stable set search_path = ''
as $$ select o.data || jsonb_build_object('id',o.id,'shopId',o.shop_id,'status',o.status,'hist',o.hist,'created',floor(extract(epoch from o.created_at)*1000),
  'drv', case when o.status = 'ship' and o.drv is not null then jsonb_build_object('name', o.drv->>'name', 'phone', o.drv->>'phone') end,
  'rv',coalesce((select jsonb_object_agg(r.product_id, r.stars) from public.reviews r where r.order_id = o.id),'{}')) $$;

/* ---------- الدعم ---------- */
create table public.tickets(
  id bigint generated always as identity primary key,
  shop_id text references public.shops(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  buyer text,
  name text not null check (length(name) between 2 and 60),
  phone text not null default '' check (phone = '' or phone ~ '^07[0-9]{9}$'),
  order_id text,
  topic text not null check (topic in ('order','product','deliver','pay','shop','other')),
  status text not null default 'open' check (status in ('open','wait','done')),
  last text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.tickets.status is 'open: ينتظر رد الإدارة. wait: الإدارة ردت. done: مسدودة';
create index tickets_time on public.tickets(updated_at desc);
create index tickets_buyer on public.tickets(buyer) where buyer is not null;
create index tickets_user on public.tickets(user_id) where user_id is not null;
create index tickets_shop on public.tickets(shop_id) where shop_id is not null;
create table public.ticket_msgs(
  id bigint generated always as identity primary key,
  ticket_id bigint not null references public.tickets(id) on delete cascade,
  us boolean not null,
  who text not null default '',
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index ticket_msgs_t on public.ticket_msgs(ticket_id, id);

/* ---------- الإشعارات: كل نوع يوصل لصاحب صلاحيته ---------- */
alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop'));
create function private.kind_perm(k text) returns text language sql immutable set search_path = ''
as $$ select case when k in ('order','status','cancel','drive') then 'orders' when k in ('stock','join','shop') then 'catalog' else 'support' end $$;

create table public.push_subs(
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://[a-z0-9.-]+/' and length(endpoint) <= 600),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  created_at timestamptz not null default now()
);
create index push_user on public.push_subs(user_id);
create table private.conf(k text primary key, v text not null);
alter table private.conf enable row level security;
-- سر بين القاعدة ودالة الإشعار، يتولد هنا وما يطلع برّا
insert into private.conf values ('push_key', private.hash(gen_random_uuid()::text || gen_random_uuid()::text)), ('push_url','');

-- المتصفح يستلم من هذي الشركات بس. أي عنوان ثاني ينرفض حتى الخادم ما ينادي عنوان يختاره المستخدم
create function public.push_on(s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare e text := s->>'endpoint'; me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.members where user_id = me and active) then raise exception 'denied'; end if;
  if coalesce(e,'') !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then raise exception 'bad'; end if;
  insert into public.push_subs(user_id, endpoint, p256dh, auth) values (me, e, s->'keys'->>'p256dh', s->'keys'->>'auth')
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_subs where user_id = me and id not in (select id from public.push_subs where user_id = me order by created_at desc limit 8);
end $$;
create function public.push_off(e text) returns void language sql security definer set search_path = ''
as $$ delete from public.push_subs where endpoint = e and user_id = (select auth.uid()) $$;

-- للخادم بس: الإشعار ومنو يستلمه
create function public.srv_push(nid bigint, key text) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare n public.notifications;
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then return null; end if;
  select * into n from public.notifications where id = nid and created_at > now() - interval '10 minutes';
  if not found then return null; end if;
  return jsonb_build_object('kind', n.kind, 'ref', n.ref, 'title', n.title, 'body', n.body, 'subs',
    (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)),'[]')
      from public.push_subs p join public.members m on m.user_id = p.user_id and m.active
      where case when n.user_id is not null then m.user_id = n.user_id when n.shop_id is not null then m.shop_id = n.shop_id
        else m.role = 'owner' or (m.role = 'staff' and private.kind_perm(n.kind) = any(m.perms)) end));
end $$;
create function public.srv_push_dead(ids bigint[]) returns void language sql security definer set search_path = '' as $$ delete from public.push_subs where id = any(ids) $$;
create function public.srv_conf(key text, val text default null) returns text language plpgsql security definer set search_path = ''
as $$
declare r text;
begin
  if key not in ('vapid_pub','vapid_key') then raise exception 'bad'; end if;
  if val is not null then insert into private.conf(k, v) values (key, val) on conflict (k) do nothing; end if;
  select v into r from private.conf where k = key;
  return r;
end $$;

-- الإشعار ينرسل للجهاز بعد ما ينحفظ. إذا الإرسال تعطل، الطلب نفسه ما يتأثر
create function private.on_note() returns trigger language plpgsql security definer set search_path = ''
as $$
declare u text; k text;
begin
  select c.v into u from private.conf c where c.k = 'push_url';
  if coalesce(u,'') = '' or not exists (select 1 from pg_catalog.pg_namespace where nspname = 'net') then return null; end if;
  if not exists (select 1 from public.push_subs) then return null; end if;
  select c.v into k from private.conf c where c.k = 'push_key';
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 5000)'
      using u, jsonb_build_object('do','note','id',new.id), jsonb_build_object('content-type','application/json','x-push-key',k);
  exception when others then raise warning 'push: %', sqlerrm; end;
  return null;
end $$;
create trigger notifications_push after insert on public.notifications for each row execute function private.on_note();

/* ---------- الكتالوج: المفتوح بس ---------- */
create or replace function public.catalog(v bigint default 0) returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when r.n = v then jsonb_build_object('v', r.n) else jsonb_build_object('v', r.n,
    'site', coalesce((select jsonb_object_agg(key, val) from public.site), '{}'),
    'shops', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',s.id,'name',s.name,'area',s.area,'phone',s.phone,'hours',s.hours,'color',s.color,'fee',s.fee,'min',s.min,'eta',s.eta,'style',s.style,
      'demo',case when s.demo then true end,'created',floor(extract(epoch from s.created_at)*1000),
      'items',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'n',p.name,'d',p.dept,'p',p.price,'u',p.unit,'im',p.img,'ph',p.photo,'h',p.height,'st',p.stock,'ab',nullif(p.about,''),'r',p.stars,'rn',nullif(p.stars_n,0),
        'c',floor(extract(epoch from p.created_at)*1000),'w',p.was,'wt',floor(extract(epoch from p.was_at)*1000),'so',nullif(p.sold,0),'sc',p.sectors,'xp',case when cardinality(p.photos) > 0 then to_jsonb(p.photos) end) order by p.pos, p.id) from public.products p where p.shop_id = s.id and p.live),'[]'))) order by s.pos, s.created_at desc, s.id) from public.shops s where s.live), '[]')) end
  from private.ver r
$$;

/* ---------- المحل: فتح وتعديل وترتيب ---------- */
create function public.open_shop(s jsonb) returns text language plpgsql security definer set search_path = ''
as $$
declare sid text := coalesce(nullif(s->>'id',''), 'm' || substr(replace(gen_random_uuid()::text,'-',''),1,10));
begin
  if not private.can('catalog') then raise exception 'denied'; end if;
  if length(private.clean(s->>'name',50)) < 2 then raise exception 'name'; end if;
  insert into public.shops(id, name, area, phone, hours, color, fee, min, eta, live, pos)
    values (sid, private.clean(s->>'name',50), private.clean(s->>'area',40), private.clean(s->>'phone',24), private.clean(s->>'hours',30), lower(coalesce(s->>'color','#17191c')),
      coalesce((s->>'fee')::numeric,0), coalesce((s->>'min')::numeric,0), (s->>'eta')::smallint, coalesce((s->>'live')::boolean,true), coalesce((select min(x.pos) from public.shops x),0) - 1);
  if s ? 'join' then update public.join_requests set status = 'open', shop_id = sid where id = (s->>'join')::bigint; end if;
  perform private.log('shop.open', sid, private.clean(s->>'name',50));
  return sid;
exception when unique_violation then raise exception 'taken';
end $$;

-- ينكتب بس اللي انرسل. الظهور والترتيب للإدارة بس
create function public.edit_shop(sid text, s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare boss boolean := private.can('catalog');
begin
  if not (boss or private.mine(sid)) then raise exception 'denied'; end if;
  if s ? 'name' and length(private.clean(s->>'name',50)) < 2 then raise exception 'name'; end if;
  update public.shops t set
    name = case when s ? 'name' then private.clean(s->>'name',50) else t.name end,
    area = case when s ? 'area' then private.clean(s->>'area',40) else t.area end,
    phone = case when s ? 'phone' then private.clean(s->>'phone',24) else t.phone end,
    hours = case when s ? 'hours' then private.clean(s->>'hours',30) else t.hours end,
    color = case when s ? 'color' then lower(s->>'color') else t.color end,
    fee = case when s ? 'fee' then (s->>'fee')::numeric else t.fee end,
    min = case when s ? 'min' then (s->>'min')::numeric else t.min end,
    eta = case when s ? 'eta' then (s->>'eta')::smallint else t.eta end,
    live = case when boss and s ? 'live' then (s->>'live')::boolean else t.live end,
    demo = case when boss and s ? 'demo' then (s->>'demo')::boolean else t.demo end,
    updated_at = now()
    where id = sid;
  if not found then raise exception 'shop'; end if;
  perform private.log('shop.edit', sid, (select string_agg(k, ',') from jsonb_object_keys(s) k));
end $$;
create function public.sort_shops(ids text[]) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not private.can('catalog') then raise exception 'denied'; end if;
  update public.shops s set pos = n from unnest(ids) with ordinality t(i, n) where s.id = t.i and s.pos <> n;
end $$;

/* ---------- المنتج: وحدة وحدة أو مجموعة ---------- */
create function public.save_product(p jsonb) returns text language plpgsql security definer set search_path = ''
as $$
declare x public.products; pid text := nullif(p->>'id',''); sid text; k int;
begin
  if pid is not null then
    select * into x from public.products where id = pid for update;
    if not found then raise exception 'gone'; end if;
    sid := x.shop_id;
  else sid := p->>'shop'; end if;
  if not (private.can('catalog') or private.mine(sid)) then raise exception 'denied'; end if;
  if pid is null then
    perform 1 from public.shops where id = sid for update;
    if not found then raise exception 'shop'; end if;
    select count(*) into k from public.products where shop_id = sid;
    if k >= 2000 then raise exception 'full'; end if;
    pid := 'p' || substr(replace(gen_random_uuid()::text,'-',''),1,16);
    insert into public.products(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock, about, live, sectors, photos)
      values (pid, sid, coalesce((select max(pos) from public.products where shop_id = sid),0) + 1, private.clean(p->>'n',70), p->>'d', round((p->>'p')::numeric), coalesce(nullif(private.clean(p->>'u',14),''),'قطعة'),
        p->>'im', p->>'ph', (p->>'h')::int, (p->>'st')::numeric, private.clean(p->>'ab',600), coalesce((p->>'live')::boolean,true),
        case when jsonb_typeof(p->'sc') = 'array' and jsonb_array_length(p->'sc') > 0 then array(select jsonb_array_elements_text(p->'sc')) end,
        case when jsonb_typeof(p->'xp') = 'array' then array(select jsonb_array_elements_text(p->'xp')) else '{}' end);
    perform private.log('product.add', pid, private.clean(p->>'n',70));
  else
    update public.products t set
      name = case when p ? 'n' then private.clean(p->>'n',70) else t.name end,
      dept = case when p ? 'd' then p->>'d' else t.dept end,
      price = case when p ? 'p' then round((p->>'p')::numeric) else t.price end,
      unit = case when p ? 'u' then coalesce(nullif(private.clean(p->>'u',14),''),'قطعة') else t.unit end,
      img = case when p ? 'im' then p->>'im' else t.img end,
      photo = case when p ? 'ph' then p->>'ph' else t.photo end,
      height = case when p ? 'h' then (p->>'h')::int else t.height end,
      -- st0 = المخزون اللي شافه من فتح الصفحة. إذا ما غيّره، طلب وصل بهالوقت ما يضيع
      stock = case when p ? 'st' and (p->>'st') is distinct from (p->>'st0') then (p->>'st')::numeric else t.stock end,
      about = case when p ? 'ab' then private.clean(p->>'ab',600) else t.about end,
      live = case when p ? 'live' then (p->>'live')::boolean else t.live end,
      sectors = case when p ? 'sc' then case when jsonb_typeof(p->'sc') = 'array' and jsonb_array_length(p->'sc') > 0 then array(select jsonb_array_elements_text(p->'sc')) end else t.sectors end,
      photos = case when p ? 'xp' then case when jsonb_typeof(p->'xp') = 'array' then array(select jsonb_array_elements_text(p->'xp')) else '{}' end else t.photos end,
      updated_at = now()
      where id = pid;
    perform private.log('product.edit', pid, coalesce(private.clean(p->>'n',70), x.name));
  end if;
  return pid;
end $$;

-- عملية على مجموعة: إظهار، إخفاء، قسم، قطاع، مخزون، أو نسبة على السعر (تتقرب لـ250 دينار)
create function public.set_products(ids text[], v jsonb) returns int language plpgsql security definer set search_path = ''
as $$
declare boss boolean := private.can('catalog'); my text := private.my_shop(); k int; pct numeric := (v->>'pct')::numeric;
begin
  if not boss and my is null then raise exception 'denied'; end if;
  if cardinality(ids) not between 1 and 500 or (pct is not null and pct not between -90 and 300) then raise exception 'bad'; end if;
  update public.products t set
    live = case when v ? 'live' then (v->>'live')::boolean else t.live end,
    dept = case when v ? 'd' then v->>'d' else t.dept end,
    stock = case when v ? 'st' then (v->>'st')::numeric else t.stock end,
    sectors = case when v ? 'sc' then case when jsonb_typeof(v->'sc') = 'array' and jsonb_array_length(v->'sc') > 0 then array(select jsonb_array_elements_text(v->'sc')) end else t.sectors end,
    price = case when pct is not null then greatest(250, round(t.price * (100 + pct) / 100 / 250) * 250) else t.price end,
    updated_at = now()
    where id = any(ids) and (boss or shop_id = my);
  get diagnostics k = row_count;
  if k > 0 then perform private.log('product.bulk', k::text, left(v::text,200)); end if;
  return k;
end $$;

-- المادة تنربط بمحلات ثانية: كل محل ياخذ نسخته بسعره ومخزونه، والطلب يوصل لصاحبها
create function public.link_product(pid text, shops jsonb) returns int language plpgsql security definer set search_path = ''
as $$
declare x public.products; e jsonb; k int := 0; root text;
begin
  if not private.can('catalog') then raise exception 'denied'; end if;
  select * into x from public.products where id = pid for update;
  if not found then raise exception 'gone'; end if;
  if jsonb_typeof(shops) is distinct from 'array' or jsonb_array_length(shops) not between 1 and 200 then raise exception 'bad'; end if;
  root := coalesce(x.src, x.id);
  update public.products set src = root where id = x.id and src is null;
  for e in select * from jsonb_array_elements(shops) loop
    if not exists (select 1 from public.shops where id = e->>'id') then raise exception 'shop'; end if;
    if exists (select 1 from public.products where shop_id = e->>'id' and (src = root or id = root)) then continue; end if;
    insert into public.products(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock, about, live, sectors, photos, src)
      values ('p' || substr(replace(gen_random_uuid()::text,'-',''),1,16), e->>'id', coalesce((select max(pos) from public.products where shop_id = e->>'id'),0) + 1, x.name, x.dept, coalesce(round((e->>'p')::numeric), x.price), x.unit, x.img, x.photo, x.height,
        (e->>'st')::numeric, x.about, true, x.sectors, x.photos, root);
    k := k + 1;
  end loop;
  perform private.log('product.link', pid, x.name || ' (' || k || ')');
  return k;
end $$;
create function public.move_products(ids text[], sid text) returns int language plpgsql security definer set search_path = ''
as $$
declare k int;
begin
  if not private.can('catalog') then raise exception 'denied'; end if;
  if not exists (select 1 from public.shops where id = sid) then raise exception 'shop'; end if;
  if cardinality(ids) not between 1 and 500 then raise exception 'bad'; end if;
  update public.products set shop_id = sid, pos = pos + 10000, updated_at = now() where id = any(ids) and shop_id <> sid;
  get diagnostics k = row_count;
  update public.reviews set shop_id = sid where product_id = any(ids) and shop_id <> sid;
  perform private.log('product.move', sid, k::text);
  return k;
end $$;
create function public.drop_products(ids text[]) returns int language plpgsql security definer set search_path = ''
as $$
declare boss boolean := private.can('catalog'); my text := private.my_shop(); k int;
begin
  if not boss and my is null then raise exception 'denied'; end if;
  if cardinality(ids) not between 1 and 500 then raise exception 'bad'; end if;
  delete from public.products where id = any(ids) and (boss or shop_id = my);
  get diagnostics k = row_count;
  if k > 0 then perform private.log('product.drop', k::text, array_to_string(ids[1:5], ',')); end if;
  return k;
end $$;
-- الصور اللي ما بقى منتج يستعملها، حتى تنمسح من المخزن بأمان
create function public.free_media(paths text[]) returns text[] language plpgsql stable security definer set search_path = ''
as $$ begin
  if not (private.can('catalog') or private.my_shop() is not null) then raise exception 'denied'; end if;
  return coalesce((select array_agg(x) from unnest(paths) x where (private.can('catalog') or x like 'shops/' || private.my_shop() || '/%') and not exists (select 1 from public.products p where p.photo = x or x = any(p.photos))), '{}');
end $$;
create function public.srv_free_media(paths text[]) returns text[] language sql stable security definer set search_path = ''
as $$ select coalesce(array_agg(x),'{}') from unnest(paths) x where not exists (select 1 from public.products p where p.photo = x or x = any(p.photos)) $$;

-- لوحة قديمة مفتوحة عند أحد: المخفي ما ينمسح لأنها ما تشوفه
create or replace function public.save_shop(s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare sid text := s->>'id'; k int;
begin
  if not (private.can('catalog') or private.mine(sid)) then raise exception 'denied'; end if;
  if jsonb_typeof(s->'items') is distinct from 'array' or jsonb_array_length(s->'items') not between 1 and 500 then raise exception 'items'; end if;
  insert into public.shops as t(id, name, area, phone, hours, color, fee, min, eta)
    values (sid, trim(s->>'name'), coalesce(s->>'area',''), coalesce(s->>'phone',''), coalesce(s->>'hours',''), lower(coalesce(s->>'color','#17191c')), coalesce((s->>'fee')::numeric,0), coalesce((s->>'min')::numeric,0), (s->>'eta')::smallint)
    on conflict (id) do update set name = excluded.name, area = excluded.area, phone = excluded.phone, hours = excluded.hours, color = excluded.color, fee = excluded.fee, min = excluded.min,
      eta = case when s ? 'eta' then excluded.eta else t.eta end, updated_at = now();
  delete from public.products p where p.shop_id = sid and p.live and not exists (select 1 from jsonb_array_elements(s->'items') e where e->>'id' = p.id);
  insert into public.products as p(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock, about)
    select e->>'id', sid, n, trim(e->>'n'), e->>'d', (e->>'p')::numeric, coalesce(nullif(trim(e->>'u'),''),'قطعة'), e->>'im', e->>'ph', (e->>'h')::int, (e->>'st')::numeric, coalesce(btrim(e->>'ab', E' \t\r\n'),'')
    from jsonb_array_elements(s->'items') with ordinality t(e, n) order by e->>'id'
    on conflict (id) do update set pos = excluded.pos, name = excluded.name, dept = excluded.dept, price = excluded.price, unit = excluded.unit, img = excluded.img, photo = excluded.photo, height = excluded.height,
      stock = case when (select (e->>'st') is not distinct from (e->>'st0') from jsonb_array_elements(s->'items') e where e->>'id' = excluded.id limit 1) then p.stock else excluded.stock end,
      about = case when (select e ? 'ab' from jsonb_array_elements(s->'items') e where e->>'id' = excluded.id limit 1) then excluded.about else p.about end, updated_at = now()
    where p.shop_id = sid;
  get diagnostics k = row_count;
  if k <> jsonb_array_length(s->'items') then raise exception 'taken'; end if;
end $$;
create or replace function public.set_style(sid text, t jsonb) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not (private.can('catalog') or private.mine(sid)) then raise exception 'denied'; end if;
  if t is not null and not (coalesce(t->>'c','') ~* '^#[0-9a-f]{6}$' and coalesce(t->>'sign','') ~ '^[a-z]{2,12}$' and coalesce(t->>'lay','') ~ '^[a-z]{2,12}$' and length(coalesce(t->>'say','')) <= 60) then raise exception 'bad'; end if;
  update public.shops set style = case when t is null then null else jsonb_build_object('c',lower(t->>'c'),'sign',t->>'sign','lay',t->>'lay','say',coalesce(t->>'say','')) end, updated_at = now() where id = sid;
  if not found then raise exception 'shop'; end if;
end $$;

-- كل محلات العرض تنحذف سوية. اللي عنده طلب مفتوح يبقى
create function public.drop_demo() returns int language plpgsql security definer set search_path = ''
as $$
declare k int;
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  delete from public.shops s where s.demo and not exists (select 1 from public.members m where m.shop_id = s.id) and not exists (select 1 from public.orders o where o.shop_id = s.id and o.status not in ('done','cancel'));
  get diagnostics k = row_count;
  perform private.log('shop.demo', k::text, '');
  return k;
end $$;

/* ---------- الطلب ---------- */
do $$ declare d text; begin
  select pg_get_functiondef('public.place_order(jsonb,text)'::regprocedure) into d;
  -- المحل والمادة المخفيين ما ينطلبون، والمول المتوقف ما يستلم، والطلب يحمل قطاعه
  d := replace(d, 'select * into s from public.shops where id = sid;', 'if exists (select 1 from public.site where key = ''settings'' and val->>''stop'' = ''true'') then raise exception ''stop''; end if; select * into s from public.shops where id = sid and live;');
  d := replace(d, 'select * into x from public.products where id = it->>''i'' and shop_id = sid;', 'select * into x from public.products where id = it->>''i'' and shop_id = sid and live;');
  d := replace(d, 'insert into public.orders(id, shop_id, buyer, user_id, hist, data) values (oid, sid, who,', 'insert into public.orders(id, shop_id, buyer, sector, user_id, hist, data) values (oid, sid, who, case when o->>''sector'' in (''home'',''trade'',''serve'') then o->>''sector'' end,');
  if length(d) - length(replace(d, 'and live;', '')) <> 18 or d not like '%buyer, sector, user_id%' or d not like '%raise exception ''stop''%' then raise exception 'place_order'; end if;
  execute d;
end $$;

create or replace function private.on_order() returns trigger language plpgsql security definer set search_path = ''
as $$
declare g record; staff boolean; money text := to_char((new.data->>'total')::numeric,'FM999,999,999,999') || ' د.ع';
  w text := case new.status when 'ok' then 'انقبل طلبك' when 'prep' then 'طلبك يتجهّز' when 'ship' then 'طلبك بالطريق' when 'done' then 'وصل طلبك' when 'cancel' then 'انلغى طلبك' end;
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from public.shops where id = new.shop_id) then perform private.tell(null, new.shop_id, 'order', new.id, 'طلب جديد من ' || (new.data->'cust'->>'name'), money); end if;
    perform private.tell(null, null, 'order', new.id, 'طلب جديد: ' || (new.data->>'shopName'), money);
    return null;
  end if;
  if new.status = old.status then return null; end if;
  staff := private.can('orders') or private.mine(new.shop_id) or coalesce(new.driver = (select auth.uid()), false);
  if new.status = 'cancel' then
    for g in select product_id, sum(qty) q from public.order_items where order_id = new.id group by 1 order by 1 loop
      update public.products set stock = stock + g.q where id = g.product_id and stock is not null;
    end loop;
    if not private.mine(new.shop_id) and exists (select 1 from public.shops where id = new.shop_id) then perform private.tell(null, new.shop_id, 'cancel', new.id, case when staff then 'الإدارة ألغت الطلب ' else 'الزبون ألغى الطلب ' end || new.id, coalesce(new.data->>'why','')); end if;
    if not private.can('orders') then perform private.tell(null, null, 'cancel', new.id, case when staff then (new.data->>'shopName') || ' ألغى طلب' else 'الزبون ألغى الطلب ' || new.id end, coalesce(new.data->>'why','')); end if;
    if new.driver is not null then perform private.tell(new.driver, null, 'drive', new.id, 'انلغى التوصيل ' || new.id); end if;
  end if;
  if staff and new.user_id is not null then perform private.tell(new.user_id, null, 'status', new.id, w, coalesce(nullif(new.data->>'why',''), new.data->>'shopName')); end if;
  if coalesce(new.driver = (select auth.uid()), false) and new.status in ('ship','done') then
    if exists (select 1 from public.shops where id = new.shop_id) then perform private.tell(null, new.shop_id, 'drive', new.id, case new.status when 'ship' then 'السائق استلم ' else 'وصل للزبون ' end || new.id, coalesce(new.drv->>'name','')); end if;
  end if;
  return null;
end $$;

-- المحل أو الإدارة. الإلغاء وياه سبب يقراه الزبون. الطلب المنتهي ما يرجع
drop function public.set_status(text, text);
create function public.set_status(oid text, st text, why text default '') returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.orders; t text := private.clean(why, 150);
begin
  if st is null or st not in ('ok','prep','ship','done','cancel') then raise exception 'bad'; end if;
  update public.orders set status = st, hist = hist || jsonb_build_object('s',st,'t',floor(extract(epoch from now())*1000)),
      data = case when st = 'cancel' and t <> '' then data || jsonb_build_object('why', t) else data end,
      cash = case when st = 'done' and driver is not null then (data->>'total')::numeric else cash end,
      cash_at = case when st = 'done' and driver is not null then now() else cash_at end,
      issue = case when st in ('done','cancel') then '' else issue end
    where id = oid and status not in ('done','cancel') and status <> st and jsonb_array_length(hist) < 20
      and (private.can('orders') or private.mine(shop_id)) returning * into r;
  if not found then raise exception 'denied'; end if;
  perform private.log('order.' || st, oid, t);
  return private.order_json(r);
end $$;

-- المادة تنقص أو تنشال وية ما ينقص الطلب. ما يزيد شي على الزبون أبداً
create function public.edit_order(oid text, q jsonb) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare o public.orders; l record; nq numeric; its jsonb := '[]'; tot numeric := 0; k int := 0; e jsonb;
begin
  select * into o from public.orders where id = oid for update;
  if not found or not (private.can('orders') or private.mine(o.shop_id)) then raise exception 'denied'; end if;
  if o.status not in ('new','ok','prep') then raise exception 'late'; end if;
  for l in select * from public.order_items where order_id = oid order by n for update loop
    nq := case when q ? l.n::text then round((q->>l.n::text)::numeric, 3) else l.qty end;
    if nq is null or nq < 0 or nq > l.qty then raise exception 'more'; end if;
    if nq < l.qty then
      k := k + 1;
      update public.products set stock = stock + (l.qty - nq) where id = l.product_id and stock is not null;
    end if;
    if nq = 0 then delete from public.order_items where order_id = oid and n = l.n; continue; end if;
    if nq < l.qty then update public.order_items set qty = nq where order_id = oid and n = l.n; end if;
    e := o.data->'items'->(l.n - 1);
    tot := tot + round(nq * l.price, 3);
    its := its || (coalesce(e,'{}') || jsonb_build_object('q', nq));
  end loop;
  if jsonb_array_length(its) = 0 then raise exception 'empty'; end if;
  if k = 0 then return private.order_json(o); end if;
  -- أرقام البنود تبقى مرتبة ويا الوصل
  delete from public.order_items where order_id = oid;
  insert into public.order_items select oid, n, x->>'i', x->>'n', x->>'d', x->>'u', (x->>'p')::numeric, (x->>'q')::numeric from jsonb_array_elements(its) with ordinality t(x, n);
  update public.orders set data = data || jsonb_build_object('items', its, 'total', tot + coalesce((data->>'fee')::numeric,0), 'edited', true) where id = oid returning * into o;
  perform private.log('order.items', oid, k::text);
  if o.user_id is not null then perform private.tell(o.user_id, null, 'status', oid, 'المحل عدّل طلبك', 'المجموع الجديد ' || to_char((o.data->>'total')::numeric,'FM999,999,999,999') || ' د.ع'); end if;
  return private.order_json(o);
end $$;
create function public.memo_order(oid text, t text) returns void language plpgsql security definer set search_path = ''
as $$ begin
  update public.orders set memo = private.clean(t, 400) where id = oid and (private.can('orders') or private.mine(shop_id));
  if not found then raise exception 'denied'; end if;
end $$;

/* ---------- التوصيل ---------- */
create function public.give_order(oid text, uid uuid) returns void language plpgsql security definer set search_path = ''
as $$
declare d public.members; o public.orders; was uuid;
begin
  if not private.can('orders') then raise exception 'denied'; end if;
  select * into o from public.orders where id = oid for update;
  if not found or o.status in ('done','cancel') then raise exception 'late'; end if;
  was := o.driver;
  if uid is not null then
    select * into d from public.members where user_id = uid and role = 'driver' and active;
    if not found then raise exception 'driver'; end if;
  end if;
  if was is not distinct from uid then return; end if;
  update public.orders set driver = uid, drv = case when uid is not null then jsonb_build_object('name', d.name, 'phone', d.phone) end, given_at = case when uid is not null then now() end, issue = '' where id = oid;
  if uid is not null then perform private.tell(uid, null, 'drive', oid, 'توصيلة جديدة من ' || (o.data->>'shopName'), left(coalesce(o.data->'cust'->>'addr',''),120)); end if;
  if was is not null then perform private.tell(was, null, 'drive', oid, 'انسحبت منك التوصيلة ' || oid); end if;
  perform private.log('order.driver', oid, coalesce(d.name,''));
end $$;
-- السائق: استلم، وصّل ويا المبلغ، أو ما گدر يوصّل ويا السبب
create function public.drive(oid text, st text, got numeric default null, why text default '') returns void language plpgsql security definer set search_path = ''
as $$
declare o public.orders; t text := private.clean(why, 200); me uuid := (select auth.uid());
begin
  if not private.is_driver() then raise exception 'denied'; end if;
  select * into o from public.orders where id = oid and driver = me for update;
  if not found then raise exception 'denied'; end if;
  if st = 'ship' and o.status in ('ok','prep') then
    update public.orders set status = 'ship', issue = '', hist = hist || jsonb_build_object('s','ship','t',floor(extract(epoch from now())*1000)) where id = oid;
  elsif st = 'done' and o.status = 'ship' then
    if got is null or got < 0 or got > 10000000000 then raise exception 'cash'; end if;
    if got <> (o.data->>'total')::numeric and length(t) < 3 then raise exception 'why'; end if;
    update public.orders set status = 'done', cash = got, cash_at = now(), issue = t, hist = hist || jsonb_build_object('s','done','t',floor(extract(epoch from now())*1000)) where id = oid;
    if got <> (o.data->>'total')::numeric then perform private.tell(null, null, 'drive', oid, 'المبلغ مو كامل: ' || oid, t); end if;
  elsif st = 'back' and o.status = 'ship' and length(t) >= 3 then
    update public.orders set issue = t where id = oid;
    perform private.tell(null, null, 'drive', oid, 'ما گدر يوصّل ' || oid, t);
    if exists (select 1 from public.shops where id = o.shop_id) then perform private.tell(null, o.shop_id, 'drive', oid, 'السائق ما گدر يوصّل ' || oid, t); end if;
  else raise exception 'bad'; end if;
end $$;
create function public.drivers() returns jsonb language plpgsql stable security definer set search_path = ''
as $$ begin
  if not private.can('orders') then raise exception 'denied'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name, 'phone', m.phone, 'active', m.active,
      'todo', (select count(*) from public.orders o where o.driver = m.user_id and o.status in ('new','ok','prep')),
      'out', (select count(*) from public.orders o where o.driver = m.user_id and o.status = 'ship'),
      'done', (select count(*) from public.orders o where o.driver = m.user_id and o.status = 'done' and o.created_at > now() - interval '30 days'),
      'held', (select coalesce(sum(o.cash),0) from public.orders o where o.driver = m.user_id and o.settled_at is null)) order by m.active desc, m.name)
    from public.members m where m.role = 'driver'), '[]');
end $$;
create function public.settle(uid uuid, upto numeric) returns numeric language plpgsql security definer set search_path = ''
as $$
declare s numeric;
begin
  if not private.can('orders') then raise exception 'denied'; end if;
  perform 1 from public.members where user_id = uid and role = 'driver' for update;
  select coalesce(sum(cash),0) into s from public.orders where driver = uid and cash is not null and settled_at is null;
  -- إذا وصّل طلب ثاني بين ما فتحت الصفحة وضغطت، المبلغ تغيّر، فلازم يشوفه أول
  if s is distinct from upto then raise exception 'changed'; end if;
  update public.orders set settled_at = now() where driver = uid and cash is not null and settled_at is null;
  perform private.log('cash.settle', uid::text, to_char(s,'FM999,999,999,999'));
  return s;
end $$;

/* ---------- الدعم ---------- */
create function private.ticket_json(t public.tickets) returns jsonb language sql stable set search_path = ''
as $$ select jsonb_build_object('id',t.id,'shop',t.shop_id,'name',t.name,'phone',t.phone,'order',t.order_id,'topic',t.topic,'status',t.status,'t',floor(extract(epoch from t.updated_at)*1000),
  'msgs',(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'us',m.us,'who',m.who,'b',m.body,'t',floor(extract(epoch from m.created_at)*1000)) order by m.id),'[]') from public.ticket_msgs m where m.ticket_id = t.id)) $$;
create function public.open_ticket(t jsonb, secret text default null) returns bigint language plpgsql security definer set search_path = ''
as $$
declare me uuid := (select auth.uid()); sid text; who text; tid bigint; ph text := regexp_replace(coalesce(t->>'phone',''), '\D', '', 'g'); nm text := private.clean(t->>'name',60); b text := private.clean(t->>'body',1000); ip text; oid text := nullif(t->>'order','');
begin
  if private.my_shop() is not null then sid := private.my_shop(); select name, '' into nm, ph from public.shops where id = sid;
  else
    if secret is null or length(secret) not between 32 and 200 then raise exception 'bad'; end if;
    who := private.hash(secret);
    if ph !~ '^07[0-9]{9}$' then raise exception 'phone'; end if;
  end if;
  if length(coalesce(nm,'')) < 2 then raise exception 'name'; end if;
  if length(b) < 5 then raise exception 'body'; end if;
  if coalesce(t->>'topic','') not in ('order','product','deliver','pay','shop','other') then raise exception 'bad'; end if;
  -- الطلب ينربط بس إذا هو مال نفس المرسل
  if oid is not null and not exists (select 1 from public.orders o where o.id = oid and (o.buyer = who or o.user_id = me or o.shop_id = sid)) then oid := null; end if;
  perform pg_advisory_xact_lock(hashtext('open_ticket'));
  ip := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits where k = 'tk'||coalesce(who, private.hash(sid))) >= 10 or (ip <> '' and (select count(*) from private.hits where k = 'ti'||private.hash(ip) and at > now() - interval '1 hour') >= 15)
    or (select count(*) from public.tickets where created_at > now() - interval '1 day') >= 1000 then raise exception 'many'; end if;
  insert into private.hits(k) values ('tk'||coalesce(who, private.hash(sid)));
  if ip <> '' then insert into private.hits(k) values ('ti'||private.hash(ip)); end if;
  insert into public.tickets(shop_id, user_id, buyer, name, phone, order_id, topic, last) values (sid, case when sid is null then (select user_id from public.customers where user_id = me) end, who, nm, ph, oid, t->>'topic', left(b,120)) returning id into tid;
  insert into public.ticket_msgs(ticket_id, us, who, body) values (tid, false, nm, b);
  perform private.tell(null, null, 'ticket', tid::text, 'رسالة دعم من ' || nm, left(b,200));
  return tid;
end $$;
create function public.say_ticket(tid bigint, txt text, secret text default null) returns void language plpgsql security definer set search_path = ''
as $$
declare k public.tickets; b text := private.clean(txt,1000); boss boolean := private.can('support'); me uuid := (select auth.uid()); nm text;
begin
  select * into k from public.tickets where id = tid for update;
  if not found or not (boss or coalesce(k.shop_id = private.my_shop(), false) or coalesce(k.user_id = me, false) or coalesce(length(secret) >= 32 and k.buyer = private.hash(secret), false)) then raise exception 'denied'; end if;
  if length(b) < 1 then raise exception 'body'; end if;
  if (select count(*) from public.ticket_msgs where ticket_id = tid) >= 200 or (not boss and (select count(*) from public.ticket_msgs where ticket_id = tid and not us and created_at > now() - interval '10 minutes') >= 12) then raise exception 'many'; end if;
  if boss then select coalesce(nullif(name,''),'الإدارة') into nm from public.members where user_id = me; else nm := k.name; end if;
  insert into public.ticket_msgs(ticket_id, us, who, body) values (tid, boss, nm, b);
  update public.tickets set status = case when boss then 'wait' else 'open' end, last = left(b,120), updated_at = now() where id = tid;
  if boss then
    if k.shop_id is not null then perform private.tell(null, k.shop_id, 'ticket', tid::text, 'الإدارة ردت عليك', left(b,200));
    elsif k.user_id is not null then perform private.tell(k.user_id, null, 'ticket', tid::text, 'الدعم رد عليك', left(b,200)); end if;
  else perform private.tell(null, null, 'ticket', tid::text, 'رد جديد من ' || k.name, left(b,200)); end if;
end $$;
create function public.set_ticket(tid bigint, st text) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not private.can('support') then raise exception 'denied'; end if;
  update public.tickets set status = st, updated_at = now() where id = tid;
  perform private.log('ticket.' || st, tid::text, '');
end $$;
-- الزبون يشوف محادثاته، والمحل محادثاته، والإدارة تفتح وحدة وحدة
create function public.my_tickets(secret text default null) returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_agg(private.ticket_json(t) order by t.updated_at desc),'[]') from (select * from public.tickets where (length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid()) or shop_id = private.my_shop() order by updated_at desc limit 50) t $$;

/* ---------- الزبائن: من طلباتهم ---------- */
create function public.people(q text default '', skip int default 0) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare s text := '%' || replace(replace(replace(private.clean(q,40),'\','\\'),'%','\%'),'_','\_') || '%';
begin
  if not private.can('orders') then raise exception 'denied'; end if;
  return (with g as (select data->'cust'->>'phone' ph, (array_agg(data->'cust'->>'name' order by created_at desc))[1] nm, (array_agg(data->'cust'->>'addr' order by created_at desc))[1] ad, count(*) n, count(*) filter (where status = 'cancel') x,
        coalesce(sum((data->>'total')::numeric) filter (where status <> 'cancel'),0) v, max(created_at) t from public.orders group by 1),
      f as (select * from g where ph like s or nm ilike s)
    select jsonb_build_object('n', (select count(*) from f), 'rows', coalesce((select jsonb_agg(jsonb_build_object('ph',ph,'name',nm,'addr',ad,'n',n,'x',x,'v',v,'t',floor(extract(epoch from t)*1000),'acct',exists(select 1 from public.customers c where c.phone = ph)) order by t desc) from (select * from f order by t desc offset greatest(skip,0) limit 50) p),'[]')));
end $$;

/* ---------- التقارير: أي فترة، لكل السوق أو لمحل، ويا الفترة اللي قبلها ---------- */
create function public.stats(a date, b date, sid text default null) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare all_ boolean := private.can('reports'); s text := sid; len int := b - a + 1; res jsonb;
begin
  if not all_ then s := private.my_shop(); if s is null then raise exception 'denied'; end if; end if;
  if a is null or b is null or len not between 1 and 400 then raise exception 'bad'; end if;
  with o as materialized (select id, shop_id, status, sector, driver, created_at, hist, (data->>'total')::numeric v, coalesce((data->>'fee')::numeric,0) fee, data->>'shopName' sn, data->'cust'->>'phone' ph, btrim(split_part(data->'cust'->>'addr','،',1)) ar, (created_at at time zone 'Asia/Baghdad')::date dt
      from public.orders where (s is null or shop_id = s) and created_at >= (a - len)::timestamp at time zone 'Asia/Baghdad' and created_at < (b + 1)::timestamp at time zone 'Asia/Baghdad'),
  cur as (select * from o where dt >= a), prv as (select * from o where dt < a), ok as (select * from cur where status <> 'cancel'),
  it as (select i.*, ok.shop_id, ok.sector from public.order_items i join ok on ok.id = i.order_id),
  dn as (select created_at, (select to_timestamp((h->>'t')::numeric/1000) from jsonb_array_elements(hist) h where h->>'s' = 'done' limit 1) d from ok where status = 'done')
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('d', g::date, 'n', (select count(*) from ok where dt = g::date), 'v', (select coalesce(sum(v),0) from ok where dt = g::date)) order by g) from generate_series(a, b, interval '1 day') g),
    'now', (select jsonb_build_object('n', count(*), 'v', coalesce(sum(v),0), 'fee', coalesce(sum(fee),0), 'done', count(*) filter (where status = 'done'), 'dv', coalesce(sum(v) filter (where status = 'done'),0), 'people', count(distinct ph)) from ok),
    'was', (select jsonb_build_object('n', count(*), 'v', coalesce(sum(v),0), 'done', count(*) filter (where status = 'done'), 'people', count(distinct ph)) from prv where status <> 'cancel'),
    'cancel', (select count(*) from cur where status = 'cancel'),
    'cancelWas', (select count(*) from prv where status = 'cancel'),
    'back', (select count(*) from (select ph from ok group by ph having count(*) > 1 or exists (select 1 from public.orders p where p.data->'cust'->>'phone' = ok.ph and p.created_at < a::timestamp at time zone 'Asia/Baghdad')) z),
    'hours', (select round((extract(epoch from avg(d - created_at))/3600)::numeric,1) from dn where d is not null),
    'status', (select coalesce(jsonb_object_agg(status, n),'{}') from (select status, count(*) n from cur group by 1) z),
    'sectors', (select coalesce(jsonb_agg(jsonb_build_object('k',k,'n',n,'v',v) order by v desc),'[]') from (select coalesce(sector,'') k, count(*) n, sum(v) v from ok group by 1) z),
    'shops', (select coalesce(jsonb_agg(jsonb_build_object('k',k,'id',shop_id,'n',n,'v',v) order by v desc),'[]') from (select shop_id, max(sn) k, count(*) n, sum(v) v from ok group by 1 order by 4 desc limit 50) z),
    'depts', (select coalesce(jsonb_agg(jsonb_build_object('k',k,'n',n,'v',v) order by v desc),'[]') from (select dept k, count(distinct order_id) n, round(sum(price*qty)) v from it group by 1 order by 3 desc limit 30) z),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('k',k,'id',product_id,'n',n,'q',q,'u',u,'v',v) order by v desc),'[]') from (select product_id, max(name) k, max(unit) u, count(distinct order_id) n, trim_scale(sum(qty)) q, round(sum(price*qty)) v from it group by 1 order by 6 desc limit 50) z),
    'areas', (select coalesce(jsonb_agg(jsonb_build_object('k',k,'n',n,'v',v) order by n desc, v desc),'[]') from (select ar k, count(*) n, sum(v) v from ok where ar <> '' group by 1 order by 2 desc, 3 desc limit 30) z),
    'drivers', case when all_ then (select coalesce(jsonb_agg(jsonb_build_object('k',k,'n',n,'v',v) order by n desc),'[]') from (select m.name k, count(*) n, sum(ok.v) v from ok join public.members m on m.user_id = ok.driver where ok.status = 'done' group by 1) z) end) into res;
  return res;
end $$;

/* ---------- أول ما تنفتح اللوحة: منو أنا، شنو صلاحيتي، وشكو ينتظر ---------- */
create function public.desk() returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare m public.members; s public.shops; r jsonb; td timestamptz := date_trunc('day', now() at time zone 'Asia/Baghdad') at time zone 'Asia/Baghdad'; sid text; og boolean; cg boolean; sg boolean;
begin
  select * into m from public.members where user_id = (select auth.uid()) and active;
  if not found then raise exception 'denied'; end if;
  r := jsonb_build_object('role', m.role, 'name', m.name, 'email', m.email, 'phone', m.phone, 'perms', to_jsonb(m.perms));
  if m.role = 'driver' then
    return r || jsonb_build_object('n', jsonb_build_object('todo', (select count(*) from public.orders where driver = m.user_id and status in ('new','ok','prep')), 'out', (select count(*) from public.orders where driver = m.user_id and status = 'ship'),
      'held', (select coalesce(sum(cash),0) from public.orders where driver = m.user_id and settled_at is null)));
  end if;
  sid := m.shop_id; og := sid is not null or private.can('orders'); cg := sid is not null or private.can('catalog'); sg := sid is not null or private.can('support');
  if sid is not null then select * into s from public.shops where id = sid; r := r || jsonb_build_object('shop', jsonb_build_object('id', s.id, 'name', s.name, 'live', s.live)); end if;
  return r || jsonb_build_object('n', jsonb_strip_nulls(jsonb_build_object(
    'new', case when og then (select count(*) from public.orders where (sid is null or shop_id = sid) and status = 'new') end,
    'open', case when og then (select count(*) from public.orders where (sid is null or shop_id = sid) and status in ('ok','prep','ship')) end,
    'late', case when og then (select count(*) from public.orders where (sid is null or shop_id = sid) and status = 'new' and created_at < now() - interval '1 hour') end,
    'wait', case when private.can('orders') then (select count(*) from public.orders where status in ('ok','prep') and driver is null) end,
    'issue', case when og then (select count(*) from public.orders where (sid is null or shop_id = sid) and status = 'ship' and issue <> '') end,
    'today', case when og then (select count(*) from public.orders where (sid is null or shop_id = sid) and status <> 'cancel' and created_at >= td) end,
    'sales', case when og then (select coalesce(sum((data->>'total')::numeric),0) from public.orders where (sid is null or shop_id = sid) and status <> 'cancel' and created_at >= td) end,
    'low', case when cg then (select count(*) from public.products where (sid is null or shop_id = sid) and stock <= 3) end,
    'hidden', case when cg then (select count(*) from public.products where (sid is null or shop_id = sid) and not live) end,
    'products', case when cg then (select count(*) from public.products where (sid is null or shop_id = sid)) end,
    'shops', case when private.can('catalog') then (select count(*) from public.shops) end,
    'demo', case when private.can('catalog') then (select count(*) from public.shops where demo) end,
    'joins', case when private.can('catalog') then (select count(*) from public.join_requests where status = 'new') end,
    'tickets', case when sid is not null then (select count(*) from public.tickets where shop_id = sid and status = 'wait') when sg then (select count(*) from public.tickets where status = 'open') end)));
end $$;

create or replace function public.hide_review(rid bigint, h boolean) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not private.can('support') then raise exception 'denied'; end if;
  update public.reviews set hidden = coalesce(h,false) where id = rid;
  perform private.log('review.hide', rid::text, coalesce(h,false)::text);
end $$;
create or replace function public.reply_review(rid bigint, txt text) returns void language plpgsql security definer set search_path = ''
as $$
declare r public.reviews; t text := private.clean(txt, 300); was text; u uuid;
begin
  select reply into was from public.reviews where id = rid;
  update public.reviews set reply = t where id = rid and (private.can('support') or private.mine(shop_id)) returning * into r;
  if not found then raise exception 'denied'; end if;
  select user_id into u from public.orders where id = r.order_id;
  if u is not null and was = '' and t <> '' then perform private.tell(u, null, 'reply', r.product_id, 'المحل رد على تقييمك', t); end if;
end $$;

create or replace function public.export_all() returns jsonb language plpgsql stable security definer set search_path = ''
as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return jsonb_build_object('at', now(),
    'shops', (select coalesce(jsonb_agg(to_jsonb(s)),'[]') from public.shops s),
    'products', (select coalesce(jsonb_agg(to_jsonb(p)),'[]') from public.products p),
    'orders', (select coalesce(jsonb_agg(to_jsonb(o) - 'buyer' - 'user_id'),'[]') from public.orders o),
    'reviews', (select coalesce(jsonb_agg(to_jsonb(r)),'[]') from public.reviews r),
    'joins', (select coalesce(jsonb_agg(to_jsonb(j)),'[]') from public.join_requests j),
    'tickets', (select coalesce(jsonb_agg(private.ticket_json(t)),'[]') from public.tickets t),
    'team', (select coalesce(jsonb_agg(jsonb_build_object('role',m.role,'name',m.name,'phone',m.phone,'email',m.email,'shop',m.shop_id,'perms',m.perms,'active',m.active)),'[]') from public.members m),
    'site', (select coalesce(jsonb_object_agg(key, val),'{}') from public.site));
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.audit enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_msgs enable row level security;
alter table public.push_subs enable row level security;
revoke all on public.audit, public.tickets, public.ticket_msgs, public.push_subs, private.conf from public, anon, authenticated;
grant all on public.audit, public.tickets, public.ticket_msgs, public.push_subs to service_role;
grant select on public.audit to authenticated;
create policy "audit read" on public.audit for select to authenticated using ((select private.is_owner()));
grant select(id, shop_id, name, phone, order_id, topic, status, last, created_at, updated_at) on public.tickets to authenticated;
create policy "tickets read" on public.tickets for select to authenticated using ((select private.can('support')) or shop_id = (select private.my_shop()));
grant select on public.ticket_msgs to authenticated;
create policy "ticket msgs read" on public.ticket_msgs for select to authenticated using (exists (select 1 from public.tickets t where t.id = ticket_id));

drop policy "shops read" on public.shops;
create policy "shops read" on public.shops for select using (live or (select private.can('catalog')) or id = (select private.my_shop()));
drop policy "products read" on public.products;
create policy "products read" on public.products for select using ((live and exists (select 1 from public.shops s where s.id = shop_id and s.live)) or (select private.can('catalog')) or shop_id = (select private.my_shop()));
drop policy "orders read" on public.orders;
create policy "orders read" on public.orders for select to authenticated using ((select private.can('orders')) or shop_id = (select private.my_shop()) or (driver = (select auth.uid()) and (select private.is_driver())));
drop policy "site add" on public.site; drop policy "site edit" on public.site;
create policy "site add" on public.site for insert to authenticated with check ((select private.can('site')));
create policy "site edit" on public.site for update to authenticated using ((select private.can('site'))) with check ((select private.can('site')));
drop policy "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (not hidden or (select private.can('support')) or shop_id = (select private.my_shop()));
drop policy "join read" on public.join_requests; drop policy "join edit" on public.join_requests; drop policy "join drop" on public.join_requests;
create policy "join read" on public.join_requests for select to authenticated using ((select private.can('catalog')));
create policy "join edit" on public.join_requests for update to authenticated using ((select private.can('catalog'))) with check ((select private.can('catalog')));
create policy "join drop" on public.join_requests for delete to authenticated using ((select private.can('catalog')));
drop policy "notifications read" on public.notifications; drop policy "notifications seen" on public.notifications;
create policy "notifications read" on public.notifications for select to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and private.can(private.kind_perm(kind))));
create policy "notifications seen" on public.notifications for update to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and private.can(private.kind_perm(kind)))) with check (true);

drop policy "media see" on storage.objects; drop policy "media add" on storage.objects; drop policy "media drop" on storage.objects;
create policy "media see" on storage.objects for select to authenticated using (bucket_id = 'media' and (((storage.foldername(name))[1] in ('ads','pics') and (select private.can('site'))) or ((storage.foldername(name))[1] = 'shops' and ((select private.can('catalog')) or (storage.foldername(name))[2] = (select private.my_shop())))));
create policy "media add" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (((storage.foldername(name))[1] in ('ads','pics') and (select private.can('site'))) or ((storage.foldername(name))[1] = 'shops' and ((select private.can('catalog')) or (storage.foldername(name))[2] = (select private.my_shop())))));
create policy "media drop" on storage.objects for delete to authenticated using (bucket_id = 'media' and (((storage.foldername(name))[1] in ('ads','pics') and (select private.can('site'))) or ((storage.foldername(name))[1] = 'shops' and ((select private.can('catalog')) or (storage.foldername(name))[2] = (select private.my_shop())))));

revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_owner(), private.my_shop(), private.can(text), private.is_driver(), private.kind_perm(text) to anon, authenticated;
revoke all on function public.push_on(jsonb), public.push_off(text), public.srv_push(bigint,text), public.srv_push_dead(bigint[]), public.srv_conf(text,text), public.open_shop(jsonb), public.edit_shop(text,jsonb), public.sort_shops(text[]), public.save_product(jsonb), public.set_products(text[],jsonb),
  public.link_product(text,jsonb), public.move_products(text[],text), public.drop_products(text[]), public.free_media(text[]), public.srv_free_media(text[]), public.drop_demo(), public.set_status(text,text,text), public.edit_order(text,jsonb), public.memo_order(text,text), public.give_order(text,uuid), public.drive(text,text,numeric,text),
  public.drivers(), public.settle(uuid,numeric), public.open_ticket(jsonb,text), public.say_ticket(bigint,text,text), public.set_ticket(bigint,text), public.my_tickets(text), public.people(text,int), public.stats(date,date,text), public.desk() from public, anon, authenticated;
grant execute on function public.srv_push(bigint,text), public.srv_push_dead(bigint[]), public.srv_conf(text,text), public.srv_free_media(text[]) to service_role;
grant execute on function public.open_ticket(jsonb,text), public.say_ticket(bigint,text,text), public.my_tickets(text) to anon, authenticated;
grant execute on function public.push_on(jsonb), public.push_off(text), public.open_shop(jsonb), public.edit_shop(text,jsonb), public.sort_shops(text[]), public.save_product(jsonb), public.set_products(text[],jsonb), public.link_product(text,jsonb), public.move_products(text[],text), public.drop_products(text[]), public.free_media(text[]),
  public.drop_demo(), public.set_status(text,text,text), public.edit_order(text,jsonb), public.memo_order(text,text), public.give_order(text,uuid), public.drive(text,text,numeric,text), public.drivers(), public.settle(uuid,numeric), public.set_ticket(bigint,text), public.people(text,int), public.stats(date,date,text), public.desk() to authenticated;

alter publication supabase_realtime add table public.tickets, public.products;
