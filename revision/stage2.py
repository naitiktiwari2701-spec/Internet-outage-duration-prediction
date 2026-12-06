"""Stage 2: duration forecasts from cause probabilities, country-held-out (5 folds x 20 repeats).
Cause-specific duration distributions = weighted empirical (Kaplan-Meier with no censoring) from training folds.
Mixture: P(D<=h) = sum_k p_k * F_k(h)."""
import numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression,LinearRegression
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import OneHotEncoder,StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import make_pipeline
import stage1 as s
d=s.d; y=s.y; g=s.g; w=s.w; labs=s.labs
ld=d.log_duration_hours.values
H=[2,6,12,24]; grid=np.linspace(ld.min()-0.5,ld.max()+0.5,800)
def wcdf(x,wt):  # weighted empirical CDF on grid
    o=np.argsort(x);x=x[o];c=np.cumsum(wt[o])/wt.sum()
    i=np.searchsorted(x,grid,side='right');return np.where(i>0,c[np.maximum(i-1,0)],0.0)
def metrics(F,te):
    med=grid[np.argmax(F>=0.5,axis=1)]; wt=w[te]; a=ld[te]
    out={'logMAE':np.average(np.abs(med-a),weights=wt),'within2x':np.average(np.abs(med-a)<=np.log(2),weights=wt)}
    for h in H:
        p=F[:,np.searchsorted(grid,np.log(h))]; out[f'brier_{h}h']=np.average((p-(a<=np.log(h)))**2,weights=wt)
    return out
def ct(cat,num): return ColumnTransformer([('c',OneHotEncoder(handle_unknown='ignore'),cat),('n',StandardScaler(),num)])
BEST=s.META_N+s.EX+s.GD+s.EQ
rows=[];rng=np.random.RandomState(42)
for r in range(20):
    ug=np.unique(g);perm=dict(zip(ug,rng.permutation(len(ug))));gg=np.array([perm[x] for x in g])
    for tr,te in GroupKFold(5).split(d,y,gg):
        Fk=np.array([wcdf(ld[tr][y[tr]==k],w[tr][y[tr]==k]) if (y[tr]==k).sum()>0 else wcdf(ld[tr],w[tr]) for k in labs])
        res={}
        res['Pooled (no information)']=np.tile(wcdf(ld[tr],w[tr]),(len(te),1))
        for name,num in [('Mixture: metadata-only causes',s.META_N),('Mixture: metadata + outside evidence',BEST)]:
            m=make_pipeline(ct(s.META_C,num),LogisticRegression(C=0.1,max_iter=3000)).fit(d.iloc[tr],y[tr],logisticregression__sample_weight=w[tr])
            P=np.zeros((len(te),len(labs)));P[:,[labs.index(c) for c in m.classes_]]=m.predict_proba(d.iloc[te])
            res[name]=P@Fk
        # Gov component split by exam window (hypothesis carried over from the original paper: exam shutdowns are shorter)
        gi=labs.index('GOVERNMENT_DIRECTED');ew=d.exam_window.values
        trg=tr[(y[tr]=='GOVERNMENT_DIRECTED')]
        Fin=wcdf(ld[trg][ew[trg]==1],w[trg][ew[trg]==1]);Fout=wcdf(ld[trg][ew[trg]==0],w[trg][ew[trg]==0])
        Fg=np.where(ew[te][:,None]==1,Fin[None,:],Fout[None,:])
        res['Mixture: outside evidence + exam-aware gov durations']=P@np.delete(Fk,gi,0)[:,:] if False else (np.delete(P,gi,1)@np.delete(Fk,gi,0))+P[:,[gi]]*Fg
        # direct regression of log duration on metadata + outside evidence, no cause step
        from scipy.stats import norm as _n
        dr=make_pipeline(ct(s.META_C,BEST),LinearRegression()).fit(d.iloc[tr],ld[tr],linearregression__sample_weight=w[tr])
        mu2=dr.predict(d.iloc[te]);sd2=np.sqrt(np.average((ld[tr]-dr.predict(d.iloc[tr]))**2,weights=w[tr]))
        res['Direct OLS: metadata + outside evidence (no cause step)']=_n.cdf((grid[None,:]-mu2[:,None])/sd2)
        Y=np.eye(len(labs))[[labs.index(v) for v in y[te]]]; res['Oracle: true cause known (not usable at detection)']=Y@Fk
        # original-style OLS with true cause + type + scope, Gaussian residual -> CDF
        from scipy.stats import norm
        X=['cause_group','type_group'];num=['l_asn','l_loc']
        ols=make_pipeline(ct(X,num),LinearRegression()).fit(d.iloc[tr],ld[tr],linearregression__sample_weight=w[tr])
        mu=ols.predict(d.iloc[te]); sd=np.sqrt(np.average((ld[tr]-ols.predict(d.iloc[tr]))**2,weights=w[tr]))
        res['Original paper model (OLS, true cause)']=norm.cdf((grid[None,:]-mu[:,None])/sd)
        for k,F in res.items(): rows.append({'model':k,**metrics(F,te)})
R=pd.DataFrame(rows);out=R.groupby('model',sort=False).mean().round(3);sd=R.groupby('model',sort=False).std().round(3)
out['logMAE_sd']=sd.logMAE;print(out.to_string());out.to_csv('output/stage2_results.csv')
