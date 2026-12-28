/* 집 전체를 직접 걷는 화면. 부드러운 빛은 미리 계산해 표면에 저장했고, 가까운 조명과 반사는 매 프레임 그립니다. */
(async()=>{
const $=q=>document.querySelector(q),cv=$('#c'),Q=new URLSearchParams(location.search);
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
const fail=t=>{$('#msg').textContent=t};
if(!gl||!gl.getExtension('EXT_color_buffer_float'))return fail('This browser cannot show 3D. Please use a current Chrome or Safari.');
const AF=gl.getExtension('EXT_texture_filter_anisotropic');gl.getExtension('OES_texture_float_linear');
const small=Q.has('phone')||matchMedia('(pointer:coarse)').matches,TS=small?1024:2048;
// phones close a page that takes too much memory. They get smaller pictures and only the rooms close by; after a crash the page comes back one step lighter
let mem;try{mem=sessionStorage;mem.getItem('x')}catch(e){mem={getItem:()=>null,setItem(){},removeItem(){}}}
let lite=0,crashed=0;if(small){lite=Math.min(2,+(Q.get('lite')||mem.getItem('lite2')||0));if(mem.getItem('alive')){crashed=1+ +(mem.getItem('crashed')||0);mem.setItem('crashed',crashed);if(lite<2)lite++}mem.setItem('lite2',lite);mem.setItem('alive','1');const bye=()=>mem.removeItem('alive');addEventListener('pagehide',bye);document.addEventListener('visibilitychange',()=>document.hidden?bye():mem.setItem('alive','1'))}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!small)return fail('The view stopped. Please reload the page.');const n=+(mem.getItem('again')||0);if(n<3){mem.setItem('again',n+1);try{mem.setItem('at',window.WALK?[WALK.S.x,WALK.S.y,WALK.S.yaw*180/Math.PI,WALK.S.pitch*180/Math.PI].join():'')}catch(e){}location.reload()}else{$('#load').classList.remove('off');fail('The view keeps stopping on this phone. Close other tabs and open it again.')}});
// say where it stopped instead of staying silent
let done=0;const stage=s=>{mem.setItem('stage',s);if(s==='walk')done=1};
for(const k of['error','unhandledrejection'])addEventListener(k,e=>{if(!done&&!$('#load').classList.contains('off'))fail('Loading stopped. ('+(mem.getItem('stage')||'')+': '+String(e.message||e.reason&&e.reason.message||e.reason||'').slice(0,160)+')')});
if(small&&crashed>2){mem.setItem('crashed',0);mem.removeItem('alive');fail('This phone stopped several times. Last step: '+(mem.getItem('stage')||'')+'. Tap to open again.');$('#load').onclick=()=>location.reload();return}
if(!window.DecompressionStream)return fail('This browser is too old. Please update Chrome or Safari.');
const gz=r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const TRY=(Q.get('film')||'').replace(/[^a-z]/g,''),DIR=(document.currentScript||{dataset:{}}).dataset.dir||'walk/';const VER=((document.currentScript||{}).src||'').split('?')[1]||'',fetch=(u,o)=>window.fetch(VER&&typeof u==='string'&&u.startsWith(DIR)?u+'?'+VER:u,o);let got=0;const files=['apt.json','dec.jpg','main.bin.gz','main.lm.gz','doors.bin.gz','grid.gz','near.gz','led.jpg',...[0,1,2,3,4,5,6,7,8].flatMap(i=>['a'+i+'.jpg','n'+i+'.jpg']),...[0,1,2,3].flatMap(i=>['s'+i+'.jpg','sc'+i+'.jpg'])];
const D={},V=small?4:99,todo=[...files],pull=async()=>{while(todo.length)await get(todo.shift())};   // a phone unpacks four files at a time
const get=async f=>{const r=await fetch(TRY&&f==='led.jpg'?'films/'+TRY+'.jpg':DIR+(small?f.replace(/^([an]\d|s\d|sc\d|dec)\.jpg/,'$1p.jpg'):f));if(!r.ok)throw f;D[f]=f.endsWith('.json')?await r.json():f.endsWith('.gz')?await gz(r):await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});$('#bar i').style.width=(++got/(files.length+1)*90)+'%'};
stage('files');try{await Promise.all(Array.from({length:Math.min(V,files.length)},pull))}
catch(e){return fail('A file could not be loaded: '+e)}
stage('rooms');const M=D['apt.json'],NL=M.lights.length,F=.85;
// ------------------------------------------------------------------ helpers
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){const l=gl.getShaderInfoLog(o);console.error(l);throw Error(l)}return o};
const prog=(v,f,def='')=>{const p=gl.createProgram(),h='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DArrayShadow;\n'+def;gl.attachShader(p,sh(gl.VERTEX_SHADER,h+v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,h+f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i--;){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}return{p,u}};
const tex=(tg,o={})=>{const t=gl.createTexture();gl.bindTexture(tg,t);gl.texParameteri(tg,gl.TEXTURE_MIN_FILTER,o.min||gl.LINEAR);gl.texParameteri(tg,gl.TEXTURE_MAG_FILTER,o.mag||gl.LINEAR);gl.texParameteri(tg,gl.TEXTURE_WRAP_S,o.wrap||gl.CLAMP_TO_EDGE);gl.texParameteri(tg,gl.TEXTURE_WRAP_T,o.wt||o.wrap||gl.CLAMP_TO_EDGE);return t};
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
const look=(p,f,up)=>{const r=norm(cross(f,up)),u=cross(r,f);return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,p),-dot(u,p),dot(f,p),1])};
const persp=(fy,as,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
// ------------------------------------------------------------------ geometry
// one package per room, plus the doors; every package has its own soft light and is drawn only when it can be seen
const LEDT=[],PK={},empty=gl.createVertexArray();
function pkg(z,bin){const I=M.pk[z],v=gl.createVertexArray(),vb=I.nv*M.stride;gl.bindVertexArray(v);
 const B=[gl.createBuffer(),gl.createBuffer()];gl.bindBuffer(gl.ARRAY_BUFFER,B[0]);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bin,0,vb),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,B[1]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bin,vb,I.ni*4),gl.STATIC_DRAW);
 [[0,3,gl.FLOAT,0,0],[1,3,gl.BYTE,1,12],[2,2,gl.UNSIGNED_SHORT,1,16],[3,4,gl.UNSIGNED_BYTE,1,20]].forEach(([i,n,t,q,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,!!q,M.stride,o)});
 gl.enableVertexAttribArray(4);gl.vertexAttribIPointer(4,1,gl.UNSIGNED_INT,M.stride,24);gl.enableVertexAttribArray(5);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,M.stride,32);gl.enableVertexAttribArray(6);gl.vertexAttribIPointer(6,1,gl.UNSIGNED_INT,M.stride,28);gl.bindVertexArray(null);
 const rg=Object.fromEntries(I.ranges.map(r=>[r.k,r])),G0=rg.glass?rg.glass.first:I.ni,S0=Math.min(...['led','emit','glass'].map(k=>rg[k]?rg[k].first:I.ni)),F0=rg.floor?rg.floor.count:0;
 if(rg.led){const f=new DataView(bin),ix=i=>vb+(rg.led.first+i)*4;for(let i=0;i<rg.led.count;i+=3)LEDT.push([0,1,2].map(k=>{const o=f.getUint32(ix(i+k),true)*M.stride;return[0,4,8].map(q=>f.getFloat32(o+q,true))}))}
 return PK[z]={v,B,ranges:I.ranges,glass:rg.glass,opq:{first:0,count:G0},nofloor:{first:F0,count:G0-F0},solid:{first:0,count:S0}}}
pkg('main',D['main.bin.gz']);pkg('doors',D['doors.bin.gz']);delete D['main.bin.gz'];delete D['doors.bin.gz'];
const grid=new Uint8Array(D['grid.gz']),draw=r=>r&&r.count&&gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_INT,r.first*4);
const ROOMS=Object.keys(M.pk).filter(k=>k!=='main'&&k!=='doors'),RECT=ROOMS.flatMap(z=>M.pk[z].rects.map(r=>({z,r})));
const zoneAt=(x,y)=>{for(const{z,r}of RECT)if(x>r[0]&&x<r[2]&&y>r[1]&&y<r[3])return z;return'main'};
// ------------------------------------------------------------------ doors: t runs from 0 (shut) to 1 (open)
const DOOR=M.doors.map(d=>{const cx=(d.leaf[0]+d.leaf[2])/2,cy=(d.leaf[1]+d.leaf[3])/2,wide=d.leaf[2]-d.leaf[0]>d.leaf[3]-d.leaf[1],tip=wide?[Math.abs(d.leaf[0]-d.h[0])>Math.abs(d.leaf[2]-d.h[0])?d.leaf[0]:d.leaf[2],d.h[1]]:[d.h[0],Math.abs(d.leaf[1]-d.h[1])>Math.abs(d.leaf[3]-d.h[1])?d.leaf[1]:d.leaf[3]];return{...d,cx,cy,wide,tip:d.tip||tip,t:0,want:0,held:0,g:d.n.replace(/[AB]$/,''),inner:d.n==='wc3',a:d.deg*Math.PI/180,r:PK.doors.ranges.filter(r=>r.d===d.n)}});
const swing=d=>{const k=d.t*d.t*(3-2*d.t),q=k*d.a;if(d.slide)return[k*d.slide,0,2,0];return[d.h[0],d.h[1],Math.cos(q)-1,Math.sin(q)]};
// the two ends of a leaf where it is now
const ends=d=>{const[a,b,c,s]=swing(d);if(d.slide)return[d.leaf[0]+a,d.cy,d.leaf[2]+a,d.cy];const p=d.tip[0]-a,q=d.tip[1]-b;return[a,b,a+p+p*c-q*s,b+q+p*s+q*c]};
let shutAll=0;// reflections are captured with every door shut
const doorsDraw=(u,glass)=>{gl.bindVertexArray(PK.doors.v);for(const d of DOOR)for(const r of d.r){if((r.part==='glass')!==!!glass)continue;const m=r.part!=='frame';if(m&&!shutAll&&d.t)gl.uniform4fv(u.dr,swing(d));draw(r);if(m)gl.uniform4f(u.dr,0,0,0,0)}};
const seen=eye=>{const z=zoneAt(eye[0],eye[1]),s=new Set([z]);if(z==='master')s.add('main');if(z==='main'&&eye[1]<-1.14&&eye[0]>2)s.add('master');   // its balcony stands behind the glass and belongs to the big package
 if(!shutAll){const op=DOOR.filter(d=>!d.inner&&d.t>.001);if(z!=='main'&&op.some(d=>d.zone===z))s.add('main');if(s.has('main'))op.forEach(d=>s.add(d.zone))}return[...s].filter(k=>PK[k])};
// ------------------------------------------------------------------ textures
gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
const arr=(pre,srgb,TS)=>{const t=tex(gl.TEXTURE_2D_ARRAY,{min:gl.LINEAR_MIPMAP_LINEAR,wrap:gl.REPEAT});gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(TS)+1,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,TS,TS,9);for(let i=0;i<9;i++){gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TS,TS,1,gl.RGBA,gl.UNSIGNED_BYTE,D[pre+i+'.jpg']);D[pre+i+'.jpg'].close()}gl.generateMipmap(gl.TEXTURE_2D_ARRAY);if(AF)gl.texParameterf(gl.TEXTURE_2D_ARRAY,AF.TEXTURE_MAX_ANISOTROPY_EXT,8);return t};
const tA=arr('a',1,TS),tN=arr('n',0,small?512:TS);
const pack=(pre,N,fmt)=>{const t=tex(gl.TEXTURE_2D_ARRAY,{min:gl.LINEAR_MIPMAP_LINEAR});gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(N)+1,gl.RGBA8,N,N,4);for(let i=0;i<4;i++){const b=D[pre+i+'.jpg'];gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,N,N,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close()}gl.generateMipmap(gl.TEXTURE_2D_ARRAY);if(AF)gl.texParameterf(gl.TEXTURE_2D_ARRAY,AF.TEXTURE_MAX_ANISOTROPY_EXT,8);return t};
const tSc=pack('s',small?1024:4096),tSh=pack('sc',small?512:1024);
const lmt=(z,buf)=>{const n=M.pk[z].lm,mk=o=>{const t=tex(gl.TEXTURE_2D);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB9_E5,n,n,0,gl.RGB,gl.UNSIGNED_INT_5_9_9_9_REV,new Uint32Array(buf,o,n*n));return t};PK[z].L=mk(0);PK[z].Ls=mk(n*n*4);PK[z].Ld=null;if(M.pk[z].led){const t=PK[z].Ld=tex(gl.TEXTURE_2D);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,n,n,0,gl.RED,gl.HALF_FLOAT,new Uint16Array(buf,n*n*8,n*n))}};lmt('main',D['main.lm.gz']);delete D['main.lm.gz'];
const img=(b,w)=>{const t=tex(gl.TEXTURE_2D,{min:gl.LINEAR_MIPMAP_LINEAR,wrap:w,wt:gl.CLAMP_TO_EDGE});gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,8);b.close();return t};
let tE=img(D['led.jpg'],gl.CLAMP_TO_EDGE);const tDec=img(D['dec.jpg'],gl.CLAMP_TO_EDGE);
// ------------------------------------------------------------------ hour of the day: one mix of baked lamps, baked daylight, backdrop and exposure
const HOURS={day:{ko:'Day',view:'view.jpg',sky:2.2,l:[1,1,1],ex:1.45,led:2.2},dusk:{ko:'Dusk',view:'view_dusk.jpg',sky:.42,l:[.050,.048,.096],ex:2.5,led:1.45},night:{ko:'Night',view:'view_night.jpg',sky:.5,l:[.0035,.0045,.0085],ex:2.5,led:1.35}};
const mx=gl.getParameter(gl.MAX_TEXTURE_SIZE),VT={},viewTex=async h=>{if(VT[h])return VT[h];const r=await fetch(DIR+(small?HOURS[h].view.replace('.jpg','p.jpg'):HOURS[h].view));if(!r.ok)throw HOURS[h].view;let b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});const w=Math.min(mx,small?4096:8192);if(b.width>w)b=await createImageBitmap(b,{resizeWidth:w,resizeHeight:Math.round(b.height*w/b.width)});return VT[h]=img(b,gl.REPEAT)};
// the near half circles, finer than the big picture: north (road, park) and south (the blocks). They come once the house stands
const HI={on:0},hiTex=async h=>{if(HI[h])return HI[h];const e=(h==='day'?'':'_'+h)+(small?'p.jpg':'.jpg'),t=[];for(const k of['n','s']){const r=await fetch(DIR+'view_'+k+e);if(!r.ok)throw k+e;t.push(img(await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'}),gl.CLAMP_TO_EDGE))}return HI[h]=t};
let hour=HOURS[Q.get('time')]?Q.get('time'):'dusk';const now=h=>({ha:h,hb:h,a:VT[h],b:VT[h],k:0,sky:[HOURS[h].sky,HOURS[h].sky],l:HOURS[h].l,ex:HOURS[h].ex,led:HOURS[h].led});
try{await viewTex(hour)}catch(e){return fail('A file could not be loaded: '+e)}
let A=now(hour);
// ------------------------------------------------------------------ the two films on the LED walls, one after the other in one file (the still stays until it plays)
// the light file starts from the line at once; meanwhile each file is fetched whole and then played from memory, so a slow line can never stop it
const vid=src=>{const v=document.createElement('video');Object.assign(v,{muted:true,defaultMuted:true,loop:true,playsInline:true,preload:'auto',src});v.setAttribute('playsinline','');v.setAttribute('muted','');v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';document.body.append(v);return v};
const F1=TRY?'films/'+TRY+'.mp4':DIR+'ledm.mp4',F2=TRY?F1:DIR+'led.mp4';
let film=vid(F1),fresh=0,fT=0,tF=null,fw=0,fh=0;const roll=()=>film.play().catch(()=>{}),watch=v=>{const k=()=>{if(v!==film)return;fresh=1;fT=performance.now();v.requestVideoFrameCallback(k)};if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(k)};watch(film);roll();
for(const e of['pointerdown','touchend','click','keydown'])addEventListener(e,()=>film.paused&&roll());document.addEventListener('visibilitychange',()=>document.hidden||roll());
const swapFilm=src=>new Promise(ok=>{const v=vid(src);v.addEventListener('loadedmetadata',()=>{v.currentTime=film.currentTime%v.duration},{once:true});v.addEventListener('seeked',()=>v.play().catch(()=>{}),{once:true});v.addEventListener('playing',()=>{const o=film,u=o.src;film=v;stuck=0;watch(v);o.pause();o.removeAttribute('src');o.load();o.remove();if(u.startsWith('blob:')&&u!==v.src)URL.revokeObjectURL(u);ok()},{once:true})});
const whole=async src=>{const r=await fetch(src,{priority:'low'});if(!r.ok)throw src;const b=await r.blob();await swapFilm(URL.createObjectURL(b.type.startsWith('video')?b:new Blob([b],{type:'video/mp4'})))};
const keep=async()=>{try{await whole(F1);if(!small&&!TRY)await whole(F2)}catch(e){console.warn('film',e)}};
// still standing after three looks: start the decoder again at the same place
let wt=-1,stuck=0;setInterval(()=>{if(document.hidden)return;if(film.currentTime===wt){roll();if(++stuck===3&&film.src.startsWith('blob:'))swapFilm(film.src)}else stuck=0;wt=film.currentTime},1500);
let ut=-1;
function reel(){if(film.readyState<2||!(fresh||performance.now()-fT>400&&Math.abs(film.currentTime-ut)>.03))return;fresh=0;ut=film.currentTime;if(!tF||fw!==film.videoWidth||fh!==film.videoHeight){const o=tE;fw=film.videoWidth;fh=film.videoHeight;tF=tex(gl.TEXTURE_2D,{min:gl.LINEAR_MIPMAP_LINEAR});if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(fw))+1,gl.SRGB8_ALPHA8,fw,fh);tE=tF;gl.deleteTexture(o)}
 gl.bindTexture(gl.TEXTURE_2D,tF);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,film);gl.generateMipmap(gl.TEXTURE_2D)}
// ------------------------------------------------------------------ shadows of the live spots, drawn once
const SM=small?512:1024,tS=tex(gl.TEXTURE_2D_ARRAY);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT32F,SM,SM,NL);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
const near=(l,d)=>Math.hypot(l.p[0]-d.cx,l.p[1]-d.cy)<6;let shade;
{const P=prog(`layout(location=0)in vec3 p;uniform mat4 m;uniform vec4 dr;void main(){vec2 q=p.xy-dr.xy;gl_Position=m*vec4(dr.z>1.?p.xy+dr.xy:dr.xy+q+vec2(q.x*dr.z-q.y*dr.w,q.x*dr.w+q.y*dr.z),p.z,1);}`,`void main(){}`),fb=gl.createFramebuffer();
M.lights.forEach(l=>{const up=Math.abs(l.d[2])>.9?[0,1,0]:[0,0,1];l.m=mul(persp(Math.min(l.a+.04,2.8),1,.08,14),look(l.p,l.d,up))});
shade=i=>{const l=M.lights[i],op=DOOR.filter(d=>d.t>.001).map(d=>d.zone);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.useProgram(P.p);gl.viewport(0,0,SM,SM);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
 gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,tS,0,i);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(P.u.m,false,l.m);gl.uniform4f(P.u.dr,0,0,0,0);for(const z of new Set(['main',l.z,...op]))if(PK[z]){gl.bindVertexArray(PK[z].v);draw(PK[z].solid)}doorsDraw(P.u);gl.disable(gl.POLYGON_OFFSET_FILL)};
M.lights.forEach((l,i)=>shade(i))}
// ------------------------------------------------------------------ reflection probes (octahedral layers)
const PR=[[1.0,1.7,2.4,-6.3,-1.14,.85,6.66,4.25,5.25],[-9.2,3.2,2.4,-12.3,-1.14,.85,-6.0,7.3,5.25],[9.2,-.5,2.4,6.7,-1.14,.85,14.4,.12,5.25],[2.3,-3.,2.4,.08,-5.0,.85,4.5,-1.14,5.25],[0,5.8,2.5,-6,4.25,.85,6.7,9.,5.25],[-9,-.55,2.4,-12.3,-1.14,.85,-6.0,.1,5.25],[-13.5,1.6,2.4,-14.44,-.6,.85,-12.64,3.98,5.25],[14.05,-2.6,2.8,13.2,-4.1,.85,14.9,-1.1,5.25],[-11.0,-2.7,2.5,-11.84,-4.55,.85,-10.24,-1.14,5.25]];
const PZ={main:[0,PR.length]};for(const[z,...L]of[['wc1',[-13.5,-2.1,2.8]],['storage',[-13.2,-3.9,3]],['wine',[-13.2,5.7,2.6]],['guest',[-6.9,-2.7,2.8]],['red',[-1.8,-2.6,2.9]],['gym',[10.4,-4.2,3],[12.1,-2.1,2.6]],['master',[6.6,-3.5,2.7,4.955,-4.60,.85,8.3,-2.42,5.25,.08],[9.9,-1.9,2.8],[6.4,-1.87,2.6,4.21,-2.33,.85,8.3,-1.42,5.25,.08],[4.57,-3.3,2.5,4.21,-4.6,.85,4.94,-2.2,5.25,.08]],['laundry',[14.2,-5.7,2.9]],['music',[9.5,1.9,2.9]],['booth',[14,2,2.8]]]){PZ[z]=[PR.length,PR.length+L.length];L.forEach((p,i)=>{if(p.length>3){PR.push(p);return}const r=M.pk[z].rects[i];PR.push([...p,r[0]+.1,r[1]+.1,.85,r[2]-.1,r[3]-.1,5.25])})}
const NP=PR.length,OS=small?128:256,OM=6;
const COMMON=`
// what the film gives to the room: its mean colour, a little deeper and stronger than the panels alone would do
vec3 glow(sampler2D t){vec3 c=textureLod(t,vec2(.5),12.).rgb;return max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.45),0.)*1.7;}

const float PI=3.14159265;uniform sampler2D tV,tV2;uniform float vk;uniform vec2 sky;
vec2 oct(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);vec2 q=d.z>=0.?d.xy:(1.-abs(d.yx))*vec2(d.x>=0.?1.:-1.,d.y>=0.?1.:-1.);return q*.5+.5;}
vec3 unoct(vec2 u){u=u*2.-1.;vec3 d=vec3(u,1.-abs(u.x)-abs(u.y));float t=max(-d.z,0.);d.xy+=vec2(d.x>=0.?-t:t,d.y>=0.?-t:t);return normalize(d);}
vec3 view(vec3 d,float lod){float az=atan(d.x,d.y),el=d.z/max(length(d.xy),1e-3);vec2 uv=vec2(az/(2.*PI)+.5,clamp((.8-el)/2.4,.001,.999));vec3 c=textureLod(tV,uv,lod).rgb;c*=(1.4+1.6*dot(c,vec3(.33)))*sky.x;if(vk>0.){vec3 b=textureLod(tV2,uv,lod).rgb;c=mix(c,b*(1.4+1.6*dot(b,vec3(.33)))*sky.y,vk);}return c;}
`;
const ZN=Object.keys(M.pk).filter(k=>k!=='doors'),SOLID=[[-12.54,7.18,-12.442,7.37]],NB=RECT.length+SOLID.length,   // SOLID: wall ends whose inner faces are not in the files
 LAMP=(Q.get('lamp')||'.80,.71,.58').split(',').map(Number),DEF=`#define LK vec3(${LAMP.map(v=>v.toFixed(3))})   // all lamps of the home: a little lower and warmer than baked\n#define NB ${NB}\n#define NZ ${ZN.length}\n#define GYM ${ZN.indexOf('gym')}\n#define WC1 ${ZN.indexOf('wc1')}\n#define MASTER ${ZN.indexOf('master')}\n#define NL ${NL}\n#define NP ${NP}\n#define FZ ${F.toFixed(3)}\n`;
const VS=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec4 t;layout(location=4)in uint irr;layout(location=5)in uvec4 m;layout(location=6)in uint irs;uniform vec3 skl,zl;uniform vec4 dr;
vec3 un(uint i){return vec3(float(i&511u),float((i>>9)&511u),float((i>>18)&511u))*exp2(float(i>>27)-24.);}
vec3 glow(sampler2D t){vec3 c=textureLod(t,vec2(.5),12.).rgb;return max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.45),0.)*1.7;}
invariant gl_Position;uniform mat4 vp;uniform float clipz,led;uniform sampler2D tE;out float cz;centroid out vec3 P,N,I;centroid out vec2 U;centroid out vec4 T;centroid out vec3 K;   // material, extra, room: the same at all three corners. Not 'flat': Safari rewrites every index list for that on each draw and fills the memory with gigabytes

void main(){if(dr.z>1.){P=vec3(p.xy+dr.xy,p.z);N=n;}else{vec2 h=p.xy-dr.xy;P=vec3(dr.xy+h+vec2(h.x*dr.z-h.y*dr.w,h.x*dr.w+h.y*dr.z),p.z);N=vec3(n.xy+vec2(n.x*dr.z-n.y*dr.w,n.x*dr.w+n.y*dr.z),n.z);}U=uv;T=vec4(t.rgb*t.rgb*2.,t.a);K=vec3(float(m.x),float(m.y)/255.,float(m.z));I=un(irr)*LK*zl+un(irs)*skl;if(m.w>0u)I+=exp2(float(m.w)/16.-12.)*led*glow(tE)*(m.x==13u?.32:1.);// floor mirror pass: feet of upright faces reach below the floor, so its blur never picks up the sky at the joint
vec3 q=P;cz=p.z;if(clipz>0.&&abs(n.z)<.5&&p.z<clipz+.012){q.z-=.7;cz=clipz+1.;}gl_Position=vp*vec4(q,1);}`;
const FS=COMMON+`
in float cz;
centroid in vec3 P,N,I;centroid in vec2 U;centroid in vec4 T;centroid in vec3 K;uint id,zi;float me;out vec4 o;
uniform vec3 eye;uniform sampler2DArray tA,tN,tSc,tSh;uniform sampler2D tL,tLs,tLd,tE,tR;uniform vec3 skl,zl;uniform float led;uniform sampler2DArrayShadow tS;uniform mediump sampler2DArray tP;
uniform vec4 lp[NL],ld[NL];uniform vec3 lc[NL];uniform mat4 lm[NL];uniform vec4 pp[NP];uniform vec3 pa[NP],pb[NP];uniform float mode;uniform vec2 res;uniform float clipz;uniform vec4 cp;uniform ivec2 zr[NZ];uniform sampler2D tD;
// the model seen from outside: cut open at a height, zones laid on the floor; plus finishes that can be exchanged
uniform float topz,botz,ink,xk,rvw;uniform vec4 zb[24],zc[24];uniform int zn;uniform vec4 flr;uniform vec3 sof;uniform vec2 fly;
// scale (repeats per metre), normal strength
const vec2 MS[9]=vec2[9](vec2(.36,.30),vec2(.30,.45),vec2(.8,.25),vec2(2.6,.8),vec2(.62,1.3),vec2(.55,.15),vec2(1.5,.7),vec2(.8,.8),vec2(1.,.5));
const vec3 MA[9]=vec3[9](vec3(.1956,.1438,.087),vec3(.4907),vec3(.2946,.3054,.3205),vec3(.0818,.0236,.0031),vec3(.4079,.3461,.278),vec3(.0511,.0555,.0532),vec3(.2938,.4193,.6246),vec3(.5099,.4446,.3012),vec3(.0197,.0214,.0283));
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 one(int i,vec3 p,vec3 r,float lod){vec3 a=(pa[i]-p)/r,b=(pb[i]-p)/r,f=max(a,b);float t=max(min(f.x,min(f.y,f.z)),0.);return textureLod(tP,vec3(oct(normalize(p+r*t-pp[i].xyz)),float(i)),lod).rgb;}
vec3 gN=vec3(0);
vec3 probe(vec3 p,vec3 r,float lod){vec3 pq=p+gN;ivec2 pr=zr[int(zi)];vec3 s=vec3(0);float W=0.,bd=1e9;int bi=pr.x;for(int i=pr.x;i<pr.y;i++){vec3 q=max(pa[i]-pq,pq-pb[i]);float d=max(q.x,max(q.y,q.z)),w=clamp(1.-d/pp[i].w,0.,1.);if(d<bd){bd=d;bi=i;}w*=w;if(w<=0.)continue;s+=w*one(i,p,r,lod);W+=w;}return (W>0.?s/W:one(bi,p,r,lod))*zl;}
float D(float a,float h){float x=h*h*(a*a-1.)+1.;return a*a/(PI*x*x);}
void main(){id=uint(K.x+.5);me=K.y;zi=uint(K.z+.5);
 if(cz<clipz||dot(cp,vec4(P,1))<0.||topz>0.&&P.z>topz||P.z<botz)discard;
 if(topz>0.&&(P.x+15.2)/31.2-rvw*1.5+.15*(1.-(P.y+7.)/14.6)>-.12)discard;
 if(topz>0.&&!gl_FrontFacing&&(id<3u||id==9u)){o=vec4(vec3(.012,.013,.014)*xk,1);return;}   // the cut through a wall
 if(id==7u){vec2 lu=P.y<-1.?vec2(.174+(.06-P.x)/6.40*.826,(5.21-P.z)/4.36):vec2(.02+.96*(abs(N.x)>.5?3.61+P.y-.12:10.28-P.x)/7.52,(5.25-P.z)/4.4);vec3 c=texture(tE,lu).rgb;float d=distance(P,eye);
  if(P.y<-1.?eye.y<P.y:abs(N.x)>.5?eye.x>P.x:eye.y>P.y){o=vec4(vec3(.002),1);return;}   // the back of a panel gives no light
  // real panels show their pixel pitch up close
  vec2 g=vec2(abs(N.x)>.5?P.y:P.x,P.z)/.0025;float k=smoothstep(.6,.15,max(length(dFdx(g)),length(dFdy(g))));vec2 q=fract(g)-.5;c*=mix(1.,smoothstep(.5,.28,length(q))*1.9,k);o=vec4(c*led,1);return;}
 if(id==8u){vec3 e=T.rgb*LK*zl*9.;
  if(abs(T.a-.3)<.02){vec2 q=(P.xy-vec2(-1.73,-3.))/1.3;e*=.85*exp(-3.4*dot(q,q));}   // guest room B: the round lamp fades out toward its rim
  else if(abs(T.a-.5)<.02){float a=(P.x+8.94)/.7,b=(P.z-3.05)/1.7;e*=.30+1.5*exp(-.9*(a*a+b*b));e*=mix(vec3(1.05,.80,.62),vec3(1.),exp(-.5*(a*a+b*b)));}   // the bath of guest room A: a low sun behind the panel
  else if(abs(T.a-.7)<.02){float s=P.y*1.05,z=(P.z-.85)/4.4,k=.5+.5*sin(s*3.1+1.1+1.3*sin(z*3.3+.6)),m=.5+.5*sin(z*5.2-s*1.7+.8*sin(s*4.1));float g=smoothstep(.02,.45,z)*smoothstep(1.05,.55,z);e=LK*9.*mix(vec3(.010,.0118,.0140),mix(vec3(.105,.038,.024),vec3(.125,.074,.056),m),clamp(g*(.25+.95*k*m),0.,1.));   // two sheets of matt polycarbonate with light behind them
   float j=abs(fract((P.y+4.49)/.885)-.5);e*=1.-.85*smoothstep(.488,.494,j);}
  o=vec4(e,1);return;}
 if(id==18u){vec3 g=normalize(N);if(!gl_FrontFacing)g=-g;vec3 r=reflect(normalize(P-eye),g),q=P,k=vec3(.86,.885,.87);
  if(abs(g.z)>.5){o=vec4(.006,.008,.007,1);return;}   // the cut edge of the glass
  if(int(zi)!=GYM){o=vec4(probe(P,r,0.)*k,1);return;}
  // the gym is mirrored on all sides: follow the ray from glass to glass, then look the last surface up
  const vec3 A=vec3(8.5,-6.212,.99),B=vec3(12.722,-2.905,5.25);bool on=true;for(int j=0;j<7&&on;j++){vec3 s=mix(A,B,step(vec3(0),r)),t=(s-q)/(r+vec3(equal(r,vec3(0)))*1e-6);float m=min(t.x,min(t.y,t.z));q+=r*m;on=false;
   if(m==t.y&&r.y<0.&&q.x>9.35&&q.x<12.15&&q.z<4.35&&q.z>1.95){vec2 w=vec2(min(min(q.x-9.35,12.15-q.x),abs(q.x-10.75)+.02),min(q.z-1.95,4.35-q.z));o=vec4(min(w.x,w.y)<.055?vec3(.004):view(r,0.)*k,1);return;}
   else if(m==t.z||q.z>3.39){}else if(m==t.y&&r.y>0.&&q.x>12.1){}else{on=true;if(m==t.x)r.x=-r.x;else r.y=-r.y;k*=vec3(.86,.885,.87);}}
  o=vec4(on?vec3(.02)*k:textureLod(tP,vec3(oct(normalize(q-pp[zr[GYM].x].xyz)),float(zr[GYM].x)),q.z<A.z+.02?4.2:1.).rgb*k,1);return;}   // on the floor the machines would smear: take its even tone
 vec3 dc=vec3(1);if(id==19u){dc=texture(tD,vec2(U.x,1.-U.y)).rgb;if(me>.5){o=vec4(dc*T.rgb*2.6,1);return;}}
 vec3 V=normalize(eye-P),G=normalize(N);if(!gl_FrontFacing)G=-G;if(dot(G,V)<0.&&id>2u)G=normalize(G-1.02*dot(G,V)*V);
 if(int(zi)==MASTER)gN=G*.22;   // a thin wall: each side reflects its own room
 vec3 alb,n=G;float ro=T.a,ao=1.;
 if(id<6u||id>=14u&&id<17u){int k=id<6u?int(id):int(id)-8;float s=MS[k].x,ns=MS[k].y;vec3 w=pow(abs(G),vec3(6.));w/=w.x+w.y+w.z;vec3 q=P*s;if(id==1u&&T.r<.95)q+=vec3(.37,.61,.13);
  vec3 a=vec3(0),c3=vec3(0);vec3 tn=vec3(0);float r=0.;
  vec2 ux=q.yz,uy=q.xz,uz=q.xy;
  float L=k==0?fly.x:float(k);
  #define TRI(W,UV,AX,AY,AZ) if(W>.02){vec2 u_=vec2(UV.x,-UV.y);a+=W*texture(tA,vec3(u_,L)).rgb;c3+=W*texture(tA,vec3(u_*.173+.31,L)).rgb;vec3 x_=texture(tN,vec3(u_,L)).rgb;r+=W*x_.z;vec2 d_=(x_.xy*2.-1.)*ns;tn+=W*(d_.x*AX+d_.y*AY);}
  TRI(w.x,ux,vec3(0,1,0),vec3(0,0,1),0) TRI(w.y,uy,vec3(1,0,0),vec3(0,0,1),0) TRI(w.z,uz,vec3(1,0,0),vec3(0,1,0),0)
  vec3 mc=mix(vec3(1),clamp(c3/MA[k],.4,1.8),k==2||k==5?.25:k==3?.18:.7);alb=a*mc;n=normalize(G+tn);
  if(k==0){float y=dot(alb,vec3(.3,.6,.1));alb=y/fly.y*flr.rgb;float cl=dot(c3,vec3(.33))/.142;ro=clamp(.56+flr.a+.36*(r-.6)+.25*(1.-cl),.18,.8);}
  else if(k==1){float y=dot(alb,vec3(.33))/.49;alb=vec3(.285,.262,.232)*pow(y,1.5)*T.rgb;ro=clamp(.50+.5*(r-.3),.4,.95);}
  else if(k==2){alb=vec3(.40,.385,.365)*(alb/MA[2]);float gx=max(abs(dFdx(P.x+P.y)),abs(dFdy(P.x+P.y)));ro=clamp(T.a*.95+(r-.47)*.5,.14,.6);}
  else if(k==3){alb=sof*mix(vec3(1),vec3(dot(alb/MA[3],vec3(.33))),.7);ro=clamp(.47+(r-.62)*.8,.36,.8);}
  else if(k==4){alb=pow(alb,vec3(1.15))*T.rgb*.95;ro=clamp(r+.12,.45,1.);}
  else if(k==5){alb=pow(alb,vec3(1.25))*T.rgb;ro=T.a+(r-.11)*.4;}
  else{alb=T.rgb*clamp(dot(a/MA[k],vec3(.333)),.2,2.2);ro=k==8?.75+(r-.59)*.6:.92;}
 }else if(id>=10u&&id<14u){
  // photogrammetry scan: tone and normal straight from the photographs, colour pulled toward the dark grey granite of the drawings
  vec3 uv=vec3(U.x,1.-U.y,float(id-10u)),x=texture(tSc,uv).rgb;float y=x.r*x.r*(.6+.4*x.r)*.21;vec3 hu=texture(tSh,uv).rgb*3.;
  vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(U),d2=dFdy(U);vec3 p2=cross(dp2,G),p1=cross(G,dp1);vec3 tx=p2*d1.x+p1*d2.x,ty=p2*d1.y+p1*d2.y;float im=inversesqrt(max(max(dot(tx,tx),dot(ty,ty)),1e-20));
  vec2 nx=(x.gb*2.-1.)*1.25;vec3 q=P*1.9;vec3 w=pow(abs(G),vec3(4.));w/=w.x+w.y+w.z;vec3 g=w.x*texture(tN,vec3(q.yz,4.)).rgb+w.y*texture(tN,vec3(q.xz,4.)).rgb+w.z*texture(tN,vec3(q.xy,4.)).rgb;
  float near=smoothstep(3.5,.8,distance(P,eye));n=normalize(G+(tx*nx.x+ty*nx.y)*im+near*.5*vec3(g.x-.5,g.y-.5,g.x-g.y));
  alb=y*mix(vec3(1.),hu,.16)*vec3(.97,1.,1.02)*(1.+near*.5*(g.z-.6));if(id==13u)alb=pow(x.r,2.2)*.66*hu*(1.+near*.25*(g.z-.6));ro=id==13u?.95:clamp(.92-y*.7,.55,.95);
 }else{alb=T.rgb*dc;ro=max(T.a,.16);if(id==17u){vec2 g=(abs(G.x)>.6?P.yz:abs(G.y)>.6?P.xz:P.xy)/.024;float w=max(length(dFdx(g)),length(dFdy(g))),h=smoothstep(.30+.5*w,.30-.5*w,length(fract(g)-.5));alb*=1.-mix(h,.28,smoothstep(.4,.9,w))*.93;}}
 // widen roughness where the bump is too fine for the pixel
 vec3 dn=fwidth(n);ro=min(1.,sqrt(ro*ro+min(dot(dn,dn)*.35,.12)));
 vec3 F0=mix(vec3(.04),alb,me),dif=alb*(1.-me);float nv=max(dot(n,V),1e-3),al=max(ro*ro,.004);
 vec3 E=id<2u?texture(tL,U).rgb*LK*zl+texture(tLs,U).rgb*skl+texture(tLd,U).r*led*glow(tE):I;   // the last term: light of the LED walls in the colour the film has right now
 // the stored light has no direction, so let the bump lean it a little toward the open side
 if(id==5u&&G.z>.8&&P.z>1.8&&P.y>4.){float d1=length(P.xy-vec2(-10.42,5.36)),d2=length(P.xy-vec2(-10.12,5.22));E*=(1.-.8*exp(-max(d1-.048,0.)*26.))*(1.-.8*exp(-max(d2-.054,0.)*24.));}
 E*=clamp(1.+.9*(dot(n,normalize(vec3(-.1,.75,.55)))-dot(G,normalize(vec3(-.1,.75,.55)))),.4,1.6);
 vec3 c=dif*E,sp=vec3(0);
 if(id==2u)n=normalize(mix(n,G,smoothstep(.02,.22,length(dn))));   // brushing finer than a pixel is no longer single lines: a smooth sheen instead of sparkling dots
 float ro_=ign(gl_FragCoord.xy)*6.2831;mat2 R=mat2(cos(ro_),sin(ro_),-sin(ro_),cos(ro_));
 for(int i=0;i<NL;i++){vec3 l=lp[i].xyz-P;float d2=dot(l,l);l*=inversesqrt(d2);float ca=dot(-l,ld[i].xyz);if(ca<=ld[i].w)continue;float ng=dot(G,l),nl=dot(n,l);if(nl<=0.||ng<=0.)continue;
  float sm=clamp((ca-ld[i].w)/max(lp[i].w,1e-3),0.,1.);sm=sm*sm*(3.-2.*sm);vec4 h=lm[i]*vec4(P+G*.012,1);vec3 q=h.xyz/h.w*.5+.5;float s=0.,rad=2.2/float(textureSize(tS,0).x);
  for(int j=0;j<8;j++){float a=float(j)*2.39996,rr=sqrt((float(j)+.5)/8.);s+=texture(tS,vec4(q.xy+R*(vec2(cos(a),sin(a))*rr*rad),float(i),q.z-.00002));}
  s*=.125;if(s<=0.)continue;vec3 L=lc[i]*(sm*s/d2);c+=dif*L*nl;
  vec3 hh=normalize(l+V);float nh=max(dot(n,hh),0.),vh=max(dot(V,hh),0.),k=al*.5,a2=max(al,id==2u?.05:.02);vec3 f=F0+(1.-F0)*pow(1.-vh,5.);sp+=f*(D(a2,nh)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)))*L*nl*PI;}
 // surroundings
 vec3 r=reflect(-V,n);if(dot(r,G)<0.)r=normalize(r-1.02*dot(r,G)*G);vec3 env;
 float lod=clamp(ro*1.55,0.,1.)*${(OM-1).toFixed(1)};
 if(me>.5&&id==2u&&abs(G.z)<.5){env=vec3(0);vec3 side=normalize(cross(G,vec3(0,0,1)));float gw=0.,jt=ro_/6.2831-.5;for(int j=0;j<11;j++){float a=float(j)-5.;float g=exp(-a*a*.13);gw+=g;env+=g*probe(P,normalize(r+side*a*.060),max(lod*.62,3.1));}env/=gw;float ey=dot(env,vec3(.33));env*=clamp(pow(ey/.16+1e-3,.22),.72,1.35);}   // vertical brushing: reflections spread sideways and stay crisp up and down
 else env=probe(P,r,lod);
 float occ=clamp(dot(E,vec3(.33))*2.2+.12,.0,1.);if(me>.5)occ=id==2u?1.:mix(occ,1.,.55);
 if(mode>.5&&id==0u&&G.z>.9&&abs(P.z-FZ)<.05){vec2 u=gl_FragCoord.xy/res;u+=n.xy*.045;float hd=ro*6.6;vec3 a=vec3(0);for(int j=0;j<6;j++){float t=float(j)*2.39996+ro_,rr=sqrt((float(j)+.5)/6.);a+=textureLod(tR,u+vec2(cos(t)*.6,sin(t))*rr*exp2(hd)*1.1/vec2(textureSize(tR,0)),hd*.8).rgb;}env=a/6.;occ=.62;}
 vec4 b=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(b.x*b.x,exp2(-9.28*nv))*b.x+b.y;vec2 ab=vec2(-1.04,1.04)*a4+b.zw;
 if(me>.5&&id==2u&&int(zi)==WC1)env=mix(env,probe(P,n,${(OM-1).toFixed(1)}),.45)+.35*probe(P,vec3(0,0,1),${(OM-1).toFixed(1)})*.35; // steel on all sides: light keeps bouncing between the sheets
 sp+=env*(F0*ab.x+ab.y)*occ;
 if(id==2u||id==6u){float e=length(fwidth(N)),g=abs(dot(normalize(N),V));sp*=mix(1.,id==2u?.08:.4,smoothstep(.12,.5,e))*mix(1.,smoothstep(.002,.03,g),id==2u?1.:0.);}   // rounded edges thinner than a pixel: their glint would break into dots
 
 vec3 q_=c+sp;if(ink>0.){float w=clamp(G.z,0.,1.);q_=mix(q_,xk*(vec3(.020,.022,.025)+vec3(.05,.053,.058)*smoothstep(.0,.35,P.z-.9)*w+dot(q_,vec3(.33))/xk*vec3(.10)),ink);}
 if(zn>0&&G.z>.6&&P.z<1.5)for(int i=0;i<zn;i++){vec4 b=zb[i];if(P.x>b.x&&P.y>b.y&&P.x<b.z&&P.y<b.w){q_=mix(q_,zc[i].rgb*xk*(.55+.45*clamp(dot(q_,vec3(.33))/xk*4.,0.,1.6)),zc[i].a);break;}}
 o=vec4(min(q_,vec3(60.)),1);}`;
const PM=prog(VS,FS,DEF);
const SKYF=COMMON+`in vec3 d;uniform vec3 eye;out vec4 o;
// daylight never shows through joints: a ray that would pass a room that is not drawn, or the slabs, ends in the dark
uniform vec4 bx[NB],cp;uniform int nb;
bool shut(vec3 e,vec3 v){vec3 q=1./(v+vec3(equal(v,vec3(0)))*1e-6);
 for(int i=0;i<nb;i++){vec4 b=bx[i];vec3 a=(vec3(b.xy,.7)-e)*q,c=(vec3(b.zw,5.4)-e)*q,n=min(a,c),f=max(a,c);if(max(n.x,max(n.y,n.z))<min(f.x,min(f.y,f.z))&&min(f.x,min(f.y,f.z))>0.)return true;}
 if(e.z>.85&&e.z<5.25){vec2 p=e.xy+v.xy*((v.z>0.?5.25:.85)-e.z)*q.z;if(p.x>-14.8&&p.x<15.8&&p.y>-4.74&&p.y<4.2||p.x>-14.8&&p.x<6.8&&p.y>4.1&&p.y<7.3||p.x>0.&&p.x<15.8&&p.y>-6.7&&p.y<-4.7&&!(p.x>4.3&&p.x<8.28))return true;}return false;}
void main(){vec3 v=normalize(d-eye),e0=eye;float k0=dot(cp,vec4(eye,1));if(k0<0.)e0+=v*max(-k0/dot(cp.xyz,v),0.);if(shut(e0,v)){o=vec4(e0.x>4.3&&e0.x<8.3&&e0.y<-2.&&v.y<0.&&v.x<0.?vec3(1.,.95,.88)*(.5*dot(view(normalize(vec3(-.5,-.6,.55)),6.),vec3(.33))+.5*view(normalize(vec3(-.5,-.6,.55)),6.))*.2:vec3(.004),1);return;}vec2 g=vec2(atan(v.x,v.y),v.z/length(v.xy));o=vec4(view(v,0.),1);}`;
const NEARF=`const vec3 NE=vec3(-2.,6.5,2.45),SE=vec3(11.3,-5.6,2.45);uniform sampler2D hN,hS,hM,hT;uniform vec2 hk;
vec3 wide(vec3 c,float s){return c*(1.4+1.6*dot(c,vec3(.33)))*s;}
vec2 half_(vec3 e){return vec2(atan(e.x,e.y)/3.4906585+.5,(.35-e.z/max(length(e.xy),1e-3))/1.95);}
vec3 nview(vec3 P){vec3 d=P-vec3(1.,5.,2.45);bool n=P.y>0.;vec3 e=P-(n?NE:SE);if(!n)e.xy=-e.xy;vec2 uv=half_(e),q=min(uv,1.-uv);float w=smoothstep(0.,.012,min(q.x,q.y));
 vec2 bu=vec2(atan(d.x,d.y)/(2.*PI)+.5,clamp((.8-d.z/max(length(d.xy),1e-3))/2.4,.001,.999));vec3 a=wide(textureLod(tV,bu,0.).rgb,sky.x);if(hk.x>0.)a=mix(a,wide(n?texture(hN,uv).rgb:texture(hS,uv).rgb,sky.x),w*hk.x);
 if(vk>0.){vec3 b=wide(textureLod(tV2,bu,0.).rgb,sky.y);if(hk.y>0.)b=mix(b,wide(n?texture(hM,uv).rgb:texture(hT,uv).rgb,sky.y),w*hk.y);a=mix(a,b,vk);}return a;}
`,NEARM=SKYF.replace('in vec3 d;','in vec3 P;'+NEARF).replace('normalize(d-eye)','normalize(P-eye)').replace('if(k0<0.)','if(dot(cp,vec4(P,1))<0.)discard;if(k0<0.)');
const PSky=prog(`uniform mat4 iv;out vec3 d;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;vec4 a=iv*vec4(p,1.,1.);d=a.xyz/a.w;gl_Position=vec4(p,1.,1.);}`,SKYF.replace('in vec3 d;','in vec3 d;'+NEARF).replace('view(v,0.)','nview(v*1e6)'),DEF);
const PN=prog(`in vec3 p;uniform mat4 vp;out vec3 P;void main(){P=p;vec4 c=vp*vec4(p,1.);const float n=12.,f=60000.;c.z=c.w*(f+n)/(f-n)-2.*f*n/(f-n);gl_Position=c;}`,NEARM.replace('view(v,0.)','nview(P)'),DEF);
const NV=(()=>{const q=new Int16Array(D['near.gz']),R=[-900,-500,1000,750],v=[],G=-58.3,W=-69.3,B=3e4;for(const[a,b,c,d,z]of[[-B,-B,B,R[1],G],[-B,R[3],B,1000,W],[-B,1000,B,B,G],[-B,R[1],R[0],150,G],[-B,150,R[0],R[3],W],[R[2],R[1],B,-60,G],[R[2],-60,B,R[3],W]])v.push(a,b,z,c,b,z,c,d,z,a,b,z,c,d,z,a,d,z);const m=q.length,f=new Float32Array(m+v.length);for(let i=0;i<m;i++)f[i]=q[i]/20;f.set(v,m);const o=gl.createVertexArray();gl.bindVertexArray(o);const u=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,u);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);const l=gl.getAttribLocation(PN.p,'p');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);return{o,n:f.length/3}})();
// ------------------------------------------------------------------ the traffic: real cars on the lanes of the map, lit like the picture they drive through
const PQ=prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float id;layout(location=3)in vec4 a;layout(location=4)in vec4 b;uniform mat4 vp;uniform vec3 eye;uniform float blob;out vec3 P,N;out vec4 I;out float M,Fd;out vec2 L;
void main(){float c=cos(a.w),s=sin(a.w),W=floor(b.w)*.01;vec3 q=p;if(blob>.5){q.x=p.x>0.?W*.5+mix(.35,17.,step(1.5,blob)):-W*.5-.35;q.y*=blob>1.5?2.6:1.25;q.z=.04;}L=vec2(q.x,q.y);P=vec3(a.xy+vec2(q.x*c-q.y*s,q.x*s+q.y*c),a.z+q.z);N=vec3(n.x*c-n.y*s,n.x*s+n.y*c,n.z);I=vec4(b.rgb,W);Fd=fract(b.w)/.98;M=id;
vec4 k=vp*vec4(eye+(P-eye)*.985,1.),g=vp*vec4(P,1.);const float e=12.,f=60000.;float z=k.w*(f+e)/(f-e)-2.*f*e/(f-e);gl_Position=vec4(g.xy,z/k.w*g.w,g.w);}`,
NEARM.replace('in vec3 P;','in vec3 P;in vec3 N;in vec4 I;in float M,Fd;in vec2 L;uniform float blob;uniform sampler2D tO;uniform float occ;uniform vec3 uD,uS,uZ,uH,uA;uniform vec4 uK;').replace('void main(){','void main(){float hid=0.;if(P.y>0.&&occ>.5){vec2 m=half_(P-NE);hid=texture(tO,m).r;}if(hid>.97)discard;')
.replace('o=vec4(view(v,0.),1);',`float dist=length(P-eye),far=exp(-pow(dist/uK.w,1.15)),al=(1.-hid)*Fd*smoothstep(1650.,1300.,length(P.xy));vec3 c;
if(blob>.5){float hl=I.w*.5;if(blob>1.5){float x=(L.x-hl)/17.,y=abs(L.y)/(1.+x*2.2);float g=x<0.?0.:smoothstep(0.,.22,x)*exp(-x*2.4)*(1.-x)*exp(-y*y*1.5)*(.8+.2*cos(min(y*2.6,3.14)-.0))*.30;o=vec4(vec3(1.,.90,.74)*g*uK.y*far*al,0.);}
else{vec2 q=abs(L)-vec2(hl-.35,.72);float g=1.-smoothstep(-.1,.42,length(max(q,0.)));o=vec4(0.,0.,0.,g*uK.z*al*far);}return;}
vec3 n=normalize(N);if(dot(n,v)>0.)n=-n;int id=int(M+.5);vec3 b=id==0?I.rgb:id==1?vec3(.010,.012,.014):id==2?vec3(.018):id==3?vec3(.36):id==4?vec3(.7,.7,.68):vec3(.32,.012,.01);
c=b*(mix(uA,uZ,n.z*.5+.5)+uS*max(dot(n,uD),0.)*.318);float nv=max(-dot(n,v),0.),F=id==2?.01:.04+.96*pow(1.-nv,5.);vec3 r=reflect(v,n),e=r.z<0.?uA:mix(uH,uZ,clamp(r.z*1.4,0.,1.));c+=F*(e+uS*pow(max(dot(r,uD),0.),220.)*14.);
if(id==4)c+=vec3(1.,.95,.84)*uK.y*9.;if(id==5)c+=vec3(1.,.035,.02)*uK.y*3.2;c=c*far+mix(uH,uA,.3)*(1.-far);c*=uK.x;c=c*(1.+c*.18)/(1.+c*.62);o=vec4(wide(c,mix(sky.x,sky.y,vk))*al,al);`),DEF);
const CARS={on:0,async load(){const r=await fetch(DIR+'cars.gz'),J=JSON.parse(new TextDecoder().decode(await gz(r)));{const b=await createImageBitmap(await(await fetch(DIR+'occ.jpg')).blob(),{colorSpaceConversion:'none'});this.tO=tex(gl.TEXTURE_2D,{min:gl.LINEAR,wrap:gl.CLAMP_TO_EDGE});gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,b);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);b.close()}let q=9;const rnd=()=>(q=q*16807%2147483647)/2147483647,C=[[.72,.72,.71],[.70,.70,.69],[.74,.74,.73],[.42,.43,.44],[.28,.29,.30],[.012,.012,.013],[.014,.014,.016],[.03,.03,.034],[.06,.065,.07],[.05,.075,.14],[.24,.022,.018],[.17,.16,.145]],LEN=[4.75,4.65,5.1,11];
 const mesh=f=>{const o=gl.createVertexArray(),b=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(o);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,1,24]].forEach(([l,n,a])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,28,a)});gl.bindBuffer(gl.ARRAY_BUFFER,ib);[[3,0],[4,16]].forEach(([l,a])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,a);gl.vertexAttribDivisor(l,1)});return{o,ib,n:f.length/7,c:0}};
 // far away a car is a few pixels: two boxes, glass and lamps are enough
 const low=(L,W,H)=>{const v=[],q=(a,b,c,d,n,m)=>{for(const p of[a,b,c,a,c,d])v.push(...p,...n,m)},box=(x0,x1,w,z0,z1,tx,tw,side,fr,bk)=>{const a=[[x0,-w,z0],[x1,-w,z0],[x1,w,z0],[x0,w,z0]],b=[[x0+tx,-w+tw,z1],[x1-tx,-w+tw,z1],[x1-tx,w-tw,z1],[x0+tx,w-tw,z1]];q(a[0],a[1],b[1],b[0],[0,-1,0],side);q(a[2],a[3],b[3],b[2],[0,1,0],side);q(a[1],a[2],b[2],b[1],[1,0,0],fr);q(a[3],a[0],b[0],b[3],[-1,0,0],bk);q(b[0],b[1],b[2],b[3],[0,0,1],0)},l=L/2,w=W/2,big=H>1.9;box(-l,l,w,.25,big?H*.4:H*.58,.05,.05,0,0,0);big?box(-l+.1,l-.15,w-.05,H*.4,H,.15,.1,1,1,1):box(-l*.8,l*.42,w-.07,H*.58,H,.5,.17,1,1,1);
  for(const s of[-1,1]){const y=s*(w-.3);q([l+.02,y-.22,.62],[l+.02,y+.22,.62],[l+.02,y+.22,.8],[l+.02,y-.22,.8],[1,0,0],4);q([-l-.02,y+.24,.72],[-l-.02,y-.24,.72],[-l-.02,y-.24,.9],[-l-.02,y+.24,.9],[-1,0,0],5)}return new Float32Array(v)},SZ=[[1.85,1.45],[1.9,1.68],[1.95,1.95],[2.5,3.2]];
 this.k=J.k.map((v,i)=>({m:[mesh(new Float32Array(v)),mesh(low(LEN[i],...SZ[i]))],c:[]}));
 {const o=gl.createVertexArray(),b=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(o);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.bindBuffer(gl.ARRAY_BUFFER,ib);[[3,0],[4,16]].forEach(([l,a])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,a);gl.vertexAttribDivisor(l,1)});this.q={o,ib}}gl.bindVertexArray(null);
 this.l=J.l.map(({p,v})=>{const n=p.length/3,d=new Float32Array(n);for(let i=1;i<n;i++)d[i]=d[i-1]+Math.hypot(p[i*3]-p[i*3-3],p[i*3+1]-p[i*3-2]);return{p,d,v,n,L:d[n-1]}});let N=0;
 for(const l of this.l){let s=rnd()*40;while(s<l.L-6){const u=rnd(),k=u<.5?0:u<.89?1:u<.975?2:3,c=k===3?(rnd()<.5?[.04,.10,.26]:[.09,.20,.09]):C[rnd()*C.length|0];this.k[k].c.push({l,s,c,len:LEN[k],i:0});N++;s+=(small?70:30)+rnd()*rnd()*(small?190:120)+(k===3?9:0)}}
 for(const k of this.k)for(const m of k.m)m.b=new Float32Array(k.c.length*8);this.q.b=new Float32Array(N*8);this.N=N;this.on=1},
 draw(vp,eye){const t=performance.now()/1000;let w=0;const R=small?170:420,Q=this.q.b,cx=(x,y,z)=>{const W=vp[3]*x+vp[7]*y+vp[11]*z+vp[15],X=vp[0]*x+vp[4]*y+vp[8]*z+vp[12];return W>0&&Math.abs(X)<W*1.04+14};
  for(const k of this.k){for(const m of k.m)m.c=0;for(const c of k.c){const l=c.l,s=(c.s+l.v*t)%l.L,d=l.d;let i=c.i;if(d[i]>s)i=0;while(i<l.n-2&&d[i+1]<s)i++;c.i=i;const f=(s-d[i])/(d[i+1]-d[i]||1),a=i*3,p=l.p,x=p[a]+(p[a+3]-p[a])*f,y=p[a+1]+(p[a+4]-p[a+1])*f,z=p[a+2]+(p[a+5]-p[a+2])*f;if(!cx(x,y,z))continue;const D=Math.hypot(x-eye[0],y-eye[1]),m=k.m[D<R?0:1],b=m.b,j=m.c++*8;b[j]=x;b[j+1]=y;b[j+2]=z;b[j+3]=Math.atan2(p[a+4]-p[a+1],p[a+3]-p[a]);b[j+4]=c.c[0];b[j+5]=c.c[1];b[j+6]=c.c[2];b[j+7]=Math.round(c.len*100)+.98*Math.max(0,Math.min(1,s/18,(l.L-s)/18));if(D<900){for(let e=0;e<8;e++)Q[w+e]=b[j+e];w+=8}}
   for(const m of k.m)if(m.c){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,m.b.subarray(0,m.c*8),gl.DYNAMIC_DRAW)}}this.seen=w/8;if(w){gl.bindBuffer(gl.ARRAY_BUFFER,this.q.ib);gl.bufferData(gl.ARRAY_BUFFER,Q.subarray(0,w),gl.DYNAMIC_DRAW)}
  const T={day:{S:[5.6,5.26,4.7],Z:[.40,.50,.66],H:[.70,.79,.88],A:[.16,.17,.17],K:[1.25,0,.62,9500]},dusk:{S:[0,0,0],Z:[.13,.14,.27],H:[.60,.385,.40],A:[.075,.06,.07],K:[1.05,.55,.42,7800]},night:{S:[0,0,0],Z:[.050,.036,.026],H:[.046,.041,.050],A:[.022,.017,.013],K:[1.25,1,.30,7800]}},a=T[A.ha],b=T[A.hb],m=(q)=>a[q].map((v,i)=>v+(b[q][i]-v)*A.k),u=PQ.u;
  gl.uniform3f(u.uD,-.3716,-.6436,.6691);gl.uniform3fv(u.uS,m('S'));gl.uniform3fv(u.uZ,m('Z'));gl.uniform3fv(u.uH,m('H'));gl.uniform3fv(u.uA,m('A'));const K=m('K');gl.uniform4fv(u.uK,K);gl.uniformMatrix4fv(u.vp,false,vp);bind(19,gl.TEXTURE_2D,this.tO);gl.uniform1f(u.occ,1);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthRange(.999,1.);gl.depthMask(false);gl.bindVertexArray(this.q.o);for(const q of K[1]>.02?[1,2]:[1]){gl.uniform1f(u.blob,q);if(w)gl.drawArraysInstanced(gl.TRIANGLES,0,6,w/8)}gl.depthMask(true);gl.uniform1f(u.blob,0);for(const k of this.k)for(const m of k.m)if(m.c){gl.bindVertexArray(m.o);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,m.c)}gl.depthRange(0,1);gl.disable(gl.BLEND)}};
const hiBind=u=>{const a=HI[A.ha],b=HI[A.hb];bind(15,gl.TEXTURE_2D,a?a[0]:black);bind(16,gl.TEXTURE_2D,a?a[1]:black);bind(17,gl.TEXTURE_2D,b?b[0]:black);bind(18,gl.TEXTURE_2D,b?b[1]:black);gl.uniform2f(u.hk,a?1:0,b?1:0)};
const PG=prog(VS,COMMON+`centroid in vec3 P,N;in float cz;out vec4 o;uniform vec3 eye;uniform mediump sampler2DArray tP;uniform sampler2D tG;uniform vec2 gp,res;uniform vec4 pp[NP];uniform vec3 pa[NP],pb[NP];uniform ivec2 pr;uniform vec3 zl;
void main(){vec3 V=normalize(eye-P),n=normalize(N);if(dot(n,V)<0.)n=-n;vec3 c;
if(gp.y>.5&&abs(n.y)>.9&&abs(P.y-gp.x)<.2)c=textureLod(tG,gl_FragCoord.xy/res,0.).rgb;// large panes: the room itself, drawn again from behind the glass
else{vec3 r=reflect(-V,n);int i=pr.x;for(int j=pr.x;j<pr.y;j++)if(all(greaterThan(eye,pa[j]-.2))&&all(lessThan(eye,pb[j]+.2)))i=j;vec3 p=clamp(P,pa[i]+.01,pb[i]-.01),f=max((pa[i]-p)/r,(pb[i]-p)/r);c=textureLod(tP,vec3(oct(normalize(p+r*max(min(f.x,min(f.y,f.z)),0.)-pp[i].xyz)),float(i)),1.).rgb*zl;}
float k=.04+.96*pow(1.-max(dot(n,V),0.),5.);k*=.6;o=vec4(c*k,1.-(1.-k)*.955);}`,DEF);
const PX=prog(VS,`centroid in vec3 P,N;in float cz;centroid in vec3 K;uint id;out vec4 o;uniform sampler2D tX;uniform vec2 res;uniform vec4 mp;void main(){id=uint(K.x+.5);if(id!=18u||abs(dot(mp.xyz,P)+mp.w)>.004||abs(dot(normalize(N),mp.xyz))<.9)discard;o=vec4(texture(tX,gl_FragCoord.xy/res).rgb*vec3(.86,.885,.87),1);}`,DEF);
const setL=u=>{gl.uniform4fv(u.lp,M.lights.flatMap(l=>{const c=Math.cos(l.a/2);return[...l.p,(1-c)*Math.max(l.b,.05)]}));gl.uniform4fv(u.ld,M.lights.flatMap(l=>[...l.d,Math.cos(l.a/2)]));gl.uniform3fv(u.lc,M.lights.flatMap(l=>l.c.map((c,i)=>PK[l.z]?c*LAMP[i]*zlOf(l.z)[i]*l.e/(4*Math.PI*Math.PI)*LIVE:0)));gl.uniformMatrix4fv(u.lm,false,new Float32Array(M.lights.flatMap(l=>[...l.m])))};
const setP=u=>{if(u.zr)gl.uniform2iv(u.zr,ZN.flatMap(z=>PZ[z]));gl.uniform4fv(u.pp,PR.flatMap(p=>[p[0],p[1],p[2],p[9]||.7]));gl.uniform3fv(u.pa,PR.flatMap(p=>p.slice(3,6)));gl.uniform3fv(u.pb,PR.flatMap(p=>p.slice(6,9)))};
const LIVE=+(Q.get('spot')||1.5);
// the lamps of a room can be set by hand: colour and level. ZW is what was asked for, ZL what burns now
const ONE=[1,1,1],ZL={master:[...ONE],red:[...ONE]},ZW={master:[...ONE],red:[...ONE]},zlOf=z=>shutAll?ONE:ZL[z]||ONE;let zlOn=0;
const dimming=dt=>{let d=0;for(const z in ZL)for(let i=0;i<3;i++){const a=ZL[z][i],b=ZW[z][i];if(Math.abs(a-b)<.002){ZL[z][i]=b;continue}ZL[z][i]=Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*(1-Math.exp(-dt*5)));d=1}if(d||zlOn){gl.useProgram(PM.p);setL(PM.u)}zlOn=d};
const bind=(i,tg,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(tg,t)};
const mkP=()=>{const t=tex(gl.TEXTURE_2D_ARRAY,{min:gl.LINEAR_MIPMAP_LINEAR});gl.texStorage3D(gl.TEXTURE_2D_ARRAY,OM,gl.RGBA16F,OS,OS,NP);return t};
let tP=mkP();const black=tex(gl.TEXTURE_2D);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
for(const[p,s]of[[PM,{tA:0,tN:1,tL:2,tE:3,tR:4,tS:5,tP:6,tV:7,tSc:8,tSh:9,tLs:10,tV2:11,tD:13,tLd:14}],[PSky,{tV:7,tV2:11,hN:15,hS:16,hM:17,hT:18}],[PN,{tV:7,tV2:11,hN:15,hS:16,hM:17,hT:18}],[PQ,{tV:7,tV2:11,hN:15,hS:16,hM:17,hT:18,tO:19}],[PG,{tE:3,tP:6,tG:12,tV:7,tV2:11}],[PX,{tE:3,tX:12}]]){gl.useProgram(p.p);for(const k in s)if(p.u[k])gl.uniform1i(p.u[k],s[k]);if(p.u.pp)setP(p.u)}
gl.useProgram(PM.p);setL(PM.u);
const texs=()=>{bind(0,gl.TEXTURE_2D_ARRAY,tA);bind(1,gl.TEXTURE_2D_ARRAY,tN);bind(3,gl.TEXTURE_2D,tE);bind(5,gl.TEXTURE_2D_ARRAY,tS);bind(6,gl.TEXTURE_2D_ARRAY,tP);bind(7,gl.TEXTURE_2D,A.a);bind(11,gl.TEXTURE_2D,A.b);bind(8,gl.TEXTURE_2D_ARRAY,tSc);bind(9,gl.TEXTURE_2D_ARRAY,tSh);bind(13,gl.TEXTURE_2D,tDec)};
const inv=m=>{const a=m,o=new Float32Array(16),b00=a[0]*a[5]-a[1]*a[4],b01=a[0]*a[6]-a[2]*a[4],b02=a[0]*a[7]-a[3]*a[4],b03=a[1]*a[6]-a[2]*a[5],b04=a[1]*a[7]-a[3]*a[5],b05=a[2]*a[7]-a[3]*a[6],b06=a[8]*a[13]-a[9]*a[12],b07=a[8]*a[14]-a[10]*a[12],b08=a[8]*a[15]-a[11]*a[12],b09=a[9]*a[14]-a[10]*a[13],b10=a[9]*a[15]-a[11]*a[13],b11=a[10]*a[15]-a[11]*a[14],d=1/(b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
 o[0]=(a[5]*b11-a[6]*b10+a[7]*b09)*d;o[1]=(a[2]*b10-a[1]*b11-a[3]*b09)*d;o[2]=(a[13]*b05-a[14]*b04+a[15]*b03)*d;o[3]=(a[10]*b04-a[9]*b05-a[11]*b03)*d;o[4]=(a[6]*b08-a[4]*b11-a[7]*b07)*d;o[5]=(a[0]*b11-a[2]*b08+a[3]*b07)*d;o[6]=(a[14]*b02-a[12]*b05-a[15]*b01)*d;o[7]=(a[8]*b05-a[10]*b02+a[11]*b01)*d;o[8]=(a[4]*b10-a[5]*b08+a[7]*b06)*d;o[9]=(a[1]*b08-a[0]*b10-a[3]*b06)*d;o[10]=(a[12]*b04-a[13]*b02+a[15]*b00)*d;o[11]=(a[9]*b02-a[8]*b04-a[11]*b00)*d;o[12]=(a[5]*b07-a[4]*b09-a[6]*b06)*d;o[13]=(a[0]*b09-a[1]*b07+a[2]*b06)*d;o[14]=(a[13]*b01-a[12]*b03-a[14]*b00)*d;o[15]=(a[8]*b03-a[9]*b01+a[10]*b00)*d;return o};
let RIG=null,ad=1,adT=1;const FIN={floor:[.284,.294,.308,0],fly:[0,.1425],sofa:[.0076,.0074,.0073]};
const setX=(u,g)=>{gl.uniform1f(u.topz,g&&g.top||0);gl.uniform1f(u.botz,g&&g.bot||-99);gl.uniform1f(u.ink,g&&g.ink||0);gl.uniform1f(u.rvw,g&&g.draw!=null?g.draw:1);gl.uniform1f(u.xk,1/Math.max(.1,A.ex*ad));const z=g&&g.zones||[];gl.uniform1i(u.zn,z.length);if(z.length){gl.uniform4fv(u.zb,z.flatMap(q=>q.r));gl.uniform4fv(u.zc,z.flatMap(q=>q.c))}gl.uniform4fv(u.flr,FIN.floor);gl.uniform2fv(u.fly,FIN.fly);gl.uniform3fv(u.sof,FIN.sofa)};
const setA=u=>{gl.uniform1f(u.vk,A.k);gl.uniform2fv(u.sky,A.sky);if(u.skl)gl.uniform3fv(u.skl,A.l);if(u.led)gl.uniform1f(u.led,A.led)};
function scene(vp,eye,w,h,mode,o={}){const zs=o.doll?Object.keys(PK).filter(k=>k!=='doors'):seen(o.at||eye),u=PM.u;
 gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);gl.frontFace(o.flip?gl.CW:gl.CCW);texs();
 gl.useProgram(PM.p);bind(4,gl.TEXTURE_2D,mode?tR:black);gl.uniformMatrix4fv(u.vp,false,vp);gl.uniform3fv(u.eye,eye);gl.uniform1f(u.mode,mode);gl.uniform2f(u.res,w,h);gl.uniform1f(u.clipz,o.clip||-9);gl.uniform4fv(u.cp,o.cp||[0,0,0,1]);gl.uniform4f(u.dr,0,0,0,0);setA(u);setX(u,o.rig);
 for(const z of zs){const k=PK[z];gl.bindVertexArray(k.v);bind(2,gl.TEXTURE_2D,k.L);bind(10,gl.TEXTURE_2D,k.Ls);bind(14,gl.TEXTURE_2D,k.Ld||black);gl.uniform3fv(u.zl,zlOf(z));draw(o.cull?k.nofloor:k.opq)}
 gl.uniform3fv(u.zl,ONE);doorsDraw(u);gl.frontFace(gl.CCW);if(o.doll)return;
 const B=[...SOLID.flat(),...RECT.filter(q=>!zs.includes(q.z)).flatMap(({r})=>[r[0]+.1,r[1]+.12,r[2]-.1,r[3]-.12])];gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 for(const[p,far]of mode&&CARS.on?[[PN,0],[PQ,2],[PSky,1]]:[[PN,0],[PSky,1]]){gl.useProgram(p.p);setA(p.u);gl.uniform3fv(p.u.eye,eye);gl.uniform4fv(p.u.cp,o.cp||[0,0,0,1]);gl.uniform1i(p.u.nb,B.length/4);if(B.length)gl.uniform4fv(p.u.bx,B);
  hiBind(p.u);if(far===2)CARS.draw(vp,eye);else if(far){gl.depthMask(false);gl.bindVertexArray(empty);gl.uniformMatrix4fv(p.u.iv,false,inv(vp));gl.drawArrays(gl.TRIANGLES,0,3)}else{gl.depthRange(.999,1.);gl.uniformMatrix4fv(p.u.vp,false,vp);gl.bindVertexArray(NV.o);gl.drawArrays(gl.TRIANGLES,0,NV.n);gl.depthRange(0,1)}}
 if(!o.noglass){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(PG.p);bind(12,gl.TEXTURE_2D,o.gp?tG:black);setA(PG.u);gl.uniformMatrix4fv(PG.u.vp,false,vp);gl.uniform3fv(PG.u.eye,eye);gl.uniform4f(PG.u.dr,0,0,0,0);gl.uniform2f(PG.u.res,w,h);gl.uniform2f(PG.u.gp,o.gp||0,o.gp?1:0);for(const z of zs)if(PK[z].glass){gl.bindVertexArray(PK[z].v);gl.uniform2iv(PG.u.pr,PZ[z]);gl.uniform3fv(PG.u.zl,zlOf(z));draw(PK[z].glass)}gl.uniform2iv(PG.u.pr,PZ.main);gl.uniform3fv(PG.u.zl,ONE);if(zs.includes('main'))doorsDraw(PG.u,1);gl.disable(gl.BLEND)}gl.depthMask(true)}
// capture the probes twice, so reflections contain reflections
const FSQ=`out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0,1);}`;
let capture;{const CS=small?256:512,cube=gl.createTexture();gl.bindTexture(gl.TEXTURE_CUBE_MAP,cube);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,Math.log2(CS)+1,gl.RGBA16F,CS,CS);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,CS,CS);
 const PF=prog(FSQ,`uniform samplerCube c;uniform float a,mipn;in vec2 u;out vec4 o;const float PI=3.14159265;
vec3 unoct(vec2 u){u=u*2.-1.;vec3 d=vec3(u,1.-abs(u.x)-abs(u.y));float t=max(-d.z,0.);d.xy+=vec2(d.x>=0.?-t:t,d.y>=0.?-t:t);return normalize(d);}
void main(){vec3 n=unoct(u);if(a<.001){o=vec4(textureLod(c,n,0.).rgb,1);return;}vec3 t=normalize(cross(abs(n.z)<.9?vec3(0,0,1):vec3(1,0,0),n)),b=cross(n,t),s=vec3(0);float W=0.;
for(int i=0;i<96;i++){float x=fract(float(i)*.61803399),y=(float(i)+.5)/96.,ct=sqrt((1.-y)/(1.+(a*a-1.)*y)),st=sqrt(1.-ct*ct);vec3 h=t*(cos(6.2831853*x)*st)+b*(sin(6.2831853*x)*st)+n*ct,l=2.*dot(n,h)*h-n;float nl=dot(n,l);if(nl<=0.)continue;float q=ct*ct*(a*a-1.)+1.,pdf=a*a/(PI*q*q)*.25,lod=.5*log2(6.*${CS}.*${CS}./(4.*PI*96.*pdf))-.5;s+=min(textureLod(c,l,max(lod,0.)).rgb,vec3(25.))*nl;W+=nl;}o=vec4(s/W,1);}`);
 const dirs=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];
 capture=async(passes,Z,say,only,slow)=>{const L=only||Object.keys(PZ).filter(z=>PK[z]).flatMap(z=>Array.from({length:PZ[z][1]-PZ[z][0]},(_,i)=>PZ[z][0]+i));for(let pass=0;pass<passes;pass++){const nt=only?tP:mkP();for(const[ord,i]of L.entries()){const e=PR[i].slice(0,3);let keep=A;
   for(let f=0;f<6;f++){if(slow&&f)await new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));shutAll=1;keep=A;A=Z||keep;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,cube,0);scene(mul(persp(Math.PI/2,1,.03,3000),look(e,...dirs[f])),e,CS,CS,0);if(slow){A=keep;shutAll=0}}
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,null);bind(0,gl.TEXTURE_CUBE_MAP,cube);gl.generateMipmap(gl.TEXTURE_CUBE_MAP);gl.useProgram(PF.p);gl.uniform1i(PF.u.c,0);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);
   for(let m=0;m<OM;m++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,nt,m,i);gl.viewport(0,0,OS>>m,OS>>m);const r=m/(OM-1)/1.55;gl.uniform1f(PF.u.a,r*r);gl.drawArrays(gl.TRIANGLES,0,3)}
   bind(0,gl.TEXTURE_CUBE_MAP,null);A=keep;shutAll=0;say&&say((pass*L.length+ord+1)/(passes*L.length));await new Promise(r=>say?setTimeout(r):requestAnimationFrame(()=>setTimeout(r)))}
  if(pass==passes-1)return nt;if(!only){gl.deleteTexture(tP);tP=nt}}}}
stage('light');const PC={};tP=PC[hour]=await capture(2,A,k=>$('#bar i').style.width=90+k*10+'%');await capture(4,A,null,[7]);   // the oval of steel throws its own light around many times
// change the hour: get everything ready first, then let the light move over in one breath
let turn=null,busy=0,want=null;const smooth=x=>x*x*(3-2*x),mixv=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),mark=(h=hour)=>document.querySelectorAll('#hour button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===h));
const settle=()=>{busy=0;const w=want;want=null;if(w&&w!==hour)setHour(w)};
// the reflections in the steel were taken with one film running: take them again when the other one comes on
let side=0;setInterval(()=>{const n=film.duration;if(!(n>40)||document.hidden||busy||turn||!PZ.main)return;const s=+(film.currentTime%n>n/2);if(s===side||fw&&!tF)return;side=s;busy=1;for(const h in PC)if(h!==hour){gl.deleteTexture(PC[h]);delete PC[h]}
 let L=Array.from({length:PZ.main[1]-PZ.main[0]},(_,i)=>PZ.main[0]+i).sort((a,b)=>Math.hypot(PR[a][0]-S.x,PR[a][1]-S.y)-Math.hypot(PR[b][0]-S.x,PR[b][1]-S.y));L=L.slice(0,small?3:avg>24?0:avg>18?3:9);capture(1,A,null,L,1).catch(e=>console.error(e)).then(settle)},300);
async function setHour(h,fast){if(!HOURS[h])return;if(busy){want=h;mark(h);return}if(h===hour)return;busy=1;const was=hour;hour=h;mark();try{await viewTex(h);if(HI.on)await hiTex(h).catch(e=>console.warn('view',e));const Z=now(h);if(!PC[h])PC[h]=await capture(1,Z);if(fast){A=Z;tP=PC[h];settle()}else turn={t:0,h,from:A,to:Z}}catch(e){hour=was;mark();settle();console.error(e)}}
function turning(dt){if(!turn)return;turn.t=Math.min(1,turn.t+dt/1.8);const k=smooth(turn.t),{from:f,to:z}=turn,le=(a,b)=>Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*k);A={ha:f.ha,hb:z.ha,a:f.a,b:z.a,k,sky:[f.sky[0],z.sky[0]],l:f.l.map((v,i)=>le(v,z.l[i])),ex:le(f.ex,z.ex),led:le(f.led,z.led)};if(k>.5)tP=PC[turn.h];if(turn.t>=1){A=z;turn=null;for(const h in VT)if(h!==hour){gl.deleteTexture(VT[h]);delete VT[h];if(HI[h]){HI[h].forEach(t=>gl.deleteTexture(t));delete HI[h]}}if(small){for(const h in PC)if(h!==hour){gl.deleteTexture(PC[h]);delete PC[h]}}settle()}}
$('#hour').innerHTML=Object.entries(HOURS).map(([k,v])=>`<button data-h="${k}">${v.ko}</button>`).join('');$('#hour').addEventListener('click',e=>{const b=e.target.closest('button');if(b){setHour(b.dataset.h);b.blur()}});addEventListener('keydown',e=>{const i=['Digit1','Digit2','Digit3'].indexOf(e.code);if(i>=0)setHour(Object.keys(HOURS)[i])});mark();
// ------------------------------------------------------------------ frame buffers
let W=0,H=0,fbM,fbC,tC,rbs=[],tR=black,fbR,rbR,bl=[],RW,RH,tG=black,fbG;
function sizeTo(w,h){if(w==W&&h==H)return;W=w;H=h;[tC,...bl.map(b=>b.t)].forEach(t=>t&&gl.deleteTexture(t));if(tR!==black){gl.deleteTexture(tR);gl.deleteTexture(tG)}rbs.forEach(r=>gl.deleteRenderbuffer(r));[fbM,fbC,fbR,fbG,...bl.map(b=>b.f)].forEach(f=>f&&gl.deleteFramebuffer(f));
 const ns=Math.min(small?(lite?0:2):4,gl.getParameter(gl.MAX_SAMPLES)),R=(fmt,s,a,b)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,a,b);rbs.push(r);return r};rbs=[];
 fbM=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbM);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,R(gl.RGBA16F,ns,w,h));gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,R(gl.DEPTH_COMPONENT24,ns,w,h));
 const T=(a,b,mip)=>{const t=tex(gl.TEXTURE_2D,mip?{min:gl.LINEAR_MIPMAP_LINEAR}:{});gl.texStorage2D(gl.TEXTURE_2D,mip?7:1,gl.RGBA16F,a,b);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w:a,h:b}};
 let c=T(w,h);tC=c.t;fbC=c.f;RW=Math.max(64,w>>1);RH=Math.max(64,h>>1);c=T(RW,RH,1);tR=c.t;fbR=c.f;gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,R(gl.DEPTH_COMPONENT24,0,RW,RH));c=T(RW,RH);tG=c.t;fbG=c.f;gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,R(gl.DEPTH_COMPONENT24,0,RW,RH));
 bl=[];for(let i=1;i<=6;i++)bl.push(T(Math.max(2,w>>i),Math.max(2,h>>i)))}
const PD=prog(FSQ,`uniform sampler2D t;in vec2 u;out vec4 o;void main(){vec2 p=1./vec2(textureSize(t,0));vec3 s=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=min(texture(t,u+vec2(x,y)*p*1.2).rgb,vec3(20.))*float((2-abs(x))*(2-abs(y)));o=vec4(s/16.,1);}`);
const PT=prog(FSQ,`uniform sampler2D t,b;uniform float ex,tm;uniform vec3 wb;in vec2 u;out vec4 o;
vec3 agx(vec3 c){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);c=A*c;c=clamp(log2(max(c,1e-10)),-12.47393,4.026069);c=(c+12.47393)/16.5;vec3 x=c*c,y=x*x;return 15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;}
vec3 agxo(vec3 c){const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);return B*c;}
void main(){vec2 p=1./vec2(textureSize(t,0));vec3 c=texture(t,u).rgb;vec3 m=(texture(t,u+vec2(p.x,0)).rgb+texture(t,u-vec2(p.x,0)).rgb+texture(t,u+vec2(0,p.y)).rgb+texture(t,u-vec2(0,p.y)).rgb)*.25;c=max(c+clamp((c-m)*.35,-.25*c,.25*c+.02),0.);
c=mix(c,texture(b,u).rgb,.055);vec2 q=u-.5;c*=1.-dot(q,q)*.42;c=agx(c*wb*ex);float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.16));c=mix(vec3(pow(max(l,0.),1.16)),c,1.16);c=agxo(c);
float g=fract(52.9829189*fract(dot(gl_FragCoord.xy+tm,vec2(.06711056,.00583715))))-.5;o=vec4(c+g*.012,1);}`);
const PU=prog(FSQ,`uniform sampler2D t;in vec2 u;out vec4 o;void main(){vec2 p=1./vec2(textureSize(t,0));vec3 s=texture(t,u).rgb*4.;for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)s+=texture(t,u+vec2(x,y)*p).rgb*2.;for(int i=-1;i<=1;i+=2)s+=texture(t,u+vec2(i*2,0)*p).rgb+texture(t,u+vec2(0,i*2)*p).rgb;o=vec4(s/16.,.5);}`);
// ------------------------------------------------------------------ walking
const G=M.grid,cell=(x,y)=>{const i=Math.floor((x-G.x)/G.c),j=Math.floor((y-G.y)/G.c);return i>=0&&j>=0&&i<G.w&&j<G.h?grid[j*G.w+i]:0};
const leafDist=(d,x,y)=>{const[hx,hy,ex,ey]=ends(d),vx=ex-hx,vy=ey-hy,k=Math.max(0,Math.min(1,((x-hx)*vx+(y-hy)*vy)/(vx*vx+vy*vy)));return Math.hypot(x-hx-vx*k,y-hy-vy*k)};
const free=(x,y)=>{if(!cell(x,y))return false;for(const d of DOOR){if(!d.slide&&Math.abs(d.cx-x)>1.4||Math.abs(d.cy-y)>1.4)continue;const q=leafDist(d,x,y);if(q<.2&&q<leafDist(d,S.x,S.y)-1e-5)return false}return true};
const S={x:-1,y:3.4,yaw:-.25,pitch:-.03,vx:0,vy:0,ty:-.25,tp:-.03,eye:F+1.6};let fl=0;
const V0=Q.get('v')||(small&&mem.getItem('at'));if(small)mem.removeItem('at');if(V0){const a=V0.split(',').map(Number);S.x=a[0];S.y=a[1];S.yaw=S.ty=a[2]*Math.PI/180;S.pitch=S.tp=(a[3]||0)*Math.PI/180}
const key={},K={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'L',ArrowRight:'R',ShiftLeft:'s',ShiftRight:'s'};
const act=()=>{$('#help').classList.add('off')};
addEventListener('keydown',e=>{const k=K[e.code];if(k){key[k]=1;e.preventDefault();act()}});addEventListener('keyup',e=>{const k=K[e.code];if(k)key[k]=0});addEventListener('blur',()=>{for(const k in key)key[k]=0});
let pid=null,px,py;cv.addEventListener('pointerdown',e=>{pid=e.pointerId;px=e.clientX;py=e.clientY;cv.setPointerCapture(pid)});cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const k=.0032*(small?1.5:1);S.ty+=(e.clientX-px)*k;S.tp=Math.max(-1.2,Math.min(1.2,S.tp+(e.clientY-py)*k));px=e.clientX;py=e.clientY});const up=e=>{if(e.pointerId===pid)pid=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
let jx=0,jy=0;const st=$('#stick'),kn=$('#stick i');st.addEventListener('pointerdown',e=>{st.setPointerCapture(e.pointerId);jm(e);act()});const jm=e=>{const b=st.getBoundingClientRect();let x=(e.clientX-b.left-56)/42,y=(e.clientY-b.top-56)/42;const l=Math.max(1,Math.hypot(x,y));jx=x/l;jy=-y/l;kn.style.transform=`translate(${jx*36}px,${-jy*36}px)`};st.addEventListener('pointermove',e=>{if(e.buttons||e.pressure)jm(e)});['pointerup','pointercancel'].forEach(n=>st.addEventListener(n,()=>{jx=jy=0;kn.style.transform=''}));
$('#help').textContent=small?'Swipe to look, use the circle to walk. Doors open when you walk up to them or tap them.':'Walk with W A S D, drag to look, hold Shift to go faster. Doors open when you walk up to them or click them. Press 1, 2 or 3 to change the time of day.';
function step(dt){if(key.L)S.ty+=1.5*dt;if(key.R)S.ty-=1.5*dt;const q=1-Math.exp(-dt*16);S.yaw+=(S.ty-S.yaw)*q;S.pitch+=(S.tp-S.pitch)*q;
 let f=(key.f?1:0)-(key.b?1:0)+jy,r=(key.r?1:0)-(key.l?1:0)+jx;const l=Math.max(1,Math.hypot(f,r)),sp=key.s?2.6:1.35;f*=sp/l;r*=sp/l;const c=Math.cos(S.yaw),s=Math.sin(S.yaw),k=1-Math.exp(-dt*7);S.vx+=(c*f+s*r-S.vx)*k;S.vy+=(s*f-c*r-S.vy)*k;
 const n=Math.max(1,Math.ceil(Math.hypot(S.vx,S.vy)*dt/.03));for(let i=0;i<n;i++){const dx=S.vx*dt/n,dy=S.vy*dt/n;if(free(S.x+dx,S.y+dy)){S.x+=dx;S.y+=dy;continue}
  let ok=0;const L=Math.hypot(dx,dy);if(L<1e-6)break;for(const a of[.4,-.4,.8,-.8,1.2,-1.2,1.5,-1.5]){const ca=Math.cos(a),sa=Math.sin(a),k2=ca,x=(dx*ca-dy*sa)*k2,y=(dx*sa+dy*ca)*k2;if(free(S.x+x,S.y+y)){S.x+=x;S.y+=y;ok=1;break}}if(!ok){S.vx*=.5;S.vy*=.5;break}}
 const c0=cell(S.x,S.y);if(c0)fl+=((c0-1)/100-fl)*(1-Math.exp(-dt*9));S.eye=F+1.6+fl}
// ------------------------------------------------------------------ doors open when you walk up to them, or when you click them
const setDoor=(d,o,held)=>{if(o&&!PK[d.zone]){first(d.zone);d.wait=held?2:1;return}for(const q of DOOR)if(q.g===d.g){q.want=o;q.held=held}
 if(o&&d.slide){const three=d.n.endsWith('3');for(const q of DOOR)if(q.slide&&q!==d&&q.want&&q.n.slice(0,3)===d.n.slice(0,3)&&(three||q.n.endsWith('3'))){q.want=0;q.held=0;q.shut=1}}};   // the third leaf shares its place with the other two when they are open
// steered with a thumb nobody stands square to a door: those doors open more willingly, and one button opens the door ahead
let hand=small;const ahead=()=>{const c=Math.cos(S.yaw),s=Math.sin(S.yaw);let b=null,m=9;for(const d of DOOR){const x=d.slide?Math.max(d.leaf[0]+.3,Math.min(d.leaf[2]-.3,S.x)):d.cx,dx=x-S.x,dy=d.cy-S.y,L=Math.hypot(dx,dy);if(L>(d.t>.5?3:2.4)||L>.9&&(dx*c+dy*s)/L<.45)continue;const q=L-(d.slide?0:.3);if(q<m){m=q;b=d}}return b},knock=()=>toggle(ahead());
function doors(dt){const fx=Math.cos(S.yaw),fy=Math.sin(S.yaw);for(const d of DOOR){if(d.wait&&PK[d.zone]){const w=d.wait;d.wait=0;setDoor(d,1,w===2)}
  const m=DOOR.filter(q=>q.g===d.g),cx=m.reduce((a,q)=>a+q.cx,0)/m.length,cy=m.reduce((a,q)=>a+q.cy,0)/m.length,dx=d.slide?Math.max(d.leaf[0]+.3,Math.min(d.leaf[2]-.3,S.x))-S.x:cx-S.x,dy=cy-S.y,L=Math.hypot(dx,dy),n=d.wide?Math.sign(dy)*fy:Math.sign(dx)*fx,lat=d.wide?Math.abs(dx):Math.abs(dy);
  if(!d.want&&!d.wait&&!d.shut&&L<(d.slide?(hand?1.05:.8):(hand?1.75:1.55))&&n>(d.slide?(hand?.6:.85):(hand?.5:.72))&&lat<(hand?1:.75))setDoor(d,1,0);if(L>(d.slide?1:2))d.shut=0;if(d.want&&!d.held&&L>2.7)setDoor(d,0,0);
  if(d.t!==d.want){const T=d.slide?1.1+Math.abs(d.slide)*.27:0;d.t=d.want>d.t?Math.min(1,d.t+dt/(T||1.15)):Math.max(0,d.t-dt/(T||1.35));const end=d.t===d.want;if(!d.slide&&(!small||end))M.lights.forEach((l,i)=>{if(PK[l.z]&&near(l,d))shade(i)})}}}
let ray;
// a click on an LED wall jumps to the other film, on the same beat
const onLed=()=>{const e=[S.x,S.y,S.eye],sub=(a,b)=>a.map((v,i)=>v-b[i]),X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return zoneAt(S.x,S.y)==='main'&&LEDT.some(([a,b,c])=>{const p=sub(b,a),q=sub(c,a),h=X(ray,q),d=dot(p,h);if(Math.abs(d)<1e-7)return 0;const s=sub(e,a),u=dot(s,h)/d,g=X(s,p),v=dot(ray,g)/d,k=dot(q,g)/d;return u>=0&&v>=0&&u+v<=1&&k>.1&&k<16})};
const flip=()=>{const n=film.duration;if(n>40)film.currentTime=(film.currentTime+n/2)%n;roll();act()};
const aim=(cx,cy)=>{const b=cv.getBoundingClientRect(),as=b.width/b.height,ty=Math.tan((as>1?2*Math.atan(Math.tan(.70)/Math.min(as,1.9)):1.15)/2),u=((cx-b.left)/b.width*2-1)*ty*as,v=(1-(cy-b.top)/b.height*2)*ty,cp=Math.cos(S.pitch),sp=Math.sin(S.pitch),c=Math.cos(S.yaw),s=Math.sin(S.yaw),r=[c*cp+s*u-c*sp*v,s*cp-c*u-s*sp*v,sp+cp*v];ray=r;let best=null,bt=5;
 for(const d of DOOR){const[hx,hy,ex,ey]=ends(d),vx=ex-hx,vy=ey-hy,q=r[0]*vy-r[1]*vx;if(Math.abs(q)<1e-6)continue;const X=hx-S.x,Y=hy-S.y,t=(X*vy-Y*vx)/q,m=(X*r[1]-Y*r[0])/q,z=S.eye+r[2]*t;if(t>.1&&t<bt&&m>=-.03&&m<=1.03&&z>F&&z<5.25){const n=Math.ceil(t/.1);let ok=1;for(let i=1;i<n-4;i++)if(!cell(S.x+r[0]*t*i/n,S.y+r[1]*t*i/n)){ok=0;break}if(ok){best=d;bt=t}}}return best};
if(small){const b=document.createElement('button');b.id='knock';b.style.cssText='position:fixed;right:22px;bottom:128px;min-height:52px;padding:0 20px;background:#e6e9eb;color:#0b0c0d;border:0;font:600 17px "Mona Sans",system-ui,sans-serif;display:none;z-index:4;touch-action:manipulation';b.onclick=e=>{e.stopPropagation();knock()};document.body.append(b);setInterval(()=>{const d=!RIG&&!document.body.classList.contains('stage')&&window.WALK&&!WALK.hold?ahead():null;b.style.display=d?'block':'none';if(d)b.textContent=d.wait?'Opening':d.want?'Close door':'Open door'},250)}
const toggle=d=>{if(!d)return;const o=d.want?0:1;setDoor(d,o,o);if(!o)DOOR.forEach(q=>{if(q.g===d.g)q.shut=1});act()};
let dn=null;cv.addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY,performance.now()]});cv.addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<(small?16:7)&&performance.now()-dn[2]<(small?650:450)){const d=aim(e.clientX,e.clientY);if(d)toggle(d);else if(onLed())flip()}dn=null});
cv.addEventListener('pointermove',e=>{if(!dn&&!small)cv.style.cursor=aim(e.clientX,e.clientY)?'pointer':''});
addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat){const b=cv.getBoundingClientRect();toggle(aim(b.left+b.width/2,b.top+b.height/2))}});
// ------------------------------------------------------------------ the other rooms arrive one by one while you are already walking
let line=[...ROOMS].sort((a,b)=>{const q=z=>{const d=DOOR.find(d=>d.zone===z);return Math.hypot(d.cx-S.x,d.cy-S.y)};return q(a)-q(b)});const first=z=>{const i=line.indexOf(z);if(i>0){line.splice(i,1);line.unshift(z)}};const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function room(z){const[a,b]=await Promise.all(['bin','lm'].map(async k=>{const r=await fetch(`${DIR}${z}.${k}.gz`);if(!r.ok)throw z;return gz(r)}));while(busy)await wait(120);busy=1;try{
  pkg(z,a);lmt(z,b);M.lights.forEach((l,i)=>{if(l.z===z)shade(i)});gl.useProgram(PM.p);setL(PM.u);
  for(const h in PC)if(h!==hour){gl.deleteTexture(PC[h]);delete PC[h]}await capture(z==='wc1'?6:z==='master'?5:2,A,null,Array.from({length:PZ[z][1]-PZ[z][0]},(_,i)=>PZ[z][0]+i))}finally{settle()}}
// a phone holds at most two rooms: the nearest ones. The others are let go once their door is shut
const roomDist=z=>zoneAt(S.x,S.y)===z?0:Math.min(...DOOR.filter(d=>d.zone===z).map(d=>Math.hypot(d.cx-S.x,d.cy-S.y)));
function letGo(z){const k=PK[z];delete PK[z];gl.deleteVertexArray(k.v);k.B.forEach(b=>gl.deleteBuffer(b));gl.deleteTexture(k.L);gl.deleteTexture(k.Ls);if(k.Ld)gl.deleteTexture(k.Ld);gl.useProgram(PM.p);setL(PM.u)}
async function near2(){window.WALK.ready=1;const bad={};for(;;){await wait(250);if(document.hidden||busy||turn)continue;const wants=DOOR.filter(d=>d.wait&&!PK[d.zone]).map(d=>d.zone),q=[...ROOMS].filter(z=>!bad[z]||bad[z]<3).sort((a,b)=>roomDist(a)-roomDist(b)),z=wants[0]||q.find((z,i)=>i<2&&!PK[z]&&roomDist(z)<4.5);if(!z)continue;
 const have=ROOMS.filter(k=>PK[k]&&k!==zoneAt(S.x,S.y)&&!DOOR.some(d=>d.zone===k&&(d.t>.001||d.want))).sort((a,b)=>roomDist(b)-roomDist(a));while(ROOMS.filter(k=>PK[k]).length>1&&have.length)letGo(have.shift());
 try{await room(z)}catch(e){bad[z]=(bad[z]||0)+1;console.error('room',z,e);DOOR.forEach(d=>{if(d.zone===z)d.wait=0})}}}
async function rooms(){if(small)return near2();while(line.length){const z=line.shift();try{await room(z)}catch(e){console.error('room',z,e);DOOR.forEach(d=>{if(d.zone===z)d.wait=0})}await wait(30)}window.WALK.ready=1}
// the cut through the walls when the model is opened from above: one drawing (walk_section.py), laid at the height of the cut
let tK=null;const PK_=prog(`uniform mat4 vp;uniform float z;out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*.5;u=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:0.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:0.);gl_Position=vp*vec4(-15.2+31.2*u.x,-7.+14.6*u.y,z,1.);}`,`uniform sampler2D k;uniform vec4 c;uniform float rv;in vec2 u;out vec4 o;void main(){float a=texture(k,vec2(u.x,1.-u.y)).r;float w=u.x-rv*1.5+.15*(1.-u.y);a*=smoothstep(.0,-.05,w);if(a<.02)discard;o=vec4(c.rgb,a*c.a);}`);
if(Q.has('stage'))fetch(DIR+'cut.png').then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none'})).then(b=>{const k=tex(gl.TEXTURE_2D,{min:gl.LINEAR_MIPMAP_LINEAR});gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);if(AF)gl.texParameterf(gl.TEXTURE_2D,AF.TEXTURE_MAX_ANISOTROPY_EXT,8);tK=k}).catch(e=>console.warn('cut',e));
const capDraw=(vp,g)=>{if(!tK||!g.top)return;const q=1/Math.max(.1,A.ex*ad),i=g.ink||0,c=[.50,.48,.45].map(v=>(v+(1.25-v)*i)*q);gl.useProgram(PK_.p);gl.uniformMatrix4fv(PK_.u.vp,false,vp);gl.uniform1f(PK_.u.z,g.top+.002);gl.uniform1f(PK_.u.rv,g.draw??1);gl.uniform4f(PK_.u.c,...c,g.cap??1);gl.uniform1i(PK_.u.k,0);bind(0,gl.TEXTURE_2D,tK);gl.bindVertexArray(empty);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,6);gl.disable(gl.BLEND)};
// ------------------------------------------------------------------ mirrors: each one shows its room, drawn a second time from behind the glass
const MIR=[['gym',[1,0,0],8.5,[-6.215,-2.895,.99,3.39]],['gym',[0,-1,0],-2.905,[8.5,12.1,.99,3.39]],['gym',[0,1,0],-6.212,[8.5,12.72,.99,3.39]],['gym',[-1,0,0],12.722,[-6.215,-2.895,.99,3.39]],['wc1',[0,1,0],-2.85,[-13.19,-12.8,2.47,3.41]],['guest',[0,-1,0],-1.529,[-9.13,-8.74,2.07,3.01]],['master',[0,-1,0],-1.531,[9.86,10.25,2.07,3.01]]];
let fbX,fbXm,tX,xw=0,xh=0,rX=[];
function mirrors(vp,e,w,h){const zs=seen(e);let n=0;for(const[z,N,c,q]of MIR){if(!zs.includes(z)||!PK[z].ranges.some(r=>r.k==='mirror'))continue;const ax=N[0]?0:1,sg=N[ax],D=-sg*c,dist=sg*e[ax]+D;if(dist<.02||dist>9)continue;
  let out=[0,0,0,0,0];for(const a of[q[0],q[1]])for(const b of[q[2],q[3]]){const p=ax?[a,c,b]:[c,a,b],X=vp[0]*p[0]+vp[4]*p[1]+vp[8]*p[2]+vp[12],Y=vp[1]*p[0]+vp[5]*p[1]+vp[9]*p[2]+vp[13],Wc=vp[3]*p[0]+vp[7]*p[1]+vp[11]*p[2]+vp[15];if(X<-Wc)out[0]++;if(X>Wc)out[1]++;if(Y<-Wc)out[2]++;if(Y>Wc)out[3]++;if(Wc<0)out[4]++}if(out.includes(4))continue;
  const mw=small?w>>1:w,mh=small?h>>1:h;if(xw!==mw||xh!==mh){xw=mw;xh=mh;if(tX){gl.deleteTexture(tX);gl.deleteFramebuffer(fbX);gl.deleteFramebuffer(fbXm);rX.forEach(r=>gl.deleteRenderbuffer(r))}tX=tex(gl.TEXTURE_2D);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,mw,mh);fbX=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbX);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tX,0);
   const ns=small?0:Math.min(4,gl.getParameter(gl.MAX_SAMPLES));fbXm=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbXm);rX=[[gl.RGBA16F,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]].map(([f,a])=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ns,f,mw,mh);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r);return r})}
  const m=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);m[ax*5]=-1;m[12+ax]=2*c;const me=[...e];me[ax]=2*c-e[ax];gl.bindFramebuffer(gl.FRAMEBUFFER,fbXm);scene(mul(vp,m),me,mw,mh,0,{cp:[...N,D-.003],flip:1,at:e});
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbXm);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbX);gl.blitFramebuffer(0,0,mw,mh,0,0,mw,mh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbM);gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.useProgram(PX.p);bind(12,gl.TEXTURE_2D,tX);gl.uniformMatrix4fv(PX.u.vp,false,vp);gl.uniform4f(PX.u.dr,0,0,0,0);if(PX.u.clipz)gl.uniform1f(PX.u.clipz,-9);gl.uniform2f(PX.u.res,w,h);gl.uniform4f(PX.u.mp,...N,D);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-8);gl.bindVertexArray(PK[z].v);draw(PK[z].ranges.find(r=>r.k==='mirror'));gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);if(++n>=3)break}return n}
// ------------------------------------------------------------------ frame
const GN=4.26,GS=-4.62;let scale=+(Q.get('scale')||1),last=0,avg=16,cnt=0,fc=0;const EX=+(Q.get('ex')||0);
let pb=null,mT=0;const lumOf=(p,n)=>{let a=0,w=0;for(let i=0;i<n;i++){const l=.2126*p[i*4]+.7152*p[i*4+1]+.0722*p[i*4+2];a+=Math.log(Math.min(l,4)+2e-4);w++}return Math.exp(a/w)};
const DIM=+(Q.get('dim')||.86),KEY={day:.075,dusk:.030,night:.026};let lum=0,WB=null;   // the eye adapts: rooms with lamps only are read almost neutral, the rest stays warm
const goal=()=>Math.max(.85,Math.min(3.2,Math.pow(KEY[hour]/Math.max(lum,1e-5),.55)))*DIM*mood();const ZX={music:.6,booth:.6,guest:.55,red:.44},mood=()=>{const z=zoneAt(S.x,S.y),l=ZL[z];return(ZX[z]||1)*(l?Math.pow(l[0]*.3+l[1]*.59+l[2]*.11,.42):1)};
function meter(now){const b=bl[bl.length-1],n=b.w*b.h;if(now){const p=new Float32Array(n*4);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.readPixels(0,0,b.w,b.h,gl.RGBA,gl.FLOAT,p);lum=lumOf(p,n);ad=adT=goal();return}
 if(pb){if(gl.clientWaitSync(pb.s,0,0)===gl.TIMEOUT_EXPIRED)return;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pb.b);const p=new Float32Array(pb.n*4);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,p);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteBuffer(pb.b);gl.deleteSync(pb.s);lum=lumOf(p,pb.n);adT=goal();pb=null;return}
 if(++mT<12)return;mT=0;const q=gl.createBuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,q);gl.bufferData(gl.PIXEL_PACK_BUFFER,n*16,gl.STREAM_READ);gl.readPixels(0,0,b.w,b.h,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);pb={b:q,n,s:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)};gl.flush()}
function render(){const dpr=Math.min(devicePixelRatio||1,small?[1.6,1.25,1][lite]:2),w=Math.max(64,Math.round(cv.clientWidth*dpr*scale)),h=Math.max(64,Math.round(cv.clientHeight*dpr*scale));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}sizeTo(w,h);
 const e=[S.x,S.y,S.eye],cp=Math.cos(S.pitch),f=[Math.cos(S.yaw)*cp,Math.sin(S.yaw)*cp,Math.sin(S.pitch)],as=w/h,fy=RIG&&RIG.vf?RIG.vf:as>1?2*Math.atan(Math.tan(.70)/Math.min(as,1.9)):1.15,P=persp(fy,as,.05,3000);let vp=mul(P,look(e,f,[0,0,1]));
 if(RIG){if(RIG.fov){const q=persp(RIG.fov,as,RIG.near||.05,RIG.near>1?RIG.near*40:3000);q[8]=-(RIG.sx||0);q[9]=-(RIG.sy||0);vp=mul(q,look(e,f,RIG.up||[0,0,1]))}}const doll=RIG&&RIG.doll;if(RIG&&!doll&&RIG.sh&&!RIG.fov){const q=persp(fy,as,.05,3000);q[9]=-RIG.sh;vp=mul(q,look(e,f,[0,0,1]))}
 if(!doll){const mir=new Float32Array([1,0,0,0,0,1,0,0,0,0,-1,0,0,0,2*F,1]);gl.bindFramebuffer(gl.FRAMEBUFFER,fbR);scene(mul(vp,mir),[e[0],e[1],2*F-e[2]],RW,RH,0,{clip:F+.004,cull:1,flip:1,at:e});bind(4,gl.TEXTURE_2D,tR);gl.generateMipmap(gl.TEXTURE_2D);
 // the big panes mirror the real room: same lamps, same places, same film
 let gp=0;if(seen(e).includes('main')){const c=e[1]<-1.2?GS:GN,s=Math.sign(e[1]-c)||1,hf=Math.atan(Math.tan(fy/2)*as);if(-s*f[1]>-Math.sin(hf+.02)){gp=c;gl.bindFramebuffer(gl.FRAMEBUFFER,fbG);scene(mul(vp,new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,2*c,0,1])),[e[0],2*c-e[1],e[2]],RW,RH,0,{cp:[0,s,0,-s*c],flip:1,at:e,noglass:1})}}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbM);scene(vp,e,w,h,1,{gp,rig:RIG});mirrors(vp,e,w,h)}else{gl.bindFramebuffer(gl.FRAMEBUFFER,fbM);const b=RIG.bg||[.0042,.0048,.0053],q=1/Math.max(.1,A.ex*ad);gl.clearColor(b[0]*q,b[1]*q,b[2]*q,1);scene(vp,e,w,h,0,{doll:1,rig:RIG});capDraw(vp,RIG);gl.clearColor(0,0,0,1)}window.WALK&&(WALK.vp=vp);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbM);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fbC);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(empty);let src=tC;gl.useProgram(PD.p);gl.uniform1i(PD.u.t,0);for(const b of bl){gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(0,gl.TEXTURE_2D,src);gl.drawArrays(gl.TRIANGLES,0,3);src=b.t}
 gl.useProgram(PU.p);gl.uniform1i(PU.u.t,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(let i=bl.length-1;i>0;i--){const b=bl[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);bind(0,gl.TEXTURE_2D,bl[i].t);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.useProgram(PT.p);gl.uniform1i(PT.u.t,0);gl.uniform1i(PT.u.b,1);gl.uniform1f(PT.u.ex,EX||A.ex*ad);{const g=/music|booth/.test(zoneAt(S.x,S.y))?[.80,1,1.46]:[.96,1,1.09];WB=WB?WB.map((v,i)=>v+(g[i]-v)*.05):g}gl.uniform3fv(PT.u.wb,WB);gl.uniform1f(PT.u.tm,fc%64);bind(0,gl.TEXTURE_2D,tC);bind(1,gl.TEXTURE_2D,bl[0].t);gl.drawArrays(gl.TRIANGLES,0,3);fc++}
function loop(t){const dt=Math.min(.05,(t-last)/1000||.016);const real=Math.min(.4,(t-last)/1000||.016);last=t;if(WALK.hold){requestAnimationFrame(loop);return}WALK.tick&&WALK.tick(dt,t);if(!RIG){step(dt)}if(!RIG||RIG.doors)doors(dt);turning(real);reel();dimming(dt);render();if(RIG&&RIG.ad){adT=RIG.ad;ad+=(adT-ad)*(1-Math.exp(-dt*3))}else{meter();ad+=(adT-ad)*(1-Math.exp(-dt*2.2))}WALK.after&&WALK.after();if(!document.hidden&&!Q.get('scale')){avg+=(dt*1000-avg)*.05;if(++cnt>90){if(avg>24&&scale>.5){scale=Math.max(.5,scale*.85);cnt=0}else if(avg<13&&scale<1){scale=Math.min(1,scale*1.08);cnt=30}}}requestAnimationFrame(loop)}
window.WALK={small,ZL,ZW,dimming,knock,joy(x,y){jx=x;jy=y;hand=true},look(x,y){S.ty+=x*.0032;S.tp=Math.max(-1.2,Math.min(1.2,S.tp+y*.0032))},reset(){S.vx=S.vy=0;for(const k in key)key[k]=0},FIN,set rig(v){RIG=v},get rig(){return RIG},setDoor,HI,CARS,hiTex,meter,get lum(){return[lum,ad]},S,DOOR,PK,toggle,doors,cell,zoneAt,gl,get film(){return film},reel,setHour,get hour(){return hour},get busy(){return busy},step,render,free,time(n=20){const p=new Uint8Array(4),t=performance.now();for(let i=0;i<n;i++){render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p)}return{ms:(performance.now()-t)/n,w:cv.width,h:cv.height,err:gl.getError()}}};
const z0=zoneAt(S.x,S.y);if(z0!=='main'){line=line.filter(z=>z!==z0);await room(z0)}{const c=cell(S.x,S.y);fl=c?(c-1)/100:0;S.eye=F+1.6+fl}render();meter(1);render();$('#load').classList.add('off');requestAnimationFrame(loop);stage('walk');rooms();if(Q.has('stage'))document.body.classList.add('stage');setTimeout(keep,small?6000:1500);setTimeout(async()=>{try{await CARS.load();HI.on=1;await hiTex(hour)}catch(e){console.warn('view',e)}},small?3500:600);if(small)setTimeout(()=>{mem.removeItem('again');mem.setItem('crashed',0)},60000);
})().catch(e=>{console.error(e);document.querySelector('#msg').textContent='The 3D view could not open: '+e.message});
