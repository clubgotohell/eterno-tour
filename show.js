/* The whole presentation as one line of steps (TALK): opening (words) -> site (white city) -> home -> how it is built -> rooms -> walk.
   Each part lives in its own frame and only knows its own steps.
   Two ways to show the 3D parts: LITE plays recordings of them (clips/), the live way draws them on this computer. ?live or ?lite decides; otherwise LITE as soon as there are recordings. */
(()=>{
const $=q=>document.querySelector(q),Q=new URLSearchParams(window.QS||location.search),small=Q.has('phone')||matchMedia('(pointer:coarse)').matches,X=small?'&phone':'',CL=window.CLIPS||null,CITY=!!CL&&!!CL.s1&&!small&&!Q.has('live'),LITE=CITY&&!!CL.h0;   // CITY: the white city plays from recordings; LITE: the home as well
const F={o:$('#fo'),s:$('#fs'),h:$('#fh'),b:$('#fb'),w:$('#fw')},V=LITE?'&lite':'',URLS={o:'opening/index.html',s:'start.html?in'+X+(CITY?'&lite':''),h:'home.html?stage&time=dusk'+X+V,b:'built/index.html',w:'home.html?stage&time=dusk#walk'};
const L=TALK,LAST=L.length-1,at=n=>L[n]||L[0],find=(f,i)=>L.findIndex(q=>q.f===f&&q.i===i);
const CH=[['Client',0],['Place',find('s',1)],['Concept',find('h',0)],['Material',find('h',3)],['Zoning',find('h',6)],['Plan',find('h',8)],['Build',find('b',0)],['Rooms',find('h',10)],['Walk',find('h',18)]];
const w=k=>F[k].contentWindow,ok={},wait={};let cur=-1,busy=0,film=null,walking=0;
const ready={o:()=>w('o').opening,s:()=>w('s').GO&&w('s').document.body.classList.contains('ready'),h:()=>w('h').HOME&&w('h').HOME.ready,b:()=>w('b').__built,w:()=>w('w').HOME&&w('w').HOME.ready&&w('w').document.querySelector('#load').classList.contains('off')};
if(CITY)document.documentElement.classList.add('lite');
function load(k){if(wait[k])return wait[k];ok[k]=0;const f=F[k];if(window.PAGES&&PAGES[k])f.srcdoc=PAGES[k];else f.src=URLS[k];return wait[k]=new Promise(r=>{const iv=setInterval(()=>{let v;try{v=f.contentDocument.readyState==='complete'&&ready[k]()}catch(e){}if(!v)return;clearInterval(iv);ok[k]=1;setup[k](w(k));r()},80)})}
function drop(k){if(!wait[k])return;F[k].src='about:blank';delete wait[k];ok[k]=0}
// keys reach whichever frame has the focus, so every frame hands them to the same place
const keys=W=>W.addEventListener('keydown',e=>{const wk=walking||!LITE&&at(cur).f==='h'&&at(cur).i===18,k=e.key;if(e.metaKey||e.ctrlKey||e.altKey)return;
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};if((k===' '||k==='Enter')&&e.target.closest&&e.target.closest('button')&&!e.target.closest('#start'))return;
 if(k==='PageDown'||!wk&&['ArrowRight','ArrowDown',' ','Enter'].includes(k)){stop();next()}else if(k==='PageUp'||k==='Escape'&&wk||!wk&&['ArrowLeft','ArrowUp','Backspace'].includes(k)){stop();prev()}else if(e.code==='KeyF'&&!wk){stop();full()}else if(e.code==='KeyQ'){stop();qr()}else if(k==='Home'){stop();go(0)}},true);
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});
const css=(W,t)=>{const s=W.document.createElement('style');s.textContent=t;W.document.head.append(s)};
const setup={
 o(W){keys(W);css(W,'#bs{display:none!important}@media(min-aspect-ratio:1/1){#s19 h2{font-size:min(4.7vw,11vh)}}');W.addEventListener('opening:end',()=>at(cur).f==='o'&&at(cur+1).f!=='o'&&go(cur+1));W.document.addEventListener('click',()=>setTimeout(sync,0));W.document.addEventListener('pointerup',()=>setTimeout(sync,0));give()},
 s(W){keys(W);film=W.document.querySelector('#film')||W.document.querySelector('#open img');give();hold()},
 h(W){keys(W);W.addEventListener('home:finish',e=>LITE&&at(cur).f==='h'&&at(cur).i===10&&(PLAY.swap(e.detail.f||e.detail.s?'v'+e.detail.f+e.detail.s:'h10',e.detail.o),tell()));W.addEventListener('home:lamp',e=>LITE&&at(cur).f==='h'&&at(cur).i===(e.detail.z==='red'?17:12)&&(PLAY.swap(lampClip(e.detail.z,e.detail),0),tell()));hold()},
 b(W){keys(W);css(W,'#back,#next,#scrub{display:none!important}footer{bottom:calc(clamp(22px,3.4vw,64px)*.5 + 50px)!important}#text{transform:translateY(-58%)!important}@media(max-aspect-ratio:1/1){footer{bottom:64px!important}#text{transform:none!important;bottom:110px!important}}')},
 w(W){keys(W);W.HOME.hold(1)}};
// the same picture runs in the opening and under it, so nothing changes when the words leave
const give=()=>{if(!ok.o||!film)return;const f=film,set=()=>w('o')&&w('o').opening&&w('o').opening.setBuilding(f);if(f.tagName==='IMG')f.complete&&f.naturalWidth?set():f.addEventListener('load',set,{once:true});else{f.play&&f.play().catch(()=>{});f.readyState>1?set():f.addEventListener('loadeddata',set,{once:true})}};
const hold=()=>{const k=at(cur).f,t=(f)=>{try{f()}catch(e){}};if(ok.h)t(()=>w('h').HOME.hold(k!=='h'));if(ok.s)t(()=>{w('s').HOLD=k!=='s'});if(ok.o)t(()=>{w('o').HOLD=k!=='o'});if(film&&film.play)t(()=>{k==='o'?film.paused&&film.play().catch(()=>{}):CITY&&film.pause()})};
// the opening moves by its own clicks too: follow it
function sync(){if(at(cur).f!=='o'||!ok.o||busy)return;const s=w('o').opening.step;if(s!==at(cur).i){cur=s;paint()}}
const show=(k,now)=>{for(const n in F){F[n].classList.toggle('now',!!now);F[n].classList.toggle('on',n===k)}};
const ms=t=>new Promise(r=>setTimeout(r,t)),frames=async n=>{while(n--)await new Promise(r=>requestAnimationFrame(r))};
const lampClip=(z,{c,b})=>z==='red'?(c?'b'+c+'0':'h17'):c||b?'m'+c+b:'h12',lampNow=(H,z)=>lampClip(z,{c:H.lamps[z][0],b:H.lamps[z][1]});
const PLAY=CITY?PLAYER($('#clips'),CL):null;
let queued=null,stored=0;
async function go(n){n=Math.max(0,Math.min(LAST,n));if(busy){queued=n;return}if(n===cur&&!walking)return;const p=cur<0?null:at(cur),q=at(n),k=q.f,i=q.i,step=cur>=0&&n===cur+1;if(walking)leave();if(n===cur)return;busy=1;cur=n;paint();
 try{await load(k);hold();
  if(k==='o'){w('o').opening.go(i);show('o',!p);PLAY&&PLAY.stop()}
  if(k==='s'){const W=w('s');
   if(PLAY){await PLAY.show('s'+i,step?0:null,p&&p.f==='s'?.35:.5);W.GO(i,!step);if(!p||p.f!=='s')show('s',!p)}
   else if(p&&p.f==='o'&&step){W.document.body.classList.remove('cut');W.GO(0,1);await frames(3);F.s.classList.add('now','on');F.o.classList.add('quick');F.o.classList.remove('on','now');await ms(380);W.GO(1);setTimeout(()=>F.o.classList.remove('quick'),900)}
   else if(p&&p.f==='s')W.GO(i);else{W.document.body.classList.add('cut');W.GO(i,1);show('s',!p)}}
  if(k==='h'){const H=w('h').HOME,into=p&&p.f==='s'&&step&&ok.s;
   if(PLAY&&into&&!LITE){await PLAY.show('s7',0,.35);w('s').GO(7);H.go(i,1);await ms(1700);show('h')}
   else if(LITE){const fly=step&&[7,8,9].includes(i);if(into){await PLAY.show('s7',0,.35);w('s').GO(7);await ms(1500)}
    if(i!==2&&i!==19)await PLAY.show('h'+i,fly?0:null,into?.9:.7);H.go(i,!(fly||step&&p.f==='h'&&i!==10));if(!p||p.f!=='h')show('h',!p);if(i===10){const q=H.finishes;PLAY.swap(q.f||q.s?'v'+q.f+q.s:'h10')}if(i===12||i===17)PLAY.swap(lampNow(H,i===17?'red':'master'))}
   else if(into){w('s').HOLD=0;w('s').GO(7);H.go(i,1);await ms(1250);show('h')}
   else if(p&&p.f==='h')H.go(i);else{H.go(i,1);show('h',!p)}
   if(p&&p.f!=='h')setTimeout(hold,1000);if(PLAY&&!LITE)setTimeout(()=>at(cur).f==='h'&&PLAY.stop(),1200)}
  if(k==='b'){w('b').__built.jump(i);show('b',!p);PLAY&&setTimeout(()=>at(cur).f==='b'&&PLAY.stop(),900)}
  for(const n in F)if(n!==k)F[n].classList.remove('on');F[k].focus({preventScroll:true});
  if(small&&k==='h')setTimeout(()=>{if(at(cur).f==='h'){drop('s');drop('o');drop('b');film=null}},1100);
  if(small&&k!=='h')drop('h');
 }catch(e){console.error('step',n,e)}finally{busy=0}
 rest();if(PLAY&&!stored&&at(cur).f==='o'&&ok.o){stored=1;PLAY.store()}if(queued!==null){const m=queued;queued=null;go(m)}}
// what comes next is prepared while the present scene is on
async function rest(){const k=at(cur).f;if(small)return;await load('s');give();await load('b');if(LITE||k!=='o'&&!(CITY&&k==='s'&&at(cur).i<2))await load('h');if(PLAY){const a=at(cur+1),b=at(cur+2);for(const q of[a,b])if(q&&q.f!=='o'&&q.f!=='b'&&(LITE||q.f==='s'))PLAY.ready((q.f)+q.i,q.f==='s'||[7,8,9].includes(q.i)?0:null);if(k==='s'&&at(cur).i>4)PLAY.ready('s7',0)}}
const next=()=>go((queued??cur)+1),prev=()=>go((queued??cur)-1);
// walking for real: the 3D home is only loaded when it is asked for, and the recording goes on until it is there
async function live(){if(!LITE||window.FROM_USB)return;if(walking||at(cur).i!==18||at(cur).f!=='h')return;walking=1;said='';tell();const b=$('#live');b.textContent='Preparing the live 3D home…';b.disabled=true;await Promise.race([load('w'),ms(90000)]);b.disabled=false;b.textContent='Walk it live';if(!walking)return;if(!ok.w){walking=0;return}walking=2;w('w').HOME.go(18,1);w('w').HOME.hold(0);document.body.classList.add('walking');F.w.classList.add('on');F.w.focus();said='';tell();setTimeout(()=>walking===2&&PLAY.pause(),1000)}
function leave(){walking=0;document.body.classList.remove('walking');F.w.classList.remove('on');PLAY&&PLAY.resume();setTimeout(()=>{if(!walking&&ok.w)w('w').HOME.hold(1)},900)}
$('#live').onclick=live;if(window.FROM_USB)$('#live').remove();
const bs=CH.map(([t,n])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>go(n);$('#nav').insertBefore(b,$('.r'));return b});$('#nx').onclick=next;$('#pv').onclick=prev;
function paint(){const{f,i}=at(cur),d=document.body.classList;d.toggle('film',f==='o');d.toggle('dark',f==='b'||f==='h'&&(i!==2||innerWidth<innerHeight));d.toggle('last',f==='h'&&i===18&&LITE);let c=0;CH.forEach(([,n],j)=>{if(cur>=n)c=j});bs.forEach((b,j)=>b.setAttribute('aria-current',j===c));try{history.replaceState(0,'',location.pathname+location.search+(cur?'#'+cur:''))}catch(e){}tell()}
// ---------------------------------------------------------------- the phone in the presenter's hand
const mode=()=>{const{f,i}=at(cur);if(f!=='h')return f==='s'&&!CITY?'look':'';if(i===19)return '';if(i===18)return LITE?window.FROM_USB?'':walking===2?'walk':walking?'wait':'tape':'walk';return i===10?'swap':i===12?'lampm':i===17?'lampb':LITE?'':'look'};
const pick=()=>{const m=mode();if(!ok.h)return;const H=w('h').HOME;return m==='swap'?[H.finishes.f,H.finishes.s]:m==='lampm'?[...H.lamps.master]:m==='lampb'?[...H.lamps.red]:undefined},state=()=>({i:cur,mode:mode(),lite:LITE?1:0,pk:pick()});let said='';
function cmd(c){const k=at(cur).f,H=walking===2?w('w').HOME:ok.h&&w('h').HOME;if(c.a==='next')next();else if(c.a==='prev')prev();else if(c.a==='go')go(+c.i||0);else if(c.a==='live')walking===2?(leave(),said='',tell()):live();else if(c.a==='look'){if(k==='h')H&&H.look(+c.x||0,+c.y||0);else if(k==='s'&&!CITY)w('s').LOOK(+c.x||0,+c.y||0)}else if(c.a==='door'&&k==='h')H&&H.door();else if(c.a==='joy'&&k==='h')H&&H.joy(+c.x||0,+c.y||0);else if(c.a==='fin'&&k==='h')(c.v===undefined?w('h').HOME.finish(c.k?1:0,1):w('h').HOME.pick(c.k?1:0,(+c.v||0)&3));else if(c.a==='lamp'&&k==='h')w('h').HOME.lamp(at(cur).i===17?'red':'master',c.k?1:0,+c.v||0);else if(c.a==='hour'&&k==='h'&&['day','dusk','night'].includes(c.h)){const W=walking===2?w('w'):w('h');W.WALK&&W.WALK.setHour&&W.WALK.setHour(c.h)}}
const local=/^(localhost|127\.|192\.168\.|10\.|172\.)/.test(location.hostname)&&!Q.has('net');let es=null,net=null,code='',mate='',ack=0,remotes=0;
function tell(){const s=JSON.stringify(state());if(s===said)return;said=s;if(es)fetch('/state',{method:'POST',body:s}).catch(()=>{});if(net)beat()}
// over the internet: LINK carries encrypted messages, only the scene number and what the phone may control. The first phone that scans keeps the line.
const beat=()=>net&&net.send({...state(),ack,mate}),store=(k,v)=>{try{v===undefined?0:localStorage.setItem(k,v);return localStorage.getItem(k)||''}catch(e){return''}};
async function dial(fresh){if(!window.LINK||!window.crypto||!crypto.subtle)return;if(net)net.close();code=fresh?'':store('line');mate=fresh?'':store('mate');if(!/^[\w-]{16}\.[\w-]{22}$/.test(code)){code=LINK.code();mate='';store('line',code)}store('mate',mate);
 net=await LINK(code,'screen',{up:n=>{note();if(n)beat()},msg(m,who){if(!mate){mate=who;store('mate',who)}if(who!==mate){return}remotes=Date.now();$('#qr').classList.remove('on');if(m.a!=='hi'&&m.c){if(m.c<=ack&&m.s===ses)return;if(m.s!==ses){ses=m.s;ack=0}ack=m.c;cmd(m)}else if(m.a!=='hi')cmd(m);beat()}})}
let ses='';const REMOTE=window.REMOTE_URL||new URL('remote.html',location.href.split(/[?#]/)[0]).href;
const note=()=>{const t=$('#qt');if(!$('#qr').classList.contains('on')||local)return;const n=net?net.up:0;t.textContent=!net?'This browser cannot open the phone line. Use the arrow keys.':n?'Scan with your phone. Wi-Fi or mobile data, any network works.':'Connecting. If this stays, the network here blocks the phone line and the arrow keys still work.'};
if(local){es=new EventSource('/events?role=screen');es.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='cmd')cmd(m.c);else if(m.t==='remotes'){if(m.n>remotes)$('#qr').classList.remove('on');remotes=m.n;said='';tell()}};setInterval(()=>{sync();tell()},700)}
else{setInterval(()=>{sync();tell()},700);setInterval(beat,2500);if(!small&&store('line'))dial()}
addEventListener('online',()=>net&&net.kick());
async function qr(){const b=$('#qr');if(!b.classList.toggle('on'))return;try{if(local){const j=await(await fetch('/link')).json();if(!j.url)throw 0;QRDRAW(j.url);$('#qt').textContent=j.lan?'Scan with the phone on the same Wi-Fi':'Connect the laptop to Wi-Fi first'}else{if(!net)await dial();if(code)QRDRAW(REMOTE+'#'+code);note()}}catch(e){console.warn(e);$('#qc').style.display='none';$('#qt').textContent='The phone line is not available here. The arrow keys work.'}}
const QRDRAW=t=>{const c=QR(t),q=$('#qc');q.style.display='';q.width=c.width;q.height=c.height;q.getContext('2d').drawImage(c,0,0)};
$('#qr').onclick=async e=>{if(e.target.id==='new'){await dial(1);QRDRAW(REMOTE+'#'+code);note()}else $('#qr').classList.remove('on')};if(local)$('#new').remove();keys(window);
window.SHOW={go,next,prev,get step(){return cur},cmd,ok,LITE,PLAY,count:L.length,get busy(){return busy},get net(){return net},get code(){return code},live};
go(+(location.hash.slice(1)||0));
})();
