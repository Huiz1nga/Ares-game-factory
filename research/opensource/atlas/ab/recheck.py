import json,re
from pathlib import Path
def history(root):
    prior=set()
    known=set()
    old_posts=set()
    for path in ['records.json','engine-notes/notes.json','growth/records.json','scale/records.json','regimes/records.json','transfer/catalog.json','playbook/records.json','authoring/mechanisms.json','loops/records.json','horizons/records.json','modulators/records.json','constraints/records.json','prototypes/records.json','routes/records.json','choice-systems/records.json']:
        prev=json.loads((root/path).read_text(encoding='utf-8-sig'))
        if isinstance(prev,list):
            items=prev+[p['comparison'] for p in prev if isinstance(p.get('comparison'),dict)]
        else:
            items=prev.get('candidates',prev.get('newEvidence',prev.get('evidence',[])))
            old_posts.update(p['url'].split('/')[-1] for p in prev.get('xPosts',[]))
        for row in items:
            name=row['source'].casefold()
            known.update(n.casefold() for n in [name,*row.get('aliases',[])])
            if re.fullmatch(r'[\w.-]+/[\w.-]+',name):
                prior.add(name)
    return prior,known,old_posts

import urllib.request, urllib.parse, json, re, hashlib
from concurrent.futures import ThreadPoolExecutor
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'read-only-source-study/1.0'})
    with urllib.request.urlopen(req,timeout=15) as f:
        if urllib.parse.urlparse(f.url).hostname not in ('github.com','raw.githubusercontent.com'): raise ValueError('host')
        buf=f.read(4*1024*1024+1)
        if len(buf)>4*1024*1024 or b'\0' in buf: raise ValueError('not small text')
        return f.status,f.url,buf
def file_at(r,v,path):
    base=r+'/'+v+'/'+urllib.parse.quote(path)
    code,url,b=get('https://raw.githubusercontent.com/'+base)
    lines=b.decode('utf-8-sig').splitlines()
    return dict(http=code,path=path,lines=len(lines),sha256=hashlib.sha256(b).hexdigest(),url='https://github.com/'+r+'/blob/'+v+'/'+urllib.parse.quote(path)),lines

import sys
from collections import Counter
root=Path(__file__).resolve().parent
data=json.loads((root/'records.json').read_text(encoding='utf-8'))
rows=data['candidates']
prior,known,_=history(root.parents[1])
names={r['source'].casefold() for r in rows}
assert len(names)==len(rows)==len({r['id'] for r in rows}) and names.isdisjoint(known)
assert data['dedup']==dict(prior=len(prior),new=len(names),total=len(prior|names))
jobs={}
doc=(root/'SOURCES.md').read_text(encoding='utf-8')
for r in rows:
    name,v=r['source'],r['version']
    assert re.fullmatch(r'[\w.-]+/[\w.-]+',name) and re.fullmatch('[0-9a-f]{40}',v)
    assert r['license']['code'] in ('MIT',)
    assert r['files'] and r['observed'] and r['limit'] and r['check']
    assert r['topic'] and r['tag'] and r['title']
    for a in r.get('aliases',[]):assert a.casefold() not in known|names
    for f in [r['license']['evidence'],*r['files']]:
        assert f['http']==200 and f['url']=='https://github.com/'+name+'/blob/'+v+'/'+urllib.parse.quote(f['path'])
        assert re.fullmatch(r'[\w. /-]+',f['path']) and '..' not in f['path']
        assert f['url'] in doc and re.fullmatch('[a-f0-9]{64}',f['sha256'])
        if 'range' in f:
            spans=f['range'].split(',')
            assert f['links']==[f['url']+'#L'+s.replace('-','-L') for s in spans]
            assert all(url in doc for url in f['links'])
            for span in spans:
                lo,*end=map(int,span.split('-'))
                assert 1<=lo<=(end[0] if end else lo)<=f['lines']
        jobs[(name,v,f['path'])]=f
summary=dict(**data['dedup'],kinds=Counter(r['kind'] for r in rows),files=len(jobs),priorNames=len(known),licenses=Counter(r['license']['code'] for r in rows),platforms=Counter(r['engine'].split()[0] for r in rows))
if '--online' in sys.argv:
    def compare(args):
        try:
            m,lines=file_at(*args)
            if not all(jobs[args][k]==value for k,value in m.items()):return m['url']+' changed'
            if args[2].lower().startswith(('license','licence')):
                license_type=next(r['license']['code'] for r in rows if r['source']==args[0])
                body=' '.join(' '.join(lines).lower().split())
                fragment='permission is hereby granted, free of charge'
                if fragment not in body:return m['url']+' license requires review'
        except Exception as e:return str(args)+' '+str(e)
    with ThreadPoolExecutor(max_workers=2) as pool:
        summary['mismatches']=[x for x in pool.map(compare,jobs) if x]
    summary['online']=True
print(json.dumps(summary,ensure_ascii=False,indent=2))
sys.exit(int(bool(summary.get('mismatches'))))
