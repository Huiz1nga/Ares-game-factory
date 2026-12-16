"""Assemble the team's internal proof, checking all bytes copied out of the real creator session."""
import hashlib
import json
import zipfile
import tarfile
import io
from pathlib import Path,PurePosixPath
import re
SRC=Path(__file__).resolve().parent
PLATFORM=SRC.parent.parent
SNOW=PLATFORM.parent/'燃雪山脊'
QA=SNOW/'qa'
CHECK=QA/'maker03'
OUT=PLATFORM/'output/交付/技术对齐-1216'
BOTH=OUT/'山地赛事二创'
TASK='造场-山地赛事-内部复验'
def sha(b):return hashlib.sha256(b).hexdigest()
def j(f):return json.loads(f.read_text(encoding='utf-8-sig'))
def save_once(target,b):
    target.parent.mkdir(parents=True,exist_ok=True)
    assert not target.is_symlink()
    if target.exists():assert target.read_bytes()==b,target
    else:target.write_bytes(b)
def make():
    data={}
    def add(f,as_name=None):
        if as_name is None:as_name=f.name
        key=PurePosixPath(as_name)
        assert str(key) not in data and not key.is_absolute() and '..' not in key.parts
        assert f.is_file() and not f.is_symlink()
        v=f.read_bytes()
        if f.suffix in {'.md','.json','.mjs','.html','.txt'}:
            s=v.decode('utf8')
            assert not re.search(r'[cC]:[/\\]+Users[/\\]+10312|file:///C:/Users|10312[/\\]+Projects',s),f
        data[str(key)]=v
    summary=j(CHECK/'derived-full.json')['proof']
    assert summary['changed']==['game/game_config.json']
    assert summary['matchedEditor'] and summary['sourceOnlyRebuild'] and summary['sameEngine']
    assert any('pass 29' in x for x in summary['tests'])
    assert summary==j(BOTH/'版本核对.json')
    for f in ['二创交接.md','compare.html','remix.mjs','compare.mjs']:
        save_once(BOTH/f,(SRC/f).read_bytes())
    for f in ['夜场单板-八门.json','版本核对.json','二创交接.md','compare.html','remix.mjs','compare.mjs']:
        add(BOTH/f,'山地赛事二创/'+f)
    assert (BOTH/'夜场单板-八门.json').read_bytes()==(CHECK/'desktop/blue.json').read_bytes()
    pair=j(CHECK/'compare/comparison.json')
    assert [x['version'] for x in pair['test']]==[0,1,0]
    assert [x['speed'] for x in pair['test']]==[79,111,79]
    assert [e[2] for e in pair['log']]==[200]*3+[404]*6+[405]
    assert sum(e['type']=='ZAOCHANG_DISPOSED' for e in pair['acks'])==3
    save_once(BOTH/'切换实测.json',(CHECK/'compare/comparison.json').read_bytes())
    add(BOTH/'切换实测.json','山地赛事二创/切换实测.json')
    old=j(QA/'final/pack.txt')['files']
    versions={'v1':old,summary['version'].split('@')[1]:summary['files']}
    for version,files in versions.items():
        d=BOTH/'versions/alpine-line'/version
        assert sorted(p.name for p in d.iterdir())==sorted(files)
        for k,detail in files.items():
            assert sha((d/k).read_bytes())==detail['sha256']
            add(d/k,'山地赛事二创/versions/alpine-line/'+version+'/'+k)
        with tarfile.open(d/'workspace.tar.gz','r:gz') as a:
            assert len(a.getnames())==45
            if version!='v1':assert json.load(a.extractfile('game/game_config.json'))==summary['config']
    add(SRC/'先读我.md')
    add(OUT/'一山四项-赛事工坊.html')
    add(OUT/'燃雪山脊-设备复测.html')
    for device in ('desktop','phone'):
        d=CHECK/device
        r=j(d/'workshop.json')
        assert r['ok'] and r['source']==sha((OUT/'一山四项-赛事工坊.html').read_bytes())
        assert r['external']==[] and not r['fails'] and len(r['downloads'])==11
        assert (d/'original.html').read_bytes()==(d/'reset.html').read_bytes()
        assert (d/'blue.html').read_bytes()==(d/'imported.html').read_bytes()
        assert sha((d/'blue.html').read_bytes())==summary['standalone']
        for f in ['workshop.json','first-ready.jpg','blue.jpg','blue-finish.jpg','moto-played.jpg','wing-played.jpg','finish.jpg']:
            add(d/f,'内部实测/'+device+'/'+f)
    matrix=j(CHECK/'matrix.json')
    assert matrix['runs']==matrix['won']==matrix['allGates']==438 and matrix['uniqueRules']==219
    add(CHECK/'matrix.json','内部实测/运动组合规则模拟.json')
    for f in ['original.jpg','finish.jpg','restored.jpg']:
        add(CHECK/'compare'/f,'内部实测/双版本/'+f)
    for folder,label in [('field02','提前结束'),('field-long','十分钟演练')]:
        d=QA/folder
        r=j(d/'proof.json')
        assert r['editorSha']==sha((OUT/'燃雪山脊-设备复测.html').read_bytes())
        assert r['actual']=='desktop' and r['timeMet']==(folder=='field-long')
        assert r['unload']=='acknowledged' and r['orientations'] and not j(d/'report.json')['fails']
        for f in ['form.json','proof.json','report.jpg']:
            add(d/f,'内部实测/'+label+'/'+f)
    data['SHA256.txt']=''.join(sha(b)+'  '+n+'\n' for n,b in sorted(data.items())).encode('utf8')
    with io.BytesIO() as buf:
        with zipfile.ZipFile(buf,'w') as z:
            for name,b in sorted(data.items()):
                ent=zipfile.ZipInfo(TASK+'/'+name,(2026,12,16,3,26,0))
                ent.create_system=0
                ent.compress_type=zipfile.ZIP_STORED if name.endswith(('.jpg','.gz')) else zipfile.ZIP_DEFLATED
                z.writestr(ent,b)
        raw=buf.getvalue()
    archive=OUT/(TASK+'.zip')
    save_once(archive,raw)
    dest=QA/'transfer'/sha(raw)[:12]/TASK
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None and len(z.infolist())==len(data)
        for key,b in data.items():
            assert z.read(TASK+'/'+key)==b
            save_once(dest/key,b)
    save_once(CHECK/'delivery.json',(json.dumps({'archive':archive.name,'bytes':len(raw),'sha256':sha(raw),'count':len(data),'extracted':dest.relative_to(SNOW).as_posix()},indent=2,ensure_ascii=False)+'\n').encode('utf8'))
    print(len(data),len(raw),sha(raw),dest)
if __name__=='__main__':make()
