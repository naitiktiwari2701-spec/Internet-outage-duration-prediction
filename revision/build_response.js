// Builds the comment-by-comment response to Reviewer 1 (JHSS manuscript 3374050).
const fs = require("fs");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, AlignmentType } = D;
const B = require("./build_revision.js");
const { runs, P, TABLE, PAGE, STYLES, footer, FONT, SZ, LINE, GAP, EX, EXH, TP, S1, S2, H1R, H2R, SE, f, pc, PM, OUT, BOOT2, TITLE } = B;
const L = (...ks) => ks.map(k => {
  const name = /^T\d$/.test(k) ? `Table ${k.slice(1)}` : /^F\d$/.test(k) ? `Figure ${k.slice(1)}` :
    ({ abstract: "Abstract", ethics: "Ethical Statement", refs: "References", "4lim": "Section 4, limitations paragraph", "4fut": "Section 4, final paragraph" }[k] || `Section ${k}`);
  const figPage = { F1: "3.1", F2: "3.1", F3: "3.2", F4: "3.4", F5: "3.4", F6: "3.5", F7: "3.5" };
  const pg = PM[k] || PM[figPage[k]];
  return pg ? `${name} (page ${pg})` : name;
}).join("; ");
const FIN = "Metadata + exam + disaster + quakes";
const body = []; const add = (...x) => body.push(...x.flat());
const Q = (t) => new Paragraph({ spacing: { line: LINE, after: GAP }, indent: { left: 360 }, children: [new TextRun({ text: "Reviewer comment: ", bold: true, font: FONT, size: SZ }), ...runs(t, { italics: true })] });
const QM = (sec, t) => new Paragraph({ spacing: { line: LINE, after: GAP }, indent: { left: 360 }, children: [new TextRun({ text: `Reviewer memorandum, Section ${sec}: `, bold: true, font: FONT, size: SZ }), ...runs(`“${t}”`, { italics: true })] });
const RESP = (t) => P(`{b}Response:{/b} ${t}`);
const LOC = (t) => P(`{b}Where:{/b} ${t}`);
let n = 0; const ITEM = (title) => add(P(`{b}${++n}. ${title}{/b}`, { keepNext: true }));

add(P("{b}Response to Reviewer 1{/b}"));
add(P("Journal of High School Science, manuscript 3374050"));
add(P(`Revised title: ${TITLE}`));
add(P("Author: Naitik Tiwari, Cedarcrest High School, Duvall, Washington, United States"));
add(P(`Dear Dr. Apte and Reviewer 1,`));
add(P(`Thank you for the careful review and for the detailed memorandum that came with it. I followed the proposed change in direction. The study no longer predicts duration from a cause label that is assigned after the event. It now asks whether the likely cause of an outage can be estimated from independent public evidence dated before the outage began, and whether those cause probabilities improve duration forecasts. I kept the original data set, the country-held-out evaluation and the original duration model as a baseline, as the memorandum suggested.`));
add(P(`Below, each paragraph of the reviewer’s comments is quoted in full, followed by my response and the place in the revised manuscript where the change appears. Because the memorandum contained many specific directions, I then quote each of them and respond in the same way. Page numbers refer to the revised manuscript file (JHSS_Revised_Manuscript.docx). Where I could not do what was asked, I say so and explain why, and the manuscript states the same limitation.`));
add(P(`In brief: public evidence improved cause attribution in all three tests (cross-validation, a forward-in-time split and a one-time test on 60 later records frozen in advance), mainly through exam calendars and disaster alerts. The cause probabilities did not improve duration forecasts. I report this as a negative result, as the memorandum suggested might be valuable. Because the archived evidence was revised after publication, I describe the study as a retrospective approximation of detection-time attribution and make no claims about the first minutes after detection.`));

add(TABLE(1, "Summary of the main changes.", ["Area", "Original submission", "Revision"], [
  ["Question", "Predict duration from the assigned cause, type and scope", "Infer cause probabilities from public evidence before onset; test whether they improve duration forecasts"],
  ["External data", "None", "Exam calendars (5 countries), 63,276 GDACS alerts, 46,535 USGS earthquakes, 613,437 ACLED events (aggregated)"],
  ["Models", "Linear regression, random forest, gradient boosting", "Stage 1 multinomial logistic regression (7 cause groups); Stage 2 mixture of cause-specific duration distributions"],
  ["Tests", "Country-held-out cross-validation", "Country-held-out cross-validation, forward-in-time split, one-time test on 60 later records under a frozen protocol"],
  ["Measures", "R², MAE, within ×2", "Log loss, Brier score, balanced accuracy, macro-F1, recall by cause, confusion matrix, reliability, accuracy-coverage; log-MAE, within ×2, Brier at 2–24 h"],
  ["Validation of labels", "None", "42 labels checked against independent sources (86.5% agreement among 37 found)"],
  ["Timing", "Not addressed", "Timing audit of every source; study labeled retrospective-only"],
  ["Literature", "16 references", "25 references, including prior shutdown characterization, IODA, GDACS, USGS, ACLED and forecast-scoring methods"]],
  [1700, 3000, 4660], { leftCols: [0, 1, 2] }));

add(P("{b}Part A. Reviewer comments{/b}", { keepNext: true }));
ITEM("Scientific novelty and contribution");
add(Q(`Although the manuscript demonstrates reasonable methodological rigor and an appreciation of the limitations of predictive modeling, it is not publishable in its current form because it lacks sufficient scientific novelty, conceptual advancement, and demonstrated practical utility. This study is a classic example of data availability dictating the research question rather than the research question dictating data acquisition. The findings are largely intuitive, and the application of sophisticated computational techniques to readily available data does not, in itself, constitute a meaningful scientific contribution.`));
add(RESP(`I agree, and I rebuilt the study around a question that required collecting new data rather than modeling the columns that were already available. The revised question is whether the likely cause of an outage, which in the original study was simply given, can be estimated from independent evidence that existed before the outage began. To answer it I collected four outside data sets (exam calendars from ministry and news sources, GDACS disaster alerts, USGS earthquakes and ACLED conflict counts), defined four hypotheses in advance, and tested them in three ways, including a one-time test on 60 records published after the data cutoff under a protocol frozen before those records were opened. The models are deliberately simple (a regularized multinomial logistic regression and a mixture of empirical duration distributions), so that the contribution lies in the question, the evidence and the evaluation rather than in the algorithm. The findings are not all intuitive: earthquake and conflict data added nothing, and better cause probabilities did not produce better duration forecasts, even when the true cause was known. The new introduction places the work relative to prior characterization of shutdowns and outages.`));
add(LOC(`Title and ${L("abstract")}; ${L("1")}; ${L("2.2", "T2")}; ${L("4")}.`));

ITEM("Change in research trajectory");
add(Q(`I propose a substantial change in research trajectory, as detailed in the attached PDF. Rather than predicting outage duration from an already assigned cause, the revised study should investigate whether the probable cause of an internet outage can be inferred within minutes of its occurrence by integrating independently sourced, spatiotemporally resolved data. These cause probabilities can subsequently inform outage duration predictions, thereby addressing a considerably more consequential scientific and practical problem.`));
add(RESP(`I made this change. Stage 1 now estimates calibrated probabilities for seven cause groups from outage metadata and public evidence dated before onset, and Stage 2 combines cause-specific duration distributions in proportion to those probabilities. Public evidence lowered cross-validated log loss from ${f(S1.Metadata.logloss)} (metadata only) to ${f(S1[FIN].logloss)}, and from ${f(TP.Metadata.logloss)} to ${f(TP.Final.logloss)} in the forward-in-time split. On the 60 later records the frozen model scored ${f(H1R["Frozen model (metadata + outside evidence)"].logloss)} against ${f(H1R.Metadata.logloss)} for metadata and ${f(H1R.Prior.logloss)} for cause frequencies; the gain over cause frequencies was clear, but the gain over metadata had a 95% interval that included zero (${f(EXH.ll_frozen_minus_metadata[1])} to ${f(EXH.ll_frozen_minus_metadata[2])}). The cause probabilities did not improve duration forecasts in a consistent way. One part of the request could not be met: “within minutes of its occurrence.” The archived disaster and earthquake records are final versions (64.9% and 99.6% revised more than a day after the event), and the Outage Center does not record when each entry was first published, so I could not reconstruct what was known at 5 to 60 minutes after detection. The manuscript therefore uses only evidence dated before outage onset, calls the study a retrospective approximation of detection-time attribution, and makes no minute-level claims (see item 7 below).`));
add(LOC(`${L("2.3", "2.4", "2.8")}; ${L("3.2", "3.5")}; ${L("T3", "T4", "T7", "T8")}.`));

ITEM("Following the attached memorandum");
add(Q(`The attached document provides a comprehensive research methodology, scientific rationale, mathematical framework, publicly accessible databases, and validation strategies. This proposed redirection builds upon the work already completed while offering substantial opportunities for scientific novelty, conceptual advancement, and real-world applicability. I encourage the author to pursue this research trajectory rather than attempt incremental improvements to the existing predictive models.`));
add(RESP(`I followed the memorandum’s “minimum feasible revision” (existing records plus three external streams, simple regularized models, grouped and temporal evaluation, an independently checked subset, and comparison with the original duration baseline), added a fourth stream, and did not attempt incremental improvements to the original models. Part B responds to each direction in the memorandum. Table 2 at the end of this letter lists the eight proposed experiments and what was done for each.`));
add(LOC(`Whole manuscript; see Part B below.`));

add(P("{b}Part B. Directions in the reviewer’s memorandum{/b}", { keepNext: true, before: 120 }));
ITEM("Sources of novelty");
add(QM(1, "Novelty: The proposed work would investigate the information gained from independent external evidence, the spatial and temporal scales at which it is informative, and how attribution uncertainty propagates into restoration forecasts."));
add(RESP(`These three questions are now hypotheses H1 to H3. Information gained is measured by comparing cause frequencies, metadata and metadata plus evidence, and by removing each source in turn. Temporal scale was tested with 24, 72 and 168-hour windows; spatial scale could only be tested at the country level (item 9). Propagation into restoration forecasts is Stage 2. I also cite and compare with the SIGCOMM 2023 study the memorandum referenced, and I do not claim priority beyond stating that I am testing calibrated, multi-cause attribution on unseen countries and later events.`));
add(LOC(`${L("1")}; ${L("T3", "T5")}; ${L("4")}.`));

ITEM("Preserving earlier findings and the post-cutoff records");
add(QM(2, "Retain this result as motivation for external exam-calendar features, not as confirmed prospective performance. The 40 post-cutoff records mentioned by the author should remain untouched until the final protocol is frozen."));
add(RESP(`The exam finding is now used only as motivation for collecting exam calendars, which come from ministry announcements and news reports rather than from Cloudflare’s descriptions. The earlier description flags are no longer used. The post-cutoff records were not opened until the protocol (features, final model, comparisons and measures) had been written. When they were downloaded on 26 November 2026, 60 records (42 episodes) were available from 1 September to 26 November 2026, rather than the 40 available at the time of the first submission; I used all 60 and recorded their SHA-256 fingerprint before analysis. The protocol also discloses that the exam-aware split of government durations was added after an early look at cross-validation results, so that the later records served as its confirmatory test. It was not confirmed.`));
add(LOC(`${L("2.4", "2.6")}; ${L("3.5")}; ${L("T8")}.`));

ITEM("Hypotheses H1–H4");
add(QM(3, "H1: External spatiotemporal evidence improves calibrated cause attribution beyond historical cause frequencies and network metadata alone. H2: Different mechanisms exhibit different spatial and temporal association scales. H3: Attributing cause with uncertainty improves restoration forecasts over unconditional and metadata-only models. H4: Information and calibration improve as evidence arrives, though individual probabilities may rise or fall."));
add(RESP(`All four are stated in the Introduction. H1 was supported in cross-validation and the forward-in-time split, and on the later records against cause frequencies but not clearly against metadata. H2 was partly supported: causes were associated with different evidence (exam windows for government-directed outages, disaster alerts for weather outages), but results did not depend on the time window, and spatial scale could not be estimated. H3 was not supported. H4 could not be tested because the evidence could not be reconstructed as it stood minute by minute (item 7); the manuscript says this explicitly.`));
add(LOC(`${L("1")}; ${L("4")}.`));

ITEM("Prediction clock and minute-level replay");
add(QM(3, "Define the prediction clock from the first observable outage alert, recording onset separately. At detection and at +5, +15, +30 and +60 min, construct features exclusively from information published or received by that cutoff. Do not assume a retrospective annotation was present at detection."));
add(RESP(`I used outage onset as the cutoff, so every feature uses only evidence dated before the outage started, and the Cloudflare cause label and description are never used as inputs. A replay at detection and at 5 to 60 minutes was not possible: the Outage Center does not publish a first-detection or first-publication time for its records, GDACS and USGS archives return the latest revision of each record, and only 108 of 238 exam-window outages have a dated calendar announcement (all before onset). I report these findings in a timing audit and label the study retrospective-only, following the memorandum’s own instruction for this case (Section 10 of the memorandum).`));
add(LOC(`${L("2.8")}; ${L("T2")}; ${L("4lim")}.`));

ITEM("Evidence features by mechanism and the unresolved category");
add(QM(4, "Retain unknown/unresolved as an abstention or separately defined label, not automatically a physical mechanism."));
add(RESP(`Cyberattack, other and unknown labels are combined into a separately defined “other or unknown” group that is treated as unresolved, not as a physical mechanism. In addition, the model can decline to name a cause when it is unsure, and accuracy against coverage is reported. Of the features listed in the memorandum’s Section 4, I implemented exam windows, disaster and earthquake indicators, and conflict and protest counts. Supply-chain data, cable-fault reports and DDoS alerts were not added because I could not find archives with global coverage for 2022 to 2026; the manuscript lists these as limitations.`));
add(LOC(`${L("2.1", "T1")}; ${L("2.5")}; ${L("3.4")}; Figure 5B.`));

ITEM("Pilot data streams");
add(QM(6, "Recommended pilot: begin with three high-feasibility streams: exam calendars, weather/disaster alerts, and political/conflict reports. Add regional grid feeds where available and IODA/RIPE network features. Supply-chain and cable incident data should be optional if archival coverage is insufficient."));
add(RESP(`I used the three recommended streams (exam calendars; GDACS disaster alerts; ACLED conflict and protest counts) plus USGS earthquakes. Conflict counts did not improve log loss in cross-validation and were left out of the final model before the later records were opened. Regional grid feeds and IODA/RIPE features were not added: the grid portals named in the memorandum cover Europe and the United States, while most outages in this data set occurred elsewhere, and processing routing and probing archives for 862 outages was beyond what I could complete for this revision. Both are named as future work.`));
add(LOC(`${L("2.2", "T2")}; ${L("3.2", "T3")}; ${L("4fut")}.`));

ITEM("Data provenance");
add(QM(6, "Record the data access date, URL/API query, licensing conditions, historical coverage, geographic resolution, event time, publication time, ingestion time and revision identifier. Store raw snapshots and derived features separately."));
add(RESP(`Table 2 of the manuscript lists each source, what was used, its size, and whether it was available at onset. Every exam-calendar row has its source link and, where found, its announcement date. Raw downloads, derived features, the frozen-protocol file and the SHA-256 receipt for the later records are stored separately in the project repository. Publication and revision times were recorded where the sources provide them (GDACS modification dates, USGS update times); they are not available for Cloudflare records.`));
add(LOC(`${L("T2")}; ${L("2.2", "2.6")}; ${L("ethics")}.`));

ITEM("Spatiotemporal evidence scores");
add(QM(7, "Use distance to the affected footprint, not a capital city when regional coordinates are known."));
add(QM(7, "Estimate scales on training folds and report sensitivity."));
add(RESP(`I did not fit the distance-decay score S{sub}k{/sub}(t). Most Outage Center records give only a country, or a list of networks without coordinates, so there is no affected footprint to measure distance from. Evidence was therefore matched by country and by time window (72 hours before onset for alerts and earthquakes; last complete week for conflict counts). Instead of fitted time scales, I report sensitivity to 24, 72 and 168-hour windows; log loss changed by less than 0.02. The manuscript states that spatial scale could not be estimated.`));
add(LOC(`${L("2.2")}; ${L("3.3", "T5")}; ${L("4")}.`));

ITEM("Electricity stress proxy");
add(QM(7, "Electricity stress proxy: use only if denominator components are consistently defined and known; complement with reserve margins, frequency and prior load-shedding alerts."));
add(RESP(`Following this condition, I did not build the proxy. Consistent demand, generation and import data at sub-daily resolution were not available for most countries in the data set, and the memorandum notes that annual national ratios are not a reliable indicator. Power outages are therefore identified only through metadata and disaster alerts, and the absence of grid data is listed as a limitation.`));
add(LOC(`${L("4lim")}.`));

ITEM("Exam-calendar indicator and missing calendars");
add(QM(7, "Use an explicit missing-value flag when the calendar is unavailable."));
add(RESP(`Done. Besides the exam-window indicator, a second indicator records whether a calendar exists for that country and year, so that a missing calendar is not read as “no exam.” I also disclose that calendars were collected only for five countries where exam shutdowns had already been reported, which builds that prior knowledge into the feature.`));
add(LOC(`${L("2.2")}; ${L("4lim")}.`));

ITEM("Stage 1 model");
add(QM(8, "Fit regularized multinomial logistic regression as the interpretable starting model. X contains the external evidence scores, raw network metadata available at detection, time of day and evidence-availability flags. Train with episode-aware weights; select regularization and calibrate probabilities within training folds only."));
add(RESP(`Done, with one difference. The model is an L2-regularized multinomial logistic regression with episode weights (each episode counts once), using metadata, local time of day and day of week, evidence indicators and the calendar-availability flag. Standardization and encoding are fitted on training folds only. Rather than tuning the regularization strength, I fixed it (C = 0.1) before any evidence was added, so that no information from test folds could influence it. No separate recalibration step was applied; instead, calibration is checked with a reliability plot, which shows that the probabilities are roughly calibrated. I note that the number of affected networks and locations may be updated after detection.`));
add(LOC(`${L("2.3")}; ${L("2.5")}; ${L("3.4")}.`));

ITEM("Abstention");
add(QM(8, "Provide an unresolved output when confidence or data coverage is insufficient. Select the abstention threshold on training data and report accuracy versus coverage. Do not label these probabilities as causal proof."));
add(RESP(`The accuracy-coverage curve shows accuracy rising from ${pc(EX.accuracy_coverage[0].accuracy, 0)} when a cause is named for every outage to ${pc(EX.accuracy_coverage[2].accuracy, 0)} for the half where the model is most confident. I report the full curve rather than one chosen threshold, so no single threshold is presented as the result; choosing one inside training folds is left to future work and is stated as such. The probabilities are described throughout as predictive associations, not causal proof.`));
add(LOC(`${L("2.5")}; ${L("3.4")}; Figure 5B; ${L("4lim")}.`));

ITEM("Stage 2 restoration forecasts");
add(QM(9, "Estimate cause-specific survival distributions using Kaplan–Meier as a simple baseline, or a regularized accelerated failure-time model if sufficient data exist. Include ongoing events as right-censored rather than deleting them. Avoid feeding final cause labels into test-time forecasts."));
add(RESP(`Done. Cause-specific distributions are weighted Kaplan–Meier estimates. All records in the data set had ended, so none had to be censored or deleted. Final cause labels are never used at test time except in the clearly labeled oracle and original-model comparisons. The survival curves by cause are shown in Figure 6.`));
add(LOC(`${L("2.4")}; ${L("3.5")}; Figure 6.`));
add(QM(9, "For an outage still active after elapsed time u, use cause probabilities conditioned on survival to u and the evidence known at u"));
add(RESP(`Not done. Updating forecasts during an outage depends on knowing what evidence existed at each elapsed time, which could not be reconstructed (item 7). It is listed as future work.`));
add(LOC(`${L("4fut")}.`));
add(QM(9, "Report probabilities of restoration within 2, 6, 12 and 24 additional hours, median predicted remaining duration if estimable, and prediction intervals. Compare against the original regression using log-MAE and factor-of-two accuracy as well as survival metrics."));
add(RESP(`Brier scores for restoration within 2, 6, 12 and 24 hours were computed for every model (6 and 24 hours are shown in the tables; all four are in the repository), together with log-MAE of the predicted median and the share within a factor of two, and the original regression is included as a comparison in all three tests. Prediction intervals were not reported.`));
add(LOC(`${L("2.5")}; ${L("T7", "T8")}; Figure 7.`));

ITEM("Grouped and temporal validation");
add(QM(10, "Use grouped nested cross-validation: outer country-held-out folds and inner grouped tuning; link multi-country episodes and avoid separating them across train/test. A separate forward-in-time test assesses deployment to future events."));
add(RESP(`The outer loop holds out whole countries (5 folds, 20 repeats). Because no hyperparameters were tuned, no inner loop was needed. Episodes are defined within a country, so no episode is split. One limitation remains: when a single event, such as a regional cable cut, appears as separate records for several countries, those records can fall in different folds. A forward-in-time test was added (trained before 2025, tested on 2025 to August 2026), in addition to the one-time test on later records.`));
add(LOC(`${L("2.6")}; ${L("T4", "T8")}.`));
add(QM(10, "Fit imputation, scaling, keywords, calibration and hyperparameters only on training data. Keep the final 40 records untouched, recognizing that they may be too few for reliable multiclass inference."));
add(RESP(`Scaling and encoding are fitted on training folds only; no keywords from descriptions are used; there was no imputation or tuning. The later records were untouched until the protocol was frozen. I agree that they are few: with 42 episodes, the interval for the difference against metadata includes zero, and the manuscript says so.`));
add(LOC(`${L("2.3", "2.6")}; ${L("3.2")}.`));

ITEM("Timestamps");
add(QM(10, "For each outage document onset, first detection, evidence publication and retrieval time, label confirmation time, and restoration time. Historical event timestamps are not publication timestamps. If availability cannot be reconstructed, exclude the feature from minute-level claims or label the experiment retrospective-only."));
add(RESP(`Onset and restoration are recorded for every outage, and evidence publication dates were recorded wherever sources provide them. First detection and label confirmation times are not published by Cloudflare. As the memorandum allows, the whole study is labeled retrospective-only and no minute-level claims are made.`));
add(LOC(`${L("2.8", "T2")}.`));

ITEM("Ground truth");
add(QM(10, "Ground truth: validate against operator reports, official notices and independent measurement evidence. Record sources and confidence, audit overlap with the predictor news feed, and distinguish agreement with Cloudflare from verified attribution. Two independent reviewers can adjudicate a feasible subset; report disagreement and ambiguous labels."));
add(RESP(`I checked a stratified sample of 42 labels (6 per cause group, one per episode) against operator and government statements, news reports and other measurement projects. Each was graded as confirmed, consistent, event only, disputed, disagrees or not found, and the disputed and disagreeing cases are described. No Cloudflare page was accepted as an independent source, and the 42 checks drew on 36 different web domains. In auditing overlap with the model inputs, I found that two of these domains (Internet Society Pulse and SMEX) were also sources of exam-calendar dates; they supplied dates, not cause labels, and no other checking source was used as an input. Agreement was 86.5% (32 of 37 found). The checks were made by one person (the author); a second independent reviewer was not available, and the manuscript states this as a limitation.`));
add(LOC(`${L("2.7")}; ${L("3.6", "T9")}; ${L("4lim")}.`));

ITEM("Evaluation measures and plots");
add(QM(11, "Report macro-F1, balanced accuracy, per-cause precision/recall, multiclass Brier score and log loss. Plot reliability curves with counts, confusion matrix, ablation effects with grouped confidence intervals, and accuracy-coverage curves for abstention."));
add(RESP(`Log loss, multiclass Brier score, balanced accuracy and macro-F1 are reported for every model; per-cause recall is shown in Figure 4 and the full confusion matrix in Table 6 (from which per-cause precision can also be read); the reliability curve with counts and the accuracy-coverage curve are in Figure 5. The ablation is reported with the standard deviation across folds rather than a bootstrap interval. For the one-time test, episode-level bootstrap intervals are given for the key paired differences.`));
add(LOC(`${L("2.5")}; ${L("T3", "T5", "T6")}; Figures 4 and 5; ${L("3.2")}.`));

ITEM("Causal interpretation");
add(QM(11, "A causal interpretation requires more than temporal coincidence. Consider matched non-outage windows or matched outages without the candidate exposure, with country, season and time-of-day matching. This helps distinguish ubiquitous background events from informative signals. The primary claim remains predictive association, not proof of causation."));
add(RESP(`I did not carry out a matched analysis. The manuscript makes only predictive claims and states that an exam window or a disaster alert makes a cause more likely without proving it. The comparison of evidence rates across cause groups (Figure 2) partly serves the same purpose, since it shows, for example, that orange or red alerts appeared before 56% of weather outages but only 2% of government-directed outages.`));
add(LOC(`${L("3.1")}; ${L("4lim")}.`));

ITEM("Required manuscript outputs");
add(QM(11, "Required manuscript outputs: cohort flowchart; source coverage and timestamp audit; cause taxonomy and label adjudication table; actual baseline and ablation results; probability evolution and calibration plots; restoration survival curves; held-out country and temporal test results; reproducible code and feature dictionary. Report limitations related to coverage, selection bias, rare causes, class imbalance and label uncertainty."));
add(RESP(`Cohort and design flowchart: Figure 1. Source coverage and timing audit: Table 2 and Section 2.8. Cause taxonomy and label check: Tables 1 and 9. Baseline and ablation: Tables 3 and 5. Calibration: Figure 5. Survival curves: Figure 6. Country-held-out and temporal results: Tables 3, 4, 7 and 8 and Figures 3 and 7. Code and data: project repository. Probability-evolution plots are not included because the minute-by-minute evidence could not be reconstructed. The limitations paragraph covers coverage, selection of exam countries, rare causes (21 military episodes), dominance of a few countries and label uncertainty.`));
add(LOC(`${L("4lim")}; ${L("ethics")}.`));

ITEM("Minimum feasible revision");
add(QM(11, "Minimum feasible revision: use existing records plus three external streams, simple regularized models, grouped and temporal evaluation, one independently verified subset, and a comparison against the original duration baseline. A working real-time dashboard is not required. Expand to all streams only if coverage warrants it."));
add(RESP(`All parts were done: existing 862 records; four external streams; regularized multinomial logistic regression and empirical duration mixtures; country-held-out, forward-in-time and post-cutoff tests; a checked subset of 42 labels (with the single-reviewer limitation noted above); and the original duration model as a baseline in every test.`));
add(LOC(`${L("2")}; ${L("3")}.`));

ITEM("Editorial direction and negative results");
add(QM(12, "A carefully executed negative result could also be valuable if it establishes the limits of early attribution under a realistic information budget."));
add(RESP(`The revision reports two kinds of limits. For attribution, public evidence helps for exam-related and weather-related outages but not for military action, cable cuts or technical faults. For restoration, even better cause estimates, and even the true cause, barely improve duration forecasts, because durations vary widely within each cause. I present the second finding plainly as a negative result in the Abstract, Discussion and Conclusion.`));
add(LOC(`${L("abstract")}; ${L("4", "5")}.`));

add(P(`{b}Experiments E1–E8 proposed in the memorandum (Section 10){/b}`, { keepNext: true, before: 120 }));
add(TABLE(2, "Status of each proposed experiment. Text in the first column is quoted from the memorandum.",
  ["Proposed experiment", "What was done", "Where"],
  [["E1: Prior baseline — “Training-fold cause frequencies; geography/time-only model; simple metadata-only classifier.”", "Done: cause frequencies and a metadata-only model (including time of day and day of week) in all three tests.", L("T3", "T4")],
   ["E2: External evidence — “External-only and metadata + external models, identical held-out cases. Test incremental value.”", "Done: evidence-only and metadata + evidence models on identical folds.", L("T3", "T5")],
   ["E3: Ablation — “Remove each source family in turn; report paired changes in loss and calibration.”", "Done for log loss, Brier score, balanced accuracy and macro-F1.", L("T5")],
   ["E4: Spatial/temporal scales — “Compare fixed kernels and fitted decay scales; sensitivity to location uncertainty.”", "Partly: 24, 72 and 168-hour windows compared; spatial kernels not possible with country-level locations.", L("3.3", "T5")],
   ["E5: Time replay — “At detection, +5, +15, +30, +60 min; evaluate active cases or a fixed cohort with explicit attrition.”", "Not possible: publication and revision times could not be reconstructed. Study labeled retrospective-only.", L("2.8")],
   ["E6: Generalization — “Group by country and shared episodes; additionally forward chronological validation.”", "Done: country-held-out cross-validation and a forward-in-time split.", L("2.6", "T4")],
   ["E7: Restoration — “Unconditional survival, metadata-only, inferred-cause mixture, and oracle final-cause benchmark (not deployable).”", "Done, plus a direct regression and the original model.", L("T7", "T8")],
   ["E8: Confirmation — “Freeze feature rules and model selection; evaluate untouched post-cutoff records and independently confirmed subset.”", "Done: frozen protocol, 60 later records evaluated once; 42-label independent check.", L("2.6", "3.6")]],
  [3900, 3300, 2160], { leftCols: [0, 1, 2], size: 20 }));
add(P(`{b}Other changes{/b}`, { keepNext: true }));
add(P(`Because the literature review was rated as neutral, the Introduction now discusses outage-detection systems, prior work comparing shutdowns with spontaneous outages, and the earlier version of this study, and the Methods cite the sources of every external data set and the scoring methods used. The title, abstract and keywords were rewritten for the new question. The figures are supplied as separate files without titles, and their captions are in a separate file, as the journal requires.`));
add(P(`Thank you again for the time spent on this manuscript and for the clear direction.`));
add(P(`Sincerely,`, { after: 0 })); add(P(`Naitik Tiwari`));

const doc = new Document({ styles: STYLES, sections: [{ properties: { page: PAGE }, footers: footer(), children: body }] });
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT + "JHSS_Response_to_Reviewer.docx", b); console.log("response built"); });
