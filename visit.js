/* Visit log for the tour. Loaded after everything else; reads which scene or room is on, and sends totals now and then.
   No names, no addresses, no lasting id: a number that lives only as long as the tab. Nothing here touches the picture, and every failure is silent. */
(()=>{try{
const TO='https://visits.eterno-tour.workers.dev/c',HOST='clubgotohell.github.io',Q=new URLSearchParams(location.search);
if(self!==top||location.hostname!==HOST||navigator.webdriver||/[?&](stage|cap)/.test(location.search))return;
const get=(s,k)=>{try{return s.getItem(k)}catch(e){return null}},put=(s,k,v)=>{try{s.setItem(k,v)}catch(e){}},LS=k=>{try{return window[k]}catch(e){return null}},L=LS('localStorage'),S=LS('sessionStorage');
// ?from=me: this browser is mine, leave it out from now on. ?from=all brings it back. Any other name marks where the link was given
let from=(Q.get('from')||'').replace(/[^\p{L}\p{N}_-]/gu,'').slice(0,24);if(from==='me')put(L,'visit-me','1');if(from==='all'){put(L,'visit-me','');from=''}if(get(L,'visit-me')==='1')return;
if(from)put(S,'visit-from',from);else from=get(S,'visit-from')||'';
const page=/walk/.test(location.pathname)?'walk':'show',KEY='visit-'+page,now=()=>Date.now();
let d=null;try{d=JSON.parse(get(S,KEY))}catch(e){}
if(!d||now()-d.at>18e5){const n=(+get(L,'visit-n-'+page)||0)+1;put(L,'visit-n-'+page,n);d={id:[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join(''),page,from,n,secs:0,scenes:{},rooms:[],pdf:0,ref:'',touch:matchMedia('(pointer:coarse)').matches?1:0};try{const r=document.referrer&&new URL(document.referrer).hostname;if(r&&r!==location.hostname)d.ref=r}catch(e){}}
let last=now(),sent='',due=now()+3e3;const hooked=new WeakSet;
const wake=()=>{last=now()},pdf=e=>{const a=e.target&&e.target.closest&&e.target.closest('a[href*=".pdf"]');if(a){d.pdf++;send()}};
const hook=D=>{if(!D||hooked.has(D))return;hooked.add(D);for(const t of['pointerdown','keydown','wheel'])D.addEventListener(t,wake,{passive:true,capture:true});D.addEventListener('click',pdf,true)};
const send=()=>{d.at=now();const b=JSON.stringify(d);put(S,KEY,b);const c=JSON.stringify({...d,at:0});if(c===sent)return;sent=c;due=now()+2e4;try{if(!(navigator.sendBeacon&&navigator.sendBeacon(TO,b)))fetch(TO,{method:'POST',body:b,mode:'no-cors',keepalive:true}).catch(()=>{})}catch(e){}};
const zone=W=>{const w=W&&W.WALK;return w&&w.S&&w.zoneAt?w.zoneAt(w.S.x,w.S.y):''};
let step=-1;
setInterval(()=>{try{if(document.hidden)return;hook(document);document.querySelectorAll('iframe').forEach(f=>{try{hook(f.contentDocument)}catch(e){}});
 const s=window.SHOW?window.SHOW.step:-1;if(s!==step){step=s;wake()}          // the phone in the hand moves the scenes too
 if(now()-last>6e5)return;d.secs++;if(s>=0)d.scenes[s]=(d.scenes[s]||0)+1;
 const z=page==='walk'?(document.querySelector('#load.off')?zone(window):''):document.body.classList.contains('walking')?zone(document.querySelector('#fw').contentWindow):'';
 if(z){const r=d.rooms[d.rooms.length-1];if(r&&r[0]===z)r[1]++;else if(d.rooms.length<60)d.rooms.push([z,1])}
 if(now()>due)send()}catch(e){}},1e3);
const bye=()=>document.hidden&&send();document.addEventListener('visibilitychange',bye);addEventListener('pagehide',send);
}catch(e){}})();
