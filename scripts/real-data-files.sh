#!/bin/sh
# Rebuilds public/data's two files, for Half a Million Points and Large Time Series, and prints the summaries their data modules keep.
#
# Usage: sh scripts/real-data-files.sh [work folder]. It downloads about 38 MB into the work folder (default: a temporary
# folder) and installs h5py and numpy there to read NOAA's netCDF file. The X-ray file must match the SHA-256 below;
# NOAA may replace its file under the same name, so check the hash before committing a new one.
set -eu

ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=${1:-$(mktemp -d)}
OUT="$ROOT/public/data"
mkdir -p "$WORK/dl" "$WORK/pylib" "$OUT"

XRS_URL=https://data.ngdc.noaa.gov/platforms/solar-space-observing-satellites/goes/goes16/l2/data/xrsf-l2-avg1m_science/sci_xrsf-l2-avg1m_g16_y2024_v2-2-2.nc
EOP_URL=https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now
NC="$WORK/dl/$(basename "$XRS_URL")"
EOP="$WORK/dl/eopc04.1962-now"
[ -s "$NC" ] || curl -fsSL -A "data-fetch/1.0" -o "$NC" "$XRS_URL"
[ -s "$EOP" ] || curl -fsSL -A "data-fetch/1.0" -o "$EOP" "$EOP_URL"
[ -d "$WORK/pylib/h5py" ] || python3 -m pip install -q --target "$WORK/pylib" h5py numpy

# GOES-16 XRS-B, one value a minute through 2024: Int16, little-endian, each the change in round(log10(W/m²) × 1000)
# since the last good minute; -32768 marks a missing minute. src/lib/xrs.ts reads it.
python3 -I - "$NC" "$WORK/xrs-b-2024.i16d" "$WORK/pylib" <<'PY'
import sys; sys.path.insert(0, sys.argv[3])
import json, h5py, numpy as np
f = h5py.File(sys.argv[1], "r")
t, flux, flag = f["time"][:], f["xrsb_flux"][:].astype("f8"), f["xrsb_flag"][:]
assert len(t) == 527040 and np.all(np.diff(t) == 60)
assert t[0] == 757339200.0
good = (flag == 0) & (flux > 0)
q = np.round(np.log10(np.where(good, flux, 1.0)) * 1000).astype(np.int32)
out = np.full(len(q), -32768, np.int32)
last = 0
for i in np.flatnonzero(good):
    out[i] = q[i] - last
    last = q[i]
out.astype("<i2").tofile(sys.argv[2])

# The preview the chart opens with: the lowest and the highest minute of each week, as minute index and log10 × 1000.
weeks = []
for w in range(0, len(q), 7 * 1440):
    idx = np.flatnonzero(good[w:w + 7 * 1440]) + w
    lo, hi = idx[np.argmin(q[idx])], idx[np.argmax(q[idx])]
    weeks += sorted([[int(lo), int(q[lo])], [int(hi), int(q[hi])]])
# The data summary: each month's lowest and highest minute.
months = []
start = np.datetime64("2024-01-01T00:00")
for m in range(12):
    a = int((np.datetime64(f"2024-{m + 1:02d}-01T00:00") - start) / np.timedelta64(1, "m"))
    b = int((np.datetime64(f"2025-01-01T00:00" if m == 11 else f"2024-{m + 2:02d}-01T00:00") - start) / np.timedelta64(1, "m"))
    idx = np.flatnonzero(good[a:b]) + a
    lo, hi = idx[np.argmin(q[idx])], idx[np.argmax(q[idx])]
    months.append({"lowest": [int(lo), int(q[lo])], "highest": [int(hi), int(q[hi])], "minutes": int(len(idx))})
print(json.dumps({"xrs": {"good": int(good.sum()), "peak": int(np.argmax(np.where(good, flux, 0))), "preview": weeks, "months": months}}))
PY
gzip -9 -n -c "$WORK/xrs-b-2024.i16d" > "$OUT/goes16-xrs-b-2024.i16d.gz"
python3 -I -c 'import hashlib, sys; h = hashlib.sha256(open(sys.argv[1], "rb").read()).hexdigest(); print(h, "matches" if h == sys.argv[2] else "DIFFERS from " + sys.argv[2], file=sys.stderr)' \
  "$OUT/goes16-xrs-b-2024.i16d.gz" c521a2e6a6a9a19a35e4de3b3f5dca21a93c54394cd3facd8741e47d9347545d

# Earth's day length, IERS EOP 20 C04: the difference from 86,400 s in milliseconds, one value a day from 1962.
python3 -I - "$EOP" "$OUT/earth-day-length.json" <<'PY'
import sys, json
rows = [l.split() for l in open(sys.argv[1]) if not l.startswith("#") and l.strip()]
start = "%04d-%02d-%02d" % tuple(int(v) for v in rows[0][:3])
values = [round(float(r[12]) * 1000, 3) for r in rows]
last = "%04d-%02d-%02d" % tuple(int(v) for v in rows[-1][:3])
json.dump({"start": start, "last": last, "unit": "ms", "values": values}, open(sys.argv[2], "w"), separators=(",", ":"))
years = {}
for r, v in zip(rows, values):
    years.setdefault(int(r[0]), []).append(v)
means = {y: round(sum(v) / len(v), 3) for y, v in years.items()}
lo = min(range(len(values)), key=lambda i: values[i])
hi = max(range(len(values)), key=lambda i: values[i])
day = lambda i: "%04d-%02d-%02d" % tuple(int(v) for v in rows[i][:3])
print(json.dumps({"lod": {"start": start, "last": last, "count": len(values), "means": means, "shortest": [day(lo), values[lo]], "longest": [day(hi), values[hi]]}}))
PY
ls -l "$OUT" >&2
