"""只读历史公开来源索引。--online 只请求记录中的公开 GitHub 固定正文，双线程。"""
import argparse,sys
from collections import Counter
import json,re
from pathlib import Path
def history(root):
    prior=set()
    known=set()
    for path in ['records.json','engine-notes/notes.json','growth/records.json','scale/records.json','regimes/records.json','transfer/catalog.json','playbook/records.json','authoring/mechanisms.json','loops/records.json','horizons/records.json','modulators/records.json']:
        prev=json.loads((root/path).read_text(encoding='utf-8-sig'))
        if isinstance(prev,list):
            items=prev+[p['comparison'] for p in prev if isinstance(p.get('comparison'),dict)]
        else:
            items=prev.get('candidates',prev.get('newEvidence',prev.get('evidence',[])))
        for row in items:
            name=row['source'].casefold()
            known.update(n.casefold() for n in [name,*row.get('aliases',[])])
            if re.fullmatch(r'[\w.-]+/[\w.-]+',name):
                prior.add(name)
    return prior,known

import urllib.request, urllib.parse, json, re, hashlib
from concurrent.futures import ThreadPoolExecutor
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'read-only-source-study/1.0'})
    with urllib.request.urlopen(req,timeout=15) as f:
        if urllib.parse.urlparse(f.url).hostname not in ('raw.githubusercontent.com',): raise ValueError('host')
        buf=f.read(4*1024*1024+1)
        if len(buf)>4*1024*1024 or b'\0' in buf: raise ValueError('not small text')
        return f.status,f.url,buf
def file_at(r,v,path):
    base=r+'/'+v+'/'+urllib.parse.quote(path)
    code,url,b=get('https://raw.githubusercontent.com/'+base)
    lines=b.decode('utf-8-sig').splitlines()
    return dict(http=code,path=path,lines=len(lines),sha256=hashlib.sha256(b).hexdigest(),url='https://github.com/'+r+'/blob/'+v+'/'+urllib.parse.quote(path)),lines

here=Path(__file__).resolve().parent
def require(ok,msg):
    if not ok: raise ValueError(msg)

def validate(online):
    db=json.loads((here/'records.json').read_text(encoding='utf-8'))
    old,known=history(here.parent)
    count=len(known)
    rows=db['candidates']
    jobs={}
    ids=set()
    for row in rows:
        name,rev=row['source'],row['version']
        require(re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',name) and re.fullmatch('[a-f0-9]{40}',rev),name)
        require(row['id'] not in ids and row['owner']==name.split('/')[0],row['id'])
        ids.add(row['id'])
        for n in [name,*row['aliases']]:
            require(n.casefold() not in known,n)
            known.add(n.casefold())
        require(all(row[key] for key in ['observed','limit','check','symbol']),name)
        for f in [row['overview'],row['license']['evidence'],*row['files']]:
            p=f['path']
            require(re.fullmatch('[a-zA-Z0-9_./-]+',p) and '..' not in p and f['http']==200,p)
            require(f['url']=='https://github.com/'+name+'/blob/'+rev+'/'+urllib.parse.quote(p),p)
            require(re.fullmatch('[a-f0-9]{64}',f['sha256']),p)
            ranges=f['ranges'].split(',')
            require(f['links']==[f['url']+'#L'+k.replace('-','-L') for k in ranges],p)
            for k in ranges:
                ends=list(map(int,k.split('-')))
                require(0<ends[0]<=ends[-1]<=f['lines'],p)
            jobs[name,rev,p]=(f['sha256'],f['lines'],f is row['license']['evidence'])
        require(row['url']==row['files'][0]['links'][0] and row['license']['code']=='MIT',name)
    require(db['dedup']=={'prior':len(old),'new':len(rows),'total':len(old)+len(rows)},'历史库数量发生变化')
    report={'dedup':db['dedup'],'previousNames':count,'files':len(jobs),'online':online,
        'sha256':hashlib.sha256((here/'records.json').read_text(encoding='utf-8').encode()).hexdigest()}
    for key in ['axis','engine','kind']:report[key]=dict(Counter(r[key] for r in rows))
    if online:
        def verify(job):
            digest,lines,mit=jobs[job]
            for _ in range(2):
                try:
                    info,body=file_at(*job)
                    require(info['sha256']==digest and lines==len(body),job[2])
                    if mit:
                        text=' '.join(' '.join(body).lower().split())
                        require('mit license' in text and 'permission is hereby granted' in text,job[0])
                    return True
                except Exception as e: err=e
            raise RuntimeError(str(job)+' '+str(err))
        with ThreadPoolExecutor(2) as pool:report['verified']=sum(pool.map(verify,jobs))
    return report

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--online',action='store_true')
    print(json.dumps(validate(parser.parse_args().online),ensure_ascii=False,indent=2))
