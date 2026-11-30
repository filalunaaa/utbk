import json, numpy as np, glob, sys
from scipy.optimize import minimize
from scipy.special import logsumexp, expit

def make_grid(lo,hi,step):
    n=int(round((hi-lo)/step))+1
    th=lo+step*np.arange(n); w=np.exp(-.5*th**2); return th, w/w.sum()
class Model:
    def __init__(s,rows,th,pr):
        Y=np.array([[np.nan if v is None else v for v in r] for r in rows],float)
        s.M=~np.isnan(Y); s.Y=np.where(s.M,Y,0.); s.th=th; s.lpr=np.log(pr)
    def pars(s,x): k=len(x)//2; return x[:k],x[k:]   # c (intercept), d (slope)
    def logp(s,x):
        c,d=s.pars(x); eta=c[:,None]+d[:,None]*s.th[None,:]
        return -np.logaddexp(0,-eta), -np.logaddexp(0,eta), expit(eta)
    def ll_post(s,x):
        lp,lq,p=s.logp(x)
        L=s.lpr[None,:]+(s.Y*s.M)@lp+((1-s.Y)*s.M)@lq
        lse=logsumexp(L,axis=1); W=np.exp(L-lse[:,None]); return lse.sum(),W,p
    def ll(s,x): return s.ll_post(x)[0]
    def grad(s,x):
        _,W,p=s.ll_post(x)
        R=(s.Y*s.M).T@W; n=s.M.T.astype(float)@W
        res=R-n*p; return np.concatenate([res.sum(1),(res*s.th[None,:]).sum(1)])
def hess_fd(m,x,h=1e-5):
    n=len(x);H=np.zeros((n,n))
    for i in range(n):
        e=np.zeros(n);e[i]=h;H[:,i]=(m.grad(x+e)-m.grad(x-e))/(2*h)
    return (H+H.T)/2
def se_ab(Icov,x):
    k=len(x)//2;c=x[:k];d=x[k:];a=d;b=-c/d
    sa=np.sqrt(np.diag(Icov)[k:]);sb=np.zeros(k)
    for j in range(k):
        g=np.array([-1/a[j],-b[j]/a[j]]);C=np.array([[Icov[j,j],Icov[j,k+j]],[Icov[k+j,j],Icov[k+j,k+j]]]);sb[j]=np.sqrt(g@C@g)
    return sa,sb
th61,pr61=make_grid(-4.5,4.5,.15)
th241,pr241=make_grid(-6,6,.05)
res={}
for f in sorted(glob.glob('data_*.json')):
    D=json.load(open(f));name=D['config']['name'];k=D['config']['k'];N=D['config']['N']
    ra=np.array([i['a'] for i in D['rawItems']]);rb=np.array([i['b'] for i in D['rawItems']])
    x_js=np.concatenate([-ra*rb,ra]);m=Model(D['rows'],th61,pr61)
    r={'N':N,'k':k,'js_converged':D['converged'],'js_iter':D['iterations']}
    g=m.grad(x_js);H=hess_fd(m,x_js);Iobs=-H
    ev=np.linalg.eigvalsh(Iobs);r['grad_max_abs']=float(np.abs(g).max());r['hess_min_eig']=float(ev.min())
    r['ll_gain_remaining']=float(.5*g@np.linalg.solve(Iobs,g)) if ev.min()>0 else None
    bnds=[(-20,20)]*k+[(.05,5)]*k;fun=lambda x:(-m.ll(x),-m.grad(x))
    rng=np.random.default_rng(7);best=None;runs=[]
    for st in range(3):
        a0=np.ones(k) if st==0 else rng.uniform(.5,2,k);b0=np.zeros(k) if st==0 else rng.uniform(-1,1,k)
        o=minimize(fun,np.concatenate([-a0*b0,a0]),jac=True,method='L-BFGS-B',bounds=bnds,options={'maxiter':5000,'ftol':1e-15,'gtol':1e-9})
        runs.append(float(-o.fun))
        if best is None or o.fun<best.fun:best=o
    xb=best.x;ab,bb=xb[k:],-xb[:k]/xb[k:]
    r['ll_js']=float(m.ll(x_js));r['ll_ref']=float(-best.fun);r['ll_diff_ref_minus_js']=r['ll_ref']-r['ll_js']
    r['ref_starts_ll_spread']=float(max(runs)-min(runs))
    r['max_abs_da_js_vs_ref']=float(np.abs(ra-ab).max());r['max_abs_db_js_vs_ref']=float(np.abs(rb-bb).max())
    m2=Model(D['rows'],th241,pr241);fun2=lambda x:(-m2.ll(x),-m2.grad(x))
    o2=minimize(fun2,x_js,jac=True,method='L-BFGS-B',bounds=bnds,options={'maxiter':5000,'ftol':1e-15,'gtol':1e-9})
    a2,b2=o2.x[k:],-o2.x[:k]/o2.x[k:]
    r['quad_max_abs_da']=float(np.abs(ra-a2).max());r['quad_max_abs_db']=float(np.abs(rb-b2).max())
    r['quad_mean_abs_da']=float(np.abs(ra-a2).mean());r['quad_mean_abs_db']=float(np.abs(rb-b2).mean())
    if ev.min()>0:
        sa,sb=se_ab(np.linalg.inv(Iobs),x_js)
        jsA=[s['se_a'] for s in D['se']];jsB=[s['se_b'] for s in D['se']]
        if jsA[0] is not None:
            jsA=np.array(jsA);jsB=np.array(jsB)
            r['se_a_max_rel_diff']=float(np.max(np.abs(jsA-sa)/sa));r['se_b_max_rel_diff']=float(np.max(np.abs(jsB-sb)/sb))
            r['se_a_mean_ratio_js_over_fd']=float(np.mean(jsA/sa))
        else: r['se_js']='tidak tersedia (anggaran komputasi)'; r['se_fd_mean_a']=float(sa.mean()); r['se_fd_mean_b']=float(sb.mean())
    res[name]=r
json.dump(res,open('v1_results.json','w'),indent=1)
for n,r in res.items():
    print(n);[print('  ',k_,v) for k_,v in r.items()]
