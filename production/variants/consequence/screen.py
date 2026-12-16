from browser import chromium,HERE
import time,base64,json,hashlib
URL=(HERE/'index.html').as_uri()
def check(call,events):
    def start(w,h,touch=True):
        tab=call('Target.createTarget',{'url':'about:blank'})['targetId']
        sid=call('Target.attachToTarget',{'targetId':tab,'flatten':True})['sessionId']
        def cd(method,**kwargs):return call(method,kwargs,sid)
        cd('Network.enable')
        cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
        cd('Runtime.enable')
        cd('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=touch)
        cd('Emulation.setTouchEmulationEnabled',enabled=touch,maxTouchPoints=5)
        cd('Page.navigate',url=URL)
        def js(code):
            x=cd('Runtime.evaluate',expression=code,returnByValue=True)
            if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:380])
            return x['result'].get('value')
        def wait(expr):
            for _ in range(100):
                if js(expr):return
                time.sleep(.04)
            raise RuntimeError(expr)
        wait('typeof readDemo==="function" && document.readyState==="complete"')
        def tap(selector,x=.5,y=.5):
            rect=js('(()=>{let el=document.querySelector('+json.dumps(selector)+');el.scrollIntoView({block:"nearest"});let r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()')
            tx=rect[0]+rect[2]*x;ty=rect[1]+rect[3]*y
            assert 0<=tx<=w and 0<=ty<=h,(selector,rect)
            if touch:
                cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':tx,'y':ty}])
                cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
            else:
                for ev in ['mousePressed','mouseReleased']:cd('Input.dispatchMouseEvent',type=ev,x=tx,y=ty,button='left',clickCount=1)
            time.sleep(.26)
        def cap(name):
            assert js('document.documentElement.scrollWidth <= innerWidth')
            data=cd('Page.captureScreenshot',format='png',fromSurface=True)['data']
            (HERE/(name+'.png')).write_bytes(base64.b64decode(data))
        return js,wait,tap,cap,tab
    for w,h in [(1152,850),(352,740)]:
        js,wait,tap,cap,tab=start(w,h,w<500)
        tap('[data-start]');wait("readDemo().mode==='playing'")
        tap('canvas',.26,.87);wait("readDemo().phase==='reply'&&!readDemo().confirming")
        tap('canvas',.74,.87);wait('readDemo().score===1')
        assert js("readDemo().consequence.last.key===0")
        cap('story-next-'+str(w))
        for i in [1,2]:
            tap('canvas',.74,.87)
            wait("readDemo().phase==="+("'reply'" if i==1 else "'choice'"))
            if i==1:
                tap('canvas',.74,.87);wait('readDemo().score===2')
                assert js("readDemo().consequence.balance===0")
                cap('story-locked-'+str(w))
            else:
                wait('readDemo().consequence.rejected===1')
                assert js("readDemo().score===2&&readDemo().consequence.ledger.length===2")
        tap('canvas',.26,.87);wait("readDemo().phase==='reply'")
        tap('canvas',.74,.87);wait('readDemo().score===3&&readDemo().consequence.balance===1')
        tap('[data-reset]');wait('readDemo().score===0&&readDemo().consequence.ledger.length===0')
        tap('[data-rule=base]');wait('!readDemo().consequence')
        tap('[data-start]');wait("readDemo().mode==='playing'")
        for i in range(3):
            tap('canvas',.74 if i else .26,.87);wait("readDemo().phase==='reply'")
            tap('canvas',.74,.87);wait("readDemo().score==="+str(i+1))
        tap('[data-rule=ticket]');tap('[data-type=quest]')
        tap('[data-start]');wait("readDemo().mode==='playing'&&readDemo().phase==='contract'")
        cap('quest-'+str(w))
        tap('canvas',.26,.86);wait("readDemo().phase==='run'")
        assert js("readDemo().consequence.ledger.length===1")
        tap('[data-pause]');wait("readDemo().mode==='paused'")
        call('Target.closeTarget',{'targetId':tab})
    urls=[e['params']['request']['url'] for e in events if e['method']=='Network.requestWillBeSent']
    assert urls and all(u==URL for u in urls),urls
    assert not any(x['method']=='Runtime.exceptionThrown' for x in events)
    return {'browser':call('Browser.getVersion')['product'],'viewport':['1152 × 850 mouse','352 × 740 touch'],
        'fileRequests':len(urls),'webRequests':0,'story':{'baseRepeat':3,'variantRepeat':2,'lockRejected':1,'afterSwitch':3,'balance':1,'reset':True},
        'quest':'tap contract -> run -> pause','sha256':hashlib.sha256((HERE/'index.html').read_bytes()).hexdigest()}
with chromium() as (call,events):
    report=check(call,events)
print(json.dumps(report,ensure_ascii=False))
(HERE/'browser.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

