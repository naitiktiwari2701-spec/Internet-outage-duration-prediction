"""Figures for the revised JHSS manuscript: separate PNG files, no titles or captions, keys inside, title-case labels,
one typeface (Liberation Serif, metric-compatible with Times New Roman)."""
import json, numpy as np, pandas as pd, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
plt.rcParams.update({'font.family': 'Liberation Serif', 'font.size': 11, 'axes.spines.top': False, 'axes.spines.right': False,
                     'axes.edgecolor': '#666666', 'axes.labelcolor': '#191919', 'xtick.color': '#191919', 'ytick.color': '#191919',
                     'axes.grid': True, 'grid.color': '#e6e6e6', 'grid.linewidth': 0.6, 'axes.axisbelow': True, 'legend.frameon': False})
GRAY, BLUE, ORANGE, AQUA = '#9a9a9a', '#257de0', '#f47230', '#00b894'
OUT = 'output/'
import os; os.makedirs(OUT, exist_ok=True)
s1 = pd.read_csv('output/stage1_results.csv').set_index('model'); h1 = pd.read_csv('output/holdout_stage1.csv').set_index('model')
s2 = pd.read_csv('output/stage2_results.csv').set_index('model'); h2 = pd.read_csv('output/holdout_stage2.csv').set_index('model')
ex = json.load(open('output/extra_results.json')); se = json.load(open('output/sensitivity.json'))
CAUSE = {'CABLE_CUT': 'Cable Cut', 'GOVERNMENT_DIRECTED': 'Government\nDirected', 'MILITARY_ACTION': 'Military\nAction', 'OTHER_UNKNOWN': 'Other or\nUnknown',
         'POWER_OUTAGE': 'Power\nOutage', 'TECHNICAL': 'Technical', 'WEATHER_NATURAL': 'Weather or\nNatural'}
def save(fig, n): fig.savefig(OUT + f'Figure_{n}.png', dpi=300, bbox_inches='tight', facecolor='white'); plt.close(fig)
def bars(ax, groups, series, colors, labels, fmt='{:.2f}'):
    k = len(series); wd = 0.8 / k; x = np.arange(len(groups))
    for i, (vals, c, lab) in enumerate(zip(series, colors, labels)):
        b = ax.bar(x + (i - (k - 1) / 2) * wd, vals, wd * 0.92, color=c, label=lab)
        for r, v in zip(b, vals):
            if v is not None and not np.isnan(v): ax.text(r.get_x() + r.get_width() / 2, v, fmt.format(v), ha='center', va='bottom', fontsize=8.5)
    ax.set_xticks(x); ax.set_xticklabels(groups)

# Figure 1: study design and cohort flow
fig, ax = plt.subplots(figsize=(9, 5.2)); ax.axis('off'); ax.set_xlim(0, 10); ax.set_ylim(0, 6)
def box(x, y, w, h, t, fc='#f2f6fc'):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.03,rounding_size=0.12', fc=fc, ec='#666666', lw=0.8))
    ax.text(x + w / 2, y + h / 2, t, ha='center', va='center', fontsize=9.5)
def arr(x1, y1, x2, y2): ax.annotate('', (x2, y2), (x1, y1), arrowprops=dict(arrowstyle='->', color='#444444', lw=0.9))
box(0.1, 4.6, 3.0, 1.2, 'Cloudflare Radar Outage Center\nJan 2022 to Aug 2026\n862 Records, 487 Episodes,\n137 Countries')
box(0.1, 2.9, 3.0, 1.2, 'Post-Cutoff Records\nSep 1 to Nov 26, 2026\n60 Records, 42 Episodes\n(Frozen Before Analysis)', fc='#fdf1ea')
box(3.6, 4.6, 2.8, 1.2, 'Public Evidence Before Onset\nExam Calendars (41 Rows)\nGDACS Alerts, USGS Earthquakes\nACLED Conflict (Tested, Dropped)')
box(7.0, 4.6, 2.9, 1.2, 'Stage 1: Cause Probabilities\nMultinomial Logistic\nRegression, 7 Cause Groups')
box(7.0, 2.9, 2.9, 1.2, 'Stage 2: Duration Forecast\nMixture of Cause-Specific\nDuration Distributions')
box(3.6, 2.9, 2.8, 1.2, 'Evaluation\nCountry-Held-Out CV (5 x 20)\nForward-in-Time Split\nOne-Time Holdout Test')
box(0.1, 0.6, 4.4, 1.5, 'Label Check\n42 Records (6 per Cause) Checked\nAgainst Independent Sources\n37 Found; 32 Agree (86.5%)', fc='#eef8f4')
box(5.0, 0.6, 4.9, 1.5, 'Timing Audit\nWas Each Evidence Source Published\nBefore Outage Onset?\nResult: Retrospective Approximation Only', fc='#eef8f4')
arr(3.1, 5.2, 3.6, 5.2); arr(6.4, 5.2, 7.0, 5.2); arr(8.45, 4.6, 8.45, 4.1); arr(7.0, 3.5, 6.4, 3.5); arr(3.1, 3.5, 3.6, 3.5)
arr(1.6, 4.6, 1.6, 4.1 + 0.0) if False else None
arr(1.6, 4.6, 1.6, 2.1 + 0.0) if False else None
save(fig, 1)

# Figure 2: evidence signal by cause
ev = pd.DataFrame(ex['evidence_by_cause']).set_index('y').reindex(list(CAUSE))
fig, ax = plt.subplots(figsize=(9, 4.2))
bars(ax, [CAUSE[c] for c in ev.index], [ev.exam_window * 100, ev.gd_or * 100, ev.gd_tcfl * 100, ev.eq72_m6 * 100],
     [BLUE, ORANGE, AQUA, '#f2a600'], ['Inside Published Exam Window', 'Orange or Red Disaster Alert', 'Cyclone or Flood Alert', 'Earthquake M6+ in Prior 72 h'], fmt='{:.0f}')
ax.set_ylabel('Share of Outage Records (%)'); ax.set_ylim(0, 70); ax.legend(loc='upper left', fontsize=9.5, ncol=2)
save(fig, 2)

# Figure 3: stage 1 log loss across three tests
tp = se['temporal']
groups = ['Country-Held-Out\nCross-Validation', 'Forward-in-Time\nSplit', 'Post-Cutoff\nHoldout']
pri = [s1.loc['Prior (cause frequencies)', 'logloss'], tp['Prior']['logloss'], h1.loc['Prior', 'logloss']]
met = [s1.loc['Metadata', 'logloss'], tp['Metadata']['logloss'], h1.loc['Metadata', 'logloss']]
fin = [s1.loc['Metadata + exam + disaster + quakes', 'logloss'], tp['Final']['logloss'], h1.loc['Frozen model (metadata + outside evidence)', 'logloss']]
fig, ax = plt.subplots(figsize=(8, 4.2)); bars(ax, groups, [pri, met, fin], [GRAY, BLUE, ORANGE], ['Cause Frequencies Only', 'Outage Metadata', 'Metadata + Public Evidence'], fmt='{:.2f}')
ax.set_ylabel('Log Loss (Lower Is Better)'); ax.set_ylim(0, 2.3); ax.legend(loc='upper right', fontsize=9.5, ncol=3)
save(fig, 3)

# Figure 4: per-cause recall (CV)
rc = ex['cv_recall']; hr = json.load(open('output/extra_holdout.json'))['holdout_recall']
fig, ax = plt.subplots(figsize=(9, 4.2))
bars(ax, [CAUSE[c] for c in CAUSE], [[rc['Metadata'][c] * 100 for c in CAUSE], [rc['Final'][c] * 100 for c in CAUSE]], [BLUE, ORANGE], ['Outage Metadata', 'Metadata + Public Evidence'], fmt='{:.0f}')
ax.set_ylabel('Recall in Cross-Validation (%)'); ax.set_ylim(0, 70); ax.legend(loc='upper left', fontsize=9.5)
save(fig, 4)

# Figure 5: reliability (top-class) and accuracy-coverage
oof = pd.read_csv('output/oof_final.csv'); labs = [c for c in oof.columns if c not in ('y', 'w')]
P = oof[labs].values; conf = P.max(1); corr = (np.array(labs)[P.argmax(1)] == oof.y.values).astype(float); w = oof.w.values
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 4.2))
bins = [0, 0.2, 0.3, 0.4, 0.5, 0.6, 1.0]; idx = np.digitize(conf, bins[1:-1])
xs, ys, ns = [], [], []
for b in range(len(bins) - 1):
    m = idx == b
    if m.sum() >= 5: xs.append(np.average(conf[m], weights=w[m])); ys.append(np.average(corr[m], weights=w[m])); ns.append(int(m.sum()))
a1.plot([0, 1], [0, 1], color=GRAY, lw=1, ls='--', label='Perfect Calibration'); a1.plot(xs, ys, color=ORANGE, lw=2, marker='o', ms=7, label='Final Model')
for x, y_, n in zip(xs, ys, ns): a1.annotate(f'n = {n}', (x, y_), textcoords='offset points', xytext=(6, -12), fontsize=8.5)
a1.set_xlabel('Predicted Probability of Top Cause'); a1.set_ylabel('Observed Share Correct'); a1.set_xlim(0, 1); a1.set_ylim(0, 1); a1.legend(loc='upper left', fontsize=9.5)
a1.text(0.97, 0.03, 'A', transform=a1.transAxes, fontsize=13, fontweight='bold', ha='right')
cv = ex['accuracy_coverage']
a2.plot([c['coverage'] * 100 for c in cv], [c['accuracy'] * 100 for c in cv], color=BLUE, lw=2, marker='o', ms=7, label='Final Model')
for c in cv: a2.annotate(f"{c['accuracy'] * 100:.0f}%", (c['coverage'] * 100, c['accuracy'] * 100), textcoords='offset points', xytext=(5, 6), fontsize=8.5)
a2.set_xlabel('Coverage: Share of Outages Given a Cause (%)'); a2.set_ylabel('Accuracy on Covered Outages (%)'); a2.set_xlim(0, 105); a2.set_ylim(0, 100); a2.invert_xaxis(); a2.legend(loc='upper right', fontsize=9.5)
a2.text(0.03, 0.03, 'B', transform=a2.transAxes, fontsize=13, fontweight='bold')
fig.tight_layout(); save(fig, 5)

# Figure 6: stage 2 log-MAE across three tests
t2 = tp['stage2']
rows = [('No Information (Pooled)', 'Pooled (no information)', 'Pooled', 'Pooled (no information)', GRAY),
        ('Metadata Mixture', 'Mixture: metadata-only causes', 'Metadata mixture', 'Mixture: metadata-only causes', BLUE),
        ('Evidence + Exam-Aware Mixture', 'Mixture: outside evidence + exam-aware gov durations', 'Final exam-aware mixture', 'Frozen model: outside evidence + exam-aware gov durations', ORANGE),
        ('Original OLS (True Cause)', '"Original paper model (OLS, true cause)"', 'Original OLS (true cause)', '"Original paper model (OLS, true cause)"', AQUA)]
s2.index = s2.index.str.strip('"'); h2.index = h2.index.str.strip('"')
series = [[s2.loc[a.strip('"'), 'logMAE'], t2[b]['logMAE'], h2.loc[c.strip('"'), 'logMAE']] for _, a, b, c, _ in rows]
fig, ax = plt.subplots(figsize=(9, 4.2)); bars(ax, groups, series, [r[4] for r in rows], [r[0] for r in rows], fmt='{:.2f}')
ax.set_ylabel('Log-MAE of Predicted Median (Lower Is Better)'); ax.set_ylim(0, 1.75); ax.legend(loc='upper right', fontsize=9, ncol=2)
save(fig, 7)
print('ok')

# Figure 7: cause-specific duration survival curves (weighted, Kaplan-Meier with no censoring)
import stage1 as S1
d = S1.d; yv = S1.y; wv = S1.w; dur = d.duration_hours.values; ew = d.exam_window.values == 1
grid = np.logspace(np.log10(0.25), np.log10(2000), 400)
def surv(m): x = dur[m]; ww = wv[m]; return np.array([ww[x > g].sum() / ww.sum() for g in grid])
fig, ax = plt.subplots(figsize=(9, 4.6))
cur = [('Government Directed, In Exam Window', (yv == 'GOVERNMENT_DIRECTED') & ew, BLUE, '-'),
       ('Government Directed, Outside Exam Window', (yv == 'GOVERNMENT_DIRECTED') & ~ew, BLUE, '--'),
       ('Power Outage', yv == 'POWER_OUTAGE', ORANGE, '-'), ('Cable Cut', yv == 'CABLE_CUT', AQUA, '-'),
       ('Weather or Natural', yv == 'WEATHER_NATURAL', '#6a4ce2', '-'), ('Technical', yv == 'TECHNICAL', '#f2a600', '-'),
       ('All Outages (Pooled)', np.ones(len(d), bool), '#555555', ':')]
for lab, m, c, ls in cur: ax.plot(grid, surv(m), color=c, ls=ls, lw=2, label=f'{lab} (n = {int(m.sum())})')
ax.set_xscale('log'); ax.set_xticks([0.5, 1, 2, 6, 12, 24, 72, 168, 720]); ax.set_xticklabels(['0.5', '1', '2', '6', '12', '24', '72', '168', '720'])
ax.set_xlabel('Outage Duration (Hours, Log Scale)'); ax.set_ylabel('Share of Outages Still Ongoing'); ax.set_ylim(0, 1.02)
ax.legend(loc='lower left', fontsize=8.8); save(fig, 6)

# confusion matrix (row-normalized, weighted, from averaged out-of-fold probabilities)
pred = np.array(labs)[P.argmax(1)]
cm = pd.crosstab(pd.Series(oof.y.values, name='true'), pd.Series(pred, name='pred'), values=w, aggfunc='sum', normalize='index').reindex(index=labs, columns=labs).fillna(0)
(cm * 100).round(0).to_csv('output/confusion_final.csv'); print((cm * 100).round(0))
