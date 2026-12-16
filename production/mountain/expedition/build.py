"""Assemble a local cut from the already accepted transfer files. No game or source checkout is edited."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
import json, re, sys

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
INPUT = PROJECT / "output/交付/技术对齐-1216"
CLIPS = {
    'ski': '08ae5a1e92b1b578541e5fb7c18dca72efa03d1623ca5af896af5d146395f88c',
    'board': '063ec04aca23e82014f56715e855ea1dc0f554a6d3885007109e5762a9f46f21',
    'bike': 'b64da12af7203210d5e3bb7b39e044dd688e614727968bf10eb2aff48f7e6a37',
    'wing': '8b1364937bb8e7ff9abd4670ae0db793c6035c59ff17e6ec4745c2f5bc667531',
}
def digest(b):
    return sha256(b).hexdigest()
def enc(b):
    return b64encode(b).decode('ascii')
def static(name):
    return (HERE/name).read_text(encoding='utf-8')
def replace(s,old,new):
    assert s.count(old)==1, old[:90]
    return s.replace(old,new)
def verified(path,want):
    b=path.read_bytes()
    assert digest(b)==want, path
    return b
source=verified(INPUT/'一山四项-赛事工坊.html','c938d5f77c47d069c3b9c80f3bf34d2ef562c704334886df367f69b05ddceafa').decode()
archive=INPUT/'燃雪山脊-演示版.zip'
archive_sha='1ac7c22fb838d07b87b55c565e81aeac17adc9070a8f8830b789b4689854a9e9'
verified(archive,archive_sha)
movies={}
with ZipFile(archive) as z:
    for key,expected in CLIPS.items():
        [name]=[f for f in z.namelist() if f.endswith('/'+key+'.mp4')]
        blob=z.read(name)
        assert digest(blob)==expected
        movies[key]='data:video/mp4;base64,'+enc(blob)
payload=re.search(r'id="payload">([0-9A-Za-z+/=]+)</script>',source)[1]
posters=re.search(r'const stills=(\{[^\n]*\})',source)[1]
stills=json.loads(posters)
assert set(stills)==set(CLIPS)
# Redownloaded documents are rebuilt from clean fragments only. Never serialize
# the live page, the imported file, storage, browser state or the player's iframe.
base=replace(source,payload,'@@PACK@@')
base=replace(base,posters,'@@ART@@')
base=replace(base,'get(\'json\').disabled=get(\'download\').disabled=',"get('editable').disabled=get('json').disabled=get('download').disabled=")
base=replace(base,'<p class="fineprint" id="fileHint">','''<div class="hand"><div><b>让朋友接着改</b><span>一份 HTML，打开就能玩、调设置和再导出。不含实录或个人成绩。</span></div><button id="editable" disabled>导出可改版 <span aria-hidden="true">↗</span></button></div>
<p class="fineprint" id="fileHint">''')
base=replace(base,'>导出游戏</button>','>仅导出游戏</button>')
base=replace(base,'</style>\n</head>','\n'+static('relay.css')+'\n</style>\n</head>')
base=replace(base,'pack=raw;await mount(pack.game_config)','pack=raw;await startHere()')
base=replace(base,'\ninit()\n',"\n"+static('relay.js')+'\n@@START@@\ninit()\n')
# The two shells use the same validated editor. A gift contains no video wall.
card=replace(base,'一山四项 · 赛事工坊','山地邀约 · 可改版')
card=replace(card,'<div class="crumb">赛事工坊</div>','<div class="crumb">山地邀约</div>')
card=replace(card,'<div class="title">','''<div class="return-card"><span>收到的版本</span><strong id="original-name"></strong><span id="original-rules"></span><div class="card-actions"><button id="race" disabled>正在准备</button><button id="revert" title="回到收到的设置" disabled>恢复来稿</button></div></div>
<div class="title">''')
card=replace(card,'@@START@@',static('arrive.js'))
card=replace(card,'action.disabled=blocked','action.disabled=blocked\n cardActions(blocked,dirty,danger)')
page_hook="""action.disabled=blocked
 get('reopen').disabled=blocked"""

assert sorted(re.findall(r'@@[A-Z]+@@',card))==['@@ART@@','@@CARD@@','@@PACK@@','@@STARTER@@']
card64=enc(card.encode())
page=replace(base,'一山四项 · 赛事工坊','燃雪山脊 · 一山四项')
page=replace(page,'<div class="tools"><button id="import">','<div class="tools"><button id="reopen" disabled>看高光</button><button id="import">')
page=replace(page,'</style>\n</head>',static('choose.css')+'\n</style>\n</head>')
page=replace(page,'<header>',static('choose.html')+'\n<header>')
page=replace(page,'@@START@@',static('choose.js'))
page=replace(page,'if(userInitiated)showGame()',"if(userInitiated)showGame()\n   readyToPlay()")
page=replace(page,'action.disabled=blocked',page_hook)
page=replace(page,'function fail(msg){','function fail(msg){\n instant=false')
for key,val in [('PACK',payload),('ART',posters),('CARD',card64),('MOVIES',json.dumps(movies,separators=(',',':')))]:
    page=replace(page,'@@'+key+'@@',val)
assert not re.search(r'@@[A-Z]+@@',page)
assert all(s not in page for s in ['workspace.files','session_version_id','workspace_url'])
assert page.count('type="application/octet-stream"')==1
ids=re.findall(r'\sid="([^"]+)"',page)
assert len(ids)==len(set(ids))
path=Path(sys.argv[1] if len(sys.argv)>1 else '.local/p22/alpine').resolve()
assert path.is_relative_to(PROJECT/'.local') and path!=PROJECT/'.local'
path.mkdir(parents=True,exist_ok=True)
file=path/'燃雪山脊-一山四项.html'
body=page.encode()
assert len(body)<17_000_000
file.write_bytes(body)
manifest=dict(file=file.name,sha=digest(body),bytes=len(body),original=digest(source.encode()),archive=archive_sha,
                 videos=CLIPS,template=digest(card.encode()),editorOnly=True,verifiedGameZip='e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce')
(path/'edition.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(file.name,len(body),manifest['sha'])
