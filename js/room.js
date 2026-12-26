// الغرفة: صورة مصوّرة، حايطها ينصبغ والعنوان مكتوب عليه، وكل غرض بيها ينشرى
import {$,$$,esc,fmt,ic,items,reduce,store} from './core.js';
import {PAINTS,paint,pick,choose} from './paint.js';
import {RM} from './rooms.js';import {LK} from './looks.js';import {SETS} from './sets.js';
export const low=im=>items().filter(x=>x.im===im&&x.st!==0).sort((a,b)=>a.p-b.p)[0];
/* كل مكان وغرفته وصبغه. الغرف الفارغة fadi للأقسام والمحلات والمنتج */
export const SCN={living:['beit','shathri'],kitchen:['matbakh','mishmish'],bath:['hammam','nili'],bed:['nawm','badhinjan'],kids:['atfal','tabuq'],hall:['madkhal','rumman'],roof:['hosh','shathri'],garden:['hadiqa','nili'],facade:['wajha','mishmish'],structure:['asas','juss'],cafe:['cafe','rumman'],rest:['mata','nakhil'],store:['mahal','tabuq'],office:['maktab','nakhil'],salon:['halaq','badhinjan'],gym:['nadi','nili']};
export const EMPTY=['fadi','fadi2','fadi3','fadi4','fadi5'];
/* القطع اللي سعرها يبين من البداية */
export const TAGS={beit:['sofa7','arm7'],matbakh:['kitchen','dtable'],hammam:['vanity','mirror2'],nawm:['bed','dresser'],atfal:['bunk','kdesk'],madkhal:['cconsole','gclock'],hosh:['outset','plant2'],hadiqa:['swing','palm'],wajha:['door2','bench2'],asas:['cement','ladder'],cafe:['coffeebar','cafeset'],mata:['booth','chand2'],mahal:['gondola','cashier'],maktab:['desk','shelf2'],halaq:['barber2','station'],nadi:['treadmill','dumbbell'],sabugh:['paint_color','ladder'],mawad:['marble_mosul','slats']};
export const base=k=>k.replace(/_\d+$/,'');
const tallQ=matchMedia('(max-aspect-ratio:1/1)');
/* v: w عريضة، t طولية، بلا قيمة = حسب الشاشة. fix: صبغها ثابت وما يتبدل ويا اختيار الزبون */
const set0=(n,v)=>v==='t'?`img/r/${n}_t6.webp 640w, img/r/${n}_t.webp 960w`:`img/r/${n}_w9.webp 960w, img/r/${n}_w.webp 1920w`;
/* نهار وليل: نفس الغرفة مصوّرة مرتين بنفس الكاميرا، فالقناع والعنوان وحدود الأغراض نفسها. الزبون يطفي ويشغل الضوه بكل الغرف سوى */
const NT=new Set('asas atfal beit cafe hadiqa halaq hammam hosh madkhal mahal maktab mata matbakh nadi nawm sabugh wajha'.split(' '));let nite=store.get('tsh_night',0)===1;
const nm=(s,on)=>s.replace(/_n?(?=[wt]\d?\.webp)/g,on?'_n':'_'),hasN=e=>NT.has(e.dataset.n)&&!e.matches('.lk,[data-day],.lkb>:not(:last-child)');
const ntT=()=>`${ic(nite?'sun':'moon')}<span>${nite?'بالنهار':'بالليل'}</span>`;
const ntUI=()=>$$('.ntb').forEach(b=>{b.innerHTML=ntT();b.hidden=!$$('.jd',b.closest('#hset,.spw,.lnd')||document).some(hasN)});
/* الصورة الثانية تنزل فوق الأولى وتبين على مهلها، مثل ضوه يشتغل */
async function light(e){const on=nite&&hasN(e);if((e._on??e.hasAttribute('data-nt'))===on)return;e._on=on;const l=$$(':scope>picture',e),a=l[0];if(!a)return;const t=e._lt=(e._lt||0)+1;l.slice(1).forEach(x=>x.replaceWith());
 a.insertAdjacentHTML('afterend',nm(a.outerHTML,on));const b=a.nextElementSibling,im=$('img',b),r=e.getBoundingClientRect(),see=!reduce&&r.width&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,flip=()=>{if(on)e.dataset.nt=1;else e.removeAttribute('data-nt')};
 if(!see){a.replaceWith();flip();return}im.loading='eager';im.style.opacity=0;await Promise.race([im.decode().catch(()=>{}),new Promise(r=>setTimeout(r,5000))]);if(t!==e._lt)return;flip();im.style.opacity='';im.animate({opacity:[0,1]},{duration:900,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=()=>{if(t===e._lt)a.replaceWith()}}
export const lights=()=>{ntUI();return Promise.all($$('.jd').map(light))};
export function room(n,o={}){const nt=nite&&!o.day&&NT.has(n),set=(n,v)=>nm(set0(n,v),nt),p=paint(o.fix?o.p:pick(o.p)),d=o.v||'',L=o.sizes||'100vw',v=d||'w',el=o.el||'div',tag=o.tag||'h1';
 return `<${el} class="jd k-${n} ${o.cls||''}" data-n="${n}" data-v="${d}" ${o.m?`data-m="${o.m}"`:''} ${o.fix?'data-fix':''} ${o.day?'data-day':''} ${nt?'data-nt="1"':''} data-p="${p.k}" style="--rc:${p.c};--ro:${p.on};--rl:${p.l}"><picture>${d?'':`<source media="(max-aspect-ratio:1/1)" srcset="${set(n,'t')}" sizes="${L}">`}<img src="img/r/${n}_${nt?'n':''}${v==='t'?'t6':'w9'}.webp" srcset="${set(n,v)}" sizes="${L}" alt="${esc(o.alt||'')}" width="${v==='t'?960:1920}" height="${v==='t'?1440:1080}" ${o.now?'fetchpriority="high"':'loading="lazy"'} decoding="async"></picture><div class="sbg">${o.t?`<${tag}>${o.t}</${tag}>`:''}</div><i class="shm" aria-hidden="true"></i>${o.x||''}</${el}>`}
/* الأشكال: نفس المكان بأطقم الاستوديو، مصوّرة وحايطها ينصبغ. أول شكل هو غرفة المكان نفسها */
const CAT={living:'living',kitchen:'eat',bath:'bath',bed:'bed',cafe:'cafe',rest:'rest',store:'store',office:'office',salon:'salon'},OWN={hall:['qa11'],roof:['br5','br1'],garden:['br6','br2','br3'],facade:['br4']};
export const RMK={living:'s_living',kitchen:'s_kitchen',bath:'s_bath',bed:'s_bed',kids:'s_bed',hall:'s_living',roof:'s_roof',garden:'s_garden',facade:'s_facade',cafe:'s_cafe',rest:'s_rest',store:'s_store',office:'s_office',salon:'s_salon',gym:'s_store'};
export const LOOKS=k=>[SCN[k][0],...(OWN[k]||Object.keys(SETS).filter(q=>SETS[q][1]===CAT[k]&&q!=='qa11')).filter(q=>LK[q])];
/* رابط القناع كامل، لأن المتغيّر ينقرا من ملف الستايل */
const far=f=>new URL('img/l/'+f,document.baseURI).href,lset=(n,v)=>v==='t'?`img/l/${n}_ts.webp 600w, img/l/${n}_t.webp 960w`:`img/l/${n}_ws.webp 840w, img/l/${n}_w.webp 1440w`;
export function look(n,o={}){const p=paint(o.p||SETS[n]?.[2]),d=o.v||'',L=o.sizes||'100vw',v=d||'w',el=o.el||'div',tag=o.tag||'h1';
 return `<${el} class="jd lk ${o.cls||''}" data-n="${n}" data-v="${d}" ${o.fix?'data-fix':''} data-p="${p.k}" style="--rc:${p.c};--ro:${p.on};--rl:0;--mw:url(${far(`${n}_${v}k.webp`)});--mt:url(${far(`${n}_${d||'t'}k.webp`)})"><picture>${d?'':`<source media="(max-aspect-ratio:1/1)" srcset="${lset(n,'t')}" sizes="${L}">`}<img src="img/l/${n}_${v}s.webp" srcset="${lset(n,v)}" sizes="${L}" alt="${esc(o.alt||'')}" width="${v==='t'?960:1440}" height="${v==='t'?1280:960}" ${o.now?'fetchpriority="high"':'loading="lazy"'} decoding="async"></picture><div class="sbg">${o.t?`<${tag}>${o.t}</${tag}>`:''}</div>${o.x||''}</${el}>`}
/* شكل ثاني ينزل فوق الأول بشرايط الرولة */
const strip=t=>`polygon(${Array.from({length:8},(_,i)=>{const y=Math.max(0,Math.min(100,(t*1.7-i*.1)*100));return`${100-i*12.5}% ${y}%,${87.5-i*12.5}% ${y}%`}).join()},0% 0%,100% 0%)`;
const got=u=>new Promise(r=>{const i=new Image;i.onload=i.onerror=r;i.src=u});
export async function swap(box,html){const my=box._w=(box._w||0)+1,d=document.createElement('div');d.innerHTML=html;const n=d.firstElementChild,im=n.querySelector('img');im.loading='eager';n.style.clipPath=strip(0);box.append(n);const t=tallQ.matches&&!n.dataset.v,m=n.style.getPropertyValue(t?'--mt':'--mw').slice(4,-1);
 await Promise.race([Promise.all([im.decode().catch(()=>{}),m&&got(m)]),new Promise(r=>setTimeout(r,4000))]);if(my!==box._w||!box.isConnected){n.remove();return null}
 const end=()=>{n.style.clipPath='';box.replaceChildren(n)};if(reduce)end();else{n.animate({clipPath:Array.from({length:12},(_,i)=>strip(i/11))},{duration:760,easing:'cubic-bezier(.45,.05,.35,1)'}).onfinish=()=>{if(my===box._w)end()};n.style.clipPath='inset(0)'}return n}
/* أغراض الغرفة: حدود كل غرض على الصورة، وسعره فوقه */
const vOf=el=>el.dataset.v||(tallQ.matches?'t':'w');
const parts=(n,v,tags)=>{const seen=new Set;return(RM[n]?.[v]||[]).map(([k,d,x,y],i)=>{const im=base(k),it=low(im);if(!it)return null;const first=!seen.has(im);seen.add(im);return{im,d,x,y,it,i,first,op:first&&tags.includes(im)}}).filter(Boolean)};
/* قطع الطقم ويا عددها: كرسيين يعني سعرين */
const inSet=n=>{const m=new Map;for(const[k]of SETS[n][3])m.set(k,(m.get(k)||0)+1);return[...m].map(([im,n])=>({im,it:low(im),n})).filter(r=>r.it)};
export const inRoom=n=>{if(SETS[n])return inSet(n);const s=new Set;return[...(RM[n]?.w||[]),...(RM[n]?.t||[])].map(r=>base(r[0])).filter(k=>!s.has(k)&&s.add(k)).map(im=>({im,it:low(im)})).filter(r=>r.it)};
/* بالأشكال: يبين سعر أهم قطعة، وأبعد وحدة عنها */
const main2=(l=[],one)=>{const q=l.filter(r=>!/^rug/.test(r[0])&&r[2]>90&&r[2]<910),a=q[0];if(!a)return[];if(one)return[a[0]];const b=q.slice(1).sort((x,y)=>Math.hypot(y[2]-a[2],y[3]-a[3])-Math.hypot(x[2]-a[2],x[3]-a[3]))[0];return b?[a[0],b[0]]:[a[0]]};
const ro=new ResizeObserver(l=>l.forEach(({target:e})=>e.isConnected?e._lay?.():ro.unobserve(e)));
export async function dress(el,{tags=[],pg='',off=null}={}){
 ntUI();const n=el.dataset.n,lk=el.classList.contains('lk');if(lk&&!RM[n]){try{RM[n]=await(await fetch(`img/l/${n}.json`)).json()}catch{return}if(!el.isConnected)return}el.querySelector('.ovl')?.remove();el.querySelector('.tgs')?.remove();
 const v=vOf(el),H=lk?(v==='t'?1333.3:666.7):v==='t'?1500:562.5;if(lk&&!tags.length)tags=main2(RM[n][v],el.clientWidth<700);const l=parts(n,v,tags);if(!l.length)return;
 el.insertAdjacentHTML('beforeend',`<svg class="ovl" viewBox="0 0 1000 ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${l.map(r=>`<path d="${r.d}" data-im="${r.im}" ${off?.has(r.im)?'data-off':''}/>`).join('')}</svg><div class="tgs">${l.filter(r=>r.first).map(r=>`<a class="spt" href="${pg}#item-${esc(r.it.id)}" data-im="${r.im}" data-x="${r.x}" data-y="${r.y}" ${r.op?'data-op':''} ${off?.has(r.im)?'hidden':''}><span><b>${esc(r.it.n)}</b>${fmt(r.it.p)} <small>د.ع${r.it.u==='قطعة'?'':` / ${esc(r.it.u)}`}</small></span></a>`).join('')}</div>`);
 const svg=el.querySelector('.ovl'),box=el.querySelector('.tgs'),tg=im=>box.querySelector(`[data-im="${im}"]`),hov=matchMedia('(hover:hover)');
 const ttl=el.querySelector('.sbg>:is(h1,h2,b)'),lay=()=>{const W=el.clientWidth,h=el.clientHeight,tl=ttl?.offsetLeft,tr=ttl?tl+ttl.offsetWidth:0,tb=ttl?ttl.offsetTop+ttl.offsetHeight:0,s=Math.max(W/1000,h/H),ox=(W-1000*s)/2,oy=h-H*s;$$('.spt',box).forEach(a=>{const x=ox+a.dataset.x*s,y=oy+a.dataset.y*s,b=a.firstElementChild.offsetWidth/2+12;a.toggleAttribute('data-out',x<20||x>W-20||y<24||y>h-10);a.style.left=x+'px';a.style.top=y+'px';a.style.setProperty('--dx',Math.max(b-x,Math.min(0,W-b-x))+'px');a.toggleAttribute('data-dn',y<190||ttl&&y-126<tb&&x+b>tl&&x-b<tr)})};
 const hot=im=>{$$('path',svg).forEach(p=>p.toggleAttribute('data-hot',p.dataset.im===im));$$('.spt',box).forEach(a=>a.toggleAttribute('data-hot',a.dataset.im===im))};
 svg.onpointermove=e=>{if(e.pointerType==='mouse')hot(e.target.dataset?.im)};el.onpointerleave=()=>hot(null);box.onpointerover=e=>{const a=e.target.closest('.spt');if(a&&e.pointerType==='mouse')hot(a.dataset.im)};box.onfocusin=e=>hot(e.target.closest('.spt')?.dataset.im);
 /* باللمس: أول ضغطة تفتح السعر، والثانية تفتح المنتج */
 const open=im=>{$$('.spt[data-op]',box).forEach(x=>x.removeAttribute('data-op'));hot(im);tg(im)?.setAttribute('data-op','')};
 svg.onclick=e=>{const im=e.target.dataset?.im,a=im&&tg(im);if(!a)return;hov.matches||a.hasAttribute('data-op')?a.click():open(im)};
 box.onclick=e=>{const a=e.target.closest('.spt');if(a&&e.isTrusted&&!hov.matches&&!a.hasAttribute('data-op')){e.preventDefault();e.stopPropagation();open(a.dataset.im)}};
 lay();/* المهم برّه الشاشة؟ يبين سعر أول غرض ظاهر */if(tags.length&&!box.querySelector('.spt[data-op]:not([data-out],[hidden])'))box.querySelector('.spt:not([data-out],[hidden])')?.setAttribute('data-op','');el._lay=lay;ro.observe(el)}
/* العلب: كل علبة لون، والحايط ينصبغ بالرولة */
export const pots=(k,nt)=>{const p=paint(pick(k));return `<div class="pots"><div role="radiogroup" aria-label="لون الحايط">${PAINTS.map((q,i)=>`<button type="button" role="radio" data-pot="${q.k}" style="--c:${q.c}" aria-checked="${q.k===p.k}" tabindex="${q.k===p.k||(!p.n&&!i)?0:-1}" aria-label="${q.n}"></button>`).join('')}</div><output>${p.n||'لون المحل'}</output>${nt?`<button type="button" class="btn gh2 sm ntb">${ntT()}</button>`:''}</div>`};
export const potOn=p=>$$('.pots').forEach(g=>{$$('[data-pot]',g).forEach((x,i)=>{const on=x.dataset.pot===p.k;x.setAttribute('aria-checked',on);x.tabIndex=on||!p.n&&!i?0:-1});g.querySelector('output').textContent=p.n||'لون المحل'});
export function roll(el,p){const s=el.querySelector('.sbg');if(!s||el.dataset.p===p.k)return;el.dataset.p=p.k;const strips=()=>s.querySelectorAll('i'),done=()=>{el.style.setProperty('--rc',p.c);strips().forEach(i=>i.remove())};strips().forEach(i=>i.remove());el.style.setProperty('--ro',p.on);el.style.setProperty('--rl',p.l);if(reduce||!s.offsetWidth){done();return}el.style.setProperty('--nc',p.c);s.insertAdjacentHTML('beforeend',Array.from({length:8},(_,i)=>`<i style="--i:${i}"></i>`).join(''));s.lastElementChild.addEventListener('animationend',done,{once:true})}
document.addEventListener('click',e=>{const l=e.target.closest('.ntb');if(l){nite=!nite;store.set('tsh_night',nite?1:0);l.setAttribute('aria-busy','true');lights().then(()=>l.removeAttribute('aria-busy'));return}const b=e.target.closest('[data-pot]');if(!b)return;const p=choose(b.dataset.pot);potOn(p);$$('.jd:not([data-fix])').forEach(x=>roll(x,p))});
document.addEventListener('keydown',e=>{const b=e.target.closest?.('[data-pot]'),d={ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[e.key];if(!b||!d)return;e.preventDefault();const l=[...b.parentElement.children],n=l[(l.indexOf(b)+d+l.length)%l.length];n.focus();n.click()});
/* صف الأماكن: غرف لازگة ببعض مثل شارع، وكل غرفة اسمها مكتوب على حايطها */
export const walk=(l,pg='')=>`<nav class="walk" aria-label="الأماكن">${l.map(([k,n])=>`<a href="${pg}#space-${k}">${room(SCN[k][0],{p:SCN[k][1],fix:1,v:'t',t:n,tag:'b',sizes:'(max-width:700px) 64vw, 26vw'})}</a>`).join('')}</nav>`;
/* الشريط بالماوس: ينسحب مثل اللمس، وزرين السابق وبعده يختفون بالطرف */
function arrows(g){const w=document.createElement('div');w.className='wkw';g.replaceWith(w);w.append(g);w.insertAdjacentHTML('beforeend',`<button type="button" data-wk="1" aria-label="ارجع">${ic('next')}</button><button type="button" data-wk="-1" aria-label="كمّل">${ic('next')}</button>`);
 const[a,b]=$$('[data-wk]',w),up=()=>{const m=g.scrollWidth-g.clientWidth,x=Math.abs(g.scrollLeft);a.hidden=x<8;b.hidden=x>m-8};
 w.onclick=e=>{const k=e.target.closest('[data-wk]');if(k)g.scrollBy({left:k.dataset.wk*g.clientWidth*.7,behavior:reduce?'auto':'smooth'})};g.addEventListener('scroll',up,{passive:true});new ResizeObserver(up).observe(g);up()}
export function drag(g){if(!g)return;if(matchMedia('(hover:hover)').matches)arrows(g);let x0=null,s0=0,mv=0;g.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.button){x0=e.clientX;s0=g.scrollLeft;mv=0}});g.addEventListener('pointermove',e=>{if(x0===null)return;mv=Math.max(mv,Math.abs(e.clientX-x0));if(mv>4)g.scrollLeft=s0-(e.clientX-x0)});for(const t of['pointerup','pointerleave'])g.addEventListener(t,()=>{x0=null});g.addEventListener('dragstart',e=>e.preventDefault());g.addEventListener('click',e=>{if(mv>4){e.preventDefault();e.stopPropagation()}},true)}
tallQ.addEventListener('change',()=>document.dispatchEvent(new Event('tall')));
/* نفس المحل: فارغ من جهة، وكافيه جاهز من جهة */
export const twins=(now,t='',tag='h1')=>`<div class="cmp" id="cmp" style="--x:42%">${room('cafe',{v:'w',p:'rumman',alt:'نفس المحل بعد ما انصبغ وانفرش',day:1,now,t,tag})}<img class="b4" src="img/r/cafe0_w9.webp" srcset="img/r/cafe0_w9.webp 960w, img/r/cafe0_w.webp 1920w" sizes="100vw" alt="محل فارغ" ${now?'':'loading="lazy"'} width="1920" height="1080"><i aria-hidden="true">${ic('move')}</i><input type="range" min="0" max="100" value="42" aria-label="قبل وبعد"></div>`;
export const before=(l='#studio')=>`<section class="ba">${twins(0,'صوّر مكانك وشوفه مفروش','h2')}<div class="ptb"><p>الأرضية والجدران والأثاث على صورتك، بمقاسها وسعرها.</p><a class="btn big" href="${l}">${ic('cam')}صوّر مكانك</a></div></section>`;
export const afterBefore=()=>{const c=$('#cmp');if(c)$('input',c).oninput=e=>c.style.setProperty('--x',e.target.value+'%')};
