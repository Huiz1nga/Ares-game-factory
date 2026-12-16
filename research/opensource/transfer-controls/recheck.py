"""只读公开定位。正文只在内存核验，磁盘保留原始字节的摘要、行数和定位。"""
from pathlib import Path
from hashlib import sha256, sha1
from urllib.request import Request, urlopen
import re, sys, json

ROOT = Path(__file__).resolve().parent
UNITY='Tutorial/Assets/Scripts/StandardCharacter/ThirdPerson/Scripts/'
FARM='addons/farming_kit/'
REVS={
  "y": [
    "Mugen87/yuka",
    "10591304811222d6856020d5de129b39ef43b58d"
  ],
  "u": [
    "Unity-Technologies/CharacterControllerSamples",
    "08b0dc9289faf7456c042b39efbf2a9087295411"
  ],
  "t": [
    "paul-mcnamee/2DTopDownCharacterController",
    "a4189010b8d428e634f90706a1ee9cfd58a04e46"
  ],
  "f": [
    "misbah2121/godot-farming-kit",
    "d295f0e7954318321c3b9652fd28c2d4c90cbb83"
  ]
}
FILES={
 'y':[
   ('LICENSE','1-21','license'),
   ('src/steering/behaviors/ArriveBehavior.js','19-23 60-88','source'),
   ('src/steering/Vehicle.js','31-42 66-92','source'),
   ('src/core/MovingEntity.js','29-33 52-63','source'),
   ('src/core/Time.js','82-90','source'),
   ('examples/steering/arrive/index.html','76-85 107-109','example')],
 'u':[
   ('LICENSE.md','1-5','license'),
   (UNITY+'ThirdPersonCharacterProcessor.cs','138-142','source'),
   (UNITY+'ThirdPersonCharacterComponent.cs','13-16 30-37 53','source'),
   (UNITY+'ThirdPersonCharacterAuthoring.cs','12-13','source'),
   (UNITY+'ThirdPersonPlayerSystems.cs','42 121-126 133-134','source'),
   ('_Documentation/Tutorial/tutorial-sprint.md','86-92 106-112 126','guide')],
 't':[
   ('LICENSE','1-21','license'),
   ('addons/2d_top_down_character_controller/2d_top_down_character_controller.gd','44-52 61-66 81-95 130-152 155-161 170-187 190-196','source')],
 'f':[
   ('LICENSE','1-21','license'),
   (FARM+'core/farm_field.gd','302-318 355-375 384-395','source'),
   (FARM+'core/farm_crop.gd','18-28 32-39 56-61 76-80','source'),
   (FARM+'examples/crops/tomato.tres','16-23','data')]
}
def fetch(url):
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
    authors=re.search(r'"authors":\[.{1,1500}?\]',page)
    people=json.loads('{'+authors.group(0)+'}')['authors']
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
        if path.endswith('ThirdPersonCharacterProcessor.cs') and 'Sprint' in content:raise ValueError(path)
        if kind=='license':
            expected='Unity Companion License' if k=='u' else 'MIT License'
            if expected not in content:raise ValueError(path)
        digest=sha1(('blob '+str(len(data))+'\0').encode('ascii')+data).hexdigest()
        files.append(dict(kind=kind,path=path,url=src,links=links,http=200,lines=lines,bytes=len(data),sha256=sha256(data).hexdigest(),blob=digest))
    return dict(repo=repo,commit=commit,commitUrl=url,committed=date,
        by=[a['login'] or a['displayName'] for a in people],files=files)
def main():
    if sys.argv[1:] not in [['--check'], ['--capture']]:
        raise SystemExit('Use --check for network verification. --capture creates the initial file only.')
    path=ROOT/'proof.json'
    create=sys.argv[1]=='--capture'
    if create and path.exists():raise SystemExit('Original evidence already exists')
    old=json.loads((ROOT/'../verified-search/complete/catalog.json').read_text(encoding='utf8'))
    repos={e['repo'].lower() for e in old['entries']}
    if len(repos)!=465 or not repos.isdisjoint(r.lower() for r,_ in REVS.values()):raise ValueError('Baseline changed')
    passed={}
    for key in REVS:
        passed[key]=proof(key)
        print(passed[key]['repo'],len(passed[key]['files']),flush=True)
    if create:
        with path.open('x',encoding='utf8',newline='\n') as f:
            json.dump(passed,f,ensure_ascii=False,indent=2)
            f.write('\n')
    elif passed!=json.loads(path.read_text(encoding='utf8')):
        raise SystemExit('Review commit metadata or text digest differences. Nothing overwritten.')
    print('OK',sum(len(e['files']) for e in passed.values()))
if __name__=='__main__':main()
