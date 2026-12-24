// صفحة الهبوط: فيلم الغرفة يمشي ويا السكرول، وقطعة ثلاثية الأبعاد تدور باليد
import {S,$,$$,esc,fmt,reduce,items,boot,acct} from './core.js';
/* الروابط القديمة (#item-… على الجذر) تروح لصفحتها */
{const h=location.hash.slice(1),F={home:'store',find:'store',depts:'departments',dept:'departments',space:'departments',house:'departments',item:'product',shops:'shops',shop:'shops',studio:'studio',cart:'cart',order:'cart',orders:'orders',done:'orders',account:'login',login:'admin',setup:'admin',admin:'admin',mine:'admin'},f=Object.hasOwn(F,h.split('-')[0])&&F[h.split('-')[0]];if(f)location.replace(f+'.html'+location.search+'#'+h)}
const low=im=>items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];
const tag=x=>x?`<a href="product.html#item-${esc(x.id)}"><b>${esc(x.n)}</b><span>${fmt(x.p)} د.ع${x.u==='قطعة'?'':' / '+esc(x.u)}</span></a>`:'';
const film=$('#film'),cv=$('#cv'),g=cv.getContext('2d'),caps=$$('.l-cap').map(e=>{const[a,b]=e.dataset.at.split(',').map(Number);if(e.dataset.im)e.insertAdjacentHTML('beforeend',tag(low(e.dataset.im)));return{e,a,b}});
const wide=matchMedia('(min-aspect-ratio:1/1)');let set='',n=0,fr=[],cur=0,to=0,q=0,shown=-1;
const pad=i=>String(i).padStart(2,'0');
/* الإطارات تنزل خشنة أول وبعدين تنملي، فالسكرول يشتغل من أول ثانية */
function load(){const s=wide.matches?'w':'p';if(s===set)return;set=s;n=s==='w'?80:60;fr=Array(n);shown=-1;const mine=fr,lite=navigator.connection?.saveData,ord=[],seen=new Set;for(const k of lite?[10,5]:[16,8,4,2,1])for(let i=0;i<n;i+=k)if(!seen.has(i)){seen.add(i);ord.push(i)}if(!seen.has(n-1))ord.splice(1,0,n-1);if(reduce)ord.splice(0,ord.length,n-1);
 let at=0;const next=()=>{if(mine!==fr||at>=ord.length)return;const i=ord[at++],im=new Image;im.decoding='async';im.onload=()=>{(im.decode?.()??Promise.resolve()).catch(()=>{}).then(()=>{mine[i]=im;if(mine===fr){shown=-1;tick()}next()})};im.onerror=next;im.src=`img/c/${s}/${pad(i)}.webp`};for(let i=0;i<6;i++)next()}
function draw(p){let i=Math.round(p*(n-1)),d=0;while(d<n&&!fr[i-d]&&!fr[i+d])d++;const k=fr[i-d]?i-d:i+d,im=fr[k];if(!im||k===shown)return;shown=k;const W=cv.width,H=cv.height,z=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*z,h=im.naturalHeight*z;g.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
function size(){const r=Math.min(devicePixelRatio||1,1.5),b=cv.getBoundingClientRect();cv.width=Math.round(b.width*r);cv.height=Math.round(b.height*r);g.imageSmoothingQuality='high';shown=-1;load();tick()}
const read=()=>{const b=film.getBoundingClientRect(),h=b.height-innerHeight;to=reduce?1:h>0?Math.max(0,Math.min(1,-b.top/h)):0;document.body.classList.toggle('solid',b.bottom<80)};
function tick(){if(!q)q=requestAnimationFrame(step)}
function step(){q=0;cur+=(to-cur)*(reduce?1:.16);if(Math.abs(to-cur)<.0006)cur=to;draw(cur);film.style.setProperty('--p',cur);for(const c of caps)c.e.toggleAttribute('data-on',reduce?c.a===0||c.b>1:cur>=c.a-.001&&cur<c.b);if(cur!==to)tick()}
addEventListener('scroll',()=>{read();tick()},{passive:true});addEventListener('resize',()=>{read();size()});wide.addEventListener('change',size);read();cur=to;size();
/* القطعة اللي تدور */
const PK=['lounge','barber2','chand2','vase2','sofa3','horse'].filter(low),st=$('#stg');let on=PK[0],swap=null;
const info=()=>{const x=low(on);$('#tinf').innerHTML=x?`<h3>${esc(x.n)}</h3><p>${fmt(x.p)} <small>د.ع</small></p><a class="btn lt" href="product.html#item-${esc(x.id)}">شوفها بالمتجر</a>`:''};
$('#tpk').innerHTML=PK.map(k=>`<button data-k="${k}" aria-pressed="${k===on}" aria-label="${esc(low(k).n)}"><img src="img/p/${k}.webp" alt="" loading="lazy" width="96" height="96"></button>`).join('');info();
$('#tpk').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;on=b.dataset.k;$$('#tpk button').forEach(x=>x.setAttribute('aria-pressed',x===b));info();if(swap)swap(on).catch(e=>console.warn(e));else $('img',st).src=`img/g/${on}.webp`};
const o=new IntersectionObserver(e=>{if(!e.some(x=>x.isIntersecting))return;o.disconnect();if(navigator.connection?.saveData)return;import('./studio.js').then(async m=>{const v=document.createElement('div');v.className='v3';st.append(v);const f=on;swap=await m.viewer(v,f,1.15);st.classList.add('on3');if(f!==on)swap(on)}).catch(e=>console.warn(e))},{rootMargin:'500px'});o.observe(st);
/* دخول العناصر: مرة وحدة وبهدوء */
if(!reduce){const r=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');r.unobserve(e.target)}}),{threshold:.18});$$('.l-doors a,.l-end,.l-side').forEach(e=>{e.classList.add('rv');r.observe(e)})}
/* إذا الزبون مسجّل، الأزرار تاخذه للمتجر */
const known=()=>{if(!acct()?.name)return;$$('[data-enter]').forEach(a=>{a.href='store.html';a.textContent='ادخل المتجر'});$$('.l-gh').forEach(a=>a.remove());const i=$('.l-in');i.textContent=acct().name.split(' ')[0]};
known();boot(w=>{if(w==='acct')known()}).catch(e=>console.warn(e));
