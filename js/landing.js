// صفحة الهبوط: فيديو الغرفة، وكل قطعة بيه يطلع سعرها من تنزل بمكانها
import {$,$$,esc,fmt,ic,reduce,items,boot,acct} from './core.js';import {size,ratio} from './size.js';import {fileOf} from './route.js';import './glass.js';
/* الروابط القديمة (#item-… على الجذر) تروح لصفحتها */
{const f=fileOf(location.hash.slice(1));if(f)location.replace(f)}
const low=im=>items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];
/* [القطعة، الثانية اللي تنزل بيها، النقطة على القطعة بالعريض %، وبالطولي %] */
const TG=[['parq_herring',4.3,[17,88],[50,86]],['slats',5.8,[38.6,40],[24,42]],['sofa2',6.7,[50,62],[55,58]],['lounge',7.7,[82.5,64],null],['coffee2',8,[53.5,73],[57,65.5]],['plant',8.6,[22.4,54],null],['mirror2',8.9,[87,43],null],['globe',10,[57.2,39.5],[63.4,45]]];
const film=$('#film'),fv=$('#fv'),mv=$('#mv'),im=$('img',fv),box=$('#tags'),pb=$('#fpl'),tall=matchMedia('(max-aspect-ratio:1/1)');
let ended=false,src='';
const tags=()=>{const p=tall.matches;box.innerHTML=TG.map(([k,t,w,h])=>{const x=low(k),q=p?h:w;return x&&q?`<a class="pt" data-t="${t}" data-x="${q[0]}" data-y="${q[1]}" href="product.html#item-${esc(x.id)}"><span><b>${esc(x.n)}</b>${fmt(x.p)}<small> د.ع${x.u==='قطعة'?'':' / '+esc(x.u)}</small></span></a>`:''}).join('');show()};
/* بطاقة آخر قطعة مفتوحة، والباقي نقطة تنفتح باللمس أو الماوس */
let op=null;const show=()=>{const t=ended||!src?1e3:mv.currentTime,l=$$('.pt',box);let last=null;l.forEach(a=>{const on=t>=+a.dataset.t;a.toggleAttribute('data-on',on);a.tabIndex=on?0:-1;if(on&&(!last||+a.dataset.t>+last.dataset.t))last=a});if(ended||!src)last=l.find(a=>a.dataset.t==='6.7');l.forEach(a=>a.toggleAttribute('data-op',a===(op||last)))};
box.addEventListener('click',e=>{const a=e.target.closest('.pt');if(!a||a.hasAttribute('data-op')||matchMedia('(hover:hover)').matches)return;e.preventDefault();op=a;show()});
/* الأسعار ثابتة على قطعها مهما انقصّ الفيديو من الأطراف */
const lay=()=>{const p=tall.matches,a=p?9/16:16/9,W=fv.clientWidth,H=fv.clientHeight,w=Math.max(W,H*a),h=w/a,L=(W-w)/2,T=(H-h)*(p?.8:.62);$$('.pt',box).forEach(e=>{const x=L+e.dataset.x/100*w,y=T+e.dataset.y/100*h,b=e.firstElementChild.offsetWidth/2+12;e.hidden=x<22||x>W-22||y<30||y>H-26;e.style.left=x+'px';e.style.top=y+'px';e.style.setProperty('--dx',Math.max(b-x,Math.min(0,W-b-x))+'px');e.toggleAttribute('data-dn',y<110)})};
const btn=()=>{const m=!src?'':ended?'undo':mv.paused?'play':'pause';pb.hidden=!m;if(m){pb.innerHTML=ic(m);pb.setAttribute('aria-label',{undo:'شغّل الفيديو من البداية',play:'شغّل الفيديو',pause:'أوقف الفيديو'}[m])}};
/* 4K إذا الشاشة تستاهل والجهاز يشغّله بلا تقطيع، وإلا 1080 */
const can=async()=>{const n=navigator.connection;if(Math.max(screen.width,innerWidth)*devicePixelRatio<1900||n&&(n.saveData||n.downlink<8||n.effectiveType!=='4g'))return false;try{const r=await navigator.mediaCapabilities.decodingInfo({type:'file',video:{contentType:'video/mp4; codecs="avc1.640033"',width:3840,height:2160,bitrate:9e6,framerate:24}});return r.supported&&r.smooth&&r.powerEfficient}catch{return false}};
const set=(s,at=0)=>{src=s;ended=false;mv.src='video/'+s+'.mp4';if(at)mv.currentTime=at;mv.play().catch(()=>{btn()});btn();show()};
/* بلا فيديو: الغرفة كاملة بدل الهيكل */
const still=()=>{const d=tall.matches?'-p':'';$$('source',fv).forEach(x=>x.remove());im.src=`img/v/film${d}.webp`};
async function pick(){if(reduce||navigator.connection?.saveData){still();btn();show();return}const s=tall.matches?'room-tall':await can()?'room-4k':'room-hd';if(s!==src)set(s)}
mv.onplaying=()=>{fv.dataset.on='';op=null;btn()};mv.onpause=btn;mv.ontimeupdate=show;mv.onended=()=>{ended=true;btn();show()};
mv.onerror=()=>{if(src==='room-4k')set('room-hd');else{src='';delete fv.dataset.on;still();btn();show()}};
/* إذا الـ4K تعب الجهاز، يكمل بـ1080 من نفس الثانية */
let slow=0,ld=0;const watch=setInterval(()=>{if(ended||src!=='room-4k')return;const q=mv.getVideoPlaybackQuality?.();if(q&&q.totalVideoFrames>40&&(q.droppedVideoFrames-ld)>6)slow++;ld=q?.droppedVideoFrames||0;if(mv.readyState<3&&!mv.paused)slow++;if(slow>1){clearInterval(watch);set('room-hd',mv.currentTime)}},1000);
pb.onclick=()=>{if(ended)set(src);else mv.paused?mv.play():mv.pause()};
new IntersectionObserver(([e])=>{if(!src||ended)return;e.isIntersecting?mv.play().catch(()=>{}):mv.pause()},{threshold:.15}).observe(film);
addEventListener('resize',lay);tall.addEventListener('change',()=>{src='';tags();lay();pick()});tags();lay();pick();
/* الصف الطويل: كل قطعة بارتفاعها بالسنتيمتر على نفس المقياس، من الأرض للسقف */
const RW=['door2','plant2','sofa3','lamp','coffee2','chand2','dtable','fridge','mirror2','vanity','shower2','arm3','globe','cafeset','coffeebar','espresso','barber2','station','rack','cement','ladder','outset','grill','palm'];
const row=()=>{const l=RW.map(low).filter(Boolean),g=$('#pano');g.innerHTML=`<div class="pn"><div class="pg" aria-hidden="true"><ol class="rule">${[50,100,150,200,250].map(n=>`<li style="--n:${n}"></li>`).join('')}</ol></div>${l.map(x=>{const z=size(x);return `<a href="product.html#item-${esc(x.id)}" data-m="${z.m}" style="--h:${z.h};--r:${ratio(x.im)}"><i><img src="img/q/${x.im}.webp" alt="" loading="lazy"></i><b>${esc(x.n)}</b><span>${fmt(x.p)} <small>د.ع</small></span><em>${z.h} سم</em></a>`}).join('')}</div>`;
 /* سحب بالماوس، وباللمس السحب طبيعي */
 let x0=null,s0=0,mv=0;g.onpointerdown=e=>{if(e.pointerType==='mouse'&&!e.button){x0=e.clientX;s0=g.scrollLeft;mv=0}};g.onpointermove=e=>{if(x0===null)return;mv=Math.max(mv,Math.abs(e.clientX-x0));if(mv>4)g.scrollLeft=s0-(e.clientX-x0)};g.onpointerup=g.onpointerleave=()=>{x0=null};g.ondragstart=e=>e.preventDefault();g.onclick=e=>{if(mv>4)e.preventDefault()}};row();
/* إذا الزبون مسجّل، الزر ياخذه لحسابه */
const known=()=>{const n=acct()?.name;if(!n)return;$$('[data-enter]').forEach(a=>a.remove());$('.l-in').textContent=n.split(' ')[0]};
known();boot(w=>{if(w==='acct')known();if(w==='shops'||w==='hide'){row();tags();lay()}}).catch(e=>console.warn(e));
