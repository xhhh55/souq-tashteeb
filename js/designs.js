// تصاميم الزبون: تنحفظ بالجهاز أول، وإذا داخل بحسابه تنحفظ بيه وتنفتح من أي جهاز
import {S,store,toast} from './core.js';
let dbp=null;const idb=()=>dbp??=new Promise((y,n)=>{const r=indexedDB.open('souq',1);r.onupgradeneeded=()=>r.result.createObjectStore('designs',{keyPath:'id'});r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)}).catch(e=>{console.warn(e);dbp=null;return null});
const mem=new Map,op=async(m,f)=>{const d=await idb();if(!d)return null;return new Promise((y,n)=>{const t=d.transaction('designs',m),q=f(t.objectStore('designs'));t.oncomplete=()=>y(q.result);t.onerror=t.onabort=()=>n(t.error)}).catch(e=>{console.warn(e);return null})};
const read=async k=>await op('readonly',s=>s.get(k))??mem.get(k),write=async d=>{mem.set(d.id,d);return op('readwrite',s=>s.put(d))},erase=async k=>{mem.delete(k);return op('readwrite',s=>s.delete(k))};
const mark=v=>v?v.length+v.slice(-48):'',mine=d=>!d.sy||!S.acct||d.sy.u===S.acct.phone;
/* الحساب ينفتح بعد الصفحة بشوية، فإذا عنده جلسة ننتظره */
const signed=async()=>{if(!S.acct&&!S.live&&store.get('tsh_c',null))for(let i=0;i<60&&!S.live&&S.mode==='wait';i++)await new Promise(r=>setTimeout(r,120));return!!S.acct};
let far=null; // اللي بالحساب: رقم التصميم ← وقته
const T=new Map,jobs=new Map;
/* sy = شنو وصل للحساب، حتى الصورة ما تنرفع مرتين */
async function send(id){clearTimeout(T.get(id));T.delete(id);if(!S.acct)return;await jobs.get(id);const j=(async()=>{const d=await read(id);if(!d||!mine(d)||d.sy?.t>=d.t)return;const ph=mark(d.st.photo),mk=mark(d.st.mask);
  try{await S.live.design.put(d,{photo:ph!==(d.sy?.ph??''),mask:mk!==(d.sy?.mk??'')});const now=await read(id);if(now)await write({...now,sy:{u:S.acct.phone,t:d.t,ph,mk}});far?.set(id,{id,t:d.t,im:d.im,pl:d.st.pl})}catch(e){console.warn(e);if(e.message==='full'&&!send.full){send.full=1;toast('حسابك وصل 30 تصميم. احذف واحد قديم حتى ينحفظ الجديد.')}}})();jobs.set(id,j);await j;jobs.delete(id)}
export async function putD(d,wait=4000){const o=await read(d.id);if(o?.sy&&!('sy'in d))d.sy=o.sy;const r=await write(d);clearTimeout(T.get(d.id));if(S.acct)T.set(d.id,setTimeout(()=>send(d.id),wait));return r}
export async function delD(id){clearTimeout(T.get(id));T.delete(id);await jobs.get(id);const d=await read(id);await erase(id);await erase('r_'+id);far?.delete(id);if(S.acct&&(!d||d.sy))await S.live.design.drop(id).catch(e=>console.warn(e))}
/* يرجّع نسخة الحساب إذا أحدث من نسخة الجهاز */
export async function getD(id){let d=await read(id);if(d&&!mine(d))d=null;if(!await signed())return d;if(!far)await pull().catch(e=>console.warn(e));const r=far?.get(id);if(!r||d&&d.t>=r.t)return d;try{const n=await S.live.design.get(id);if(!n)return d;await write({...n,sy:{u:S.acct.phone,t:n.t,ph:mark(n.st.photo),mk:mark(n.st.mask)}});return n}catch(e){console.warn(e);return d}}
const pull=async()=>{far=new Map((await S.live.design.list()).map(r=>[r.id,{id:r.id,t:+r.t||0,im:r.thumb,pl:r.pl}]))};
export async function allD(){const l=((await op('readonly',s=>s.getAll()))??[...mem.values()]).filter(d=>d?.st&&mine(d)).map(d=>({id:d.id,t:d.t,im:d.im,pl:d.st.pl,tot:d.st.tot})),m=new Map(far||[]);for(const d of l)if(!(m.get(d.id)?.t>d.t))m.set(d.id,d);return[...m.values()].sort((a,b)=>b.t-a.t)}
/* يطابق الجهاز ويا الحساب: الجديد ينرفع، واللي انحذف من جهاز ثاني ينحذف هنا */
export async function syncD(){if(!await signed())return false;await pull();for(const d of(await op('readonly',s=>s.getAll()))||[]){if(!d?.st||!mine(d))continue;if(d.sy&&!far.has(d.id)&&d.sy.t>=d.t){await erase(d.id);await erase('r_'+d.id)}else if(!(d.sy?.t>=d.t)&&!(far.get(d.id)?.t>=d.t))send(d.id)}return true}
/* قراءة الغرفة (عمق وأصناف) تبقى بالجهاز بس، ما تنرفع */
export const getR=async id=>(await read('r_'+id))?.e||null,putR=(id,e)=>write({id:'r_'+id,e});
/* قبل الخروج: يكمّل الرفع، وبعدها يمسح من الجهاز اللي صار بالحساب */
export async function forget(){await Promise.all([...T.keys()].map(send));for(const d of(await op('readonly',s=>s.getAll()))||[])if(d.sy&&d.sy.t>=d.t){await erase(d.id);await erase('r_'+d.id)}}
