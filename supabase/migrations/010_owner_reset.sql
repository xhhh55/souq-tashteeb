-- صاحب السوق نسى كلمة السر: رمز reset- لمرة وحدة يبدّلها لحسابه الموجود. حرگ الرمز ما يضيف عضو ثاني ولا يغيّر دور أحد
create or replace function public.srv_setup_use(code text, uid uuid, mail text) returns boolean language plpgsql security definer set search_path = ''
as $$ begin
  delete from private.setup where code_hash = private.hash(code) and expires_at > now();
  if not found then return false; end if;
  insert into public.members(user_id, role, email) values (uid, 'owner', mail) on conflict (user_id) do nothing;
  return true;
end $$;
revoke all on function public.srv_setup_use(text,uuid,text) from public, anon, authenticated;
grant execute on function public.srv_setup_use(text,uuid,text) to service_role;
