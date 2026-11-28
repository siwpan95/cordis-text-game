import type { Context } from 'cordis'

/**
 * talk 指令插件：与在场 NPC 交谈。
 * 打印开场白 + 当前可问话题列表（调研结论：话题菜单与自由输入要一致，
 * 玩家才会形成「先 talk 再 ask」的习惯）。
 */
export const talkCommand = {
  name: 'command:talk',
  inject: ['world', 'renderer', 'commands', 'npcs'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'talk',
      description: '与在场的人交谈',
      usage: 'talk（也可输入「对话」「聊聊」）',
      run() {
        const npc = ctx.npcs.npcIn(ctx.world.currentRoom)
        if (!npc) {
          ctx.renderer.print('这里没有人可以说话。')
          return
        }
        const greet = npc.greet(ctx)
        if (greet) ctx.renderer.print(greet)
        const topics = ctx.npcs.knownTopics(npc.id)
        if (topics.length) {
          ctx.renderer.print('可以问：' + topics.map((t) => t.label.replace(/^问：/, '')).join('、'))
          ctx.renderer.print('（输入「问 <话题>」；也可以直接点按钮）')
        } else {
          ctx.renderer.print('（此刻似乎没什么可问的。）')
        }
      },
    }))
  },
}
