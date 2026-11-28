import type { Context } from 'cordis'
import { lhMapPlugin } from './map'
import { lhItemsPlugin } from './items'
import { lhFixturesPlugin } from './fixtures'
import { lhNpcPlugin } from './npcs'
import { lhPuzzlesPlugin } from './puzzles'
import { lhAtmospherePlugin } from './atmosphere'
import { lhHintsPlugin } from './hints'
import { lhEndingsPlugin } from './endings'

/**
 * 雾角灯塔 · 剧情插件包（聚合导出）。
 *
 * 「换剧情 = 换内容插件」的完整示范：入口挂载本数组即进入灯塔故事；
 * 挂载旧的迷雾地窖插件组即回到地窖故事——引擎与指令零改动。
 * 数组内顺序即挂载顺序（地图 → 物品 → 陈设 → NPC → 门禁 → 氛围 → 提示 → 结局）。
 */
export const lighthouseStory = [
  lhMapPlugin,
  lhItemsPlugin,
  lhFixturesPlugin,
  lhNpcPlugin,
  lhPuzzlesPlugin,
  lhAtmospherePlugin,
  lhHintsPlugin,
  lhEndingsPlugin,
]

/**
 * 开场引子：在全部内容挂载后、主循环启动前打印。
 * 拆成独立插件而非塞进 map，是为了让「剧情文本」也能按需增删。
 */
export const lhProloguePlugin = {
  name: 'content:lh-prologue',
  inject: ['renderer'],
  apply(ctx: Context) {
    ctx.renderer.print([
      '三天前，守塔人陈守灯失踪，灯塔黑着。',
      '今夜风暴过境狗吠峡，最后一班渡轮「望潮号」要在雾角镇过峡。',
      '你受托来接岗。天亮之前，把灯点亮。',
      '',
      '（look 环顾四周；help 查看指令；中文指令同样可用，如「看」「北」「拿 鹿皮布」「问 风暴」。）',
    ].join('\n'))
  },
}
