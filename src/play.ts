/**
 * CLI 剧情演示器：非交互跑完整个游戏流程，实时打印完整文字实录。
 *
 * 与 smoke（断言验证）不同，本命令是「可读的通关实录」——
 * 像攻略录像一样展示一条完整路线怎么走：对话链、谜题拒绝、
 * 透明度清单、结局结算，全部如实输出。
 *
 * 用法：
 *   npm run play                 # 灯塔剧情 · 普通模式 · 真结局路线（含真相+暗室）
 *   npm run play -- --hardcore   # 灯塔剧情 · 硬核模式 · 高效路线（45 回合内点亮）
 *   npm run play -- --cellar     # 旧剧情「迷雾地窖」完整通关
 */
import { Context, Service } from 'cordis'
import type { Renderer } from './core/renderer'
import './core/types'
import { World } from './core/world'
import { CommandRegistry } from './core/commands'
import { ChoiceUI } from './core/choices'
import { TurnService } from './core/turns'
import { ScoreService } from './core/score'
import { NpcService } from './core/npc'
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
import { mapPlugin } from './plugins/content/map'
import { itemsPlugin } from './plugins/content/items'
import { roomExtrasPlugin } from './plugins/content/room-extras'
import { extrasPlugin } from './plugins/content/extras'
import { lighthouseStory } from './plugins/content/lighthouse'
import { hardcorePlugin } from './plugins/mechanics/hardcore'

/** 实时输出渲染器：把游戏输出原样打到 stdout */
class TranscriptRenderer extends Service implements Renderer {
  constructor(ctx: Context) {
    super(ctx, 'renderer')
  }
  print(t: string) {
    console.log(t)
  }
  async prompt() {
    return ''
  }
  close() {}
}

// ---- 剧本 ----

/** 旧剧情「迷雾地窖」：两步谜题完整通关 */
const cellarScript = [
  'look',
  'take torch',
  'north',
  'down',
  'take treasure', // 黑暗中被拦（dark-check 事件）
  'use torch',
  'take treasure',
  'take key',
  'use key',
  'take gem',
  'up',
  'inventory',
]

/**
 * 灯塔普通模式：真结局「守塔人」完整路线。
 * 含演示性质的动作：分层提示 ×2、锁门拒绝、漏斗顺序提示、
 * 点火杆透明度清单、日记/怀表/日志三条真相线索。
 */
const lighthouseScript = [
  'look',
  'north',
  'talk',
  'hint', 'hint', // 潮叔分层提示（模糊→具体）
  '问 风暴',
  '问 望潮号',
  '问 守塔人',
  '问 钥匙',
  'west',
  'take letter',
  'take cloth',
  '细看 腌菜缸', // 揭示摇柄
  'take crank',
  'east',
  '给 潮叔 半封信', // 中文 give → 钥匙 + 解锁真相话题
  '问 三年前的事',
  'north',
  'north', // 大门锁着（before-move 门禁）
  '用 钥匙',
  'north',
  '细看 守塔人画像', // 「灯在人在」
  'east',
  '用 漏斗', // 顺序提示：先有壶
  'take funnel',
  'take oilcan',
  '用 漏斗', // 装油
  '用 摇柄',
  '用 发电机',
  'west',
  'up',
  'west',
  'take diary',
  '用 守塔人的日记', // 读日记（线索：星图/钥匙托付）
  '细看 书架', // 揭示星图残页
  'take chart',
  '用 星图残页', // 开暗格
  'north',
  'take watch',
  'take logbook',
  '用 黄铜怀表', // 铭文伏笔
  '用 最后一页守塔日志', // 真相
  'south',
  'east',
  'down',
  'up',
  'up',
  '用 点火杆', // 透明度清单：缺油缺镜
  '用 鹿皮布',
  '用 满灯油的铜壶',
  '用 点火杆', // 灯亮 → 结局「守塔人」
  'score',
]

/** 灯塔硬核模式：高效路线（≤45 回合点亮），演示油灯与补给 */
const lighthouseHardcoreScript = [
  'look',
  'north',
  '问 守塔人',
  '问 钥匙',
  'west',
  'take letter',
  'take cloth',
  '细看 腌菜缸',
  'take crank',
  'east',
  '给 潮叔 半封信',
  'north',
  '用 钥匙',
  'north',
  'take lantern', // 硬核专属：门厅油灯
  '用 油灯',
  'east',
  'take funnel',
  'take oilcan',
  '用 漏斗',
  '用 摇柄',
  '用 发电机',
  '用 油灯', // 在储物间油桶旁补满灯油
  'west',
  'up',
  'west',
  'take diary',
  '细看 书架',
  'take chart',
  '用 星图残页',
  'north',
  'take logbook',
  '用 最后一页守塔日志',
  'south',
  'east',
  'down',
  'up',
  'up',
  '用 鹿皮布',
  '用 满灯油的铜壶',
  '用 点火杆', // 灯亮 → 结局「守塔人」
  'score',
]

async function main() {
  const argv = process.argv.slice(2)
  const cellar = argv.includes('--cellar') || process.env.GAME === 'cellar'
  const hardcore = argv.includes('--hardcore') || process.env.HARDCORE === '1'

  const ctx = new Context()
  await ctx.plugin(World)
  await ctx.plugin(CommandRegistry)
  await ctx.plugin(ChoiceUI)
  await ctx.plugin(TurnService)
  await ctx.plugin(ScoreService)
  await ctx.plugin(NpcService)
  await ctx.plugin(TranscriptRenderer)
  for (const c of [lookCommand, goCommand, takeCommand, examineCommand, useCommand, inventoryCommand, giveCommand, talkCommand, askCommand, topicsCommand, scoreCommand, helpCommand, quitCommand]) {
    await ctx.plugin(c)
  }
  if (cellar) {
    await ctx.plugin(mapPlugin)
    await ctx.plugin(itemsPlugin)
    await ctx.plugin(roomExtrasPlugin)
    await ctx.plugin(extrasPlugin)
  } else {
    for (const p of lighthouseStory) await ctx.plugin(p)
    if (hardcore) await ctx.plugin(hardcorePlugin)
  }
  await ctx.plugin(saveloadPlugin)

  const title = cellar ? '迷雾地窖（旧示例剧情）' : hardcore ? '雾角灯塔 · 硬核模式' : '雾角灯塔 · 普通模式'
  console.log('╔═══════════════════════════════════════╗')
  console.log(`║  CLI 剧情实录 · ${title}`)
  console.log('╚═══════════════════════════════════════╝')

  const script = cellar ? cellarScript : hardcore ? lighthouseHardcoreScript : lighthouseScript

  for (const cmd of script) {
    console.log(`\n> ${cmd}`)
    const ok = await ctx.commands.dispatch(cmd)
    if (ok) ctx.turns.tick()
  }

  console.log('\n───────── 实录结束 ─────────')
  console.log(`回合数：${ctx.turns.count} · 得分：${ctx.score.total()}/${ctx.score.max} · 称号「${ctx.score.rank()}」`)
  console.log(`关键标记：lamp_lit=${ctx.world.hasFlag('lamp_lit')} vault_open=${ctx.world.hasFlag('vault_open')} truth_known=${ctx.world.hasFlag('truth_known')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
