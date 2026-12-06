"""Build external-evidence features for each outage, using only information dated before onset."""
import pandas as pd, numpy as np
D='data/'
d=pd.read_csv('../outages_model_ready.csv')
d['t0']=pd.to_datetime(d.startDate,utc=True)
# --- earthquakes: same country, 72 h before onset
e=pd.read_csv(D+'eq_with_country.csv'); e['t']=pd.to_datetime(e.t,utc=True,format='ISO8601')
eqn,eqm=[],[]
for cc,t0 in zip(d.primary_country,d.t0):
    q=e[(e.cc==cc)&(e.t<=t0)&(e.t>t0-pd.Timedelta('72h'))]
    eqn.append(len(q)); eqm.append(q.mag.max() if len(q) else 0.0)
d['eq72_n']=eqn; d['eq72_maxmag']=eqm
d['eq72_m6']=(d.eq72_maxmag>=6).astype(int)
# --- ACLED: last COMPLETED week before onset, and its excess over the 26 weeks before it
cw=pd.read_csv(D+'acled_country_week.csv',parse_dates=['week']); cw['week']=cw.week.dt.tz_localize('UTC')
types=['Protests','Riots','Battles','Explosions/Remote violence','Violence against civilians','Strategic developments','fatalities']
feat={f'ac_{t[:4].lower()}':[] for t in types}; exc={f'ac_{t[:4].lower()}_z':[] for t in types}
for cc,t0 in zip(d.primary_country,d.t0):
    c=cw[(cw.cc==cc)&(cw.week+pd.Timedelta('7D')<=t0)].sort_values('week')
    last=t0 - pd.Timedelta('7D')
    for t in types:
        k=f'ac_{t[:4].lower()}'
        if len(c)==0: feat[k].append(0.0); exc[k+'_z'].append(0.0); continue
        lw=c.week.max()
        # weeks with no row = 0 events
        allw=pd.date_range(lw-pd.Timedelta(weeks=26),lw,freq='7D')
        s=c.set_index('week')[t].reindex(allw,fill_value=0)
        prior=s.iloc[-1] if lw>=last-pd.Timedelta('7D') else 0.0
        base=s.iloc[:-1]
        feat[k].append(np.log1p(prior))
        exc[k+'_z'].append((np.log1p(prior)-np.log1p(base).mean())/(np.log1p(base).std()+0.5))
for k,v in {**feat,**exc}.items(): d[k]=v
d.to_csv('output/outages_with_evidence.csv',index=False)
print(d.groupby('cause_group')[['eq72_m6','ac_prot_z','ac_riot_z','ac_batt_z','ac_expl_z']].mean().round(2))
