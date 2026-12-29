// الربط ويا القاعدة: الكتالوج والطلبات والحسابات والمحفوظات والتصاميم والتقييمات والإشعارات والصور
import {createClient} from '../lib/supabase.min.js';
const bare=v=>JSON.parse(JSON.stringify(v)),must=r=>{if(r.error)throw r.error;return r.data};
const toUrl=b=>new Promise((y,n)=>{const r=new FileReader;r.onload=()=>y(r.result);r.onerror=()=>n(r.error);r.readAsDataURL(b)}),toBlob=async u=>(await fetch(u)).blob();
/* اللوحة والموقع كل واحد جلسته: دخول صاحب السوق ما يغيّر شي بموقع الزبون */
export async function connect(cfg,panel){const c=createClient(cfg.url,cfg.key,{auth:{storageKey:panel?'tsh_auth':'tsh_c',detectSessionInUrl:false}});
 const B=c.storage.from('media'),M=c.storage.from('rooms'),media=cfg.url+'/storage/v1/object/public/media/';
 const {data:{session}}=await c.auth.getSession();let u=session?.user||null,mem=null;
 if(u&&panel)mem=must(await c.from('members').select('role,shop_id').eq('user_id',u.id).maybeSingle());
 const cusOf=()=>c.from('customers').select('phone,data,cart').eq('user_id',u.id);
 let cus=u&&!panel?must(await cusOf().maybeSingle()):null;
 /* الزبون بلا حساب: رمز سري بجهازه يفتح طلباته بس */
 let sec=null;try{sec=localStorage.getItem('tsh_key')}catch{}
 const key=()=>{if(!sec){sec=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('tsh_key',sec)}catch{}}return sec};
 const rpc=async(f,a)=>must(await c.rpc(f,a)),acc=b=>fn('accounts',b),fn=async(n,b)=>{const d=must(await c.functions.invoke(n,{body:b}));if(d.error)throw Object.assign(Error(d.error),{code:d.error});return d};
 const row=o=>({...o.data,id:o.id,shopId:o.shop_id,status:o.status,hist:o.hist,created:Date.parse(o.created_at)});
 const put=async(path,blob)=>{must(await B.upload(path,blob,{contentType:blob.type,cacheControl:'31536000'}));return path};
 /* كل قائمة تنقرا من جديد من يتغيّر شي، ومن ترجع للصفحة، حتى ما يضيع طلب إذا انقطع النت. every: تأكيد دوري حتى والاتصال شغّال */
 const feed=(name,tables,read,give,fail,every=0)=>{let t,busy=false,again=false,up=false,at=0;
  const go=async()=>{if(busy){again=true;return}busy=true;at=Date.now();try{give(await read())}catch(e){fail?.(e)}busy=false;if(again){again=false;go()}},soon=()=>{clearTimeout(t);t=setTimeout(go,150)};
  if(tables.length)tables.reduce((h,table)=>h.on('postgres_changes',{event:'*',schema:'public',table},soon),c.channel(name)).subscribe(s=>{const was=up;up=s==='SUBSCRIBED';if(up&&!was)soon()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)soon()});addEventListener('online',soon);
  setInterval(()=>{if(!document.hidden&&(!up||every&&Date.now()-at>every))go()},tables.length?3e4:15e3);go();return soon};
 const RV='id,product_id,shop_id,name,stars,body,reply,hidden,created_at',me=()=>u.id,room=(id,f)=>`${me()}/${id}/${f}`;
 return{media,
  /* الخادم يرجّع الكتالوج كله بس إذا تغيّرت نسخته، وإلا رقم النسخة وحده */
  catalog:(v,f,e)=>feed('cat',['shops','site'],async()=>{const r=await rpc('catalog',{v});if(!r.shops)return null;v=r.v;for(const s of r.shops)for(const x of s.items)if(x.ph)x.ph=media+x.ph;return r},f,e,6e4),
  orders:f=>feed('orders',['orders'],async()=>must(await c.from('orders').select('id,shop_id,status,hist,data,created_at').order('created_at',{ascending:false}).limit(500)).map(row),f,e=>console.warn(e)),
  notes:f=>feed('notes',['notifications'],async()=>must(await c.from('notifications').select('id,kind,ref,title,body,read,created_at').order('id',{ascending:false}).limit(60)),f,e=>console.warn(e)),
  seen:async top=>{must(await c.from('notifications').update({read:true}).eq('read',false).lte('id',top))},
  /* الزبون: كل 15 ثانية إذا عنده طلب مفتوح */
  mine:(f,open)=>feed('mine',[],async()=>open()?rpc('my_orders',{secret:sec||''}):[],f,e=>console.warn(e)),hasKey:()=>!!sec||!!cus,
  place:o=>rpc('place_order',{o:bare(o),secret:key()}),cancel:id=>rpc('cancel_order',{oid:id,secret:key()}),status:(id,st)=>rpc('set_status',{oid:id,st}),
  setSite:async(k,v)=>{must(await c.from('site').upsert({key:k,val:bare(v)}))},
  /* الصور تنرفع ملفات، والمنتج يحمل مسارها. القديمة تنحذف بعد ما ينحفظ */
  saveShop:async s=>{const dir='shops/'+s.id,items=[],n=v=>Math.round(+v||0);for(const x of s.items){if(x.ph?.startsWith('data:'))x.ph=media+await put(dir+'/'+crypto.randomUUID(),await toBlob(x.ph));items.push(x)}
   const path=x=>x.ph?.startsWith(media)?x.ph.slice(media.length):null;
   await rpc('save_shop',{s:bare({id:s.id,name:s.name,area:s.area,phone:s.phone,hours:s.hours,color:s.color,fee:n(s.fee),min:n(s.min),eta:s.eta==null?null:n(s.eta),items:items.map(x=>({id:x.id,n:x.n,d:x.d,p:n(x.p),u:x.u,im:path(x)?null:x.im,ph:path(x),h:x.h||null,st:x.st??null,st0:x.st0??null,ab:x.ab||''}))})});
   const keep=new Set(items.map(x=>x.ph?.split('/').pop())),{data:old}=await B.list(dir,{limit:1000}),rm=(old||[]).filter(f=>!keep.has(f.name)).map(f=>dir+'/'+f.name);if(rm.length)await B.remove(rm);return{...s,items}},
  dropShop:id=>acc({do:'drop',shop:id}),style:(sid,t)=>rpc('set_style',{sid,t:t&&bare(t)}),
  upload:async f=>{const id=crypto.randomUUID();await put('ads/'+id,f);return{id}},
  dropAd:id=>B.remove(['ads/'+id]),
  /* طلبات الانضمام: صاحب السوق بس، والقاعدة هي اللي تمنع غيره */
  joins:async()=>must(await c.from('join_requests').select('id,name,area,phone,sells,status,shop_id,created_at').order('id',{ascending:false}).limit(300)),
  joinSet:async(id,v)=>{must(await c.from('join_requests').update(v).eq('id',id).select('id').single())},dropJoin:async id=>{must(await c.from('join_requests').delete().eq('id',id))},
  report:days=>rpc('report',{days}),backup:()=>rpc('export_all'),
  /* التقييمات: من اشترى ووصله الطلب بس */
  reviews:async(col,v)=>{let q=c.from('reviews').select(RV).order('created_at',{ascending:false}).limit(col?30:200);if(col)q=q.eq(col,v).eq('hidden',false);return must(await q)},
  rate:(oid,pid,n,txt)=>rpc('add_review',{oid,pid,n,txt,secret:sec}),reply:(rid,txt)=>rpc('reply_review',{rid,txt}),hide:(rid,h)=>rpc('hide_review',{rid,h}),
  /* محفوظات الزبون */
  fav:{list:async()=>must(await c.from('favorites').select('product_id').order('created_at',{ascending:false})).map(r=>r.product_id),
   set:async(id,on)=>{must(on?await c.from('favorites').upsert({user_id:me(),product_id:id},{onConflict:'user_id,product_id',ignoreDuplicates:true}):await c.from('favorites').delete().eq('product_id',id))}},
  /* تصاميم الزبون: القطع بالجدول، وصورة غرفته بمخزن خاص ما ينفتح إلا بحسابه */
  design:{list:async()=>must(await c.from('designs').select('id,thumb,pl:data->>pl,t:data->t').order('updated_at',{ascending:false})),
   get:async id=>{const r=must(await c.from('designs').select('id,data,thumb,photo,mask').eq('id',id).maybeSingle());if(!r)return null;const get=async f=>toUrl(must(await M.download(room(id,f)))),[photo,mask]=await Promise.all([r.photo?get('photo'):null,r.mask?get('mask'):null]);return{id,t:+r.data.t||0,im:r.thumb,st:{...r.data.st,id,photo,mask}}},
   /* what: الملفات اللي تغيّرت بس. السطر ينحفظ أول، لأن المخزن ما يقبل صورة بلا تصميم */
   put:async(d,what)=>{const{photo,mask,...st}=d.st,r={user_id:me(),id:d.id,data:bare({t:d.t,pl:st.pl,st}),thumb:d.im||'',updated_at:new Date(d.t).toISOString()};must(await c.from('designs').upsert({...r,...(what.photo?{photo:false}:{}),...(what.mask?{mask:false}:{})}));
    for(const[f,v]of[['photo',photo],['mask',mask]])if(what[f]){if(v){const b=await toBlob(v);must(await M.upload(room(d.id,f),b,{contentType:b.type,upsert:true}))}else await M.remove([room(d.id,f)])}
    if(what.photo||what.mask)must(await c.from('designs').update({...(what.photo?{photo:!!photo}:{}),...(what.mask?{mask:!!mask}:{})}).eq('id',d.id).eq('user_id',me()))},
   drop:async id=>{must(await M.remove([room(id,'photo'),room(id,'mask')]));must(await c.from('designs').delete().eq('id',id).eq('user_id',me()))}},
  /* حساب الزبون: رقم وكود */
  me:{get:()=>cus,pull:async()=>cus=must(await cusOf().single()),ready:async()=>(await fn('otp',{do:'ready'})).sms,send:phone=>fn('otp',{do:'send',phone}),
   verify:async(phone,code)=>{const r=await fn('otp',{do:'verify',phone,code});u=must(await c.auth.verifyOtp({token_hash:r.token,type:'magiclink'})).user;cus=must(await cusOf().single());if(sec)await rpc('link_orders',{secret:sec}).catch(e=>console.warn(e));return r.isNew},
   save:async data=>{must(await c.from('customers').update({data:bare(data)}).eq('user_id',u.id).select('phone').single());cus.data=data},
   cart:async cart=>{must(await c.from('customers').update({cart:bare(cart)}).eq('user_id',u.id).select('phone').single())},
   out:async forget=>{await c.auth.signOut({scope:'local'});if(forget)try{localStorage.removeItem('tsh_key')}catch{}},drop:()=>fn('otp',{do:'drop'})},
  user:{mail:()=>cus?'':u?.email||'',owner:()=>mem?.role==='owner',shop:()=>mem?.shop_id||null,
   login:async(email,password)=>{must(await c.auth.signInWithPassword({email,password}))},logout:()=>c.auth.signOut({scope:'local'}),
   pass:async password=>{must(await c.auth.updateUser({password}))},claim:(code,email,password)=>acc({do:'claim',code,email,password}),
   mailOf:async id=>must(await c.from('members').select('email').eq('shop_id',id).maybeSingle())?.email||'',
   link:(shop,email,reset)=>acc({do:'link',shop,email,reset})}}}
