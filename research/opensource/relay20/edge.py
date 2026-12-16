"""One-off offline Edge checks. All temporary pages and the isolated profile stay under this directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, json, time
root=Path(__file__).resolve().parent
exe=Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
source=(root/'index.html').read_text(encoding='utf8')
def sheet(width,height):
    return '''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;background:#bbb}iframe{display:block;border:0}#flag{font:600 14px/34px system-ui;color:white;background:#af370c;white-space:nowrap;overflow:hidden;text-align:center}
    </style><body><div id="flag">核对中</div><iframe></iframe><script>
    const src='''+json.dumps(source,ensure_ascii=False).replace('<','\\u003c')+'''
    const w='''+str(width)+''',h='''+str(height)+'''
    const frame=document.querySelector('iframe'),flag=document.getElementById('flag')
    frame.width=w;frame.height=h-34;flag.style.width=w+'px'
    frame.onload=()=>{
      if(frame.dataset.done)return
      frame.dataset.done=1
      const d=frame.contentDocument,win=frame.contentWindow,$=id=>d.getElementById(id),txt=id=>$(id).textContent
      const check=(c,m)=>{if(!c)throw Error(m)}
      const fit=()=>check(d.documentElement.scrollWidth<=w,'超宽 '+d.documentElement.scrollWidth)
      const click=(k,v)=>{const b=d.querySelector('[data-'+k+'="'+v+'"]');check(b&&!b.disabled&&b.offsetHeight>=44,'按钮 '+v);b.click();fit()}
      const press=key=>{$(key).click();fit()}
      const set=n=>{$('time').value=n;$('time').dispatchEvent(new win.Event('input'));fit()}
      const has=(k,label)=>check(txt(k).includes(label),k+' 期望 '+label+' · '+txt(k))
      try{
        check(win.innerWidth===w,'宽度');fit()
        has('b','50 步亮灯');has('a','48 步亮灯');has('verdict','保留原成绩');has('quick','50 步亮灯 · 保留原成绩')
        click('policy',1);has('b','还没落桨');has('a','48 步亮灯')
        click('policy',0);has('a','还没落桨');has('b','还没落桨');has('verdict','暂不比较名次')
        click('policy',2);press('plus');has('b','少一桨');has('quick','少一桨 · 暂不比较名次')
        click('policy',3);has('b','51 步亮灯')
        click('policy',2);press('minus');has('b','50 步亮灯')
        press('shortcut');has('verdict','保留原成绩');has('b','41 步亮灯')
        click('rank',1);has('verdict','刷新原成绩')
        set(44);has('verdict','两次打平')
        set(36);has('b','划偏了')
        for(let i=1;i<=3;i++){
          click('mode',i);has('b',['','没有输入','少一桨','没有划桨'][i]);has('verdict','暂不比较名次')
        }
        click('mode',0);set(33);check($('minus').disabled,'左端')
        set(49);check($('plus').disabled,'右端')
        d.querySelector('summary').click();fit()
        if(w===390)press('shortcut')
        else if(w===320){set(46);click('policy',1);click('rank',0)}
        else {click('rank',0);set(46)}
        check(win.performance.getEntriesByType('resource').length===0,'子资源')
        fit();win.scrollTo(0,0)
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 截止与排名对照通过'
      }catch(e){flag.textContent=e.message}
    }
    frame.srcdoc=src
    </script></body></html>'''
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
with TemporaryDirectory(prefix='stage-',dir=root) as temp:
    folder=Path(temp)
    run(folder,(root/'index.html').as_uri(),folder/'direct.png',1050,940)
    for name,w,h in [('desktop',1080,1060),('mobile',390,1630),('small',320,1740)]:
        test=folder/(name+'.html')
        test.write_text(sheet(w,h),encoding='utf8')
        run(folder,test.as_uri(),folder/(name+'.png'),w,h)
    time.sleep(.7)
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
