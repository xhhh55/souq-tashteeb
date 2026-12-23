(() => {
 const products=[
  {id:'ST-01',name:'ترافرتين كلاسيك',category:'stone',en:'CLASSIC TRAVERTINE',material:'travertine',size:'60 × 120 سم',price:46000,desc:'سطح حجري بدرجات رملية وملمس مسامي طبيعي. مناسب للجدران والأرضيات الداخلية.'},
  {id:'WD-02',name:'جوز داكن',category:'wood',en:'DARK WALNUT',material:'walnut',size:'20 × 120 سم',price:32000,desc:'تدرجات دافئة وعروق طولية تبرز التفاصيل الطبيعية، للاستخدام في تكسيات الجدران والأثاث.'},
  {id:'ST-03',name:'رخام نيرو',category:'stone',en:'NERO MARBLE',material:'marble',size:'60 × 60 سم',price:68000,desc:'سطح حجري أسود بعروق فاتحة، يضفي تبايناً وعمقاً على المساحات.'},
  {id:'MT-04',name:'نحاس مصقول',category:'metal',en:'BRUSHED BRASS',material:'brass',size:'30 × 60 سم',price:38000,desc:'لمسة معدنية بدرجة ذهبية معتقة وملمس خطي ناعم، للتفاصيل المعمارية والتكسية.'},
  {id:'TL-05',name:'بورسلين رملي',category:'tile',en:'SAND PORCELAIN',material:'porcelain',size:'60 × 120 سم',price:26000,desc:'بلاط بدرجة فاتحة محايدة وتشطيب مطفي للغرف والمساحات المفتوحة.'},
  {id:'TL-06',name:'تيرازو طبيعي',category:'tile',en:'NATURAL TERRAZZO',material:'terrazzo',size:'60 × 60 سم',price:34000,desc:'حبيبات من تدرجات حجرية متناسقة، لتكوينات أرضية وجدارية معاصرة.'}
 ,{id:'WD-07',name:'بلوط عسلي',category:'wood',en:'HONEY OAK',material:'oak',size:'20 × 120 سم',price:36000,desc:'خشب فاتح بعروق ذهبية طولية، ينسجم مع الحجر الفاتح والأسطح المعدنية.'},
 {id:'ST-08',name:'رخام فيردي',category:'stone',en:'VERDE ALPI',material:'verde',size:'60 × 120 سم',price:72000,desc:'درجات خضراء داكنة تتخللها عروق رخامية فاتحة، للجدران والطاولات.'},
 {id:'TL-09',name:'زليج أخضر',category:'tile',en:'FOREST ZELLIGE',material:'zellige',size:'7 × 20 سم',price:38000,desc:'بلاط جداري لامع بدرجات خضراء متباينة. تتغيّر انعكاساته مع ضوء الرفوف والمصابيح.'},
 {id:'WD-10',name:'شرائح الجوز',category:'wood',en:'FLUTED WALNUT',material:'slats',size:'30 × 240 سم',price:42000,desc:'تكسيات خشبية بخطوط بارزة تضيف عمقاً إلى واجهات الكاونتر والجدران.'},
 {id:'PL-11',name:'جص تيراكوتا',category:'finish',en:'TERRACOTTA PLASTER',material:'clay',size:'5 كغم',price:23500,desc:'طلاء زخرفي مطفي بملمس الجص وتدرجات الطين المحروق.'},
 {id:'ST-12',name:'حجر جيري رملي',category:'stone',en:'SAND LIMESTONE',material:'limestone',size:'40 × 80 سم',price:52000,desc:'حجر فاتح بلون الرمال مع مسام دقيقة وعروق هادئة، لتغطية المساحات الكبيرة.'}

 ,{id:'LT-01',name:'ثريا كروية ذهبية',category:'light',en:'GLOBE CHANDELIER',material:'lamp0',size:'90 سم',price:168000,desc:'خمس كرات من الزجاج الحليبي تتدلّى من هيكل ذهبي فوق طاولة الطعام.'},
 {id:'LT-02',name:'معلّقة سوداء',category:'light',en:'BLACK PENDANT',material:'lamp1',size:'28 سم',price:46000,desc:'مخروط أسود مطفي يوجّه الضوء إلى طاولة الكافيه أو جزيرة المطبخ.'},
 {id:'LT-03',name:'قوس نحاسي',category:'light',en:'BRASS SCONCE',material:'lamp2',size:'24 سم',price:39000,desc:'إضاءة جدارية بنصف قبة نحاسية تعكس وهجاً دافئاً على الجدار.'},
 {id:'LT-04',name:'مصباح الكتّان',category:'light',en:'LINEN TABLE LAMP',material:'lamp3',size:'42 سم',price:55000,desc:'قاعدة خشبية وغطاء من الكتّان المطوي لطاولة جانبية قرب السرير.'},
 {id:'PT-01',name:'أخضر المريمية',category:'finish',en:'SAGE GREEN',material:'96a28d',size:'4 لتر',price:29500,desc:'دهان مطفي بدرجة خضراء هادئة لغرفة النوم أو ركن القراءة.'},
 {id:'PT-02',name:'عاجي دافئ',category:'finish',en:'WARM IVORY',material:'f5ead5',size:'4 لتر',price:26000,desc:'دهان داخلي كريمي فاتح للمساحات التي تحتاج خلفية هادئة.'},
 {id:'PT-03',name:'وردي طيني',category:'finish',en:'DUSTY ROSE',material:'dba995',size:'4 لتر',price:28000,desc:'طلاء مطفي بدرجة مشمشية دافئة يميل إلى الوردي الترابي.'}
 ];
const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],money=n=>n.toLocaleString('en-US')+' د.ع';
const icons={
camera:'M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',folder:'M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
heart:'M20.8 4.7a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8Z',
search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
bag:'M4.5 7h15l1.2 13a1 1 0 0 1-1 1.2H4.3a1 1 0 0 1-1-1.2L4.5 7ZM8.4 10V6a3.6 3.6 0 0 1 7.2 0v4',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
cube:'m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
menu:'M2 8h20M2 16h20',prev:'m14 5-7 7 7 7',next:'m10 5 7 7-7 7',close:'M5 5l14 14M19 5 5 19',plus:'M4 12h16M12 4v16',minus:'M4 12h16',layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',pause:'M8 5v14M16 5v14',play:'m7 4 12 8-12 8z',copy:'M8 8h12v13H8zM4 16V3h12',check:'m4 13 5 5L20 6'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('footerBrand').innerHTML=document.querySelector('.brand').outerHTML;
const rooms=[
 {name:'الكافيهات',unit:'الكافيه',img:'cafe',group:'تجارية',desc:'زليج أخضر خلف ماكينة القهوة، وسطح ترافرتين فاتح فوق واجهة من شرائح الجوز.',spots:[[8,26,31],[0,46,57],[9,31,70]],focus:.36},
 {name:'المطاعم',unit:'المطعم',img:'restaurant',group:'تجارية',desc:'لون الطين المحروق يدفّي الجدران، والحجر الفاتح يوازن لون الجوز الداكن في منطقة الجلوس.',spots:[[10,36,59],[11,25,51],[1,49,68]],focus:.34},
 {name:'المحلات',unit:'المحل',img:'store',group:'تجارية',desc:'حوامل نحاسية رفيعة وكتل حجرية فاتحة للعرض فوق أرضية هادئة تترك التركيز على المنتجات.',spots:[[3,35,37],[0,47,66],[4,27,74]],focus:.33},
 {name:'المكاتب',unit:'المكتب',img:'office',group:'تجارية',desc:'سطح مكتب من الجوز، وخلفية رخامية داكنة مع إضاءة نحاسية توزّع الدفء حول مساحة العمل.',spots:[[1,44,63],[2,29,38],[3,10,48]],focus:.29},
 {name:'غرف المعيشة',unit:'غرفة المعيشة',img:'lounge',group:'سكنية',desc:'جدار ترافرتين بعروق أفقية يجاوره خشب الجوز، وطاولة رخام داكنة تربط عناصر الجلسة.',spots:[[0,47,39],[1,65,22],[2,42,80]],focus:.37},
 {name:'غرف النوم',unit:'غرفة النوم',img:'bedroom',group:'سكنية',desc:'حجر بلون الرمل بجانب السرير، وجوز داكن للإطار والخزائن مع تفصيلة نحاسية في الإنارة.',spots:[[0,22,65],[1,57,82],[3,23,36]],focus:.31},
 {name:'الواجهات',unit:'الواجهة',img:'exterior',group:'خارجية',desc:'حجر جيري فاتح وشرائح بلون البلوط فوق مدخل ترافرتين. هذه لوحة ألوان مرجعية، ويجب التحقق من ملاءمة كل منتج للاستخدام الخارجي.',spots:[[11,22,27],[6,42,31],[0,38,63]],focus:.37},
 {name:'الفنادق',unit:'الفندق',img:'hotel',group:'ضيافة',desc:'رخام أخضر لمكتب الاستقبال، وخشب دافئ مع حجر طبيعي فاتح يبرز ارتفاع البهو.',spots:[[7,35,62],[9,31,41],[0,56,46]],focus:.36},
 {name:'العيادات',unit:'العيادة',img:'clinic',group:'خدمية',desc:'درجات فاتحة من البورسلين والتيرازو مع خشب البلوط. اختيارات لونية تحتاج إلى مطابقة اشتراطات المنشأة قبل التنفيذ.',spots:[[4,49,76],[6,43,60],[5,62,59]],focus:.35},
 {name:'الصالونات',unit:'الصالون',img:'salon',group:'خدمية',desc:'جدار طيني دافئ ومرايا بإطارات نحاسية فوق تيرازو يجمع درجات الجدار والأثاث.',spots:[[10,28,35],[3,39,47],[5,26,83]],focus:.36},
 {name:'المطابخ',unit:'المطبخ',img:'kitchen',group:'سكنية',desc:'جزيرة داكنة تتقاطع عروقها مع خطوط الإضاءة النحاسية وخلفية من الترافرتين الفاتح.',spots:[[2,46,70],[0,41,45],[3,28,27]],focus:.34},
 {name:'الحمّامات',unit:'الحمّام',img:'bath',group:'سكنية',desc:'تيرازو ناعم للمغسلة مع بورسلين رملي وتفاصيل نحاسية تتناغم مع إضاءة المرآة.',spots:[[4,36,34],[3,54,51],[5,42,60]],focus:.38}
];
const cats={all:'الكل',stone:'الحجر الطبيعي',wood:'الأخشاب',tile:'البلاط',metal:'المعادن',finish:'الطلاءات',light:'الإنارة'};
const asset=n=>'assets/'+n+'.webp',sample=i=>asset(products[i].material),thumb=i=>'<img alt="'+rooms[i].name+'" src="'+asset(rooms[i].img+"-sm")+'">';
let scene=0,filter='all',expanded=false,topMaterial=8,wood=9,lastToast;
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))||def}catch{return def}};
const bagKey='tashteeb-cart-v1',likesKey='tashteeb-favorites',cart=read(bagKey,{}),favorites=new Set(read(likesKey,[]));
const quantity=i=>Math.max(0,parseInt(cart[products[i].id])||0),ids=products.map((_,i)=>i);
function sync(){
 try{localStorage.setItem(bagKey,JSON.stringify(cart));localStorage.setItem(likesKey,JSON.stringify([...favorites]))}catch{}
 $('cartCount').textContent=ids.reduce((n,i)=>n+quantity(i),0);$('likes').classList.toggle('has',favorites.size+favStores.size>0);
 all('[data-like]').forEach(b=>{let flag=favorites.has(+b.dataset.like);b.classList.toggle('saved',flag);b.setAttribute('aria-pressed',flag);b.setAttribute('aria-label',(flag?'إزالة من المفضلة، ':'حفظ في المفضلة، ')+products[b.dataset.like].name)});
}
function toast(msg){let t=$('toast');document.body.append(t);t.textContent=msg;t.classList.add('show');clearTimeout(lastToast);lastToast=setTimeout(()=>t.classList.remove('show'),2150)}
function change(i,by){let n=quantity(i)+by;if(n>0)cart[products[i].id]=n;else delete cart[products[i].id];sync()}
const boardKey='souq-projects-v1';
let projects=read(boardKey,[]),activeProject=-1,draft=null;
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=[
 {name:'دار الحجر',mark:'D',color:'#433c32',cover:'stonehouse',tag:'الرخام والحجر الطبيعي',desc:'ألواح حجرية وتدرّجات رخام للأرضيات والجدران والواجهات.',items:[0,2,7,11]},
 {name:'وهج للإنارة',mark:'W',color:'#964820',cover:'lighting',tag:'الإضاءة والثريات',desc:'إضاءة معلّقة وجدارية وطاولات بضوء دافئ للمطاعم والبيوت.',items:[12,13,14,15]},
 {name:'جذور للأخشاب',mark:'J',color:'#745437',cover:'lumber',tag:'الأخشاب وكسوة الجدران',desc:'ألواح الجوز والبلوط، وشرائح تضيف عمقاً لجدارك.',items:[9,1,6,3]},
 {name:'طيف للأصباغ',mark:'T',color:'#536f65',cover:'paints',tag:'الدهانات والتشطيبات',desc:'تدرّجات ترابية ودهانات ملمسية للجدران الداخلية.',items:[10,16,17,18]},
 {name:'نقشة للسيراميك',mark:'N',color:'#375149',cover:'bath',tag:'السيراميك والبورسلين',desc:'خامات للأرضيات وجدران المطابخ والحمامات.',items:[8,4,5]},
 {name:'صُنع للديكور',mark:'S',color:'#75433f',cover:'store',tag:'التفاصيل المعمارية',desc:'مزيج من المعادن وإضاءة الجدران والتكسيات الخشبية.',items:[3,14,9,6,15]}
];
const shops=defaults.map((s,i)=>({...s,...read('tash-shop4-'+i,{})}));
const own=6,blankShop={name:'محلي',mark:'م',color:'#30483e',cover:'store',tag:'التشطيب والديكور',desc:'مختاراتي من الإضاءة والأخشاب والخامات.',items:[9,12,7,16]};
const savedShop=read('tash-shop4-'+own,null);
if(savedShop)shops.push(savedShop);
const favStores=new Set(read('tash-favstores',[]));
const imgUrl=path=>path?.startsWith('data:image/')?path:asset(path);
const pics=['stonehouse','lighting','lumber','paints','cafe','restaurant','office','store','bedroom','salon','hotel','kitchen','lounge','bath','exterior','banner'];
const mark=s=>'<span class="shopMark" style="--brand:'+s.color+'">'+(s.logo?'<img alt="" src="'+s.logo+'">':safe(s.mark))+'</span>';
const shopCard=i=>{let s=shops[i];return '<article class="shopCard"><a href="#shop/'+i+'"><div class="cover"><img alt="" src="'+imgUrl(s.cover)+'"></div><div class="storeLabel">'+mark(s)+'<div><h3>'+safe(s.name)+'</h3><p>'+safe(s.tag)+'</p></div></div></a><button class="like '+(favStores.has(i)?'saved':'')+'" aria-pressed="'+favStores.has(i)+'" aria-label="تفضيل '+safe(s.name)+'" data-favstore="'+i+'">'+icon('heart')+'</button></article>'};
const shopList=items=>'<div class="shopGrid">'+items.map(shopCard).join('')+'</div>';
const adData=[
 ['banner','دفء الخشب،','بروح عصرية.','اكتشف تشكيلة الجوز والبلوط من ',2],
 ['hotel','للحجر حضور','في كل مساحة.','تعرّف على مجموعة الرخام من ',0],
 ['lighting','ضوء يغيّر','المشهد.','اكتشف الإضاءة الدافئة من ',1]
];
let adIndex=0;
function showAd(n){
 adIndex=(n+adData.length)%adData.length;let [pic,line,accent,copy,i]=adData[adIndex];
 $('slide').innerHTML='<img src="'+asset(pic)+'" alt="" fetchpriority="high"><div class="adCopy"><span class="adTag">إعلان</span><h1>'+line+'<br><em>'+accent+'</em></h1><p>'+copy+safe(shops[i].name)+'</p><a class="pill" href="#shop/'+i+'">تسوّق الآن '+icon('bag')+'</a></div>';
 $('dots').innerHTML=adData.map((_,j)=>'<button data-slide="'+j+'" aria-label="عرض الإعلان '+(j+1)+'" aria-pressed="'+(j===adIndex)+'"></button>').join('');
}
$('adNext').onclick=()=>showAd(adIndex+1);$('adPrev').onclick=()=>showAd(adIndex-1);
let downX;
$('promos').addEventListener('touchstart',e=>downX=e.touches[0].clientX,{passive:true});
$('promos').addEventListener('touchend',e=>{let delta=e.changedTouches[0].clientX-downX;if(Math.abs(delta)>60)showAd(adIndex+Math.sign(delta))});
function home(){
 showAd(adIndex);$('featured').innerHTML=shops.slice(0,4).map((s,i)=>shopCard(i)).join('');
 $('spaceTeasers').innerHTML=roomList().slice(roomList().indexOf('<div class="roomGrid">'));
 $('spaceTeasers').querySelectorAll('button').forEach((b,i)=>{if(i>=6)b.remove()})
}
function roomList(){return '<button class="createRoom" data-new="blank">'+icon('plus')+'مشروع خاص</button><div class="roomGrid">'+rooms.map((r,i)=>'<button class="room-option" data-room="'+i+'">'+thumb(i)+'<span>'+r.name+'</span></button>').join('')+'</div>'}
$('thumbs').innerHTML=rooms.map((r,i)=>'<button class="thumb" aria-label="عرض '+r.name+'" data-room="'+i+'">'+thumb(i)+'<span>'+r.name+'</span></button>').join('');
const rail=$('thumbs');
function alignThumb(){
 const item=rail.children[scene],rect=item.getBoundingClientRect(),clip=rail.getBoundingClientRect();
 if(rect.left<clip.left+2||rect.right>clip.right-2)rail.scrollBy({left:rect.left-(clip.right+clip.left-rect.width)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
function position(){
 const w=$('gallery').clientWidth,h=$('gallery').clientHeight,W=Math.max(w,h*1672/941),H=Math.max(h,w*941/1672),mobile=w<760,shift=mobile?rooms[scene].focus:(w/h<1.38?.32:.42);
 $('photo').style.setProperty('--pos',100*shift+'%');
 const area=$('gallery').getBoundingClientRect(),shelf=document.querySelector('.spaces').getBoundingClientRect(),intro=document.querySelector('.intro').getBoundingClientRect();
 all('.pin').forEach((el,i)=>{
  let [,x,y]=rooms[scene].spots[i];
  if(mobile){
   const swap={cafe:[[26,32],[42,57],[30,68]],restaurant:[[36,59],[25,54],[43,68]],office:[[36,67],[29,38],[10,48]],lounge:[[31,49],[65,22],[41,80]],kitchen:[[44,70],[40,50],[29,49]],bath:[[37,72],[54,51],[43,60]],store:[[37,37],[45,68],[28,76]],bedroom:[[22,65],[34,82],[23,38]],clinic:[[44,75],[42,59],[55,49]]};
   if(swap[rooms[scene].img])[x,y]=swap[rooms[scene].img][i]
  }
  const left=W*x/100-(W-w)*shift,top=H*y/100-(H-h)*.5;
  el.style.left=left+'px';el.style.top=top+'px';
  el.hidden=left<24||left>w-24||top<100||top>shelf.top-area.top-22||(top>intro.top-area.top-25&&top<intro.bottom-area.top+25&&left>intro.left-area.left-27);
  el.classList.toggle('inward',left<180)
 });
}
let requestId=0;
function showRoom(i){
 scene=(i+rooms.length)%rooms.length;const r=rooms[scene],stamp=++requestId;
 $('spaceTitle').textContent=r.name;const idsHere=r.spots.map(([idx])=>idx);
 topMaterial=idsHere.find(idx=>!['wood','metal'].includes(products[idx].category))??0;
 wood=idsHere.find(idx=>products[idx].category==='wood')??1;
 studioLabel();
 all('.thumb').forEach((b,j)=>b.setAttribute('aria-pressed',j===scene));alignThumb();
 $('cta').textContent='خامات '+r.unit;
 $('boardTitle').textContent=r.unit;$('boardText').textContent=r.desc;
 $('board').innerHTML=r.spots.map(([id])=>'<button class="chip" data-detail="'+id+'"><img src="'+sample(id)+'" alt=""><span>'+products[id].name+icon('plus')+'</span></button>').join('');
 const drawPins=()=>{$('pins').innerHTML=r.spots.map(([p])=>'<button class="pin" data-detail="'+p+'" aria-label="تفاصيل '+products[p].name+'">'+icon('plus')+'<span>'+products[p].name+'</span></button>').join('');position()};
 if($('photo').lastElementChild.querySelector('img').getAttribute('src')===asset(r.img)){drawPins();return}
 $('pins').replaceChildren();
 const img=new Image();img.alt=r.name;img.src=asset(r.img);img.fetchPriority='high';
 img.decode().then(()=>{
  if(stamp!==requestId)return;
  const box=document.createElement('div');box.className='picture';box.append(img);$('photo').append(box);
  const prev=box.previousElementSibling;prev.style.setProperty('--pos',getComputedStyle($('photo')).getPropertyValue('--pos'));drawPins();
  requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.add('shown')));
  setTimeout(()=>prev.remove(),950);
 }).catch(()=>{if(stamp===requestId)toast('تعذّر عرض الصورة. جرّب مساحة أخرى.')});
}

function shiftSpace(n){go('space/'+(rooms.length+scene+n)%rooms.length)}
$('next').onclick=()=>shiftSpace(1);$('prev').onclick=()=>shiftSpace(-1);
$('roomName').onclick=()=>panel('look',scene);
$('saveLook').onclick=()=>editProject(-1,scene);
window.addEventListener('resize',()=>{position();alignThumb()});document.fonts.ready.then(position);
let start;$('gallery').addEventListener('touchstart',e=>start=e.target.closest('.spaces')?null:e.touches[0],{passive:true});$('gallery').addEventListener('touchend',e=>{if(!start)return;let d=e.changedTouches[0].clientX-start.clientX;if(Math.abs(d)>65&&Math.abs(d)>Math.abs(e.changedTouches[0].clientY-start.clientY)*2)shiftSpace((d>0?1:-1));start=null});
function projectView(){
 const msg='<p class="meta">تُحفظ مشاريعك على هذا المتصفح.</p>';
 return '<button class="createRoom" data-new="blank">'+icon('plus')+'مشروع خاص</button>'+projects.map((pr,i)=>'<button data-open="'+i+'" class="project"><div class="mini">'+pr.items.slice(0,5).map(j=>'<img src="'+sample(j)+'" alt="">').join('')+'</div><strong></strong><small>عدد الخامات '+pr.items.length+'</small></button>').join('')+(projects.length?'':'<p class="note">سمِّ مشروعك واختر خاماته، أو ابدأ من إحدى المساحات.</p><button class="outline full" data-panel="rooms">استكشف المساحات</button>')+msg
}
function editProject(i=-1,room=-1){
 activeProject=i;
 draft=i>=0?{name:projects[i].name,items:projects[i].items.slice()}:room>=0?{name:rooms[room].unit,items:rooms[room].spots.map(([p])=>p)}:{name:'',items:[]};
 panel('edit');
}
function renderEdit(){
 content.innerHTML='<form id="editor"><label for="titleBox">اسم المشروع</label><input id="titleBox" required maxlength="58" placeholder="مثلاً، معرض سيارات أو مكتبة"><div class="row"><b>اختَر الخامات</b><span id="tally"></span></div><div class="pickGrid">'+ids.map(i=>'<button type="button" data-pick="'+i+'"><img alt="" src="'+sample(i)+'"><span>'+products[i].name+'</span>'+icon('check')+'</button>').join('')+'</div><button class="pill full dark" type="submit">حفظ المشروع</button><p class="meta note">المشاريع محفوظة على هذا المتصفح.</p></form>';
 $('titleBox').value=draft.name;
 const refresh=()=>{all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',draft.items.includes(+b.dataset.pick)));$('tally').textContent=draft.items.length+' / '+products.length};
 refresh();
 all('[data-pick]').forEach(b=>b.onclick=()=>{let j=+b.dataset.pick;draft.items=draft.items.includes(j)?draft.items.filter(n=>n!==j):[...draft.items,j];refresh()});
 $('editor').onsubmit=e=>{e.preventDefault();draft.name=$('titleBox').value.trim();if(!draft.name){$('titleBox').focus();toast('اكتب اسم المشروع');return}
 if(!draft.items.length){toast('اختر خامة واحدة على الأقل');return}
 let copy=projects.slice();if(activeProject<0)activeProject=copy.length;copy[activeProject]=draft;
 if(!storeProjects(copy))return;
 go('project/'+activeProject,true);toast('تم حفظ المشروع')}
}
function storeProjects(copy){try{localStorage.setItem(boardKey,JSON.stringify(copy));projects=copy;return true}catch{toast('تعذّر الحفظ على هذا المتصفح');return false}}
function projectDetail(i){
 let pr=projects[i];$('drawerTitle').textContent=pr.name;
 content.innerHTML='<div class="projectActions"><button class="outline" data-edit="'+i+'">تعديل التشكيلة</button><button data-delete="'+i+'">حذف المشروع</button></div>'+list(pr.items)+'<button class="pill dark full" data-addproject="'+i+'">أضف التشكيلة للحقيبة</button>'+note;
}
const likeBtn=i=>'<button class="like" data-like="'+i+'">'+icon('heart')+'</button>';
const addBtn=i=>'<button aria-label="إضافة '+products[i].name+' للحقيبة" class="add" data-add="'+i+'">'+icon('plus')+'</button>';
const price=i=>'<p class="price">'+money(products[i].price)+' <small>/ '+(products[i].category==='light'?'قطعة':'عبوة')+'</small></p>';
const card=i=>'<article class="product"><button class="sample" data-detail="'+i+'"><img loading="lazy" alt="'+products[i].name+'" src="'+sample(i)+'"></button>'+likeBtn(i)+'<div class="row"><h3><button data-detail="'+i+'">'+products[i].name+'</button></h3>'+addBtn(i)+'</div>'+price(i)+'</article>';
function catalog(){
 $('filters').innerHTML=Object.entries(cats).map(([k,v])=>'<button data-filter="'+k+'" class="'+(filter===k?'on':'')+'">'+v+'</button>').join('');
 const subset=[7,6,12,10,3,2,1,4,8,5,9,0,11,13,14,15,16,17,18].filter(i=>filter==='all'||products[i].category===filter);
 $('products').innerHTML=subset.slice(0,expanded?ids.length:4).map(card).join('');$('more').hidden=subset.length<=4;$('more').innerHTML=(expanded?'عرض أقل':'عرض كل الخامات')+icon(expanded?'minus':'plus');sync();
}
$('more').onclick=()=>{expanded=!expanded;catalog();if(!expanded)$('collection').scrollIntoView()};
const drawer=$('drawer'),content=$('content');
const titles={projects:'مشاريعي',project:'المشروع',edit:'مشروع خاص',likes:'المفضلة',cart:'حقيبة التسوّق',menu:'القائمة',rooms:'المساحات',help:'دليل الاستخدام',search:'ابحث في سوق تشطيب'};
const note='<p class="meta note">الأسعار والمقاسات تجريبية. لا يتم إرسال طلبات أو تحصيل مبالغ.</p>';
const empty=s=>'<div class="empty">'+s+'<a href="#collection" class="pill dark">تسوّق الخامات</a></div>';
function list(items,isCart=false){return items.map(i=>'<div class="cartLine"><button class="item" data-detail="'+i+'"><img alt="" src="'+sample(i)+'"><span>'+products[i].name+'<small>'+money(products[i].price*(isCart?quantity(i):1))+'</small></span></button>'+(isCart?'<div class="qty"><button aria-label="إنقاص الكمية" data-dec="'+i+'">−</button>'+quantity(i)+'<button aria-label="زيادة الكمية" data-inc="'+i+'">+</button></div>':addBtn(i))+'</div>').join('')}

const aliases={};
function clean(s){return s.toLowerCase().replace(/[ًٌٍَُِّْـ]/g,'').replace(/[أآإٱ]/g,'ا').replace(/[ئىي]/g,'ي').replace(/ؤ/g,'و').replace(/ة/g,'ه').replace(/گ/g,'ك').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function stem(w){return w.replace(/^و?(?:بال|كال|لل|وال|ال)(?=.{3})/,'')}
for(const group of [
'خشب خشبي خشبيه اخشاب wood wooden', 'غامق غامقـه غامج غامجه داكن داكنه غامكه dark', 'فاتح فاتحه فاتحـه lightcolor', 'مسطر خطوط مخطط مخططه مضلع مضلعه شرائح خط بخطوط محزز مساطر', 'جدار جدران جداري جداريه حائط حيط حيطان حايط حايطية wall', 'للأرض ارض ارضية ارضيات ارضيه كاشي ارضيات floor','بلاط كاشي سيراميك سيراميكه تايل tile', 'اسود سوداء سوده اسودين black', 'اخضر خضراء خضره green', 'ابيض بيضاء بيضه white','ذهبي ذهبيه ذهب ذهبيات دهبي دهبيه gold golden', 'بني بنيه brown','رملي رمليه بيج beige', 'معرق معرقه عروق تعريق بعروق', 'رخام مرمر رخامي رخامات marble', 'حجر احجار حجري حجريه stone','مطفي مطفيه مط مات مطفأ','لميع يلمع لامع لامعه براق براقه', 'ضوء ضو نور اناره اضاءة اضائه انوار لمبات لمبه ليت لايت مصباح مصابيح اضويات light lighting lamp','معلق معلقه تدلي تتعلق سقف سقفي سقفيه دلايه تعليقه pendant','ثريا ثريات نجفه نجفات كريستال chandelier','دافئ دافي دافيه دافئه حار اصفر صفراء', 'صبغ اصباغ دهان دهانات طلاء طلاءات بويه paint','كافيه كافي كافيهات مقهى مقاهي كوفي قهوه cafe قهوه','مطعم مطاعم restaurant','غرفه غرف room rooms','مطبخ مطابخ kitchen','حمام حمامات تواليت حمامات bathroom','نوم منام bedroom','صالون صالونات','مكتب مكاتب مكتبي office','صاله معيشه استقبال مجلس صالات lounge','محل محلات متجر متاجر دكان دكاكين ستور shop','خارجي خارجيه واجهات واجهه حوش','وردى ورديه وردي زهري زهريه pink','زيتوني زيتونيه مريميه','اباجوره ابجوره اباجورات تيبل','مدور دائري كروي كرويه دوائر كرات كره','رخيص رخيصه اقتصادي اقتصاديه رخص ارخص','غالي غاليه اغلى'
]){let a=clean(group).split(' ').map(stem);for(const w of a)aliases[w]=a[0]}
const ignore=new Set(clean('اريد ابي ادور ابحث ابغي احتاج محتاج ابغي عندكم شي شيء يشبه عن على من الي الى في هو يكون تكون مال بيه بيها بي لل مع لون لونه لونها الوان عندي مثل حلو حلوه شكل شكله شكلهـا يناسب مناسبه مناسب اني انا او و ممكن اكو شنو جدا لي موديل للاقسام قسم صور صوره جميع كل منتجات منتج خامه خامات').split(' ').map(stem));
function tokens(s){
 return [...new Set(clean(s).split(' ').map(stem).map(t=>{
 if(aliases[t])return aliases[t];if(/^[ولب]/.test(t)&&aliases[t.slice(1)])return aliases[t.slice(1)];return t
 }).filter(t=>t.length>1&&!ignore.has(t)))]
}
const tags=[
 'حجر طبيعي بيج فاتح جداري ارضي ارضيات واجهة مسامي مخطط رخامي','خشب بني غامق لوح خشبي باركيه ارضيات جدار مكتب','رخام اسود غامق عروق خطوط بيضاء ارضيات حجر لامع مطبخ','معدن ذهبي لامع نحاس ديكور فاصل حواف','بلاط ارضيات بيج مطفي فاتح كاشي حمام مطبخ','بلاط كاشي منقط حصى رمادي ارضية فاتح حمام ملون','خشب بني فاتح عسلي باركيه ارضيات جدار','رخام اخضر غامق عروق بيضاء حجر لامع ارضيات','بلاط سيراميك اخضر غامق لامع جدار مستطيل صغير مطبخ كافيه حمام','خشب مخطط غامق بني بديل خشب ديكور حائط كسوة جدار كاونتر كافيه مطعم محل','صبغ جدار طيني ترابي احمر برتقالي مطفي خشن','حجر بيج فاتح واجهة خارجي طبيعي جدار','ضوء معلق ذهبي كروي زجاج ابيض ثريا دافئ سقف صالة استقبال مطعم كافيه','ضوء معلق اسود مطفي مفرد مخروطي مطبخ كافيه مطعم دافئ','ضوء جداري نحاس ذهبي دائري نصف كروي ابليك دافئ ممر فندق نوم','ضوء طاولة اباجورة خشب قماش بيج ابيض غرفة نوم مكتب دافئ','صبغ جدار اخضر زيتوني هادي مطفي فاتح','صبغ جدار ابيض كريمي عاجي اوف وايت بيج فاتح','صبغ جدار وردي مشمشي مطفي ترابي هادئ'
];
function near(a,b){
 if(a===b)return 1;
 if(a.length>=3&&(b.startsWith(a)||a.length>=4&&a.endsWith(b)&&b.length>=3))return .78;
 if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return 0;
 let x=0,y=0,miss=0;while(x<a.length&&y<b.length){if(a[x]===b[y]){x++;y++;continue}
 if(++miss>1)return 0;if(a.length>b.length)x++;else if(b.length>a.length)y++;else if(a[x+1]===b[y]&&a[x]===b[y+1]){x+=2;y+=2}else{x++;y++}}
 return miss+a.length-x+b.length-y<=1?.68:0
}
function find(q){
 const words=tokens(q).filter(t=>!['رخيص','غالي'].includes(t)),sort=tokens(q).includes('رخيص')?1:tokens(q).includes('غالي')?-1:0;
 function rank(a,b='',c=''){
 const sets=[tokens(a),tokens(b),tokens(c)];return words.reduce((n,w)=>n+Math.max(0,...sets.map((k,j)=>Math.max(0,...k.map(t=>near(w,t)))*[1,.89,.62][j])),0)
 }
 const scored=ids.map(i=>{let p=products[i];return [i,rank(p.name+' '+tags[i],p.en+' '+cats[p.category]+' '+p.id,p.desc+' '+rooms.filter(r=>r.spots.some(([j])=>j===i)).map(r=>r.name+' '+r.unit).join(' '))]});
 let high=Math.max(...scored.map(x=>x[1]));
 let found=scored.filter(x=>x[1]>0&&x[1]>=high*.59||!words.length&&sort).sort(([i,a],[j,b])=>sort?(products[i].price-products[j].price)*sort:b-a).map(x=>x[0]);
 const matches=arr=>arr.map((s,i)=>[i,rank(s.name+' '+(s.tag||s.unit))]).filter(x=>x[1]>=Math.max(.65,words.length*.5)).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 return {found,stores:matches(shops),spaces:matches(rooms)}
}
const examples=['خشب غامق مخطط للكافيه','ضوء ذهبي معلّق','رخام أسود بخطوط بيضاء','صبغ أخضر هادئ'];
const sampleSearch=()=>'<div class="queries">'+examples.map(q=>'<a href="#search/'+encodeURIComponent(q)+'">'+icon('search')+q+'</a>').join('')+'</div>';
function results(q){
 const {found,stores,spaces}=find(q);
 $('body').innerHTML='<h1>'+(q?'نتائج «'+safe(q)+'»':'ابحث بالوصف')+'</h1>'+
 (found.length?'<h2>المنتجات الأقرب لوصفك</h2>'+grid(found):'')+
 (stores.length?'<h2>المحلات</h2>'+shopList(stores):'')+
 (spaces.length?'<h2>المساحات</h2><div class="roomGrid">'+spaces.map(i=>'<button class="room-option" data-room="'+i+'">'+thumb(i)+'<span>'+rooms[i].name+'</span></button>').join('')+'</div>':'')+
 (!found.length&&!stores.length&&!spaces.length?'<p class="hint">'+(q?'ما لقينا نتيجة. جرّب لون أو خامة أو نوع المكان.':'اكتب شنو تحتاج بخانة البحث، أو جرّب أحد هالأوصاف.')+'</p>'+sampleSearch():'')
}
const query=$('q'),suggest=$('suggest');
function hints(){
 let q=query.value.trim().slice(0,180),{found,stores,spaces}=find(q);
 let row=(url,img,label,txt)=>'<a href="#'+url+'"><img alt="" src="'+img+'"><span>'+safe(label)+'<small>'+safe(txt)+'</small></span></a>';
 suggest.innerHTML=!q?'<b>جرّب البحث بالوصف</b>'+sampleSearch():stores.slice(0,1).map(i=>row('shop/'+i,imgUrl(shops[i].cover),shops[i].name,'محل')).join('')+spaces.slice(0,1).map(i=>row('space/'+i,asset(rooms[i].img+'-sm'),rooms[i].name,'مساحة')).join('')+found.slice(0,4).map(i=>row('product/'+i,sample(i),products[i].name,money(products[i].price))).join('')+'<button>'+(stores.length+spaces.length+found.length?'كل النتائج':'ما لقينا نتيجة، جرّب وصف ثاني')+'</button>';
 suggest.hidden=false
}
query.oninput=query.onfocus=hints;
query.onkeydown=e=>{if(e.key==='Escape')suggest.hidden=true};
$('searchform').onsubmit=e=>{e.preventDefault();go('search/'+encodeURIComponent(query.value.trim().slice(0,180)))};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#searchform'))suggest.hidden=true});
$('searchform').onfocusout=e=>{if(e.relatedTarget&&!$('searchform').contains(e.relatedTarget))suggest.hidden=true};


const grid=a=>'<div class="products">'+a.map(card).join('')+'</div>';
function shopHero(s){
 return '<div class="shopHero" style="--brand:'+s.color+'"><img alt="" src="'+imgUrl(s.cover)+'"><div>'+mark(s)+'<div><h1>'+safe(s.name)+'</h1><p>'+safe(s.tag)+'</p></div></div></div>'
}
function storefront(i){
 let s=shops[i];
 $('body').innerHTML=shopHero(s)+'<div class="row shopRow"><p>'+safe(s.desc)+'</p><a class="outline" href="#custom/'+i+'">تخصيص المحل</a></div><div class="row"><h2>منتجات المحل</h2><select id="order" aria-label="ترتيب المنتجات"><option value="0">ترتيب المحل</option><option value="1">الأقل سعراً</option><option value="-1">الأعلى سعراً</option></select></div><div id="inventory" class="'+(s.big?'big':'')+'"></div>';
 ($('order').onchange=()=>{$('inventory').innerHTML=grid(s.items.slice().sort((a,b)=>($('order').value)*(products[a].price-products[b].price)));sync()})()
}
async function upload(file,width){
 let img=new Image(),url=URL.createObjectURL(file);
 try{img.src=url;await img.decode();let c=document.createElement('canvas'),k=Math.min(1,width/Math.max(img.width,img.height));c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/webp',.84)}finally{URL.revokeObjectURL(url)}
}
function customize(i){
 const original=shops[i]||blankShop,s={...original,items:original.items.slice()};
 const field=(id,label,max)=>'<label>'+label+'<input type="text" id="f'+id+'" required maxlength="'+max+'" value="'+safe(s[id])+'"></label>';
 $('body').innerHTML='<h1>'+(shops[i]?'تخصيص المحل':'صمّم محلك')+'</h1><p class="hint">هذه معاينة خاصة. تُحفظ تعديلاتك في هذا المتصفح فقط.</p><div class="editShop"><form id="customize">'+field('name','اسم المحل',34)+field('tag','التخصص',44)+field('desc','عن المحل',130)+'<label>لون الهوية<input type="color" id="fcolor" value="'+s.color+'"></label><div class="fileRow"><label class="outline">رفع شعار<input type="file" id="flogo" accept="image/*"></label><button type="button" id="nologo">حذف الشعار</button><label class="outline">رفع غلاف<input type="file" accept="image/*" id="fcover"></label></div><b>أو اختَر غلافاً</b><div class="covers">'+pics.slice(0,8).map((p,j)=>'<button type="button" data-cover="'+p+'" aria-label="غلاف '+(j+1)+'"><img src="'+asset(p)+'" alt=""></button>').join('')+'</div><label><input type="checkbox" id="fbig" '+(s.big?'checked':'')+'> عرض المنتجات بصور كبيرة</label><b>ترتيب المنتجات</b><div id="arrange"></div><div class="fileRow"><button class="pill dark" id="saveShop">حفظ التغييرات</button><button type="button" id="restore">استعادة التصميم الأصلي</button></div></form><aside><b>معاينة مباشرة</b><div id="live"></div></aside></div>';
 if(i===own){
 const picker=document.createElement('details');picker.className='inventoryPicker';
 picker.innerHTML='<summary>اختَر منتجات محلك من الكتالوج</summary><div>'+ids.map(j=>'<label><input type="checkbox" data-stock="'+j+'" '+(s.items.includes(j)?'checked':'')+'><img alt="" src="'+sample(j)+'">'+products[j].name+'</label>').join('')+'</div>';
 $('arrange').previousElementSibling.before(picker);
 picker.onchange=e=>{const j=+e.target.dataset.stock;if(e.target.checked)s.items.push(j);else s.items=s.items.filter(k=>k!==j);arrange()}
 }
 function preview(){
 for(let k of ['name','tag','desc','color'])s[k]=$('f'+k).value.trim();
 s.big=$('fbig').checked;if(i===own)s.mark=Array.from(s.name)[0]||'م';
 $('live').innerHTML=shopHero(s)+'<p>'+safe(s.desc)+'</p><div class="covers '+(s.big?'larger':'')+'">'+s.items.map(j=>'<img alt="'+products[j].name+'" src="'+sample(j)+'">').join('')+'</div>';
 all('[data-cover]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cover===s.cover))
 }
 function arrange(){
 $('arrange').innerHTML=s.items.map((j,n)=>'<div class="row"><span>'+products[j].name+'</span><button type="button" data-move="'+n+'" '+(!n?'disabled':'')+'>↑ للأعلى</button><button type="button" data-down="'+n+'" '+(n===s.items.length-1?'disabled':'')+'>↓ للأسفل</button></div>').join('');
 all('[data-move],[data-down]').forEach(b=>b.onclick=()=>{let j=+(b.dataset.move??b.dataset.down);s.items.splice(j+(b.dataset.move!=null?-1:1),0,s.items.splice(j,1)[0]);arrange()});preview()
 }
 arrange();$('customize').oninput=preview;
 all('[data-cover]').forEach(b=>b.onclick=()=>{s.cover=b.dataset.cover;preview()});
 $('nologo').onclick=()=>{delete s.logo;preview()};
 let loading=0;
 for(let k of ['cover','logo'])$('f'+k).onchange=async e=>{const f=e.target.files[0];if(!f)return;loading++;$('saveShop').disabled=true;try{s[k]=await upload(f,k==='cover'?1280:200);if($('live'))preview()}catch{toast('تعذّر فتح الصورة. جرّب JPG أو PNG.')}finally{loading--;if($('saveShop'))$('saveShop').disabled=!!loading;e.target.value=''}};
 function save(v){try{localStorage.setItem('tash-shop4-'+i,JSON.stringify(v));shops[i]=v;go('shop/'+i,true);toast('حُفظ تصميم المحل على هذا الجهاز')}catch{toast('المساحة غير كافية، جرّب صورة أصغر')}}
 $('customize').onsubmit=e=>{e.preventDefault();if(loading)return;if(!s.items.length)return toast('اختَر منتجاً واحداً على الأقل');if(!s.name||!s.desc||!s.tag)return toast('أكمل بيانات المحل');save(s)};
 $('restore').onclick=e=>{e.currentTarget.innerText='تأكيد استعادة التصميم الأصلي';e.currentTarget.onclick=()=>save({...defaults[i]||blankShop})}
}
function detail(i,ref){
 let p=products[i],seller=shops[ref]?.items.includes(i)?+ref:shops.findIndex(s=>s.items.includes(i)),s=shops[seller];
 $('body').innerHTML='<div class="productPage"><div class="detailArt"><img src="'+sample(i)+'" alt="'+p.name+'">'+likeBtn(i)+'</div><div><a class="seller" href="#shop/'+seller+'">'+mark(s)+safe(s.name)+icon('prev')+'</a><h1>'+p.name+'</h1>'+price(i)+'<p>'+p.desc+'</p><div class="facts"><span>'+cats[p.category]+'</span><bdi>'+p.size+'</bdi><bdi>'+p.id+'</bdi></div><button data-buy="'+i+'" class="pill dark">'+icon('bag')+'أضف للحقيبة</button><div class="fileRow">'+(p.category==='light'?'':'<a href="#capture/'+i+'">'+icon('camera')+'جرّب على صورتك</a>')+(i<12?'<a data-try="'+i+'" href="#studio">'+icon('cube')+'استوديو 3D</a>':'')+'</div></div></div><h2>أيضاً من '+safe(s.name)+'</h2><div data-seller="'+seller+'">'+grid(s.items.filter(j=>j!==i))+'</div>'
}
let current='',arg,dispose=()=>{};
function go(url,replace=false){
 const h=window.history;let depth=h.state?.depth||0;
 h[replace||location.hash==='#'+url?'replaceState':'pushState']({depth:depth+(replace||location.hash==='#'+url?0:1)},'','#'+url);route()
}
const panel=(type,i)=>go(type+(i==null?'':'/'+i));
function back(){if(window.history.state?.depth)window.history.back();else go('home',true)}
$('back').onclick=back;
window.addEventListener('popstate',route);
function route(){
 let [type='home',v='',ref]=location.hash.slice(1).split('/');type=type||'home';
 try{v=decodeURIComponent(v)}catch{v=''}
 let i=/^\d+$/.test(v)?Number(v):0;
 if(['shop','custom'].includes(type)&&!shops[i]&&!(type==='custom'&&i===own))type='shops';
 if(type==='product'&&!products[i])type='collection';
 if(['space','look'].includes(type)&&!rooms[i])type='rooms';
 if((type==='project'&&!projects[i])||(type==='edit'&&!draft))type='projects';
 if(!['home','shop','custom','product','shops','space','look','collection','studio','capture',...Object.keys(titles)].includes(type))type='home';
 dispose();dispose=()=>{};current=type;arg=i;suggest.hidden=true;query.blur();query.value=type==='search'?v:'';
 for(const id of ['landing','page','visit','drawer','studio','collection'])$(id).hidden=true;
 $('body').replaceChildren();content.replaceChildren();
 let navKey=({custom:'shops',shop:'shops',product:'collection',space:'rooms',look:'rooms'})[type]||type;
 all('#nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+navKey));
 let title=({home:'الرئيسية',shops:'المحلات',shop:shops[i]?.name,custom:'تخصيص المحل',product:products[i]?.name,space:rooms[i]?.name,look:rooms[i]?.name,collection:'المنتجات والخامات',capture:'صوّر مساحتك',studio:'استوديو 3D'})[type]||titles[type];
 document.title=title+' | سوق تشطيب';
 if(type==='home'){$('landing').hidden=false;home()}
 else if(type==='space'){$('visit').hidden=false;showRoom(i)}
 else if(type==='studio'){$('studio').hidden=false;window.dispatchEvent(new Event('resize'))}
 else if(type==='collection'){$('collection').hidden=false;filter=Object.hasOwn(cats,v)?v:'all';expanded=true;catalog();$('more').hidden=true}
 else if(['shop','shops','custom','product','capture','search'].includes(type)){
 $('page').hidden=false;
 $('crumb').innerHTML='<button data-back="1">'+icon('next')+'رجوع</button>'+(type==='shop'||type==='custom'?'<a href="#shops">المحلات</a>':'')+'<span>'+safe(title)+'</span>';
 if(type==='shops')$('body').innerHTML='<div class="row directory"><h1>كل المحلات</h1><a class="pill dark" href="#custom/6">'+icon(shops[own]?'folder':'plus')+(shops[own]?'تخصيص محلي':'صمّم محلك')+'</a></div>'+shopList(shops[own]?[own,0,1,2,3,4,5]:shops.map((s,j)=>j));
 if(type==='shop')storefront(i);
 if(type==='custom')customize(i);
 if(type==='product')detail(i,ref);
 if(type==='search'){results(v);if(!v)query.focus({preventScroll:true})}
 if(type==='capture')dispose=window.capturePage($('body'),{products,sample,icon,asset,initial:i});
 }else{drawer.hidden=false;renderPanel(type,i)}
 sync();window.scrollTo({top:0,behavior:'instant'});
}


function renderPanel(type,i){
 $('drawerTitle').textContent=titles[type]||(type==='look'?rooms[i].name:products[i].name);content.scrollTop=0;
 if(type==='menu')content.innerHTML='<nav class="mobileLinks">'+$('nav').innerHTML+'<button data-panel="likes">المفضلة</button><button data-panel="help">دليل الاستخدام</button></nav>';
 if(type==='help')content.innerHTML='<div class="guide"><h3>البحث بالوصف</h3><p>اكتب اللون والاستخدام ونوع الخامة بأي ترتيب. يطابق البحث الكلمات ومرادفاتها مع الكتالوج التجريبي.</p><h3>صمّم محلك</h3><p>من المحلات، افتح «صمّم محلك» واختر غلافك وشعارك ومنتجاتك. تُحفظ المعاينة على هذا المتصفح فقط.</p><h3>صوّر مساحتك</h3><p>التقط صورة أو ارفعها، ثم حدّد الجدار أو الأرضية واسحب النقاط إلى الزوايا. المعاينة تقريبية ولا تقيس الأبعاد. احفظ الصورة قبل مغادرة القسم.</p><h3>استكشف المساحات</h3><p>اختر نوع المشروع واضغط على علامات + لمعاينة الخامات المقترحة. اضغط زر الخامات لمعاينة التشكيلة كاملة. من «مشاريعي» أنشئ أي مشروع بالاسم والخامات التي تختارها.</p><h3>نسّق الخامات</h3><p>غيّر سطح الحجر في الاستوديو واسحب المجسّم لتدويره. اضغط على القلب لحفظ أي خامة في المفضلة.</p><h3>احفظ اختياراتك</h3><p>تبقى المفضلة والحقيبة على هذا المتصفح. يمكنك تعديل عدد العبوات ونسخ الملخص لمشاركته.</p>'+note+'</div>';
 drawer.classList.toggle('large',type==='rooms');
 if(type==='rooms')content.innerHTML=roomList();
 if(type==='projects'){content.innerHTML=projectView();all('[data-open] strong').forEach((el,j)=>el.textContent=projects[j].name)}
 if(type==='project')projectDetail(i);
 if(type==='edit')renderEdit();
 if(type==='look')content.innerHTML='<img class="wide" src="'+asset(rooms[i].img)+'" alt=""><p class="note">الخامات المقترحة لهذه المساحة</p>'+list(rooms[i].spots.map(s=>s[0]))+'<button class="pill dark full" data-pack="'+i+'">أضف التشكيلة للحقيبة</button><button class="outline full" data-save="'+i+'">احفظ في مشاريعي</button>'+note;

 if(type==='likes'){const fav=ids.filter(i=>favorites.has(i));content.innerHTML=(favStores.size?'<h2>المحلات</h2>'+shopList([...favStores]):'')+(fav.length?'<h2>المنتجات</h2>'+grid(fav):favStores.size?'':empty('المفضلة فارغة'))}
 if(type==='cart'){
  const chosen=ids.filter(i=>quantity(i)),total=chosen.reduce((n,i)=>n+products[i].price*quantity(i),0);
  content.innerHTML=chosen.length?list(chosen,true)+'<div class="priceRow"><b>المجموع التقديري</b><b>'+money(total)+'</b></div>'+note+'<button class="pill dark full" id="copy">'+icon('copy')+'نسخ ملخص الحقيبة</button><a href="#collection" class="outline full">متابعة التسوّق</a>':empty('حقيبتك فارغة حالياً');
  if($('copy'))$('copy').onclick=async()=>{
    let str='سوق تشطيب | قائمة تقديرية\n'+chosen.map(j=>products[j].name+' × '+quantity(j)+' — '+money(products[j].price*quantity(j))).join('\n')+'\nالمجموع التقديري '+money(total);
    try{await navigator.clipboard.writeText(str);toast('تم نسخ الملخص')}catch{let t=$('summary')||document.createElement('textarea');t.id='summary';t.value=str;content.append(t);t.select();t.scrollIntoView();toast('الملخص جاهز للنسخ اليدوي')}
  };
 }

 sync()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;const d=b.dataset;
 if(d.try!=null){let i=+d.try;if(i!==3){if(products[i].category==='wood')wood=i;else topMaterial=i;studioLabel()}}

 if(b.tagName==='A'&&b.hash&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();go(b.hash.slice(1));return}
 if(d.back)back();
 if(d.slide!=null)showAd(+d.slide);
 if(d.favstore!=null){let j=+d.favstore;favStores.has(j)?favStores.delete(j):favStores.add(j);try{localStorage.setItem('tash-favstores',JSON.stringify([...favStores]))}catch{}b.classList.toggle('saved',favStores.has(j));b.setAttribute('aria-pressed',favStores.has(j));sync();if(current==='likes')renderPanel('likes')}
 if(d.new)editProject();
 if(d.open!=null)panel('project',+d.open);
 if(d.edit!=null)editProject(+d.edit);
 if(d.save!=null)editProject(-1,+d.save);
 if(d.delete!=null){
  b.parentElement.innerHTML='<button class="outline" data-canceldelete="'+d.delete+'">إلغاء</button><button data-confirmdelete="'+d.delete+'">تأكيد الحذف</button>';
 }
 if(d.canceldelete!=null)projectDetail(+d.canceldelete);
 if(d.confirmdelete!=null&&storeProjects(projects.filter((p,i)=>i!==+d.confirmdelete))){go('projects',true);toast('تم حذف المشروع')}
 if(d.addproject!=null){projects[+d.addproject].items.forEach(p=>change(p,1));panel('cart')}
 if(d.panel)panel(d.panel);

 if(d.room!=null)go('space/'+d.room);
 if(d.detail!=null){let seller=current==='shop'?arg:b.closest('[data-seller]')?.dataset.seller;go('product/'+d.detail+(seller!=null?'/'+seller:''))}
 if(d.like!=null){let i=+d.like;favorites.has(i)?favorites.delete(i):favorites.add(i);sync();if(current==='likes')renderPanel('likes')}
 if(d.filter)go('collection/'+d.filter)
 if(d.add!=null){change(+d.add,1);toast('أضفنا '+products[d.add].name+' للحقيبة')}
 if(d.buy!=null){change(+d.buy,1);panel('cart')}
 if(d.pack!=null){rooms[d.pack].spots.forEach(([p])=>change(p,1));panel('cart')}

 if(d.inc!=null||d.dec!=null){change(+(d.inc??d.dec),d.inc!=null?1:-1);renderPanel('cart')}
});
function studioLabel(){
 window.surfaceTop=products[topMaterial].material;
 window.surfaceWood=products[wood].material;
 all('[data-material]').forEach(b=>{const n=+b.dataset.material;const on=n===topMaterial||n===wood;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)});
 $('topLabel').textContent=products[topMaterial].name;$('woodLabel').textContent=products[wood].name; $('setAdd').innerHTML=icon('bag')+'أضف التشكيلة للحقيبة';document.querySelector('.studioText p').textContent='اختر السطح والخشب مع فاصل من النحاس المصقول، واسحب المجسّم لتدويره.'}
function swatch(j){return '<button data-material="'+j+'" aria-label="'+products[j].name+'" title="'+products[j].name+'"></button>'}
$('tops').innerHTML=[0,2,4,5,7,8,10,11].map(swatch).join('');$('woods').innerHTML=[1,6,9].map(swatch).join('');
all('[data-material]').forEach(el=>{const j=+el.dataset.material;el.style.backgroundImage='url('+sample(j)+')';el.addEventListener('click',()=>{if(products[j].category==='wood')wood=j;else topMaterial=j;studioLabel()})});
$('setAdd').onclick=()=>{[topMaterial,wood,3].forEach(i=>change(i,1));panel('cart')};
function updateControl(){let spin=$('rotate').getAttribute('aria-pressed')==='true';$('rotate').innerHTML=icon(spin?'pause':'play')+(spin?'إيقاف الدوران':'تشغيل الدوران');$('explode').innerHTML=icon('layers')+($('explode').getAttribute('aria-pressed')==='true'?'ضمّ الطبقات':'فصل الطبقات')}
for(let id of ['rotate','explode'])new MutationObserver(updateControl).observe($(id),{attributes:true,attributeFilter:['aria-pressed']});

studioLabel();route();
window.surfaces={};
Promise.all(ids.slice(0,12).map(async i=>{let tex=new Image();tex.src=sample(i);await tex.decode();window.surfaces[products[i].material]=tex})).then(()=>{let s=document.createElement('script');s.src='scene.js';document.body.append(s)});
})();
