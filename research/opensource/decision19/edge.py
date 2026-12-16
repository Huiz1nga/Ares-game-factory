"""本机已有站点，自己的临时页面与临时 Edge 配置目录。浏览器测试不修改游戏。"""
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
import subprocess, json, time
root=Path(__file__).resolve().parent
exe=Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
service='http://127.0.0.1:47361/research/opensource/decision19/'
for name in ['index.html','view.mjs','examples.mjs','index.mjs']:
    with urlopen(service+name,timeout=8) as r:
        assert r.status==200 and r.url==service+name
        assert r.read().decode('utf-8').replace('\\r\\n','\\n')==(root/name).read_text(encoding='utf-8')
        print('HTTP 200',name)
stage="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0}iframe{display:block;border:0}#flag{font:600 14px/34px system-ui;color:white;background:#af370c;white-space:nowrap;overflow:hidden;text-align:center}
</style><body><div id="flag">核对中</div><iframe></iframe><script src="probe.js"></script></body></html>"""
probe="""const frame=document.querySelector('iframe'),flag=document.getElementById('flag')
const w=WIDTH,h=HEIGHT
frame.width=w;frame.height=h-34;flag.style.width=w+'px'
frame.onload=()=>{
  if(frame.dataset.done)return
  frame.dataset.done=1
  const d=frame.contentDocument,win=frame.contentWindow,$=id=>d.getElementById(id),txt=id=>$(id).textContent
  const check=(c,m)=>{if(!c)throw Error(m)}
  const fit=()=>check(d.documentElement.scrollWidth<=w,'超宽 '+d.documentElement.scrollWidth)
  const click=(k,v)=>{const b=d.querySelector('[data-'+k+'="'+v+'"]');check(b&&!b.disabled&&b.offsetHeight>=44,'按钮 '+k+v);b.click();fit()}
  const press=k=>{check(!$(k).disabled,'不可点 '+k);$(k).click();fit()}
  const state=label=>check($('state').dataset.code===label,'状态 '+txt('state'))
  const at=n=>{check(+$('tick').value===n,'帧 '+txt('counter'))}
  const drag=n=>{$('tick').value=n;$('tick').dispatchEvent(new win.Event('input',{bubbles:true}));fit();at(n)}
  const hash=id=>{
    const data=$(id).getContext('2d').getImageData(0,0,960,540).data
    let v=7
    for(let i=0;i<data.length;i+=23)v=(v*29+data[i])>>>0
    return v
  }
  try{
    check($('warning').hidden,'未启动')
    check(win.innerWidth===w,'宽度')
    state('outcome');at(64);fit()
    check(txt('readB').includes('需换防')&&!txt('readA').includes('需换防'),'轮休')
    check(hash('a')!==hash('b'),'出场变化')
    check(txt('play')==='重看分歧','重放入口')
    press('play');at(0);press('play')
    const tapes=JSON.parse($('tapes').value)
    check(tapes.left.frames.length===182&&tapes.right.frames[31]===2&&tapes.left.frames[31]===0,'按键导出')
    press('first');at(32);press('prev');at(31);check(hash('a')===hash('b'),'改前应相同')
    press('next');at(32)
    press('cost');at(148);check(txt('readA').includes('2 分 · 3 心')&&txt('readB').includes('1 分 · 2 心'),'代价')
    press('final');at(182)
    click('preset',1);at(148)
    click('preset',2);state('no-effect')
    click('preset',3);state('identical')
    drag(32);press('jump');click('bit',1);state('outcome');press('outcome');at(64)
    click('engine','pulse');state('outcome');at(190)
    press('cost');at(189);check(txt('readB').includes('失误 1'),'节奏')
    click('preset',1);state('timing-only');check($('outcome').disabled,'误报时差')
    press('final');check(txt('readA')===txt('readB'),'同结果')
    click('preset',2);state('no-effect')
    click('preset',3);state('identical')
    drag(189);press('jump');click('bit',4);state('outcome')
    const edit=JSON.parse($('tapes').value)
    check(edit.left.frames[188]===16&&edit.right.frames[188]===0&&edit.left.config.engine==='pulse','改键导出')
    press('play');at(139);press('play');press('outcome');at(190)
    press('play');check(txt('play')==='暂停','启动');press('play');check(txt('play')==='播放','暂停')
    if(w===390)click('preset',0)
    else if(w===320)click('preset',1)
    else {click('engine','roster');press('cost')}
    check(win.performance.getEntriesByType('resource').every(r=>new URL(r.name).origin===location.origin),'非本机资源')
    fit();win.scrollTo(0,0)
    flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 双路试玩通过'
  }catch(e){flag.textContent=e.message}
}
frame.src='../index.html'
"""
def run(folder,page,out,w,h):
    args=['--headless=new','--disable-background-networking','--disable-sync','--disable-component-update','--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run','--disable-features=msEdgeFirstRunExperience','--user-data-dir='+str(folder/'profile'),'--window-size='+str(w)+','+str(h),'--force-device-scale-factor=1','--hide-scrollbars','--virtual-time-budget=4500','--screenshot='+str(out),page]
    info=subprocess.STARTUPINFO()
    info.dwFlags|=subprocess.STARTF_USESHOWWINDOW
    info.wShowWindow=0
    subprocess.run([str(exe),*args],cwd=folder,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=36,check=True,startupinfo=info)
    for _ in range(30):
        if out.exists():break
        time.sleep(.12)
    (root/out.name).write_bytes(out.read_bytes())

with TemporaryDirectory(prefix='ui-',dir=root) as temp:
    folder=Path(temp)
    run(folder,service+'index.html',folder/'landing.png',1160,1070)
    for label,w,h in [('desktop',1120,1100),('mobile',390,1510),('small',320,1520)]:
        (folder/'probe.html').write_text(stage,encoding='utf-8')
        (folder/'probe.js').write_text(probe.replace('WIDTH',str(w)).replace('HEIGHT',str(h)),encoding='utf-8')
        run(folder,service+folder.name+'/probe.html?size='+str(w),folder/(label+'.png'),w,h)
    time.sleep(.6)
ps="""Add-Type -AssemblyName System.Drawing
(Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe').VersionInfo.ProductVersion
foreach($path in @('desktop.png','mobile.png','small.png')){
  $img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath $path).FullName)
  try{
    if($img.GetPixel(3,3).Name -ne 'ff147256'){ throw "Check $path" }
    Write-Output "$path $($img.Width)x$($img.Height)"
  }finally{$img.Dispose()}
}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
