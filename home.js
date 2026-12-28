/* The home, told in scenes. Everything on screen is the tour engine itself (walk.js); this file only moves the camera, cuts the model open and lays the words over it.
   HOME.go(i,cut), HOME.count, HOME.step, HOME.scenes. The last scene hands over to free walking. */
(()=>{
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],D=Math.PI/180,Q=new URLSearchParams(window.QS||location.search),LITE=Q.has('lite'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*k*(k*(k*6-15)+10),out=k=>1-Math.pow(1-k,3);
// cameras: O looks at a point from a distance (the opened model), P stands in a room
const O=(t,R,az,el,fov=30,o={})=>({t,R,az,el,fov,...o}),P=(x,y,z,yaw,pitch,to=[0,0,0],o={})=>({p:[x,y,z],yaw,pitch,to,...o}),
// photographed like architecture: the camera stays level, so uprights stand upright, and the lens is shifted up or down (sh); vf: angle of view
A=(x,y,z,yaw,sh,vf,to,turn)=>P(x,y,z,yaw,0,to,{sh,vf,turn});
const spec=a=>'<dl class="spec">'+a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>',mini=(x,y)=>`<div class="mini"><i></i><b style="left:${((x+15.2)/31.2*100).toFixed(1)}%;top:${((7.6-y)/14.6*100).toFixed(1)}%"></b></div>`;
const room=(t,p,s,x,y,more='')=>`<div class="low"><h2>${t}</h2><p>${p}</p>${spec(s)}</div>${mini(x,y)}${more}`;
const TOP=O([.4,.3,.9],122,-90,89.9,9.2,{sy:-.12}),PLAN={doll:1,top:2.7,ink:1,cap:1};
const CZ={pub:[.87,.14,.069],pri:[.045,.10,.75],spe:[.72,.75,.78],ser:[.11,.13,.155]};
const Z=[['pub',[-12.4,1.0,-5.4,7.1]],['pub',[-5.6,-1.2,6.4,4.2]],['pub',[0,-4.7,4.12,-1.2]],['pub',[-12.4,-1.2,-5.4,1.0]],['pub',[6.4,-1.2,13,.3]],
 ['pri',[4.17,-4.72,8.4,-1.28]],['pri',[8.4,-2.85,11.87,-1.28]],['pri',[-9.85,-4.72,-3.65,-1.25]],['pri',[-3.65,-4.72,0,-1.25]],
 ['spe',[6.74,.3,12.0,4.31]],['spe',[12.0,.3,15.4,3.81]],['spe',[8.4,-6.42,12.73,-2.85]],
 ['ser',[-11.9,-4.72,-10.2,-1.2]],['ser',[-14.75,-3.12,-11.9,-1.2]],['ser',[-14.75,-4.72,-11.9,-3.12]],['ser',[-14.75,4.08,-12.4,7.3]],['ser',[-14.75,-1.2,-12.4,4.08]],['ser',[13,-4.9,15.66,.3]],['ser',[12.73,-6.42,15.66,-4.9]],['ser',[11.87,-2.9,13,-1.2]]];
const ZN=['pub','pri','spe','ser'];
const L_ROOMS=[['Living',.6,3.45],['Kitchen',-8.4,.95],['Dining',-9.3,3.35],['Terrace',.6,5.6],['Terrace',4.6,-5.6],['Master',5.6,-3.9],['Guest A',-5.7,-4.2],['Guest B',-1.9,-4.25],['Studio',9.2,.95],['Booth',13.6,2],['Gym',10.6,-5.9],['Dressing',14.15,-2.7],['Entrance',-11.05,-3],['Bath',-13.4,-1.8],['Bath',-9.1,-2.4],['Bath',9.8,-1.75],['Wine',-13.2,5.6],['Laundry',14.3,-5.7],['Storage',-13.1,-4]];
const mainWay=[[-11.05,-5.2],[-11.05,-2.6],[-10.6,-.75],[-7.4,-.7],[-3.2,-.75],[1.2,-.7],[3.3,-1.0],[4.2,-1.86],[5.7,-1.95],[4.25,-1.8],[4.6,-.75],[8.2,-.6],[10.6,-.45],[10.9,.6],[10.6,1.7]];
const sideWay=[[[-9.6,.62],[-12.0,.6],[-13.0,-.5],[-13.3,-2.1]],[[-7.4,-.7],[-6.85,-1.3],[-6.6,-2.6]],[[.9,-.8],[.7,-1.7],[-1.0,-2.0]],[[8.2,-.6],[11.6,-.55],[12.35,-1.3],[11.4,-3.9]],[[11.6,-.55],[13.9,-.7],[14.2,-1.7],[14.2,-3.2]]];
const FLOORS=[['Microcement',[.284,.294,.308,0],[0,.1425],'a0','grayscale(1) brightness(1.75)'],['Black marble',[.030,.031,.032,-.34],[5,.0345],'a5','grayscale(1) brightness(.8)'],['Raw concrete',[.13,.128,.122,.05],[1,.24],'a1','grayscale(.6) brightness(.95)'],['Dark stone',[.060,.062,.066,.02],[4,.13],'a4','grayscale(1) brightness(.7)']];
const SOFAS=[['Black',[.0076,.0074,.0073],'#1b1a19'],['Cognac',[.155,.058,.022],'#8f5330'],['Forest',[.016,.034,.024],'#2e4438'],['Ivory',[.46,.40,.32],'#d8cfbf']];
const swap=`<div class="swap"><div><h3>Floor <span id="fn"></span></h3><div class="r" id="fl">${FLOORS.map((f,i)=>`<button data-i="${i}" aria-label="${f[0]} floor" style="background-image:url(walk/${f[3]}p.jpg);filter:${f[4]}"></button>`).join('')}</div></div><div><h3>Sofa <span id="sn"></span></h3><div class="r" id="so">${SOFAS.map((f,i)=>`<button data-i="${i}" aria-label="${f[0]} leather" style="background-image:linear-gradient(135deg,#fff4,#0000 60%);background-color:${f[2]};background-blend-mode:normal"></button>`).join('')}</div></div></div>`;
// lamps that can be set: [name, colour of the light, swatch]
const LAMP={master:{c:[['Warm',[1,1,1],'#f3cfa0'],['Candle',[1.02,.56,.20],'#e08a3c'],['Daylight',[.80,1.03,1.45],'#dfe9f5'],['Dusk',[1.12,.36,.42],'#d9606a']],b:[['100%',1],['40%',.4],['10%',.1]]},red:{c:[['Dusk',[1,1,1],'#e2703a'],['Violet',[.62,.20,1.60],'#8a4be0'],['Crimson',[1.15,.13,.10],'#c4202a'],['Night blue',[.14,.40,1.65],'#2f63d8']],b:[['',1]]}},lc={master:[0,0],red:[0,0]};
const lamps=(z)=>`<div class="swap" data-z="${z}"><div><h3>Light <span class="cn"></span></h3><div class="r lc">${LAMP[z].c.map((f,i)=>`<button data-i="${i}" aria-label="${f[0]} light" style="background:${f[2]}"></button>`).join('')}</div></div>${LAMP[z].b.length>1?`<div><h3>Brightness <span class="bn"></span></h3><div class="r lb">${LAMP[z].b.map((f,i)=>`<button data-i="${i}" aria-label="${f[0]}" style="background:rgba(243,226,202,${[.95,.5,.17][i]})"></button>`).join('')}</div></div>`:''}</div>`;
const S=[
{id:'crag',ch:'Concept',ko:'콘셉트, Future Crag',cam:A(-3.5,4.7,1.95,-103,-.25,54,[-.1,-.5,0]),html:`<h2>Future</h2> <h2>Crag</h2><p>Raw rock meets sharp metal: a mountain ridge of the future, inside a home.</p>`},
{id:'dusk',ch:'Concept',ko:'콘셉트, 한강의 노을',cls:'shade',cam:A(.6,-.7,1.95,90,-.1,56,[0,.6,0]),html:`<div class="low"><h2>Red dusk, dark ridge</h2><p>The idea began with sunset over the Han River falling on a ridge of rock. Cold grey outside, warm light within.</p></div>`},
{id:'bars',ch:'Colour',ko:'컬러',cam:P(-2.4,2.6,1.7,196,2,[-.5,-.1,0]),flat:1,html:[['65','Quiet Gray','Floor, luminous ceilings, concrete walls','#b9babd','#15181a'],['20','Steel Gray','Hairline steel doors, curved partitions, window frames','#53565a','#fff'],['10','Black','Leather, solid stone','#2d2926','#fff'],['5','Dark Forest','Acoustic panels','#363230','#fff']].map(([n,a,b,c,k],i)=>`<div style="--i:${i};--w:${n}%;width:${n}%;background:${c};color:${k}"><b>${n}</b><span><em>${a}</em>${b}</span></div>`).join('')},
{id:'stone',ch:'Material',ko:'소재, 자연석',cls:'shade',cam:A(-1.6,.7,1.95,176,-.25,54,[-.45,0,0]),html:`<div class="low"><h2>Natural stone</h2><p>One rock at the centre of the living room, and stone again on both terraces, the kitchen island and the table.</p></div>`},
{id:'steel',ch:'Material',ko:'소재, 스테인리스와 크롬',cls:'shade',cam:A(-10.9,-.72,1.95,1,-.2,54,[1.7,0,0]),html:`<div class="low"><h2>Stainless steel, chrome</h2><p>Hairline steel wraps doors, cabinets and the oval dressing room. Every line of light runs down its grain.</p></div>`},
{id:'leather',ch:'Material',ko:'소재, 가죽',cls:'shade',cam:A(1.7,3.7,1.7,215,0,50,[-.4,-.25,0]),html:`<div class="low"><h2>Black leather</h2><p>de Sede DS-600, one long sofa that bends to face the river and the screen in turn.</p></div>`},
{id:'zones',ch:'Zoning',ko:'조닝',cam:TOP,rig:{...PLAN,draw:1,zone:1},lab:1,html:`<div class="top"><h2>Four zones on one level</h2></div><div id="key">${[['Public','#f0694a'],['Private','#4a63e8'],['Special','#dfe2e5'],['Service','#626b74']].map((k,i)=>`<div style="--i:${i}"><i style="--c:${k[1]}"></i>${k[0]}</div>`).join('')}</div>`},
{id:'ways',ch:'Zoning',ko:'동선',cam:TOP,rig:{...PLAN,draw:1,zone:0},way:1,lab:1,html:`<div class="top"><h2>One main line</h2><p>Entrance, living room, master bedroom, music studio. Everything else branches off it.</p></div>`},
{id:'plan',ch:'Design plan',ko:'디자인 플랜, 평면',cam:O([.4,.3,.9],126,-90,89.9,9.2,{sy:-.15}),rig:{...PLAN,draw:1,zone:0},dim:1,html:`<div class="top"><h2>Thirty metres, end to end</h2></div>`},
{id:'rise',ch:'Design plan',ko:'디자인 플랜, 솟아오르는 집',cam:O([.2,-.2,1.2],50,-108,47,24,{sy:-.06}),rig:{doll:1,top:3.5,ink:0,cap:1,draw:1,zone:0,ad:1.25},slow:3.6,sway:4,html:`<div class="top"><h2>From drawing to home</h2></div>`},
{id:'living',ch:'Rooms',ko:'거실',cls:'shade',dive:1,cam:A(5.9,2.0,1.95,181,-.1,52,[-.55,0,0]),at:[1,1.5],html:room('Living room','Two LED walls on one side, the Han River on the other. The sofa turns to both.',[['Sofa','de Sede DS-600'],['Speakers','Reflector Audio P15'],['Ceiling','4,400 mm, one 18.3 m light line']],1,1.5,swap)},
{id:'kitchen',ch:'Rooms',ko:'주방과 다이닝',cls:'shade',cam:A(-6.2,1.6,1.95,164,-.08,52,[-.45,.1,0]),html:room('Kitchen and dining','A split block of natural stone is the island. The table is stone too, set right at the river window.',[['Table and benches','Stone'],['Appliances','Gaggenau, Sub-Zero'],['Floor','Microcement']],-9,3.6)},
{id:'master',ch:'Rooms',ko:'마스터룸',cls:'shade',cam:A(4.9,-3.1,1.95,-22,.13,60,[.4,-.1,0]),html:room('Master bedroom','A curved steel wall folds around the bed. One button sets the colour and the level of the light.',[['Smart home','Light by scene'],['Wall','Stainless steel, floor to ceiling'],['Ceiling','Barrisol inside the curve']],6.4,-3.2,lamps('master'))},
{id:'studio',ch:'Rooms',ko:'뮤직 스튜디오',cls:'shade',cam:A(10.95,3.75,2.35,246,-.02,62,[-.4,-2.47,-.05],-92),html:room('Music studio','Quiet by construction.',[['Floor','Interface acoustic carpet tile, 10\u00a0mm'],['Walls','Melamine pyramid absorber, 102 mm, NRC 1.00 (proposed)'],['Sofa','de Sede DS-1025']],9.2,2.2)},
{id:'gym',ch:'Rooms',ko:'홈짐',cls:'shade',cam:A(12.4,-3.1,2.0,214,-.2,54,[-.45,-.3,0]),html:room('Home gym','Built to take the drop.',[['Floor','SPORTEC® style by KRAIBURG Relastec, 70\u00a0mm'],['Tested','29 dB less impact sound. 67%\u00a0shock absorption.'],['Source','Manufacturer lab data. DIN EN ISO 10140-3, DIN EN 14808.']],10.5,-4.6)},
{id:'dress',ch:'Rooms',ko:'드레스룸',cls:'shade',cam:A(14.09,.12,1.9,-90,-.42,62,[0,-1.2,0]),html:room('Dressing room','An oval of steel, lit from above by one stretched ceiling.',[['Walls','Hairline stainless steel'],['Ceiling','Oval Barrisol'],['Floor','Microcement']],14.2,-2.8)},
{id:'guesta',ch:'Rooms',ko:'게스트룸 A',cls:'shade',cam:A(-4.1,-4.35,1.95,151,.02,58,[-.9,.5,0]),html:room('Guest room A','The bedroom stays dark. Its light comes from the bathroom next door, the colour of a low sun.',[['Walls','Matt translucent panels, two of them lit'],['Bathroom','One luminous wall, sunlight colour'],['Sofa','Edra On the Rocks']],-6,-3)},
{id:'guestb',ch:'Rooms',ko:'게스트룸 B, 레드룸',cls:'shade',cam:A(-.3,-1.5,1.85,217,-.2,82,[-.25,-.25,0]),html:room('Guest room B','A room for cards and drinks. One round lamp fades out into the dark, in any colour.',[['Ceiling','Round Barrisol, 2,600 mm'],['Walls','Red paint'],['Smart home','Light by scene']],-1.8,-3,lamps('red'))},
{id:'walk',ch:'Walk',ko:'직접 걷기',cam:P(-10.3,-.74,1.6+.85,0,-1),walk:1,html:''},
{id:'visit',ch:'Walk',ko:'직접 걸어 보기',cam:P(-2.4,2.6,1.7,196,2,[-.5,-.1,0]),flat:1,html:`<div class="v"><canvas id="vq" aria-label="QR code"></canvas><div><h2>Now you walk</h2><p>Scan with your phone, or type the address on a computer.</p><p class="adr">clubgotohell.github.io<br>/eterno-tour/walk</p></div></div>`}
];
for(const s of S){const c=s.cam;if(c.p&&c.sh===undefined&&!s.walk){c.vf=c.vf||52;c.sh=Math.tan(-c.pitch*D)/Math.tan(c.vf*D/2);c.pitch=0}}   // every still is level
const box=$('#sc');for(const s of S){const e=document.createElement('section');e.id=s.id;if(s.cls)e.className=s.cls;e.innerHTML=s.html;e.setAttribute('aria-hidden','true');box.append(e);s.el=e}
const lab=$('#lab'),LB=L_ROOMS.map(([t,x,y])=>{const e=document.createElement('div');e.innerHTML=`<span>${t}</span>`;lab.append(e);return{e,p:[x,y,.95]}});
// ---------------------------------------------------------------- lines drawn on the plan
const cat=a=>{const o=[];for(let i=0;i<a.length-1;i++){const p=[a[Math.max(0,i-1)],a[i],a[i+1],a[Math.min(a.length-1,i+2)]];for(let k=0;k<12;k++){const t=k/12,q=j=>.5*(2*p[1][j]+(p[2][j]-p[0][j])*t+(2*p[0][j]-5*p[1][j]+4*p[2][j]-p[3][j])*t*t+(3*p[1][j]-p[0][j]-3*p[2][j]+p[3][j])*t*t*t);o.push([q(0),q(1)])}}o.push(a[a.length-1]);return o};
const svg=$('#svg'),NS='http://www.w3.org/2000/svg',mk=(c,w,g,delay,time)=>{const e=document.createElementNS(NS,'path');e.setAttribute('class',c);e.setAttribute('pathLength',1);svg.append(e);return{e,w,g,delay,time}};
const SV=[...sideWay.map((w,i)=>mk('s',cat(w),'way',2.6+i*.22,.8)),mk('m',cat(mainWay),'way',.7,2.6)];
const dimL=(a,b,n)=>mk('d',[a,b],'dim',.8+n*.25,1.1);SV.push(dimL([-14.93,8.35],[15.76,8.35],0),dimL([16.75,-6.7],[16.75,7.45],1));
for(const[x,y,h]of[[-14.93,8.35,0],[15.76,8.35,0],[16.75,-6.7,1],[16.75,7.45,1]])SV.push(mk('d',h?[[x-.22,y],[x+.22,y]]:[[x,y-.22],[x,y+.22]],'dim',.8,.4));
const DL=[['30,689 mm',.4,8.75],['14,152 mm',16.75,.4,1],['Ceiling height 4,400 mm',.6,3.45]].map(([t,x,y,v])=>{const e=document.createElement('div');e.innerHTML=`<span${v?' class="v"':''}>${t}</span>`;lab.append(e);return{e,p:[x,y,.95],dim:1}});LB.push(...DL);
const dot=document.createElementNS(NS,'circle');dot.setAttribute('r',7);svg.append(dot);
// ---------------------------------------------------------------- camera
let cur=-1,t0=0,dur=1,W=null,from=null,rf=null,mode='',snapA=0,look=[0,0],lv=[0,0],divers=0,now=0;const clock=()=>performance.now()/1000;
const asp=()=>innerWidth/innerHeight,tall=()=>asp()<.8,far=()=>tall()?1.2/asp():Math.max(1,1.72/asp());
const orb=(c,k=0)=>{k+=tall()?90:0;const R=c.R*far(),a=(c.az+k)*D,e=c.el*D;return{p:[c.t[0]+R*Math.cos(e)*Math.cos(a),c.t[1]+R*Math.cos(e)*Math.sin(a),c.t[2]+R*Math.sin(e)],yaw:c.az+k+180,pitch:-c.el,fov:c.fov,sy:tall()?.0:c.sy||0,near:Math.max(.05,R*.4)}};
const wrap=d=>((d+540)%360+360)%360-180;
const FOV=()=>asp()>1?2*Math.atan(Math.tan(.70)/Math.min(asp(),1.9))/D:1.15/D;
// the slow drift comes to rest after ten seconds, so a recording can loop from there
const REST=10,pose=(s,t)=>{const c=s.cam,q=Math.min(1,Math.max(0,t)/REST);if(c.R)return orb(c,(s.sway||0)*Math.sin(q*Math.PI/2));const k=.72*(1-(1-q)*(1-q));return{p:c.p.map((v,i)=>v+c.to[i]*k),yaw:c.yaw+(c.turn||0)*k,pitch:c.pitch,fov:FOV(),sy:0,sh:c.sh||0,vf:asp()>1&&c.vf?2*Math.atan(Math.tan(c.vf*D/2)*1.7778/Math.min(asp(),1.9)):0}};
const rigOf=s=>s.rig||null;
const lerpRig=(a,b,k,s,tt)=>{const o={doll:1};for(const n of['ink','cap','zone','ad'])o[n]=mix(a[n]??(n==='ad'?1.25:0),b[n]??(n==='ad'?1.25:0),k);o.top=mix(a.top,b.top,k);o.draw=1;return o};
function apply(g,tt,s){const r={doll:1,top:g.top,ink:g.ink,cap:g.cap,draw:g.draw??1,ad:g.ad||1.25,bg:[.0045,.005,.0056]};
 if(g.zone>0)r.zones=Z.map(([z,b],i)=>{const n=ZN.indexOf(z),a=s.id==='zones'?sat((tt-1.5-n*.55-(i%4)*.06)/.5):1;return{r:b,c:[...CZ[z],.86*ease(a)*g.zone]}}).filter(z=>z.c[3]>.01);return r}
const snap=$('#snap'),sx=snap.getContext('2d');
const shot=()=>new Promise(r=>{if(!W||W.hold||LITE){r();return}const f=W.after;W.after=()=>{W.after=f||null;const c=$('#c'),k=Math.min(1,1920/c.width);snap.width=c.width*k;snap.height=c.height*k;sx.drawImage(c,0,0,snap.width,snap.height);r()}});
let gen=0,cam=null;
if(tall()&&matchMedia('(pointer:coarse)').matches||Q.has('phone')){const m=document.createElement('img');m.src='site/rise_p.jpg';m.alt='';m.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover';S.find(s=>s.id==='rise').el.prepend(m);lab.classList.add('t')}
async function go(i,cut){i=Math.max(0,Math.min(S.length-1,i));if(i===cur)return;const a=S[cur],b=S[i],my=++gen;cur=i;
 S.forEach((s,j)=>{s.el.classList.toggle('on',j===i);s.el.setAttribute('aria-hidden',j!==i);s.el.inert=j!==i});if(a)a.el.classList.toggle('up',i>S.indexOf(a));b.el.classList.remove('up');
 document.body.classList.toggle('stage',LITE||!b.walk);lab.dataset.s=b.id;const fly=a&&a.cam.R&&(b.cam.R||b.dive),d=cut||still||!a?0:fly?(b.slow||(b.dive?2.6:1.5)):1.1;
 document.documentElement.style.setProperty('--d',(cut?0:fly?d*.62:b.flat?0:.75)+'s');dispatchEvent(new CustomEvent('home:step',{detail:i}));if(!W)return;
 if(!fly&&d){await shot();if(my!==gen)return;snapA=1.0;snap.style.opacity=1}
 look=[0,0];lv=[0,0];from=fly&&cam?{...cam,p:[...cam.p],o:a.cam}:null;rf=fly?{...(a.rig),...(rigNow||{})}:null;t0=clock();dur=d;mode=fly?(b.dive?'dive':'fly'):'';if(b.walk){W.reset();W.rig=null;const c=b.cam;Object.assign(W.S,{x:c.p[0],y:c.p[1],eye:c.p[2],yaw:c.yaw*D,ty:c.yaw*D,pitch:c.pitch*D,tp:c.pitch*D})}}
let rigNow=null;
function tick(dt){const s=S[cur];if(!s)return;if(fa){fa.t=Math.min(1,fa.t+dt/.7);const k=ease(fa.t);W.FIN.sofa=fa.a.map((v,i)=>mix(v,fa.b[i],k));if(fa.t>=1)fa=null}const t=clock()-t0;if(snapA>0){snapA=Math.max(0,snapA-dt/(s.walk?1.2:1.0));snap.style.opacity=ease(snapA)}if(s.walk){rigNow=null;return}
 let p=pose(s,Math.max(0,t-(mode?dur:0))),g=rigOf(s),dive=0;
 if(mode&&t<dur){const k=ease(sat(t/dur));
  if(mode==='fly'){const A=from.o,B=s.cam,c={t:A.t.map((v,i)=>mix(v,B.t[i],k)),R:Math.exp(mix(Math.log(A.R),Math.log(B.R),k)),az:A.az+wrap(B.az-A.az)*k,el:mix(A.el,B.el,k),fov:mix(A.fov,B.fov,k),sy:tall()?0:mix(A.sy||0,B.sy||0,k)};p=orb(c);g=lerpRig(rf,s.rig,k);
   // the walls grow only after the camera has started to lean
   const up=S[cur].id==='rise';if(up){const h=ease(sat((t/dur-.28)/.62));const lo=ease(sat(t/dur/.26));g.top=mix(mix(2.7,1.0,lo),s.rig.top,h);g.ink=1-ease(sat((t/dur-.34)/.5))}else if(rf.top>2)g.ink=mix(rf.ink||0,1,ease(sat(k*1.4)))}
  else{ // down through the open top, eyes on the room all the way
   const B=s.cam,y=B.yaw*D,q=B.pitch*D,T1=[B.p[0]+Math.cos(y)*Math.cos(q)*4,B.p[1]+Math.sin(y)*Math.cos(q)*4,B.p[2]+Math.sin(q)*4],kz=ease(sat(t/dur*1.02)),pp=from.p.map((v,i)=>mix(v,B.p[i],i===2?Math.pow(k,1.25):k)),tg=from.o.t.map((v,i)=>mix(v,T1[i],kz)),d=tg.map((v,i)=>v-pp[i]);
   const vf=pose(s,0);p={p:pp,yaw:Math.atan2(d[1],d[0])/D,pitch:Math.atan2(d[2],Math.hypot(d[0],d[1]))/D,fov:mix(from.fov,vf.vf?vf.vf/D:FOV(),k),sy:mix(from.sy||0,vf.sh||0,k)};g={...S.find(q=>q.id==='rise').rig,top:mix(rf.top||3.5,4.4,sat(k*1.6-.6))};dive=1}
 }else if(mode==='dive'){mode='x';shot().then(()=>{if(mode==='x')mode='';snapA=1;snap.style.opacity=1});g={...S.find(q=>q.id==='rise').rig,top:4.4};dive=1}
 else if(mode==='x'){g={...S.find(q=>q.id==='rise').rig,top:4.4};dive=1}
 else if(!mode&&g&&(s.id==='zones'||(s.id==='plan'&&!from)))g={...g,draw:still?1:sat(t/2.2)};
 lv=lv.map((v,i)=>v+(look[i]-v)*(1-Math.exp(-dt*8)));cam=p;rigNow=g;
 Object.assign(W.S,{x:p.p[0],y:p.p[1],eye:p.p[2]});const yaw=p.yaw+(g&&!dive?0:lv[0]),pit=Math.max(-89.9,Math.min(60,p.pitch+(g&&!dive?0:lv[1])));W.S.yaw=W.S.ty=yaw*D;W.S.pitch=W.S.tp=pit*D;
 if(g){const r=apply(g,t,s);r.fov=p.fov*D;r.sy=p.sy;r.near=p.near?Math.max(.05,Math.min(p.near,(p.p[2]-5.4)*.45)):Math.max(.05,(p.p[2]-5.4)*.4);W.rig=r}else W.rig=p.sh||p.vf?{sh:p.sh,vf:p.vf}:{}}
const pr=(q)=>{const v=W.vp,w=v[3]*q[0]+v[7]*q[1]+v[11]*q[2]+v[15];return[((v[0]*q[0]+v[4]*q[1]+v[8]*q[2]+v[12])/w*.5+.5)*innerWidth,(.5-(v[1]*q[0]+v[5]*q[1]+v[9]*q[2]+v[13])/w*.5)*innerHeight]};
function over(){if(!W.vp)return;const s=S[cur];if(!s)return;const t=clock()-t0,on=s.lab||s.dim;for(const l of LB){const v=(l.dim?s.dim:s.lab)&&t>(s.id==='zones'?1.7:.5);l.e.classList.toggle('on',!!v);if(on){const q=pr(l.p);l.e.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`}}
 svg.style.opacity=s.way||s.dim?1:0;if(!(s.way||s.dim))return;for(const l of SV){const k=s[l.g]?still?1:ease(sat((t-l.delay)/l.time)):0;l.e.style.display=k?'':'none';if(k){l.e.setAttribute('d','M'+l.w.map(p=>pr([p[0],p[1],1.0]).map(v=>v.toFixed(1)).join(' ')).join('L'));l.e.style.strokeDasharray='1 1';l.e.style.strokeDashoffset=1-k}}
 dot.style.display=s.way?'':'none';if(s.way){const w=SV[sideWay.length].w,k=still?1:t<3.4?ease(sat((t-.7)/2.6)):1,f=k*(w.length-1),i=Math.min(w.length-2,f|0),q=pr([mix(w[i][0],w[i+1][0],f-i),mix(w[i][1],w[i+1][1],f-i),1.0]);dot.setAttribute('cx',q[0]);dot.setAttribute('cy',q[1])}}
// ---------------------------------------------------------------- exchanging finishes
let fa=null,fc=[0,0];const press=()=>{$$('#fl button').forEach((b,i)=>b.setAttribute('aria-pressed',i===fc[0]));$$('#so button').forEach((b,i)=>b.setAttribute('aria-pressed',i===fc[1]));$('#fn').textContent=FLOORS[fc[0]][0];$('#sn').textContent=SOFAS[fc[1]][0]};
async function finish(k,i){i=(i+4)%4;if(fc[k]===i)return;fc[k]=i;press();dispatchEvent(new CustomEvent('home:finish',{detail:{f:fc[0],s:fc[1]}}));if(!W||LITE)return;if(!k){await shot();snapA=1;snap.style.opacity=1;W.FIN.floor=FLOORS[i][1];W.FIN.fly=FLOORS[i][2]}else fa={a:[...W.FIN.sofa],b:SOFAS[i][1],t:0}}
$('#fl').onclick=e=>{const b=e.target.closest('button');if(b)finish(0,+b.dataset.i)};$('#so').onclick=e=>{const b=e.target.closest('button');if(b)finish(1,+b.dataset.i)};press();
// the lamps of a room: colour and level
const lpress=z=>{const e=document.querySelector(`.swap[data-z=${z}]`),L=LAMP[z],[c,b]=lc[z];e.querySelectorAll('.lc button').forEach((q,i)=>q.setAttribute('aria-pressed',i===c));e.querySelector('.cn').textContent=L.c[c][0];const n=e.querySelector('.bn');if(n){e.querySelectorAll('.lb button').forEach((q,i)=>q.setAttribute('aria-pressed',i===b));n.textContent=L.b[b][0]}};
function lamp(z,k,i,quiet){const n=k?LAMP[z].b.length:LAMP[z].c.length;if(!(i>=0&&i<n))return;lc[z][k]=i;lpress(z);if(!quiet)dispatchEvent(new CustomEvent('home:lamp',{detail:{z,c:lc[z][0],b:lc[z][1]}}));if(W&&W.ZW){const q=LAMP[z].b[lc[z][1]][1];W.ZW[z]=LAMP[z].c[lc[z][0]][1].map(v=>v*q)}}
for(const z in LAMP){const e=document.querySelector(`.swap[data-z=${z}]`);e.onclick=v=>{const b=v.target.closest('button');if(b)lamp(z,b.parentNode.classList.contains('lb')?1:0,+b.dataset.i)};lpress(z)}
if(window.QR){const c=QR('https://clubgotohell.github.io/eterno-tour/walk'),q=$('#vq');q.width=c.width;q.height=c.height;q.getContext('2d').drawImage(c,0,0)}
// ---------------------------------------------------------------- hands
let pd=null,mv=0;const cv=$('#c');cv.addEventListener('pointerdown',e=>{pd=[e.clientX,e.clientY];mv=0});addEventListener('pointermove',e=>{if(!pd||S[cur]?.walk)return;HOME.look(e.clientX-pd[0],e.clientY-pd[1]);mv+=Math.abs(e.clientX-pd[0]);pd=[e.clientX,e.clientY]});addEventListener('pointerup',()=>pd=null);
const HOME=window.HOME={S,scenes:S.map(({id,ch,ko,walk})=>({id,ch,ko,walk:!!walk})),count:S.length,get step(){return cur},go,next(){cur<S.length-1?go(cur+1):0},prev(){cur>0?go(cur-1):0},get finishes(){return{f:fc[0],s:fc[1]}},finish:(k,d)=>finish(k,fc[k]+d),lamp,get lamps(){return lc},set(f,s){fc=[f,s];press();if(W){W.FIN.floor=FLOORS[f][1];W.FIN.fly=FLOORS[f][2];W.FIN.sofa=[...SOFAS[s][1]]}},
 look(x,y){if(S[cur]?.walk)return W&&W.look(x,y);look=[Math.max(-70,Math.min(70,look[0]+x*.16)),Math.max(-35,Math.min(35,look[1]+y*.16))]},joy(x,y){W&&W.joy(x,y)},door(){W&&W.knock&&W.knock()},hold(v){if(!W){HOME.held=v;return}W.hold=v?1:0;const f=W.film;if(f)v?f.pause():f.play().catch(()=>{})},get ready(){return!!(W&&W.ready)}};
if(window===parent)addEventListener('keydown',e=>{if(S[cur]?.walk&&!['PageDown','PageUp'].includes(e.key))return;if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();HOME.next()}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();HOME.prev()}});
go(+(Q.get('s')||0),1);
// recordings play behind this page: no engine, just the same camera sums so that names and lines sit where they belong
if(LITE){document.documentElement.classList.add('lite');const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];let last=0;
 window.WALK={lite:1,render:1,ready:1,S:{},FIN:{sofa:[0,0,0]},rig:null,film:null,reset(){},look(){},joy(){}};
 const see=()=>{const s=WALK.S,g=WALK.rig;if(!g||!g.fov)return;const cp=Math.cos(s.pitch),f=[Math.cos(s.yaw)*cp,Math.sin(s.yaw)*cp,Math.sin(s.pitch)],r=nm(cr(f,[0,0,1])),u=cr(r,f),p=[s.x,s.y,s.eye],t=1/Math.tan(g.fov/2);WALK.vp=mul(new Float32Array([t/asp(),0,0,0,0,t,0,0,0,-(g.sy||0),-1,-1,0,0,-.1,0]),new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dt(r,p),-dt(u,p),dt(f,p),1]))};
 const go=t=>{requestAnimationFrame(go);const d=Math.min(.05,(t-last)/1000);last=t;if(W&&!W.hold){tick(d);see()}};requestAnimationFrame(go)}
const iv=setInterval(()=>{if(!window.WALK||!WALK.render)return;clearInterval(iv);W=WALK;W.tick=tick;const st=()=>{over();W.after||(W.after=null)};const lp=()=>{requestAnimationFrame(lp);if(!W.hold)over()};lp();const c=cur;cur=-1;go(c,1);if(HOME.held)HOME.hold(1);
 if(!W.small&&!LITE)hiThumb()},60);
function hiThumb(){for(const b of $$('#fl button'))b.style.backgroundImage=b.style.backgroundImage.replace('p.jpg','.jpg')}
})();
