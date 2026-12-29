-- سد ثغرة: حساب بلا محل كانت مقارنته ترجع null، والشرط not(null) ما يوگف العملية.
-- هسه أي مقارنة فارغة تنحسب «لا»
create or replace function public.save_shop(s jsonb) returns void language plpgsql security definer set search_path = ''
as $$
declare sid text := s->>'id'; k int;
begin
  if not (private.is_owner() or coalesce(sid = private.my_shop(), false)) then raise exception 'denied'; end if;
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

create or replace function public.set_style(sid text, t jsonb) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if not (private.is_owner() or coalesce(sid = private.my_shop(), false)) then raise exception 'denied'; end if;
  if t is not null and not (coalesce(t->>'c','') ~* '^#[0-9a-f]{6}$' and coalesce(t->>'sign','') ~ '^[a-z]{2,12}$' and coalesce(t->>'lay','') ~ '^[a-z]{2,12}$' and length(coalesce(t->>'say','')) <= 60) then raise exception 'bad'; end if;
  update public.shops set style = case when t is null then null else jsonb_build_object('c',lower(t->>'c'),'sign',t->>'sign','lay',t->>'lay','say',coalesce(t->>'say','')) end, updated_at = now() where id = sid;
  if not found then raise exception 'shop'; end if;
end $$;
