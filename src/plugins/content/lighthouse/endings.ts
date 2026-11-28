import type { Context } from 'cordis'
import { STORM_LIMIT, HARDCORE_STORM_LIMIT } from './constants'

/**
 * 内容插件：雾角灯塔 · 结局。
 *
 * 调研结论（分支叙事设计共识）：
 *  - 每个结局有名字、有来由、味道不同；
 *  - 三个结局：「引航」（点亮，圆满但不知真相）、「守塔人」（点亮+暗室，真结局）、
 *    「黑暗中的船」（超时未点亮，失败但可重来）；
 *  - 结局只结算一次（game_ended 防重入），结算后可继续走动或 restart。
 */
export const lhEndingsPlugin = {
  name: 'content:lh-endings',
  inject: ['world', 'score', 'renderer'],
  apply(ctx: Context) {
    const limit = () => (ctx.world.hasFlag('hardcore') ? HARDCORE_STORM_LIMIT : STORM_LIMIT)

    // 天亮失败判定
    ctx.on('game/turn', (n: number) => {
      if (n >= limit() && !ctx.world.hasFlag('lamp_lit') && !ctx.world.hasFlag('game_ended')) {
        ctx.world.addFlag('game_ended')
        ctx.emit('game/end', 'sail_lost')
      }
    })

    ctx.on('game/end', (endingId: string) => {
      const score = ctx.score.total()
      const max = ctx.score.max
      const rank = ctx.score.rank()
      ctx.renderer.print('')
      ctx.renderer.print('=================================')
      if (endingId === 'sail_saved') {
        ctx.renderer.print('          【结局 · 引航】')
        ctx.renderer.print('=================================')
        ctx.renderer.print('灯柱一次次扫过狗吠峡。半夜，雾里传来三长一声的汽笛——望潮号看见了灯，贴着礁群安全过峡。')
        ctx.renderer.print('天亮时，码头上有人朝灯塔挥帽子。你靠着透镜睡着了，梦里全是嗡嗡的发电机声。')
        if (!ctx.world.hasFlag('vault_open')) {
          ctx.renderer.print('（这灯塔还藏着一件事。书架、星图、空缺——想知道的话，再来一次。）')
        }
      } else if (endingId === 'keeper') {
        ctx.renderer.print('          【结局 · 守塔人】')
        ctx.renderer.print('=================================')
        ctx.renderer.print('灯亮的那一夜，你把最后一页日志和那块停在暴风雨时刻的怀表，一并交到潮叔手里。')
        ctx.renderer.print('全镇都知道了三年前的故事：守塔人陈守灯为救人坠海；这三年，是失明的弟弟陈望潮在黑暗里替哥哥守灯。')
        ctx.renderer.print('潮叔把一枚黄铜徽章别在你胸前，只说了四个字：「灯在人在。」')
        ctx.renderer.print('从今夜起，雾角灯塔有了新的守塔人——你。')
      } else {
        ctx.renderer.print('        【结局 · 黑暗中的船】')
        ctx.renderer.print('=================================')
        ctx.renderer.print('风暴在半夜抵达。灯，终究没有亮起来。')
        ctx.renderer.print('天亮时海面平静得残忍，浪把碎桅杆一片片推上岸。望潮号没能过峡。')
        ctx.renderer.print('你站在码头上，手里还攥着那把系红绳的钥匙。')
        ctx.renderer.print('（输入 restart 重来。这一次，动作快些。）')
      }
      ctx.renderer.print(`——本局得分：${score}/${max} · 称号「${rank}」——`)
      ctx.renderer.print('')
    })
  },
}
