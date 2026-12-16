"""Independent offline verification and optional second-frame spot check.
Only --fetch-comparison can make requests. The ordinary checks use the standard library.
"""
import argparse
from bisect import bisect_left
from collections import Counter
from hashlib import sha256
from itertools import accumulate
from pathlib import Path
import json
import math
import random
import statistics
import time

HERE = Path(__file__).resolve().parent
BASE = HERE.parents[1] / ".local" / "photometry"
EXTRA = BASE / "comparison"
SEED = 20261215
PER_QUARTILE = 12
NAMES = ("light", "chroma", "contrast", "temperature")

def check(ok, msg):
    if not ok:
        raise ValueError(msg)

def read(file):
    return json.loads(file.read_text(encoding="utf-8-sig"))

def values(stats):
    n = stats["n"]
    cumulative = list(accumulate(stats["histogram"]))
    check(n == cumulative[-1], "histogram area")
    p10 = bisect_left(cumulative, (n + 9) // 10)
    p90 = bisect_left(cumulative, (9*n + 9) // 10)
    return (stats["light"]/(2550000*n), stats["chroma"]/(255*n),
            (p90-p10)/255, stats["warm"]/(255*n))

def check_primary(record, meta, row, evidence):
    _, app, colors, light, chroma, contrast, temperature, digest = record
    check(app == row["id"] == meta["id"] == evidence[0], "wrong application")
    check(meta["state"] == "ready" and row["state"] == "measured", "not public or not measured")
    check(meta["key"] == row["key"] == evidence[1], "name digest")
    check(row["sha"] == digest and row["sourceHash"] == evidence[4], "image digest")
    check(meta["frames"][0]["ordinal"] == row["ordinal"] == evidence[3], "first public frame")
    stats = row["stats"]
    check([stats["width"],stats["height"],row["bytes"],*stats["edge"]] == evidence[5:10] and meta["count"]==evidence[10], "dimensions or count")
    check(all(abs(u-v)<=0.00005001 for u,v in zip(values(stats),(light,chroma,contrast,temperature))),
          "metric mismatch")
    # A 5-bit channel identifies an interval eight levels wide. Independently
    # bound the unrounded sums and check the chosen bins against their ranks.
    n = stats["n"]
    bins = stats["bins"]
    total = y = span = rb = 0
    observed = []
    for key, mass in zip(bins[::2],bins[1::2]):
        q = (key//1024, (key//32)%32, key%32)
        r,g,b = q
        y += 8*mass*(2126*r+7152*g+722*b)
        span += 8*mass*(max(q)-min(q))
        rb += 8*mass*(r-b)
        total += mass
        rgb = tuple(v*8+v//4 for v in q)
        observed.append((sum(x*c for x,c in zip(rgb,(2126,7152,722))), key, mass))
    check(total == n and y <= stats["light"] <= y+70000*n, "light outside quantization bounds")
    check(abs(rb-stats["warm"]) <= 7*n and abs(span-stats["chroma"]) <= 7*n,
          "color outside quantization bounds")
    ranks = {}
    before = 0
    for _,key,mass in sorted(observed):
        ranks[key] = before, before+mass
        before += mass
    for c,(start,end) in zip(colors,((3,28),(37,65),(78,98))):
        r,g,b = bytes.fromhex(c[1:])
        key = (r//8)*1024+(g//8)*32+b//8
        check(key in ranks, "swatch not observed")
        lo, hi = ranks[key]
        check(lo < (end*n+50)//100 and hi > (start*n+50)//100, "swatch outside its band")

def inspect():
    text = (HERE/"facts.mjs").read_text(encoding="utf-8-sig")
    rows = json.loads(text.split("export const rows = ",1)[1])
    manifest = read(HERE/"manifest.json")
    check(len(rows) == len(manifest["evidence"]), "incomplete ledger")
    eligible = []
    for record, evidence in zip(rows,manifest["evidence"]):
        name = str(record[1])+".json"
        meta = read(BASE/"metadata"/name)
        row = read(BASE/"measurements"/name)
        check_primary(record,meta,row,evidence)
        if len(meta["frames"]) > 1:
            eligible.append(record)
    # Quartiles by measured luma. Randomization is only for QA, never for color.
    eligible.sort(key=lambda r:(r[3],r[1]))
    rng = random.Random(SEED)
    subset = []
    for i in range(4):
        group = eligible[len(eligible)*i//4:len(eligible)*(i+1)//4]
        subset.extend((i+1,row) for row in rng.sample(group,min(len(group),PER_QUARTILE)))
    return rows, len(eligible), subset

def confirm_decode(data,stats):
    # Second pass through the public JPEG using independent coordinate reads
    # and a sorted luma list. No image is saved and no spatial record survives.
    from PIL import Image
    from io import BytesIO
    x,y = stats["edge"]
    with Image.open(BytesIO(data),formats=["JPEG"]) as im:
        pixels = [im.getpixel((i,j)) for i in range(x,im.width-x) for j in range(y,im.height-y)]
    check(len(pixels)==stats["n"],"second decode area")
    r,g,b = (sum(channel) for channel in zip(*pixels))
    y_values = sorted((2126*u+7152*v+722*w+5000)//10000 for u,v,w in pixels)
    counts = Counter(y_values)
    check([counts[j] for j in range(256)]==stats["histogram"],"second decode histogram")
    check((2126*r+7152*g+722*b,r-b,sum(max(p)-min(p) for p in pixels)) ==
          (stats["light"],stats["warm"],stats["chroma"]), "second decode pixel sums")
    rgb = Counter((r//8)*1024+(g//8)*32+b//8 for r,g,b in pixels)
    check(dict(zip(stats["bins"][::2],stats["bins"][1::2]))==rgb,"second decode colors")

def acquire(rows,subset):
    import sample as source
    EXTRA.mkdir(exist_ok=True)
    context = read(BASE/"context.json")
    check(context["host"]==source.HOST and context["size"]=="116x65","unexpected source")
    seen = {r[7] for r in rows}
    for file in EXTRA.glob("*.json"):
        seen.add(read(file).get("sha"))
    last = failed = 0
    for _,record in subset:
        app = record[1]
        dst = EXTRA/(str(app)+".json")
        if dst.exists():
            continue
        meta = read(BASE/"metadata"/dst.name)
        check(meta["country"]==context["country"] and meta["state"]=="ready","invalid context")
        frame = meta["frames"][1]
        url = source.url_for(meta,frame)
        time.sleep(max(0,last+.64-time.monotonic()))
        last = time.monotonic()
        row = {"id":app,"version":source.VERSION,"key":meta["key"],"ordinal":frame["ordinal"],
               "sourceHash":sha256(url.encode()).hexdigest(),"at":source.stamp()}
        try:
            data = source.get(url)
            failed = 0
            key = sha256(data).hexdigest()
            if key in seen:
                raise ValueError("duplicate-frame")
            stats = source.sample(data)
        except ConnectionError as ex:
            failed += 1
            print("transport",app,ex)
            if failed>=3:
                raise SystemExit("Repeated transport failure")
            time.sleep(8*failed)
            continue
        except (ValueError,OSError,SyntaxError) as ex:
            row.update(state=str(ex) if isinstance(ex,ValueError) else "decode-failure")
        else:
            confirm_decode(data,stats)
            seen.add(key)
            row.update(state="measured",sha=key,stats=stats,bytes=len(data),crossChecked=True)
        finally:
            data = None
        source.save(dst,row)

def report(rows, eligible, subset):
    pairs = []
    skipped = []
    shifts = []
    seen = {r[7] for r in rows}
    strata = Counter()
    for quartile, record in subset:
        app = record[1]
        file = EXTRA/(str(app)+".json")
        extra = read(file) if file.exists() else {}
        if extra.get("state")!="measured":
            skipped.append([app,extra.get("state","absent")])
            continue
        meta = read(BASE/"metadata"/file.name)
        frame = meta["frames"][1]
        url = "https://shared.akamai.steamstatic.com/store_item_assets/"+frame["file"].replace(".jpg",".116x65.jpg")
        check(extra["id"]==app and extra["key"]==meta["key"] and extra["ordinal"]==frame["ordinal"],
              "wrong comparison")
        check(extra["sourceHash"]==sha256(url.encode()).hexdigest(),"second link hash")
        check(extra.get("crossChecked") and extra["sha"] not in seen, "missing decode check or duplicate frame")
        seen.add(extra["sha"])
        other = [round(v,4) for v in values(extra["stats"])]
        shifts.append([round(abs(a-b),4) for a,b in zip(record[3:7],other)])
        strata[quartile] += 1
        pairs.append([quartile,app,frame["ordinal"],extra["sourceHash"],extra["sha"],*other])
    def spread(seq):
        return {"median":round(statistics.median(seq),5),"p90":sorted(seq)[math.ceil(.90*len(seq))-1],
                "max":max(seq)}
    primaries = {row[1]:row for row in rows}
    return {"verified":len(rows),"eligible":eligible,"seed":SEED,"requested":len(subset),
        "measured":len(pairs),"quartiles":dict(sorted(strata.items())),"skipped":skipped,
        "absoluteShift":{name:spread(seq) for name,seq in zip(NAMES,zip(*shifts))},
        "lightDeltaAtLeast015":sum(s[0]>=.15 for s in shifts),
        "oppositeTemperatureBeyond004":sum(a*b<0 and min(abs(a),abs(b))>=.04
            for a,b in ((primaries[p[1]][6],p[-1]) for p in pairs)),
        "columns":["quartile","appid","ordinal","URLSHA256","imageSHA256",*NAMES],"pairs":pairs}

if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--fetch-comparison",action="store_true")
    mode = args.add_mutually_exclusive_group()
    mode.add_argument("--save",action="store_true")
    mode.add_argument("--verify",action="store_true")
    opts = args.parse_args()
    rows,eligible,subset = inspect()
    if opts.fetch_comparison:
        acquire(rows,subset)
    result = report(rows,eligible,subset)
    out = HERE/"validation.json"
    encoded = json.dumps(result,indent=2)+"\n"
    if opts.save:
        out.write_text(encoded,encoding="utf8",newline="\n")
    if opts.verify:
        check(out.read_text(encoding="utf8")==encoded,"comparison audit changed")
    print(json.dumps({k:v for k,v in result.items() if k not in ("columns","pairs","skipped")}))
