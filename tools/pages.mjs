// يولّد صفحات الموقع من قالب واحد حتى يبقى الشريط والحماية نفسهم بكل صفحة:  node tools/pages.mjs
import fs from 'node:fs';import {createHash} from 'node:crypto';import {GR,DEPTS,DIM_} from '../js/data.js';
const map='{"imports":{"three":"./lib/three.module.min.js","three/addons/":"./lib/jsm/"}}';
const sha=createHash('sha256').update(map).digest('base64'),DB='https://svjczslsjgokhawqkjhj.supabase.co';
/* سياسة المحتوى: سكربتات من الموقع بس، واتصال بالقاعدة بس */
export const csp=`default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'sha256-${sha}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: ${DB}; media-src 'self' blob: ${DB}; connect-src 'self' blob: data: ${DB} ${DB.replace('https','wss')}; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'`;
/* العلامة: كونية البنّاء، الزاوية القايمة اللي يوگف عليها كل شغل */
const mark='M5 4h13v27h26v13H5zM11 9.500h7V12h-7zM13.500 15.500H18V18h-4.500zM11 21.500h7V24h-7zM24 31v6h2.500v-6zM30 31v4h2.500v-4zM36 31v6h2.500v-6z';
const logo=`<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${mark}"/></svg><b>سوق التشطيب</b>`;
fs.writeFileSync('icon.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#b8321a" d="M0 0h64v64H0z"/><path fill="#fff" fill-rule="evenodd" transform="translate(8 8)" d="${mark}"/></svg>\n`);
const U='https://xhhh55.github.io/souq-tashteeb/';
const head=(f,t,d,css,ex='')=>`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${t}</title>
<meta name="description" content="${d}">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" type="image/svg+xml" href="icon.svg">
<link rel="canonical" href="${U}${f==='index'?'':f+'.html'}">
<meta property="og:type" content="website"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${U}thumb.jpg"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="preload" href="font/beiruti-arabic.woff2" as="font" type="font/woff2" crossorigin>
${css.map(c=>`<link rel="stylesheet" href="css/${c}.css">`).join('')}
<script type="importmap">${map}</script>
${ex}</head>`;
/* [ملف، المسار اللي يفتح بيه، العنوان، الوصف] */
const P=[['store','home','المتجر','أثاث ومواد تشطيب وتجهيز لأي مكان، بأسعار الدينار ومن محلات متعددة.'],
['departments','depts','الأقسام','كل أقسام السوق: كاشي، مرمر، إنارة، أثاث، صحيات، مطابخ، تجهيز كافيهات ومحلات.'],
['product','item','المنتج','سعر المنتج عند كل محل، مع عرض ثلاثي الأبعاد.'],
['shops','shops','المحلات','محلات بغداد: كل محل ببضاعته وأسعاره.'],
['studio','studio','صوّر غرفتك','صوّر غرفتك أو محلك وجرّب عليه الأرضيات والجدران والأثاث ثلاثي الأبعاد.'],
['cart','cart','السلة','سلتك مرتبة حسب المكان أو المحل.'],
['orders','orders','طلباتي','تابع طلباتك من كل محل.'],
['login','account','الدخول','ادخل برقمك واحفظ عناوينك.']];
const mega=`<div id="mega" hidden>${GR.map(([k,n,l])=>`<section><h2><a href="departments.html#depts-${k}">${n}</a></h2>${l.map(d=>`<a href="departments.html#dept-${d}">${DEPTS[d]}</a>`).join('')}</section>`).join('')}</div>`;
const bar=`<header class="hdr"><div class="bar g"><a class="logo" href="store.html" aria-label="سوق التشطيب، المتجر">${logo}</a>
<nav class="mn1" data-lens aria-label="السوق"><button class="mgb" aria-expanded="false" aria-controls="mega">الأقسام</button><a href="departments.html#space-living" data-nav="space">جهّز مكانك</a><a href="shops.html" data-nav="shops" class="hx">المحلات</a><a href="studio.html" data-nav="studio" class="hx">صوّر غرفتك</a></nav>
<form class="hsf g" id="hsf" role="search"><span data-ic="find"></span><input type="search" name="q" placeholder="شتحتاج؟ مثلاً ضوه هادي لكافيه" aria-label="شتحتاج؟" aria-controls="hsr" aria-expanded="false" autocomplete="off" enterkeyhint="search" maxlength="120"><button class="btn">دوّر</button><div class="res" id="hsr" hidden></div></form>
<nav class="hac" aria-label="حسابك"><a href="login.html" data-nav="account" data-me data-ic="me"><span>دخول</span></a><a class="dsk" href="orders.html" data-nav="orders"><span>طلباتي</span></a><a class="bsk" href="cart.html" data-nav="cart" data-cart data-ic="cart"><span>السلة</span><b data-sum></b></a></nav></div>${mega}</header>`;
const foot=`<footer><div class="fw"><a class="logo" href="./" aria-label="سوق التشطيب">${logo}</a><nav aria-label="روابط السوق"><a href="departments.html">الأقسام</a><a href="shops.html">المحلات</a><a href="departments.html#space-living">جهّز مكانك</a><a href="studio.html">صوّر غرفتك</a><a href="orders.html">طلباتي</a><a href="login.html#saved">محفوظاتي</a><a href="login.html">حسابي</a></nav><small>بغداد<span data-smp>. المحلات والأسعار المعروضة نماذج للعرض</span></small></div></footer>`;
const pre='<link rel="modulepreload" href="js/main.js"><link rel="modulepreload" href="js/core.js"><link rel="modulepreload" href="js/data.js"><link rel="modulepreload" href="js/pages.js"><link rel="modulepreload" href="js/glass.js">\n';
for(const[f,r,t,d]of P)fs.writeFileSync(f+'.html',head(f,t+'، سوق التشطيب',d,['ui','shop','flow'],pre)+`
<body data-file="${f}" data-root="${r}" data-p="${r}">
<a class="skip" href="#app" tabindex="0">روح للمحتوى</a>
${bar}
<main id="app"><p class="load">لحظة…</p></main>
${foot}
<nav class="dock g" data-lens data-drag aria-label="التنقل"><a href="store.html" data-nav="home" data-ic="home">المتجر</a><a href="departments.html" data-nav="depts" data-ic="layers">الأقسام</a><a href="studio.html" data-nav="studio" data-ic="cam">صوّر</a><a href="shops.html" data-nav="shops" data-ic="shop">المحلات</a><a href="orders.html" data-nav="orders" data-ic="truck">طلباتي</a></nav>
<div id="toast" role="status" aria-live="polite"></div>
<noscript><p class="load">الموقع يحتاج جافاسكربت حتى يشتغل.</p></noscript>
<script type="module" src="js/main.js"></script>
</body>
</html>
`);
/* الهبوط: فيديو واحد، وكل القطع اللي بيه عليها سعرها */
fs.writeFileSync('index.html',head('index','سوق التشطيب، من الهيكل للسكن','أرضية وجدران وأثاث وإنارة لأي مكان ببغداد، من محلات متعددة وبسلة وحدة.',['ui','landing'],'<link rel="preload" as="image" href="img/v/film.webp" media="(min-aspect-ratio:1/1)"><link rel="preload" as="image" href="img/v/film-p.webp" media="(max-aspect-ratio:1/1)">\n')+`
<body data-p="landing">
<header class="lh g"><a class="logo" href="./" aria-label="سوق التشطيب">${logo}</a><nav class="lhn" data-lens aria-label="السوق"><a href="store.html">المتجر</a><a href="departments.html">الأقسام</a><a href="shops.html">المحلات</a><a href="studio.html">صوّر غرفتك</a></nav><a class="btn gh2 sm l-in" href="login.html">دخول</a></header>
<main>
<section class="film" id="film"><div class="fv" id="fv"><picture><source media="(prefers-reduced-motion:reduce) and (max-aspect-ratio:1/1)" srcset="img/v/film-p.webp"><source media="(prefers-reduced-motion:reduce)" srcset="img/v/film.webp"><source media="(max-aspect-ratio:1/1)" srcset="img/v/bare-p.webp"><img src="img/v/bare.webp" alt="غرفة هيكل تتشطب قدامك: صبغ، باركيه، جدار خشب، أثاث وإنارة" width="1920" height="1080" fetchpriority="high"></picture><video id="mv" muted playsinline preload="auto" disableremoteplayback aria-hidden="true" tabindex="-1"></video><div class="tags" id="tags"></div><button class="fpl" id="fpl" aria-label="أوقف الفيديو"></button></div>
<div class="ft"><h1>من الهيكل للسكن</h1><p>أرضية وجدران وأثاث وإنارة، من محلات بغداد وبسلة وحدة.</p><div class="row"><a class="btn big" href="store.html">ادخل المتجر</a><a class="btn gh2 big" href="login.html" data-enter>سوّي حساب</a></div></div></section>
<section class="ln"><header><h2>كلها بحجمها الحقيقي، جنب بعض</h2><p>كل خط نص متر. اسحب وشوف، والسعر جوّه كل قطعة.</p></header><div class="pano" id="pano" tabindex="0" role="group" aria-label="قطع السوق بحجمها الحقيقي"></div></section>
</main>
${foot}
<script type="module" src="js/landing.js"></script>
</body>
</html>
`);
/* لوحة الإدارة: تطبيق منفصل، بلا أي رابط من الموقع وما ينفهرس */
fs.writeFileSync('panel.html',head('panel','لوحة السوق','لوحة الإدارة.',['ui','shop','panel'],'<meta name="robots" content="noindex,nofollow,noarchive">\n').replace(/<link rel="canonical"[^>]*>\n<meta property="og:type".*\n/,'')+`
<body data-app="panel" data-p="login">
<aside class="side" id="side" hidden></aside>
<main id="app"><p class="load">لحظة…</p></main>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module" src="js/panel.js"></script>
</body>
</html>
`);
fs.writeFileSync('404.html',head('404','ما لكينا الصفحة، سوق التشطيب','الصفحة مو موجودة.',['ui']).replace('<meta charset="utf-8">','<meta charset="utf-8">\n<base href="/souq-tashteeb/">').replace("base-uri 'none'","base-uri 'self'")+`
<body><header class="nfh wrap"><a class="logo" href="store.html">${logo}</a></header><main id="app"><section class="wrap empty"><h1>ما لكينا هالصفحة</h1><a class="btn big" href="store.html">روح للمتجر</a></section></main><div class="nf" aria-hidden="true">${['door','plant','sofa2','ladder','toolbox'].filter(k=>fs.existsSync(`img/q/${k}.webp`)).map(k=>`<img src="img/q/${k}.webp" alt="">`).join('')}</div></body></html>
`);
/* رؤوس الحماية لأي استضافة تدعمها (Vercel، Netlify، Cloudflare). GitHub Pages ما يقبل رؤوس، فالسياسة موجودة بالصفحة نفسها */
const H={'Content-Security-Policy':csp+"; frame-ancestors 'none'",'Strict-Transport-Security':'max-age=63072000; includeSubDomains','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(self), microphone=(), geolocation=(), payment=(), usb=()','Cross-Origin-Opener-Policy':'same-origin'};
fs.writeFileSync('vercel.json',JSON.stringify({headers:[{source:'/(.*)',headers:Object.entries(H).map(([key,value])=>({key,value}))},{source:'/(img|lib|font|video)/(.*)',headers:[{key:'Cache-Control',value:'public, max-age=604800'}]}]},null,1)+'\n');
fs.writeFileSync('_headers','/*\n'+Object.entries(H).map(([k,v])=>`  ${k}: ${v}\n`).join('')+'/img/*\n  Cache-Control: public, max-age=604800\n');
fs.writeFileSync('robots.txt','User-agent: *\nAllow: /\n');
fs.mkdirSync('landing',{recursive:true});fs.writeFileSync('landing/index.html','<!DOCTYPE html><html lang="ar"><meta charset="utf-8"><title>سوق التشطيب</title><meta http-equiv="refresh" content="0;url=../"><a href="../">سوق التشطيب</a></html>\n');
