import type { Context } from 'cordis'

/**
 * give 指令插件：把背包里的物品递给在场的人。
 * 语法：give <物品>（房间唯一 NPC 时可省目标）或 give <物品> to <人名>。
 * 收不收、收下之后发生什么，由 NpcDef.onGive 定义——机制与剧情解耦。
 */
export const giveCommand = {
  name: 'command:give',
  // onGive 回调可能触达 score（赠予计分），一并声明
  inject: ['world', 'renderer', 'commands', 'npcs', 'score'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'give',
      description: '把背包里的物品递给在场的人',
      usage: 'give <物品> [to <人名>]',
      async run(args: string[]) {
        // 解析：give <物品> [to <人名>]；中文「给 潮叔 半封信」亦可
        let toName: string | undefined
        let itemWords: string
        const toIdx = args.findIndex((a) => a.toLowerCase() === 'to')
        if (toIdx >= 0) {
          toName = args.slice(toIdx + 1).join(' ')
          itemWords = args.slice(0, toIdx).join(' ')
        } else if (args.length >= 2 && args[0] !== 'to') {
          // 首词若是在场 NPC 的名字，视为目标；其余是物品
          const maybe = ctx.npcs.find(args[0])
          if (maybe && maybe.roomId === ctx.world.currentRoom) {
            toName = args[0]
            itemWords = args.slice(1).join(' ')
          } else {
            itemWords = args.join(' ')
          }
        } else {
          itemWords = args.join(' ')
        }
        if (!itemWords) {
          ctx.renderer.print('用法：give <物品> [to <人名>]（也可输入「给 潮叔 半封信」）')
          return
        }
        const itemId = ctx.world.findItem(itemWords)
        if (!itemId) {
          ctx.renderer.print(`没有「${itemWords}」这件物品。`)
          return
        }
        if (!ctx.world.hasItem(itemId)) {
          ctx.renderer.print('你身上没有这件物品。')
          return
        }
        let npc = toName ? ctx.npcs.find(toName) : ctx.npcs.npcIn(ctx.world.currentRoom)
        if (!npc || npc.roomId !== ctx.world.currentRoom) {
          ctx.renderer.print('这里没有人可以递东西。')
          return
        }
        const itemName = ctx.world.getItem(itemId)!.name
        if (!npc.onGive) {
          ctx.renderer.print(`${npc.name}摆了摆手：「这东西你留着吧。」`)
          return
        }
        const accepted = npc.onGive(ctx, itemId)
        if (accepted) {
          // 收下了：从背包移除（交出去的东西不再属于玩家）
          ctx.world.removeItem(itemId)
          ctx.emit('game/give', npc.id, itemId)
        } else {
          ctx.renderer.print(`${npc.name}没有收下${itemName}。`)
        }
      },
    }))
  },
}
