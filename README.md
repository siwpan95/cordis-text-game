# Cordis 文字游戏（雾角灯塔）

## 仓库角色定位（投资组合分级 ①）

> 本仓在 siwpan 投资组合（D:/projects/repos，共 133 仓）中定级为 **① 核心推进**，领域 **游戏引擎/框架**，定位 **引擎平台层**。
> **角色**：Cordis 文字冒险引擎样例，随 cordis 维护。
> **维护策略**：① 核心推进——持续投入、不允许冻结；随所属收敛点 / 流水线长期演进。
> 投资组合统一分级索引（多机可查）：[组合分级决策索引 · allin 事实源](https://gitee.com/siwpan/allin/blob/master/docs/事实源/组合分级决策索引.md)。

一个基于 [Cordis](https://github.com/cordiverse/cordis) 的「**一切皆插件**」文字冒险引擎示例。

核心思想：引擎本身只负责「把插件编排起来」——房间、物品、NPC、指令、计分、渲染层、甚至硬核难度机制，全是可装卸的插件。换一张地图、加一条指令、换一套剧情、把终端换成网页，都只是「挂/卸一个插件」的事，无需改动任何核心代码。

## 运行

```bash
npm install
npm start          # 启动交互式文字游戏（终端，默认新剧情「雾角灯塔」）
npm run dev        # 同 start，但带热重载（tsx watch）
npm run play       # CLI 剧情实录：非交互跑完整个游戏流程并输出完整文字实录
npm run smoke      # 非交互式冒烟测试：双剧情回归 + 中文 + 硬核 + 存档
npm run e2e        # 终端版端到端：双剧情，编号菜单 + 文本/中文输入 + 退出流程
npm run build      # tsc 类型检查 + 产出 dist/
npm run build:web  # 用 esbuild 把网页版打包为 public/game.js
npm run web        # 构建网页版并启动本地静态服务（http://localhost:8080）
```

剧情与难度开关（终端）：

```bash
npm start                       # 新剧情「雾角灯塔」普通模式
GAME=cellar npm start           # 回到旧示例剧情「迷雾地窖」——换剧情=换内容插件
HARDCORE=1 npm start            # 硬核模式（油灯燃尽 + 潮汐 + 更短的风暴倒计时）
HARDCORE=1 GAME=cellar npm start  # 组合无效：张力机制属于灯塔剧情
npm start -- --hardcore         # 参数写法，等价 HARDCORE=1
npm run play                    # 灯塔剧情实录（普通模式，真结局路线，52 回合）
npm run play -- --hardcore      # 硬核模式实录（高效路线，42 回合内点亮）
npm run play -- --cellar        # 旧剧情完整通关实录
```

网页版：`npm run web` 后打开 http://localhost:8080；硬核模式用 `?hardcore` 开启。

> 终端交互需在真实终端（TTY）中进行；`smoke` 用内置的「捕获渲染器」跑完整流程，适合 CI / 验证。
> 网页版打开后即为同一套引擎，只是渲染层换成 `WebRenderer`，游戏逻辑零改动。

## 玩法（主剧情：雾角灯塔）

风暴之夜。守塔人陈守灯失踪三天，灯塔黑着；今夜最后一班渡轮「望潮号」要过狗吠峡。
你受托来接岗——**天亮之前，把灯点亮**。

- **点亮灯室需要三件事**：电（发电机缺摇柄）、油（油壶+漏斗+油桶）、亮（鹿皮布擦透镜）。
- **钥匙**不挂在门上：叔叔把它托给了「拿得出半封信的人」——去小巷找潮叔聊聊（`talk` / `问 <话题>`）。
- **暗藏一线**：卧室书架第二层有个空缺，灯室玻璃罩上刻着星图——书架后面另有天地。
- **三个结局**：「引航」（点亮即成）、「守塔人」（点亮+暗室+真相，满分线）、「黑暗中的船」（风暴抵达前没点着，可 `restart`）。
- **计分**：12 个里程碑各 1 分，`score` 看进度；潮叔的分层提示 `hint` 越问越明白（普通模式无惩罚）。
- **存档**：`save` / `load`（终端写 `.save.json`，网页版用 localStorage），`restart` 重开。

指令（中英双轨，可混用）：

| 功能 | 英文 | 中文/别名 |
|---|---|---|
| 环顾 | `look`(l) | 看 / 环顾 |
| 移动 | `go <dir>`；north/n… | 去/走 + 北/南/东/西/上/下（也可直接输「北」） |
| 拾取 | `take`(get) | 拿 / 捡 / 拾取 |
| 细看 | `examine`(x) | 细看 / 检查 |
| 使用 | `use`(u)（含陈设：发电机/点火杆/大门） | 用 |
| 背包 | `inventory`(i) | 背包 / 物品 |
| 交谈 | `talk` | 对话 / 聊聊 |
| 打听 | `ask <话题>`（Ask/Tell） | 问（如「问 风暴」） |
| 话题表 | `topics` | 话题 |
| 递物 | `give <物品> [to <人>]` | 给（如「给 潮叔 半封信」） |
| 计分 | `score` | 得分 / 分数 |
| 提示 | `hint` | 提示（灯塔剧情自带，潮叔口吻） |
| 存读档 | `save` / `load` / `restart` | 存档 / 读档 / 重来 |
| 其他 | `help`(h) `quit`(q) | 帮助 / 指令 / 退出 |

物品与话题都支持**部分匹配**：「拿 钥匙」能命中「灯塔大门钥匙」。听不懂的输入不消耗回合，且报错会指出具体哪个词没看懂。

旧示例剧情「迷雾地窖」仍在（`GAME=cellar`）：庭院→大厅→地窖，火把+铁箱两步谜题，作为引擎的最小可读样例保留。

## 目录结构

```
cordis-text-game/
├─ src/
│  ├─ index.ts / web.ts        # 终端 / 网页入口：各自传入渲染器类
│  ├─ entry.ts                 # 共享挂载清单：核心服务→指令→剧情→存档→主循环
│  ├─ play.ts                  # CLI 剧情实录：非交互跑通整个游戏流程（--cellar/--hardcore）
│  ├─ smoke.ts                 # 非交互冒烟测试（CaptureRenderer，六组断言）
│  ├─ core/                    # 核心「服务」插件（仍是插件）
│  │  ├─ renderer.ts           #   Renderer 接口（渲染层抽象 + 可选 choose 能力）
│  │  ├─ world.ts              #   World：房间/物品/玩家 + 存档切片 + 门禁聚合事件
│  │  ├─ commands.ts           #   CommandRegistry：指令注册表（中文归一化入口）
│  │  ├─ choices.ts            #   ChoiceUI：按世界状态生成可点选项（含对话组/细看组）
│  │  ├─ turns.ts              #   TurnService：回合计数（game/turn 事件）
│  │  ├─ score.ts              #   ScoreService：里程碑计分（幂等、可存档）
│  │  ├─ npc.ts                #   NpcService：NPC + Ask/Tell 话题解锁链
│  │  ├─ zh.ts                 #   中文动词/方向 → 标准指令映射
│  │  ├─ directions.ts         #   方向标签与归一化
│  │  └─ types.ts              #   全局类型增强（服务/事件挂到 Context）
│  ├─ plugins/
│  │  ├─ terminal-renderer.ts  # 渲染层插件：终端（node readline，编号菜单）
│  │  ├─ web-renderer.ts       # 渲染层插件：网页（DOM，按钮 + 输入框）
│  │  ├─ game-loop.ts          # 系统插件：输入→派发→tick→输出 主循环
│  │  ├─ mechanics/
│  │  │  └─ hardcore.ts        # 硬核机制插件：油灯燃尽 + 潮汐（默认不挂载）
│  │  ├─ commands/             # 指令插件（每个文件 = 一个指令）
│  │  │  ├─ look  go  take  examine  use  inventory  give
│  │  │  ├─ talk  ask  topics  score  saveload(save/load/restart)
│  │  │  └─ help  quit  greet(旧剧情专属)
│  │  └─ content/              # 内容插件（游戏数据也是插件）
│  │     ├─ map items room-extras extras        # 旧剧情「迷雾地窖」全套
│  │     └─ lighthouse/                         # 新剧情「雾角灯塔」插件包
│  │        ├─ map.ts      #   9 房间（码头→小巷→小屋/堤道→门厅→储物间/楼梯间→卧室/暗室→灯室）
│  │        ├─ items.ts    #   物品（onUse/onExamine 行为）
│  │        ├─ fixtures.ts #   陈设（发电机/腌菜缸/书架/点火杆…，揭示型线索）
│  │        ├─ npcs.ts     #   潮叔（Ask/Tell 话题链 + 彩蛋 + 收信换钥匙）
│  │        ├─ puzzles.ts  #   门禁拦截 + 摆放 + 计分挂接（12 里程碑）
│  │        ├─ atmosphere.ts  # 风暴倒计时播报 + 半黑暗氛围
│  │        ├─ hints.ts    #   分层提示（模糊→具体，潮叔口吻，随存档走）
│  │        ├─ endings.ts  #   三结局结算（有名有来由味道不同）
│  │        ├─ constants.ts#   时限/燃尽/潮汐参数
│  │        └─ index.ts    #   聚合导出 + 开场引子
│  └─ public/index.html       # 网页版页面（构建产物 game.js 已 gitignore）
└─ scripts/
   ├─ serve.mjs               # 极简无依赖静态服务器（npm run web 用）
   └─ e2e-terminal.mjs        # 终端版端到端测试（双剧情）
```

## 架构要点（Cordis 三板斧）

1. **`Context` 是服务容器**：`new Context()` 自动装载 `events/logger/reflect/registry/fiber`。各能力通过 `ctx.<服务名>` 获取，而非 `import` 具体实现——依赖倒置，换实现零改动。
2. **`inject` 声明依赖**：插件用 `inject: ['world','score']` 声明所需服务，Cordis 自动按依赖图编排激活顺序，未声明就访问会直接报错（运行时的依赖纪律）。
3. **`effect` 可逆副作用**：所有注册（`ctx.provide` / `ctx.commands.register` / `ctx.on` / 内容写入）都通过 `ctx.effect(...)` 进行，**插件卸载时自动按逆序回滚**——没有内存泄漏，没有手动清理。

## 机制与内容如何解耦（本项目最核心的示范）

**门禁/黑暗是聚合事件，不是硬编码**：`World.tryMove` 发 `world/before-move`、`takeItem/examine/use` 发 `world/dark-check`，任何插件都能置 `blocked`——

- 旧剧情的黑暗机制（`content:darkness`）监听 dark-check 拦截拾取：地窖不点灯，什么都摸不到；
- 灯塔剧情监听 before-move：大门锁着、书架顶在墙上，走不过去；
- 硬核插件监听同一组事件：未通电且油灯未亮时，楼梯间/灯室是真黑暗，涨潮时防波堤断行。
  World 本体从头到尾不知道「黑暗」「锁」「潮汐」的存在。

**张力机制 = 可选插件**：`mechanics:hardcore` 不挂载就没有燃尽/潮汐，普通模式零压力；挂载即生效，卸载即回滚（油灯这个物品本身也会从世界里消失）。

**计分是事件驱动的**：`game/take` / `game/move` / 话题 reply / onUse 里调 `ctx.score.award(理由)`（幂等），`score` 命令读总数——指令源码零改动。

**NPC 对话是 Ask/Tell 话题系统**（借鉴 Quest/QuestJS 官方设计）：话题初始只开放一部分，其余靠 `mentions` 链解锁——「知道该问什么」本身是谜题的一环；问没准备的话题必须落进兜底台词；台词读 flags 随剧情变化；隐藏话题（问「螃蟹」）留给自由输入的彩蛋。

**分层提示**（借鉴 intfiction.org「Hint Systems Good and Bad」共识）：`hint` 按当前卡点给三档提示（模糊→具体，最后一档即最小攻略），档位存进 flags 天然随存档走，且带潮叔的口吻——「用完提示反而更喜欢这个游戏」。

**谜题链设计**（借鉴 IF 谜题设计共识）：每个谜题 = 锁住的门/容器 + 指向解法的线索链（腌菜缸→摇柄→发电机；玻璃罩星图→书架空缺→暗室）；点火杆的透明度清单一次说清还缺什么——玩家永远知道卡在哪、下一步去哪找。

## 如何扩展（加东西 = 加插件）

### 1. 新增一条指令

新建 `src/plugins/commands/xxx.ts`，`inject` 声明所需服务，`ctx.effect(() => ctx.commands.register({...}))` 注册，然后在 `src/entry.ts` 挂载。卸载该插件，指令自动消失。（中文别名若需映射，在 `core/zh.ts` 的 `VERB_ZH` 加一行即可。）

### 2. 新增一个渲染层

实现 `Renderer` 接口（print/prompt/close，可选 choose），把类传给 `mountGame(ctx, MyRenderer)`。终端/网页两版唯一差异就是这一行。

### 3. 新增内容（房间/物品/NPC/剧情）

内容也是插件：`inject: ['world']` 后 `defineRoom/defineItem/defineNpc`，全部用 `ctx.effect` 包裹以便可逆。整套换剧情 = 写一个剧情插件包（见 `src/plugins/content/lighthouse/`），在入口替换挂载清单——「雾角灯塔」与「迷雾地窖」的切换就是两次 `GAME=` 环境变量的差别。

### 4. 用事件总线解耦机制

监听 `room/describe` 往描述里追加内容、监听 `game/turn` 做回合触发、监听 `world/before-move` / `world/dark-check` 拦截动作、监听 `game/take` 挂计分——全程不碰 look/go/take 源码。

## 已知说明

- 当前使用官方 `cordis@4.0.0-rc.9`（rc 阶段，API 可能微调；本项目已以实际类型定义为准）。
- `rc` 版 `waterfall` 事件会丢失初始值，本工程统一用 `parallel` + 共享对象做聚合（见 look / 门禁 / dark-check）。
- 插件运行时受 inject 纪律约束：未声明就访问 `ctx.<服务>` 会抛 `cannot get property without inject`——需要把 ctx 透传给内容回调的指令插件（use/examine/ask/give），已在 inject 里预声明 `score/npcs`。
- 浏览器构建以 `--external:node:fs` 隔离存档的文件读写（网页版走 localStorage）；终端渲染器只在 node 入口静态引入，浏览器包天然不含 readline。

## 许可

- MIT，见 [LICENSE](LICENSE)。
- MIT License —— 保留版权声明即可。

<!-- 补写记账：cordis-text-game · 本段由 allin 仓 tools/publish_area_readme_sections.py 依据本仓自身事实补写 -->
