-- 011: تسعيرة المشروع. الزبون يكتب مشروعه مرة، المحلات ترسل أسعارها، ويختار لكل مادة محلها. والإشعار يوصل لموبايل الزبون.
-- ترقية تضيف بس، وما تمس أي بيانات موجودة

/* ---------- الجداول: كلها مقفولة، والقراءة والكتابة من الدوال بس ---------- */
create table public.quotes(
  id text primary key check (id ~ '^Q[A-Z0-9]{7}$'),
  buyer text not null,
  user_id uuid references auth.users(id) on delete set null,
  sector text not null check (sector in ('home','trade','serve')),
  space text not null default '' check (space ~ '^[a-z]{0,12}$'),
  name text not null check (length(name) between 2 and 60),
  phone text not null check (phone ~ '^07[0-9]{9}$'),
  area text not null check (length(area) between 2 and 40),
  size numeric(8,1) check (size > 0),
  budget numeric(12,0) check (budget > 0),
  due text not null default '' check (due in ('','now','month','plan')),
  note text not null default '' check (length(note) <= 800),
  -- [{n: الاسم, q: الكمية, u: الوحدة, d: القسم, i: رقم المنتج}]
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 40),
  status text not null default 'open' check (status in ('open','done','close')),
  until timestamptz not null default now() + interval '21 days',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.quotes.phone is 'ما يطلع للمحل. يوصله ويا الطلب إذا الزبون اختاره';
create index quotes_buyer on public.quotes(buyer, created_at desc);
create index quotes_user on public.quotes(user_id) where user_id is not null;
create index quotes_time on public.quotes(created_at desc);
-- صورة بيت الزبون: بالقاعدة مو بالمخزن العام، حتى ما يفتحها أحد برابط
create table public.quote_pics(
  quote_id text not null references public.quotes(id) on delete cascade,
  n smallint not null check (n between 1 and 4),
  img bytea not null check (octet_length(img) between 100 and 260000),
  primary key (quote_id, n)
);
create table public.quote_shops(
  quote_id text not null references public.quotes(id) on delete cascade,
  shop_id text not null references public.shops(id) on delete cascade,
  seen timestamptz,
  pass boolean not null default false,
  at timestamptz not null default now(),
  primary key (quote_id, shop_id)
);
create index quote_shops_shop on public.quote_shops(shop_id);
create table public.offers(
  id bigint generated always as identity primary key,
  quote_id text not null references public.quotes(id) on delete cascade,
  shop_id text not null references public.shops(id) on delete cascade,
  -- بنفس ترتيب المواد: null = ما عنده، أو {p: السعر, i: رقم المنتج, n: ملاحظة على المادة}
  prices jsonb not null check (jsonb_typeof(prices) = 'array'),
  fee numeric(12,0) not null default 0 check (fee >= 0),
  days smallint check (days between 0 and 90),
  note text not null default '' check (length(note) <= 400),
  whole boolean not null default false,
  total numeric(14,0) not null,
  until timestamptz not null,
  status text not null default 'sent' check (status in ('sent','won','lost','back')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quote_id, shop_id)
);
comment on column public.offers.whole is 'السعر للكل سوا: الزبون ما يگدر ياخذ منه مادة ويترك مادة';
create index offers_shop on public.offers(shop_id);

/* ---------- إشعار الزبون: بحساب أو بلا حساب ---------- */
alter table public.notifications add column buyer text,
  add constraint notifications_one check (buyer is null or (user_id is null and shop_id is null)),
  drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop','quote'));
comment on column public.notifications.buyer is 'زبون بلا حساب. صاحب السوق ما يشوفها';
create or replace function private.kind_perm(k text) returns text language sql immutable set search_path = ''
as $$ select case when k in ('order','status','cancel','drive','quote') then 'orders' when k in ('stock','join','shop') then 'catalog' else 'support' end $$;
drop policy "notifications read" on public.notifications; drop policy "notifications seen" on public.notifications;
create policy "notifications read" on public.notifications for select to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and buyer is null and private.can(private.kind_perm(kind))));
create policy "notifications seen" on public.notifications for update to authenticated using (user_id = (select auth.uid()) or shop_id = (select private.my_shop()) or (user_id is null and shop_id is null and buyer is null and private.can(private.kind_perm(kind)))) with check (true);

alter table public.push_subs alter column user_id drop not null, add column buyer text, add constraint push_who check (user_id is not null or buyer is not null);
create index push_buyer on public.push_subs(buyer) where buyer is not null;
create function private.tell_buyer(u uuid, b text, k text, r text, t text, s text default '') returns void language plpgsql security definer set search_path = ''
as $$ begin
  if u is not null then perform private.tell(u, null, k, r, t, s);
  -- بلا حساب: ينكتب بس إذا طلب التنبيه على جهازه
  elsif b is not null and exists (select 1 from public.push_subs where buyer = b) then
    insert into public.notifications(buyer, kind, ref, title, body) values (b, k, r, left(t,120), left(s,300));
  end if;
end $$;

-- الزبون يشغّل التنبيه: لازم يكون عنده طلب أو تسعيرة، حتى الجدول ما ينملي
create function public.push_me(s jsonb, secret text) returns void language plpgsql security definer set search_path = ''
as $$
declare e text := s->>'endpoint'; me uuid; who text;
begin
  select user_id into me from public.customers where user_id = (select auth.uid());
  if length(coalesce(secret,'')) between 32 and 200 then who := private.hash(secret); end if;
  if not exists (select 1 from public.orders where buyer = who or user_id = me) and not exists (select 1 from public.quotes where buyer = who or user_id = me) then raise exception 'denied'; end if;
  if coalesce(e,'') !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then raise exception 'bad'; end if;
  insert into public.push_subs(user_id, buyer, endpoint, p256dh, auth) values (me, who, e, s->'keys'->>'p256dh', s->'keys'->>'auth')
    on conflict (endpoint) do update set user_id = excluded.user_id, buyer = excluded.buyer, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_subs where (buyer = who or user_id = me) and id not in (select id from public.push_subs where buyer = who or user_id = me order by created_at desc limit 6);
end $$;
create function public.push_stop(e text, secret text) returns void language sql security definer set search_path = ''
as $$ delete from public.push_subs where endpoint = e and (user_id = (select auth.uid()) or (length(secret) >= 32 and buyer = private.hash(secret))) $$;

create or replace function public.srv_push(nid bigint, key text) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare n public.notifications;
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then return null; end if;
  select * into n from public.notifications where id = nid and created_at > now() - interval '10 minutes';
  if not found then return null; end if;
  return jsonb_build_object('kind', n.kind, 'ref', n.ref, 'title', n.title, 'body', n.body, 'subs',
    (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)),'[]')
      from public.push_subs p left join public.members m on m.user_id = p.user_id
      where case when n.buyer is not null then p.buyer = n.buyer
        when n.user_id is not null then p.user_id = n.user_id and coalesce(m.active, true)
        when n.shop_id is not null then coalesce(m.active and m.shop_id = n.shop_id, false)
        else coalesce(m.active and (m.role = 'owner' or (m.role = 'staff' and private.kind_perm(n.kind) = any(m.perms))), false) end));
end $$;

-- نفس الدوال القديمة، بس خبر الحالة يوصل للزبون حتى إذا ما عنده حساب
do $$ declare d text; n text; begin
  select pg_get_functiondef('private.on_order()'::regprocedure) into d;
  n := replace(d, 'if staff and new.user_id is not null then perform private.tell(new.user_id, null, ''status'',', 'if staff then perform private.tell_buyer(new.user_id, new.buyer, ''status'',');
  if n = d then raise exception 'on_order'; end if; execute n;
  select pg_get_functiondef('public.edit_order(text,jsonb)'::regprocedure) into d;
  n := replace(d, 'if o.user_id is not null then perform private.tell(o.user_id, null, ''status'', oid,', 'if true then perform private.tell_buyer(o.user_id, o.buyer, ''status'', oid,');
  if n = d then raise exception 'edit_order'; end if; execute n;
  select pg_get_functiondef('public.say_ticket(bigint,text,text)'::regprocedure) into d;
  n := replace(d, 'elsif k.user_id is not null then perform private.tell(k.user_id, null, ''ticket'',', 'else perform private.tell_buyer(k.user_id, k.buyer, ''ticket'',');
  if n = d then raise exception 'say_ticket'; end if; execute n;
end $$;

create or replace function public.link_orders(secret text) returns int language plpgsql security definer set search_path = ''
as $$
declare n int; me uuid := (select auth.uid()); ph text; who text;
begin
  select phone into ph from public.customers where user_id = me;
  if ph is null or length(coalesce(secret,'')) < 32 then return 0; end if;
  who := private.hash(secret);
  update public.orders set user_id = me where buyer = who and user_id is null and data->'cust'->>'phone' = ph;
  get diagnostics n = row_count;
  update public.quotes set user_id = me where buyer = who and user_id is null and phone = ph;
  update public.push_subs set user_id = me where buyer = who and user_id is null;
  return n;
end $$;

/* ---------- أشكال القراءة ---------- */
create function private.ms(t timestamptz) returns bigint language sql immutable set search_path = '' as $$ select floor(extract(epoch from t)*1000)::bigint $$;
create function private.qst(q public.quotes) returns text language sql stable set search_path = ''
as $$ select case when q.status = 'open' and q.until < now() then 'close' else q.status end $$;
create function private.quote_base(q public.quotes) returns jsonb language sql stable set search_path = ''
as $$ select jsonb_build_object('id',q.id,'sector',q.sector,'space',q.space,'area',q.area,'size',q.size,'budget',q.budget,'due',q.due,'note',q.note,'lines',q.lines,'status',private.qst(q),
  'pics',(select count(*) from public.quote_pics p where p.quote_id = q.id),'t',private.ms(q.created_at),'until',private.ms(q.until)) $$;
create function private.offer_json(f public.offers) returns jsonb language sql stable set search_path = ''
as $$ select jsonb_build_object('id',f.id,'shop',f.shop_id,'name',s.name,'area',s.area,'prices',f.prices,'fee',f.fee,'days',f.days,'note',f.note,'whole',f.whole,'total',f.total,'until',private.ms(f.until),
  'status',case when f.status = 'sent' and f.until < now() then 'old' else f.status end,'t',private.ms(f.updated_at)) from public.shops s where s.id = f.shop_id $$;
-- اللي يشوفه الزبون: عروضه كاملة، وكم محل وصله الطلب
create function private.quote_mine(q public.quotes) returns jsonb language sql stable set search_path = ''
as $$ select private.quote_base(q) || jsonb_build_object('name',q.name,'phone',q.phone,'to',(select count(*) from public.quote_shops x where x.quote_id = q.id),
  'offers',(select coalesce(jsonb_agg(private.offer_json(f) order by f.total, f.id),'[]') from public.offers f where f.quote_id = q.id and f.status <> 'back'),
  'orders',(select coalesce(jsonb_agg(o.id order by o.created_at),'[]') from public.orders o where o.buyer = q.buyer and o.data->>'quote' = q.id)) $$;
create function private.oid() returns text language plpgsql volatile set search_path = ''
as $$
declare u bytea; r text;
begin
  loop
    u := uuid_send(gen_random_uuid());
    select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(u, i) % 31, 1), '') into r from unnest(array[0,1,2,3,4,5,10,11]) i;
    if not exists (select 1 from public.orders where id = r) then return r; end if;
  end loop;
end $$;

/* ---------- الزبون ---------- */
create function public.ask_quote(q jsonb, secret text, pics text[] default '{}') returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.quotes; e jsonb; ls jsonb := '[]'; d text[] := '{}'; who text; ip text; k numeric; w text; t text; b bytea; n int := 0; pick text := nullif(q->>'shop','');
  qid text := q->>'id'; ph text := regexp_replace(coalesce(q->>'phone',''), '\D', '', 'g'); nm text := private.clean(q->>'name',60); ar text := private.clean(q->>'area',40);
begin
  if secret is null or length(secret) not between 32 and 200 or coalesce(qid,'') !~ '^Q[A-Z0-9]{7}$' then raise exception 'bad'; end if;
  who := private.hash(secret);
  perform pg_advisory_xact_lock(hashtext(qid));
  select * into r from public.quotes where id = qid;
  if found then if r.buyer = who then return private.quote_mine(r); end if; raise exception 'taken'; end if;
  if exists (select 1 from public.site where key = 'settings' and val->>'stop' = 'true') then raise exception 'stop'; end if;
  if ph !~ '^07[0-9]{9}$' then raise exception 'phone'; end if;
  if length(nm) < 2 then raise exception 'name'; end if;
  if length(ar) < 2 then raise exception 'area'; end if;
  if jsonb_typeof(q->'lines') is distinct from 'array' or jsonb_array_length(q->'lines') not between 1 and 40 then raise exception 'lines'; end if;
  for e in select * from jsonb_array_elements(q->'lines') loop
    w := private.clean(replace(e->>'n', E'\n', ' '),70);
    if length(w) < 2 or jsonb_typeof(e->'q') is distinct from 'number' then raise exception 'lines'; end if;
    k := round((e->>'q')::numeric, 2);
    if k <= 0 or k > 99999 then raise exception 'lines'; end if;
    -- رقم المنتج يبقى بس إذا المنتج موجود
    t := null; if e->>'d' ~ '^[a-z0-9]{2,16}$' then t := e->>'d'; end if;
    ls := ls || jsonb_strip_nulls(jsonb_build_object('n',w,'q',trim_scale(k),'u',coalesce(nullif(private.clean(e->>'u',14),''),'قطعة'),'d',t,'i',(select p.id from public.products p where p.id = e->>'i' and p.live)));
    if t is not null and not t = any(d) then d := d || t; end if;
  end loop;
  if coalesce(cardinality(pics),0) > 4 then raise exception 'pics'; end if;

  ip := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
  perform pg_advisory_xact_lock(hashtext('ask_quote'));
  delete from private.hits where at < now() - interval '1 day';
  if (select count(*) from private.hits x where x.k = 'qp'||private.hash(ph)) >= 6 or (select count(*) from private.hits x where x.k = 'qb'||who) >= 6
    or (ip <> '' and (select count(*) from private.hits x where x.k = 'qi'||private.hash(ip)) >= 15)
    or (select count(*) from public.quotes where created_at > now() - interval '1 day') >= 400 then raise exception 'many'; end if;
  insert into private.hits(k) values ('qp'||private.hash(ph)),('qb'||who);
  if ip <> '' then insert into private.hits(k) values ('qi'||private.hash(ip)); end if;

  insert into public.quotes(id, buyer, user_id, sector, space, name, phone, area, size, budget, due, note, lines)
    values (qid, who, (select user_id from public.customers where user_id = (select auth.uid())), q->>'sector', coalesce(q->>'space',''), nm, ph, ar,
      nullif((q->>'size')::numeric,0), nullif(round((q->>'budget')::numeric),0), coalesce(q->>'due',''), private.clean(q->>'note',800), ls) returning * into r;

  -- الصور القديمة تنمسح وحدها، والمكان محدود حتى القاعدة ما تنملي
  delete from public.quote_pics p using public.quotes z where z.id = p.quote_id and (z.created_at < now() - interval '90 days' or (z.status <> 'open' and z.updated_at < now() - interval '30 days'));
  if pg_total_relation_size('public.quote_pics') < 150 * 1024 * 1024 then
    foreach t in array coalesce(pics,'{}') loop
      begin b := decode(t, 'base64'); exception when others then raise exception 'pics'; end;
      if not (substring(b from 1 for 3) = '\xffd8ff'::bytea or (substring(b from 1 for 4) = 'RIFF'::bytea and substring(b from 9 for 4) = 'WEBP'::bytea)) or octet_length(b) > 260000 then raise exception 'pics'; end if;
      n := n + 1;
      insert into public.quote_pics values (qid, n, b);
    end loop;
  end if;

  -- محل محدد، أو المحلات اللي عندها أكثر أقسام الطلب. محل العرض ما يوصله شي، والإدارة تشوف الكل
  if pick is not null then
    insert into public.quote_shops(quote_id, shop_id) select qid, s.id from public.shops s where s.id = pick and s.live and not s.demo;
  elsif not exists (select 1 from public.site where key = 'settings' and val->>'hand' = 'true') then
    insert into public.quote_shops(quote_id, shop_id)
      select qid, s.id from public.shops s join lateral (select count(distinct p.dept) a, count(*) c from public.products p where p.shop_id = s.id and p.live and p.dept = any(d)) m on m.a > 0
      where s.live and not s.demo order by m.a desc, m.c desc, s.id limit 8;
  end if;
  w := jsonb_array_length(ls) || case when jsonb_array_length(ls) between 3 and 10 then ' مواد' else ' مادة' end;
  perform private.tell(null, x.shop_id, 'quote', qid, 'زبون من ' || ar || ' يريد تسعيرة', w) from public.quote_shops x where x.quote_id = qid;
  perform private.tell(null, null, 'quote', qid, 'طلب تسعيرة من ' || nm, ar || '، ' || w);
  return private.quote_mine(r);
end $$;
create function public.my_quotes(secret text default null) returns jsonb language sql stable security definer set search_path = ''
as $$ select coalesce(jsonb_agg(private.quote_mine(t) order by t.created_at desc),'[]') from (select * from public.quotes where (length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid()) order by created_at desc limit 20) t $$;
create function public.quote_photos(qid text, secret text default null) returns text[] language sql stable security definer set search_path = ''
as $$ select coalesce(array_agg(translate(encode(p.img,'base64'), E'\n', '') order by p.n),'{}') from public.quote_pics p join public.quotes q on q.id = p.quote_id
  where q.id = qid and ((length(secret) >= 32 and q.buyer = private.hash(secret)) or q.user_id = (select auth.uid()) or private.can('orders')
    or exists (select 1 from public.quote_shops x where x.quote_id = qid and private.mine(x.shop_id))) $$;
create function public.close_quote(qid text, secret text default null) returns void language plpgsql security definer set search_path = ''
as $$
declare r public.quotes; boss boolean := private.can('orders');
begin
  update public.quotes set status = 'close', updated_at = now() where id = qid and status = 'open'
    and (boss or (length(secret) >= 32 and buyer = private.hash(secret)) or user_id = (select auth.uid())) returning * into r;
  if not found then raise exception 'late'; end if;
  perform private.tell(null, f.shop_id, 'quote', qid, 'انسدت التسعيرة ' || qid, 'الزبون ما يحتاجها بعد') from public.offers f where f.quote_id = qid and f.status = 'sent';
  update public.offers set status = 'lost' where quote_id = qid and status = 'sent';
  if boss then perform private.log('quote.close', qid, ''); end if;
end $$;

-- الزبون يختار: لكل مادة محل، وكل محل يصير إله طلب بسعر عرضه
create function public.take_offers(qid text, picks jsonb, c jsonb, secret text default null) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r public.quotes; f public.offers; s public.shops; e jsonb; ls int[]; al int[]; used int[] := '{}'; won bigint[] := '{}'; i int; l jsonb; p jsonb; its jsonb; tot numeric; pid text; oid text; out jsonb := '[]'; o public.orders;
begin
  select * into r from public.quotes where id = qid for update;
  if not found or not coalesce((length(secret) >= 32 and r.buyer = private.hash(secret)) or r.user_id = (select auth.uid()), false) then raise exception 'denied'; end if;
  -- انرسل مرتين بسبب انقطاع: ترجع نفس الطلبات
  if r.status = 'done' then return (select coalesce(jsonb_agg(private.order_json(x) order by x.created_at),'[]') from public.orders x where x.buyer = r.buyer and x.data->>'quote' = qid); end if;
  if private.qst(r) <> 'open' then raise exception 'late'; end if;
  if exists (select 1 from public.site where key = 'settings' and val->>'stop' = 'true') then raise exception 'stop'; end if;
  if length(coalesce(c->>'addr','')) not between 3 and 190 or length(coalesce(c->>'floor','')) > 20 or length(coalesce(c->>'note','')) > 200 or coalesce(c->>'slot','') not in ('','am','pm','ev') or coalesce(jsonb_typeof(c->'day'),'number') <> 'number' then raise exception 'cust'; end if;
  if jsonb_typeof(picks) is distinct from 'array' or jsonb_array_length(picks) not between 1 and 20 then raise exception 'bad'; end if;
  for e in select * from jsonb_array_elements(picks) loop
    select * into f from public.offers where id = (e->>'o')::bigint and quote_id = qid and status = 'sent' for update;
    if not found then raise exception 'gone'; end if;
    if f.until < now() then raise exception 'old'; end if;
    if f.id = any(won) then raise exception 'bad'; end if;
    -- السعر اللي شافه الزبون لازم نفسه
    if (e->>'t')::numeric is distinct from f.total then raise exception 'price'; end if;
    ls := array(select distinct x::int from jsonb_array_elements_text(e->'l') x order by 1);
    al := array(select n::int from jsonb_array_elements(f.prices) with ordinality z(v, n) where v <> 'null'::jsonb order by 1);
    if cardinality(ls) = 0 or not ls <@ al or ls && used then raise exception 'bad'; end if;
    if f.whole and ls <> al then raise exception 'whole'; end if;
    select * into s from public.shops where id = f.shop_id;
    its := '[]'; tot := 0;
    foreach i in array ls loop
      l := r.lines->(i-1); p := f.prices->(i-1); pid := null;
      -- المنتج المربوط ينحجز من المخزون. إذا المخزون ما يكفي، المحل أكد بعرضه فيمشي بلا ربط
      if p ? 'i' then
        update public.products set stock = stock - (l->>'q')::numeric where id = p->>'i' and shop_id = s.id and stock >= (l->>'q')::numeric returning id into pid;
        if pid is null then select id into pid from public.products where id = p->>'i' and shop_id = s.id and stock is null; end if;
      end if;
      tot := tot + round((l->>'q')::numeric * (p->>'p')::numeric);
      its := its || jsonb_build_object('i',coalesce(pid,'q-'||qid||'-'||i),'n',l->>'n','u',l->>'u','d',coalesce(l->>'d','decor'),'p',(p->>'p')::numeric,'q',(l->>'q')::numeric,'r','');
    end loop;
    oid := private.oid();
    insert into public.orders(id, shop_id, buyer, sector, user_id, hist, data) values (oid, s.id, r.buyer, r.sector, r.user_id,
      jsonb_build_array(jsonb_build_object('s','new','t',private.ms(now()))),
      jsonb_build_object('shopName',s.name,'items',its,'fee',f.fee,'total',tot + f.fee,'pay','cash','quote',qid,
        'cust',jsonb_build_object('name',r.name,'phone',r.phone,'addr',private.clean(c->>'addr',190),'floor',private.clean(c->>'floor',20),'day',coalesce(c->'day','0'),'slot',coalesce(c->>'slot',''),'note',private.clean(c->>'note',200)))) returning * into o;
    insert into public.order_items select oid, n, x->>'i', x->>'n', x->>'d', x->>'u', (x->>'p')::numeric, (x->>'q')::numeric from jsonb_array_elements(its) with ordinality t(x, n);
    out := out || private.order_json(o); used := used || ls; won := won || f.id;
  end loop;
  update public.quotes set status = 'done', updated_at = now() where id = qid;
  perform private.tell(null, z.shop_id, 'quote', qid, 'انحسمت التسعيرة ' || qid, 'الزبون اختار محل ثاني') from public.offers z where z.quote_id = qid and z.status = 'sent' and z.id <> all(won);
  update public.offers set status = case when id = any(won) then 'won' else 'lost' end where quote_id = qid and status = 'sent';
  return out;
end $$;

/* ---------- المحل والإدارة ---------- */
-- المحل: بلا اسم وبلا رقم. الإدارة: كلشي ومنو وصله
create function private.quote_desk(q public.quotes, sid text) returns jsonb language sql stable set search_path = ''
as $$ select private.quote_base(q) || case when sid is not null then
    jsonb_build_object('mine',(select private.offer_json(f) from public.offers f where f.quote_id = q.id and f.shop_id = sid),'pass',(select x.pass from public.quote_shops x where x.quote_id = q.id and x.shop_id = sid),
      'order',(select o.id from public.orders o where o.shop_id = sid and o.buyer = q.buyer and o.data->>'quote' = q.id limit 1))
  else private.quote_mine(q) || jsonb_build_object('shops',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'phone',s.phone,'seen',private.ms(x.seen),'pass',x.pass,'acct',exists(select 1 from public.members m where m.shop_id = s.id and m.active)) order by x.at, s.id),'[]') from public.quote_shops x join public.shops s on s.id = x.shop_id where x.quote_id = q.id)) end $$;
create function public.quotes_desk(tab text default 'new', find text default '', skip int default 0) returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare sid text := private.my_shop(); boss boolean := private.can('orders'); s text := '%' || replace(replace(replace(private.clean(find,40),'\','\\'),'%','\%'),'_','\_') || '%';
begin
  if not boss and sid is null then raise exception 'denied'; end if;
  return (with g as (select q.id, q.created_at, private.qst(q) st, (select count(*) from public.offers f where f.quote_id = q.id and f.status <> 'back') c, f.status my, coalesce(x.pass,false) ps
      from public.quotes q left join public.quote_shops x on x.quote_id = q.id and x.shop_id = sid left join public.offers f on f.quote_id = q.id and f.shop_id = sid
      where (boss or x.shop_id is not null) and (s = '%%' or q.id ilike s or q.area ilike s or (boss and (q.name ilike s or q.phone like s)))),
    h as (select * from g where case tab
      when 'new' then st = 'open' and case when boss then c = 0 else (my is null or my = 'back') and not ps end
      when 'live' then st = 'open' and case when boss then c > 0 else my = 'sent' end
      when 'done' then case when boss then st = 'done' else my = 'won' end
      when 'past' then case when boss then st = 'close' else st <> 'open' and my is distinct from 'won' or ps end
      else true end)
    select jsonb_build_object('n',(select count(*) from h),'rows',coalesce((select jsonb_agg(private.quote_desk(q, case when boss then null else sid end) order by q.created_at desc) from public.quotes q join (select id from h order by created_at desc offset greatest(skip,0) limit 30) z on z.id = q.id),'[]')));
end $$;
create function public.quote_one(qid text) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare sid text := private.my_shop(); boss boolean := private.can('orders'); q public.quotes;
begin
  select * into q from public.quotes where id = qid;
  if not found then return null; end if;
  if boss then return private.quote_desk(q, null); end if;
  update public.quote_shops set seen = coalesce(seen, now()) where quote_id = qid and shop_id = sid;
  if not found then return null; end if;
  return private.quote_desk(q, sid);
end $$;
create function public.send_offer(qid text, o jsonb, sid text default null) returns void language plpgsql security definer set search_path = ''
as $$
declare boss boolean := private.can('orders'); s text := case when boss then sid else private.my_shop() end; q public.quotes; f public.offers; ps jsonb := '[]'; e jsonb; tot numeric := 0; k int := 0; n int := 0; pr numeric; nm text; fee numeric := coalesce(round((o->>'fee')::numeric),0);
begin
  select * into q from public.quotes where id = qid for update;
  if not found or s is null or not (boss or exists (select 1 from public.quote_shops x where x.quote_id = qid and x.shop_id = s)) then raise exception 'denied'; end if;
  select name into nm from public.shops where id = s;
  if not found then raise exception 'shop'; end if;
  if private.qst(q) <> 'open' then raise exception 'late'; end if;
  if jsonb_typeof(o->'prices') is distinct from 'array' or jsonb_array_length(o->'prices') <> jsonb_array_length(q.lines) then raise exception 'bad'; end if;
  for e in select * from jsonb_array_elements(o->'prices') loop
    n := n + 1;
    if e = 'null'::jsonb then ps := ps || 'null'::jsonb; continue; end if;
    pr := round((e->>'p')::numeric);
    if pr is null or pr <= 0 or pr > 1000000000 then raise exception 'bad'; end if;
    tot := tot + round(pr * (q.lines->(n-1)->>'q')::numeric); k := k + 1;
    ps := ps || jsonb_strip_nulls(jsonb_build_object('p',pr,'n',nullif(private.clean(replace(e->>'n', E'\n', ' '),70),''),'i',(select p.id from public.products p where p.id = e->>'i' and p.shop_id = s)));
  end loop;
  if k = 0 then raise exception 'empty'; end if;
  if boss then insert into public.quote_shops(quote_id, shop_id) values (qid, s) on conflict do nothing; end if;
  update public.quote_shops set pass = false where quote_id = qid and shop_id = s;
  select * into f from public.offers where quote_id = qid and shop_id = s;
  insert into public.offers as t(quote_id, shop_id, prices, fee, days, note, whole, total, until)
    values (qid, s, ps, fee, (o->>'days')::smallint, private.clean(o->>'note',400), coalesce((o->>'whole')::boolean,false), tot + fee, now() + make_interval(days => least(30, greatest(1, coalesce((o->>'keep')::int, 7)))))
    on conflict (quote_id, shop_id) do update set prices = excluded.prices, fee = excluded.fee, days = excluded.days, note = excluded.note, whole = excluded.whole, total = excluded.total, until = excluded.until, status = 'sent', updated_at = now();
  if f.id is null or f.status = 'back' or f.total <> tot + fee then
    perform private.tell_buyer(q.user_id, q.buyer, 'quote', qid, case when f.id is null then 'وصلك عرض من ' else 'عدّل عرضه: ' end || nm, to_char(tot + fee,'FM999,999,999,999') || ' د.ع');
  end if;
  perform private.log('quote.offer', qid, nm);
end $$;
create function public.back_offer(qid text, sid text default null) returns void language plpgsql security definer set search_path = ''
as $$ begin
  update public.offers set status = 'back', updated_at = now() where quote_id = qid and shop_id = case when private.can('orders') then sid else private.my_shop() end and status = 'sent';
  if not found then raise exception 'late'; end if;
end $$;
create function public.pass_quote(qid text, v boolean default true) returns void language plpgsql security definer set search_path = ''
as $$ begin
  update public.quote_shops set pass = coalesce(v,true), seen = coalesce(seen, now()) where quote_id = qid and shop_id = private.my_shop();
  if not found then raise exception 'denied'; end if;
end $$;
create function public.send_quote(qid text, ids text[]) returns int language plpgsql security definer set search_path = ''
as $$
declare q public.quotes; k int := 0; x text;
begin
  if not private.can('orders') then raise exception 'denied'; end if;
  select * into q from public.quotes where id = qid;
  if not found or private.qst(q) <> 'open' then raise exception 'late'; end if;
  if cardinality(ids) not between 1 and 50 then raise exception 'bad'; end if;
  for x in insert into public.quote_shops(quote_id, shop_id) select qid, s.id from public.shops s where s.id = any(ids) on conflict do nothing returning shop_id loop
    k := k + 1;
    perform private.tell(null, x, 'quote', qid, 'زبون من ' || q.area || ' يريد تسعيرة', jsonb_array_length(q.lines) || ' مادة');
  end loop;
  perform private.log('quote.send', qid, k::text);
  return k;
end $$;

/* ---------- العدّاد، التقارير، والنسخة الاحتياطية ---------- */
do $$ declare d text; n text; begin
  select pg_get_functiondef('public.desk()'::regprocedure) into d;
  n := replace(d, '''low'', case when cg', '''quotes'', case when og then (select count(*) from public.quotes q where q.status = ''open'' and q.until > now() and case when sid is null then not exists (select 1 from public.offers f where f.quote_id = q.id and f.status <> ''back'')
      else exists (select 1 from public.quote_shops x where x.quote_id = q.id and x.shop_id = sid and not x.pass) and not exists (select 1 from public.offers f where f.quote_id = q.id and f.shop_id = sid and f.status <> ''back'') end) end,
    ''low'', case when cg');
  if n = d then raise exception 'desk'; end if; execute n;
  select pg_get_functiondef('public.stats(date,date,text)'::regprocedure) into d;
  n := replace(d, '''cancelWas'',', '''quotes'', (select jsonb_build_object(''n'', count(*), ''of'', count(*) filter (where exists (select 1 from public.offers f where f.quote_id = q.id and (s is null or f.shop_id = s))), ''won'', count(*) filter (where exists (select 1 from public.offers f where f.quote_id = q.id and f.status = ''won'' and (s is null or f.shop_id = s))))
      from public.quotes q where (s is null or exists (select 1 from public.quote_shops x where x.quote_id = q.id and x.shop_id = s)) and q.created_at >= a::timestamp at time zone ''Asia/Baghdad'' and q.created_at < (b + 1)::timestamp at time zone ''Asia/Baghdad''),
    ''cancelWas'',');
  if n = d then raise exception 'stats'; end if; execute n;
  select pg_get_functiondef('public.export_all()'::regprocedure) into d;
  n := replace(d, '''team'', (select', '''quotes'', (select coalesce(jsonb_agg(private.quote_mine(q)),''[]'') from public.quotes q),
    ''team'', (select');
  if n = d then raise exception 'export_all'; end if; execute n;
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.quotes enable row level security;
alter table public.quote_pics enable row level security;
alter table public.quote_shops enable row level security;
alter table public.offers enable row level security;
revoke all on public.quotes, public.quote_pics, public.quote_shops, public.offers from public, anon, authenticated;
grant all on public.quotes, public.quote_pics, public.quote_shops, public.offers to service_role;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_owner(), private.my_shop(), private.can(text), private.is_driver(), private.kind_perm(text) to anon, authenticated;
revoke all on function public.push_me(jsonb,text), public.push_stop(text,text), public.ask_quote(jsonb,text,text[]), public.my_quotes(text), public.quote_photos(text,text), public.close_quote(text,text), public.take_offers(text,jsonb,jsonb,text),
  public.quotes_desk(text,text,int), public.quote_one(text), public.send_offer(text,jsonb,text), public.back_offer(text,text), public.pass_quote(text,boolean), public.send_quote(text,text[]) from public, anon, authenticated;
grant execute on function public.push_me(jsonb,text), public.push_stop(text,text), public.ask_quote(jsonb,text,text[]), public.my_quotes(text), public.quote_photos(text,text), public.close_quote(text,text), public.take_offers(text,jsonb,jsonb,text) to anon, authenticated;
grant execute on function public.quotes_desk(text,text,int), public.quote_one(text), public.send_offer(text,jsonb,text), public.back_offer(text,text), public.pass_quote(text,boolean), public.send_quote(text,text[]) to authenticated;
