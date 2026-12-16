import { prepare, readPairs, newSide, closeTrial, choices, choiceLabels, sideLabel,
  exitLabels, failureLabels, seal, exportRecord } from './core.mjs'
import { connect } from './trial.mjs'
import { canRecover, openVault, erase } from './vault.mjs'
import { review } from './review.mjs'

const $ = id => document.getElementById(id)
const app = $('app'), dialog = $('dialog')
const escape = value => String(value).replace(/[<>&"]/g, s => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'})[s])
const alertLine = '<p class="alert" id="alert" role="alert"></p>'
const keyInput = '<label class="formrow">主持人口令<input id="secret" type="password" autocomplete="off" maxlength="128" required></label>'
let batch, vault, live, compile, mount, catalog, lab = []
const current = () => batch.trials.find(r => !r.result)
const count = () => batch.trials.filter(r => r.result).length
const bind = (id, fn) => { $(id).onclick = fn }
const close = () => { if (dialog.open) dialog.close(); dialog.replaceChildren() }
dialog.addEventListener('cancel', e => { e.preventDefault(); close() })

function downloadJSON(data, name) {
  const file = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}
function template() {
  const side = {
    maker:'', plan:{ engine:'', params:{ palette:'', pace:'', forgiving:null, target:null } },
    cost:{ model:'', base:'', capFen:null, feeFen:null, followupSec:null, operateSec:null, selectSec:null,
      waitSec:null, failures:null, manualSec:null }
  }
  downloadJSON({schema:'zc-audit/1', kind:'consented', pairs:[{
    id:'', author:'', consent:false, independent:false, text:'', raw:'', anchor:'', avoid:'',
    selection:'', device:'', expression:'', order:'', spontaneous:[], prompted:[],
    picks:[], oral:side, reference:side
  }]}, '造场盲测-空白计划')
}

function render(html) {
  close()
  $('return').hidden = !!batch
  $('mode').textContent = !batch ? '本机运行' : batch.synthetic ? '合成演练 · 不计真人' : '已同意导入 · 本机'
  $('mode').className = batch?.synthetic ? 'sim' : ''
  app.innerHTML = html
  app.focus({ preventScroll:true })
  window.scrollTo(0, 0)
}
function center(html) { render('<section class="center stack">' + html + '</section>') }

async function save() {
  if (!vault) return
  try { await vault.save(batch) }
  catch { $('mode').textContent = '暂存失败 · 请勿刷新' }
}
async function dependencies() {
  try {
    const [f, p, l, g] = await Promise.all([
      import('../fusion/index.mjs'), import('../production/index.mjs'),
      import('../lab/pairs.mjs'), import('../library/catalog.mjs')
    ])
    if (typeof f.compile !== 'function' || typeof p.mount !== 'function' || !Array.isArray(l.pairs)) throw new Error()
    compile = f.compile
    mount = p.mount
    lab = l.pairs
    catalog = g.games
    return true
  } catch {
    if ($('alert')) $('alert').textContent = '本地试玩组件未就绪。请确认题库、编译和实机模块都已备好，再刷新页面。'
    return false
  }
}

function home() {
  const pending = canRecover()
  render(`<section class="hero">
    <div class="stack">
      <div class="kicker">同一个想法 · 两次试玩</div>
      <h1>哪一版，<br><em>更想留下？</em></h1>
      <p class="lead">按随机顺序体验甲、乙两版。亲手试过，再选更愿意留下或分享的那一版。没区别、都不要，也都是答案。</p>
      <div class="actions">
        <button class="primary" id="practice">开始合成演练</button>
        ${pending ? '<button id="restore">恢复本页记录</button>' : '<button id="load">导入已同意的计划</button>'}
      </div>
      ${pending ? '<p class="note">有一批加密记录待主持人恢复。恢复或清除后才可导入新计划。</p>' : ''}
      ${alertLine}
    </div>
    <img src="./echo.svg" alt="">
  </section>
  <section class="guide" aria-label="试玩说明">
    <div><h3><strong>01</strong>先动手</h3><p class="note">每版至少完成一次有效操作。可以重置，也可以报告问题。</p></div>
    <div><h3><strong>02</strong>独立选择</h3><p class="note">提交后无法改票。随时可以退出，没玩成的版本也会记录。</p></div>
    <div><h3><strong>03</strong>分开记录</h3><p class="note">合成演练共 12 对，不计入真人结果。所有数据仅在本机处理。</p></div>
  </section>`)
  bind('practice', async e => {
    const button = e.currentTarget
    button.disabled = true
    if (await dependencies() && button.isConnected) {
      try {
        const rows = readPairs(lab, true)
        if (rows.length !== 12) throw new Error('本地合成题库尚未备齐 12 对。')
        batch = prepare(rows, true, compile)
        start()
      } catch (err) {
        if ($('alert')) $('alert').textContent = err.message
      }
    }
    button.disabled = false
  })
  if (pending) bind('restore', restore)
  else bind('load', importScreen)
}

function importScreen() {
  center(`<div class="kicker">仅限主持人</div><h1>导入已同意的计划</h1>
    <p class="note">一次导入 1 至 12 对。每对只交给对应作者。仅使用脱敏代号，原话中请去掉个人信息。逐题确认已取得本次试玩、记录和导出的同意。</p>
    <form class="stack" id="importForm" autocomplete="off">
      <label class="formrow">本机计划文件<input type="file" id="file" accept=".json,application/json" required></label>
      <details><summary>下载空白计划与填写说明</summary><div class="stack tight">
        <p class="note">每题填写编号 id、作者代号 author、原话和追问合成的 text、参考列表 picks。经本人同意后将 consent 改为 true。重复添加题目时，请使用新编号。</p>
        <p class="note">oral 和 reference 分别放口述版与参考版。各自填入方案 plan、制作者代号 maker 和花费 cost。缺交稿请删除对应的 plan，系统会自动编译。费用按分，时间按秒。未采集的选填字段请删除，不能以零代替。完整字段见本组交接说明。</p>
        <div><button id="template" type="button">下载空白计划</button></div>
      </div></details>
      ${keyInput}
      <label class="formrow">再输入一次口令<input id="confirm" type="password" autocomplete="off" maxlength="128" required></label>
      <p class="note">自设至少 8 位口令，交接和复盘时使用。记录仅加密暂存在此标签页，刷新后需口令恢复。请在关闭标签页前导出并清除。口令无法找回。</p>
      <label class="tick"><input type="checkbox" id="consent" required>我已核对同意、脱敏和来源。没有合成题、留出题或未获同意的内容。</label>
      ${alertLine}
      <div class="actions"><button class="primary" id="submit">校验并准备</button><button type="button" id="back">返回</button></div>
    </form>`)
  bind('back', home)
  bind('template', template)
  $('importForm').onsubmit = async e => {
    e.preventDefault()
    const file = $('file').files[0], password = $('secret').value
    if (file.size > 512 * 1024) { $('alert').textContent = '请使用不超过 512 KB 的文件。'; return }
    if (password.trim().length < 8 || password !== $('confirm').value) {
      $('alert').textContent = '请两次输入相同的口令，至少 8 位。'
      return
    }
    $('submit').disabled = $('back').disabled = true
    let data, rows, message
    try { data = JSON.parse(await file.text()) } catch { message = '文件无法读取，请检查格式。' }
    if (!message && await dependencies()) {
      try { rows = readPairs(data, false, lab, catalog) }
      catch (e) { message = e.message }
      if (rows) {
        try {
          const next = prepare(rows, false, compile)
          const storage = await openVault(password)
          await storage.save(next)
          batch = next
          vault = storage
          return host()
        } catch { message = '此环境无法加密暂存，请使用本机服务打开并允许本页暂存。' }
      }
    }
    if (message) $('alert').textContent = message
    $('submit').disabled = $('back').disabled = false
  }
}

function modal(title, content, confirmText, fn, danger = false) {
  dialog.innerHTML = `<form class="stack" id="popup" autocomplete="off"><h2 id="dialogTitle">${title}</h2>${content}
    <p id="dialogError" class="alert" role="alert"></p>
    <div class="actions"><button id="ok" class="${danger ? 'danger' : 'primary'}">${confirmText}</button>
      <button type="button" id="cancel">取消</button></div></form>`
  bind('cancel', close)
  $('popup').onsubmit = async e => {
    e.preventDefault()
    const ok = $('ok')
    ok.disabled = true
    await fn()
    if (ok.isConnected) ok.disabled = false
  }
  dialog.showModal()
}

function restore() {
  center(`<div class="kicker">仅限主持人</div><h1>恢复本页记录</h1>
    <p class="note">从上次加密暂存点恢复。若在试玩或选择中途刷新，该题记作页面中断，保留已记录的操作。</p>
    <form class="stack" id="unlockForm" autocomplete="off">${keyInput}${alertLine}
      <div class="actions"><button class="primary" id="resume">恢复记录</button><button type="button" id="back">返回</button>
      <button type="button" id="erase" class="quiet">清除暂存</button></div>
    </form>`)
  bind('back', home)
  bind('erase', () => modal('清除本页加密记录？','<p>所有未导出的内容都会丢失，清除后无法恢复。</p>', '确认清除', () => { erase(); home() }, true))
  $('unlockForm').onsubmit = async e => {
    e.preventDefault()
    const btn = $('resume'), pass = $('secret').value
    btn.disabled = true
    if (await dependencies() && btn.isConnected) {
      try {
        const storage = await openVault(pass, true)
        if (!btn.isConnected) return
        vault = storage
        batch = storage.previous
        const r = current()
        if (r?.startedAt) {
          closeTrial(r, 'exit', 'interrupt')
          await save()
        }
        if (batch.sealedAt) report()
        else host()
      } catch { $('alert').textContent = '口令错误或记录已损坏。' }
    }
    btn.disabled = false
  }
}
function host() {
  const r = current()
  if (!r) return finishBatch()
  center(`<div class="kicker">主持人交接 · 已封存 ${count()} / ${batch.trials.length} 对</div>
    <h1>请核对下一位作者</h1>
    <div class="pane stack tight"><p>作者代号　<b>${escape(r.author)}</b></p><p>题目代号　${escape(r.id)}</p></div>
    <p class="note">按已封存的原意向本人确认本题。点击开始后再交给作者。请勿提示生成方式、成本或任何倾向。请勿让其他人代玩。</p>
    <div class="actions"><button class="primary" id="begin">开始匿名试玩</button><button id="seal">提前结束本批</button></div>`)
  bind('begin', start)
  bind('seal', early)
}
function progress() {
  return `<div class="track" aria-hidden="true">${batch.trials.map((r,i) =>
    '<i class="' + (r.result ? 'done' : i === count() ? 'current' : '') + '"></i>').join('')}</div>`
}
const indexText = () => batch.synthetic ? '第 ' + (count()+1) + ' / ' + batch.trials.length + ' 对' : '本题试玩'
function start() {
  current().startedAt = Date.now()
  play('A')
}
function askReason(exit, fn) {
  const reasons = exit ? exitLabels : failureLabels
  const codes = exit ? ['voluntary','time','unclear','discomfort','other'] : ['stuck','controls','broken']
  modal(exit ? '退出本题？' : '报告本版无法试玩？',
    `<p>${exit ? '保留操作并记录退出，不代填任何选择。' : '游戏没过关仍可重试。仅在实机无法正常操作时登记，登记后不能再选这版。'}</p>
    <label class="formrow">原因<select id="reason">${codes.map(k => '<option value="' + k + '">' + reasons[k] + '</option>').join('')}</select></label>`,
    exit ? '确认退出' : '登记故障', () => { const reason = $('reason').value; close(); fn(reason) }, true)
}
function leave() {
  askReason(true, reason => {
    live?.finish()
    live = null
    submit('exit', reason)
  })
}
function play(key) {
  const row = current(), version = row.versions[row.map[key]]
  const side = row.sides[key] = newSide()
  const name = sideLabel(key) + '版'
  live = null
  const failed = () => {
    live = null
    save()
    center(`<div class="kicker">${indexText()}</div><h1>${name}未能正常试玩</h1>
      <p class="note">已经记录本版故障。故障会保留在本题中，不会替换题目。</p>
      <div class="actions"><button id="next" class="primary">${key === 'A' ? '试乙版' : '继续'}</button><button class="quiet" id="exit">退出本题</button></div>`)
    bind('next', () => advance(key))
    bind('exit', leave)
  }
  if (version.problem) {
    side.failure = version.problem
    side.endedAt = Date.now()
    return failed()
  }
  render(`${batch.synthetic ? progress() : ''}
    <div class="bar">
      <div class="row"><div class="micro">${indexText()}</div><h1>${name}</h1></div>
      <button class="quiet" id="exit">退出本题</button>
    </div>
    <div id="game" aria-label="${name}试玩区"></div>
    <div class="spread tools">
      <p class="note" id="proof" role="status">请在游戏中完成一次有效操作。</p>
      <div class="actions"><button class="quiet" id="problem">无法操作</button>
        <button id="reset">重置本版</button><button class="primary" id="next" disabled>${key === 'A' ? '试乙版' : '去选择'}</button></div>
    </div>`)
  bind('exit', leave)
  bind('problem', () => askReason(false, code => live?.fail(code)))
  bind('reset', () => live?.reset())
  bind('next', () => {
    if (!side.actions || !live?.finish()) return
    live = null
    advance(key)
  })
  live = connect($('game'), mount, version.plan, side, { failed, save, changed() {
    $('next').disabled = !side.actions
    $('proof').textContent = (side.actions ? '已记录 ' + side.actions + ' 次操作' : '请在游戏中完成一次有效操作') +
      (side.resets ? ' · 已重置 ' + side.resets + ' 次' : '') + '。'
  }})
  save()
}
function advance(key) {
  if (key === 'A') return play('B')
  const allowed = choices(current())
  if (!allowed.length) return submit('bothFailed')
  save()
  const failed = current().sides.A.failure ? '甲' : current().sides.B.failure ? '乙' : ''
  center(`<div class="kicker">${indexText()} · 选择</div>
    <h1>哪版更愿意留下或分享？</h1>
    <p class="note">${failed ? failed + '版未能正常试玩，本题只评价可玩的版本。' : '请按自己的想法选择。没有正确答案。'}提交后无法更改。</p>
    <div class="verdict" role="group" aria-label="四种选择">${Object.entries(choiceLabels).map(([k, label]) =>
      '<button aria-pressed="false" id="choice-' + k + '"' + (allowed.includes(k) ? '' : ' disabled') + '>' + label + '</button>').join('')}</div>
    <div class="spread section"><button id="exit" class="quiet">退出本题</button><button id="submit" class="primary" disabled>确认提交</button></div>`)
  let selected
  for (const k of allowed) bind('choice-' + k, () => {
    selected = k
    for (const t of allowed) $('choice-' + t).setAttribute('aria-pressed', String(k === t))
    $('submit').disabled = false
  })
  bind('exit', leave)
  bind('submit', () => submit(selected))
}

function submit(value, reason) {
  closeTrial(current(), value, reason)
  save()
  const message = value === 'bothFailed' ? '两版故障已记录' : value === 'exit' ? '已记录本题退出' : '本题已提交'
  if (batch.synthetic) {
    if (!current()) return finishBatch()
    center(`<div class="kicker">合成演练 · 已封存 ${count()} / ${batch.trials.length} 对</div><h1>${message}</h1>
      ${progress()}<p class="note">本批结束前不会显示制作方式和统计。演练仅保留在当前页面，刷新会清空。</p>
      <div class="actions"><button class="primary" id="continue">继续下一对</button><button id="seal">结束并复盘</button></div>`)
    bind('continue', start)
    bind('seal', early)
  } else {
    center(`<div class="kicker">本题结束</div><h1>${message}</h1><p>谢谢试玩，请将设备交还主持人。</p>
      <form id="handoff" class="section stack" autocomplete="off">${keyInput}${alertLine}
        <div><button class="primary" id="host">主持人继续</button></div></form>`)
    $('handoff').onsubmit = async e => {
      e.preventDefault()
      $('host').disabled = true
      const ok = await vault.matches($('secret').value)
      $('secret').value = ''
      if (ok) return host()
      $('alert').textContent = '口令不正确。'
      $('host').disabled = false
    }
  }
}
function early() {
  modal('提前结束本批？', '<p>剩余 ' + (batch.trials.length - count()) + ' 对将记为未开始。结束后不能补测或改票。</p>',
    '确认结束', finishBatch, true)
}
function finishBatch() {
  seal(batch, compile)
  save()
  report()
}
function report() {
  review(batch, { render, escape, bind, download, clear: () => {
    modal('清除本批记录？', '<p>未导出的数据将丢失。已下载的文件请另外保管。</p>', '清除并返回', () => {
      vault?.clear()
      vault = batch = null
      home()
    }, true)
  } })
}
function download() {
  modal('导出本批记录？', `<p>将下载未加密的本机文件，含题目代号、分配关系、操作时间、参数及费用。不含原话、口令和作者代号。请仅交由独立验收人保管，不要放进服务目录。</p>
    ${vault ? keyInput : '<p class="gold">本批为合成演练，不能作为真人证据。</p>'}`, '确认下载', async () => {
    const ok = $('ok')
    if (vault && !await vault.matches($('secret').value)) {
      if (ok.isConnected) $('dialogError').textContent = '口令不正确。'
      return
    }
    if (!ok.isConnected) return
    downloadJSON(exportRecord(batch), '造场盲测-' + (batch.synthetic ? '合成演练' : '同意导入') + '-' + batch.sealedAt)
    close()
  })
}

window.addEventListener('pagehide', () => {
  if (batch && !batch.sealedAt && current()?.startedAt) {
    live?.finish()
    live = null
    closeTrial(current(), 'exit', 'interrupt')
    save()
  }
})
window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
home()
