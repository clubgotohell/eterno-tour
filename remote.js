(function(){
/* 폰 리모컨. 같은 맥의 서버(?k=)로도, 인터넷(#암호)으로도 연결됩니다. 대본과 장면 이름은 이 페이지가 이미 갖고 있고, 화면에서는 장면 번호만 옵니다. */
const K=new URLSearchParams(location.search).get('k')||'',CODE=/^#[\w-]{16}\.[\w-]{22}$/.test(location.hash)?location.hash.slice(1):'',$=q=>document.querySelector(q),L=TALK;let i=-1,t0=0;
const lost=(v,t)=>{$('#lost').hidden=!v;if(t)$('#lost').textContent=t};
const keep=(k,v)=>{try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)||''}catch(e){return''}};
// ---- sending
let net=null,n=0,todo=[],heard=0,taken=0;const ME=keep('me')||keep('me',Math.random().toString(36).slice(2,12)),SES=Date.now().toString(36);
let cmd=c=>fetch('/cmd?k='+K,{method:'POST',body:JSON.stringify(c)}).then(r=>r.json()).then(j=>lost(!j.screens)).catch(()=>lost(true));
const STEP={next:1,prev:1,go:1,fin:1,hour:1,live:1,door:1,lamp:1},NOLINK='화면과 연결을 찾는 중입니다. 화면에서 Q를 누르면 QR이 다시 나옵니다.';
if(CODE){cmd=async c=>{if(!net)return;if(STEP[c.a]){const m={...c,c:++n,s:SES};todo.push({m,t:Date.now(),k:0});net.send(m,ME)}else net.send({...c},ME)};
 (async()=>{net=await LINK(CODE,'phone',{up:k=>{if(k)net&&net.send({a:'hi'},ME)},msg(m){if(m.mate&&m.mate!==ME){taken=1;lost(true,'다른 폰이 먼저 연결되어 있습니다. 화면의 QR에서 Make a new code를 누르고 다시 찍어 주세요.');return}taken=0;heard=Date.now();lost(false);todo=todo.filter(q=>q.m.c>m.ack);show(m)}});net.send({a:'hi'},ME);
 setInterval(()=>{const now=Date.now();for(const q of todo)if(now-q.t>(q.k<2?900:4000)){q.t=now;q.k++;net.send(q.m,ME)}if(now-heard>7000&&!taken){lost(true,net.up?NOLINK:'폰의 인터넷 연결을 확인해 주세요.');net.send({a:'hi'},ME)}},700)})()}
else if(!K)lost(true,'화면의 QR을 다시 찍어 주세요.');
// ---- showing
const PB={p0:'f',p1:'s'},PC={p2:['#f3cfa0','#e08a3c','#dfe9f5','#d9606a'],p4:['#e2703a','#8a4be0','#c4202a','#2f63d8']};
for(const id of['p0','p1','p2','p3','p4'])document.querySelectorAll('#'+id+' button').forEach((b,j)=>{if(PB[id])b.style.setProperty('--b','url('+SWATCH[PB[id]+j]+')');if(PC[id])b.style.setProperty('--c',PC[id][j])});
const sel=(id,v)=>{if(v==null)return;let t='';document.querySelectorAll('#'+id+' button').forEach(b=>{const o=+b.dataset.v===v;b.classList.toggle('on',o);if(o)t=b.getAttribute('aria-label')});const e=$('#'+id+' span');if(e.textContent!==t)e.textContent=t;if(id==='p3')$('#p3>div').style.setProperty('--lv',[1,.5,0][v])},picks=(m,q)=>{if(m==='swap'){sel('p0',q[0]);sel('p1',q[1])}else if(m==='lampm'){sel('p2',q[0]);sel('p3',q[1])}else if(m==='lampb')sel('p4',q[0])};let pm='';
function show(s){if(s.i!==i&&L[s.i]){i=s.i;const q=L[i];$('#name').textContent=q.n;const b=$('#say');b.innerHTML='';const p=document.createElement('p');p.textContent=q.s;b.append(p);if(q.q){const e=document.createElement('p');e.className='q';e.textContent='질문: '+q.q;b.append(e)}b.scrollTop=0;if(i>0&&!t0)start();if(!i)t0=0,tick();
  $('#next small').textContent=L[i+1]?'다음':'마지막 장면';$('#next b').textContent=L[i+1]?L[i+1].n:'';[...$('#list').children].forEach((b,j)=>b.classList.toggle('on',j===i))}
 const m=s.mode||'';pm=m;picks(m,s.pk||[0,0]);$('#ctl').className=m==='look'||/swap|lamp/.test(m)&&!s.lite||m==='walk'?'on '+m:'';for(const[k,v]of[['lm0','lampm'],['lm2','lampb']])$('#'+k).classList.toggle('on',m===v);$('#swap').classList.toggle('on',m==='swap');$('#hour').classList.toggle('on',m==='walk');$('#tape').classList.toggle('on',m==='tape'||m==='wait');$('#live').textContent=m==='wait'?'3D를 준비하고 있습니다. 그동안 영상이 이어집니다.':'진짜 3D로 직접 걷기'}
L.forEach((q,j)=>{const b=document.createElement('button');b.textContent=(j+1)+'. '+q.n;b.onclick=()=>{cmd({a:'go',i:j});$('#list').hidden=true};$('#list').append(b)});
/* 시계: 첫 장면을 넘기는 순간 시작, 누르면 다시 0부터 */
function start(){t0=Date.now();try{sessionStorage.t0=t0}catch(_){}}
function tick(){const s=t0?Math.floor((Date.now()-t0)/1000):0;$('#time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}
try{t0=+sessionStorage.t0||0}catch(_){}
setInterval(tick,500);tick();$('#time').onclick=()=>{start();tick()};
$('#next').onclick=()=>cmd({a:'next'});$('#prev').onclick=()=>cmd({a:'prev'});$('#open').onclick=()=>{$('#list').hidden=false;const c=$('#list').children[i];c&&c.scrollIntoView({block:'center'})};
document.querySelectorAll('.set').forEach(r=>r.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=+b.dataset.k,v=+b.dataset.v;sel(b.closest('.pick').id,v);cmd({a:r.id==='swap'?'fin':'lamp',k,v})});$('#door').onclick=()=>cmd({a:'door'});$('#hour').onclick=e=>e.target.dataset.h&&cmd({a:'hour',h:e.target.dataset.h});$('#live').onclick=()=>cmd({a:'live'});
/* 앞 신호가 도착한 뒤에 다음 신호를 보내서 느린 와이파이에서도 밀리지 않습니다 */
let ax=0,ay=0,j=null,busy=false;async function flush(){if(busy)return;busy=true;while(Math.abs(ax)+Math.abs(ay)>.5||j){if(j){const q=j;j=null;await cmd({a:'joy',x:q[0],y:q[1]})}if(ax||ay){const x=ax,y=ay;ax=ay=0;await cmd({a:'look',x:x*3,y:y*3})}if(net)await new Promise(r=>setTimeout(r,70))}busy=false}
let p=null;const pad=$('#pad');pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);p=[e.clientX,e.clientY]});pad.addEventListener('pointermove',e=>{if(!p)return;ax+=e.clientX-p[0];ay+=e.clientY-p[1];p=[e.clientX,e.clientY];flush()});for(const n of['pointerup','pointercancel'])pad.addEventListener(n,()=>p=null);
let on=0;const joy=$('#joy'),kn=$('#knob'),mv=e=>{const b=joy.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/58,y=(e.clientY-b.top-b.height/2)/58;const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;kn.style.transform=`translate(${x*46}px,${y*46}px)`;j=[+x.toFixed(2),+(-y).toFixed(2)];flush()};
const stop=()=>{on=0;kn.style.transform='';j=[0,0];flush();if(net)setTimeout(()=>{j=[0,0];flush()},250)};   // sent twice: a lost stop would keep walking
joy.addEventListener('pointerdown',e=>{on=1;joy.setPointerCapture(e.pointerId);mv(e)});joy.addEventListener('pointermove',e=>on&&mv(e));for(const n of['pointerup','pointercancel'])joy.addEventListener(n,stop);
let es;function connect(){es=new EventSource('/events?role=remote&k='+K);es.onopen=()=>lost(false);es.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='state')show(m.s)};es.onerror=()=>{lost(true);if(es.readyState===2)setTimeout(connect,1500)}}
if(K)connect();document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(es&&es.readyState===2)connect();if(net){net.kick();net.send({a:'hi'},ME)}});addEventListener('online',()=>net&&net.kick());
/* 발표 중 폰 화면이 꺼지지 않게 */
let wl;const awake=()=>navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>wl=w).catch(()=>{});document.addEventListener('click',()=>{if(!wl||wl.released)awake()});
})();
