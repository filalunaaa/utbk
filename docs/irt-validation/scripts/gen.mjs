export function mulberry32(seed){let t=seed>>>0;return()=>{t+=0x6D2B79F5;let r=Math.imul(t^(t>>>15),1|t);r^=r+Math.imul(r^(r>>>7),61|r);return((r^(r>>>14))>>>0)/4294967296;};}
export function makeRng(seed){const u=mulberry32(seed);return {u,randn:()=>{let a=0,b=0;while(!a)a=u();while(!b)b=u();return Math.sqrt(-2*Math.log(a))*Math.cos(2*Math.PI*b);}};}
export function genData({seed,N,k,aLo=.65,aHi=1.9,bLo=-1.5,bHi=1.5,missing=0}){
  const R=makeRng(seed),items=Array.from({length:k},(_,j)=>({id:'I'+String(j+1).padStart(2,'0'),a:aLo+R.u()*(aHi-aLo),b:bLo+R.u()*(bHi-bLo)}));
  const theta=Array.from({length:N},R.randn);
  const rows=theta.map(t=>items.map(it=>{const p=1/(1+Math.exp(-it.a*(t-it.b)));const y=R.u()<p?1:0;return (missing>0&&R.u()<missing)?null:y;}));
  return {items,theta,rows};
}
export function summaries(rows,k){return Array.from({length:k},(_,j)=>{const o=rows.map(r=>r[j]).filter(v=>v!==null);const c=o.reduce((s,v)=>s+v,0);return {id:'I'+String(j+1).padStart(2,'0'),nomor_soal:j+1,n:o.length,correct:c,incorrect:o.length-c};});}
// Generator alternatif untuk uji sensitivitas model-fit. mode: 'null' (2PL), '3pl' (guessing c), 'md' (2D kompensatoris, korelasi rho)
export function genAlt({seed,N,k,mode,c=0.15,rho=0.5,aLo=.65,aHi=2.5,bLo=-1.5,bHi=1.5}){
  const R=makeRng(seed),items=Array.from({length:k},()=>({a:aLo+R.u()*(aHi-aLo),b:bLo+R.u()*(bHi-bLo)}));
  const rows=[];
  for(let n=0;n<N;n++){
    const t1=R.randn(),t2=rho*t1+Math.sqrt(1-rho*rho)*R.randn();
    rows.push(items.map((it,j)=>{
      let p;
      if(mode==='3pl')p=c+(1-c)/(1+Math.exp(-it.a*(t1-it.b)));
      else if(mode==='md'){const a1=j<k/2?it.a:.3*it.a,a2=j<k/2?.3*it.a:it.a;p=1/(1+Math.exp(-(a1*t1+a2*t2-it.a*it.b)));}
      else p=1/(1+Math.exp(-it.a*(t1-it.b)));
      return R.u()<p?1:0;}));
  }
  return {items,rows};
}
