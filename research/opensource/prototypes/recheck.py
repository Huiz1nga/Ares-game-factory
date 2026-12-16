import json,re
from pathlib import Path
def history(root):
    prior=set()
    known=set()
    old_posts=set()
    for path in ['records.json','engine-notes/notes.json','growth/records.json','scale/records.json','regimes/records.json','transfer/catalog.json','playbook/records.json','authoring/mechanisms.json','loops/records.json','horizons/records.json','modulators/records.json','constraints/records.json']:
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

def submission(number,repo):
    url='https://github.com/lappemic/awesome-ai-built-games/issues/'+str(number)
    code,_,b=get(url)
    data=json.loads(re.search(r'<script [^>]*type="application/ld\+json"[^>]*>(.*?)</script>',b.decode(),re.S)[1])
    body=data['articleBody'].replace('\r\n','\n').strip()
    author=data['author']['name']
    if author.lower()!=repo.split('/')[0].lower() or 'https://github.com/'+repo.lower() not in body.lower():raise ValueError('origin mismatch '+repo)
    return dict(url=url,number=number,http=code,author=author,posted=data['datePublished'],sha256=hashlib.sha256(body.encode()).hexdigest())

import sys
from collections import Counter
root=Path(__file__).resolve().parent
data=json.loads((root/'records.json').read_text(encoding='utf-8-sig'))
prior,known,_=history(root.parent)
rows=data['candidates']
names={row['source'].casefold() for row in rows}
assert len(names)==len(rows) and names.isdisjoint(known)
assert data['dedup']==dict(prior=len(prior),new=len(names),total=len(prior|names)),len(prior)
jobs={}
posts=[]
for r in [data['directory'],*rows]:
    name,v=r['source'],r['version']
    assert re.fullmatch(r'[\w.-]+/[\w.-]+',name) and re.fullmatch('[0-9a-f]{40}',v)
    assert r['license']['code'] in ('MIT','Apache-2.0','CC0-1.0')
    for m in [r['overview'],r['license']['evidence'],*r.get('files',[])]:
        assert m['http']==200 and m['url']=='https://github.com/'+name+'/blob/'+v+'/'+urllib.parse.quote(m['path'])
        assert re.fullmatch('[a-f0-9]{64}',m['sha256']) and '..' not in m['path']
        if 'links' in m:
            assert len(m['links'])==len(m['ranges'].split(','))
            for a,b in zip(m['links'],m['ranges'].split(',')):
                lo,hi=map(int,(b if '-' in b else b+'-'+b).split('-'))
                assert 0<lo<=hi<=m['lines'] and a==m['url']+'#L'+b.replace('-','-L')
        jobs[(name,v,m['path'])]=m
    if r.get('level')=='A':
        p=r['claim']['post']
        assert p['author'].casefold()==name.split('/')[0].casefold() and p['http']==200
        assert r['claim']['listing'].startswith(data['directory']['overview']['url']+'#L')
        posts.append((p,name))
assert len(set(p['url'] for p,n in posts))==len(posts)==5
stats=dict(**data['dedup'],kinds=Counter(r['kind'] for r in rows),levels=Counter(r['level'] for r in rows),githubPosts=len(posts),xPosts=0,uniqueTextFiles=len(jobs))
if '--online' in sys.argv:
    def compare(args):
        try:
            if len(args)==2:
                p,r=args
                if p!=submission(p['number'],r):return p['url']+' changed'
            else:
                m,lines=file_at(*args)
                if not all(jobs[args][k]==value for k,value in m.items()):return m['url']+' changed'
                if args[0]==data['directory']['source'] and args[2]=='README.md':
                    for row in rows[:5]:
                        line=lines[int(row['claim']['listing'].split('#L')[1])-1].lower()
                        if not any(w in line for w in row['source'].lower().split('/')[1].split('-')+['otherlife']):return 'list changed'
        except Exception as e:return str(args)[:95]+' '+str(e)
    with ThreadPoolExecutor(max_workers=2) as pool:
        stats['mismatches']=[x for x in pool.map(compare,[*jobs,*posts]) if x]
    stats['online']=True
print(json.dumps(stats,ensure_ascii=False,indent=2))
sys.exit(int(bool(stats.get('mismatches'))))
