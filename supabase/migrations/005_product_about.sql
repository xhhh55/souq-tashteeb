-- وصف المنتج يكتبه المحل من لوحته. ترقية تضيف بس، وما تمس أي بيانات موجودة. تمشي قبل 005 أو بعدها
alter table public.products add column about text not null default '' check (length(about) <= 600);
comment on column public.products.about is 'وصف المحل لمادته. فارغ = الموقع يعرض وصف صورة السوق إذا المادة مستعملتها';

create or replace function public.catalog(v bigint default 0) returns jsonb language sql stable security definer set search_path = ''
as $$
  select case when r.n = v then jsonb_build_object('v', r.n) else jsonb_build_object('v', r.n,
    'site', coalesce((select jsonb_object_agg(key, val) from public.site), '{}'),
    'shops', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id',s.id,'name',s.name,'area',s.area,'phone',s.phone,'hours',s.hours,'color',s.color,'fee',s.fee,'min',s.min,'style',s.style,
      'created',floor(extract(epoch from s.created_at)*1000),
      'items',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'n',p.name,'d',p.dept,'p',p.price,'u',p.unit,'im',p.img,'ph',p.photo,'h',p.height,'st',p.stock,'ab',nullif(p.about,''),'r',p.stars,'rn',nullif(p.stars_n,0)) order by p.pos, p.id) from public.products p where p.shop_id = s.id),'[]'))) order by s.created_at desc) from public.shops s), '[]')) end
  from private.ver r
$$;

create or replace function public.save_shop(s jsonb) returns void language plpgsql security definer set search_path = ''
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
