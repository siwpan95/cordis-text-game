/**
 * 共享入口：按「一切皆插件」的顺序把整套游戏挂载到一个 Context 上。
 * index.ts（终端）与 web.ts（网页）唯一的区别是 renderer 参数——
 * 渲染层、剧情、机制全部是插件，挂载清单本身就是游戏说明书。
 *
 * 环境变量 / 参数：
 *  - GAME=cellar        回到旧示例剧情「迷雾地窖」（默认为灯塔新剧情）
 *  - HARDCORE=1 或 --hardcore   硬核模式（油灯燃尽 + 潮汐 + 更短的风暴倒计时）
 */
import { Context, Service } from 'cordis'
import './core/types'
import type { Renderer } from './core/renderer'
import { World } from './core/world'
import { CommandRegistry } from './core/commands'
import { ChoiceUI } from './core/choices'
import { TurnService } from './core/turns'
import { ScoreService } from './core/score'
import { NpcService } from './core/npc'
import { gameLoop } from './plugins/game-loop'
import { lookCommand } from './plugins/commands/look'
import { goCommand } from './plugins/commands/go'
import { takeCommand } from './plugins/commands/take'
import { examineCommand } from './plugins/commands/examine'
import { useCommand } from './plugins/commands/use'
import { inventoryCommand } from './plugins/commands/inventory'
import { giveCommand } from './plugins/commands/give'
import { talkCommand } from './plugins/commands/talk'
import { askCommand } from './plugins/commands/ask'
import { topicsCommand } from './plugins/commands/topics'
import { scoreCommand } from './plugins/commands/score'
import { saveloadPlugin } from './plugins/commands/saveload'
import { helpCommand } from './plugins/commands/help'
import { quitCommand } from './plugins/commands/quit'
import { greetCommand } from './plugins/commands/greet'
// 旧示例剧情（迷雾地窖）：保留在仓，演示「换剧情 = 换内容插件」
import { mapPlugin } from './plugins/content/map'
import { itemsPlugin } from './plugins/content/items'
import { roomExtrasPlugin } from './plugins/content/room-extras'
import { extrasPlugin } from './plugins/content/extras'
// 新剧情（雾角灯塔）
import { lighthouseStory, lhProloguePlugin } from './plugins/content/lighthouse'
import { hardcorePlugin } from './plugins/mechanics/hardcore'

export type GameRendererCtor = new (ctx: Context) => Service & Renderer

export async function mountGame(ctx: Context, RendererCtor: GameRendererCtor, opts: { hardcore?: boolean } = {}): Promise<void> {
  // 浏览器构建里没有 process：网页版固定灯塔剧情，硬核用 ?hardcore 开启
  const envGame = typeof process !== 'undefined' ? process.env?.GAME : undefined
  const argvHardcore = typeof process !== 'undefined' && !!process.argv?.includes('--hardcore')
  const webHardcore = typeof location !== 'undefined' && location.search.includes('hardcore')
  const game = envGame === 'cellar' ? 'cellar' : 'lighthouse'
  const hardcore = opts.hardcore ?? (argvHardcore || webHardcore || (typeof process !== 'undefined' && process.env?.HARDCORE === '1'))

  // ---- 核心服务 ----
  await ctx.plugin(World)
  await ctx.plugin(CommandRegistry)
  await ctx.plugin(ChoiceUI)
  await ctx.plugin(TurnService)
  await ctx.plugin(ScoreService)
  await ctx.plugin(NpcService)
  await ctx.plugin(RendererCtor)

  // ---- 指令（每个都是插件；中文输入在 dispatch 入口归一化） ----
  await ctx.plugin(lookCommand)
  await ctx.plugin(goCommand)
  await ctx.plugin(takeCommand)
  await ctx.plugin(examineCommand)
  await ctx.plugin(useCommand)
  await ctx.plugin(inventoryCommand)
  await ctx.plugin(giveCommand)
  await ctx.plugin(talkCommand)
  await ctx.plugin(askCommand)
  await ctx.plugin(topicsCommand)
  await ctx.plugin(scoreCommand)
  await ctx.plugin(helpCommand)
  await ctx.plugin(quitCommand)

  // ---- 剧情（内容也是插件） ----
  if (game === 'cellar') {
    await ctx.plugin(greetCommand)
    await ctx.plugin(mapPlugin)
    await ctx.plugin(itemsPlugin)
    await ctx.plugin(roomExtrasPlugin)
    await ctx.plugin(extrasPlugin)
  } else {
    for (const p of lighthouseStory) await ctx.plugin(p)
    await ctx.plugin(lhProloguePlugin)
    if (hardcore) await ctx.plugin(hardcorePlugin)
  }

  // ---- 存档（在剧情之后挂载：restart 基线 = pristine 开局状态） ----
  await ctx.plugin(saveloadPlugin)

  // ---- 主循环 ----
  await ctx.plugin(gameLoop)
}
