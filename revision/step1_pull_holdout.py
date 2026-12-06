"""Step 1: pull Cloudflare Radar outages AFTER the study cutoff and freeze them.
These records are the final locked test set. Do not open the output file;
it is only used once, at the very end, after the model is frozen.
Run:  export CLOUDFLARE_API_TOKEN=your_token   then   python3 step1_pull_holdout.py
"""
import os, sys, json, hashlib, datetime as dt
import requests, pandas as pd

TOKEN = os.environ.get("CLOUDFLARE_API_TOKEN")
if not TOKEN:
    sys.exit("Set CLOUDFLARE_API_TOKEN first (see the top of this file).")

start = "2026-09-01T00:00:00Z"
end = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
r = requests.get("https://api.cloudflare.com/client/v4/radar/annotations/outages",
                 headers={"Authorization": f"Bearer {TOKEN}"},
                 params={"dateStart": start, "dateEnd": end, "limit": 1000, "format": "json"},
                 timeout=60)
r.raise_for_status()
rows = r.json()["result"]["annotations"]
df = pd.DataFrame(rows)
out = "outages_holdout_FROZEN.csv"
df.to_csv(out, index=False)
digest = hashlib.sha256(open(out, "rb").read()).hexdigest()
with open("holdout_receipt.txt", "w") as f:
    f.write(f"pulled_utc={dt.datetime.now(dt.timezone.utc).isoformat()}\n"
            f"date_range={start} to {end}\nrecords={len(df)}\nsha256={digest}\n")
print(f"Froze {len(df)} records ({start} to {end}).")
print("Send me holdout_receipt.txt and outages_holdout_FROZEN.csv. Don't open the CSV.")
