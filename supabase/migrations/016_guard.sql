-- 017: تحقق بخطوتين، الأجهزة الداخلة، مراقبة الأخطاء، نسخة احتياطية كل ليلة، وعدّاد زيارات بلا تتبع
-- كل صلاحية باللوحة تمر من private.hot(): جلسة حية، والخطوة الثانية مكتملة إذا صاحبها مشغّلها. فالتوكن المسروق من بعد كلمة السر وحدها ما يفتح شي

/* ---------- الجلسة ---------- */
-- الجلسة موجودة وبدرجتها الكاملة؟ تنسأل بيها أجهزة الإشعار هم
create function private.alive(s uuid, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions x where x.id = s and x.user_id = u and (x.not_after is null or x.not_after > now())
    and (x.aal::text = 'aal2' or not exists (select 1 from auth.mfa_factors f where f.user_id = u and f.status = 'verified'))) $$;
create function private.sid() returns uuid language sql stable set search_path = '' as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'session_id','')::uuid $$;
create function private.aal2() returns boolean language sql stable set search_path = '' as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'aal','') = 'aal2' $$;
create function private.mfa(u uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from auth.mfa_factors f where f.user_id = u and f.status = 'verified') $$;
-- صاحب المول فرضها على الفريق، وهذا الحساب بعده ما شغّلها
create function private.owes(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.conf where k = 'mfa_team' and v = '1') and exists (select 1 from public.members where user_id = u and role in ('owner','staff')) and not private.mfa(u) $$;
create function private.hot() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.alive(private.sid(), (select auth.uid())) and (private.aal2() or not private.mfa((select auth.uid()))) and not private.owes((select auth.uid())), false) $$;

create or replace function private.can(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = (select auth.uid()) and active and (role = 'owner' or (role = 'staff' and p = any(perms)))) and private.hot() $$;
create or replace function private.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = (select auth.uid()) and role = 'owner' and active) and private.hot() $$;
create or replace function private.is_driver() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = (select auth.uid()) and active and role = 'driver') and private.hot() $$;
create or replace function private.mine(sid text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = (select auth.uid()) and active and role = 'vendor' and shop_id = sid) and private.hot() $$;
create or replace function private.my_shop() returns text language sql stable security definer set search_path = '' as $$
  select shop_id from public.members where user_id = (select auth.uid()) and active and private.hot() $$;
-- الصلاحيات كقائمة: سياسة الإشعارات تقراها مرة وحدة بدل مرة لكل سطر
create function private.my_perms() returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce((select case role when 'owner' then array['orders','catalog','site','support','reports','owner'] when 'staff' then perms else '{}' end from public.members where user_id = (select auth.uid()) and active and private.hot()), '{}') $$;
-- عضو باللوحة بلا جلسة كاملة ما يقرا حتى إشعاراته. الزبون مو عضو فما يتغير عليه شي
create function private.cold() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where user_id = (select auth.uid())) and not private.hot() $$;

drop policy "members read" on public.members;
create policy "members read" on public.members for select to authenticated using (((user_id = (select auth.uid())) and not (select private.cold())) or (select private.is_owner()));
drop policy "notifications read" on public.notifications;
create policy "notifications read" on public.notifications for select to authenticated using (((user_id = (select auth.uid())) and not (select private.cold())) or shop_id = (select private.my_shop())
  or (user_id is null and shop_id is null and buyer is null and private.kind_perm(kind) = any((select private.my_perms())::text[])));
drop policy "notifications seen" on public.notifications;
create policy "notifications seen" on public.notifications for update to authenticated using (((user_id = (select auth.uid())) and not (select private.cold())) or shop_id = (select private.my_shop())
  or (user_id is null and shop_id is null and buyer is null and private.kind_perm(kind) = any((select private.my_perms())::text[]))) with check (true);

-- باقي الدوال اللي تسأل جدول الأعضاء مباشرة
do $do$
declare r record; d text; n text;
begin
  for r in select * from (values ('public.did(text)', 'where user_id = (select auth.uid()) and active;', 'where user_id = (select auth.uid()) and active and private.hot();'),
      ('public.opening()', 'where user_id = (select auth.uid()) and active;', 'where user_id = (select auth.uid()) and active and private.hot();'),
      ('public.push_on(jsonb)', 'where user_id = me and active)', 'where user_id = me and active) or not private.hot()')) t(f, a, b) loop
    select pg_get_functiondef(r.f::regprocedure) into d; n := replace(d, r.a, r.b);
    if n = d then raise exception '%', r.f; end if; execute n;
  end loop;
end $do$;

/* ---------- الأجهزة الداخلة ---------- */
alter table public.push_subs add column sid uuid;
-- كل جهاز عنده رمز عشوائي بمتصفحه. ينعرف من بصمته، فالدخول من جهاز جديد يطلع تنبيه والقديم لا
create table private.devices(u uuid not null references auth.users(id) on delete cascade, k text not null, at timestamptz not null default now(), last timestamptz not null default now(), primary key(u, k));
create table private.logins(sid uuid primary key, u uuid not null references auth.users(id) on delete cascade, at timestamptz not null default now(), seen timestamptz not null default now());
create index logins_u on private.logins(u);
-- رموز الاحتياط: بصمتها بس. الرمز نفسه يطلع مرة وحدة وما ينحفظ
create table private.spares(u uuid not null references auth.users(id) on delete cascade, h text not null, at timestamptz not null default now(), used_at timestamptz, primary key(u, h));
revoke all on private.devices, private.logins, private.spares from public, anon, authenticated;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in ('order','status','cancel','review','reply','stock','join','ticket','drive','shop','quote','drill','return','money','news','guard'));
create or replace function private.kind_perm(k text) returns text language sql immutable set search_path = '' as $$
  select case when k in ('order','status','cancel','drive','quote','return') then 'orders' when k in ('stock','join','shop','drill') then 'catalog' when k in ('money','guard') then 'owner' else 'support' end $$;

create function private.gadget(ua text) returns text language sql immutable set search_path = '' as $$
  select case when coalesce(ua,'') = '' then 'جهاز غير معروف' else
    case when ua ~* 'edg(e|a|ios)?/' then 'إيدج' when ua ~* 'samsungbrowser' then 'متصفح سامسونگ' when ua ~* 'opr/|opera' then 'أوبرا' when ua ~* 'firefox|fxios' then 'فايرفوكس' when ua ~* 'chrome|crios' then 'كروم' when ua ~* 'safari' then 'سفاري' else 'متصفح' end
    || case when ua ~* 'iphone' then ' على آيفون' when ua ~* 'ipad' then ' على آيباد' when ua ~* 'android' then ' على أندرويد' when ua ~* 'windows' then ' على ويندوز' when ua ~* 'mac os' then ' على ماك' when ua ~* 'linux|cros' then ' على لينكس' else '' end end $$;

-- باب اللوحة: يرجع كلمة إذا الجلسة ناقصة، ويسجّل الدخول أول ما يكتمل
create function private.gate(dev text) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); s uuid := private.sid(); m public.members; z auth.sessions; h text; fresh boolean := false; other boolean;
begin
  select * into m from public.members where user_id = me and active;
  if not found then return 'denied'; end if;
  select * into z from auth.sessions where id = s and user_id = me and (not_after is null or not_after > now());
  if not found then return 'out'; end if;
  if private.mfa(me) then
    if not private.aal2() or z.aal::text <> 'aal2' then return 'step'; end if;
  else
    -- كان مشغّلها وانشالت: من التطبيق، أو من الخادم. ينكتب مهما كان الطريق
    if exists (select 1 from private.spares where u = me) then
      delete from private.spares where u = me;
      perform private.log('me.mfa_off', me::text);
      perform private.tell(me, null, 'guard', 'me', 'انطفى التحقق بخطوتين على حسابك', 'إذا مو إنت اللي طفيته، غيّر كلمة السر هسه.');
    end if;
    if private.owes(me) then return 'enroll'; end if;
  end if;
  if exists (select 1 from private.logins where sid = s) then
    update private.logins set seen = now() where sid = s and seen < now() - interval '5 minutes';
    return '';
  end if;
  select exists (select 1 from private.logins where u = me) or exists (select 1 from private.devices where u = me) into other;
  insert into private.logins(sid, u) values (s, me) on conflict do nothing;
  if not found then return ''; end if;
  if coalesce(length(dev),0) between 20 and 80 then
    h := private.hash(me::text || dev);
    insert into private.devices(u, k) values (me, h) on conflict (u, k) do update set last = now() returning (xmax = 0) into fresh;
    delete from private.devices d where d.u = me and d.k not in (select k from private.devices where u = me order by last desc limit 20);
  else fresh := true; end if;
  perform private.log('me.login', me::text, private.gadget(z.user_agent));
  if fresh and other then
    perform private.tell(me, null, 'guard', 'me', 'دخول لحسابك من جهاز جديد', private.gadget(z.user_agent) || '. إذا مو إنت، افتح «حسابي» وطلّعه وغيّر كلمة السر.');
  end if;
  return '';
end $$;

-- اللوحة أول ما تنفتح تسأل هذي الدالة، فهي الباب
do $do$
declare d text; n text;
begin
  select pg_get_functiondef('public.desk()'::regprocedure) into d;
  n := replace(d, 'public.desk()', 'public.desk(dev text default null)');
  n := regexp_replace(n, '\mSTABLE\s+SECURITY DEFINER', 'SECURITY DEFINER');
  n := replace(n, 'sg boolean;', 'sg boolean; g text := private.gate(dev);');
  n := replace(n, 'if not found then raise exception ''denied''; end if;', 'if not found then raise exception ''denied''; end if;
  if g <> '''' then return jsonb_build_object(''gate'', g); end if;');
  n := replace(n, '''perms'', to_jsonb(m.perms));', '''perms'', to_jsonb(m.perms), ''mfa'', private.mfa(m.user_id));');
  n := replace(n, '''joins'', case when', '''sick'', case when m.role = ''owner'' then private.sick() end,
    ''joins'', case when');
  if n !~ 'private.gate' or n !~ '''gate''' or n !~ '''mfa''' or n !~ 'private.sick' or n ~ 'STABLE' then raise exception 'desk'; end if;
  drop function public.desk(); 
  execute n;
end $do$;

-- «حسابي»: الخطوة الثانية والأجهزة
create function public.guard() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); s uuid := private.sid(); m public.members;
begin
  select * into m from public.members where user_id = me and active and private.hot();
  if not found then raise exception 'denied'; end if;
  return jsonb_build_object('mfa', private.mfa(me), 'since', (select floor(extract(epoch from min(created_at))*1000) from auth.mfa_factors where user_id = me and status = 'verified'),
    'spares', (select count(*) from private.spares where u = me and used_at is null),
    'devices', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', private.gadget(x.user_agent), 'ip', host(x.ip), 'at', floor(extract(epoch from x.created_at)*1000), 'me', x.id = s,
        'seen', floor(extract(epoch from greatest(coalesce(l.seen, x.created_at), x.created_at))*1000), 'half', private.mfa(me) and x.aal::text <> 'aal2') order by (x.id = s) desc, greatest(coalesce(l.seen, x.created_at), x.created_at) desc),'[]')
      from (select * from auth.sessions where user_id = me and (not_after is null or not_after > now()) order by created_at desc limit 50) x left join private.logins l on l.sid = x.id))
    || case when m.role = 'owner' then jsonb_build_object('must', exists (select 1 from private.conf where k = 'mfa_team' and v = '1'),
      'bare', (select coalesce(jsonb_agg(coalesce(nullif(b.name,''), b.email) order by b.created_at),'[]') from public.members b where b.role = 'staff' and b.active and not private.mfa(b.user_id))) else '{}' end;
end $$;

-- يطلّع جهاز، أو كل الأجهزة عدا هذا. الجلسة تنمسح فالتوكن اللي بيده يبطل بنفس اللحظة، وإشعاراته هم
create function private.kick(u_ uuid, one uuid, keep uuid) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.push_subs where user_id = u_ and case when one is not null then sid = one else sid is distinct from keep end;
  delete from auth.sessions where user_id = u_ and case when one is not null then id = one else id is distinct from keep end;
  get diagnostics n = row_count;
  delete from private.logins l where l.u = u_ and not exists (select 1 from auth.sessions x where x.id = l.sid);
  return n;
end $$;
create function public.kick(one uuid default null) returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); n int;
begin
  if not private.hot() or not exists (select 1 from public.members where user_id = me and active) or one = private.sid() then raise exception 'denied'; end if;
  n := private.kick(me, one, private.sid());
  if n > 0 then perform private.log('me.kick', me::text, n::text); end if;
  return n;
end $$;
-- صاحب المول يطلّع موظف أو محل أو سائق من كل أجهزته: ضاع موبايله مثلاً
create function public.kick_mate(who uuid) returns int language plpgsql security definer set search_path = '' as $$
declare e text; n int;
begin
  if not private.is_owner() or who = (select auth.uid()) then raise exception 'denied'; end if;
  select email into e from public.members where user_id = who and role <> 'owner';
  if not found then raise exception 'denied'; end if;
  n := private.kick(who, null, null);
  perform private.log('team.kick', who::text, e);
  return n;
end $$;

-- 8 رموز احتياط جديدة. القديمة توگف. 50 بت لكل رمز
create function public.spare_make() returns text[] language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); a constant text := 'abcdefghjklmnpqrstuvwxyz23456789'; r text[] := '{}'; b bytea; c text; first boolean;
begin
  if not private.hot() or not private.aal2() or not private.mfa(me) or not exists (select 1 from public.members where user_id = me and active) then raise exception 'denied'; end if;
  if not public.srv_rate('spare', me::text, 10, 60) then raise exception 'many'; end if;
  select not exists (select 1 from private.spares where u = me) into first;
  delete from private.spares where u = me;
  for i in 1..8 loop
    b := sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())); c := '';
    for j in 0..9 loop c := c || substr(a, (get_byte(b, j) & 31) + 1, 1); end loop;
    insert into private.spares(u, h) values (me, private.hash(me::text || c));
    r := r || (substr(c,1,5) || '-' || substr(c,6));
  end loop;
  perform private.log(case when first then 'me.mfa' else 'me.spares' end, me::text);
  if first then perform private.tell(me, null, 'guard', 'me', 'اشتغل التحقق بخطوتين على حسابك', 'من هسه الدخول يحتاج كلمة السر وكود من موبايلك.'); end if;
  return r;
end $$;
-- الخطوة الثانية واجبة على الفريق. صاحب المول لازم يشغّلها على حسابه أول، حتى ما يقفل على نفسه
create function public.guard_must(on_ boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() or on_ is null then raise exception 'denied'; end if;
  if on_ and not (private.aal2() and private.mfa((select auth.uid()))) then raise exception 'mfa_first'; end if;
  insert into private.conf(k, v) values ('mfa_team', case when on_ then '1' else '0' end) on conflict (k) do update set v = excluded.v;
  perform private.log('guard.must', case when on_ then 'on' else 'off' end);
end $$;

-- للدوال على الخادم بس
create function public.srv_hot(u uuid, s uuid, lvl text) returns text language sql stable security definer set search_path = '' as $$
  select case when not exists (select 1 from auth.sessions x where x.id = s and x.user_id = u and (x.not_after is null or x.not_after > now())) then 'out'
    when private.mfa(u) and (lvl is distinct from 'aal2' or not private.alive(s, u)) then 'step' when private.owes(u) then 'enroll' else '' end $$;
create function public.srv_spare(u_ uuid, code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare c text := regexp_replace(lower(coalesce(code,'')), '[^a-z0-9]', '', 'g');
begin
  update private.spares set used_at = now() where u = u_ and h = private.hash(u_::text || c) and used_at is null;
  return found;
end $$;
-- بعد ما تنشال الخطوة الثانية من الخادم: الرموز تنمسح حتى الباب ما يحسبها طفّوها بالخفاء
create function public.srv_unguard(u_ uuid) returns void language sql security definer set search_path = '' as $$ delete from private.spares where u = u_ $$;
create function public.srv_kick(u_ uuid) returns int language sql security definer set search_path = '' as $$ select private.kick(u_, null, null) $$;
create function public.srv_mfa() returns uuid[] language sql stable security definer set search_path = '' as $$ select coalesce(array_agg(distinct user_id),'{}') from auth.mfa_factors where status = 'verified' $$;
create function public.srv_tell(u uuid, t text, b text) returns void language sql security definer set search_path = '' as $$ select private.tell(u, null, 'guard', 'me', t, b) $$;

-- الإشعار يروح للجهاز اللي جلسته بعدها حية بس: موبايل ضايع وانطرد ما يوصله اسم زبون
do $do$
declare d text; n text;
begin
  select pg_get_functiondef('public.srv_push(bigint,text)'::regprocedure) into d;
  n := replace(d, 'from public.push_subs p left join public.members m on m.user_id = p.user_id
      where case', 'from public.push_subs p left join public.members m on m.user_id = p.user_id
      where (m.user_id is null or private.alive(p.sid, p.user_id)) and case');
  if n = d then raise exception 'srv_push'; end if; execute n;
  select pg_get_functiondef('public.push_on(jsonb)'::regprocedure) into d;
  n := replace(replace(d, 'push_subs(user_id, endpoint, p256dh, auth) values (me, e, s->''keys''->>''p256dh'', s->''keys''->>''auth'')', 'push_subs(user_id, endpoint, p256dh, auth, sid) values (me, e, s->''keys''->>''p256dh'', s->''keys''->>''auth'', private.sid())'),
    'auth = excluded.auth, created_at', 'auth = excluded.auth, sid = excluded.sid, created_at');
  if n !~ 'sid = excluded.sid' or n !~ 'private.sid\(\)' then raise exception 'push_on'; end if; execute n;
end $do$;

/* ---------- مراقبة الأخطاء ---------- */
create table private.oops(id bigint generated always as identity primary key, fp text not null unique, src text not null check (src in ('site','panel','server','night')), msg text not null, page text not null default '', stack text not null default '', ua text not null default '', ver text not null default '',
  n int not null default 1, first timestamptz not null default now(), last timestamptz not null default now(), done_at timestamptz);
create index oops_last on private.oops(last desc);
revoke all on private.oops from public, anon, authenticated;
-- بلا بيانات شخصية: الإيميل، الأرقام الطويلة، وما بعد ? بالروابط تنمسح قبل الحفظ
create function private.scrub(t text, n int) returns text language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(t,''), '[\u0000-\u0009\u000b-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]', ' ', 'g'),
    '[^\s@/<>"''()]+@[^\s@/<>"''()]+\.[a-z]{2,}', '@', 'gi'), '(https?://[^\s?#)"'']+)[?#][^\s)"'']*', '\1', 'g'), 'ey[A-Za-z0-9_-]{15,}(\.[A-Za-z0-9_-]+)*', '(token)', 'g'), '[0-9٠-٩][0-9٠-٩ +-]{5,}[0-9٠-٩]', '#', 'g')), n) $$;
create function private.oops(src_ text, msg_ text, page_ text, stack_ text, ua_ text, ver_ text) returns boolean language plpgsql security definer set search_path = '' as $$
declare m text := private.scrub(msg_, 300); s text := private.scrub(stack_, 1500); p text := left(split_part(split_part(private.scrub(page_, 120),'?',1),'#',1), 120); f text; fresh boolean; told bigint; o uuid;
begin
  if m = '' then return false; end if;
  -- نفس الخطأ من ألف جهاز سطر واحد: النص بلا أرقام، وأول سطر من مكانه
  f := private.hash(src_ || regexp_replace(m, '[0-9]+', '#', 'g') || regexp_replace(split_part(s, E'\n', 1), '[0-9]+|[a-z0-9_.-]{8,}\.js', '#', 'g'));
  insert into private.oops(fp, src, msg, page, stack, ua, ver) values (f, src_, m, p, s, private.gadget(ua_), left(private.scrub(ver_, 20), 20))
    on conflict (fp) do update set n = private.oops.n + 1, last = now(), page = excluded.page, stack = excluded.stack, ua = excluded.ua, ver = excluded.ver, done_at = null
    returning (xmax = 0) into fresh;
  if fresh then
    delete from private.oops where id in (select id from private.oops order by last desc offset 300);
    -- تنبيه واحد كل 6 ساعات مهما صار، حتى محد يكدر يزعجه بيها
    insert into private.conf(k, v) values ('oops_told', extract(epoch from now())::bigint::text) on conflict (k) do update set v = excluded.v where private.conf.v::bigint < extract(epoch from now())::bigint - 21600;
    if found then for o in select user_id from public.members where role = 'owner' and active loop
      perform private.tell(o, null, 'guard', 'watch', 'خلل جديد ' || case src_ when 'site' then 'بالموقع' when 'panel' then 'باللوحة' when 'night' then 'بشغل الليل' else 'بالخادم' end, left(m, 150));
    end loop; end if;
  end if;
  return fresh;
end $$;
create function private.ip() returns text language sql stable set search_path = '' as $$ select coalesce(nullif(current_setting('request.headers', true),'')::jsonb->>'cf-connecting-ip','') $$;
create function public.oops(e jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(e) is distinct from 'object' or octet_length(e::text) > 6000 or coalesce(e->>'src','') not in ('site','panel') then return; end if;
  if not public.srv_rate('oops', coalesce(nullif(private.ip(),''),'?'), 20, 10) or not public.srv_rate('oops', '*', 1500, 1440) then return; end if;
  perform private.oops(e->>'src', e->>'msg', e->>'page', e->>'stack', nullif(current_setting('request.headers', true),'')::jsonb->>'user-agent', e->>'ver');
end $$;
create function public.srv_oops(what text, msg text, stack text default '') returns void language sql security definer set search_path = '' as $$ select private.oops('server', msg, what, stack, '', '') $$;

/* ---------- نسخة احتياطية كل ليلة ---------- */
-- كل الجداول بترتيب الربط، كاملة. برا: الإشعارات واشتراكات الأجهزة والمفاتيح السرية وبصمات كلمات السر (صاحبها ياخذ وحدة جديدة)
create function private.keep() returns text[] language sql immutable set search_path = '' as $$ select array['public.site','public.shops','public.products','public.members','public.customers','public.designs','public.favorites','public.orders','public.order_items','public.reviews','public.join_requests',
  'public.tickets','public.ticket_msgs','public.quotes','public.quote_shops','public.offers','public.quote_pics','public.coupons','public.coupon_uses','public.returns','public.return_pics','public.cuts','public.ledger','public.drills','public.campaigns','public.audit','private.visits'] $$;
create function private.snap() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t text; x jsonb; r jsonb := '{}'; c jsonb := '{}';
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'email', email, 'phone', to_jsonb(u)->>'phone', 'meta', to_jsonb(u)->'raw_user_meta_data', 'created_at', to_jsonb(u)->>'created_at')),'[]') into x from auth.users u;
  r := jsonb_build_object('auth.users', x); c := jsonb_build_object('auth.users', jsonb_array_length(x));
  foreach t in array private.keep() loop
    if to_regclass(t) is null then continue; end if;
    execute format('select coalesce(jsonb_agg(to_jsonb(x)),''[]'') from %s x', t::regclass) into x;
    r := r || jsonb_build_object(t, x); c := c || jsonb_build_object(t, jsonb_array_length(x));
  end loop;
  return jsonb_build_object('app', 'ziru-mall', 'v', 1, 'db', '017', 'at', now(), 'n', c, 'tables', r);
end $$;
create table private.backups(name text primary key, at timestamptz not null default now(), size bigint not null, rows_ int not null);
revoke all on private.backups from public, anon, authenticated;
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values ('backups','backups',false,209715200,array['application/gzip']) on conflict (id) do nothing;
-- صاحب المول ينزّلها بس. الكتابة والمسح من الخادم
create policy "backups see" on storage.objects for select to authenticated using (bucket_id = 'backups' and (select private.is_owner()));
create function private.call(fn text, b jsonb) returns boolean language plpgsql security definer set search_path = '' as $$
declare u text; k text;
begin
  select regexp_replace(c.v, '/push$', '/' || fn) into u from private.conf c where c.k = 'push_url'; select c.v into k from private.conf c where c.k = 'push_key';
  if coalesce(u,'') = '' or coalesce(k,'') = '' or not exists (select 1 from pg_catalog.pg_namespace where nspname = 'net') then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 60000)' using u, b, jsonb_build_object('content-type','application/json','x-push-key',k);
  return true;
end $$;
create function public.srv_snap(key text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then return null; end if;
  return private.snap();
end $$;
-- يتسجل بعد ما يرتفع الملف، ويرجّع القديم اللي لازم ينمسح: آخر 14 ليلة، وأول يوم من كل شهر لسنة
create function public.srv_snap_done(key text, name_ text, size_ bigint, n int) returns text[] language plpgsql security definer set search_path = '' as $$
declare old text[];
begin
  if key is null or key is distinct from (select v from private.conf where k = 'push_key') then return null; end if;
  insert into private.backups(name, size, rows_) values (name_, size_, n) on conflict (name) do update set at = now(), size = excluded.size, rows_ = excluded.rows_;
  with l as (select b.name, b.at, row_number() over (order by b.at desc) i, row_number() over (partition by date_trunc('month', b.at at time zone 'Asia/Baghdad') order by b.at) m from private.backups b),
  d as (delete from private.backups b using l where l.name = b.name and l.i > 14 and not (l.m = 1 and l.at > now() - interval '1 year') returning b.name)
  select coalesce(array_agg(d.name),'{}') into old from d;
  return old;
end $$;
-- التنزيل المباشر: نفس النسخة الكاملة، من القاعدة لجهاز صاحب المول بلا واسطة
create or replace function public.export_all() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  return private.snap();
end $$;

/* ---------- الزيارات: أرقام بس ---------- */
-- عدّاد باليوم. ماكو سطر لكل زائر، ولا عنوان شبكة، ولا معرّف
create table private.visits(day date not null, k text not null check (k in ('see','in','page','shop','item','from','on')), ref text not null default '', n int not null default 0, primary key(day, k, ref));
revoke all on private.visits from public, anon, authenticated;
create function public.visit(p text, r text default '', first boolean default false, src text default '', phone boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Baghdad')::date; w text := coalesce(nullif(private.ip(),''),'?'); s text; i text;
begin
  if coalesce(p,'') not in ('gate','home','market','stores','store','product','cart','checkout','orders','account','support','sector','quote','atelier','calculator','legal','studio') then return; end if;
  -- نفس الشبكة بيها ناس هواي، بس مو 200 صفحة بعشر دقايق
  if not public.srv_rate('visit', w, 200, 10) then return; end if;
  if p = 'product' then select coalesce(x.par, x.id), x.shop_id into i, s from public.products x where x.id = left(r, 60) and x.live; if not found then return; end if;
  elsif p = 'store' then select x.id into s from public.shops x where x.id = left(r, 60) and x.live; if not found then return; end if; end if;
  insert into private.visits(day, k, ref, n) select d, v.k, v.ref, 1 from (values ('see',''), ('page',p), ('shop',s), ('item',i), ('in', case when first then '' end),
      ('from', case when first then case when src in ('google','facebook','instagram','tiktok','whatsapp','telegram','snapchat','youtube','link') then src else 'direct' end end), ('on', case when first then case when phone then 'phone' else 'desk' end end)) v(k, ref) where v.ref is not null order by 1, 2, 3
    on conflict (day, k, ref) do update set n = private.visits.n + 1;
end $$;
create function public.visits(a date, b date, sid text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare all_ boolean := private.can('reports'); s text := sid; len int := b - a + 1; since date := (select min(day) from private.visits);
begin
  if not all_ then s := private.my_shop(); if s is null then raise exception 'denied'; end if; end if;
  if a is null or b is null or len not between 1 and 400 then raise exception 'bad'; end if;
  if s is not null then return jsonb_build_object('since', since,
    'days', (select jsonb_agg(jsonb_build_object('d', x::date, 'n', coalesce(v.n,0)) order by x) from generate_series(a::timestamp, b::timestamp, '1 day') x left join private.visits v on v.day = x::date and v.k = 'shop' and v.ref = s),
    'see', (select coalesce(sum(n),0) from private.visits where k = 'shop' and ref = s and day between a and b), 'was', (select coalesce(sum(n),0) from private.visits where k = 'shop' and ref = s and day between a - len and a - 1),
    'items', (select coalesce(jsonb_agg(z),'[]') from (select p.name k, sum(v.n)::int n from private.visits v join public.products p on p.id = v.ref where v.k = 'item' and p.shop_id = s and v.day between a and b group by p.id order by 2 desc, 1 limit 50) z)); end if;
  return jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('d', x::date, 'n', coalesce(i.n,0), 'p', coalesce(v.n,0)) order by x) from generate_series(a::timestamp, b::timestamp, '1 day') x left join private.visits i on i.day = x::date and i.k = 'in' left join private.visits v on v.day = x::date and v.k = 'see'),
    'in', (select coalesce(sum(n),0) from private.visits where k = 'in' and day between a and b), 'was', (select coalesce(sum(n),0) from private.visits where k = 'in' and day between a - len and a - 1),
    'see', (select coalesce(sum(n),0) from private.visits where k = 'see' and day between a and b),
    'since', since, 'buys', (select count(distinct (coalesce(o.data->'cust'->>'phone', o.id), (o.created_at at time zone 'Asia/Baghdad')::date)) from public.orders o where o.status <> 'cancel' and o.created_at >= greatest(a, since)::timestamp at time zone 'Asia/Baghdad' and o.created_at < (b + 1)::timestamp at time zone 'Asia/Baghdad'),
    'pages', (select coalesce(jsonb_agg(z),'[]') from (select ref k, sum(n)::int n from private.visits where k = 'page' and day between a and b group by ref order by 2 desc, 1) z),
    'from', (select coalesce(jsonb_agg(z),'[]') from (select ref k, sum(n)::int n from private.visits where k = 'from' and day between a and b group by ref order by 2 desc, 1) z),
    'on', (select coalesce(jsonb_object_agg(ref, n),'{}') from (select ref, sum(n)::int n from private.visits where k = 'on' and day between a and b group by ref) z),
    'shops', (select coalesce(jsonb_agg(z),'[]') from (select h.name k, sum(v.n)::int n from private.visits v join public.shops h on h.id = v.ref where v.k = 'shop' and v.day between a and b group by h.id order by 2 desc, 1 limit 50) z),
    'items', (select coalesce(jsonb_agg(z),'[]') from (select p.name k, sum(v.n)::int n from private.visits v join public.products p on p.id = v.ref where v.k = 'item' and v.day between a and b group by p.id order by 2 desc, 1 limit 50) z));
end $$;

/* ---------- صفحة المراقبة ---------- */
-- شنو يحتاج عينك: أخطاء مفتوحة بآخر أسبوع، وآخر نسخة عمرها فوگ يومين
create function private.sick() returns int language sql stable security definer set search_path = '' as $$
  select (select count(*) from private.oops where done_at is null and last > now() - interval '7 days')::int + case when (select max(at) from private.backups) < now() - interval '50 hours' then 1 else 0 end $$;
create function public.watch() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); cron_ jsonb := null;
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  if to_regclass('cron.job') is not null then
    execute $q$ select jsonb_build_object('on', coalesce(bool_or(j.active), false), 'last', (select floor(extract(epoch from max(d.start_time))*1000) from cron.job_run_details d join cron.job x on x.jobid = d.jobid where x.jobname = 'ziru-night' and d.status = 'succeeded')) from cron.job j where j.jobname = 'ziru-night' $q$ into cron_;
  end if;
  return jsonb_build_object(
    'oops', (select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'src',o.src,'msg',o.msg,'page',o.page,'stack',o.stack,'ua',o.ua,'ver',o.ver,'n',o.n,'first',floor(extract(epoch from o.first)*1000),'last',floor(extract(epoch from o.last)*1000),'done',o.done_at is not null) order by (o.done_at is not null), o.last desc),'[]') from (select * from private.oops order by (done_at is not null), last desc limit 100) o),
    'backups', (select coalesce(jsonb_agg(jsonb_build_object('name',b.name,'at',floor(extract(epoch from b.at)*1000),'size',b.size,'rows',b.rows_) order by b.at desc),'[]') from private.backups b),
    'mine', (select (did->>'backup')::numeric from public.members where user_id = me),
    'night', cron_, 'net', exists (select 1 from private.conf where k = 'push_url' and v <> ''),
    'db', pg_database_size(current_database()), 'files', (select coalesce(sum(coalesce((to_jsonb(s)->'metadata'->>'size')::bigint,0)),0) from storage.objects s), 'nfiles', (select count(*) from storage.objects),
    'mfa', private.mfa(me), 'bare', (select count(*) from public.members b where b.role = 'staff' and b.active and not private.mfa(b.user_id)));
end $$;
create function public.oops_done(one bigint default null) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'denied'; end if;
  update private.oops set done_at = now() where done_at is null and (one is null or id = one);
end $$;

/* ---------- شغل الليل: 3:30 بتوقيت بغداد ---------- */
create function private.nightly() returns void language plpgsql security definer set search_path = '' as $$
declare o uuid; last_ timestamptz; real_ boolean;
begin
  begin
    if not private.call('backup', '{"do":"night"}') then perform private.oops('night', 'النسخة الليلية ما عدها عنوان دالة أو مفتاح', 'nightly', '', '', ''); end if;
  exception when others then perform private.oops('night', 'طلب النسخة الليلية فشل: ' || sqlerrm, 'nightly', '', '', ''); end;
  begin
  perform private.sweep();
  -- جلسة لوحة محد استعملها 30 يوم تنسد
  delete from auth.sessions s using public.members m where m.user_id = s.user_id and greatest(s.created_at, coalesce((select l.seen from private.logins l where l.sid = s.id), s.created_at)) < now() - interval '30 days';
  delete from private.logins l where not exists (select 1 from auth.sessions x where x.id = l.sid);
  delete from public.push_subs p using public.members m where m.user_id = p.user_id and p.sid is not null and not exists (select 1 from auth.sessions x where x.id = p.sid);
  delete from private.devices where last < now() - interval '1 year';
  delete from private.oops where last < now() - interval '60 days';
  delete from private.visits where day < current_date - 800;
  if to_regclass('cron.job_run_details') is not null then execute 'delete from cron.job_run_details where end_time < now() - interval ''14 days'''; end if;
  select max(at) into last_ from private.backups;
  if last_ < now() - interval '50 hours' then perform private.oops('night', 'النسخة الاحتياطية ما انعملت من يومين أو أكثر', '/watch/', '', '', ''); end if;
  -- النسخة بالخادم نفسه. فاللي يحميها صدق نسخة عند صاحب المول: تذكير كل أسبوعين، من يصير أكو طلبات
  select exists (select 1 from public.orders) into real_;
  if real_ then for o in select user_id from public.members where role = 'owner' and active and coalesce((did->>'backup')::numeric, 0) < extract(epoch from now() - interval '14 days')*1000
      and not exists (select 1 from public.notifications n where n.user_id = members.user_id and n.kind = 'guard' and n.ref = 'backup' and n.created_at > now() - interval '14 days') loop
    perform private.tell(o, null, 'guard', 'backup', 'نزّل نسخة احتياطية لجهازك', 'آخر وحدة نزلتها صار إلها أكثر من أسبوعين. من صفحة «المراقبة».');
  end loop; end if;
  -- تنظيف فشل ما يوگف النسخة
  exception when others then perform private.oops('night', sqlerrm, 'nightly', '', '', ''); end;
end $$;
do $do$ begin
  if exists (select 1 from pg_catalog.pg_available_extensions where name = 'pg_cron') and coalesce(current_setting('cron.database_name', true), '') = current_database() then
    create extension if not exists pg_cron;
    perform cron.schedule('ziru-night', '30 0 * * *', 'select private.nightly()');
  end if;
end $do$;

/* ---------- الصلاحيات ---------- */
revoke all on function private.alive(uuid,uuid), private.sid(), private.aal2(), private.mfa(uuid), private.owes(uuid), private.hot(), private.my_perms(), private.cold(), private.gadget(text), private.gate(text), private.kick(uuid,uuid,uuid), private.scrub(text,int), private.oops(text,text,text,text,text,text), private.ip(), private.keep(), private.snap(), private.call(text,jsonb), private.sick(), private.nightly() from public, anon, authenticated;
grant execute on function private.my_perms(), private.cold() to anon, authenticated;
revoke all on function public.desk(text), public.guard(), public.kick(uuid), public.kick_mate(uuid), public.spare_make(), public.guard_must(boolean), public.srv_hot(uuid,uuid,text), public.srv_spare(uuid,text), public.srv_unguard(uuid), public.srv_kick(uuid), public.srv_mfa(), public.srv_tell(uuid,text,text), public.oops(jsonb), public.srv_oops(text,text,text),
  public.srv_snap(text), public.srv_snap_done(text,text,bigint,int), public.visit(text,text,boolean,text,boolean), public.visits(date,date,text), public.watch(), public.oops_done(bigint) from public, anon, authenticated;
grant execute on function public.desk(text), public.guard(), public.kick(uuid), public.kick_mate(uuid), public.spare_make(), public.guard_must(boolean), public.visits(date,date,text), public.watch(), public.oops_done(bigint) to authenticated;
grant execute on function public.oops(jsonb), public.visit(text,text,boolean,text,boolean) to anon, authenticated;
grant execute on function public.srv_hot(uuid,uuid,text), public.srv_spare(uuid,text), public.srv_unguard(uuid), public.srv_kick(uuid), public.srv_mfa(), public.srv_tell(uuid,text,text), public.srv_oops(text,text,text), public.srv_snap(text), public.srv_snap_done(text,text,bigint,int) to service_role;

-- قفل ثاني مثل باقي الجداول السرية: حتى لو انفتحت صلاحية بالغلط، ماكو سياسة تسمح
alter table private.devices enable row level security;
alter table private.logins enable row level security;
alter table private.spares enable row level security;
alter table private.oops enable row level security;
alter table private.backups enable row level security;
alter table private.visits enable row level security;
