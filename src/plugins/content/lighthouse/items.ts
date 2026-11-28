import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · 物品。
 *
 * 物品行为（onUse / onExamine）承载全部谜题交互：
 *  - cloth  → 灯室擦透镜
 *  - crank  → 储物间装上发电机
 *  - funnel → 储物间把油装进油壶
 *  - oilcan_full → 灯室灌灯油
 *  - key    → 防波堤开大门
 *  - chart  → 卧室书架开暗格
 *  - diary / watch / logbook → 真相线索（读）
 * 摇柄/星图残页初始不在世界，由细看陈设（腌菜缸/书架）揭示。
 */
export const lhItemsPlugin = {
  name: 'content:lh-items',
  inject: ['world'],
  apply(ctx: Context) {
    const D = (d: Parameters<Context['world']['defineItem']>[0]) => ctx.effect(() => ctx.world.defineItem(d))

    D({
      id: 'letter', name: '半封信', takeable: true,
      description: '信纸只余半页，墨迹被雨水洇开：「……塔交给谁？钥匙只交给拿得出这半封信的人……」落款只有一个「灯」字。',
      onUse(c: Context) {
        c.renderer.print('你把半封信凑在烛光下又读了一遍。字迹到一半断了，像是写的人自己也没想好下一句。')
      },
    })

    D({
      id: 'cloth', name: '鹿皮布', takeable: true,
      description: '一块磨得发亮的鹿皮，守塔人擦镜头用的老伙计。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'lamp') {
          c.renderer.print('在这儿擦它做什么？透镜在灯室。')
          return
        }
        if (c.world.hasFlag('lens_clean')) {
          c.renderer.print('透镜已经擦得透亮了。')
          return
        }
        c.world.addFlag('lens_clean')
        c.world.removeItem('cloth')
        c.score.award('透镜擦得透亮')
        c.renderer.print('你踩上黄铜扶梯，用鹿皮一点点拭去透镜上的盐雾与积尘。擦净的那一瞬，整个灯室像被点燃了——月色从镜面里涌进来。')
      },
    })

    D({
      id: 'crank', name: '摇柄', takeable: true,
      description: '沉重的铁摇柄，接口处还留着新鲜的机油味。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'store') {
          c.renderer.print('这里没有可以装摇柄的东西。')
          return
        }
        if (c.world.hasFlag('generator_fixed')) {
          c.renderer.print('发电机已经装好摇柄了。')
          return
        }
        c.world.addFlag('generator_fixed')
        c.world.removeItem('crank')
        c.renderer.print('你把摇柄怼进发电机侧面的接口——严丝合缝。现在只差把它摇起来。')
      },
    })

    D({
      id: 'funnel', name: '铁皮漏斗', takeable: true,
      description: '一只磕瘪了的铁皮漏斗。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'store') {
          c.renderer.print('这里没什么可倒的。油桶在储物间。')
          return
        }
        if (!c.world.hasItem('oilcan')) {
          c.renderer.print('得先有个能装油的壶。')
          return
        }
        if (c.world.hasFlag('oil_filled')) {
          c.renderer.print('油壶已经装满了。')
          return
        }
        c.world.addFlag('oil_filled')
        c.world.removeItem('oilcan')
        c.world.removeItem('funnel')
        c.world.gain('oilcan_full')
        c.renderer.print('你把漏斗插进壶口，压下油桶的撬盖——清亮的灯油咕咚咕咚灌满铜壶。满上之后，你把漏斗挂回了门后。')
        c.world.placeItem('funnel', 'store')
      },
    })

    D({
      id: 'oilcan', name: '铜油壶', takeable: true,
      description: '一只空铜壶，晃一晃，只有壶底一点残油的声音。',
    })

    D({
      id: 'oilcan_full', name: '满灯油的铜壶', takeable: true,
      description: '沉甸甸的铜壶，灯油满到壶颈。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'lamp') {
          c.renderer.print('灯座在灯室，灌油要去那儿。')
          return
        }
        if (c.world.hasFlag('oiled')) {
          c.renderer.print('灯座已经灌满了。')
          return
        }
        c.world.addFlag('oiled')
        c.world.removeItem('oilcan_full')
        c.score.award('灯油灌满灯座')
        c.renderer.print('你拧开灯座下的黄铜塞，铜壶倾斜，灯油缓缓没过灯芯座。油面平稳，一滴未洒。')
      },
    })

    D({
      id: 'key', name: '灯塔大门钥匙', takeable: true,
      description: '一把黄铜大钥匙，柄上系着褪色的红绳。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'causeway') {
          c.renderer.print('这里没有能开这把钥匙的锁。大门在防波堤北端。')
          return
        }
        if (c.world.hasFlag('tower_open')) {
          c.renderer.print('大门已经开了。')
          return
        }
        c.world.addFlag('tower_open')
        c.score.award('打开灯塔大门')
        c.renderer.print('钥匙捅进锈绿的锁孔，转了两圈才咬合——咔啦。橡木大门在风里缓缓荡开，露出里面幽深的门厅。')
      },
    })

    D({
      id: 'diary', name: '守塔人的日记', takeable: true,
      description: '硬壳日记，边角被海水浸得发胀。',
      onUse(c: Context) {
        c.renderer.print([
          '你翻开日记。字迹一日比一日重：',
          '「第四十一年。灯没断过。望潮的眼睛越来越差了，塔里的油路他上不去了。」',
          '「玻璃罩上那幅星图，是我留给塔的年轮。卧室书架第二层的空缺，还差一页。」',
          '「大门钥匙，托给了望潮。他说：钥匙只交给拿得出我那半封信的人。」',
          '最后一页只有一行：「如果这灯真的断在我手里——就麻烦侄辈的娃娃了。」',
        ].join('\n'))
      },
    })

    D({
      id: 'chart', name: '星图残页', takeable: true,
      description: '泛黄的航海星图残页，边缘裁口整齐——像是从哪本年鉴里取出来的。',
      onUse(c: Context) {
        if (c.world.currentRoom !== 'bedroom') {
          c.renderer.print('这页星图该配上一处空缺。书架在守塔人卧室。')
          return
        }
        if (c.world.hasFlag('vault_open')) {
          c.renderer.print('暗室已经开了。')
          return
        }
        c.world.addFlag('vault_open')
        c.score.award('书架暗格开启')
        c.renderer.print('你把星图残页按进书架第二层的空缺——咔。整面书架向内转开半尺，一股海盐和旧纸的气味从后面涌出来。')
      },
    })

    D({
      id: 'watch', name: '黄铜怀表', takeable: true,
      description: '停在暴风雨时刻的怀表，背面刻着字。',
      onUse(c: Context) {
        c.renderer.print('你翻开怀表底盖。内刻一行小字：「赠 守灯 —— 望潮」。')
        c.renderer.print('（望潮……潮叔的名字，叫陈望潮。）')
      },
    })

    D({
      id: 'logbook', name: '最后一页守塔日志', takeable: true,
      description: '从暗室供桌上取下的一页日志，字迹深重。',
      onUse(c: Context) {
        if (!c.score.has('问出三年前的真相')) {
          c.score.award('问出三年前的真相')
        }
        c.world.addFlag('truth_known')
        c.renderer.print([
          '「风暴夜。狗吠峡翻了一条小渔船。」',
          '「我把缆绳拴在腰上下了礁石。捞上来一个少年，还有半条命。」',
          '「浪第二次来的时候，缆绳断了。」',
          '「这三年，塔上的灯一晚没断——守灯的是望潮。他眼睛不行了，我怕这灯，真的要断在雾角镇手里。」',
          '「侄辈的娃娃若看到这页：灯在人在。拜托了。」',
        ].join('\n'))
        c.renderer.print('你的手心有点凉。三年前坠海的不是别人——正是你叔叔，守塔人陈守灯。')
      },
    })
  },
}
