/* Plays the recordings of the 3D scenes (clips/*.mp4) one after the other without a gap.
   A recording is: the way in, a slow drift that comes to rest, then a stretch that repeats without a seam. CLIPS says where each part starts:
   {name:{d:length, rest:start when we do not come from the scene before, loop:start of the repeating part (missing: from the top, with a dissolve)}}.
   Every file is also fetched whole in the background and kept, so a slow or lost connection cannot stop the presentation. */
window.PLAYER=(box,CL)=>{
const DIR=window.CLIPDIR||'clips/',mem={},pool=[];let cur=null,token=0,held=0;
const sleep=t=>new Promise(r=>setTimeout(r,t)),src=n=>mem[n]||DIR+n+'.mp4'+(CL[n].v?'?'+CL[n].v:'');
const once=(v,e,t)=>new Promise(r=>{let k;const f=x=>{clearTimeout(k);v.removeEventListener(e,f);r(!!x)};v.addEventListener(e,f);k=setTimeout(f,t)});
const shown=v=>v.requestVideoFrameCallback?new Promise(r=>{let k=setTimeout(()=>r(0),700);v.requestVideoFrameCallback(()=>{clearTimeout(k);r(1)})}):sleep(60);
// one <video> with one recording, standing at a given moment
function make(n,at){const v=document.createElement('video');Object.assign(v,{muted:true,defaultMuted:true,playsInline:true,preload:'auto'});v.setAttribute('muted','');v.setAttribute('playsinline','');v.src=src(n);box.append(v);
 const u={n,at,v,ok:0};u.set=(async()=>{if(v.readyState<1)await once(v,'loadedmetadata',20000);if(at>.01){v.currentTime=at;await once(v,'seeked',20000)}else if(v.readyState<2)await once(v,'loadeddata',20000);u.ok=v.readyState>1;return u})();pool.push(u);return u}
function free(u){if(!u||u.gone)return;u.gone=1;clearTimeout(u.tm);const i=pool.indexOf(u);if(i>=0)pool.splice(i,1);try{u.v.pause();u.v.removeAttribute('src');u.v.load()}catch(e){}u.v.remove()}
const take=(n,at)=>pool.find(u=>u.n===n&&Math.abs(u.at-at)<.01&&!u.used&&!u.gone)||make(n,at);
const still=n=>{let i=box.querySelector('img');if(!i){i=document.createElement('img');i.alt='';box.prepend(i)}i.src=DIR+n+'.jpg'+(CL[n].v?'?'+CL[n].v:'')};
// the twin takes over when the recording ends
async function loop(u){const c=CL[u.n],v=u.v;await new Promise(r=>{const t=()=>{if(u.gone||cur!==u)return r();const left=c.d-v.currentTime;if(left<3||v.ended)return r();u.tm=setTimeout(t,Math.min(900,(left-2.6)*1000))};t()});if(u.gone||cur!==u)return;
 const full=c.loop==null,b=make(u.n,full?0:c.loop);b.used=1;await b.set;if(u.gone||cur!==u)return free(b);
 if(full){while(!v.ended&&c.d-v.currentTime>1&&cur===u)await sleep(80)}else if(!v.ended)await once(v,'ended',9000);if(cur!==u||u.gone)return free(b);if(held)while(held)await sleep(200);
 b.v.style.zIndex=2;v.style.zIndex=1;b.v.play().catch(()=>{});await shown(b.v);if(cur!==u)return free(b);
 b.v.style.transition=full?'opacity 1s':'none';b.v.style.opacity=1;cur=b;loop(b);setTimeout(()=>free(u),full?1200:120)}
async function show(n,from,fade=.6){if(fade&&old&&old.parentNode){old.wipe++;old.getContext('2d').clearRect(0,0,1920,1080);old.remove()}if(!CL[n])return stop();const my=++token,c=CL[n],at=from==null?c.rest||0:from;if(cur&&cur.n===n&&!from){return}const u=take(n,at);u.used=1;await Promise.race([u.set,sleep(2500)]);if(my!==token){free(u);return}
 if(!u.ok)still(n);                       // the line is slow: the still picture stands in, the film follows as soon as it is here
 const prev=pool.filter(x=>x!==u&&(x.used)),go=async()=>{u.v.style.transition='none';u.v.style.opacity=0;u.v.style.zIndex=2;for(const o of prev)o.v.style.zIndex=1;u.v.play().catch(()=>{});await shown(u.v);if(my!==token){free(u);return}u.v.style.transition=`opacity ${fade}s`;u.v.style.opacity=1;cur=u;loop(u);setTimeout(()=>{prev.forEach(free);if(cur===u)for(const x of pool.slice())if(!x.used&&x.old)free(x)},fade*1000+80)};
 if(u.ok)await go();else{cur=null;for(const o of prev){o.v.style.transition=`opacity ${fade}s`;o.v.style.opacity=0}u.set.then(()=>my===token&&u.v.readyState>1&&go())}}
const ready=(n,from)=>{if(!CL[n])return;want=[want[1],n];      // whatever comes next on the screen is also fetched first
 const at=from==null?CL[n].rest||0:from;for(const x of pool.slice())if(!x.used&&x.n!==n){x.age=(x.age||0)+1;if(x.age>2)free(x)}if(!pool.some(u=>u.n===n&&Math.abs(u.at-at)<.01&&!u.used))make(n,at)};
// another finish or light: the same moment of the same view. With a point the old picture is washed away from there, without one the light changes slowly
let old=null;function swap(n,o){if(!cur||cur.n===n||!CL[n])return;const a=CL[cur.n],b=CL[n],t=cur.v.currentTime-a.loop,L=b.d-b.loop,at=b.loop+(t>0?t%L:0)+.12;if(!o||!window.WIPE)return show(n,at,o===0?1.8:.5);
 if(!old){old=document.createElement('canvas');old.width=1920;old.height=1080;old.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:3;pointer-events:none'}
 const g=old.getContext('2d');old.wipe=(old.wipe||0)+1;g.globalCompositeOperation='destination-over';try{g.drawImage(cur.v,0,0,1920,1080)}catch(e){}g.globalCompositeOperation='source-over';if(!old.parentNode)box.append(old);
 const my=old.wipe,w=innerWidth,h=innerHeight,k=Math.max(w/1920,h/1080);return show(n,at,0).then(()=>old.wipe===my&&WIPE(old,((o[0]-.5)*w/k+960)/1920,((o[1]-.5)*h/k+540)/1080)).then(d=>{if(d)old.remove()})}
const stop=()=>{if(old){old.wipe++;old.getContext('2d').clearRect(0,0,1920,1080);old.remove()}token++;cur=null;const i=box.querySelector('img');i&&i.remove();pool.slice().forEach(u=>u.used&&free(u))};
// ---- everything into memory, in the order it will be needed
let have=0,want=[];const names=Object.keys(CL),V='eterno-clips';
const pics={},pic=n=>DIR+n+'.jpg'+(CL[n].v?'?'+CL[n].v:'');
async function store(){
 // the still of every scene first (9 MB together): a jump on a slow line then never shows an empty screen
 const q=names.filter(n=>/^[sh]\d/.test(n)),one=async()=>{while(q.length){const n=q.shift(),i=pics[n]=new Image();await new Promise(r=>{i.onload=i.onerror=r;i.src=pic(n)})}};await Promise.race([Promise.all([one(),one(),one()]),sleep(15000)]);
 if(!/^http/.test(location.protocol)){have=names.length;return}let ca=null;try{ca=await caches.open(V);for(const q of await ca.keys())if(!names.some(n=>q.url.endsWith(DIR+n+'.mp4'+(CL[n].v?'?'+CL[n].v:''))))ca.delete(q)}catch(e){}
 const todo=names.slice();while(todo.length){const k0=todo.findIndex(n=>want.includes(n)),n=todo.splice(k0<0?0:k0,1)[0],url=DIR+n+'.mp4'+(CL[n].v?'?'+CL[n].v:'');for(let k=0;k<4;k++){try{let r=ca&&await ca.match(url);if(!r){r=await fetch(url,{priority:'low'});if(!r.ok)throw r.status;if(ca)try{await ca.put(url,r.clone())}catch(e){}}const b=await r.blob();mem[n]=URL.createObjectURL(b.type.startsWith('video')?b:new Blob([b],{type:'video/mp4'}));break}catch(e){await sleep(3000*(k+1))}}have=Object.keys(mem).length;P.onload&&P.onload(have,names.length)}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&cur&&!held)cur.v.play().catch(()=>{})});
const P={show,ready,swap,stop,store,pause(){held=1;cur&&cur.v.pause()},resume(){held=0;cur&&cur.v.play().catch(()=>{})},get have(){return have},count:names.length,get now(){return cur&&{n:cur.n,t:cur.v.currentTime,vids:pool.length}}};return P};
