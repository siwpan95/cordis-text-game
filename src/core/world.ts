import { Context, Service } from 'cordis'

/** 房间定义（内容插件通过 World.defineRoom 注册） */
export interface Room {
  id: string
  name: string
  description: string
  /** 方向 -> 目标房间 id */
  exits?: Record<string, string>
  /** 是否为黑暗房间（语义由 dark-check 事件的监听插件定义，见 content:darkness） */
  dark?: boolean
}

/** 物品定义 */
export interface ItemDef {
  id: string
  name: string
  description?: string
  /** 是否可拾取，默认 true */
  takeable?: boolean
  /** 使用时的行为（可触发剧情/解锁等） */
  onUse?: (ctx: Context) => void | Promise<void>
  /** 细看时的额外行为（揭示暗藏物、推进线索链） */
  onExamine?: (ctx: Context) => void | Promise<void>
}

/** 可拦截动作的聚合状态（before-move / dark-check 共用形） */
export interface GateState {
  blocked: boolean
  reason?: string
}

/** 存档里的世界状态切片（save/load 用） */
export interface WorldState {
  currentRoom: string
  inventory: string[]
  flags: string[]
  roomItems: Record<string, string[]>
}

/**
 * World：游戏世界状态服务。
 *
 * 它本身也是一个插件（extends Service，挂载后即为 ctx.world）。
 * 房间、物品、玩家进度全部以“可逆副作用”形式写入，因此当对应的
 * 内容插件被卸载时，这些内容会自动从世界里消失。
 *
 * 拦截语义走事件总线：moveTo / takeItem / examine 前会发出
 * before-move / dark-check 聚合事件，任何插件都可置 blocked ——
 * World 本体不知道「黑暗」「潮汐」这些机制的存在。
 */
export class World extends Service {
  private rooms = new Map<string, Room>()
  private items = new Map<string, ItemDef>()
  private roomItems = new Map<string, Set<string>>()
  private player = { currentRoom: '', inventory: [] as string[], flags: new Set<string>() }
  private startRoomId = ''

  constructor(ctx: Context) {
    super(ctx, 'world')
  }

  // ---- 房间 ----
  defineRoom(room: Room): () => void {
    this.rooms.set(room.id, room)
    if (!this.roomItems.has(room.id)) this.roomItems.set(room.id, new Set())
    return () => {
      this.rooms.delete(room.id)
      this.roomItems.delete(room.id)
    }
  }
  getRoom(id: string): Room | undefined {
    return this.rooms.get(id)
  }

  // ---- 物品定义 ----
  defineItem(item: ItemDef): () => void {
    this.items.set(item.id, item)
    return () => { this.items.delete(item.id) }
  }
  getItem(id: string): ItemDef | undefined {
    return this.items.get(id)
  }

  // ---- 物品在房间中的摆放 ----
  placeItem(itemId: string, roomId: string): () => void {
    this.roomItems.get(roomId)?.add(itemId)
    return () => { this.roomItems.get(roomId)?.delete(itemId) }
  }
  getRoomItems(roomId: string): string[] {
    return [...(this.roomItems.get(roomId) ?? [])]
  }

  // ---- 玩家状态 ----
  get currentRoom(): string {
    return this.player.currentRoom
  }
  /** 标记起始房间（内容插件在加载时调用一次） */
  markStart(id: string): void {
    this.startRoomId = id
    if (!this.player.currentRoom) this.player.currentRoom = id
  }
  /** 直接进入某个房间（用于开局） */
  enter(id: string): void {
    this.player.currentRoom = id
  }
  /** 重开：回到起点、清空背包与标记 */
  reset(): void {
    this.player.currentRoom = this.startRoomId
    this.player.inventory = []
    this.player.flags.clear()
  }

  /** 广播 dark-check：默认不拦，由机制插件（黑暗/油灯）决定是否 blocked */
  private async gateDark(roomId: string): Promise<GateState> {
    const gate: GateState = { blocked: false }
    await this.ctx.parallel('world/dark-check', { roomId, gate })
    return gate
  }

  moveTo(direction: string): { ok: boolean; reason?: string } {
    const here = this.rooms.get(this.player.currentRoom)
    if (!here) return { ok: false, reason: '你不在任何房间。' }
    const target = here.exits?.[direction]
    if (!target) return { ok: false, reason: `这个方向（${direction}）没有出口。` }
    const from = this.player.currentRoom
    this.player.currentRoom = target
    this.ctx.emit('game/move', from, target)
    return { ok: true }
  }

  /**
   * 带拦截检查的移动：先广播 before-move（潮汐等机制可拦），
   * 通过后再真正移动。旧 moveTo 保留为无条件版本供内部使用。
   */
  async tryMove(direction: string): Promise<{ ok: boolean; reason?: string }> {
    const gate: GateState = { blocked: false }
    await this.ctx.parallel('world/before-move', { direction, gate })
    if (gate.blocked) return { ok: false, reason: gate.reason ?? '此路不通。' }
    return this.moveTo(direction)
  }

  async takeItem(itemId: string): Promise<{ ok: boolean; reason?: string }> {
    const dark = await this.gateDark(this.player.currentRoom)
    if (dark.blocked) return { ok: false, reason: dark.reason ?? '四周太黑了，你什么也摸不到。' }
    const set = this.roomItems.get(this.player.currentRoom)
    if (!set || !set.has(itemId)) return { ok: false, reason: `这里没有「${itemId}」。` }
    const def = this.items.get(itemId)
    if (def && def.takeable === false) return { ok: false, reason: `「${def.name}」拿不起来。` }
    set.delete(itemId)
    this.player.inventory.push(itemId)
    this.ctx.emit('game/take', itemId)
    return { ok: true }
  }

  /** examine 前的可见性检查（黑暗中细看同样受限） */
  async canInspect(roomId: string = this.player.currentRoom): Promise<{ ok: boolean; reason?: string }> {
    const dark = await this.gateDark(roomId)
    if (dark.blocked) return { ok: false, reason: dark.reason ?? '四周太黑了，你什么也看不清。' }
    return { ok: true }
  }

  hasItem(itemId: string): boolean {
    return this.player.inventory.includes(itemId)
  }
  inventory(): string[] {
    return [...this.player.inventory]
  }
  /** 从背包移除一件物品（give 场景：交出去的东西不再属于玩家） */
  removeItem(itemId: string): void {
    const i = this.player.inventory.indexOf(itemId)
    if (i >= 0) this.player.inventory.splice(i, 1)
  }
  /** 直接把一件已定义的物品收进背包（NPC 赠予/机关奖励用） */
  gain(itemId: string): void {
    if (this.items.has(itemId) && !this.player.inventory.includes(itemId)) {
      this.player.inventory.push(itemId)
    }
  }

  addFlag(flag: string): void {
    this.player.flags.add(flag)
  }
  hasFlag(flag: string): boolean {
    return this.player.flags.has(flag)
  }
  /** 移除一个标记（燃尽/退潮等状态复位用） */
  removeFlag(flag: string): void {
    this.player.flags.delete(flag)
  }

  // ---- 剧情元信息（标题/副标题等，非玩家状态，不进存档） ----
  private meta = new Map<string, string>()
  setMeta(key: string, value: string): void {
    this.meta.set(key, value)
  }
  getMeta(key: string): string | undefined {
    return this.meta.get(key)
  }

  // ---- 存档切片 ----
  exportState(): WorldState {
    const roomItems: Record<string, string[]> = {}
    for (const [room, set] of this.roomItems) roomItems[room] = [...set]
    return {
      currentRoom: this.player.currentRoom,
      inventory: [...this.player.inventory],
      flags: [...this.player.flags],
      roomItems,
    }
  }
  /** 恢复存档切片（只覆盖状态，房间/物品定义仍由插件持有） */
  restoreState(s: WorldState): void {
    this.player.currentRoom = s.currentRoom
    this.player.inventory = [...s.inventory]
    this.player.flags = new Set(s.flags)
    for (const [room, list] of Object.entries(s.roomItems)) {
      if (!this.roomItems.has(room)) this.roomItems.set(room, new Set())
      this.roomItems.get(room)!.clear()
      for (const id of list) this.roomItems.get(room)!.add(id)
    }
  }

  // ---- 名称/别名匹配助手 ----
  /**
   * 匹配规则（IF 惯例 + 中文体验）：
   *  1) id / 名称全等；
   *  2) 长度 ≥2 的查询词与名称互为子串（「钥匙」命中「灯塔大门钥匙」）。
   * 单字查询不做子串匹配，避免「灯」误命中一堆带灯字的物品。
   */
  private match(query: string, id: string, name?: string): boolean {
    const q = query.toLowerCase()
    if (id.toLowerCase() === q) return true
    const n = name?.toLowerCase()
    if (!n) return false
    if (n === q) return true
    return q.length >= 2 && (n.includes(q) || q.includes(n))
  }
  /** 在所有物品定义中按 id 或名称查找 */
  findItem(query: string): string | undefined {
    for (const [id, def] of this.items) {
      if (this.match(query, id, def.name)) return id
    }
    return undefined
  }
  /** 在当前房间的物品中按 id 或名称查找 */
  findInRoom(query: string, roomId: string = this.player.currentRoom): string | undefined {
    for (const id of this.getRoomItems(roomId)) {
      const def = this.items.get(id)
      if (this.match(query, id, def?.name)) return id
    }
    return undefined
  }
}
