"""One-time confirmatory test on the 60 frozen post-cutoff records, per FROZEN_PROTOCOL.md."""
import pandas as pd,numpy as np,warnings,country_converter as coco,logging;warnings.filterwarnings('ignore');logging.getLogger('country_converter').setLevel(logging.ERROR)
from scipy.stats import norm
from sklearn.linear_model import LogisticRegression,LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.metrics import log_loss,balanced_accuracy_score,f1_score
import stage1 as s, stage2 as s2
tr=s.d.copy(); h=pd.read_csv('output/holdout_model_ready.csv')
m={'MAINTENANCE':'TECHNICAL','TECHNICAL_PROBLEM':'TECHNICAL','CYBERATTACK':'OTHER_UNKNOWN','OTHER':'OTHER_UNKNOWN','UNKNOWN':'OTHER_UNKNOWN'}
h['y']=h.cause_group.replace(m); t0=pd.to_datetime(h.startDate,utc=True)
h['hs']=np.sin(2*np.pi*h.start_hour_local/24);h['hc']=np.cos(2*np.pi*h.start_hour_local/24);h['l_asn']=np.log1p(h.n_asns);h['l_loc']=np.log1p(h.n_locations)
e=pd.read_csv('data/eq_with_country.csv');e['t']=pd.to_datetime(e.t,utc=True,format='ISO8601')
mm=[];
for cc,t in zip(h.primary_country,t0):
    q=e[(e.cc==cc)&(e.t<=t)&(e.t>t-pd.Timedelta('72h'))];mm.append(q.mag.max() if len(q) else 0.0)
h['eq72_maxmag']=mm;h['eq72_m6']=(h.eq72_maxmag>=6).astype(int)
exec(open('features_gdacs.py').read().split("d=pd.read_csv")[0])  # builds G
f={'gd_or':[],'gd_tcfl':[],'gd_any':[]}
for cc,t in zip(h.primary_country,t0):
    q=G[(G.cc==cc)&(G['from']<=t)&(G['to']>=t-pd.Timedelta('72h'))]
    f['gd_any'].append(int(len(q)>0));f['gd_or'].append(int(q.level.isin(['Orange','Red']).any()));f['gd_tcfl'].append(int(q.type.isin(['TC','FL']).any()))
for k,v in f.items(): h[k]=v
cal=pd.read_csv('data/exam_calendar.csv');allcal=cal.copy();cal=cal[cal.status.isin(['done','start_only'])].copy()
cal['s']=pd.to_datetime(cal.start_date);cal['e']=pd.to_datetime(cal.end_date);cal.loc[cal.e.isna(),'e']=cal.s+pd.Timedelta(days=21)
cov=set(zip(cal.country,cal.year))|{(r.country,r.year) for r in allcal.query("status=='none_held'").itertuples()}
tl=(t0+pd.Timedelta(hours=3)).dt.tz_localize(None).dt.normalize()
h['exam_window']=[int(((cal.country==c)&(cal.s<=x)&(cal.e>=x)).any()) for c,x in zip(h.primary_country,tl)]
h['exam_cov']=[int((c,x.year) in cov) for c,x in zip(h.primary_country,tl)]
labs=s.labs; w=h.sample_weight.values; y=h.y.values; ld=h.log_duration_hours.values
BEST=s.META_N+s.EX+s.GD+s.EQ
def probs(num):
    mdl=make_pipeline(s2.ct(s.META_C,num),LogisticRegression(C=0.1,max_iter=3000)).fit(tr,s.y,logisticregression__sample_weight=s.w)
    P=np.zeros((len(h),len(labs)));P[:,[labs.index(c) for c in mdl.classes_]]=mdl.predict_proba(h);return np.clip(P,1e-6,1)/np.clip(P,1e-6,1).sum(1,keepdims=True)
prior=pd.Series(s.w,index=s.y).groupby(level=0).sum();prior=(prior/prior.sum()).reindex(labs).fillna(1e-6).values
st1=[]
for name,P in [('Prior',np.tile(prior,(len(h),1))),('Metadata',probs(s.META_N)),('Frozen model (metadata + outside evidence)',probs(BEST))]:
    pred=np.array(labs)[P.argmax(1)];Y=np.eye(len(labs))[[labs.index(v) for v in y]]
    st1.append({'model':name,'logloss':log_loss(y,P,labels=labs,sample_weight=w),'brier':np.average(((P-Y)**2).sum(1),weights=w),
                'bal_acc':balanced_accuracy_score(y,pred,sample_weight=w),'macro_f1':f1_score(y,pred,average='macro',sample_weight=w)})
print(pd.DataFrame(st1).round(3).to_string())
# stage 2
ldt=s2.ld;wt=s.w;yt=s.y;grid=s2.grid
s2.ld=ld;s2.w=w  # metrics() reads these by index
Fk=np.array([s2.wcdf(ldt[yt==k],wt[yt==k]) for k in labs])
gi=labs.index('GOVERNMENT_DIRECTED');ewt=tr.exam_window.values;gmask=yt=='GOVERNMENT_DIRECTED'
Fin=s2.wcdf(ldt[gmask&(ewt==1)],wt[gmask&(ewt==1)]);Fout=s2.wcdf(ldt[gmask&(ewt==0)],wt[gmask&(ewt==0)])
Pb=probs(BEST);Fg=np.where(h.exam_window.values[:,None]==1,Fin[None,:],Fout[None,:])
ols=make_pipeline(s2.ct(['cause_group','type_group'],['l_asn','l_loc']),LinearRegression()).fit(tr,ldt,linearregression__sample_weight=wt)
sd=np.sqrt(np.average((ldt-ols.predict(tr))**2,weights=wt))
res={'Pooled (no information)':np.tile(s2.wcdf(ldt,wt),(len(h),1)),
     'Mixture: metadata-only causes':probs(s.META_N)@Fk,
     'Frozen model: outside evidence + exam-aware gov durations':(np.delete(Pb,gi,1)@np.delete(Fk,gi,0))+Pb[:,[gi]]*Fg,
     'Original paper model (OLS, true cause)':norm.cdf((grid[None,:]-ols.predict(h)[:,None])/sd)}
idx=np.arange(len(h));rows=[{'model':k,**s2.metrics(F,idx)} for k,F in res.items()]
R=pd.DataFrame(rows).round(3);print(R.to_string())
# bootstrap by episode: difference frozen vs pooled in logMAE
rng=np.random.RandomState(42);eps=h.episode_id.values;ue=np.unique(eps);diffs=[]
medF=grid[np.argmax(res['Frozen model: outside evidence + exam-aware gov durations']>=0.5,axis=1)];medP=grid[np.argmax(res['Pooled (no information)']>=0.5,axis=1)]
for b in range(2000):
    sel=np.concatenate([np.where(eps==u)[0] for u in rng.choice(ue,len(ue))])
    diffs.append(np.average(np.abs(medF[sel]-ld[sel]),weights=w[sel])-np.average(np.abs(medP[sel]-ld[sel]),weights=w[sel]))
print('logMAE frozen - pooled: %.3f, 95%% CI %.3f to %.3f'%(np.mean(diffs),*np.percentile(diffs,[2.5,97.5])))
print('holdout cause counts:',h.y.value_counts().to_dict(),'| in exam window:',int(h.exam_window.sum()),'| exam coverage:',int(h.exam_cov.sum()))
pd.DataFrame(st1).round(3).to_csv('output/holdout_stage1.csv',index=False);R.to_csv('output/holdout_stage2.csv',index=False)
