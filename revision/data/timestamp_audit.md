# Evidence timing audit (what was knowable when an outage started)

| Source | What we used | Available at onset? | Caveat |
|---|---|---|---|
| Exam calendars | Exam windows per country | 108 of 238 in-window outages have a documented announcement date, all before onset | 19 of 41 calendar rows come from shutdown-monitoring pages (Pulse, SMEX, Access Now) that reproduce official schedules; 130 in-window outages have no recorded announcement date |
| GDACS | Alerts active or begun within 72 h before onset | Alerts are issued in near real time | 64.9% of alerts were modified more than a day after they began; we used final versions, so values are retrospective |
| USGS | Largest quake in country within 72 h before onset | Event time and location published within minutes | 99.6% of records were updated more than a day later (reviewed magnitude); we used final versions |
| ACLED (not in final model) | Weekly counts, last completed week | Weekly release with delay | Excluded from final model |
| Outage metadata | Type, networks, locations, hour, day | Partly: scope can grow after detection | Scope recorded by Cloudflare after the fact |

Conclusion: the study is a retrospective approximation of detection-time attribution, not a real-time replay. Minute-level claims (+5/+15/+30/+60 min) are not made.
