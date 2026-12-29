-- الثقة: وقت التوصيل، الخصم الحقيقي، والأكثر مبيعاً. ترقية تضيف بس وما تمس البيانات الموجودة
alter table public.shops add column eta smallint check (eta between 0 and 30);
comment on column public.shops.eta is 'خلال كم يوم يوصّل. 0 = نفس اليوم، فارغ = المحل ما حدد';
alter table public.products
  add column created_at timestamptz,
  add column price_at timestamptz not null default now(),
  add column was numeric(12,0) check (was > 0),
  add column was_at timestamptz,
  add column sold int not null default 0 check (sold >= 0);
update public.products p set created_at = least(p.updated_at, s.created_at) from public.shops s where s.id = p.shop_id;
alter table public.products alter column created_at set default now(), alter column created_at set not null;
comment on column public.products.was is 'السعر قبل التنزيل. يكتبه الخادم وحده، والمحل ما يكدر يكتبه';
comment on column public.products.sold is 'بكم طلب واصل انباعت';

/* الخصم: السعر القديم ينحفظ بس إذا بقى أسبوع كامل قبل التنزيل، حتى ما أحد يرفع السعر ساعة ويسميه خصم */
create function private.on_price() returns trigger language plpgsql set search_path = ''
as $$ begin
  if new.price < old.price then
    if old.price_at <= now() - interval '7 days' then new.was := greatest(old.price, case when old.was_at > now() - interval '30 days' then old.was end); new.was_at := now(); end if;
  elsif new.was is not null and new.price >= new.was then new.was := null; new.was_at := null; end if;
  new.price_at := now();
  return new;
end $$;
create trigger products_price before update of price on public.products for each row when (new.price is distinct from old.price) execute function private.on_price();

/* المبيعات: من الطلبات اللي وصلت فعلاً */
create function private.on_sold() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  update public.products p set sold = greatest(0, p.sold + case when new.status = 'done' then 1 else -1 end)
    where p.id in (select product_id from public.order_items where order_id = new.id);
  return null;
end $$;
create trigger orders_sold after update of status on public.orders for each row when ((new.status = 'done') is distinct from (old.status = 'done')) execute function private.on_sold();
update public.products p set sold = c.n from (select i.product_id, count(distinct i.order_id)::int n from public.order_items i join public.orders o on o.id = i.order_id where o.status = 'done' group by 1) c where c.product_id = p.id;

create or replace function public.catalog(v bigint default 0) returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when r.n = v then jsonb_build_object('v', r.n) else jsonb_build_object('v', r.n,
    'site', coalesce((select jsonb_object_agg(key, val) from public.site), '{}'),
    'shops', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',s.id,'name',s.name,'area',s.area,'phone',s.phone,'hours',s.hours,'color',s.color,'fee',s.fee,'min',s.min,'eta',s.eta,'style',s.style,
      'created',floor(extract(epoch from s.created_at)*1000),
      'items',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'n',p.name,'d',p.dept,'p',p.price,'u',p.unit,'im',p.img,'ph',p.photo,'h',p.height,'st',p.stock,'ab',nullif(p.about,''),'r',p.stars,'rn',nullif(p.stars_n,0),
        'c',floor(extract(epoch from p.created_at)*1000),'w',p.was,'wt',floor(extract(epoch from p.was_at)*1000),'so',nullif(p.sold,0)) order by p.pos, p.id) from public.products p where p.shop_id = s.id),'[]'))) order by s.created_at desc) from public.shops s), '[]')) end
  from private.ver r
$$;

create or replace function public.save_shop(s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare sid text := s->>'id'; k int;
begin
  if not (private.is_owner() or (sid is not null and sid = private.my_shop())) then raise exception 'denied'; end if;
  if jsonb_typeof(s->'items') is distinct from 'array' or jsonb_array_length(s->'items') not between 1 and 500 then raise exception 'items'; end if;
  -- وقت التوصيل ينكتب بس إذا انرسل (eta)، حتى لوحة قديمة ما تعرفه ما تمسحه
  insert into public.shops as t(id, name, area, phone, hours, color, fee, min, eta)
    values (sid, trim(s->>'name'), coalesce(s->>'area',''), coalesce(s->>'phone',''), coalesce(s->>'hours',''), lower(coalesce(s->>'color','#17191c')), coalesce((s->>'fee')::numeric,0), coalesce((s->>'min')::numeric,0), (s->>'eta')::smallint)
    on conflict (id) do update set name = excluded.name, area = excluded.area, phone = excluded.phone, hours = excluded.hours, color = excluded.color, fee = excluded.fee, min = excluded.min,
      eta = case when s ? 'eta' then excluded.eta else t.eta end, updated_at = now();
  delete from public.products p where p.shop_id = sid and not exists (select 1 from jsonb_array_elements(s->'items') e where e->>'id' = p.id);
  -- المخزون ينكتب بس إذا المحل غيّره (st0 = اللي شافه)، حتى طلب وصل بهالوقت ما يضيع
  -- والوصف ينكتب بس إذا انرسل (ab)، حتى لوحة قديمة ما تعرفه ما تمسحه
  insert into public.products as p(id, shop_id, pos, name, dept, price, unit, img, photo, height, stock, about)
    select e->>'id', sid, n, trim(e->>'n'), e->>'d', (e->>'p')::numeric, coalesce(nullif(trim(e->>'u'),''),'قطعة'), e->>'im', e->>'ph', (e->>'h')::int, (e->>'st')::numeric, coalesce(btrim(e->>'ab', E' \t\r\n'),'')
    from jsonb_array_elements(s->'items') with ordinality t(e, n) order by e->>'id'
    on conflict (id) do update set pos = excluded.pos, name = excluded.name, dept = excluded.dept, price = excluded.price, unit = excluded.unit, img = excluded.img, photo = excluded.photo, height = excluded.height,
      stock = case when (select (e->>'st') is not distinct from (e->>'st0') from jsonb_array_elements(s->'items') e where e->>'id' = excluded.id limit 1) then p.stock else excluded.stock end,
      about = case when (select e ? 'ab' from jsonb_array_elements(s->'items') e where e->>'id' = excluded.id limit 1) then excluded.about else p.about end, updated_at = now()
    where p.shop_id = sid;
  get diagnostics k = row_count;
  -- رقم منتج يعود لمحل ثاني: كل العملية تنلغي
  if k <> jsonb_array_length(s->'items') then raise exception 'taken'; end if;
end $$;
revoke all on function private.on_price(), private.on_sold() from public, anon, authenticated;
