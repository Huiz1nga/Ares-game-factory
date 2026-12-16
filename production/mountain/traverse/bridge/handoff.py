"""Verify, assemble or inspect the private two-version platform bridge."""
from zipfile import ZipInfo,ZIP_DEFLATED
from stage import HERE,E,TAGS,PROJECT,branch,read,digest,encode,write,test_bundle,shell,frozen
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile
import json,sys,re
OUT=PROJECT/'output/交付/第22轮-接力联调'
TITLE='造场-全山接力-研发三包.zip'
PROOF=E/'bridge'
def keep(path,b):
    if not path.exists():write(path.parent,{path.name:b})
    assert path.read_bytes()==b,path
def player(result,tags=TAGS):
    assert result['ok'] and not any(result[k] for k in ['human','hardwarePhones','public','errors','outbound'])
    assert [k['which'] for k in result['versions']]==['ski','bike','ski']
    assert [k['loads'] for k in result['versions']]==[1,2,2]
    assert result['get']==[['GET','/versions/alpine-line/'+tag+'/play.json.gz',200] for tag in tags.values()]
    assert result['sourceAccess']==[[tag,n,404] for tag in tags.values() for n in ('full.json.gz','workspace.tar.gz')]
    assert '释放 3 次' in result['summary'] and result['file'][0]['sport']=='bike'
    assert '摩托' in result['challenge'] and 'AI 示范' in result['challenge'] and '本次' in result['outcome']
def ranking(result):
    for k in TAGS:
        v=result[k]
        assert v['restarted'] and v['pass']==9
        a,b=v['rows']
        assert [a['browser'],b['browser']]==['Edge','Chrome'] and a['rider']!=b['rider']
        # The second local run deliberately steers away from two gates. Check the replayed totals, not a perfect score.
        assert a['passed']==4 and b['passed']==2 and a['elapsed']<b['elapsed']
        for row in v['rows']:
            assert not row['errors'] and not row['blocked'] and (str(row['passed'])+' 门') in row['visible']
            assert row['rider'] in b['visible'] and row['key']=='a4-dash-ski-36-16-4'
def validate(root):
    pf=root/'proof'
    rebuilt=read(pf/'rebuild.json')
    player(read(pf/'host.json'))
    ranking(read(pf/'ranking.json'))
    assert not any(rebuilt[k] for k in ['devices','people']) and rebuilt['internal']
    files=frozen();pins={};code=None;scoring=[]
    expected={'compare.html','compare.mjs','README.md','proof/rebuild.json','proof/host.json','proof/ranking.json'}
    for sport,tag in TAGS.items():
        folder=root/'versions/alpine-line'/tag
        sources,game=test_bundle(folder,sport,tag)
        if sport=='bike':
            files['game/game_config.json']=files['game/game_config.json'].replace(b'"sport":"ski"',b'"sport":"bike"')
        assert files==sources
        row=rebuilt['versions'][tag]
        assert row['gameCodeSha256']==digest(game['game_code'].encode()) and row['sourceCount']==49 and row['restored']
        if sport=='ski':assert row['standalone']==read(E/'release.json')['release']
        assert row['tests']==dict(tests=32,**{'pass':31},fail=0,skipped=1,cancelled=0)
        if code is not None:assert code==game['game_code']
        code=game['game_code']
        scoring.append(row['scoring'])
        assert row['scoring']==game['persistent_storage_config']['fields'][-2:]
        for name in ['play.json.gz','full.json.gz','workspace.tar.gz']:
            blob=(folder/name).read_bytes()
            assert row['files'][name]==dict(bytes=len(blob),sha256=digest(blob))
            expected.add((folder/name).relative_to(root).as_posix())
        pins[tag]=row['files']['play.json.gz']['sha256']
    assert scoring[0]!=scoring[1]
    for k,b in shell(pins).items():assert (root/k).read_bytes()==b
    assert (root/'README.md').read_bytes()==(HERE/'README.md').read_bytes()
    assert expected=={p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()}
    return {n:(root/n).read_bytes() for n in sorted(expected)}
def prepare(stage):
    root=stage/'dist'
    rk={}
    for sport in TAGS:
        data=read(stage/('restored-'+sport)/'qa/ranking/browser-results.json')
        tap=(stage/(sport+'-rank.tap')).read_text(encoding='utf-8-sig')
        assert re.search(r'(?m)^# pass 9$',tap) and re.search(r'(?m)^# skipped 0$',tap) and re.search(r'(?m)^# fail 0$',tap)
        rk[sport]={**data,'pass':9}
    ranking(rk)
    keep(root/'proof/ranking.json',encode(rk))
    keep(root/'proof/host.json',(stage/'verify/report.json').read_bytes())
    keep(root/'README.md',(HERE/'README.md').read_bytes())
    contents=validate(root)
    dest=BytesIO()
    with ZipFile(dest,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
        for name,body in contents.items():
            item=ZipInfo(name,(2026,12,16,0,0,0));item.external_attr=0o100644<<16
            z.writestr(item,body,compress_type=ZIP_DEFLATED,compresslevel=9)
    keep(stage/TITLE,dest.getvalue())
    with ZipFile(stage/TITLE) as z:
        assert z.testzip() is None and sorted(z.namelist())==list(contents)
        for k,b in contents.items():
            assert z.read(k)==b
            keep(stage/'received'/k,b)
    assert validate(stage/'received')==contents
    print(TITLE,len(dest.getvalue()),digest(dest.getvalue()))
def sign(stage):
    root=stage/'received'
    contents=validate(root)
    blob=(stage/TITLE).read_bytes()
    with ZipFile(BytesIO(blob)) as z:
        assert sorted(z.namelist())==list(contents) and all(z.read(n)==v for n,v in contents.items())
    pre=read(stage/'verify/report.json');post=read(stage/'unpack/report.json')
    player(pre);player(post)
    assert pre['browser']!=post['browser']
    assert pre['versions']==post['versions']
    evidence={n[6:]:b for n,b in contents.items() if n.startswith('proof/')}
    evidence['received.json']=encode(post)
    for k in ['ski','moto','received']:evidence[k+'.jpg']=(stage/'unpack'/(k+'.jpg')).read_bytes()
    for k,v in evidence.items():keep(PROOF/k,v)
    receipt={'internal':True,'public':False,'human':0,'hardwarePhones':0,'name':TITLE,'sha256':digest(blob),
       'bytes':len(blob),'files':{n:digest(b) for n,b in contents.items()},'proof':{n:digest(b) for n,b in evidence.items()}}
    keep(OUT/TITLE,blob)
    keep(PROOF/'receipt.json',encode(receipt))
def audit():
    receipt=read(PROOF/'receipt.json')
    archive=(OUT/TITLE).read_bytes()
    assert receipt['name']==TITLE and receipt['sha256']==digest(archive) and receipt['bytes']==len(archive)
    with ZipFile(BytesIO(archive)) as z:
        assert sorted(z.namelist())==sorted(receipt['files']) and z.testzip() is None
        for k,h in receipt['files'].items():assert digest(z.read(k))==h
        for k in ('host','ranking','rebuild'):assert z.read('proof/'+k+'.json')==(PROOF/(k+'.json')).read_bytes()
    for k,h in receipt['proof'].items():assert digest((PROOF/k).read_bytes())==h
    player(read(PROOF/'host.json'));player(read(PROOF/'received.json'))
    ranking(read(PROOF/'ranking.json'))
    assert read(PROOF/'rebuild.json')['versions']['tour22-ski']['standalone']==read(E/'release.json')['release']
    print('2 versions, 49 source files each, 2 desktop hosts, 2 local rankings.',receipt['sha256'])
if __name__=='__main__':
    if not __debug__:raise ValueError('assertions required')
    if len(sys.argv)==1:audit()
    elif sys.argv[1]=='prepare':prepare(branch(sys.argv[2]))
    elif sys.argv[1]=='sign':sign(branch(sys.argv[2]));audit()
    else:raise ValueError('unknown command')
