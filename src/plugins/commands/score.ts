import type { Context } from 'cordis'

/**
 * score 指令插件 + 得分回显监听（调研结论：得分要及时给反馈，
 * 「数字上涨」本身就是满足感；每个里程碑 1 分，x/N 直接告诉玩家进度）。
 */
export const scoreCommand = {
  name: 'command:score',
  inject: ['renderer', 'score', 'commands'],
  apply(ctx: Context) {
    // 回显：任何来源的得分（谜题/对话/探索）都即时打印
    ctx.effect(() => ctx.on('score/awarded', (reason: string, points: number) => {
      ctx.renderer.print(`【得分 +${points}】${reason}（当前 ${ctx.score.total()}/${ctx.score.max}）`)
    }))

    ctx.effect(() => ctx.commands.register({
      name: 'score',
      description: '查看当前得分与进度',
      usage: 'score（也可输入「得分」）',
      run() {
        const t = ctx.score.total()
        const m = ctx.score.max
        const pct = m > 0 ? Math.round((t / m) * 100) : 100
        ctx.renderer.print(`得分：${t}/${m}（${pct}%）· 称号：${ctx.score.rank()}`)
      },
    }))
  },
}
