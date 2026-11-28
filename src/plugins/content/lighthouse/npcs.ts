import type { Context } from 'cordis'

/**
 * 内容插件：雾角灯塔 · NPC「潮叔」（陈望潮）。
 *
 * Ask/Tell 话题系统（调研来源：Quest/QuestJS）：
 *  - 初始开放：风暴 / 望潮号 / 守塔人；
 *  - mentions 解锁链：守塔人 → 钥匙 → 半封信 →（give 信）→ 三年前的真相；
 *  - 隐藏彩蛋：问「螃蟹」有专属回答（自由输入可命中，不进话题列表）；
 *  - 台词随 flags 变化：交信前后、真相前后，greet 各不相同。
 */
export const lhNpcPlugin = {
  name: 'content:lh-npc',
  inject: ['world', 'npcs'],
  apply(ctx: Context) {
    ctx.effect(() => ctx.npcs.defineNpc({
      id: 'chaoshu',
      name: '潮叔',
      roomId: 'lane',
      greet(c: Context) {
        if (c.world.hasFlag('truth_known')) {
          return '潮叔坐在檐下，望着海的方向。看见你，他把手里的网放下，沉默地欠了欠身。'
        }
        if (c.world.hasFlag('letter_given')) {
          return '潮叔把钥匙的红绳在指间绕了三圈又松开：「去吧。塔里要什么缺什么，回来说一声。」'
        }
        return '潮叔抬起浑浊的眼睛打量你：「守灯哥信里提过的娃娃吧？三天了，灯黑着，我这心里也黑着。有话就问。」'
      },
      fallback: '潮叔摆摆手，继续补他的网，像是没听见。',
      topics: [
        {
          id: 'storm', label: '问：风暴', keywords: ['风暴', '天气', '浪', '台风'],
          reply(c: Context) {
            c.renderer.print('「风暴今晚到。」潮叔朝海的方向努了努嘴，「狗吠峡的浪能把船底掀翻。这风一紧，三天都过不去。」')
          },
          mentions: ['keeper'],
        },
        {
          id: 'ferry', label: '问：望潮号', keywords: ['望潮号', '渡轮', '船'],
          reply(c: Context) {
            c.renderer.print('「渡轮半夜过峡，船上有三十来口人。」潮叔的烟锅停在半空，「灯不亮，他们就是闭着眼闯雷区。」')
          },
          mentions: ['keeper'],
        },
        {
          id: 'keeper', label: '问：守塔人（你叔叔）', keywords: ['守塔人', '叔叔', '守灯', '陈守灯'],
          reply(c: Context) {
            c.renderer.print('「守灯哥三天前就不见了。」潮叔的声音沉下去，「塔门锁着，灯黑着——他不会丢下灯的，除非……」')
            c.renderer.print('他摇头：「你先去看他留下的东西吧。」')
          },
          mentions: ['key'],
        },
        {
          id: 'key', label: '问：大门钥匙', keywords: ['钥匙', '锁', '大门'],
          reply(c: Context) {
            c.renderer.print('「大门钥匙在我这儿。」潮叔拍了拍胸口，「守灯哥说过：『钥匙只交给拿得出那半封信的人。』」')
          },
          mentions: ['letter'],
        },
        {
          id: 'letter', label: '问：半封信', keywords: ['信', '半封信'],
          reply(c: Context) {
            c.renderer.print('「信？」潮叔眯起眼，「你叔叔的字迹，拿来我瞧瞧。」')
            c.renderer.print('（把半封信递给他：give letter，也可输入「给 潮叔 半封信」）')
          },
        },
        {
          id: 'truth', label: '问：三年前的事', keywords: ['真相', '三年前', '坠海', '以前'],
          reply(c: Context) {
            c.renderer.print('「三年前那场风暴，一条小渔船翻在狗吠峡。」潮叔盯着自己的手，「守灯哥下水捞人，捞上来一个少年。」')
            c.renderer.print('「他自己，再没上来。」')
            c.renderer.print('「这三年，塔是我守的。如今我的眼睛不行了……我怕这灯，真的要断在雾角镇手里。」')
            if (!c.score.has('问出三年前的真相')) c.score.award('问出三年前的真相')
            c.world.addFlag('truth_known')
          },
        },
        {
          id: 'crab', label: '问：螃蟹', keywords: ['螃蟹', '蟹', '吃的'],
          hidden: true,
          reply(c: Context) {
            c.renderer.print('潮叔咧嘴笑了，露出仅剩的几颗牙：「饿了就自己翻石头抓去。别碰红壳的，有毒。」')
          },
        },
      ],
      onGive(c: Context, itemId: string) {
        if (itemId !== 'letter') {
          c.renderer.print('潮叔摆摆手：「这东西你留着。」')
          return false
        }
        if (c.world.hasFlag('letter_given')) {
          c.renderer.print('潮叔：「信你收好，钥匙都给你了。」')
          return false
        }
        c.world.addFlag('letter_given')
        c.renderer.print('潮叔接过半封信，就着檐下的光看了很久。')
        c.renderer.print('「是他的字。」他把信还给你，又从脖子上摘下一把系着红绳的黄铜钥匙，放进你手心——「大门钥匙。拿去。」')
        c.world.gain('key')
        c.score.award('从潮叔手里接过大门钥匙')
        c.renderer.print('（潮叔似乎还有话——试试问「三年前的事」。）')
        c.npcs.unlock('chaoshu', 'truth')
        return true
      },
    }))
  },
}
