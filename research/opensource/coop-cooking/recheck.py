"""只读上游固定小文本。离线核结构，--online 在内存复核，不落地上游正文。"""
from pathlib import Path
import hashlib, json, re, sys, urllib.request, urllib.parse, concurrent.futures
root=Path(__file__).resolve().parent
data=json.loads((root/'records.json').read_text(encoding='utf8'))
jobs={}
for row in data['records']:
    repo,commit=row['repo'],row['commit']
    assert re.fullmatch(r'[\w.-]+/[\w.-]+',repo) and re.fullmatch('[a-f0-9]{40}',commit)
    assert row['license']=='MIT' and row['licenseProof']['path']=='LICENSE' and row['licenseScope']
    for lesson in row['lessons']:
        assert lesson['url']==lesson['files'][0]['links'][0] and lesson['blob']==lesson['files'][0]['blob']
    for f in [row['licenseProof'],*[t for lesson in row['lessons'] for t in lesson['files']]]:
        path=f['path']
        assert all(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*',part) for part in path.split('/'))
        assert path=='LICENSE' or path.endswith(('.gd','.tsx','.ts','.js','.cs','.html','.md'))
        tail=repo+'/'+commit+'/'+urllib.parse.quote(path)
        assert f['url']=='https://github.com/'+repo+'/blob/'+commit+'/'+urllib.parse.quote(path)
        assert f['http']==200 and f['bytes']<=450000 and f['links']
        assert re.fullmatch('[a-f0-9]{64}',f['sha256']) and re.fullmatch('[a-f0-9]{40}',f['blob'])
        for link in f['links']:
            m=re.fullmatch(re.escape(f['url'])+r'#L(\d+)(?:-L(\d+))?',link)
            assert m and 1<=int(m[1])<=int(m[2] or m[1])<=f['lines']
        jobs[tail]=f

def verify(job):
    tail,f=job
    url='https://raw.githubusercontent.com/'+tail
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Zaochang-public-read'}),timeout=14) as resp:
            assert resp.status==200 and resp.url==url
            raw=resp.read(450001)
        assert bytes([0]) not in raw and len(raw)==f['bytes']
        text=raw.decode('utf-8-sig')
        assert len(text.splitlines())==f['lines']
        assert hashlib.sha256(raw).hexdigest()==f['sha256'],'sha256'
        assert hashlib.sha1(b'blob '+str(len(raw)).encode()+bytes([0])+raw).hexdigest()==f['blob'],'blob'
        if f['path']=='LICENSE':
            s=' '.join(text.lower().split())
            assert all(v in s for v in ['mit license','permission is hereby granted, free of charge','without warranty'])
        return f['url'],True
    except Exception as err:
        return f['url'],type(err).__name__+' '+str(err)
def summary(ok=None):
    return dict(repositories=len(data['records']),lessons=sum(len(r['lessons']) for r in data['records']),files=len(jobs),
                rootLicenses=sum(f['path']=='LICENSE' for f in jobs.values()),online=ok is not None,
                passed=sum(v is True for v in (ok or {}).values()),issues={k:v for k,v in (ok or {}).items() if v is not True})
if __name__=='__main__':
    checked=None
    if '--online' in sys.argv:
        with concurrent.futures.ThreadPoolExecutor(2) as pool:
            checked=dict(pool.map(verify,jobs.items()))
    result=summary(checked)
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if result['issues']:sys.exit(1)
