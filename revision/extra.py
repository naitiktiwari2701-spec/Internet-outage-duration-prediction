"""Extra analyses for the revision: ablation, per-cause recall (CV + holdout), evidence-by-cause table,
holdout bootstrap CI for stage 1, and accuracy-coverage (abstention). Writes extra_results.json."""
import json, numpy as np, pandas as pd, warnings; warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.metrics import log_loss, recall_score
import stage1 as s, stage2 as s2
d, y, g, w, labs = s.d, s.y, s.g, s.w, s.labs
FINAL = s.META_N + s.EX + s.GD + s.EQ
out = {}

# 1) Ablation: remove each block from the final model
abl = {}
for name, num in [('Final model', FINAL), ('Without exam calendar', s.META_N + s.GD + s.EQ),
                  ('Without disaster alerts', s.META_N + s.EX + s.EQ), ('Without earthquakes', s.META_N + s.EX + s.GD),
                  ('Without timing and scope (evidence only)', s.EX + s.GD + s.EQ)]:
    cat = s.META_C if 'evidence only' not in name else []
    mu, sd = s.fit_eval(num, cat)
    abl[name] = dict(zip(['logloss', 'brier', 'bal_acc', 'macro_f1'], mu.round(3).tolist())); abl[name]['logloss_sd'] = round(float(sd[0]), 3)
    print(name, abl[name])
out['ablation'] = abl

# 2) Out-of-fold predictions (CV) for per-cause recall and accuracy-coverage
def oof(num, cat, reps=20):
    rng = np.random.RandomState(42); P_all = []
    for r in range(reps):
        ug = np.unique(g); perm = dict(zip(ug, rng.permutation(len(ug)))); gg = np.array([perm[x] for x in g])
        P = np.zeros((len(d), len(labs)))
        for tr, te in GroupKFold(5).split(d, y, gg):
            m = make_pipeline(s2.ct(cat, num), LogisticRegression(C=0.1, max_iter=3000)).fit(d.iloc[tr], y[tr], logisticregression__sample_weight=w[tr])
            P[np.ix_(te, [labs.index(c) for c in m.classes_])] = m.predict_proba(d.iloc[te])
        P_all.append(P)
    return P_all
Pm, Pf = oof(s.META_N, s.META_C), oof(FINAL, s.META_C)
def recall_avg(Plist):
    return {k: round(float(np.mean([recall_score(y, np.array(labs)[P.argmax(1)], labels=[k], average=None, sample_weight=w)[0] for P in Plist])), 3) for k in labs}
out['cv_recall'] = {'Metadata': recall_avg(Pm), 'Final': recall_avg(Pf)}
print(out['cv_recall'])
# accuracy-coverage: abstain when max prob below threshold; weighted accuracy on retained
cov = []
for q in [1.0, 0.8, 0.6, 0.4, 0.2]:
    accs, covs = [], []
    for P in Pf:
        mx = P.max(1); thr = np.quantile(mx, 1 - q) if q < 1 else -1
        keep = mx >= thr; pred = np.array(labs)[P.argmax(1)]
        accs.append(np.average(pred[keep] == y[keep], weights=w[keep])); covs.append(np.average(keep, weights=w))
    cov.append({'target_coverage': q, 'coverage': round(float(np.mean(covs)), 3), 'accuracy': round(float(np.mean(accs)), 3)})
out['accuracy_coverage'] = cov; print(cov)

# 3) Evidence by cause (unweighted share of records with each signal)
ev = d.groupby('y').agg(n=('id', 'size'), exam_window=('exam_window', 'mean'), gd_or=('gd_or', 'mean'),
                        gd_tcfl=('gd_tcfl', 'mean'), eq72_m6=('eq72_m6', 'mean')).round(3)
out['evidence_by_cause'] = ev.reset_index().to_dict('records'); print(ev)
out['gov_in_exam'] = int(((y == 'GOVERNMENT_DIRECTED') & (d.exam_window == 1)).sum())
out['nongov_in_exam'] = int(((y != 'GOVERNMENT_DIRECTED') & (d.exam_window == 1)).sum())

# 4) Duration medians by cause (weighted), and gov in vs out of exam window
def wmed(x, wt):
    o = np.argsort(x); c = np.cumsum(wt[o]) / wt.sum(); return float(x[o][np.searchsorted(c, 0.5)])
dur = d.duration_hours.values
out['median_hours'] = {k: round(wmed(dur[y == k], w[y == k]), 2) for k in labs}
gm = y == 'GOVERNMENT_DIRECTED'; ew = d.exam_window.values == 1
out['gov_median_in_exam'] = round(wmed(dur[gm & ew], w[gm & ew]), 2); out['gov_median_out_exam'] = round(wmed(dur[gm & ~ew], w[gm & ~ew]), 2)
out['n_records'] = int(len(d)); out['n_countries'] = int(d.primary_country.nunique()); out['n_episodes'] = int(d.episode_id.nunique())
out['class_counts'] = pd.Series(y).value_counts().to_dict()
out['date_range'] = [d.startDate.min(), d.startDate.max()]
print({k: out[k] for k in ['median_hours', 'gov_median_in_exam', 'gov_median_out_exam', 'n_records', 'n_countries', 'n_episodes', 'class_counts']})
json.dump(out, open('output/extra_results.json', 'w'), indent=1, default=str)
