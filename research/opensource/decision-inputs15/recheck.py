"""只读公开定位。正文只在内存核验，磁盘保留原始字节的摘要、行数和定位。"""
from pathlib import Path
from hashlib import sha256, sha1
from urllib.request import Request, urlopen
import re, sys, json

ROOT = Path(__file__).resolve().parent
REVS={
  "c": [
    "rdhakan13/CoffeeShop-Simulation",
    "c8469c512812443f9881b7e804833ebcfcc50fda"
  ],
  "e": [
    "Kelvis123456/detective-game",
    "5b61f69e267f7ec795560b118f8bf42f6a068108"
  ],
  "r": [
    "TLongzuize/Rhythm-Forge",
    "1896537a1a63a50dcc47a70aebeee40d07ebe2ae"
  ]
}
OWNERS={'c':'Raj Dhakan','e':'Kelvis Guerrero','r':'TLongzuize'}
FILES={
 'c':[
   ('LICENSE','1-21','license'),
   ('CoffeeShop.py','39-58 108-148 442-455 466-474 541-552 599-624','source'),
   ('CoffeeType.py','15-26 32-41 61-71','source'),
   ('Ingredient.py','86-96 108-130','source'),
   ('Supplier.py','12-24','source'),
   ('main.py','76-79 217-223 332 362-373','source')],
 'e':[
   ('LICENSE','1-21','license'),
   ('src/engine/CaseEngine.ts','132-148 170-182 32-35 99-101','source'),
   ('src/engine/EvidenceEngine.ts','73-84 87-100','source')],
 'r':[
   ('LICENSE','1-21','license'),
   ('src/app.js','2171-2181 2204-2211','source'),
   ('src/core.js','448-460','source')]
}
def fetch(url):
    try:return read_once(url)
    except (TimeoutError,OSError):
        return read_once(url)
def read_once(url):
    kind='text/html' if url.startswith('https://github.com/') else 'text/plain'
    req=Request(url,headers={'Accept':kind,'User-Agent':'PublicTransferStudy'})
    with urlopen(req,timeout=18) as res:
        if res.status!=200 or res.url!=url: raise ValueError('Unexpected response '+url)
        data=res.read(5000001)
        if len(data)>5000000:raise ValueError('Too large')
        return data
def proof(k):
    repo,commit=REVS[k]
    url='https://github.com/'+repo+'/commit/'+commit
    page=fetch(url).decode('utf8')
    people=json.JSONDecoder().raw_decode(page.split('"authors":',1)[1])[0]
    if repo.split('/')[0] not in [p.get('login') for p in people]:raise ValueError('Check commit author')
    date=re.search(r'"committedDate":"([^"]+)"',page).group(1)
    if commit not in page: raise ValueError('Revision mismatch')
    files=[]
    for path,spans,kind in FILES[k]:
        remote='https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path
        data=fetch(remote)
        content=data.decode('utf-8-sig')
        lines=len(content.splitlines())
        src='https://github.com/'+repo+'/blob/'+commit+'/'+path
        links=[]
        for span in spans.split():
            start,*end=map(int,span.split('-'))
            if not 0<start<=(end or [start])[0]<=lines:raise ValueError(path)
            links.append(src+'#L'+span.replace('-','-L'))
        if kind=='license':
            expected='MIT License'
            if expected not in content or OWNERS[k] not in content:raise ValueError(path)
        digest=sha1(('blob '+str(len(data))+'\0').encode('ascii')+data).hexdigest()
        files.append(dict(kind=kind,path=path,url=src,links=links,http=200,lines=lines,bytes=len(data),sha256=sha256(data).hexdigest(),blob=digest))
    return dict(repo=repo,commit=commit,commitUrl=url,committed=date,
        by=[a['login'] or a['displayName'] for a in people],files=files)
def main():
    if sys.argv[1:]!=['--capture'] and (sys.argv[1:2]!=['--check'] or not set(sys.argv[2:])<=set(REVS)):
        raise SystemExit('Use --check for network verification. --capture creates the initial file only.')
    path=ROOT/'proof.json'
    create=sys.argv[1]=='--capture'
    if create and path.exists():raise SystemExit('Original evidence already exists')
    old=json.loads((ROOT/'../verified-search/complete/catalog.json').read_text(encoding='utf8'))
    repos={e['repo'].lower() for e in old['entries']}
    repos.update(r['repo'].lower() for r in json.loads((ROOT/'../transfer-controls/records.json').read_text(encoding='utf8'))['records'])
    if len(repos)!=469 or not repos.isdisjoint(r.lower() for r,_ in REVS.values()):raise ValueError('Baseline changed')
    passed={}
    baseline={} if create else json.loads(path.read_text(encoding='utf8'))
    issues=[]
    for key in dict.fromkeys(sys.argv[2:] or REVS):
        try:
            checked=proof(key)
            if not create and baseline[key]!=checked:
                raise ValueError('Metadata or digest changed')
            passed[key]=checked
            print('OK',checked['repo'],len(checked['files']),flush=True)
        except (OSError,ValueError,IndexError,KeyError,AttributeError) as err:
            issues.append(key)
            print('INCOMPLETE',REVS[key][0],str(err),flush=True)
    if issues:raise SystemExit('Review '+','.join(issues)+'. Nothing overwritten.')
    if create:
        with path.open('x',encoding='utf8',newline='\n') as f:
            json.dump(passed,f,ensure_ascii=False,indent=2)
            f.write('\n')
    print('OK',sum(len(e['files']) for e in passed.values()))
if __name__=='__main__':main()
