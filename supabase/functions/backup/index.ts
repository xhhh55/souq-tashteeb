// نسخة احتياطية كل ليلة: القاعدة تنادي هذي الدالة بمفتاحها السري، وهي تضغط النسخة وتحفظها بمخزن خاص منفصل عن القاعدة
// الاسترجاع: db/restore.py
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const db = createClient(Deno.env.get('SUPABASE_URL')!, keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
const must = <T>(r: { data: T; error: unknown }): T => {
  if (r.error) throw r.error;
  return r.data;
};
const out = (v: unknown, status = 200): Response => Response.json(v, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

interface Snap {
  at: string;
  n: Record<string, number>;
}
async function night(key: string): Promise<{ name: string; size: number; rows: number } | null> {
  const s = must(await db.rpc('srv_snap', { key })) as Snap | null;
  if (!s) return null;
  // النوع لازم ينكتب بالملف نفسه: المكتبة تتجاهل contentType ويا Blob
  const gz = new Blob([await new Response(new Blob([JSON.stringify(s)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()], { type: 'application/gzip' });
  const name = `${new Date(Date.parse(s.at) + 108e5).toISOString().slice(0, 10)}.json.gz`;
  const box = db.storage.from('backups');
  must(await box.upload(name, gz, { upsert: true }));
  // ما ينحسب ناجح لحد ما ينقرا من المخزن وينفتح ويطلع نفسه
  const back = must(await box.download(name));
  const t = JSON.parse(await new Response(back.stream().pipeThrough(new DecompressionStream('gzip'))).text()) as Snap;
  if (t.at !== s.at || JSON.stringify(t.n) !== JSON.stringify(s.n)) throw new Error('النسخة ارتفعت بس ما تنقرا صح');
  const rows = Object.values(s.n).reduce((a, x) => a + x, 0);
  const old = must(await db.rpc('srv_snap_done', { key, name_: name, size_: gz.size, n: rows })) as string[] | null;
  if (old?.length) must(await box.remove(old));
  return { name, size: gz.size, rows };
}
Deno.serve(async (req) => {
  if (req.method !== 'POST') return out({ error: 'bad' }, 405);
  try {
    const t = await req.text();
    const b = t.length < 1000 ? (JSON.parse(t) as Record<string, unknown>) : {};
    if (b.do !== 'night') return out({ error: 'bad' }, 400);
    const r = await night(req.headers.get('x-push-key') ?? '');
    return r ? out(r) : out({ error: 'denied' }, 403);
  } catch (e) {
    console.error(e);
    const x = e as { message?: string; stack?: string };
    await db.rpc('srv_oops', { what: 'backup', msg: `النسخة الاحتياطية فشلت: ${x?.message ?? e}`, stack: String(x?.stack ?? '') }).then(
      () => 0,
      () => 0,
    );
    return out({ error: 'server' }, 500);
  }
});
