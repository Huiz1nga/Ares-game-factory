// Browser-only acceptance for the clip-to-play handoff. It never drives a scene
// through private state: the expected score is rebuilt from the frozen reel inputs.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {feed, lookup} from '../../studio/highlights/model.mjs'

const root = process.env.ZAOCHANG_ORIGIN || 'http://127.0.0.1:47361'
const pw = process.env.PW || 'playwright'
const {chromium} = createRequire(import.meta.url)(pw)
const timeline = JSON.parse(await readFile(new URL('../../studio/highlights/timeline.json', import.meta.url), 'utf8'))
const metadata = JSON.parse(await readFile(new URL('../../studio/highlights/reels/metadata.json', import.meta.url), 'utf8'))
const sources=new Map([['./',metadata]])
for(const base of new Set(feed.map(r=>r.base)))if(base!=='./'){
  const at=new URL('../../studio/highlights/'+base,import.meta.url)
  Object.assign(timeline,JSON.parse(await readFile(new URL('timeline.json',at),'utf8')))
  const season=JSON.parse(await readFile(new URL('reels/metadata.json',at),'utf8'))
  sources.set(base,season)
  metadata.clips.push(...season.clips)
}
const output = resolve('.local/clip-takeover')
const keys = ['left', 'right', 'up', 'down', 'action']
const score = text => Number(String(text).split('/')[0].trim())
const wait = (page, selector) => page.locator(selector).waitFor({state:'visible', timeout:12000})

async function replayAt(post, tick) {
  const {createScene} = await import('../../production/forge/' + post.config.engine + '/index.mjs')
  const scene = createScene(post.config)
  let elapsed = 0
  for (const [mask, count] of timeline[post.id].runs) {
    const input = Object.fromEntries(keys.map((key, index) => [key, Boolean(mask & (1 << index))]))
    for (let frame = 0; frame < count && elapsed < tick; frame++) {
      scene.step(1 / 60, input)
      elapsed++
    }
    if (elapsed === tick) break
  }
  assert.equal(elapsed, tick, post.id + ' 录制输入不足')
  return scene.snapshot()
}

async function midVideo(page, id) {
  return page.locator('#media').evaluate(async (media, clipId) => {
    await media.play()
    await new Promise(resolve => setTimeout(resolve, 300))
    const moved = media.currentTime
    media.pause()
    const target = Math.min(Math.max(.08, media.duration * .51), media.duration - .08)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('视频定位超时')), 5000)
      media.addEventListener('seeked', () => { clearTimeout(timer); resolve() }, {once:true})
      media.currentTime = target
    })
    return {id:clipId, moved, duration:media.duration, target, time:media.currentTime, paused:media.paused, width:media.videoWidth, height:media.videoHeight}
  }, id)
}

const browser = await chromium.launch({channel:'msedge', headless:true, args:['--disable-background-networking', '--autoplay-policy=no-user-gesture-required']})
const report = {synthetic:true, humanEvidence:false, browser:'Edge ' + browser.version(), clips:[], failures:[]}
try {
  // Run the seek check against every published MP4 before opening a playable
  // handoff. A non-seekable response must fail the whole acceptance, because it
  // would silently hand over the first frame while the page says “from here”.
  const seekFailures = []
  for (const post of feed) {
    const page = await browser.newPage({viewport:{width:960, height:640}})
    await page.goto(root + '/studio/highlights/?clip=' + post.id, {waitUntil:'domcontentloaded'})
    await wait(page, '#media')
    await page.waitForFunction(() => document.querySelector('#media').readyState >= 2)
    const video = await midVideo(page, post.id)
    const ok = video.moved > 0 && Math.abs(video.time - video.target) < .12
    report.clips.push({id:post.id, preflight:{moved:video.moved, target:video.target, time:video.time, seekable:ok}})
    if (!ok) seekFailures.push(post.id + ' requested=' + video.target.toFixed(3) + ' actual=' + video.time.toFixed(3))
    await page.close()
  }
  assert.equal(seekFailures.length, 0, 'MP4 无法中段定位，不能执行“从这儿接手”：' + seekFailures.join('；'))
  report.clips=[]
  for (const post of feed) {
    const page = await browser.newPage({viewport:{width:1440, height:980}})
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(root + '/studio/highlights/?clip=' + post.id, {waitUntil:'domcontentloaded'})
    await wait(page, '#media')
    await page.waitForFunction(() => {
      const video = document.querySelector('#media')
      return video.readyState >= 2 && Number.isFinite(video.duration) && video.duration > .2
    })
    const video = await midVideo(page, post.id)
    assert.ok(video.moved > 0, post.id + ' 未实际播放')
    assert.ok(Math.abs(video.time - video.target) < .12, post.id + ' 中段定位失败')
    assert.equal(video.paused, true)
    const source=sources.get(post.base)
    assert.equal(source.fps,30)
    assert.equal(source.hz,60)
    assert.ok(source.width>=960&&source.height>=540&&source.width*9===source.height*16)
    assert.deepEqual([video.width, video.height], [source.width,source.height],post.id+' 与录制清单不一致')
    const frame = Math.floor(video.time * 30 + .00001)
    const cut = timeline[post.id]
    assert.ok(frame > 0 && frame < cut.frames, post.id + ' 中段不在录制范围')
    const expectedTick = cut.firstTick + 2 * frame
    const expected = await replayAt(post, expectedTick)
    assert.equal(expected.status, 'playing', post.id + ' 中段应可接手')
    await page.click('#take')
    await wait(page, '#playbox[open] #stage canvas')
    await wait(page, '#stage [data-start]')
    const handoff = await page.locator('#stage').evaluate(stage => ({
      tick:Number(stage.dataset.tick),
      resolution:[stage.querySelector('canvas').width,stage.querySelector('canvas').height],
      canvas:stage.querySelector('canvas')?.toDataURL(),
      button:stage.querySelector('[data-start]')?.textContent,
      score:stage.querySelector('[data-score]')?.textContent,
    }))
    assert.deepEqual(handoff.resolution,[960,540],post.id+' 接手场景必须保留原始游戏坐标')
    assert.equal(handoff.tick, expectedTick, post.id + ' 接手 tick 不等于视频时刻')
    assert.ok(handoff.canvas?.startsWith('data:image/png;base64,'), post.id + ' 接手未绘制 Canvas')
    assert.equal(handoff.button, '接手游戏')
    assert.equal(score(handoff.score), expected.score, post.id + ' 接手成绩不对应录制回放')

    await page.click('#stage [data-start]')
    const code = post.config.engine === 'fly' ? 'ArrowUp' : post.config.engine === 'jump' ? 'Space' : 'ArrowLeft'
    await page.keyboard.down(code)
    await page.keyboard.down('Space')
    await page.waitForTimeout(180)
    await page.keyboard.up('Space')
    await page.keyboard.up(code)
    const continued = await page.locator('#stage canvas').evaluate(canvas => canvas.toDataURL())
    assert.notEqual(continued, handoff.canvas, post.id + ' 接手后输入未改变画面')
    await page.click('#stage [data-reset]')
    await page.waitForFunction(() => document.querySelector('#stage .zcplay')?.dataset.state === 'playing')
    assert.equal(score(await page.locator('#stage [data-score]').innerText()), 0, post.id + ' 重开未归零')

    await page.click('#playbox [data-close]')
    await page.click('#play')
    await wait(page, '#playbox[open] #stage canvas')
    await page.waitForFunction(() => document.querySelector('#stage .zcplay')?.dataset.state === 'playing')
    assert.equal(Number(await page.locator('#stage').getAttribute('data-tick')), 0, post.id + ' 从头试玩仍从中段开始')
    assert.equal(score(await page.locator('#stage [data-score]').innerText()), 0)

    const meta = metadata.clips.find(item => item.id === post.id)
    assert.ok(meta, post.id + ' 缺少录制 metadata')
    assert.equal(meta.cut.firstTick, cut.firstTick)
    assert.equal(meta.cut.stride, cut.stride)
    assert.deepEqual(meta.ids, post.ids)
    assert.deepEqual(errors, [], post.id + ' 有页面异常')
    report.clips.push({id:post.id, mediaTime:video.time, frame, expectedTick, expectedScore:expected.score, resetScore:0, fromHeadTick:0})
    console.log(post.id, '视频', video.time.toFixed(3), 'tick', expectedTick, '分数', expected.score)
    await page.close()
  }
  assert.deepEqual(report.clips.map(item => item.id), [...lookup.keys()])
  console.log('PASS',feed.length,'条视频接手、重开与从头试玩')
} catch (error) {
  report.failures.push(error instanceof Error ? error.message : String(error))
  throw error
} finally {
  await mkdir(output, {recursive:true})
  await writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2))
  await browser.close()
}
