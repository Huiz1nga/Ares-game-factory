/** Parabox 联调草案 • alpine-line / tour22-create + tour22-night
 * 仅供 TypeScript 接入参考。运行时仍须校验当前实例、来源、字段和版本。
 */
export type Course = 'tour' | 'summit' | 'skyline' | 'dash' | 'glide' | 'free'
export type GroundSport = 'ski' | 'board' | 'bike'
export type Sport = GroundSport | 'wing'
export type Rules = {
  course: Course
  sport: GroundSport
  scene: 'sunset' | 'blue'
  speed: number     // integer 12..36 m/s
  gateWidth: number // integer 6..16 m
  target: number    // integer 4..24, short course only
}
export type HostToGame =
  | { type: 'ZAOCHANG_HELLO' | 'ZAOCHANG_PING' | 'ZAOCHANG_RESUME' | 'ZAOCHANG_RESTART' | 'ZAOCHANG_DISPOSE' }
  | { type: 'ZAOCHANG_PAUSE', paused?: boolean }
  | { type: 'ZAOCHANG_APPLY_RULES', requestSeq: number, rules: Partial<Rules> }
export type GameToHost = { slug: 'alpine-line' } & (
  | { type: 'ZAOCHANG_READY' | 'ZAOCHANG_STARTED', rules: Rules }
  | { type: 'ZAOCHANG_PAUSED', paused: boolean }
  | { type: 'ZAOCHANG_END', win: boolean, timeMs: number, score: number, passed: number, course: Course, ruleKey: string }
  | { type: 'ZAOCHANG_DISPOSED' }
  | { type: 'ZAOCHANG_RULES_CHANGED', requestSeq: number, rules: Rules, pendingRestartKeys: (keyof Rules)[], nextRules: Rules }
  | { type: 'ZAOCHANG_RULES_REJECTED', requestSeq: number }
  | { type: 'ALPINE_SPORT', sport: Sport }
  | { type: 'ALPINE_PRACTICE', sport: Sport, status: 'ready' | 'playing' | 'finished' }
)
