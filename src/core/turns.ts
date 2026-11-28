import { Context, Service } from 'cordis'

/**
 * TurnService：回合计数服务（ctx.turns）。
 *
 * game-loop 每次成功执行指令后调用 tick()，本服务广播 game/turn 事件。
 * 张力机制（硬核模式的油灯燃尽、潮汐、天亮时限）全部监听该事件实现，
 * 普通模式不挂对应插件即无压力——机制与主循环解耦。
 */
export class TurnService extends Service {
  private n = 0

  constructor(ctx: Context) {
    super(ctx, 'turns')
  }

  get count(): number {
    return this.n
  }

  tick(): void {
    this.n++
    this.ctx.emit('game/turn', this.n)
  }

  set(count: number): void {
    this.n = Math.max(0, count)
  }

  reset(): void {
    this.n = 0
  }

  // ---- 存档切片 ----
  exportState(): { count: number } {
    return { count: this.count }
  }
  restoreState(s: { count: number }): void {
    this.n = s.count
  }
}
