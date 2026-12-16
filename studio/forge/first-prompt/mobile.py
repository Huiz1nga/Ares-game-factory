"""Isolated, offline text measurement. This does not test the integrated player."""
import importlib.util
import json
from pathlib import Path
import subprocess
import sys

sys.dont_write_bytecode = True

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
PUBLIC = ROOT / 'checks/phase6/first-decision/browser.py'
spec = importlib.util.spec_from_file_location('prompt_browser', PUBLIC)
browser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser)
# Keep the independent public test read-only, including temporary browser files.
browser.HERE = ROOT / '.local/first-prompt-review'
browser.HERE.mkdir(parents=True, exist_ok=True)

cases = subprocess.check_output(['node','--input-type=module','-e',"""
import {make, matrix, readPrompt} from './studio/forge/first-prompt/probe.mjs'
const items=new Map()
let n=0
for(const {c} of matrix()){
  const g=make(c),p=readPrompt(c,g)
  if(!p) throw Error('missing first prompt')
  n++
  const key=JSON.stringify(p)
  if(!items.has(key))items.set(key,[c,g.snapshot(),p])
}
process.stdout.write(JSON.stringify({n,items:[...items.values()]}))
"""], cwd=ROOT).decode('utf-8')
source = (HERE/'index.mjs').read_text(encoding='utf-8').replace('export function openingPrompt','function openingPrompt',1)

with browser.chromium() as (call, events):
    tid = call('Target.createTarget',{'url':'about:blank'})['targetId']
    sid = call('Target.attachToTarget',{'targetId':tid,'flatten':True})['sessionId']
    def cd(method, **params):
        return call(method, params, sid)
    def js(code):
        result = cd('Runtime.evaluate',expression=code,returnByValue=True)
        if 'exceptionDetails' in result:
            raise RuntimeError(str(result['exceptionDetails'])[:500])
        return result['result'].get('value')
    cd('Network.enable')
    cd('Network.emulateNetworkConditions',offline=True,latency=0,downloadThroughput=0,uploadThroughput=0)
    cd('Runtime.enable')
    cd('Page.enable')
    frame = cd('Page.getFrameTree')['frameTree']['frame']['id']
    cd('Page.setDocumentContent',frameId=frame,html="""<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;padding:0 24px;text-size-adjust:none}
section{font:14px/21px "Microsoft YaHei",sans-serif}
section div:first-child{font-size:16px;font-weight:700;line-height:24px}
</style><body></body></html>""")
    loaded = js('(()=>{'+source+'\nconst data='+cases+"""
      for(const [c,s,expected] of data.items){
        const prompt=openingPrompt(c,s)
        if(JSON.stringify(prompt)!==JSON.stringify(expected))throw Error('browser differs from node')
        const section=document.createElement('section')
        for(const line of Object.values(prompt)){
          const el=document.createElement('div')
          el.textContent=line
          section.append(el)
        }
        document.body.append(section)
      }
      return {starts:data.n,distinct:data.items.length,offline:!navigator.onLine}
    })()""")
    assert loaded['offline'] and loaded['starts']==5400, loaded
    devices = []
    for w,h in [(320,640),(352,760),(390,844)]:
        cd('Emulation.setDeviceMetricsOverride',width=w,height=h,deviceScaleFactor=1,mobile=True)
        cd('Emulation.setTouchEmulationEnabled',enabled=True,maxTouchPoints=5)
        info=js("""(()=>{
          const samples=[...document.querySelectorAll('section')]
          const lines=samples.flatMap(x=>[...x.children])
          const wrapped=lines.filter(x=>x.offsetHeight>parseFloat(getComputedStyle(x).lineHeight)).length
          const clipped=lines.filter(x=>x.scrollWidth>x.clientWidth).length
          return {width:innerWidth,content:lines[0].clientWidth,lines:lines.length,wrapped,clipped,
            tallest:Math.max(...samples.map(x=>x.offsetHeight)),wide:document.documentElement.scrollWidth>innerWidth}
        })()""")
        assert info['width']==w and info['content']==w-48, info
        assert not info['wide'] and not info['wrapped'] and not info['clipped'], info
        devices.append(info)
    unexpected=[e for e in events if e['method']=='Runtime.exceptionThrown' or
                (e['method']=='Network.requestWillBeSent' and e['params']['request']['url'].startswith('http'))]
    assert not unexpected, str(unexpected)[:500]
    report={**loaded,'browser':js('navigator.userAgent'),'devices':devices,'externalRequests':0,'errors':0}
    print(json.dumps(report,ensure_ascii=False))
    if '--record' in sys.argv:
        with (HERE/'mobile.json').open('x',encoding='utf-8') as file:
            json.dump(report,file,ensure_ascii=False,indent=2)
            file.write('\n')
