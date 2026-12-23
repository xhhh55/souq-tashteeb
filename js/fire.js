// الربط ويا Firebase: قاعدة البيانات والدخول. يتحمّل بس إذا config.js بيه مفتاح
import {initializeApp,getAuth,onAuthStateChanged,signInAnonymously,signInWithPopup,signInWithCredential,linkWithPopup,GoogleAuthProvider,signOut,connectAuthEmulator,initializeFirestore,connectFirestoreEmulator,doc,collection,query,where,getDoc,getDocs,setDoc,updateDoc,deleteDoc,writeBatch,onSnapshot} from '../lib/firebase.min.js';
const snap=d=>({id:d.id,exists:d.exists(),data:()=>d.data(),metadata:{fromCache:d.metadata.fromCache}});
const bare=v=>JSON.parse(JSON.stringify(v)); // يشيل undefined
export async function connect(cfg){const app=initializeApp(cfg),auth=getAuth(app),fs=initializeFirestore(app,{});
 if(cfg.emulator){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(fs,'127.0.0.1',8080)}
 await auth.authStateReady();
 let u=auth.currentUser,owner=false,mine=null;const mail=()=>!u?.isAnonymous&&u?.email?.toLowerCase()||'';
 if(mail()){[owner,mine]=await Promise.all([getDoc(doc(fs,'private/owner')).then(()=>true,()=>false),getDoc(doc(fs,'members',mail())).then(d=>d.exists()?d.data().shopId:null,()=>null)])}
 /* صور المنتجات تنحفظ بمستندات منفصلة، لأن المستند الواحد حده 1 ميغا */
 const cache=new Map,packs=its=>{const l=[];let c=null,n=0;for(const x of its)if(x.ph){if(!c||n+x.ph.length>7e5){l.push(c={});n=0}c[x.id]=x.ph;n+=x.ph.length}return l};
 const photos=async(id,v)=>{const h=cache.get(id);if(h?.v===v.phv)return h.m;const m={};if(v.phn)(await getDocs(collection(fs,'shops',id,'photos'))).forEach(d=>Object.assign(m,d.data().m));cache.set(id,{v:v.phv,m});return m};
 const setShop=async(id,v)=>{const l=packs(v.items),old=await getDocs(collection(fs,'shops',id,'photos')),phv=Date.now(),b=writeBatch(fs);
  b.set(doc(fs,'shops',id),bare({...v,phv,phn:l.length,items:v.items.map(({ph,...x})=>({...x,...(ph?{hp:1}:{})}))}));old.forEach(d=>{if(+d.id>=l.length)b.delete(d.ref)});
  /* الحد لكل دفعة 10 ميغا، والحزم الكبيرة تنكتب قبل المحل */
  for(let i=0;i<l.length;i++)await setDoc(doc(fs,'shops',id,'photos',String(i)),{m:l[i]});cache.delete(id);await b.commit()};
 const dropShop=async id=>{const b=writeBatch(fs);(await getDocs(collection(fs,'shops',id,'photos'))).forEach(d=>b.delete(d.ref));(await getDocs(query(collection(fs,'members'),where('shopId','==',id)))).forEach(d=>b.delete(d.ref));b.delete(doc(fs,'shops',id));await b.commit()};
 const D=p=>{const r=doc(fs,p),sh=/^shops\/([^/]+)$/.exec(p)?.[1];return{get:async()=>snap(await getDoc(r)),set:v=>sh?setShop(sh,v):setDoc(r,bare(v)),update:v=>updateDoc(r,bare(v)),delete:()=>sh?dropShop(sh):deleteDoc(r),onSnapshot:(f,e)=>onSnapshot(r,d=>f(snap(d)),e)}};
 const C=(p,w=[])=>({where:(a,o,b)=>C(p,[...w,where(a,o,b)]),get:async()=>({docs:(await getDocs(query(collection(fs,p),...w))).docs.map(snap)}),
  onSnapshot:(f,e)=>{let n=0;return onSnapshot(query(collection(fs,p),...w),async q=>{const k=++n,docs=q.docs.map(snap),ch=q.docChanges().filter(c=>c.type==='added').map(c=>c.doc.id);if(p!=='shops'){f({docs,added:ch});return}
   const put=ms=>f({docs:docs.map((d,i)=>{const v=d.data();return{...d,data:()=>({...v,items:(v.items||[]).map(x=>x.hp?{...x,ph:ms[i]?.[x.id]}:x)})}})});
   put(docs.map(d=>cache.get(d.id)?.m));if(docs.some(d=>cache.get(d.id)?.v!==d.data().phv)){const ms=await Promise.all(docs.map(d=>photos(d.id,d.data()).catch(()=>({}))));if(k===n)put(ms)}},e)}});
 const G=()=>{const g=new GoogleAuthProvider;g.setCustomParameters({prompt:'select_account'});return g};
 return{db:{doc:D,collection:C},
  user:{id:()=>u?.uid||null,mail,owner:()=>owner,shop:()=>mine,
   /* الزبون ما يحتاج حساب: هوية مجهولة تنفتح وقت الطلب بس */
   guest:async()=>{if(!u)u=(await signInAnonymously(auth)).user;return u.uid},
   login:async()=>{if(cfg.emulator&&cfg.who){await signInWithCredential(auth,GoogleAuthProvider.credential(JSON.stringify({sub:cfg.who,email:cfg.who,email_verified:true})));return}if(u?.isAnonymous)try{await linkWithPopup(u,G());await u.getIdToken(true);return}catch(e){const c=GoogleAuthProvider.credentialFromError(e);if(e.code!=='auth/credential-already-in-use'||!c)throw e;await signInWithCredential(auth,c);return}await signInWithPopup(auth,G())},
   logout:()=>signOut(auth),
   members:async id=>(await getDocs(query(collection(fs,'members'),where('shopId','==',id)))).docs.map(d=>d.id),
   link:async(id,m)=>{const b=writeBatch(fs);(await getDocs(query(collection(fs,'members'),where('shopId','==',id)))).forEach(d=>{if(d.id!==m)b.delete(d.ref)});if(m)b.set(doc(fs,'members',m),{shopId:id});await b.commit()}}}}
