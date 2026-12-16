"""Pin the tested offline build to the handoff, then verify the handoff without the scratch directory."""
import json,sys
from io import BytesIO
from zipfile import ZipFile
from pathlib import Path
from pack import ROOT,SHIP,E,PLAYER,CHALLENGE,FRONT,MOVIE,ARCHIVE,ZIP,KEYS,digest,verify,read,install
DEST=E/'tour'
SOURCE=ROOT/'.local/p22/traverse-rc3'
def encoded(data):
    return (json.dumps(data,indent=2,ensure_ascii=False)+'\n').encode()
def keep(f,b):
    assert f.resolve().is_relative_to(DEST.resolve())
    if not f.exists():
        f.parent.mkdir(parents=True,exist_ok=True)
        with f.open('xb') as w:w.write(b)
    assert f.read_bytes()==b,f
def source_run():
    reports={'pack':'pack','build':'build','second':'../traverse-second/build','video':'record/video','rules':'rules'}
    for k in ['guide','record','smoke','chrome','moment','mobile','lap1','lap2','idle','compare']:
        reports[k]=k+'/report'
    return {k:read(SOURCE/(v+'.json')) for k,v in reports.items()}
def examine(r):
    main=r['build']
    assert main==r['second'] and main['file']==PLAYER
    sha=main['sha256']
    manifest={f['name']:f['sha256'] for f in r['pack']}
    assert len(manifest)==len(r['pack'])==12 and sha==manifest[PLAYER]
    assert manifest[CHALLENGE]==r['moment']['files'][0]['sha']==r['mobile']['sha']
    assert manifest[MOVIE]==r['video']['result']['sha256'] and r['video']['build']==sha
    assert r['video']['source']['sha256']==r['record']['files'][0]['sha']
    assert manifest[FRONT]==r['guide']['sha']
    assert manifest[ARCHIVE]=='a01f433a485ea0e5e6f31fd708ad3a36301655d59fc0d2f05c383faf494c6a53'
    core=read(E/'delivery.json')
    for key in KEYS:
        fn=core['examples'][key]
        assert manifest[fn]==next(t['sha256'] for t in core['files'] if t['name']==fn)
    for k in ['guide','record','smoke','chrome','moment','mobile','lap1','lap2','idle','compare']:
        v=r[k]
        assert v['synthetic'] and not(v['human'] or v['realMobileDevices'] or v['errors'] or v['outbound'] or v['offlineRequests'])
        if k not in ['guide','mobile','compare']:assert v['sha']==sha
    assert all(len(t['links'])==7 and not t['outside'] and t['overflow']==0 for t in r['guide']['checks'])
    assert len(r['guide']['doors'])==7 and len(r['guide']['checks'])==5
    assert {x['name'] for x in r['guide']['doors']}=={n for n in manifest if n.endswith('.html') and n!=FRONT}
    assert len(r['record']['checks'][0]['measure']['cuts'])==9 and r['record']['checks'][0]['measure']['loaded']=='100%'
    assert r['smoke']['browser']!=r['chrome']['browser']
    for k in ['smoke','chrome']:
        assert [x['width'] for x in r[k]['checks']]==[1366,390,320,844,568]
        assert len(r[k]['files'])==2
    assert [x['state'] for x in r['mobile']['checks']]==['won','lost','won']
    assert all('俯冲' in x['time'] and '跳台' not in x['time'] and '来稿' in x['echo'] for x in r['mobile']['checks'])
    assert len(r['mobile']['files'])==3
    m=r['moment']['files']
    assert len(m)==5 and all(x['gate']==25 and x['frame']==2817 for x in m)
    assert m[0]['sha']==m[1]['sha'] and m[2]['sha']==m[4]['sha']!=m[3]['sha']
    assert [x['opponent']['score'] for x in m]==[3,3,1,3,1]
    assert [x['heading'] for x in r['moment']['checks']]==['试滑结束','再试一次','三门全过','再试一次']
    c=r['compare']['checks']
    assert len(c)==4 and c[0]['poses']==c[1]['poses'] and c[2]['poses']==c[3]['poses']
    for x in c:
        assert x['hash']==(sha if x['kind']=='new' else '683f5f5967903e3202d2ebaeb5d3ac6b8744953a2070b6084bd268d5bcf9973d')
    rules=r['rules']
    assert rules['sha']==sha and len(rules['routes'])==6 and rules['legacy']==90
    assert rules['legacyFrames']==212830 and rules['branches']==162 and rules['rejected']==16
    for t in rules['routes']:
        assert 65<=t['seconds']<=75 and t['idleGates']==19 and t['gates']==36
        assert len(t['movement'])==4 and len(t['marks'])==5 and len(t['shots'])==9
    runs=[]
    for k in ['lap1','lap2','idle']:
        v=r[k]
        a=v['checks'][0]
        assert (a['status']=='won')==(k!='idle') and len(a['modes'])==5
        assert len({b['k'] for b in a['modes']})==4
        if k=='idle':assert '19 / 36' in a['end'] and not a['changes'] and v['checks'][1]['manualRetry']
        else:assert len(v['files'])==1 and '来稿' in v['checks'][2]['invitation'] and a['changes']
        runs.append({'sport':v['lead'],'scene':v['scene'],'idle':v['idle'],'elapsedWallMs':a['wall'],'state':a['status'],'score':a['end']})
    return {'localOnly':True,'people':0,'hardwarePhones':0,'public':False,'release':sha,'kit':manifest[ZIP],
        'files':len(manifest),'variants':6,'browserRuns':runs,'lesson':{'gate':25,'frame':2817,'right':m[2]['opponent'],'left':m[3]['opponent']},
        'browserWarnings':r['record']['checks'][0]['warnings'],'reviewKeyBeforeChanges':main['reviewKey']}
def archive():
    r=source_run()
    summary=examine(r)
    payload={f['name']:verify(SOURCE/'preview'/f['name'],f['sha256']) for f in r['pack']}
    # Keep a receipt of the earlier hand-operated trial, independent of the final test runs.
    trial=read(ROOT/'.local/p22/traverse/build.json')
    assert trial['sha256']=='1e01ca34cc2533ec501c8dd6759d334a6a0499f9da3a80d6ae356cc703b532dc'
    summary['manualCandidate']=trial['sha256']
    summary['changedAfterManual']=[name for name,code in trial['game'].items() if r['build']['game'][name]!=code]
    assert all(name in ['game/game.js','game/exchange.js'] for name in summary['changedAfterManual'])
    shots=['guide/home-1440','guide/home-390','guide/home-320','smoke/start-1366','smoke/start-320',
      'smoke/playing-390','smoke/pause-568','lap1/transfer1','lap1/transfer2','lap1/trees','lap1/bigAir',
      'lap1/bridge','lap1/touch','lap1/end','lap1/own','lap2/launch','lap2/bigAir','lap2/bridge','lap2/end',
      'idle/end','moment/jump','moment/cut','moment/left-end','moment/right-end','moment/reply-end',
      'mobile/rotate-0','mobile/hold-2','mobile/result-0','record/check']
    shots+=['compare/'+k+'-'+v for k in ('old','new') for v in ('1280-red','1280-flag','844-pause')]
    blobs={key+'.json':encoded(x) for key,x in r.items()}
    blobs['candidate.json']=encoded(trial)
    for x in shots:blobs['screens/'+x.replace('/','-')+'.jpg']=(SOURCE/(x+'.jpg')).read_bytes()
    for name,b in blobs.items():
        if name.endswith('.json'):assert b'C:\\' not in b
        keep(DEST/name,b)
    summary['evidence']={n:digest(b) for n,b in blobs.items()}
    install(payload,SHIP)
    keep(DEST/'release.json',encoded(summary))
def validate():
    summary=read(DEST/'release.json')
    received=read(DEST/'received.json')
    assert not received['errors'] and not received['outbound'] and not received['offlineRequests']
    assert received['sha']==read(DEST/'guide.json')['sha']
    assert received['doors']==read(DEST/'guide.json')['doors']
    assert len(received['checks'])==5 and all(not q['outside'] and q['overflow']==0 and len(q['links'])==7 for q in received['checks'])
    for name,code in summary['evidence'].items():
        assert (DEST/name).resolve().is_relative_to(DEST.resolve())
        verify(DEST/name,code)
    r={name[:-5]:read(DEST/name) for name in summary['evidence'] if name.endswith('.json')}
    rec=examine(r)
    for k,v in rec.items():assert summary[k]==v,k
    for f in r['pack']:
        p=SHIP/f['name']
        assert p.resolve().is_relative_to(SHIP.resolve())
        assert len(verify(p,f['sha256']))==f['bytes']
    with ZipFile(SHIP/ZIP) as z:
        assert z.testzip() is None and len(z.namelist())==9
        assert sorted(z.namelist())==sorted(f['name'] for f in r['pack'] if f['name'] not in [ZIP,MOVIE,ARCHIVE])
        for f in z.namelist():assert (SHIP/f).read_bytes()==z.read(f)
    sustained=json.loads(verify(DEST/'endurance.json','07c08a01682b750a9b0da37ed09fe228047d4c838054cad2f58df430b68237d2'))
    verify(DEST/'screens/endurance-1.jpg','68d0e0831eecdc211e0dd6ff65a5a5ff515da735df853122c8a47ff1a49012b1')
    verify(DEST/'screens/endurance-9.jpg','efe8745f644f87152dfb1bb2a60fc724cc8cf48918b3c22ac4c99d623d62a1ad')
    assert sustained['sha']==summary['release'] and sustained['realTime'] and sustained['synthetic']
    assert not any(sustained[k] for k in ['errors','outbound','offlineRequests','human','realMobileDevices'])
    laps=sustained['checks']
    assert len(laps)==9 and len({(q['lead'],q['sky']) for q in laps})==6
    assert sustained['active']==round(sum(q['active'] for q in laps),2)>=600
    for q in laps:
        assert len(q['kits'])==5 and len(set(q['kits']))==4 and q['kits'][0]==q['kits'][-1]
        assert abs(q['wall']/1000-q['active'])<5 and '★ 完赛' in q['stat'] and q['changes']>0
    print('Verified: 9 offline package entries, both films, 6 rotations, 162 branches, 9 sustained laps.',summary['kit'])
if __name__=='__main__':
    if '--seal' in sys.argv:archive()
    if '--received' in sys.argv:
        receipt=read(SOURCE/'as-delivered/report.json')
        assert receipt['doors']==read(DEST/'guide.json')['doors']
        keep(DEST/'received.json',encoded(receipt))
    validate()
