"""Check that the self-contained HTML exported from the editor is a real source build."""
from pathlib import Path
import sys,os,json,re
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'traverse/bridge'))
from stage import PROJECT,read,digest,branch,encode,test_bundle,write,run,once,shell
TAGS='tour22-create'
def var(s):return json.dumps(s,ensure_ascii=False,separators=(',',':'))
SPORTS={'ski':'tour22-create','bike':'tour22-night'}
IMPLEMENTS={'ski':'page/test-all-edge/tour-game.html','bike':'author/moto-game.html','board':'author/board-game.html'}
def compile_received(stage):
    compiler=Path(os.environ.get('ZC_ESBUILD',PROJECT.parent/'燃雪山脊/node_modules/esbuild/lib/main.js')).resolve(strict=True)
    assert read(compiler.parents[1]/'package.json')['version']=='0.28.2'
    env={**os.environ,'ZC_ESBUILD':str(compiler),'TEMP':str(stage/'tmp'),'TMP':str(stage/'tmp'),'RANKING_BROWSERS':'0'}
    dest=stage/'developers';dest.mkdir(exist_ok=False)
    inputs,play=test_bundle(stage/'versions/alpine-line'/TAGS,'ski',TAGS)
    pins={};proof={'people':0,'hardwarePhones':0,'network':'loopback only','versions':{}}
    config='game/game_config.json'
    for sport in ['ski','board','bike']:
        name=IMPLEMENTS[sport]
        artifact=(stage/name).read_bytes()
        cfg=json.loads(re.search(rb'window\.gameConfig=window\.gameConfig\|\|(\{[^;]+\});',artifact)[1])
        assert cfg['course']=='tour' and cfg['sport']==sport
        src={**inputs,config:(var(cfg)+'\n').encode()}
        changed=[k for k in src if src[k]!=inputs[k]]
        assert changed==([] if sport=='ski' else [config])
        folder=stage/('edition-'+sport)
        write(folder,src)
        ref=stage/(sport+'-rebuilt.html')
        run(folder,env,['tools/build.mjs',str(ref)])
        assert artifact==ref.read_bytes(),sport
        proof['versions'][sport]={'config':cfg,'standalone':digest(artifact),'changed':changed,'bytes':len(artifact)}
        if sport not in SPORTS:continue
        tag=SPORTS[sport];home=dest/'versions/alpine-line'/tag
        generated=json.loads(run(folder,env,['tools/distribute.mjs',str(home),tag]))
        restored,live=test_bundle(home,sport,tag)
        assert live['game_code']==play['game_code'] and src==restored
        if sport=='ski':assert generated['files']==read(stage/'compiler.json')['player']
        else:assert live['persistent_storage_config']['fields'][-2:]!=play['persistent_storage_config']['fields'][-2:]
        archive=stage/('restored-'+sport);write(archive,restored)
        second=json.loads(run(archive,env,['tools/distribute.mjs',str(home),tag]))
        assert second['reused'] and second['files']==generated['files']
        pins[tag]=generated['files']['play.json.gz']['sha256']
        proof['versions'][sport].update({'id':tag,'key':live['persistent_storage_config']['fields'][-2:],'files':generated['files'],'sources':len(src),'code':digest(live['game_code'].encode())})
    host=shell(pins)
    ui=host['compare.html'].decode()
    ui=once(ui,'一条山线，两种起步','一座山，两场比赛')
    ui=once(ui,'双板出发 · 全山接力','双板 · 暮光标准赛')
    ui=once(ui,'摩托出发 · 全山接力','摩托 · 轻松夜场')
    ui=once(ui,'只改出发装备。两局都是 36 道、日落、22 米/秒。','36 道不变。双板暮光每秒 22 米，门宽 9 米。改成摩托夜场每秒 18 米，门宽 13 米。')
    host['compare.html']=ui.encode()
    host['compare.mjs']=once(host['compare.mjs'].decode(),'47832','47834').encode()
    write(dest,{**host,'proof/versions.json':encode(proof)})
    print('Exported pages reproduced from source:',[v['standalone'][:12] for v in proof['versions'].values()])
if __name__=='__main__':compile_received(branch(sys.argv[1]))
