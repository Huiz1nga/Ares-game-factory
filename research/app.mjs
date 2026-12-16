import {paper} from './paper.mjs';
import { isPublicFixture, readerDraft, change, fresh, count, storageKey, validate, report, blindView, groups, experience,
  stops, failures, paths, naming, lookup } from './study.mjs';

const $ = q => document.querySelector(q);
const main = $('#main'), footer = $('#footer'), modal = $('#modal'), notice = $('#notice');
const query = new URLSearchParams(location.search);
const demo = query.has('demo') || query.get('mode') === 'synthetic';
const mode = demo ? 'synthetic' : 'real';
const key = storageKey(mode);
const esc = t => String(t ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const button = (cmd, text, cls = '') => `<button type="button" data-cmd="${cmd}" class="${cls}">${esc(text)}</button>`;
const primary = text => `<button type="submit" class="primary">${esc(text)}</button>`;
const field = (name, label, rows=2, value='', required=true, max=1200) =>
  `<label class="field"><span>${esc(label)}</span>${rows
    ? `<textarea rows="${rows}" name="${name}" maxlength="${max}" ${required?'required':''}>${esc(value)}</textarea>`
    : `<input name="${name}" maxlength="${max}" value="${esc(value)}" ${required?'required':''}>`}</label>`;
const options = (name, label, values = ['是','否']) => `<fieldset><legend>${esc(label)}</legend><div class="options">${values.map(v =>
  `<label><input required type="radio" name="${name}" value="${esc(v)}">${esc(v)}</label>`).join('')}</div></fieldset>`;
const check = (name, label) => `<label class="check"><input type="checkbox" name="${name}" required>${esc(label)}</label>`;
const quote = (title, text) => `<small>${esc(title)}</small><blockquote>${esc(text)}</blockquote>`;
const actions = (text, before='') => `<div class="actions">${before}${primary(text)}</div>`;
const stages = ['raw','core','profile','entry','plan','blind','author','review'];
const handoffs = {
  profile: ['请把设备交给主持人','请根据刚才的原话记录，先不要展示任何选项。'],
  entry: ['请把设备交还作者','请按自己的意愿选择。主持人可以在旁记录。'],
  plan: ['请交给主持人整理方案','下一步将核实方案来源和范围，请独立记录者暂时回避。'],
  blind: ['请交给独立记录者','请交给没听过本次想法的人。作者和主持人先离开，不提示答案。'],
  author: ['请把设备交还作者','复述已锁定。请作者独立核对，不要由旁人代答。'],
  review: ['最后请独立记录者核实','复述和作者判断都已锁定。现在可对照原话和实测范围。']
};
let state, snapshot, samples = [], books = [], compile, selected = [], timer;
$('#mode').textContent = demo ? '合成演练 · 不计真人' : '仅存本机';
$('#mode').className = demo ? 'demo' : '';
document.title = (demo?'合成演练':'匿名研究') + ' · 造场';

function warn(e) {
  const text = e instanceof DOMException ? '本机存储不可用或空间不足。本次未保存，请勿关闭页面。' : e.message;
  const target = modal.open ? $('#modalError') : notice;
  target.textContent = text;
  target.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { target.hidden = true; }, 6500);
}
function save(action, data = {}) {
  const next = change(state, action, data);
  if (localStorage.getItem(key) !== snapshot) throw new Error('本机另一页已更改记录，请刷新后继续。');
  const raw = JSON.stringify(next);
  localStorage.setItem(key,raw);
  state = next;
  snapshot = raw;
  if (modal.open) modal.close();
  selected = [];
}
function page(html, bottom = '') {
  main.innerHTML = html;
  footer.innerHTML = bottom;
  footer.hidden = !bottom;
  notice.hidden = true;
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function dialog(title, content, submit, kind) {
  modal.innerHTML = `<form data-kind="${kind}" autocomplete="off"><h2 id="modalTitle">${esc(title)}</h2>${content}
    <p id="modalError" class="warning" role="alert" hidden></p>${actions(submit,button('close','取消','text'))}</form>`;
  modal.showModal();
}
modal.addEventListener('close', () => { if (!modal.open) modal.replaceChildren(); });

const illustration = `<svg class="illustration" viewBox="0 0 456 183" aria-hidden="true">
  <defs><pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#b3c6b8"/></pattern></defs>
  <path d="M4 148H441" stroke="#c7d1c4"/><circle cx="324" cy="80" r="68" fill="#e8eadc"/>
  <circle cx="77" cy="103" r="52" fill="url(#dots)"/>
  <path d="M8 138Q74 153 120 119C183 73 181 144 140 131C104 119 162 66 244 79" fill="none" stroke="#407a64" stroke-width="2.2" stroke-dasharray="6 7"/>
  <path d="M196 58 403 13 272 81Z" fill="#70a88d"/>
  <path d="M272 81 403 13 280 105Z" fill="#174e40"/>
  <path d="M280 105 403 13 307 82Z" fill="#538c75"/>
  <path d="M282 74 403 13 336 119Z" fill="#27765b"/>
  <path d="M403 13 282 74" stroke="#faf9f1" stroke-width="1.5"/>
  <circle cx="190" cy="36" r="11" fill="#e76942"/>
  <path d="M407 91v26m-13-13h26M123 37v14m-7-7h14" stroke="#b34b2e" stroke-width="2.4"/>
  <path d="M254 148h123" stroke="#92af9a" stroke-width="3"/>
</svg>`;

function home() {
  const n = count(state);
  const bottom = `<span>${demo ? '合成记录' : '本机真人原话'} · ${n} 条</span>
    <div class="row">${demo?'<a href="./">返回真人页</a>':''}${button('admin','研究管理','text')}</div>`;
  if (n === 60 || (n === 40 && !state.frozen)) {
    return page(`<div class="narrow card"><h1>${n===60?'本轮已收满':'本阶段已结束'}</h1>
      <p>${n===60?'请主持人查看本机记录。':'请主持人先在研究管理中确认研究方案已定稿。'}</p>${button('admin','查看研究管理','primary')}</div>`,bottom);
  }
  page(`<div class="hero">
    <div class="welcome"><div class="tag">造场研究室　/　01</div>
      <h1>聊聊你的<br>游戏想法。</h1>
      <p>我们想知道，别人听完你的描述，能不能理解你心里的游戏。没有标准答案。</p>
      ${illustration}
    </div>
    <form class="card consent" autocomplete="off" data-kind="consent">
      <h2>开始前，请先了解</h2>
      ${demo?'<p class="warning">仅用合成内容演练，不填写真人信息。演练结果单独保存。</p>':''}
      <ul><li>自愿参加。你会写下想法，稍后核对另一位记录者的理解。这里只研究表达，不承诺制作。</li>
      <li>记录文字、选择、用时和中断情况。请勿填写姓名、联系方式、住址或其他可识别信息。</li>
      <li>原话和回答保存在此浏览器，供本机研究人员查看，直到主持人清除。只导出脱敏统计和分类，不上传。</li>
      <li>可随时中断，或撤回并删除本次内容。匿名提交后无法按身份找回，请在提交前决定。</li></ul>
      ${check('first',demo?'我将使用合成内容':'我是本轮首次参加，每人只提交一条')}
      ${check('agree','我已了解以上说明，自愿参加并同意记录')}
      ${actions(demo?'开始合成演练':'开始填写',button('decline','暂不参加','text'))}
    </form></div>`,bottom);
}
function message(title, desc) {
  page(`<div class="narrow card"><span class="tag">${demo?'合成演练':'匿名研究'}</span><h1>${esc(title)}</h1>
    <p>${esc(desc)}</p>${button('home','回到首页','primary')}</div>`);
}
function handoff(resume = false) {
  const r = state.current;
  const [title,desc] = handoffs[r.stage] || ['继续本次填写','请原作者接手。上次未提交的输入需要重新填写。'];
  page(`<div class="narrow card"><span class="tag">${resume?'本机有一条未结束的记录':'交接设备'}</span>
    <h1>${esc(title)}</h1><p>${esc(desc)}</p>
    <div class="actions">${button('stop','退出或记录失败','text')}${button('ready','已交接，继续','primary')}</div></div>`);
}
function step(role,title,intro,body,submit,other='') {
  const stage = state.current.stage;
  const i = stages.indexOf(stage);
  page(`<div class="narrow">
    <div class="subhead"><div class="tag">${role}　/　${i+1} 共 8 步</div>${button('stop','退出或记录失败','text')}</div>
    <div class="steps" aria-hidden="true">${stages.map((_,j)=>`<i class="${j<=i?'done':''}"></i>`).join('')}</div>
    <form class="card" id="step" autocomplete="off" data-kind="${stage}">
      <h1>${esc(title)}</h1><p class="sub">${esc(intro)}</p><hr>
      ${body}${actions(submit,other)}
    </form></div>`);
}
const original = r => quote('最初的想法',r.raw) + quote('关键时刻',r.moment) + quote('期待的结果',r.outcome) + quote('不能接受的变化',r.reject);
function render() {
  const r = state.current;
  switch(r.stage) {
    case 'raw':
      return step('作者','想做给谁，想发生什么？',demo && !samples[count(state)] ? '本页不会读取封存题。请只用临时合成文字演练留出流程。' :
        '请用自己的话说。主持人如帮忙打字，请逐字记录，先别给建议。提交后原话会锁定。',
        field('recipient','想做给谁？',0,'',true,100) +
        field('raw','想发生什么？',6,demo?(samples[count(state)]?.text || ''):''),
        '锁定原话，继续');
    case 'core':
      return step('作者','最重要的是哪一刻？','还没想清楚也可以如实写下。',quote('你的原话',r.raw)+
        field('moment','最不能丢的那一刻是什么？') + field('outcome','你希望看到什么结果？') +
        field('reject','什么变化是你不能接受的？'),'确认并交给主持人');
    case 'profile':
      return step('主持人','核对原话的起点','只按作者最初的说法记录。请勿把后续提示算进去。提交后本机随机分配起始界面。',
        quote('给谁',r.recipient)+quote('锁定的原话',r.raw)+
        options('audience','这次最接近哪种用途？',groups)+options('device','平常用什么设备？',experience)+
        options('jargon','熟悉游戏术语吗？')+options('feeling','原话只描述了感受吗？')+
        options('named','起初主动说了几款游戏名？',naming)+
        `<div id="names" hidden>${field('names','原话里的作品名',0,'',false,240)}</div>
          <div id="extra" hidden>${field('extra','第二款多带来什么要求？没有则写“没有”',2,'',false)}</div>`,
        '锁定并随机分配');
    case 'entry': return showEntry(r);
    case 'plan': return showPlan(r);
    case 'blind':
      return step('独立记录者','你读到了什么？','只根据这份方案，独立写下你的理解。提交后不能重写。',
        quote('本次方案',blindView(r).plan)+field('action','玩家要做什么？')+
        field('result','这么做会发生什么？')+field('scope','你认为现在实际能玩到哪一步？'),'锁定复述并交还作者');
    case 'author':
      return step('作者','和你想的一样吗？','请自己判断。认为没说清、没做到，都可以直接指出。',
        original(r)+quote('方案',r.plan)+quote('对方理解的动作',r.action)+quote('对方理解的结果',r.result)+
        options('accept','方案保留了你的核心意思吗？')+options('accurate','对方复述的动作和结果符合你的原意吗？')+
        field('actual','你认为现在实际能玩到哪一步？')+
        options('confused','有没有把还没做的部分当成已经能玩的？'),'锁定核对并交给记录者');
    case 'review':
      return step('独立记录者','对照最初的意思','请根据原话和实际能验证的范围独立判断。未能核实的承诺请标出，无法完成核实可以记录失败。',
        original(r)+quote('方案',r.plan)+quote('你复述的操作与结果',r.action+'\n'+r.result)+quote('你判断的范围',r.scope)+
        quote('作者判断的范围',r.actual)+options('independent','核对原话后，你的复述抓住了核心意思吗？')+
        options('overpromise','有没有把不支持的内容承诺为可交付？')+
        (r.feeling?options('testable','最初的感受转成了能检查的动作或状态吗？'):'')+
        field('gap','未满足的需求或机会（有错承诺时必填）',3,'',false)+
        check('done','已核实能力范围，作者同意结束本次记录'),'提交匿名记录');
  }
}

const weights = { must: '必须', prefer: '有就好', exclude: '不要' };
function describe(p) {
  const g = books.find(b => b.id === p.gameId);
  return (g?.title || p.gameId) + ' · ' + (g?.moments.find(m => m.id === p.momentId)?.label || p.momentId) + ' · ' + weights[p.priority];
}
function showEntry(r) {
  selected = [...r.picks || []];
  const free = r.path === 'free';
  step('作者',paths[r.path], '可以沿用原话，随时切换入口。切换会保留已写下的内容和选择。',
    `<div class="row panel"><strong>当前 · ${paths[r.path]}</strong>${button('switch','切到'+paths[free?'reference':'free'])}</div>`+
    quote('原话',r.raw) +
    (!free ? `<h3>找一段你喜欢或想避开的体验</h3>
      ${books===paper?'<p class="warning">共享资料库未就绪。以下仅为纸面选项，不能据此承诺可玩。检索请记为未查。</p>':''}
      <p class="sub">可以不选。先搜作品名，再标记想取舍的部分。没找到也能直接写下来。</p>
      ${books.length ? `<label>搜索作品<input type="search" id="search" maxlength="120"></label>
      <div id="games"></div>`:'<p class="warning">本机资料库未就绪，可在下方写下作品与喜欢的部分。请按实际情况记录检索结果。</p>'}`:'') +
    '<div id="picked" aria-live="polite"></div>'+
    field('note',free?'还想怎么说？也可写下不要的内容（选填）':'作品、喜欢的部分或明确不要的内容（选填）',3,r.note||'',false)+
    (r.first?'':field('reason','如果沿用当前入口，为什么选它？',0,'',true,300))+
    `<details ${r.dialogue.length?'open':''}><summary>主持人追问 · 已记录 ${r.dialogue.length} / 3 次</summary>
    ${r.dialogue.map(t=>quote(t.question,t.answer)).join('')}
    ${r.dialogue.length<3?button('ask','记录一次追问'):'<p>如果仍然误解，请用“退出或记录失败”登记。</p>'}</details>`,
    '确认表达，交给主持人');
  showPicks();
  if ($('#games')) search('');
}
function showPicks() {
  $('#picked').innerHTML = selected.map((p,i)=>`<p>${esc(describe(p))}${button('remove-'+i,'移除','text')}</p>`).join('');
}
const normal = t => String(t).normalize('NFKC').toLowerCase().replace(/[\s·：《》:，、-]/g,'');
function search(q) {
  const found = books.map((b,i)=>({b,i})).filter(({b}) => [b.title,b.en,...b.aliases||[]].some(t => t && normal(t).includes(normal(q))));
  $('#games').innerHTML = found.length ? found.map(({b,i}) => `<details ${found.length===1?'open':''}><summary>${esc(b.title)} · ${b.moments.length?'可选 '+b.moments.length+' 项':'仅有介绍'}</summary>
    ${b.moments.length ? b.moments.map((m,j)=>{
      const p = selected.find(x => x.gameId===b.id && x.momentId===m.id);
      return `<div class="row"><span><strong>${esc(m.label)}</strong><br><small>${esc(m.description)}</small></span>
        <select aria-label="${esc(b.title+' '+m.label)}" data-game="${i}" data-moment="${j}">
        <option value="">不选</option>${Object.entries(weights).map(([k,v])=>`<option ${p?.priority===k?'selected':''} value="${k}">${v}</option>`).join('')}</select></div>`;
    }).join('') : '<p>'+esc(b.summary)+'</p>'}</details>`).join('') :
    '<p>资料库里没找到。可以在下方直接写下你的想法。</p>';
}
function planDraft(r) {
  if (!compile) return '';
  try {
    const text = [r.raw, r.moment, r.outcome, '不能接受'+r.reject, r.note, ...r.dialogue.map(t => t.answer)].filter(Boolean).join('\n');
    const draft = compile({text,picks:structuredClone(r.picks)});
    return readerDraft(draft,r);
  } catch { return ''; }
}
function showPlan(r) {
  const draft = planDraft(r);
  step('主持人','锁定一份可独立阅读的方案','只保留方案本身，去掉作者原话、回答、路径和身份线索。分清当前能玩、尚不支持和待验证的内容。不要代补意图。',
    `<details><summary>主持人核对材料</summary>${original(r)}
      ${quote('补充内容',r.note || '无')}${quote('入口选择',r.picks.map(describe).join('\n')||'无')}
      ${r.dialogue.map(t=>quote(t.question,t.answer)).join('')}</details>`+
    (draft?'<p class="sub">本机规则已给出草案。未覆盖的内容只显示项数。请检查是否夹带原话，改写或誊录时如实标明来源。</p>':
      '<p class="warning">本机未生成草案。已有现场方案可如实誊录，否则请登记“方案未能生成”。</p>')+
    field('plan','给独立记录者看的方案',7,draft,true,3000)+
    (draft?options('source','方案来源（改写过请选择誊录）',['本机规则','主持人誊录']):'<input type="hidden" name="source" value="主持人誊录">')+
    (r.names ? quote('主动提及',r.names)+options('lookup','自发点名的作品检索结果',lookup)+
      options('expressed','表达清楚喜欢的部分了吗？'):'')+
    options('refusal','作者知道如何表达拒绝项吗？')+options('prompted','主持人有提前提示或替作者补充玩法吗？')+
    check('clean','已去掉原话和身份线索，独立记录者未参与前面的环节'),'锁定并交给独立记录者');
  const plan = $('[name=plan]');
  if (draft) plan.addEventListener('input',()=>{
    const changed = plan.value !== draft;
    const rule = $('[name=source][value="本机规则"]');
    rule.disabled = changed;
    if (changed) $('[name=source][value="主持人誊录"]').checked = true;
  });
}

function stats(m) {
  const stat = (label,v)=>`<div><b>${v??'—'}</b><small>${label}</small></div>`;
  const list = obj => Object.entries(obj).map(([k,v])=> k+' '+v).join('　');
  const sec = n => n == null ? '暂无' : n + ' 秒';
  return `<div class="numbers">${stat('已锁原话',m.total)}${stat('复述符合原意',m.faithful)}
    ${stat('有效双方确认',m.joint)}${stat('错承诺',m.wrong)}${stat('失败',m.failed)}${stat('中断',m.interrupted)}</div>
    <p>双方确认原意 ${m.agreed} 条。有效确认排除了记录为失败的样本。</p>
    <p>完成核对用时中位数　${sec(m.median)}　·　待核实方案 ${m.unchecked}</p>
    <p>${list(m.naming)}<br>自发点名 ${m.named} 条，其中 ${list(m.lookup)}　未记录 ${m.missingLookup}。全部找到占 ${m.named ? m.lookup['全部找到']+'/'+m.named : '—'}。</p>
    <p>仅描述感受 ${m.feeling} 条，转为可验收动作或状态 ${m.testable} 条。</p>
    <details><summary>用途、设备与入口比较</summary>
      <p>${list(m.groups)}。两阶段合计每类建议 15 人。</p>
      <p>${list(m.device)}。不熟悉术语 ${m.novice} 人。</p>
      ${Object.entries(m.paths).map(([k,v]) => `<p>随机起始为${paths[k]}　${v.total} 条，双方确认 ${v.understood} 条，切换 ${v.switched} 条。入口停留中位数 ${sec(v.seconds)}。</p>`).join('')}
    </details>
    <details><summary>中断和失败原因（失败可多项）</summary><p>${list(m.stops)}</p><p>${list(m.failures)}</p></details>`;
}
function admin() {
  const d = report(state);
  const rows = state.rows.filter(r=>r.group==='analysis');
  page(`<div class="narrow">
    <div class="subhead"><h1>${d.source} · 研究管理</h1>${button('home','返回首页')}</div>
    <p>${demo?'这里只显示合成演练，绝不计入真人。':'本页只统计本浏览器的真人记录。请主持人线下核实每人一次。'} 未填写原话前的中断 ${d.beforeRaw.interrupted} 条，失败 ${d.beforeRaw.failed} 条，不占名额。</p>
    <div class="card">
      <section><h2>分析组 · ${d.analysis.total} / 40</h2>${stats(d.analysis)}
      ${rows.length?`<details><summary>本机查阅原话和缺口（请避开其他参与者）</summary>
      ${rows.map(r=>`<details><summary>第 ${r.slot} 条 · ${esc(r.reason||'已完成')}</summary>
        ${quote('原话',r.raw)}${quote('给谁',r.recipient)}${quote('关键时刻',r.moment)}${quote('结果',r.outcome)}${quote('拒绝项',r.reject)}
        ${quote('主动提及',r.names)}${quote('第二款带来的要求',r.extra)}
        ${quote('初次选择',r.first?paths[r.first]+' · '+r.firstReason:'未选')}
        ${(r.switches||[]).map(t=>quote('切至'+paths[t.to],t.reason)).join('')}
        ${quote('入口补充',r.note)}${quote('入口选项',r.picks?.map(describe).join('\n'))}
        ${(r.dialogue||[]).map(t=>quote(t.question,t.answer)).join('')}
        ${quote('方案',r.plan)}${quote('复述操作',r.action)}${quote('复述结果',r.result)}
        ${quote('记录者判断',r.scope)}${quote('作者判断',r.actual)}${quote('缺口或机会',r.gap)}</details>`).join('')}</details>`:''}
      </section>
      <section><h2>留出组 · ${d.holdoutCount} / 20</h2>
      <p>${d.frozen?'方案已定稿。收满后只展示留出组统计，原话不在这里打开。':'前 40 条结束并确认方案定稿后，才能接收余下 20 条。'}</p>
      ${!d.frozen && rows.length===40?button('freeze','确认方案已定稿','primary'):''}
      ${d.holdout ? stats(d.holdout)+`<p><strong>${d.threshold}</strong>　需至少 15 / 20 双方确认，且零错承诺。只用于复测决策。</p>`:''}
      </section>
      <section><h2>本机数据</h2>
        <p class="sub">导出仅包含分类、用时、统计及随机分配结果，不含自由文本和精确时刻。留出组未满不导出明细。清除不影响另一类记录和已下载文件。</p>
        <div class="row">${button('export','导出脱敏 JSON','primary')}${button('clear','清除本机'+d.source+'记录','danger')}</div>
      </section>
    </div></div>`,`<span>仅用于本地研究</span>${demo?'<a href="./">返回真人页</a>':'<a href="./?demo">进入合成演练</a>'}`);
}
function download() {
  const blob = new Blob([JSON.stringify(report(state),null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = '造场研究-'+(demo?'合成演练':'真人')+'-脱敏.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

function onClick(cmd) {
  if (cmd.startsWith('remove-')) {
    selected.splice(Number(cmd.slice(7)),1);
    showPicks();
    if ($('#games')) search($('#search').value);
    return;
  }
  switch(cmd) {
    case 'ready': return render();
    case 'close': return modal.close();
    case 'home': return home();
    case 'decline': return message('已退出','没有留下本次记录。');
    case 'admin': return admin();
    case 'export': return download();
    case 'freeze': return dialog('确认研究方案已定稿',check('confirm','已固定研究步骤与判定标准。开放留出组后无法更改此状态。'),'开放留出组','freeze');
    case 'clear': return dialog('清除本机'+(demo?'合成演练':'真人')+'记录',
      check('confirm','本组的原话、回答、统计和进度都将删除。我了解无法恢复。'),'确认清除','clear');
    case 'stop':
      return dialog('如何结束本次记录？',`<div class="stack">
        ${button('exit','中断，保留已提交内容') + button('fail','记录失败及原因')}</div>
        <p class="sub">下方“撤回”会删除本次记录，不计入统计。</p>
        ${check('confirm','我决定撤回并删除本次内容') }`,'确认撤回','withdraw');
    case 'exit':
    case 'fail':
      modal.close();
      return dialog(cmd==='exit'?'中断原因':'失败原因', options('reason','只选择最主要的一项',cmd==='exit'?stops:failures.filter(f=>f!==failures[1] || state.current.dialogue?.length===3)),'确认并结束',cmd);
    case 'switch':
      return dialog('切换到'+paths[state.current.path==='free'?'reference':'free'],
        ( !state.current.first && (selected.length || $('#step [name=note]').value.trim())
          ? field('initialReason','刚才先试了当前入口，原因是什么？',2,$('#step [name=reason]').value,true,300) : '') +
        field('reason','为什么切换到另一个入口？',2,'',true,300),'确认切换','switch');
    case 'ask':
      if (!state.current.first && !$('#step [name=reason]').reportValidity()) return;
      return dialog('记录第 '+(state.current.dialogue.length+1)+' 次追问',
        field('question','主持人的问题',2,'',true,300)+field('answer','作者的原话',3),'记录追问','ask');
  }
}

async function submit(form) {
  const a = Object.fromEntries(new FormData(form));
  const cmd = form.dataset.kind;
  if (cmd === 'clear') {
    if (localStorage.getItem(key) !== snapshot) throw new Error('记录已变化，请刷新后再清除。');
    localStorage.removeItem(key);
    state = fresh(mode);
    snapshot = null;
    modal.close();
    return home();
  }
  if (cmd==='consent') {
    a.agree = a.agree==='on';
    a.first = a.first==='on';
  }
  if (cmd==='raw' && !demo) {
    if (await isPublicFixture(a.raw)) throw new Error('这条是公开合成题，请撤回本次记录，改用研究管理中的合成演练。');
    if (!form.isConnected || state.current?.stage !== 'raw' || modal.open) return;
  }
  if (cmd==='freeze') a.confirmed = a.confirm==='on';
  if (cmd==='entry' || cmd==='switch' || cmd==='ask') {
    const base = Object.fromEntries(new FormData($('#step')));
    Object.assign(a,{...base,...a,picks:selected});
  }
  save(cmd,a);
  if (cmd==='freeze') return admin();
  if (cmd==='withdraw') return message('已撤回','本次记录已删除，未计入统计。');
  if (!state.current) return message(cmd==='exit'?'本次已中断':cmd==='fail'?'已登记失败':'感谢你的参与',
    demo?'本次只保留在合成演练中，不计入真人。':'已提交的记录只保存在本机。请将设备交回主持人。');
  if (['profile','entry','plan','blind','author','core'].includes(cmd)) return handoff();
  render();
}

document.addEventListener('submit',e=>{
  e.preventDefault();
  submit(e.target).catch(warn);
});
document.addEventListener('click',e=>{
  const b = e.target.closest('[data-cmd]');
  if (!b) return;
  try { onClick(b.dataset.cmd); } catch (err) { warn(err); }
});
document.addEventListener('input',e=>{
  if (e.target.id==='search') search(e.target.value);
});
document.addEventListener('change',e=>{
  const t = e.target;
  if (t.name==='named') {
    for (const [id,show] of [['names',t.value!==naming[0]],['extra',t.value===naming[2]]]) {
      $('#'+id).hidden = !show;
      $('[name='+id+']').required = show;
    }
  }
  if (t.dataset.game != null) {
    const b = books[t.dataset.game], m = b.moments[t.dataset.moment];
    const next = selected.filter(p=>p.gameId!==b.id || p.momentId!==m.id);
    if (t.value) next.push({gameId:b.id,momentId:m.id,priority:t.value});
    if (new Set(next.map(p=>p.gameId)).size>3) {
      t.value = '';
      return warn(new Error('可同时启用三款作品，请先取消一款。'));
    }
    selected = next;
    showPicks();
  }
});

window.addEventListener('storage',e=>{
  if (e.key===key || e.key===null) {
    modal.close();
    page('<div class="narrow card"><h1>本机另一页更改了记录</h1><p>为防止覆盖，请刷新后只用一个页面继续。</p></div>');
  }
});
window.addEventListener('pageshow',e=>{ if (e.persisted) location.reload(); });
async function start() {
  try {
    snapshot = localStorage.getItem(key);
    state = snapshot===null ? fresh(mode) : validate(JSON.parse(snapshot),mode);
    if (demo) ({cases:samples} = await import('./fixtures.mjs'));
  } catch {
    page('<div class="narrow card"><h1>无法读取本机记录</h1><p>请检查浏览器存储权限、记录版本和演练文件。未覆盖已有数据。</p></div>');
    return;
  }
  const [catalog,engine] = await Promise.allSettled([import('../library/catalog.mjs'),import('../fusion/index.mjs')]);
  if (catalog.status==='fulfilled') books = catalog.value.games || [];
  if (!books.length) books = paper;
  if (engine.status==='fulfilled' && books !== paper) compile = engine.value.compile;
  if (state.current) handoff(true);
  else home();
}
start();
