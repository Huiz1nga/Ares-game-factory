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
      const has=(k,label)=>check(txt(k).includes(label),k+' 期望 '+label+' · '+txt(k))
      try{
        check(win.innerWidth===w,'宽度');fit()
        has('now','1201');has('fresh','完成');has('old','失败');has('events','1256');has('verdict','改后到 2 艘')
        press('plus');has('now','1202');has('fresh','失败');has('events','1202');has('verdict','还差一步')
        press('minus');has('fresh','完成')
        click('jump',2);has('headline','仍然按着')
        click('jump',3);has('now','13');has('events','381');has('fresh','671')
        click('select',1);has('now','1159');has('old','完成');has('fresh','失败')
        click('jump',1);has('fresh','完成')
        for (const n of [1,12,600,1214]){
          $('t').value=n;$('t').dispatchEvent(new win.Event('input'))
          has('now','第 '+n+' 步');fit()
        }
        check($('plus').disabled,'末步')
        click('select',0);click('jump',0)
        if(w===320)click('jump',2)
        else if(w===390)click('select',1)
        d.querySelector('summary').click()
        check(win.performance.getEntriesByType('resource').length===0,'子资源')
        fit();win.scrollTo(0,0)
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 改一步对照通过'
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
    for name,w,h in [('desktop',1080,1120),('mobile',390,1780),('small',320,1840)]:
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
