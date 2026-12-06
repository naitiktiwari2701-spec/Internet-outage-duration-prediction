"""Stage 1: cause attribution, country-held-out (5 folds x 20 repeats)."""
import pandas as pd,numpy as np,warnings;warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.preprocessing import OneHotEncoder,StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import make_pipeline
from sklearn.metrics import log_loss,balanced_accuracy_score,f1_score
d=pd.read_csv('output/outages_with_evidence.csv')
m={'MAINTENANCE':'TECHNICAL','TECHNICAL_PROBLEM':'TECHNICAL','CYBERATTACK':'OTHER_UNKNOWN','OTHER':'OTHER_UNKNOWN','UNKNOWN':'OTHER_UNKNOWN'}
d['y']=d.cause_group.replace(m)
d['hs']=np.sin(2*np.pi*d.start_hour_local/24);d['hc']=np.cos(2*np.pi*d.start_hour_local/24)
d['l_asn']=np.log1p(d.n_asns);d['l_loc']=np.log1p(d.n_locations)
META_C=['type_group','start_dow_local'];META_N=['l_asn','l_loc','hs','hc']
EQ=['eq72_maxmag','eq72_m6']
AC=[c for c in d.columns if c.startswith('ac_')]
GD=['gd_any','gd_or','gd_tcfl']
EX=['exam_window','exam_cov']
y=d.y.values;g=d.primary_country.fillna('UNK').values;labs=sorted(set(y));w=d.sample_weight.values
def fit_eval(num,cat,reps=20,C=0.1):
    out=[];rng=np.random.RandomState(42)
    ct=ColumnTransformer([('c',OneHotEncoder(handle_unknown='ignore'),cat)]*(len(cat)>0)+[('n',StandardScaler(),num)]*(len(num)>0))
    for r in range(reps):
        ug=np.unique(g);perm=dict(zip(ug,rng.permutation(len(ug))));gg=np.array([perm[x] for x in g])
        for tr,te in GroupKFold(5).split(d,y,gg):
            if not num and not cat:
                pr=pd.Series(w[tr],index=y[tr]).groupby(level=0).sum().pipe(lambda v:v/v.sum()).reindex(labs).fillna(1e-6).values;P=np.tile(pr,(len(te),1))
            else:
                mdl=make_pipeline(ct,LogisticRegression(C=C,max_iter=3000)).fit(d.iloc[tr],y[tr],logisticregression__sample_weight=w[tr])
                P=np.zeros((len(te),len(labs)));P[:,[labs.index(c) for c in mdl.classes_]]=mdl.predict_proba(d.iloc[te])
            P=np.clip(P,1e-6,1);P/=P.sum(1,keepdims=True);pred=np.array(labs)[P.argmax(1)]
            Y=np.eye(len(labs))[[labs.index(v) for v in y[te]]]
            wt=w[te];out.append((log_loss(y[te],P,labels=labs,sample_weight=wt),np.average(((P-Y)**2).sum(1),weights=wt),balanced_accuracy_score(y[te],pred,sample_weight=wt),f1_score(y[te],pred,average='macro',sample_weight=wt)))
    a=np.array(out);return a.mean(0),a.std(0)
if __name__=='__main__':
    rows=[]
    for name,num,cat in [('Prior (cause frequencies)',[],[]),('Metadata',META_N,META_C),('Metadata + earthquakes',META_N+EQ,META_C),
                         ('Metadata + conflict/protest',META_N+AC,META_C),('Metadata + disaster alerts',META_N+GD,META_C),('Metadata + earthquakes + disaster alerts',META_N+EQ+GD,META_C),('Metadata + exam calendar',META_N+EX,META_C),('Metadata + all four',META_N+EQ+GD+AC+EX,META_C),('Metadata + exam + disaster + quakes',META_N+EX+GD+EQ,META_C)]:
        mu,sd=fit_eval(num,cat);rows.append([name,*mu.round(3),sd[0].round(3)]);print(rows[-1])
    pd.DataFrame(rows,columns=['model','logloss','brier','bal_acc','macro_f1','logloss_sd']).to_csv('output/stage1_results.csv',index=False)
