-- استيراد البضاعة من إكسل: دفعات صغيرة، كل سطر ترجع نتيجته وحده، وإعادة نفس الملف ما تكرر شي

/* ---------- مادة بلا صورة ما تطلع بالموقع ---------- */
create function private.no_pic() returns trigger language plpgsql set search_path = ''
as $$ begin new.live := false; return new; end $$;
create trigger products_pic before insert or update of img, photo, live on public.products for each row when (new.img is null and new.photo is null and new.live) execute function private.no_pic();

/* ---------- المحل يغيّر مخزونه بإيده بالجملة: ما ينرسل إشعار على كل مادة ---------- */
create or replace function private.on_stock() returns trigger language plpgsql security definer set search_path = ''
as $$ begin
  if current_setting('souq.quiet', true) = '1' then return null; end if;
  if new.stock = 0 then perform private.tell(null, new.shop_id, 'stock', new.id, 'خلص: ' || new.name);
  else perform private.tell(null, new.shop_id, 'stock', new.id, 'باقي قليل: ' || new.name, 'باقي ' || trim_scale(new.stock) || ' ' || new.unit); end if;
  return null;
end $$;
create or replace function public.set_products(ids text[], v jsonb) returns int language plpgsql security definer set search_path = ''
as $$
declare boss boolean := private.can('catalog'); my text := private.my_shop(); k int; pct numeric := (v->>'pct')::numeric;
begin
  if not boss and my is null then raise exception 'denied'; end if;
  if cardinality(ids) not between 1 and 500 or (pct is not null and pct not between -90 and 300) then raise exception 'bad'; end if;
  perform set_config('souq.quiet', '1', true);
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

/* ---------- الدفعة ---------- */
-- كل سطر: id أو n، وبس الخانات الموجودة تتغير. النتيجة: new, edit, same, twin (اسم مكرر بالمحل), full, bad
create function public.import_products(sid text, l jsonb) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare e jsonb; x public.products; t public.products; nm text; hit int; cnt int; top int; res jsonb := '[]'; s text; pid text; a int := 0; b int := 0;
begin
  if not (private.can('catalog') or private.mine(sid)) then raise exception 'denied'; end if;
  if jsonb_typeof(l) is distinct from 'array' or jsonb_array_length(l) not between 1 and 200 then raise exception 'bad'; end if;
  perform 1 from public.shops where id = sid for update;
  if not found then raise exception 'shop'; end if;
  perform set_config('souq.quiet', '1', true);
  select count(*), coalesce(max(pos),0) into cnt, top from public.products where shop_id = sid;
  for e in select * from jsonb_array_elements(l) loop
    s := 'bad'; pid := null;
    begin
      nm := private.clean(e->>'n', 70);
      if (e->>'ph') is not null and (e->>'ph') not like 'shops/' || replace(sid, '_', '\_') || '/%' then raise exception 'bad'; end if;
      if coalesce(e->>'id','') <> '' then
        select count(*) into hit from public.products where id = e->>'id' and shop_id = sid;
        if hit = 0 then raise exception 'gone'; end if;
        select * into x from public.products where id = e->>'id' for update;
      else
        select count(*) into hit from public.products where shop_id = sid and lower(name) = lower(nm);
        if hit = 1 then select * into x from public.products where shop_id = sid and lower(name) = lower(nm) for update; end if;
      end if;
      if hit > 1 then s := 'twin';
      elsif hit = 1 then
        pid := x.id;
        t := x;
        if e ? 'n' and length(nm) >= 2 then t.name := nm; end if;
        if e ? 'd' then t.dept := e->>'d'; end if;
        if e ? 'p' then t.price := round((e->>'p')::numeric); end if;
        if e ? 'u' then t.unit := coalesce(nullif(private.clean(e->>'u',14),''), t.unit); end if;
        if e ? 'st' then t.stock := (e->>'st')::numeric; end if;
        if e ? 'h' then t.height := (e->>'h')::int; end if;
        if e ? 'ab' then t.about := private.clean(e->>'ab',600); end if;
        if (e->>'ph') is not null then t.photo := e->>'ph'; t.img := null; if x.img is null and x.photo is null then t.live := true; end if; end if;
        if t.price <= 0 then raise exception 'bad'; end if;
        if t is not distinct from x then s := 'same';
        else
          update public.products set name = t.name, dept = t.dept, price = t.price, unit = t.unit, stock = t.stock, height = t.height, about = t.about, photo = t.photo, img = t.img, live = t.live, updated_at = now() where id = x.id;
          s := 'edit'; b := b + 1;
        end if;
      elsif cnt >= 2000 then s := 'full';
      elsif length(nm) >= 2 and coalesce(e->>'d','') <> '' and round((e->>'p')::numeric) > 0 then
        pid := 'p' || substr(replace(gen_random_uuid()::text,'-',''),1,16);
        insert into public.products(id, shop_id, pos, name, dept, price, unit, photo, height, stock, about, live)
          values (pid, sid, top + 1, nm, e->>'d', round((e->>'p')::numeric), coalesce(nullif(private.clean(e->>'u',14),''),'قطعة'), e->>'ph', (e->>'h')::int, (e->>'st')::numeric, private.clean(e->>'ab',600), true);
        cnt := cnt + 1; top := top + 1; a := a + 1; s := 'new';
      end if;
    exception when others then s := 'bad'; pid := null;
    end;
    res := res || jsonb_build_object('s', s, 'id', pid);
  end loop;
  if a + b > 0 then perform private.log('product.import', sid, a || '/' || b); end if;
  return res;
end $$;

revoke all on function private.no_pic() from public, anon, authenticated;
revoke all on function public.import_products(text,jsonb) from public, anon, authenticated;
grant execute on function public.import_products(text,jsonb) to authenticated;
