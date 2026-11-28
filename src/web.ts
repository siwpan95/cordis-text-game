/**
 * 网页版入口：与 src/index.ts 共用 src/entry.ts 的挂载清单，唯一区别是传入
 * WebRenderer 而非 TerminalRenderer。游戏逻辑（指令/内容/主循环）完全复用。
 *
 * 构建/运行见 package.json 的 build:web / web 脚本（esbuild 打包为浏览器 ES Module）。
 * 网页版硬核模式：URL 带 ?hardcore 开启（浏览器无 process.argv）。
 */
import { Context } from 'cordis'
import './core/types'
import { WebRenderer } from './plugins/web-renderer'
import { mountGame } from './entry'

const ctx = new Context()

mountGame(ctx, WebRenderer).catch((e) => {
  console.error(e)
})
