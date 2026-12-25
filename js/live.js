// الربط ويا القاعدة: المحلات والطلبات والدخول والصور
import {createClient} from '../lib/supabase.min.js';
const bare=v=>JSON.parse(JSON.stringify(v)),must=r=>{if(r.error)throw r.error;return r.data};
/* اللوحة والموقع كل واحد جلسته: دخول صاحب السوق ما يغيّر شي بموقع الزبون */
export async function connect(cfg,panel){const c=createClient(cfg.url,cfg.key,{auth:{storageKey:panel?'tsh_auth':'tsh_c',detectSessionInUrl:false}});
 const B=c.storage.from('media'),media=cfg.url+'/storage/v1/object/public/media/';
 const {data:{session}}=await c.auth.getSession();let u=session?.user||null,mem=null;
 if(u&&panel)mem=must(await c.from('members').select('role,shop_id').eq('user_id',u.id).maybeSingle());
 let cus=u&&!panel?must(await c.from('customers').select('phone,data').eq('user_id',u.id).maybeSingle()):null;
 /* الزبون بلا حساب: رمز سري بجهازه يفتح طلباته بس */
 let sec=null;try{sec=localStorage.getItem('tsh_key')}catch{}
 const key=()=>{if(!sec){sec=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('tsh_key',sec)}catch{}}return sec};
 const rpc=async(f,a)=>must(await c.rpc(f,a)),acc=b=>fn('accounts',b),fn=async(n,b)=>{const d=must(await c.functions.invoke(n,{body:b}));if(d.error)throw Object.assign(Error(d.error),{code:d.error});return d};
 const row=o=>({...o.data,id:o.id,shopId:o.shop_id,status:o.status,hist:o.hist,created:Date.parse(o.created_at)});
 const put=async(path,blob)=>{must(await B.upload(path,blob,{contentType:blob.type,cacheControl:'31536000'}));return path};
 /* كل قائمة تنقرا من جديد من يتغيّر شي، ومن ترجع للصفحة، حتى ما يضيع طلب إذا انقطع النت */
 const feed=(name,table,read,give,fail)=>{let t,busy=false,again=false,up=false;
  const go=async()=>{if(busy){again=true;return}busy=true;try{give(await read())}catch(e){fail?.(e)}busy=false;if(again){again=false;go()}},soon=()=>{clearTimeout(t);t=setTimeout(go,150)};
  if(table)c.channel(name).on('postgres_changes',{event:'*',schema:'public',table},soon).subscribe(s=>{const was=up;up=s==='SUBSCRIBED';if(up&&!was)soon()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon()});addEventListener('online',soon);
  setInterval(()=>{if(!document.hidden&&!up)go()},table?3e4:15e3);go();return soon};
 return{media,
  shops:(f,e)=>feed('shops','shops',async()=>must(await c.from('shops').select('data')).map(r=>r.data),f,e),
  site:f=>feed('site','site',async()=>Object.fromEntries(must(await c.from('site').select('key,val')).map(r=>[r.key,r.val])),f,e=>console.warn(e)),
  orders:f=>feed('orders','orders',async()=>must(await c.from('orders').select('id,shop_id,status,hist,data,created_at').order('created_at',{ascending:false}).limit(500)).map(row),f,e=>console.warn(e)),
  /* الزبون: كل 15 ثانية إذا عنده طلب مفتوح */
  mine:(f,open)=>feed('mine',null,async()=>open()?rpc('my_orders',{secret:sec||''}):[],f,e=>console.warn(e)),hasKey:()=>!!sec||!!cus,
  place:o=>rpc('place_order',{o:bare(o),secret:key()}),cancel:id=>rpc('cancel_order',{oid:id,secret:key()}),status:(id,st)=>rpc('set_status',{oid:id,st}),
  setSite:async(k,v)=>{must(await c.from('site').upsert({key:k,val:bare(v)}))},
  /* الصور تنرفع ملفات، والمحل يحمل روابطها. القديمة تنحذف بعد ما ينحفظ */
  saveShop:async s=>{const dir='shops/'+s.id,items=[];for(const x of s.items){if(x.ph?.startsWith('data:'))x.ph=media+await put(dir+'/'+crypto.randomUUID(),await(await fetch(x.ph)).blob());items.push(x)}
   const v=bare({...s,items}),r=mem?.role==='owner'?await c.from('shops').upsert({id:s.id,data:v}).select('id'):await c.from('shops').update({data:v}).eq('id',s.id).select('id');if(!must(r).length)throw Error('denied');
   const keep=new Set(items.map(x=>x.ph?.split('/').pop())),{data:old}=await B.list(dir,{limit:1000}),rm=(old||[]).filter(f=>!keep.has(f.name)).map(f=>dir+'/'+f.name);if(rm.length)await B.remove(rm);return v},
  dropShop:async id=>{await acc({do:'link',shop:id,email:''});must(await c.from('shops').delete().eq('id',id));const{data:l}=await B.list('shops/'+id,{limit:1000});if(l?.length)await B.remove(l.map(f=>`shops/${id}/${f.name}`))},
  upload:async f=>{const id=crypto.randomUUID();await put('ads/'+id,f);return{id}},
  dropAd:id=>B.remove(['ads/'+id]),
  /* حساب الزبون: رقم وكود */
  me:{get:()=>cus,ready:async()=>(await fn('otp',{do:'ready'})).sms,send:phone=>fn('otp',{do:'send',phone}),
   verify:async(phone,code)=>{const r=await fn('otp',{do:'verify',phone,code});u=must(await c.auth.verifyOtp({token_hash:r.token,type:'magiclink'})).user;cus=must(await c.from('customers').select('phone,data').eq('user_id',u.id).single());if(sec)await rpc('link_orders',{secret:sec}).catch(e=>console.warn(e));return r.isNew},
   save:async data=>{must(await c.from('customers').update({data:bare(data)}).eq('user_id',u.id).select('phone').single());cus.data=data},
   out:async forget=>{await c.auth.signOut({scope:'local'});if(forget)try{localStorage.removeItem('tsh_key')}catch{}},drop:()=>fn('otp',{do:'drop'})},
  user:{mail:()=>cus?'':u?.email||'',owner:()=>mem?.role==='owner',shop:()=>mem?.shop_id||null,
   login:async(email,password)=>{must(await c.auth.signInWithPassword({email,password}))},logout:()=>c.auth.signOut({scope:'local'}),
   pass:async password=>{must(await c.auth.updateUser({password}))},claim:(code,email,password)=>acc({do:'claim',code,email,password}),
   mailOf:async id=>must(await c.from('members').select('email').eq('shop_id',id).maybeSingle())?.email||'',
   link:(shop,email,reset)=>acc({do:'link',shop,email,reset})}}}
