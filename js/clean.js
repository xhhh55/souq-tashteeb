// تفريغ الغرفة: من الصورة وأصنافها وعمقها وصندوق الغرفة يطلع (١) قناع الأغراض (٢) صورة نظيفة بلاها. حساب صرف، يشتغل بالخلفية
import {WALL,FLOOR,CEIL} from './fit.js';
const D2=Math.PI/180,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
/* أشياء من البناء: شبابيك وأبواب وستاير وإنارة السقف. تبقى حتى لو فرغنا */
const FIX=new Set([3,9,15,19,59,64,83,86,135,140]),SKY=new Set([2,3,5,9,18]);
/* لكل بكسل: أي سطح من الصندوق وراه، ووين عليه (u,v بالمتر)، وشكد بعيد */
export function rays(r,W,H){const F=.5/Math.tan(r.fov*D2/2),ar=W/H,co=Math.cos(r.yaw*D2),si=Math.sin(r.yaw*D2),e=r.ext,N=W*H,P=new Uint8Array(N),U=new Float32Array(N),V=new Float32Array(N),T=new Float32Array(N);
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i++){const d=[((k+.5)/W-.5)*ar/F,(.5-(j+.5)/H)/F,-1],x=dot(r.rt,d),y=dot(r.up,d),z=-dot(r.fw,d),u=x*co-z*si,v=x*si+z*co;let t=1e9,p=0;const q=(s,n)=>{if(s>0&&s<t){t=s;p=n}};
  if(y<0)q(r.h/-y,1);if(v<0)q(e.b/-v,2);if(u<0)q(e.l/-u,3);if(u>0)q(e.r/u,4);if(y>0)q((r.H-r.h)/y,5);if(t>40)t=40;P[i]=p;T[i]=t;const a=u*t,b=r.h+y*t,c=v*t;if(p===1||p===5){U[i]=a;V[i]=c}else if(p===2){U[i]=a;V[i]=b}else{U[i]=c;V[i]=b}}
 return{P,U,V,T,W,H}}
const scale=(a,w,h,W,H)=>{const o=new Float32Array(W*H);for(let j=0,i=0;j<H;j++){const y=cl((j+.5)/H*h-.5,0,h-1),y0=y|0,y1=Math.min(h-1,y0+1),f=y-y0;for(let k=0;k<W;k++,i++){const x=cl((k+.5)/W*w-.5,0,w-1),x0=x|0,x1=Math.min(w-1,x0+1),g=x-x0;o[i]=(a[y0*w+x0]*(1-g)+a[y0*w+x1]*g)*(1-f)+(a[y1*w+x0]*(1-g)+a[y1*w+x1]*g)*f}}return o};
const blur=(a,W,H,r)=>{const t=new Float32Array(a.length),o=new Float32Array(a.length);for(let j=0;j<H;j++){let s=0,n=0,b=j*W;for(let k=-r;k<=r;k++)if(k>=0&&k<W){s+=a[b+k];n++}for(let k=0;k<W;k++){t[b+k]=s/n;const q=k+r+1,p=k-r;if(q<W){s+=a[b+q];n++}if(p>=0){s-=a[b+p];n--}}}for(let k=0;k<W;k++){let s=0,n=0;for(let j=-r;j<=r;j++)if(j>=0&&j<H){s+=t[j*W+k];n++}for(let j=0;j<H;j++){o[j*W+k]=s/n;const q=j+r+1,p=j-r;if(q<H){s+=t[q*W+k];n++}if(p>=0){s-=t[p*W+k];n--}}}return o};
/* مرشّح موجّه: يخلي حافة القناع تمشي على حافة الشي بالصورة */
function guided(I,p,W,H,r,e){const f=a=>blur(a,W,H,r),n=I.length,mI=f(I),mp=f(p),Ip=new Float32Array(n),II=new Float32Array(n);for(let i=0;i<n;i++){Ip[i]=I[i]*p[i];II[i]=I[i]*I[i]}const mIp=f(Ip),mII=f(II),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){a[i]=(mIp[i]-mI[i]*mp[i])/(mII[i]-mI[i]*mI[i]+e);b[i]=mp[i]-a[i]*mI[i]}const ma=f(a),mb=f(b);for(let i=0;i<n;i++)a[i]=cl(ma[i]*I[i]+mb[i]);return a}
const grow=(m,W,H,r)=>{const b=blur(m,W,H,r),o=new Float32Array(m.length);for(let i=0;i<m.length;i++)o[i]=cl(b[i]*(2*r+1)*1.1);return o};
/* رقعة: يملي الفراغ من اللي حواليه بنعومة (هرم ينزل ويصعد) */
function fill(C,w,W,H){if(W<3||H<3)return;let any=0;for(let i=0;i<w.length;i++)if(w[i]<.999){any=1;break}if(!any)return;const W2=(W+1)>>1,H2=(H+1)>>1,c=new Float32Array(W2*H2*3),q=new Float32Array(W2*H2);
 for(let j=0;j<H2;j++)for(let k=0;k<W2;k++){let s=0,r=0,g=0,b=0;for(let y=-1;y<3;y++)for(let x=-1;x<3;x++){const J=j*2+y,K=k*2+x;if(J<0||K<0||J>=H||K>=W)continue;const i=J*W+K,t=w[i]*((y===0||y===1)?3:1)*((x===0||x===1)?3:1);s+=t;r+=C[i*3]*t;g+=C[i*3+1]*t;b+=C[i*3+2]*t}const i=j*W2+k;if(s>0){c[i*3]=r/s;c[i*3+1]=g/s;c[i*3+2]=b/s}q[i]=Math.min(1,s/12)}
 fill(c,q,W2,H2);for(let j=0;j<H;j++){const y=cl((j+.5)/2-.5,0,H2-1),y0=y|0,y1=Math.min(H2-1,y0+1),f=y-y0;for(let k=0;k<W;k++){const i=j*W+k,t=w[i];if(t>=.999)continue;const x=cl((k+.5)/2-.5,0,W2-1),x0=x|0,x1=Math.min(W2-1,x0+1),g=x-x0;for(let n=0;n<3;n++){const v=(c[(y0*W2+x0)*3+n]*(1-g)+c[(y0*W2+x1)*3+n]*g)*(1-f)+(c[(y1*W2+x0)*3+n]*(1-g)+c[(y1*W2+x1)*3+n]*g)*f;C[i*3+n]=C[i*3+n]*t+v*(1-t)}}}}
/* px: RGBA بمقاس W×H. z,L: عمق وأصناف بمقاس w×h. r: الغرفة من fit */
export function analyse(px,W,H,z,L,w,h,r){const N=W*H,R=rays(r,W,H),Z=scale(z,w,h,W,H),lum=new Float32Array(N);for(let i=0;i<N;i++)lum[i]=(.3*px[i*4]+.59*px[i*4+1]+.11*px[i*4+2])/255;
 const at=(j,k)=>L[Math.min(h-1,(j+.5)/H*h|0)*w+Math.min(w-1,(k+.5)/W*w|0)],obj=new Float32Array(N),fix=new Float32Array(N);
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i++){const c=at(j,k),p=R.P[i],T=R.T[i],d=Z[i]*r.k,gap=(T-d)/Math.max(.6,T),far=gap<.16;/* قريب من السطح اللي وراه */
  if(FIX.has(c)&&(gap<.2||p===5||c===140||c===83||c===86)){fix[i]=1;continue}
  let o;if(FLOOR.has(c))o=p===1?0:gap<.12?0:.9;else if(c===CEIL)o=0;else if(WALL.has(c)&&!FIX.has(c))o=p===1?(gap<.1?.2:1):gap<.22?0:gap<.32?.5:1;else o=1;obj[i]=o}
 const M=Math.max(W,H),rr=Math.max(3,Math.round(M*.012));const win=tidy(fix,R,blur(obj,W,H,rr),lum,at,W,H);const m=guided(lum,obj,W,H,rr,1e-3),f2=blur(fix,W,H,1);for(let i=0;i<N;i++){m[i]=sm(.25,.7,m[i]);f2[i]=sm(.3,.7,f2[i])}
 /* هذا البكسل سطح صدگ لو كركبة مسجّلة حايط؟ السطح أملس ولونه مثل باقي السطح */
 const q=Math.max(2,Math.round(M*.006)),mu=blur(lum,W,H,q),sq=new Float32Array(N);for(let i=0;i<N;i++)sq[i]=lum[i]*lum[i];const s2=blur(sq,W,H,q),clean=new Float32Array(N),ch=i=>[(px[i*4]+8)/(px[i*4+1]+8),(px[i*4+2]+8)/(px[i*4+1]+8)],med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]};
 for(let i=0;i<N;i++)clean[i]=1-sm(.09,.2,Math.sqrt(Math.max(0,s2[i]-mu[i]*mu[i]))/(mu[i]+.06));
 const share=[1,0,0,0,0,0];for(const G of[[1],[2,3,4],[5]]){const Q=[];for(let i=0;i<N;i+=7)if(G.includes(R.P[i])&&m[i]<.3&&fix[i]<.3&&clean[i]>.6)Q.push(i);if(Q.length<20)continue;Q.sort((a,b)=>mu[a]-mu[b]);const ml=mu[Q[Q.length*.62|0]],A=[],B=[];for(const i of Q)if(mu[i]>ml*.55&&mu[i]<ml*1.7){const c=ch(i);A.push(c[0]);B.push(c[1])}const ma=med(A),mb=med(B);for(let i=0;i<N;i++)if(G.includes(R.P[i])){const c=ch(i),d=Math.hypot(c[0]-ma,c[1]-mb),t=Math.log((mu[i]+.02)/(ml+.02));clean[i]*=(1-sm(.16,.34,d))*(1-sm(.9,1.5,Math.abs(t)))}}
 for(const G of[[1],[2,3,4],[5]]){let n=0,k=0;for(let i=0;i<N;i+=3)if(G.includes(R.P[i])&&fix[i]<.5){n++;k+=clean[i]*(1-m[i])}for(const p of G)share[p]=n?k/n:1}
 return{R,obj:m,fix:f2,clean,share,win,W,H}}
/* شباك أو باب صدگ يكون جبير ومليان. الرقع الصغيرة المتفرقة تنشال */
function tidy(f,R,o,lum,at,W,H){const N=W*H,id=new Int32Array(N),gd=new Uint8Array(N),st=[];let n=0;for(let s=0;s<N;s++){if(!f[s]||id[s])continue;n++;st.length=0;st.push(s);id[s]=n;const a=[];let x0=W,x1=0,y0=H,y1=0,up=0;while(st.length){const i=st.pop(),x=i%W,y=i/W|0;a.push(i);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(R.P[i]===5)up++;for(const[j,o]of[[i-1,x>0],[i+1,x<W-1],[i-W,y>0],[i+W,y<H-1]])if(o&&f[j]&&!id[j]){id[j]=n;st.push(j)}}
  const A=a.length/N,q=a.length/((x1-x0+1)*(y1-y0+1));if(up>=a.length*.5)continue;if(A<.012||q<.36){for(const i of a)f[i]=0;continue}
  const c=[0,0,0,0,0,0];for(const i of a)c[R.P[i]]++;const w=c.indexOf(Math.max(...c));if(w<2||w>4)continue;const I=a.filter(i=>R.P[i]===w),pc=(t,k)=>{const v=I.map(i=>t[i]).sort((x,y)=>x-y);return[v[v.length*k|0],v[Math.min(v.length-1,v.length*(1-k)|0)]]},[u0,u1]=pc(R.U,.025),[v0,v1]=pc(R.V,.025),dr=a.length&&R.V?v0<.4:0,X=[];let had=0;for(let i=0;i<N;i++)if(R.P[i]===w&&R.U[i]>=u0&&R.U[i]<=u1&&R.V[i]>=(dr?0:v0)&&R.V[i]<=v1){X.push(i);if(f[i])had++}/* باب: بطول باب وواصل للأرض. شباك: أفتح من الحايط. غير هذا لوح خشب أو خيال، ينشال */
  const cn={};for(const i of a){const c=at(i/W|0,i%W);cn[c]=(cn[c]||0)+1}const k=+Object.keys(cn).sort((x,y)=>cn[y]-cn[x])[0],cv=had/X.length,md=v=>v.length?v.sort((x,y)=>x-y)[v.length>>1]:0,la=md(a.map(i=>lum[i])),B=[];for(let i=0;i<N;i+=5)if(R.P[i]===w&&!f[i]&&o[i]<.3)B.push(lum[i]);const lw=md(B),wd=u1-u0,ok=k===15||k===59?cv>.66&&wd>.5&&wd<2.4&&v0<.5&&v1>1.6&&v1<2.9:k===19||k===64?cv>.5:la>lw*1.12||la>.75;
  for(const i of a)f[i]=0;if(ok)for(const i of cv>.4?X:a)gd[i]=1}/* غرض واگف گدّام الشباك: مكانه يرجع شباك، مو حايط */
 const win=new Uint8Array(N);for(let i=0;i<N;i++)if(gd[i]){if(o[i]>.15){f[i]=0;win[i]=1}else f[i]=1}return win}
/* خط الزاوية بين سطحين ينعم على بكسلين، حتى ما يطلع مسنن */
function soft(P,W,H,get,set,n){const E=[],V=[];soft.t=[0,0,0];for(let j=1;j<H-1;j++)for(let k=1;k<W-1;k++){const i=j*W+k,p=P[i];if(P[i-1]!==p||P[i+1]!==p||P[i-W]!==p||P[i+W]!==p){get(i,[i,i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1]);E.push(i);for(let q=0;q<n;q++)V.push(soft.t[q])}}E.forEach((i,k)=>{for(let q=0;q<n;q++)soft.t[q]=V[k*n+q];set(i)})}
/* الصورة النظيفة. فراغ كل سطح ينملي من لونه هو، والحافة بين سطح وسطح تبقى حادة */
export function plate(px,a,r){const{R,obj,fix,clean,share,win,W,H}=a,N=W*H,out=new Uint8ClampedArray(N*4),L2=new Float32Array(256);for(let i=0;i<256;i++)L2[i]=(i/255)**2.2;
 const S=3,w=Math.ceil(W/S),h=Math.ceil(H/S),dil=grow(obj,W,H,Math.max(2,Math.round(Math.max(W,H)*.007))),kn=i=>(1-dil[i])*(1-fix[i])*clean[i],know=[0,0,0,0,0,0],tot=[0,0,0,0,0,0],C=[];
 for(let i=0;i<N;i++){tot[R.P[i]]++;know[R.P[i]]+=kn(i)}
 /* لون الحيطان سوة، حتى الحايط المغطى كله ياخذ لون إخوانه */
 const mean=[];for(let p=1;p<6;p++){const s=[0,0,0];let n=0;for(let i=0;i<N;i+=5)if(R.P[i]===p){const t=kn(i);if(t>.5){for(let c=0;c<3;c++)s[c]+=L2[px[i*4+c]];n++}}mean[p]=n>N/5*.002?s.map(v=>v/n):null}
 const wl=[2,3,4].filter(p=>mean[p]),wm=wl.length?[0,1,2].map(c=>wl.reduce((s,p)=>s+mean[p][c]*know[p],0)/wl.reduce((s,p)=>s+know[p],0)):mean[5]||[.4,.38,.35];
 for(let p=1;p<6;p++){if(!tot[p]){C[p]=null;continue}const c=new Float32Array(w*h*3),q=new Float32Array(w*h);for(let j=0;j<h;j++)for(let k=0;k<w;k++){let s=0,r_=0,g=0,b=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++){const J=j*S+y,K=k*S+x;if(J>=H||K>=W)continue;const i=J*W+K;if(R.P[i]!==p)continue;const t=kn(i);if(t<.05)continue;s+=t;r_+=L2[px[i*4]]*t;g+=L2[px[i*4+1]]*t;b+=L2[px[i*4+2]]*t}const i=j*w+k;if(s>.4){c[i*3]=r_/s;c[i*3+1]=g/s;c[i*3+2]=b/s;q[i]=Math.min(1,s/S/S*1.6)}}
  /* بذرة خفيفة من اللون العام حتى الفراغ الجبير ما يسحب من بقعة وحدة */
  const base=mean[p]||(p===1?wm.map(v=>v*.62):p===5?wm.map(v=>Math.min(1,v*1.12)):wm);for(let i=0;i<q.length;i++)if(q[i]<.02){for(let n=0;n<3;n++)c[i*3+n]=base[n];q[i]=.0025}
  fill(c,q,w,h);const all=share[p]<(p===1?.72:.55)&&p!==5,rb=all?Math.round(Math.max(w,h)*.09):3,b3=[0,1,2].map(n=>{const t=new Float32Array(w*h);for(let i=0;i<t.length;i++)t[i]=all?c[i*3+n]*.6+base[n]*.4:c[i*3+n];return blur(blur(t,w,h,rb),w,h,rb)});C[p]={b3,all}}
 if(win.some(v=>v)){const c=new Float32Array(w*h*3),q=new Float32Array(w*h),M=[0,0,0];let mn=0;for(let i=0;i<N;i++)if(fix[i]>.9&&!win[i]&&obj[i]<.2&&R.P[i]>1&&R.P[i]<5){const j=(i/W/S|0)*w+(i%W/S|0);for(let n=0;n<3;n++){const t=L2[px[i*4+n]];c[j*3+n]+=t;M[n]+=t}q[j]++;mn++}for(let i=0;i<q.length;i++)if(q[i]){for(let n=0;n<3;n++)c[i*3+n]/=q[i];q[i]=Math.min(1,q[i]/S)}else{for(let n=0;n<3;n++)c[i*3+n]=mn?M[n]/mn:.6;q[i]=.001}fill(c,q,w,h);C[6]={b3:[0,1,2].map(n=>{const t=new Float32Array(w*h);for(let i=0;i<t.length;i++)t[i]=c[i*3+n];return blur(t,w,h,2)})}}
 const e=r.ext,rnd=(x,y)=>{const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s)},nz=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,u=f*f*(3-2*f),v=g*g*(3-2*g);return(rnd(a,b)*(1-u)+rnd(a+1,b)*u)*(1-v)+(rnd(a,b+1)*(1-u)+rnd(a+1,b+1)*u)*v};
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i++){const p=R.P[i],u=R.U[i],v=R.V[i],q=win[i]&&C[6]||C[p],x=Math.min(w-1.001,Math.max(0,(k+.5)/S-.5)),y=Math.min(h-1.001,Math.max(0,(j+.5)/S-.5)),x0=x|0,y0=y|0,f=x-x0,g=y-y0,n0=y0*w+x0,s4=(t)=>(t[n0]*(1-f)+t[n0+1]*f)*(1-g)+(t[n0+w]*(1-f)+t[n0+w+1]*f)*g;
  /* عتمة الزوايا ونقشة خفيفة للحايط والأرض */
  let d;if(p===1||p===5)d=[e.r-u,u+e.l,v+e.b];else if(p===2)d=[e.r-u,u+e.l,v,r.H-v];else d=[v,r.H-v,u+e.b];let ao=1;for(const t of d)ao*=1-.2*Math.exp(-Math.max(0,t)/.22)-.09*Math.exp(-Math.max(0,t)/.8);
  const tx=p===1?1+.1*(nz(u*2.2,v*2.2)-.5)+.07*(nz(u*9,v*9)-.5):1+.05*(nz(u*1.6+p*9,v*1.6)-.5)+.03*(nz(u*14,v*14)-.5),gr=(rnd(k,j)-.5)*.018;
  let sk=1;if(p>1&&p<5&&q.all){if(v<.085)sk=v<.006?.55:v>.079?1.32:1.16;}
  const o=i*4;for(let n=0;n<3;n++){const L=s4(q.b3[n])*(q===C[6]?1:ao*tx*sk);out[o+n]=(Math.max(0,L)**(1/2.2)+gr)*255}out[o+3]=255}
 soft(R.P,W,H,(i,js)=>{for(let n=0;n<3;n++){let a=0;for(const j of js)a+=out[j*4+n];soft.t[n]=a/js.length}},i=>{for(let n=0;n<3;n++)out[i*4+n]=soft.t[n]},3);
 return{out,dil,all:C.map(q=>!!q?.all)}}
/* قناع التفريغ: كل الأغراض، والسطح المغطى أغلبه ينرسم كله من جديد حتى ما يطلع مرقّع */
export function empty(a,p){const{R,fix}=a,N=R.P.length,m=new Float32Array(N);for(let i=0;i<N;i++){m[i]=Math.max(p.dil[i],p.all[R.P[i]]?1:0)*(1-fix[i])}soft(R.P,R.W,R.H,(i,js)=>{let v=0;for(const j of js)v+=m[j];soft.t[0]=v/js.length},i=>{m[i]=soft.t[0]},1);return m}
