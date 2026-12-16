"""只读三份 GitHub 公开提交。只保存作者、文件定位、长度与摘要，不落盘或执行上游内容。"""
import base64, hashlib, http.client, json, sys
from pathlib import Path
from urllib.parse import quote
root=Path(__file__).resolve().parent
samples=[
  [
    "drkitt/godot-input-buffer",
    "de66828d3f8a2e190c8f937eb19bc564c28655cc",
    "drkitt",
    "Alex Kitt",
    [
      "LICENSE",
      "README.md",
      "Input buffer/InputBuffer.cs"
    ]
  ],
  [
    "neuralsorcerer/bubble-game",
    "0dde2fe016036bc08662b81b933386e305768439",
    "neuralsorcerer",
    "Soumyadip Sarkar",
    [
      "LICENSE",
      "README.md",
      "src/game/daily.ts",
      "src/game/daily.test.ts",
      "src/game/ghost.ts",
      "src/game/ghost.test.ts"
    ]
  ],
  [
    "ffalt/mah",
    "1be7b78b10de4aa02f26f2ba5b970df7c32ec711",
    "ffalt",
    "ffalt",
    [
      "LICENSE",
      "README.md",
      "src/app/model/challenge/daily.ts",
      "src/app/model/challenge/daily.spec.ts",
      "src/app/model/challenge/challenge.ts"
    ]
  ]
]
def request(client,repo,path):
    endpoint='/repos/'+repo+'/'+path
    client.request('GET',endpoint,headers={'User-Agent':'PublicLocalChallengeStudy','Accept':'application/vnd.github+json'})
    response=client.getresponse()
    if response.status!=200:raise RuntimeError((response.status,endpoint))
    return json.loads(response.read())
def one(client,repo,commit,login,holder,paths):
    data=request(client,repo,'commits/'+commit)
    assert data['sha']==commit and data['author']['login']==login
    tree=data['commit']['tree']['sha']
    listing=request(client,repo,'git/trees/'+tree+'?recursive=1')
    assert listing['sha']==tree and not listing['truncated']
    index={x['path']:x for x in listing['tree'] if x['type']=='blob'}
    result={'repo':repo,'commit':commit,'commitUrl':data['html_url'],'author':holder,
            'by':[login],'committed':data['commit']['committer']['date'],'tree':tree,'files':[]}
    assert result['commitUrl']=='https://github.com/'+repo+'/commit/'+commit
    for p in paths:
        file=index[p]
        assert file['size']<180000 and file['mode']=='100644'
        o=request(client,repo,'git/blobs/'+file['sha'])
        assert o['encoding']=='base64'
        body=base64.b64decode(o['content'])
        assert o['size']==len(body)==file['size']
        assert o['sha']==file['sha']==hashlib.sha1(('blob '+str(len(body))+'\0').encode()+body).hexdigest()
        rows=body.decode('utf-8-sig').splitlines()
        if p=='LICENSE':
            assert 'MIT' in rows[0] and holder in ' '.join(rows[:3]) and 'Permission' in ' '.join(rows[2:7])
        result['files'].append({'path':p,'url':'https://github.com/'+repo+'/blob/'+commit+'/'+quote(p,safe='/'),
                              'blob':o['sha'],'bytes':len(body),'lines':len(rows),'sha256':hashlib.sha256(body).hexdigest()})
    return result
def main():
    if sys.flags.optimize or sys.argv[1:] not in [['--check'],['--capture']]:raise SystemExit('python -B source.py --check')
    remote=http.client.HTTPSConnection('api.github.com',timeout=15)
    try:
        receipts=[one(remote,*args) for args in samples]
    finally:remote.close()
    target=root/'proof.json'
    if sys.argv[1]=='--capture':
        with target.open('x',encoding='utf-8',newline='\n') as f:
            json.dump(receipts,f,indent=2,ensure_ascii=False)
            f.write('\n')
    else:assert receipts==json.loads(target.read_text('utf-8'))
    print('OK',len(receipts),'commits',sum(len(v['files']) for v in receipts),'files')
if __name__=='__main__':main()

