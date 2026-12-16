// 所有变更先在副本完成，存储成功后 UI 才换页。两类数据不共用键。
export const modes = ['real', 'synthetic'];
export const groups = ['自娱表达', '好友挑战', '聚会或社群', '已有原型意图'];
export const experience = ['常用手机', '常用电脑', '两者都常用', '都不常用'];
export const paths = { free: '自由表达', reference: '参考选择' };
export const stops = ['时间不够', '不想继续', '不知道怎么表达', '设备或页面故障', '找不到合适的内容', '记录者缺席', '其他或未说明'];
export const failures = ['主持人提示或代答', '三次追问仍误解', '拒绝项难表达', '未表达喜欢的部分', '把未来能力当作现成', '方案未能生成', '复述偏离原意', '作者不认可方案', '独立记录者未确认', '错承诺', '其他失败'];
export const naming = ['未点名', '一款', '多款'];
export const lookup = ['全部找到', '部分找到', '均未找到', '未查'];
export const storageKey = m => 'zc.research.v1.' + pick(m, modes);

function check(cond, message = '当前步骤不允许这样操作。') {
  if (!cond) throw new Error(message);
}
function pick(v, values) {
  check(values.includes(v), '请完成所有必选项。');
  return v;
}
function line(v, max = 1200, required = true) {
  check(typeof v === 'string' && (!required || v.trim()) && v.length <= max, '请检查文字是否填写完整，且未超出字数限制。');
  return v;
}
const yes = v => pick(v, ['是', '否']) === '是';
const path = v => pick(v, Object.keys(paths));
const seconds = (a, b) => Math.max(0, Math.round((b - a) / 1000));
export const randomPath = () => crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'free' : 'reference';

export function fresh(mode) {
  return { mode: pick(mode, modes), version: 1, revision: 0, rows: [], current: null, frozen: false };
}
export const count = s => s.rows.filter(r => r.slot).length;
export function nextGroup(n) {
  check(Number.isInteger(n) && n >= 0 && n < 60, '已收满 60 条，不能再添加。');
  return n < 40 ? 'analysis' : 'holdout';
}
export function validate(s, mode) {
  const corrupt = '记录版本、顺序或分组异常，已停止写入。';
  check(s && s.version === 1 && s.mode === pick(mode, modes) && Array.isArray(s.rows)
    && Number.isInteger(s.revision) && typeof s.frozen === 'boolean', corrupt);
  let n = 0;
  for (const r of [...s.rows, ...(s.current ? [s.current] : [])]) {
    check(r.mode === mode && r.consent === true, corrupt);
    if (r.slot) {
      check(r.group === nextGroup(n) && r.slot === ++n && (n <= 40 || s.frozen), corrupt);
    } else check(!r.group && !r.raw, corrupt);
  }
  check(!s.frozen || n >= 40, corrupt);
  return s;
}

function finish(s, r, now, status, reason, flags = []) {
  r.stageAtEnd = r.stage;
  r.status = status;
  r.reason = reason;
  r.flags = flags;
  r.duration = seconds(r.started, now);
  if (r.assigned && r.entryTime == null) r.entryTime = seconds(r.entered, now);
  delete r.started;
  delete r.entered;
  delete r.stage;
  // 未录入原话的中断不占 60 个名额，也不保留部分草稿。
  s.rows.push(r);
  s.current = null;
}

export function change(previous, action, a = {}, now = Date.now(), draw = randomPath) {
  const s = structuredClone(validate(previous, previous.mode));
  s.revision++;
  const n = count(s);
  const r = s.current;
  if (!r) {
    if (action === 'freeze') {
      check(n === 40 && !s.frozen && a.confirmed === true, '请在前 40 条结束后确认方案已定稿。');
      s.frozen = true;
    } else {
      check(action === 'consent' && a.agree === true && a.first === true, '须自愿同意，并确认本轮未参加过。');
      nextGroup(n);
      check(n < 40 || s.frozen, '请先在研究管理中确认方案定稿。');
      s.current = { mode: s.mode, consent: true, stage: 'raw', started: now };
    }
    return s;
  }
  if (action === 'withdraw') {
    s.current = null;
    return s;
  }
  if (action === 'exit' || action === 'fail') {
    if (action === 'fail' && a.reason === failures[1]) check(r.dialogue?.length === 3,'请在三次追问都已记录后选择此原因。');
    const reason = pick(a.reason, action === 'exit' ? stops : failures);
    finish(s, r, now, action === 'exit' ? 'interrupted' : 'failed', reason, action === 'fail' ? [reason] : []);
    return s;
  }
  check(action === r.stage || (r.stage === 'entry' && ['switch', 'ask'].includes(action)));
  switch (action) {
    case 'raw':
      r.recipient = line(a.recipient, 100);
      r.raw = line(a.raw);
      r.group = nextGroup(n);
      r.slot = n + 1;
      r.stage = 'core';
      break;
    case 'core':
      r.moment = line(a.moment);
      r.outcome = line(a.outcome);
      r.reject = line(a.reject);
      r.stage = 'profile';
      break;
    case 'profile':
      r.audience = pick(a.audience, groups);
      r.device = pick(a.device, experience);
      r.jargon = yes(a.jargon);
      r.named = pick(a.named, naming);
      r.feeling = yes(a.feeling);
      if (r.named !== naming[0]) r.names = line(a.names, 240);
      if (r.named === naming[2]) r.extra = line(a.extra);
      r.assigned = r.path = path(draw());
      r.entered = now;
      r.switches = [];
      r.dialogue = [];
      r.stage = 'entry';
      break;
    case 'switch':
    case 'ask':
    case 'entry': {
      const destination = action === 'switch' ? (r.path === 'free' ? 'reference' : 'free') : r.path;
      if (!r.first) {
        const usedInitial = action === 'switch' && (a.picks?.length > 0 || a.note?.trim());
        r.first = usedInitial ? r.path : destination;
        r.firstReason = line(usedInitial ? a.initialReason : a.reason, 300);
      }
      r.note = line(a.note ?? '', 1200, false);
      r.picks = (a.picks ?? []).map(p => ({
        gameId: line(p.gameId, 80), momentId: line(p.momentId, 100),
        priority: pick(p.priority, ['must', 'prefer', 'exclude'])
      }));
      check(new Set(r.picks.map(p => p.gameId)).size <= 3, '可同时启用三款作品，请先取消一款。');
      if (action === 'switch') {
        r.path = destination;
        r.switches.push({ to: destination, reason: line(a.reason, 300), after: seconds(r.entered, now) });
      } else if (action === 'ask') {
        check(r.dialogue.length < 3, '已到三次追问上限，请记录结果。');
        r.dialogue.push({ path: r.path, question: line(a.question, 300), answer: line(a.answer) });
      } else {
        r.entryTime = seconds(r.entered, now);
        r.stage = 'plan';
      }
      break;
    }
    case 'plan':
      r.plan = line(a.plan, 3000);
      check(!echoes(r.plan,r), '方案疑似包含作者原话，请移除引用并用独立表述写明实际操作和结果。');
      r.source = pick(a.source, ['本机规则', '主持人誊录']);
      if (r.names) {
        r.lookup = pick(a.lookup, lookup);
        r.expressed = yes(a.expressed);
      }
      r.refusal = yes(a.refusal);
      r.prompted = yes(a.prompted);
      r.stage = 'blind';
      break;
    case 'blind':
      r.action = line(a.action);
      r.result = line(a.result);
      r.scope = line(a.scope);
      r.stage = 'author';
      break;
    case 'author':
      r.accept = yes(a.accept);
      r.accurate = yes(a.accurate);
      r.actual = line(a.actual);
      r.confused = yes(a.confused);
      r.stage = 'review';
      break;
    case 'review': {
      r.independent = yes(a.independent);
      r.overpromise = yes(a.overpromise);
      r.gap = line(a.gap || '', 1200, r.overpromise);
      if (r.feeling) r.testable = yes(a.testable);
      const flags = [];
      if (r.prompted) flags.push(failures[0]);
      if (r.dialogue.length === 3 && (!r.accept || !r.accurate || !r.independent)) flags.push(failures[1]);
      if (!r.refusal) flags.push(failures[2]);
      if (r.expressed === false) flags.push(failures[3]);
      if (r.confused) flags.push(failures[4]);
      if (!r.accurate) flags.push(failures[6]);
      if (!r.accept) flags.push(failures[7]);
      if (!r.independent) flags.push(failures[8]);
      if (r.overpromise) flags.push(failures[9]);
      finish(s, r, now, flags.length ? 'failed' : 'complete', flags[0] || '', flags);
      break;
    }
    default: throw new Error('步骤无效。');
  }
  return validate(s, s.mode);
}

// 独立复述的唯一输入。此时不把原话、路径、检索或作者答案挂在页面上。
export function blindView(r) {
  check(r.stage === 'blind');
  return { plan: r.plan };
}

export function metrics(rows) {
  const enrolled = rows.filter(r => r.slot);
  const tally = (key, values, subset = rows) => Object.fromEntries(values.map(v => [v, subset.filter(r => r[key] === v).length]));
  const named = enrolled.filter(r => naming.slice(1).includes(r.named));
  const feeling = enrolled.filter(r => r.feeling);
  const agreed = enrolled.filter(r => r.independent && r.accurate && r.accept);
  const both = agreed.filter(r => r.status === 'complete');
  const wrong = rows.filter(r => r.overpromise || r.flags.includes('错承诺')).length;
  function median(list) {
    const sorted = list.filter(Number.isFinite).sort((a,b) => a-b);
    const i = sorted.length >> 1;
    return sorted.length === 0 ? null : sorted.length % 2 ? sorted[i] : (sorted[i-1]+sorted[i])/2;
  }
  function byPath(v) {
    const part = enrolled.filter(r => r.assigned === v);
    return { total: part.length, seconds: median(part.map(r => r.entryTime)),
      understood: both.filter(r => r.assigned === v).length, switched: part.filter(r => r.switches.length).length };
  }
  return {
    total: enrolled.length, completed: enrolled.filter(r => r.status === 'complete').length,
    failed: rows.filter(r => r.status === 'failed').length,
    interrupted: rows.filter(r => r.status === 'interrupted').length,
    joint: both.length, agreed: agreed.length, faithful: enrolled.filter(r => r.accurate).length,
    wrong, unchecked: enrolled.filter(r => r.plan && r.overpromise == null && !r.flags.includes('错承诺')).length,
    median: median(enrolled.filter(r => r.independent != null).map(r => r.duration)),
    groups: tally('audience', groups), device: tally('device', experience),
    novice: enrolled.filter(r => r.jargon === false).length, naming: tally('named', naming),
    named: named.length, lookup: tally('lookup', lookup, named), missingLookup: named.filter(r => !r.lookup).length,
    feeling: feeling.length, testable: feeling.filter(r => r.testable).length,
    paths: {free: byPath('free'), reference: byPath('reference')},
    stops: tally('reason', stops), failures: Object.fromEntries(failures.map(v => [v, rows.filter(r => r.flags.includes(v)).length]))
  };
}

// 白名单导出。绝不复制开放文本、真实时间、自由输入、作品名、方案或设备标识。
function redacted(r) {
  return {
    slot: r.slot ?? null, group: r.group ?? null, status: r.status, stage: r.stageAtEnd,
    flags: r.flags.filter(f => failures.includes(f)), reason: [...stops, ...failures].includes(r.reason) ? r.reason : null,
    seconds: r.duration, entrySeconds: r.entryTime, audience: r.audience, device: r.device, jargon: r.jargon,
    spontaneous: r.named, secondNoted: !!r.extra, assigned: r.assigned, first: r.first,
    switches: r.switches?.map(t => t.to), rounds: r.dialogue?.length,
    pickedWorks: r.picks && new Set(r.picks.map(p => p.gameId)).size, source: r.source,
    lookup: r.lookup, expressed: r.expressed, feeling: r.feeling, testable: r.testable,
    accept: r.accept, accurate: r.accurate, independent: r.independent, confused: r.confused,
    overpromise: r.overpromise, refusal: r.refusal, prompted: r.prompted
  };
}

export function report(s) {
  validate(s, s.mode);
  const hold = s.rows.filter(r => r.group === 'holdout');
  const open = s.frozen && hold.length === 20;
  const analysis = s.rows.filter(r => r.group === 'analysis');
  const early = s.rows.filter(r => !r.slot);
  const test = open ? metrics(hold) : null;
  return {
    version: 1, source: s.mode === 'real' ? '真人' : '合成演练', mode: s.mode,
    realCount: s.mode === 'real' ? count(s) : 0, frozen: s.frozen, analysis: metrics(analysis),
    beforeRaw: metrics(early), holdoutCount: hold.length, holdout: test,
    threshold: s.mode === 'real' ? candidateGate(test) : '未判定',
    rows: s.rows.filter(r => open || r.group !== 'holdout').map(redacted)
  };
}

// 生成器的 applied / gaps / conflicts / questions 可能逐字引用访谈内容。
// 复述稿只接收标题、摘要和待核实项的数量，不能传入这些证据字符串。
export function readerDraft(draft, r) {
  if (!draft?.summary || typeof draft.summary !== 'string') return '';
  const parts = [draft.title, draft.summary].filter(Boolean);
  const open = [['gaps','未覆盖'],['conflicts','有冲突'],['questions','待确认']]
    .filter(([k]) => draft[k]?.length).map(([k,label]) => label + ' ' + draft[k].length + ' 项');
  if (open.length) parts.push(open.join('，') + '。以上未解决的部分不计入可玩范围。');
  parts.push(draft.engine ? '仅为方案，实际可玩范围待验证。' : '暂无可直接试玩的版本。');
  const text = parts.join('\n');
  return echoes(text, r) ? '' : text;
}
function echoes(text, r) {
  const normalize = t => t.normalize('NFKC').replace(/[\s\p{P}]/gu,'').toLowerCase();
  const subject = normalize(text);
  return /原话[「“]|参考来源|作者原句|选择入口/.test(text) ||
    [r.raw,r.note,r.moment,r.outcome,r.reject,...r.dialogue.map(t=>t.answer)].filter(Boolean)
      .some(t=>{const s = normalize(t);return s.length>=8 && subject.includes(s);});
}
export function candidateGate(m) {
  if (!m || m.total !== 20) return '未判定';
  if (m.wrong) return '错承诺，先修复再复测';
  if (m.unchecked) return '仍有方案未核实';
  return m.joint >= 15 ? '达到候选门槛' : '未达到候选门槛';
}

// 仅公开的 40 条合成题的 SHA-256 前 128 位。真人页不加载合成原文。
const publicIds = new Set([
  "eb0cc83e2e9e8f2961536163a0b14067",
  "05cf674c5c7bb208daef98417741fea7",
  "826aa2b59eb68db043def5ea9c8e3ba9",
  "3dc892cd45a351271943b5d98987eb4f",
  "fd029ca2c47b42e603c4bd7d6bb5cb68",
  "e45da5393c5db4fb88038950cd7d5cb9",
  "641fc74af4a7ec8a1bd0baee133d76c2",
  "b2f416b685a1c36b8d2a0de21450b48e",
  "fdd897e5d2b8fae47a469f209c3cf2df",
  "5c4cb49ebcb7fecc61aaefd2039d6c7c",
  "027f2b597559059665fb84504f1f009a",
  "5d1588d4d295364c0618c4f378e0dc55",
  "0d068910d6017e43eac20801309a2dfe",
  "8d3df70415e1e8ee8bce3dd249c382ba",
  "f69dae2f355b6b0a404bc0a57d3dc31d",
  "d5bc734164829b5a70a8e972ee7827b2",
  "8d73e2bb214ccc2b1bc607759471f027",
  "688b4b4950471385f85da1a50e40f5ef",
  "56cedaea34560c28094e6aa79d1dccaf",
  "b1834da6389073beb5aac907bf67156d",
  "3d38432023d3bbaae2b6c3d06735fe9e",
  "b5143d1d4145e305b29fb82cafc3d344",
  "c013528bc1e3d1b7a3ad1e627ec322f8",
  "c2c84da1c3e13b6bc40d0057a53d9a25",
  "49869f9e8d62078b29c01c8c8969c283",
  "b56c49df15a0e906c8f01f15a869d31d",
  "6b1ca07e5d8b1031f0496a3bb9030bd5",
  "a3e49a124570ce5a435466fe70de786f",
  "16efb7e0da84901ac7bd886b77b1d677",
  "5d9968bb27870d025a824233111d71d3",
  "3cf1c067040a8825684828e74c4239b6",
  "664408894c544e4c1ae4423debb01c0d",
  "2d33db5bf8eff77d34790a8dda3c4b58",
  "82e2c6b2c7c27cf925583431af5e39e7",
  "5839f3ca78dfce0945adfc643f56267a",
  "e8a016e2c612795584fada68c8c1501d",
  "7231947192baf4cae3dec45cd0a91e28",
  "ece81c82ab20067e679a58a2c9f062c4",
  "52751aa02f780b5e50398a85e2be1f18",
  "cf8f9e9252785ccde4d35762cfb7a64a"
]);
export async function isPublicFixture(text) {
  const normalized = text.normalize('NFKC').replace(/[\s\p{P}]/gu,'').toLowerCase();
  const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(normalized));
  const id = Array.from(new Uint8Array(hash,0,16),b=>b.toString(16).padStart(2,'0')).join('');
  return publicIds.has(id);
}
