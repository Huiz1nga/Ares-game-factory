"""只读公开定位。正文只在内存核验，磁盘保留原始字节的摘要、行数和定位。"""
from pathlib import Path
from hashlib import sha256, sha1
from urllib.request import Request, urlopen
import re, sys, json

ROOT = Path(__file__).resolve().parent
REVS={
  "g": [
    "gschup/ggrs",
    "5ad0e634f98ddb7dd80aff9329a4b454e8945b45"
  ],
  "h": [
    "Omercanbasboga/hollowmere-vigil",
    "b738ee79cd5d22f2b7a39ab51625afa83585063e"
  ],
  "a": [
    "bolonio/thea11ygame",
    "8e90523680a7a1626f9809eedf47b53a1f369f1a"
  ]
}
PEOPLE={'g':'multiemu contributors','a':'bolonio','h':'Omercanbasboga'}
FILES={
 'g':[
   ('LICENSE','1-6','license'),
   ('src/sessions/sync_test_session.rs','119-138 155-167 203-220 222-246','source'),
   ('src/sessions/builder.rs','17-19 424-435 447-456','source'),
   ('docs/main-loop.md','55','guide'),
   ('Cargo.toml','3-4 8','manifest'),
   ('LICENSE-MIT','1-19','license'),
   ('LICENSE-APACHE','1-3 176','license')],
 'h':[
   ('LICENSE','1-21','license'),
   ('src/rules/endings.js','8-9 23-24 30-38 41-49','source'),
   ('src/engine.js','52-64 138-155 191-197 202-205 214-225','source'),
   ('README.md','37-39','guide'),
   ('assets/CREDITS.md','12-17','credits')],
 'a':[
   ('LICENSE','1-21','license'),
   ('src/components/game/DialogueView.tsx','29-34 47-63','source'),
   ('src/engine/reducer.ts','37-54 65-70 82-102 104-112','source'),
   ('src/engine/types.ts','53-64','source'),
   ('src/episodes/the-gathering/en.ts','102 386 419 524-528','configuration'),
   ('README.md','93-95','guide')]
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
    if PEOPLE[k] not in [p.get('login') or p.get('displayName') for p in people]:raise ValueError('Check commit author')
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
            if k=='g':
                if ('Apache' if path=='LICENSE-APACHE' else 'MIT License') not in content:raise ValueError(path)
            elif 'MIT License' not in content or ('Omercanbasboga' if k=='h' else 'Adrián Bolonio') not in content:raise ValueError(path)
        if kind=='configuration':
            s=content.splitlines()
            # 只核映射关系，不保留任何剧情文字或标识内容。
            ids=lambda n:set(re.findall(r'"([^"]+)"',s[n-1]))
            if len(ids(528))!=2 or ids(528)!=ids(102)|ids(386) or ids(419)!=ids(102):raise ValueError(path)
        if kind=='manifest' and not ('Georg Schuppe' in content and 'MIT OR Apache-2.0' in content):raise ValueError(path)
        digest=sha1(('blob '+str(len(data))+'\0').encode('ascii')+data).hexdigest()
        files.append(dict(kind=kind,path=path,url=src,links=links,http=200,lines=lines,bytes=len(data),sha256=sha256(data).hexdigest(),blob=digest))
    return dict(repo=repo,commit=commit,commitUrl=url,committed=date,
        by=[a['login'] or a['displayName'] for a in people],files=files)
def main():
    if len(sys.argv)<2 or sys.argv[1] not in ['--check','--capture'] or not set(sys.argv[2:])<=set(REVS):
        raise SystemExit('Use --check [g h a] to compare sources. --capture only creates initial evidence.')
    create=sys.argv[1]=='--capture'
    old=json.loads((ROOT/'../verified-search/complete/catalog.json').read_text(encoding='utf8'))
    repos={e['repo'].lower() for e in old['entries']}
    for folder in ('transfer-controls','decision-inputs15'):
        repos.update(r['repo'].lower() for r in json.loads((ROOT/'..'/folder/'records.json').read_text(encoding='utf8'))['records'])
    if len(repos)!=472 or not repos.isdisjoint(r.lower() for r,_ in REVS.values()):raise ValueError('Review baseline')
    issues=[]
    for key in dict.fromkeys(sys.argv[2:] or REVS):
        path=ROOT/('proof-'+key+'.json')
        if create and path.exists():raise SystemExit('Original evidence already exists')
        try:
            row=proof(key)
            if create:
                with path.open('x',encoding='utf8',newline='\n') as f:
                    json.dump(row,f,ensure_ascii=False,indent=2)
                    f.write('\n')
            elif row!=json.loads(path.read_text(encoding='utf8')):
                raise ValueError('Metadata or digest changed')
            print('OK',row['repo'],len(row['files']),flush=True)
        except (OSError,ValueError,IndexError,KeyError,AttributeError) as err:
            issues.append(key)
            print('INCOMPLETE',REVS[key][0],str(err),flush=True)
    if issues:raise SystemExit('Review '+','.join(issues))
if __name__=='__main__':main()
