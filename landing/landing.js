// الصفحة التعريفية: غرفة تكمل مع النزول، وحسابها من أسعار السوق نفسها
import {$,$$,esc,fmt,items,same,home,saveHome,addSpace,boot,reduce,inSpace} from '../js/core.js';
import {SPACES} from '../js/data.js';
const mob=matchMedia('(max-width:820px)');
let A=25,still=reduce;
/* قطع المشهد: وين تبين بالنزول، وشكد تحتاج */
const walls=()=>4*Math.sqrt(A)*3;
const KIT=[
 {im:'parq_herring',at:.25,q:()=>A,t:q=>`${fmt(q)} م²`},
 {im:'paint_color',at:.53,q:()=>Math.max(1,Math.ceil(walls()/45)),t:q=>`${q===1?'سطل واحد':q===2?'سطلين':q+' سطول'} لـ${Math.round(walls())} م² جدران تقريباً`},
 {im:'art',at:.63},{im:'lamp',at:.7},{im:'plant',at:.77},{im:'rug',at:.87},{im:'sofa',at:.9},{im:'coffee',at:.93}];
const pick=im=>{const x=items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];return x&&same(x)[0]};
let L=[],shown=0,cur=0;
const build=()=>{L=KIT.map(k=>({...k,x:pick(k.im)})).filter(k=>k.x);$('#lines').innerHTML=L.map((k,i)=>`<li data-i="${i}"><a href="../#item-${esc(k.x.id)}">${esc(k.x.n)}</a><b></b><small></small></li>`).join('');$('#take').hidden=!L.length;price();shown=-1;draw()};
function price(){L.forEach((k,i)=>{k.n=k.q?k.q():1;const li=$(`[data-i="${i}"]`);$('b',li).textContent=fmt(k.x.p*k.n);$('small',li).textContent=(k.t?k.t(k.n)+'، ':'')+k.x.shop.name});$('#arv').textContent=A+' م²'}
/* العدّاد يلحق المجموع */
let to=0,now=0,raf=0;const tick=()=>{now+=(to-now)*.16;if(Math.abs(to-now)<500)now=to;$('#sum').textContent=fmt(Math.round(now/250)*250);raf=now===to?0:requestAnimationFrame(tick)};
const sum=v=>{to=v;if(still){now=v;$('#sum').textContent=fmt(v)}else if(!raf)raf=requestAnimationFrame(tick)};
const lay=n=>$(`[data-l="${n}"]`),cl=(p,a,b)=>Math.min(1,Math.max(0,(p-a)/(b-a))),ez=t=>t*t*(3-2*t);
function draw(){const p=cur;let t;
 t=ez(cl(p,.1,.32));lay('s1').style.cssText=`opacity:${t?1:0};clip-path:polygon(0 ${100-52*t}%,100% ${100-52*t+8*(1-t)}%,100% 100%,0 100%)`; // الأرضية من عتبة الباب للشباك
 t=ez(cl(p,.36,.55));lay('s2').style.cssText=`opacity:${t?1:0};clip-path:polygon(${100-112*t}% 0,100% 0,100% 100%,${112-112*t}% 100%)`; // الصبغ من اليمين لليسار
 for(const[k,a]of[['art',.6],['lamp',.67],['plant',.74]]){t=ez(cl(p,a,a+.05));lay(k).style.cssText=`opacity:${t};translate:0 ${(1-t)*(k==='art'?-3:-2)}%`}
 t=ez(cl(p,.82,.92));lay('s3').style.cssText=`opacity:${t}`;
 const n=L.filter(k=>p>=k.at).length;if(n!==shown||still){shown=n;L.forEach((k,i)=>$(`[data-i="${i}"]`).classList.toggle('on',p>=k.at));sum(L.reduce((a,k)=>a+(p>=k.at?k.x.p*k.n:0),0));$('#lines').scrollTop=1e5;$('.hint').classList.toggle('off',n>0);$('.go').classList.toggle('on',n===L.length&&n>0)}
 const g=p<.25?0:p<.53?1:p<.6?2:3;$$('.l-stp button').forEach((b,i)=>b.toggleAttribute('aria-current',i===g));$('.l-pin h1').classList.toggle('off',p>.08)}
let sw=0;const run=$('#run'),onS=()=>{if(sw||still)return;sw=requestAnimationFrame(()=>{sw=0;const r=run.getBoundingClientRect(),h=r.height-innerHeight;cur=Math.min(1,Math.max(0,-r.top/h/.94));draw()})};
$('.l-stp').onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=+b.dataset.g;if(still){cur=v;draw();return}scrollTo({top:run.offsetTop+v*(run.offsetHeight-innerHeight)*.95,behavior:'smooth'})};
$('#ar').oninput=e=>{A=+e.target.value;price();shown=-1;draw()};
$('#take').onclick=()=>{const s=addSpace('living');for(const k of L)s.items[k.x.id]=k.n;saveHome();location.href='../#cart'};
/* صور المراحل تنزل بعد الأولى */
for(const i of $$('[data-l]')){const n=i.dataset.l;i.sizes='(max-width:820px) 100vw,62vw';i.srcset=`../img/l/${n}m.webp 1000w,../img/l/${n}.webp 1600w`}
/* المقارنة: القطع اللي عند أكثر من محل، والأكبر فرق أولاً */
let ci='';
function comp(){const m=new Map;for(const x of items()){if(!x.im)continue;const l=same(x);if(l.length>1&&!m.has(l[0].id))m.set(l[0].id,l)}const C=[...m.values()].sort((a,b)=>(b.at(-1).p-b[0].p)-(a.at(-1).p-a[0].p)).slice(0,5);$('#cmp').hidden=!C.length;if(!C.length)return;const c=C.find(l=>l[0].im===ci)||C[0],lo=c[0].p;ci=c[0].im;
 $('#cmi').innerHTML=`<img src="../img/g/${esc(ci)}.webp" alt="${esc(c[0].n)}" width="560" height="560" loading="lazy">`;$('#cmt').innerHTML=C.map(l=>`<button data-c="${esc(l[0].im)}" aria-pressed="${l===c}">${esc(l[0].n)}</button>`).join('');
 $('#cml').innerHTML=c.slice(0,5).map((x,i)=>`<li><a href="../#item-${esc(x.id)}"><span>${esc(x.shop.name)}</span><small>${i?`أغلى بـ${fmt(x.p-lo)}`:'الأرخص'}، ${esc(x.shop.area)}</small><b>${fmt(x.p)}</b></a></li>`).join('')}
$('#cmt').onclick=e=>{const b=e.target.closest('[data-c]');if(b){ci=b.dataset.c;comp();$(`[data-c="${CSS.escape(ci)}"]`).focus()}};
const M='marble_green zellige parq_herring glaze slats terrazzo marble_carrara brick parq_walnut microcement stone marble_mosul'.split(' ');
const mats=()=>{const l=M.map(pick).filter(Boolean);$('#mats').hidden=!l.length;$('#mt').innerHTML=l.map((x,i)=>`<a href="../#item-${esc(x.id)}" class="${i%6===0?'w':''}"><img src="../img/g/${esc(x.im)}.webp" alt="" loading="lazy" width="560" height="560"><span>${esc(x.n)}<small>${fmt(x.p)} د.ع / ${esc(x.u)}</small></span></a>`).join('')};
$('#sen').innerHTML='تجهّز '+[['living','بيت','house'],...['cafe','rest','store','office','salon','gym'].map(k=>[k,SPACES[k].n,'space-'+k])].map(([k,n,h],i,a)=>`${i===a.length-1?'أو ':''}<a href="../#${h}"><img src="../img/t/${k}.webp" alt="" loading="lazy" width="480" height="270">${n}</a>`).join('، ').replace(/، أو/,' أو')+'، من مكان واحد.';
const mode=()=>{document.documentElement.classList.toggle('still',still);if(still){cur=1;draw()}};
const all=()=>{build();comp();mats()};all();mode();addEventListener('scroll',onS,{passive:true});addEventListener('resize',onS);onS();
boot(w=>{if(w==='orders')return;const s=items().length;if(s!==all.n){all.n=s;all();mode();onS()}});all.n=items().length;
