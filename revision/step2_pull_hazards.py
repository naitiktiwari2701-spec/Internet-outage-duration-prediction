"""Step 2: download natural-hazard events (no account needed).
 - USGS earthquakes, magnitude 4.5+, 2021-12 to now (with the time each was recorded)
 - GDACS disaster alerts (earthquakes, cyclones, floods, volcanoes, droughts, wildfires)
Run:  python3 step2_pull_hazards.py
"""
import datetime as dt, io, time
import requests, pandas as pd

now = dt.date.today()
frames = []
for y in range(2021, now.year + 1):
    for half in ((f"{y}-01-01", f"{y}-07-01"), (f"{y}-07-01", f"{y+1}-01-01")):
        r = requests.get("https://earthquake.usgs.gov/fdsnws/event/1/query",
                         params={"format": "csv", "starttime": half[0], "endtime": half[1],
                                 "minmagnitude": 4.5, "orderby": "time-asc"}, timeout=120)
        r.raise_for_status()
        if r.text.strip():
            frames.append(pd.read_csv(io.StringIO(r.text)))
        print("USGS", half, "ok"); time.sleep(1)
eq = pd.concat(frames, ignore_index=True)
eq.to_csv("hazard_usgs_earthquakes.csv", index=False)
print(f"USGS: {len(eq)} earthquakes saved")

try:
    rows = []
    for y in range(2021, now.year + 1):
        r = requests.get("https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH",
                         params={"eventlist": "EQ;TC;FL;VO;DR;WF", "fromdate": f"{y}-01-01",
                                 "todate": f"{y}-12-31", "alertlevel": "green;orange;red"},
                         timeout=120)
        r.raise_for_status()
        for feat in r.json().get("features", []):
            p = feat.get("properties", {})
            g = feat.get("geometry", {}).get("coordinates", [None, None])
            rows.append({k: p.get(k) for k in ("eventtype", "eventid", "episodeid", "name",
                         "alertlevel", "country", "iso3", "fromdate", "todate", "datemodified",
                         "severitydata")} | {"lon": g[0] if isinstance(g, list) else None,
                                              "lat": g[1] if isinstance(g, list) else None})
        print("GDACS", y, "ok"); time.sleep(1)
    pd.DataFrame(rows).to_csv("hazard_gdacs_alerts.csv", index=False)
    print(f"GDACS: {len(rows)} alerts saved")
except Exception as e:
    print("GDACS failed (that's OK, send me this message):", e)
print("Send me hazard_usgs_earthquakes.csv and hazard_gdacs_alerts.csv")
