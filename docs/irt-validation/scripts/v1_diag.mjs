import {calibrate2PL} from './core_prod.ts';
import {genData,summaries} from './gen.mjs';
const N=300,k=20;
// (1) Apakah butir yang gagal M-step memang butir yang akan gagal gerbang (<30 benar/salah)?
let fails=0,failOnGateItem=0;const det=[];
for(let s=0;s<30;s++){
  const d=genData({seed:2000+s,N,k,aLo:.65,aHi:3.5,bLo:-2.5,bHi:2.5});const sm=summaries(d.rows,k);
  const r=calibrate2PL(d.rows,sm);
  if(!r.converged&&r.failure){const m=r.failure.match(/butir ke-(\d+)/);if(m){const j=+m[1]-1;fails++;const bad=sm[j].correct<30||sm[j].incorrect<30;if(bad)failOnGateItem++;
    det.push({seed:2000+s,item:j+1,correct:sm[j].correct,incorrect:sm[j].incorrect,true_a:+d.items[j].a.toFixed(2),true_b:+d.items[j].b.toFixed(2),reason:r.failure.split(': ')[1]});}}
}
console.log('M-step failures',fails,'on items failing the 30/30 gate:',failOnGateItem);console.table(det);
// (2) Domain operasional: hanya dataset yang lolos gerbang. a .65-3.0, b -1.5..1.5 (butir sulit-mudah wajar), N=300 dan 400
function gated(label,cfg,tries){
  let pass=0,conv=0,boundary=0,seOK=0,fl=[];
  for(let s=0;s<tries;s++){
    const d=genData({...cfg,seed:5000+s});const sm=summaries(d.rows,cfg.k);
    const ok=sm.every(x=>x.n>=Math.max(200,Math.ceil(cfg.N*.7))&&x.correct>=30&&x.incorrect>=30);
    if(!ok)continue;pass++;
    const r=calibrate2PL(d.rows,sm);if(r.converged)conv++;else fl.push(r.failure);
    if(r.converged){boundary+=r.rawItems.filter(x=>x.a>=4.99||x.a<=.051).length;if(r.standardErrors.status==='computed')seOK++;}
  }
  console.log(label,{tries,gatePass:pass,converged:conv,boundaryItems:boundary,seComputed:seOK,failures:fl});
}
gated('N300 k20 a.65-3.0 b+-1.5',{N:300,k:20,aLo:.65,aHi:3.0,bLo:-1.5,bHi:1.5},40);
gated('N300 k20 a.65-3.0 b+-1.8',{N:300,k:20,aLo:.65,aHi:3.0,bLo:-1.8,bHi:1.8},40);
