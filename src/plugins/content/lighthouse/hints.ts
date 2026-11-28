import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · 分层提示系统。
 *
 * 调研结论（intfiction.org「Hint Systems Good and Bad」）：
 *  - 分层：模糊→具体，最后一档合起来即最小攻略；
 *  - 提示可选、不带惩罚（普通模式）；提示带角色口吻（潮叔），
 *    「让人用完提示反而更喜欢这个游戏」；
 *  - 只提示「当前卡点」，且谜题遇到后随时可问；
 *  - 提示档位用 flags 存储（hint:<node>:<n>）——天然随存档走。
 */
const NODE_ORDER = ['door', 'power', 'oil', 'lens', 'ignite', 'vault'] as const

/** 按当前进度判定「当前卡点」 */
function currentNode(c: Context): string | null {
  const w = c.world
  if (!w.hasFlag('tower_open')) return 'door'
  if (!w.hasFlag('powered')) return 'power'
  if (!w.hasFlag('oiled')) return 'oil'
  if (!w.hasFlag('lens_clean')) return 'lens'
  if (!w.hasFlag('lamp_lit')) return 'ignite'
  if (!w.hasFlag('vault_open')) return 'vault'
  return null
}

/** 各卡点的三档提示（潮叔口吻） */
const HINTS: Record<string, string[]> = {
  door: [
    '「大门的钥匙？守灯哥那种人，要紧东西从不放在身上。」',
    '「去小巷找潮叔聊聊——先问问他守塔人的事。他认信物，不认生人。」',
    '「小屋桌上那半封信，拿去给潮叔看看（give letter）。他就明白了。」',
  ],
  power: [
    '「发电机立在储物间，就是摇柄口空着。」',
    '「摇柄不在储物间。守塔人爱把工具藏在生活区——去小屋转转。」',
    '「小屋的腌菜缸盖上压着东西。细看腌菜缸（examine jar），掀开就是摇柄。」',
  ],
  oil: [
    '「灯座干得发亮，一点油星都没有。」',
    '「漏斗和空油壶都在储物间，油桶里还有小半桶灯油。」',
    '「在储物间用漏斗（use funnel）把油装进油壶，再把油壶带到灯室灌进灯座（use oilcan_full）。」',
  ],
  lens: [
    '「透镜蒙着灰，光打不出来，擦透它才能照远。」',
    '「小屋窗边的针线篮里有块鹿皮——守塔人擦镜头的老伙计。」',
    '「捡起鹿皮布，去灯室用鹿皮（use cloth）把透镜擦透。」',
  ],
  ignite: [
    '「电、油、镜——三样都齐了，就差最后一口气。」',
    '「点火杆就立在灯座旁。」',
    '「在灯室用点火杆（use igniter），拉下去，灯就亮了。」',
  ],
  vault: [
    '「灯亮了？雾角镇欠你一声谢。不过这塔还藏着一件事。」',
    '「守塔人的日记里念叨『星图』：灯室玻璃罩上刻着一幅，卧室书架第二层有个空缺。」',
    '「细看书架（examine shelf）拿到星图残页，回到卧室把残页按进空缺（use chart）。」',
  ],
}

export const lhHintsPlugin = {
  name: 'content:lh-hints',
  inject: ['world', 'renderer', 'commands'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.commands.register({
      name: 'hint',
      description: '潮叔给点提示（分层：越问越明白）',
      usage: 'hint（也可输入「提示」）',
      run() {
        const node = currentNode(ctx)
        if (!node) {
          ctx.renderer.print('潮叔磕了磕烟锅：「该做的你都做完了，娃娃。剩下的，是海的事。」')
          return
        }
        // 档位：从 flags 里数已到第几层
        let level = 1
        for (let n = HINTS[node].length; n >= 2; n--) {
          if (ctx.world.hasFlag(`hint:${node}:${n}`)) { level = n; break }
        }
        const text = HINTS[node][level - 1]
        ctx.renderer.print('潮叔蹲在檐下吐了口烟：' + text)
        if (level < HINTS[node].length) {
          ctx.world.addFlag(`hint:${node}:${level + 1}`)
        }
      },
    }))
  },
}
