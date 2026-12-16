import r1 from '../factory/runs/r1/proposal.mjs'
import r2 from '../factory/runs/r2/proposal.mjs'
import r3 from '../factory/runs/r3/proposal.mjs'
import r4 from '../factory/runs/r4/proposal.mjs'
import r5 from '../factory/runs/r5/proposal.mjs'
import r6 from '../factory/runs/r6/proposal.mjs'
import r7 from '../factory/runs/r7/proposal.mjs'
export const jobs=[
{name:'基础航线',kind:'原始版本',text:'每次缓行得一分，快行得两分，在六次行动内拿到九分。',recipe:{},sha:'fc86ba2'},
{name:'多跑两分',kind:'参数修改',text:'把海港通关分数改到十一分，其他全部不变。',recipe:r1,sha:'f251d5ffed7a61b56a466d572fcbfd4070677974df6fa1f746d001eef62f28ad'},
{name:'最后五步',kind:'参数修改',text:'保持九分过关，让玩家最多只有五次行动。',recipe:r2,sha:'7331fee0bbd6bea34c606ed19747a8f5d6e928f1bdef02df42360040921cc314'},
{name:'潮汐与休整',kind:'组件组合',text:'让偶数回合快行有涨潮奖励，同时每次快行后都需要缓行恢复。',recipe:r3,sha:'ba59a95d3993d2dd790882ba39d75540c24ffa154837ec9c047a984257227820'},
{name:'电量与连携',kind:'组件组合',text:'让快行消耗电量、缓行补电，同时连着缓行也有额外奖励。',recipe:r4,sha:'63e29d9bb61abb05227361430a6f4bf07f707cb2f0dcb94fcad16b8ef79d1ec7'},
{name:'借风三连',kind:'新增规则',text:'只有每次刚好接出缓行、快行、快行这三个连续动作时，第三步才额外获得三分。',recipe:r5,sha:'1a9eb772f59bd1822a683cd697c863b70e07b4f07ce9e09336664218a8bc1640'},
{name:'首段奖励',kind:'新增规则',text:'第一次连续三次缓行就奖四分，全局只能领一次，后面再凑齐也不发。',recipe:r6,sha:'114478c7e9c8c14180eda91243bf84eb8e7206590616931cff6c7f8c88d71fad'},
{name:'山野接力',kind:'跨作品迁移',text:'把海港的三步连招搬到茶山，奖励降为两分，并让玩家最多只有五次行动，旧作保持原样。',recipe:r7,sha:'c1ba257de579ce2952a7fffdb04905213da1e235d17b2393a31e9a0d3d9291cb'}
]
