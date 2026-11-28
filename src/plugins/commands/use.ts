import type { Context } from 'cordis'

/**
 * use 指令插件：使用背包里的物品，或当前房间里的陈设（发电机/点火杆/大门…）。
 * 物品是否「有用」由 ItemDef.onUse 决定——把行为数据化、插件化。
 * 陈设的使用受可见性约束（黑暗中摸不到开关）；背包物品不受限（摸黑也能点火把）。
 */
export const useCommand = {
  name: 'command:use',
  // onUse 回调可能触达 score/npcs（剧情在行为里计分/改话题），一并声明
  inject: ['world', 'renderer', 'commands', 'score', 'npcs'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'use',
      description: '使用背包里的物品或眼前的陈设',
      usage: 'use <物品>',
      aliases: ['u'],
      async run(args: string[]) {
        const q = args[0]
        if (!q) {
          ctx.renderer.print('用法：use <物品>（也可输入「用 鹿皮布」）')
          return
        }
        const id = ctx.world.findItem(q)
        if (!id) {
          ctx.renderer.print(`没有「${q}」这件物品。`)
          return
        }
        const def = ctx.world.getItem(id)!
        const inBag = ctx.world.hasItem(id)
        const inRoom = ctx.world.getRoomItems(ctx.world.currentRoom).includes(id)
        if (!inBag && !inRoom) {
          ctx.renderer.print('你身上没有这件物品，眼前也没有。')
          return
        }
        if (!inBag && inRoom) {
          // 陈设：黑暗中无法操作
          const ok = await ctx.world.canInspect()
          if (!ok.ok) {
            ctx.renderer.print(ok.reason!)
            return
          }
        }
        if (!def.onUse) {
          ctx.renderer.print(`你试着摆弄${def.name}，但什么也没发生。`)
          return
        }
        await def.onUse(ctx)
      },
    }))
  },
}
