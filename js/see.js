// عامل بالخلفية: ينزّل نموذجين صغار مرة وحدة، ويقرا الصورة على جهاز الزبون نفسه. ولا صورة تطلع من الجهاز
import {fit} from './fit.js';import {analyse,plate,empty} from './clean.js';
const B=new URL('../ai/',import.meta.url).href,V='souq-ai-1',FILES=[['ort-wasm-simd-threaded.wasm',14.8],['depth.onnx',26],['seg.onnx',4.7]];let ort=null;
const say=(k,v)=>postMessage({k,v});
/* ينزّل ويحفظ بذاكرة المتصفح، ويگول وين وصل */
async function get(onp){const box=await caches.open(V).catch(()=>null),all=FILES.reduce((s,f)=>s+f[1],0)*1e6,at=FILES.map(()=>0);
 return Promise.all(FILES.map(async([f,mb],i)=>{let r=await box?.match(B+f);if(!r){r=await fetch(B+f);if(!r.ok)throw Error('net '+r.status);const rd=r.body.getReader(),P=[];for(;;){const{done,value}=await rd.read();if(done)break;P.push(value);at[i]+=value.length;onp(Math.min(.99,at.reduce((a,b)=>a+b,0)/all))}const b=new Blob(P);await box?.put(B+f,new Response(b)).catch(()=>{});return b.arrayBuffer()}at[i]=mb*1e6;return r.arrayBuffer()}))}
let ld=null;const load=()=>ld??=load_().catch(e=>{ld=null;throw e});
async function load_(){const[w,d,s]=await get(p=>say('get',p));say('get',1);ort??=await import('../ai/ort.wasm.min.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=w;ort.env.wasm.wasmPaths={mjs:B+'ort-wasm-simd-threaded.mjs',wasm:B+'ort-wasm-simd-threaded.wasm'};ort.env.logLevel='error';const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};return[d,s,o]}
const run=async(m,o,f)=>{const s=await ort.InferenceSession.create(m,o);try{return await f(s)}finally{await s.release()}};
const draw=(b,w,h,W=w,H=h)=>{const c=new OffscreenCanvas(W,H),g=c.getContext('2d',{willReadFrequently:true});if(W!==w||H!==h){g.fillStyle='#808080';g.fillRect(0,0,W,H)}g.imageSmoothingQuality='high';g.drawImage(b,0,0,w,h);return g.getImageData(0,0,W,H).data};
/* يقرا العمق والأصناف */
async function read(img){const[d,s,o]=await load(),k=392/Math.max(img.width,img.height),w=Math.max(14,Math.round(img.width*k/14)*14),h=Math.max(14,Math.round(img.height*k/14)*14);say('see',.1);
 const p=draw(img,w,h),x=new Float32Array(3*w*h),M=[.485,.456,.406],S=[.229,.224,.225];for(let i=0;i<w*h;i++)for(let c=0;c<3;c++)x[c*w*h+i]=(p[i*4+c]/255-M[c])/S[c];
 const z=await run(d,o,async n=>{const r=await n.run({[n.inputNames[0]]:new ort.Tensor('float32',x,[1,3,h,w])});return Float32Array.from(r[n.outputNames[0]].data)});say('see',.55);
 const q=512/Math.max(img.width,img.height),W=Math.round(img.width*q),H=Math.round(img.height*q),t=draw(img,W,H,513,513),y=new Float32Array(513*513*3);for(let j=0;j<513;j++)for(let k=0;k<513;k++){const i=j*513+k;for(let c=0;c<3;c++)y[i*3+c]=j<H&&k<W?t[i*4+c]/127.5-1:0}
 const L=await run(s,o,async n=>{const r=await n.run({[n.inputNames[0]]:new ort.Tensor('float32',y,[1,513,513,3])}),a=r[n.outputNames[0]].data,C=a.length/513/513,o=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let k=0;k<w;k++){const b=(Math.min(H-1,(j+.5)/h*H|0)*513+Math.min(W-1,(k+.5)/w*W|0))*C;let m=0;for(let c=1;c<C;c++)if(a[b+c]>a[b+m])m=c;o[j*w+k]=m}return o});say('see',.8);
 const m=[...z].sort((a,b)=>a-b)[z.length*.998|0]*1.05||10,Z=new Uint16Array(z.length);for(let i=0;i<z.length;i++)Z[i]=Math.min(65535,z[i]/m*65535);return{z:Z,m,l:L,w,h}}
/* e: قراءة محفوظة، room: صندوق عدّله الزبون */
onmessage=async({data:{id,img,e,room,fov,warm}})=>{if(warm)return void load().catch(()=>{});try{e??=await read(img);const z=Float32Array.from(e.z,v=>v/65535*e.m);room??=fit(z,e.l,e.w,e.h,{fov});if(!room)throw Error('room');const k=Math.min(1,960/Math.max(img.width,img.height)),W=Math.round(img.width*k),H=Math.round(img.height*k),px=draw(img,W,H),a=analyse(px,W,H,z,e.l,e.w,e.h,room),p=plate(px,a,room),E=empty(a,p),N=W*H,M=new Uint8ClampedArray(N*4),share=[0,0,0,0,0,0];let ob=0;
  for(let i=0;i<N;i++){M[i*4]=a.obj[i]*255;M[i*4+1]=a.fix[i]*255;M[i*4+2]=E[i]*255;M[i*4+3]=255;share[a.R.P[i]]+=1/N;ob+=a.obj[i]/N}
  postMessage({k:'ok',id,e,room,W,H,plate:p.out,masks:M,near:p.dil?Uint8Array.from(p.dil,v=>v*255):null,share,full:ob,all:p.all},[p.out.buffer,M.buffer])}catch(x){postMessage({k:'no',id,v:String(x?.message||x)})}};
