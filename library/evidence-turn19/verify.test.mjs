import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extract} from './extract.mjs'
import {transfer} from './transfer.mjs'
import {candidates} from './index.mjs'
import {verify,collect} from './build.mjs'
import {valid,identify,digest} from './corpus.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {compare} from './replay.mjs'
import {records} from '../live-catalog.mjs'
import {linkedActions} from '../decision-links18/index.mjs'

const yes=[["cross","比对证词与物证，排除不符的嫌疑人。"],
  ["cross","核对档案和记录之间的矛盾，找出错误的证词。"],
  ["cross","你可以逐项对照不同的文件，判断签名是否真实。"],
  ["cross","查验护照，在屏幕上核对个人照片。"],
  ["eliminate","玩家问出问题，排除不可能的人选。"],
  ["eliminate","依据对方的回答逐个排除不符的选项。"],
  ["conflict","找出证词之间的矛盾，锁定真正的凶手。"],
  ["conflict","你要识别证人的说法，推断其身份。"],
  ["field","勘查案发现场，核对指纹，得出结论。"],
  ["interview","问询目击者，利用得到的线索来判断下一步方向。"],
  ["interview","向村民打听情况，结合回答确定去向。"],
  ["interview","玩家盘问嫌疑人，根据证言确认身份。"],
  ["interview","审问当事人、分析口供、作出判决。"],
  ["combine","从对话中提取信息，再指出他的谎言。"],
  ["combine","结合与居民交谈收集的线索和现场记录，推断结果。"],
  ["fit","依据伙伴的特长合理分配任务。"],
  ["fit","根据工人的专长，安排合适的岗位。"],
  ["fit","根据专长给队员分配任务。"],
  ["duty","安排工人去采集矿石，再加工矿物。"],
  ["duty","派遣小队去调查，随后安排另一队成员搭建营地。"],
  ["duty","给职员分配任务：制作、包装、运输。"],
  ["area","你可以派遣队员到不同现场调查。"],
  ["area","安排队员分头调查不同地点，寻找线索。"],
  ["area","将不同任务指派给队友，分别负责各个地点。"],
  ["area","你要派遣队伍分别调查不同地点。"],
  ["divide","派遣队员负责问话，让另一人搜查现场。"],
  ["fit","把问话交给擅长沟通的队友。"],
  ["fit","安排擅长搜查的队员负责勘查。"],
  ["duty","农场活动可分工——一人负责田地，另一人管理生产。"],
  ["interview","询问证人。根据获得的证言发现矛盾。"],
  ["interview","向居民打听线索，仔细收集证据。根据收集的证据查明犯人。"],
  ["fit","招聘员工，考察专长，将合适的人放在合适的岗位。"],
  ["cross","从多条线索中找出矛盾。"],
  ["cross","确认线索、比对记录、锁定嫌疑人。"]]
const no=["这是一部有侦探、同伴和剧情的解谜游戏。",
  "和队友一同出发探索吧。",
  "询问村民获得线索。",
  "调查现场，搜集证据，揭开真相。",
  "问话和破案属于不同章节。",
  "玩家询问目击者，随后解开谜题。",
  "你询问目击者，证据会由同伴收集并找出凶手。",
  "这是系统的职责：核对不同的资料，判断信息是否真实。",
  "没有必要比较线索，剧情会自动告诉你答案。",
  "比对手跑得快，找出自己的缺点。",
  "阅读过去的记录，不需要指出证词之间的矛盾，找出真凶。",
  "不能比对证词和物证来排除嫌疑人。",
  "如果未来版本开放，玩家可以比对档案和名单找出矛盾。",
  "你可以查看预告片：比对证词与物证，排除不符的嫌疑人。",
  "主角被派到不同区域调查。",
  "作为被指派的调查员，你会与同伴同行。",
  "上级命令你前往现场调查。",
  "派遣队伍探索远方。",
  "自动派遣英雄到不同现场处理。",
  "系统会根据伙伴的特长分配工作。",
  "不是玩家，而是队友根据伙伴的特长分配任务。",
  "你可以观看队长根据队员的能力安排工作。",
  "敌人会询问证人，根据口供查明身份。",
  "敌人盘问目击者得到线索，并判断去向。",
  "选择一名你喜欢的伙伴，与他一起冒险。",
  "收集队员，解锁所有职业和技能。",
  "根据队员的特长选择合适的装备。",
  "根据你的职业调整技能。",
  "选择角色后可自行分配属性点。",
  "招募员工，经营商店。",
  "军队、工人、成员、伙伴、任务、分工。",
  "四位队友各司其职。",
  "你和朋友一起联机合作并分工协作。",
  "船员被派去调查。",
  "把能量分配给船员。",
  "根据守卫的职业特长安排工作的是系统。",
  "安排工人采集木材，你则前往加工厂见朋友。",
  "向证人询问线索，敌人却凭借证词锁定身份。",
  "对照不同记录，判断是否更新了游戏。",
  "这里展示“比对证词和记录，找出矛盾”的宣传视频。",
  "前作允许你按专长给队员分派任务，续作中已取消。",
  "安排工人采集资源，不能加工。",
  "选择游戏难度，派遣队员调查。",
  "动画里，队长会决定每个人去哪里。",
  "一键分配工作，所有岗位由机器人自动完成。",
  "询问证人，收集证据。随后推断出身份。",
  "你可以在聊天室询问证人，分析证词做出判决。",
  "试玩版还没加入根据船员能力分配任务的功能。",
  "我们希望玩家可以依据队员特长指派工作。",
  "新闻报道里，侦探询问证人并根据线索判断身份。",
  "他们派遣队员到各个地点调查。",
  "执行电脑指令，观察系统分配任务：制作、包装。",
  "这只是教学影片：向居民询问取得线索，判断方向。",
  "对照多份文件，判断是否达到版本要求。",
  "核对不同档案，判断身份属于历史任务，当前版本已移除。",
  "根据队员的特长安排工作是NPC的职责。",
  "能否根据队友的特点分配工作？",
  "你是证人，其他人询问证人，分析口供作出判决。",
  "玩家询问嫌疑人，从线索中找到正确的方向属于我的愿望。",
  "只有被派遣到不同现场处理任务的英雄才能获得经验。",
  "通过问询得到消息不会改变目标，你可以自行选择任务。",
  "你只负责记账。村民分配任务：加工、装箱。",
  "我负责原画。系统安排工人采集并加工。",
  "后续计划：询问证人。根据获得的证言发现矛盾。",
  "依据伙伴的特长分配任务，但此功能未开放。",
  "询问证人、阅读资料、决定晚餐。",
  "你可以派遣队伍调查一个地点。",
  "写作教程：队长根据同伴的特长分配任务。",
  "收集线索、询问证人。地图由系统自动更新。",
  "居民询问证人，分析口供并作出判决。",
  "这是我的愿望：调查现场，核对证据，得出结论。",
  "你可以观看下列操作：\n比对证词和物证，排除不符的人选。",
  "后续版本将开放：\n比对证词和记录，找出矛盾。",
  "被派遣的任务是安排队员分别调查各个地方。",
  "你扮演警长，搭档会盘问证人，然后按照线索确认身份。",
  "按特长给队员分配工作。不是玩家操作，是系统自动完成。",
  "你的助手会选择询问方式，审问证人并根据口供查明身份。",
  "敌人负责侦察，玩家则被派往现场。",
  "我方的NPC审问嫌疑犯，形成推理，指出犯人。",
  "故事里，侦探审问嫌疑犯，形成推理，指出犯人。",
  "我们将计划加入以下功能：安排成员分别检查不同地点。",
  "广播中传来一句话：根据队友的能力安排工作。",
  "分配任务：制作、包装。之后人物自动完成，不需要你插手。",
  "在教程里有人示范询问证人，根据证言确认身份。",
  "假如能安排员工采集材料再制作物品就好了。",
  "是否应该根据队员特长分配工作？",
  "活动问卷：按照伙伴的特长分配工作。",
  "职业本身不允许按能力给他分配任务。",
  "过场回忆：在多条线索中找出矛盾。",
  "她擅长分析，故由她按伙伴的能力安排任务。",
  "今天的新闻称，调查员根据船员的能力分配任务。",
  "你将分配工作给队友。实际无法亲自选择同伴。",
  "AI自行安排合适的人员，挑选擅长审问的伙伴去询问。",
  "你负责查看结果，其他角色根据队友的特点分配任务。",
  "这是剧本中一段台词：检查现场，核对证据后得出结论。",
  "别再询问证人，分析证词做出判决！",
  "你的职责是给NPC发工资，NPC自己负责根据员工的特点分配工作。"]
test('动作次序和对象缺一不可，全部借用范围受默认菜单限制',()=>{
  assert.equal(yes.length,34)
  for(const [relation,sentence] of yes){
    const input='🌔。'+sentence
    const a=extract(input)
    assert.equal(a[0]?.type,relation,sentence)
    assert.deepEqual(a,extract(input))
    const h=a[0],q=transfer(h.type)
    assert.ok(h.at>=3&&h.size>0&&h.words.length>=3)
    assert.ok(h.words.every(w=>input.slice(h.at,h.at+h.size).includes(w)))
    assert.ok(games[q.engine].variants[q.pattern]&&q.cue&&q.operation&&q.limit)
  }
})
test('拒绝背景、自动完成、否定、换主语、台词、旁观、多人陪同与泛标签',()=>{
  assert.equal(no.length,97)
  for(const text of no)assert.deepEqual(extract(text),[],text)
  for(const x of [null,undefined,{},[],1,true,'','。'.repeat(400001)])assert.deepEqual(extract(x),[])
})
test('同一操作不叠加，多种决策分别保留，不跨摘要与描述连句',()=>{
  const a='问出问题，排除不符的卡牌。'
  const b='核对证据和笔录，锁定嫌疑人。'
  const c='审问证人，分析线索，做出判决。'
  const d='根据成员的天赋分派任务。'
  const results=extract(a+a+b+c+c+d)
  const keys=results.map(h=>transfer(h.type).key).sort()
  assert.deepEqual(keys,['deduce.switch','quest.switch','story.switch'])
  assert.deepEqual(extract('你负责询问证人。\n根据得到的证言找出漏洞。'),[])
  assert.deepEqual(extract('审问嫌疑人，根据口供\n判断身份。'),[])
  assert.deepEqual(extract('根据证人回答猜测结论。你有一个工坊。'),[])
})
test('原始身份、语种、编号和摘要变化时弃权，英文只能确认同一产品的名称',()=>{
  function make(id,name,lang,summary='测试摘要',description='测试正文'){
    return {id,name,lang,summary,description,digest:digest([name,summary,description].join('\n'))}
  }
  const record={title:'测试条目',en:'Product Z',aliases:['测试别名'],steamId:101}
  const english=make(101,'Product Z','english')
  const zh=make(101,'另一个语言标题','schinese')
  assert.equal(identify(record,make(101,'测试别名','schinese')),'schinese')
  assert.equal(identify(record,zh,english),'same-app-english')
  for(const other of [null,make(102,'Product Z','english'),make(101,'Wrong','english'),{...english,digest:'0'.repeat(64)}]){
    assert.equal(identify(record,zh,other),null)
  }
  for(const patch of [{lang:'english'},{digest:'a'.repeat(64)},{id:99},{name:'新名称'},{description:'修改'},{summary:'偏移'}]){
    assert.equal(valid({...zh,...patch},101,'schinese'),false)
    assert.equal(identify(record,{...zh,...patch},english),null)
  }
})
test('全量离线重建，短词逐个定位，接口形状、规则唯一和档案失配保护',()=>{
  const build=collect()
  verify(build)
  const schema=Object.keys(records.flatMap(linkedActions)[0]).sort()
  const allRules=new Set()
  let count=0
  for(const {record:r,hits,text,digest:sourceHash} of build.captured){
    const ref=candidates(r)
    assert.equal(ref.length,hits.length)
    for(const v of ref){
      count++
      assert.deepEqual(Object.keys(v).sort(),schema)
      assert.ok(v.rule.startsWith('zh.compare.')&&!allRules.has(v.rule))
      allRules.add(v.rule)
      assert.equal(v.extractor,'localized')
      assert.ok(!('proof' in v)&&!('look' in v)&&!('feel' in v))
      assert.equal(v.store.digest,sourceHash)
      assert.equal(v.store.locale,'schinese')
      const [{code,at,size}]=v.store.evidence
      assert.equal(code,v.rule)
      assert.ok(v.witness.words.every(word=>text.slice(at,at+size).includes(word)))
    }
    for(const patch of [{id:'另一个记录'},{title:'更名'},{en:'改名'},{url:'https://invalid.invalid/'},{steamId:r.steamId+1},{summary:'变化'},{play:['不同']},{aliases:['另一个别名']}]){
      assert.deepEqual(candidates({...r,...patch}),[])
    }
    ref[0].witness.words.push('变异')
    ref[0].store.evidence[0].at=-1
    assert.ok(!candidates(r)[0].witness.words.includes('变异'))
    assert.ok(candidates(r)[0].store.evidence[0].at>=0)
  }
  assert.equal(count,build.stats.relations)
  assert.ok(count>0)
  for(const x of [null,undefined,1,'',{},[],{steamId:12}])assert.deepEqual(candidates(x),[])
})
test('五类生产操作均有双路输入、真实状态差异和重置复现',()=>{ compare() })
