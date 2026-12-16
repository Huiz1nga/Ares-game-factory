"""Rebuild a development-only two-version handoff from a pinned, first-party archive."""
from pathlib import Path,PurePosixPath
from io import BytesIO
from zipfile import ZipFile
from tarfile import open as readtar
import gzip,json,base64,re,os,subprocess,sys
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from build import PROJECT,INPUT,PIN,INNER,patch,digest
E=PROJECT/'docs/pm/evidence/round22/tour'
OLD=PROJECT/'production/mountain'
TAGS={'ski':'tour22-ski','bike':'tour22-bike'}
def read(p):
    return json.loads(p.read_bytes())
def filetext(p):
    return p.read_text('utf-8')
def encode(value):
    return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('wrong source revision: '+str(a)[:68])
    return s.replace(a,b,1)
def extract(b,expected):
    items={}
    with readtar(fileobj=BytesIO(b),mode='r:gz') as tar:
        for obj in tar:
            p=PurePosixPath(obj.name)
            if (not obj.isfile() or p.is_absolute() or str(p)!=obj.name or '..' in p.parts or
                 '\\' in obj.name or ':' in obj.name or obj.name in items or not 0<obj.size<8_388_608):
                raise ValueError(obj.name)
            items[obj.name]=tar.extractfile(obj).read()
    assert len(items)==expected
    return items
def write(root,files):
    for k,b in files.items():
        where=(root/k).resolve()
        assert where.is_relative_to(root.resolve()) and not where.exists()
        where.parent.mkdir(parents=True,exist_ok=True)
        with where.open('xb') as f:f.write(b)
def frozen():
    archive=INPUT.read_bytes()
    assert digest(archive)==PIN
    with ZipFile(BytesIO(archive)) as z:
        data=z.read('燃雪山脊-技术联调/v1/workspace.tar.gz')
    evidence=read(E/'build.json')
    assert digest(data)==evidence['base']
    src=patch(extract(data,45))
    assert {k:digest(v) for k,v in src.items() if k.startswith('game/')}==evidence['game']
    def readtext(name):return src[name].decode().replace('\r\n','\n')
    build=readtext('tools/build.mjs')
    build=once(build,"import { build } from 'esbuild'","import {createRequire} from 'node:module'\nconst {build}=createRequire(import.meta.url)(process.env.ZC_ESBUILD||'esbuild')")
    line=next(r for r in build.splitlines() if 'const prelude=' in r)
    fallback=readtext('game/game_config.json').strip()
    build=once(build,line," const prelude='window.ALPINE_PACKED=true;window.gameConfig=window.gameConfig||'+(packed?'"+fallback+"':settings)+';'")
    build=once(build,' if(Buffer.byteLength(html)',filetext(HERE/'player.inc.js')+'\n if(Buffer.byteLength(html)')
    src['tools/build.mjs']=build.encode()
    dist=readtext('tools/distribute.mjs')
    dist=once(dist,"const gameFiles=[","const gameFiles=[\n  'exchange.js','pass.js','relay-world.js','src/tour.js',")
    dist=once(dist,r"const markup=html.replace(/<script>[\s\S]*?<\/script>/gi,'')",
              r"""const markup=html.replace(/<script(?: id="trail-engine"| type="text\/plain" id="trail-shell"| id="trail-run" type="application\/json")?>[\s\S]*?<\/script>/gi,'')""")
    dist=once(dist,"title:'燃雪山脊'","title:'燃雪山脊 · 全山接力'")
    src['tools/distribute.mjs']=dist.encode()
    src['checks/rules.test.mjs']=(readtext('checks/rules.test.mjs')+'\n'+filetext(HERE/'rules.inc.js')).encode()
    for doc,head in [('README.md','# 燃雪山脊 · Alpine Line'),('docs/三包对接.md','# 燃雪山脊 · 三包对接')]:
        value=readtext(doc)
        intro="""
## 内部联调版 · 全山接力

本版增加第六项 tour。双板 ski、单板 board 或越野摩托 bike 出发，中途轮换，在第四段展开翼装，最后回到出发装备。36 道过 21 道完赛。入口「看高光，接着玩」可以按当前时刻接手三门，导出为可再次打开的 HTML。挑战不写正式成绩。本机联调不含真实账号。

工作区共 49 个文件。按实际版本使用 tour22-ski 或 tour22-bike。下文的 v1 是命令示例。复建原版时使用对应的原版本号和空目录，改动后请使用新版本号。两个示范工作区只相差 game/game_config.json 的 sport。宿主先传入完整 game_config，再调用 window.run("play")。嵌入方若允许本地导出挑战，需在隔离帧保留 allow-scripts 和 allow-downloads。
"""
        value=once(value,head,head+'\n'+intro)
        if doc=='README.md':
            line=next(r for r in value.splitlines() if '| 01 越峰联赛' in r)
            value=once(value,line,line+'\n| 06 全山接力 | 五段不重开，四种运动轮换。每段可完成一项动作目标。 |')
        src[doc]=value.encode()
    assert len(src)==49
    return src
def branch(name):
    assert re.fullmatch(r'bridge-[a-z0-9-]+',name)
    stage=(INNER/name).resolve()
    assert stage.is_relative_to(INNER.resolve())
    return stage
def test_bundle(path,sport,tag):
    gz=lambda name:gzip.decompress((path/(name+'.json.gz')).read_bytes())
    play=json.loads(gz('play'))
    full=json.loads(gz('full'))
    base=sorted(['asset_map','game_code','game_config','persistent_storage_config','game_metadata','task_plan'])
    assert sorted(play)==base and sorted(full)==sorted(base+['workspace','workspace_url','session_version_id'])
    assert all(full[k]==v for k,v in play.items())
    assert full['session_version_id']=='alpine-line@'+tag and full['workspace_url']=='./workspace.tar.gz'
    assert play['game_metadata']['game_id']=='alpine-line' and play['game_metadata']['version']==tag
    assert play['game_config']['sport']==sport and play['game_config']['course']=='tour'
    assert len(play['game_code'].encode())<5_000_000 and 'window.run=' in play['game_code']
    assert 'window.ALPINE_EMBED=true;' in play['game_code']
    assert all(x not in play['game_code'] for x in ['file:///','workspace_url','session_version_id','<script src='])
    actual=extract((path/'workspace.tar.gz').read_bytes(),49)
    restored={k:base64.b64decode(v['data'],validate=True) if isinstance(v,dict) and v['encoding']=='base64' else v.encode() for k,v in full['workspace']['files'].items()}
    assert actual==restored and json.loads(actual['game/game_config.json'])==play['game_config']
    return actual,play
def run(root,env,args):
    cmd=['node',*args]
    proc=subprocess.run(cmd,cwd=root,capture_output=True,env=env,timeout=190)
    out=proc.stdout.decode('utf8','replace')
    if proc.returncode:
        print(out[-1700:],proc.stderr.decode('utf8','replace')[-1100:])
        raise ValueError(args[0])
    return out
def shell(versions):
    host=filetext(OLD/'compare.mjs')
    page=filetext(OLD/'compare.html')
    host=once(host,host[host.index('export const pins='):host.index('export async function serve')],'export const pins='+json.dumps(versions,ensure_ascii=False,indent=2)+'\n')
    host=once(host,'47830','47832')
    host=once(host,'二创复验','全山接力联调')
    for a,b in [
        ('二创复验','全山接力联调'),('原版与二创同场复验','一条山线，两种起步'),
        ('原版 · 越峰联赛','双板出发 · 全山接力'),('双板　/　暮光　/　全程','摩托 → 单板 → 翼装 → 双板'),
        ('二创 · 山脊闪降','摩托出发 · 全山接力'),('单板　/　夜场　/　八道门','单板 → 双板 → 翼装 → 摩托'),
        ('选择二创后点出发，直行可通过 8 门。再切回原版，核对装备、光照和检查点。每次切换将结束上一局。','只改出发装备。两局都是 36 道、日落、22 米/秒。试试从高光接手，再把三门挑战另存到电脑。切换时会结束上一局。'),
        ("versions=['v1','remix-b599a52bba266163']","versions="+json.dumps(list(versions))),
        ("const map={ski:","const map={tour:'全山接力',ski:"),("'sandbox','allow-scripts'","'sandbox','allow-scripts allow-downloads'")]:
        page=once(page,a,b)
    return {'compare.html':page.encode(),'compare.mjs':host.encode()}

def main(stage):
    if not __debug__:raise ValueError('assertions required')
    stage.mkdir(parents=True,exist_ok=False)
    tmp=stage/'tmp';tmp.mkdir()
    compiler=Path(os.environ.get('ZC_ESBUILD',PROJECT.parent/'燃雪山脊/node_modules/esbuild/lib/main.js')).resolve(strict=True)
    assert read(compiler.parents[1]/'package.json')['version']=='0.28.2'
    env={**os.environ,'ZC_ESBUILD':str(compiler),'TMP':str(tmp),'TEMP':str(tmp),'RANKING_BROWSERS':'0'}
    root=stage/'dist';proof={'internal':True,'devices':0,'people':0,'input':PIN,'versions':{}}
    source=frozen()
    code=first=None
    pins={}
    for sport,tag in TAGS.items():
        if sport=='bike':
            # Work strictly from the reconstituted full workspace of the first edition.
            source={**first}
            key='game/game_config.json'
            source[key]=once(source[key],b'"sport":"ski"',b'"sport":"bike"')
        work=stage/sport
        write(work,source)
        file=stage/(sport+'.html')
        run(work,env,['tools/build.mjs',str(file)])
        standalone=digest(file.read_bytes())
        if sport=='ski':
            assert standalone==read(E/'release.json')['release'],standalone
        path=root/'versions/alpine-line'/tag
        publish=['tools/distribute.mjs',str(path),tag]
        receipt=json.loads(run(work,env,publish))
        assert not receipt['reused']
        files,play=test_bundle(path,sport,tag)
        assert files==source
        if sport=='ski':first=files;code=play['game_code'];fields=play['persistent_storage_config']['fields']
        else:
            assert code==play['game_code'] and play['persistent_storage_config']['fields']!=fields
            assert [k for k in first if first[k]!=files[k]]==['game/game_config.json']
        restored=stage/('restored-'+sport)
        write(restored,files)
        again=json.loads(run(restored,env,publish))
        assert again['reused'] and again['files']==receipt['files']
        tested=run(restored,env,['--test','--test-reporter=tap','checks/rules.test.mjs','checks/ranking.test.mjs','checks/pack.test.mjs'])
        (stage/(sport+'.tap')).write_bytes(tested.encode())
        totals={k:int(re.search(r'(?m)^# '+k+r' (\d+)',tested)[1]) for k in ('tests','pass','fail','skipped','cancelled')}
        assert totals['pass']>=15 and not(totals['fail'] or totals['cancelled'])
        pins[tag]=receipt['files']['play.json.gz']['sha256']
        proof['versions'][tag]={'standalone':standalone,'tests':totals,'restored':True,'config':play['game_config'],'scoring':play['persistent_storage_config']['fields'][-2:],
          **{k:receipt[k] for k in ('gameCodeSha256','gameCodeBytes','sourceCount','files')}}
        print(tag,totals,pins[tag],flush=True)
    write(root,{**shell(pins),'proof/rebuild.json':encode(proof)})
if __name__=='__main__':
    main(branch(sys.argv[1]))
