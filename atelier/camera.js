
window.capturePage=function(root,{products,sample,icon,asset,initial}){
 const $=id=>root.querySelector('#'+id),options=products.map((p,i)=>i).filter(i=>products[i].category!=='light');
 let selected=options.includes(initial)?initial:0,stream,closed=false,turn=0,base,tex,points,drag=-1,floor=false,before=false,opacity=.82,version=0;
 root.innerHTML='<h1>صوّر مساحتك</h1><p class="hint">صوّر المكان أو ارفع صورة، وحدّد السطح اللي تريد تغيّره. تبقى الصورة على جهازك.</p><div class="camGrid"><div><div class="camStage"><img id="starter" src="'+asset('vacant')+'" alt="نموذج لمساحة فارغة"><video id="video" hidden autoplay playsinline muted></video><canvas id="photoOut" hidden></canvas><div id="handles" hidden></div></div><div class="fileRow" id="camButtons" hidden><button class="pill dark" id="snap">التقط الصورة</button><button id="stop">إلغاء</button></div><div id="editBar" class="fileRow" hidden><button id="turn" class="outline">تدوير ↻</button><button id="compare" class="outline">قبل التعديل</button><button id="reset">ضبط الزوايا</button></div></div><aside><div id="source"><h2>اختَر صورة المكان</h2><button class="pill dark full" id="liveCamera">'+icon('camera')+'فتح الكاميرا</button><label class="outline picker">رفع صورة من الجهاز<input id="upload" type="file" accept="image/*"></label><label class="outline picker" id="native">تصوير بكاميرا الهاتف<input id="take" type="file" accept="image/*" capture="environment"></label><button id="demo" class="outline full">جرّب الغرفة النموذجية</button><p class="hint">لنتيجة أوضح، خلّي زوايا السطح الأربعة داخل الصورة واستخدم إضاءة متوازنة.</p></div><div id="settings" hidden><div class="filters" id="surface"><button class="on" id="wall">الجدار</button><button id="floor">الأرضية</button></div><p>اسحب النقاط الأربع لحدود السطح.</p><b id="texture"></b><div class="textureGrid">'+options.map(i=>'<button data-tex="'+i+'" aria-label="'+products[i].name+'" title="'+products[i].name+'"><img src="'+sample(i)+'" alt=""></button>').join('')+'</div><label>وضوح الخامة<input type="range" id="alpha" value="82" min="0" max="100"></label><div class="fileRow"><button class="pill dark" id="download">حفظ الصورة</button><a id="view">عرض المنتج</a></div><button class="outline" id="replace">تغيير الصورة</button></div><p class="msg" id="camMsg" role="status"></p></aside></div>';
 const v=$('video'),out=$('photoOut'),ctx=out.getContext('2d'),handles=$('handles'),msg=t=>$('camMsg').textContent=t;
 function stop(){
 turn++;stream?.getTracks().forEach(track=>track.stop());stream=null;v.srcObject=null;v.hidden=true;$('starter').hidden=!!base;$('camButtons').hidden=true;$('liveCamera').disabled=false
 }
 $('stop').onclick=stop;
 $('liveCamera').onclick=async()=>{
 stop();const t=turn;msg('');$('liveCamera').disabled=true;
 try{
 let device=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600}},audio:false});
 if(closed||t!==turn){device.getTracks().forEach(track=>track.stop());return}
 stream=device;v.srcObject=stream;v.hidden=false;$('starter').hidden=true;$('camButtons').hidden=false;await v.play();
 }catch(e){if(!closed&&turn===t){stop();msg('تعذّر فتح الكاميرا هنا. تأكد من الإذن أو ارفع صورة من جهازك.')}}};
 $('snap').onclick=()=>{if(v.videoWidth)load(v,v.videoWidth,v.videoHeight);else msg('انتظر لحين ظهور الصورة')};
 function paint(){
 if(closed||!base||!points)return;
 const w=out.width,h=out.height;
 ctx.drawImage(base,0,0);
 handles.hidden=before;
 if(before)return;
 const pts=points.map(([x,y],i)=>{let el=handles.children[i];el.style.left=x*100+'%';el.style.top=y*100+'%';return [x*w,y*h]});
 if(!tex)return;
 ctx.save();ctx.beginPath();pts.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.clip();
 const [a,b,c,d]=pts;
 const mix=(p,q,t)=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])];
 const along=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
 const ratio=floor?Math.max(.2,Math.min(1,along(a,b)/along(d,c))):1;
 const layer=sheet,uw=layer.width,vh=layer.height;
 const count=Math.ceil(Math.max(along(a,d),along(b,c))),strip=vh/count;
 for(let n=0;n<count;n++){
 let y=n/count,t=y*ratio/(1-y+y*ratio),t2=(y+1/count)*ratio/(1-(y+1/count)*(1-ratio));
 let l=mix(a,d,t),r=mix(b,c,t),l2=mix(a,d,t2),r2=mix(b,c,t2);
 ctx.setTransform((r[0]-l[0])/uw,(r[1]-l[1])/uw,((l2[0]-l[0])+(r2[0]-r[0]))*.5,((l2[1]-l[1])+(r2[1]-r[1]))*.5,l[0],l[1]);
 ctx.drawImage(layer,0,n*strip,uw,strip,0,-.6,uw,2.25)
 }
 ctx.restore();ctx.globalAlpha=1-opacity;ctx.drawImage(base,0,0);ctx.globalAlpha=1
 }
 const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=800;
 async function choose(i){
 const n=++version;selected=i;let im=new Image();im.src=sample(i);
 $('texture').textContent=products[i].name;$('view').href='#product/'+i;
 root.querySelectorAll('[data-tex]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tex===i));
 $('download').disabled=true;tex=null;
 try{await im.decode();if(closed||version!==n)return;tex=im;
 let context=sheet.getContext('2d'),size=products[i].category==='wood'?400:products[i].category==='tile'?200:600;
 for(let x=0;x<1200;x+=size)for(let y=0;y<800;y+=size)context.drawImage(tex,x,y,size,size);
 $('download').disabled=false;toggle(false)
 }catch{if(!closed)msg('تعذّرت قراءة الخامة. اختَر خامة ثانية.')}
 }
 function toggle(val){before=val;$('compare').textContent=before?'بعد التعديل':'قبل التعديل';paint()}
 function reset(useFloor){
 floor=useFloor;$('floor').classList.toggle('on',floor);$('wall').classList.toggle('on',!floor);
 points=floor?[[.14,.78],[.88,.78],[.98,.98],[.02,.98]]:[[.136,.20],[.89,.20],[.89,.774],[.136,.774]];toggle(false)
 }
 function load(img,w,h){
 if(closed)return;
 const k=Math.min(1,1600/Math.max(w,h));base=document.createElement('canvas');out.width=base.width=Math.max(1,w*k);out.height=base.height=Math.max(1,h*k);
 base.getContext('2d').drawImage(img,0,0,out.width,out.height);stop();msg('');$('source').hidden=true;out.hidden=$('settings').hidden=$('editBar').hidden=false;reset(false);choose(selected)
 }
 async function open(src){
 stop();const t=turn;let img=new Image();img.src=src;msg('جارٍ فتح الصورة…');
 try{await img.decode();if(t===turn)load(img,img.naturalWidth,img.naturalHeight)}
 catch{if(!closed&&turn===t)msg('ما قدرنا نفتح الصورة. جرّب صيغة JPG أو PNG.')}
 finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
 }
 for(const id of ['upload','take'])$(id).onchange=e=>{let f=e.target.files[0];if(f)open(URL.createObjectURL(f));e.target.value=''};
 $('demo').onclick=()=>open(asset('vacant'));
 $('replace').onclick=()=>{base=null;tex=null;version++;$('source').hidden=false;$('starter').hidden=false;out.hidden=handles.hidden=$('settings').hidden=$('editBar').hidden=true;msg('')};
 $('turn').onclick=()=>{let rotated=document.createElement('canvas');rotated.width=base.height;rotated.height=base.width;let c=rotated.getContext('2d');c.translate(rotated.width,0);c.rotate(Math.PI/2);c.drawImage(base,0,0);base=rotated;out.width=base.width;out.height=base.height;reset(floor)};
 $('wall').onclick=()=>reset(false);$('floor').onclick=()=>reset(true);$('reset').onclick=()=>reset(floor);
 $('compare').onclick=()=>toggle(!before);$('alpha').oninput=e=>{opacity=e.target.value/100;toggle(false)};
 root.querySelectorAll('[data-tex]').forEach(b=>b.onclick=()=>choose(+b.dataset.tex));
 function move(i,x,y){
 let next=points.map(a=>a.slice());next[i]=[x,y].map(v=>Math.min(1,Math.max(0,v)));
 if(next.every(([x,y],k)=>{let [a,b]=next[(k+1)%4],[c,d]=next[(k+2)%4];return (a-x)*(d-y)-(b-y)*(c-x)>.002})){points=next;paint()}
 }
 for(let i=0;i<4;i++){
 const b=document.createElement('button');b.setAttribute('aria-label','زاوية '+(i+1));handles.append(b);
 b.onpointerdown=e=>{drag=i;b.setPointerCapture(e.pointerId)};
 b.onpointermove=e=>{if(drag!==i)return;let r=out.getBoundingClientRect();move(i,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>drag=-1;
 b.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();let [x,y]=points[i];move(i,x+.01*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),y+.01*((e.key==='ArrowDown')-(e.key==='ArrowUp')))}
 }
 $('download').onclick=()=>{toggle(false);let a=document.createElement('a');a.href=out.toDataURL('image/jpeg',.94);a.download='tashteeb.jpg';a.click()};
 function leave(){if(stream)stop()}
 function visibility(){if(document.hidden)leave()}
 document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',leave);
 return ()=>{closed=true;stop();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',leave)}
};

