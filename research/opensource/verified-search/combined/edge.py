"""One-off offline Edge checks. All temporary pages and the isolated profile stay in system temp."""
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
      const set=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new win.Event(k==='q'?'input':'change',{bubbles:true}));fit()}
      const tab=k=>{d.querySelector('[data-track="'+k+'"]').click();fit()}
      try{
        check(win.innerWidth===w,'视口')
        check(txt('n')==='457 仓 · 503 条依据','首页 '+txt('n'))
        check(d.querySelectorAll('#game option').length===25,'玩法数')
        fit()
        tab('本批核验');check(txt('n')==='8 仓 · 11 条依据','新增数量')
        $('next').click();check(txt('position')==='2 / 2','翻页')
        $('prev').click()
        set('device','touch');check(txt('n')==='1 仓 · 1 条依据'&&txt('results').includes('120'),'设备筛选')
        check(!txt('results').includes('拾取物可以'),'同仓串项')
        set('status','fixed');check(txt('n')==='1 仓 · 1 条依据','固定来源')
        set('licenseStatus','pending');check(!$('empty').hidden,'应为空')
        $('reset').click();set('licenseStatus','pending');check(txt('n')==='2 仓 · 2 条依据','许可待核')
        $('reset').click();set('status','leadOnly');check(txt('n').startsWith('15 仓'),'仅线索')
        tab('move');check(!$('probe').hidden,'原有对照')
        $('probe').querySelector('[data-value="13"]').click();check(txt('probe').includes('乙松开后继续'),'算例')
        tab('turn');check(txt('probe').includes('甲可继续'),'换手')
        tab('order');check(txt('probe').includes('拒单'),'资源')
        $('reset').click();set('q','godot-vendor-lite');check(txt('n')==='1 仓 · 1 条依据','仓名查找')
        const entry=$('results').querySelector('details');entry.open=true;fit()
        check(entry.querySelector('a').getAttribute('href').includes('#L96-L117'),'行号')
        $('reset').click()
        $('more').open=true;fit();$('more').open=false
        $('make').open=true;fit()
        for(const [k,v] of [['game','survive'],['input','touch']])set(k,v)
        check(txt('suggest').includes('闪避')&&txt('suggest').includes('48 CSS'),'触控卡')
        set('input','keyboard');check(txt('suggest').includes('空格')&&!txt('suggest').includes('首指'),'键盘卡')
        set('game','pulse');set('pattern','switch');check(!txt('suggest').includes('空格')&&txt('suggest').includes('方向键'),'换轨')
        set('game','workshop');check(txt('suggest').includes('报价')&&txt('suggest').includes('报 7'),'报价')
        for(const k of ['touch','keyboard'])for(const option of $('game').options){
          set('input',k);set('game',option.value)
          const n=$('suggest').children.length;check(n>0&&n<=2,'建议数')
          for(const a of $('suggest').querySelectorAll('a'))check(a.href.startsWith('https://github.com/'),'外链')
        }
        check(win.performance.getEntriesByType('resource').length===0,'外部请求')
        tab('本批核验')
        if(w<600){set('game','workshop');set('input','keyboard');set('pattern','switch')}
        else{set('game','survive');set('input','touch');set('pattern','sweep')}
        fit();win.scrollTo(0,0)
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · '+(w<600?'工坊报价与键盘':'俯视移动与触屏')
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
with TemporaryDirectory(prefix='zc-ae-verified-search-') as temp:
    folder=Path(temp)
    run(folder,(root/'index.html').as_uri()+'?mechanism=move',folder/'direct.png',1280,1060)
    for name,w,h in [('desktop',1320,1250),('mobile',390,1640)]:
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
