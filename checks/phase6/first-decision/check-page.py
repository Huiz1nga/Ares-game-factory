"""Offline Chrome, inherited pipes, isolated profile beneath this directory."""
from browser import HERE,chromium
import json,time,base64,hashlib,sys
bundle=json.loads((HERE/'bundle.json').read_text(encoding='utf-8'))
assert hashlib.sha256((HERE/'index.html').read_bytes()).hexdigest()==bundle['sha256']
entries=json.loads((HERE/'observations.json').read_text(encoding='utf-8'))['entries']
def test(call,events):
    tid=call('Target.createTarget',{'url':'about:blank'})['targetId']
    sid=call('Target.attachToTarget',{'targetId':tid,'flatten':True})['sessionId']
    def cd(method,**arg):return call(method,arg,sid)
    cd('Network.enable')
    cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
    cd('Runtime.enable')
    def view(w,h,m):
        cd('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=m)
        cd('Emulation.setTouchEmulationEnabled',enabled=m,maxTouchPoints=5)
    view(1280,860,False)
    cd('Page.navigate',url=(HERE/'index.html').as_uri())
    def js(code):
        x=cd('Runtime.evaluate',expression=code,returnByValue=True)
        if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:500])
        return x['result'].get('value')
    def exceptions():return [e['params']['exceptionDetails'].get('exception',{}).get('description','error')[:310] for e in events if e['method']=='Runtime.exceptionThrown']
    for _ in range(100):
        if js("typeof loadGame==='function'&&!!document.querySelector('#game option')"):break
        if exceptions():raise RuntimeError(exceptions())
        time.sleep(.04)
    else:raise RuntimeError(exceptions())
    def tap(selector):
        q='document.querySelector('+json.dumps(selector)+')'
        js(q+".scrollIntoView({block:'center',behavior:'instant'})")
        time.sleep(.05)
        x,y,hit=js("(()=>{const b="+q+",r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,b.contains(document.elementFromPoint(x,y))]})()")
        assert hit,(selector,x,y)
        cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':x,'y':y}])
        cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.15)
    shots={}
    def cap(key):shots[key]=base64.b64decode(cd('Page.captureScreenshot',format='png')['data'])
    def choose(key):
        engine=key.split('.')[0]
        js(f"loadGame('{engine}');q('#mode').value='{key}';q('#mode').onchange({{target:q('#mode')}});true")
    choose('story.pulse')
    js("q('#end').click()")
    cap('desktop')
    view(352,760,True)
    outcomes=[]
    for e in entries:
        choose(e['key'])
        js("q('#end').click()")
        row=js("""({key:clip.key,lines:pair.snapshot().map(x=>x.line),facts:pair.snapshot().map(x=>x.state),
            tick:pair.frame,wide:document.documentElement.scrollWidth>innerWidth,overflow:qa('.side').some(a=>a.scrollWidth>a.clientWidth)})""")
        assert row['key']==e['key'] and row['facts']==e['end'],row
        assert row['lines'][0]!=row['lines'][1],row
        del row['facts']
        outcomes.append(row)
    choose('dispatch.pulse')
    js("window.scrollTo(0,0);q('#end').click()")
    time.sleep(.10);cap('phone')
    tap('#before')
    assert js('pair.frame===clip.first')
    tap('#play')
    assert js('pair.frame>clip.first')
    tap('#reset')
    assert js('pair.frame===0')
    played=[]
    for key in ['story.pulse','tactics.pulse','dispatch.pulse']:
        choose(key)
        tap('#manual')
        tap('[data-start]')
        time.sleep(.18)
        tap('[data-key="action"]')
        result=js("({mode:live.snapshot().mode,score:live.snapshot().score,hint:live.snapshot().hint})")
        assert result['mode']=='playing'
        if key=='tactics.pulse':cap('manual')
        tap('[data-pause]')
        assert js("live.snapshot().mode==='paused'")
        tap('[data-reset]')
        assert js("live.snapshot().mode==='playing'")
        tap('#leave')
        assert js("live===null&&!q('#watch').hidden")
        played.append([key,result])
    issues=exceptions()
    urls=[e['params']['request']['url'] for e in events if e['method']=='Network.requestWillBeSent' and e['params']['request']['url'].startswith('http')]
    assert not issues and not urls,(issues,urls)
    report={'sha':bundle['sha256'],'browser':js('navigator.userAgent'),'offline':js('!navigator.onLine'),'errors':issues,'requests':urls,'ends':outcomes,'play':played}
    print('verified',len(outcomes),'overflow',[x['key'] for x in outcomes if x['wide'] or x['overflow']],played)
    if '--new' in sys.argv:
        with (HERE/'visual.json').open('x',encoding='utf-8') as f:json.dump(report,f,ensure_ascii=False,indent=2)
        for key,data in shots.items():(HERE/(key+'.png')).write_bytes(data)
if __name__=='__main__':
    with chromium() as (call,events):test(call,events)

