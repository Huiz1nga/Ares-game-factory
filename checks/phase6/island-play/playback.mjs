// 与 phase5c 同名的导入入口。核心可单独使用，不加载旧回放的其他引擎。
export * from './index.mjs'
export {virtualClock,runKeyboard} from '../../phase5c/playback.mjs'
