import { choices, edits, vocabulary, unsupported } from './rules.mjs';

const slots = new Map(Object.entries(choices).flatMap(([key, tags]) => tags.map(tag => [tag, key])));
export function slotOf(tag) {
  return slots.get(tag);
}

const number = /(?<![0-9零一二两三四五六七八九十百])(?:[0-9]+(?:\.[0-9]+)?|[零一二两三四五六七八九十百]+)(?![0-9零一二两三四五六七八九十百])/g;
const countTags = new Map([['三', 'short'], ['3', 'short'], ['五', 'normal'], ['5', 'normal'], ['七', 'long'], ['7', 'long']]);
const duration = /^(?:分钟|秒钟?|小时|分半|分内|天|步数?|次机会|条命|次重试|次失误|次出错|次失败|局内)/;
const unit = /^(?:个(?:目标|订单|光环|晶石|宝石|水晶|星星|果子)?|份(?:订单)?|枚|件|颗|粒|道|杯|张(?:订单)?|笔(?:订单)?|单(?!人)|关(?!系)|次(?:收集|采收|过关)|座|圈|组|块|朵|双|项|个数|目标|订单|光环|晶石|宝石)/;

// 数字必须与计数目标相连。三分钟、两个人、三款参考均不能生成三件目标。
function countTokens(clause) {
  const tokens = [];
  for (const match of clause.matchAll(number)) {
    const n = match[0];
    const before = clause.slice(0, match.index).trimEnd();
    const after = clause.slice(match.index + n.length).trimStart();
    // 地块、果树和人物是场景数量，不能替代交单数。
    if (/^(?:块(?:菜地|土地|田地|农田|地|田|空地|钱)|棵|片(?:地|田)|亩|个(?:地块|田地|菜地|农田|果园))/.test(after)) continue;
    // A world prop or participant count is independent of the level's completion target.
    if (/^(?:个|位|名)?(?:朋友|好友|同伴|玩家|队友|访客|搭档|小伙伴|同学|人(?:同时|在线|一起|联机|合[作力]|玩|的|$))/.test(after)) continue;
    if (/^(?:座|个|块|片|间|栋|幢)(?:小|大|浮空|无人|海上|漂浮|空中|神秘|荒)?(?:岛|塔|楼|村庄|城|世界|建筑|房|花园|森林|小镇|基地|大陆)/.test(after)
      && !/(?:收集|完成|穿过|目标(?:数)?|集齐|占领)\s*$/.test(before)) continue;
    const period = after.match(duration)?.[0];
    const measure = after.match(unit)?.[0];
    if (/^(?:个人|玩家|个朋友|个同学|个角色|个小时|个游戏|个玩法|个参考|个颜色|个配色|个画面|个风格|个版本|个步骤|个按钮|个故事|个模式|个选择|个小店|个店|个农场|个菜园|个方格|个格子|个迷宫|个(?:轻松|休闲|简单|好玩|有趣|能|可以|新的|带|想|不|像|让|小|大|快|慢))/.test(after)) continue;
    const anchored = /(?:目标(?:数(?:量)?)?|数量|收集|集齐|捡到|拾取|完成|交付|收到|拿到|拿齐|收齐|穿过|接够|改成|改为|调到|调成|设为)(?:是|为|要|到|[:：=])?\s*$/.test(before);
    if (period) {
      if (n === '一' && ['天','次机会','条命','步','次失误','次出错','次失败'].includes(period)) continue;
      tokens.push({ index: match.index, term: n + period, reason: '不能指定精确时长、步数或重试次数', key: 'limit' });
      continue;
    }
    if (!measure && !anchored) continue;
    if (!measure && /^(?:款|人|名|个|[a-zA-Z]|[%倍])/.test(after)) continue;
    // “做一个游戏”“来一局”是量词，不是过关条件。
    if (n === '一' && !anchored && (!measure || /^(个|道|份|关|组|件)$/.test(measure))) continue;
    if (/^次机会/.test(after) || /^(?:一点|一次|一条|一款|一局|一把)/.test(n + after)) continue;
    const term = clause.slice(match.index, match.index + n.length + (measure ? clause.slice(match.index + n.length).indexOf(measure) + measure.length : 0));
    if (/^(?:改成|改为|换成|变成|调到|改到|改至)/.test(clause.slice(match.index + term.length).trimStart())) continue;
    const tag = countTags.get(n);
    tokens.push({ index: match.index, term, tag, numeric: true,
      reason: tag ? undefined : '目标数只能选 3、5 或 7，没把这个数字自动取整', key: 'count:' + n });
  }
  return tokens;
}

function collect(clause) {
  const tokens = countTokens(clause);
  function add(pattern, values) {
    for (const match of clause.matchAll(pattern)) {
      tokens.push({ index: match.index, term: match[0], ...values });
    }
  }
  // 单独提取交付方式，避免“不要自动交货”误伤整个经营玩法。
  add(/自动(?:帮我|给我|替我)?(?:交货|发货|交单|提交订单|交付订单|交付|送货|出单)/g,
    { delivery: 'automatic', reason: '订单需要手动发货，没有自动交货功能' });
  add(/(?:手动|自己|亲自)(?:点|点击|确认)?(?:交货|发货|交单|提交订单|交付订单|交付|送货|出单)/g,
    { delivery: 'manual', reason: '手动交单只在采收配货里可用' });
  add(/(?:[0-9一二三四五六七八九十两]+)块(?:菜地|土地|田地|农田|地|田|空地)/g,
    { plots: true, reason: '只能按订单采收，不能设置地块数量' });
  for (const [tag, pattern, note] of edits) add(pattern, { tag, edit: true, note });
  for (const [pattern, reason] of unsupported) add(pattern, { reason, key: pattern.source });
  for (const [tag, pattern] of vocabulary) add(pattern, { tag });
  // 只消费一次匹配区间，避免“太简单”又被解释成“简单”。
  tokens.sort((a,b) => a.index - b.index || b.term.length - a.term.length);
  const result = [];
  let end = 0;
  for (const t of tokens) {
    if (t.index < end) continue;
    result.push(t);
    end = t.index + t.term.length;
  }
  return result;
}

const markers = /不能没有|不能不要|不能少|缺一不可|一定不能|绝对不能|不要(?!紧)|不想要?|不需要|不喜欢|不必|没有|没必要|没(?!有)|无(?:需|须)?(?!限|数|比|论|敌)|不愿意?|不允许|不考虑|不接受|不能有?|不希望|不准|不可(?:以)?|不用|不要有|不是|别(?:再|用|有|做|来|给|让|搞|要)?|禁止|拒绝|排除|去掉|取消|去除|避免|舍弃|无须|无需|放弃|不再|不(?!但|仅|止|只|如|错|过|太)|必须(?:要|保留|有)?|务必|一定(?:要|得)?(?:保留)?|非要|只能|锁定|硬性要求|必选|必需|必不可少|坚持|绝对要|就要|只要|最好|尽量|可以考虑|有就(?:更)?好|可选|偏好|最好能|倾向|如果可以|希望|我想|想要?|想玩|喜欢|改成|换成|换为|保留|而是|需要|要|来个|还是|但是|不过|但/g;
const negative = /^(?:一定不能|绝对不能|没|无|不|别|禁止|拒绝|排除|去掉|取消|去除|避免|舍弃|无需|无须|放弃)/;
const hard = /^(?:不能没有|不能不要|不能少|缺一不可|必须|务必|一定|非要|只能|锁定|硬性要求|必选|必需|必不可少|坚持|绝对要|就要|只要)/;
const soft = /^(?:最好|尽量|可以考虑|有就|可选|偏好|倾向|如果可以)/;

function scope(prefix, tail, inherited, last) {
  const all = [...prefix.matchAll(markers)];
  let cue = all.at(-1)?.[0];
  if (['保留','需要','要','想要'].includes(cue) && all.some(m => hard.test(m[0]))) cue = all.findLast(m => hard.test(m[0]))[0];
  const suffix = last && tail.match(/^(?:也|都|就|我|的)?(?:绝对)?(不要了?|不需要|不想要|不喜欢|不行|不可以|就算了|算了|去掉|排除|禁止|免了|别要|必须(?:保留)?|不能少|一定要|必选|有就(?:更)?好|可选|就好|就行)(?:吧|了|的|啊|哈)?$/)?.[1];
  if (suffix) cue = /^(?:就算了|算了|免了)/.test(suffix) ? '不要' : suffix;
  if (!cue && !prefix.replace(/以及|还有|并且|再加上|加上|同时|跟着|或是|或者|和|跟|或|及|也|与|又|、|的|都|并|\s/g, '')) return inherited;
  if (cue && hard.test(cue)) return 'must';
  if (cue && negative.test(cue)) return 'exclude';
  return cue && soft.test(cue) ? 'soft' : 'prefer';
}

const specificPenalty = /清零|从头|一命|一错|原地再试|重开|重来/;
const clarifyGarden = /种田|种地|种菜|种花|种植|种庄稼|种果树|农场|开.*店|经营小店|种农作物/;

function asRequest(t, priority, source) {
  const slot = slotOf(t.tag);
  const req = { ...t, slot, priority, source, from: 'text' };
  if (priority !== 'exclude' && slot) {
    if (specificPenalty.test(t.term)) req.note = '这里只调整失误后能否再试，不承诺具体复活位置或清零方式';
    if (clarifyGarden.test(t.term)) req.note = '只能先试采收和配货，暂时没有播种生长或完整的开店经营';
    if (/抄近|捷径|走近|绕远|小路/.test(t.term)) req.note = '这里只有选道和控速，暂时没有抄近路的时间收益';
    if (/迷宫|捡|收集|水晶|宝石|寻宝/.test(t.term) && slot === 'engine') req.note = '方格里收集的是晶石，暂时不能指定地图或收集物';
    if (t.numeric && /杯|圈|朵|果子|星星/.test(t.term)) req.note = '这个数只用作通关目标，不能改成指定物品或圈数';
  }
  // 明确的目标数优先于“短一点”。硬要求之间从不靠权重裁决。
  req.rank = priority === 'must' ? 100 : priority === 'soft' ? 10 : t.numeric ? 70 : t.edit ? 60 : 40;
  return req;
}

export function parse(text) {
  const requests = [];
  const unknown = [];
  for (const part of text.normalize('NFKC').split(/[\n\r,;。!?！？，；]+/)) {
    const clause = part.trim();
    if (!clause) continue;
    const tokens = collect(clause);
    if (!tokens.length) {
      if (clause.replace(/我想|想玩|想|做一?个|做|来|给我|帮我|请|这次|就好|就|要|一个|小游戏|游戏|试玩|看看|吧|都行|随便|谢谢|能不能|可以吗|的|原创|手机上?|能玩|玩|\s/g, '')) unknown.push(clause);
      continue;
    }
    const together = clause.match(/都(必须(?:保留)?|必选|要保留|不能少|不要(?:了)?|不想要|别用|去掉)$/)?.[1];
    let end = 0, lastPriority = 'prefer';
    for (const [i,t] of tokens.entries()) {
      const prefix = clause.slice(end, t.index).trim();
      end = t.index + t.term.length;
      const tail = clause.slice(end).trim();
      // “不要战斗的解谜”只排除战斗。“不要战斗和解谜”则同时排除两者。
      const previous = tokens[i - 1];
      const newSubject = previous && slotOf(previous.tag) !== slotOf(t.tag) && (!prefix || prefix === '的');
      const inherited = lastPriority === 'exclude' && newSubject ? 'prefer' : lastPriority;
      let priority = scope(prefix, tail, inherited, i === tokens.length - 1);
      if (together) priority = /^(?:不要|不想|别|去掉)/.test(together) ? 'exclude' : 'must';
      // “别太难”表示排除严格判定，不能被后面的偏好覆盖。
      let token = t;
      if (t.edit && /^(?:别|不要|不用|不想|不需要)?太/.test(t.term)
        && (/^(?:别|不要|不用|不想|不需要)/.test(t.term) || /(?:不想要|不要|不想|别|不用|不)$/.test(prefix))) {
        const opposite = { calm: 'brisk', brisk: 'calm', strict: 'forgiving', forgiving: 'strict' };
        if (t.note || !opposite[t.tag]) {
          priority = 'prefer';
        } else {
          token = { ...t, tag: opposite[t.tag] };
          priority = 'exclude';
        }
      }
      const start = i ? tokens[i - 1].index + tokens[i - 1].term.length : 0;
      const linked = previous && (!prefix || /^(?:和|与|、|的|或|以及|也|再|还有)$/.test(prefix));
      const phrase = linked && clause.length <= 24 ? clause
        : clause.slice(start, end + (i === tokens.length - 1 && tail.length < 10 ? tail.length : 0)).trim().slice(-36);
      const source = '原话「' + phrase + '」';
      requests.push(asRequest(token, priority, source));
      if (t.delivery || (t.plots && priority !== 'exclude')) {
        requests.push({ ...asRequest({ tag: 'garden', term: t.term }, 'prefer', source), implied: true, rank: 5 });
      }
      if (t.term === '轻松') requests.push(asRequest({ ...t, tag: 'forgiving' }, priority, source));
      if (priority !== 'exclude' && t.numeric) {
        const tag = /单$/.test(t.term) ? 'garden' : /光环$/.test(t.term) ? 'route' : /(晶石|宝石|水晶)$/.test(t.term) ? 'grid' : null;
        if (tag) requests.push(asRequest({ tag, term: t.term }, priority, source));
      }
      if (i === tokens.length - 1 && /(?:必须|一定要|务必|非要|锁定)(?!保留$).+/.test(tail)) unknown.push(tail);
      lastPriority = priority;
    }
  }
  return { requests, unknown };
}
