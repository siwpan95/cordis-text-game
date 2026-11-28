/**
 * 中文指令支持：中文动词 / 方向 → 标准指令。
 *
 * 设计：只在 dispatch 入口做「归一化」——中文词先翻译成标准指令名，
 * 后续链路与英文输入完全一致，指令插件无需感知玩家用的是哪种语言。
 * 报错时也能精确指出「哪个词没听懂」（IF 设计共识：错误信息要指明问题）。
 */

/** 中文动词 → 标准指令名（最长优先匹配，见 normalizeInput） */
export const VERB_ZH: Record<string, string> = {
  '看': 'look',
  '环顾': 'look',
  '查看四周': 'look',
  '观察': 'look',
  '去': 'go',
  '走': 'go',
  '移动': 'go',
  '前往': 'go',
  '拿': 'take',
  '捡': 'take',
  '捡起': 'take',
  '拾取': 'take',
  '拿起': 'take',
  '用': 'use',
  '使用': 'use',
  '细看': 'examine',
  '检查': 'examine',
  '查看物品': 'examine',
  '查看背包': 'inventory',
  '背包': 'inventory',
  '物品': 'inventory',
  '帮助': 'help',
  '指令': 'help',
  '退出': 'quit',
  '说话': 'talk',
  '对话': 'talk',
  '交谈': 'talk',
  '聊聊': 'talk',
  '问': 'ask',
  '询问': 'ask',
  '打听': 'ask',
  '话题': 'topics',
  '得分': 'score',
  '分数': 'score',
  '成绩': 'score',
  '提示': 'hint',
  '给': 'give',
  '递给': 'give',
  '存档': 'save',
  '读档': 'load',
  '重来': 'restart',
  '重新开始': 'restart',
}

/** 中文方向 → 标准方向键（exits 里的键是英文） */
export const DIR_ZH: Record<string, string> = {
  '北': 'north', '南': 'south', '东': 'east', '西': 'west', '上': 'up', '下': 'down',
  '北边': 'north', '南边': 'south', '东边': 'east', '西边': 'west',
  '上面': 'up', '下面': 'down', '楼上': 'up', '楼下': 'down',
}

/** 是否包含中文字符 */
export function hasCJK(s: string): boolean {
  return /[\u4e00-\u9fff]/.test(s)
}

/**
 * 对一行输入做中文归一化：
 *  - 首词若是中文动词，替换为标准指令名，其余作参数原样保留；
 *  - 首词若是中文方向，路由为 go <方向>；
 *  - 其余情况原样返回（英文输入零开销）。
 * 返回 null 表示「认不出这个中文词」（由调用方给出精确报错）。
 */
export function normalizeInput(input: string): string | null {
  const tokens = input.trim().split(/\s+/).filter(Boolean)
  if (!tokens.length) return input
  const verb = tokens[0]
  const rest = tokens.slice(1)

  if (hasCJK(verb)) {
    // 完整首词命中（如「查看背包」「重新开始」这类多字词）
    if (VERB_ZH[verb]) return [VERB_ZH[verb], ...rest].join(' ')
    if (DIR_ZH[verb]) return ['go', DIR_ZH[verb], ...rest].join(' ')
    // 单字动词带字粘连的情况：如「拿火把」未分词——拆出首字再试
    if (verb.length > 1 && VERB_ZH[verb[0]]) {
      return [VERB_ZH[verb[0]], verb.slice(1), ...rest].join(' ')
    }
    // 纯名词（如直接输物品名）不做动词猜测，交回原样让上层报错
    return input
  }
  return input
}
