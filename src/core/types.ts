/**
 * 全局类型增强：把我们的服务与自定义事件挂到 Cordis 的 Context / Events 上。
 * 只要本文件被编译进项目（tsconfig 已 include src），增强即对全局生效。
 */
import type { Context } from 'cordis'
import type { World, WorldState } from './world'
import type { CommandRegistry } from './commands'
import type { Renderer, Choice } from './renderer'
import type { ChoiceUI } from './choices'
import type { TurnService } from './turns'
import type { ScoreService } from './score'
import type { NpcService, NpcDef } from './npc'

declare module 'cordis' {
  interface Context {
    world: World
    renderer: Renderer
    commands: CommandRegistry
    choices: ChoiceUI
    turns: TurnService
    score: ScoreService
    npcs: NpcService
  }

  interface Events {
    'game/quit': () => void
    'game/move': (from: string, to: string) => void
    'game/take': (itemId: string) => void
    /** 每回合一次（指令成功执行后）：张力机制（燃尽/潮汐/天亮）监听此事件 */
    'game/turn': (n: number) => void
    /**
     * 黑暗可见性聚合：任何插件可置 gate.blocked=true 并给 reason，
     * World.takeItem / examine 依此拦截（World 不关心什么是「黑」）。
     */
    'world/dark-check': (s: { roomId: string; gate: { blocked: boolean; reason?: string } }) => void
    /** 移动拦截聚合：潮汐/门禁等机制可置 gate.blocked=true */
    'world/before-move': (s: { direction: string; gate: { blocked: boolean; reason?: string } }) => void
    /** 房间描述聚合：各插件可往 lines 中追加内容（如黑暗、物品、NPC 等） */
    'room/describe': (state: { roomId: string; lines: string[] }) => void
    /** 可点击选项聚合：各插件可往 choices 中增删（如黑暗时去掉「拾取」） */
    'choices/collect': (state: { choices: Choice[] }) => void
    /** 得分广播：echo 插件据此打印反馈 */
    'score/awarded': (reason: string, points: number) => void
    /** 玩家把物品递给 NPC（give 指令触发；收不收由 NpcDef.onGive 决定） */
    'game/give': (npcId: string, itemId: string) => void
    /** 结局结算（剧情插件触发一次；endings 监听后收尾） */
    'game/end': (endingId: string) => void
  }
}

export type { WorldState, NpcDef }
