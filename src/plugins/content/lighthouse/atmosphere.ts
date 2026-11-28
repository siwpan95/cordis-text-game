import type { Context } from 'cordis'
import { STORM_LIMIT } from './constants'

/**
 * 内容插件：雾角灯塔 · 氛围。
 *
 * 调研结论（GoConqr IF 设计要点：描述要「身临其境」）：
 *  - game/turn：阶段性风暴逼近播报 + 倒计时（每 10 回合，不打断行动）；
 *  - room/describe：未通电的楼梯间/灯室，普通模式借闪电看得清（不拦），
 *    硬核模式的拦截由 mechanics:hardcore 的 dark-check 负责。
 */
export const lhAtmospherePlugin = {
  name: 'content:lh-atmosphere',
  inject: ['world', 'renderer'],
  apply(ctx: Context) {
    // 阶段播报：让「天亮倒计时」成为叙事的一部分
    ctx.on('game/turn', (n: number) => {
      if (ctx.world.hasFlag('lamp_lit') || ctx.world.hasFlag('game_ended')) return
      const left = Math.max(0, STORM_LIMIT - n)
      if (n === 15) ctx.renderer.print('（远处传来闷雷。约剩 ' + left + ' 回合，风暴抵达。）')
      else if (n === 30) ctx.renderer.print('（雨点开始砸下来。约剩 ' + left + ' 回合，风暴抵达。）')
      else if (n === 45) ctx.renderer.print('（风把木板窗吹得咯咯响。约剩 ' + left + ' 回合，风暴抵达。）')
      else if (n === 55) ctx.renderer.print('（风暴眼看就到。只剩 ' + left + ' 回合。）')
      else if (n > 0 && n % 10 === 0 && n < 55) {
        ctx.renderer.print('（风暴逼近：约剩 ' + left + ' 回合。每一回合的行动都在倒计时。）')
      }
    })

    // 未通电房间的「半黑暗」：有描述，但氛围上提示未通电（普通模式不拦动作）
    ctx.on('room/describe', (state: { roomId: string; lines: string[] }) => {
      const room = ctx.world.getRoom(state.roomId)
      if (room?.dark && !ctx.world.hasFlag('powered')) {
        state.lines.push('（这里还没通电，一片昏暗——好在闪电一阵一阵，勉强看得清。）')
      }
      if (room?.dark && ctx.world.hasFlag('powered')) {
        state.lines.push('（电灯的光顺着井道洒下来，楼梯亮堂堂的。）')
      }
    })
  },
}
