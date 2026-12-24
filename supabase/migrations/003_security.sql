-- حد محاولات عام لدوال الخادم: يرجّع true إذا بعده ضمن الحد
create function public.srv_rate(what text, who text, lim int, mins int) returns boolean language plpgsql security definer set search_path = ''
as $$
declare key text := 'r'||left(what,20)||private.hash(coalesce(who,''));
begin
  perform pg_advisory_xact_lock(hashtext(key));
  if (select count(*) from private.hits where k = key and at > now() - make_interval(mins => mins)) >= lim then return false; end if;
  insert into private.hits(k) values (key);
  return true;
end $$;
revoke all on function public.srv_rate(text,text,int,int) from public, anon, authenticated;
grant execute on function public.srv_rate(text,text,int,int) to service_role;
-- أي جدول أو دالة جديدة تبدي مقفولة، وتنفتح بأمر صريح
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
