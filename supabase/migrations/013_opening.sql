-- يوم الافتتاح: طلب تجربة لكل محل، وقوائم تتأشر وحدها من اللي صار فعلاً
-- ترقية تضيف بس، وما تمس أي بيانات موجودة

/* ---------- طلب التجربة ---------- */
-- جدول وحده بعيد عن الطلبات: مستحيل يدخل بالمبيعات أو التقارير أو الفواتير أو ينقص من المخزون. لكل محل واحد
create table public.drills(
  shop_id text primary key references public.shops(id) on delete cascade,
  status text not null default 'new' check (status in ('new','ok','prep','ship','done','cancel')),
  hist jsonb not null default '[]',
  data jsonb not null,
  created_at timestamptz not null default now(),
  -- أول مرة خلّصه للأخير. يبقى حتى لو عاد التجربة
  done_at timestamptz
);
comment on table public.drills is 'طلب وهمي يتعلم عليه المحل. مو طلب، وما ينحسب بأي رقم';

alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop','quote','drill'));
create or replace function private.kind_perm(k text) returns text language sql immutable set search_path = ''
as $$ select case when k in ('order','status','cancel','drive','quote') then 'orders' when k in ('stock','join','shop','drill') then 'catalog' else 'support' end $$;

-- المحل يطلبه لنفسه، أو صاحب المول يرسله له. الإشعار نفس طريق الطلب الحقيقي، فينعرف إذا يوصل للموبايل
create function public.drill_start(sid text default null) returns void language plpgsql security definer set search_path = ''
as $$
declare s public.shops; its jsonb; tot numeric; w text := coalesce(sid, private.my_shop()); own boolean := coalesce(private.mine(w), false); ph text; k int;
begin
  if w is null or not (own or private.can('catalog')) then raise exception 'denied'; end if;
  select * into s from public.shops where id = w for update;
  if not found then raise exception 'shop'; end if;
  if not own and not exists (select 1 from public.members where shop_id = w and role = 'vendor' and active) then raise exception 'acct'; end if;
  select jsonb_agg(jsonb_build_object('i',x.id,'n',x.name,'u',x.unit,'d',x.dept,'p',x.price,'q',x.q,'r','')), sum(x.price * x.q) into its, tot
    from (select p.*, case when p.unit in ('م²','متر') then 20 when p.unit in ('كيس','سطل','لوح','كارتون') then 4 else 1 end q
      from public.products p where p.shop_id = w and p.live order by coalesce(p.stock, 1) > 0 desc, p.pos, p.id limit 2) x;
  if its is null then raise exception 'goods'; end if;
  ph := regexp_replace(s.phone, '\D', '', 'g');
  insert into public.drills as d(shop_id, status, hist, data, created_at) values (w, 'new', jsonb_build_array(jsonb_build_object('s','new','t',floor(extract(epoch from now())*1000))),
    jsonb_build_object('shopName',s.name,'items',its,'fee',s.fee,'total',tot + s.fee,'pay','cash',
      -- الرقم رقم المحل نفسه: يجرب الاتصال والواتساب بلا ما يزعج أحد
      'cust',jsonb_build_object('name','زبون تجربة','phone',case when ph ~ '^07[0-9]{9}$' then ph else '' end,'addr',coalesce(nullif(s.area,''),'بغداد') || '، شارع 14، دار 8','floor','','day',0,'slot','pm','note','اتصل قبل ما توصل')), now())
    on conflict (shop_id) do update set status = 'new', hist = excluded.hist, data = excluded.data, created_at = excluded.created_at
      where d.created_at < now() - interval '20 seconds';
  get diagnostics k = row_count;
  if k = 0 then raise exception 'many'; end if;
  perform private.tell(null, w, 'drill', 'drill', 'طلب تجربة وصل', 'افتحه وامشي بيه مثل أي طلب. ما ينحسب بالمبيعات.');
end $$;
-- نفس خطوات الطلب الحقيقي وحدة ورا الثانية
create function public.drill_step(st text) returns void language plpgsql security definer set search_path = ''
as $$
declare d public.drills; w text := private.my_shop(); first boolean;
begin
  if not coalesce(private.mine(w), false) then raise exception 'denied'; end if;
  select * into d from public.drills where shop_id = w for update;
  if not found or d.status in ('done','cancel') then raise exception 'late'; end if;
  if st is null or (st <> 'cancel' and st is distinct from case d.status when 'new' then 'ok' when 'ok' then 'prep' when 'prep' then 'ship' else 'done' end) then raise exception 'bad'; end if;
  first := st = 'done' and d.done_at is null;
  update public.drills set status = st, hist = hist || jsonb_build_object('s',st,'t',floor(extract(epoch from now())*1000)), done_at = case when first then now() else done_at end where shop_id = w;
  if first then
    perform private.log('drill.done', w, d.data->>'shopName');
    perform private.tell(null, null, 'drill', w, (d.data->>'shopName') || ' خلّص طلب التجربة', 'يعرف هسه شلون يستلم ويجهّز ويسلّم.');
  end if;
end $$;

/* ---------- القوائم: كل سطر جوابه من القاعدة ---------- */
-- شغلات ما تنعرف من الجداول: غيّر كلمة السر، طبع اللافتة، نزّل نسخة، خفى القائمة
alter table public.members add column did jsonb not null default '{}';
create function public.did(k text) returns void language plpgsql security definer set search_path = ''
as $$ begin
  if k is null or k not in ('pass','poster','backup','hide','show') then raise exception 'bad'; end if;
  update public.members set did = case when k = 'show' then did - 'hide' else did || jsonb_build_object(k, floor(extract(epoch from now())*1000)) end where user_id = (select auth.uid()) and active;
  if not found then raise exception 'denied'; end if;
end $$;

create function private.shop_ready(s public.shops) returns jsonb language sql stable security definer set search_path = ''
as $$ select jsonb_build_object('id', s.id, 'name', s.name, 'phone', s.phone, 'live', s.live,
    'miss', to_jsonb(array_remove(array[case when s.phone = '' then 'phone' end, case when s.area = '' then 'area' end, case when s.hours = '' then 'hours' end], null)),
    'goods', (select count(*) from public.products where shop_id = s.id),
    'up', (select count(*) from public.products where shop_id = s.id and live),
    'bare', (select count(*) from public.products where shop_id = s.id and img is null and photo is null),
    'drill', (select status from public.drills where shop_id = s.id),
    'drilled', exists (select 1 from public.drills where shop_id = s.id and done_at is not null)) $$;

create function public.opening() returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare m public.members; r jsonb; push boolean;
begin
  select * into m from public.members where user_id = (select auth.uid()) and active;
  if not found or m.role not in ('owner','vendor') then return null; end if;
  push := exists (select 1 from public.push_subs where user_id = m.user_id);
  r := jsonb_build_object('push', push, 'did', m.did);
  if m.role = 'vendor' then
    return r || jsonb_build_object('shop', (select private.shop_ready(s) from public.shops s where s.id = m.shop_id),
      -- كلمة السر اللي طلعها صاحب المول وراحت بواتساب لازم تتغير، حتى لو طلعله وحدة جديدة بعدين
      'pass', coalesce((m.did->>'pass')::numeric > coalesce((select floor(extract(epoch from max(a.at))*1000) from public.audit a where (a.act = 'team.reset' and a.ref = m.user_id::text) or (a.act = 'shop.account' and a.ref = m.shop_id)),0), false));
  end if;
  return r || jsonb_build_object(
    'contact', exists (select 1 from public.site where key = 'contact' and coalesce(val->>'phone','') || coalesce(val->>'wa','') <> ''),
    'demo', (select count(*) from public.shops where demo),
    'shops', (select coalesce(jsonb_agg(x.j order by x.created_at desc),'[]') from (select s.created_at, private.shop_ready(s) || jsonb_build_object(
        'acct', exists (select 1 from public.members v where v.shop_id = s.id and v.role = 'vendor' and v.active),
        'seen', (select floor(extract(epoch from max(u.last_sign_in_at))*1000) from public.members v join auth.users u on u.id = v.user_id where v.shop_id = s.id and v.role = 'vendor' and v.active),
        'push', exists (select 1 from public.members v join public.push_subs p on p.user_id = v.user_id where v.shop_id = s.id and v.role = 'vendor' and v.active)) j
      from public.shops s where not s.demo order by s.created_at desc limit 40) x));
end $$;

-- عدّاد «ينتظرك»: طلب التجربة المفتوح
do $$ declare d text; n text; begin
  select pg_get_functiondef('public.desk()'::regprocedure) into d;
  n := replace(d, '''low'', case when cg', '''drill'', case when sid is not null then (select count(*) from public.drills where shop_id = sid and status not in (''done'',''cancel'')) end,
    ''low'', case when cg');
  if n = d then raise exception 'desk'; end if; execute n;
end $$;

/* ---------- الصلاحيات ---------- */
alter table public.drills enable row level security;
revoke all on public.drills from public, anon, authenticated;
grant all on public.drills to service_role;
grant select on public.drills to authenticated;
create policy "drills read" on public.drills for select to authenticated using (shop_id = (select private.my_shop()) or (select private.can('catalog')));
revoke all on function private.shop_ready(public.shops) from public, anon, authenticated;
revoke all on function public.drill_start(text), public.drill_step(text), public.did(text), public.opening() from public, anon, authenticated;
grant execute on function public.drill_start(text), public.drill_step(text), public.did(text), public.opening() to authenticated;
