import {eapScore} from './eap.ts';import {makeRng} from './gen.mjs';import fs from 'fs';
const R=makeRng(777),out=[];
for(const [k,label] of [[20,'k=20'],[40,'k=40']]){
  const items=Array.from({length:k},()=>({a:.65+R.u()*1.85,b:-1.5+R.u()*3}));
  let n=2000,e=[],sdPost=[],cov=0,unav=0;
  for(let i=0;i<n;i++){const th=R.randn();const resp=items.map(it=>R.u()<1/(1+Math.exp(-it.a*(th-it.b)))?1:0);
    const r=eapScore(resp,items);e.push({th,est:r.theta});sdPost.push(r.se);if(Math.abs(r.theta-th)<=1.96*r.se)cov++;}
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;const rmse=Math.sqrt(mean(e.map(x=>(x.est-x.th)**2)));
  // EAP menyusut ke 0: regresi theta_benar pada theta_est harus ~ 1 (kalibrasi posterior), bukan korelasi dgn theta_benar saja
  const mx=mean(e.map(x=>x.est)),my=mean(e.map(x=>x.th));const slope=e.reduce((s,x)=>s+(x.est-mx)*(x.th-my),0)/e.reduce((s,x)=>s+(x.est-mx)**2,0);
  const corr=e.reduce((s,x)=>s+(x.est-mx)*(x.th-my),0)/Math.sqrt(e.reduce((s,x)=>s+(x.est-mx)**2,0)*e.reduce((s,x)=>s+(x.th-my)**2,0));
  out.push({label,n,rmse:+rmse.toFixed(4),mean_posterior_sd:+mean(sdPost).toFixed(4),corr:+corr.toFixed(4),slope_true_on_est:+slope.toFixed(4),coverage95_posterior_interval:+(cov/n).toFixed(4)});
}
console.log(JSON.stringify(out,null,1));
// kasus tepi: semua benar, semua salah, terlalu sedikit butir, butir tanpa parameter
const its=Array.from({length:20},(_,i)=>({a:1,b:-1+i*.1}));
console.log('semua benar',eapScore(its.map(()=>1),its));console.log('semua salah',eapScore(its.map(()=>0),its));
console.log('3 terjawab',eapScore(its.map((_,i)=>i<3?1:null),its));
console.log('butir tanpa parameter diabaikan',eapScore(its.map(()=>1),its.map((x,i)=>i<10?null:x)).used);
fs.writeFileSync('eap_test_results.json',JSON.stringify(out,null,1));
