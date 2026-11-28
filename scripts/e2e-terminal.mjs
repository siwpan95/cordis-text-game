/**
 * 终端版端到端测试：把游戏当子进程跑起来，交替用「编号」和「直接打字（含中文）」喂输入。
 *
 * 两个场景：
 *  1) 旧剧情「迷雾地窖」（GAME=cellar）：回归验证黑暗/火把/铁箱链 + 编号菜单；
 *  2) 新剧情「雾角灯塔」（默认）：话题对话 + 谜题链 + 结局结算 + 中文指令。
 *
 * 用「等待输出出现标记」代替固定 sleep，避免时序抖动导致的假失败。
 * 用法：npm run e2e
 */
import { spawn } from 'node:child_process'

/** 每回合行动选项区块的标记，出现一次 = 游戏在等一次输入 */
const PROMPT_MARK = '（输入编号选择，或直接输入指令，回车跳过）'

/** 依次执行：数字=点编号菜单，其它=直接输入指令 */
const CELLAR_SCRIPT = [
  '2',              // 庭院：捡起火把
  '1',              // 向北 -> 大厅
  '2',              // 大厅：向下 -> 地窖
  '3',              // 地窖（黑）：使用火把（新版菜单含「细看铁箱」项，顺位后移）
  '3',              // 地窖（亮）：捡起锈钥匙
  'take treasure',  // 直接打字：拿金币
  'use key',        // 直接打字：开箱
  'quit',           // 退出
]
const CELLAR_EXPECT = [
  ['编号菜单出现', PROMPT_MARK],
  ['编号2捡到火把', '你拿起了火把。'],
  ['编号1走到大厅', '【昏暗的大厅】'],
  ['编号2下到地窖', '这里一片漆黑'],
  ['编号3点亮火把', '你点亮了火把'],
  ['编号3捡到锈钥匙', '你拿起了锈钥匙。'],
  ['文本输入拿到金币', '你拿起了闪亮金币。'],
  ['文本输入开箱', '铁箱弹开'],
  ['退出流程正常', '再见，冒险者！'],
]

const LIGHTHOUSE_SCRIPT = [
  '1',              // 码头：向北 -> 小巷
  '问 风暴',        // 中文输入：话题对话
  'west',           // 小巷 -> 小屋
  'take letter',    // 拿半封信
  'take cloth',     // 拿鹿皮布
  '细看 腌菜缸',    // 中文输入：揭示摇柄
  'take crank',     // 捡摇柄
  'east',           // 回小巷
  '给 潮叔 半封信', // 中文输入：give 链换钥匙
  'north',          // -> 防波堤
  '用 钥匙',        // 中文输入：开大门
  'north',          // -> 门厅
  'east',           // -> 储物间
  'take funnel',
  'take oilcan',
  '用 漏斗',        // 装油
  '用 摇柄',        // 装摇柄
  '用 发电机',      // 供电
  'west',           // -> 门厅
  'up',             // -> 楼梯间
  'up',             // -> 灯室
  '用 鹿皮布',      // 擦镜
  '用 满灯油的铜壶',// 灌油
  '用 点火杆',      // 点灯 → 结局
  'quit',
]
const LIGHTHOUSE_EXPECT = [
  ['中文话题对话生效', '风暴今晚到'],
  ['细看揭示摇柄', '铁摇柄'],
  ['give 换到钥匙', '大门钥匙'],
  ['大门打开', '缓缓荡开'],
  ['装油成功', '灌满铜壶'],
  ['发电机供电', '嗡嗡转起来'],
  ['擦镜成功', '涌进来'],
  ['点灯成功', '灯塔，亮了'],
  ['结局结算', '结局 · 引航'],
  ['退出流程正常', '再见，冒险者！'],
]

function runScenario(name, script, expectations, envExtra) {
  return new Promise((resolve, reject) => {
    const child = spawn('npx', ['tsx', 'src/index.ts'], {
      cwd: process.cwd(),
      shell: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, ...envExtra },
    })

    let out = ''
    child.stdout.on('data', (d) => { out += d.toString() })
    child.stderr.on('data', (d) => { out += d.toString() })

    const countMarks = () => out.split(PROMPT_MARK).length - 1
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))

    async function waitFor(fn, timeoutMs = 30000) {
      const start = Date.now()
      while (!fn()) {
        if (Date.now() - start > timeoutMs) throw new Error('等待超时：游戏未按预期输出')
        await wait(50)
      }
    }

    ;(async () => {
      await waitFor(() => countMarks() >= 1 || out.includes('再见，冒险者！'))
      for (let i = 0; i < script.length; i++) {
        await waitFor(() => countMarks() >= i + 1 || out.includes('再见，冒险者！'))
        child.stdin.write(script[i] + '\n')
      }
      await waitFor(() => out.includes('再见，冒险者！'), 10000)
      child.kill()

      const failed = expectations.filter(([, text]) => !out.includes(text))
      for (const [ename, text] of expectations) {
        console.log(`  ${out.includes(text) ? '✓' : '✗'} ${ename}`)
      }
      if (failed.length) {
        console.error(`\n❌ ${name} 失败：${failed.length} 项断言未通过`)
        for (const [ename, text] of failed) console.error(`   - ${ename}（缺少「${text}」）`)
        console.error(out.slice(-1500))
        process.exit(1)
      }
      console.log(`✅ ${name} 通过（共 ${script.length} 步）\n`)
      resolve()
    })().catch((e) => {
      child.kill()
      console.error(`❌ ${name} 异常：`, e.message)
      console.error(out.slice(-1500))
      process.exit(1)
    })
  })
}

async function main() {
  await runScenario('旧剧情 e2e（迷雾地窖 · 编号菜单 + 文本输入 + 退出）', CELLAR_SCRIPT, CELLAR_EXPECT, { GAME: 'cellar' })
  await runScenario('新剧情 e2e（雾角灯塔 · 中文指令 + 谜题链 + 结局）', LIGHTHOUSE_SCRIPT, LIGHTHOUSE_EXPECT, {})
  console.log('✅ 终端版 e2e 全部通过（双剧情）')
  process.exit(0)
}

main().catch((e) => {
  console.error('❌ e2e 异常：', e.message)
  process.exit(1)
})
