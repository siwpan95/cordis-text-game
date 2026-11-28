/**
 * 非交互式冒烟测试：用一个「捕获输出」的渲染器替代终端渲染器，
 * 脚本化跑完整流程，验证引擎与全部插件协作正确。
 *
 * 覆盖六个面：
 *  A. 旧剧情「迷雾地窖」回归（黑暗/火把/铁箱链 + 事件化 darkness 拦截）
 *  B. 新剧情「雾角灯塔」普通模式全流程（潮叔话题链 → 大门 → 电/油/镜 → 结局·引航）
 *  C. 灯塔真结局链（书架暗格 → 守塔人真相 → 结局·守塔人，满分 12/12）
 *  D. 中文指令（看/北/给/问/背包 + 未知词报错定位）
 *  E. 硬核模式（油灯燃尽 + 潮汐断行 + 黑暗拦截）
 *  F. 存档/读档/重开
 *
 * 运行：npm run smoke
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
import { greetCommand } from './plugins/commands/greet'
import { mapPlugin } from './plugins/content/map'
import { itemsPlugin } from './plugins/content/items'
import { roomExtrasPlugin } from './plugins/content/room-extras'
import { extrasPlugin } from './plugins/content/extras'
import { lighthouseStory } from './plugins/content/lighthouse'
import { hardcorePlugin } from './plugins/mechanics/hardcore'

/** 把渲染输出收集到数组里，便于断言（这本身也是一个 Renderer 插件！） */
class CaptureRenderer extends Service implements Renderer {
  lines: string[] = []
  constructor(ctx: Context) {
    super(ctx, 'renderer')
  }
  print(t: string) {
    this.lines.push(t)
  }
  async prompt() {
    return ''
  }
  close() {}
}

// ---- 断言收集 ----
const failures: string[] = []
function expect(cond: boolean, name: string): void {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`)
  if (!cond) failures.push(name)
}
function outputHas(cap: CaptureRenderer, text: string): boolean {
  return cap.lines.join('\n').includes(text)
}
async function run(ctx: Context, cap: CaptureRenderer, cmd: string): Promise<boolean> {
  cap.lines.length = 0
  return ctx.commands.dispatch(cmd)
}

/**
 * 挂载一套完整可玩的 Context（无主循环，用 dispatch 手动驱动）。
 * 顺序与 src/entry.ts 保持一致：核心服务 → 指令 → 剧情 → 存档。
 * （saveload 必须在剧情之后挂载：restart 基线 = pristine 开局状态）
 */
async function mountGame(ctx: Context, story: 'cellar' | 'lighthouse'): Promise<CaptureRenderer> {
  await ctx.plugin(World)
  await ctx.plugin(CommandRegistry)
  await ctx.plugin(ChoiceUI)
  await ctx.plugin(TurnService)
  await ctx.plugin(ScoreService)
  await ctx.plugin(NpcService)
  await ctx.plugin(CaptureRenderer)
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
  if (story === 'cellar') {
    await ctx.plugin(greetCommand)
    await ctx.plugin(mapPlugin)
    await ctx.plugin(itemsPlugin)
    await ctx.plugin(roomExtrasPlugin)
    await ctx.plugin(extrasPlugin)
  } else {
    for (const p of lighthouseStory) await ctx.plugin(p)
  }
  await ctx.plugin(saveloadPlugin)
  return ctx.renderer as CaptureRenderer
}

async function main() {
  // ============ A. 旧剧情回归：迷雾地窖 ============
  console.log('\n===== A. 旧剧情回归 · 迷雾地窖 =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'cellar')

    await run(ctx, cap, 'look')
    expect(outputHas(cap, '残破的庭院'), '初始房间为庭院')
    await run(ctx, cap, 'take torch')
    expect(outputHas(cap, '你拿起了火把'), '捡起火把')
    await run(ctx, cap, 'go north')
    expect(outputHas(cap, '昏暗的大厅'), 'go north 到大厅')
    await run(ctx, cap, 'down')
    expect(outputHas(cap, '一片漆黑'), '地窖黑暗描述生效')
    await run(ctx, cap, 'take treasure')
    expect(outputHas(cap, '四周太黑了'), '黑暗中拿金币被拦（dark-check 事件）')
    await run(ctx, cap, 'use torch')
    expect(outputHas(cap, '你点亮了火把'), 'use torch 点亮')
    await run(ctx, cap, 'take treasure')
    expect(outputHas(cap, '你拿起了闪亮金币'), '点亮后拿到金币')
    await run(ctx, cap, 'take key')
    expect(outputHas(cap, '你拿起了锈钥匙'), '捡起锈钥匙')
    await run(ctx, cap, 'use key')
    expect(outputHas(cap, '铁箱弹开'), 'use key 开箱')
    await run(ctx, cap, 'take gem')
    expect(outputHas(cap, '你拿起了璀璨宝石'), '取走宝石')
    await run(ctx, cap, '细看 火把')
    expect(outputHas(cap, '一支还能用的火把'), '中文「细看」路由到 examine')
    await run(ctx, cap, '背包')
    expect(outputHas(cap, '背包里有'), '中文「背包」路由到 inventory')
    expect(ctx.score.total() === 0, '旧剧情不计分（无 score 挂接）')
  }

  // ============ B. 灯塔普通模式全流程 → 结局·引航 ============
  console.log('\n===== B. 灯塔普通模式 · 结局「引航」 =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'lighthouse')

    await run(ctx, cap, 'look')
    expect(outputHas(cap, '石砌码头'), '开局码头')
    await run(ctx, cap, 'go north')
    expect(outputHas(cap, '渔村小巷'), '北行到小巷')
    await run(ctx, cap, 'talk')
    expect(outputHas(cap, '潮叔'), 'talk 见潮叔')
    await run(ctx, cap, '问 风暴')
    expect(outputHas(cap, '风暴今晚到'), '中文「问 风暴」')
    await run(ctx, cap, '问 守塔人')
    expect(outputHas(cap, '三天前就不见了'), '问守塔人（解锁钥匙话题）')
    await run(ctx, cap, '问 钥匙')
    expect(outputHas(cap, '半封信'), '问钥匙（指向半封信）')
    await run(ctx, cap, 'west')
    expect(outputHas(cap, '守塔人小屋'), '方向简写 west 生效')
    await run(ctx, cap, 'take letter')
    expect(outputHas(cap, '你拿起了半封信'), '拿走半封信')
    await run(ctx, cap, 'take cloth')
    expect(outputHas(cap, '你拿起了鹿皮布'), '拿走鹿皮布')
    await run(ctx, cap, '细看 腌菜缸')
    expect(outputHas(cap, '铁摇柄'), '细看腌菜缸揭示摇柄')
    await run(ctx, cap, 'take crank')
    expect(outputHas(cap, '你拿起了摇柄'), '捡起摇柄')
    await run(ctx, cap, 'east')
    await run(ctx, cap, '给 潮叔 半封信')
    expect(outputHas(cap, '大门钥匙'), 'give 信换钥匙（中文给）')
    expect(ctx.world.hasItem('key'), '钥匙入包')
    await run(ctx, cap, '问 三年前的事')
    expect(outputHas(cap, '三年前那场风暴'), '问出三年前的真相')
    await run(ctx, cap, 'north')
    await run(ctx, cap, 'north')
    expect(outputHas(cap, '锁得死死的'), '大门锁着（before-move 门禁）')
    await run(ctx, cap, '用 钥匙')
    expect(outputHas(cap, '缓缓荡开'), '用钥匙开大门')
    await run(ctx, cap, 'north')
    expect(outputHas(cap, '灯塔门厅'), '进入门厅')
    await run(ctx, cap, 'east')
    expect(outputHas(cap, '储物间'), '进入储物间')
    await run(ctx, cap, '用 漏斗')
    expect(outputHas(cap, '得先有个能装油的壶'), '先漏斗后油壶的顺序提示')
    await run(ctx, cap, 'take funnel')
    await run(ctx, cap, 'take oilcan')
    await run(ctx, cap, '用 漏斗')
    expect(outputHas(cap, '灌满铜壶'), '漏斗+油壶装油')
    await run(ctx, cap, '用 摇柄')
    expect(outputHas(cap, '严丝合缝'), '装上摇柄')
    await run(ctx, cap, '用 发电机')
    expect(outputHas(cap, '嗡嗡转起来'), '发电机供电')
    await run(ctx, cap, 'west')
    await run(ctx, cap, 'up')
    await run(ctx, cap, 'up')
    expect(outputHas(cap, '灯室'), '到达灯室')
    await run(ctx, cap, '用 点火杆')
    expect(outputHas(cap, '透镜蒙着灰'), '点火前透明度清单（缺镜）')
    await run(ctx, cap, '用 鹿皮布')
    expect(outputHas(cap, '涌进来'), '擦净透镜')
    await run(ctx, cap, '用 点火杆')
    expect(outputHas(cap, '灯座是干的'), '透明度清单（缺油）')
    await run(ctx, cap, '用 满灯油的铜壶')
    expect(outputHas(cap, '一滴未洒'), '灌满灯座')
    await run(ctx, cap, '用 点火杆')
    expect(outputHas(cap, '灯塔，亮了'), '点灯成功')
    expect(outputHas(cap, '结局 · 引航'), '结算结局「引航」')
    expect(ctx.score.total() === 11, `本路线得分 11/12（实际 ${ctx.score.total()}）`)
    expect(ctx.score.has('发电机重新供电'), '里程碑计分挂接')

    // 重开
    await run(ctx, cap, 'restart')
    expect(ctx.world.currentRoom === 'pier' && ctx.world.inventory().length === 0, 'restart 回到起点清背包')
    expect(ctx.score.total() === 0 && !ctx.world.hasFlag('lamp_lit'), 'restart 清计分与标记')
  }

  // ============ C. 灯塔真结局链 → 结局·守塔人 ============
  console.log('\n===== C. 灯塔 · 结局「守塔人」（暗格+真相，满分线） =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'lighthouse')

    // 直达式速通（模拟已读档的老玩家路线）
    ctx.world.enter('lane')
    await run(ctx, cap, '问 守塔人')
    await run(ctx, cap, '问 钥匙')
    await run(ctx, cap, 'west')
    await run(ctx, cap, 'take letter')
    await run(ctx, cap, 'take cloth')
    await run(ctx, cap, 'east')
    await run(ctx, cap, 'give letter to 潮叔')
    expect(ctx.world.hasItem('key'), '英文 give 换钥匙')
    await run(ctx, cap, 'north')
    await run(ctx, cap, '用 钥匙')
    await run(ctx, cap, 'north')
    await run(ctx, cap, 'east')
    await run(ctx, cap, 'take funnel')
    await run(ctx, cap, 'take oilcan')
    await run(ctx, cap, 'use crank')
    expect(outputHas(cap, '你身上没有这件物品'), '未拾取摇柄时 use crank 拒绝')
    await run(ctx, cap, 'use funnel')
    await run(ctx, cap, 'west')
    await run(ctx, cap, 'up')
    await run(ctx, cap, 'west')
    expect(outputHas(cap, '守塔人卧室'), '卧室在楼梯拐角')
    await run(ctx, cap, 'take diary')
    await run(ctx, cap, '细看 书架')
    expect(outputHas(cap, '星图残页'), '书架揭示星图')
    await run(ctx, cap, 'take chart')
    await run(ctx, cap, 'use chart')
    expect(outputHas(cap, '整面书架向内转开'), '星图开暗格')
    await run(ctx, cap, 'north')
    expect(outputHas(cap, '暗室'), '进入暗室')
    await run(ctx, cap, 'take watch')
    await run(ctx, cap, 'take logbook')
    await run(ctx, cap, 'use watch')
    expect(outputHas(cap, '望潮'), '怀表铭文（兄弟伏笔）')
    await run(ctx, cap, 'use logbook')
    expect(outputHas(cap, '三年前'), '日志揭示真相')
    expect(ctx.world.hasFlag('truth_known'), 'truth_known 标记')
    // 回到储物间补发电链，再登顶点灯
    await run(ctx, cap, 'south')
    await run(ctx, cap, 'east')
    await run(ctx, cap, 'down')
    await run(ctx, cap, 'east')
    await run(ctx, cap, '用 摇柄')
    expect(outputHas(cap, '你身上没有这件物品'), 'C 线尚未拿摇柄（须去小屋）')
    await run(ctx, cap, 'west')   // store -> 门厅
    await run(ctx, cap, 'south')  // 门厅 -> 防波堤
    await run(ctx, cap, 'south')  // 防波堤 -> 小巷
    await run(ctx, cap, 'west')   // 小巷 -> 小屋
    await run(ctx, cap, '细看 腌菜缸')
    await run(ctx, cap, 'take crank')
    await run(ctx, cap, 'east')
    await run(ctx, cap, 'north')
    await run(ctx, cap, 'north')
    await run(ctx, cap, 'east')
    await run(ctx, cap, '用 摇柄')
    await run(ctx, cap, '用 发电机')
    await run(ctx, cap, 'west')
    await run(ctx, cap, 'up')
    await run(ctx, cap, 'up')
    await run(ctx, cap, '用 鹿皮布')
    expect(outputHas(cap, '涌进来'), '擦镜（C 线）')
    await run(ctx, cap, '用 点火杆')
    expect(outputHas(cap, '灯座是干的'), '缺油清单（C 线）')
    await run(ctx, cap, 'down')
    await run(ctx, cap, 'down')
    await run(ctx, cap, 'east')
    await run(ctx, cap, '用 漏斗')
    await run(ctx, cap, 'west')
    await run(ctx, cap, 'up')
    await run(ctx, cap, 'up')
    await run(ctx, cap, '用 满灯油的铜壶')
    await run(ctx, cap, '用 点火杆')
    expect(outputHas(cap, '结局 · 守塔人'), '真结局「守塔人」')
    expect(ctx.score.total() === 12, `满分 12/12（实际 ${ctx.score.total()}）`)
    expect(ctx.score.rank() === '雾角镇传奇', '满分称号「雾角镇传奇」')
  }

  // ============ D. 中文指令专项 ============
  console.log('\n===== D. 中文指令与报错定位 =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'lighthouse')

    await run(ctx, cap, '看')
    expect(outputHas(cap, '石砌码头'), '「看」→ look')
    const ok = await run(ctx, cap, '北')
    expect(ok && outputHas(cap, '渔村小巷'), '「北」→ go north')
    await run(ctx, cap, '跳舞')
    expect(outputHas(cap, '「跳舞」这个词我没听懂'), '未知中文词精确报错')
    await run(ctx, cap, 'xyzzy')
    expect(outputHas(cap, '未知指令：「xyzzy」'), '英文未知指令报错')
    await run(ctx, cap, 'score')
    expect(outputHas(cap, '得分：0/12'), 'score 命令显示满分 12')
  }

  // ============ E. 硬核模式 ============
  console.log('\n===== E. 硬核模式 · 油灯燃尽 + 潮汐 =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'lighthouse')
    await ctx.plugin(hardcorePlugin)
    expect(ctx.world.hasFlag('hardcore'), 'hardcore 标记')
    expect(ctx.world.getRoomItems('foyer').includes('lantern'), '油灯只在硬核出现在门厅')

    // 黑暗拦截：楼梯间未通电未点灯
    ctx.world.enter('stair')
    ctx.world.defineItem({ id: 'testbrick', name: '测试砖' })
    ctx.world.placeItem('testbrick', 'stair')
    const r1 = await ctx.world.takeItem('testbrick')
    expect(!r1.ok, '硬核黑暗中无法拾取（dark-check 拦截）')

    // 点灯后可拾取
    ctx.world.enter('foyer')
    await run(ctx, cap, 'take lantern')
    await run(ctx, cap, '用 油灯')
    expect(ctx.world.hasFlag('lantern_lit'), '点亮油灯')
    ctx.world.enter('stair')
    const r2 = await ctx.world.takeItem('testbrick')
    expect(r2.ok, '灯亮后黑暗解除')

    // 燃尽倒计时：30 回合后熄灭
    for (let i = 0; i < 30; i++) ctx.turns.tick()
    expect(!ctx.world.hasFlag('lantern_lit'), '30 回合后油灯燃尽')
    const r3 = await ctx.world.takeItem('testbrick')
    expect(!r3.ok, '燃尽后重回黑暗')

    // 潮汐：第 35 回合涨潮，防波堤断行
    ctx.world.enter('causeway')
    ctx.turns.set(34)
    ctx.turns.tick()
    expect(ctx.world.hasFlag('tide_high'), '第 35 回合涨潮')
    await run(ctx, cap, 'south')
    expect(outputHas(cap, '喂海'), '涨潮中断行（before-move 拦截）')
    for (let i = 0; i < 6; i++) ctx.turns.tick()
    expect(!ctx.world.hasFlag('tide_high'), '6 回合后退潮')
  }

  // ============ F. 存档 / 读档 ============
  console.log('\n===== F. 存档 / 读档 / 重开 =====')
  {
    const ctx = new Context()
    const cap = await mountGame(ctx, 'lighthouse')

    ctx.world.enter('lamp')
    ctx.world.gain('cloth')
    ctx.world.addFlag('lamp_lit')
    ctx.score.award('测试里程碑')
    ctx.turns.set(42)
    await run(ctx, cap, 'save')
    expect(outputHas(cap, '进度已保存'), 'save 写档')
    // 破坏现场
    ctx.world.removeItem('cloth')
    ctx.world.removeFlag('lamp_lit')
    ctx.score.reset()
    ctx.turns.set(0)
    await run(ctx, cap, 'load')
    expect(ctx.world.hasItem('cloth') && ctx.world.hasFlag('lamp_lit'), 'load 恢复背包与标记')
    expect(ctx.score.total() === 1 && ctx.turns.count === 42, 'load 恢复计分与回合')
    expect(ctx.world.currentRoom === 'lamp', 'load 恢复位置')
  }

  console.log('\n=================================')
  if (failures.length) {
    console.error(`❌ smoke 失败：${failures.length} 项断言未通过`)
    for (const f of failures) console.error('   - ' + f)
    process.exit(1)
  }
  console.log('✅ smoke 全部通过（旧剧情回归 + 灯塔双结局 + 中文 + 硬核 + 存档）')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
