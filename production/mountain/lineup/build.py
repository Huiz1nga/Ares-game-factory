"""A local six-event edition. The previously delivered bytes are inputs only."""
from pathlib import Path
from zipfile import ZipFile
import sys,json,gzip,os,re,base64
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/'traverse/bridge'))
from stage import PROJECT,E,read,digest,branch,encode,test_bundle,write,run,once
from handoff import TITLE,OUT,PROOF,audit
NAME='燃雪山脊-看高光做我的比赛.html'
TAGS='tour22-create'
TECH=PROJECT/'output/交付/第22轮-接力联调'
FILES=PROJECT/'output/交付/第22轮'
SHOW=PROJECT/'output/交付/第22轮-雪山演示'
def rewrite(name,needle,body,table):
    table[name]=once(table[name].decode(),needle,body).encode()
def var(s):
    return json.dumps(s,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
def b64(s):return base64.b64encode(s).decode()
def readtxt(f):return f.read_text('utf-8')
def build(root):
    audit()
    root.mkdir(parents=True,exist_ok=False)
    ws=root/'work';src=root/'prior';out=root/'versions/alpine-line'/TAGS
    path='versions/alpine-line/tour22-ski/'
    with ZipFile(OUT/TITLE) as z:
        write(src,{n[len(path):]:z.read(n) for n in z.namelist() if n.startswith(path)})
    files,old=test_bundle(src,'ski','tour22-ski')
    prev=files.copy()
    # In the old fixed-version build the team film always started in standard
    # conditions. Editor exports must honor the exact six fields of the remixed race.
    rewrite('game/pass.js',"enter({course:'tour',sport:options.sport,scene:options.scene})","enter({...options,course:'tour'})",files)
    rewrite('game/pass.js','!s.done&&s.tick<7000','!s.done&&s.tick<12000',files)
    for token,status in [("$('panel').dataset.kind='ready'",'ready'),("$('panel').dataset.kind='practice'",'finished'),("decisions=0\n s=comeback(practice)",'playing')]:
        rewrite('game/game.js',token,token+"\n respond('ALPINE_PRACTICE',{status:'"+status+"',sport:s.sport})",files)
    rewrite('game/game.js',"set('sportLabel',kit.name)","set('sportLabel',kit.name)\n    if(mode==='play')respond('ALPINE_SPORT',{sport:s.sport})",files)
    files['checks/rules.test.mjs']+=readtxt(HERE/'custom.inc.js').encode()
    files['README.md']+=('\n\n## 创作版 tour22-create\n\n本版用 ALPINE_PRACTICE 回报练习的 ready、playing、finished，用 ALPINE_SPORT 回报当前装备。练习不写正式成绩。高光示范、三门接手和可改版导出都沿用当前六项设置。低速赛允许更长的示范时间，避免录制在结束前被截断。使用本版本号和空目录复建；上文 tour22-ski 和 tour22-bike 是历史技术样例。\n').encode()
    write(ws,files)
    compiler=Path(os.environ.get('ZC_ESBUILD',PROJECT.parent/'燃雪山脊/node_modules/esbuild/lib/main.js')).resolve(strict=True)
    assert read(compiler.parents[1]/'package.json')['version']=='0.28.2'
    tmp=root/'tmp';tmp.mkdir()
    env={**os.environ,'ZC_ESBUILD':str(compiler),'TEMP':str(tmp),'TMP':str(tmp),'RANKING_BROWSERS':'0'}
    receipt=json.loads(run(ws,env,['tools/distribute.mjs',str(out),TAGS]))
    actual,player=test_bundle(out,'ski',TAGS)
    assert actual==files and player['game_config']==old['game_config']
    changed=[k for k in actual if actual[k]!=prev[k]]
    assert changed==['README.md','checks/rules.test.mjs','game/game.js','game/pass.js']
    restored=root/'restore';write(restored,actual)
    duplicate=json.loads(run(restored,env,['tools/distribute.mjs',str(out),TAGS]))
    assert duplicate['reused'] and duplicate['files']==receipt['files']
    tested=run(restored,env,['--test','--test-reporter=tap','checks/rules.test.mjs','checks/pack.test.mjs','checks/ranking.test.mjs'])
    (root/'tests.tap').write_bytes(tested.encode())
    get=lambda key:int(re.search(r'(?m)^# '+key+r' (\d+)',tested)[1])
    assert get('pass')>=32 and get('fail')==0 and get('skipped')==1
    write(root,{'compiler.json':encode({'changed':changed,'player':receipt['files'],'hash':receipt['gameCodeSha256'],'sources':len(files),
        'passed':get('pass'),'excludedBrowserRanking':get('skipped'),'rebuilt':True})})
    print('Verified',len(files),'restored files, changed',changed)
def assemble(root):
    # Pull the already compiled five-event UI and its clean, inactive return template.
    source=FILES/'燃雪山脊-一山四项.html'
    assert digest(source.read_bytes())=='88a65960613b0f213b334d19a549aaeac2978e0ce64f5848c66df84aee10c4b2'
    page=readtxt(source)
    original=re.search(r"const cardBase='([A-Za-z0-9+/=]+)'",page)[1]
    card=base64.b64decode(original).decode()
    before=re.search(r'id="payload">([0-9A-Za-z+/=]+)</script>',page)[1]
    assert digest(base64.b64decode(before))=='e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce'
    assert digest((SHOW/'山地特辑.html').read_bytes())==read(E/'guide.json')['sha']
    guide=readtxt(SHOW/'山地特辑.html')
    film=re.search(r'data:video/mp4;base64,([0-9A-Za-z+/=]+)',guide)[1]
    assert len(base64.b64decode(film))==8623200
    lead=read(root/'anchors.json')
    src=root/'versions/alpine-line'/TAGS
    engine=(src/'play.json.gz').read_bytes()
    info=read(root/'compiler.json')
    assert digest(engine)==info['player']['play.json.gz']['sha256']
    rules=json.loads(gzip.decompress((src/'full.json.gz').read_bytes()))['workspace']['files']['game/src/course.js']
    assert not re.search('^import ',rules,re.M)
    def upgrade(ui):
        start=ui.index('const Alpine=(()=>{\n')
        end=ui.index('\nreturn {configure,courseFor,outfits,courses,baseConfig,stampKey}})()',start)
        ui=ui[:start]+'const Alpine=(()=>{\n'+re.sub('^export ','',rules,flags=re.M)+ui[end:]
        for a,b in [
          ("clearTimeout(abortTimer)\n requested=valid(c)","clearTimeout(abortTimer)\n practiceLabel=null;activeKit=null\n requested=valid(c)"),
          ("if(releaseAck)return\n if(m.type==='ALPINE_DID_FAIL')","if(releaseAck)return\n if(trackPreview(m))return\n if(m.type==='ALPINE_DID_FAIL')"),
          ("'左右转向　·　空格做动作　·　P 暂停'\n}","'左右转向　·　空格做动作　·　P 暂停'\n reflectPreview(dirty,danger)\n}"),
          ("if(phase==='ready'||phase==='finished')send('RESTART')","if(practiceLabel){expand(true);if(phase==='paused')send('RESUME');return}\n if(phase==='ready'||phase==='finished')send('RESTART')"),
          ('选一项运动','选出发装备'),("['summit','dash','skyline','free','glide']","['tour','summit','dash','skyline','free','glide']"),
          ("get('story').textContent=descriptions[draft.course]",readtxt(HERE/'brief.inc.js')),
          ('</style>\n</head>',readtxt(HERE/'brief.css')+'\n</style>\n</head>'),
          ('<div class="heading"><h2', '<div class="heading"><button id="tweak" type="button">做我的版本</button><h2'),
          ("frame.setAttribute('sandbox','allow-scripts')","frame.setAttribute('sandbox','allow-scripts allow-downloads')"),
          ("function expand(on){",readtxt(HERE/'host.inc.js')+"\nfunction expand(on){"),
          ("if(document.body.dataset.state!=='lobby'||!api.stats()?.frames)","if((document.body.dataset.state!=='lobby'&&document.querySelector('#panel')?.dataset.kind!=='ready')||!api.stats()?.frames)"),
          ('frame.srcdoc=launchCode(requested)',"frame.srcdoc=attachGift(launchCode(requested))"),
          ("const standalone=pack.game_code.replace('window.ALPINE_EMBED=true;',()=>'window.gameConfig=window.gameConfig||'+json(valid(applied))+';')","const standalone=standaloneGame(applied)"),
          ("lastGround='summit'\n return mount(pack.game_config,true)","lastGround=pack.game_config.course\n return mount(pack.game_config,true)"),
          (":'导出一个可离线玩的 HTML 文件。保存设置后，可在这里重新导入。'",":draft.course==='tour'?'这里导出整场比赛。只发三门，请在游戏里选「导出挑战」。':'可导出完整比赛，也可以保存设置后重新导入。'")]:
            ui=once(ui,a,b)
        return ui
    card=upgrade(card)
    page=upgrade(page)
    page=once(page,original,b64(card.encode()))
    page=once(page,before,b64(engine))
    actual_poster=(E/'screens/lap1-transfer1.jpg').read_bytes()
    assert digest(actual_poster)==read(E/'release.json')['evidence']['screens/lap1-transfer1.jpg']
    for a,b in [
      ('<title>燃雪山脊 · 一山四项','<title>燃雪山脊 · 看高光，做我的比赛'),
      ('从所选路线的起点开局。游戏可离线导出，也可把设置交给朋友继续改。','在接力高光中接手三门，或从出发线跑全程。改好的比赛还能交给朋友继续做。'),
      ('团队实录　/　离线版','造场团队　/　实机演示'),('一座山，四种过法','一座山，六种赛制'),('ALPINE LINE　•　01 — 04','ALPINE LINE　•　01 — 05'),
      ('<div class="act"><button id="launch">','<div class="act"><button id="join"><strong>接手这段</strong><span id="section"></span></button><button id="launch">'),
      ('<button id="change">先改赛制</button>','<button id="change">做我的版本</button>'),
      ('const raceVideos={',"""const anchorTable="""+var(lead)+"""\nconst cover='data:image/jpeg;base64,"""+b64(actual_poster)+"""'\nconst raceVideos={tour:'data:video/mp4;base64,"""+film+"""',"""),
      ('const menu=[',"""const menu=[
 {key:'tour',cn:'全山接力',en:'TRAVERSE',title:'四项，一路到底',race:'五段换装',text:'双板起跳，摩托穿林，单板飞台，翼装入谷。接手这一段，试试能连过几道门。',cfg:{course:'tour',sport:'ski'}},"""),
      ('b.firstChild.src=stills[item.key]','b.firstChild.src=item.key==="tour"?cover:stills[item.key]'),
      ('film.poster=stills[item.key]','item.key==="tour"?film.removeAttribute("poster"):film.poster=stills[item.key]'),
      ("film.muted=true;updateMovie()","film.muted=true;configureClip(item);updateMovie()"),
      ('async function chooseTrack(auto){',readtxt(HERE/'clip.inc.js')+'\nasync function chooseTrack(auto,clip=null){'),
      ('wasOpen=true;instant=auto','wasOpen=true;instant=auto;pendingClip=clip'),
      ('showGame()\n send(\'RESTART\')',"showGame()\n if(!inPractice)send('RESTART')"),
      ('</style>\n</head>',readtxt(HERE/'clip.css')+'\n</style>\n</head>')]:
        page=once(page,a,b)
    assert not re.search(r'@@[A-Z]+@@',page)
    assert all(x not in page for x in ['workspace.files','workspace_url','session_version_id','file:///'])
    assert len(page.encode())<30_000_000
    ids=re.findall(r'\sid="([^"]+)"',page)
    assert len(set(ids))==len(ids)
    body=page.encode()
    result={'bytes':len(body),'sha':digest(body),'file':NAME,'engine':digest(engine),'card':digest(card.encode()),'film':digest(base64.b64decode(film)),
        'courseCount':6,'chapters':len(lead['shots']),'frames':len(lead['map'])}
    path=root/'page';path.mkdir(exist_ok=True)
    (path/NAME).write_bytes(body)
    (path/'edition.json').write_bytes(encode(result))
    print(result)
if __name__=='__main__':
    assert __debug__
    folder=branch(sys.argv[2])
    if sys.argv[1]=='compile':build(folder)
    elif sys.argv[1]=='assemble':assemble(folder)
    else:raise ValueError('unknown command')
