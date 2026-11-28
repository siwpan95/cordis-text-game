import { Context, Service } from 'cordis'

/**
 * ScoreService：计分服务（ctx.score）。
 *
 * 调研结论（intfiction.org 资深作者共识）：
 *  - 每个里程碑 1 分 > 任意分值——否则「35/40」时玩家不知道还剩几件事；
 *  - 计分三用途：进度感、完成满足感、引导玩家行为（这里引导探索与追问）；
 *  - 总分挂钩结局与排名（结局由剧情插件的 endings 决定）。
 *
 * 同一 reason 只记一次（award 幂等），所以重复触发不会刷分。
 */
export class ScoreService extends Service {
  private awards = new Map<string, number>()
  private maxScore = 0

  constructor(ctx: Context) {
    super(ctx, 'score')
  }

  /** 内容插件声明满分（score 命令显示 x/N） */
  setMax(n: number): void {
    this.maxScore = Math.max(this.maxScore, n)
  }
  get max(): number {
    return this.maxScore
  }

  /** 记一个里程碑（幂等：同 reason 只记一次）。返回是否新得分。 */
  award(reason: string, points = 1): boolean {
    if (this.awards.has(reason)) return false
    this.awards.set(reason, points)
    this.ctx.emit('score/awarded', reason, points)
    return true
  }

  has(reason: string): boolean {
    return this.awards.has(reason)
  }

  total(): number {
    let t = 0
    for (const p of this.awards.values()) t += p
    return t
  }

  /** 进度百分比（无满分声明时按比例 0~100） */
  percent(): number {
    if (this.maxScore > 0) return Math.min(100, Math.round((this.total() / this.maxScore) * 100))
    return 100
  }

  /** 按分数给称号（结局展示用；剧情可覆盖 rankFor）；无计分剧情显示 — */
  rank(): string {
    if (this.maxScore === 0) return '—'
    const p = this.percent()
    if (p >= 90) return '雾角镇传奇'
    if (p >= 70) return '称职的守塔人'
    if (p >= 40) return '冒失的帮手'
    return '路过的访客'
  }

  reset(): void {
    this.awards.clear()
  }

  // ---- 存档切片 ----
  exportState(): { awards: [string, number][]; max: number } {
    return { awards: [...this.awards.entries()], max: this.maxScore }
  }
  restoreState(s: { awards: [string, number][]; max: number }): void {
    this.awards = new Map(s.awards)
    this.maxScore = s.max
  }
}
