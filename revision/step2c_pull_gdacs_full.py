"""Step 2c: GDACS disaster alerts, ALL of them.
The last run stopped at about 100 alerts per year, because GDACS sends
only one page of results per request. This version asks month by month,
one hazard type at a time, and keeps asking for more pages.
Run:  python3 step2c_pull_gdacs_full.py   (takes around 10 to 20 minutes)
"""
import datetime as dt, time
import requests, pandas as pd

URL = "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH"
FIELDS = ("eventtype", "eventid", "episodeid", "name", "alertlevel", "country", "iso3",
          "fromdate", "todate", "datemodified", "severitydata")
rows, seen = [], set()
today = dt.date.today()
for etype in ("EQ", "TC", "FL", "VO", "DR", "WF"):
    y, m = 2021, 12
    while dt.date(y, m, 1) <= today:
        start = dt.date(y, m, 1)
        nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
        page = 1
        while True:
            try:
                r = requests.get(URL, params={"eventlist": etype, "fromdate": str(start),
                                              "todate": str(nxt - dt.timedelta(days=1)),
                                              "alertlevel": "green;orange;red",
                                              "pagesize": 100, "pagenumber": page}, timeout=120)
            except Exception as e:
                print(etype, start, "error", e); break
            if r.status_code != 200 or not r.text.strip():
                break
            feats = r.json().get("features", [])
            new = 0
            for f in feats:
                p = f.get("properties", {})
                key = (p.get("eventtype"), p.get("eventid"), p.get("episodeid"))
                if key in seen:
                    continue
                seen.add(key); new += 1
                g = (f.get("geometry") or {}).get("coordinates", [None, None])
                row = {k: p.get(k) for k in FIELDS}
                row["lon"] = g[0] if isinstance(g, list) and len(g) > 1 else None
                row["lat"] = g[1] if isinstance(g, list) and len(g) > 1 else None
                rows.append(row)
            if len(feats) < 100 or new == 0:
                break
            page += 1; time.sleep(0.5)
        print(etype, start.strftime("%Y-%m"), "total so far:", len(rows))
        y, m = nxt.year, nxt.month
        time.sleep(0.3)
pd.DataFrame(rows).to_csv("hazard_gdacs_alerts_full.csv", index=False)
print(f"Saved {len(rows)} alerts. Send me hazard_gdacs_alerts_full.csv")
