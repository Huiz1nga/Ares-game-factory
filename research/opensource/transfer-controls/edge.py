"""One-off offline Edge checks. All temporary pages and the isolated profile stay under this directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, json, time
root=Path(__file__).resolve().parent
exe=Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
source=(root/'lab.html').read_text(encoding='utf8')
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
      try{
        check(win.innerWidth===w,'窗口')
        const choose=v=>{d.querySelector('[data-lead="'+v+'"]').click();fit()}
        const labels=()=>Array.from(d.querySelectorAll('.status')).map(l=>l.textContent)
        fit();check(labels()[0]==='停准'&&labels()[1].includes('2.25'),'步行')
        choose(2);check(labels()[0].includes('提前')&&labels()[1].includes('冲过'),'反例')
        choose(3);check(labels()[1]==='停准'&&labels()[0].includes('2.25'),'冲刺')
        $('again').click()
        check(d.querySelectorAll('.phase')[1].textContent.includes('起步'),'回放')
        for(let i=0;i<=24;i++){
          $('lead').value=i/4
          $('lead').dispatchEvent(new win.Event('input',{bubbles:true}))
          check(txt('amount')===(i/4).toFixed(2)+' 米','松手线')
          fit()
        }
        choose(3.5);check(txt('hint').includes('结果变了')&&txt('ticks').includes('17.60')&&txt('ticks').includes('17.50'),'边界')
        if(w<600)choose(3)
        check(win.performance.getEntriesByType('resource').length===0,'子资源')
        fit()
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 25 档检查通过'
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
    for name,w,h in [('desktop',1110,970),('mobile',390,935)]:
        test=folder/(name+'.html')
        test.write_text(sheet(w,h),encoding='utf8')
        run(folder,test.as_uri(),folder/(name+'.png'),w,h)
    time.sleep(.7)
ps="""Add-Type -AssemblyName System.Drawing
(Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe').VersionInfo.ProductVersion
foreach($path in @('desktop.png','mobile.png')){
  $img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath $path).FullName)
  try{
    if($img.GetPixel(3,3).Name -ne 'ff147256'){ throw "Check $path" }
    Write-Output "$path $($img.Width)x$($img.Height)"
  }finally{$img.Dispose()}
}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
