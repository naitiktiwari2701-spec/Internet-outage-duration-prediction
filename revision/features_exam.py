"""Exam-calendar features. Rule fixed before looking at model results:
exam_window = outage start (UTC+3 date) falls inside a published exam window for that country;
rows with only a start date get an assumed 21-day window (disclosed);
exam_cov = calendar coverage exists for that country-year (0 = no calendar, treated as unknown)."""
import pandas as pd
cal=pd.read_csv('data/exam_calendar.csv')
cal=cal[cal.status.isin(['done','start_only'])].copy()
cal['s']=pd.to_datetime(cal.start_date); cal['e']=pd.to_datetime(cal.end_date)
cal.loc[cal.e.isna(),'e']=cal.s+pd.Timedelta(days=21)
cov=set(zip(cal.country,cal.year))|{(r.country,r.year) for r in pd.read_csv('data/exam_calendar.csv').query("status=='none_held'").itertuples()}
d=pd.read_csv('output/outages_with_evidence.csv')
t=(pd.to_datetime(d.startDate,utc=True)+pd.Timedelta(hours=3)).dt.tz_localize(None).dt.normalize()
d['exam_window']=[int(((cal.country==c)&(cal.s<=x)&(cal.e>=x)).any()) for c,x in zip(d.primary_country,t)]
d['exam_cov']=[int((c,x.year) in cov) for c,x in zip(d.primary_country,t)]
d.to_csv('output/outages_with_evidence.csv',index=False)
g=d.cause_group=='GOVERNMENT_DIRECTED'; ex=d.description.fillna('').str.contains('xam',case=False)
print(pd.crosstab(d.exam_window,d.cause_group)['GOVERNMENT_DIRECTED'], '\nnon-gov in window:',(d.exam_window&~g).sum())
print('exam-described records in window:',(d.exam_window&ex).sum(),'of',ex.sum())
print(pd.crosstab([d.primary_country.where(d.exam_cov==1,'no calendar')],d.exam_window).head(10))
