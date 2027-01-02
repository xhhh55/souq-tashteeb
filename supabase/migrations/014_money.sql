-- الفلوس والحقوق: شروط المول، عمولة المحلات وكشف حسابها، المرتجعات، والكوبونات
-- ترقية تضيف بس، وما تمس أي بيانات موجودة

/* ---------- شروط المول والصفحات القانونية ---------- */
alter table public.site drop constraint site_key_check, add constraint site_key_check check (key in ('ads','styles','settings','home','pics','contact','sectors','rules','legal'));
-- الشروط التزام قانوني على صاحب المول، فما يغيّرها غيره
drop policy "site add" on public.site; drop policy "site edit" on public.site;
create policy "site add" on public.site for insert to authenticated with check ((select private.can('site')) and (key not in ('rules','legal') or (select private.is_owner())));
create policy "site edit" on public.site for update to authenticated using ((select private.can('site')) and (key not in ('rules','legal') or (select private.is_owner())))
  with check ((select private.can('site')) and (key not in ('rules','legal') or (select private.is_owner())));
-- كم يوم يرجّع بيها الزبون. fault: مكسورة أو غلط. back: غيّر رأيه، وصفر يعني ما يصير
create function private.rule(k text) returns int language sql stable security definer set search_path = ''
as $$ select case when val->>k ~ '^[0-9]{1,2}$' then (val->>k)::int end from public.site where key = 'rules' $$;

/* ---------- الإشعارات ---------- */
alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop','quote','drill','return','money'));
-- money: صاحب المول بس
create or replace function private.kind_perm(k text) returns text language sql immutable set search_path = ''
as $$ select case when k in ('order','status','cancel','drive','quote','return') then 'orders' when k in ('stock','join','shop','drill') then 'catalog' when k = 'money' then 'owner' else 'support' end $$;
create function private.iqd(v numeric) returns text language sql immutable set search_path = '' as $$ select to_char(v,'FM999,999,999,999') || ' د.ع' $$;

/* ---------- عمولة المحلات ---------- */
-- جدول مقفول: نسبة محل ما يشوفها محل ثاني. السطر '*' نسبة المول العامة
create table public.cuts(
  shop_id text primary key,
  pct numeric(4,2) not null check (pct between 0 and 50),
  at timestamptz not null default now()
);
create function private.pct(sid text) returns numeric language sql stable security definer set search_path = ''
as $$ select coalesce((select pct from public.cuts where shop_id = sid), (select pct from public.cuts where shop_id = '*'), 0) $$;

-- دفتر الحساب: ينكتب بيه وما يتعدل. amount موجب = المول مطلوب للمحل، سالب = المحل مطلوب للمول
create table public.ledger(
  id bigint generated always as identity primary key,
  shop_id text not null,
  kind text not null check (kind in ('sale','back','pay','fix')),
  order_id text,
  return_id bigint,
  -- البضاعة، الخصم اللي على المحل، أجرة التوصيل اللي للمحل، والعمولة ونسبتها وقتها
  goods numeric(14,0) not null default 0,
  off numeric(14,0) not null default 0,
  fee numeric(14,0) not null default 0,
  pct numeric(4,2),
  cut numeric(14,0) not null default 0,
  -- منو استلم كاش الزبون
  held text check (held in ('mall','shop')),
  cash numeric(14,0) not null default 0,
  amount numeric(14,0) not null,
  note text not null default '' check (length(note) <= 200),
  who text not null default '',
  at timestamptz not null default now()
);
create index ledger_shop on public.ledger(shop_id, at desc);
create unique index ledger_sale on public.ledger(order_id) where kind = 'sale';
comment on table public.ledger is 'كل سطر من خادم القاعدة: طلب وصل، مرتجع خلص، دفعة، أو تصحيح بسبب مكتوب';
create function private.bal(sid text) returns numeric language sql stable security definer set search_path = ''
as $$ select coalesce(sum(amount),0) from public.ledger where shop_id = sid $$;
create function private.me_name() returns text language sql stable security definer set search_path = ''
as $$ select coalesce((select coalesce(nullif(name,''), email) from public.members where user_id = (select auth.uid())),'') $$;

/* ---------- الكوبونات ---------- */
create table public.coupons(
  code text primary key check (code ~ '^[A-Z0-9]{3,16}$'),
  -- فارغ: كل المحلات
  shop_id text references public.shops(id) on delete cascade,
  -- منو يتحمل الخصم: اللي سوى الكوبون
  payer text not null check (payer in ('mall','shop')),
  kind text not null check (kind in ('pct','sum','fee')),
  val numeric(12,0) not null default 0,
  cap numeric(12,0) check (cap > 0),
  min numeric(12,0) not null default 0 check (min >= 0),
  -- لكم طلب كله، وكم مرة لكل زبون
  most int check (most between 1 and 100000),
  each_ smallint not null default 1 check (each_ between 1 and 50),
  from_ date, till date,
  live boolean not null default true,
  note text not null default '' check (length(note) <= 120),
  created_at timestamptz not null default now(),
  check (payer = 'mall' or shop_id is not null),
  check (case kind when 'pct' then val between 1 and 90 when 'sum' then val between 250 and 10000000 else val = 0 end),
  check (till is null or from_ is null or till >= from_)
);
create index coupons_shop on public.coupons(shop_id);
create table public.coupon_uses(
  order_id text primary key references public.orders(id) on delete cascade,
  code text not null references public.coupons(code) on delete cascade,
  shop_id text not null,
  ph text not null,
  who text not null,
  off numeric(12,0) not null,
  at timestamptz not null default now()
);
create index coupon_uses_code on public.coupon_uses(code, ph);
-- قيمة الخصم. مدورة لأقرب 250 لأن الدفع كاش، وما تتجاوز قيمة البضاعة
create function private.cp_off(c jsonb, goods numeric, fee numeric) returns numeric language sql immutable set search_path = ''
as $$ select case c->>'kind' when 'fee' then fee
    when 'sum' then least((c->>'val')::numeric, goods)
    when 'pct' then least(round(goods * (c->>'val')::numeric / 100 / 250) * 250, coalesce((c->>'cap')::numeric, goods), goods) else 0 end $$;
-- كم مرة استعمله هذا الزبون. النسبة والتوصيل تنحسب مرة وحدة للسلة كلها: محلات مختلفة بنفس الربع ساعة
create function private.cp_used(c public.coupons, p text, w text, sid text) returns int language sql stable security definer set search_path = ''
as $$ select count(*)::int from public.coupon_uses u where u.code = c.code and (u.ph = p or u.who = w) and not (c.kind <> 'sum' and u.shop_id is distinct from sid and u.at > now() - interval '15 minutes') $$;
create function private.cp_state(c public.coupons) returns text language sql stable security definer set search_path = ''
as $$ select case when c.code is null or not c.live then 'cp_none'
    when c.from_ > (now() at time zone 'Asia/Baghdad')::date then 'cp_soon'
    when c.till < (now() at time zone 'Asia/Baghdad')::date then 'cp_old'
    when c.most is not null and (select count(*) from public.coupon_uses u where u.code = c.code) >= c.most then 'cp_full' end $$;
-- الطلب يمر من هنا: يرجع الكوبون بقيمته، أو يوقف الطلب بسبب واضح. القفل يمنع واحد يتجاوز العدد
create function private.cp_take(code_ text, sid text, goods numeric, fee numeric, p text, w text, seen numeric) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare c public.coupons; e text; r jsonb; v numeric;
begin
  select * into c from public.coupons where code = upper(code_) for update;
  e := private.cp_state(c);
  if e is not null then raise exception '%', e; end if;
  if c.shop_id is not null and c.shop_id <> sid then raise exception 'cp_shop'; end if;
  if goods < c.min then raise exception 'cp_min'; end if;
  if private.cp_used(c, p, w, sid) >= c.each_ then raise exception 'cp_used'; end if;
  r := jsonb_build_object('code',c.code,'kind',c.kind,'val',c.val,'cap',c.cap,'by',c.payer);
  v := private.cp_off(r, goods, fee);
  -- الزبون لازم شاف نفس الرقم
  if v <= 0 or v is distinct from seen then raise exception 'cp_none'; end if;
  return jsonb_strip_nulls(r || jsonb_build_object('off', v));
end $$;
-- يفحصه الزبون بالسلة. الجواب بلا استثناء حتى تنحسب المحاولة الغلط، وما يتخمن الكود
create function public.check_coupon(code text, secret text default null) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare c public.coupons; e text; ip text := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip',''); w text := case when length(secret) between 32 and 200 then private.hash(secret) end; k text := upper(btrim(coalesce(code,'')));
begin
  delete from private.hits where at < now() - interval '1 day';
  if (ip <> '' and (select count(*) from private.hits h where h.k = 'c'||private.hash(ip) and at > now() - interval '1 hour') >= 40)
    or (w is not null and (select count(*) from private.hits h where h.k = 'c'||w and at > now() - interval '1 hour') >= 25)
    or (select count(*) from private.hits h where h.k = 'c*' and at > now() - interval '1 hour') >= 3000 then return jsonb_build_object('e','many'); end if;
  insert into private.hits(k) select x from unnest(array['c*', case when ip <> '' then 'c'||private.hash(ip) end, 'c'||w]) x where x is not null;
  if k !~ '^[A-Z0-9]{3,16}$' then return jsonb_build_object('e','cp_none'); end if;
  select * into c from public.coupons z where z.code = k;
  e := private.cp_state(c);
  if e is null and w is not null and private.cp_used(c, '', w, null) >= c.each_ then e := 'cp_used'; end if;
  if e is not null then return jsonb_build_object('e', e); end if;
  return jsonb_strip_nulls(jsonb_build_object('code',c.code,'kind',c.kind,'val',c.val,'cap',c.cap,'min',c.min,'shop',c.shop_id,'name',(select name from public.shops s where s.id = c.shop_id),'till',c.till));
end $$;
-- صاحب المول يسوي لكل المحلات أو لمحل، والخصم على المول. المحل يسوي لمحله، والخصم عليه
create function public.save_coupon(c jsonb) returns text language plpgsql security definer set search_path = ''
as $$
declare k text := upper(btrim(coalesce(c->>'code',''))); own text := private.my_shop(); boss boolean := private.is_owner(); o public.coupons; sid text;
begin
  if not boss and own is null then raise exception 'denied'; end if;
  if k !~ '^[A-Z0-9]{3,16}$' then raise exception 'cp_code'; end if;
  sid := case when boss then nullif(c->>'shop','') else own end;
  if sid is not null and not exists (select 1 from public.shops where id = sid) then raise exception 'shop'; end if;
  select * into o from public.coupons where code = k for update;
  if found then
    if c->>'new' = 'true' then raise exception 'cp_taken'; end if;
    if not boss and (o.shop_id is distinct from own or o.payer <> 'shop') then raise exception 'denied'; end if;
    -- كوبون المحل على حساب المحل: الإدارة توقفه وتشغله بس
    if boss and o.payer = 'shop' then update public.coupons set live = coalesce((c->>'live')::boolean, live) where code = k; perform private.log('coupon.edit', k, ''); return k; end if;
    update public.coupons set kind = coalesce(c->>'kind',kind), val = case when coalesce(c->>'kind',kind) = 'fee' then 0 else coalesce((c->>'val')::numeric,val) end, cap = case when c ? 'cap' then (c->>'cap')::numeric else cap end, min = coalesce((c->>'min')::numeric,min),
      most = case when c ? 'most' then (c->>'most')::int else most end, each_ = coalesce((c->>'each')::smallint,each_), from_ = case when c ? 'from' then nullif(c->>'from','')::date else from_ end, till = case when c ? 'till' then nullif(c->>'till','')::date else till end,
      live = coalesce((c->>'live')::boolean,live), note = case when c ? 'note' then private.clean(c->>'note',120) else note end, shop_id = case when boss and c ? 'shop' then sid else shop_id end where code = k;
  else
    if c->>'new' is distinct from 'true' then raise exception 'gone'; end if;
    if not boss and (select count(*) from public.coupons where shop_id = own) >= 50 then raise exception 'many'; end if;
    insert into public.coupons(code, shop_id, payer, kind, val, cap, min, most, each_, from_, till, note) values (k, sid, case when boss then 'mall' else 'shop' end, c->>'kind', case when c->>'kind' = 'fee' then 0 else (c->>'val')::numeric end, (c->>'cap')::numeric, coalesce((c->>'min')::numeric,0),
      (c->>'most')::int, coalesce((c->>'each')::smallint,1), nullif(c->>'from','')::date, nullif(c->>'till','')::date, private.clean(c->>'note',120));
  end if;
  perform private.log(case when o.code is null then 'coupon.add' else 'coupon.edit' end, k, '');
  return k;
end $$;
create function public.drop_coupon(k text) returns void language plpgsql security definer set search_path = ''
as $$ begin
  -- المستعمل يبقى لأن حسابه بالدفتر، ينوقف بس
  if exists (select 1 from public.coupon_uses where code = k) then raise exception 'cp_live'; end if;
  delete from public.coupons where code = k and (private.is_owner() or (payer = 'shop' and private.mine(shop_id)));
  if not found then raise exception 'denied'; end if;
  perform private.log('coupon.drop', k, '');
end $$;
create function public.coupons_list() returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare boss boolean := private.is_owner(); own text := private.my_shop();
begin
  if not boss and own is null then raise exception 'denied'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code',c.code,'shop',c.shop_id,'name',s.name,'by',c.payer,'kind',c.kind,'val',c.val,'cap',c.cap,'min',c.min,'most',c.most,'each',c.each_,'from',c.from_,'till',c.till,'live',c.live,'note',c.note,'st',private.cp_state(c),
      'n',coalesce(u.n,0),'off',coalesce(u.v,0),'sales',coalesce(u.t,0)) order by c.live desc, c.created_at desc)
    from public.coupons c left join public.shops s on s.id = c.shop_id
      left join lateral (select count(*) n, sum(x.off) v, sum((o.data->>'total')::numeric) t from public.coupon_uses x join public.orders o on o.id = x.order_id where x.code = c.code) u on true
    where boss or c.shop_id = own), '[]');
end $$;

/* ---------- المرتجعات ---------- */
alter table public.orders add column refund numeric(14,0) not null default 0 check (refund >= 0);
alter table public.order_items add column back numeric not null default 0 check (back >= 0);
comment on column public.orders.refund is 'كم رجع للزبون من هذا الطلب';
create table public.returns(
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  shop_id text not null,
  -- {n: رقم البند, i: المنتج, name, u, p, q}
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  why text not null check (why in ('broken','wrong','less','mind','other')),
  note text not null default '' check (length(note) <= 300),
  -- new: ينتظر جواب. ok: انقبل وينتظر البضاعة والفلوس. done: خلص. no: مرفوض. off: الزبون بطّل
  status text not null default 'new' check (status in ('new','ok','done','no','off')),
  by_staff boolean not null default false,
  say text not null default '' check (length(say) <= 300),
  how text check (how in ('money','swap')),
  -- كم رجع، وشگد منها أجرة توصيل
  paid numeric(14,0) not null default 0,
  fee numeric(14,0) not null default 0,
  payer text check (payer in ('mall','shop')),
  stocked boolean,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index returns_open on public.returns(order_id) where status in ('new','ok');
create index returns_shop on public.returns(shop_id, created_at desc);
create index returns_order on public.returns(order_id);
create table public.return_pics(
  return_id bigint not null references public.returns(id) on delete cascade,
  n smallint not null check (n between 1 and 3),
  img bytea not null check (octet_length(img) between 100 and 260000),
  primary key (return_id, n)
);
create function private.done_at(o public.orders) returns timestamptz language sql immutable set search_path = ''
as $$ select to_timestamp(max((h->>'t')::numeric)/1000) from jsonb_array_elements(o.hist) h where h->>'s' = 'done' $$;
-- لشوكت يكدر يرجّع: للعيب ولتغيير الرأي. إذا صاحب المول ما ثبّت مدة، العيب شهر وتغيير الرأي ما ينفتح
create function private.back_till(o public.orders, mind boolean) returns timestamptz language sql stable security definer set search_path = ''
as $$ select case when o.status = 'done' then private.done_at(o) + make_interval(days => case when mind then coalesce(private.rule('back'),0) else greatest(coalesce(private.rule('fault'),30), coalesce(private.rule('back'),0)) end) end $$;
-- يتأكد من البنود ويرجعها بأسمائها وأسعارها
create function private.back_items(o public.orders, its jsonb) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare e jsonb; l public.order_items; q numeric; out jsonb := '[]'; seen int[] := '{}';
begin
  if jsonb_typeof(its) is distinct from 'array' or jsonb_array_length(its) not between 1 and 100 then raise exception 'items'; end if;
  for e in select * from jsonb_array_elements(its) loop
    if jsonb_typeof(e->'n') is distinct from 'number' or jsonb_typeof(e->'q') is distinct from 'number' then raise exception 'items'; end if;
    select * into l from public.order_items where order_id = o.id and n = (e->>'n')::int;
    q := round((e->>'q')::numeric, 3);
    if not found or l.n = any(seen) or q <= 0 then raise exception 'items'; end if;
    if q > l.qty - l.back then raise exception 'ret_more'; end if;
    seen := seen || l.n::int;
    out := out || jsonb_build_object('n',l.n,'i',l.product_id,'name',l.name,'u',l.unit,'p',l.price,'q',q);
  end loop;
  return out;
end $$;
-- المبلغ اللي يرجع: البضاعة ناقص حصتها من الخصم، وكم باقي من أجرة التوصيل يكدر يرجع وياها
create function private.back_sum(o public.orders, its jsonb) returns jsonb language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('goods', v, 'part', d, 'net', round(v) - d, 'fee', greatest(0, coalesce((o.data->>'fee')::numeric,0) - case when o.data->'cp'->>'kind' = 'fee' then (o.data->'cp'->>'off')::numeric else 0 end - f))
  from (select v, f, case when g > 0 and o.data ? 'cp' and o.data->'cp'->>'kind' <> 'fee' then round((o.data->'cp'->>'off')::numeric * v / g) else 0 end d from
    (select (select sum((e->>'p')::numeric * (e->>'q')::numeric) from jsonb_array_elements(its) e) v, (select sum(price * qty) from public.order_items where order_id = o.id) g,
      coalesce((select sum(r.fee) from public.returns r where r.order_id = o.id and r.status = 'done'),0) f) z) y $$;
create function private.back_json(r public.returns) returns jsonb language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('id',r.id,'st',r.status,'why',r.why,'note',r.note,'say',r.say,'how',r.how,'paid',r.paid,'t',private.ms(r.created_at),'up',private.ms(r.updated_at),
    'items',(select jsonb_agg(jsonb_build_object('n',e->'n','name',e->'name','u',e->'u','q',e->'q')) from jsonb_array_elements(r.items) e)) $$;

create or replace function private.order_json(o public.orders) returns jsonb language sql stable set search_path = ''
as $$ select (o.data #- '{cp,by}') || jsonb_strip_nulls(jsonb_build_object('refund', nullif(o.refund,0),
    'rets', (select jsonb_agg(private.back_json(r) order by r.id) from public.returns r where r.order_id = o.id),
    'till', private.ms(private.back_till(o, false)), 'mind', private.ms(private.back_till(o, true)),
    'gone', (select jsonb_object_agg(i.n, i.back) from public.order_items i where i.order_id = o.id and i.back > 0)))
  || jsonb_build_object('id',o.id,'shopId',o.shop_id,'status',o.status,'hist',o.hist,'created',floor(extract(epoch from o.created_at)*1000),
  'drv', case when o.status = 'ship' and o.drv is not null then jsonb_build_object('name', o.drv->>'name', 'phone', o.drv->>'phone') end,
  'rv',coalesce((select jsonb_object_agg(r.product_id, r.stars) from public.reviews r where r.order_id = o.id),'{}')) $$;

-- الزبون يطلب يرجّع: من جهازه أو حسابه، بعد ما وصل، وبالمدة
create function public.ask_return(oid text, r jsonb, secret text default null, pics text[] default '{}') returns jsonb language plpgsql security definer set search_path = ''
as $$
declare o public.orders; rid bigint; w text := r->>'why'; its jsonb; b bytea; t text; k int := 0;
begin
  select * into o from public.orders where id = oid for update;
  if not found or not coalesce((length(secret) >= 32 and o.buyer = private.hash(secret)) or o.user_id = (select auth.uid()), false) then raise exception 'denied'; end if;
  if w is null or w not in ('broken','wrong','less','mind','other') then raise exception 'bad'; end if;
  if o.status <> 'done' or now() > private.back_till(o, w = 'mind') then raise exception 'ret_late'; end if;
  if exists (select 1 from public.returns where order_id = oid and status in ('new','ok')) then raise exception 'ret_open'; end if;
  if (select count(*) from public.returns where order_id = oid) >= 4 then raise exception 'many'; end if;
  if w in ('other','less') and length(private.clean(r->>'note',300)) < 3 then raise exception 'why'; end if;
  its := private.back_items(o, r->'items');
  if coalesce(cardinality(pics),0) > 3 then raise exception 'pics'; end if;
  insert into public.returns(order_id, shop_id, items, why, note) values (oid, o.shop_id, its, w, private.clean(r->>'note',300)) returning id into rid;
  delete from public.return_pics p using public.returns z where z.id = p.return_id and z.created_at < now() - interval '90 days';
  if pg_total_relation_size('public.return_pics') < 80 * 1024 * 1024 then
    foreach t in array coalesce(pics,'{}') loop
      begin b := decode(t, 'base64'); exception when others then raise exception 'pics'; end;
      if not (substring(b from 1 for 3) = '\xffd8ff'::bytea or (substring(b from 1 for 4) = 'RIFF'::bytea and substring(b from 9 for 4) = 'WEBP'::bytea)) or octet_length(b) not between 100 and 260000 then raise exception 'pics'; end if;
      k := k + 1; insert into public.return_pics values (rid, k, b);
    end loop;
  end if;
  t := (o.data->'cust'->>'name') || ' يريد يرجّع من الطلب ' || oid;
  if exists (select 1 from public.shops where id = o.shop_id) then perform private.tell(null, o.shop_id, 'return', rid::text, 'طلب إرجاع جديد', t); end if;
  perform private.tell(null, null, 'return', rid::text, 'طلب إرجاع: ' || (o.data->>'shopName'), t);
  return private.order_json(o);
end $$;
create function public.stop_return(rid bigint, secret text default null) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare o public.orders; r public.returns;
begin
  select * into r from public.returns where id = rid;
  select * into o from public.orders where id = r.order_id for update;
  if not found or not coalesce((length(secret) >= 32 and o.buyer = private.hash(secret)) or o.user_id = (select auth.uid()), false) then raise exception 'denied'; end if;
  update public.returns set status = 'off', updated_at = now() where id = rid and status in ('new','ok');
  if not found then raise exception 'late'; end if;
  if exists (select 1 from public.shops where id = o.shop_id) then perform private.tell(null, o.shop_id, 'return', rid::text, 'الزبون بطّل الإرجاع', o.id); end if;
  return private.order_json(o);
end $$;
-- المحل أو الإدارة تسجله بنفسها: الزبون اتصل، أو رجّع مادة على الباب
create function public.add_return(oid text, r jsonb) returns bigint language plpgsql security definer set search_path = ''
as $$
declare o public.orders; rid bigint; w text := coalesce(r->>'why','other');
begin
  select * into o from public.orders where id = oid for update;
  if not found or not (private.can('orders') or private.mine(o.shop_id)) then raise exception 'denied'; end if;
  if o.status <> 'done' then raise exception 'ret_late'; end if;
  if exists (select 1 from public.returns where order_id = oid and status in ('new','ok')) then raise exception 'ret_open'; end if;
  insert into public.returns(order_id, shop_id, items, why, note, status, by_staff) values (oid, o.shop_id, private.back_items(o, r->'items'), w, private.clean(r->>'note',300), 'ok', true) returning id into rid;
  perform private.log('return.add', oid, rid::text);
  perform private.tell_buyer(o.user_id, o.buyer, 'return', oid, 'انقبل الإرجاع', 'الطلب ' || oid);
  return rid;
end $$;
-- قبول أو رفض بسبب. الإدارة تكدر تقلب رفض المحل لقبول
create function public.judge_return(rid bigint, yes boolean, why text default '') returns void language plpgsql security definer set search_path = ''
as $$
declare r public.returns; o public.orders; t text := private.clean(why,300); boss boolean := private.can('orders');
begin
  select * into r from public.returns where id = rid for update;
  if not found or not (boss or private.mine(r.shop_id)) then raise exception 'denied'; end if;
  if yes is null or not (r.status = 'new' or (boss and yes and r.status = 'no')) then raise exception 'late'; end if;
  if not yes and length(t) < 3 then raise exception 'why'; end if;
  -- قلب الرفض بعد ما الزبون فتح واحد ثاني
  if yes and r.status = 'no' and exists (select 1 from public.returns where order_id = r.order_id and status in ('new','ok')) then raise exception 'ret_open'; end if;
  update public.returns set status = case when yes then 'ok' else 'no' end, say = t, updated_at = now() where id = rid;
  select * into o from public.orders where id = r.order_id;
  perform private.log(case when yes then 'return.ok' else 'return.no' end, r.order_id, t);
  perform private.tell_buyer(o.user_id, o.buyer, 'return', o.id, case when yes then 'انقبل الإرجاع' else 'انرفض الإرجاع' end, coalesce(nullif(t,''), 'الطلب ' || o.id));
  if boss and exists (select 1 from public.shops where id = r.shop_id) then perform private.tell(null, r.shop_id, 'return', rid::text, case when yes then 'الإدارة قبلت الإرجاع ' else 'الإدارة رفضت الإرجاع ' end || o.id, t);
  elsif not boss then perform private.tell(null, null, 'return', rid::text, (o.data->>'shopName') || case when yes then ' قبل الإرجاع ' else ' رفض الإرجاع ' end || o.id, t); end if;
end $$;
-- رجعت البضاعة ورجعت الفلوس، أو انبدلت. المخزون والمبيعات والعمولة تتصحح هنا مرة وحدة
create function public.close_return(rid bigint, how_ text, paid_ numeric default 0, payer_ text default null, stock_ boolean default false, why text default '') returns void language plpgsql security definer set search_path = ''
as $$
declare r public.returns; o public.orders; m jsonb; e jsonb; net numeric; rg numeric := 0; k numeric; vr numeric; sd numeric; cb numeric; l public.ledger; boss boolean := private.can('orders'); t text := private.clean(why,200); pp text;
begin
  select * into r from public.returns where id = rid for update;
  if not found or not (boss or private.mine(r.shop_id)) then raise exception 'denied'; end if;
  if r.status <> 'ok' then raise exception 'late'; end if;
  if how_ is null or how_ not in ('money','swap') then raise exception 'bad'; end if;
  select * into o from public.orders where id = r.order_id for update;
  if how_ = 'money' then
    -- المحل يرجّع من جيبه بس. فلوس المول الإدارة تقررها
    pp := case when boss then payer_ else 'shop' end;
    if pp is null or pp not in ('mall','shop') then raise exception 'bad'; end if;
    m := private.back_sum(o, r.items); net := (m->>'net')::numeric;
    if paid_ is null or paid_ < 0 or paid_ <> round(paid_) or paid_ > net + (m->>'fee')::numeric then raise exception 'ret_sum'; end if;
    if paid_ < net and length(t) < 3 then raise exception 'why'; end if;
    rg := least(paid_, net); k := case when net > 0 then rg / net else 0 end;
    select * into l from public.ledger where order_id = o.id and kind = 'sale';
    if found then
      vr := round((m->>'goods')::numeric * k); sd := case when o.data->'cp'->>'by' = 'shop' then round((m->>'part')::numeric * k) else 0 end;
      cb := round((vr - sd) * l.pct / 100);
      insert into public.ledger(shop_id, kind, order_id, return_id, goods, off, fee, pct, cut, held, cash, amount, note, who) values (o.shop_id, 'back', o.id, rid, -vr, -sd, -(paid_ - rg), l.pct, -cb, pp, -paid_,
        -(vr - sd - cb) - (paid_ - rg) + case when pp = 'shop' then paid_ else 0 end, t, private.me_name());
    end if;
    for e in select * from jsonb_array_elements(r.items) loop
      update public.order_items set back = back + (e->>'q')::numeric where order_id = o.id and n = (e->>'n')::int and back + (e->>'q')::numeric <= qty;
      if not found then raise exception 'ret_more'; end if;
    end loop;
    update public.orders set refund = refund + paid_ where id = o.id;
  end if;
  -- بالفلوس: اللي يصلح للبيع يرجع للرف. بالتبديل: طلعت وحدة بدلها، والراجعة ترجع إذا تصلح
  for e in select * from jsonb_array_elements(r.items) loop
    update public.products set stock = greatest(0, stock + (e->>'q')::numeric * (case when stock_ then 1 else 0 end - case when how_ = 'swap' then 1 else 0 end)) where id = e->>'i' and stock is not null;
  end loop;
  update public.returns set status = 'done', how = how_, paid = case when how_ = 'money' then paid_ else 0 end, fee = case when how_ = 'money' then paid_ - rg else 0 end, payer = pp, stocked = stock_, say = case when t <> '' then t else say end, updated_at = now() where id = rid;
  perform private.log('return.done', o.id, case when how_ = 'money' then private.iqd(paid_) else 'تبديل' end);
  perform private.tell_buyer(o.user_id, o.buyer, 'return', o.id, case when how_ = 'money' then 'رجعتلك ' || private.iqd(paid_) else 'انبدلت المادة' end, 'الطلب ' || o.id);
  if boss and exists (select 1 from public.shops where id = o.shop_id) then perform private.tell(null, o.shop_id, 'return', rid::text, 'خلص الإرجاع ' || o.id, case when how_ = 'money' then private.iqd(paid_) else 'تبديل' end);
  elsif not boss then perform private.tell(null, null, 'return', rid::text, (o.data->>'shopName') || ' خلّص الإرجاع ' || o.id, case when how_ = 'money' then private.iqd(paid_) else 'تبديل' end); end if;
end $$;
create function public.returns_list(st text default null, sid text default null, oid text default null) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare boss boolean := private.can('orders'); own text := private.my_shop();
begin
  if not boss and own is null then raise exception 'denied'; end if;
  return coalesce((select jsonb_agg(x.j order by x.id desc) from (select r.id, private.back_json(r) || jsonb_build_object('order',r.order_id,'shop',r.shop_id,'name',o.data->>'shopName','cust',o.data->'cust','items',r.items,'payer',r.payer,'stocked',r.stocked,'staff',r.by_staff,
      'sum',case when r.status in ('new','ok','no') then private.back_sum(o, r.items) end,'cp',o.data->'cp','total',(o.data->>'total')::numeric,'driven',o.driver is not null,'pics',(select count(*) from public.return_pics p where p.return_id = r.id)) j
    from public.returns r join public.orders o on o.id = r.order_id
    where (boss or r.shop_id = own) and (sid is null or r.shop_id = sid) and (oid is null or r.order_id = oid) and (st is null or case st when 'open' then r.status in ('new','ok') else r.status not in ('new','ok') end)
    order by r.id desc limit 200) x), '[]');
end $$;
create function public.return_photos(rid bigint) returns text[] language sql stable security definer set search_path = ''
as $$ select coalesce(array_agg(translate(encode(p.img,'base64'), E'\n', '') order by p.n),'{}') from public.return_pics p join public.returns r on r.id = p.return_id where r.id = rid and (private.can('orders') or private.mine(r.shop_id)) $$;

/* ---------- كنس اللي خلص وقته ---------- */
-- صفحة الخصوصية توعد إن الصور تنمسح بعد 90 يوم. الكنس يمشي ويا أي إشعار، مرة بالساعة بالكثير
create function private.sweep() returns void language plpgsql security definer set search_path = ''
as $$ begin
  insert into private.conf(k, v) values ('swept', extract(epoch from now())::bigint::text) on conflict (k) do update set v = excluded.v where private.conf.v::bigint < extract(epoch from now())::bigint - 3600;
  if not found then return; end if;
  delete from public.quote_pics p using public.quotes z where z.id = p.quote_id and z.created_at < now() - interval '90 days';
  delete from public.return_pics p using public.returns z where z.id = p.return_id and z.created_at < now() - interval '90 days';
  delete from public.notifications where created_at < now() - interval '90 days';
  delete from public.audit where at < now() - interval '1 year';
  delete from private.hits where at < now() - interval '1 day';
end $$;
create or replace function private.tell(u uuid, s text, k text, r text, t text, b text default '') returns void language sql security definer set search_path = ''
as $$ select private.sweep(); insert into public.notifications(user_id, shop_id, kind, ref, title, body) values (u, s, k, r, left(t,120), left(b,300)); $$;

/* ---------- الدفتر ينكتب من يوصل الطلب ---------- */
create function private.on_money() returns trigger language plpgsql security definer set search_path = ''
as $$
declare g numeric; d numeric; sd numeric; f numeric := coalesce((new.data->>'fee')::numeric,0); t numeric := (new.data->>'total')::numeric; p numeric; c numeric; self boolean := new.driver is null;
begin
  -- الكوبون يرجع للزبون إذا انلغى طلبه
  if new.status = 'cancel' then delete from public.coupon_uses where order_id = new.id; return null; end if;
  if not exists (select 1 from public.shops where id = new.shop_id and not demo) then return null; end if;
  select coalesce(sum(price * qty),0) into g from public.order_items where order_id = new.id;
  d := coalesce((new.data->'cp'->>'off')::numeric,0);
  sd := case when new.data->'cp'->>'by' = 'shop' then d else 0 end;
  p := private.pct(new.shop_id);
  -- العمولة على البضاعة بعد خصم المحل. التوصيل ما عليه عمولة
  c := round((g - case when new.data->'cp'->>'kind' = 'fee' then 0 else sd end) * p / 100);
  -- أجرة التوصيل للي وصّل
  insert into public.ledger(shop_id, kind, order_id, goods, off, fee, pct, cut, held, cash, amount) values (new.shop_id, 'sale', new.id, round(g), sd, case when self then f else 0 end, p, c, case when self then 'shop' else 'mall' end, round(t),
    round(g - sd - c + case when self then f - t else 0 end)) on conflict do nothing;
  return null;
end $$;
create trigger orders_money after update of status on public.orders for each row when (new.status is distinct from old.status and new.status in ('done','cancel')) execute function private.on_money();

/* ---------- الحساب ويا المحلات ---------- */
create function public.money() returns jsonb language plpgsql stable security definer set search_path = ''
as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return jsonb_build_object('def', (select pct from public.cuts where shop_id = '*'),
    'shops', coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'phone',s.phone,'own',c.pct,'pct',private.pct(s.id),'bal',coalesce(l.b,0),'sales',coalesce(l.g,0),'cut',coalesce(l.c,0),'n',coalesce(l.n,0),'last',private.ms(l.p)) order by abs(coalesce(l.b,0)) desc, s.name)
      from public.shops s left join public.cuts c on c.shop_id = s.id left join lateral (select sum(amount) b, sum(goods) g, sum(cut) c, count(*) filter (where kind = 'sale') n, max(at) filter (where kind = 'pay') p from public.ledger where shop_id = s.id) l on true
      where not s.demo or l.b is not null), '[]'),
    -- حساب محل انحذف يبقى ينشاف لحد ما يتصفى
    'gone', coalesce((select jsonb_agg(jsonb_build_object('id',z.shop_id,'bal',z.b,'name',(select o.data->>'shopName' from public.orders o where o.shop_id = z.shop_id order by o.created_at desc limit 1))) from (select shop_id, sum(amount) b from public.ledger g where not exists (select 1 from public.shops s where s.id = g.shop_id) group by 1 having sum(amount) <> 0) z), '[]'));
end $$;
create function public.statement(a date, b date, sid text default null) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare s text := case when private.is_owner() then sid else private.my_shop() end; t0 timestamptz := a::timestamp at time zone 'Asia/Baghdad'; t1 timestamptz := (b + 1)::timestamp at time zone 'Asia/Baghdad';
begin
  if s is null then raise exception 'denied'; end if;
  if a is null or b is null or b - a not between 0 and 800 then raise exception 'bad'; end if;
  return jsonb_build_object('bal', private.bal(s), 'pct', private.pct(s), 'was', (select coalesce(sum(amount),0) from public.ledger where shop_id = s and at < t0),
    'rows', coalesce((select jsonb_agg(x.j order by x.id desc) from (select l.id, jsonb_build_object('id',l.id,'kind',l.kind,'order',l.order_id,'goods',l.goods,'off',l.off,'fee',l.fee,'pct',l.pct,'cut',l.cut,'held',l.held,'cash',l.cash,'amount',l.amount,'note',l.note,'who',case when private.is_owner() then l.who else '' end,'t',private.ms(l.at)) j
      from public.ledger l where l.shop_id = s and l.at >= t0 and l.at < t1 order by l.id desc limit 2000) x), '[]'),
    'sum', (select jsonb_build_object('n',count(*) filter (where kind = 'sale'),'goods',coalesce(sum(goods) filter (where kind = 'sale'),0),'back',coalesce(-sum(goods) filter (where kind = 'back'),0),'off',coalesce(sum(off),0),'fee',coalesce(sum(fee),0),'cut',coalesce(sum(cut),0),'pay',coalesce(-sum(amount) filter (where kind = 'pay'),0),'fix',coalesce(sum(amount) filter (where kind = 'fix'),0))
      from public.ledger where shop_id = s and at >= t0 and at < t1));
end $$;
create function public.set_cut(sid text, pct_ numeric) returns void language plpgsql security definer set search_path = ''
as $$
declare k text := coalesce(nullif(sid,''),'*'); was numeric;
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  if pct_ is not null and (pct_ < 0 or pct_ > 50) then raise exception 'cut'; end if;
  if k <> '*' and not exists (select 1 from public.shops where id = k) then raise exception 'shop'; end if;
  was := private.pct(k);
  if pct_ is null then delete from public.cuts where shop_id = k;
  else insert into public.cuts values (k, pct_, now()) on conflict (shop_id) do update set pct = excluded.pct, at = now(); end if;
  perform private.log('money.cut', k, coalesce(trim_scale(pct_)::text || '%', 'العامة'));
  if k <> '*' and private.pct(k) <> was then perform private.tell(null, k, 'money', k, 'نسبة المول على محلك صارت ' || trim_scale(private.pct(k)) || '%', 'تنحسب على الطلبات اللي توصل من هسه. القديمة تبقى على نسبتها.'); end if;
  -- العامة تخص كل محل ما إله نسبة خاصة، فكلهم يعرفون
  if k = '*' and private.pct('*') <> was then perform private.tell(null, s.id, 'money', s.id, 'عمولة المول صارت ' || trim_scale(private.pct('*')) || '%', 'تنحسب على الطلبات اللي توصل من هسه. القديمة تبقى على نسبتها.')
    from public.shops s where not s.demo and not exists (select 1 from public.cuts c where c.shop_id = s.id); end if;
end $$;
-- دفعة بين المول والمحل. الاتجاه يحدده الحساب، وإذا تغيّر من فتحت الصفحة يوقف
create function public.pay_shop(sid text, amt numeric, upto numeric, note_ text default '') returns numeric language plpgsql security definer set search_path = ''
as $$
declare b numeric; t text := private.clean(note_,200);
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  perform pg_advisory_xact_lock(hashtext('bal' || sid));
  b := private.bal(sid);
  if b is distinct from upto then raise exception 'changed'; end if;
  if amt is null or amt <= 0 or amt <> round(amt) or amt > abs(b) then raise exception 'pay_sum'; end if;
  insert into public.ledger(shop_id, kind, amount, held, cash, note, who) values (sid, 'pay', -sign(b) * amt, case when b > 0 then 'shop' else 'mall' end, amt, t, private.me_name());
  perform private.log('money.pay', sid, case when b > 0 then 'للمحل ' else 'من المحل ' end || private.iqd(amt));
  if exists (select 1 from public.shops where id = sid) then perform private.tell(null, sid, 'money', sid, case when b > 0 then 'المول سلّمك ' else 'المول استلم منك ' end || private.iqd(amt), case when b - sign(b) * amt = 0 then 'الحساب متصفي.' else 'الباقي ' || private.iqd(abs(b - sign(b) * amt)) end); end if;
  return b - sign(b) * amt;
end $$;
create function public.fix_shop(sid text, amt numeric, note_ text) returns numeric language plpgsql security definer set search_path = ''
as $$
declare t text := private.clean(note_,200);
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  if amt is null or amt = 0 or amt <> round(amt) or abs(amt) > 1000000000 then raise exception 'pay_sum'; end if;
  if length(t) < 3 then raise exception 'why'; end if;
  if not exists (select 1 from public.shops where id = sid) and not exists (select 1 from public.ledger where shop_id = sid) then raise exception 'shop'; end if;
  perform pg_advisory_xact_lock(hashtext('bal' || sid));
  insert into public.ledger(shop_id, kind, amount, note, who) values (sid, 'fix', amt, t, private.me_name());
  perform private.log('money.fix', sid, private.iqd(amt) || '، ' || t);
  if exists (select 1 from public.shops where id = sid) then perform private.tell(null, sid, 'money', sid, 'تصحيح بحسابك: ' || case when amt > 0 then 'إلك ' else 'عليك ' end || private.iqd(abs(amt)), t); end if;
  return private.bal(sid);
end $$;

/* ---------- ربط اللي موجود ---------- */
do $$ declare d text; n text; begin
  -- الطلب: الكوبون ينفحص وينخصم على الخادم
  select pg_get_functiondef('public.place_order(jsonb,text)'::regprocedure) into d;
  n := replace(d, 'oid text := o->>''id'';', 'oid text := o->>''id''; cp jsonb;');
  n := replace(n, '  -- المخزون ينحجز مع الطلب', '  if coalesce(o->>''cp'','''') <> '''' then cp := private.cp_take(o->>''cp'', sid, tot, s.fee, private.hash(ph), who, (o->>''off'')::numeric); end if;
  -- المخزون ينحجز مع الطلب');
  n := replace(n, '''total'',tot + s.fee,''pay'',''cash'',', '''total'',tot + s.fee - coalesce((cp->>''off'')::numeric,0),''pay'',''cash'',');
  n := replace(n, '''note'',coalesce(c->>''note'',''''))))', '''note'',coalesce(c->>''note'',''''))) || case when cp is null then ''{}''::jsonb else jsonb_build_object(''cp'',cp) end)');
  n := replace(n, '  return private.order_json(r);
end', '  if cp is not null then insert into public.coupon_uses(order_id, code, shop_id, ph, who, off) values (oid, cp->>''code'', sid, private.hash(ph), who, (cp->>''off'')::numeric); end if;
  return private.order_json(r);
end');
  if position('cp jsonb;' in n) = 0 or position('private.cp_take' in n) = 0 or position('- coalesce((cp->>' in n) = 0 or position('jsonb_build_object(''cp'',cp)' in n) = 0 or position('into public.coupon_uses' in n) = 0 then raise exception 'place_order'; end if; execute n;
  -- تنقيص الكميات: الخصم ينحسب من جديد على الباقي
  select pg_get_functiondef('public.edit_order(text,jsonb)'::regprocedure) into d;
  n := replace(d, '''total'', tot + coalesce((data->>''fee'')::numeric,0), ''edited'', true) where', '''total'', tot + coalesce((data->>''fee'')::numeric,0) - private.cp_off(data->''cp'', tot, coalesce((data->>''fee'')::numeric,0)), ''edited'', true)
    || case when data ? ''cp'' then jsonb_build_object(''cp'', (data->''cp'') || jsonb_build_object(''off'', private.cp_off(data->''cp'', tot, coalesce((data->>''fee'')::numeric,0)))) else ''{}''::jsonb end where');
  n := replace(n, '  perform private.log(''order.items''', '  update public.coupon_uses set off = (o.data->''cp''->>''off'')::numeric where order_id = oid;
  perform private.log(''order.items''');
  if n = d or position('coupon_uses' in n) = 0 or position('cp_off' in n) = 0 then raise exception 'edit_order'; end if; execute n;
  -- الزبون يلغي بنفسه لحد ما يبدي التجهيز
  select pg_get_functiondef('public.cancel_order(text,text)'::regprocedure) into d;
  n := replace(d, 'and status = ''new'' returning', 'and status in (''new'',''ok'') returning');
  if n = d then raise exception 'cancel_order'; end if; execute n;
  -- التقارير: المبيعات بعد اللي رجع
  select pg_get_functiondef('public.stats(date,date,text)'::regprocedure) into d;
  n := replace(d, '(data->>''total'')::numeric v,', '(data->>''total'')::numeric - refund v, refund,');
  n := replace(n, 'it as (select i.*, ok.shop_id, ok.sector from', 'it as (select i.order_id, i.product_id, i.name, i.dept, i.unit, i.price, i.qty - i.back qty, ok.shop_id, ok.sector from');
  n := replace(n, '''cancelWas'',', '''refund'', (select jsonb_build_object(''n'', count(*) filter (where refund > 0), ''v'', coalesce(sum(refund),0)) from ok),
    ''coupon'', (select jsonb_build_object(''n'', count(*), ''v'', coalesce(sum(u.off),0)) from public.coupon_uses u join ok on ok.id = u.order_id),
    ''cancelWas'',');
  if n = d or position('i.qty - i.back' in n) = 0 or position('- refund v' in n) = 0 or position('''coupon''' in n) = 0 then raise exception 'stats'; end if; execute n;
  select pg_get_functiondef('public.people(text,int)'::regprocedure) into d;
  n := replace(d, 'sum((data->>''total'')::numeric) filter', 'sum((data->>''total'')::numeric - refund) filter');
  if n = d then raise exception 'people'; end if; execute n;
  -- عدّاد «ينتظرك»
  select pg_get_functiondef('public.desk()'::regprocedure) into d;
  n := replace(d, '''drill'', case when', '''rets'', case when og then (select count(*) from public.returns where (sid is null or shop_id = sid) and status = ''new'') end,
    ''back'', case when og then (select count(*) from public.returns where (sid is null or shop_id = sid) and status = ''ok'') end,
    ''drill'', case when');
  n := replace(n, '(data->>''total'')::numeric),0) from public.orders', '(data->>''total'')::numeric - refund),0) from public.orders');
  if n = d or position('''rets''' in n) = 0 or position('- refund' in n) = 0 then raise exception 'desk'; end if; execute n;
  -- قائمة الافتتاح: العمولة والشروط
  select pg_get_functiondef('public.opening()'::regprocedure) into d;
  n := replace(d, '''demo'', (select count(*)', '''cut'', exists (select 1 from public.cuts where shop_id = ''*''), ''rules'', private.rule(''fault'') is not null,
    ''demo'', (select count(*)');
  if n = d then raise exception 'opening'; end if; execute n;
  -- محل حسابه مفتوح ما ينحذف
  select pg_get_functiondef('public.srv_drop_shop(text)'::regprocedure) into d;
  n := replace(d, '  select user_id into u', '  if private.bal(sid) <> 0 or exists (select 1 from public.returns where shop_id = sid and status in (''new'',''ok'')) then raise exception ''open''; end if;
  delete from public.cuts where shop_id = sid;
  select user_id into u');
  if n = d then raise exception 'srv_drop_shop'; end if; execute n;
  -- النص القانوني الطويل ما ينزل ويا كل فتحة للموقع: صفحته تقراه وحدها
  select pg_get_functiondef('public.catalog(bigint)'::regprocedure) into d;
  n := replace(d, 'jsonb_object_agg(key, val) from public.site)', 'jsonb_object_agg(key, val) from public.site where key <> ''legal'')');
  if n = d then raise exception 'catalog'; end if; execute n;
  select pg_get_functiondef('public.export_all()'::regprocedure) into d;
  n := replace(d, '''team'', (select', '''coupons'', (select coalesce(jsonb_agg(to_jsonb(c)),''[]'') from public.coupons c),
    ''returns'', (select coalesce(jsonb_agg(to_jsonb(r)),''[]'') from public.returns r),
    ''ledger'', (select coalesce(jsonb_agg(to_jsonb(l)),''[]'') from public.ledger l),
    ''cuts'', (select coalesce(jsonb_agg(to_jsonb(c)),''[]'') from public.cuts c),
    ''team'', (select');
  if n = d then raise exception 'export_all'; end if; execute n;
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.cuts enable row level security; alter table public.ledger enable row level security; alter table public.coupons enable row level security; alter table public.coupon_uses enable row level security;
alter table public.returns enable row level security; alter table public.return_pics enable row level security;
revoke all on public.cuts, public.ledger, public.coupons, public.coupon_uses, public.returns, public.return_pics from public, anon, authenticated;
grant all on public.cuts, public.ledger, public.coupons, public.coupon_uses, public.returns, public.return_pics to service_role;
revoke all on function private.rule(text), private.iqd(numeric), private.pct(text), private.bal(text), private.me_name(), private.cp_off(jsonb,numeric,numeric), private.cp_used(public.coupons,text,text,text), private.cp_state(public.coupons), private.cp_take(text,text,numeric,numeric,text,text,numeric), private.done_at(public.orders),
  private.back_till(public.orders,boolean), private.back_items(public.orders,jsonb), private.back_sum(public.orders,jsonb), private.back_json(public.returns), private.on_money(), private.sweep() from public, anon, authenticated;
revoke all on function public.check_coupon(text,text), public.save_coupon(jsonb), public.drop_coupon(text), public.coupons_list(), public.ask_return(text,jsonb,text,text[]), public.stop_return(bigint,text), public.add_return(text,jsonb), public.judge_return(bigint,boolean,text), public.close_return(bigint,text,numeric,text,boolean,text),
  public.returns_list(text,text,text), public.return_photos(bigint), public.money(), public.statement(date,date,text), public.set_cut(text,numeric), public.pay_shop(text,numeric,numeric,text), public.fix_shop(text,numeric,text) from public, anon, authenticated;
grant execute on function public.check_coupon(text,text), public.ask_return(text,jsonb,text,text[]), public.stop_return(bigint,text) to anon, authenticated;
grant execute on function public.save_coupon(jsonb), public.drop_coupon(text), public.coupons_list(), public.add_return(text,jsonb), public.judge_return(bigint,boolean,text), public.close_return(bigint,text,numeric,text,boolean,text), public.returns_list(text,text,text), public.return_photos(bigint),
  public.money(), public.statement(date,date,text), public.set_cut(text,numeric), public.pay_shop(text,numeric,numeric,text), public.fix_shop(text,numeric,text) to authenticated;
