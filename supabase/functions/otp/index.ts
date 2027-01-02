// دخول الزبون: يرسل كود لرقمه عبر OTPIQ (واتساب، وإذا ما وصل رسالة)، ويفتح حسابه إذا الكود صح
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const secret = keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false, autoRefreshToken: false } });
// المواقع المسموح لها تنادي الدالة. موقع جديد: أضفه بمتغير SITE_ORIGINS مفصول بفاصلة
const sites = ['https://xhhh55.github.io', 'http://localhost:8794', ...(Deno.env.get('SITE_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)];
const cors = (req: Request) => { const o = req.headers.get('origin') ?? ''; return { 'Access-Control-Allow-Origin': sites.includes(o) ? o : sites[0], 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST' }; };
const ipOf = (req: Request) => req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
const rate = async (what: string, who: string, lim: number, mins: number) => { if (!must(await db.rpc('srv_rate', { what, who, lim, mins }))) throw new E('many'); };
const body = async (req: Request) => { const t = await req.text(); if (t.length > 4000) throw new E('bad'); try { const b = JSON.parse(t); if (b && typeof b === 'object' && !Array.isArray(b)) return b as Record<string, unknown>; } catch { /* تحت */ } throw new E('bad'); };
class E extends Error {}
// الخطأ اللي ما حسبناه يطلع بصفحة المراقبة، مو بس بسجل الخادم
const oops = async (e: unknown) => { console.error(e); const x = e as { message?: string; stack?: string }; await db.rpc('srv_oops', { what: 'otp', msg: String(x?.message ?? e), stack: String(x?.stack ?? '') }).then(() => 0, () => 0); };
function must<T>(r: { data: T; error: null } | { data: unknown; error: object }): T { if (r.error) throw r.error; return r.data as T; }
const phone = (v: unknown) => { const p = String(v ?? ''); if (!/^07\d{9}$/.test(p)) throw new E('phone'); return p; };
// البصمة مربوطة بالرقم وبمفتاح الخادم، فما تنفك من القاعدة وحدها
async function hash(p: string, code: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(p + ':' + code)))].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function send(b: Record<string, unknown>, ip: string) {
  const p = phone(b.phone), key = Deno.env.get('OTPIQ_KEY');
  if (!key) throw new E('nosms');
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const r = must(await db.rpc('srv_otp_new', { ph: p, h: await hash(p, code), ip }));
  if (r !== 'ok') throw new E(String(r));
  const f = await fetch('https://api.otpiq.com/api/sms', {
    method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ phoneNumber: '964' + p.slice(1), smsType: 'verification', provider: Deno.env.get('OTPIQ_PROVIDER') ?? 'whatsapp-sms', verificationCode: code }),
  }).catch((e) => { console.error('otpiq', e.name); return null; });
  if (!f?.ok) { console.error('otpiq status', f?.status, (await f?.text())?.replaceAll(code, '******').slice(0, 300)); await db.rpc('srv_otp_drop', { ph: p }); await oops(new Error(`كود الدخول ما انرسل للزبون. شركة الرسائل ردت: ${f?.status ?? 'ما ردت'}`)); throw new E('send'); }
  await f.body?.cancel();
  return { ok: true };
}
async function verify(b: Record<string, unknown>) {
  const p = phone(b.phone), code = String(b.code ?? '');
  if (!/^\d{6}$/.test(code)) throw new E('code');
  const r = must(await db.rpc('srv_otp_check', { ph: p, h: await hash(p, code) }));
  if (r !== 'ok') throw new E(String(r));
  const c = must(await db.from('customers').select('user_id').eq('phone', p).maybeSingle()) as { user_id: string } | null;
  let mail: string;
  if (c) mail = must(await db.auth.admin.getUserById(c.user_id)).user!.email!;
  else {
    // الإيميل داخلي وعشوائي: ما يوصله شي وما ينعرف من الرقم
    mail = `c-${crypto.randomUUID()}@customers.souq-tashteeb.invalid`;
    const u = must(await db.auth.admin.createUser({ email: mail, email_confirm: true })).user!;
    const ins = await db.from('customers').insert({ user_id: u.id, phone: p });
    if (ins.error) { await db.auth.admin.deleteUser(u.id); throw ins.error; }
  }
  const l = must(await db.auth.admin.generateLink({ type: 'magiclink', email: mail }));
  return { ok: true, token: l.properties!.hashed_token, isNew: !c };
}
// الزبون يحذف حسابه: بياناته تنمسح، والطلبات تبقى عند المحل بلا ربط
async function drop(req: Request) {
  const t = (req.headers.get('authorization') ?? '').replace(/^Bearer /i, ''), { data } = await db.auth.getUser(t);
  if (!data?.user || !must(await db.from('customers').select('user_id').eq('user_id', data.user.id).maybeSingle())) throw new E('denied');
  // صور غرفه أول، لأن حذف الحساب ما يمسح الملفات
  const id = data.user.id, box = db.storage.from('rooms'), dirs = must(await box.list(id, { limit: 1000 })) ?? [];
  if (dirs.length) must(await box.remove(dirs.flatMap((d) => [`${id}/${d.name}/photo`, `${id}/${d.name}/mask`])));
  must(await db.auth.admin.deleteUser(id));
  return { ok: true };
}
Deno.serve(async (req) => {
  const h = cors(req), origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  const out = (v: unknown, status = 200) => Response.json(v, { headers: h, status });
  if (req.method !== 'POST') return out({ error: 'bad' }, 405);
  if (origin && !sites.includes(origin)) return out({ error: 'denied' }, 403);
  try {
    const b = await body(req), ip = ipOf(req);
    if (b.do === 'ready') return out({ sms: !!Deno.env.get('OTPIQ_KEY') });
    if (b.do === 'send') return out(await send(b, ip));
    if (b.do === 'verify') await rate('verify', ip, 30, 60);
    if (b.do === 'verify') return out(await verify(b));
    if (b.do === 'drop') return out(await drop(req));
    throw new E('bad');
  } catch (e) {
    if (!(e instanceof E)) await oops(e);
    return out({ error: e instanceof E ? e.message : 'server' });
  }
});
