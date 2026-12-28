/* The whole presentation as one line of steps: opening (words) -> site (white city) -> home (tour engine).
   Each part lives in its own frame and only knows its own steps. A new version of the opening is a swap of the files in opening/. */
(()=>{
const $=q=>document.querySelector(q),Q=new URLSearchParams(location.search),small=Q.has('phone')||matchMedia('(pointer:coarse)').matches,X=small?'phone':'';
const F={o:$('#fo'),s:$('#fs'),h:$('#fh')},N={o:20,s:6,h:19},URLS={o:'opening/index.html',s:'start.html?in'+(X&&'&phone'),h:'home.html?stage&time=dusk'+(X&&'&phone')};
const CH=[['Client',0],['Place',20],['Concept',26],['Material',29],['Zoning',32],['Plan',34],['Rooms',36],['Walk',44]];
const at=n=>n<N.o?['o',n]:n<N.o+N.s?['s',n-N.o+1]:['h',n-N.o-N.s],TOTAL=()=>N.o+N.s+N.h;
const KO_O=['시작','클라이언트','두 번째 집','예술과 소리','키워드','자연과 미래','다섯 가지 요청','낮은 조도','뮤직 스튜디오','홈짐','드레스룸','스마트홈','어디일까','한강','패션','아트','라파엘 모네오','한 층에 모두','겹쳐지는 이유','에테르노청담'];
const w=k=>F[k].contentWindow,ok={},wait={};let cur=-1,busy=0,remotes=0,film=null;
const ready={o:()=>w('o').opening,s:()=>w('s').GO&&w('s').document.body.classList.contains('ready'),h:()=>w('h').HOME&&w('h').HOME.ready};
function load(k){if(wait[k])return wait[k];ok[k]=0;F[k].src=URLS[k];return wait[k]=new Promise(r=>{const iv=setInterval(()=>{let v;try{v=F[k].contentDocument.readyState==='complete'&&ready[k]()}catch(e){}if(!v)return;clearInterval(iv);ok[k]=1;setup[k](w(k));r()},80)})}
function drop(k){if(!wait[k])return;F[k].src='about:blank';delete wait[k];ok[k]=0}
// keys reach whichever frame has the focus, so every frame hands them to the same place
const keys=W=>W.addEventListener('keydown',e=>{const wk=at(cur)[0]==='h'&&w('h').HOME&&w('h').HOME.scenes[at(cur)[1]].walk,k=e.key;if(e.metaKey||e.ctrlKey||e.altKey)return;
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};if((k===' '||k==='Enter')&&e.target.closest&&e.target.closest('button')&&!e.target.closest('#start'))return;
 if(k==='PageDown'||!wk&&['ArrowRight','ArrowDown',' ','Enter'].includes(k)){stop();next()}else if(k==='PageUp'||k==='Escape'&&wk||!wk&&['ArrowLeft','ArrowUp'].includes(k)){stop();prev()}else if(e.code==='KeyF'&&!wk){stop();full()}else if(e.code==='KeyQ'){stop();qr()}else if(k==='Home'){stop();go(0)}},true);
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});
const setup={
 o(W){keys(W);const d=W.document,st=d.createElement('style');st.textContent='#bs{display:none!important}@media(min-aspect-ratio:1/1){#s19 h2{font-size:min(4.7vw,11vh)}}';d.head.append(st);N.o=W.opening.count;W.addEventListener('opening:end',()=>cur===N.o-1&&go(N.o));W.document.addEventListener('click',()=>setTimeout(sync,0));W.document.addEventListener('pointerup',()=>setTimeout(sync,0));give()},
 s(W){keys(W);film=W.document.querySelector('#film')||W.document.querySelector('#open img');give();hold()},
 h(W){keys(W);N.h=W.HOME.count;hold()}};
// the same picture runs in the opening and under it, so nothing changes when the words leave
const give=()=>{if(!ok.o||!film)return;const f=film,set=()=>w('o')&&w('o').opening&&w('o').opening.setBuilding(f);if(f.tagName==='IMG')f.complete&&f.naturalWidth?set():f.addEventListener('load',set,{once:true});else f.readyState>1?set():f.addEventListener('loadeddata',set,{once:true})};
const hold=()=>{const k=at(cur)[0];try{if(ok.h)w('h').HOME.hold(k!=='h')}catch(e){}try{if(ok.s)w('s').HOLD=k==='h'}catch(e){}};
// the opening moves by its own clicks too: follow it
function sync(){if(at(cur)[0]!=='o'||!ok.o)return;const s=w('o').opening.step;if(s!==cur){cur=s;paint()}}
const show=(k,now)=>{for(const n in F){F[n].classList.toggle('now',!!now);F[n].classList.toggle('on',n===k)}};
const CLEAN=k=>{for(const n in F)if(n!==k)F[n].classList.remove('on')};
async function go(n,cut){n=Math.max(0,Math.min(TOTAL()-1,n));if(n===cur)return;const p=cur<0?null:at(cur),[k,i]=at(n);if(p&&busy)return;busy=1;const was=cur;cur=n;paint();
 try{if(small&&k==='h'&&p&&p[0]!=='h'){}
  await load(k);if(cur!==n)return;hold();
  if(k==='o'){w('o').opening.go(i);show('o',!p);}
  if(k==='s'){const W=w('s');if(p&&p[0]==='o'&&n===was+1){W.document.body.classList.remove('cut');W.GO(0,1);await frames(3);F.s.classList.add('now','on');F.o.classList.add('quick');F.o.classList.remove('on','now');await ms(380);W.GO(1);setTimeout(()=>F.o.classList.remove('quick'),900)}else if(p&&p[0]==='s')W.GO(i);else{W.document.body.classList.add('cut');W.GO(i,1);show('s',!p)}}
  if(k==='h'){const H=w('h').HOME;if(p&&p[0]==='s'&&n===was+1&&ok.s){w('s').HOLD=0;w('s').GO(7);H.go(i,1);await ms(1250);show('h')}else if(p&&p[0]==='h')H.go(i);else{H.go(i,1);show('h',!p)}if(p&&p[0]!=='h')setTimeout(hold,1000)}
  CLEAN(k);F[k].focus({preventScroll:true});
  if(small){if(k==='h')setTimeout(()=>{if(at(cur)[0]==='h'){drop('s');drop('o');film=null}},1100);if(k!=='h')drop('h')}
 }finally{busy=0}
 if(!small)rest()}
const ms=t=>new Promise(r=>setTimeout(r,t)),frames=async n=>{while(n--)await new Promise(r=>requestAnimationFrame(r))};
let rested=0;async function rest(){if(rested)return;rested=1;for(const k of['s','h','o'])await load(k)}
const next=()=>go(cur+1),prev=()=>go(cur-1);
const bs=CH.map(([t,n])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>go(n);$('#nav').insertBefore(b,$('.r'));return b});$('#nx').onclick=next;$('#pv').onclick=prev;
function names(){const S=window.SAY,o=[];let sc=[];try{sc=w('o').eval('SCRIPT')}catch(e){}for(let i=0;i<N.o;i++)o.push([KO_O[i]||'오프닝 '+(i+1),sc[i]||'']);o.push(...S.site);const H=ok.h?w('h').HOME.scenes:KO_H;S.home.forEach((t,i)=>o.push([H[i]?H[i].ko:'집 '+(i+1),t]));return o}
const KO_H=[];
function paint(){const[k,i]=at(cur),f=k==='o';document.body.classList.toggle('film',f);document.body.classList.toggle('dark',k==='h'&&(i!==2||innerWidth<innerHeight));let c=0;CH.forEach(([,n],j)=>{if(cur>=n)c=j});bs.forEach((b,j)=>b.setAttribute('aria-current',j===c));try{history.replaceState(0,'',location.pathname+location.search+(cur?'#'+cur:''))}catch(e){}tell()}
// ---------------------------------------------------------------- the phone in the presenter's hand (only when the page comes from the laptop's own server)
const local=/^(localhost|127\.|192\.168\.|10\.|172\.)/.test(location.hostname);let es=null,said='';
function tell(){if(!es)return;const L=names(),[k,i]=at(cur),walk=k==='h'&&i===N.h-1,swap=k==='h'&&i===10,s=JSON.stringify({i:cur,name:L[cur]&&L[cur][0],say:L[cur]&&L[cur][1],next:L[cur+1]?L[cur+1][0]:'',list:L.map(q=>q[0]),mode:walk?'walk':swap?'swap':k==='o'?'':'look'});if(s===said)return;said=s;fetch('/state',{method:'POST',body:s}).catch(()=>{})}
function cmd(c){const k=at(cur)[0],H=ok.h&&w('h').HOME;if(c.a==='next')next();else if(c.a==='prev')prev();else if(c.a==='go')go(+c.i||0);else if(c.a==='look'){if(k==='h')H.look(+c.x||0,+c.y||0);else if(k==='s')w('s').LOOK(+c.x||0,+c.y||0)}else if(c.a==='joy'&&k==='h')H.joy(+c.x||0,+c.y||0);else if(c.a==='fin'&&k==='h')H.finish(c.k?1:0,1);else if(c.a==='hour'&&k==='h'&&['day','dusk','night'].includes(c.h))w('h').WALK.setHour(c.h)}
if(local){es=new EventSource('/events?role=screen');es.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='cmd')cmd(m.c);else if(m.t==='remotes'){if(m.n>remotes)$('#qr').classList.remove('on');remotes=m.n;said='';tell()}};setInterval(()=>{sync();tell()},700)}else setInterval(sync,700);
async function qr(){const b=$('#qr');if(b.classList.toggle('on')){try{const j=await(await fetch('/link')).json();if(!j.url)throw 0;QRDRAW(j.url);$('#qt').textContent=j.lan?'Scan with the phone on the same Wi-Fi':'Connect the laptop to Wi-Fi first'}catch(e){$('#qc').style.display='none';$('#qt').textContent='The phone remote works when the presentation is opened from the laptop.'}}}
const QRDRAW=t=>{const c=QR(t),q=$('#qc');q.style.display='';q.width=c.width;q.height=c.height;q.getContext('2d').drawImage(c,0,0)};
$('#qr').onclick=()=>$('#qr').classList.remove('on');keys(window);
window.SHOW={go,next,prev,get step(){return cur},cmd,names,ok};
go(+(location.hash.slice(1)||0),1);
})();
