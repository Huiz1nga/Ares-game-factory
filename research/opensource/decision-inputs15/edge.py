"""One-off offline Edge checks. All temporary pages and the isolated profile stay under this directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, json, time, sys
from urllib.request import urlopen
root=Path(__file__).resolve().parent
exe=Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
source=(root/'offline.html').read_text(encoding='utf8')
service='http://127.0.0.1:47361/research/opensource/decision-inputs15/lab.html'
if '--service' in sys.argv:
    for name in ['lab.html','lab.js']:
        addr=service.replace('lab.html',name)
        with urlopen(addr,timeout=6) as r:
            if r.status!=200 or r.url!=addr or r.read().decode('utf8').replace('\\r\\n','\\n')!=(root/name).read_text(encoding='utf8'):
                raise SystemExit('Local file differs from served content')
            print('HTTP 200; identical text',name)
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
      const click=(k,v)=>{const b=d.querySelector('[data-'+k+'="'+v+'"]');check(b&&b.offsetHeight>=44,'按钮 '+v);b.click();fit()}
      const tab=k=>click('key',k),action=k=>click('act',k),demo=i=>click('demo',i)
      const cards=()=>Array.from(d.querySelectorAll('.card')).map(c=>c.textContent)
      const reset=()=>{$('reset').click();check(txt('count').includes('0 /'),'重开');fit()}
      const undo=()=>{$('back').click();fit()}
      try{
        check(win.innerWidth===w,'宽度')
        fit();tab('stock');action('buy');action('buy')
        check(cards()[0].includes('1 币 · 2 份')&&cards()[1].includes('缺 1 币'),'拒付')
        undo();check(cards()[0].includes('3 币 · 1 份')&&cards()[1].includes('2 币 · 1 份'),'撤一步')
        demo(0);check(cards()[0].includes('12 币')&&cards()[1].includes('6 币'),'首单')
        action('buy');action('buy');action('large')
        check(cards()[1].includes('7 币')&&cards()[0].includes('12 币'),'续做')
        reset();demo(1)
        check(cards()[0].includes('10 币')&&cards()[1].includes('7 币')&&$('actions').firstChild.disabled,'小单优先')
        tab('proof');action('bay')
        check(cards()[0].includes('已签收')&&cards()[1].includes('印章和票根'),'空猜')
        action('seal');action('seal');check(cards()[1].includes('1 / 2'),'去重')
        action('bay');check(cards()[1].includes('请先检查票根'),'缺票')
        action('ticket');action('bridge')
        check(cards()[1].includes('记录保留')&&cards()[1].includes('2 / 2'),'保留')
        action('bay');check(cards()[1].includes('已签收'),'补查')
        reset();demo(0);check(cards()[1].includes('请先检查票根'),'补查例')
        demo(1);check(cards().every(t=>t.includes('记录保留')),'投错')
        tab('gate')
        for(const num of [-180,-91,-90,0,59,60,90,91,120,180]){
          $('range').value=num;$('range').dispatchEvent(new win.Event('input',{bubbles:true}));fit();action('tap')
          check(cards()[0].includes('通过')===(Math.abs(num)<=90),'拍 '+num)
          check(cards()[1].includes('通过')===(num>=60&&num<=90),'门 '+num)
        }
        demo(1);check(cards().every(c=>c.includes('通过')),'进门')
        demo(2);check(cards().every(c=>c.includes('拍外')),'门心')
        demo(0);check(cards()[1].includes('门外'),'正拍')
        reset();check(cards().every(c=>c.includes('等待试按')),'重开节奏')
        tab('stock');check(cards()[1].includes('7 币'),'切换保留')
        if(w>600){demo(0)}else if(w>350){tab('proof');demo(0)}else{tab('gate');demo(0)}
        fit();win.scrollTo(0,0)
        check(win.performance.getEntriesByType('resource').length===0,'外部资源')
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 三组按键检查通过'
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
    if '--service' in sys.argv:
        run(folder,service+'?case=gate',folder/'service.png',1050,930)
        with TemporaryDirectory(prefix='ui-',dir=root) as folder2:
            check=Path(folder2)
            for kind,w,h in [('web',1030,950),('web-small',320,1060)]:
                base,script=sheet(w,h).split('<script>',1)
                script=script.rsplit('</script>',1)[0]
                script=script[script.index('    const w='):]
                script=script.replace("frame.srcdoc=src","frame.src='../lab.html'").replace("win.performance.getEntriesByType('resource').length===0","win.performance.getEntriesByType('resource').length===1&&win.performance.getEntriesByType('resource')[0].name.endsWith('/lab.js')")
                (check/(kind+'.js')).write_text(script,encoding='utf8')
                (check/(kind+'.html')).write_text(base+'<script src="'+kind+'.js"></script></body></html>',encoding='utf8')
                run(folder,service.replace('lab.html',check.name+'/'+kind+'.html'),folder/(kind+'.png'),w,h)
    for name,w,h in [('desktop',1110,980),('mobile',390,1000),('small',320,1070)]:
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
if '--service' in sys.argv:ps=ps.replace("'small.png'","'small.png','web.png','web-small.png'")
subprocess.run(['pwsh','-NoProfile','-Command',ps],cwd=root,check=True)
