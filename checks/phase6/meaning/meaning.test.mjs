import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read,cfg,compactScene,step,load,patterns} from './helpers.mjs'
import {openingCopy,cardCaption,nextHint,decisionEdit,verbCopy,cueCopy,lookNote,clockNote} from './candidates.mjs'
const json=f=>JSON.parse(read(f+'.json'))
const {rows,engines,cases,numericMismatches,missing}=json('matrix')
const paths=json('paths')
test('封存观察完整，不用文案冲突是否仍在判断主线回归',()=>{
  assert.equal(engines,24)
  assert.equal(rows.length,72)
  assert.equal(cases,72*27)
  assert.deepEqual(numericMismatches,[])
  assert.deepEqual(missing,[])
  assert.equal(new Set(rows.map(x=>x.key)).size,72)
  const wish=json('ideas')
  assert.equal(wish.ideas.length,10)
  for(const f of ['browser','desktop','mobile-late']){
    const b=json(f)
    assert.equal(b.rows.length,72)
    assert.equal(b.offlineHTTP,0)
    assert.equal(b.rows.filter(r=>r.uiDownloadMatches).length,10)
    assert.deepEqual(b.errors,[])
    assert.ok(b.rows.every(r=>r.same&&r.desk.visible&&r.file.visible&&!r.desk.spill&&!r.file.spill))
  }
})
test('后一次手机与桌面在同版本，逐条比较离线文件和按钮',()=>{
  const phone=json('mobile-late'),desk=json('desktop')
  assert.deepEqual(phone.rows.map(x=>x.hash),desk.rows.map(x=>x.hash))
  assert.equal(phone.rows.filter(r=>r.running.directionsShown).length,0)
  assert.equal(desk.rows.filter(r=>r.running.directionsShown).length,72)
  assert.equal(phone.rows.filter(r=>r.desk.instructions.includes('空格')).length,0)
  for(const run of [phone,desk]){
    assert.equal(run.ideas.filter(row=>row.text.includes('黑白')&&row.suggestion.includes('画面用建议值')).length,5)
    assert.equal(run.rows.filter(row=>row.badge.includes('黑白剪影')).length,72)
  }
})
test('候选文案可按键盘及原有触屏规则显示，不添加虚构的键',()=>{
  for(const r of rows){
    const c=cfg(...r.key.split('.'))
    const [action]=r.controls
    const suggestion=openingCopy(c)
    if(suggestion){
      assert.ok(suggestion.length<66,r.key)
      assert.ok(action||!suggestion.includes('空格'))
      if(action){
        const mobile=suggestion.replaceAll('空格'+action,'点「'+action+'」').replaceAll('空格','点「'+action+'」')
          .replace(/(按住|轻按一次|按一下|按)点「/g,'$1「')
        assert.doesNotMatch(mobile,/空格|undefined|NaN/)
      }
    }
    const verb=verbCopy(c)
    assert.ok(!verb||verb.length<31)
    for(const s of [r.action,...r.hints,r.controls[1],...Object.values(r.decision)]){
      const result=cueCopy(c,s)
      assert.deepEqual(result.match(/\d+/g),s.match(/\d+/g))
      assert.equal(cueCopy(c,result),result)
    }
  }
  assert.equal(openingCopy(null),null)
  assert.equal(verbCopy(null),null)
})
test('只让当前合法手牌得到已含奖励的文案',async()=>{
  for(const choice of [true,false]){
    const c=cfg('deck','pulse')
    const a=await load(compactScene(c))
    step(a,'action')
    let s=step(a,null,30)
    assert.match(cardCaption(c,s),/锁定/)
    const i=s.hand.findIndex(v=>v.playable&&Boolean(v.preview.bonus)===choice)
    step(a,(i-s.selected+3)%3===1?'right':'left')
    s=step(a,null,35)
    const line=cardCaption(c,s)
    const after=step(a,'action')
    assert.equal(line.includes('已含'),after.last.bonus>0)
    assert.equal(after.last.bonus,s.hand[i].preview.bonus)
    if(!choice)assert.match(line,/换到/)
  }
  const [a,b]=json('states').cases
  assert.equal(a.next.bonus,0)
  assert.equal(b.next.bonus,1)
  assert.ok(a.texts.some(s=>s.includes('已含 +1')))
  assert.ok(b.texts.some(s=>s.includes('已含 +1')))
  assert.ok(paths.deck.every(r=>r.before.phase==='draft'&&r.after.additions===1))
})
test('困难战棋首次漏防即结束，普通模式仍有补救机会',()=>{
  for(const r of paths.tactics){
    const edit=decisionEdit(cfg('tactics',r.p,{difficulty:r.difficulty}))
    if(r.difficulty==='hard'){
      assert.equal(r.status,'lost')
      assert.equal(r.lost,1)
      assert.match(edit.cost,/漏防一次/)
    }else{
      assert.equal(r.status,'playing')
      assert.equal(edit,null)
    }
  }
})
test('网球同步方向对照、音符计数、长按重开与改口次数',()=>{
  const seven=paths.tennis.filter(x=>x.difficulty==='normal'&&x.target===7)
  assert.ok(seven.find(r=>r.follow).wins>seven.find(r=>!r.follow).wins)
  for(const p of paths.pulse){
    assert.equal(p.goal,p.target*p.phrase)
    assert.equal(p.status,'won')
    assert.equal(p.changes[0],p.phrase)
    assert.ok(openingCopy(cfg('pulse',p.p)).includes(p.phrase+'个'))
  }
  assert.ok(paths.logic.every(x=>x.undo===x.before-1&&x.hold47.turn===x.undo&&x.hold48.last.type==='reset'))
  assert.ok(paths.story.every(x=>!x.revisions&&x.left.disabled))
})
test('手机按钮名与触发条件，保留结果提示，单色目标使用勾号',async()=>{
  for(const p of patterns){
    const c=cfg('quest',p)
    const a=await load(compactScene(c))
    assert.match(nextHint(c,a.snapshot()),/行动/)
    const d=cfg('deduce',p)
    const b=await load(compactScene(d))
    assert.match(nextHint(d,b.snapshot()),/核对/)
    const shot=json('states').cases.find(r=>r.name==='aim-'+p)
    assert.ok(shot.ready&&shot.next.score===1)
    assert.match(nextHint(shot.c,{...shot,status:'playing'}),/勾号/)
    assert.equal(nextHint(shot.c,{...shot,status:'won'}),null)
  }
  assert.ok(paths.traverse.every(x=>x.match===24&&x.firstLeft&&x.firstRight))
})
test('画法未选、手感时基与节奏固定的边界',()=>{
  assert.equal(lookNote(cfg('aim'),'mono'),null)
  assert.ok(lookNote(cfg('aim','pulse',{look:undefined}),'mono'))
  assert.equal(lookNote(cfg('aim','pulse',{look:undefined})),null)
  assert.equal(clockNote(cfg('pulse','pulse',{tempo:'quick'})),null)
  assert.ok(clockNote(cfg('deck','pulse',{tempo:'relaxed'})))
  assert.ok(paths.time[0].observedMs<paths.time[1].observedMs&&paths.time[1].observedMs<paths.time[2].observedMs)
})
