import type { Context } from 'cordis'

/** topics 指令插件：列出在场 NPC 当前可问的话题。 */
export const topicsCommand = {
  name: 'command:topics',
  inject: ['world', 'renderer', 'npcs', 'commands'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'topics',
      description: '列出在场的人可问的话题',
      run() {
        const npc = ctx.npcs.npcIn(ctx.world.currentRoom)
        if (!npc) {
          ctx.renderer.print('这里没有人。')
          return
        }
        const topics = ctx.npcs.knownTopics(npc.id)
        if (!topics.length) {
          ctx.renderer.print(`${npc.name}此刻没什么可问的。`)
          return
        }
        ctx.renderer.print(`可问${npc.name}：` + topics.map((t) => t.label.replace(/^问：/, '')).join('、'))
      },
    }))
  },
}
