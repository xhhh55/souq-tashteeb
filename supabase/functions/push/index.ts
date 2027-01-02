// إشعار للجهاز حتى واللوحة مسدودة: Web Push بالمعيار نفسه (RFC 8030 و8188 و8291 و8292)، بلا شركة وسيطة.
// القاعدة تنادي هذي الدالة بعد كل إشعار جديد، بمفتاح سري بينهم. والمتصفح ياخذ منها المفتاح العام بس
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const db = createClient(Deno.env.get('SUPABASE_URL')!, keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const sites = ['https://xhhh55.github.io', 'http://localhost:8794', ...(Deno.env.get('SITE_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean)];
const cors = (req: Request): Record<string, string> => {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': sites.includes(o) ? o : sites[0]!,
    Vary: 'Origin',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST',
  };
};
const must = <T>(r: { data: T; error: unknown }): T => {
  if (r.error) throw r.error;
  return r.data;
};

// الخطأ اللي ما حسبناه يطلع بصفحة المراقبة، مو بس بسجل الخادم
const oops = async (e: unknown): Promise<void> => {
  console.error(e);
  const x = e as { message?: string; stack?: string };
  await db.rpc('srv_oops', { what: 'push', msg: String(x?.message ?? e), stack: String(x?.stack ?? '') }).then(
    () => 0,
    () => 0,
  );
};

const enc = new TextEncoder();
const b64 = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const raw = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const cat = (...l: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0));
  let i = 0;
  for (const x of l) {
    o.set(x, i);
    i += x.length;
  }
  return o;
};

/** مفتاح الموقع: يتولد أول مرة وينحفظ بالقاعدة، وبعدها ثابت. الخاص ما يطلع من الخادم */
let vapid: Promise<{ pub: string; key: CryptoKey }> | null = null;
async function load(): Promise<{ pub: string; key: CryptoKey }> {
  const conf = async (key: string, val: string | null = null): Promise<string | null> => must(await db.rpc('srv_conf', { key, val })) as string | null;
  let jwk = await conf('vapid_key');
  if (!jwk) {
    const p = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    // إذا نسختين اشتغلت سوية، الأولى تفوز والثانية تاخذ مفتاحها
    jwk = (await conf('vapid_key', JSON.stringify(await crypto.subtle.exportKey('jwk', p.privateKey))))!;
  }
  const j = JSON.parse(jwk) as JsonWebKey;
  const pub = b64(cat(new Uint8Array([4]), raw(j.x!), raw(j.y!)));
  return { pub, key: await crypto.subtle.importKey('jwk', { ...j, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']) };
}
const site = (): Promise<{ pub: string; key: CryptoKey }> => (vapid ??= load().catch((e) => ((vapid = null), Promise.reject(e))));

async function token(endpoint: string): Promise<string> {
  const { pub, key } = await site();
  const p = (v: unknown): string => b64(enc.encode(JSON.stringify(v)));
  const h = `${p({ typ: 'JWT', alg: 'ES256' })}.${p({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: `${sites[0]}/souq-hosh/` })}`;
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h)));
  return `vapid t=${h}.${b64(sig)}, k=${pub}`;
}
async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, n: number): Promise<Uint8Array<ArrayBuffer>> {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
/** النص ينقفل بمفتاح الجهاز نفسه، فشركة المتصفح توصله وما تقراه */
async function seal(text: string, p256dh: string, auth: string): Promise<Uint8Array<ArrayBuffer>> {
  const to = raw(p256dh);
  const mine = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const me = new Uint8Array(await crypto.subtle.exportKey('raw', mine.publicKey));
  const them = await crypto.subtle.importKey('raw', to, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: them }, mine.privateKey, 256));
  const ikm = await hkdf(raw(auth), shared, cat(enc.encode('WebPush: info\0'), to, me), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(enc.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, me.length]), me, box);
}

interface Note {
  kind: string;
  ref: string;
  title: string;
  body: string;
  subs: { id: number; endpoint: string; p256dh: string; auth: string }[];
}
async function note(id: number, key: string): Promise<{ ok: number; gone: number }> {
  const n = must(await db.rpc('srv_push', { nid: id, key })) as Note | null;
  if (!n) throw new Error('denied');
  return send(n, id, 'high');
}
/** إشعار عروض: دفعة أجهزة كل مرة، والقاعدة تنادي على الدفعة الجاية */
async function news(id: number, key: string): Promise<{ ok: number; gone: number }> {
  const n = must(await db.rpc('srv_news', { cid: id, key })) as Note | null;
  if (!n) throw new Error('denied');
  const r = await send(n, id, 'normal');
  must(await db.rpc('srv_news_done', { cid: id, key, good: r.ok, dead: r.gone }));
  return r;
}
async function send(n: Note, id: number, urgency: 'high' | 'normal'): Promise<{ ok: number; gone: number }> {
  const text = JSON.stringify({ id, kind: n.kind, ref: n.ref, title: n.title, body: n.body });
  const dead: number[] = [];
  let ok = 0;
  await Promise.all(
    n.subs.map(async (s) => {
      try {
        const r = await fetch(s.endpoint, {
          method: 'POST',
          headers: { authorization: await token(s.endpoint), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency },
          body: await seal(text, s.p256dh, s.auth),
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
        });
        await r.body?.cancel();
        if (r.ok) ok++;
        else if (r.status === 404 || r.status === 410) dead.push(s.id);
        else console.error('push', r.status, new URL(s.endpoint).host);
      } catch (e) {
        console.error('push', new URL(s.endpoint).host, String(e));
      }
    }),
  );
  if (dead.length) must(await db.rpc('srv_push_dead', { ids: dead }));
  return { ok, gone: dead.length };
}

Deno.serve(async (req) => {
  const h = cors(req);
  const out = (v: unknown, status = 200): Response => Response.json(v, { headers: h, status });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: h });
  if (req.method !== 'POST') return out({ error: 'bad' }, 405);
  try {
    const t = await req.text();
    const b = t.length < 1000 ? (JSON.parse(t) as Record<string, unknown>) : {};
    if (b.do === 'key') return out({ key: (await site()).pub });
    if (b.do === 'note' && Number.isSafeInteger(b.id)) return out(await note(b.id as number, req.headers.get('x-push-key') ?? ''));
    if (b.do === 'news' && Number.isSafeInteger(b.id)) return out(await news(b.id as number, req.headers.get('x-push-key') ?? ''));
    return out({ error: 'bad' }, 400);
  } catch (e) {
    if (e instanceof Error && e.message === 'denied') return out({ error: 'denied' }, 403);
    await oops(e);
    return out({ error: 'server' }, 500);
  }
});
