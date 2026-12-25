// من عمق الصورة وأصناف بكسلاتها إلى غرفة: كاميرا، أرضية، حيطان، سقف. حساب صرف بلا متصفح، حتى ينفحص لوحده
const D2=Math.PI/180,cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nz=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
/* أصناف ADE20K اللي تهمنا */
export const FLOOR=new Set([4,7,10,12,14,29,30,47,53,55]),WALL=new Set([1,2,9,15,19,23,28,26,43,44,59]),CEIL=6;
/* عدسة الموبايل الأساسية 26 ملم إذا الصورة ما تگول */
export const fovOf=(ar,mm=26)=>{const d=Math.hypot(ar,1),t=21.63/mm;return 2*Math.atan(t/d)/D2};
const med=a=>{const s=Float32Array.from(a).sort();return s[s.length>>1]};
/* سطح يمر بنقاط أكثر، قريب من اتجاه معيّن */
function plane(P,dir,cos,tol,seed=7){let r=seed,best=null;const n=P.length;if(n<30)return null;const rnd=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff*n|0;for(let i=0;i<260;i++){const a=P[rnd()],b=P[rnd()],c=P[rnd()];let v=cr([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]);const l=Math.hypot(...v);if(l<1e-4)continue;v=v.map(q=>q/l);if(dot(v,dir)<0)v=v.map(q=>-q);if(dot(v,dir)<cos)continue;const d=dot(v,a);let k=0;const st=Math.max(1,n/700|0);for(let j=0;j<n;j+=st){const p=P[j];if(Math.abs(dot(v,p)-d)<tol*(1-p[2]*.25))k++}k*=st;if(!best||k>best.k)best={v,d,k}}
 if(!best)return null;for(let it=0;it<3;it++){const I=P.filter(p=>Math.abs(dot(best.v,p)-best.d)<tol*(1-p[2]*.25));if(I.length<20)break;const v=lsq(I);if(!v)break;if(dot(v,dir)<0)for(let i=0;i<3;i++)v[i]=-v[i];best={v,d:med(I.map(p=>dot(v,p))),k:I.length}}return{...best,s:best.k/n}}
/* أصغر متجه ذاتي لمصفوفة الانتشار بالضرب المتقاطع لأكبر عمودين */
function lsq(I){const c=[0,0,0];for(const p of I)for(let i=0;i<3;i++)c[i]+=p[i]/I.length;let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(const p of I){const a=p[0]-c[0],b=p[1]-c[1],d=p[2]-c[2];xx+=a*a;xy+=a*b;xz+=a*d;yy+=b*b;yz+=b*d;zz+=d*d}const A=yy*zz-yz*yz,B=xx*zz-xz*xz,C=xx*yy-xy*xy,m=Math.max(A,B,C);if(!(m>0))return null;return nz(m===A?[A,xz*yz-xy*zz,xy*yz-xz*yy]:m===B?[xz*yz-xy*zz,B,xy*xz-yz*xx]:[xy*yz-xz*yy,xy*xz-yz*xx,C])}
/* z: عمق بالمتر W×H، L: صنف كل بكسل بنفس الشبكة */
export function fit(z,L,W,H,o={}){const ar=W/H,fov=o.fov||fovOf(ar),F=.5/Math.tan(fov*D2/2),N=W*H,X=new Float32Array(N*3);
 for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i++){const d=z[i],x=((k+.5)/W-.5)*ar,y=.5-(j+.5)/H;X[i*3]=x/F*d;X[i*3+1]=y/F*d;X[i*3+2]=-d}
 const at=i=>[X[i*3],X[i*3+1],X[i*3+2]],st=Math.max(1,Math.round(Math.sqrt(N/16000))),G=[];for(let j=1;j<H-1;j+=st)for(let k=1;k<W-1;k+=st)G.push(j*W+k);
 /* اتجاه كل نقطة من جيرانها */
 const S=3,nor=i=>{const k=i%W,j=i/W|0,a=at(j*W+Math.min(W-1,k+S)),b=at(j*W+Math.max(0,k-S)),c=at(Math.max(0,j-S)*W+k),d=at(Math.min(H-1,j+S)*W+k);return nz(cr([a[0]-b[0],a[1]-b[1],a[2]-b[2]],[c[0]-d[0],c[1]-d[1],c[2]-d[2]]))};
 const NR=new Map(G.map(i=>[i,nor(i)]));
 const md=med(G.map(i=>z[i])),tol=.018*md;
 const Fp=G.filter(i=>FLOOR.has(L[i])&&NR.get(i)[1]>.6).map(at),Lo=G.filter(i=>i/W>H*.55&&NR.get(i)[1]>.8).map(at);let f=plane(Fp.length>G.length*.012?Fp:Lo.length>40?Lo:Fp.concat(Lo),[0,1,0],.72,tol);
 const Cp=G.filter(i=>L[i]===CEIL).map(at);let c=Cp.length>G.length*.03?plane(Cp,[0,-1,0],.6,tol*1.4):null;
 if(!f&&!c)return null;
 /* «فوق»: من الأرضية والسقف والحيطان سوة */
 let up=f?f.v.map(q=>q*Math.min(1,Fp.length/G.length*6+.25)):[0,0,0];if(c){const w=Math.min(1,Cp.length/G.length*5)*c.s;up=up.map((q,i)=>q-c.v[i]*w)}up=nz(up);
 {const Wn=G.filter(i=>WALL.has(L[i])).map(i=>NR.get(i)).filter(n=>Math.abs(dot(n,up))<.3);if(Wn.length>G.length*.08)for(let it=0;it<4;it++){let g=[0,0,0];for(const n of Wn){const d=dot(n,up),w=Math.exp(-d*d*60);for(let i=0;i<3;i++)g[i]+=n[i]*d*w}up=nz(up.map((q,i)=>q-g[i]/Wn.length*.9))}}
 const hf=f?-med((Fp.length>40?Fp:Lo).filter(p=>Math.abs(dot(f.v,p)-f.d)<tol*2).map(p=>dot(up,p))):null,hc=c?med(Cp.filter(p=>Math.abs(dot(c.v,p)-c.d)<tol*2.5).map(p=>dot(up,p))):null;
 /* المقاس: يد الواحد وهو يصور بحدود 1.45 متر، والسقف العراقي بحدود 2.9 */
 let h0=hf>0?hf:hc?hc:1.45,k;if(hf>0&&hc>.2){const T=hf+hc,a=1.45/hf,b=2.9/T;k=Math.exp(.35*Math.log(a)+.65*Math.log(b))}else k=1.45/h0;k=Math.max(.35,Math.min(2.2,k));if(o.k)k=o.k;
 const fw=nz([0-up[0]*(-up[2]),0-up[1]*(-up[2]),-1-up[2]*(-up[2])]),rt=nz(cr(fw,up)),h=(hf>0?hf:Math.max(.6/k,2.9/k-(hc||1.45/k)))*k;
 const Q=i=>{const p=at(i);return[dot(rt,p)*k,dot(up,p)*k+h,-dot(fw,p)*k]},HC=hc?h+hc*k:null;
 /* لفة الغرفة: أكثر اتجاه تتفق عليه الحيطان */
 const B=new Float32Array(90),wn=[];for(const i of G){const n=NR.get(i),y=dot(n,up);if(Math.abs(y)>.35)continue;const a=Math.atan2(dot(n,rt),-dot(n,fw)),w=WALL.has(L[i])?1:.35;wn.push([i,a]);const g=((a/D2%90)+90)%90;B[g|0]+=w}
 let by=0,bv=-1;for(let i=0;i<90;i++){let v=0;for(let j=-6;j<=6;j++)v+=B[(i+j+90)%90]*Math.exp(-j*j/14);if(v>bv){bv=v;by=i+.5}}if(by>45)by-=90;
 {let s=0,w=0;for(const[,a]of wn){let d=((a/D2-by)%90+90)%90;if(d>45)d-=90;if(Math.abs(d)<9){s+=d;w++}}if(w)by+=s/w}
 const yaw=by*D2,co=Math.cos(yaw),si=Math.sin(yaw);
 /* إحداثيات الغرفة: u يمين، v قدّام */
 const R=i=>{const q=Q(i);return[q[0]*co-q[2]*si,q[1],q[0]*si+q[2]*co]},all=G.map(i=>[i,R(i)]),wa=(i)=>{const n=NR.get(i),a=dot(n,rt),b=-dot(n,fw);return[a*co-b*si,a*si+b*co]};
 const side=(ax,sg)=>{const V=[],A=[];for(const[i,q]of all){const v=q[ax]*sg;A.push(v);if(!WALL.has(L[i]))continue;const n=wa(i);if((ax?n[1]:n[0])*sg<-.8&&q[1]>.1)V.push(v)}A.sort((a,b)=>a-b);const far=A[A.length*.985|0];if(V.length>G.length*.012){V.sort((a,b)=>a-b);const b=.12,H_=new Map;for(const v of V)H_.set(Math.round(v/b),(H_.get(Math.round(v/b))||0)+1);let bk=null,bs=0;for(const[q,c]of H_){const s=c+.8*((H_.get(q-1)||0)+(H_.get(q+1)||0)),w=s*Math.max(.05,1+(q*b-far)*.35);if(w>bs){bs=w;bk=q}}const I=V.filter(v=>Math.abs(v-bk*b)<.22);return{d:med(I),s:V.length/G.length}}return{d:far,s:0}};
 const bk=side(2,-1),rgt=side(0,1),lft=side(0,-1);
 const ext={b:Math.max(1.2,bk.d),r:Math.max(.5,rgt.d+(rgt.s?0:.15)),l:Math.max(.5,lft.d+(lft.s?0:.15)),f:1.2};
 /* السقف مو مبين بالصورة: الحايط يوصل على الأقل لأعلى نقطة نشوفها منه */
 let HT=2.8;if(!HC){const v=[];for(const[i,q]of all)if(WALL.has(L[i]))v.push(q[1]);if(v.length>50){v.sort((a,b)=>a-b);HT=Math.max(2.8,Math.min(4.6,v[v.length*.995|0]*1.12+.15))}}
 if(HC)top(ext,{L,W,H,ar,F,up,rt,fw,co,si,dy:HC-h,sup:{b:bk.s,r:rgt.s,l:lft.s}});
 const g=tune({L,W,H,ar,F,up,rt,fw,h,yaw,e:ext,Hc:HC||Math.max(HT,h+.9),hc:HC?.1:.3});
 return{fov:2*Math.atan(.5/g.F)/D2,k,h,H:Math.max(2.1,Math.min(6,g.Hc)),up:g.up,rt:g.rt,fw:g.fw,yaw:g.yaw/D2,ext:{...g.e,f:ext.f},sup:{b:bk.s,r:rgt.s,l:lft.s,f:f?f.s:0,c:c?c.s:0},n:g.n,pitch:-Math.asin(Math.max(-1,Math.min(1,g.up[2])))/D2,roll:Math.atan2(g.up[0],g.up[1])/D2}}
/* الغرفة المزدحمة: الأغراض تغطي الحايط من جوه بس حافته ويا السقف تبقى مبينة. منها ناخذ بُعده الصدگ */
function top(e,c){const{L,W,H,ar,F}=c,A=[];for(let k=1;k<W-1;k++){let j=0;while(j<H*.5&&L[j*W+k]===CEIL)j++;if(j<H*.025||j>=H*.5)continue;let n=0;for(let q=1;q<H*.06;q++)if(L[(j+q)*W+k]===CEIL)n++;if(n>2)continue;const d=[((k+.5)/W-.5)*ar/F,(.5-j/H)/F,-1],y=dot(c.up,d);if(y<.03)continue;const t=c.dy/y,x=dot(c.rt,d)*t,z=-dot(c.fw,d)*t;A.push([x*c.co-z*c.si,x*c.si+z*c.co])}
 if(A.length<W*.12)return;for(const[s,f]of[['b',p=>-p[1]],['r',p=>p[0]],['l',p=>-p[0]]]){let bd=0,bn=0;const v=A.map(f);for(const d of v){if(d<e[s]*.9||d>e[s]*2.4)continue;let n=0;for(const q of v)if(Math.abs(q-d)<d*.035)n++;if(n>bn){bn=n;bd=d}}if(bn>A.length*.3&&c.sup[s]<.2){const i=v.filter(q=>Math.abs(q-bd)<bd*.035);e[s]=med(i)}}}
/* حدود الأصناف بالصورة أدق من العمق: خط الحايط ويا الأرض، وخط الحايط ويا السقف. نحرّك الكاميرا والحيطان حتى تنطبق الخطوط عليها، بدون ما نبتعد هواي عن اللي گاله العمق */
function tune(c){const{L,W,H,ar,h}=c,P=[],sp=H*.16|0,run=(k,j,s)=>{let n=0,a=0;for(let q=0;q<sp;q++){const i=j+q*s;if(i<0||i>=H)break;a++;if(WALL.has(L[i*W+k]))n++}return a>4&&n>a*.9};
 for(let k=2;k<W-2;k+=2){let j=H-1,m=0;for(;j>2&&!FLOOR.has(L[j*W+k]);j--)if(++m>H*.12)break;if(FLOOR.has(L[j*W+k])){while(j>2&&(FLOOR.has(L[j*W+k])||FLOOR.has(L[(j-2)*W+k])))j--;if(j>2&&run(k,j-3,-1))P.push([((k+.5)/W-.5)*ar,.5-(j+1)/H,0])}
  j=m=0;for(;j<H*.6&&L[j*W+k]!==CEIL;j++)if(++m>H*.05)break;if(L[j*W+k]===CEIL&&j<H*.6){while(j<H*.7&&(L[j*W+k]===CEIL||L[(j+2)*W+k]===CEIL))j++;if(run(k,j+3,1)||j>H*.04)P.push([((k+.5)/W-.5)*ar,.5-j/H,1])}}
 const pr=[.035,.011,.1,.25,.25,.25,c.hc,.045],S=.0045,pose=t=>{const cp=Math.cos(t[0]),sp=Math.sin(t[0]),cr_=Math.cos(t[1]),sr=Math.sin(t[1]);let up=c.up.map((q,i)=>q*cp+c.fw[i]*sp),fw=c.fw.map((q,i)=>q*cp-c.up[i]*sp),rt=c.rt;const u2=up.map((q,i)=>q*cr_+rt[i]*sr);rt=rt.map((q,i)=>q*cr_-up[i]*sr);up=u2;const y=c.yaw+t[2],co=Math.cos(y),si=Math.sin(y);return{up,fw,rt,yaw:y,F:c.F*Math.exp(t[7]),Hc:c.Hc*Math.exp(t[6]),e:{b:c.e.b*Math.exp(t[3]),r:c.e.r*Math.exp(t[4]),l:c.e.l*Math.exp(t[5])},
   A:(u,y_,v)=>{const x=u*co+v*si,z=-u*si+v*co,Y=y_-h;return[0,1,2].map(i=>rt[i]*x+up[i]*Y-fw[i]*z)}}};
 const lines=g=>[0,g.Hc].map(y=>[[[0,y,-g.e.b],[1,y,-g.e.b]],[[g.e.r,y,0],[g.e.r,y,-1]],[[-g.e.l,y,0],[-g.e.l,y,-1]]].map(([a,b])=>{const n=cr(g.A(...a),g.A(...b)),l=Math.hypot(n[0],n[1])||1;return[n[0]/l,n[1]/l,-n[2]/l*g.F]}));
 const res=(g,A)=>{const T=lines(g);return P.map((p,i)=>{const n=T[p[2]][A[i]];return n[0]*p[0]+n[1]*p[1]+n[2]})};
 /* لأي حايط تابعة النقطة: حسب اتجاهها من الكاميرا */
 const own=g=>{const co=Math.cos(g.yaw),si=Math.sin(g.yaw);return P.map(p=>{const d=[p[0]/g.F,p[1]/g.F,-1],x=dot(g.rt,d),z=-dot(g.fw,d),u=x*co-z*si,v=x*si+z*co,q=[-v/g.e.b,u/g.e.r,-u/g.e.l];return q.indexOf(Math.max(...q))})};
 let t=Array(8).fill(0),g=pose(t);const cost=(g,t,A)=>{let s=0;for(const r of res(g,A)){const q=(r/S)**2;s+=q/(1+q/9)}return s*Math.min(1,45/(P.length||1))+t.reduce((s,v,i)=>s+(v/pr[i])**2,0)};
 if(P.length>8)for(let it=0,mu=1e-2;it<24;it++){const A=own(g),r=res(g,A),w=r.map(v=>1/(1+(v/S)**2/9)**2/S/S*Math.min(1,45/P.length)),J=t.map((_,i)=>{const q=[...t];q[i]+=1e-4;const s=res(pose(q),A);return s.map((v,k)=>(v-r[k])/1e-4)}),M=t.map((_,i)=>t.map((_,j)=>{let s=i===j?1/pr[i]**2:0;for(let k=0;k<r.length;k++)s+=J[i][k]*J[j][k]*w[k];return s})),b=t.map((v,i)=>{let s=-v/pr[i]**2;for(let k=0;k<r.length;k++)s-=J[i][k]*r[k]*w[k];return s}),c0=cost(g,t,A);let ok=0;for(let q=0;q<5;q++){const d=solve8(M.map((m,i)=>m.map((v,j)=>i===j?v*(1+mu):v)),b),n=t.map((v,i)=>v+d[i]),G=pose(n);if(cost(G,n,A)<c0){t=n;g=G;mu/=4;ok=Math.max(...d.map(Math.abs));break}mu*=6}if(ok<1e-5)break}
 g.n=P.length;return g}
function solve8(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(A[k][i])>Math.abs(A[p][i]))p=k;[A[i],A[p]]=[A[p],A[i]];for(let k=i+1;k<n;k++){const f=A[k][i]/A[i][i];for(let j=i;j<=n;j++)A[k][j]-=f*A[i][j]}}const x=Array(n);for(let i=n-1;i>=0;i--){x[i]=A[i][n];for(let j=i+1;j<n;j++)x[i]-=A[i][j]*x[j];x[i]/=A[i][i]}return x}
