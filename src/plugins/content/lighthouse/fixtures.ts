import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · 陈设（不可拾取的谜题载体）。
 *
 * 线索链设计（调研来源：intfiction.org 谜题设计共识）：
 *  - 每个谜题 = 锁住的门/容器 + 指向解法的线索链；
 *  - 「透明度原则」：细看陈设必须告诉玩家缺什么、去哪找；
 *  - 揭示型陈设（腌菜缸→摇柄、书架→星图）在 onExamine 里推进线索。
 */
export const lhFixturesPlugin = {
  name: 'content:lh-fixtures',
  inject: ['world'],
  apply(ctx: Context) {
    const D = (d: Parameters<Context['world']['defineItem']>[0]) => ctx.effect(() => ctx.world.defineItem(d))

    D({
      id: 'door', name: '灯塔大门', takeable: false,
      description: '橡木大门紧锁，锁孔里积着锈绿。风从门缝里挤出来，呜呜地响。',
      onUse(c: Context) {
        c.renderer.print(c.world.hasFlag('tower_open')
          ? '大门敞开着。'
          : '推不动——锁得死死的。锁孔锈绿，得用钥匙。')
      },
    })

    D({
      id: 'jar', name: '腌菜缸', takeable: false,
      description: '墙角的腌菜缸，缸盖上压着块沉甸甸的东西。',
      onExamine(c: Context) {
        if (!c.world.hasFlag('jar_moved')) {
          c.world.addFlag('jar_moved')
          c.world.placeItem('crank', 'cottage')
          c.score.award('掀开腌菜缸，找到摇柄')
          c.renderer.print('你掀开压在缸盖上的东西——竟是发电机的铁摇柄！守塔人把它藏得真严实。')
          c.renderer.print('（摇柄已落在地上，可以捡了。）')
        } else {
          c.renderer.print('腌菜缸敞着口，酸味直冲鼻子。')
        }
      },
    })

    D({
      id: 'shelf', name: '旧书架', takeable: false,
      description: '顶在北墙的旧书架，摆满航海年鉴。第二层有一处空缺，形状像是放一本小册子的。',
      onExamine(c: Context) {
        if (!c.world.hasFlag('chart_found')) {
          c.world.addFlag('chart_found')
          c.world.placeItem('chart', 'bedroom')
          c.renderer.print('你抽出第二层的年鉴翻检——一页裁口整齐的星图残页从书脊间滑出来。')
          c.renderer.print('（星图残页落在地上，可以捡了。）')
        } else {
          c.renderer.print('书架第二层的空缺空着，像在等什么。')
        }
      },
    })

    D({
      id: 'bed', name: '窄床', takeable: false,
      description: '被子叠得棱角分明，枕边放着一副老花镜。三年了，这屋还是有人住的样子。',
    })

    D({
      id: 'painting', name: '守塔人画像', takeable: false,
      description: '画上的守塔人目光沉静，肩上落着海雾。画框下缘刻着一行小字：灯在人在。',
    })

    D({
      id: 'generator', name: '手摇发电机', takeable: false,
      description: '一架手摇发电机立在角落，电缆一路通向顶层灯室。',
      onExamine(c: Context) {
        if (c.world.hasFlag('powered')) {
          c.renderer.print('发电机嗡嗡低鸣，电缆一路通向顶层。')
        } else if (c.world.hasFlag('generator_fixed')) {
          c.renderer.print('摇柄已经装上了。攥住摇把，用力——（use generator）')
        } else {
          c.renderer.print('一架手摇发电机，摇柄口空着，有力使不上。摇柄不在储物间——守塔人爱把工具藏在生活区。')
        }
      },
      onUse(c: Context) {
        if (c.world.currentRoom !== 'store') {
          c.renderer.print('发电机在灯塔储物间。')
          return
        }
        if (c.world.hasFlag('powered')) {
          c.renderer.print('发电机已经在转了。')
          return
        }
        if (!c.world.hasFlag('generator_fixed')) {
          c.renderer.print('你推了推光秃秃的摇柄口——得先装上摇柄。')
          return
        }
        c.world.addFlag('powered')
        c.score.award('发电机重新供电')
        c.renderer.print('你攥住摇柄发力，一圈，两圈——发电机嗡嗡转起来，电缆里的灯丝红了一下，整座灯塔的铁骨架像醒过来一样颤了颤。')
        c.renderer.print('（楼梯间亮了。灯室的透镜还等着擦，灯座还等着油。）')
      },
    })

    D({
      id: 'oilbarrel', name: '灯油桶', takeable: false,
      description: '半桶清亮的灯油，盖子半掩。守塔人的存货比想象的多。',
    })

    D({
      id: 'lens', name: '菲涅尔透镜', takeable: false,
      description: '巨大的菲涅尔透镜蒙着盐雾与积灰，光打不出来。擦透它得用专门的家伙什。',
    })

    D({
      id: 'lampbase', name: '黄铜灯座', takeable: false,
      description: '黄铜灯座干得发亮，灯芯是干的。灌油得有油壶。',
    })

    D({
      id: 'glass', name: '玻璃罩', takeable: false,
      description: '玻璃罩内壁刻着细密的星图刻度——与守塔人日记里说的那幅「留给塔的年轮」互相印证。',
    })

    D({
      id: 'igniter', name: '点火杆', takeable: false,
      description: '黄铜点火杆立在灯座旁。三件事齐了：电、油、亮镜——然后拉杆点灯（use igniter）。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'lamp') {
          c.renderer.print('点火杆在灯室。')
          return
        }
        if (c.world.hasFlag('lamp_lit')) {
          c.renderer.print('灯已经亮了。')
          return
        }
        // 透明度原则：缺什么，一次说清
        const missing: string[] = []
        if (!c.world.hasFlag('powered')) missing.push('发电机没转起来（电）')
        if (!c.world.hasFlag('oiled')) missing.push('灯座是干的（油）')
        if (!c.world.hasFlag('lens_clean')) missing.push('透镜蒙着灰（亮）')
        if (missing.length) {
          c.renderer.print('你握住点火杆，却没拉下去——还差着呢：')
          for (const m of missing) c.renderer.print('  · ' + m)
          return
        }
        c.world.addFlag('lamp_lit')
        c.renderer.print('你深吸一口气，压下点火杆。')
        c.renderer.print('咔——蓝火苗舔上灯芯，油面泛起金光，光柱穿过擦净的菲涅尔透镜，轰的一声劈开雨幕。')
        c.renderer.print('灯塔，亮了。')
        c.emit('game/end', c.world.hasFlag('vault_open') ? 'keeper' : 'sail_saved')
      },
    })
  },
}
