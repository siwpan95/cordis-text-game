import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · 谜题门禁与计分挂接。
 *
 * 门禁走 world/before-move 聚合事件（锁着的大门 / 顶在墙上的书架），
 * 拾取计分走 game/take 事件——不碰 take/go 指令源码，全插件化。
 * 计分共 12 项，每项 1 分（调研结论：统一粒度让「x/12」有进度意义）。
 */
export const lhPuzzlesPlugin = {
  name: 'content:lh-puzzles',
  inject: ['world', 'score'],
  apply(ctx: Context) {
    ctx.score.setMax(12)

    // ---- 初始摆放 ----
    const P = (itemId: string, roomId: string) => ctx.effect(() => ctx.world.placeItem(itemId, roomId))
    P('door', 'causeway')
    P('jar', 'cottage')
    P('shelf', 'bedroom')
    P('bed', 'bedroom')
    P('painting', 'foyer')
    P('generator', 'store')
    P('oilbarrel', 'store')
    P('lens', 'lamp')
    P('lampbase', 'lamp')
    P('igniter', 'lamp')
    P('glass', 'lamp')
    P('letter', 'cottage')
    P('cloth', 'cottage')
    P('funnel', 'store')
    P('oilcan', 'store')
    P('diary', 'bedroom')
    P('watch', 'vault')
    P('logbook', 'vault')

    // ---- 门禁：灯塔大门（拿钥匙前锁死） ----
    ctx.on('world/before-move', (s: { direction: string; gate: { blocked: boolean; reason?: string } }) => {
      if (ctx.world.currentRoom === 'causeway' && s.direction === 'north' && !ctx.world.hasFlag('tower_open')) {
        s.gate.blocked = true
        s.gate.reason = '灯塔的橡木大门锁得死死的。锁孔锈绿——这扇门得用钥匙开。（守塔人把钥匙托给了谁？）'
      }
      if (ctx.world.currentRoom === 'bedroom' && s.direction === 'north' && !ctx.world.hasFlag('vault_open')) {
        s.gate.blocked = true
        s.gate.reason = '旧书架顶在北墙，纹丝不动。'
      }
    })

    // ---- 拾取计分（game/take 事件，take 指令无感知） ----
    ctx.on('game/take', (itemId: string) => {
      const AWARDS: Record<string, string> = {
        oilcan: '收起空油壶',
        funnel: '收起铁皮漏斗',
        cloth: '找到鹿皮布',
        letter: '拿走半封信',
      }
      const reason = AWARDS[itemId]
      if (reason) ctx.score.award(reason)
    })
  },
}
