"""One-off offline Edge checks. All temporary pages and the isolated profile stay under this directory."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, json, time, sys
from urllib.request import urlopen
root=Path(__file__).resolve().parent
exe=Path('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe')
source=(root/'offline.html').read_text(encoding='utf8')
service='http://127.0.0.1:47361/research/opensource/causal-replay16/lab.html'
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
      const press=key=>{$(key).click();fit()}
      const menu=()=>Array.from($('send').children).map(b=>b.dataset.action).join(' ')
      const act=k=>click('action',k),demo=n=>click('demo',n)
      try{
        check(win.innerWidth===w,'宽度')
        fit();check(txt('lanes').includes('435')&&txt('lanes').includes('342'),'第10帧')
        for(const boost of [18,19]){
          click('boost',boost)
          for(let i=0;i<=60;i++){
            $('mark').value=i;$('mark').dispatchEvent(new win.Event('input',{bubbles:true}));fit()
            check(txt('number')===i+' / 60','滑块')
            check(txt('lanes').includes('完整存档 · '+(boost===18?342:380)),'重算')
            check(txt('lanes').includes('沿用旧档')===(boost===19),'版本')
          }
        }
        click('mark',17);check(txt('comment').includes('停点相同'),'接手边界')
        click('mark',18);check(txt('comment').includes('此处已松手'),'松开')
        click('mark',10);check(txt('lanes').includes('沿用旧档 · 361'),'旧速度')
        click('boost',18)
        press('navStory')
        check(menu()==='sendFruit sendBook','初始选项')
        act('meet');act('weigh');check(menu()==='sendFruit sendBook'&&txt('summary').includes('错过'),'来晚')
        press('reset');act('weigh');act('meet')
        check(menu()==='pair sendFruit sendBook','合运')
        act('pair');check(txt('result').includes('2 家 · 6 币')&&!menu(),'合运交付')
        press('undo');act('book');check(menu()==='sendBook','独运')
        act('sendBook');check(txt('result').includes('1 家 · 7 币'),'守诺')
        demo(2);check(menu()==='sendFruit','载入')
        press('slot');check(txt('demoHint').includes('改投'),'错误重放')
        press('stable');check(txt('demoHint').includes('重新选'),'稳定标识')
        press('reset');act('fruit');act('weigh');act('meet');check(menu()==='sendFruit','早承诺')
        press('navReplay');check(txt('lanes').includes('435'),'保留进度')
        press('navStory');demo(1);check(!menu().includes('pair'),'反例')
        demo(0);check(menu().includes('pair'),'正例')
        if(w>1050||w===320){press('navReplay');if(w>1050)click('boost',19)}
        else{demo(2);press('stable')}
        check(win.performance.getEntriesByType('resource').length===0,'子资源')
        fit();win.scrollTo(0,0)
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · 两组检查通过'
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
        run(folder,service+'?case=story',folder/'service.png',1050,930)
        with TemporaryDirectory(prefix='ui-',dir=root) as folder2:
            check=Path(folder2)
            for kind,w,h in [('web',1030,1050),('web-small',320,1170)]:
                base,script=sheet(w,h).split('<script>',1)
                script=script.rsplit('</script>',1)[0]
                script=script[script.index('    const w='):]
                script=script.replace("frame.srcdoc=src","frame.src='../lab.html'").replace("win.performance.getEntriesByType('resource').length===0","win.performance.getEntriesByType('resource').length===1&&win.performance.getEntriesByType('resource')[0].name.endsWith('/lab.js')")
                (check/(kind+'.js')).write_text(script,encoding='utf8')
                (check/(kind+'.html')).write_text(base+'<script src="'+kind+'.js"></script></body></html>',encoding='utf8')
                run(folder,service.replace('lab.html',check.name+'/'+kind+'.html'),folder/(kind+'.png'),w,h)
    for name,w,h in [('desktop',1110,1120),('mobile',390,1210),('small',320,1170)]:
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
