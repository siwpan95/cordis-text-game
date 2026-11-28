import type { Context } from 'cordis'
import { dirLabel, zhDir } from '../../core/directions'

/**
 * go 指令插件：前往某个方向。
 * 支持英文（north/n）、中文（北/南/东/西/上/下）方向；移动前广播
 * before-move 拦截事件（潮汐等机制用），成功后自动 look 新房间。
 */
export const goCommand = {
  name: 'command:go',
  inject: ['world', 'renderer', 'commands'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'go',
      description: '前往某个方向',
      usage: 'go <方向>（north/n/北/南/东/西/上/下）',
      aliases: ['move', 'walk'],
      async run(args: string[]) {
        const raw = args[0]
        if (!raw) {
          ctx.renderer.print('用法：go <方向>（北/南/东/西/上/下，或 north/n/s/e/w/up/down）')
          return
        }
        const dir = zhDir(raw)
        const r = await ctx.world.tryMove(dir)
        if (!r.ok) {
          ctx.renderer.print(r.reason!)
          return
        }
        ctx.renderer.print(`你向${dirLabel(dir)}走去……`)
        await ctx.commands.dispatch('look')
      },
    }))
  },
}
