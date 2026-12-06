"""(a) Time-window sensitivity for disaster/earthquake evidence (24 h, 72 h, 168 h);
(b) forward-in-time validation (train before 2025-01-01, test 2025-01-01 to 2026-08-31);
(c) out-of-fold probabilities of the final model (mean over 20 repeats) for reliability and confusion plots."""
import json, io, contextlib, numpy as np, pandas as pd, warnings; warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.metrics import log_loss, balanced_accuracy_score, f1_score
from scipy.stats import norm
import stage1 as s, stage2 as s2
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('features_gdacs.py').read().split("d=pd.read_csv")[0])  # G
d = s.d; labs = s.labs; out = {}
t0s = pd.to_datetime(d.startDate, utc=True)
e = pd.read_csv('data/eq_with_country.csv'); e['t'] = pd.to_datetime(e.t, utc=True, format='ISO8601')
for H in [24, 72, 168]:
    ga, go, gt, em = [], [], [], []
    for cc, t in zip(d.primary_country, t0s):
        q = G[(G.cc == cc) & (G['from'] <= t) & (G['to'] >= t - pd.Timedelta(f'{H}h'))]
        ga.append(int(len(q) > 0)); go.append(int(q.level.isin(['Orange', 'Red']).any())); gt.append(int(q.type.isin(['TC', 'FL']).any()))
        r = e[(e.cc == cc) & (e.t <= t) & (e.t > t - pd.Timedelta(f'{H}h'))]; em.append(r.mag.max() if len(r) else 0.0)
    d[f'gd_any_{H}'], d[f'gd_or_{H}'], d[f'gd_tcfl_{H}'], d[f'eqm_{H}'] = ga, go, gt, em
    d[f'eq6_{H}'] = (d[f'eqm_{H}'] >= 6).astype(int)
sens = {}
for H in [24, 72, 168]:
    num = s.META_N + s.EX + [f'gd_any_{H}', f'gd_or_{H}', f'gd_tcfl_{H}', f'eqm_{H}', f'eq6_{H}']
    mu, sd = s.fit_eval(num, s.META_C)
    sens[f'{H} h'] = dict(zip(['logloss', 'brier', 'bal_acc', 'macro_f1'], mu.round(3).tolist()))
    sens[f'{H} h']['weather_gd_or_share'] = round(float(d.loc[s.y == 'WEATHER_NATURAL', f'gd_or_{H}'].mean()), 3)
    sens[f'{H} h']['gov_gd_or_share'] = round(float(d.loc[s.y == 'GOVERNMENT_DIRECTED', f'gd_or_{H}'].mean()), 3)
    print(H, sens[f'{H} h'])
out['window_sensitivity'] = sens

# (b) forward-in-time split
FINAL = s.META_N + s.EX + s.GD + s.EQ
cut = pd.Timestamp('2025-01-01', tz='UTC'); tr = np.where(t0s < cut)[0]; te = np.where(t0s >= cut)[0]
y, w, ld = s.y, s.w, s2.ld
def st1(P, idx):
    pred = np.array(labs)[P.argmax(1)]; Y = np.eye(len(labs))[[labs.index(v) for v in y[idx]]]
    return {'logloss': round(log_loss(y[idx], P, labels=labs, sample_weight=w[idx]), 3), 'brier': round(float(np.average(((P - Y) ** 2).sum(1), weights=w[idx])), 3),
            'bal_acc': round(balanced_accuracy_score(y[idx], pred, sample_weight=w[idx]), 3), 'macro_f1': round(f1_score(y[idx], pred, average='macro', sample_weight=w[idx]), 3)}
def fitP(num):
    m = make_pipeline(s2.ct(s.META_C, num), LogisticRegression(C=0.1, max_iter=3000)).fit(d.iloc[tr], y[tr], logisticregression__sample_weight=w[tr])
    P = np.zeros((len(te), len(labs))); P[:, [labs.index(c) for c in m.classes_]] = m.predict_proba(d.iloc[te]); P = np.clip(P, 1e-6, 1); return P / P.sum(1, keepdims=True)
pr = pd.Series(w[tr], index=y[tr]).groupby(level=0).sum(); pr = (pr / pr.sum()).reindex(labs).fillna(1e-6).values
temporal = {'n_train': int(len(tr)), 'n_test': int(len(te)),
            'Prior': st1(np.tile(pr, (len(te), 1)), te), 'Metadata': st1(fitP(s.META_N), te), 'Final': st1(fitP(FINAL), te)}
# stage 2 on the same split
Fk = np.array([s2.wcdf(ld[tr][y[tr] == k], w[tr][y[tr] == k]) for k in labs]); gi = labs.index('GOVERNMENT_DIRECTED'); ew = d.exam_window.values
trg = tr[y[tr] == 'GOVERNMENT_DIRECTED']; Fin = s2.wcdf(ld[trg][ew[trg] == 1], w[trg][ew[trg] == 1]); Fout = s2.wcdf(ld[trg][ew[trg] == 0], w[trg][ew[trg] == 0])
Pb = fitP(FINAL); Fg = np.where(ew[te][:, None] == 1, Fin[None, :], Fout[None, :])
ols = make_pipeline(s2.ct(['cause_group', 'type_group'], ['l_asn', 'l_loc']), LinearRegression()).fit(d.iloc[tr], ld[tr], linearregression__sample_weight=w[tr])
sdv = np.sqrt(np.average((ld[tr] - ols.predict(d.iloc[tr])) ** 2, weights=w[tr]))
res = {'Pooled': np.tile(s2.wcdf(ld[tr], w[tr]), (len(te), 1)), 'Metadata mixture': fitP(s.META_N) @ Fk,
       'Final exam-aware mixture': (np.delete(Pb, gi, 1) @ np.delete(Fk, gi, 0)) + Pb[:, [gi]] * Fg,
       'Original OLS (true cause)': norm.cdf((s2.grid[None, :] - ols.predict(d.iloc[te])[:, None]) / sdv)}
temporal['stage2'] = {k: {kk: round(float(vv), 3) for kk, vv in s2.metrics(F, te).items()} for k, F in res.items()}
print(json.dumps(temporal, indent=1)); out['temporal'] = temporal

# (c) OOF probabilities of final model (averaged over 20 repeats)
rng = np.random.RandomState(42); g = s.g; Pacc = np.zeros((len(d), len(labs)))
for r in range(20):
    ug = np.unique(g); perm = dict(zip(ug, rng.permutation(len(ug)))); gg = np.array([perm[x] for x in g])
    for a, b in GroupKFold(5).split(d, y, gg):
        m = make_pipeline(s2.ct(s.META_C, FINAL), LogisticRegression(C=0.1, max_iter=3000)).fit(d.iloc[a], y[a], logisticregression__sample_weight=w[a])
        Pacc[np.ix_(b, [labs.index(c) for c in m.classes_])] += m.predict_proba(d.iloc[b]) / 20
pd.DataFrame(Pacc, columns=labs).assign(y=y, w=w).to_csv('output/oof_final.csv', index=False)
json.dump(out, open('output/sensitivity.json', 'w'), indent=1)
