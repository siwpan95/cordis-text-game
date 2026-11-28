import { Context, Service } from 'cordis'
import type { Choice } from './renderer'
import { dirLabel } from './directions'

/**
 * ChoiceUI：可点击行动选项服务（ctx.choices）。
 *
 * 它本身也是一个插件（extends Service）。选项完全由「当前世界状态 + 事件总线」推导：
 *   房间出口 -> 移动；地上物品 -> 拾取；背包物品 -> 使用；再加一组系统指令。
 * 生成后用 ctx.parallel('choices/collect', ...) 让其它插件增删
 * （例如黑暗机制在漆黑时去掉「拾取」选项），因此新增机制无需改动本文件。
 *
 * 关键：选项只携带 command 字符串，点击 = 把该字符串丢回 commands.dispatch，
 * 与键盘输入走完全相同的链路，游戏逻辑零改动。
 */
export class ChoiceUI extends Service {
  static inject = ['world', 'renderer', 'commands', 'npcs']

  constructor(ctx: Context) {
    super(ctx, 'choices')
  }

  /** 生成当前情境下的可选项 */
  async build(): Promise<Choice[]> {
    const { world } = this.ctx
    const room = world.getRoom(world.currentRoom)
    const choices: Choice[] = []

    // 移动：当前房间的每个出口
    for (const dir of Object.keys(room?.exits ?? {})) {
      choices.push({ group: '移动', label: `向${dirLabel(dir)}走`, command: `go ${dir}` })
    }
    // 拾取：当前房间地上「拿得起来」的物品（如铁箱拿不动，就不给按钮）
    for (const id of world.getRoomItems(world.currentRoom)) {
      const def = world.getItem(id)
      if (def?.takeable === false) continue
      choices.push({ group: '拾取', label: `捡起${def?.name ?? id}`, command: `take ${id}` })
    }
    // 细看：拿不动但有描述的陈设（发电机/抽屉这类谜题载体的入口）
    for (const id of world.getRoomItems(world.currentRoom)) {
      const def = world.getItem(id)
      if (def && def.takeable === false) {
        choices.push({ group: '细看', label: `细看${def.name}`, command: `examine ${id}` })
      }
    }
    // 使用：背包里「有行为」的物品（无 onUse 的仍可用键盘输入 use 摆弄）
    for (const id of world.inventory()) {
      const def = world.getItem(id)
      if (!def?.onUse) continue
      choices.push({ group: '使用', label: `使用${def.name}`, command: `use ${id}` })
    }
    // 对话：在场 NPC 的寒暄 + 已解锁话题（Ask/Tell，话题随剧情推进增多）
    const npc = this.ctx.npcs?.npcIn(world.currentRoom)
    if (npc) {
      choices.push({ group: '对话', label: `和${npc.name}聊聊`, command: 'talk' })
      for (const t of this.ctx.npcs.knownTopics(npc.id)) {
        choices.push({ group: '对话', label: t.label, command: `ask ${t.topicId}` })
      }
    }
    // 系统指令（按钮宜少：得分/存档这类低频操作留给键盘输入）
    choices.push({ group: '系统', label: '环顾四周', command: 'look' })
    choices.push({ group: '系统', label: '查看背包', command: 'inventory' })
    choices.push({ group: '系统', label: '帮助', command: 'help' })
    choices.push({ group: '系统', label: '退出游戏', command: 'quit' })

    const state = { choices }
    await this.ctx.parallel('choices/collect', state)
    return state.choices
  }

  /** 取下一步行动：渲染器支持 choose 就用鼠标选项，否则回退文本输入 */
  async next(): Promise<string> {
    const choices = await this.build()
    if (this.ctx.renderer.choose) {
      return this.ctx.renderer.choose('请选择行动（也可直接在下方输入指令）：', choices)
    }
    return this.ctx.renderer.prompt('\n> ')
  }
}
