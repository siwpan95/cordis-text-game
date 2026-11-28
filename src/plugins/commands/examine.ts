import type { Context } from 'cordis'

/**
 * examine 指令插件：细看一件物品（背包或当前房间均可，含不可拾取的陈设）。
 * IF 标配动作——谜题线索常藏在「拿不起来的东西」的描述里。
 * 可见性走 world/dark-check 聚合事件，黑暗机制对 look/take/examine 一视同仁。
 */
export const examineCommand = {
  name: 'command:examine',
  // onExamine 回调可能触达 score/npcs（揭示物件/计分），一并声明
  inject: ['world', 'renderer', 'commands', 'score', 'npcs'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'examine',
      description: '细看一件物品或陈设',
      usage: 'examine <物品>',
      aliases: ['x', 'inspect'],
      async run(args: string[]) {
        const q = args.join(' ')
        if (!q) {
          ctx.renderer.print('用法：examine <物品>（也可输入「细看 火把」）')
          return
        }
        // 先查背包，再查当前房间（含拿不动的陈设）
        let id = ctx.world.inventory().find((i) => ctx.world.getItem(i)!.name === q)
          ?? ctx.world.inventory().find((i) => i === q)
        let inRoom = false
        if (!id) {
          id = ctx.world.findInRoom(q)
          inRoom = !!id
        }
        if (!id) {
          // 兜底：全定义里找（提示玩家这东西不在手边/眼前）
          id = ctx.world.findItem(q)
          if (id) {
            const name = ctx.world.getItem(id)!.name
            ctx.renderer.print(`你翻遍全身，也没找到${name}——它不在这里。`)
            return
          }
          ctx.renderer.print(`这里没有「${q}」。`)
          return
        }
        if (inRoom) {
          const ok = await ctx.world.canInspect()
          if (!ok.ok) {
            ctx.renderer.print(ok.reason!)
            return
          }
        }
        const def = ctx.world.getItem(id)
        ctx.renderer.print(def?.description ?? `关于「${q}」没什么特别的。`)
        ctx.world.addFlag(`examined:${id}`)
        // 细看钩子：剧情插件借此揭示暗藏的物件/线索
        if (def?.onExamine) await def.onExamine(ctx)
      },
    }))
  },
}
