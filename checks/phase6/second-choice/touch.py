"""Run the real public pairing dialog offline. CDP fulfills every resource from an allowlist.
No port or listener. No remote service, profile or real user draft."""
from browser import chromium, HERE
from pathlib import Path
import hashlib, base64, time, json, re
ROOT = HERE.parents[2]
DOMAIN='https://forge-preview.invalid/'
BASE='studio/forge/'
def read(name):return (ROOT/name).read_text(encoding='utf-8')
page=read(BASE+'index.html')
dialog=page[page.index('<dialog id="pairing"'):].split('</dialog>')[0]+'</dialog>'
html=page.split('<script type="module"')[0]+'''<link rel="icon" href="data:,"></head><body>'''+dialog+'''
<script type="module">
import {openArrangement} from './arrange-ui.mjs'
import {wrapGoal} from '../../production/goals/index.mjs'
import {decorate} from './finish.mjs'
const dlg=document.querySelector('#pairing')
window.openTest=(ids)=>{
  window.adopted=[]
  openArrangement(dlg,{base:null,initial:ids,cover:()=>'',loadCovers(){},
    async paint(canvas,config,valid){
      const {createScene}=await import('../../production/forge/'+config.engine+'/index.mjs')
      if(!valid())return
      const create=decorate(wrapGoal(createScene)),scene=create(config)
      scene.draw(canvas.getContext('2d'))
      canvas.hidden=false
      return create
    },
    commit(p,msg){adopted.push({ids:p.ids,config:p.config,msg})}
  })
}
</script></body></html>'''
served={}; denied=[]
def handler(p):
    url=p['request']['url']
    path=url.removeprefix(DOMAIN)
    good=path!=url and p['request']['method']=='GET'
    if good and path==BASE+'probe.html':buf=html.encode();typ='text/html'
    elif good and re.fullmatch(r'(studio/forge|production/(goals|forge)|fusion|library|studio)/[a-zA-Z0-9_./-]+\.(?:mjs|css)',path) and '..' not in path and not re.search('benchmark|audit|vault|private|scratch|checks',path,re.I) and (ROOT/path).is_file():
        buf=(ROOT/path).read_bytes()
        typ='text/javascript' if path.endswith('.mjs') else 'text/css'
    else:
        denied.append(path)
        return dict(requestId=p['requestId'],responseCode=403,body='')
    served[path]=hashlib.sha256(buf).hexdigest()
    return dict(requestId=p['requestId'],responseCode=200,responseHeaders=[dict(name='Content-Type',value=typ+'; charset=utf-8')],body=base64.b64encode(buf).decode())
def run(call,events):
    tab=call('Target.createTarget',{'url':'about:blank'})['targetId']
    sid=call('Target.attachToTarget',{'targetId':tab,'flatten':True})['sessionId']
    def cd(method,**kwargs):return call(method,kwargs,sid)
    cd('Network.enable')
    cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
    cd('Fetch.enable',patterns=[{'urlPattern':'*'}])
    cd('Runtime.enable')
    cd('Emulation.setDeviceMetricsOverride',width=390,height=844,deviceScaleFactor=1,mobile=True)
    cd('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=5)
    cd('Page.navigate',url=DOMAIN+BASE+'probe.html')
    def js(code):
        x=cd('Runtime.evaluate',expression=code,returnByValue=True)
        if 'exceptionDetails' in x:raise RuntimeError(str(x['exceptionDetails'])[:530])
        return x['result'].get('value')
    def wait(test):
        for _ in range(130):
            if js(test):return
            time.sleep(.055)
        raise RuntimeError([test,denied,len(served),js('document.body?.innerText?.slice(0,150)'),[str(e)[:250] for e in events if e['method']=='Runtime.exceptionThrown']])
    def tap(selector):
        x,y,hit=js('(()=>{const b=document.querySelector('+json.dumps(selector)+'),r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return [x,y,b.contains(document.elementFromPoint(x,y))]})()')
        assert hit,(selector,x,y)
        cd('Input.dispatchTouchEvent',type='touchStart',touchPoints=[{'x':x,'y':y}])
        cd('Input.dispatchTouchEvent',type='touchEnd',touchPoints=[])
        time.sleep(.15)
    def cap(name):
        (HERE/(name+'.png')).write_bytes(base64.b64decode(cd('Page.captureScreenshot',format='png')['data']))
    wait('typeof openTest==="function"')
    data=json.loads((HERE/'evidence.json').read_text(encoding='utf-8'))
    clips=[]
    scene='document.querySelector("#mix-scene canvas:not([hidden])")'
    pixels={}
    def head():
        wait('!!'+scene)
        out=js('''(()=>{const q=s=>document.querySelector(s), c=q('#mix-scene canvas'),b=q('#mix-route')
          return {order:q('#mix-preview').dataset.order.split('').map(i=>'ABC'[i]).join(''),result:q('#mix-result').innerText,
            route:b.hidden?'':b.innerText.replaceAll('\\n',' '),map:b.title,prompt:q('#mix-decision b').innerText,roles:[...document.querySelectorAll('#mix-roles section')].map(e=>e.innerText),
            state:(()=>{const data=c.getContext('2d').getImageData(0,0,960,540).data;let s='';for(let i=0;i<data.length;i+=8192)s+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(s)})(),overflow:q('.mix-body').scrollWidth-q('.mix-body').clientWidth,
            history:adopted.length}
        })()''')
        buf=base64.b64decode(out.pop('state'))
        out['canvas']=hashlib.sha256(buf).hexdigest()
        pixels[out['canvas']]=buf
        assert not out['history']
        return out
    for n in [4,8,11,13,16,20,29,38,40,41]:
        item=data['rows'][n-1]
        js('openTest('+json.dumps(item['ids'])+')')
        wait('!!'+scene)
        for _ in range(item['beforeIndex']):tap('#mix-next')
        before=head()
        assert before['order']==item['from']
        if n in [4,16,41]:cap('case-'+str(n)+'-before')
        result={'num':n,'before':before}
        tap('#mix-route')
        if item['viaEditor']:
            wait('!!document.querySelector("#mix-fit canvas:not([hidden])")')
            panel=js('''(()=>{const q=s=>document.querySelector(s)
                return {note:q('.fit-header small').textContent, selected:q('.fit-choice[aria-pressed=true]').dataset.featureKey,
                  current:q('.fit-choice').dataset.featureKey,actions:q('.fit-caption').innerText,playing:!q('.fit-play').hidden,
                  hint:q('.fit-reason').innerText,overflow:q('#mix-fit').scrollWidth-q('#mix-fit').clientWidth,history:adopted.length}})()''')
            assert not panel['history'] and panel['selected']==item['b']['key'] and panel['current']==item['editorDefault']
            result['editor']=panel
            if n in [8,16,38]:cap('case-'+str(n)+'-editor')
            tap('.fit-cancel')
            back=head()
            assert all(back[k]==before[k] for k in before if k!='canvas')
            result['backPreserved']=True
            tap('#mix-route')
            wait('!!document.querySelector("#mix-fit canvas:not([hidden])")')
            tap('#fit-actions .primary')
        after=head()
        assert after['order']==item['to']
        if item['identical']:
            a=pixels[before['canvas']];b=pixels[after['canvas']]
            diffs=[abs(x-y) for x,y in zip(a,b) if x!=y]
            result['pixels']=dict(changedChannels=len(diffs),over32=sum(z>=32 for z in diffs),maxDiff=max(diffs,default=0))
        if n in [4,16,41]:cap('case-'+str(n)+'-after')
        result['after']=after
        tap('#mix-adopt')
        adopted=js('adopted')
        assert len(adopted)==1 and adopted[0]['ids']==item['b']['ids'] and adopted[0]['config']==item['b']['config']
        result['adopted']=adopted[0]['msg']
        clips.append(result)
        print(n,result.get('pixels',{}),before['route'],before['canvas']==after['canvas'],result.get('editor',{}).get('note',''),flush=True)
    errors=[e for e in events if e['method']=='Runtime.exceptionThrown']
    assert not errors and not denied,(errors,denied)
    result=dict(ua=js('navigator.userAgent'),viewport=[390,844],offline=js('!navigator.onLine'),served=len(served),errors=len(errors),denied=denied,uiHash=served[BASE+'arrange-ui.mjs'],cases=clips)
    assert result['offline']
    (HERE/'touch.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
if __name__=='__main__':
    with chromium(handler) as (call,events):run(call,events)

