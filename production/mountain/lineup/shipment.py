"""Package content for three different recipients and check it from the delivered bytes."""
from pathlib import Path
import json,sys,re
from io import BytesIO
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED
from versions import PROJECT,branch,SPORTS,TAGS,test_bundle,write,encode,digest,read
from handoff import player as check_player,ranking,keep
def player(result):check_player(result,SPORTS)
HERE=Path(__file__).resolve().parent
OUT=PROJECT/'output/交付/第22轮-山地创作室'
E=PROJECT/'docs/pm/evidence/round22/tour/studio'
NAME='燃雪山脊-看高光做我的比赛.html'
FIELD='全山接力-设备复测.html'
DEVS='造场-最新接力创作版-研发联调.zip'
ENTRY={'全山接力-直接试玩.html':'page/test-all-edge/tour-game.html','翼装三环-立刻接手.html':'author/wing.html',
       '单板高手夜场-可改版.html':'author/board-edit.html','摩托轻松夜场-可改版.html':'author/moto-edit.html'}
BRANCHES={'watch':'watch','watch-chrome':'filmchrome','hand':'author','hand-chrome':'chrome','rounds':'page/test-all-edge','rounds-chrome':'page/test-all-chrome'}
def archive(files):
    out=BytesIO()
    with ZipFile(out,'w') as z:
        for k,b in sorted(files.items()):
            info=ZipInfo(k,(2026,12,16,0,0,0));info.external_attr=0o100644<<16
            z.writestr(info,b,compress_type=ZIP_DEFLATED,compresslevel=9)
    data=out.getvalue()
    with ZipFile(BytesIO(data)) as z:
        assert z.testzip() is None and sorted(z.namelist())==sorted(files)
        for k,v in files.items():assert z.read(k)==v
    return data
def runs(proof):
    for sport in SPORTS:
        row=proof['versions'][sport]
        assert row['id']==SPORTS[sport] and row['sources']==49
        assert row['config']['sport']==sport and row['config']['course']=='tour'
    rows=proof['versions']
    assert rows['bike']['code']==rows['ski']['code'] and rows['bike']['key']!=rows['ski']['key']
    assert rows['board']['changed']==rows['bike']['changed']==['game/game_config.json']
    assert rows['ski']['changed']==[]
    return rows
def verify_reports(reports,edition,proof,c):
    items=runs(proof)
    assert edition['file']==NAME and edition['engine']==items['ski']['files']['play.json.gz']['sha256']
    assert c['custom']==1650 and c['replays']==810 and c['filmFrames']==699
    assert c['shots']==9 and len(c['starts'])==17 and c['minHits']>=21 and c['maxTicks']<12000
    for name,s in reports.items():
        assert s['synthetic'] and s['sha']==edition['sha']
        assert not any(s[k] for k in ['human','realMobileDevices','errors','outbound','offlineRequests'])
        checks=s['checks'];files=s['files']
        if name.startswith('rounds'):
            assert len(files)==56 and len(checks)==6
            for v in checks[:-1]:assert v['unchanged']==v['restored'] and v['card']!=v['edited'] and v['release']
            assert {q['cfg']['course'] for q in checks[:-1]}=={'tour','summit','skyline','free','glide'}
            assert checks[0]['unchanged']==items['ski']['standalone']
            assert checks[-1]['invalidInputs']==5 and checks[-1]['selected']['course']=='dash'
            assert checks[-1]['game']==checks[-1]['recovered'] and '8 / 8' in checks[-1]['result']
        elif name.startswith('watch'):
            assert [q['width'] for q in checks]==[1440,390,320,844,568,1152] and len(files)==6
            for v,w in zip(checks,files):
                assert v['fit']['bottom']<=v['fit']['height'] and v['below']<=0 and not v['boxes'] and not v['overflow']
                assert (w['at'],w['gate'])==(v['at'],v['gate'])
                assert v['title'].endswith(' · 三门挑战')
            assert checks[2]['label']=='最后三门' and checks[3]['title']=='单板 · 三门挑战'
        else:
            assert len(checks)==1 and len(files)==11
            by={v['name']:v for v in files}
            assert by['wing.html']['gate']==by['answer.html']['gate']==25
            assert by['wing.html']['at']==by['answer.html']['at']==2817
            assert (by['wing.html']['from'],by['answer.html']['from'])==('team','local')
            assert by['board-reel.html']['cfg']==by['board.json']['cfg']==items['board']['config']
            assert by['board-game.html']['sha']==by['original.html']['sha']==items['board']['standalone']
            assert by['moto-game.html']['sha']==by['moto-echo.html']['sha']==items['bike']['standalone']
            assert by['board-edit.html']['sha']==by['unchanged.html']['sha']!=by['moto-edit.html']['sha']
    for name in ('rounds','watch','hand'):
        one,two=reports[name],reports[name+'-chrome']
        assert one['browser']!=two['browser']
        key='file' if name=='rounds' else 'name'
        # An actual key press or an instant chosen during play need not be byte-identical across browsers.
        for a,b in zip(one['files'],two['files']):
            assert a[key]==b[key]
            if a[key] not in ('answer.html','board-reel.html'):assert a['sha']==b['sha'],a[key]
def devonly(stage):
    base=stage/'developers'
    game=read(base/'proof/versions.json');runs(game)
    player(read(stage/'host/report.json'))
    extras={'README.md':(HERE/'技术接入.md').read_bytes(),
        'configs/board.json':(stage/'author/board.json').read_bytes(),
        'proof/compiler.json':(stage/'compiler.json').read_bytes(),
        'proof/coverage.json':(stage/'coverage.json').read_bytes(),
        'proof/host.json':(stage/'host/report.json').read_bytes()}
    rs={}
    for sport in SPORTS:
        data=read(stage/('restored-'+sport)/'qa/ranking/browser-results.json')
        tap=(stage/(sport+'-rank.tap')).read_text(encoding='utf-8-sig')
        assert all(re.search(r'(?m)^# '+key+' '+str(v)+'$',tap) for key,v in [('pass',9),('skipped',0),('fail',0)])
        rs[sport]={**data,'pass':9}
    ranking(rs)
    extras['proof/local-ranking.json']=encode(rs)
    for k,v in extras.items():keep(base/k,v)
    names=['compare.html','compare.mjs','proof/versions.json',*extras]
    for sport,tag in SPORTS.items():
        key='versions/alpine-line/'+tag
        source,pack=test_bundle(base/key,sport,tag)
        assert digest(pack['game_code'].encode())==game['versions'][sport]['code']
        for filename,meta in game['versions'][sport]['files'].items():
            assert digest((base/key/filename).read_bytes())==meta['sha256']
            names.append(key+'/'+filename)
    payload={n:(base/n).read_bytes() for n in names}
    assert len(names)==15 and len(payload)==15
    blob=archive(payload)
    keep(stage/DEVS,blob)
    with ZipFile(BytesIO(blob)) as z:
        for k in names:keep(stage/'receiver'/k,z.read(k))
    print('Verified %d technical files'%len(names),digest(blob))
def prep(stage):
    root=stage/'page'
    edition=read(root/'edition.json')
    assert digest((root/NAME).read_bytes())==edition['sha']
    logs={key:read(stage/folder/'report.json') for key,folder in BRANCHES.items()}
    for key,log in logs.items():
        for row in log['files']:
            n=row.get('name') or row['file'];bb=(stage/BRANCHES[key]/n).read_bytes()
            assert digest(bb)==row['sha'] and len(bb)==row['bytes']
    verify_reports(logs,edition,read(stage/'developers/proof/versions.json'),read(stage/'coverage.json'))
    devonly(stage)
    for k,v in ENTRY.items():keep(OUT/k,(stage/v).read_bytes())
    keep(OUT/NAME,(root/NAME).read_bytes())
    keep(OUT/FIELD,(stage/'field.html').read_bytes())
    print('Editor, receiver and control checks succeeded in Edge and Chrome')
def inspect_field(data,early,edition):
    assert data['testMode']=='tour' and data['app']=='alpine-line@'+TAGS and data['device']['selfReported']=='desktop'
    assert data['playerPackageSha256']==edition['engine'] and data['unload']=='acknowledged'
    v=data['measure']
    assert v['pauses']>=1 and v['frames']>0 and not (v['webglLoss'] or v['errors'] or v.get('disposalError'))
    assert data['deviceEvidence']['targetReached']==(not early) and data['deviceEvidence']['bothOrientations']
    assert data['deviceEvidence']['review']=='pending human review'
    assert (v['playSec']<600 if early else v['playSec']>=600 and len(v['seen'])==4)
def seal(stage):
    prep(stage)
    edition=read(stage/'page/edition.json')
    pre=read(stage/'host/report.json');post=read(stage/'received-chrome/report.json')
    player(post)
    assert post['versions']==pre['versions'] and post['browser']!=pre['browser']
    logs={name+'.json':(stage/d/'report.json').read_bytes() for name,d in BRANCHES.items()}
    logs['edition.json']=(stage/'page/edition.json').read_bytes()
    logs['host-received.json']=encode(post)
    for name in ('coverage','compiler','versions','host','local-ranking'):
        logs[name+'.json']=(stage/'developers/proof'/(name+'.json')).read_bytes()
    for mode in ['long','short']:
        folder=stage/('field-short' if mode=='short' else 'field-long-ok')
        field=read(folder/'reading.json')
        inspect_field(field,mode=='short',edition)
        ft=read(folder/'report.json')
        assert ft['sha']==digest((OUT/FIELD).read_bytes())
        assert ft['files'][0]['sha']==digest((folder/'reading.json').read_bytes())
        assert not any(ft[k] for k in ['errors','outbound','offlineRequests','realMobileDevices','human'])
        logs['field-'+mode+'.json']=encode(field)
        logs['run-'+mode+'.json']=encode(ft)
    for n in ['watch/feed-1440','watch/feed-390','watch/feed-568','watch/take-568','watch/take-844','author/choose','author/gate','author/night','author/incoming','author/ride','field-long-ok/report','field-long-ok/riding','received-chrome/moto']:
        logs['screens/'+n.split('/')[1]+'.jpg']=(stage/(n+'.jpg')).read_bytes()
    for name,data in logs.items():
        if name.endswith('.json'):assert not re.search(rb'[a-zA-Z]:[\\/]+Users[\\/]',data),name
        keep(E/name,data)
    keep(OUT/DEVS,(stage/DEVS).read_bytes())
    files={n:digest((OUT/n).read_bytes()) for n in [NAME,FIELD,DEVS,*ENTRY]}
    keep(E/'receipt.json',encode({'internalOnly':True,'public':False,'participants':0,'realMobileDevices':0,
        'files':files,'checks':{n:digest(v) for n,v in logs.items()}}))
def audit():
    manifest=read(E/'receipt.json')
    for parent,key in [(E,'checks'),(OUT,'files')]:
        for n,h in manifest[key].items():
            path=(parent/n).resolve()
            assert path.is_relative_to(parent.resolve()) and digest(path.read_bytes())==h,n
    edition=read(E/'edition.json')
    reports={name:read(E/(name+'.json')) for name in BRANCHES}
    verify_reports(reports,edition,read(E/'versions.json'),read(E/'coverage.json'))
    assert manifest['files'][NAME]==edition['sha']
    by={v['name']:v['sha'] for v in reports['hand']['files']}
    by['tour-game.html']=reports['rounds']['checks'][0]['unchanged']
    for n,p in ENTRY.items():assert digest((OUT/n).read_bytes())==by[Path(p).name]
    with ZipFile(OUT/DEVS) as z:
        assert len(z.namelist())==15 and z.testzip() is None
        for k in ('versions','local-ranking','compiler','coverage','host'):
            assert z.read('proof/'+k+'.json')==(E/(k+'.json')).read_bytes()
        for sport,tag in SPORTS.items():
            for f,v in read(E/'versions.json')['versions'][sport]['files'].items():
                assert digest(z.read('versions/alpine-line/'+tag+'/'+f))==v['sha256']
    ranking(read(E/'local-ranking.json'))
    player(read(E/'host.json'));player(read(E/'host-received.json'))
    for mode in ['long','short']:inspect_field(read(E/('field-'+mode+'.json')),mode=='short',edition)
    print('6 events, 699 video positions, 17 starting gates, 1650 settings, 73 downloads per browser,',len(manifest['files']),'delivered files')
if __name__=='__main__':
    if not __debug__:raise ValueError('assertions required')
    if len(sys.argv)==1:audit()
    elif sys.argv[1]=='prepare':prep(branch(sys.argv[2]))
    elif sys.argv[1]=='seal':seal(branch(sys.argv[2]));audit()
    else:raise ValueError('unknown command')
