/* QR code, version 3-L or 5-L, byte mode (up to 53 or 106 bytes). */
window.QR=(function(){
  const EXP=[],LOG=[];let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285}
  const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
  function ecc(d,n){let g=[1];for(let i=0;i<n;i++){const h=Array(g.length+1).fill(0);g.forEach((c,j)=>{h[j]^=c;h[j+1]^=mul(c,EXP[i])});g=h}
    const r=d.concat(Array(n).fill(0));for(let i=0;i<d.length;i++){const f=r[i];if(f)g.forEach((c,j)=>r[i+j]^=mul(c,f))}return r.slice(d.length)}
  const MASK=[(r,c)=>(r+c)%2==0,(r,c)=>r%2==0,(r,c)=>c%3==0,(r,c)=>(r+c)%3==0,(r,c)=>((r>>1)+(c/3|0))%2==0,(r,c)=>r*c%2+r*c%3==0,(r,c)=>(r*c%2+r*c%3)%2==0,(r,c)=>((r+c)%2+r*c%3)%2==0];
  function make(text){
    const b=[...new TextEncoder().encode(text)];if(b.length>106)throw Error('too long');const big=b.length>53,N=big?37:29,D=big?108:55,E=big?26:15,AL=N-7;
    let bits='0100'+b.length.toString(2).padStart(8,'0')+b.map(v=>v.toString(2).padStart(8,'0')).join('')+'0000';while(bits.length%8)bits+='0';
    const d=bits.match(/.{8}/g).slice(0,D).map(v=>parseInt(v,2));for(let i=0;d.length<D;i++)d.push(i%2?17:236);
    const all=d.concat(ecc(d,E)).map(v=>v.toString(2).padStart(8,'0')).join('')+'0000000';
    let best=null,score=1e9;
    for(let m=0;m<8;m++){
      const M=[...Array(N)].map(()=>Array(N).fill(null)),set=(r,c,v)=>{if(r>=0&&c>=0&&r<N&&c<N)M[r][c]=v?1:0};
      for(const[R,C]of[[0,0],[0,N-7],[N-7,0]])for(let r=-1;r<8;r++)for(let c=-1;c<8;c++)set(R+r,C+c,r>=0&&r<7&&c>=0&&c<7&&(r%6==0||c%6==0||(r>1&&r<5&&c>1&&c<5)));
      for(let i=8;i<N-8;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
      for(let r=-2;r<3;r++)for(let c=-2;c<3;c++)set(AL+r,AL+c,Math.max(Math.abs(r),Math.abs(c))!=1);
      let f=(1<<3|m),e=f<<10;for(let i=14;i>9;i--)if(e>>i&1)e^=0x537<<(i-10);const F=((f<<10|e)^0x5412);
      const bit=i=>F>>i&1;
      for(let i=0;i<6;i++)set(i,8,bit(i));set(7,8,bit(6));set(8,8,bit(7));set(8,7,bit(8));for(let i=9;i<15;i++)set(8,14-i,bit(i));
      for(let i=0;i<8;i++)set(8,N-1-i,bit(i));for(let i=8;i<15;i++)set(N-15+i,8,bit(i));set(N-8,8,1);
      let k=0,up=true;for(let c=N-1;c>0;c-=2){if(c==6)c--;for(let i=0;i<N;i++){const r=up?N-1-i:i;for(const q of[c,c-1])if(M[r][q]===null){M[r][q]=(+all[k++])^(MASK[m](r,q)?1:0)}}up=!up}
      let s=0,dark=0;for(let r=0;r<N;r++)for(let c=0;c<N;c++){dark+=M[r][c];if(r&&c&&M[r][c]==M[r-1][c]&&M[r][c]==M[r][c-1]&&M[r][c]==M[r-1][c-1])s+=3}
      for(const L of[M,M[0].map((_,c)=>M.map(r=>r[c]))])for(const r of L){const t=r.join('');for(const w of t.match(/0{5,}|1{5,}/g)||[])s+=w.length-2;if(/10111010000|00001011101/.test(t))s+=40}
      s+=10*Math.floor(Math.abs(dark/N/N*100-50)/5);if(s<score){score=s;best=M}
    }
    return best}
  return function(text,fg='#000',bg='#fff'){const M=make(text),N=M.length,c=document.createElement('canvas');c.width=c.height=N+8;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,N+8,N+8);g.fillStyle=fg;M.forEach((r,y)=>r.forEach((v,x)=>v&&g.fillRect(x+4,y+4,1,1)));return c}
})();
