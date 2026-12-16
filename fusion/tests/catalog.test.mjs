import { test } from 'node:test';
import assert from 'node:assert/strict';
import { games } from '../../library/catalog.mjs';
import { compile } from '../index.mjs';

// 正式目录 + 合成输入。按公开标签取真实时刻，不假设时刻编号或排列方式。
function choose(gameId, tag, priority = 'prefer') {
  const game = games.find(g => g.id === gameId);
  const moment = game?.moments.find(m => m.tag === tag);
  assert.ok(moment, gameId + ' 缺时刻 ' + tag);
  return { gameId, momentId: moment.id, priority };
}

const expected = {
  route: ['engine','route'], garden: ['engine','garden'], grid: ['engine','grid'],
  short: ['target',3], long: ['target',7], strict: ['forgiving',false], forgiving: ['forgiving',true],
  calm: ['pace','calm'], brisk: ['pace','brisk'], neon: ['palette','neon'], ink: ['palette','ink'],
  mint: ['palette','mint'], dusk: ['palette','dusk'],
};

test('正式入口逐个覆盖目录里的时刻和三种优先级', () => {
  for (const game of games) {
    for (const moment of game.moments) {
      const { tag, label } = moment;
      for (const priority of ['prefer','must','exclude']) {
        const picks = [{ gameId: game.id, momentId: moment.id, priority }];
        const text = expected[tag]?.[0] === 'engine' ? '' : '选路';
        const p = compile({text,picks});
        const note = game.title + ' ' + label + ' ' + priority;
        assert.doesNotMatch(p.title + p.summary, /《|》/);
        if (tag === 'unsupported' && priority !== 'exclude') {
          assert.ok(p.gaps.some(s => s.includes(game.title) && s.includes(label)), note);
          assert.ok(!p.applied.some(s => s.includes(label)),note);
          assert.equal(p.engine, priority === 'must' ? null : 'route',note);
          continue;
        }
        assert.ok(p.applied.some(s => s.includes(game.title) && s.includes(label)),note);
        if (tag === 'unsupported') continue;
        const [slot, value] = expected[tag];
        const selected = slot === 'engine' ? p.engine : p.params[slot];
        if (priority === 'exclude') assert.notEqual(selected, value, note);
        else assert.equal(selected, value, note);
      }
    }
  }
});

test('三款独立贡献可单独移除，同一款可用多个时刻', () => {
  const picks = [choose('E2','garden'),choose('F1','neon'),choose('F1','brisk'),choose('G7','short')];
  const full = compile({picks});
  assert.equal(full.engine,'garden');
  assert.deepEqual(full.params,{palette:'neon',pace:'brisk',forgiving:true,target:3});
  assert.equal(full.applied.length,4);
  assert.deepEqual(full.gaps,[]);
  assert.deepEqual(full.questions,[]);
  const drop = i => compile({picks:picks.filter((_,j) => i !== j)});
  assert.equal(drop(0).engine,null);
  assert.deepEqual(drop(1).params,{...full.params,palette:'dusk'});
  assert.deepEqual(drop(2).params,{...full.params,pace:'calm'});
  assert.deepEqual(drop(3).params,{...full.params,target:5});
  assert.deepEqual(compile({ picks:picks.filter(p => p.gameId !== 'F1') }).params,
    {...full.params,palette:'dusk',pace:'calm'});
  const same = compile({text:'薄荷配色，采收',picks:[choose('E2','mint'),choose('E2','garden')]});
  assert.equal(same.applied.filter(s => s.includes('相同依据')).length,2);
});

test('目录锁定和原话禁用不得相互覆盖', () => {
  for (const [text, picks] of [
    ['走格子，不要霓虹',[choose('F1','neon','must')]],
    ['种菜，必须有墨线',[choose('B3','ink','exclude')]],
    ['必须走格子',[choose('E2','garden','must')]],
    ['解谜',[choose('F1','brisk','must'),choose('SKY','calm','must')]],
    ['别太快的订单游戏',[choose('F1','brisk','must')]],
  ]) {
    const p = compile({text,picks});
    assert.equal(p.engine,null,text);
    assert.ok(p.conflicts.length && p.questions.length,text);
  }
  const soft = compile({ text:'没爽感', picks:[choose('C1','grid'), choose('SKY','calm','must')] });
  assert.equal(soft.engine,'grid');
  assert.equal(soft.params.pace,'calm');
  assert.match(soft.gaps.join(''),/没爽感/);
});

test('零参考全组合，三种玩法的四维参数都能由原话控制', () => {
  let tested = 0;
  for (const [mode,engine] of [['选路','route'],['接单','garden'],['走格子','grid']])
  for (const [color,palette] of [['暮色','dusk'],['墨线','ink'],['薄荷','mint'],['霓虹','neon']])
  for (const [speed,pace] of [['慢节奏','calm'],['快节奏','brisk']])
  for (const [penalty,forgiving] of [['允许失误',true],['严格',false]])
  for (const target of [3,5,7]) {
    const text = [mode,color,speed,penalty,'目标' + target].join('，');
    const p = compile({ text, picks:[] });
    assert.equal(p.engine,engine,text);
    assert.deepEqual(p.params,{palette,pace,forgiving,target},text);
    assert.equal(p.gaps.length+p.questions.length+p.conflicts.length,0,text);
    tested++;
  }
  assert.equal(tested,144);
});
