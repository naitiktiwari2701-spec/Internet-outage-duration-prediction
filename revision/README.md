# Revision: inferring outage cause from public evidence, then forecasting duration

This folder holds the code and data for the revised study, which was resubmitted to the *Journal of High School Science* in December 2026 after a "revise and resubmit" decision. The files in the repository's top level are the **original study** (duration from cause, type and scope; preprint: https://doi.org/10.5281/zenodo.23823355). They are left unchanged.

**Revised question.** Can the likely cause of an internet outage be estimated from public evidence dated before it began, and do those cause probabilities improve duration forecasts?

**Short answer.** Public evidence (mainly exam calendars and GDACS disaster alerts) improved cause probabilities in country-held-out cross-validation, in a forward-in-time split, and, against cause frequencies, in a one-time test on 60 later records. Cause probabilities did not improve duration forecasts.

## How to reproduce

Run from inside this folder, with `outages_model_ready.csv` in the folder above (the repository root). Python 3.8 or later with `pandas`, `numpy`, `scikit-learn`, `scipy`, `matplotlib`, `reverse_geocoder`, `country_converter` and `pytz`.

```
python3 features.py          # earthquake + conflict features   -> output/outages_with_evidence.csv
python3 features_gdacs.py    # disaster-alert features
python3 features_exam.py     # exam-calendar features
python3 stage1.py            # Stage 1 cause attribution, cross-validation -> output/stage1_results.csv
python3 stage2.py            # Stage 2 duration forecasts, cross-validation -> output/stage2_results.csv
python3 build_holdout.py     # prepare the 60 frozen later records
python3 holdout_eval.py      # one-time test on later records -> output/holdout_stage1.csv, holdout_stage2.csv
python3 extra.py             # ablation, recall by cause, accuracy-coverage
python3 extra_holdout.py     # later-record recall and bootstrap intervals
python3 sensitivity.py       # 24/72/168 h windows, forward-in-time split, out-of-fold probabilities
python3 figures.py           # Figure_1.png ... Figure_7.png in output/
```

`FROZEN_PROTOCOL.md` records the model choices fixed before the later records were opened. `data/holdout_receipt.txt` holds the SHA-256 fingerprint of those records.

## Data

| File | Source | Notes |
|---|---|---|
| `data/outages_holdout_FROZEN.csv` | Cloudflare Radar Outage Center | 60 records, 1 Sep to 26 Nov 2026; CC BY-NC 4.0 |
| `data/exam_calendar.csv` | Ministry announcements, news, shutdown monitors | One row per country, year and exam, with source link |
| `data/hazard_gdacs_alerts_full.csv` | GDACS | 63,276 alerts, 2022 to 2026 |
| `data/hazard_usgs_earthquakes.csv`, `data/eq_with_country.csv` | USGS ANSS ComCat | 46,535 earthquakes of M4.5+ |
| `data/acled_country_week.csv` | ACLED | **Aggregated** country-week counts only. Event-level ACLED data are not redistributed, per ACLED's terms of use |
| `data/verified_subset.csv` | Author's check against independent sources | 42 records, 6 per cause group |
| `data/timestamp_audit.md` | Author | Whether each source was published before outage onset |

The pull scripts (`step1_pull_holdout.py`, `step2_pull_hazards.py`, `step2c_pull_gdacs_full.py`) re-download the raw data. The Cloudflare script reads the API token from the `CLOUDFLARE_API_TOKEN` environment variable. Never put a token in a file.

## Limitations

This is a retrospective approximation of detection-time attribution. Archived disaster and earthquake records are revised versions, and Cloudflare does not publish when each record first appeared. No claims are made about attribution within minutes of detection.
