// حسابات اللوحة: صاحب السوق يفتح حسابه برمز لمرة وحدة، ويسوي حسابات المحلات والفريق والسواق
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const db = createClient(Deno.env.get('SUPABASE_URL')!, keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
// المواقع المسموح لها تنادي الدالة. موقع جديد: أضفه بمتغير SITE_ORIGINS مفصول بفاصلة
const sites = ['https://xhhh55.github.io', 'http://localhost:8794', ...(Deno.env.get('SITE_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)];
const cors = (req: Request) => { const o = req.headers.get('origin') ?? ''; return { 'Access-Control-Allow-Origin': sites.includes(o) ? o : sites[0], 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST' }; };
const ipOf = (req: Request) => req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
const rate = async (what: string, who: string, lim: number, mins: number) => { if (!must(await db.rpc('srv_rate', { what, who, lim, mins }))) throw new E('many'); };
const body = async (req: Request) => { const t = await req.text(); if (t.length > 4000) throw new E('bad'); try { const b = JSON.parse(t); if (b && typeof b === 'object' && !Array.isArray(b)) return b as Record<string, unknown>; } catch { /* تحت */ } throw new E('bad'); };
class E extends Error {}
// الخطأ اللي ما حسبناه يطلع بصفحة المراقبة، مو بس بسجل الخادم
const oops = async (e: unknown) => { console.error(e); const x = e as { message?: string; stack?: string }; await db.rpc('srv_oops', { what: 'accounts', msg: String(x?.message ?? e), stack: String(x?.stack ?? '') }).then(() => 0, () => 0); };
function must<T>(r: { data: T; error: null } | { data: unknown; error: object }): T { if (r.error) throw r.error; return r.data as T; }
const mail = (v: unknown) => { const m = String(v ?? '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) || m.length > 80) throw new E('email'); return m; };
const newPass = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(12)); return [...b].map((x, i) => (i && i % 4 === 0 ? '-' : '') + a[x % a.length]).join(''); };

async function claim(b: Record<string, unknown>) {
  const code = String(b.code ?? ''), password = String(b.password ?? ''), email = mail(b.email);
  if (password.length < 8 || password.length > 72) throw new E('password');
  if (!must(await db.rpc('srv_setup_ok', { code }))) throw new E('code');
  if (code.startsWith('reset-')) return await renew(code, email, password);
  const r = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (r.error) throw new E(r.error.code === 'email_exists' ? 'exists' : 'password');
  const id = r.data.user!.id, u = await db.rpc('srv_setup_use', { code, uid: id, mail: email });
  if (u.error || !u.data) { await db.auth.admin.deleteUser(id); throw new E('code'); }
  return { ok: true };
}
// صاحب السوق نسى كلمة السر: رمز reset- يبدّلها لحساب صاحب سوق موجود بس، وما يفتح حساب جديد أبداً
async function renew(code: string, email: string, password: string) {
  const id = must(await db.rpc('srv_user', { mail: email })) as string | null;
  const m = id ? must(await db.from('members').select('user_id').eq('user_id', id).eq('role', 'owner').eq('active', true).maybeSingle()) : null;
  if (!id || !m) throw new E('who');
  const r = await db.auth.admin.updateUserById(id, { password });
  if (r.error) throw new E('password');
  if (!must(await db.rpc('srv_setup_use', { code, uid: id, mail: email }))) throw new E('code');
  // اللي يحتاج هذا الرابط يمكن ضاع موبايله هم: الخطوة الثانية تنشال، وكل جهاز قديم يطلع
  await unguard(id);
  must(await db.rpc('srv_kick', { u_: id }));
  await log({ id, role: 'owner', perms: [] }, 'me.reset', id);
  return { ok: true };
}
type Me = { id: string; role: string; perms: string[] };
// خادم الدخول يتأكد من التوقيع والجلسة أول، وبعدها نقرا منه درجة الجلسة
async function who(req: Request): Promise<Me & { sid: string; aal: string }> {
  const t = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''), { data } = await db.auth.getUser(t);
  if (!data?.user) throw new E('denied');
  const c = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')), (x) => x.charCodeAt(0)))) as { session_id?: string; aal?: string };
  const m = must(await db.from('members').select('role,perms,active').eq('user_id', data.user.id).maybeSingle()) as { role: string; perms: string[]; active: boolean } | null;
  if (!m?.active || !c.session_id) throw new E('denied');
  return { id: data.user.id, role: m.role, perms: m.perms, sid: c.session_id, aal: c.aal ?? 'aal1' };
}
async function caller(req: Request): Promise<Me> {
  const m = await who(req);
  if (m.role !== 'owner' && m.role !== 'staff') throw new E('denied');
  // نفس باب القاعدة: كلمة السر وحدها ما تكفي إذا الحساب عليه خطوة ثانية
  const g = must(await db.rpc('srv_hot', { u: m.id, s: m.sid, lvl: m.aal })) as string;
  if (g) throw new E(g);
  return m;
}
// يشيل الخطوة الثانية من حساب: رموزها وتطبيقها
async function unguard(id: string) {
  const { factors } = must(await db.auth.admin.mfa.listFactors({ userId: id }));
  for (const f of factors) must(await db.auth.admin.mfa.deleteFactor({ id: f.id, userId: id }));
  must(await db.rpc('srv_unguard', { u_: id }));
  return factors.length > 0;
}
// ضاع موبايله وعنده رمز احتياط: الرمز يشتغل مرة وحدة، ويطفي الخطوة الثانية حتى يشغّلها على موبايله الجديد
async function spare(req: Request, b: Record<string, unknown>) {
  const m = await who(req);
  await rate('spare', m.id, 6, 60);
  if (!must(await db.rpc('srv_spare', { u_: m.id, code: String(b.code ?? '').slice(0, 40) }))) throw new E('spare');
  await unguard(m.id);
  await log(m, 'me.spare', m.id);
  must(await db.rpc('srv_tell', { u: m.id, t: 'انفتح حسابك برمز احتياط', b: 'التحقق بخطوتين انطفى. شغّله من جديد من «حسابي». إذا مو إنت، غيّر كلمة السر هسه.' }));
  return { ok: true };
}
// صاحب المول يفتح لعضو ضاع موبايله وضاعت رموزه. العضو يطلع من كل الأجهزة ويدخل بكلمة السر
async function unlock(b: Record<string, unknown>, me: Me) {
  const m = await person(b.id, me);
  if (!(await unguard(m.user_id))) throw new E('nomfa');
  must(await db.rpc('srv_kick', { u_: m.user_id }));
  await log(me, 'team.unlock', m.user_id, m.email);
  must(await db.rpc('srv_tell', { u: m.user_id, t: 'الإدارة طفت التحقق بخطوتين على حسابك', b: 'شغّله من جديد على موبايلك من «حسابي».' }));
  return { ok: true };
}
const owner = (me: Me) => { if (me.role !== 'owner') throw new E('denied'); };
const log = async (me: Me, act: string, ref: string, info = '') => {
  const m = must(await db.from('members').select('name,email').eq('user_id', me.id).maybeSingle()) as { name: string; email: string } | null;
  must(await db.from('audit').insert({ actor: me.id, who: m?.name || m?.email || '', act, ref, info: info.slice(0, 200) }));
};
const PERMS = ['orders', 'catalog', 'site', 'support', 'reports'];
const clean = (v: unknown, n: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, n);
const phoneOf = (v: unknown) => { const p = String(v ?? '').replace(/\D/g, ''); if (p && !/^07\d{9}$/.test(p)) throw new E('phone'); return p; };
const permsOf = (v: unknown) => { const l = Array.isArray(v) ? [...new Set(v.map(String))] : []; if (l.some((x) => !PERMS.includes(x))) throw new E('bad'); return l; };
type Row = { user_id: string; role: string; email: string; shop_id: string | null };
// عضو بالفريق أو سائق. صاحب السوق ما ينلمس من هنا، ومحد يغيّر حسابه هو
async function person(id: unknown, me: Me): Promise<Row> {
  if (!/^[0-9a-f-]{36}$/.test(String(id))) throw new E('bad');
  const m = must(await db.from('members').select('user_id,role,email,shop_id').eq('user_id', String(id)).maybeSingle()) as Row | null;
  if (!m || m.role === 'owner' || m.user_id === me.id) throw new E('denied');
  return m;
}
async function list() {
  const l = must(await db.from('members').select('user_id,role,shop_id,email,name,phone,perms,active,created_at').order('created_at')) as Record<string, unknown>[];
  const seen = new Map<string, string | null>();
  for (let page = 1; page < 20; page++) {
    const { users } = must(await db.auth.admin.listUsers({ page, perPage: 500 }));
    for (const u of users) seen.set(u.id, u.last_sign_in_at ?? null);
    if (users.length < 500) break;
  }
  const on = new Set(must(await db.rpc('srv_mfa')) as string[]);
  return { team: l.map((m) => ({ ...m, seen: seen.get(m.user_id as string) ?? null, mfa: on.has(m.user_id as string) })) };
}
async function add(b: Record<string, unknown>, me: Me) {
  const role = b.role === 'driver' ? 'driver' : b.role === 'staff' ? 'staff' : '', email = mail(b.email), name = clean(b.name, 40), phone = phoneOf(b.phone), perms = role === 'staff' ? permsOf(b.perms) : [];
  if (!role) throw new E('bad');
  if (name.length < 2) throw new E('name');
  if (role === 'driver' && !phone) throw new E('phone');
  if (role === 'staff' && !perms.length) throw new E('perms');
  if (must(await db.rpc('srv_user', { mail: email }))) throw new E('used');
  const password = newPass(), r = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (r.error) throw new E(r.error.code === 'email_exists' ? 'used' : 'server');
  const id = r.data.user!.id, m = await db.from('members').insert({ user_id: id, role, email, name, phone, perms });
  if (m.error) { await db.auth.admin.deleteUser(id); throw m.error; }
  await log(me, 'team.add', id, `${name} (${role})`);
  return { ok: true, id, password };
}
async function edit(b: Record<string, unknown>, me: Me) {
  const m = await person(b.id, me), v: Record<string, unknown> = {};
  if ('name' in b) { v.name = clean(b.name, 40); if ((v.name as string).length < 2) throw new E('name'); }
  if ('phone' in b) { v.phone = phoneOf(b.phone); if (m.role === 'driver' && !v.phone) throw new E('phone'); }
  if ('perms' in b && m.role === 'staff') { v.perms = permsOf(b.perms); if (!(v.perms as string[]).length) throw new E('perms'); }
  if ('active' in b) v.active = b.active === true;
  if (Object.keys(v).length) must(await db.from('members').update(v).eq('user_id', m.user_id));
  // الموقوف تنسد جلساته، وصلاحيته تنرفض بالقاعدة بنفس اللحظة
  if ('active' in b) must(await db.auth.admin.updateUserById(m.user_id, { ban_duration: b.active === true ? 'none' : '876000h' }));
  if (b.active === false) must(await db.rpc('srv_kick', { u_: m.user_id }));
  await log(me, 'team.edit', m.user_id, `${m.email} ${Object.keys(v).join(',')}`);
  return { ok: true };
}
async function reset(b: Record<string, unknown>, me: Me) {
  const m = await person(b.id, me), password = newPass();
  must(await db.auth.admin.updateUserById(m.user_id, { password }));
  must(await db.rpc('srv_kick', { u_: m.user_id }));
  await log(me, 'team.reset', m.user_id, m.email);
  return { ok: true, password };
}
async function remove(b: Record<string, unknown>, me: Me) {
  const m = await person(b.id, me);
  if (m.role === 'driver') {
    const n = must(await db.from('orders').select('id').eq('driver', m.user_id).or('status.in.(new,ok,prep,ship),and(cash.gt.0,settled_at.is.null)').limit(1)) as unknown[];
    if (n.length) throw new E('busy');
  }
  must(await db.auth.admin.deleteUser(m.user_id));
  await log(me, 'team.remove', m.user_id, m.email);
  return { ok: true };
}
// يربط إيميل بمحل ويرجّع كلمة السر مرة وحدة. إيميل فارغ يفصل المحل
async function link(b: Record<string, unknown>) {
  const shop = String(b.shop ?? ''), m = b.email ? mail(b.email) : '';
  if (!must(await db.from('shops').select('id').eq('id', shop).maybeSingle())) throw new E('shop');
  const old = must(await db.from('members').select('user_id,email').eq('shop_id', shop).maybeSingle()) as { user_id: string; email: string } | null;
  if (old && old.email === m) {
    if (!b.reset) return { ok: true };
    const password = newPass(); must(await db.auth.admin.updateUserById(old.user_id, { password })); must(await db.rpc('srv_kick', { u_: old.user_id }));
    return { ok: true, password };
  }
  let id = m ? must(await db.rpc('srv_user', { mail: m })) as string | null : null;
  if (id && must(await db.from('members').select('user_id').eq('user_id', id).maybeSingle())) throw new E('used');
  if (old) must(await db.auth.admin.deleteUser(old.user_id));
  if (!m) return { ok: true };
  const password = newPass();
  if (id) must(await db.auth.admin.updateUserById(id, { password, email_confirm: true }));
  else id = must(await db.auth.admin.createUser({ email: m, password, email_confirm: true })).user!.id;
  must(await db.from('members').insert({ user_id: id, role: 'vendor', shop_id: shop, email: m }));
  return { ok: true, password };
}
// يحذف المحل وحسابه وصوره. إذا عنده طلبات مفتوحة ما ينحذف
async function drop(b: Record<string, unknown>) {
  const shop = String(b.shop ?? '');
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(shop)) throw new E('shop');
  const r = await db.rpc('srv_drop_shop', { sid: shop });
  if (r.error) throw r.error.message === 'open' ? new E('open') : r.error;
  if (r.data) must(await db.auth.admin.deleteUser(r.data as string));
  const box = db.storage.from('media'), l = must(await box.list('shops/' + shop, { limit: 1000 })) ?? [];
  // مادة مربوطة بمحل ثاني تستعمل نفس الصورة: هذي الصورة تبقى
  const free = l.length ? (must(await db.rpc('srv_free_media', { paths: l.map((f) => `shops/${shop}/${f.name}`) })) as string[]) : [];
  if (free.length) must(await box.remove(free));
  return { ok: true };
}
Deno.serve(async (req) => {
  const h = cors(req), origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const out = (v: unknown, status = 200) => Response.json(v, { headers: h, status });
  if (req.method !== 'POST') return out({ error: 'bad' }, 405);
  if (origin && !sites.includes(origin)) return out({ error: 'denied' }, 403);
  try {
    const b = await body(req);
    if (b.do === 'claim') await rate('claim', ipOf(req), 8, 60);
    if (b.do === 'claim') return out(await claim(b));
    await rate('acc', ipOf(req), 60, 60);
    if (b.do === 'spare') return out(await spare(req, b));
    const me = await caller(req);
    if (b.do === 'link') {
      if (me.role !== 'owner' && !me.perms.includes('catalog')) throw new E('denied');
      const r = await link(b);
      await log(me, b.email ? 'shop.account' : 'shop.unlink', String(b.shop), String(b.email ?? ''));
      return out(r);
    }
    owner(me);
    if (b.do === 'drop') { const r = await drop(b); await log(me, 'shop.drop', String(b.shop)); return out(r); }
    if (b.do === 'team') return out(await list());
    if (b.do === 'add') return out(await add(b, me));
    if (b.do === 'edit') return out(await edit(b, me));
    if (b.do === 'reset') return out(await reset(b, me));
    if (b.do === 'unlock') return out(await unlock(b, me));
    if (b.do === 'remove') return out(await remove(b, me));
    throw new E('bad');
  } catch (e) {
    if (!(e instanceof E)) await oops(e);
    return out({ error: e instanceof E ? e.message : 'server' });
  }
});
