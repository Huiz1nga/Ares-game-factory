"""仅测试本目录原创页面。Edge 无头窗口，无外部服务。"""
from pathlib import Path
import tempfile,subprocess,time,json
root=Path(__file__).resolve().parent
exe="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
subprocess.run(['node',str(root/'demo.mjs'),'--check'],check=True)
page=(root/'index.html').read_text(encoding='utf8')
sheet="""<!doctype html><meta charset="UTF-8"><style>
body{display:flex;gap:8px;margin:0;background:#d8dedb}iframe{display:block;border:0;height:1380px;background:white}output{display:block;text-align:center;color:white;font:bold 15px/38px system-ui;background:#ac2921}
</style><body><script>
const page="""+json.dumps(page,ensure_ascii=False).replace('<','\\u003c')+"""
for(let i=0;i<3;i++){
 const w=[320,390,360][i],flag=document.createElement('output'),frame=document.createElement('iframe'),wrap=document.createElement('main')
 flag.textContent='运行中'
 frame.width=w;wrap.append(flag,frame);document.body.append(wrap)
 frame.onload=()=>{
  if(frame.dataset.done)return
  frame.dataset.done=1
  const d=frame.contentDocument,$=id=>d.getElementById(id),txt=id=>$(id).textContent
  const assert=(cond,msg)=>{if(!cond)throw Error(msg)}
  const set=(id,v)=>{$(id).value=v;$(id).dispatchEvent(new frame.contentWindow.Event(id==='cursor'?'input':'change',{bubbles:true}))}
  const fits=()=>assert(d.documentElement.scrollWidth<=w,'超宽 '+$('pick').value)
  try{
   assert($('pick').options.length===9,'条目')
   for(const opt of $('pick').options){
    set('pick',opt.value);fits()
    set('cursor',1);assert(txt('frame').startsWith('第 1 /'),'拖动')
    set('cursor',$('cursor').max);fits()
   }
   set('pick','shift');assert(txt('trace').includes('升级1'),'升级')
   set('cursor',42);assert(txt('input').includes('全松开'),'松手')
   $('prev').click();assert(txt('frame').includes('第 41 /'),'前一帧')
   $('next').click();$('jump').click();assert(txt('frame').includes('第 47 /'),'下个决定')
   $('pair').click();assert(!txt('trace').includes('升级1'),'按住')
   set('pick','four');assert(txt('cards').includes('仍未知'),'四次')
   $('pair').click();assert(txt('cards').includes('987 帧通关'),'五次')
   set('pick',['shift','four','path'][i]);fits()
   flag.style.background='#147256'
   flag.textContent=w+' px · '+['松开动作','预算四次','远行补给'][i]
  }catch(e){flag.textContent=e.message}
 }
 frame.srcdoc=page
}
</script>"""
def snap(folder,page,name,w,h):
    out=folder/(name+'.png')
    args=['--headless=new','--disable-background-networking','--disable-sync','--disable-component-update','--disable-extensions','--disable-gpu','--no-default-browser-check','--no-first-run','--disable-features=msEdgeFirstRunExperience','--user-data-dir='+str(folder/'profile'),'--window-size='+str(w)+','+str(h),'--force-device-scale-factor=1','--hide-scrollbars','--virtual-time-budget=4000','--screenshot='+str(out),page.as_uri()]
    info=subprocess.STARTUPINFO()
    info.dwFlags|=subprocess.STARTF_USESHOWWINDOW
    info.wShowWindow=0
    subprocess.run([exe,*args],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=24,check=True,startupinfo=info)
    for _ in range(35):
        if out.exists():break
        time.sleep(.15)
    (root/out.name).write_bytes(out.read_bytes())
with tempfile.TemporaryDirectory(prefix='browser-',dir=root) as profile:
    folder=Path(profile)
    testpage=folder/'screens.html'
    testpage.write_text(sheet,encoding='utf8')
    snap(folder,root/'index.html','desktop',1260,1300)
    snap(folder,testpage,'mobile',1086,1418)
    time.sleep(.7)
ps="""Add-Type -AssemblyName System.Drawing
$exe=Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
Write-Output $exe.VersionInfo.ProductVersion
$img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath 'mobile.png').FullName)
try{
  foreach($x in @(5,333,731)){foreach($y in @(5)){
    if($img.GetPixel($x,$y).Name -ne 'ff147256'){throw "Check mobile.png $x $y"}
  }}
}finally{$img.Dispose()}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
print('Edge / 320,390,360 CSS px / 9 views OK / DOM synthetic input')
