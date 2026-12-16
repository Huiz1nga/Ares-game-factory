"""Read same-scene samples in an isolated local Chromium process over inherited pipes."""
from browser import chromium, HERE
import base64,time,json,hashlib
URL=(HERE/'index.html').as_uri()
def run(call,events):
    tab=call('Target.createTarget',{'url':'about:blank'})['targetId']
    sid=call('Target.attachToTarget',{'targetId':tab,'flatten':True})['sessionId']
    def cd(method,**kwargs):return call(method,kwargs,sid)
    cd('Network.enable')
    cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
    cd('Runtime.enable')
    def viewport(w,h,mobile=True):
        cd('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=mobile)
        cd('Emulation.setTouchEmulationEnabled',enabled=mobile,maxTouchPoints=5)
    viewport(352,760)
    cd('Page.navigate',url=URL)
    def js(code):
        x=cd('Runtime.evaluate',expression=code,returnByValue=True)
        if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:530])
        return x['result'].get('value')
    for _ in range(100):
        if js('document.readyState==="complete" && typeof choose==="function"'):break
        time.sleep(.05)
    else:raise RuntimeError('没有加载离线预览')
    def tap(selector):
        x,y=js('(()=>{const r=document.querySelector('+json.dumps(selector)+').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()')
        cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':x,'y':y}])
        cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.26)
    def cap(name):
        (HERE/(name+'.png')).write_bytes(base64.b64decode(cd('Page.captureScreenshot',format='png')['data']))
    tap('#play')
    assert js('tick>0 && running')
    tap('#play')
    assert not js('running')
    old=js('tick')
    tap('#next')
    assert js('tick')==old+1
    js("""window.diff=(w,level=32)=>{
      const sample=document.createElement('canvas');sample.width=w;sample.height=Math.round(w*9/16)
      const ctx=sample.getContext('2d',{willReadFrequently:true})
      const pixels=canvases.map(c=>{
        ctx.drawImage(c,0,0,sample.width,sample.height)
        return ctx.getImageData(0,0,sample.width,sample.height).data
      })
      let count=0
      for(let i=0;i<pixels[0].length;i+=4){
        if([0,1,2].some(j=>Math.abs(pixels[0][i+j]-pixels[1][i+j ])>=level))count++
      }
      return count
    }""")
    reports=[]
    for i in range(js('rows.length')):
        entry=js(f"""(()=>{{
          choose({i})
          const width=Math.round(canvases[0].getBoundingClientRect().width)
          const shots=[]
          const len=row.masks.length
          for(const k of [0,Math.round(len/4),Math.round(len/2),Math.round(3*len/4),len]){{
            seek(k);shots.push({{tick:k,phone:diff(width),desktop:diff(480),...(k===len&&row.c.engine==='story'?{{exactCanvas:diff(960,1)}}:{{}}),metrics:[get('ma').textContent,get('mb').textContent]}})
          }}
          return {{engine:row.c.engine,width,shots,overflow:document.documentElement.scrollWidth>innerWidth}}
        }})()""")
        assert not entry['overflow'],entry
        reports.append(entry)
        if entry['engine'] in ['duel','idle','drive','pulse','jump']:cap('mobile-'+entry['engine'])
    viewport(1180,850,False)
    js("choose(rows.findIndex(x=>x.c.engine==='story'));seek(row.masks.length)")
    cap('desktop-story')
    urls=[x['params']['request']['url'] for x in events if x['method']=='Network.requestWillBeSent']
    assert urls and all(u==URL for u in urls), urls
    assert not any(x['method']=='Runtime.exceptionThrown' for x in events)
    return {'browser':call('Browser.getVersion')['product'],'webRequests':0,'mobile':[352,760],
       'controls':'touch play/pause/next','sha256':hashlib.sha256((HERE/'index.html').read_bytes()).hexdigest(),'samples':reports}
with chromium() as (call,events):
    result=run(call,events)
(HERE/'visual.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
for s in result['samples']:
    print(s['engine'],s['width'],[x['phone'] for x in s['shots']])

