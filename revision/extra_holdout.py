"""Holdout extras: per-cause recall and episode bootstrap CI for stage-1 log loss (frozen vs metadata, frozen vs prior)."""
import json, io, contextlib, numpy as np, pandas as pd
from sklearn.metrics import recall_score, log_loss
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('holdout_eval.py').read())
Pm, Pf = probs(s.META_N), probs(BEST); Pp = np.tile(prior, (len(h), 1))
res = {}
res['holdout_recall'] = {nm: {k: (round(float(recall_score(y, np.array(labs)[P.argmax(1)], labels=[k], average=None, sample_weight=w)[0]), 3) if (y == k).any() else None) for k in labs} for nm, P in [('Metadata', Pm), ('Final', Pf)]}
def wll(P, sel): return log_loss(y[sel], P[sel], labels=labs, sample_weight=w[sel])
rng = np.random.RandomState(42); eps = h.episode_id.values; ue = np.unique(eps); dm, dp = [], []
for b in range(2000):
    sel = np.concatenate([np.where(eps == u)[0] for u in rng.choice(ue, len(ue))])
    dm.append(wll(Pf, sel) - wll(Pm, sel)); dp.append(wll(Pf, sel) - wll(Pp, sel))
res['ll_frozen_minus_metadata'] = [round(float(np.mean(dm)), 3), *np.round(np.percentile(dm, [2.5, 97.5]), 3).tolist()]
res['ll_frozen_minus_prior'] = [round(float(np.mean(dp)), 3), *np.round(np.percentile(dp, [2.5, 97.5]), 3).tolist()]
res['n_holdout'] = int(len(h)); res['n_holdout_episodes'] = int(len(ue)); res['holdout_counts'] = pd.Series(y).value_counts().to_dict()
res['holdout_exam_window'] = int(h.exam_window.sum()); res['holdout_exam_cov'] = int(h.exam_cov.sum())
res['holdout_countries'] = int(h.primary_country.nunique())
res['holdout_new_countries'] = int(len(set(h.primary_country) - set(s.d.primary_country)))
print(json.dumps(res, indent=1)); json.dump(res, open('output/extra_holdout.json', 'w'), indent=1)
