"""Recheck public text by immutable commit. Never evaluate or retain a third-party file."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha1, sha256
import json, sys, re, time
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.parse import quote
HERE=Path(__file__).resolve().parent
def require(ok,message):
    if not ok: raise ValueError(message)
def verify(record):
    repo,commit,entry,kind=record
    path=entry['path']
    require(re.fullmatch(r'[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+',repo) and re.fullmatch(r'[0-9a-f]{40}',commit),'invalid revision')
    require(all(re.fullmatch(r'[a-zA-Z0-9._-]+',x) and x not in ('.','..') for x in path.split('/')),'invalid path')
    suffix=f'{repo}/{commit}/{quote(path)}'
    url=f'https://raw.githubusercontent.com/{suffix}'
    gh=f'https://github.com/{repo}/blob/{commit}/{path}'
    require(gh==entry['url'].split('#')[0], 'URL does not match the stored revision')
    for attempt in range(3):
        try:
            with urlopen(Request(url,headers={'User-Agent':'Zaochang-public-reference-review'}),timeout=18) as r:
                data=r.read(1024*1024+1)
                require(r.geturl()==url, 'unexpected redirect')
            break
        except OSError:
            if attempt==2:raise
            time.sleep(0.8)
    require(len(data)<=1024*1024,'not a small text file')
    blob=sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
    require(entry['blob']==blob, f'Git SHA mismatch for {path}')
    text=data.decode('utf-8-sig')
    if kind=='license':
        require('permission is hereby granted, free of charge' in ' '.join(text.lower().split()),'license text changed')
        require('without warranty' in ' '.join(text.lower().split()),'no disclaimer found')
    else:
        span=re.fullmatch('#L([0-9]+)-L([0-9]+)',entry['url'][len(gh):])
        require(span and 0<int(span[1])<=int(span[2])<=len(text.splitlines()),'missing line range')
    return {'repo':repo,'commit':commit,'path':path,'kind':kind,'sha256':sha256(data).hexdigest(),'length':len(data)}
def main():
    records=json.loads((HERE/'records.json').read_text('utf-8'))['records']
    todo=[(r['repo'],r['commit'],f,k) for r in records for k,files in [('license',[r['licenseProof']]),('source',r['lessons'])] for f in files]
    with ThreadPoolExecutor(max_workers=4) as t: verified=list(t.map(verify,todo))
    proof=HERE/'verified.json'
    if sys.argv[1:]==['--record']:
        with proof.open('x',encoding='utf-8') as out: json.dump(verified,out,ensure_ascii=False,indent=2);out.write('\n')
    else: require(json.loads(proof.read_text('utf-8'))==verified,'stored result differs')
    print('Rechecked',len(verified),'public text files in',len(records),'repos. No upstream code executed.')
if __name__=='__main__':main()
