import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · 地图。
 *
 * 风暴夜。守塔人陈守灯失踪三日，灯塔的灯三天没亮过；今夜最后一班渡轮
 * 「望潮号」要过狗吠峡。玩家受托来接岗，必须赶在天亮前把灯重新点亮。
 * 房间 9 个：码头 → 小巷（潮叔） → 小屋 / 防波堤 → 门厅 → 储物间 / 楼梯间 → 卧室 /（暗室） → 灯室。
 */
export const lhMapPlugin = {
  name: 'content:lh-map',
  inject: ['world'],
  apply(ctx: Context) {
    ctx.world.setMeta('title', '雾 角 灯 塔')
    ctx.world.setMeta('subtitle', '风暴之夜 · 望潮号 · 三天没亮的灯')
    ctx.world.markStart('pier')

    const R = (r: Parameters<Context['world']['defineRoom']>[0]) => ctx.effect(() => ctx.world.defineRoom(r))

    R({
      id: 'pier', name: '石砌码头',
      description: '风暴前的码头，缆绳吱呀作响。南边是咆哮的海，北边一条小巷通向渔村。海平线上，「望潮号」的灯火若隐若现——它今夜要过狗吠峡。',
      exits: { north: 'lane' },
    })
    R({
      id: 'lane', name: '渔村小巷',
      description: '家家闭户，木板窗缝里透出一点烛光。屋檐下坐着个补网的老人。西边是守塔人小屋，北边的防波堤通向灯塔所在的礁岛。',
      exits: { south: 'pier', west: 'cottage', north: 'causeway' },
    })
    R({
      id: 'cottage', name: '守塔人小屋',
      description: '守塔人的居所。桌上摊着半封信，墙角的腌菜缸盖上压着块沉甸甸的东西，窗边的针线篮敞着口。',
      exits: { east: 'lane' },
    })
    R({
      id: 'causeway', name: '防波堤',
      description: '一道石堤连着渔村和礁岛，浪头已经能拍到堤面。北端是灯塔的橡木大门，南边回渔村。',
      exits: { south: 'lane', north: 'foyer' },
    })
    R({
      id: 'foyer', name: '灯塔门厅',
      description: '灯塔底层。西墙上挂着一幅守塔人的画像，楼梯在北边盘旋而上，储物间的门在东边。',
      exits: { south: 'causeway', up: 'stair', east: 'store' },
    })
    R({
      id: 'store', name: '储物间',
      description: '杂物堆到齐肩高。一架手摇发电机立在角落，摇柄口空着；架子上搁着个铜油壶；门后挂着一只铁皮漏斗，旁边的油桶盖子半掩。',
      exits: { west: 'foyer' },
    })
    R({
      id: 'stair', name: '螺旋楼梯间',
      description: '石梯在黑暗里打转，墙上油灯的灯座空着。上面就是灯室，西边拐角辟出一间小卧室。',
      dark: true,
      exits: { down: 'foyer', up: 'lamp', west: 'bedroom' },
    })
    R({
      id: 'bedroom', name: '守塔人卧室',
      description: '楼梯拐角辟出的小间：一张窄床，床头柜上一本日记，一只旧书架顶在北墙。窗外风声像兽吼。',
      exits: { east: 'stair', north: 'vault' },
    })
    R({
      id: 'vault', name: '暗室',
      description: '书架后藏着的狭小暗室，一股海盐和旧纸的味道。桌上供着一盏熄了的灯。',
      exits: { south: 'bedroom' },
    })
    R({
      id: 'lamp', name: '灯室',
      description: '穹顶之下，巨大的菲涅尔透镜蒙着灰，黄铜灯座干得发亮，点火杆立在一旁。玻璃罩内壁刻着细密的刻度与星图。',
      dark: true,
      exits: { down: 'stair' },
    })
  },
}
