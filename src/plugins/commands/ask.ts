import type { Context } from 'cordis'

/**
 * ask 指令插件：向在场 NPC 打听话题（Ask/Tell）。
 * 语法：ask <话题>（房间只有一个人时可省）或 ask <人名> <话题>。
 * 话题匹配：先精确 id，再 keywords 子串；命中后执行 reply（台词可改 flags、
 * 经 mentions 解锁后续话题——「知道问什么」本身是谜题的一环）。
 */
export const askCommand = {
  name: 'command:ask',
  // 话题 reply 回调可能触达 score（问出真相计分），一并声明
  inject: ['world', 'renderer', 'commands', 'npcs', 'score'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'ask',
      description: '向在场的人打听某件事',
      usage: 'ask <话题> 或 ask <人名> <话题>',
      async run(args: string[]) {
        if (!args.length) {
          ctx.renderer.print('用法：ask <话题>（先用 talk 看看能问什么）')
          return
        }
        let npc = ctx.npcs.npcIn(ctx.world.currentRoom)
        let topic = args.join(' ')
        // 两段式：ask <人名> <话题>
        if (args.length >= 2) {
          const byName = ctx.npcs.find(args[0])
          if (byName && byName.roomId === ctx.world.currentRoom) {
            npc = byName
            topic = args.slice(1).join(' ')
          }
        }
        if (!npc) {
          ctx.renderer.print('这里没有人可以打听。')
          return
        }
        const hit = ctx.npcs.matchTopic(npc, topic)
        if (!hit || !ctx.npcs.knows(npc.id, hit.id)) {
          // 兜底台词必须有——问了没准备的话题也要有合理解答
          ctx.renderer.print(npc.fallback ?? `${npc.name}摇了摇头，没接话。`)
          return
        }
        await hit.reply(ctx)
        // mentions 链：这段话解锁了新话题，提示玩家有东西可问
        if (hit.mentions?.length) {
          const fresh = hit.mentions.filter((t) => ctx.npcs.knownTopics(npc!.id).some((v) => v.topicId === t))
          if (fresh.length) {
            ctx.renderer.print('（你感觉到，还可以再问问别的。）')
          }
          for (const t of hit.mentions) ctx.npcs.unlock(npc.id, t)
        }
      },
    }))
  },
}
