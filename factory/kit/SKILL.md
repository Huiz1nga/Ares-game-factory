---
name: zaochang-rule-author
description: 为造场首轮自动制作生成一个可执行、可验证的私有交互方案。
---
只读此说明与同目录 rules.mjs。新建指定输出目录下唯一作品 proposal.mjs，默认导出 JS 对象字面量，仅写有变化的字段。无需其它文件或美术。平台负责浏览器渲染、音效、重玩。不得读取其他题或文件、不得查网络，不要向其他窗口交流，不使用工具获取历史。你与其他作者共享文件夹，不动他人内容。
每轮 A 缓行 +1，B 快行 +2，达到目标立刻胜利，回合用尽仍未到则失败。主题默认 route、目标 goal 默认9、回合 limit 默认6。最简可用配置 export default {goal:8}。主题枚举 route 海港、garden 茶山、grid 回廊。组件 modules 为既有组件键数组，按 rules.mjs 内 components 定义。优先仅修改要求的参数。再考虑用现成组件组合。只有需求无法表达时才写新逻辑，增加 rule 简短中文说明和 bonus(s,key) 纯函数，返回本步额外分数整数（含0或负数）。s 为行动前的只读状态，history 为已发生的有效动作字母串，turn 是已用回合，key 是本次输入。禁止引入依赖、读写存储、计算时间、网络和其他副作用。无需要维持默认值，不改变题目未提及的部分。
可在指定输出目录内用 node --input-type=module -e 导入 ../../kit/rules.mjs 的 create(recipe) 和 replay(recipe,'AB') 验证。写完只回报相对文件名和验证过的输入。不得向其他人索要答案。