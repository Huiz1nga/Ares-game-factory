"""Anonymous all-ages thumbnail sampler. Bytes live only until JPEG statistics are read.
No credentials, redirection, alternate mirrors, region switching or full-size fallback.
Python 3 + Pillow decoder, native curl. The browser needs none of these.
"""
import argparse
import collections
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import time
from datetime import datetime, timezone
from PIL import Image

WORK = Path(__file__).resolve().parents[2] / ".local" / "photometry"
META = WORK / "metadata"
CACHE = WORK / "measurements"
STOP = WORK / "screen-stop.json"
HOST = "shared.akamai.steamstatic.com"
LIMIT = 128 * 1024
VERSION = 1

def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")

def read(path):
    return json.loads(path.read_text(encoding="utf8"))

def save(path, item):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(item, separators=(",", ":")) + "\n",encoding="utf8")
    tmp.replace(path)

def url_for(meta, frame):
    app = meta["id"]
    file = frame["file"]
    if type(app) is not int or app < 1 or type(frame.get("ordinal")) is not int or frame["ordinal"]<0:
        raise ValueError("invalid source")
    if meta.get("state")!="ready" or frame not in meta.get("frames",[]):
        raise ValueError("not-public")
    if not re.fullmatch(r"steam/apps/"+str(app)+r"/(?:[a-f0-9]{16,64}/)?(?:ss_[a-f0-9]{40}(?:_[a-z]+)?|[0-9]{10})\.jpg(?:\?t=\d{1,13})?",file,re.I):
        raise ValueError("untrusted path")
    return "https://"+HOST+"/store_item_assets/"+re.sub(r"\.jpg(?=\?|$)",".116x65.jpg",file,flags=re.I)

def sample(data):
    if not data.startswith(b"\xff\xd8\xff") or not 400<=len(data)<=LIMIT:
        raise ValueError("not-small-jpeg")
    with Image.open(io.BytesIO(data),formats=["JPEG"]) as im:
        w,h = im.size
        if not (60<=w<=116 and 36<=h<=66 and im.mode=="RGB"):
            raise ValueError("unexpected-size-or-mode")
        im.load()
        pixels = list(im.get_flattened_data() if hasattr(im,"get_flattened_data") else im.getdata())
    # Exclude nearly black letterboxing only at opposite edges. No edits or image output.
    def bars(line):
        return sum(max(px)<=13 for px in line) >= .975*len(line)
    top=left=0
    while top<h//5 and bars(pixels[top*w:(top+1)*w]) and bars(pixels[(h-top-1)*w:(h-top)*w]):
        top+=1
    while left<w//5 and bars(pixels[left::w]) and bars(pixels[w-left-1::w]):
        left+=1
    hist = [0]*256
    bins = collections.Counter()
    light=chroma=warm=0
    for y in range(top,h-top):
        for r,g,b in pixels[y*w+left:(y+1)*w-left]:
            luma=2126*r+7152*g+722*b
            hist[(luma+5000)//10000]+=1
            light+=luma
            chroma+=max(r,g,b)-min(r,g,b)
            warm+=r-b
            bins[((r>>3)<<10)|((g>>3)<<5)|(b>>3)]+=1
    n=sum(hist)
    if n<1500 or len(bins)<3 or max(bins.values())>n*.97 or sum(hist[:6])>.94*n or sum(hist[-6:])>.94*n:
        raise ValueError("blank")
    # Unordered RGB555 counts and one-dimensional luma statistics, no pixel positions.
    return dict(width=w,height=h,edge=[left,top],n=n,light=light,chroma=chroma,warm=warm,
                histogram=hist,bins=[v for k in sorted(bins) for v in (k,bins[k])])

def get(url):
    if not re.fullmatch("https://"+re.escape(HOST)+r"/store_item_assets/steam/apps/[1-9]\d*/(?:[a-f0-9]{16,64}/)?(?:ss_[a-f0-9]{40}(?:_[a-z]+)?|\d{10})\.116x65\.jpg(?:\?t=\d{1,13})?",url,re.I):
        raise ValueError("not-public-thumbnail")
    if STOP.exists() or (WORK/"metadata-stop.json").exists():
        raise SystemExit("Access paused")
    result=subprocess.run(["curl.exe" if os.name=="nt" else "curl","-q","-sS","--proto","=https",
        "--max-time","18","--connect-timeout","8","--max-filesize",str(LIMIT),
        "--write-out","\n%{http_code}|%{content_type}|%header{retry-after}",url],
        capture_output=True,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    data,_,tail=result.stdout.rpartition(b"\n")
    parts=tail.decode("ascii","replace").strip().split("|")
    status,kind,retry=parts if len(parts)==3 else ("000","","")
    kind=kind.split(";")[0].lower()
    if (status in ("401","403","407","429","451") or status.startswith("3") or retry or
        (status=="200" and kind in ("text/html","application/xhtml+xml"))):
        save(STOP,dict(at=stamp(),status=status,retryAfter=retry[:48],kind=kind))
        raise SystemExit("Publisher restriction, stopped "+status)
    if result.returncode==63 and status=="200":
        raise ValueError("size-limit")
    if result.returncode or status.startswith(("0","5")):
        raise ConnectionError(status+"/"+str(result.returncode))
    if status!="200" or kind!="image/jpeg":
        raise ValueError("unavailable-"+status)
    return data

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--fetch-public-thumbs",action="store_true")
    parser.add_argument("--limit",type=int,default=3100)
    parser.add_argument("--follow",action="store_true")
    args=parser.parse_args()
    if not args.fetch_public_thumbs:
        parser.print_help()
        return
    context=read(WORK/"context.json")
    if context["host"]!=HOST or context["size"]!="116x65":
        raise SystemExit("Invalid source context")
    CACHE.mkdir(exist_ok=True)
    scanned=set()
    processed=good=fail=transient=0
    last=0
    idle=0
    seen=set()
    for path in CACHE.glob("*.json"):
        row=read(path)
        if row.get("sha"): seen.add(row["sha"])
    while processed<args.limit:
        files=[p for p in META.glob("*.json") if p.stem.isdecimal() and p.stem not in scanned]
        if not files:
            if args.follow and idle<18 and len(scanned)<context.get("catalogSize",float("inf")):
                time.sleep(5)
                idle+=1
                continue
            break
        idle=0
        for path in sorted(files,key=lambda p:int(p.stem)):
            scanned.add(path.stem)
            dst=CACHE/path.name
            if dst.exists(): continue
            meta=read(path)
            if meta["id"]!=int(path.stem) or meta["country"]!=context["country"] or meta["state"]!="ready":
                continue
            if STOP.exists() or (WORK/"metadata-stop.json").exists():
                raise SystemExit("Access paused")
            frame=meta["frames"][0]
            url=url_for(meta,frame)
            # Single flight. At most two starts/second, plus a break every 100 requests.
            time.sleep(max(0,last+.52-time.monotonic()))
            last=time.monotonic()
            processed+=1
            row={"id":meta["id"],"key":meta["key"],"ordinal":frame["ordinal"],
                 "sourceHash":hashlib.sha256(url.encode()).hexdigest(),"version":VERSION,"at":stamp()}
            try:
                data=get(url)
                transient=0
                digest=hashlib.sha256(data).hexdigest()
                if digest in seen:
                    raise ValueError("duplicate-frame")
                frameStats=sample(data)
                row.update(state="measured",sha=digest,bytes=len(data),stats=frameStats)
                seen.add(digest)
                good+=1
            except ConnectionError as ex:
                transient+=1
                print("transient",meta["id"],str(ex),flush=True)
                if transient>=3: raise SystemExit("Repeated transport failure")
                time.sleep(8*transient)
                continue
            except (ValueError,OSError,SyntaxError) as ex:
                fail+=1
                row.update(state=str(ex) if isinstance(ex,ValueError) else "decode-failure")
            finally:
                data=None
            save(dst,row)
            if processed==1 or processed%50==0:
                print(stamp(),"attempts",processed,"measured",good,"rejected",fail,flush=True)
            if processed>=args.limit: break
            if processed%100==0: time.sleep(3)
    print(stamp(),"finished",processed,"measured",good,"rejected",fail,flush=True)
if __name__=="__main__":
    main()
