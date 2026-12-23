// Original procedural textures shared by the real-time 3D material model and catalog.
(() => {
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const texture=name=>window.surfaces[name];
 let active=true;
 new IntersectionObserver(entries=>active=entries[0].isIntersecting).observe(document.getElementById('studio'));
  const canvas=document.getElementById('model'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
 let explode=true,rotate=true,rot=-.45,targetRot=-.45,drag=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduced)rotate=false;
 const btnExplode=document.getElementById('explode'),btnRotate=document.getElementById('rotate');btnRotate.setAttribute('aria-pressed',rotate);
 if(!gl){
  canvas.hidden=true;
  const fallback=document.createElement('canvas');fallback.className='software-scene';fallback.tabIndex=0;fallback.setAttribute('aria-label','مجسم ثلاثي الأبعاد تفاعلي للخامات');canvas.after(fallback);
  const cx=fallback.getContext('2d');let sep=1,last=performance.now(),prev=0;
  const pieces=[{w:3.4,h:.29,d:2.15,y:-.31,spread:-1.06,turn:.11,mat:'walnut'},{w:3.17,h:.105,d:2.01,y:-.1,spread:-.12,turn:-.11,mat:'brass'},{w:3.5,h:.24,d:2.24,y:.09,spread:.92,turn:.04,mat:'travertine'}];
  const faces=[{ids:[0,3,2,1],shade:.58},{ids:[4,5,6,7],shade:0},{ids:[0,4,7,3],shade:.34},{ids:[1,2,6,5],shade:.25},{ids:[0,1,5,4],shade:.12},{ids:[3,7,6,2],shade:.43}];
  function path(ps){cx.beginPath();ps.forEach((p,i)=>i?cx.lineTo(p[0],p[1]):cx.moveTo(p[0],p[1]));cx.closePath()}
  function render(t){if(!active){requestAnimationFrame(render);return}
   let dt=Math.min(.05,(t-last)/1000);last=t;if(rotate&&!drag)targetRot+=dt*.20;rot+=(targetRot-rot)*Math.min(1,dt*8);sep+=(Number(explode)-sep)*Math.min(1,dt*5);
   const rect=fallback.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
   if(fallback.width!==w||fallback.height!==h){fallback.width=w;fallback.height=h}cx.clearRect(0,0,w,h);if(!w||!h){requestAnimationFrame(render);return}
   const scale=Math.min(w*.176,h*.203),pitch=.56,cp=Math.cos(pitch),sp=Math.sin(pitch),items=[];
   let shadow=cx.createRadialGradient(w*.5,h*.79,2,w*.5,h*.79,scale*1.7);shadow.addColorStop(0,'#05050465');shadow.addColorStop(1,'#05050400');cx.save();cx.translate(0,h*.79*.57);cx.scale(1,.43);cx.fillStyle=shadow;cx.fillRect(0,0,w,h/.43);cx.restore();
   for(let k=0;k<pieces.length;k++){
    const p=pieces[k],a=rot+p.turn*sep+.8,cs=Math.cos(a),sn=Math.sin(a),cy=p.y+(p.spread-p.y)*sep+(reduced?0:Math.sin(t*.0014+k)*.022*sep),mat=k===2?window.surfaceTop:k===0?window.surfaceWood:p.mat;
    const verts=[[-p.w/2,-p.h/2,-p.d/2],[p.w/2,-p.h/2,-p.d/2],[p.w/2,-p.h/2,p.d/2],[-p.w/2,-p.h/2,p.d/2],[-p.w/2,p.h/2,-p.d/2],[p.w/2,p.h/2,-p.d/2],[p.w/2,p.h/2,p.d/2],[-p.w/2,p.h/2,p.d/2]];
    const projected=verts.map(([x,y,z])=>{const xx=x*cs-z*sn,zz=x*sn+z*cs,yy=y+cy,Z=yy*sp+zz*cp,Y=yy*cp-zz*sp,fac=1.03;return [w*.51+xx*scale*fac,h*.43-Y*scale*fac,Z]});
    for(let fi=0;fi<faces.length;fi++){const f=faces[fi],ps=f.ids.map(i=>projected[i]),z=ps.reduce((s,p)=>s+p[2],0)/4;const normal=(ps[1][0]-ps[0][0])*(ps[2][1]-ps[0][1])-(ps[1][1]-ps[0][1])*(ps[2][0]-ps[0][0]);if(normal>0)items.push({ps,z,mat,shade:f.shade,fi,k})}
   }
   items.sort((a,b)=>a.k-b.k||a.z-b.z);
   for(const f of items){const ps=f.ps,tex=texture(f.mat),texH=f.fi===0||f.fi===1?512:Math.round(512*(f.k===1?.04:.13));cx.save();cx.transform((ps[1][0]-ps[0][0])/512,(ps[1][1]-ps[0][1])/512,(ps[3][0]-ps[0][0])/texH,(ps[3][1]-ps[0][1])/texH,ps[0][0],ps[0][1]);cx.drawImage(tex,0,0,512,texH,0,0,512,texH);cx.restore();
    path(ps);cx.fillStyle='rgba(8,7,5,'+f.shade+')';cx.fill();
    const g=cx.createLinearGradient(ps[0][0],ps[0][1],ps[2][0],ps[2][1]);g.addColorStop(0,'rgba(255,240,208,'+(f.mat==='brass'?.38:.17)+')');g.addColorStop(.65,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.13)');cx.fillStyle=g;cx.fill();
    cx.lineWidth=Math.max(1,dpr*.75);cx.strokeStyle='rgba(228,216,189,.21)';cx.stroke();
   }requestAnimationFrame(render)
  }
  requestAnimationFrame(render);
  btnExplode.onclick=()=>{explode=!explode;btnExplode.setAttribute('aria-pressed',explode)};btnRotate.onclick=()=>{rotate=!rotate;btnRotate.setAttribute('aria-pressed',rotate)};
  fallback.addEventListener('pointerdown',e=>{drag=true;prev=e.clientX;fallback.setPointerCapture(e.pointerId);rotate=false;btnRotate.setAttribute('aria-pressed','false')});fallback.addEventListener('pointermove',e=>{if(drag){targetRot+=(e.clientX-prev)*.009;prev=e.clientX}});for(let ev of ['pointerup','pointercancel','lostpointercapture'])fallback.addEventListener(ev,()=>drag=false);
  fallback.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();targetRot+=e.key==='ArrowLeft'?-.2:.2}});return
 }
 const vs=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec2 aUv;uniform mat4 uVP;uniform mat4 uModel;varying vec3 vWorld;varying vec3 vNormal;varying vec2 vUv;void main(){vec4 wp=uModel*vec4(aPosition,1.);vWorld=wp.xyz;vNormal=normalize(mat3(uModel)*aNormal);vUv=aUv;gl_Position=uVP*wp;}`;
 const fs=`precision mediump float;varying vec3 vWorld;varying vec3 vNormal;varying vec2 vUv;uniform sampler2D uTex;uniform vec3 uEye;uniform float uGloss;void main(){vec3 n=normalize(vNormal);vec3 l=normalize(vec3(-4.,7.,5.));vec3 view=normalize(uEye-vWorld);vec3 h=normalize(l+view);vec3 t=texture2D(uTex,vUv).rgb;float diff=max(dot(n,l),0.);float rim=pow(1.-max(dot(n,view),0.),3.);float spec=pow(max(dot(n,h),0.),mix(16.,75.,uGloss))*(.11+uGloss*.5);float fill=max(dot(n,normalize(vec3(5.,1.,-4.))),0.)*.22;vec3 color=t*(.40+diff*.77+fill)+vec3(1.,.88,.66)*spec+vec3(.68,.75,.72)*rim*.065;gl_FragColor=vec4(color,1.);}`;
 function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
 const uni=n=>gl.getUniformLocation(prog,n);const uVP=uni('uVP'),uModel=uni('uModel'),uEye=uni('uEye'),uGloss=uni('uGloss');
 // Beveled geometry: faces are subdivided and smoothly mapped along the edge radius.
 function mesh(w,h,d,bevel=.035){
 let arr=[],half=[w/2,h/2,d/2],r=Math.min(bevel,h*.43);let a=[0,.018,.05,.5,.95,.982,1];
 function vert(axis,sg,s,t){let p=[0,0,0],axes=[0,1,2].filter(q=>q!==axis);p[axis]=sg*half[axis];p[axes[0]]=mix(-half[axes[0]],half[axes[0]],s);p[axes[1]]=mix(-half[axes[1]],half[axes[1]],t);let core=p.map((v,i)=>clamp(v,-half[i]+r,half[i]-r)),n=p.map((v,i)=>v-core[i]),len=Math.hypot(...n);n=n.map(q=>q/len);p=core.map((v,i)=>v+n[i]*r);return [...p,...n,s,t]}
 for(let ax=0;ax<3;ax++)for(let sg of [-1,1])for(let i=0;i<a.length-1;i++)for(let j=0;j<a.length-1;j++){let p=vert(ax,sg,a[i],a[j]),q=vert(ax,sg,a[i+1],a[j]),r=vert(ax,sg,a[i+1],a[j+1]),s=vert(ax,sg,a[i],a[j+1]);arr.push(...p,...q,...r,...p,...r,...s)}
 let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return {buffer,count:arr.length/8}
 }
 const pieces=[
 {shape:mesh(3.4,.29,2.15,.055),name:'walnut',y:-.31,spread:-1.04,turn:.11,gloss:.09},
 {shape:mesh(3.17,.105,2.01,.025),name:'brass',y:-.1,spread:-.13,turn:-.11,gloss:.84},
 {shape:mesh(3.5,.24,2.24,.045),name:'travertine',y:.09,spread:.90,turn:.04,gloss:.1}
 ];
 const gltex={};
 function getTex(name){if(gltex[name])return gltex[name];const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture(name));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return gltex[name]=t}
 const attrs=['aPosition','aNormal','aUv'].map(x=>gl.getAttribLocation(prog,x));gl.enable(gl.DEPTH_TEST);
 function norm(a){let l=Math.hypot(...a);return a.map(v=>v/l)}function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function look(e,t){let z=norm(e.map((v,i)=>v-t[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]}
 function persp(f,asp,n,far){let k=1/Math.tan(f/2);return [k/asp,0,0,0,0,k,0,0,0,0,(far+n)/(n-far),-1,0,0,2*far*n/(n-far),0]}
 function mul(a,b){let m=new Array(16).fill(0);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)m[j*4+i]+=a[k*4+i]*b[j*4+k];return m}
 function model(a,y){let cs=Math.cos(a),sn=Math.sin(a);return [cs,0,-sn,0,0,1,0,0,sn,0,cs,0,0,y,0,1]}
 let separation=1,last=performance.now();
 function frame(t){if(!active){requestAnimationFrame(frame);return}let dt=Math.min((t-last)/1000,.05);last=t;let rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);let w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 if(rotate&&!drag)targetRot+=dt*.16;rot+=(targetRot-rot)*Math.min(1,dt*8);separation+=(Number(explode)-separation)*Math.min(1,dt*5);
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let asp=w/h,eye=[4.4,3.05,5.65],projection=persp(asp<1.05?.89:.80,asp,.1,100),vp=mul(projection,look(eye,[0,.04,0]));gl.uniformMatrix4fv(uVP,false,new Float32Array(vp));gl.uniform3fv(uEye,new Float32Array(eye));
 for(let i=0;i<pieces.length;i++){let p=pieces[i],name=i===2?window.surfaceTop:i===0?window.surfaceWood:p.name;gl.bindBuffer(gl.ARRAY_BUFFER,p.shape.buffer);attrs.forEach((a,j)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,j===2?2:3,gl.FLOAT,false,32,j===0?0:j===1?12:24)});gl.uniformMatrix4fv(uModel,false,new Float32Array(model(rot+p.turn*separation,p.y+(p.spread-p.y)*separation+(reduced?0:Math.sin(t*.0015+i*1.18)*.023*separation))));gl.uniform1f(uGloss,i===2&&['marble','verde'].includes(name)?.48:p.gloss);gl.bindTexture(gl.TEXTURE_2D,getTex(name));gl.drawArrays(gl.TRIANGLES,0,p.shape.count)}
 requestAnimationFrame(frame)}
 requestAnimationFrame(frame);
 btnExplode.onclick=()=>{explode=!explode;btnExplode.setAttribute('aria-pressed',explode)};btnRotate.onclick=()=>{rotate=!rotate;btnRotate.setAttribute('aria-pressed',rotate)};
 let prev=0;canvas.addEventListener('pointerdown',e=>{drag=true;prev=e.clientX;canvas.setPointerCapture(e.pointerId);rotate=false;btnRotate.setAttribute('aria-pressed','false')});canvas.addEventListener('pointermove',e=>{if(drag){targetRot+=(e.clientX-prev)*.009;prev=e.clientX}});for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=false);
 canvas.tabIndex=0;canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();targetRot+=e.key==='ArrowLeft'?-.2:.2}});
})();