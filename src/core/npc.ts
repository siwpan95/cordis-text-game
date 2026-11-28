import { Context, Service } from 'cordis'

/**
 * NPC 对话类型（调研来源：Quest/QuestJS 的 Ask/Tell 话题系统）：
 *  - 「知道该问什么」本身是谜题的一环：话题默认锁定，靠 mentions 链解锁；
 *  - 台词随世界状态变化：reply 是函数，可读 flags 决定说什么；
 *  - 每个话题带 label（可点按钮显示）与 keywords（自由输入匹配）；
 *  - 必须有兜底（fallback）——问了没准备的话题也要有合理解答。
 */
export interface NpcTopic {
  /** 话题 id（ask 命令的目标词，也用于 mentions 解锁引用） */
  id: string
  /** 按钮显示文本（如「问：大门钥匙」） */
  label: string
  /** 自由输入匹配词（子串包含即命中，如 ['钥匙','锁']） */
  keywords: string[]
  /** 台词（可读 ctx.world 状态决定内容，可 addFlag / award / mentions） */
  reply: (ctx: Context) => void | Promise<void>
  /** 说出本话题后解锁的话题 id 列表（TOPICS 随剧情推进增长） */
  mentions?: string[]
  /** 是否隐藏（自由输入可命中，但不进 topics 列表——留给彩蛋） */
  hidden?: boolean
}

export interface NpcDef {
  id: string
  name: string
  /** 所在房间 id（talk/ask 需要在场） */
  roomId: string
  /** talk 时的开场白（可随状态变化） */
  greet: (ctx: Context) => string | void
  /** 话题列表；startsUnlocked 之外的话题初始锁定 */
  topics: NpcTopic[]
  /** 初始即可问的话题 id（其余靠 mentions 解锁） */
  startsUnlocked?: string[]
  /** 问了未解锁/不存在话题时的兜底台词 */
  fallback?: string
  /** 玩家 give 物品给 NPC 时的处理；返回 true 表示收下了 */
  onGive?: (ctx: Context, itemId: string) => boolean
}

/** 解锁后的话题快照（topics 命令 / 对话按钮用） */
export interface TopicView {
  npcId: string
  topicId: string
  label: string
}

/**
 * NpcService：NPC 状态服务（ctx.npcs）。
 *
 * NPC 的「位置/台词/话题」是内容（剧情插件 defineNpc 定义，可逆卸载），
 * 「哪些话题已解锁」是玩家进度（本服务维护，随存档走）。
 */
export class NpcService extends Service {
  private npcs = new Map<string, NpcDef>()
  private unlocked = new Map<string, Set<string>>()
  private initial = new Map<string, string[]>()

  constructor(ctx: Context) {
    super(ctx, 'npcs')
  }

  defineNpc(npc: NpcDef): () => void {
    this.npcs.set(npc.id, npc)
    const start = npc.startsUnlocked ?? npc.topics.filter((t) => !t.hidden).map((t) => t.id)
    this.initial.set(npc.id, [...start])
    if (!this.unlocked.has(npc.id)) {
      this.unlocked.set(npc.id, new Set(start))
    }
    return () => { this.npcs.delete(npc.id) }
  }

  get(id: string): NpcDef | undefined {
    return this.npcs.get(id)
  }

  /** 当前房间在场的 NPC（最多取一个，多 NPC 时第一个） */
  npcIn(roomId: string): NpcDef | undefined {
    for (const npc of this.npcs.values()) {
      if (npc.roomId === roomId) return npc
    }
    return undefined
  }

  /** 按 id 或名称找 NPC */
  find(query: string): NpcDef | undefined {
    const q = query.toLowerCase()
    for (const npc of this.npcs.values()) {
      if (npc.id.toLowerCase() === q || npc.name.toLowerCase() === q) return npc
    }
    return undefined
  }

  /** 话题是否已解锁 */
  knows(npcId: string, topicId: string): boolean {
    return this.unlocked.get(npcId)?.has(topicId) ?? false
  }

  /** 解锁话题（mentions 链） */
  unlock(npcId: string, topicId: string): void {
    if (!this.unlocked.has(npcId)) this.unlocked.set(npcId, new Set())
    this.unlocked.get(npcId)!.add(topicId)
  }

  /** 已解锁话题的可见列表（按定义序；隐藏话题除外） */
  knownTopics(npcId: string): TopicView[] {
    const npc = this.npcs.get(npcId)
    if (!npc) return []
    const views: TopicView[] = []
    for (const t of npc.topics) {
      if (t.hidden) continue
      if (this.knows(npcId, t.id)) views.push({ npcId, topicId: t.id, label: t.label })
    }
    return views
  }

  /**
   * 自由输入匹配：先按话题 id 精确匹配，再按 keywords 子串匹配。
   * 返回命中的话题（含隐藏话题——自由输入允许挖出彩蛋）。
   */
  matchTopic(npc: NpcDef, query: string): NpcTopic | undefined {
    const q = query.toLowerCase()
    for (const t of npc.topics) {
      if (t.id.toLowerCase() === q) return t
    }
    for (const t of npc.topics) {
      if (t.keywords.some((k) => q.includes(k.toLowerCase()) || k.toLowerCase().includes(q))) return t
    }
    return undefined
  }

  /** 重开：话题解锁退回初始状态（restart 用） */
  reset(): void {
    for (const [id, start] of this.initial) {
      this.unlocked.set(id, new Set(start))
    }
  }

  // ---- 存档切片 ----
  exportState(): { unlocked: [string, string[]][] } {
    return {
      unlocked: [...this.unlocked.entries()].map(([k, v]) => [k, [...v]]),
    }
  }
  restoreState(s: { unlocked: [string, string[]][] }): void {
    this.unlocked = new Map(s.unlocked.map(([k, v]) => [k, new Set(v)]))
  }
}
