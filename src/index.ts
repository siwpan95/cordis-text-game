/**
 * 入口：创建一个 Cordis 根 Context，按「一切皆插件」的方式把各能力挂载上去。
 * 挂载清单在 src/entry.ts——终端版传入 TerminalRenderer；网页版（web.ts）
 * 传 WebRenderer，其余零改动。终端渲染器只在 node 入口静态引入，
 * 因此浏览器打包天然不含 node:readline。
 */
import { Context } from 'cordis'
import './core/types'
import { TerminalRenderer } from './plugins/terminal-renderer'
import { mountGame } from './entry'

const ctx = new Context()

mountGame(ctx, TerminalRenderer).catch((e) => {
  console.error(e)
  process.exit(1)
})
