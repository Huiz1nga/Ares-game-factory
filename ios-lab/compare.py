"""Compare callback timing for a matching scene. Never returns a user or visual verdict."""
import json, math, sys
from pathlib import Path
BASE = dict(engine='traverse',world='alpine',feel='flow',pattern='sweep',difficulty='normal',seed=171,target=5)
PAIR = (Path(__file__).resolve().parent/'Pocket/Media/PairID.txt').read_text().strip()
def require(value, why):
    if not value: raise ValueError(why)
def valid_number(x):
    return type(x) in (float, int) and math.isfinite(x)
def check(r, native):
    require(isinstance(r,dict) and r.get('format')=='zaochang.interval.v1','非本次帧间隔记录')
    require(r.get('platform')==('iOS' if native else 'web'),'路径标记与文件顺序不一致')
    require(r.get('event')==('MTKView.draw' if native else 'requestAnimationFrame'),'采样来源不符')
    require(r.get('path')==('metal' if native else 'gl'),'只比较 WebGL 和 Metal 对应画面')
    require(r.get('scene')=='clip-90' and r.get('pairID')==PAIR,'场景或绘制版本不同')
    require(r.get('mode')=='replay' and r.get('recipe')==BASE,'需要未改动的同局回放')
    require(r.get('stepHz')==r.get('callbackLimitHz')==60,'需要相同的逻辑和帧率上限')
    require(r.get('pixels') in ([960,540],[1440,810],[1920,1080]),'像素尺寸无效')
    require(r.get('humanEvidence') is False and r.get('performanceVerdict') is None, '文件含未经复核的结论')
    fields=['activeSeconds','sampleCount','meanCallbackHz','p50','p95','p99','over33ms','over50ms','simulationDiscardMs']
    for key in fields: require(valid_number(r.get(key)) and r[key]>=0,'字段异常 '+key)
    n=r['sampleCount']
    require(type(n) is int and 0<n<=120000 and r['activeSeconds']>0,'缺少采样')
    require(0<r['p50']<=r['p95']<=r['p99'],'帧间隔分位不一致')
    require(r['over50ms']<=r['over33ms']<=n,'超时帧计数异常')
    require(abs(n/r['activeSeconds']-r['meanCallbackHz'])<0.1,'样本长度与实际时间不符')
    for key in ('first','last'):
        t=r.get(key)
        require(isinstance(t,list) and len(t)==2 and all(type(v) is int and v>=0 for v in t) and t[1]<=568,'复演位置异常')
    ticks=(r['last'][0]-r['first'][0])*568+r['last'][1]-r['first'][1]
    expected=60*(r['activeSeconds']-r['simulationDiscardMs']/1000)
    require(ticks>=0 and abs(ticks-expected)<16,'时长与游戏推进步数不一致')
    if native:
        require(r.get('execution') in ('simulator','device'),'缺少设备类型')
        require(type(r.get('missingDrawable')) is int and r['missingDrawable']>=0,'缺少跳帧计数')
    return ticks
def compare(safari,wk,metal):
    records=[safari,wk,metal]
    steps=[check(r,i==2) for i,r in enumerate(records)]
    require(safari['pixels']==wk['pixels']==metal['pixels'],'三份绘制像素不同')
    require(safari!=wk,'Safari 与内嵌网页文件相同，请核对是否重复导入')
    issues=[]
    if metal['execution']!='device':issues.append('Metal 在模拟器上运行')
    if min(r['activeSeconds'] for r in records)<900:issues.append('有路径不足连续 15 分钟')
    if any(r['simulationDiscardMs']>r['activeSeconds']*10 for r in records):issues.append('有路径丢弃超过 1% 游戏时间')
    if metal['missingDrawable']>0:issues.append('Metal 有绘制目标不可用的帧')
    if len(set(str(r['first']) for r in records))!=1:issues.append('开始步数不同')
    if max(steps)-min(steps)>568:issues.append('实测推进相差超过一轮')
    if max(r['activeSeconds'] for r in records)-min(r['activeSeconds'] for r in records)>10:issues.append('三份时长偏差超过 10 秒')
    rows=[]
    for label,r,n in zip(['Safari（手工标注）','WKWebView（手工标注）','Metal'],records,steps):
        rows.append(dict(label=label,seconds=r['activeSeconds'],steps=n,p50_ms=r['p50'],p95_ms=r['p95'],p99_ms=r['p99'],
                         over33_percent=round(100*r['over33ms']/r['sampleCount'],2),discard_ms=r['simulationDiscardMs']))
    return {'scope':'同局绘制回调间隔，不能代表屏幕实际呈现时间', 'pixels':safari['pixels'], 'rows':rows,
            'excludedReasons':issues,'timingCandidate':not issues,'phoneVerdict':None,
            'pending':['人工核对同一台 iPhone 及 Safari / 内嵌容器文件来源','同帧盲看','GPU、内存、实际帧呈现与耗电','持续发热、操作延迟及是否保留网页路径']}
if __name__=='__main__':
    if len(sys.argv)!=4: sys.exit('用法  python3 compare.py Safari.json WK.json Metal.json')
    try:
        paths=[Path(p).resolve(strict=True) for p in sys.argv[1:]]
        require(len(set(paths))==3,'请分别选取三份不同记录')
        require(all(p.stat().st_size<=65536 for p in paths),'记录过大')
        print(json.dumps(compare(*[json.loads(p.read_text(encoding='utf8')) for p in paths]),ensure_ascii=False,indent=2))
    except (ValueError,OSError,TypeError,KeyError,ArithmeticError) as e: sys.exit('未纳入对比，'+str(e))
