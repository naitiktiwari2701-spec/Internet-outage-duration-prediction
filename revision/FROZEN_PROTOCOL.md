# Frozen protocol (written 2026-11-26, before the 60 post-cutoff records were opened)

Holdout file: outages_holdout_FROZEN.csv, sha256 6de8acaa7cf869caedc0cfd7b1a65e7cbb86d82628168e2f811120c3905c0f77, 60 records (2026-09-01 to 2026-11-26).

Stage 1 (cause attribution): multinomial logistic regression, C = 0.1, episode weights.
Features: outage type, day of week (local), sin/cos start hour, log(1+networks), log(1+locations),
exam_window, exam_cov, gd_any, gd_or, gd_tcfl, eq72_maxmag, eq72_m6. Eight cause groups as in stage1.py.
Conflict/protest (ACLED weekly) features are NOT in the final model (they did not help in cross-validation).

Stage 2 (duration): mixture of cause-specific weighted empirical duration distributions; the
government-directed component is split by exam_window (in / out).

Comparisons on the holdout: pooled distribution; metadata-only mixture; original OLS with true cause.
Metrics: log-MAE of predicted median, share within a factor of 2, Brier score at 2, 6, 12, 24 h;
for stage 1: log loss, Brier, balanced accuracy, macro-F1.

Disclosed: the exam-aware split was added after seeing the first stage-2 run; it was motivated by the
original paper's exploratory finding (exam shutdowns median 2.0 h vs 8.3 h). The holdout is its confirmatory test.
Exam calendars for holdout dates must be filled from published sources before the holdout is opened.
