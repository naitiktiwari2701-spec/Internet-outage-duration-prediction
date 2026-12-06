// Builds the revised JHSS manuscript, the figure-caption file and the response-to-reviewer file.
// Run: node build_revision.js   (reads all_results.json and, if present, page_map.json)
const fs = require("fs");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType,
        TabStopType, PageBreak, Footer, PageNumber, ExternalHyperlink } = D;
const R = JSON.parse(fs.readFileSync("output/all_results.json", "utf8"));
const PM = fs.existsSync("output/page_map.json") ? JSON.parse(fs.readFileSync("output/page_map.json", "utf8")) : {};
const OUT = "output/";

// ---------- numbers
const f = (x, d = 3) => (x < 0 ? "−" : "") + Math.abs(x).toFixed(d);
const pc = (x, d = 1) => (100 * x).toFixed(d) + "%";
const S1 = R.s1, H1R = R.h1, S2 = R.s2, H2R = R.h2, EX = R.ex, EXH = R.exh, SE = R.se, TP = SE.temporal;
const FIN = "Metadata + exam + disaster + quakes", FRZ = "Frozen model (metadata + outside evidence)";
const ll = (k) => f(S1[k].logloss);
const evc = Object.fromEntries(EX.evidence_by_cause.map(r => [r.y, r]));
const CN = { CABLE_CUT: "Cable cut", GOVERNMENT_DIRECTED: "Government-directed", MILITARY_ACTION: "Military action",
  OTHER_UNKNOWN: "Other or unknown", POWER_OUTAGE: "Power outage", TECHNICAL: "Technical", WEATHER_NATURAL: "Weather or natural" };
const LABS = Object.keys(CN);
const RAW = { CABLE_CUT: "Cable cut", GOVERNMENT_DIRECTED: "Government directed", MILITARY_ACTION: "Military action",
  OTHER_UNKNOWN: "Cyberattack, other, unknown", POWER_OUTAGE: "Power outage", TECHNICAL: "Technical problem, maintenance",
  WEATHER_NATURAL: "Weather, natural disaster" };
const EPI = { CABLE_CUT: 98, GOVERNMENT_DIRECTED: 77, MILITARY_ACTION: 21, OTHER_UNKNOWN: 81, POWER_OUTAGE: 100, TECHNICAL: 68, WEATHER_NATURAL: 42 };
const BOOT2 = [0.055, -0.072, 0.191];   // holdout_eval.py output: logMAE frozen minus pooled, episode bootstrap

// ---------- references (numbered in order of first citation; APA-7; live DOI/URL link)
const REFS = {
  dainotti: "Dainotti, A., Squarcella, C., Aben, E., Claffy, K. C., Chiesa, M., Russo, M., & Pescapé, A. (2011). Analysis of country-wide internet outages caused by censorship. In {i}Proceedings of the 2011 ACM SIGCOMM Internet Measurement Conference{/i} (pp. 1–18). ACM. |https://doi.org/10.1145/2068816.2068818",
  quan: "Quan, L., Heidemann, J., & Pradkin, Y. (2013). Trinocular: Understanding internet reliability through adaptive probing. In {i}Proceedings of the ACM SIGCOMM 2013 Conference{/i} (pp. 255–266). ACM. |https://doi.org/10.1145/2486001.2486017",
  ioda: "Internet Intelligence Lab. (n.d.). {i}IODA: Internet Outage Detection and Analysis{/i} [Data platform]. Georgia Institute of Technology. Retrieved November 2026, from |https://ioda.inetintel.cc.gatech.edu/",
  cfoutage: "Cloudflare. (n.d.). {i}Outage Center{/i} [Documentation]. Cloudflare Radar. Retrieved November 2026, from |https://developers.cloudflare.com/radar/investigate/outages/",
  cfdetect: "Cloudflare. (2023, September 26). {i}Gone offline: How Cloudflare Radar detects Internet outages{/i} [Blog post]. The Cloudflare Blog. |https://blog.cloudflare.com/detecting-internet-outages/",
  bischof: "Bischof, Z. S., Pitcher, K., Carisimo, E., Meng, A., Nunes, R. B., Padmanabhan, R., Roberts, M. E., Snoeren, A. C., & Dainotti, A. (2023). Destination unreachable: Characterizing internet outages and shutdowns. In {i}Proceedings of the ACM SIGCOMM 2023 Conference{/i} (pp. 608–621). ACM. |https://doi.org/10.1145/3603269.3604883",
  tiwari: "Tiwari, N. (2026). {i}Predicting internet outage duration from cause, type, and scope: Linear regression tested on unseen countries{/i} [Preprint]. Zenodo. |https://doi.org/10.5281/zenodo.23823355",
  belson: "Belson, D. (2024, June 21). {i}Exam-ining recent Internet shutdowns in Syria, Iraq, and Algeria{/i} [Blog post]. The Cloudflare Blog. |https://blog.cloudflare.com/syria-iraq-algeria-exam-internet-shutdown",
  kaufman: "Kaufman, S., Rosset, S., Perlich, C., & Stitelman, O. (2012). Leakage in data mining: Formulation, detection, and avoidance. {i}ACM Transactions on Knowledge Discovery from Data, 6{/i}(4), Article 15. |https://doi.org/10.1145/2382577.2382579",
  kapoor: "Kapoor, S., & Narayanan, A. (2023). Leakage and the reproducibility crisis in machine-learning-based science. {i}Patterns, 4{/i}(9), 100804. |https://doi.org/10.1016/j.patter.2023.100804",
  roberts: "Roberts, D. R., Bahn, V., Ciuti, S., Boyce, M. S., Elith, J., Guillera-Arroita, G., Hauenstein, S., Lahoz-Monfort, J. J., Schröder, B., Thuiller, W., Warton, D. I., Wintle, B. A., Hartig, F., & Dormann, C. F. (2017). Cross-validation strategies for data with temporal, spatial, hierarchical, or phylogenetic structure. {i}Ecography, 40{/i}(8), 913–929. |https://doi.org/10.1111/ecog.02881",
  radarlicense: "Cloudflare. (n.d.). {i}About Cloudflare Radar{/i} [Data licence and attribution terms]. Retrieved November 2026, from |https://radar.cloudflare.com/about",
  keepiton: "Access Now. (n.d.). {i}#KeepItOn: Fighting internet shutdowns around the world{/i}. Retrieved November 2026, from |https://www.accessnow.org/keepiton/",
  gdacs: "De Groeve, T., Vernaccini, L., & Annunziato, A. (2006). Modelling disaster impact for the Global Disaster Alert and Coordination System. In {i}Proceedings of the 3rd International ISCRAM Conference{/i}. ISCRAM. |https://www.idl.iscram.org/files/degroeve/2006/429_DeGroeve_etal2006.pdf",
  usgs: "U.S. Geological Survey. (2017). {i}Advanced National Seismic System (ANSS) comprehensive catalog{/i} [Data set]. U.S. Geological Survey. |https://doi.org/10.5066/F7MS3QZH",
  acled: "Raleigh, C., Linke, A., Hegre, H., & Karlsen, J. (2010). Introducing ACLED: An armed conflict location and event dataset. {i}Journal of Peace Research, 47{/i}(5), 651–660. |https://doi.org/10.1177/0022343310378914",
  hastie: "Hastie, T., Tibshirani, R., & Friedman, J. (2009). {i}The elements of statistical learning: Data mining, inference, and prediction{/i} (2nd ed.). Springer. |https://doi.org/10.1007/978-0-387-84858-7",
  kaplan: "Kaplan, E. L., & Meier, P. (1958). Nonparametric estimation from incomplete observations. {i}Journal of the American Statistical Association, 53{/i}(282), 457–481. |https://doi.org/10.1080/01621459.1958.10501452",
  brier: "Brier, G. W. (1950). Verification of forecasts expressed in terms of probability. {i}Monthly Weather Review, 78{/i}(1), 1–3. |https://doi.org/10.1175/1520-0493(1950)078<0001:VOFEIT>2.0.CO;2",
  chow: "Chow, C. K. (1970). On optimum recognition error and reject tradeoff. {i}IEEE Transactions on Information Theory, 16{/i}(1), 41–46. |https://doi.org/10.1109/TIT.1970.1054406",
  efron: "Efron, B. (1979). Bootstrap methods: Another look at the jackknife. {i}The Annals of Statistics, 7{/i}(1), 1–26. |https://doi.org/10.1214/aos/1176344552",
  cameron: "Cameron, A. C., & Miller, D. L. (2015). A practitioner’s guide to cluster-robust inference. {i}Journal of Human Resources, 50{/i}(2), 317–372. |https://doi.org/10.3368/jhr.50.2.317",
  pedregosa: "Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., Blondel, M., Prettenhofer, P., Weiss, R., Dubourg, V., Vanderplas, J., Passos, A., Cournapeau, D., Brucher, M., Perrot, M., & Duchesnay, É. (2011). Scikit-learn: Machine learning in Python. {i}Journal of Machine Learning Research, 12{/i}, 2825–2830. |https://doi.org/10.48550/arXiv.1201.0490",
  mckinney: "McKinney, W. (2010). Data structures for statistical computing in Python. In {i}Proceedings of the 9th Python in Science Conference{/i} (pp. 56–61). |https://doi.org/10.25080/Majora-92bf1922-00a",
  hunter: "Hunter, J. D. (2007). Matplotlib: A 2D graphics environment. {i}Computing in Science & Engineering, 9{/i}(3), 90–95. |https://doi.org/10.1109/MCSE.2007.55",
};
const order = [];
function C(...keys) {
  const ns = keys.map(k => { if (!REFS[k]) throw new Error("no ref " + k); let i = order.indexOf(k); if (i < 0) { order.push(k); i = order.length - 1; } return i + 1; });
  const s = [...ns].sort((a, b) => a - b); let out = [], i = 0;
  while (i < s.length) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; out.push(j - i >= 2 ? `${s[i]}–${s[j]}` : s.slice(i, j + 1).join(", ")); i = j + 1; }
  return "(" + out.join(", ") + ")";
}

// ---------- formatting (Times New Roman 12, 1.15 spacing, no indent, blank line between paragraphs)
const FONT = "Times New Roman", SZ = 24, LINE = 276, GAP = 240;
function runs(str, base = {}) {
  const parts = str.split(/(\{\/?(?:i|b|sup|sub)\})/); const st = { i: false, b: false, sup: false, sub: false }; const out = [];
  for (const p of parts) {
    const m = p.match(/^\{(\/?)(i|b|sup|sub)\}$/);
    if (m) { st[m[2]] = m[1] === ""; continue; }
    if (!p) continue;
    out.push(new TextRun({ text: p, font: FONT, size: base.size || SZ, italics: st.i || base.italics, bold: st.b || base.bold, superScript: st.sup, subScript: st.sub }));
  }
  return out;
}
const P = (t, o = {}) => new Paragraph({ children: runs(t, o), alignment: o.align || AlignmentType.LEFT,
  spacing: { line: LINE, after: o.after ?? GAP, before: o.before ?? 0 }, keepNext: o.keepNext, keepLines: o.keepLines, pageBreakBefore: o.pageBreakBefore });
const H1 = (n, t, o = {}) => new Paragraph({ children: [new TextRun({ text: n ? `${n}. ${t}` : t, bold: true, font: FONT, size: SZ })],
  heading: D.HeadingLevel.HEADING_1, spacing: { line: LINE, after: GAP, before: 0 }, keepNext: true, pageBreakBefore: o.pageBreakBefore });
const H2 = (n, t) => new Paragraph({ children: [new TextRun({ text: `${n} `, bold: true, font: FONT, size: SZ }), new TextRun({ text: t, italics: true, font: FONT, size: SZ })],
  heading: D.HeadingLevel.HEADING_2, spacing: { line: LINE, after: GAP }, keepNext: true });
const FIG = (n) => P(`[Figure ${n} about here; supplied as a separate file, Figure_${n}.png]`, { align: AlignmentType.CENTER });
const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, LINEB = { style: BorderStyle.SINGLE, size: 6, color: "000000" };
function TABLE(num_, heading, headers, rows, widths, opts = {}) {
  const total = widths.reduce((a, b) => a + b, 0); const fs_ = opts.size || 22;
  const cell = (t, w, hdr, al) => new TableCell({ width: { size: w, type: WidthType.DXA },
    borders: { top: NONE, left: NONE, right: NONE, bottom: hdr ? LINEB : NONE }, margins: { top: 30, bottom: 30, left: 70, right: 70 },
    children: [new Paragraph({ children: runs(String(t), { bold: hdr, size: fs_ }), alignment: al, spacing: { line: 240, after: 0 }, keepNext: true })] });
  const al = (j) => (opts.leftCols || [0]).includes(j) ? AlignmentType.LEFT : AlignmentType.CENTER;
  const tbl = new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths,
    borders: { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows: [new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, j) => cell(h, widths[j], true, al(j))) }),
           ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((t, j) => cell(t, widths[j], false, al(j))) }))] });
  return [new Paragraph({ children: [new TextRun({ text: `Table ${num_}`, bold: true, font: FONT, size: SZ }), new TextRun({ text: ". ", font: FONT, size: SZ }), ...runs(heading)],
            alignment: AlignmentType.LEFT, spacing: { line: LINE, after: 120 }, keepNext: true, keepLines: true }), tbl,
          new Paragraph({ children: [], spacing: { after: GAP } })];
}
function EQ(str, tag) {
  return new Paragraph({ tabStops: [{ type: TabStopType.CENTER, position: 4680 }, { type: TabStopType.RIGHT, position: 9360 }],
    spacing: { line: LINE, after: GAP }, keepLines: true,
    children: [new TextRun({ text: "\t", font: FONT, size: SZ }), ...runs(str), new TextRun({ text: `\t(eq${tag})`, font: FONT, size: SZ })] });
}
const PAGE = { size: { width: 12240, height: 15840 }, margin: { top: 720, bottom: 720, left: 1440, right: 1440 } };
const footer = () => ({ default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] })] }) });
const STYLES = { default: { document: { run: { font: FONT, size: SZ } } },
  paragraphStyles: [
    { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, bold: true, color: "000000" }, paragraph: { spacing: { before: 0, after: GAP }, keepNext: true, outlineLevel: 0 } },
    { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: SZ, color: "000000" }, paragraph: { spacing: { before: 0, after: GAP }, keepNext: true, outlineLevel: 1 } }] };

// =====================================================================================================
// MANUSCRIPT
// =====================================================================================================
const TITLE = "Inferring the Likely Cause of an Internet Outage from Public Evidence and Using It to Forecast Duration: A Two-Stage Test on Unseen Countries and Later Events";
const KEYWORDS = "internet outage; cause attribution; outage duration; Cloudflare Radar; probabilistic forecasting; multinomial logistic regression; exam-related shutdown; disaster alerts; grouped cross-validation; temporal validation; data leakage; calibration; negative result";

const s1m = S1["Metadata"], s1f = S1[FIN], s1p = S1["Prior (cause frequencies)"];
const h1m = H1R["Metadata"], h1f = H1R[FRZ], h1p = H1R["Prior"];
const ABSTRACT =
  `The cause of an internet outage is usually assigned after the event, yet an estimate of how long an outage will last is most useful when it begins. A previous version of this study found that an outage’s assigned cause, type and scope predicted its duration only weakly in countries a model had not seen (R² = 0.081). ` +
  `This revision asked a different question: can the likely cause of an outage be estimated from public evidence dated before it began, and do the resulting cause probabilities improve duration forecasts? ` +
  `The data were ${EX.n_records} outage records from the Cloudflare Radar Outage Center (January 2022 to August 2026; 137 countries), combined with published national exam calendars, alerts from the Global Disaster Alert and Coordination System, earthquake records from the U.S. Geological Survey and weekly conflict event counts. ` +
  `Stage 1, a regularized multinomial logistic regression, estimated probabilities for seven cause groups; Stage 2 combined cause-specific duration distributions in proportion to those probabilities. ` +
  `Models were tested by country-held-out cross-validation, by a forward-in-time split, and once on ${EXH.n_holdout} records published after the data cutoff, with all model choices fixed in advance. ` +
  `Public evidence improved cause attribution: log loss fell from ${f(s1m.logloss)} with outage metadata alone to ${f(s1f.logloss)} in cross-validation, and from ${f(TP.Metadata.logloss)} to ${f(TP.Final.logloss)} in the forward-in-time split. ` +
  `On the later records the model scored ${f(h1f.logloss)}, against ${f(h1m.logloss)} for metadata alone and ${f(h1p.logloss)} for cause frequencies, but the gain over metadata was not statistically clear (difference ${f(EXH.ll_frozen_minus_metadata[0])}; 95% interval ${f(EXH.ll_frozen_minus_metadata[1])} to ${f(EXH.ll_frozen_minus_metadata[2])}). ` +
  `Exam calendars and disaster alerts carried most of this information; earthquake and conflict data added none. ` +
  `The cause probabilities did not produce better duration forecasts: no mixture model beat a single pooled duration distribution consistently across the three tests, and even the true cause label improved duration prediction little. ` +
  `Independent sources agreed with 86.5% of 37 checked cause labels. Because most evidence records were revised after publication, the results approximate detection-time attribution retrospectively rather than in real time. ` +
  `Public evidence can help indicate why an outage occurred, but knowing why does not by itself reveal how long it will last.`;

const body = []; const add = (...x) => body.push(...x.flat());
add(new Paragraph({ children: [new TextRun({ text: TITLE, bold: true, font: FONT, size: SZ })], spacing: { line: LINE, after: GAP } }));
add(P("Naitik Tiwari{sup}a{/sup}"));
add(P("{sup}a{/sup}Cedarcrest High School, 14307 270th Ct NE, Duvall, Washington 98019, United States"));
add(P("E-mail: tiwari.naitik@outlook.com"));
add(P("{b}Corresponding author:{/b} Naitik Tiwari, e-mail tiwari.naitik@outlook.com; telephone +1 425-364-8859; postal address as above."));
add(P("{b}Abstract{/b}", { keepNext: true, after: 120 }));
add(P(ABSTRACT));
add(P("{b}Keywords:{/b} " + KEYWORDS + "."));

// ---- 1. Introduction
add(H1(1, "Introduction", { pageBreakBefore: true }));
add(P(`Internet outages interrupt schooling, business, health services and emergency communication. They have many causes: deliberate government-ordered shutdowns and censorship ${C("dainotti")}, power failures, damaged cables, severe weather, technical faults, planned maintenance and armed conflict. Measurement projects detect such events from network signals, for example by actively probing blocks of Internet addresses ${C("quan")} or by combining routing, probing and traffic data ${C("ioda")}. The Cloudflare® Radar Outage Center (Cloudflare, Inc., San Francisco, CA, USA) publishes the location, affected networks, type, scope, likely cause, and start and end times of each outage it records ${C("cfoutage")}. Traffic anomalies are detected automatically, but the cause is added later by analysts, who infer it from public information such as news reports and statements by network operators ${C("cfoutage", "cfdetect")}.`));
add(P(`Earlier research has shown that shutdowns and other outages leave different traces. In a merged data set of government-ordered shutdowns and spontaneous outages, Bischof and colleagues found that shutdowns were more likely on days of political mobilization, often lasted exact multiples of 30 minutes and recurred at fixed daily intervals ${C("bischof")}. That work characterized outages after the fact, once their causes were known. A different question is whether the likely cause of a new outage can be estimated, with a stated level of confidence, from public information that existed before the outage began.`));
add(P(`A previous version of this study asked whether an outage’s assigned cause, type and scope could predict its duration ${C("tiwari")}. When whole countries were held out of training, a linear model explained only 8.1% of the variation in log-duration (R² = 0.081), and typical predictions were off by a factor of about 3.3. The same model scored R² = 0.257 when rows were split at random, because repeated, near-identical events, such as scheduled exam shutdowns in Iraq ${C("belson")}, appeared in both training and test data. This kind of overestimate is known as data leakage ${C("kaufman", "kapoor")}, and holding out whole groups gives a more realistic test ${C("roberts")}. The earlier study also had a basic limitation: its model was given the cause label, but that label is assigned after an outage and is not known when the outage begins.`));
add(P(`This revision therefore reverses the order of the problem. It first asks whether the cause can be inferred from independent public evidence available before onset (Stage 1), and then whether the resulting cause probabilities improve duration forecasts (Stage 2). Four hypotheses were set out. H1: public evidence improves the accuracy and calibration of cause probabilities beyond cause frequencies and outage metadata. H2: different causes are associated with different kinds of evidence over different time windows. H3: duration forecasts that use inferred cause probabilities are more accurate than forecasts that ignore cause. H4: attribution improves as evidence arrives in the minutes after detection. H4 could not be tested with the available records, for reasons given in Section 2.8, and is not evaluated here.`));

// ---- 2. Materials and Methods
add(H1(2, "Materials and Methods"));
add(H2("2.1", "Outage records"));
add(P(`Outage records were downloaded from the Cloudflare Radar application programming interface (API) ${C("cfoutage")}. The main data set contained ${EX.n_records} records that began between 5 January 2022 and 31 August 2026, from 137 countries plus one group of 10 records whose country could not be resolved. Each record was assigned to one country, and the duration was the time from start to end in hours. Preparation of these records, including country assignment and the flagging of very long records, followed the earlier study ${C("tiwari")} without change. The data are licensed under CC BY-NC 4.0 and were used non-commercially with attribution ${C("radarlicense")}.`));
add(P(`Cloudflare uses ten cause labels. Labels with few records, or that describe similar mechanisms, were combined into seven cause groups before any model was fitted (Table 1): maintenance and technical problems formed one technical group, and cyberattack, other and unknown formed one other-or-unknown group, which therefore served as an unresolved category rather than a physical mechanism. Records from the same country with the same cause that each started within 7 days of the previous one were grouped into an episode, giving ${EX.n_episodes} episodes. Every record was weighted by 1 divided by the size of its episode, so that each episode counted once in model fitting and evaluation. Government-directed outages made up 424 records but only 77 episodes, because many were repeated daily shutdowns.`));
add(TABLE(1, "Cause groups used in this study. Episodes are the sum of record weights (each episode counts once). Median duration is weighted by episode. The last two columns give the share of records inside a published exam window and with an orange or red disaster alert in the outage’s country.",
  ["Cause group", "Cloudflare labels", "Records", "Episodes", "Median (h)", "Exam window", "Disaster alert"],
  LABS.map(k => [CN[k], RAW[k], EX.class_counts[k], EPI[k], EX.median_hours[k].toFixed(1), pc(evc[k].exam_window, 0), pc(evc[k].gd_or, 0)]),
  [1550, 2000, 1100, 1100, 1000, 1150, 1460], { leftCols: [0, 1] }));

add(H2("2.2", "Public evidence"));
add(P(`Four independent public sources were chosen because each could plausibly signal one or more causes and had records for the whole study period (Table 2). For each outage, only evidence dated before its start time was used.`));
add(P(`{i}Exam calendars.{/i} Governments in some countries restrict the Internet during national school examinations ${C("belson", "keepiton")}. Exam start and end dates were collected for Algeria, Iraq, Mauritania, Sudan and Syria for 2022 to 2026 from ministry announcements, news reports and shutdown-monitoring pages, with a source link for every row. Of 44 country-year-exam rows, 34 had full dates, 7 had only a start date (a 21-day window was then assumed), 2 could not be found and 1 year had no national exam. An outage was flagged as inside an exam window if its local start date fell between the start and end dates. A second flag recorded whether a calendar existed for that country and year, so that a missing calendar was not treated as evidence that no exam took place. These five countries were chosen because exam-related shutdowns had been reported there, so the calendar features carry this prior knowledge (Section 4).`));
add(P(`{i}Disaster alerts.{/i} The Global Disaster Alert and Coordination System (GDACS), run by the European Commission and the United Nations, issues alerts for earthquakes, tropical cyclones, floods, volcanoes, droughts and wildfires, each with a green, orange or red level ${C("gdacs")}. All 63,276 alerts from 2022 to 2026 were downloaded month by month and matched to countries. Three flags were made for each outage: any alert in the country that was active at onset or began in the previous 72 hours, any orange or red alert, and any tropical cyclone or flood alert.`));
add(P(`{i}Earthquakes.{/i} All 46,535 earthquakes of magnitude 4.5 or greater were downloaded from the U.S. Geological Survey catalog ${C("usgs")} and assigned to the nearest country by their coordinates. For each outage, the largest magnitude in its country in the 72 hours before onset was recorded, with a flag for magnitude 6 or greater.`));
add(P(`{i}Conflict and protest events.{/i} Weekly counts of protests, riots, battles, explosions, violence against civilians, strategic developments and fatalities were obtained from the Armed Conflict Location and Event Data project (ACLED) ${C("acled")} (613,437 events aggregated to country and week). For each outage, the counts for the last complete week before onset and their difference from the previous 26 weeks were used.`));
add(TABLE(2, "Data sources, what was used, and whether the information existed when an outage began. Coverage is the study period (January 2022 to November 2026); all sources were accessed in November 2026.",
  ["Source", "Used as", "Size", "Available at onset?"],
  [["Cloudflare Radar Outage Center", "Outage records and metadata", "862 + 60 records", "Partly: scope can be updated after detection"],
   ["Exam calendars (5 countries)", "Exam-window and calendar-exists flags", "41 usable rows", "Yes for 108 of 238 in-window outages (dated announcement); not documented for 130"],
   ["GDACS", "Alert flags, 72 h before onset", "63,276 alerts", "Issued in near real time, but 64.9% revised more than 1 day after start"],
   ["USGS earthquake catalog", "Largest magnitude, 72 h before onset", "46,535 events", "Published within minutes, but 99.6% revised more than 1 day later"],
   ["ACLED (aggregated)", "Weekly event counts", "613,437 events", "Weekly release with delay; dropped from final model"]],
  [2350, 2450, 1500, 3060], { leftCols: [0, 1, 3] }));

add(H2("2.3", "Stage 1: probabilities of cause"));
add(P(`Stage 1 was a multinomial logistic regression with L2 regularization ${C("hastie")}. For an outage with features {i}x{/i}, the probability of cause group {i}k{/i} is`));
add(EQ(`{i}p{/i}{sub}k{/sub}({i}x{/i}) = exp(β{sub}0k{/sub} + β{sub}k{/sub}{sup}T{/sup}{i}x{/i}) / Σ{sub}m{/sub} exp(β{sub}0m{/sub} + β{sub}m{/sub}{sup}T{/sup}{i}x{/i})`, 1));
add(P(`where the sum runs over all seven cause groups, so the probabilities add to 1. Outage metadata were the outage type (nationwide, regional, or network), the local day of the week, the local start hour (as sine and cosine), and the logarithms of 1 plus the numbers of affected networks and locations. The regularization strength was fixed at C = 0.1 before any evidence was added and was not tuned, so no inner tuning loop was needed. Numeric features were standardized and categorical features one-hot encoded, using training data only. Models were fitted with the episode weights.`));

add(H2("2.4", "Stage 2: duration forecasts"));
add(P(`For each cause group, the distribution of durations in the training data was estimated as a weighted empirical distribution, which is the Kaplan–Meier estimate when no records are censored ${C("kaplan")}. All records had ended, so no censoring adjustment was needed. The forecast distribution for a new outage mixes these distributions in proportion to its Stage 1 probabilities:`));
add(EQ(`{i}F{/i}({i}h{/i} | {i}x{/i}) = Σ{sub}k{/sub} {i}p{/i}{sub}k{/sub}({i}x{/i}) {i}F{/i}{sub}k{/sub}({i}h{/i})`, 2));
add(P(`where {i}F{/i}({i}h{/i} | {i}x{/i}) is the probability that the outage lasts {i}h{/i} hours or less and {i}F{/i}{sub}k{/sub} is the duration distribution of cause group {i}k{/i}. The median of this mixture was used as the point forecast. In the exam-aware version, the government-directed component was split into two distributions, one for outages inside an exam window and one for outages outside:`));
add(EQ(`{i}F{/i}{sub}gov{/sub}({i}h{/i}) = {i}F{/i}{sub}gov, exam{/sub}({i}h{/i}) if the outage is in an exam window, otherwise {i}F{/i}{sub}gov, other{/sub}({i}h{/i})`, 3));
add(P(`This split was added after the first Stage 2 results had been seen. It was motivated by the earlier finding that exam-related shutdowns are shorter ${C("tiwari")}, and it was declared in the frozen protocol (Section 2.6) so that the later records could test it.`));
add(P(`Stage 2 was compared with: a single pooled distribution of all training durations (no information); a mixture using metadata-only probabilities; a direct linear regression of log-duration on the same metadata and evidence, without a cause step; an oracle mixture that uses the true cause, which is not known at onset; and the earlier study’s linear model, which uses the true cause, type and scope.`));

add(H2("2.5", "Evaluation measures"));
add(P(`Cause probabilities were scored with the weighted log loss and the multiclass Brier score ${C("brier")}:`));
add(EQ(`Log loss = −(1/{i}W{/i}) Σ{sub}i{/sub} {i}w{/i}{sub}i{/sub} ln {i}p{/i}{sub}i,y{/sub}`, 4));
add(EQ(`Brier = (1/{i}W{/i}) Σ{sub}i{/sub} {i}w{/i}{sub}i{/sub} Σ{sub}k{/sub} ({i}p{/i}{sub}ik{/sub} − 1[{i}y{/i}{sub}i{/sub} = {i}k{/i}]){sup}2{/sup}`, 5));
add(P(`where {i}w{/i}{sub}i{/sub} is the episode weight of outage {i}i{/i}, {i}W{/i} is the sum of the weights, {i}p{/i}{sub}i,y{/sub} is the probability given to the true cause, and 1[·] equals 1 when the condition holds and 0 otherwise. Lower values are better for both; giving every cause equal probability scores a log loss of ln 7 = 1.946. Balanced accuracy (the average recall over causes) and macro-F1 were also reported for the most probable cause. Reliability was checked by comparing the predicted probability of the top cause with the observed share correct. To show the value of declining to name a cause when the model is unsure ${C("chow")}, accuracy was computed after keeping only the outages whose top probability exceeded a threshold, at coverages from 100% to 5%.`));
add(P(`Duration forecasts were scored with the weighted mean absolute error of the log of the predicted median (log-MAE),`));
add(EQ(`log-MAE = (1/{i}W{/i}) Σ{sub}i{/sub} {i}w{/i}{sub}i{/sub} | ln {i}m̂{/i}{sub}i{/sub} − ln {i}d{/i}{sub}i{/sub} |`, 6));
add(P(`where {i}m̂{/i}{sub}i{/sub} is the predicted median and {i}d{/i}{sub}i{/sub} the observed duration, by the share of forecasts within a factor of two of the observed duration, and by the Brier score for the event “restored within {i}h{/i} hours” at 2, 6, 12 and 24 hours.`));

add(H2("2.6", "Three tests"));
add(P(`{i}Country-held-out cross-validation.{/i} Countries were shuffled into 5 folds, and each fold was predicted by a model trained on the other four, so that no outage was predicted by a model that had seen its country. This was repeated 20 times with different shuffles (seed 42), and results are means over the 100 fits, with the standard deviation (SD) across folds. Because episodes never cross countries, no episode was split between training and test data.`));
add(P(`{i}Forward-in-time split.{/i} Models were trained on the ${TP.n_train} outages that began before 1 January 2025 and tested on the ${TP.n_test} that began from 1 January 2025 to 31 August 2026.`));
add(P(`{i}One-time test on later records.{/i} Before these records were examined, a protocol was written that fixed the features, the final model, the comparisons and the measures. The final Stage 1 model used metadata, exam calendars, disaster alerts and earthquakes; conflict counts were left out because they did not help in cross-validation. The final Stage 2 model was the exam-aware mixture. Then all ${EXH.n_holdout} records that began from 1 September to 26 November 2026 (${EXH.n_holdout_episodes} episodes, ${EXH.holdout_countries} countries) were downloaded, their file fingerprint (SHA-256) was recorded, and they were processed with the same code. Exam calendars for these dates were completed before the records were opened. The models were trained on all ${EX.n_records} earlier records and evaluated once. Uncertainty was described by resampling episodes with replacement 2,000 times ${C("efron", "cameron")}.`));
add(P(`{i}Ablation and time windows.{/i} In cross-validation, each evidence source was removed from the final model in turn, and the 72-hour window for disaster alerts and earthquakes was changed to 24 and 168 hours.`));

add(H2("2.7", "Checking the cause labels"));
add(P(`Cloudflare’s cause labels are themselves inferences ${C("cfoutage")}, so a sample was checked against independent sources. Six records were drawn at random from each cause group, at most one per episode (42 records). For each, the author searched for an independent report (operator or government statements, news reports, or other measurement projects) and recorded whether it confirmed the cause, was consistent with it, confirmed only that an outage occurred, disputed it, disagreed with it, or could not be found. No Cloudflare source was accepted as independent; the 42 records drew on 36 different web domains. Two of these domains (Internet Society Pulse and SMEX) also supplied exam-calendar dates, but no source used for checking was used to construct cause-related model inputs.`));

add(H2("2.8", "Timing audit"));
add(P(`The study aims to use only information available when an outage began. For each source, the date on which the information was published was compared with the outage start time where possible (Table 2). Exam dates had a documented announcement date for 108 of the 238 outages inside an exam window, and in every one of these cases the announcement came before the outage. For the other 130, the calendar was correct but its publication date was not recorded; 19 of the 41 calendar rows came from shutdown-monitoring pages, which reproduce official schedules. Disaster alerts and earthquake records are issued within minutes to hours, but the archived versions used here are final versions: 64.9% of GDACS alerts and 99.6% of earthquake records were revised more than a day after the event began. The original alert versions are not archived, and the Outage Center does not record when each record was first published. A replay of what was known at detection and at 5, 15, 30 and 60 minutes afterwards was therefore not possible. The study is a retrospective approximation of detection-time attribution, and no claims are made about attribution within minutes.`));

add(H2("2.9", "Software"));
add(P(`Analyses were run in Python 3 (Python Software Foundation, Wilmington, DE, USA) with scikit-learn ${C("pedregosa")}, pandas ${C("mckinney")}, Matplotlib ${C("hunter")}, reverse_geocoder and country_converter. All code and data are available in the project repository (see the Ethical Statement).`));

// ---- 3. Results
const ev = (k) => evc[k];
add(H1(3, "Results"));
add(H2("3.1", "Evidence differed by cause"));
add(P(`Figure 1 shows the study design. The four evidence sources lined up with different causes (Figure 2, Table 1). Of 424 government-directed records, ${EX.gov_in_exam} (${pc(ev("GOVERNMENT_DIRECTED").exam_window, 0)}) began inside a published exam window, compared with ${EX.nongov_in_exam} of the 438 records with other causes. Of 43 weather or natural outages, ${pc(ev("WEATHER_NATURAL").gd_or, 0)} had an orange or red disaster alert in the same country, compared with ${pc(ev("GOVERNMENT_DIRECTED").gd_or, 0)} of government-directed records and ${pc(ev("POWER_OUTAGE").gd_or, 0)} of power outages. Earthquakes of magnitude 6 or more preceded ${pc(ev("WEATHER_NATURAL").eq72_m6, 0)} of weather or natural outages and almost no others. No evidence source picked out military action, cable cuts or technical outages.`));
add(FIG(1)); add(FIG(2));

add(H2("3.2", "Stage 1: public evidence improved cause probabilities"));
add(P(`In cross-validation, outage metadata reduced log loss from ${f(s1p.logloss)} (cause frequencies only) to ${f(s1m.logloss)} (Table 3). Exam calendars gave the largest further gain (${ll("Metadata + exam calendar")}), followed by disaster alerts (${ll("Metadata + disaster alerts")}). Earthquakes alone changed log loss very little (${ll("Metadata + earthquakes")}), and conflict counts made it worse (${ll("Metadata + conflict/protest")}). The final model, with exam calendars, disaster alerts and earthquakes, reached ${f(s1f.logloss)}, with a Brier score of ${f(s1f.brier, 2)} and balanced accuracy of ${f(s1f.bal_acc, 2)}, compared with ${f(s1m.bal_acc, 2)} for metadata alone. The model with all four sources had a slightly higher balanced accuracy (${f(S1["Metadata + all four"].bal_acc, 2)}) but a worse log loss (${ll("Metadata + all four")}); log loss was the measure fixed in advance.`));
add(TABLE(3, "Stage 1 cause attribution in country-held-out cross-validation (5 folds × 20 repeats). Lower log loss and Brier score are better. SD is the standard deviation of log loss across folds.",
  ["Model", "Log loss (SD)", "Brier", "Balanced accuracy", "Macro-F1"],
  [["Cause frequencies only", "Prior (cause frequencies)"], ["Metadata", "Metadata"], ["Metadata + earthquakes", "Metadata + earthquakes"], ["Metadata + conflict counts", "Metadata + conflict/protest"],
   ["Metadata + disaster alerts", "Metadata + disaster alerts"], ["Metadata + earthquakes + disaster alerts", "Metadata + earthquakes + disaster alerts"], ["Metadata + exam calendars", "Metadata + exam calendar"],
   ["Metadata + all four sources", "Metadata + all four"], ["Final: metadata + exam + disaster + earthquakes", FIN]]
  .map(([n, k]) => [n, `${f(S1[k].logloss)} (${f(S1[k].logloss_sd, 2)})`, f(S1[k].brier), f(S1[k].bal_acc), f(S1[k].macro_f1)]),
  [3860, 1500, 1000, 1600, 1400]));
add(P(`The gain held in the two tests on later events (Figure 3, Table 4). In the forward-in-time split, log loss fell from ${f(TP.Metadata.logloss)} with metadata to ${f(TP.Final.logloss)} with evidence, and balanced accuracy rose from ${f(TP.Metadata.bal_acc, 2)} to ${f(TP.Final.bal_acc, 2)}. On the ${EXH.n_holdout} later records, the frozen model scored ${f(h1f.logloss)}, against ${f(h1m.logloss)} for metadata and ${f(h1p.logloss)} for cause frequencies. The improvement over cause frequencies was clear (difference ${f(EXH.ll_frozen_minus_prior[0])}; 95% interval ${f(EXH.ll_frozen_minus_prior[1])} to ${f(EXH.ll_frozen_minus_prior[2])}), but the improvement over metadata was not (difference ${f(EXH.ll_frozen_minus_metadata[0])}; 95% interval ${f(EXH.ll_frozen_minus_metadata[1])} to ${f(EXH.ll_frozen_minus_metadata[2])}). Only ${EXH.holdout_exam_window} of these records fell inside an exam window and only ${EXH.holdout_counts.WEATHER_NATURAL} were weather-related, so the evidence had few chances to help.`));
add(FIG(3));
add(TABLE(4, "Stage 1 cause attribution on later events. The forward-in-time split trains on outages before 2025 and tests on 2025 to August 2026; the later-records test trains on all 862 records and tests once on records from 1 September to 26 November 2026.",
  ["Test and model", "Log loss", "Brier", "Balanced accuracy", "Macro-F1"],
  [[`Forward-in-time (n = ${TP.n_test})`, "", "", "", ""],
   ["   Cause frequencies only", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(TP.Prior[m]))],
   ["   Metadata", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(TP.Metadata[m]))],
   ["   Metadata + public evidence", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(TP.Final[m]))],
   [`Later records (n = ${EXH.n_holdout})`, "", "", "", ""],
   ["   Cause frequencies only", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(h1p[m]))],
   ["   Metadata", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(h1m[m]))],
   ["   Frozen model (metadata + public evidence)", ...["logloss", "brier", "bal_acc", "macro_f1"].map(m => f(h1f[m]))]],
  [3860, 1300, 1100, 1700, 1400]));

add(H2("3.3", "Which evidence mattered"));
const AB = EX.ablation, WS = SE.window_sensitivity;
add(P(`Removing exam calendars from the final model raised cross-validated log loss from ${f(AB["Final model"].logloss)} to ${f(AB["Without exam calendar"].logloss)}, and removing disaster alerts raised it to ${f(AB["Without disaster alerts"].logloss)} (Table 5). Removing earthquakes lowered it slightly, to ${f(AB["Without earthquakes"].logloss)}, so earthquakes added nothing once disaster alerts were included; GDACS already issues alerts for large earthquakes. A model with evidence but without timing and scope metadata scored ${f(AB["Without timing and scope (evidence only)"].logloss)}, so the two kinds of information were complementary. Changing the window for disaster alerts and earthquakes from 72 hours to 24 or 168 hours changed log loss by less than 0.02.`));
add(TABLE(5, "Ablation and time-window sensitivity of the final Stage 1 model, country-held-out cross-validation. Each row removes one source or changes the window for disaster alerts and earthquakes.",
  ["Model", "Log loss", "Brier", "Balanced accuracy", "Macro-F1"],
  [...[["Final model (72 h window)", "Final model"], ["Without exam calendars", "Without exam calendar"], ["Without disaster alerts", "Without disaster alerts"], ["Without earthquakes", "Without earthquakes"], ["Evidence only (no timing or scope)", "Without timing and scope (evidence only)"]]
     .map(([n, k]) => [n, f(AB[k].logloss), f(AB[k].brier), f(AB[k].bal_acc), f(AB[k].macro_f1)]),
   ...[["24 h window", "24 h"], ["168 h window", "168 h"]].map(([n, k]) => [n, f(WS[k].logloss), f(WS[k].brier), f(WS[k].bal_acc), f(WS[k].macro_f1)])],
  [3860, 1300, 1100, 1700, 1400]));

add(H2("3.4", "Accuracy by cause, calibration and abstention"));
const rc = EX.cv_recall, hr = EXH.holdout_recall, CM = R.cm;
add(P(`Evidence raised recall most for weather or natural outages (${pc(rc.Metadata.WEATHER_NATURAL, 0)} to ${pc(rc.Final.WEATHER_NATURAL, 0)}), government-directed outages (${pc(rc.Metadata.GOVERNMENT_DIRECTED, 0)} to ${pc(rc.Final.GOVERNMENT_DIRECTED, 0)}) and cable cuts (${pc(rc.Metadata.CABLE_CUT, 0)} to ${pc(rc.Final.CABLE_CUT, 0)}) (Figure 4). Military action was never the top prediction, in cross-validation or with metadata alone; its records were most often assigned to power outage (${CM.MILITARY_ACTION.POWER_OUTAGE.toFixed(0)}%), cable cut (${CM.MILITARY_ACTION.CABLE_CUT.toFixed(0)}%) or government-directed (${CM.MILITARY_ACTION.GOVERNMENT_DIRECTED.toFixed(0)}%) (Table 6). Technical and other-or-unknown outages were frequently confused with each other. On the later records, the frozen model identified both weather records, 13 of 14 power outages and 2 of 8 military-action outages, but none of 7 technical outages.`));
add(FIG(4));
add(TABLE(6, "Confusion matrix of the final Stage 1 model in country-held-out cross-validation (episode-weighted, %). Rows are Cloudflare cause groups and columns are the most probable predicted group; each row sums to about 100%.",
  ["True cause", "Cable", "Gov.", "Military", "Other/unk.", "Power", "Technical", "Weather"],
  LABS.map(k => [CN[k], ...LABS.map(j => CM[k][j].toFixed(0))]),
  [1900, 950, 950, 1050, 1150, 950, 1300, 1110]));
const AC = EX.accuracy_coverage;
add(P(`Predicted probabilities were roughly calibrated: outages given a top-cause probability near 0.3 were correct about a third of the time, and those near 0.7 were correct about 80% of the time, although a small group near 0.55 (30 records) was correct less often than predicted (Figure 5A). Overall, the top cause was correct for ${pc(AC[0].accuracy, 0)} of outages. When the model named a cause only for the half of outages where it was most confident, accuracy rose to ${pc(AC[2].accuracy, 0)}, and for the most confident ${pc(AC[3].coverage, 0)} it rose to ${pc(AC[3].accuracy, 0)} (Figure 5B).`));
add(FIG(5));

add(H2("3.5", "Stage 2: cause probabilities did not improve duration forecasts"));
const s2k = { pooled: "Pooled (no information)", meta: "Mixture: metadata-only causes", evid: "Mixture: metadata + outside evidence", exam: "Mixture: outside evidence + exam-aware gov durations",
  direct: "Direct OLS: metadata + outside evidence (no cause step)", oracle: "Oracle: true cause known (not usable at detection)", orig: "Original paper model (OLS, true cause)" };
add(P(`Durations varied widely within every cause group (Figure 6). Government-directed outages inside an exam window had a weighted median of ${EX.gov_median_in_exam.toFixed(1)} h, compared with ${EX.gov_median_out_exam.toFixed(1)} h outside one, and weather or natural outages were the longest (median ${EX.median_hours.WEATHER_NATURAL.toFixed(1)} h).`));
add(FIG(6));
add(P(`In cross-validation, the pooled distribution had a log-MAE of ${f(S2[s2k.pooled].logMAE)} (Table 7). Mixing by metadata probabilities gave ${f(S2[s2k.meta].logMAE)}, and mixing by evidence probabilities gave ${f(S2[s2k.evid].logMAE)}, which was worse. Even the oracle that knew the true cause scored ${f(S2[s2k.oracle].logMAE)}. Only the exam-aware mixture improved clearly in cross-validation (${f(S2[s2k.exam].logMAE)}; ${pc(S2[s2k.exam].within2x, 1)} within a factor of two, against ${pc(S2[s2k.pooled].within2x, 1)} for the pooled distribution).`));
add(TABLE(7, "Stage 2 duration forecasts in country-held-out cross-validation. Log-MAE is the mean absolute error of the log of the predicted median (lower is better); a log-MAE of 1.25 means that typical forecasts are off by a factor of about 3.5. Brier scores are for restoration within 6 and 24 hours.",
  ["Model", "Log-MAE (SD)", "Within ×2", "Brier 6 h", "Brier 24 h"],
  [["Pooled distribution (no information)", "pooled"], ["Mixture: metadata probabilities", "meta"], ["Mixture: metadata + evidence probabilities", "evid"], ["Mixture: evidence + exam-aware government", "exam"],
   ["Direct regression, no cause step", "direct"], ["Oracle mixture: true cause (not available at onset)", "oracle"], ["Earlier study’s model: true cause, type, scope", "orig"]]
  .map(([n, k]) => { const r = S2[s2k[k]]; return [n, `${f(r.logMAE)} (${f(r.logMAE_sd, 2)})`, pc(r.within2x, 1), f(r.brier_6h), f(r.brier_24h)]; }),
  [4060, 1500, 1200, 1300, 1300]));
const t2 = TP.stage2;
add(P(`This advantage did not hold on later events (Table 8). In the forward-in-time split, the exam-aware mixture (${f(t2["Final exam-aware mixture"].logMAE)}) was close to the pooled distribution (${f(t2.Pooled.logMAE)}) and the metadata mixture (${f(t2["Metadata mixture"].logMAE)}). On the later records it was worse than the pooled distribution (${f(H2R["Frozen model: outside evidence + exam-aware gov durations"].logMAE)} against ${f(H2R[s2k.pooled].logMAE)}; difference ${f(BOOT2[0])}, 95% interval ${f(BOOT2[1])} to ${f(BOOT2[2])}). The earlier study’s model, which uses the true cause together with type and scope, was the most accurate in both later tests, but it relies on a label that is not known at onset (Figure 7).`));
add(FIG(7));
add(TABLE(8, "Stage 2 duration forecasts on later events.",
  ["Test and model", "Log-MAE", "Within ×2", "Brier 6 h", "Brier 24 h"],
  [[`Forward-in-time (n = ${TP.n_test})`, "", "", "", ""],
   ...[["Pooled distribution", "Pooled"], ["Mixture: metadata probabilities", "Metadata mixture"], ["Mixture: evidence + exam-aware government", "Final exam-aware mixture"], ["Earlier study’s model (true cause)", "Original OLS (true cause)"]]
     .map(([n, k]) => ["   " + n, f(t2[k].logMAE), pc(t2[k].within2x, 1), f(t2[k].brier_6h), f(t2[k].brier_24h)]),
   [`Later records (n = ${EXH.n_holdout})`, "", "", "", ""],
   ...[["Pooled distribution", s2k.pooled], ["Mixture: metadata probabilities", s2k.meta], ["Frozen: evidence + exam-aware government", "Frozen model: outside evidence + exam-aware gov durations"], ["Earlier study’s model (true cause)", s2k.orig]]
     .map(([n, k]) => ["   " + n, f(H2R[k].logMAE), pc(H2R[k].within2x, 1), f(H2R[k].brier_6h), f(H2R[k].brier_24h)])],
  [4060, 1300, 1300, 1300, 1400]));

add(H2("3.6", "Label check"));
add(P(`Of the 42 sampled records, independent reports were found for 37 (Table 9). Of these, 27 confirmed the cause and 5 were consistent with it, an agreement of 86.5% (32 of 37). Two reports confirmed only that an outage had occurred. Two disputed the cause: for cable-cut records in Cameroon and Chad, other sources pointed to different events. One disagreed: an Iranian record labeled with an unknown cause was described elsewhere as government throttling. Agreement was lowest for cable cuts and the other-or-unknown group.`));
const VT = { CABLE_CUT: [3, 0, 1, 2, 0, 0], GOVERNMENT_DIRECTED: [5, 1, 0, 0, 0, 0], MILITARY_ACTION: [5, 0, 1, 0, 0, 0], OTHER_UNKNOWN: [1, 2, 0, 0, 1, 2], POWER_OUTAGE: [5, 0, 0, 0, 0, 1], TECHNICAL: [3, 1, 0, 0, 0, 2], WEATHER_NATURAL: [5, 1, 0, 0, 0, 0] };
add(TABLE(9, "Independent check of Cloudflare cause labels (6 records per cause group, one per episode).",
  ["Cause group", "Confirmed", "Consistent", "Event only", "Disputed", "Disagrees", "Not found"],
  [...LABS.map(k => [CN[k], ...VT[k]]), ["Total", 27, 5, 2, 2, 1, 5]],
  [2040, 1400, 1300, 1200, 1150, 1150, 1120]));

// ---- 4. Discussion
add(H1(4, "Discussion"));
add(P(`H1 was supported. In all three tests, public evidence gave better cause probabilities than cause frequencies, and in cross-validation and the forward-in-time split it also beat outage metadata. On the later records, the model scored better than metadata alone, but the interval for that difference included zero, partly because the 60 records contained few exam-period or weather-related outages. The gain came mainly from two sources. Exam calendars identified the scheduled government shutdowns that dominate the data, and disaster alerts identified weather and natural outages. These sources did not help with military action, cable cuts or technical faults, which remained hard to tell apart; the label check also found most disagreement for cable cuts and unknown causes.`));
add(P(`H2 was partly supported. The causes did leave different evidence: government-directed outages coincided with exam calendars, and weather outages with disaster alerts and large earthquakes (Figure 2). However, earthquakes added nothing beyond disaster alerts, conflict counts added nothing at all, and results hardly changed between 24-hour and 168-hour windows. Because evidence was matched at the country level, this study could not estimate how far from an outage evidence remains informative. Weekly conflict counts are probably too coarse, since military-related outages tend to happen in countries where conflict is already constant; event locations matched to outage footprints might do better.`));
add(P(`H3 was not supported. Duration forecasts that mixed inferred cause probabilities were no better than a single pooled distribution in a consistent way, and the oracle that knew the true cause was barely better either. The exam-aware split, which looked useful in cross-validation, did not hold up in the forward-in-time split or on the later records. Since that split was chosen after an early look at the results, its failure on new data is a reminder that choices made after inspecting data tend to look better than they are ${C("kapoor")}. The underlying reason is visible in Figure 6: durations within each cause group span from under an hour to weeks, so knowing the cause narrows the forecast only a little. For the dominant group, scheduled exam shutdowns, the duration is already short and regular, while for other causes it depends on repair and political decisions that the evidence used here does not capture.`));
add(P(`These results agree with earlier work showing that shutdowns and spontaneous outages have different signatures ${C("bischof")}, and they add a test of whether such signatures can be turned into calibrated probabilities on countries and periods a model has not seen. In practical terms, a cause estimate is useful in itself: it can tell an observer whether an outage is likely to be a scheduled exam shutdown, a weather event or an unexplained fault, and the model can decline to name a cause when it is unsure (Figure 5B). It does not, however, provide a reliable estimate of when service will return.`));
add(P(`The study has several limitations. First, it is retrospective. Archived disaster alerts and earthquake records are final, revised versions, and exam calendar publication dates were documented for only part of the exam-window outages, so the results approximate rather than reproduce what could have been known at detection, and no claims are made about the first minutes after an outage (H4). Second, exam calendars were collected only for five countries where exam shutdowns had already been reported, so this feature includes prior knowledge of where such shutdowns happen; it would not reveal a new country beginning the practice. Third, evidence was matched by country and time window rather than by distance to the affected area, and no regional electricity-grid data or independent network measurements were added. Fourth, Cloudflare’s labels were treated as the truth; only 42 were checked, by one person, and about one in seven checked labels was not supported. Fifth, the data are dominated by a few countries and by repeated government shutdowns, some causes have few episodes (21 for military action), and the later-records test had only 42 episodes. Finally, the associations reported here are predictive, not causal: an exam window or a disaster alert makes a cause more likely but does not prove it.`));
add(P(`Future work could use the original, unrevised alert versions where they are archived, add independent network measurements ${C("ioda")} and regional power-grid data, match evidence by distance to the affected area, and have two reviewers verify a larger set of labels independently. Updating duration forecasts while an outage is still in progress, which requires treating unfinished outages as censored ${C("kaplan")}, is another natural extension.`));

// ---- 5. Conclusion
add(H1(5, "Conclusion"));
add(P(`Public evidence available before an outage began, mainly exam calendars and disaster alerts, improved estimates of the outage’s likely cause in countries and periods the model had not seen, and the probabilities were roughly calibrated. These better cause estimates did not translate into better duration forecasts, because durations vary widely within every cause. The results apply to the Cloudflare Radar records studied here and are a retrospective approximation of attribution at detection time. They suggest that public evidence can help explain why an outage occurred, but that forecasting how long it will last requires information beyond its cause.`));

// ---- back matter
add(H1(null, "Ethical Statement, Data Availability and Competing Interests"));
add(P(`The study used only public, aggregated records of network outages, disasters, earthquakes, exam dates and conflict events. It involved no human participants, animals, patients or personal information, so no ethical approval or informed consent was required. It was entirely computational and involved no hazardous materials or procedures. Cloudflare Radar data are licensed under CC BY-NC 4.0 and were used non-commercially with attribution ${C("radarlicense")}; ACLED data were used under its terms of use and only aggregated weekly counts are shared. The author declares no competing interests and received no funding for this work. Code, data and documentation are available at https://github.com/naitiktiwari2701-spec/Internet-outage-duration-prediction. A preprint of the earlier version of this study is posted on Zenodo ${C("tiwari")}.`));
add(H1(null, "Acknowledgements"));
add(P(`The author thanks Erick Siavichay for mentorship throughout the project, including comments on the concentration of the data in a few countries, on model choice and on the analysis of government-directed shutdowns, and for editing feedback on an earlier version of this manuscript. The author also thanks the reviewer and the editor, whose comments redirected the study toward cause attribution. Any errors are the author’s own.`));
add(H1(null, "Abbreviations", { pageBreakBefore: true }));
for (const a of ["ACLED: Armed Conflict Location and Event Data", "API: application programming interface", "CC BY-NC 4.0: Creative Commons Attribution-NonCommercial 4.0",
  "GDACS: Global Disaster Alert and Coordination System", "IODA: Internet Outage Detection and Analysis", "log-MAE: mean absolute error of the logarithm of the predicted median duration",
  "OLS: ordinary least squares", "R²: coefficient of determination", "SD: standard deviation", "SHA-256: Secure Hash Algorithm with a 256-bit output", "USGS: U.S. Geological Survey"]) add(P(a, { after: 120 }));
add(H1(null, "References", { pageBreakBefore: true }));
order.forEach((k, i) => {
  const [txt, url] = REFS[k].split("|");
  body.push(new Paragraph({ spacing: { line: LINE, after: GAP }, children: [...runs(`${i + 1}. ${txt}`),
    new ExternalHyperlink({ link: url, children: [new TextRun({ text: url, font: FONT, size: SZ, style: "Hyperlink", color: "0563C1", underline: {} })] })] }));
});
const unused = Object.keys(REFS).filter(k => !order.includes(k)); if (unused.length) console.log("UNUSED REFS:", unused);

const ms = new Document({ creator: "Naitik Tiwari", title: TITLE, styles: STYLES,
  sections: [{ properties: { page: PAGE }, footers: footer(), children: body }] });

// =====================================================================================================
// FIGURE CAPTIONS (10 pt)
// =====================================================================================================
const CAP = [
  `Study design. Outage records from the Cloudflare Radar Outage Center were combined with public evidence dated before each outage began. Stage 1 estimates cause probabilities and Stage 2 turns them into duration forecasts. Models were tested by country-held-out cross-validation, a forward-in-time split and a single test on 60 later records that were frozen before analysis. A sample of cause labels was checked against independent sources, and a timing audit examined whether each source was published before outage onset.`,
  `Share of outage records in each cause group with each type of public evidence: start inside a published exam window, an orange or red GDACS alert in the same country, a tropical cyclone or flood alert, and an earthquake of magnitude 6 or greater in the 72 hours before onset. Values are unweighted percentages of the records in each group (n = 862).`,
  `Log loss of Stage 1 cause probabilities in three tests: country-held-out cross-validation (5 folds × 20 repeats, n = 862), a forward-in-time split (trained before 2025, tested on 2025 to August 2026, n = 253), and a one-time test on later records (1 September to 26 November 2026, n = 60). Lower is better; equal probabilities for all seven causes would score 1.946.`,
  `Recall for each cause group in country-held-out cross-validation, for the model with outage metadata only and the final model with public evidence. Recall is the episode-weighted share of outages of that cause for which the cause was the most probable prediction, averaged over 20 repeats.`,
  `Calibration and abstention of the final Stage 1 model in country-held-out cross-validation. (A) Predicted probability of the most likely cause against the share of outages for which that cause was correct, in bins; n is the number of records in each bin, and the dashed line marks perfect calibration. (B) Accuracy when the model names a cause only for the outages where its top probability is highest, against the share of outages covered.`,
  `Mean absolute error of the log of the predicted median duration (log-MAE) for four duration models in three tests. Lower is better. The earlier study’s model uses the true cause label, which is not known when an outage begins; the other three models do not.`,
  `Share of outages still ongoing after each duration, by cause group (episode-weighted, log scale). Government-directed outages are split into those that began inside and outside a published exam window. Military action (n = 25) and other or unknown (n = 85) are omitted for readability; the dotted line shows all outages.`,
];
// map caption order to figure numbering in text: Fig 6 in text = duration curves, Fig 7 = log-MAE
const CAPS = [CAP[0], CAP[1], CAP[2], CAP[3], CAP[4], CAP[6], CAP[5]];
const cap = new Document({ styles: STYLES, sections: [{ properties: { page: PAGE }, children: [
  new Paragraph({ children: [new TextRun({ text: "Figure Captions", bold: true, font: FONT, size: 20 })], spacing: { after: 200 } }),
  new Paragraph({ children: runs(TITLE, { size: 20 }), spacing: { after: 200 } }),
  ...CAPS.map((c, i) => new Paragraph({ spacing: { line: LINE, after: 200 }, children: [new TextRun({ text: `Figure ${i + 1}. `, bold: true, font: FONT, size: 20 }), ...runs(c, { size: 20 })] }))] }] });

module.exports = { ms, cap, TITLE, ABSTRACT, runs, P, H1, H2, TABLE, PAGE, STYLES, footer, FONT, SZ, LINE, GAP, R, EX, EXH, TP, S1, S2, H1R, H2R, SE, f, pc, PM, OUT, BOOT2 };
if (require.main === module) {
  (async () => {
    fs.writeFileSync(OUT + "JHSS_Revised_Manuscript.docx", await Packer.toBuffer(ms));
    fs.writeFileSync(OUT + "JHSS_Figure_Captions.docx", await Packer.toBuffer(cap));
    console.log("refs:", order.length, "built");
  })();
}
