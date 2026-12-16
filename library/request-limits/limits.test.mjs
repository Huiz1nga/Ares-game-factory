import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {requestLimits} from './index.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const fixtures=f=>JSON.parse(read(f))
const keys=x=>x.map(v=>v.id).sort()
const ids=(text,config=null)=>keys(requestLimits(text,config))
const ask=(text,config=null)=>{
  const a=requestLimits(text,config)
  assert.deepEqual(a,requestLimits(text,config))
  for(const row of a){
    assert.deepEqual(Object.keys(row).sort(),['detail','id','label'])
    assert.match(row.id,/^[a-z-]+$/)
    assert.ok(row.label.length>0&&row.label.length<=12)
    assert.ok(row.detail.length>0&&row.detail.length<=46)
    assert.ok(!/已实现|已开启|全部支持/.test(row.detail))
  }
  assert.equal(new Set(keys(a)).size,a.length)
  return a
}
test('第一组正反例和全部必要判断在编写前固定',()=>{
  for(const line of read('locked.sha256').trim().split(/\r?\n/)){
    const [hash,file]=line.split('  ')
    assert.ok(['criteria.md','examples.json'].includes(file))
    assert.equal(createHash('sha256').update(read(file)).digest('hex'),hash)
  }
  const rows=fixtures('examples.json')
  const groups=new Set(rows.map(x=>x.group))
  assert.equal(rows.length,186)
  assert.equal(groups.size,15)
  for(const group of groups)if(group!=='mixed'){
    const sample=rows.filter(x=>x.group===group)
    assert.equal(sample.filter(x=>x.ids.length===0).length,6)
    assert.equal(sample.filter(x=>x.ids.includes(group)).length,6)
  }
})
for (const file of ['examples.json','challenge.json','boundaries.json']){
  test(file+' 每句按全部提示比较，缺项与多报都失败',()=>{
    const rows=fixtures(file)
    const failures=[]
    for(const row of rows){
      const actual=keys(ask(row.text))
      if(JSON.stringify(actual)!==JSON.stringify(row.ids))failures.push({...row,actual})
      const config=Object.freeze({engine:'quest',pattern:'switch',world:'ink',feel:'snap',difficulty:'easy',target:3,seed:47})
      assert.deepEqual(keys(ask(row.text,config)),actual)
      assert.deepEqual(keys(ask(row.text,{engine:'unknown'})),actual)
    }
    assert.deepEqual(failures,[])
  })
}
test('分工不能冒充真人联机，有网络时也不凭空加同屏',()=>{
  const verbs=['选人','安排站位','轮流休息','挑选路线','一起下矿','分组收割','合作采集','执行调度','一人看一个方向','同屏移动']
  const subjects=['虚拟角色','地图上的问路人','两名队员','三只小鸟','小队伙伴','机器人','NPC','同伴','AI队友','虚拟好友']
  for(const who of subjects)for(const v of verbs){
    const text='单机模式，我给'+who+'分派任务，'+v
    assert.deepEqual(ids(text),[],text)
  }
  for(const item of ['单人操作两个角色合作','选择三个英雄组队冒险','成员之间触发组合技','先给船员分工','本地草稿自动保存','离线 HTML 转给朋友','用普通手柄跳跃','同一局里扮演不同角色'])assert.deepEqual(ids(item),[],item)
  assert.deepEqual(ids('能否让朋友在另一台电脑上一起玩'),['online'])
  assert.deepEqual(ids('一人看地图，另一人负责跑道'),['together'])
  assert.deepEqual(ids('两个人共用一部手机，分别按不同按钮'),['local'])
  assert.deepEqual(ids('想和室友一起种菜，能同时在线'),['online'])
})
test('保护题名和引语，允许同一句的真实条件通过',()=>{
  const special='双人同屏·联网组队·Unity工程·语音播报·长期运营·VR头显·地图编辑器'
  for(const [open,close] of [['《','》'],['「','」'],['『','』'],['【','】'],['“','”'],['"','"']]){
    const source='我只想借'+open+special+close+'的动作节奏'
    assert.deepEqual(ids(source),[])
    assert.deepEqual(ids(source+'，我想给自己的角色配音'),['voice'])
  }
  assert.deepEqual(ids('想参考《有「联机」字眼的关卡编辑器》的界面'),[])
  assert.deepEqual(ids('把《没有写完的联网同局'),[])
  assert.deepEqual(ids('《上传自己的照片》里玩一个人闯关'),[])
  assert.deepEqual(ids('《看起来是同屏游戏》：导出 Ｕｎｉｔｙ 工程和ＶＲ模式'),['native','vr'])
})
test('对比短局能力和表达语境，按场景用不同中文说明',()=>{
  for(const [engine,text,detail] of [
    ['construct','我要开放世界',/海岛/],['expedition','要开放路网',/海湾/],
    ['expedition','两个人联机',/采集返航/],['quest','双人同屏',/伙伴/],
    ['idle','下线后继续生产',/本局运行/],['story','NPC跟我自由聊天',/分支/],
    ['drive','要语音报弯',/文字/],['pulse','上传自己的歌',/内置旋律/],
    ['settle','想自动存档',/布局/],['dispatch','和朋友一起收货',/信使/]
  ]){
    const a=ask(text,{engine})
    assert.equal(a.length,1,text)
    assert.match(a[0].detail,detail)
    assert.notEqual(a[0].detail,ask(text)[0].detail)
  }
})
test('不因空值、未知配置、不受信任的内容或重复诉求改写结果',()=>{
  for(const value of ['',undefined,{},['VR'],123,'  ',null])assert.deepEqual(requestLimits(value,null),[])
  const text='用语音指令开车，联机，同屏双人，支持联网，支持联机，联机，开麦'
  const out=ask(text,{engine:'drive'})
  assert.deepEqual(keys(out),['local','online','voice'])
  assert.equal(new Set(out.map(a=>a.detail)).size,3)
  out[0].detail='changed'
  const next=ask(text,{engine:'__proto__'})
  assert.notEqual(next[0].detail,'changed')
  assert.doesNotMatch(JSON.stringify(ask('<svg>私人文字</svg>要语音指令')),/svg|私人文字/)
})
test('跨日、离线增长、载体和连续活动分别说明',()=>{
  assert.deepEqual(ids('想给当前进度做云端存档'),['resume'])
  assert.deepEqual(ids('把应用关掉，过两天再开也有收益'),['offline-progress'])
  assert.deepEqual(ids('从上次草稿继续编辑'),[])
  assert.deepEqual(ids('每日签到，关掉网页明天还能接着玩，离线自动生产'),['live','offline-progress','resume'])
  assert.deepEqual(ids('打开Unity项目继续改，导出手机安装包'),['native'])
  assert.deepEqual(ids('离线试玩，手机里直接打开，导入配方，选队员'),[])
})

test('引擎交付、玩法内动态内容与美术偏好分开',()=>{
  for(const text of ['用UE5做','要用Unity做游戏','需要虚幻引擎5客户端','在 Unity 里做一款闯关游戏'])assert.deepEqual(ids(text),['native'])
  for(const text of ['想要Unity风格','用UE做美术参考','喜欢虚幻引擎的画面','仿照原生应用的按钮设计','做一个游戏中的打卡地标','我想增加AI对手','输入自己的名字','随机组合任务'])assert.deepEqual(ids(text),[])
  assert.deepEqual(ids('游戏里输入提示词自动生成故事'),['ai'])
  assert.deepEqual(ids('每局由AI自动编一个故事'),['ai'])
  assert.deepEqual(ids('在线匹配还有每日打卡奖励'),['live','online'])
  assert.deepEqual(ids('希望联机比赛有排行榜'),['online','social'])
  assert.deepEqual(ids('让家人能一起玩'),['together'])
  assert.deepEqual(ids('玩家之间互相通信'),['social'])
})
