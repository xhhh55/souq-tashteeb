-- 016: ألوان ومقاسات للمنتج، أجرة التوصيل حسب المنطقة، موقع الزبون على الخريطة، أقسام تنضاف من اللوحة، وإشعار العروض
-- كل لون أو مقاس منتج كامل تابع لأصله: سعره ومخزونه وصورته إله، فالطلب والإرجاع والإلغاء يشتغلون عليه بلا أي تغيير

/* ---------- ألوان ومقاسات ---------- */
alter table public.products
  add column par text references public.products(id) on delete cascade,
  add column opt jsonb,
  add column kids int not null default 0;
alter table public.products add constraint products_opt_check check ((par is null) = (opt is null) and (par is null or kids = 0) and (opt is null or (jsonb_typeof(opt) = 'object'
  and length(coalesce(opt->>'c','')) <= 24 and length(coalesce(opt->>'s','')) <= 24 and coalesce(opt->>'c','') || coalesce(opt->>'s','') <> '' and coalesce(opt->>'x','#000000') ~ '^#[0-9a-f]{6}$')));
create index products_par on public.products(par, pos) where par is not null;

create function private.tag(o jsonb) returns text language sql immutable set search_path = '' as $$ select concat_ws('، ', nullif(o->>'c',''), nullif(o->>'s','')) $$;

-- التابع يورث من أصله، والأصل سعره أقل سعر بيه ومخزونه مجموعهم. يصير هنا بس، فماكو طريق يخليهم يختلفون
create function private.family() returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.products; a record; t text;
begin
  if new.par is not null then
    select * into r from public.products where id = new.par;
    if not found or r.par is not null then raise exception 'bad'; end if;
    t := private.tag(new.opt);
    new.shop_id := r.shop_id; new.dept := r.dept; new.unit := r.unit; new.sectors := r.sectors; new.height := r.height; new.about := ''; new.photos := '{}'; new.img := null; new.src := null; new.kids := 0;
    new.name := btrim(left(r.name, 68 - length(t))) || '، ' || t;
    return new;
  end if;
  if new.kids > 0 then
    select count(*)::int n, count(*) filter (where live)::int up, bool_or(stock is null) filter (where live) free, sum(stock) filter (where live) st into a from public.products where par = new.id;
    new.kids := a.n;
    if a.n > 0 then
      new.stock := case when a.up = 0 then 0 when a.free then null else a.st end;
      -- السعر من أرخص واحد موجود، وإذا كلهم خلصوا فمن أرخص واحد
      select * into r from public.products where par = new.id order by live desc, coalesce(stock,1) > 0 desc, price, pos, id limit 1;
      new.price := r.price; new.was := r.was; new.was_at := r.was_at;
    end if;
  end if;
  return new;
end $$;
create trigger products_fam before insert or update on public.products for each row execute function private.family();

create function private.on_kid() returns trigger language plpgsql security definer set search_path = '' as $$
declare p text := case when tg_op = 'DELETE' then old.par else new.par end;
begin
  if p is not null then update public.products set kids = (select count(*) from public.products where par = p) where id = p; end if;
  return null;
end $$;
create trigger products_kid after insert or delete or update of price, stock, live, was on public.products for each row execute function private.on_kid();

create function private.on_parent() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  update public.products set updated_at = now() where par = new.id;
  return null;
end $$;
create trigger products_parent after update of name, dept, unit, sectors, shop_id, height on public.products for each row
  when (new.kids > 0 and (new.name, new.dept, new.unit, new.sectors, new.shop_id, new.height) is distinct from (old.name, old.dept, old.unit, old.sectors, old.shop_id, old.height)) execute function private.on_parent();

-- التابع بلا صورة ياخذ صورة أصله، فما ينخفي
drop trigger products_pic on public.products;
create trigger products_pic before insert or update of img, photo, live on public.products for each row when (new.img is null and new.photo is null and new.live and new.par is null) execute function private.no_pic();

-- لون انحذف: تقييماته تبقى على المادة
create function private.keep_reviews() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  if exists (select 1 from public.products where id = old.par) then
    update public.reviews r set product_id = old.par where product_id = old.id and not exists (select 1 from public.reviews z where z.order_id = r.order_id and z.product_id = old.par);
  end if;
  return old;
end $$;
create trigger products_keep before delete on public.products for each row when (old.par is not null) execute function private.keep_reviews();

-- التقييم والمبيعات تنجمع على المادة الأصل
create or replace function private.on_review() returns trigger language plpgsql security definer set search_path = '' as $$
declare pid text := coalesce(new.product_id, old.product_id); root text;
begin
  select coalesce(par, id) into root from public.products where id = pid;
  update public.products p set stars = a.s, stars_n = a.n
    from (select round(avg(r.stars),2) s, count(*)::int n from public.reviews r join public.products x on x.id = r.product_id where coalesce(x.par, x.id) = root and not r.hidden) a where p.id = root;
  return null;
end $$;
create or replace function private.on_sold() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  update public.products p set sold = greatest(0, p.sold + case when new.status = 'done' then 1 else -1 end)
    where p.id in (select coalesce(x.par, x.id) from public.order_items i join public.products x on x.id = i.product_id where i.order_id = new.id);
  return null;
end $$;

/** يبدّل كل ألوان ومقاسات المادة مرة وحدة. st0 نفس فكرة save_product: طلب وصل وهو يعدّل ما يضيع */
create function private.set_kids(pid text, l jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare x public.products; e jsonb; o jsonb; i int := 0; k text; seen text[] := '{}'; cid text; pr numeric;
begin
  select * into x from public.products where id = pid for update;
  if not found or x.par is not null then raise exception 'bad'; end if;
  if jsonb_typeof(l) is distinct from 'array' or jsonb_array_length(l) > 60 then raise exception 'bad'; end if;
  perform set_config('souq.quiet', '1', true);
  delete from public.products where par = pid and not exists (select 1 from jsonb_array_elements(l) z where z->>'id' = products.id);
  for e in select * from jsonb_array_elements(l) loop
    i := i + 1;
    o := jsonb_strip_nulls(jsonb_build_object('c', nullif(private.clean(replace(e->'o'->>'c', E'\n', ' '),24),''), 's', nullif(private.clean(replace(e->'o'->>'s', E'\n', ' '),24),''), 'x', substring(lower(e->'o'->>'x') from '^#[0-9a-f]{6}$')));
    k := lower(private.tag(o));
    if k = '' then raise exception 'tag'; end if;
    if k = any(seen) then raise exception 'twin'; end if;
    seen := seen || k;
    pr := round((e->>'p')::numeric);
    if pr is null or pr <= 0 then raise exception 'nop'; end if;
    cid := nullif(e->>'id','');
    if cid is not null then
      update public.products t set opt = o, pos = i, price = pr, stock = case when (e->>'st') is distinct from (e->>'st0') then (e->>'st')::numeric else t.stock end,
        photo = case when e ? 'ph' then e->>'ph' else t.photo end, live = coalesce((e->>'live')::boolean, t.live), updated_at = now() where id = cid and par = pid;
      if not found then raise exception 'gone'; end if;
    else
      insert into public.products(id, shop_id, par, opt, pos, name, dept, price, unit, photo, stock, live)
        values ('p' || substr(replace(gen_random_uuid()::text,'-',''),1,16), x.shop_id, pid, o, i, x.name, x.dept, pr, x.unit, e->>'ph', (e->>'st')::numeric, coalesce((e->>'live')::boolean, true));
    end if;
  end loop;
end $$;

-- ربط المادة بمحل ثاني ياخذ وياها ألوانها ومقاساتها
create or replace function public.link_product(pid text, shops jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare x public.products; e jsonb; k int := 0; root text; nid text;
begin
  if not private.can('catalog') then raise exception 'denied'; end if;
  select * into x from public.products where id = pid for update;
  if not found or x.par is not null then raise exception 'gone'; end if;
  if jsonb_typeof(shops) is distinct from 'array' or jsonb_array_length(shops) not between 1 and 200 then raise exception 'bad'; end if;
  root := coalesce(x.src, x.id);
  update public.products set src = root where id = x.id and src is null;
  for e in select * from jsonb_array_elements(shops) loop
    if not exists (select 1 from public.shops where id = e->>'id') then raise exception 'shop'; end if;
    if exists (select 1 from public.products where shop_id = e->>'id' and (src = root or id = root)) then continue; end if;
    nid := 'p' || substr(replace(gen_random_uuid()::text,'-',''),1,16);
    insert into public.products(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock, about, live, sectors, photos, src)
      values (nid, e->>'id', coalesce((select max(pos) from public.products where shop_id = e->>'id' and par is null),0) + 1, x.name, x.dept, coalesce(round((e->>'p')::numeric), x.price), x.unit, x.img, x.photo, x.height,
        (e->>'st')::numeric, x.about, true, x.sectors, x.photos, root);
    insert into public.products(id, shop_id, par, opt, pos, name, dept, price, unit, photo, live)
      select 'p' || substr(replace(gen_random_uuid()::text,'-',''),1,16), e->>'id', nid, c.opt, c.pos, c.name, c.dept, c.price, c.unit, c.photo, c.live from public.products c where c.par = x.id;
    k := k + 1;
  end loop;
  perform private.log('product.link', pid, x.name || ' (' || k || ')');
  return k;
end $$;

/* ---------- أجرة التوصيل حسب المنطقة ---------- */
-- k الكرخ، r الرصافة، o خارج بغداد، g:محافظة، a:منطقة. f أجرتها، وبلا f ما يوصل لها. الأدق هو اللي يمشي
alter table public.shops add column zones jsonb not null default '[]' check (jsonb_typeof(zones) = 'array' and octet_length(zones::text) < 9000);

create function private.norm(t text) returns text language sql immutable set search_path = '' as $$
  select lower(btrim(regexp_replace(translate(regexp_replace(coalesce(t,''), '[\u064b-\u0652\u0640\u0621]', '', 'g'), 'أإآٱةىؤئگچپڤ٠١٢٣٤٥٦٧٨٩', 'ااااهيويكجبف0123456789'), '\s+', ' ', 'g'))) $$;
-- نفس قائمة الموقع (web/src/lib/trust.ts). الفحص يقارنهم
create function private.side(a text) returns text language sql immutable set search_path = '' as $$
  select case when btrim(coalesce(a,'')) = '' then null
    when exists (select 1 from unnest(string_to_array('كرادة مريم،المنصور،اليرموك،الكاظمية،الدورة،السيدية،حي الجامعة،العامرية،الغزالية،البياع،الحارثية،القادسية،الحرية،الشعلة،أبو غريب،التاجي،14 رمضان،العدل،الإسكان،الوشاش،الجهاد،الفرات،العطيفية،الصالحية،العلاوي،علاوي الحلة،الرحمانية،الإعلام،الخضراء،العامل،أبو دشير،الشرطة،الداوودي،المأمون،حي الأطباء،الرضوانية،المحمودية،اليوسفية،سبع البور،الكرخ،حيفا،الشواكة،المثنى،الطوبجي','،')) k where strpos(private.norm(a), private.norm(k)) > 0) then 'k'
    when exists (select 1 from unnest(string_to_array('الكرادة،زيونة،الجادرية،الأعظمية،البنوك،الشعب،بغداد الجديدة،الزعفرانية،فلسطين،مدينة الصدر،الرشيد،الشيخ عمر،الباب الشرقي،السنك،البلديات،المشتل،الكمالية،الوزيرية،القاهرة،المستنصرية،أور،الحسينية،الراشدية،النعيرية،العبيدي،الغدير،الأمين،المغرب،الكسرة،باب المعظم،السعدون،البتاوين،جميلة،الصليخ،سبع أبكار،جسر ديالى،المدائن،المسبح،عرصات،الفضيلية،كمب سارة،الوحدة،الرياض،النضال،الرصافة،الشورجة،الكفاح،تونس،سومر،الحبيبية،الأورفلي،العلوية،أبو نؤاس','،')) k where strpos(private.norm(a), private.norm(k)) > 0) then 'r' end $$;
/** أجرة المحل لهذا العنوان. null = ما يوصل لهناك */
create function private.fee_to(s public.shops, c jsonb) returns numeric language plpgsql stable security definer set search_path = '' as $$
declare z jsonb; k text; t text; w int; best int := 0; res numeric := s.fee; sd text;
  g text := private.norm(coalesce(nullif(c->>'gov',''), 'بغداد')); home boolean; a text := private.norm(coalesce(nullif(c->>'area',''), split_part(coalesce(c->>'addr',''),'،',1)));
begin
  if jsonb_array_length(s.zones) = 0 then return s.fee; end if;
  home := g = private.norm('بغداد'); sd := private.side(a);
  for z in select * from jsonb_array_elements(s.zones) loop
    k := z->>'k'; t := private.norm(substr(k,3));
    w := case when k = 'o' then case when home then 0 else 1 end
      when k in ('k','r') then case when home and k = sd then 1 else 0 end
      when left(k,2) = 'g:' then case when not home and t = g then 2 else 0 end
      when left(k,2) = 'a:' then case when home and t <> '' and strpos(a, t) > 0 then 2 + length(t) else 0 end else 0 end;
    if w > best then best := w; res := (z->>'f')::numeric; end if;
  end loop;
  return res;
end $$;
create function private.clean_zones(z jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare e jsonb; k text; r jsonb := '[]'; seen text[] := '{}'; f numeric;
begin
  if jsonb_typeof(z) is distinct from 'array' or jsonb_array_length(z) > 80 then raise exception 'zones'; end if;
  for e in select * from jsonb_array_elements(z) loop
    k := private.clean(replace(e->>'k', E'\n', ' '), 42); f := round((e->>'f')::numeric);
    if k !~ '^([kro]|g:.{2,20}|a:.{2,40})$' or f < 0 or f > 10000000 then raise exception 'zones'; end if;
    if private.norm(k) = any(seen) then continue; end if;
    seen := seen || private.norm(k);
    r := r || jsonb_strip_nulls(jsonb_build_object('k', k, 'f', f));
  end loop;
  return r;
end $$;

/* ---------- موقع الزبون على الخريطة ---------- */
-- اختياري، وداخل العراق بس. خمس مراتب = متر تقريباً
create function private.geo(j jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare a numeric; b numeric;
begin
  if j is null or j = 'null'::jsonb then return '{}'; end if;
  if jsonb_typeof(j) <> 'array' or jsonb_array_length(j) <> 2 or jsonb_typeof(j->0) <> 'number' or jsonb_typeof(j->1) <> 'number' then raise exception 'cust'; end if;
  a := round((j->>0)::numeric,5); b := round((j->>1)::numeric,5);
  if a not between 29 and 37.5 or b not between 38.7 and 48.7 then raise exception 'cust'; end if;
  return jsonb_build_object('geo', jsonb_build_array(a, b));
end $$;
-- المكان اللي ينحفظ ويا الطلب: النقطة، والمحافظة إذا مو بغداد
create function private.spot(c jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select private.geo(c->'geo') || case when private.norm(c->>'gov') in ('', private.norm('بغداد')) then '{}'::jsonb else jsonb_build_object('gov', private.clean(replace(c->>'gov', E'\n', ' '), 20)) end $$;

/* ---------- أقسام تنضاف من اللوحة ---------- */
alter table public.site drop constraint site_key_check;
alter table public.site add constraint site_key_check check (key in ('ads','styles','settings','home','pics','contact','sectors','rules','legal','depts'));
create function public.set_depts(l jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare e jsonb; r jsonb := '[]'; k text; nm text; ks text[] := '{}'; bad text;
begin
  if not (private.can('site') or private.can('catalog')) then raise exception 'denied'; end if;
  if jsonb_typeof(l) is distinct from 'array' or jsonb_array_length(l) > 40 then raise exception 'bad'; end if;
  for e in select * from jsonb_array_elements(l) loop
    k := e->>'k'; nm := private.clean(replace(e->>'n', E'\n', ' '),24);
    if coalesce(k,'') !~ '^x[a-z0-9]{3,11}$' or k = any(ks) then raise exception 'bad'; end if;
    if length(nm) < 2 then raise exception 'name'; end if;
    if coalesce(e->>'g','') !~ '^[a-z]{0,10}$' or (e->>'ph' is not null and e->>'ph' !~ '^pics/[A-Za-z0-9_-]{1,60}$') then raise exception 'bad'; end if;
    ks := ks || k;
    r := r || jsonb_strip_nulls(jsonb_build_object('k',k,'n',nm,'g',coalesce(e->>'g',''),'t',nullif(private.clean(replace(e->>'t', E'\n', ' '),90),''),'ph',e->>'ph','s',(select jsonb_agg(v) from jsonb_array_elements_text(case when jsonb_typeof(e->'s') = 'array' then e->'s' else '[]' end) v where v in ('home','trade','serve'))));
  end loop;
  -- قسم بيه بضاعة ما ينحذف، حتى ما تضيع من الموقع
  select z->>'n' into bad from public.site s, jsonb_array_elements(s.val->'list') z where s.key = 'depts' and z->>'k' <> all(ks) and exists (select 1 from public.products p where p.dept = z->>'k') limit 1;
  if bad is not null then raise exception 'used'; end if;
  insert into public.site(key, val) values ('depts', jsonb_build_object('list', r)) on conflict (key) do update set val = excluded.val;
  perform private.log('site.depts', 'depts', jsonb_array_length(r)::text);
end $$;

/* ---------- إشعار العروض: يوصل بس للي طلبه ---------- */
alter table public.push_subs add column news boolean not null default false;
create index push_news on public.push_subs(id) where news;
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop','quote','drill','return','money','news'));
create table public.campaigns(
  id bigint generated always as identity primary key,
  title text not null check (length(title) between 3 and 60),
  body text not null check (length(body) between 3 and 160),
  go text not null check (go ~ '^[a-z]{2,12}(-[A-Za-z0-9_-]{1,40})?$'),
  who jsonb not null default '{}' check (jsonb_typeof(who) = 'object' and octet_length(who::text) < 300),
  n int not null default 0, ok int not null default 0, gone int not null default 0, last bigint not null default 0,
  by uuid references auth.users(id) on delete set null,
  at timestamptz not null default now(), tick timestamptz not null default now(), done_at timestamptz);
create index campaigns_at on public.campaigns(at desc);

create function private.crowd(w jsonb) returns setof public.push_subs language sql stable security definer set search_path = '' as $$
  select p.* from public.push_subs p where p.news and not exists (select 1 from public.members m where m.user_id = p.user_id)
    and case coalesce(w->>'who','all')
      when 'all' then true
      when 'never' then not exists (select 1 from public.orders o where o.buyer = p.buyer or o.user_id = p.user_id)
      when 'bought' then exists (select 1 from public.orders o where (o.buyer = p.buyer or o.user_id = p.user_id) and o.status = 'done')
      when 'idle' then exists (select 1 from public.orders o where o.buyer = p.buyer or o.user_id = p.user_id) and not exists (select 1 from public.orders o where (o.buyer = p.buyer or o.user_id = p.user_id) and o.created_at > now() - interval '45 days')
      else false end
    and (coalesce(w->>'shop','') = '' or exists (select 1 from public.orders o where (o.buyer = p.buyer or o.user_id = p.user_id) and o.shop_id = w->>'shop' and o.status <> 'cancel'))
    and (coalesce(w->>'side','') = '' or w->>'side' = (select case when o.data->'cust' ? 'gov' then null else private.side(split_part(o.data->'cust'->>'addr','،',1)) end from public.orders o where o.buyer = p.buyer or o.user_id = p.user_id order by o.created_at desc limit 1)) $$;
create function private.news_post(cid bigint) returns void language plpgsql security definer set search_path = '' as $$
declare u text; k text;
begin
  select c.v into u from private.conf c where c.k = 'push_url';
  if coalesce(u,'') = '' or not exists (select 1 from pg_catalog.pg_namespace where nspname = 'net') then return; end if;
  select c.v into k from private.conf c where c.k = 'push_key';
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 5000)' using u, jsonb_build_object('do','news','id',cid), jsonb_build_object('content-type','application/json','x-push-key',k);
end $$;
create function public.news_size(w jsonb) returns integer language plpgsql stable security definer set search_path = '' as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return (select count(*) from private.crowd(w));
end $$;
create function public.news_desk() returns jsonb language plpgsql stable security definer set search_path = '' as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return jsonb_build_object('all', (select count(*) from private.crowd('{}')), 'next', (select private.ms(max(at) + interval '20 hours') from public.campaigns where at > now() - interval '20 hours'),
    'list', (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'t',c.title,'b',c.body,'go',c.go,'who',c.who,'n',c.n,'ok',c.ok,'gone',c.gone,'at',private.ms(c.at),'done',c.done_at is not null,'stuck',c.done_at is null and c.tick < now() - interval '5 minutes') order by c.id desc),'[]') from (select * from public.campaigns order by id desc limit 40) c));
end $$;
create function public.send_news(c jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare t text := private.clean(replace(c->>'t', E'\n', ' '),60); b text := private.clean(replace(c->>'b', E'\n', ' '),160); w jsonb := coalesce(c->'who','{}'); k int; cid bigint; g text := coalesce(c->>'go','');
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  if length(t) < 3 or length(b) < 3 then raise exception 'text'; end if;
  -- تجربة: توصل لأجهزة صاحب المول بس، وما تنحسب
  if (c->>'try') = 'true' then
    if not exists (select 1 from public.push_subs where user_id = (select auth.uid())) then raise exception 'nopush'; end if;
    perform private.tell((select auth.uid()), null, 'news', g, t, b); return 0;
  end if;
  perform pg_advisory_xact_lock(hashtext('send_news'));
  if exists (select 1 from public.campaigns where at > now() - interval '20 hours') then raise exception 'soon'; end if;
  select count(*) into k from private.crowd(w);
  if k = 0 then raise exception 'nobody'; end if;
  insert into public.campaigns(title, body, go, who, n, by) values (t, b, g, w, k, (select auth.uid())) returning id into cid;
  -- اللي عنده حساب يلكاه بجرس الموقع هم. الهدوء حتى كل سطر ما يرسل وحده
  perform set_config('souq.hush', '1', true);
  insert into public.notifications(user_id, kind, ref, title, body) select distinct p.user_id, 'news', g, t, b from private.crowd(w) p where p.user_id is not null;
  perform set_config('souq.hush', '', true);
  perform private.news_post(cid);
  perform private.log('news.send', cid::text, t || ' (' || k || ')');
  return cid;
end $$;
/** إذا انقطع الإرسال بالنص: يكمّل من وين وصل */
create function public.news_more(cid bigint) returns void language plpgsql security definer set search_path = '' as $$ begin
  if not private.is_owner() then raise exception 'denied'; end if;
  update public.campaigns set tick = now() where id = cid and done_at is null and tick < now() - interval '5 minutes';
  if not found then raise exception 'late'; end if;
  perform private.news_post(cid);
end $$;
-- دالة الإرسال: تاخذ 150 جهاز كل مرة، وتخبر شكد وصل، والقاعدة تنادي على الباقي
create function public.srv_news(cid bigint, key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.campaigns; r jsonb; m bigint;
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then return null; end if;
  select * into c from public.campaigns where id = cid and done_at is null and at > now() - interval '2 days' for update;
  if not found then return null; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)),'[]'), max(p.id) into r, m from (select * from private.crowd(c.who) z where z.id > c.last order by z.id limit 150) p;
  update public.campaigns set last = coalesce(m, last), tick = now(), done_at = case when m is null then now() end where id = cid;
  return jsonb_build_object('kind','news','ref',c.go,'title',c.title,'body',c.body,'subs',r);
end $$;
create function public.srv_news_done(cid bigint, key text, good int, dead int) returns void language plpgsql security definer set search_path = '' as $$
declare c public.campaigns;
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then raise exception 'denied'; end if;
  update public.campaigns set ok = ok + greatest(good,0), gone = gone + greatest(dead,0), tick = now() where id = cid and done_at is null returning * into c;
  if not found then return; end if;
  if exists (select 1 from private.crowd(c.who) z where z.id > c.last) then perform private.news_post(cid); else update public.campaigns set done_at = now() where id = cid; end if;
end $$;

drop function public.push_me(jsonb, text);
/** nw: يريد إشعار العروض؟ null = لا تغيّر اختياره */
create function public.push_me(s jsonb, secret text, nw boolean default null) returns void language plpgsql security definer set search_path = '' as $$
declare e text := s->>'endpoint'; me uuid; who text; buys boolean; ip text := coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','');
begin
  select user_id into me from public.customers where user_id = (select auth.uid());
  if length(coalesce(secret,'')) between 32 and 200 then who := private.hash(secret); end if;
  buys := exists (select 1 from public.orders where buyer = who or user_id = me) or exists (select 1 from public.quotes where buyer = who or user_id = me);
  if nw is false and not buys then delete from public.push_subs where endpoint = e and (buyer = who or user_id = me); return; end if;
  if who is null and me is null or (nw is not true and not buys) then raise exception 'denied'; end if;
  if coalesce(e,'') !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/' then raise exception 'bad'; end if;
  -- بعده ما شرى شي: حد حتى ما تنملي القاعدة بأجهزة وهمية
  if not buys then
    if (select count(*) from private.hits where k = 'n'||coalesce(who, me::text) and at > now() - interval '1 day') >= 12 or (ip <> '' and (select count(*) from private.hits where k = 'm'||private.hash(ip) and at > now() - interval '1 day') >= 40) then raise exception 'many'; end if;
    insert into private.hits(k) values ('n'||coalesce(who, me::text)); if ip <> '' then insert into private.hits(k) values ('m'||private.hash(ip)); end if;
  end if;
  insert into public.push_subs(user_id, buyer, endpoint, p256dh, auth, news) values (me, who, e, s->'keys'->>'p256dh', s->'keys'->>'auth', coalesce(nw,false))
    on conflict (endpoint) do update set user_id = excluded.user_id, buyer = excluded.buyer, p256dh = excluded.p256dh, auth = excluded.auth, news = coalesce(push_me.nw, push_subs.news), created_at = now();
  delete from public.push_subs where (buyer = who or user_id = me) and id not in (select id from public.push_subs where buyer = who or user_id = me order by created_at desc limit 6);
end $$;

/* ---------- تعديل الدوال الموجودة ---------- */
do $$
declare d text; n text;
begin
  select pg_get_functiondef('private.on_price()'::regprocedure) into d;
  n := replace(d, 'begin
  if new.price < old.price', 'begin
  if new.kids > 0 then return new; end if;
  if new.price < old.price');
  if n = d then raise exception 'on_price'; end if; execute n;
  select pg_get_functiondef('private.on_note()'::regprocedure) into d;
  n := replace(d, 'begin
  select c.v into u', 'begin
  if current_setting(''souq.hush'', true) = ''1'' then return null; end if;
  select c.v into u');
  if n = d then raise exception 'on_note'; end if; execute n;

  select pg_get_functiondef('public.save_product(jsonb)'::regprocedure) into d;
  n := replace(d, 'from public.products where shop_id = sid;
    if k >= 2000', 'from public.products where shop_id = sid and par is null;
    if k >= 2000');
  n := replace(n, '  if pid is null then
    perform 1', '  if x.par is not null then raise exception ''gone''; end if;
  -- الألوان والمقاسات أول: إذا انشالت كلها، السعر والمخزون المكتوبين يمشون على المادة نفسها
  if pid is not null and p ? ''vs'' then perform private.set_kids(pid, p->''vs''); end if;
  if pid is null then
    perform 1');
  n := replace(n, '    perform private.log(''product.add''', '    if p ? ''vs'' then perform private.set_kids(pid, p->''vs''); end if;
    perform private.log(''product.add''');
  n := replace(n, 'coalesce((select max(pos) from public.products where shop_id = sid),0)', 'coalesce((select max(pos) from public.products where shop_id = sid and par is null),0)');
  if position('and par is null;' in n) = 0 or position('x.par is not null' in n) = 0 or length(n) - length(replace(n, 'private.set_kids', '')) <> 32 then raise exception 'save_product'; end if; execute n;

  select pg_get_functiondef('public.set_products(text[],jsonb)'::regprocedure) into d;
  n := replace(d, '  perform set_config(''souq.quiet'', ''1'', true);', '  perform set_config(''souq.quiet'', ''1'', true);
  -- السعر والمخزون يمشون على كل الألوان والمقاسات، والأصل ينحسب منهم
  if v ? ''st'' or pct is not null then ids := ids || array(select c.id from public.products c where c.par = any(ids)); end if;');
  if n = d then raise exception 'set_products'; end if; execute n;
  select pg_get_functiondef('public.move_products(text[],text)'::regprocedure) into d;
  n := replace(d, 'where id = any(ids) and shop_id <> sid;', 'where id = any(ids) and par is null and shop_id <> sid;');
  n := replace(n, 'where product_id = any(ids) and shop_id <> sid;', 'where product_id in (select c.id from public.products c where c.id = any(ids) or c.par = any(ids)) and shop_id <> sid;');
  if position('par is null' in n) = 0 or position('c.par' in n) = 0 then raise exception 'move_products'; end if; execute n;

  select pg_get_functiondef('public.import_products(text,jsonb)'::regprocedure) into d;
  n := replace(d, 'into cnt, top from public.products where shop_id = sid;', 'into cnt, top from public.products where shop_id = sid and par is null;');
  n := replace(n, '      elsif hit = 1 then
        pid := x.id;', '      -- المادة اللي إلها ألوان ومقاسات: سعرها ومخزونها بأسطرها
      elsif hit = 1 and x.kids > 0 then s := ''kids'';
      elsif hit = 1 then
        pid := x.id;');
  if position('and par is null' in n) = 0 or position('''kids''' in n) = 0 then raise exception 'import_products'; end if; execute n;
  select pg_get_functiondef('public.save_shop(jsonb)'::regprocedure) into d;
  n := replace(d, 'where p.shop_id = sid and p.live and not exists', 'where p.shop_id = sid and p.live and p.par is null and not exists');
  if n = d then raise exception 'save_shop'; end if; execute n;
  select pg_get_functiondef('public.send_offer(text,jsonb,text)'::regprocedure) into d;
  n := replace(d, 'where p.id = e->>''i'' and p.shop_id = s)', 'where p.id = e->>''i'' and p.shop_id = s and p.kids = 0)');
  if n = d then raise exception 'send_offer'; end if; execute n;
  select pg_get_functiondef('public.drill_start(text)'::regprocedure) into d;
  n := replace(d, 'where p.shop_id = w and p.live order by', 'where p.shop_id = w and p.live and p.kids = 0 order by');
  if n = d then raise exception 'drill_start'; end if; execute n;
  select pg_get_functiondef('private.shop_ready(public.shops)'::regprocedure) into d;
  n := replace(d, 'from public.products where shop_id = s.id', 'from public.products where shop_id = s.id and par is null');
  if length(n) - length(d) <> 48 then raise exception 'shop_ready'; end if; execute n;
  select pg_get_functiondef('public.desk()'::regprocedure) into d;
  n := replace(d, 'and stock <= 3)', 'and stock <= 3 and kids = 0)');
  n := replace(n, '(sid is null or shop_id = sid) and not live)', '(sid is null or shop_id = sid) and not live and par is null)');
  n := replace(n, '''products'', case when cg then (select count(*) from public.products where (sid is null or shop_id = sid))', '''products'', case when cg then (select count(*) from public.products where (sid is null or shop_id = sid) and par is null)');
  if position('kids = 0' in n) = 0 or position('not live and par is null' in n) = 0 or position('shop_id = sid) and par is null)' in n) = 0 then raise exception 'desk'; end if; execute n;

  select pg_get_functiondef('public.catalog(bigint)'::regprocedure) into d;
  n := replace(d, '''eta'',s.eta,', '''eta'',s.eta,''zones'',nullif(s.zones,''[]''),');
  n := replace(n, 'then to_jsonb(p.photos) end)', 'then to_jsonb(p.photos) end,
        ''vs'',case when p.kids > 0 then coalesce((select jsonb_agg(jsonb_build_object(''id'',c.id,''o'',c.opt,''p'',c.price,''st'',c.stock,''ph'',c.photo,''w'',c.was) order by c.pos, c.id) from public.products c where c.par = p.id and c.live),''[]'') end)');
  n := replace(n, 'where p.shop_id = s.id and p.live)', 'where p.shop_id = s.id and p.live and p.par is null)');
  if position('''zones''' in n) = 0 or position('''vs''' in n) = 0 or position('p.par is null' in n) = 0 then raise exception 'catalog'; end if; execute n;

  select pg_get_functiondef('public.edit_shop(text,jsonb)'::regprocedure) into d;
  n := replace(d, '    live = case when boss', '    zones = case when s ? ''zones'' then private.clean_zones(s->''zones'') else t.zones end,
    live = case when boss');
  if n = d then raise exception 'edit_shop'; end if; execute n;
  select pg_get_functiondef('public.open_shop(jsonb)'::regprocedure) into d;
  n := replace(d, '  if s ? ''join''', '  if s ? ''zones'' then update public.shops set zones = private.clean_zones(s->''zones'') where id = sid; end if;
  if s ? ''join''');
  if n = d then raise exception 'open_shop'; end if; execute n;

  select pg_get_functiondef('public.place_order(jsonb,text)'::regprocedure) into d;
  n := replace(d, 'g record;', 'g record; fee numeric; geo jsonb;');
  n := replace(n, 'where id = it->>''i'' and shop_id = sid and live;
', 'where id = it->>''i'' and shop_id = sid and live;
    if x.kids > 0 then raise exception ''pick''; end if;
    if x.par is not null and not exists (select 1 from public.products where id = x.par and live) then raise exception ''price''; end if;
');
  n := replace(n, '  -- حد للإغراق', '  geo := private.spot(c);
  -- الأجرة من القاعدة حسب العنوان، ولازم نفس اللي شافها الزبون
  fee := private.fee_to(s, c);
  if fee is null then raise exception ''zone''; end if;
  if jsonb_typeof(o->''fee'') = ''number'' and (o->>''fee'')::numeric <> fee then raise exception ''fee''; end if;

  -- حد للإغراق');
  n := replace(n, 'sid, tot, s.fee,', 'sid, tot, fee,');
  n := replace(n, '''fee'',s.fee,''total'',tot + s.fee -', '''fee'',fee,''total'',tot + fee -');
  n := replace(n, '''note'',coalesce(c->>''note'',''''))', '''note'',coalesce(c->>''note'','''')) || geo');
  n := replace(n, '  for g in select e->>''i'' id', '  -- الأصل ينقفل قبل ألوانه، حتى طلبين لنفس المادة ما يعلّقون بعض
  perform 1 from public.products z where z.id in (select y.par from public.products y where y.id in (select e->>''i'' from jsonb_array_elements(its) e)) order by z.id for update;
  for g in select e->>''i'' id');
  if position('fee numeric; geo' in n) = 0 or position('''pick''' in n) = 0 or position('private.fee_to' in n) = 0 or position('s.fee' in n) > 0 or position('|| geo' in n) = 0 or position('y.par' in n) = 0 then raise exception 'place_order'; end if; execute n;
  select pg_get_functiondef('public.take_offers(text,jsonb,jsonb,text)'::regprocedure) into d;
  n := replace(d, '''note'',private.clean(c->>''note'',200))', '''note'',private.clean(c->>''note'',200)) || private.spot(c)');
  if n = d then raise exception 'take_offers'; end if; execute n;
  select pg_get_functiondef('private.on_order()'::regprocedure) into d;
  n := replace(d, '    for g in select product_id', '    perform 1 from public.products z where z.id in (select y.par from public.products y join public.order_items i on i.product_id = y.id where i.order_id = new.id) order by z.id for update;
    for g in select product_id');
  if n = d then raise exception 'on_order'; end if; execute n;
  select pg_get_functiondef('public.export_all()'::regprocedure) into d;
  n := replace(d, '''team'', (select', '''campaigns'', (select coalesce(jsonb_agg(to_jsonb(c) - ''by''),''[]'') from public.campaigns c),
    ''team'', (select');
  if n = d then raise exception 'export_all'; end if; execute n;
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.campaigns enable row level security;
revoke all on public.campaigns from public, anon, authenticated;
grant all on public.campaigns to service_role;
revoke all on function private.tag(jsonb), private.family(), private.on_kid(), private.on_parent(), private.keep_reviews(), private.set_kids(text,jsonb), private.norm(text), private.side(text), private.fee_to(public.shops,jsonb), private.clean_zones(jsonb), private.geo(jsonb), private.spot(jsonb), private.crowd(jsonb), private.news_post(bigint) from public, anon, authenticated;
revoke all on function public.set_depts(jsonb), public.news_size(jsonb), public.news_desk(), public.send_news(jsonb), public.news_more(bigint), public.srv_news(bigint,text), public.srv_news_done(bigint,text,int,int), public.push_me(jsonb,text,boolean) from public, anon, authenticated;
grant execute on function public.push_me(jsonb,text,boolean) to anon, authenticated;
grant execute on function public.set_depts(jsonb), public.news_size(jsonb), public.news_desk(), public.send_news(jsonb), public.news_more(bigint) to authenticated;
grant execute on function public.srv_news(bigint,text), public.srv_news_done(bigint,text,int,int) to service_role;
