"""仅访问指定的 GitHub 公开文本，校验对象与授权，文件只留下摘要。"""
from pathlib import Path
import json,http.client,base64,hashlib,sys
from urllib.parse import quote
c=http.client.HTTPSConnection("api.github.com",timeout=15)
def fetch(path):
    c.request('GET',path,headers={'User-Agent':'PublicGameTimingReadOnly','Accept':'application/vnd.github+json'})
    r=c.getresponse()
    z=r.read()
    if r.status!=200: raise RuntimeError((r.status,path,r.getheader('x-ratelimit-remaining')))
    return json.loads(z)
samples=[
  {
    "repo": "SabakiHQ/immutable-gametree",
    "commit": "bbe386302f910ddac502a404f0f9e6d962769102",
    "by": [
      "apetresc"
    ],
    "author": "Yichuan Shen",
    "commitAuthor": "Adrian Petrescu",
    "version": "1.10.0",
    "license": "MIT",
    "files": [
      "LICENSE",
      "package.json",
      "src/Draft.js",
      "src/GameTree.js"
    ]
  },
  {
    "repo": "jhlywa/chess.js",
    "commit": "d43e6683efeefbd07f8c53e8e7a47c62cf612439",
    "by": [
      "MohamedSayed0573"
    ],
    "author": "Jeff Hlywa",
    "commitAuthor": "Mohamed Sayed Ali",
    "version": "1.4.0",
    "license": "BSD-2-Clause",
    "files": [
      "LICENSE",
      "package.json",
      "src/chess.ts"
    ]
  },
  {
    "repo": "SabakiHQ/Sabaki",
    "commit": "2ef569298baa99710d83dea517bc9690376abf48",
    "by": [
      "apetresc"
    ],
    "author": "Yichuan Shen",
    "commitAuthor": "Adrian Petrescu",
    "version": "0.60.3",
    "license": "MIT",
    "files": [
      "LICENSE.md",
      "package.json",
      "README.md",
      "src/modules/sabaki.js",
      "src/setting.js"
    ]
  }
]
def verify(target):
    repo=target['repo']
    commit=target['commit']
    cm=fetch('/repos/'+repo+'/commits/'+commit)
    login=(cm.get('author') or {}).get('login')
    assert cm['sha']==commit and ([login] if login else [])==target['by']
    author=cm['commit']['author']['name']
    assert author==target['commitAuthor']
    tree=cm['commit']['tree']['sha']
    result={**target,'files':[],'committed':cm['commit']['committer']['date'],'name':author,'tree':tree,'commitUrl':cm['html_url']}
    assert result['commitUrl']=='https://github.com/'+repo+'/commit/'+commit
    listing=fetch('/repos/'+repo+'/git/trees/'+tree+'?recursive=1')
    assert not listing['truncated'] and listing['sha']==tree
    targets={x['path']:x for x in listing['tree'] if x['type']=='blob'}
    for index,path in enumerate(target['files']):
        t=targets[path]
        assert t['mode']=='100644' and t['size']<95000
        o=fetch('/repos/'+repo+'/git/blobs/'+t['sha'])
        assert o['encoding']=='base64'
        b=base64.b64decode(o['content'])
        assert o['size']==t['size']==len(b)
        assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==o['sha']==t['sha']
        rows=b.decode('utf-8-sig').splitlines()
        if index==0:
            assert target['author'] in ' '.join(rows[:5])
            if target['license']=='MIT':
                assert 'MIT' in rows[0] and 'Permission is hereby granted' in ' '.join(rows[:9])
            else:
                assert '1. Redistributions' in rows[6] and '2. Redistributions' in rows[8]
        if index==1:
            manifest=json.loads(b)
            assert manifest['license']==target['license'] and manifest['version']==target['version']
            assert target['author'] in manifest['author']
        result['files'].append(dict(path=path,lines=len(rows),url='https://github.com/'+repo+'/blob/'+commit+'/'+quote(path,safe='/'),
                                    blob=t['sha'],sha256=hashlib.sha256(b).hexdigest(),bytes=len(b)))
    return result
if __name__=='__main__':
    if sys.flags.optimize or sys.argv[1:] not in [['--check'],['--capture']]:raise SystemExit('python -B source.py --check')
    try:proof=[verify(t) for t in samples]
    finally:c.close()
    file=Path(__file__).resolve().parent/'proof.json'
    if sys.argv[1]=='--capture':
        with file.open('x',encoding='utf-8',newline='\n') as out:
            json.dump(proof,out,ensure_ascii=False,indent=2)
            out.write('\n')
    else:assert proof==json.loads(file.read_text('utf-8'))
    print('OK',len(proof),'commits',sum(len(t['files']) for t in proof),'files')
