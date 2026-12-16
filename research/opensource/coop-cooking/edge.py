"""One-off offline Edge checks. All temporary pages and the isolated profile stay in this directory."""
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
      const set=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new win.Event(k==='q'?'input':'change',{bubbles:true}));fit()}
      const tab=k=>{d.querySelector('[data-track="'+k+'"]').click();fit()}
      try{
        check(win.innerWidth===w,'视口')
        check(txt('score').includes('0 / 8'),'初始分')
        const click=id=>{$(id).click();fit()}
        const hit=k=>{const btn=d.querySelector('[data-act="'+k+'"]');check(btn,'无操作 '+k);btn.click();fit()}
        const run=list=>{for(const action of list){hit('ready');hit(action)}}
        const a=['pear','pear','mix','serve'],b=['pear','slice','honey','mix','serve'],c=['pear','honey','mix','serve']
        check(txt('person').includes('交给甲'),'先邀请甲')
        hit('ready');hit('mix')
        check(txt('feedback').includes('不扣步')&&txt('step').includes('1'),'失败不推进')
        hit('pear')
        check(txt('person').includes('交给乙'),'乙接手')
        click('again')
        run([...a,...b])
        check(txt('score').includes('8 / 8')&&txt('person').includes('成功'),'八币')
        click('again');run([...b,...c]);check(txt('score').includes('9 / 8'),'九币')
        click('again');run([...a,...c,'pass']);check(txt('person').includes('差 1'),'七币失败')
        click('again')
        $('lab').open=true
        check(txt('count').includes('9 条'),'初值')
        set('due',8);check(txt('count').includes('6 条'),'早截单')
        set('from',9);check(txt('count').includes('0 条'),'无解')
        click('apply');click('coach');check(txt('help').includes('不足'),'无胜路提示')
        set('due',9);set('from',5);click('apply')
        run(['pear','honey'])
        hit('ready')
        check(txt('supply').includes('蜂蜜'),'两份原料')
        hit('pear');check(txt('feedback').includes('两格已满'),'满格')
        click('coach');check(txt('help').includes('切梨'),'可解指导')
        if(w<600){hit('slice')}else{$('lab').open=true;set('due',8);set('from',9)}
        fit()
        check(win.performance.getEntriesByType('resource').length===0,'外部请求')
        win.scrollTo(0,0)
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · '+(w<600?'接手与交接':'备料与调参反例')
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
with TemporaryDirectory(prefix='browser-',dir=root) as temp:
    folder=Path(temp)
    run(folder,(root/'lab.html').as_uri(),folder/'direct.png',1080,840)
    for name,w,h in [('desktop',1080,1150),('mobile',390,950)]:
        test=folder/(name+'.html')
        test.write_text(sheet(w,h),encoding='utf8')
        run(folder,test.as_uri(),folder/(name+'.png'),w,h)
    time.sleep(.7)
ps="""Add-Type -AssemblyName System.Drawing
(Get-Item -LiteralPath 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe').VersionInfo.ProductVersion
foreach($path in @('desktop.png','mobile.png','direct.png')){
  $img=[Drawing.Bitmap]::FromFile((Get-Item -LiteralPath $path).FullName)
  try{
    if($path -ne 'direct.png' -and $img.GetPixel(3,3).Name -ne 'ff147256'){ throw "Check $path" }
    Write-Output "$path $($img.Width)x$($img.Height)"
  }finally{$img.Dispose()}
}"""
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
