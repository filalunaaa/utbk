import json,numpy as np
from scipy.stats import chi2
D=json.load(open('sx2_check_data.json'));MINE=5
def sx2(rows,items,th,pr):
    Y=np.array(rows);N,k=Y.shape;a=np.array([i['a'] for i in items]);b=np.array([i['b'] for i in items])
    P=1/(1+np.exp(-a[:,None]*(th[None,:]-b[:,None])));P=np.clip(P,1e-12,1-1e-12)
    def dist(idx):                      # Lord-Wingersky via konvolusi polinom per node
        out=[]
        for q in range(len(th)):
            d=np.array([1.0])
            for j in idx:d=np.convolve(d,[1-P[j,q],P[j,q]])
            out.append(d)
        return np.array(out)             # (Q, n+1)
    full=dist(range(k));S=Y.sum(1);res=[]
    for i in range(k):
        ex=dist([j for j in range(k) if j!=i]);cells=[];cur=[0,0,0.0]
        for s in range(1,k):
            m=S==s;Ns=m.sum()
            if Ns==0:continue
            E=(pr*P[i]*ex[:,s-1]).sum()/(pr*full[:,s]).sum()
            cur[0]+=Ns;cur[1]+=Y[m,i].sum();cur[2]+=Ns*E
            if cur[2]>=MINE and cur[0]-cur[2]>=MINE:cells.append(cur);cur=[0,0,0.0]
        if cur[0]>0:
            if cells:cells[-1]=[cells[-1][0]+cur[0],cells[-1][1]+cur[1],cells[-1][2]+cur[2]]
            else:cells.append(cur)
        df=len(cells)-3
        if df<1:res.append((None,None,None));continue
        st=sum(n*(o/n-e/n)**2/((e/n)*(1-e/n)) for n,o,e in cells);res.append((st,df,chi2.sf(st,df)))
    return res
for c in D[:3]:
    ref=sx2(c['rows'],c['items'],np.array(c['nodes']),np.array(c['prior']));js=c['js']
    ds=max(abs(r[0]-j['stat']) for r,j in zip(ref,js));dp=max(abs(r[2]-j['p']) for r,j in zip(ref,js));same_df=all(r[1]==j['df'] for r,j in zip(ref,js))
    print(c['name'],'k=',len(js),'maks|selisih stat|=%.2e'%ds,'maks|selisih p|=%.2e'%dp,'df identik:',same_df,'| contoh stat/df/p JS:',round(js[0]['stat'],3),js[0]['df'],round(js[0]['p'],4))
cs=D[3]['cases'];print('chi2 sf: maks|selisih|=%.2e'%max(abs(chi2.sf(c['x'],c['df'])-c['js']) for c in cs))
