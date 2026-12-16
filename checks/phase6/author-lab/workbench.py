"""Real forge page with a closed resource loop over anonymous pipes. No server or remote request."""
from browser import chromium,HERE
import base64,json,time,hashlib,sys,re,datetime
root=HERE.parents[2]
url='https://forge-lab.invalid/'
tag=sys.argv[1]
assert re.fullmatch('[a-z0-9-]+',tag)
run=json.loads((HERE/f'run-{tag}.json').read_text(encoding='utf-8'))
sha=lambda blob:hashlib.sha256(blob).hexdigest()
assert sha((HERE/'corpus.txt').read_bytes())==run['frozen']['hashes']['corpus.txt']
def allowed(path):
    return re.fullmatch(r'(studio|library|fusion|production)/[A-Za-z0-9_./-]+\.(mjs|html|css)',path) and '..' not in path and not re.search('audit|/checks/|bench|vault|private|scratch',path,re.I) and ('review' not in path or path in run['modules'])
buffers={}
for path,digest in run['modules'].items():
    assert allowed(path),path
    data=(root/path).read_bytes()
    assert sha(data)==digest,'Need distinct run stamp: '+path
    buffers[path]=data
unhandled=[]
served={}
def handle(req):
    u=req['request']['url']
    p=u.removeprefix(url).split('?')[0]
    def answer(blob,typ):
        return dict(requestId=req['requestId'],responseCode=200,responseHeaders=[dict(name='Content-Type',value=typ+'; charset=utf-8')],body=base64.b64encode(blob).decode())
    if u!=p and u.startswith(url) and req['request']['method']=='GET':
        if p=='api/forge/ideas':return answer(b'{"available":false}','application/json')
        if p=='covers/index.json':return answer(b'{}','application/json')
        if p.endswith('.json') or p.endswith('.ico'):return dict(requestId=req['requestId'],responseCode=204,body='')
        if allowed(p) and (root/p).is_file():
            if p not in buffers:buffers[p]=(root/p).read_bytes()
            served[p]=sha(buffers[p])
            return answer(buffers[p],{'html':'text/html','css':'text/css','mjs':'text/javascript'}[p.rsplit('.',1)[-1]])
    unhandled.append(p)
    return dict(requestId=req['requestId'],responseCode=403,body='')
def timestamp():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def main(call,events):
    started=timestamp()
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
        if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:500])
        return x['result'].get('value')
    def errors():return [str(x)[:220] for x in events if x['method']=='Runtime.exceptionThrown']
    def wait(code):
        for _ in range(130):
            if js(code):return
            time.sleep(.05)
        raise RuntimeError((code,unhandled[:4],len(served),errors()[:3],js('document.body?.innerText?.slice(0,120)')))
    wait('document.querySelector("#player [data-start]") && document.querySelector("#idea").onclick!=null')
    js("""window.lq=s=>document.querySelector(s)
    window.lp=()=>{const state=JSON.parse(localStorage.getItem('zaochang.studio.v1.forge'));return state.entries[state.cursor]}
    window.lview=()=>{
      const box=lq('.wish-body').getBoundingClientRect()
      const stage=el=>el?el.getBoundingClientRect().bottom<=box.bottom+1&&el.getBoundingClientRect().top>=box.top-1:null
      return {apply:lq('#apply').hidden?'':lq('#apply').innerText,copy:lq('#suggestion').innerText,
        buttons:[...lq('#suggestion').querySelectorAll('button')].map(b=>({text:b.innerText,op:b.dataset.operation,focus:b.dataset.focus,visible:stage(b)})),
        caps:[...document.querySelectorAll('.wish-cap')].map(n=>({text:n.innerText,visible:stage(n)})),
        overflow:lq('.wish-body').scrollWidth-lq('.wish-body').clientWidth}
    };true""")
    def tap(selector):
        sel=json.dumps(selector)
        js(f"lq({sel}).scrollIntoView({{block:'center',behavior:'instant'}})")
        time.sleep(.03)
        x,y,hit=js(f"(()=>{{let el=lq({sel}),r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return [x,y,el.contains(document.elementFromPoint(x,y))]}})()")
        assert hit,(selector,x,y)
        cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[dict(x=x,y=y)])
        cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.13)
    def save(name):
        caps[name]=base64.b64decode(cd('Page.captureScreenshot',format='png')['data'])
    result=[];caps={}
    for r in run['rows']:
        num=r['n']
        action=num in [31,49,61,73,96,119]
        entry=js("lp()")
        js("lq('#idea').click();lq('#words').value="+json.dumps(r['text'])+";lq('#words').dispatchEvent(new Event('input',{bubbles:true}));true")
        if action:tap('#local')
        else:js("lq('#local').click()")
        out={'n':num,'direct':js('lview()')}
        d=out['direct']
        assert bool(d['apply'])==bool(r['direct']['config']),(num,d)
        assert entry==js("lp()")
        if action:save(str(num)+'-before')
        operation=next((b for b in d['buttons'] if b.get('op')),None)
        focus=next((b for b in d['buttons'] if b.get('focus')!=None),None)
        assert bool(operation)==bool(r['clicked']),(num,operation)
        detail=r['direct']
        if operation or focus:
            key='clicked' if operation else 'focus'
            control='[data-operation]' if operation else '[data-focus]'
            if action:tap('#suggestion '+control)
            else:js("lq('#suggestion "+control+"').click()")
            out[key]=js('lview()')
            detail=r[key]
            assert entry==js('lp()')
            assert bool(out[key]['apply'])==bool(detail['config']),(num,out[key],detail['stage'])
            if action:save(str(num)+'-after')
        if detail['config']:
            if action and num!=119:tap('#apply')
            else:js("lq('#apply').click()")
            wait("!lq('#brief').open&&!!lq('#player [data-start]')")
            landing=js("""({state:lq('.zcplay').dataset.state,title:lq('#name').textContent,hint:lq('[data-hint]').textContent,
                badge:lq('#badge').innerText,scope:lq('#scope').innerText,keys:[...lq('#player').querySelectorAll('[data-key]')].map(b=>b.dataset.key),recipe:lp()})""")
            assert landing['recipe']['ids']==detail['ids'],(num,landing)
            if action and num!=119:
                tap('[data-start]')
                time.sleep(.16)
                button='action' if 'action' in landing['keys'] else landing['keys'][0]
                tap('[data-key="'+button+'"]')
                landing['tap']=button
                landing['during']=js("lq('.zcplay').dataset.state")
                landing['runningHint']=js("lq('[data-hint]').textContent")
                save(str(num)+'-play')
                js("lq('[data-pause]').click()")
            out['landing']=landing
        else:js("lq('#brief [data-close]').click()")
        result.append(out)
        if num%30==0:print(num,flush=True)
    assert not errors() and not unhandled,(errors(),unhandled)
    for path,digest in served.items():
        if path not in run['modules']:assert sha((root/path).read_bytes())==digest,path
    out={'tag':tag,'versionId':run['versionId'],'start':started,'end':timestamp(),'offline':js('!navigator.onLine'),'ua':js('navigator.userAgent'),
         'modules':served,'errors':errors(),'cases':result}
    assert out['offline']
    dest=HERE/f'ui-{tag}.json'
    if not dest.exists() and '--new' in sys.argv:
        with dest.open('x',encoding='utf-8') as f:json.dump(out,f,ensure_ascii=False,indent=2)
        for k,b in caps.items():(HERE/(tag+'-'+k+'.png')).write_bytes(b)
    else:
        old=json.loads(dest.read_text(encoding='utf-8'))
        for k in ['versionId','modules']:assert out[k]==old[k]
        for a,b in zip(result,old['cases']):
            for k in ('direct','clicked','focus'):assert a.get(k)==b.get(k),(k,a['n'])
            assert a.get('landing',{}).get('recipe')==b.get('landing',{}).get('recipe')
    print('landings',sum('landing' in x for x in result),'modules',len(served))
if __name__=='__main__':
    with chromium(handle) as (call,events):main(call,events)

