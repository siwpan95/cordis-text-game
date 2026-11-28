import { Context, Service } from 'cordis'
import { normalizeInput, hasCJK } from './zh'

/** 一条指令的定义。每个指令本身就是一个插件向注册表注册的“内容”。 */
export interface Command {
  name: string
  description: string
  usage?: string
  aliases?: string[]
  run(args: string[]): void | Promise<void>
}

/** 可作为“方向”的简写，让玩家直接输入 north / n 等即可移动 */
const DIRECTIONS = new Set(['north', 'south', 'east', 'west', 'up', 'down', 'n', 's', 'e', 'w', 'u', 'd'])

/**
 * CommandRegistry：指令注册表服务（ctx.commands）。
 *
 * 所有指令都通过 register() 注册进来；register 返回一个 disposer，
 * 指令插件用 ctx.effect 包裹它，从而实现“卸载插件 = 注销指令”。
 */
export class CommandRegistry extends Service {
  private commands = new Map<string, Command>()

  // 声明对 renderer 的依赖：指令未就绪前不会激活，且能安全访问 ctx.renderer
  static inject = ['renderer']

  constructor(ctx: Context) {
    super(ctx, 'commands')
  }

  /** 注册指令（含别名）。返回注销函数。 */
  register(cmd: Command): () => void {
    const names = [cmd.name, ...(cmd.aliases ?? [])]
    for (const n of names) this.commands.set(n, cmd)
    return () => {
      for (const n of names) {
        if (this.commands.get(n) === cmd) this.commands.delete(n)
      }
    }
  }

  get(name: string): Command | undefined {
    return this.commands.get(name)
  }
  has(name: string): boolean {
    return this.commands.has(name)
  }
  /** 去重后的指令列表（用于 help） */
  list(): Command[] {
    return [...new Set(this.commands.values())]
  }

  /**
   * 解析并派发一行玩家输入（入口先做中文归一化，链路内全为标准指令）。
   * 返回是否听懂——听不懂的输入不消耗回合（经典 IF 惯例）。
   */
  async dispatch(raw: string): Promise<boolean> {
    const input = normalizeInput(raw) ?? raw
    const tokens = input.trim().split(/\s+/).filter(Boolean)
    if (!tokens.length) return false
    let [verb, ...args] = tokens
    let cmd = this.commands.get(verb)
    // 直接输入方向（north/n/北/南...）时，路由到 go 指令
    if (!cmd && DIRECTIONS.has(verb)) {
      args = [verb]
      cmd = this.commands.get('go')
    }
    if (!cmd) {
      // IF 设计共识：报错要指明哪个词没听懂，而不是笼统的「不理解」
      if (hasCJK(verb)) {
        this.ctx.renderer.print(`「${verb}」这个词我没听懂。输入 help 或「指令」查看可用说法。`)
      } else {
        this.ctx.renderer.print(`未知指令：「${verb}」。输入 help 查看可用指令。`)
      }
      return false
    }
    await cmd.run(args)
    return true
  }
}
