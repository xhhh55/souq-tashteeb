// الأصباغ: ثمن علب، والزبون يصبغ بيها حيطان الموقع. نفس اللون يمشي على الأزرار والتحديد
/* [مفتاح، اسم، لون الحايط، لون الكتابة عليه، لون الأزرار (تباينه فوق 4.5 ويا الأبيض)، قوة الشمس على الحايط] */
export const PAINTS=[['shathri','شذري','#15868a','#ffffff','#0d6f73',.55],['nili','نيلي','#3459bd','#ffffff','#2a4a9f',.55],['rumman','رمّان','#b32a4d','#ffffff','#a02344',.55],['badhinjan','باذنجان','#573662','#ffffff','#573662',.5],['nakhil','نخيل','#5a7d45','#ffffff','#44652f',.5],['tabuq','طابوق','#e3a534','#3a1420','#7d5200',.35],['mishmish','مشمشي','#f0aa86','#3a1420','#a03e17',.3],['juss','جص','#f4f4f1','#17191c','#17191c',.12]].map(([k,n,c,on,act,l])=>({k,n,c,on,act,l}));
const M=Object.fromEntries(PAINTS.map(p=>[p.k,p])),D='shathri',KEY='tsh_paint';
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const lum=v=>{const[r,g,b]=v.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
/* لون من برّه القائمة: ينحسب له لون كتابة ولون أزرار بتباين كافي */
export const paint=k=>{if(M[k])return M[k];if(!/^#[0-9a-f]{6}$/i.test(k||''))return M[D];const o=PAINTS.find(p=>p.c===k||p.act===k);if(o)return o;const a=rgb(k),l=lum(a);let v=a,n=0;while(1.05/(lum(v)+.05)<4.7&&n++<40)v=v.map(x=>Math.round(x*.94));return{k,n:'',c:k,on:l>.34?'#17191c':'#ffffff',act:'#'+v.map(x=>x.toString(16).padStart(2,'0')).join(''),l:l>.4?.2:.5}};
let own=null;try{own=M[JSON.parse(localStorage.getItem(KEY))]?.k||null}catch{own=null}
export const mine=()=>own;
/* لون الصفحة: اختيار الزبون أول، وبعده لون المكان */
export const pick=k=>own||(M[k]||/^#/.test(k||'')?k:D);
export const theme=k=>wear(paint(pick(k)));
export function wear(p){const s=document.documentElement.style;s.setProperty('--act',p.act);s.setProperty('--paint',p.c);s.setProperty('--pon',p.on);/* الألوان الدافية خفيفها يصير كريمي، فخلفيتها رمادي بارد */if(p.on==='#ffffff')s.removeProperty('--tint');else s.setProperty('--tint','#e6ebec');return p}
export function choose(k){own=M[k]?k:null;try{localStorage.setItem(KEY,JSON.stringify(own))}catch{/* الخزن مقفول: اللون يبقى لهاي الصفحة */}return theme(own)}
