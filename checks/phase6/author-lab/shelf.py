"""Secondary recovery only, never counted as first-click success."""
from workbench import *
manual=json.loads((HERE/f'manual-{tag}.json').read_text(encoding='utf-8'))
for path,digest in manual['additional'].items():
    assert allowed(path)
    buffers[path]=(root/path).read_bytes()
    assert sha(buffers[path])==digest
def test(call,events):
    tab=call('Target.createTarget',{'url':'about:blank'})['targetId']
    sid=call('Target.attachToTarget',{'targetId':tab,'flatten':True})['sessionId']
    def cd(name,**kw):return call(name,kw,sid)
    cd('Network.enable')
    cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
    cd('Fetch.enable',patterns=[{'urlPattern':'*'}])
    cd('Runtime.enable')
    cd('Emulation.setDeviceMetricsOverride',width=390,height=844,deviceScaleFactor=1,mobile=True)
    cd('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=5)
    cd('Page.navigate',url=url+'studio/forge/index.html')
    def js(code):
        x=cd('Runtime.evaluate',expression=code,returnByValue=True,awaitPromise=True)
        if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:200])
        return x['result'].get('value')
    def wait(code):
        for _ in range(130):
            if js(code):return
            time.sleep(.04)
        raise RuntimeError([code,unhandled])
    wait('!!document.querySelector("#player [data-start]")')
    js('window.qq=s=>document.querySelector(s);true')
    def tap(sel):
        q='qq('+json.dumps(sel)+')'
        js(q+".scrollIntoView({block:'center',behavior:'instant'})")
        time.sleep(.04)
        x,y,ok=js("(()=>{const e="+q+",r=e.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return [x,y,e.contains(document.elementFromPoint(x,y))]})()")
        assert ok,(sel,x,y)
        cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[dict(x=x,y=y)])
        cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.18)
    records=[]
    images={}
    # One requested action from each unrepresented engine, plus excluded sibling controls.
    absent=next((x for x in manual['rows'] if x.get('absentEngine')),None)
    lost=next((x for x in manual['rows'] if x['menu'] and not x['code']),None)
    for item in filter(bool,[lost,absent]):
        row=run['rows'][item['n']-1]
        js("qq('#idea').click();qq('#words').value="+json.dumps(row['text'])+";qq('#words').dispatchEvent(new Event('input',{bubbles:true}));qq('#local').click()")
        tap('.move-shelf summary')
        wait('!!qq(".move-options button")')
        query=row['want'].split('.')[0]
        js("qq('.move-filter input').value="+json.dumps(query)+";qq('.move-filter input').dispatchEvent(new Event('input',{bubbles:true}));qq('.move-shelf').scrollIntoView({block:'center',behavior:'instant'})")
        time.sleep(.12)
        design=js("Array.from(document.querySelectorAll('button[data-design]'),b=>b.dataset.design)")
        rec=dict(n=item['n'],query=query,choices=design,visible=js("qq('.move-shelf').innerText"))
        images[str(item['n'])]=base64.b64decode(cd('Page.captureScreenshot',format='png')['data'])
        if item['code']:
            assert item['code'] in design
            tap('button[data-design="'+item['code']+'"]')
            rec['action']=js("qq('#apply').innerText")
            tap('#apply')
            wait('!!qq("#player [data-start]")')
            rec['before']=js("qq('[data-hint]').innerText")
            tap('[data-start]')
            time.sleep(.15)
            tap('[data-key="action"]')
            rec['after']=js("qq('[data-hint]').innerText")
            rec['state']=js("qq('.zcplay').dataset.state")
            images['active']=base64.b64decode(cd('Page.captureScreenshot',format='png')['data'])
        else:
            assert row['want'] not in design
            js("qq('#brief [data-close]').click()")
        records.append(rec)
    assert not unhandled
    assert not [e for e in events if e['method']=='Runtime.exceptionThrown']
    result=dict(versionId=run['versionId'],records=records)
    out=HERE/('shelf-'+tag+'.json')
    if '--new' in sys.argv:
        with out.open('x',encoding='utf-8') as f:json.dump(result,f,ensure_ascii=False,indent=2)
        for k,b in images.items():(HERE/(tag+'-shelf-'+k+'.png')).write_bytes(b)
    else:
        assert result==json.loads(out.read_text(encoding='utf-8'))
    print(records)
with chromium(handle) as (call,events):test(call,events)

