// 由 phase4-live.mjs --choice 调用。全是零参考合成题。
export async function choices({test,studio,input,doBtn,act,design,edition,interact,score,portable,compare}) {
  const two='我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。'
  const one='想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。'
  const network='必须让两台手机实时联机，共用一副牌，同步结算，单人版不要。'
  const checks=[
    ['unselected',two,null,true],
    ['route',two,'route'],
    ['deck',two,'deck'],
    ['short','组牌，送3单。',null,false],
    ['classic-dual','我想选航道，控制速度。也想组牌，选路线，送3单。',null,true],
    ['mandatory-deck',one+network,null,true],
    ['mandatory-two',two+network,null,true],
    ['mandatory-original','组牌，送3单，必须和朋友联机一起玩。',null,true],
    ['mandatory-grid','走方格，收集三颗晶石。必须和朋友联机一起玩。',null,true],
    ['spoken-online','选航道控速度穿过三个光环，或者组牌送三件快递。必须和朋友一起在线玩。','route',true],
    ['negation','我想选航道，控制速度，穿过3个光环。不要组牌。','deck'],
    ['both-required','必须选航道控速度穿过三个光环，也要组牌送三件快递。两件事必须在同一局完成。','route']
  ]
  async function state(p) {
    const count=s=>p.locator(s+':visible').count()
    return {title:await p.locator('h1:visible').allInnerTexts(),
      routes:await p.locator('[data-do="choose-path"][data-key]:visible').allInnerTexts(),
      play:await count('[data-do="play"]'),deck:await count('[data-do="check-deck"]'),
      download:await count('[data-do="download"]'),game:await count('.zcp-score'),
      detail:await p.locator('.preview:visible').allInnerTexts()}
  }
  async function handoff(p,r) {
    await act(p,'check-deck')
    await p.locator('#decision:visible').waitFor()
    r.handoff={decision:await p.locator('#decision').innerText(),original:await p.locator('#original').innerText(),
      board:await p.locator('.board').isVisible(),status:await p.locator('#handoff').getAttribute('data-status'),
      reason:await p.locator('#reason').innerText(),goal:await p.locator('#goal').textContent()}
  }
  for(const [id,text,select,deepLink] of checks) {
    await test(id,{width:id==='unselected'?390:1400},async(p,r)=>{
      r.text=text
      r.selected=null
      await input(p,text)
      r.before=await state(p)
      r.intent=await design(p,id+'-before')
      if(deepLink){
        await p.goto(studio+'#play')
        await p.reload()
        await p.locator('.preview:visible, .zcp-score:visible, #idea:visible').first().waitFor()
        r.hashPlay=await state(p)
      }
      if(select&&await p.locator('[data-do="choose-path"][data-key="'+select+'"]:visible').count()){
        r.selected=select
        await p.locator('[data-do="choose-path"][data-key="'+select+'"]').click()
        r.after=await state(p)
        r.selectedBrief=await design(p,id+'-after')
      }
      if(id==='route' && r.after?.play) {
        const doc=r.selectedBrief.doc
        r.noChoice=edition(null,{...doc,choice:null})
        r.wrongChoice=edition(null,{...doc,choice:'deck'})
        r.appendedCondition=edition(null,{...doc,original:{...doc.original,text:doc.original.text+network}})
        await act(p,'play')
        r.played=await interact(p,'route')
        r.html=await portable(p,'route',id+'-chosen',false)
        r.check=compare(r.selectedBrief,r.html)
        if(r.before.routes.some(t=>t.includes('接受两次重试'))){
          r.retries=[await p.locator('.zcp-retries').innerText()]
          for(const text of ['可重试 1 次','失误即败','本局结束']){
            await p.locator('[data-zc-action="fast"]').click()
            await p.locator('[data-zc-action="right"]').click()
            const label=p.locator(text==='本局结束'?'.zcp-title':'.zcp-retries').filter({hasText:text})
            await label.waitFor({timeout:12000})
            r.retries.push(await label.innerText())
          }
        }
        await act(p,'preview')
        if(await doBtn(p,'choose-path').isVisible()){
          await act(p,'choose-path')
          r.reselect=await state(p)
        }
      } else if(['deck','short','negation'].includes(id)&&(r.after||r.before).deck) {
        await handoff(p,r)
      } else if(['spoken-online','both-required','mandatory-grid','mandatory-two'].includes(id)&&await doBtn(p,'play').isVisible()) {
        await act(p,'play')
        r.unexpected={score:await score(p),download:await doBtn(p,'download').isVisible()}
      }
    })
  }
  await test('after-choice-edit',{},async(p,r)=>{
    r.text=two
    await input(p,two)
    await p.locator('[data-do="choose-path"][data-key="route"]').click()
    r.confirmed=await state(p)
    await act(p,'edit')
    await p.locator('#idea').fill(two+network)
    await act(p,'preview')
    r.after=await state(p)
    r.intent=await design(p,'changed-intent')
  })
}
