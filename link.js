/* A line between the big screen and the phone that works across different networks.
   Both ends open a secure WebSocket to public MQTT relays (several at once, copies are dropped). What travels is encrypted with a key that exists only in
   the QR code, so a relay sees neither the scene number nor who is talking. Nothing is stored on the relays (no retained messages, QoS 0). */
(()=>{
const HOSTS=window.LINK_HOSTS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt','wss://test.mosquitto.org:443/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const T=new TextEncoder,U=new TextDecoder,rnd=n=>crypto.getRandomValues(new Uint8Array(n)),b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,''),un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const str=s=>{const b=T.encode(s);return[b.length>>8,b.length&255,...b]},pack=(h,body)=>{const l=[];let n=body.length;do{let d=n%128;n=n>>7;l.push(n?d|128:d)}while(n);const o=new Uint8Array(1+l.length+body.length);o[0]=h;o.set(l,1);o.set(body,1+l.length);return o};
function mqtt(url,topic,onmsg,onup){let ws,ping,buf=new Uint8Array(0),up=0,wait=1500,dead=0,guard;
 const open=()=>{if(dead)return;try{ws=new WebSocket(url,'mqtt')}catch(e){return}ws.binaryType='arraybuffer';guard=setTimeout(()=>{if(!up)try{ws.close()}catch(e){}},9000);
  ws.onopen=()=>{buf=new Uint8Array(0);ws.send(pack(0x10,[...str('MQTT'),4,2,0,30,...str('e'+b64(rnd(9)))]))};
  ws.onmessage=e=>{const a=new Uint8Array(e.data),n=new Uint8Array(buf.length+a.length);n.set(buf);n.set(a,buf.length);buf=n;for(;;){if(buf.length<2)return;let l=0,m=1,i=1,b;do{if(i>=buf.length)return;b=buf[i++];l+=(b&127)*m;m*=128}while(b&128&&i<5);if(buf.length<i+l)return;const t=buf[0]>>4,p=buf.slice(i,i+l);buf=buf.slice(i+l);
   if(t===2){if(p[1]){ws.close();return}ws.send(pack(0x82,[0,1,...str(topic),0]))}
   else if(t===9){up=1;wait=1500;clearInterval(ping);ping=setInterval(()=>{try{ws.send(new Uint8Array([0xC0,0]))}catch(e){}},20000);onup()}
   else if(t===3){const k=(p[0]<<8)|p[1];onmsg(p.slice(2+k))}}};
  ws.onclose=()=>{clearTimeout(guard);clearInterval(ping);const was=up;up=0;if(was)onup();if(!dead){setTimeout(open,wait);wait=Math.min(15000,wait*1.7)}};ws.onerror=()=>{}};
 open();return{get up(){return up},send(topic,data){if(up&&ws.bufferedAmount<65536)ws.send(pack(0x30,[...str(topic),...data]))},close(){dead=1;try{ws.close()}catch(e){}},kick(){if(!up&&ws&&ws.readyState>1){wait=1500;open()}}}}
// LINK(code, 'screen'|'phone', {msg(object, from), up(count)})
window.LINK=async(code,role,on)=>{const[room,k]=code.split('.'),key=await crypto.subtle.importKey('raw',un(k),'AES-GCM',false,['encrypt','decrypt']),mine=role==='screen'?'s':'c',theirs=mine==='s'?'c':'s',base='r/'+room+'/',id=b64(rnd(6)),seen=new Map;let n=0;
 const got=async raw=>{try{const o=JSON.parse(U.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12),additionalData:T.encode(theirs)},key,raw.slice(12)))),last=seen.get(o.id)||0;if(!(o.n>last))return;if(seen.size>40)seen.clear();seen.set(o.id,o.n);on.msg(o.m,o.who||o.id)}catch(e){}};
 const L=HOSTS.map(h=>mqtt(h,base+theirs,got,()=>on.up&&on.up(L.filter(x=>x.up).length)));
 return{get up(){return L.filter(x=>x.up).length},get detail(){return L.map((x,i)=>HOSTS[i].split('/')[2]+' '+x.up)},async send(m,who){const iv=rnd(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:T.encode(mine)},key,T.encode(JSON.stringify({id,n:++n,who,m})))),d=new Uint8Array(12+c.length);d.set(iv);d.set(c,12);for(const x of L)x.send(base+mine,d);},close(){L.forEach(x=>x.close())},kick(){L.forEach(x=>x.kick())}}};
window.LINK.code=()=>b64(rnd(12))+'.'+b64(rnd(16));
})();
