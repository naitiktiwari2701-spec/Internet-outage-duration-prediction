"""GDACS features: alerts in the outage's country, active at onset or begun in the 72 h before it."""
import pandas as pd, numpy as np, country_converter as coco, logging
logging.getLogger('country_converter').setLevel(logging.ERROR)
g=pd.read_csv('data/hazard_gdacs_alerts_full.csv')
g['from']=pd.to_datetime(g.fromdate,utc=True,format='ISO8601');g['to']=pd.to_datetime(g.todate,utc=True,format='ISO8601')
names=set(n.strip() for s in g.country.dropna() for n in str(s).split(','))
iso={k:(v[0] if isinstance(v,list) else v) for k,v in zip(names,coco.convert(list(names),to='ISO2',not_found=None))}
i3=g.iso3.dropna().unique();m3={k:(v[0] if isinstance(v,list) else v) for k,v in zip(i3,coco.convert(list(i3),src='ISO3',to='ISO2',not_found=None))}
rows=[]
for r in g.itertuples():
    ccs={iso.get(n.strip()) for n in str(r.country).split(',')} if pd.notna(r.country) else set()
    if pd.notna(r.iso3):
        ccs.add(m3.get(r.iso3))
    for c in ccs:
        if c and c!='not found': rows.append((c,r.eventtype,r.alertlevel,r[-2],r[-1]))
G=pd.DataFrame(rows,columns=['cc','type','level','from','to'])
d=pd.read_csv('output/outages_with_evidence.csv');t0s=pd.to_datetime(d.startDate,utc=True)
f={'gd_or':[],'gd_tcfl':[],'gd_any':[]}
for cc,t0 in zip(d.primary_country,t0s):
    q=G[(G.cc==cc)&(G['from']<=t0)&(G['to']>=t0-pd.Timedelta('72h'))]
    f['gd_any'].append(int(len(q)>0))
    f['gd_or'].append(int((q.level.isin(['Orange','Red'])).any()))
    f['gd_tcfl'].append(int(q.type.isin(['TC','FL']).any()))
for k,v in f.items(): d[k]=v
d.to_csv('output/outages_with_evidence.csv',index=False)
print(d.groupby('cause_group')[['gd_any','gd_or','gd_tcfl']].mean().round(3))
