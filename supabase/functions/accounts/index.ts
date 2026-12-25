// حسابات السوق: صاحب السوق يفتح حسابه برمز لمرة وحدة، ويسوي حسابات المحلات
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
const must = <T>(r: { data: T; error: unknown }) => { if (r.error) throw r.error; return r.data; };
const mail = (v: unknown) => { const m = String(v ?? '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) || m.length > 80) throw new E('email'); return m; };
const newPass = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(12)); return [...b].map((x, i) => (i && i % 4 === 0 ? '-' : '') + a[x % a.length]).join(''); };

async function claim(b: Record<string, unknown>) {
  const code = String(b.code ?? ''), password = String(b.password ?? ''), email = mail(b.email);
  if (password.length < 8 || password.length > 72) throw new E('password');
  if (!must(await db.rpc('srv_setup_ok', { code }))) throw new E('code');
  const r = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (r.error) throw new E(r.error.code === 'email_exists' ? 'exists' : 'password');
  const id = r.data.user!.id, u = await db.rpc('srv_setup_use', { code, uid: id, mail: email });
  if (u.error || !u.data) { await db.auth.admin.deleteUser(id); throw new E('code'); }
  return { ok: true };
}
async function caller(req: Request) {
  const t = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''), { data } = await db.auth.getUser(t);
  if (!data?.user) throw new E('denied');
  const m = must(await db.from('members').select('role').eq('user_id', data.user.id).maybeSingle());
  if ((m as { role?: string } | null)?.role !== 'owner') throw new E('denied');
}
// يربط إيميل بمحل ويرجّع كلمة السر مرة وحدة. إيميل فارغ يفصل المحل
async function link(b: Record<string, unknown>) {
  const shop = String(b.shop ?? ''), m = b.email ? mail(b.email) : '';
  if (!must(await db.from('shops').select('id').eq('id', shop).maybeSingle())) throw new E('shop');
  const old = must(await db.from('members').select('user_id,email').eq('shop_id', shop).maybeSingle()) as { user_id: string; email: string } | null;
  if (old && old.email === m) {
    if (!b.reset) return { ok: true };
    const password = newPass(); must(await db.auth.admin.updateUserById(old.user_id, { password }));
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
  if (l.length) must(await box.remove(l.map((f) => `shops/${shop}/${f.name}`)));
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
    await caller(req);
    if (b.do === 'link') return out(await link(b));
    if (b.do === 'drop') return out(await drop(b));
    throw new E('bad');
  } catch (e) {
    if (!(e instanceof E)) console.error(e);
    return out({ error: e instanceof E ? e.message : 'server' });
  }
});
