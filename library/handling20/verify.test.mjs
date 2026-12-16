import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extract} from './extract.mjs'
import {valid,verifySources,sha,select} from './corpus.mjs'
import {collect,verify,locate} from './build.mjs'
import {candidates,comparisonFor,witnessFor} from './index.mjs'
import {contrast} from './probe.mjs'
import {contract} from './contract.mjs'
import {verifyTrials} from './replay.mjs'
import {records} from '../live-catalog.mjs'

const yes=[["follow","Training scenarios cover tracking, flicking, target switching."],
  ["follow","Keep your pointer centered on the moving target."],
  ["follow","Follow a moving object with the cursor."],
  ["follow","持续移动光标对准移动中的目标。"],
  ["follow","不断调整取景框，让它跟随飞行的物体。"],
  ["reverse","你可以控制角色前后移动。一直朝同一方向滚动会加速，容易失去平衡。"],
  ["reverse","Move left and right on a cylinder. Keep moving in the same direction to gain speed but risk losing balance."],
  ["rudder","Turn early to account for inertia."],
  ["rudder","Release the steering wheel and it keeps turning."],
  ["rudder","松开方向盘后仍会转弯。"],
  ["rudder","加速需要时间，转弯必须预判。"],
  ["gentle","A tight turn can spill your cargo."],
  ["gentle","急转弯可能甩得行李飞出去。"],
  ["gentle","Turn too hard and passengers go flying."],
  ["balance","Keep your balance on a spinning beam."],
  ["balance","在滚动的圆木上保持平衡。"],
  ["balance","保持担架的平衡，乘员坠落就得折返。"],
  ["balance","在独轮车上保持平衡的同时还要接住球。"],
  ["edge","Roll across platforms and slopes without falling off."],
  ["direct","The character moves in the direction of the left stick."],
  ["direct","Push the analog stick to move in that direction."],
  ["direct","推动摇杆朝指定方向移动。"],
  ["cursor","Use WASD to move and aim precisely with the mouse."],
  ["cursor","使用方向键移动，并用鼠标精细瞄准。"],
  ["cursor","Instead of clicking to move your character, you use WASD for movement and manual aiming with the mouse."],
  ["cursor","不再点地操作来移动角色，而是通过键盘移动，并用光标精确定位。"],
  ["height","按住跳跃键的时间越久就跳得越高。"],
  ["height","The longer you hold the jump button, the higher you jump."],
  ["height","提前松开跳跃键可以降低跳跃高度。"],
  ["lift","Hold to charge, release to throw."],
  ["lift","长按蓄力再松手投出。"],
  ["redirect","在空中还可以修正自己的方向。"],
  ["redirect","Adjust your trajectory while airborne."]]
const no=["快速动作体验，节奏紧凑，探索城市。",
  "摄影爱好者，精确瞄准。",
  "精准控制，流畅手感。",
  "按住恢复默认设置。",
  "开车过弯。",
  "松开手中的包袱。",
  "使用方向键移动，支持手柄。",
  "适应性扳机，逐渐增大的阻力。",
  "操作简单，按下技能键可以蓄力。",
  "角色可以跳跃和悬停。",
  "保持经济稳定。",
  "追踪任务进度并切换目标。",
  "射击游戏，射击速度快。",
  "重型机械在地面上打滑。",
  "货物有重量，汽车能转向。",
  "等待货车停稳。",
  "高精度移动，带有物理模拟。",
  "在这里可以管理团队，训练项目只列出士气和专注。",
  "全程自动锁定移动目标。",
  "轻松开启新生活。",
  "他习惯性地打开电视。",
  "玩家维持经济与发展间的平衡。",
  "让科技研发与生产成本之间保持平衡。",
  "悬空时调整相机方向。",
  "播放驾驶视频，模拟方向盘。",
  "平衡了职业的移动能力。",
  "你不能持续移动光标对准移动中的目标。",
  "NPC会持续移动光标对准移动中的目标。",
  "对手会持续移动光标对准移动中的目标。",
  "队友会提前松开跳跃键降低跳跃高度。",
  "敌人会在空中调整方向。",
  "宣传片中的角色在空中调整方向。",
  "仅供展示，按住跳跃键越久跳得越高。",
  "按住跳跃键越久跳得越高。该功能已取消。",
  "不用在空中改变方向。",
  "长按蓄力，松手取消。",
  "长按蓄力，松手投出后立即取消。",
  "长按蓄力，松手投出。实际由系统完成。",
  "使用鼠标选择，滚轮控制地图缩放。",
  "无需在旋转的杆上保持平衡。",
  "在旋转的杆上保持平衡？",
  "剧情中你在滚动的原木上保持平衡。",
  "敌人能力：\n在滚动的原木上保持平衡。",
  "驾驶员训练视频中松开方向盘后仍会转弯。",
  "你不能松开方向盘后仍会转弯。",
  "该功能未开放：\n按住跳跃键时间越长就跳得越高。",
  "汽车估价与急转弯无关。",
  "预告片中急转弯导致货物掉落。",
  "你能够控制角色前后移动。\n一直朝同一方向滚动会加速，容易失去平衡。",
  "你可以控制角色前后移动。其他玩家一直朝同一方向滚动会加速，容易失去平衡。",
  "推荐使用键盘移动，鼠标用来旋转相机。",
  "物理控制模拟，松开扳机后自动转向。",
  "不要在移动时调整角度。",
  "如何掌握方向盘的转向力度？",
  "人物移动，敌人会一直追踪你的脚步。",
  "空中调整方向是未来版本计划加入的功能。",
  "站在旋转的杆上保持平衡只是演示。",
  "如果以后能在空中改变方向就好了。",
  "有人说在空中改变方向是可能的。",
  "NPC 会在空中改变方向。",
  "故事里在空中改变方向。",
  "开发者考虑让玩家在空中调整方向。",
  "在空中调整方向的操作现在未实现。",
  "按住方向键持续前进，在这里你将有很多探索时间。",
  "Fast-paced action, smooth controls.",
  "A world of momentum and inertia.",
  "Tap to attack, move with a joystick.",
  "An immersive hands-on simulation.",
  "Tap to take a selfie.",
  "Balance the economy while moving forward.",
  "Track the market with a cursor.",
  "Hold the key to your future.",
  "Hold to charge and automatically release to serve.",
  "Release to cancel.",
  "Hold to charge.\nThen release to throw.",
  "Press the button to undo.",
  "A tight turn in the story.",
  "The lights follow a moving target.",
  "Control your ship.",
  "Tracking progress and switching tasks.",
  "AI training tasks cover tracking, flicking, target switching.",
  "The AI will keep your pointer on the moving target.",
  "The system can keep the cursor on a moving target.",
  "A trailer shows how to keep your cursor on the moving target.",
  "You cannot keep the cursor on a moving target.",
  "Never keep your cursor on a moving target.",
  "The camera will follow a moving object with the mouse.",
  "No need to keep your cursor over a moving marker.",
  "You can keep your mouse still while the cursor automatically follows.",
  "You can keep the cursor on the moving target. This feature was removed.",
  "Keep your cursor over a moving target?",
  "A passive mode will automatically keep the cursor over a moving target.",
  "Track a moving goal with your equipment.",
  "Tilt the stick to zoom.",
  "Watch your teammates keep their balance on moving platforms.",
  "NPCs can keep your balance on moving platforms.",
  "Move in any direction.",
  "Never hold to charge and release to throw.",
  "Do not use WASD for movement and precise aiming with a mouse.",
  "Use the stick to move a camera.",
  "AI adjusts its own direction in the air.",
  "Opponents may adjust direction while airborne.",
  "You cannot change direction while airborne.",
  "Adjust your camera direction in the air.",
  "Adjust your direction mid-air. This feature was removed.",
  "Not available:\n- Adjust your direction mid-air.",
  "Incoming update: adjust your trajectory while airborne.",
  "A sharp turn can drop your cargo in the trailer.",
  "The camera automatically adjusts its trajectory in mid-air.",
  "No jumping.",
  "The jump button is remappable.",
  "You cannot hold the jump button longer to jump higher.",
  "Follow the moving target using your cursor to unlock the achievement.",
  "You can look at a tooltip: “hold to charge and release to jump”.",
  "NPCs:\n* Hold to charge and release to throw.",
  "Hold to charge then release to jump is a planned feature.",
  "Support for controllers and motion input.",
  "Want a new game where you hold to charge and release to throw?",
  "Your allies will turn early to compensate for inertia.",
  "Your rivals can push the analog stick to move in that direction.",
  "A hero in the cutscene will adjust trajectory while airborne.",
  "The enemy can turn early to compensate for inertia.",
  "You may never need to balance on a beam.",
  "Turn too hard on your friends and people go flying.",
  "Choose one sharp turn and cargo flies in a cinematic.",
  "Slide a block on the ice.",
  "Press the thumbstick to center the view.",
  "Tap and hold to switch targets.",
  "The ship steers automatically."]
const lang=s=>/\p{Script=Han}/u.test(s)?'schinese':'english'

test('自造规则回归，动作对象和控制关系同段共现，含双语及更正输入',()=>{
  assert.equal(yes.length,33)
  for(const [type,text] of yes){
    const h=extract(text,lang(text))
    assert.deepEqual(h.map(x=>x.type),[type],text)
    assert.ok(locate({source:{text},hit:h[0]}))
  }
})
test('自造反例，否定、代操、剧情、广告、别人的动作、反事实及相近词',()=>{
  assert.equal(no.length,129)
  for(const text of no)assert.deepEqual(extract(text,lang(text)),[],text)
})
test('保留 UTF-16 起点和大小写，不能跨摘要与正文，也不跨语言拼接',()=>{
  const en='Keep your CURSOR on the moving target.'
  const zh='持续移动光标对准移动中的目标。'
  const prefix='🎮。\n'
  const [raw]=extract(en,'english')
  const [h]=extract(prefix+en,'english')
  assert.equal(h.at,raw.at+prefix.length)
  assert.ok(h.words.includes('CURSOR'))
  assert.deepEqual(extract(en.replace('on the','on\nthe'),'english'),[])
  assert.deepEqual(extract(zh,'english'),[])
  assert.deepEqual(extract(en,'en'),[])
  assert.deepEqual(extract(null,'english'),[])
  for(const fault of [{at:-1},{size:400},{words:raw.words.toReversed()},{words:raw.words.map(x=>x.toLowerCase())}]){
    assert.throws(()=>locate({source:{text:en},hit:{...raw,...fault}}))
  }
  const take=(s,t)=>select([{text:s,locale:'english'},{text:t,locale:'schinese'}])
  assert.equal(take(en,zh).selected.source.locale,'schinese')
  assert.equal(take('Keep your pointer on the','移动中的目标').selected,null)
  assert.equal(take('You cannot keep your cursor on the moving target.',zh).selected,null)
  assert.equal(take('Hold to charge, release to throw.','推动摇杆朝指定方向移动。').conflict,true)
  assert.equal(take(en,'加速要时间，转向要预判。').conflict,true)
})
test('编号、名称、语言、URL 和原文哈希一处有错就不绑定',()=>{
  const r={steamId:101,title:'Demo item',en:'Demo item',aliases:['样本'],url:'https://store.steampowered.com/app/101/'}
  const make=(name,lang,description)=>({id:101,name,lang,summary:'demo',description,digest:sha([name,'demo',description].join('\n'))})
  const good=make('Demo item','english','Keep your cursor on the moving target.')
  const cn=make('样本','schinese','持续移动光标对准移动中的目标。')
  assert.ok(valid(good,101,'english'))
  for(const fault of [{id:200},{lang:'schinese'},{name:'Another'},{summary:''},{description:'corrupt'},{digest:'0'.repeat(64)}]){
    assert.deepEqual(verifySources(r,{...good,...fault},null),[])
  }
  assert.deepEqual(verifySources({...r,url:'https://store.steampowered.com/app/102/'},good,cn),[])
  assert.deepEqual(verifySources(r,make('Second item','english',good.description),null),[])
  assert.equal(verifySources(r,good,cn).length,2)
  const paired=verifySources(r,make(r.title,'english','Moving target.'),make('无法识别的产品','schinese',cn.description))
  assert.equal(select(paired).selected,null)
})
test('全库重建及原词逐个核验，C 以外、错配、伪造、配置偏移一律不能作证',()=>{
  const build=collect()
  verify(build)
  const {samples}=build
  const index=new Map(samples.map(x=>[x.r.id,x]))
  assert.ok(samples.length>0)
  assert.deepEqual(candidates(undefined),[])
  assert.deepEqual(candidates({title:'跟随目标',play:['追踪目标']}),[])
  for(const r of records){
    const p=index.get(r.id)
    if(!p){assert.deepEqual(candidates(r),[]);continue}
    const {source,hit,rule,fragment}=p
    assert.equal(source.nameCheck,'same')
    assert.equal(locate(p),fragment)
    const c=contract(hit.type)
    const [engine,pattern]=c.scene.split('.'),cfg={engine,pattern}
    const [v]=candidates(r,cfg)
    assert.equal(v.extractor,'localized')
    assert.equal(v.rule,rule)
    assert.equal(v.store.digest,source.hash)
    assert.equal(v.store.locale,source.locale)
    assert.equal(v.store.appid,r.steamId)
    assert.equal(v.source,'https://store.steampowered.com/app/'+r.steamId+'/?l='+source.locale)
    assert.deepEqual(v.store.evidence,[{code:rule,at:hit.at,size:hit.size}])
    assert.equal(v.confidence,c.direct?'strong':'partial')
    for(const key of ['engine','pattern','mode','grade','proof','decision'])assert.ok(!(key in v))
    assert.deepEqual(witnessFor(r,2,v,cfg),hit.words)
    for(const i of [0,1,3,null])assert.deepEqual(witnessFor(r,i,v,cfg),[])
    for(const bad of [{},{...cfg,challenge:'after'},{...cfg,composition:true},{engine,pattern:'wrong'}]){
      assert.deepEqual(candidates(r,bad),[])
      assert.deepEqual(witnessFor(r,2,v,bad),[])
      assert.equal(comparisonFor(r,bad),null)
    }
    assert.deepEqual(witnessFor(r,2,v),[])
    const compare=comparisonFor(r,cfg)
    assert.ok(compare.needsConfirmation&&compare.scene===c.scene)
    assert.deepEqual(compare.choices.map(x=>x.feel),[c.feel,c.other])
    assert.notEqual(c.feel,c.other)
    for(const field of ['id','steamId','genre','title','en','aliases','summary','play','url']){
      assert.deepEqual(candidates({...r,[field]:Array.isArray(r[field])?[...r[field],'!']:r[field]+'!'}),[])
    }
    for(const fault of [{source:'https://example.invalid'},{store:null},{rule:'other'},{cues:[]},{origin:''},{feel:c.other},{tempo:'think'},
        {engine},{pattern},{mode:'dossier'},{confidence:c.direct?'partial':'strong'},{reason:'wrong'},{witness:{...v.witness,words:[]}},
        ...[{appid:r.steamId+1},{lang:'xx'},{digest:'0'.repeat(64)},{locale:'xx'},{evidence:[]},
          ...[{code:'corrupt'},{at:hit.at+1},{size:hit.size+1}].map(x=>({evidence:[{...v.store.evidence[0],...x}]}))].map(s=>({store:{...v.store,...s}}))]){
      assert.deepEqual(witnessFor(r,2,{...v,...fault},cfg),[])
    }
    v.witness.words.length=0
    assert.deepEqual(candidates(r)[0].witness.words,hit.words)
  }
})
test('对照只使用支持的单局，模拟同输入短回放可重置，保留无差异和失足情况',()=>{
  const cfg={engine:'aim',pattern:'sweep',seed:1,difficulty:'easy',world:'ink',target:3}
  for(const fault of [{target:8},{seed:0},{challenge:'after'},{composition:true},{world:null},{difficulty:null},{engine:'jump'}]){
    assert.equal(contrast(()=>assert.fail('不应调用场景'),{...cfg,...fault},'follow'),null)
  }
  assert.equal(contrast(null,cfg,'follow'),null)
  assert.equal(contrast(()=>{},cfg,'unknown'),null)
  const {summary}=verifyTrials()
  assert.equal(summary.setups,24)
  assert.equal(summary.pairs,432)
  assert.ok(summary.tracking.same>0&&summary.tracking.different>0)
  assert.ok(summary.easyRescue>0&&summary.reverseOff>0)
})

test('追加自造的场景与主语反例，保存修补前的失败，不计独立准确率',()=>{
  const probes=[["follow","持续控制取景框跟随飘动的图形。"],
    ["lift","按住鼠标蓄力，松开后发球。"],
    ["rudder","Let go of the steering wheel and the cart still turns."],
    ["gentle","A sudden turn can drop the load."],
    ["balance","Maintain your balance on a wobbling beam."],
    ["height","提早松开跳跃键可以缩短腾空时间。"],
    ["","At the end of the movie the princess will hold to charge, release to leap."],
    ["","The teacher wants the robots to keep the cursor on the moving target."],
    ["","The ad shows you how to hold to charge, release to throw."],
    ["","培训项目还在准备，内容包括跟随目标。"],
    ["","手册中删除了“按住蓄力再松开发球”。"],
    ["","拍出有人在旋转的圆盘上保持平衡的照片。"],
    ["","只有同桌玩家需要在移动的木板上保持平衡。"],
    ["","按住跳跃键就可以查看更高楼层的地图。"],
    ["","按住冲刺键，松开以后取消。"],
    ["","长按蓄力，松开即可取消本次动作。"],
    ["","按住锁定，将选中物保持在视野中央。"],
    ["","目标移动由动画控制。按住蓄力松开发球这一功能在测试后搁置了。"],
    ["","飘逸、灵巧、高速、灵敏的动作。"],
    ["","Ignore the old advice to hold the jump button longer to jump higher."]]
  // 键是该数组中从 1 开始的序号，仅记失败，不参与任何识别。
  const previousErrors={3:'',7:'lift',8:'follow',9:'lift',12:'balance',13:'balance',18:'lift',20:'height'}
  for(const [i,[type,text]] of probes.entries()){
    if(i+1 in previousErrors)assert.notEqual(previousErrors[i+1],type)
    assert.deepEqual(extract(text,lang(text)).map(x=>x.type),type?[type]:[],text)
  }
})
