"""内部合成算例，仅模拟本组提议的简化规则。无网络、游戏引擎、外部代码或素材。"""
import hashlib, json, math
from pathlib import Path

recipes=json.loads(Path(__file__).with_name("recipes.json").read_text(encoding="utf-8"))
by_id={r['id']:r for r in recipes}
cases={}
def test(tag, result, ok):
    if tag not in by_id or not ok:
        raise ValueError((tag,result))
    cases[tag]=result

# 采用有效游戏时间，跳跃请求只有一次消费机会。
def eligible(age, window, spent=False):
    return not spent and 0<=age<window
windows=[eligible(94,95),eligible(95,95),eligible(114,115),eligible(115,115),eligible(0,95,True)]
test('edge-jump',windows,windows==[True,False,True,False,False])

def peak(held):
    v,g=520,1300
    t=min(held,v/g)
    return v*t-.5*g*t*t+(.48*(v-g*t))**2/(2*g)
heights=[round(peak(s),3) for s in [0.080,0.6]]
test('jump-cut',{'heightPx':heights},heights[0]<72<heights[1] and heights==[52.775,104.0])
coast=[round(6*.12/(2*k),3) for k in (1,.4)]
test('run-stop',{'tiles':coast},coast==[.36,.9])
slip=[round(math.exp(-k*.25),4) for k in (8,2.4)]
test('kart-slide',{'fraction':slip},.13<slip[0]<.14 and .54<slip[1]<.56)

def lose(v,seconds):
    return max(.30,v-.4*seconds) if v>.30 else v
road=[round(lose(v,.5),3) for v in (.8,.4,.2)]
test('shoulder',{'speedRatio':road},road==[.60,.30,.20])

def drive(reverse,steps):
    v=3
    for _ in range(steps):
        if v>0:
            v=max(0,v-(6 if reverse else 1.5)/60)
            if v<1e-8:v=0
        elif reverse: v-=.05
    return round(v,3)
speed=[drive(False,30),drive(True,30),drive(True,31)]
test('brake',{'tilesPerSecond':speed},speed==[2.25,0,-.05])
lag=14*math.exp(-1/.18)
test('pullback',{'remainingPercentAfter1s':round(lag,3)},lag<1)
def power(height,wet_ms):
    return 0 if height>3 else min(wet_ms/90,1)
wet=[power(4,90),power(2,45),power(1,90)]
test('wet-drive',{'powerRatio':wet},wet==[0,.5,1])
def advance(frame_units):
    # 1 秒 = 120 单位，1 个物理步 = 2 单位。
    bank=steps=0
    for n in frame_units:
        due,bank=divmod(bank+n,2)
        steps+=min(due,4)
    return steps
ticks=[advance([120//hz]*hz) for hz in (30,60,120)]+[advance([30]),advance([30,2])]
test('fixed-step',{'steps':ticks},ticks==[60,60,60,4,5])

# 只检验抽象房间连通，不代表实际碰撞栅格已可走。
def reach(links):
    visited={0}
    while True:
        new=visited|{v for a,b in links for u,v in ((a,b),(b,a)) if u in visited}
        if new==visited: return len(new)
        visited=new
tree=[(0,1),(1,2),(2,3),(3,4),(1,5)]
ring=tree+[(0,3)]
rooms=[reach(tree),reach(ring),reach(ring[:-2]+ring[-1:])]
test('loop-route',{'reachableRooms':rooms},rooms==[6,6,5])
cells=(26-2)*(18-2)
test('room-budget',{'inside':cells,'minimum':math.ceil(cells*.25)},cells==384 and cells*.25==96)

# 每毫秒一次采样，力度单位 1/10000，超限须连续，进度可跨分段。
def pluck(durations):
    force=good=bad=ms=0
    for i,duration in enumerate(durations):
        for _ in range(duration):
            ms+=1
            force=max(0,force+(8 if i%2==0 else -12))
            good+=int(4000<=force<=7500)
            bad=bad+1 if force>9500 else 0
            if bad>=250:return ['fail',ms]
            if good>=900:return ['success',ms]
    return ['waiting',ms]
harvest=[pluck([1500]),pluck([850,200,300,200])]
test('tension',harvest,harvest==[['fail',1437],['success',1399]])

class Bag:
    def __init__(self):
        self.held=set()
        self.picked=set()
        self.capacity=4
        self.balance=0
    def take(self,item):
        if len(self.held)>=self.capacity or item in self.picked:return False
        self.held.add(item)
        self.picked.add(item)
        return True
    def sell(self,items):
        sold=self.held.intersection(items)
        self.held-=sold
        self.balance+=3*len(sold)
    def upgrade(self):
        if self.balance<10 or self.capacity!=4:return False
        self.balance-=10
        self.capacity=7
        return True
bag=Bag()
pulses=[bag.take(i) for i in [1,2,3,4,5,4]]
test('collect',{'successFeedback':pulses},pulses==[True]*4+[False,False])
balances=[]
for _ in range(2):
    bag.sell([1,2,3,4])
    balances.append(bag.balance)
ok=bag.upgrade()
balances.append(bag.balance)
test('capacity',{'coins':balances,'capacity':bag.capacity},ok and balances==[12,12,2] and bag.capacity==7 and bag.take(5) and not bag.take(4))
def crop(turns,clicks):
    stage=dry=ripe=count=0
    for water in turns:
        if stage==2: ripe+=1
        elif water: stage+=1; dry=0
        else:dry+=1
        if dry>=2 or ripe>=2: return 'withered'
    for _ in range(clicks):
        if stage==2: count+=1; stage=-1
    return count
growth=[crop(seq,2) for seq in [[2],[1,1],[0,0],[1,1,1,1]]]
test('water',growth,growth==[0,1,'withered','withered'])
def juice(n,tool,slots):
    need=sum([1,1])
    made=min(int(n>=need and tool),slots)
    return [n-made*need,tool,made]
crafts=[juice(1,True,1),juice(2,False,1),juice(2,True,0),juice(2,True,1)]
test('process',crafts,crafts==[[1,True,0],[2,False,0],[2,True,0],[0,True,1]])
def money(local):
    stock=1
    due=None
    cash=0
    result=[]
    for turn in range(4):
        if turn==due:
            cash+=10
            due=None
        if stock and due is None:
            stock-=1
            if local:cash+=6
            else:due=turn+2
        result.append(cash)
    return result
cash=[money(True),money(False)]
test('freight-trip',{'noDebt':cash,'canPay5Now':[v[0]>=5 for v in cash]},cash==[[6]*4,[0,0,10,10]])
digest=hashlib.sha256(json.dumps(recipes,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
print(json.dumps({'scope':'仅建议规则的数学与状态算例，不执行上游或平台代码。','recipesCanonicalSha256':digest,'passed':len(cases),'checks':cases},ensure_ascii=False,indent=2))
