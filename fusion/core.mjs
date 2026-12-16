import { choices, names, counts, modes } from './rules.mjs';
import { parse, slotOf } from './parse.mjs';

const priorityNames = { must: '必须', prefer: '想要', exclude: '不要' };
const dimensions = { engine: '玩法', palette: '配色', pace: '节奏', forgiving: '失误处理', target: '目标数' };
const unique = values => [...new Set(values)];
const list = terms => unique(terms).join('、');
const sources = rows => list(rows.map(r => r.source));
const alternatives = tags => unique(tags.map(t => names[t])).join('，还是');

function readPicks(picks, games, out) {
  if (!Array.isArray(picks)) {
    out.gaps.push('没读到有效的参考列表。');
    out.questions.push('要重新选参考，还是清空后只用原话？');
    return null;
  }
  const ids = unique(picks.map(p => p?.gameId).filter(id => typeof id === 'string'));
  if (ids.length > 3) {
    out.conflicts.push('这次选了 ' + ids.length + ' 款，最多同时用 3 款。同款的多个时刻只算一款。');
    out.questions.push('想保留哪三款？请先移除多出的参考。');
    return null;
  }
  const rows = [];
  const seen = new Set();
  for (const [i, pick] of picks.entries()) {
    const { gameId, momentId, priority } = pick ?? {};
    const game = games.find(g => g.id === gameId);
    const moment = game?.moments?.find(m => m.id === momentId);
    if (!game || !moment || typeof priority !== 'string' || !Object.hasOwn(priorityNames, priority)) {
      out.gaps.push('第 ' + (i + 1) + ' 项参考的作品、时刻或优先级无效，没有采用。');
      out.questions.push('请重新选择失效的参考，或者先移除它，好吗？');
      continue;
    }
    const id = JSON.stringify([gameId, momentId]);
    if (seen.has(id + priority)) continue;
    seen.add(id + priority);
    const source = '《' + game.title + '》「' + moment.label + '」（' + priorityNames[priority] + '）';
    const slot = moment.tag === 'normal' ? undefined : slotOf(moment.tag);
    rows.push({
      slot, tag: moment.tag, priority, source, from: 'pick', key: id,
      rank: priority === 'must' ? 100 : 30,
      reason: slot ? undefined : '这个时刻只供研究，还没有可试玩的规则',
    });
  }
  return rows;
}

// 每项选择只影响一个维度。先执行排除和锁定，再比较其余偏好。
// 两个同级的核心玩法不能在一个原型内实现，交还用户选择。
function decide(slot, rows) {
  const denied = new Set(rows.filter(r => r.priority === 'exclude').map(r => r.tag));
  const allowed = choices[slot].filter(tag => !denied.has(tag));
  const required = unique(rows.filter(r => r.priority === 'must').map(r => r.tag));
  const options = rows.filter(r => r.priority !== 'exclude' && !denied.has(r.tag));
  const rank = options.reduce((best,r) => Math.max(best,r.rank), 0);
  const top = unique(options.filter(r => r.rank === rank).map(r => r.tag));
  const fallback = slot === 'engine' ? null : allowed[0];
  const clash = required.find(tag => denied.has(tag));
  if (clash) return { issue: 'veto', clash, allowed };
  if (required.length > 1) return { issue: 'both', top: required, allowed };
  if (!allowed.length) return { issue: 'none', allowed };
  if (slot === 'engine' && top.length > 1) return { issue: 'both', top, allowed };
  return { value: top[0] ?? fallback, top, allowed };
}

function reportConflict(slot, rows, result, out) {
  const { issue, clash, top } = result;
  const axis = dimensions[slot];
  if (issue === 'veto') {
    const involved = rows.filter(r => r.tag === clash && ['must','exclude'].includes(r.priority));
    out.conflicts.push(sources(involved) + '同时要求保留和排除“' + names[clash] + '”。');
    out.questions.push('“' + names[clash] + '”要保留还是去掉？');
  } else if (issue === 'none') {
    out.conflicts.push(sources(rows) + '排除了所有可选的' + axis + '。');
    out.questions.push('愿意放开哪一项限制？可选' + list(choices[slot].map(t => names[t])) + '。');
  } else {
    const involved = rows.filter(r => top.includes(r.tag) && r.priority !== 'exclude');
    out.conflicts.push(sources(involved) + '给了不同的' + axis + '，一局只能选一种。');
    out.questions.push('这次先试' + alternatives(top) + '？');
  }
}

// 只移除当前时刻，用同一套裁决重新计算其维度，不靠文案推测差异。
function without(slot, rows, row, value) {
  const others = rows.filter(r => r !== row);
  const next = decide(slot, others);
  if (next.issue) return '去掉后要重新选' + dimensions[slot];
  if (!next.value) return '去掉后要先选玩法';
  if (next.value !== value) return '去掉后改为' + names[next.value];
  if (others.some(r => r.tag === value && r.priority !== 'exclude')) return '去掉后仍有相同依据';
  if (choices[slot][0] === value && slot !== 'engine') return '和默认值相同，去掉后不变';
  return '去掉后这次选择不变';
}

function reportChoices(slot, rows, result, out) {
  const { value, top } = result;
  if (top.length > 1) {
    out.questions.push('先按“' + names[value] + '”试。你更喜欢' + alternatives(top) + '？');
  }
  // 合并同一句里指向同一结果的近义词；每个参考时刻仍单独保留。
  const written = new Set();
  for (const row of rows) {
    const { source, tag, priority, note } = row;
    if (row.implied) continue;
    const excluded = priority === 'exclude';
    const key = tag + ':' + priority;
    if (row.from === 'text' && written.has(key) && !note) continue;
    if (row.from === 'text') written.add(key);
    if (!excluded && tag !== value) {
      const denied = rows.find(r => r.tag === tag && r.priority === 'exclude');
      const why = denied ? '已被' + denied.source + '排除' : '本次先用“' + names[value] + '”';
      out.gaps.push(source + '对应“' + names[tag] + '”，' + why + '。');
      continue;
    }
    const effect = excluded
      ? '排除“' + names[tag] + '”' + (value ? '，选用“' + names[value] + '”' : '')
      : names[value];
    const change = row.from === 'pick' ? '。' + without(slot, rows, row, value) : '';
    out.applied.push(source + ' → ' + effect + change + '。');
    if (note && !excluded) out.gaps.push(source + '，' + note + '。');
  }
}

function reportLimits(rows, engine, out) {
  let blocked = false;
  const keyOf = r => r.from === 'pick' ? r.key : r.term;
  const denied = new Map(rows.filter(r => r.priority === 'exclude').map(r => [keyOf(r), r]));
  for (const r of rows) {
    if (engine === 'garden' && r.delivery === 'automatic' && r.priority === 'exclude') {
      out.applied.push(r.source + ' → 配好货后由你手动发货，不会自动交单。');
      continue;
    }
    const fixed = engine === 'garden' && r.delivery === 'manual'
      ? '订单需要手动发货'
      : fixedRules[engine]?.find(([pattern]) => pattern.test(r.term))?.[1];
    if (fixed) {
      if (r.priority === 'exclude') {
        out.conflicts.push(r.source + '和当前玩法冲突，' + fixed + '。');
        out.questions.push('愿意接受“' + fixed + '”，还是换个玩法？');
      } else {
        out.applied.push(r.source + ' → ' + fixed + '。');
      }
      continue;
    }
    const veto = denied.get(keyOf(r));
    if (r.priority === 'exclude') {
      if (r.from === 'pick') out.applied.push(r.source + ' → 不采纳这个研究时刻，去掉后参数不变。');
      else out.applied.push(r.source + ' → 这项不列入试玩要求。');
      continue;
    }
    if (veto && r.priority === 'must') {
      out.conflicts.push(r.source + '和' + veto.source + '要求相反。');
      out.questions.push('这项要保留还是排除？');
    }
    out.gaps.push(r.source + '，' + r.reason + '。');
    if (r.numeric && r.priority !== 'soft') {
      out.questions.push('目标数可以换成 3、5 或 7 吗？');
      blocked = true;
    } else if (r.priority === 'must') {
      out.questions.push(r.source + '还做不到，愿意先去掉这项要求再试吗？');
      blocked = true;
    }
  }
  return blocked;
}

// 游戏内固定存在的机制不能靠调参数排除。
const fixedRules = {
  garden: [[/^(倒计时|限时|计时|时间限制|时间压力)$/, '每单都有倒计时，不能关闭']],
  grid: [[/^(限步|步数限制|规定步数)$/, '收集晶石有步数限制']],
};

function describe(engine, params) {
  const [title, play] = modes[engine];
  const goal = { route: '道光环', garden: '笔订单', grid: '颗晶石' }[engine];
  const pressure = {
    route: ['航速较慢', '航速较快'],
    garden: ['每单时间更宽裕', '每单时间更紧'],
    grid: ['有更多步数可用', '可用步数更少'],
  }[engine][Number(params.pace === 'brisk')];
  const cost = params.forgiving ? '失误后还有重试机会' : '失误就结束这一局';
  const summary = play + '，目标是 ' + params.target + ' ' + goal + '。' + names[params.palette] + '，' + pressure + '，' + cost + '。';
  return { title, summary };
}

function finish(out) {
  for (const field of ['applied', 'gaps', 'conflicts', 'questions']) out[field] = unique(out[field]);
  return out;
}

// 依赖注入只供本地规则测试。工作台入口始终由 index.mjs 接正式目录。
export function compileWithCatalog(input, games) {
  const out = {
    title: '先选一个动作', summary: '说说你想在游戏里做什么，选参考也行。', engine: null,
    params: { palette: 'dusk', pace: 'calm', forgiving: true, target: 5 },
    applied: [], gaps: [], conflicts: [], questions: [],
  };
  const { text = '', picks = [] } = input ?? {};
  const picked = readPicks(picks, games, out);
  if (!picked || out.gaps.length || typeof text !== 'string') {
    if (typeof text !== 'string') {
      out.gaps.push('没读到有效的文字。');
      out.questions.push('能用一句话再说一遍想法吗？');
    }
    out.title = '请检查输入';
    out.summary = '这次还没有生成试玩方案。';
    return finish(out);
  }
  const { requests, unknown } = parse(text);
  const rows = [...requests, ...picked];
  let blocked = false;
  for (const clause of unknown) {
    out.gaps.push('原话「' + clause.slice(0, 42) + '」还没对应到可试玩的改动。');
    if (/必须|务必|非要|锁定|一定要|不可少|必选/.test(clause)) {
      blocked = true;
      out.questions.push('这条必须保留的要求，能用一个具体动作说明吗？');
    }
  }
  const selected = {};
  for (const slot of Object.keys(choices)) {
    const group = rows.filter(r => r.slot === slot);
    const result = decide(slot, group);
    if (result.issue) reportConflict(slot, group, result, out);
    else {
      selected[slot] = result.value;
      reportChoices(slot, group, result, out);
    }
  }
  const { engine, palette, pace, forgiving, target } = selected;
  if (palette) out.params.palette = palette;
  if (pace) out.params.pace = pace;
  if (forgiving) out.params.forgiving = forgiving === 'forgiving';
  if (target) out.params.target = counts[target];
  if (reportLimits(rows.filter(r => !r.slot), engine, out)) blocked = true;
  if (out.conflicts.length) {
    out.title = '有些要求放不到一起';
    out.summary = '请先选定冲突的部分，其他选择可以保留。';
  } else if (blocked) {
    out.title = '有一项还做不到';
    out.summary = '先确认能否调整要求，再开始试玩。';
  } else if (!engine) {
    const allowed = choices.engine.filter(tag => !rows.some(r => r.tag === tag && r.priority === 'exclude'));
    if (rows.length || unknown.length) out.gaps.push('还没确定这一局的核心动作。');
    out.questions.unshift('想先试' + alternatives(allowed) + '？');
  } else {
    Object.assign(out, describe(engine, out.params), { engine });
  }
  return finish(out);
}
