// الانتقال بين الصفحات: الغرفة أو القطعة اللي ضغطها الزبون تكبر من مكانها لحد ما تصير الصفحة. بلا مكتبة، والمتصفح القديم ينتقل عادي
import {$,$$,reduce} from './core.js';
const seen=e=>{if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?e:null};
const isI=h=>/^item-/.test(h),isR=h=>/^(space|shop)-/.test(h);
/* الصفحة نفسها: صورة المنتج، أو غرفة المكان والمحل */
const main=h=>isI(h)?['pd',seen($('.it .fig img')||$('.itm.ph>img'))]:isR(h)?['rm',seen($('[data-p=space] .spw .lkb')||$('.shf'))]:null;
/* البطاقة اللي تودّي لهاي الصفحة */
const inCard=(a,h)=>!a?null:isI(h)?['pd',seen($('img',a.closest('.pc,.rw,.li,.w3')||a))]:isR(h)?['rm',seen($('.jd',a))]:null;
const card=h=>{for(const a of $$(`a[href$="#${CSS.escape(h)}"]`)){const q=inCard(a,h);if(q?.[1])return q}return null};
let hit=null;document.addEventListener('click',e=>{const a=e.target.closest?.('a[href*="#"]');hit=a?{a,h:a.hash.slice(1)}:null},true);
let on=[];const clear=()=>{on.forEach(e=>e.style.viewTransitionName='');on=[]},name=q=>{clear();if(q?.[1]){q[1].style.viewTransitionName=q[0];on=[q[1]]}};
const out=(h,to,back)=>name(back?main(h):hit?.h===to?inCard(hit.a,to):null),into=(h,from,back)=>name(back?card(from):main(h));
/* نفس الملف: الصفحة تتبدل بلا تحميل */
export function turn(from,to,back,run){if(!document.startViewTransition||reduce||document.hidden)return run();out(from,to,back);
 const t=document.startViewTransition(()=>{clear();run();into(to,from,back)});t.ready.catch(()=>{});t.finished.catch(()=>{}).then(clear);return t.updateCallbackDone.catch(e=>console.warn(e))}
/* ملف ثاني */
const h=u=>{try{return new URL(u).hash.slice(1)}catch{return''}},end=t=>t.finished.catch(()=>{}).then(clear);
addEventListener('pageswap',e=>{if(!e.viewTransition)return;if(reduce){e.viewTransition.skipTransition();return}const a=e.activation;out(a?h(a.from?.url):location.hash.slice(1),a?h(a.entry?.url):hit?.h,a?.navigationType==='traverse');end(e.viewTransition)});
addEventListener('pagereveal',e=>{if(!e.viewTransition)return;if(reduce){e.viewTransition.skipTransition();return}const a=globalThis.navigation?.activation;into(location.hash.slice(1),h(a?.from?.url),a?.navigationType==='traverse');end(e.viewTransition)});
