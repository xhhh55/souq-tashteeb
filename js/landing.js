// صفحة الهبوط: الغرفة هيكل، تنصبغ وتنفرش، والزبون يختار لون حايطها
import {$,$$,reduce,boot,acct,store} from './core.js';import {SPACES} from './data.js';import {fileOf} from './route.js';
import {dress,lights,pots,walk,drag,before,afterBefore,TAGS} from './room.js';import {theme,mine,paint} from './paint.js';import './glass.js';import './move.js';
/* الروابط القديمة (#item-… على الجذر) تروح لصفحتها */
{const f=fileOf(location.hash.slice(1));if(f)location.replace(f)}
const hero=$('#hero'),hk=$('#hkl'),bt=$('#hk');
theme('shathri');$('#pt').innerHTML=pots('shathri',1);
/* لون الزبون من زيارته السابقة يصير على الحايط قبل ما ينكشف */
if(mine()){const p=paint(mine());hero.dataset.p=p.k;for(const[k,v]of[['--rc',p.c],['--ro',p.on],['--rl',p.l]])hero.style.setProperty(k,v)}
const bare=on=>{hk.removeAttribute('data-go');hk.toggleAttribute('data-off',!on);bt.setAttribute('aria-pressed',on);bt.textContent=on?'شوفها مفروشة':'شوفها هيكل'};
/* الرولة تشتغل مرة وحدة بالزيارة، بعد ما تجهز الصورتين */
const seen=store.ses('hkl',0);if(reduce||seen)bare(false);else{store.ses('hkl',0,1);const im=$$('img',hero);Promise.race([Promise.all(im.map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]).then(()=>{hk.dataset.go=''});hk.addEventListener('animationend',()=>bare(false))}
bt.onclick=()=>bare(bt.getAttribute('aria-pressed')!=='true');
lights();
const put=()=>dress(hero,{tags:TAGS.beit,pg:'product.html'});put();document.addEventListener('tall',put);
$('#wk').innerHTML=walk(['living','cafe','roof','bath','salon','kitchen','store','bed','rest','garden','office','hall','kids','gym','facade','structure'].map(k=>[k,SPACES[k].n]),'departments.html');drag($('.walk'));
$('#stu').outerHTML=before('studio.html');afterBefore();
/* أشكال الصالة: تنجاب بس لما الزبون يوصل يمها. تبدي بشكل غير اللي شافه فوق */
{const l=$('#lk'),go=async()=>{const{lookBox,afterSet,setIn,LO0}=await import('./pages.js');LO0('living',3);l.innerHTML=lookBox('living');afterSet(l);setIn('living',l)};const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();go().catch(()=>l.closest('section').remove())}},{rootMargin:'700px 0px'});o.observe(l)}
/* روابط الصفحات المشتركة مكتوبة #…، فتروح لملفها */
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const f=fileOf(a.getAttribute('href').slice(1));if(!f)return;e.preventDefault();if(a.dataset.dress)sessionStorage.setItem('tsh_dress',a.dataset.dress);location.href=f});
/* إذا الزبون مسجّل، الزر ياخذه لحسابه */
const known=()=>{const n=acct()?.name;if(n)$('.l-in').textContent=n.split(' ')[0]};
known();boot(w=>{if(w==='acct')known();if(w==='shops'||w==='hide')put()}).catch(e=>console.warn(e));
/* بعد ما تهدأ الصفحة: ملفات المتجر تنزل، حتى أول ضغطة تفتح فوراً */
if(!navigator.connection?.saveData)addEventListener('load',()=>setTimeout(()=>Promise.all(['main','home','house','order','account','list','find','pages','looks','sets','size','live'].map(f=>new Promise((r,x)=>{const l=document.createElement('link');l.rel='modulepreload';l.href=`js/${f}.js`;l.onload=r;l.onerror=x;document.head.append(l)}))).then(()=>sessionStorage.setItem('tsh_hot',1)).catch(()=>{}),1800));
