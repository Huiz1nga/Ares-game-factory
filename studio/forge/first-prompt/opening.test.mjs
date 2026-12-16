import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openingPrompt as prompt} from './index.mjs'
import {make,base,matrix,key,tap,inspect,readPrompt} from './probe.mjs'

function accepts(q){
  assert.ok(q)
  assert.equal(q.question.at(-1),'？')
  assert.deepEqual(Object.keys(q),['question','check','limit'])
  return q
}
const side=x=>x>0?'右':'左'
function relevant(c,s,q){
  const {question:ask,check,limit}=q
  const text=[ask,check,limit].join(' ')
  assert.ok([ask,check,limit].every(t=>t.length<=20))
  if(['tactics','collect','logic','deduce','merge','circuit'].includes(c.engine))assert.doesNotMatch(text,/第[一二三四五六七八九\d]+[行列]|(?:往|向)[上下左右]滑\d+格|坐标|答案是/)
  function contains(...parts){
    for(const part of parts)assert.ok(text.includes(part),c.engine+'.'+c.pattern+' '+text+' / '+part)
  }
  const sweep=c.pattern==='sweep',swap=c.pattern==='switch'
  switch(c.engine){
    case 'drive':contains(s.hint.slice(2,4),s.kmh+'');break
    case 'jump':contains(side(s.nextX-s.x),s.nextY<s.y?'上':'下');break
    case 'fly':contains(side(s.gate.x-s.x),s.gate.y>s.y?'上':'下');break
    case 'traverse':contains(side(s.next.spring.x-s.x)+'边蓝泉',side(s.next.near.x-s.x)+'边近路');break
    case 'survive':{
      for(const a of s.cores){
        const label=a.kind==='gold'?'盾':'双箭头'
        const dy=a.y-s.y
        const prefix=side(a.x-s.x),v=dy<0?'上':'下'
        const possible=Math.abs(dy)<s.radius?[prefix,prefix+v,prefix+'偏'+v]:[prefix+v,prefix+'偏'+v]
        assert.ok(possible.some(pos=>ask.includes(pos+'的'+label)),ask)
      }
      contains('每次只能拿一个','闪避')
      break
    }
    case 'circuit':contains(s.limit+'步',sweep?'顺时针':swap?'反向转':'往下移');break
    case 'story':
      contains(...s.options.map(x=>x.label))
      if(swap)contains((s.clue.negative?'避开':'找')+s.clue.mark)
      else contains((s.stock.oil+s.options[s.selected].delta.oil)+(sweep?'份油':'油'))
      break
    case 'workshop':contains(s.rawName,swap?s.restock+'币':s.crop+'份');break
    case 'tactics':
      if(swap)contains(s.range+'格')
      else if(sweep)contains('花')
      else contains(s.stride+'步',s.life+'回合')
      break
    case 'deck':contains(s.hand[s.selected].name,s.energy+'能量');break
    case 'collect':{
      contains(sweep?'发光':swap?'底牌':s.frontOnly?'最下方':'确认收起')
      if(!sweep&&!swap){
        assert.match(ask,/相同的摆件/)
        assert.ok(s.available.some(i=>s.available.some(j=>j!==i&&s.board[i]===s.board[j])))
        if(!s.available.some(i=>i!==s.cursor&&s.board[i]===s.board[s.cursor]))
          assert.doesNotMatch(ask,/手里|这件|这只|这枚|眼前|这格/)
      }
      break
    }
    case 'duel':contains('亮台在'+side(s.goal-s.lane)+'边','跳一格');assert.equal(Math.abs(s.goal-s.lane),1);break
    case 'pulse':contains(s.phrase+'个',swap?(s.next.key==='right'?'右键':'左键'):sweep?'尾环':'轻点');break
    case 'stealth':contains(sweep?'屋脊':swap?(s.pads[0].y<s.y?'右上':'右下'):s.lives+'颗心');break
    case 'quest':
      if(c.pattern==='pulse')contains(s.options.find(o=>o.kind==='train').cost+'经验')
      else contains(...s.options.map(x=>x.label))
      break
    case 'idle':contains(c.pattern==='pulse'?s.charge+'/'+s.chargeLimit:s.coins+'币');break
    case 'sport':contains(side(s.aimTarget),swap?'接球圈':sweep?'球门':'旗杆');break
    case 'merge':contains(s.limit+'步',swap?'同级':s.wantedName);break
    case 'settle':contains(s.money+'份',sweep?'水塔':swap?'风塔':'池塘');break
    case 'logic':contains(s.remaining+'步',sweep?'箱':swap?'踏板':'滑');break
    case 'dispatch':
      if(swap)contains(s.order[0]+'果'+s.order[1]+'纸')
      else {
        const l=sweep?s.lanes.find(x=>x.due===Math.min(...s.lanes.map(v=>v.due))):s.lanes[s.window.id]
        contains(l.name+'要'+l.need+'艇','派一艘')
        assert.doesNotMatch(text,/按[一二12]次/)
      }
      break
    case 'construct':contains(s.stock+'块'+s.material);break
    case 'expedition':
      if(c.pattern==='pulse')contains(side(s.openSide)+'边亮')
      else if(swap)contains('左边'+(s.sites.find(x=>x.side===-1&&!x.deep).kind==='moon'?'月':'日')+'贝')
      else contains(s.sites.find(x=>x.deep).mass+'格')
      break
    case 'deduce':
      if(sweep)contains(s.clue.correction?(s.clue.correction>0?'慢':'快')+Math.abs(s.clue.correction)+'分':'准确')
      else if(swap)contains(s.clue.marks.join('或'))
      else contains(s.options[s.clue.origin].town,s.clue.reverse?'从终点':'从起点')
      break
    case 'aim':contains(side(s.subject.x-s.x),sweep?'金鸟':swap?'小精灵':'号星');break
    default:assert.fail(c.engine)
  }
}
test('one offline export, no ambient data, mismatched and incomplete inputs fail closed',()=>{
  const src=readFileSync(new URL('index.mjs',import.meta.url),'utf8')
  assert.equal(src.match(/\bexport\b/g)?.length,1)
  assert.doesNotMatch(src,/\b(import|fetch|document|window\.|sessionStorage|localStorage|eval|Function|Date|setTimeout|setInterval|createScene)\b|Math\.random/)
  const c=base('dispatch.pulse'),s=make(c).snapshot()
  for(const arg of [undefined,null,{},'hi',false,{},s.window,{...s,lanes:[]},{...s,window:null},{...s,window:s.upcoming},
      {...s,mode:'paused'},{...s,score:1},{...s,status:'won'},{...s,status:'lost'}])assert.equal(prompt(c,arg),null)
  for(const cfg of [null,{}, {...c,pattern:'extra'},{...c,seed:0},{...c,engine:'unknown'},{...c,difficulty:'normalx'},
    {...c,feel:'broken'},{...c,target:9},{...c,target:3},{...c,engine:'idle'}])assert.equal(prompt(cfg,s),null)
  const drive=base('drive.sweep')
  assert.equal(prompt(drive,{...make(drive).snapshot(),hint:'前方方向未知'}),null)
  const game=base('story.sweep')
  const set=make(game).snapshot()
  assert.equal(prompt(game,{...set,options:[{label:'<b>'},set.options[1]]}),null)
  const a=prompt(c,s);a.question='改坏这份结果'
  assert.notEqual(prompt(c,s).question,a.question)
})
// Resolve a visible pair using public board geometry only. The exercise must
// allow a different first pick if the cursor starts on an unmatched piece.
function verifyPairs(c,g,s){
  function pressAt(i){
    const current=g.snapshot().cursor
    const dx=i%s.cols-current%s.cols,dy=Math.floor(i/s.cols)-Math.floor(current/s.cols)
    for(let x=0;x<Math.abs(dx);x++)tap(g,dx>0?'r':'l')
    for(let y=0;y<Math.abs(dy);y++)tap(g,dy>0?'d':'u')
    assert.equal(g.snapshot().cursor,i)
    return tap(g,'a')
  }
  const peer=i=>s.available.find(j=>i!==j&&s.board[i]===s.board[j])
  const a=s.available.find(i=>peer(i)!=null)
  assert.equal(pressAt(a).selected,a)
  const got=pressAt(peer(a))
  assert.equal(got.score,1)
  assert.equal(got.hp,s.hp)
  assert.equal(readPrompt(c,g),null)
  if(peer(s.cursor)!=null)return false
  g.reset()
  assert.equal(pressAt(s.cursor).selected,s.cursor)
  const miss=pressAt(a)
  assert.equal(miss.score,0)
  assert.equal(miss.hp,s.hp-1)
  return true
}
test('eight seeds × three difficulties × three targets, real start signals in all 75 branches',()=>{
  let n=0,unmatched=0,paired=0
  for(const {c} of matrix()){
    const g=make(c),s=g.snapshot()
    const q=accepts(prompt(c,s))
    relevant(c,s,q)
    assert.deepEqual(q,prompt(c,{...s,mode:'ready'}))
    assert.deepEqual(q,prompt(c,{...s,mode:'playing'}))
    assert.equal(prompt(c,{...s,score:1}),null)
    assert.equal(prompt(c,{...s,status:'lost'}),null)
    if(c.engine==='collect'&&c.pattern==='pulse'){
      if(verifyPairs(c,g,s))unmatched++
      else paired++
    }
    n++
  }
  assert.equal(n,5400)
  assert.ok(unmatched&&paired)
  console.log('配对开局的光标有同款',paired,'暂时无同款',unmatched)
})
test('real inputs, both complete recorded routes, no mutation of progress',()=>{
  const {stats,rows}=inspect()
  assert.deepEqual(stats.neverChangedOrHidden,[])
  assert.equal(rows.length,75)
  assert.ok(rows.every(r=>r.ends[0]!==r.ends[1]))
  assert.equal(stats.actual,stats.total)
  assert.equal(stats.routes,150)
  assert.equal(stats.changedOrHiddenRoutes+stats.staticRoutes.length,stats.routes)
  const evidence=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url),'utf8'))
  assert.deepEqual(stats,evidence.stats)
  assert.deepEqual(rows,evidence.rows)
  // Actual first-turn transitions, not just a short-text match.
  const idle=base('idle.sweep'),mine=make(idle),cash=mine.snapshot()
  assert.ok(cash.coins<cash.doubleCost)
  assert.ok(readPrompt(idle,mine).limit.includes('还差'+(cash.doubleCost-cash.coins)+'币'))
  assert.doesNotMatch(readPrompt(idle,mine).question,/双产/)
  const paid=tap(mine,'a')
  assert.equal(paid.coins,cash.coins-cash.mineCost)
  assert.ok(paid.available.every(x=>!x))
  assert.match(readPrompt(idle,mine).question,/等租金/)
  const story=base('story.sweep'),letter=make(story)
  const page=letter.snapshot()
  for(const o of page.options)assert.ok(readPrompt(story,letter).question.includes(o.label))
  assert.doesNotMatch(readPrompt(story,letter).question,/最后|末幕/)
  const right=tap(letter,'r')
  const shown=readPrompt(story,letter)
  assert.ok(shown.check.includes(page.options[right.selected].label))
  assert.equal(prompt(story,key(letter,'a',1)),null)
  const reply=key(letter,'',23)
  assert.equal(reply.phase,'reply')
  assert.ok(shown.check.includes(reply.stock.oil+'份油'))
  assert.equal(readPrompt(story,letter),null)
  letter.reset()
  assert.deepEqual(readPrompt(story,letter),prompt(story,page))
})

