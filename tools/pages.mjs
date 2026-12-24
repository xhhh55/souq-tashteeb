// يولّد صفحات الموقع من قالب واحد حتى يبقى الشريط والحماية نفسهم بكل صفحة:  node tools/pages.mjs
import fs from 'node:fs';import {createHash} from 'node:crypto';
const map='{"imports":{"three":"./lib/three.module.min.js","three/addons/":"./lib/jsm/"}}';
const sha=createHash('sha256').update(map).digest('base64'),DB='https://svjczslsjgokhawqkjhj.supabase.co';
/* سياسة المحتوى: سكربتات من الموقع بس، واتصال بالقاعدة بس */
export const csp=`default-src 'none'; script-src 'self' 'sha256-${sha}'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: ${DB}; media-src 'self' blob: ${DB}; connect-src 'self' blob: data: ${DB} ${DB.replace('https','wss')}; worker-src 'self' blob:; manifest-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'`;
const logo='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M4 46V10h9V2h22v8h9v36H31V25a7 7 0 0 0-14 0v21z"/></svg><b>سوق التشطيب</b>';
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
<meta name="theme-color" content="#0e1a26">
<link rel="preload" href="font/kufi-arabic.woff2" as="font" type="font/woff2" crossorigin>
${['font',...css].map(c=>`<link rel="stylesheet" href="css/${c}.css">`).join('')}
<script type="importmap">${map}</script>
${ex}</head>`;
/* [ملف، المسار اللي يفتح بيه، العنوان، الوصف] */
const P=[['store','home','المتجر','أثاث ومواد تشطيب وتجهيز لأي مكان، بأسعار الدينار ومن محلات متعددة.'],
['departments','depts','الأقسام','كل أقسام السوق: كاشي، مرمر، إنارة، أثاث، صحيات، مطابخ، تجهيز كافيهات ومحلات.'],
['product','item','المنتج','سعر المنتج عند كل محل، مع عرض ثلاثي الأبعاد.'],
['shops','shops','المحلات','شارع محلات بغداد: كل محل بواجهته وبضاعته.'],
['studio','studio','صوّر فراغك','صوّر غرفتك أو محلك وجرّب عليه الأرضيات والجدران والأثاث ثلاثي الأبعاد.'],
['cart','cart','السلة','سلتك مرتبة حسب المكان أو المحل.'],
['orders','orders','طلباتي','تابع طلباتك من كل محل.'],
['login','account','حسابي','ادخل برقمك واحفظ عناوينك.'],
['admin','login','لوحة السوق','دخول أصحاب المحلات.']];
for(const[f,r,t,d]of P)fs.writeFileSync(f+'.html',head(f,t+'، سوق التشطيب',d,['site','home','market','photo','cart','account','store'],f==='admin'?'<meta name="robots" content="noindex,nofollow">\n':'<link rel="modulepreload" href="js/main.js"><link rel="modulepreload" href="js/core.js"><link rel="modulepreload" href="js/data.js"><link rel="modulepreload" href="js/pages.js">\n')+`
<body data-file="${f}" data-root="${r}" data-p="${r}">
<header class="top-bar"><a class="logo" href="store.html" aria-label="سوق التشطيب، المتجر">${logo}</a>
<nav aria-label="السوق"><a href="store.html" data-nav="home">المتجر</a><a href="departments.html" data-nav="depts">الأقسام</a><a href="shops.html" data-nav="shops">المحلات</a><a href="studio.html" data-nav="studio">صوّر فراغك</a><a href="admin.html#mine" data-nav="mine" data-ven hidden>محلي</a><a href="admin.html#admin" data-nav="admin" data-own hidden>اللوحة</a></nav>
<button class="sbtn" data-search data-ic="find" aria-label="بحث"><span>اوصف اللي تحتاجه</span></button><a class="mebtn" href="login.html" data-nav="account" data-me data-ic="me" aria-label="حسابي"><span>دخول</span></a><a class="btn cartb" href="cart.html" data-cart data-ic="cart">السلة<i data-count hidden></i></a></header>
<main id="app"><p class="load">لحظة…</p></main>
<footer><b aria-hidden="true">سوق التشطيب</b><nav aria-label="روابط السوق"><a href="store.html">المتجر</a><a href="departments.html">الأقسام</a><a href="shops.html">المحلات</a><a href="studio.html">صوّر فراغك</a><a href="orders.html">طلباتي</a><a href="login.html">حسابي</a><a href="./">عن السوق</a><a href="admin.html#admin" data-own hidden>لوحة السوق</a><a href="admin.html" data-live hidden>دخول المحلات</a></nav><small>بغداد<span data-smp>. المحلات والأسعار المعروضة نماذج للعرض</span></small></footer>
<nav class="dock" aria-label="التنقل"><a href="store.html" data-nav="home" data-ic="home">المتجر</a><a href="departments.html" data-nav="depts" data-ic="layers">الأقسام</a><a class="cam" href="studio.html" data-nav="studio" data-ic="cam" aria-label="صوّر فراغك"></a><a href="cart.html" data-nav="cart" data-cart data-ic="cart">السلة<i data-count hidden></i></a><a href="orders.html" data-nav="orders" data-ic="truck">طلباتي</a></nav>
<div id="toast" role="status" aria-live="polite"></div>
<noscript><p class="load">الموقع يحتاج جافاسكربت حتى يشتغل.</p></noscript>
<script type="module" src="js/main.js"></script>
</body>
</html>
`);
fs.writeFileSync('index.html',head('index','سوق التشطيب، من الهيكل للسكن','أرضية وجدران وأثاث وإنارة لأي مكان ببغداد، من محلات متعددة وبسلة وحدة.',['site','landing'],'<link rel="preload" as="image" href="img/c/w/00.webp" media="(min-aspect-ratio:1/1)"><link rel="preload" as="image" href="img/c/p/00.webp" media="(max-aspect-ratio:1/1)">\n')+`
<body data-p="landing">
<header class="l-top"><a class="logo" href="./" aria-label="سوق التشطيب">${logo}</a><nav><a href="store.html">المتجر</a><a class="l-in" href="login.html">دخول</a></nav></header>
<main>
<section class="l-film" id="film"><div class="l-pin"><canvas id="cv" role="img" aria-label="غرفة خرسانية فارغة تنفرش: أرضية، جدار خشب، قنفة، نباتات وإنارة"></canvas>
<div class="l-cap" data-at="0,.10"><h1>من الهيكل للسكن</h1><p>انزل، والغرفة تنبني قدامك.</p></div>
<div class="l-cap r" data-at=".15,.27" data-im="parq_herring"><h2>الأرضية</h2></div>
<div class="l-cap" data-at=".32,.43" data-im="slats"><h2>الجدار</h2></div>
<div class="l-cap r" data-at=".50,.59" data-im="sofa2"><h2>القنفة</h2></div>
<div class="l-cap" data-at=".63,.75" data-im="coffee2"><h2>التفاصيل</h2></div>
<div class="l-cap end" data-at=".88,1.1"><h2>واشتعل الضوه</h2><div class="l-go"><a class="btn lt" href="login.html" data-enter>سوّي حسابك</a><a class="btn l-gh" href="store.html">ادخل المتجر</a></div></div>
<i class="l-bar" aria-hidden="true"></i></div></section>
<section class="l-turn"><div class="l-stage" id="stg"><img src="img/g/lounge.webp" alt="" width="560" height="560"></div><div class="l-side"><h2>دوّرها بيدك</h2><div id="tinf" aria-live="polite"></div><div class="l-pick" id="tpk" role="group" aria-label="القطع"></div></div></section>
<section class="l-doors" aria-label="أبواب السوق"><a href="departments.html"><img src="img/s/kitchen.webp" alt="" loading="lazy" width="1600" height="900"><h2>الأقسام</h2></a><a href="shops.html"><img src="img/s/store.webp" alt="" loading="lazy" width="1600" height="900"><h2>المحلات</h2></a><a href="studio.html"><img src="img/l/studio.webp" alt="" loading="lazy" width="1536" height="864"><h2>صوّر فراغك</h2></a></section>
<section class="l-end"><h2>عرّفنا على مكانك مرة وحدة</h2><p>اسمك وعنوانك ينحفظون، وكل طلب يطلع جاهز.</p><a class="btn lt" href="login.html" data-enter>سوّي حسابك</a></section>
</main>
<footer class="l-ft"><nav aria-label="روابط"><a href="store.html">المتجر</a><a href="departments.html">الأقسام</a><a href="shops.html">المحلات</a><a href="studio.html">صوّر فراغك</a><a href="admin.html">دخول المحلات</a></nav><small>بغداد. المحلات والأسعار المعروضة نماذج للعرض</small></footer>
<script type="module" src="js/landing.js"></script>
</body>
</html>
`);
fs.writeFileSync('404.html',head('404','ما لكينا الصفحة، سوق التشطيب','الصفحة مو موجودة.',['site']).replace('<meta charset="utf-8">','<meta charset="utf-8">\n<base href="/souq-tashteeb/">').replace("base-uri 'none'","base-uri 'self'")+`
<body><header class="top-bar"><a class="logo" href="store.html">${logo}</a></header><main id="app"><section class="wrap empty"><h1>ما لكينا هالصفحة</h1><a class="btn" href="store.html">روح للمتجر</a></section></main></body></html>
`);
/* رؤوس الحماية لأي استضافة تدعمها (Vercel، Netlify، Cloudflare). GitHub Pages ما يقبل رؤوس، فالسياسة موجودة بالصفحة نفسها */
const H={'Content-Security-Policy':csp+"; frame-ancestors 'none'",'Strict-Transport-Security':'max-age=63072000; includeSubDomains','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(self), microphone=(), geolocation=(), payment=(), usb=()','Cross-Origin-Opener-Policy':'same-origin'};
fs.writeFileSync('vercel.json',JSON.stringify({headers:[{source:'/(.*)',headers:Object.entries(H).map(([key,value])=>({key,value}))},{source:'/(img|lib|font)/(.*)',headers:[{key:'Cache-Control',value:'public, max-age=604800'}]}]},null,1)+'\n');
fs.writeFileSync('_headers','/*\n'+Object.entries(H).map(([k,v])=>`  ${k}: ${v}\n`).join('')+'/img/*\n  Cache-Control: public, max-age=604800\n');
fs.writeFileSync('robots.txt','User-agent: *\nDisallow: /souq-tashteeb/admin.html\n');
fs.mkdirSync('landing',{recursive:true});fs.writeFileSync('landing/index.html','<!DOCTYPE html><html lang="ar"><meta charset="utf-8"><title>سوق التشطيب</title><meta http-equiv="refresh" content="0;url=../"><a href="../">سوق التشطيب</a></html>\n');
