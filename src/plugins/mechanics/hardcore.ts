import type { Context } from 'cordis'
import { LANTERN_OIL, TIDE_PERIOD, TIDE_DURATION } from '../content/lighthouse/constants'

/**
 * 机制插件：硬核模式（可选挂载）。
 *
 * 张力三件套（用户指定：张力机制做成硬核难度，普通模式不挂载即无压力）：
 *  1) 油灯燃尽：楼梯间/灯室未通电时是真黑暗（dark-check 拦截 take/examine），
 *     必须点黄铜油灯；灯油约 30 回合烧尽，可在储物间对着油桶补油；
 *  2) 潮汐：每 35 回合涨潮 6 回合，防波堤双向断行；
 *  3) 更短的天亮时限：结局插件读 hardcore 标记，把风暴倒计时从 60 收紧到 45。
 *
 * 卸载本插件 → 油灯消失、黑暗与潮汐全部消失——机制即插件。
 */
export const hardcorePlugin = {
  name: 'mechanics:hardcore',
  inject: ['world', 'renderer'],
  apply(ctx: Context) {
    ctx.world.addFlag('hardcore')

    // ---- 油灯（仅硬核存在） ----
    ctx.effect(() => ctx.world.defineItem({
      id: 'lantern', name: '黄铜油灯', takeable: true,
      description: '门厅墙上的黄铜油灯，玻璃罩擦得干净。油量还够烧一阵——在储物间对着油桶 use 油灯可补满。',
      onUse(c: Context) {
        if (c.world.currentRoom === 'store') {
          // 在油桶旁补油
          setOil(LANTERN_OIL)
          c.renderer.print('你拧开油灯底座，从油桶里补满灯油。玻璃罩里的火苗安安稳稳。')
          return
        }
        if (c.world.hasFlag('lantern_lit')) {
          c.renderer.print(`油灯亮着，还能烧约 ${oilLeft} 回合。`)
          return
        }
        c.world.addFlag('lantern_lit')
        setOil(LANTERN_OIL)
        c.renderer.print('你划亮火柴，点起油灯。昏黄的光晕推开黑暗——记得省着烧。')
      },
    }))
    ctx.effect(() => ctx.world.placeItem('lantern', 'foyer'))

    let oilLeft = LANTERN_OIL
    const setOil = (n: number) => { oilLeft = n }

    // ---- 黑暗拦截：未通电且油灯未亮时，楼梯间/灯室真黑 ----
    ctx.on('world/dark-check', (s: { roomId: string; gate: { blocked: boolean; reason?: string } }) => {
      const room = ctx.world.getRoom(s.roomId)
      if (room?.dark && !ctx.world.hasFlag('powered') && !ctx.world.hasFlag('lantern_lit')) {
        s.gate.blocked = true
        s.gate.reason = '这里黑得伸手不见五指。没有光源，你什么也拿不了、什么也看不清。（门厅墙上有一盏油灯。）'
      }
    })

    // 黑暗描述替换（比普通模式的「半黑暗」更狠：只给一句）
    ctx.on('room/describe', (state: { roomId: string; lines: string[] }) => {
      const room = ctx.world.getRoom(state.roomId)
      if (room?.dark && !ctx.world.hasFlag('powered') && !ctx.world.hasFlag('lantern_lit')) {
        state.lines.length = 0
        state.lines.push(`【${room.name}】`)
        state.lines.push('黑得伸手不见五指。')
        state.lines.push('（没有光源什么都做不了——门厅墙上挂着一盏油灯。）')
      } else if (room?.dark && !ctx.world.hasFlag('powered') && ctx.world.hasFlag('lantern_lit')) {
        state.lines.push(`（油灯的光圈只有一步宽，还能烧约 ${oilLeft} 回合。）`)
      }
    })

    // ---- 燃尽倒计时 ----
    ctx.on('game/turn', () => {
      if (!ctx.world.hasFlag('lantern_lit')) return
      oilLeft--
      if (oilLeft === 5) ctx.renderer.print('（油灯的火苗矮下去了，还剩 5 回合。）')
      if (oilLeft <= 0) {
        ctx.world.removeFlag('lantern_lit')
        setOil(LANTERN_OIL)
        ctx.renderer.print('噗——油灯燃尽了，黑暗涌回来。')
      }
    })

    // ---- 潮汐 ----
    let tideLeft = 0
    ctx.on('game/turn', (n: number) => {
      if (n % TIDE_PERIOD === 0 && tideLeft <= 0) {
        tideLeft = TIDE_DURATION
        ctx.world.addFlag('tide_high')
        ctx.renderer.print('（涨潮了！浪头盖上防波堤面，此刻过堤就是喂海。约 6 回合后退潮。）')
      } else if (tideLeft > 0) {
        tideLeft--
        if (tideLeft <= 0) {
          ctx.world.removeFlag('tide_high')
          ctx.renderer.print('（潮水退了，防波堤重新露出来。）')
        }
      }
    })
    ctx.on('world/before-move', (s: { direction: string; gate: { blocked: boolean; reason?: string } }) => {
      if (ctx.world.currentRoom === 'causeway' && ctx.world.hasFlag('tide_high')) {
        s.gate.blocked = true
        s.gate.reason = '浪头正盖着堤面，此刻过堤就是喂海。等潮退。'
      }
    })
    ctx.on('room/describe', (state: { roomId: string; lines: string[] }) => {
      if (state.roomId === 'causeway' && ctx.world.hasFlag('tide_high')) {
        state.lines.push('（潮位高企，堤面时隐时现。）')
      }
    })
  },
}
