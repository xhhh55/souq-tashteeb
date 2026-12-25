// صفحة الهبوط: الغرفة هيكل، تنصبغ وتنفرش، والزبون يختار لون حايطها
import {$,$$,reduce,boot,acct,store} from './core.js';import {SPACES} from './data.js';import {fileOf} from './route.js';
import {dress,pots,walk,drag,before,afterBefore,TAGS} from './room.js';import {theme,mine,paint} from './paint.js';import './glass.js';
/* الروابط القديمة (#item-… على الجذر) تروح لصفحتها */
{const f=fileOf(location.hash.slice(1));if(f)location.replace(f)}
const hero=$('#hero'),hk=$('#hkl'),bt=$('#hk');
theme('shathri');$('#pt').innerHTML=pots('shathri');
/* لون الزبون من زيارته السابقة يصير على الحايط قبل ما ينكشف */
if(mine()){const p=paint(mine());hero.dataset.p=p.k;for(const[k,v]of[['--rc',p.c],['--ro',p.on],['--rl',p.l]])hero.style.setProperty(k,v)}
const bare=on=>{hk.removeAttribute('data-go');hk.toggleAttribute('data-off',!on);bt.setAttribute('aria-pressed',on);bt.textContent=on?'شوفها مفروشة':'شوفها هيكل'};
/* الرولة تشتغل مرة وحدة بالزيارة، بعد ما تجهز الصورتين */
const seen=store.ses('hkl',0);if(reduce||seen)bare(false);else{store.ses('hkl',0,1);const im=$$('img',hero);Promise.race([Promise.all(im.map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]).then(()=>{hk.dataset.go=''});hk.addEventListener('animationend',()=>bare(false))}
bt.onclick=()=>bare(bt.getAttribute('aria-pressed')!=='true');
const put=()=>dress(hero,{tags:TAGS.beit,pg:'product.html'});put();document.addEventListener('tall',put);
$('#wk').innerHTML=walk(['living','cafe','roof','bath','salon','kitchen','store','bed','rest','garden','office','hall','kids','gym','facade','structure'].map(k=>[k,SPACES[k].n]),'departments.html');drag($('.walk'));
$('#stu').outerHTML=before('studio.html');afterBefore();
/* إذا الزبون مسجّل، الزر ياخذه لحسابه */
const known=()=>{const n=acct()?.name;if(n)$('.l-in').textContent=n.split(' ')[0]};
known();boot(w=>{if(w==='acct')known();if(w==='shops'||w==='hide')put()}).catch(e=>console.warn(e));
