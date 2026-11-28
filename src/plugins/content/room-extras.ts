import type { Context } from 'cordis'

/**
 * 内容插件：黑暗机制（演示 Cordis 事件总线）。
 *
 * 它监听三类事件：
 *  1) 'world/dark-check'：房间 dark 且未点灯时，拦截 take/examine（拿不到也看不清）；
 *  2) 'room/describe'：把描述替换成“一片漆黑”；
 *  3) 'choices/collect'：漆黑时移除「拾取」类选项——看不见的东西不该点得到。
 * look / go / take / examine 指令完全不知道黑暗机制的存在——
 * World 本体也不关心什么是「黑」：拦不拦，全由本插件通过聚合事件说了算。
 */
export const roomExtrasPlugin = {
  name: 'content:darkness',
  inject: ['world'],
  apply(ctx: Context) {
    ctx.on('world/dark-check', (s: { roomId: string; gate: { blocked: boolean; reason?: string } }) => {
      const room = ctx.world.getRoom(s.roomId)
      if (room?.dark && !ctx.world.hasFlag('torch_lit')) {
        s.gate.blocked = true
        s.gate.reason = '四周太黑了，你什么也摸不到。'
      }
    })

    ctx.on('room/describe', (state: { roomId: string; lines: string[] }) => {
      const room = ctx.world.getRoom(state.roomId)
      if (room?.dark && !ctx.world.hasFlag('torch_lit')) {
        state.lines.length = 0
        state.lines.push(`【${room.name}】`)
        state.lines.push('这里一片漆黑，伸手不见五指，你什么也看不见。')
        state.lines.push('（也许需要一点光源？）')
      }
    })

    ctx.on('choices/collect', (state: { choices: { label: string; command: string }[] }) => {
      const room = ctx.world.getRoom(ctx.world.currentRoom)
      if (room?.dark && !ctx.world.hasFlag('torch_lit')) {
        state.choices = state.choices.filter((c) => !c.command.startsWith('take '))
      }
    })
  },
}
