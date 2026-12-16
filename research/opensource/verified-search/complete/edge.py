"""One-off offline Edge checks. All temporary pages and the isolated profile stay in a private temporary folder under this directory."""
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
    const proofs='''+json.dumps([[e['id'],e['repo'],e['refs'],e['licenseUrl'],[x['id'] for x in e['also']]] for e in json.loads((root/'catalog.json').read_text(encoding='utf8'))['entries']],ensure_ascii=False).replace('<','\\u003c')+'''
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
        check(txt('n')==='465 仓 · 500 条依据','首页 '+txt('n'))
        check(d.querySelectorAll('#game option').length===25,'玩法数')
        fit()
        const expected=new Map(proofs.map(e=>[e[0],e]))
        let pages=0
        while(pages++<78){
          for(const b of $('results').querySelectorAll('button[data-ref]')){
            const id=b.dataset.ref, record=expected.get(id)
            check(record,'重复或未登记 '+id)
            b.click()
            check($('proof').open&&txt('proofTitle')===record[1],'仓名 '+id)
            const urls=new Set([...$('proofBody').querySelectorAll('a')].map(a=>a.getAttribute('href')))
            check(record[2].every(href=>urls.has(href))&&(!record[3]||urls.has(record[3])),'位置 '+id)
            check(record[4].every(key=>txt('proofBody').includes(key)),'旧编号 '+id)
            check($('proof').scrollWidth<=$('proof').clientWidth,'弹窗超宽 '+id)
            $('dismiss').click()
            expected.delete(id)
          }
          fit()
          if($('next').disabled)break
          $('next').click()
        }
        check(!expected.size&&pages===78,'漏卡 '+expected.size)
        tab('双人协作与烹饪')
        check(txt('n')==='8 仓 · 10 条依据','协作')
        check(!$('recipe').hidden,'对照面板')
        const calc=$('recipe').querySelector('details');calc.open=true;fit();calc.open=false
        for(const [due,arr,wins] of [['9','5',9],['8','5',6],['8','9',0],['9','9',3]]){
          set('due',due);set('arrival',arr);check(txt('paths')===wins+' 条达标操作序列','路线数')
        }
        function evidence(key){
          $('recipe').querySelector('button[data-ref="coop-cooking/'+key+'"]').click()
          check($('proof').open,'依据未打开')
          fit()
          check($('proof').scrollWidth<=$('proof').clientWidth,'弹窗超宽')
        }
        evidence('mix')
        check(txt('proofBody').includes('mix_manager.gd')&&txt('proofBody').includes('不能直接照搬'),'定位')
        check($('proofBody').querySelector('a').getAttribute('href').includes('#L15-L22'),'行锚')
        $('dismiss').click()
        for(const key of ['queue','invite','teach']){
          evidence(key);check(txt('proofBody').includes('coop-cooking/'+key),'卡片错位');$('dismiss').click()
        }
        $('next').click();check(txt('position')==='2 / 2','翻页')
        $('prev').click()
        tab('本批核验');check(txt('n')==='8 仓 · 11 条依据','前批')
        set('device','touch');check(txt('n')==='1 仓 · 1 条依据'&&txt('results').includes('120'),'设备筛选')
        set('status','fixed');set('licenseStatus','pending');check(!$('empty').hidden,'应为空')
        $('reset').click();set('licenseStatus','pending');check(txt('n')==='2 仓 · 2 条依据','许可待核')
        $('results').querySelector('button[data-ref]').click()
        check(txt('proofBody').includes('没有确认的许可出处'),'待核提示');$('dismiss').click()
        set('status','fixed');check(!$('empty').hidden,'无待核固定实现')
        $('reset').click();set('status','leadOnly');check(txt('n').startsWith('15 仓'),'仅线索')
        tab('move');check(!$('probe').hidden,'原有对照')
        $('probe').querySelector('[data-value="13"]').click();check(txt('probe').includes('乙松开后继续'),'算例')
        tab('turn');check(txt('probe').includes('甲可继续'),'换手')
        tab('order');check(txt('probe').includes('拒单'),'资源')
        $('reset').click()
        for(const [q,key] of [['合成','mix'],['新手提示','teach'],['邀请','invite'],['厨师选择原材料','bag']]){
          set('q',q);check($('results').querySelector('button[data-ref]').dataset.ref==='coop-cooking/'+key,'搜索 '+q)
        }
        set('q','authoring/order');check(txt('n')==='1 仓 · 1 条依据','旧编号')
        $('results').querySelector('button[data-ref]').click()
        check(txt('proofBody').includes('runtime.ts')&&txt('proofBody').includes('economy.ts')&&txt('proofBody').includes('authoring/order'),'合并定位')
        $('dismiss').click()
        $('reset').click()
        $('more').open=true;fit();$('more').open=false
        $('make').open=true;fit()
        for(const [k,v] of [['game','survive'],['input','touch']])set(k,v)
        check(txt('suggest').includes('闪避')&&txt('suggest').includes('48 CSS'),'触控卡')
        set('input','keyboard');check(txt('suggest').includes('空格')&&!txt('suggest').includes('首指'),'键盘卡')
        $('make').open=false
        tab('双人协作与烹饪')
        set('due','8');set('arrival','9')
        fit();win.scrollTo(0,0)
        if(w<600)evidence('mix')
        check(win.performance.getEntriesByType('resource').length===0,'外部请求')
        flag.style.background='#147256';flag.textContent=w+' CSS px · Edge · '+(w<600?'合成规则与定位':'双人做餐 · 截止时间的反例')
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
    run(folder,(root/'index.html').as_uri()+'?mechanism=coop',folder/'direct.png',1280,1060)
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
