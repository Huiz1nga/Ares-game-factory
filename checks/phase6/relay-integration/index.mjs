// 审查入口。应用侧只需 adapter.mjs 的纯展示接口，回放供测试工具使用。
export * from './adapter.mjs'
export {winScript,makeDriver} from './replay.mjs'
