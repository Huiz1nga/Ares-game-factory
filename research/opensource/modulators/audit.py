"""Modulator records. Defaults to local validation. --online reads pinned public text only."""
import argparse, hashlib, sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote
import json,re
from pathlib import Path
def history(root):
    prior=set()
    known=set()
    old_posts=set()
    for path in ['records.json','engine-notes/notes.json','growth/records.json','scale/records.json','regimes/records.json','transfer/catalog.json','playbook/records.json','authoring/mechanisms.json','loops/records.json','horizons/records.json']:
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


here=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(here.parent))
from verify import get, raw

def require(ok, message):
    if not ok: raise ValueError(message)

def check(db,online):
    prior,known,_=history(here.parent)
    known_count=len(known)
    jobs={}
    ids=set()
    def verify_file(row,f):
        repo=row['source']
        oid=row['version']
        path=f['path']
        url='https://github.com/'+repo+'/blob/'+oid+'/'+quote(path)
        req=raw(repo,oid,path)
        require(f['url']==url and f['http']==200 and f['lines']>0,path)
        require(re.fullmatch(r'[0-9a-f]{64}',f['sha256']) and jobs.setdefault(req,f['sha256'])==f['sha256'],url)
        ranges=f['ranges'].split(',')
        require([url+'#L'+r.replace('-','-L') for r in ranges]==f['links'],url)
        for r in ranges:
            require(re.fullmatch(r'\d+(-\d+)?',r),r)
            v=[int(s) for s in r.split('-')]
            require(1<=v[0]<=v[-1]<=f['lines'],url+' '+r)

    projects=db['candidates']
    for row in projects:
        rid=row['id']
        require(rid not in ids and re.fullmatch('[a-z]+',rid),rid)
        ids.add(rid)
        names={s.casefold() for s in [row['source'],*row['aliases']]}
        require(not names.intersection(known),'duplicate '+row['source'])
        known.update(names)
        require(row['owner']==row['source'].split('/')[0],rid)
        require(re.fullmatch('[a-f0-9]{40}',row['version']),rid)
        require(re.fullmatch(r'[\w.-]+/[\w.-]+',row['source']),rid)
        for k in ['observed','axis','limit','symbol','title','engine']:
            require(row[k].strip(),rid+' '+k)
        require(row['license']['code'] and row['kind'] in ('tool','demo','game'),rid)
        require(all(row['trial'][key] for key in ('hold','parameter','unit','criterion','basis')),rid)
        require(len(set(row['trial']['values']))==len(set(row['trial']['predictions']))==2,rid)
        for f in [row['license']['evidence'],row['overview'],*row['files']]:
            verify_file(row,f)
        require(row['url']==row['files'][0]['links'][0],rid)
    require(db['dedup']==dict(prior=len(prior),added=len(projects),total=len(projects)+len(prior)), 'dedup')
    counts={key:dict(Counter(c[key] for c in projects)) for key in ['kind','engine','axis']}
    require(counts['kind']['game']>=30,'coverage')
    result=dict(dedup=db['dedup'],priorNames=known_count,aliasesAdded=sum(len(c['aliases']) for c in projects),
                **counts, fixedFiles=len(jobs), recordsSha256=hashlib.sha256((here/'records.json').read_text(encoding='utf-8').encode('utf-8')).hexdigest(),
                online=online)
    if online:
        def fetch(item):
            url,digest=item
            for _ in range(2):
                try:
                    code,_,data=get(url)
                    require(code==200 and hashlib.sha256(data).hexdigest()==digest,'digest')
                    return None
                except Exception as e:reason=str(e)
            return url+' '+reason
        with ThreadPoolExecutor(5) as pool:
            errors=[e for e in pool.map(fetch,jobs.items()) if e]
        require(not errors,'\n'.join(errors))
        result['verified']='SHA-256'
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--online',action='store_true')
    print(json.dumps(check(json.loads((here/'records.json').read_text(encoding='utf-8')),parser.parse_args().online),indent=2,ensure_ascii=False))
