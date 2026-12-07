# DSH 铃声提醒 · dsh-harness-orb

![图标](icon.svg)

给 DeepSeek Harness 加一道**真的会喊你**的提醒：回合跑完、或者 DSH 正在等你批准 / 回答时，只要窗口不在前台，就响铃并弹出系统通知。

侧栏那个绿点 / 橙点只有在你回头看屏幕时才有用。这个插件负责把你从别的应用里叫回来。

> 📖 **全文约 5 分钟读完**（正文约 2000 字）。只想知道怎么装、怎么配，直接看「安装」和「配置」两节，约 1 分钟。

---

## 功能

- **两种触发时机**
  - 回合跑完（包括你正开着的那条会话）；
  - DSH 正在等你——工具审批、智能体提问，以及其它需要你确认的交互。
- **只在窗口不在前台时提醒**，不打扰你正在盯着屏幕的时刻。
- **通知带会话名**，点击通知会切回窗口并直接打开那条会话。
- **重复提醒没有次数上限**：没人处理的提醒会一直重复，间隔从 2 分钟起逐步加长，到上限（默认 15 分钟）后按这个节奏继续，直到你处理它或打开那条会话。你看到了但走开，也照样会被叫回来。
- **间隔上限可改**：5 / 10 / 15 / 30 分钟，默认 15。
- **免打扰**：可以设每天固定时段，也可以临时暂停 30 分钟 / 1 小时 / 4 小时 / 到明天早上；暂停期间不响，提醒不丢，时段结束后继续催。
- **关闭再打开不会失效**：重开应用时，仍在等待的提醒（未处理的请求、侧栏里还没读的"跑完"）会被接管，继续按上面的节奏催。
- **三档独立提示音**：完成 / 待审批 / 待回答各一套，可用内置铃音，也可换成自己的音频文件。
- **重复提醒可加大音量**：第 2 次约 1.5 倍、之后 2 倍，可开关。

## 安装

需要 **DeepSeek Harness Desktop**（或带 Web GUI 的 DSH）。本插件是 DSH 的 bundle，包含一个 Host 行和一个浏览器模块，**没有构建步骤**，也**没有发布到 npm**。

```mermaid
flowchart LR
    A["① 复制仓库地址"] --> B["② 设置 → 插件"] --> C["③ 添加插件"] --> D["④ 粘贴地址并安装"] --> E["⑤ 启用"] --> F["⑥ 插件页里配置"]
```

### 方式一：粘贴仓库地址（推荐）

1. 复制本仓库地址：`https://github.com/ST0new/dsh-harness-orb`
2. 打开 DSH → **设置 → 插件** → **「添加插件」**
3. 把地址粘贴到安装输入框，确认安装（这一步会通过 git 克隆仓库并装进当前 profile，需要联网）
4. 安装完成后在插件页启用它，点开本插件，描述下方的设置区就是配置入口

> 安装对话框本身就以 `https://github.com/author/dsh-plugin` 这样的仓库地址作为示例，直接粘贴本仓库链接即可，不需要手动 clone。

### 方式二：本地目录（适合改代码）

1. 克隆仓库：

   ```bash
   git clone https://github.com/ST0new/dsh-harness-orb.git
   ```

2. **设置 → 插件 →「添加插件」** → 选择该目录。
3. 启用后同样在本插件的详情页里配置。

> 这一方式是把目录**链接**进 profile，所以之后 `git pull` 的改动会直接生效——在插件页把本插件**关闭再启用**即可重新加载浏览器模块，不必重启应用。

### 更新

从仓库地址安装后，插件页会为这个插件提供**更新**入口（按仓库的最新提交重新安装）；若没有更新入口，先移除再重新添加一次即可。

安装完成后第一次触发提醒时，如果系统通知没有出现，请检查系统/应用的**通知权限**是否允许；权限不可用时插件仍会响铃。

## 配置

配置就在**插件自己的详情页**里（设置 → 插件 → 点开本插件），位于描述下方：

![插件详情页里的提醒设置：提醒开关、提示音档位与"选择文件/试听/恢复默认"、以及"再次提醒时加大音量"](docs/images/plugin-config.png)

> 上图为插件详情页实拍（深色主题）。改动即时生效，没有"保存"按钮——这些偏好存在本机浏览器里。

| 项 | 默认 | 说明 |
| --- | --- | --- |
| 铃声提醒 | 开 | 总开关；打开时会试听一次 |
| 重复间隔上限 | 15 分钟 | 5 / 10 / 15 / 30 分钟；重复间隔逐步加长到此值后保持不变 |
| 免打扰 | 关 | 每日固定时段（默认 22:00–08:00，可跨午夜）与临时暂停（30 分钟 / 1 小时 / 4 小时 / 到明天 08:00）可叠加 |
| 提示音档位 | 完成 | 下拉切换「完成 / 待审批 / 待回答」，每个档位各自保存音源 |
| 选择文件… | — | 选一个音频文件替换当前档位的音源，选完立即试听 |
| 恢复默认 | — | 把当前档位退回内置合成铃音（仅在该档有自定义文件时出现） |
| 再次提醒时加大音量 | 开 | 第 2 次提醒按约 1.5 倍、之后按 2 倍音量播放；关闭则每次音量相同 |

自定义音源的处理方式：

- 支持浏览器能解码的格式（mp3 / wav / ogg / m4a），单个文件上限 4 MB；
- 只播放前 5 秒，避免误选整首歌后每次提醒都响几分钟；
- 音量按峰值归一化到内置铃音的量级，不会因为文件本身很响而炸耳；
- 新提醒会截断上一段播放，不会叠加；
- 解码失败会明确提示，并**保留原音源**，不会把提醒弄哑。

## 行为细节

**检测方式**：读取 `uiSession.sessionStatus`——侧栏圆点用的同一份每会话状态，字段为 `running` / `pendingInteraction` / `completionUnread`，逐帧比对后触发。这份状态由 Host 通过页面已有连接推送，**不是定时轮询**：隐藏窗口里定时器会被浏览器降频，而推送不会。

| 状态变化 | 行为 |
| --- | --- |
| `pendingInteraction` 出现新请求 | 提醒一次，并进入持续重复 |
| `running` 由真变假 | 提醒一次（回合完成）；侧栏显示未读时继续重复 |
| `completionUnread` 由假变真 | 提醒一次，并持续重复直到你打开那条会话 |
| 请求被回答 / 被替换、未读被清除（打开了会话）、关闭总开关 | 不提醒，并停止该会话的重复 |
| 窗口回到前台 | 不响；重复节奏重置为最短间隔，走开后再响 |
| 处于免打扰时段 | 不响、不弹通知；重复链继续，时段结束后按最短间隔恢复 |

```mermaid
flowchart TD
    Start["回合结束 或 出现待处理请求"] --> First["首次提醒（窗口不在前台、且不在免打扰时段）"]
    First --> Check{"你处理了吗？"}
    Check -- 已处理 / 打开会话 --> Stop["停止"]
    Check -- 还没处理 --> Gap["2 → 4 → 8 → 上限（默认 15）分钟后再提醒<br/>到达上限后按该节奏一直重复"]
    Gap --> Check
    Check -- 免打扰时段 --> Hold["按住不响，提醒保留"]
    Hold --> Gap
```

**重复链的终止条件**（任一满足立即停）：你处理了这条请求、打开了那条会话（未读被清）、它被同一会话的新请求替换、关闭总开关、页面关闭或插件卸载。**窗口回到前台不是终止条件**，只是把间隔重置回 2 分钟——你看了眼却没处理、又走开时，2 分钟后会再响。

**免打扰**：每天固定时段（开始晚于结束表示跨午夜，例如 22:00–08:00 覆盖整夜）与临时暂停（30 分钟 / 1 小时 / 4 小时 / 到明天 08:00）都会让响铃和通知静音，但**不丢弃提醒**——重复链照常推进；时段结束的那一刻会把节奏重置到 2 分钟，所以不会"免打扰结束后再等 15 分钟"。页面重开时若仍在免打扰中，也会重新挂上结束时的那次唤醒。

**重开接管**：页面打开时已经存在的提醒不会被当作"基线"忽略——仍在等待的请求、侧栏里还没读的"跑完"，都会重新进入重复链；如果窗口是在后台打开的，会立刻提醒一次。这样"审批待处理 / 回合跑完 → 关掉应用 → 重开"不会让那条提醒从此静音。

**窗口在前台的判断**：`document.hidden || !document.hasFocus()`。

## 数据与隐私

全部设置只留在**这台机器的这个浏览器来源**里，不上传、不发往任何服务：

| 内容 | 位置 | 键 |
| --- | --- | --- |
| 总开关 | `localStorage` | `dsh-harness-orb.reminders` |
| 重复提醒音量递增 | `localStorage` | `dsh-harness-orb.repeat-volume` |
| 重复间隔上限 | `localStorage` | `dsh-harness-orb.max-gap` |
| 每日免打扰（开关 / 开始 / 结束） | `localStorage` | `dsh-harness-orb.quiet-daily` / `.quiet-from` / `.quiet-to` |
| 临时暂停的结束时刻 | `localStorage` | `dsh-harness-orb.snooze-until` |
| 三个档位的自定义音源 | `IndexedDB` 的 `dsh-harness-orb` → 存储 `sounds` | `done` / `approval` / `question` |

DSH Desktop 的应用窗口来源是 `dsh-app://app`（不是随机端口），因此这些偏好会在应用重启后保留；用浏览器另开 `127.0.0.1:<端口>` 是另一个来源，偏好独立。

插件本身不读取文件内容、不联网、不写入 profile 配置。

## 兼容性

依赖 DSH 客户端的以下能力，DSH 若调整这些契约，插件可能需要跟着更新：

- 服务：`uiSession`（`sessionStatus`）、`sessions`（会话列表行）、`uiWorkspace`（`openSession`）
- 槽位：`plugins.bundle.config`（插件详情页的配置区，按包名索引）
- 浏览器能力：`Notification`、`AudioContext`、`IndexedDB`

开发与验证环境：DSH Desktop（Windows，profile `desktop`，中文 / 英文界面）。插件未发布到 npm；已安装并确认插件行激活、配置区渲染在插件详情页。重复链的时序用假时钟脚本逐档验证过（前台静音、走开后按 2/4/8/上限 分钟重复、处理或打开会话即停、回前台重置节奏、重开接管、免打扰静音后按时段结束恢复、间隔上限生效），未在真机上长时间人工计时。

## 已知限制

- **应用关闭期间不会提醒**：没有进程在跑。重开会接管仍在等待的提醒，并从那一刻重新计时。
- **隐藏窗口可能延迟**：重复提醒依赖页面定时器，窗口长时间隐藏时浏览器会把它降频，2 分钟那一次可能晚 1–2 分钟；免打扰的结束唤醒同样可能晚 1 分钟左右。
- **免打扰不打断正在跑的回合**：它只让提醒静音，不会暂停会话或工具调用。
- **当前正在查看的会话**完成时只响一次、不进入重复链——DSH 只把非主视图的停止标记为未读，这里没有"未处理"可追踪，所以它也不会在侧栏留点。
- **系统通知需要权限**：权限不可用时只剩提示音，开关那一行的描述会说明；授权提示最多询问两次，不会每次点击都弹。
- **子智能体 / 未在侧栏列出的会话**不提醒。
- 自定义音源显示的是**文件名**：浏览器出于安全不提供完整路径，文件内容保存在本机 IndexedDB 中。

## 卸载

设置 → 插件 → 移除本插件（或关闭开关）即可。插件页上的配置区会随之消失，已保存的偏好留在浏览器里，重新安装后继续可用。

## 目录结构

```
dsh-harness-orb/
├── client.js          # 浏览器端：检测、响铃、通知、设置行（全部逻辑）
├── index.js           # Host 端：空实现，仅让 bundle 有一个激活的行
├── cordis.patch.yml   # Loader 补丁：插入 dsh-harness-orb 这一行
├── package.json       # 包声明与 dsh.bundle / dsh.client 清单
├── icon.svg           # 插件图标
├── LICENSE            # MIT
├── locale/
│   ├── zh.json        # 插件页显示的中文标题与描述
│   └── en.json        # 英文
├── docs/
│   ├── DETAIL.zh.md   # 插件页描述与配置区之间的简短说明（刻意只写一两行）
│   ├── DETAIL.md      # 英文
│   └── images/        # README 用的截图
└── README.md
```

## 开发

- 无构建步骤：`client.js` 就是最终产物，由 DSH 的客户端模块加载器直接加载；发布就是推送到 `main`。
- 本机开发时建议用**方式二（本地目录）**安装：目录被链接进 profile，改完文件后在插件页关闭再启用，页面就会加载新代码。
- 提示音是 WebAudio 实时合成的正弦音，没有音频资源文件；三档音型定义在 `playSynth()`，重复提醒的音量档位是 `VOLUME_STEPS = [1, 1.5, 2]`。
- 重复提醒的间隔是 `REPEAT_GAPS = [2, 4, 8, 15]`（分钟，相对上一次提醒），实际取 `min(该档, settings.maxGap)`，所以上限 15 分钟时是 2、4、8、15、15…，上限 5 分钟时是 2、4、5、5…；`MAX_GAP_CHOICES` 决定下拉里可选的档位。
- 免打扰的判定与结束唤醒在 `quietAt()` / `quietEnd()` / `scheduleQuietWatch()`：`quietAt` 同时看每日时段与临时暂停，结束唤醒会把重复链重置到最短间隔。
- 安装/升级由 DSH 的插件安装器完成（`pnpm` 通过 git 克隆），仓库里不需要提交任何构建产物。

---

## English summary

A reminder plugin for DeepSeek Harness: when a turn finishes, or when DSH is
waiting for your approval or answer, it plays a chime and posts a system
notification — but only while the window is in the background. The notification
names the session, and clicking it focuses the window and opens that session.

An unhandled reminder keeps repeating — gaps widen 2, 4, 8, 15 minutes and then
hold at the limit (15 minutes by default, configurable) — until you handle it or
open that session. It stops when the request is answered, the session is opened,
or reminders are turned off; coming back to the window only restarts the gaps, so
looking at the dot once is not enough to silence it. Daily quiet hours (a window
that may cross midnight) and a one-off pause (30 minutes, 1/4 hours, or until
08:00) silence the chime and notification without dropping the reminder; the
chains restart at the shortest gap when the quiet time ends. A reminder that was
already waiting when the page opened is taken over, so quitting and reopening the
app does not silence it. Each state (finished / approval / question) has its own
sound: the built-in synthesized chime or your own audio file, with a switch to
make repeats louder.

Install from **Settings → Plugins → Add plugin** by pasting
`https://github.com/ST0new/dsh-harness-orb`; the settings then live on the
plugin's own page. Cloning the repository and picking the folder works
too, and that variant follows your local edits. Everything is stored locally in
the browser (localStorage + IndexedDB)
— nothing leaves the machine.

Limitations: nothing rings while the app is closed; a heavily throttled
background window can delay a repeat by a minute or two; the session you are
currently viewing is announced once but is not chased, because DSH only marks
non-viewed sessions as unread.

## 许可证

[MIT](LICENSE) © 2026 ST0new

可自由使用、修改、分发与再授权，保留版权与许可声明即可。
