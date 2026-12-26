// يولّد صفحات الموقع من قالب واحد حتى يبقى الشريط والحماية نفسهم بكل صفحة:  node tools/pages.mjs
import fs from 'node:fs';import {createHash} from 'node:crypto';import {GR,DEPTS,DIM_} from '../js/data.js';
const map='{"imports":{"three":"./lib/three.module.min.js","three/addons/":"./lib/jsm/"}}';
const sha=createHash('sha256').update(map).digest('base64'),DB='https://svjczslsjgokhawqkjhj.supabase.co';
/* سياسة المحتوى: سكربتات من الموقع بس، واتصال بالقاعدة بس */
export const csp=`default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'sha256-${sha}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: ${DB}; media-src 'self' blob: ${DB}; connect-src 'self' blob: data: ${DB} ${DB.replace('https','wss')}; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'`;
/* العلامة: شباك شناشيل، نص شمسه زجاج ملوّن */
const W='#3b2014',win=`<path fill="${W}" d="M1.500 47.500V21C1.500 10.500 10.500 2.500 20 .5c9.500 2 18.500 10 18.500 20.500v26.500z"/><path fill="#d63a32" d="M20 23.500h15Q34.600 18.600 32.900 15.200z"/><path fill="#f3ab2f" d="M20 22 32 13.700Q30 10.200 26.800 7.700z"/><path fill="#2f9d57" d="M20 21l5.400-14.300Q23.200 5 20 4.200 16.800 5 14.600 6.700z"/><path fill="#2f63cf" d="M20 22 13.200 7.700Q10 10.200 8 13.700z"/><path fill="#15868a" d="M20 23.500 7.100 15.200Q5.400 18.600 5 23.500z"/><path fill="#fff" d="M5 26.500h13.200v17.500H5zM21.800 26.500H35v17.500H21.800z"/><path fill="none" stroke="${W}" stroke-width="1.300" d="M5 35.200 11.600 26.500 18.200 35.200 11.600 44zM21.800 35.200 28.400 26.500 35 35.200 28.400 44zM11.600 26.500V44M28.400 26.500V44"/>`;
const logo=`<svg viewBox="0 0 40 48" aria-hidden="true">${win}</svg><b>سوق التشطيب</b>`;
fs.writeFileSync('icon.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#fff" d="M0 0h64v64H0z"/><g transform="translate(9 4.500) scale(1.150)">${win}</g></svg>\n`);
const U='https://xhhh55.github.io/souq-tashteeb/';
/* الخط الجديد يشتغل بس إذا ملفاته موجودة (css/type.css) */
const NEW=['ammon','forma'].every(f=>fs.existsSync(`font/${f}.woff2`)),FN=NEW?['forma','ammon']:['beiruti-arabic','rakkas-arabic'];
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
${FN.map(f=>`<link rel="preload" href="font/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join('')}
${[...css,...(NEW?['type']:[])].map(c=>`<link rel="stylesheet" href="css/${c}.css">`).join('')}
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
const pre='<link rel="modulepreload" href="js/main.js"><link rel="modulepreload" href="js/core.js"><link rel="modulepreload" href="js/data.js"><link rel="modulepreload" href="js/paint.js"><link rel="modulepreload" href="js/room.js"><link rel="modulepreload" href="js/rooms.js"><link rel="modulepreload" href="js/looks.js"><link rel="modulepreload" href="js/sets.js"><link rel="modulepreload" href="js/pages.js"><link rel="modulepreload" href="js/glass.js">\n';
for(const[f,r,t,d]of P)fs.writeFileSync(f+'.html',head(f,t+'، سوق التشطيب',d,['ui','room','rooms','shop','flow',...(f==='studio'?['studio']:[])],pre)+`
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
/* الهبوط: غرفة هيكل، تنصبغ وتنفرش قدامك. بعدها شارع الأماكن، وبعده الاستوديو */
const pic=(n,w)=>`<picture><source media="(max-aspect-ratio:1/1)" srcset="img/r/${n}_t6.webp 640w, img/r/${n}_t.webp 960w" sizes="100vw"><img src="img/r/${n}_w9.webp" srcset="img/r/${n}_w9.webp 960w, img/r/${n}_w.webp 1920w" sizes="100vw" alt="${w}" width="1920" height="1080" fetchpriority="high"></picture>`;
fs.writeFileSync('index.html',head('index','سوق التشطيب، من الهيكل للسكن','أرضية وجدران وأثاث وإنارة لأي مكان ببغداد، من محلات متعددة وبسلة وحدة.',['ui','room','rooms','shop','landing'],'<link rel="modulepreload" href="js/landing.js"><link rel="modulepreload" href="js/core.js"><link rel="modulepreload" href="js/data.js"><link rel="modulepreload" href="js/room.js"><link rel="modulepreload" href="js/rooms.js"><link rel="modulepreload" href="js/paint.js">\n')+`
<body data-p="landing">
<header class="lh g"><a class="logo" href="./" aria-label="سوق التشطيب">${logo}</a><nav class="lhn" data-lens aria-label="السوق"><a href="store.html">المتجر</a><a href="departments.html">الأقسام</a><a href="shops.html">المحلات</a><a href="studio.html">صوّر غرفتك</a></nav><a class="btn gh2 sm l-in" href="login.html">دخول</a></header>
<main>
<section class="lnd"><div class="jd k-beit hero" id="hero" data-n="beit" data-v="" data-p="shathri" style="--rc:#15868a;--ro:#ffffff;--rl:.55">${pic('beit','صالة بغدادية مفروشة: قنفة جلد، زولية، وشباك شناشيل')}<div class="sbg"><h1>من الهيكل <br>للسكن</h1></div><i class="shm" aria-hidden="true"></i><div class="hkl" id="hkl" aria-hidden="true">${pic('hikal','')}</div></div>
<div class="ptb"><p>أرضية وجدران وأثاث وإنارة، من محلات بغداد وبسلة وحدة.</p><div id="pt"></div><div class="row"><button class="btn gh2 big" id="hk" aria-pressed="false">شوفها هيكل</button><a class="btn big" href="store.html">ادخل المتجر</a></div></div></section>
<section class="fbl"><header class="hd"><h2>شنو راح تجهّز؟</h2><a href="departments.html">كل الأقسام</a></header><div id="wk"></div></section>
<section class="fbl lkl"><header class="hd"><h2>نفس الصالة، غيّر شكلها</h2></header><div id="lk"></div></section>
<section class="ba" id="stu"></section>
</main>
${foot}
<script type="module" src="js/landing.js"></script>
</body>
</html>
`);
/* لوحة الإدارة: تطبيق منفصل، بلا أي رابط من الموقع وما ينفهرس */
fs.writeFileSync('panel.html',head('panel','لوحة السوق','لوحة الإدارة.',['ui','room','rooms','shop','panel'],'<meta name="robots" content="noindex,nofollow,noarchive">\n').replace(/<link rel="canonical"[^>]*>\n<meta property="og:type".*\n/,'')+`
<body data-app="panel" data-p="login">
<aside class="side" id="side" hidden></aside>
<main id="app"><p class="load">لحظة…</p></main>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module" src="js/panel.js"></script>
</body>
</html>
`);
fs.writeFileSync('404.html',head('404','ما لكينا الصفحة، سوق التشطيب','الصفحة مو موجودة.',['ui','room']).replace('<meta charset="utf-8">','<meta charset="utf-8">\n<base href="/souq-tashteeb/">').replace("base-uri 'none'","base-uri 'self'")+`
<body class="nf"><picture><source media="(max-aspect-ratio:1/1)" srcset="img/r/hikal_t.webp"><img src="img/r/hikal_w.webp" alt="" fetchpriority="high"></picture><a class="logo" href="store.html">${logo}</a><main id="app"><h1>هالصفحة بعدها هيكل</h1><p>الرابط غلط، أو الصفحة انشالت.</p><a class="btn big" href="store.html">روح للمتجر</a></main></body></html>
`);
/* رؤوس الحماية لأي استضافة تدعمها (Vercel، Netlify، Cloudflare). GitHub Pages ما يقبل رؤوس، فالسياسة موجودة بالصفحة نفسها */
const H={'Content-Security-Policy':csp+"; frame-ancestors 'none'",'Strict-Transport-Security':'max-age=63072000; includeSubDomains','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(self), microphone=(), geolocation=(), payment=(), usb=()','Cross-Origin-Opener-Policy':'same-origin'};
fs.writeFileSync('vercel.json',JSON.stringify({headers:[{source:'/(.*)',headers:Object.entries(H).map(([key,value])=>({key,value}))},{source:'/(img|lib|font|video)/(.*)',headers:[{key:'Cache-Control',value:'public, max-age=604800'}]}]},null,1)+'\n');
fs.writeFileSync('_headers','/*\n'+Object.entries(H).map(([k,v])=>`  ${k}: ${v}\n`).join('')+'/img/*\n  Cache-Control: public, max-age=604800\n');
fs.writeFileSync('robots.txt','User-agent: *\nAllow: /\n');
fs.mkdirSync('landing',{recursive:true});fs.writeFileSync('landing/index.html','<!DOCTYPE html><html lang="ar"><meta charset="utf-8"><title>سوق التشطيب</title><meta http-equiv="refresh" content="0;url=../"><a href="../">سوق التشطيب</a></html>\n');
