import { summarize, pathLabel, sideLabel, failureLabels, exitLabels, choiceLabels, fieldLabels, display } from './core.mjs'

const sec = n => n === null ? '未记录' : Number(n.toFixed(3)) + ' 秒'
const delta = n => n > 0 ? '+' + sec(n) : sec(n)
const source = version => version.submitted ? '提交稿' : '自动编译'
const choice = result => result.value === 'bothFailed' ? '两版均失败' :
  result.value === 'exit' ? '退出 · ' + exitLabels[result.reason] :
    result.chosen ? choiceLabels[result.value] + ' · ' + pathLabel(result.chosen) : choiceLabels[result.value]
const missing = (v, suffix) => v === undefined ? '未记' : v + suffix

function planText(version) {
  if (version.problem) return failureLabels[version.problem]
  const { engine, params } = version.plan
  return [display(engine), display(params.palette), display(params.pace), params.forgiving ? '允许重试' : '出错即止', '目标 ' + params.target].join(' · ')
}
function operation(side) {
  if (!side) return '未开始'
  const status = side.failure ? failureLabels[side.failure] :
    ({ won:'过关', lost:'未过关', playing:'进行中' }[side.status] || '未取得状态')
  return status + ' · ' + side.actions + ' 次操作 · 重置 ' + side.resets + ' 次 · 可见 ' + sec(side.visibleMs / 1000) +
    (side.firstActionMs === null ? '' : ' · 首次操作 ' + sec(side.firstActionMs / 1000))
}
function costs(c) {
  if (!c) return '费用和时间未登记'
  return '实付 ' + missing(c.feeFen, ' 分') + ' / 上限 ' + missing(c.capFen, ' 分') +
    ' · 追问 ' + missing(c.followupSec, ' 秒') + ' · 操作 ' + missing(c.operateSec, ' 秒') +
    '（含选参考 ' + missing(c.selectSec, ' 秒') + '） · 等待 ' + missing(c.waitSec, ' 秒') +
    ' · 失败 ' + missing(c.failures, ' 次') + ' · 人工 ' + missing(c.manualSec, ' 秒')
}
function difference(item, full) {
  const label = key => {
    if (!item.changes) return '缺少可玩方案，无法比较'
    const changes = item.changes.filter(x => (x.key === 'palette') === (key === 'art'))
    if (!changes.length) return !full.plan?.engine || !item.less.plan?.engine ? '缺少可玩参数' : '没有变化'
    return changes.map(x => fieldLabels[x.key] + ' ' + display(x.from) + ' → ' + display(x.to)).join('，')
  }
  return `<p>玩法与规则　${label('rules')}</p>
    <p>画面色调　${label('art')}</p><p class="note">移除后　${planText(item.less)}</p>`
}
function detail(r, index, escape) {
  return `<details class="trial" ${index === 0 ? 'open' : ''}>
    <summary>第 ${index+1} 对　${escape(r.id)}　·　${choice(r.result)}</summary>
    <div class="stack">
      ${['A','B'].map(key => {
        const path = r.map[key], v = r.versions[path]
        return `<div class="stack tight"><h3>${sideLabel(key)}版　${pathLabel(path)} · ${source(v)}</h3>
          <p>${planText(v)}</p><p class="note">${operation(r.sides[key])}</p>
          <p class="note">${costs(r[path].cost)}</p></div>`
      }).join('')}
      <p class="note">${r.checks.comparable ? '预算及制作条件可比。' : '预算及制作条件未确认可比。'}
        ${r.checks.reasons.join('、')}${r.checks.extraFen === null ? '' : '　实付差额 ' + r.checks.extraFen + ' 分。'}</p>
      <div class="pane stack tight"><h3>单独去掉一款参考</h3>
      ${r.removals.length ? `
        <p class="note">仅比较编译器重算的结果。每次保留原话和其他作品，去掉该款的全部时刻。这里无法推断制作者重做的效果。</p>
        <p>自动口述版　${planText(r.auto.oral)}</p>
        <p>全部保留　${planText(r.auto.reference)}</p>
        ${r.auto.reference.problem ? '<p class="gold">本题没有可玩的自动编译基准，不能据此判断移除后有无变化。</p>' : ''}
        <div class="actions">${r.removals.map((m, j) =>
          `<button id="omit-${index}-${j}" aria-pressed="false">去掉 ${escape(m.gameId)}</button>`).join('')}</div>
        <div class="stack tight" aria-live="polite" id="impact-${index}"><p class="note">选择一款，查看玩法、节奏、容错、目标和色调的变化。</p></div>`
        : '<p class="note">本题没有参考可移除。</p>'}
      </div>
    </div>
  </details>`
}
export function review(batch, { render, escape, bind, download, clear }) {
  const s = summarize(batch)
  const labels = ['选参考版','选口述版','没区别','都不要','双失败结题','退出']
  const keys = ['reference','oral','tie','neither','bothFailed','exit']
  const rows = batch.trials.filter(r => r.result)
  render(`<section class="report stack">
    <div class="spread">
      <div class="stack tight"><div class="kicker">本批已封存 · ${s.completed} / ${s.total} 对</div>
        <h1>${s.synthetic ? '合成演练复盘' : '同意导入批次复盘'}</h1></div>
      <div class="actions"><button id="download" class="primary">导出本批记录</button><button id="clear">清除并返回</button></div>
    </div>
    <div class="numbers">${keys.map((k, i) => '<div><span>' + labels[i] + '</span><b>' + s.tally[k] + '</b></div>').join('')}</div>
    <div class="stack tight">
      <h2 class="gold">${s.interpretation}</h2>
      <p>未开始 ${s.unplayed} 对，试玩失败 ${s.failedSides} 版，其中双失败 ${s.bothFailed} 对。制作条件可比 ${s.comparable} 对。</p>
      <p>两版玩法和参数完全相同 ${s.sameParams} 对。自动编译未能生成两份可玩方案 ${s.noAutoComparison} 对，单独核对提交稿。</p>
      <p>作者操作用时差中位数　${delta(s.extraSec)}（${s.operations} 对）</p>
      <p class="note">逐对计算参考版减口述版，包含选择参考的时间，等待和实机试玩另记。两版均有操作且无故障的试玩可见时差中位数为 ${delta(s.playExtraSec)}（${s.play} 对）。</p>
      <p class="note">候选门槛为 12 对中至少 8 次明确选择参考版，且作者操作用时差中位数不超过 60 秒。失败、拒选和退出都保留。达到门槛只支持换题复测，不能推算市场、交付率或统计显著性。</p>
      <p class="note">${s.synthetic ? '合成数据不代表真实作者、费用或独立制作证据。' :
        '来源、同意和两位制作者相互独立均依赖主持人线下核实。作者可能记得追问次序。' + (s.issues.length ? '限制包括' + s.issues.join('、') + '。' : '')}</p>
    </div>
    <div class="section"><h2>逐题核对</h2>${rows.map((r,i) => detail(r, i, escape)).join('') || '<p class="note">本批没有已开始的题目。</p>'}</div>
  </section>`)
  bind('download', download)
  bind('clear', clear)
  rows.forEach((r, i) => r.removals.forEach((item, j) => {
    bind('omit-' + i + '-' + j, () => {
      r.removals.forEach((_, k) => document.getElementById('omit-' + i + '-' + k).setAttribute('aria-pressed', String(j === k)))
      document.getElementById('impact-' + i).innerHTML = difference(item, r.auto.reference)
    })
  }))
}
