import type { Context } from 'cordis'

/**
 * save / load / restart 指令插件。
 *
 * 存档只序列化「状态切片」（房间物品摆放/背包/flags/得分/话题解锁/回合数），
 * 房间与物品「定义」由内容插件持有——载入时插件已挂载，定义天然在位。
 *
 * 持久化：终端用文件 `.save.json`（node:fs 动态引入，网页构建标记 external）；
 * 网页版降级为 localStorage。同一份指令插件，两种渲染层零改动。
 *
 * restart 的基线快照在本插件激活（apply）时捕获——入口把本插件排在
 * 内容插件之后挂载，快照即为「 pristine 开局状态」。
 */
export const saveloadPlugin = {
  name: 'command:saveload',
  inject: ['world', 'renderer', 'commands', 'score', 'npcs', 'turns'],
  apply(ctx: Context) {
    // restart 基线：apply 时内容插件已挂载完毕（入口保证顺序）
    const baseline = ctx.world.exportState()

    const snapshot = () => ({
      v: 1,
      world: ctx.world.exportState(),
      score: ctx.score.exportState(),
      npcs: ctx.npcs.exportState(),
      turns: ctx.turns.exportState(),
      savedAt: new Date().toISOString(),
    })

    const restore = (data: any): void => {
      ctx.world.restoreState(data.world)
      ctx.score.restoreState(data.score)
      ctx.npcs.restoreState(data.npcs)
      ctx.turns.restoreState(data.turns)
    }

    // ---- 持久化后端：node 文件 或 localStorage ----
    const saveToDisk = async (data: any): Promise<void> => {
      const fs = await import('node:fs')
      fs.writeFileSync('.save.json', JSON.stringify(data, null, 2), 'utf-8')
    }
    const loadFromDisk = async (): Promise<any> => {
      const fs = await import('node:fs')
      if (!fs.existsSync('.save.json')) return null
      return JSON.parse(fs.readFileSync('.save.json', 'utf-8'))
    }
    const saveToWeb = (data: any): void => {
      localStorage.setItem('cordis-text-game-save', JSON.stringify(data))
    }
    const loadFromWeb = (): any => {
      const raw = localStorage.getItem('cordis-text-game-save')
      return raw ? JSON.parse(raw) : null
    }
    const isNode = typeof process !== 'undefined' && !!(process as any).versions?.node

    ctx.effect(() => ctx.commands.register({
      name: 'save',
      description: '保存进度',
      usage: 'save（也可输入「存档」）',
      async run() {
        const data = snapshot()
        try {
          if (isNode) await saveToDisk(data)
          else saveToWeb(data)
          ctx.renderer.print('进度已保存。')
        } catch (e) {
          ctx.renderer.print('保存失败：' + (e instanceof Error ? e.message : String(e)))
        }
      },
    }))

    ctx.effect(() => ctx.commands.register({
      name: 'load',
      description: '读取存档',
      usage: 'load（也可输入「读档」）',
      async run() {
        try {
          const data = isNode ? await loadFromDisk() : loadFromWeb()
          if (!data) {
            ctx.renderer.print('没有找到存档。')
            return
          }
          restore(data)
          ctx.renderer.print(`进度已载入（存档时间 ${data.savedAt}）。`)
          await ctx.commands.dispatch('look')
        } catch (e) {
          ctx.renderer.print('读取失败：' + (e instanceof Error ? e.message : String(e)))
        }
      },
    }))

    ctx.effect(() => ctx.commands.register({
      name: 'restart',
      description: '重开一局（回到初始状态）',
      usage: 'restart（也可输入「重来」）',
      async run() {
        restore({ world: baseline, score: { awards: [], max: ctx.score.max }, npcs: { unlocked: [] }, turns: { count: 0 } })
        ctx.npcs.reset()
        ctx.renderer.print('一切回到风暴前夜。')
        await ctx.commands.dispatch('look')
      },
    }))
  },
}
